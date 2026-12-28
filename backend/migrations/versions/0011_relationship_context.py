"""Atomic group logging and private person context."""

from alembic import op

revision = "0011_relationship_context"
down_revision = "0010_person_reminders"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
CREATE FUNCTION ilp_private.valid_topics(value jsonb) RETURNS boolean
LANGUAGE plpgsql IMMUTABLE SECURITY INVOKER SET search_path = '' AS $$
DECLARE item jsonb; seen uuid[] := '{}'; topic_id uuid;
BEGIN
 IF jsonb_typeof(value) IS DISTINCT FROM 'array' OR jsonb_array_length(value) > 100 THEN
   RETURN false;
 END IF;
 FOR item IN SELECT * FROM jsonb_array_elements(value) LOOP
   IF jsonb_typeof(item) IS DISTINCT FROM 'object'
      OR NOT (item ?& ARRAY['id','text','discussed'])
      OR item - ARRAY['id','text','discussed'] <> '{}'::jsonb
      OR jsonb_typeof(item->'text') IS DISTINCT FROM 'string'
      OR length(btrim(item->>'text')) NOT BETWEEN 1 AND 500
      OR length(item->>'text') > 500
      OR jsonb_typeof(item->'discussed') IS DISTINCT FROM 'boolean'
      OR jsonb_typeof(item->'id') IS DISTINCT FROM 'string' THEN RETURN false;
   END IF;
   topic_id := (item->>'id')::uuid;
   IF topic_id = ANY(seen) THEN RETURN false; END IF;
   seen := array_append(seen,topic_id);
 END LOOP;
 RETURN true;
EXCEPTION WHEN invalid_text_representation THEN RETURN false;
END $$;
REVOKE ALL ON FUNCTION ilp_private.valid_topics(jsonb) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION ilp_private.valid_topics(jsonb) TO authenticated;
ALTER TABLE public.people ADD COLUMN personal_note text NOT NULL DEFAULT ''
 CHECK(length(personal_note) <= 4000),
 ADD COLUMN conversation_topics jsonb NOT NULL DEFAULT '[]'::jsonb
 CHECK(ilp_private.valid_topics(conversation_topics));

CREATE TABLE public.group_meetup_requests (
 owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
 request_id uuid NOT NULL, anchor_person_id uuid NOT NULL,
 digest text NOT NULL CHECK(length(digest)=32),
 saved_count int NOT NULL CHECK(saved_count BETWEEN 1 AND 50),
 PRIMARY KEY(owner_id,request_id),
 FOREIGN KEY(owner_id,anchor_person_id) REFERENCES public.people(owner_id,id) ON DELETE CASCADE
);
CREATE INDEX group_meetup_requests_anchor
 ON public.group_meetup_requests(owner_id,anchor_person_id);
ALTER TABLE public.group_meetup_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_meetup_requests FORCE ROW LEVEL SECURITY;
REVOKE ALL ON public.group_meetup_requests FROM PUBLIC,anon,authenticated,service_role;
GRANT SELECT,INSERT ON public.group_meetup_requests TO authenticated;
CREATE POLICY group_meetup_requests_owner ON public.group_meetup_requests TO authenticated
 USING ((SELECT auth.uid())=owner_id AND (SELECT ilp_private.session_active()))
 WITH CHECK ((SELECT auth.uid())=owner_id AND (SELECT ilp_private.session_active()));
CREATE TRIGGER backup_guard BEFORE INSERT OR UPDATE OR DELETE ON public.group_meetup_requests
 FOR EACH STATEMENT EXECUTE FUNCTION ilp_private.backup_guard();

