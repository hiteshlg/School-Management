-- v2.2 Committees, Meetings & Compensatory Off (વળતર રજા) Migration
-- ============================================================================
-- Safe & Idempotent Additive Migration (zero destructive changes to v1.x / v2.1):
--   A. Extends staff_leaves.leave_type CHECK constraint to allow 'CO' (વળતર રજા)
--   B. Adds 7 new strict RLS-protected tables:
--      1. staff_comp_offs — Earned Compensatory Off Credits (વળતર રજા જમા રજીસ્ટર)
--      2. smc_members     — SMC Member Register (શાળા વ્યવસ્થાપન સમિતિ સભ્યો)
--      3. smc_meetings    — SMC Meeting Notices, Agenda & Member Attendance
--      4. smc_resolutions — Official SMC ઠરાવ બુક (Resolution Register)
--      5. smc_work_plan   — SMC Annual Work Plan / SDP (વાર્ષિક કાર્ય આયોજન)
--      6. bal_samitis     — Bal Samiti / Bal Sansad (linked to GR students)
--      7. pta_meetings    — Parent-Teacher Meetings (linked to GR students/parents)
-- Isolation: Strict Per-School RLS (auth.uid() = school_id)
-- ============================================================================

-- A. ALLOW 'CO' (વળતર રજા) IN staff_leaves.leave_type
DO $$
DECLARE
  cname TEXT;
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'staff_leaves') THEN
    FOR cname IN
      SELECT con.conname
      FROM pg_constraint con
      JOIN pg_class rel ON rel.oid = con.conrelid
      JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
      WHERE nsp.nspname = 'public'
        AND rel.relname = 'staff_leaves'
        AND con.contype = 'c'
        AND pg_get_constraintdef(con.oid) ILIKE '%leave_type%'
    LOOP
      EXECUTE format('ALTER TABLE public.staff_leaves DROP CONSTRAINT IF EXISTS %I;', cname);
    END LOOP;
    ALTER TABLE public.staff_leaves
      ADD CONSTRAINT staff_leaves_leave_type_check
      CHECK (leave_type IN ('CL', 'CO', 'HPL', 'ML', 'EL', 'OD', 'RH', 'CCL', 'LWP'));
  END IF;
END $$;

