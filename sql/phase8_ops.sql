-- Phase 8 v1.2.0
-- ============================================================================
-- SECONDARY SCHOOL MANAGEMENT SUITE — PHASE 8 ADDITIVE MIGRATION
-- Modules:
--   #1  દૈનિક હાજરી (Daily Student & Staff Attendance + Holidays)
--   #14 ક્લાસ મેનેજમેન્ટ (Class Logs, Homework, Behaviour, Parent Calls, Tasks)
--   #17 આચાર્ય વિભાગ (Inward/Outward Circulars, SMC/Staff Meetings, Principal Log)
-- Safe & Idempotent: Does NOT alter any Phase 0-7 tables.
-- Isolation: Strict Per-School RLS (auth.uid() = school_id)
-- ============================================================================

-- 1. DAILY STUDENT ATTENDANCE (1 lean row per Class x Date; JSONB map student_id -> 'P'|'A'|'L')
CREATE TABLE IF NOT EXISTS public.att_student_daily (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  class_id       UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  att_date       DATE NOT NULL,
  records        JSONB NOT NULL DEFAULT '{}'::jsonb,
  notes          TEXT NOT NULL DEFAULT '',
  marked_by      TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, class_id, att_date)
);

-- 2. HOLIDAY & WORKING-DAY CALENDAR (Overrides Sundays or marks Holidays/Vacations)
CREATE TABLE IF NOT EXISTS public.att_holidays (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  holiday_date   DATE NOT NULL,
  title_gu       TEXT NOT NULL DEFAULT '',
  title_en       TEXT NOT NULL DEFAULT '',
  holiday_type   TEXT NOT NULL DEFAULT 'HOLIDAY' CHECK (holiday_type IN ('HOLIDAY', 'VACATION', 'EXAM_DAY', 'SPECIAL_WORKING')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, holiday_date)
);

-- 3. DAILY STAFF MUSTER & LEAVE REGISTER (1 row per Date; JSONB map staff_id -> {status, note})
CREATE TABLE IF NOT EXISTS public.att_staff_daily (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  att_date       DATE NOT NULL,
  records        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, att_date)
);

-- 4. CLASS MANAGEMENT LOGS (Homework, Class Log, Behaviour, Parent Calls, Class Tasks)
CREATE TABLE IF NOT EXISTS public.cls_notes (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  class_id       UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id     UUID REFERENCES public.students(id) ON DELETE SET NULL,
  subject_id     UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  entry_date     DATE NOT NULL,
  entry_type     TEXT NOT NULL DEFAULT 'LOG' CHECK (entry_type IN ('LOG', 'HOMEWORK', 'BEHAVIOUR', 'PARENT_CALL', 'TASK')),
  title          TEXT NOT NULL DEFAULT '',
  details        TEXT NOT NULL DEFAULT '',
  followup_date  DATE,
  priority       TEXT NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('NORMAL', 'HIGH', 'URGENT')),
  status         TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'DONE')),
  created_by     TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. PRINCIPAL DESK: INWARD / OUTWARD LETTER & CIRCULAR REGISTER
CREATE TABLE IF NOT EXISTS public.prn_circulars (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  direction      TEXT NOT NULL DEFAULT 'INWARD' CHECK (direction IN ('INWARD', 'OUTWARD')),
  ref_no         TEXT NOT NULL DEFAULT '',
  letter_date    DATE NOT NULL,
  party_office   TEXT NOT NULL DEFAULT '',
  subject        TEXT NOT NULL DEFAULT '',
  action_summary TEXT NOT NULL DEFAULT '',
  due_date       DATE,
  status         TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'REPLIED', 'FILED')),
  drive_url      TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. PRINCIPAL DESK: STAFF / SMC / PTA MEETINGS & RESOLUTIONS
CREATE TABLE IF NOT EXISTS public.prn_meetings (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  meeting_type   TEXT NOT NULL DEFAULT 'STAFF' CHECK (meeting_type IN ('STAFF', 'SMC', 'PTA', 'OTHER')),
  meeting_date   DATE NOT NULL,
  meeting_no     TEXT NOT NULL DEFAULT '',
  chairperson    TEXT NOT NULL DEFAULT '',
  attendees_text TEXT NOT NULL DEFAULT '',
  agenda         TEXT NOT NULL DEFAULT '',
  resolutions    TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('SCHEDULED', 'COMPLETED')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. PRINCIPAL DESK: DAILY LOGBOOK, INSPECTION VISITS & OBSERVATIONS
CREATE TABLE IF NOT EXISTS public.prn_logs (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year    TEXT NOT NULL DEFAULT '2026-27',
  log_date         DATE NOT NULL,
  log_type         TEXT NOT NULL DEFAULT 'DAILY' CHECK (log_type IN ('DAILY', 'INSPECTION', 'OBSERVATION', 'TASK')),
  officer_or_staff TEXT NOT NULL DEFAULT '',
  title            TEXT NOT NULL DEFAULT '',
  details          TEXT NOT NULL DEFAULT '',
  rating           TEXT NOT NULL DEFAULT '',
  followup_date    DATE,
  status           TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'DONE')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_att_stu_school_cls_date ON public.att_student_daily (school_id, class_id, att_date);
CREATE INDEX IF NOT EXISTS idx_att_stu_school_ay_date  ON public.att_student_daily (school_id, academic_year, att_date);
CREATE INDEX IF NOT EXISTS idx_att_hol_school_date     ON public.att_holidays (school_id, holiday_date);
CREATE INDEX IF NOT EXISTS idx_att_staff_school_date   ON public.att_staff_daily (school_id, att_date);
CREATE INDEX IF NOT EXISTS idx_cls_notes_school_cls    ON public.cls_notes (school_id, class_id, entry_date);
CREATE INDEX IF NOT EXISTS idx_prn_circ_school_dir     ON public.prn_circulars (school_id, direction, letter_date);
CREATE INDEX IF NOT EXISTS idx_prn_meet_school_date    ON public.prn_meetings (school_id, meeting_type, meeting_date);
CREATE INDEX IF NOT EXISTS idx_prn_logs_school_date    ON public.prn_logs (school_id, log_type, log_date);

-- TRIGGERS, STRICT PER-SCHOOL RLS & GRANTS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'att_student_daily', 'att_holidays', 'att_staff_daily',
    'cls_notes', 'prn_circulars', 'prn_meetings', 'prn_logs'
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
