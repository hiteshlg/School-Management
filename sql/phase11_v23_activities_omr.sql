-- v2.3 Annual Activities (#12) & OMR SnapGrade (#16) Migration
-- ============================================================================
-- Safe & Idempotent Additive Migration (zero changes to v1.x / v2.1 / v2.2):
--   1. act_events   — Annual School Events & Celebrations (વાર્ષિક પ્રવૃત્તિ & ઉજવણી)
--   2. act_awards   — Competition Winners & Student Achievements (સ્પર્ધા & વિજેતાઓ)
--   3. omr_tests    — Standalone Unit Test / MCQ OMR Tests & Answer Keys
--   4. omr_results  — Evaluated OMR Student Responses, Scores & Item Analysis
-- Isolation: Strict Per-School RLS (auth.uid() = school_id)
-- ============================================================================

-- 1. ANNUAL SCHOOL EVENTS & CELEBRATIONS (વાર્ષિક પ્રવૃત્તિ રજીસ્ટર)
CREATE TABLE IF NOT EXISTS public.act_events (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id               UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year           TEXT NOT NULL DEFAULT '2026-27',
  event_date              DATE NOT NULL,
  title_gu                TEXT NOT NULL DEFAULT '',
  title_en                TEXT NOT NULL DEFAULT '',
  category                TEXT NOT NULL DEFAULT 'CULTURAL' CHECK (category IN ('NATIONAL', 'CULTURAL', 'SPORTS', 'SCIENCE', 'SOCIAL', 'EXCURSION', 'ACADEMIC', 'OTHER')),
  level                   TEXT NOT NULL DEFAULT 'SCHOOL' CHECK (level IN ('SCHOOL', 'CRC', 'TALUKA', 'DISTRICT', 'STATE')),
  coordinator_staff_id    UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  boys_count              INTEGER NOT NULL DEFAULT 0 CHECK (boys_count >= 0),
  girls_count             INTEGER NOT NULL DEFAULT 0 CHECK (girls_count >= 0),
  participant_student_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  venue                   TEXT NOT NULL DEFAULT '',
  chief_guest             TEXT NOT NULL DEFAULT '',
  report_text             TEXT NOT NULL DEFAULT '',
  status                  TEXT NOT NULL DEFAULT 'COMPLETED' CHECK (status IN ('PLANNED', 'COMPLETED')),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. COMPETITION WINNERS & STUDENT ACHIEVEMENTS (સ્પર્ધા & વિજેતા નોંધ)
CREATE TABLE IF NOT EXISTS public.act_awards (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year     TEXT NOT NULL DEFAULT '2026-27',
  event_id          UUID REFERENCES public.act_events(id) ON DELETE SET NULL,
  award_date        DATE NOT NULL,
  competition_name  TEXT NOT NULL DEFAULT '',
  category          TEXT NOT NULL DEFAULT 'CULTURAL' CHECK (category IN ('NATIONAL', 'CULTURAL', 'SPORTS', 'SCIENCE', 'SOCIAL', 'EXCURSION', 'ACADEMIC', 'OTHER')),
  level             TEXT NOT NULL DEFAULT 'SCHOOL' CHECK (level IN ('SCHOOL', 'CRC', 'TALUKA', 'DISTRICT', 'STATE')),
  student_id        UUID REFERENCES public.students(id) ON DELETE SET NULL,
  student_label     TEXT NOT NULL DEFAULT '',
  rank_position     TEXT NOT NULL DEFAULT '1ST' CHECK (rank_position IN ('1ST', '2ND', '3RD', 'CONSOLATION', 'PARTICIPATION', 'SPECIAL')),
  guide_staff_id    UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  cert_no           TEXT NOT NULL DEFAULT '',
  remarks           TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. STANDALONE OMR SNAPGRADE TESTS & ANSWER KEYS (એકમ કસોટી / MCQ OMR)
CREATE TABLE IF NOT EXISTS public.omr_tests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year   TEXT NOT NULL DEFAULT '2026-27',
  test_date       DATE NOT NULL,
  title           TEXT NOT NULL DEFAULT '',
  test_type       TEXT NOT NULL DEFAULT 'UNIT_TEST' CHECK (test_type IN ('UNIT_TEST', 'WEEKLY_MCQ', 'PRACTICE', 'SCHOLARSHIP', 'PRELIM', 'OTHER')),
  class_id        UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  subject_id      UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  question_count  INTEGER NOT NULL DEFAULT 25 CHECK (question_count >= 5 AND question_count <= 100),
  options_count   INTEGER NOT NULL DEFAULT 4 CHECK (options_count IN (4, 5)),
  marks_per_q     NUMERIC(5,2) NOT NULL DEFAULT 1 CHECK (marks_per_q > 0),
  negative_mark   NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (negative_mark >= 0),
  answer_key      JSONB NOT NULL DEFAULT '[]'::jsonb,
  remarks         TEXT NOT NULL DEFAULT '',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. OMR EVALUATED STUDENT RESULTS
CREATE TABLE IF NOT EXISTS public.omr_results (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  test_id        UUID NOT NULL REFERENCES public.omr_tests(id) ON DELETE CASCADE,
  student_id     UUID REFERENCES public.students(id) ON DELETE SET NULL,
  student_name   TEXT NOT NULL DEFAULT '',
  roll_no        TEXT NOT NULL DEFAULT '',
  responses      JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_count  INTEGER NOT NULL DEFAULT 0,
  wrong_count    INTEGER NOT NULL DEFAULT 0,
  blank_count    INTEGER NOT NULL DEFAULT 0,
  score          NUMERIC(6,2) NOT NULL DEFAULT 0,
  max_score      NUMERIC(6,2) NOT NULL DEFAULT 0,
  percentage     NUMERIC(5,2) NOT NULL DEFAULT 0,
  scan_mode      TEXT NOT NULL DEFAULT 'CAMERA' CHECK (scan_mode IN ('CAMERA', 'UPLOAD', 'MANUAL')),
  evaluated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_act_events_school   ON public.act_events (school_id, academic_year, event_date);
CREATE INDEX IF NOT EXISTS idx_act_awards_school   ON public.act_awards (school_id, academic_year, student_id);
CREATE INDEX IF NOT EXISTS idx_omr_tests_school    ON public.omr_tests (school_id, academic_year, test_date);
CREATE INDEX IF NOT EXISTS idx_omr_results_school  ON public.omr_results (school_id, test_id, student_id);

-- TRIGGERS, STRICT PER-SCHOOL RLS & GRANTS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['act_events', 'act_awards', 'omr_tests', 'omr_results'] LOOP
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