-- 1. STAFF COMPENSATORY OFF CREDITS (વળતર રજા જમા રજીસ્ટર)
CREATE TABLE IF NOT EXISTS public.staff_comp_offs (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  staff_id       UUID NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
  work_date      DATE NOT NULL,
  days_earned    NUMERIC(4,1) NOT NULL DEFAULT 1 CHECK (days_earned > 0),
  reason         TEXT NOT NULL DEFAULT '',
  order_ref      TEXT NOT NULL DEFAULT '',
  remarks        TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. SMC MEMBER REGISTER (શાળા વ્યવસ્થાપન સમિતિ — SMC Only)
CREATE TABLE IF NOT EXISTS public.smc_members (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  member_name    TEXT NOT NULL DEFAULT '',
  role_type      TEXT NOT NULL DEFAULT 'PARENT' CHECK (role_type IN ('CHAIRPERSON', 'VICE_CHAIR', 'MEMBER_SECRETARY', 'PARENT', 'TEACHER', 'LOCAL_REP', 'EDUCATIONIST')),
  designation_gu TEXT NOT NULL DEFAULT '',
  gender         TEXT NOT NULL DEFAULT 'Male' CHECK (gender IN ('Male', 'Female')),
  category       TEXT NOT NULL DEFAULT 'GEN' CHECK (category IN ('GEN', 'SC', 'ST', 'OBC')),
  mobile         TEXT NOT NULL DEFAULT '',
  child_info     TEXT NOT NULL DEFAULT '',
  address        TEXT NOT NULL DEFAULT '',
  term_start     DATE,
  term_end       DATE,
  is_active      BOOLEAN NOT NULL DEFAULT true,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. SMC MEETINGS (NOTICE, AGENDA & PRESENT MEMBERS)
CREATE TABLE IF NOT EXISTS public.smc_meetings (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  meeting_no          TEXT NOT NULL DEFAULT '',
  meeting_date        DATE NOT NULL,
  meeting_time        TEXT NOT NULL DEFAULT '11:00',
  venue               TEXT NOT NULL DEFAULT '',
  notice_date         DATE,
  agenda_items        JSONB NOT NULL DEFAULT '[]'::jsonb,
  present_member_ids  JSONB NOT NULL DEFAULT '[]'::jsonb,
  quorum_met          BOOLEAN NOT NULL DEFAULT true,
  status              TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('SCHEDULED', 'COMPLETED')),
  remarks             TEXT NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. OFFICIAL SMC RESOLUTION BOOK (ઠરાવ બુક)
CREATE TABLE IF NOT EXISTS public.smc_resolutions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  meeting_id          UUID REFERENCES public.smc_meetings(id) ON DELETE SET NULL,
  resolution_no       TEXT NOT NULL DEFAULT '',
  resolution_date     DATE NOT NULL,
  resolution_time     TEXT NOT NULL DEFAULT '11:00',
  agenda_title        TEXT NOT NULL DEFAULT '',
  decision_mode       TEXT NOT NULL DEFAULT 'UNANIMOUS' CHECK (decision_mode IN ('UNANIMOUS', 'MAJORITY')),
  resolution_text     TEXT NOT NULL DEFAULT '',
  implementation_note TEXT NOT NULL DEFAULT '',
  status              TEXT NOT NULL DEFAULT 'APPROVED' CHECK (status IN ('APPROVED', 'IN_PROGRESS', 'IMPLEMENTED')),
  present_member_ids  JSONB NOT NULL DEFAULT '[]'::jsonb,
  remarks             TEXT NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. SMC ANNUAL WORK PLAN / SDP (વાર્ષિક કાર્ય આયોજન)
CREATE TABLE IF NOT EXISTS public.smc_work_plan (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year   TEXT NOT NULL DEFAULT '2026-27',
  category        TEXT NOT NULL DEFAULT 'INFRASTRUCTURE',
  work_title      TEXT NOT NULL DEFAULT '',
  target_quarter  TEXT NOT NULL DEFAULT 'Q1',
  est_cost_rupees NUMERIC(12,2) NOT NULL DEFAULT 0,
  responsible     TEXT NOT NULL DEFAULT '',
  status          TEXT NOT NULL DEFAULT 'PLANNED' CHECK (status IN ('PLANNED', 'IN_PROGRESS', 'COMPLETED')),
  remarks         TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. BAL SAMITI / BAL SANSAD (બાળ સમિતિઓ — Linked to GR Students & Staff)
CREATE TABLE IF NOT EXISTS public.bal_samitis (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year        TEXT NOT NULL DEFAULT '2026-27',
  committee_name_gu    TEXT NOT NULL DEFAULT '',
  committee_name_en    TEXT NOT NULL DEFAULT '',
  duties_desc          TEXT NOT NULL DEFAULT '',
  guide_staff_id       UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  president_student_id UUID REFERENCES public.students(id) ON DELETE SET NULL,
  member_student_ids   JSONB NOT NULL DEFAULT '[]'::jsonb,
  activity_logs        JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order           INTEGER NOT NULL DEFAULT 0,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. PARENT-TEACHER MEETINGS (વાલી સભા — Linked to Active GR Students & Parents)
CREATE TABLE IF NOT EXISTS public.pta_meetings (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year        TEXT NOT NULL DEFAULT '2026-27',
  meeting_no           TEXT NOT NULL DEFAULT '',
  meeting_date         DATE NOT NULL,
  meeting_time         TEXT NOT NULL DEFAULT '10:30',
  venue                TEXT NOT NULL DEFAULT '',
  class_id             UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  target_label         TEXT NOT NULL DEFAULT '',
  agenda_text          TEXT NOT NULL DEFAULT '',
  minutes_text         TEXT NOT NULL DEFAULT '',
  present_student_ids  JSONB NOT NULL DEFAULT '[]'::jsonb,
  status               TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('SCHEDULED', 'COMPLETED')),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_staff_comp_offs_school ON public.staff_comp_offs (school_id, staff_id, work_date);
CREATE INDEX IF NOT EXISTS idx_smc_members_school     ON public.smc_members (school_id, academic_year);
CREATE INDEX IF NOT EXISTS idx_smc_meetings_school    ON public.smc_meetings (school_id, meeting_date);
CREATE INDEX IF NOT EXISTS idx_smc_resolutions_school ON public.smc_resolutions (school_id, resolution_date);
CREATE INDEX IF NOT EXISTS idx_smc_work_plan_school   ON public.smc_work_plan (school_id, academic_year);
CREATE INDEX IF NOT EXISTS idx_bal_samitis_school     ON public.bal_samitis (school_id, academic_year);
CREATE INDEX IF NOT EXISTS idx_pta_meetings_school    ON public.pta_meetings (school_id, meeting_date);

-- TRIGGERS, STRICT PER-SCHOOL RLS & GRANTS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'staff_comp_offs', 'smc_members', 'smc_meetings', 'smc_resolutions',
    'smc_work_plan', 'bal_samitis', 'pta_meetings'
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
