-- v2.1 Academic & Staff Depth Migration
-- ============================================================================
-- Safe & Idempotent Additive Migration (zero destructive changes to v1.x):
--   A. Extends public.staff with service profile fields & annual CL quota
--   B. Extends public.timetables with is_locked & locked_at
--   C. Adds 4 new RLS-protected tables:
--      1. gr_divyang      — Divyang / CWSN Student Registry (linked to students)
--      2. staff_leaves    — Staff Leave Applications & Register (CL/HPL/ML/EL/OD)
--      3. staff_trainings — Staff Training Log (DIET/GCERT/NISHTHA/DIKSHA)
--      4. tt_proxies      — Daily Auto-Proxy Arrangement Log
-- Isolation: Strict Per-School RLS (auth.uid() = school_id)
-- ============================================================================

-- A. EXTEND STAFF DIRECTORY WITH FULL SERVICE PROFILE FIELDS
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS joining_date      DATE;
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS dob               DATE;
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS qualification     TEXT NOT NULL DEFAULT '';
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS subject_specialty TEXT NOT NULL DEFAULT '';
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS gpf_cpf_no        TEXT NOT NULL DEFAULT '';
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS pay_grade         TEXT NOT NULL DEFAULT '';
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS email             TEXT NOT NULL DEFAULT '';
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS address           TEXT NOT NULL DEFAULT '';
ALTER TABLE public.staff ADD COLUMN IF NOT EXISTS cl_quota          NUMERIC(4,1) NOT NULL DEFAULT 12;

-- B. EXTEND TIMETABLES WITH LOCK / FINALISE STATE
ALTER TABLE public.timetables ADD COLUMN IF NOT EXISTS is_locked BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.timetables ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ;

-- 1. DIVYANG (CWSN) STUDENT REGISTRY (Single Source of Truth -> students)
CREATE TABLE IF NOT EXISTS public.gr_divyang (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id           UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  disability_type      TEXT NOT NULL DEFAULT '',
  disability_pct       INTEGER NOT NULL DEFAULT 40 CHECK (disability_pct BETWEEN 0 AND 100),
  udid_no              TEXT NOT NULL DEFAULT '',
  cert_no              TEXT NOT NULL DEFAULT '',
  cert_date            DATE,
  assistive_aids       TEXT NOT NULL DEFAULT '',
  escort_allowance     BOOLEAN NOT NULL DEFAULT false,
  reader_writer_needed BOOLEAN NOT NULL DEFAULT false,
  scholarship_status   TEXT NOT NULL DEFAULT 'PENDING' CHECK (scholarship_status IN ('PENDING', 'APPLIED', 'APPROVED', 'NOT_APPLICABLE')),
  iep_notes            TEXT NOT NULL DEFAULT '',
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, student_id)
);

-- 2. STAFF LEAVE APPLICATIONS & REGISTER
CREATE TABLE IF NOT EXISTS public.staff_leaves (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year     TEXT NOT NULL DEFAULT '2026-27',
  staff_id          UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  leave_type        TEXT NOT NULL DEFAULT 'CL' CHECK (leave_type IN ('CL', 'HPL', 'ML', 'EL', 'OD', 'RH', 'CCL', 'LWP')),
  from_date         DATE NOT NULL,
  to_date           DATE NOT NULL,
  days_count        NUMERIC(4,1) NOT NULL DEFAULT 1 CHECK (days_count > 0),
  is_half_day       BOOLEAN NOT NULL DEFAULT false,
  reason            TEXT NOT NULL DEFAULT '',
  leave_address     TEXT NOT NULL DEFAULT '',
  incharge_staff_id UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  status            TEXT NOT NULL DEFAULT 'APPROVED' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  applied_date      DATE NOT NULL,
  remarks           TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. STAFF TRAINING LOG (તાલીમ રજીસ્ટર)
CREATE TABLE IF NOT EXISTS public.staff_trainings (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  staff_id       UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  training_title TEXT NOT NULL DEFAULT '',
  organizer      TEXT NOT NULL DEFAULT '',
  from_date      DATE NOT NULL,
  to_date        DATE NOT NULL,
  days_count     INTEGER NOT NULL DEFAULT 1 CHECK (days_count >= 1),
  mode           TEXT NOT NULL DEFAULT 'OFFLINE' CHECK (mode IN ('OFFLINE', 'ONLINE', 'DIKSHA')),
  venue          TEXT NOT NULL DEFAULT '',
  order_ref      TEXT NOT NULL DEFAULT '',
  cert_no        TEXT NOT NULL DEFAULT '',
  remarks        TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. DAILY AUTO-PROXY TIMETABLE ARRANGEMENT LOG
CREATE TABLE IF NOT EXISTS public.tt_proxies (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year    TEXT NOT NULL DEFAULT '2026-27',
  proxy_date       DATE NOT NULL,
  day_key          TEXT NOT NULL DEFAULT '',
  absent_staff_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  arrangements     JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes            TEXT NOT NULL DEFAULT '',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, proxy_date)
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_gr_divyang_school      ON public.gr_divyang (school_id, student_id);
CREATE INDEX IF NOT EXISTS idx_staff_leaves_school    ON public.staff_leaves (school_id, staff_id, from_date);
CREATE INDEX IF NOT EXISTS idx_staff_trainings_school ON public.staff_trainings (school_id, staff_id, from_date);
CREATE INDEX IF NOT EXISTS idx_tt_proxies_school_date ON public.tt_proxies (school_id, proxy_date);

-- TRIGGERS, STRICT PER-SCHOOL RLS & GRANTS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'gr_divyang', 'staff_leaves', 'staff_trainings', 'tt_proxies'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "school_isolation_select" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "school_isolation_insert" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "school_isolation_update" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "school_isolation_delete" ON public.%I;', tbl);

    EXECUTE format('CREATE POLICY "school_isolation_select" ON public.%I FOR SELECT TO authenticated USING (auth.uid() = school_id);', tbl);
    EXECUTE format('CREATE POLICY "school_isolation_insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = school_id);', tbl);
    EXECUTE format('CREATE POLICY "school_isolation_update" ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = school_id) WITH CHECK (auth.uid() = school_id);', tbl);
    EXECUTE format('CREATE POLICY "school_isolation_delete" ON public.%I FOR DELETE TO authenticated USING (auth.uid() = school_id);', tbl);

    EXECUTE format('REVOKE ALL ON public.%I FROM anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
  END LOOP;
END $$;
