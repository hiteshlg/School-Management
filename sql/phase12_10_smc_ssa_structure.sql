-- ============================================================================
-- SECONDARY SCHOOL MANAGEMENT SUITE — v2.5.0 SMC SSA STRUCTURE MIGRATION
-- Expands smc_members role_type for WOMAN_REP & LOCAL_MASON (કડિયો),
-- and adds optional GR Student / Staff link columns (no qualification column).
-- 100% Safe & Idempotent: Never deletes or modifies existing SMC records.
-- ============================================================================

DO $$
DECLARE
  con_name TEXT;
BEGIN
  FOR con_name IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON c.conrelid = t.oid
    JOIN pg_namespace n ON t.relnamespace = n.oid
    WHERE n.nspname = 'public'
      AND t.relname = 'smc_members'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%role_type%'
  LOOP
    EXECUTE format('ALTER TABLE public.smc_members DROP CONSTRAINT IF EXISTS %I;', con_name);
  END LOOP;
END $$;

ALTER TABLE public.smc_members
  ADD CONSTRAINT smc_members_role_type_check
  CHECK (role_type IN (
    'CHAIRPERSON', 'VICE_CHAIR', 'MEMBER_SECRETARY',
    'PARENT', 'WOMAN_REP', 'TEACHER',
    'LOCAL_REP', 'EDUCATIONIST', 'LOCAL_MASON'
  ));

ALTER TABLE public.smc_members
  ADD COLUMN IF NOT EXISTS student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS staff_id   UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS child_std  TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS child_name TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS child_uid  TEXT NOT NULL DEFAULT '';

NOTIFY pgrst, 'reload schema';
