"""Store optional per-person calendar colors."""

from alembic import op

revision = "0012_calendar_colors"
down_revision = "0011_relationship_context"
branch_labels = None
depends_on = None

JOURNAL_CHANGES = (
    (
        "cadence_unit,archived,next_scheduled_on)",
        "cadence_unit,archived,next_scheduled_on,calendar_color)",
    ),
    (
        "(payload->>'next_scheduled_on')::date) RETURNING",
        "(payload->>'next_scheduled_on')::date,payload->>'calendar_color') RETURNING",
    ),
    (
        "ELSE p.next_scheduled_on END,",
        """ELSE p.next_scheduled_on END,
     calendar_color=CASE WHEN payload ? 'calendar_color'
       THEN payload->>'calendar_color' ELSE p.calendar_color END,""",
    ),
)


def update_journal(*, reverse: bool = False) -> None:
    for original, updated in JOURNAL_CHANGES:
        before, after = (updated, original) if reverse else (original, updated)
        op.execute(f"""
DO $migration$
DECLARE definition text := pg_catalog.pg_get_functiondef(
  'public.journal_write(text,uuid,integer,jsonb)'::regprocedure
);
BEGIN
 IF strpos(definition, $before${before}$before$) = 0 THEN
   RAISE EXCEPTION 'Unexpected journal definition';
 END IF;
 EXECUTE replace(definition, $before${before}$before$, $after${after}$after$);
END $migration$;
""")


def upgrade() -> None:
    op.execute("""
ALTER TABLE public.people ADD COLUMN calendar_color text
 CHECK (calendar_color IN ('red', 'orange', 'green', 'teal', 'blue', 'purple'));
""")
    update_journal()
    op.execute("""
-- Keep the earlier RPCs available to older app builds during rollout.
DO $migration$
DECLARE definition text;
BEGIN
 definition := pg_catalog.pg_get_functiondef('public.backup_export_phase10()'::regprocedure);
 IF strpos(definition, 'personal_note, conversation_topics FROM') = 0 THEN
   RAISE EXCEPTION 'Unexpected backup export definition';
 END IF;
 definition := replace(definition, 'public.backup_export_phase10()',
   'public.backup_export_with_colors()');
 EXECUTE replace(definition, 'personal_note, conversation_topics FROM',
   'personal_note, conversation_topics, calendar_color FROM');

 definition := pg_catalog.pg_get_functiondef(
   'public.backup_restore_phase10(jsonb,text)'::regprocedure
 );
 IF strpos(definition, 'personal_note,conversation_topics)') = 0 OR
    strpos(definition, $$coalesce(p.conversation_topics, '[]'::jsonb)$$) = 0 OR
    strpos(definition, 'personal_note text, conversation_topics jsonb') = 0 THEN
   RAISE EXCEPTION 'Unexpected backup restore definition';
 END IF;
 definition := replace(definition, 'public.backup_restore_phase10(',
   'public.backup_restore_with_colors(');
 definition := replace(definition, 'personal_note,conversation_topics)',
   'personal_note,conversation_topics,calendar_color)');
 definition := replace(definition, $$coalesce(p.conversation_topics, '[]'::jsonb)$$,
   $$coalesce(p.conversation_topics, '[]'::jsonb), p.calendar_color$$);
 EXECUTE replace(definition, 'personal_note text, conversation_topics jsonb',
   'personal_note text, conversation_topics jsonb, calendar_color text');
END $migration$;
REVOKE ALL ON FUNCTION public.backup_export_with_colors(),
 public.backup_restore_with_colors(jsonb,text)
 FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.backup_export_with_colors(),
 public.backup_restore_with_colors(jsonb,text)
 TO authenticated;
NOTIFY pgrst, 'reload schema';
""")


def downgrade() -> None:
    update_journal(reverse=True)
    op.execute("""
DROP FUNCTION public.backup_restore_with_colors(jsonb,text), public.backup_export_with_colors();
ALTER TABLE public.people DROP COLUMN calendar_color;
NOTIFY pgrst, 'reload schema';
""")