CREATE FUNCTION public.group_meetup_write(payload jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE ids uuid[]; pid uuid; p public.people; prior public.group_meetup_requests;
 request uuid; completed date; chosen_plan date; expected int; tz text;
BEGIN
 IF auth.uid() IS NULL OR NOT ilp_private.session_active() THEN
   RAISE EXCEPTION 'Account unavailable' USING ERRCODE='42501'; END IF;
 PERFORM ilp_private.backup_lock();
 request := (payload->>'request_id')::uuid;
 IF request IS NULL THEN RAISE EXCEPTION 'Missing request' USING ERRCODE='23514'; END IF;
 SELECT * INTO prior FROM public.group_meetup_requests WHERE request_id=request;
 IF FOUND THEN
   IF prior.digest <> md5(payload::text) THEN
     RAISE EXCEPTION 'Request reused' USING ERRCODE='PT409'; END IF;
   RETURN jsonb_build_object('count',prior.saved_count);
 END IF;
 IF jsonb_typeof(payload->'person_ids') IS DISTINCT FROM 'array'
    OR jsonb_array_length(payload->'person_ids') NOT BETWEEN 1 AND 50 THEN
   RAISE EXCEPTION 'Invalid selection' USING ERRCODE='23514'; END IF;
 SELECT array_agg(value::uuid ORDER BY value::uuid) INTO ids
 FROM jsonb_array_elements_text(payload->'person_ids');
 IF (SELECT count(DISTINCT x) FROM unnest(ids) x) <> cardinality(ids) THEN
   RAISE EXCEPTION 'Duplicate participants' USING ERRCODE='23514'; END IF;
 completed := (payload->>'completed_on')::date;
 SELECT timezone INTO tz FROM public.profiles WHERE owner_id=auth.uid();
 IF completed IS NULL OR completed > (now() AT TIME ZONE coalesce(tz,'UTC'))::date
    OR completed NOT BETWEEN DATE '0001-01-01' AND DATE '9999-12-31' THEN
   RAISE EXCEPTION 'Invalid completed date' USING ERRCODE='23514'; END IF;
 chosen_plan := (payload->>'planned_on')::date;
 expected := (payload->>'expected_revision')::int;
 IF (chosen_plan IS NULL) <> (expected IS NULL)
    OR (chosen_plan IS NOT NULL AND (cardinality(ids) <> 1 OR
         chosen_plan > (now() AT TIME ZONE coalesce(tz,'UTC'))::date)) THEN
   RAISE EXCEPTION 'Invalid plan' USING ERRCODE='23514'; END IF;
 FOREACH pid IN ARRAY ids LOOP
   SELECT * INTO p FROM public.people WHERE id=pid FOR UPDATE;
   IF NOT FOUND OR p.archived THEN
     RAISE EXCEPTION 'Participant unavailable' USING ERRCODE='P0002'; END IF;
   IF chosen_plan IS NOT NULL AND (p.revision <> expected OR
         p.next_scheduled_on IS DISTINCT FROM chosen_plan) THEN
     RAISE EXCEPTION 'Plan changed' USING ERRCODE='PT409'; END IF;
 END LOOP;
 FOREACH pid IN ARRAY ids LOOP
   INSERT INTO public.meetups(person_id,completed_on,note)
   VALUES(pid,completed,coalesce(payload->>'note',''));
   IF chosen_plan IS NOT NULL THEN
     UPDATE public.people SET next_scheduled_on=NULL, revision=revision+1 WHERE id=pid;
   END IF;
 END LOOP;
 INSERT INTO public.group_meetup_requests(request_id,anchor_person_id,digest,saved_count)
 VALUES(request,ids[1],md5(payload::text),cardinality(ids));
 RETURN jsonb_build_object('count',cardinality(ids));
END $$;

CREATE FUNCTION public.person_context_write(target uuid, expected integer, payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE p public.people;
BEGIN
 PERFORM ilp_private.backup_lock();
 SELECT * INTO p FROM public.people WHERE id=target FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Person unavailable' USING ERRCODE='P0002'; END IF;
 IF p.revision <> expected THEN RAISE EXCEPTION 'Conflict' USING ERRCODE='PT409'; END IF;
 UPDATE public.people SET personal_note=payload->>'personal_note',
   conversation_topics=payload->'conversation_topics', revision=revision+1
 WHERE id=target RETURNING * INTO p;
 RETURN jsonb_build_object('revision',p.revision,'personal_note',p.personal_note,
                           'conversation_topics',p.conversation_topics);
END $$;
REVOKE ALL ON FUNCTION public.group_meetup_write(jsonb),
 public.person_context_write(uuid,integer,jsonb) FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.group_meetup_write(jsonb),
 public.person_context_write(uuid,integer,jsonb) TO authenticated;

-- Keep old RPC names compatible for an application rollback. New backup RPCs
-- include the added context in the same transaction and remap person IDs as before.
DO $migration$
DECLARE definition text;
BEGIN
 definition := pg_catalog.pg_get_functiondef('public.backup_export_with_plans()'::regprocedure);
 IF strpos(definition, 'dismissed_on, next_scheduled_on FROM') = 0 THEN
   RAISE EXCEPTION 'Unexpected backup export definition'; END IF;
 definition := replace(definition, 'public.backup_export_with_plans()',
     'public.backup_export_phase10()');
 definition := replace(definition, 'dismissed_on, next_scheduled_on FROM',
     'dismissed_on, next_scheduled_on, personal_note, conversation_topics FROM');
 EXECUTE definition;
 definition := pg_catalog.pg_get_functiondef('public.backup_restore(jsonb,text)'::regprocedure);
 IF strpos(definition, 'archived,next_scheduled_on)') = 0 OR
    strpos(definition, 'p.archived, p.next_scheduled_on') = 0 OR
    strpos(definition, 'archived boolean, next_scheduled_on date') = 0 THEN
   RAISE EXCEPTION 'Unexpected backup restore definition'; END IF;
 definition := replace(definition, 'public.backup_restore(', 'public.backup_restore_phase10(');
 definition := replace(definition, 'archived,next_scheduled_on)',
     'archived,next_scheduled_on,personal_note,conversation_topics)');
 definition := replace(definition, 'p.archived, p.next_scheduled_on',
     $replacement$p.archived, p.next_scheduled_on,
       coalesce(p.personal_note, ''), coalesce(p.conversation_topics, '[]'::jsonb)$replacement$);
 definition := replace(definition, 'archived boolean, next_scheduled_on date',
     'archived boolean, next_scheduled_on date, personal_note text, conversation_topics jsonb');
 EXECUTE definition;
END $migration$;
REVOKE ALL ON FUNCTION public.backup_export_phase10(), public.backup_restore_phase10(jsonb,text)
 FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.backup_export_phase10(), public.backup_restore_phase10(jsonb,text)
 TO authenticated;
NOTIFY pgrst, 'reload schema';
""")


def downgrade() -> None:
    op.execute("""
DROP FUNCTION public.backup_restore_phase10(jsonb,text),
 public.backup_export_phase10(), public.person_context_write(uuid,integer,jsonb),
 public.group_meetup_write(jsonb);
DROP TABLE public.group_meetup_requests;
ALTER TABLE public.people DROP COLUMN personal_note, DROP COLUMN conversation_topics;
DROP FUNCTION ilp_private.valid_topics(jsonb);
NOTIFY pgrst, 'reload schema';
""")
