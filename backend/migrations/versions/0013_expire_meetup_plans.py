"""Clear expired meetup plans for the signed-in account."""

from alembic import op

revision = "0013_expire_meetup_plans"
down_revision = "0012_calendar_colors"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
CREATE FUNCTION public.expire_meetup_plans() RETURNS boolean
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE cutoff date;
BEGIN
 IF auth.uid() IS NULL OR NOT ilp_private.session_active() THEN
   RAISE EXCEPTION 'Account unavailable' USING ERRCODE='42501';
 END IF;
 SELECT (now() AT TIME ZONE coalesce(
   (SELECT timezone FROM public.profiles WHERE owner_id=auth.uid()), 'UTC'
 ))::date INTO cutoff;
 UPDATE public.people SET next_scheduled_on=NULL, revision=revision+1
 WHERE owner_id=auth.uid() AND next_scheduled_on < cutoff;
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.expire_meetup_plans() FROM PUBLIC,anon,service_role;
GRANT EXECUTE ON FUNCTION public.expire_meetup_plans() TO authenticated;
""")


def downgrade() -> None:
    op.execute("DROP FUNCTION public.expire_meetup_plans()")
