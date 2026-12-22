-- ============================================================================
-- SECONDARY SCHOOL MANAGEMENT & RESULT SUITE — SUPABASE SCHEMA (PHASE 0 LOCK)
-- Deployment: GitHub Pages (Zero-Build Static SPA) + Independent Supabase Project
-- Auth: 11-Digit School UDISE Code + Password (Email ON, Confirm Email OFF)
-- Isolation: Strict Per-School RLS (auth.uid() = school_id) + Private Storage
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Trigger Helper: Auto-update updated_at timestamp
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 1. SCHOOLS (Profile, Branding, Academic Year, Grading, Diagnostics, PIN)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schools (
  school_id           UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  udise_code          VARCHAR(11) NOT NULL UNIQUE CHECK (udise_code ~ '^[0-9]{11}$'),
  gseb_index_no       TEXT NOT NULL DEFAULT '',
  school_name_en      TEXT NOT NULL DEFAULT '',
  school_name_gu      TEXT NOT NULL DEFAULT '',
  subtitle_en         TEXT NOT NULL DEFAULT '',
  subtitle_gu         TEXT NOT NULL DEFAULT '',
  address_en          TEXT NOT NULL DEFAULT '',
  address_gu          TEXT NOT NULL DEFAULT '',
  principal_name_en   TEXT NOT NULL DEFAULT '',
  principal_name_gu   TEXT NOT NULL DEFAULT '',
  principal_desig_en  TEXT NOT NULL DEFAULT 'Principal',
  principal_desig_gu  TEXT NOT NULL DEFAULT 'આચાર્યશ્રી',
  logo_path           TEXT NOT NULL DEFAULT '',
  principal_sign_path TEXT NOT NULL DEFAULT '',
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  default_issue_date  DATE,
  exam_titles         JSONB NOT NULL DEFAULT '{
    "term1":  {"en": "FIRST TERM EXAMINATION",  "gu": "પ્રથમ સત્રાંત પરીક્ષા"},
    "term2":  {"en": "SECOND TERM EXAMINATION", "gu": "દ્વિતીય સત્રાંત પરીક્ષા"},
    "annual": {"en": "ANNUAL EXAMINATION",      "gu": "વાર્ષિક પરિણામ પત્રક"}
  }'::jsonb,
  vacation_note_en    TEXT NOT NULL DEFAULT '',
  vacation_note_gu    TEXT NOT NULL DEFAULT '',
  show_part_b_marks   BOOLEAN NOT NULL DEFAULT false,
  -- Marksheet A-E Grade cut-offs (%)
  grade_cutoffs       JSONB NOT NULL DEFAULT '{"A": 80, "B": 60, "C": 45, "D": 33}'::jsonb,
  -- DiagnoMark 4-Tier Diagnostic & Remedial cut-offs (%) -> below average = Needs Improvement
  diagnostic_cutoffs  JSONB NOT NULL DEFAULT '{"excellent": 80, "good": 60, "average": 40}'::jsonb,
  -- Smart Remark Templates supporting {strong} and {weak} placeholders
  remark_templates    JSONB NOT NULL DEFAULT '{
    "en": {
      "excellent": "Outstanding work! Strong mastery in {strong}. Keep it up.",
      "good": "Good performance overall. Strong in {strong}; practice {weak} more.",
      "average": "Satisfactory effort. Focused revision in {weak} is recommended.",
      "needs_improvement": "Needs dedicated remedial support, especially in {weak}."
    },
    "gu": {
      "excellent": "ઉત્તમ દેખાવ! {strong} માં ખૂબ સારી પકડ છે. આમ જ આગળ વધો.",
      "good": "સારું પ્રદર્શન. {strong} માં સારું છે; {weak} માં વધુ મહાવરો કરો.",
      "average": "મધ્યમ પ્રયત્ન. સુધારા માટે {weak} માં ખાસ પુનરાવર્તન જરૂરી છે.",
      "needs_improvement": "ખાસ કરીને {weak} માં ઉપચારાત્મક માર્ગદર્શન અને નિયમિત મહાવરાની જરૂર છે."
    }
  }'::jsonb,
  pin_enabled         BOOLEAN NOT NULL DEFAULT false,
  pin_hash            TEXT NOT NULL DEFAULT '',
  pin_protected_tabs  JSONB NOT NULL DEFAULT '["gr", "lc", "setting"]'::jsonb,
  last_backup_at      TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. STAFF DIRECTORY (Teachers, Signatures, Weekly Timetable Period Limits)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.staff (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name_en             TEXT NOT NULL,
  name_gu             TEXT NOT NULL DEFAULT '',
  designation_en      TEXT NOT NULL DEFAULT 'Assistant Teacher',
  designation_gu      TEXT NOT NULL DEFAULT 'શિક્ષણ સહાયક',
  mobile              TEXT NOT NULL DEFAULT '',
  weekly_period_limit INTEGER NOT NULL DEFAULT 36 CHECK (weekly_period_limit BETWEEN 1 AND 48),
  signature_path      TEXT NOT NULL DEFAULT '',
  is_active           BOOLEAN NOT NULL DEFAULT true,
  sort_order          INTEGER NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. CLASSES (Dynamic 9-12, Div A-E, Stream, Per-Class Default Exam Totals)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.classes (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  standard            VARCHAR(4) NOT NULL CHECK (standard IN ('9', '10', '11', '12')),
  division            VARCHAR(4) NOT NULL DEFAULT 'A',
  stream              VARCHAR(16) NOT NULL DEFAULT '' CHECK (stream IN ('', 'Arts', 'Commerce', 'Science')),
  class_teacher_id    UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  -- Class-level default exam totals & pass marks (overridable per Subject x Exam in class_subject_map)
  t1_max              INTEGER NOT NULL DEFAULT 50  CHECK (t1_max > 0),
  t1_pass             INTEGER NOT NULL DEFAULT 17  CHECK (t1_pass >= 0),
  t2_max              INTEGER NOT NULL DEFAULT 50  CHECK (t2_max > 0),
  t2_pass             INTEGER NOT NULL DEFAULT 17  CHECK (t2_pass >= 0),
  ann_written_max     INTEGER NOT NULL DEFAULT 80  CHECK (ann_written_max > 0),
  ann_internal_max    INTEGER NOT NULL DEFAULT 20  CHECK (ann_internal_max >= 0),
  ann_total_pass      INTEGER NOT NULL DEFAULT 33  CHECK (ann_total_pass >= 0),
  sort_order          INTEGER NOT NULL DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year, standard, division, stream)
);

-- ============================================================================
-- 4. SUBJECTS (Part A/B, Timetable Priority 1-4, Inline Default Section A-E)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.subjects (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name_en               TEXT NOT NULL,
  name_gu               TEXT NOT NULL DEFAULT '',
  part                  CHAR(1) NOT NULL DEFAULT 'A' CHECK (part IN ('A', 'B')),
  is_core               BOOLEAN NOT NULL DEFAULT true,
  priority              INTEGER NOT NULL DEFAULT 0 CHECK (priority BETWEEN 0 AND 4),
  weekly_limit          INTEGER NOT NULL DEFAULT 6 CHECK (weekly_limit BETWEEN 1 AND 44),
  slot_rule             VARCHAR(16) NOT NULL DEFAULT 'normal' CHECK (slot_rule IN ('normal', 'last_two', 'strict_last')),
  -- Default inline Section A-E skill tags & mode ("sections" | "direct"; NO separate Blueprints tab)
  -- Example: {
  --   "mode": "sections",
  --   "sections": {
  --     "A": {"enabled": true, "tag": "Objectives", "max": 10},
  --     "B": {"enabled": true, "tag": "Comprehension", "max": 10},
  --     "C": {"enabled": true, "tag": "Grammar", "max": 10},
  --     "D": {"enabled": true, "tag": "Writing", "max": 10},
  --     "E": {"enabled": true, "tag": "Long Answers", "max": 10}
  --   }
  -- }
  default_section_rules JSONB NOT NULL DEFAULT '{"mode": "direct", "sections": {}}'::jsonb,
  sort_order            INTEGER NOT NULL DEFAULT 0,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. CLASS x SUBJECT x EXAM MATRIX & TEACHER MAPPING
-- Supports differing subject total marks, pass marks, internal marks, and
-- Section A-E splits independently for EVERY (Class x Subject x Exam)!
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.class_subject_map (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id              UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  class_id               UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  subject_id             UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  teacher_id             UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  weekly_limit_override  INTEGER CHECK (weekly_limit_override IS NULL OR weekly_limit_override BETWEEN 1 AND 44),
  -- Per (Class x Subject x Exam) rules keyed by "term1", "term2", "annual".
  -- Any omitted key falls back cleanly to classes.{t1,t2,ann}_* + subjects.default_section_rules.
  -- Structure per exam key:
  -- {
  --   "term1":  { "mode": "sections"|"direct", "written_max": 50, "pass_marks": 17, "sections": {"A":{"enabled":true,"tag":"...","max":10}, ...} },
  --   "term2":  { "mode": "sections"|"direct", "written_max": 80, "pass_marks": 27, "sections": {...} },
  --   "annual": { "mode": "sections"|"direct", "written_max": 80, "internal_max": 20, "pass_marks": 33, "sections": {...} }
  -- }
  exam_rules             JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, class_id, subject_id)
);

-- ============================================================================
-- 6. TIMETABLES (Bell Timings, Recesses, Priority 1-4 Generated Grids)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.timetables (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  timing_config       JSONB NOT NULL DEFAULT '{}'::jsonb,
  auto_gen_mode       VARCHAR(24) NOT NULL DEFAULT 'default_varied' CHECK (auto_gen_mode IN ('default_varied', 'same_weekdays')),
  grid_data           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year)
);

-- ============================================================================
-- 7. STUDENTS — MASTER GR REGISTER (Single Source of Truth for GR, Exam, Result)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.students (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gr_no               TEXT NOT NULL,
  status              VARCHAR(16) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'draft', 'lc_issued', 'passed_out')),
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  class_id            UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  standard            VARCHAR(4) NOT NULL DEFAULT '9' CHECK (standard IN ('9', '10', '11', '12')),
  stream              VARCHAR(16) NOT NULL DEFAULT '' CHECK (stream IN ('', 'Arts', 'Commerce', 'Science')),
  division            VARCHAR(4) NOT NULL DEFAULT 'A',
  roll_no             TEXT NOT NULL DEFAULT '',
  photo_path          TEXT NOT NULL DEFAULT '', -- Private Storage: {school_id}/students/{id}.jpg
  -- Section 1: Basic Details
  full_name_gu        TEXT NOT NULL DEFAULT '',
  full_name_en        TEXT NOT NULL DEFAULT '',
  gender              VARCHAR(8) NOT NULL DEFAULT '' CHECK (gender IN ('', 'Boy', 'Girl')),
  father_name         TEXT NOT NULL DEFAULT '',
  -- Section 2: GR & Birth Details
  dob                 DATE,
  birth_place         TEXT NOT NULL DEFAULT '',
  admission_date      DATE,
  admission_source    VARCHAR(24) NOT NULL DEFAULT 'parent_application' CHECK (admission_source IN ('opening', 'parent_application', 'other_school_lc', 'rte_age')),
  admitted_std        VARCHAR(4) NOT NULL DEFAULT '',
  admitted_div        VARCHAR(4) NOT NULL DEFAULT '',
  previous_school     TEXT NOT NULL DEFAULT '',
  native_place        TEXT NOT NULL DEFAULT '',
  mother_tongue       TEXT NOT NULL DEFAULT 'ગુજરાતી',
  birthmark           TEXT NOT NULL DEFAULT '',
  fee_exemption       TEXT NOT NULL DEFAULT 'No',
  -- Section 3: Official IDs
  aadhaar_no          TEXT NOT NULL DEFAULT '',
  child_uid           TEXT NOT NULL DEFAULT '',
  apaar_id            TEXT NOT NULL DEFAULT '',
  pen_id              TEXT NOT NULL DEFAULT '',
  -- Section 4: Family Details
  father_first_name   TEXT NOT NULL DEFAULT '',
  grandfather_name    TEXT NOT NULL DEFAULT '',
  father_occupation   TEXT NOT NULL DEFAULT '',
  mother_full_name    TEXT NOT NULL DEFAULT '',
  mother_occupation   TEXT NOT NULL DEFAULT '',
  -- Section 5: Contact & Address
  contact_no          TEXT NOT NULL DEFAULT '',
  mother_mobile       TEXT NOT NULL DEFAULT '',
  email               TEXT NOT NULL DEFAULT '',
  address             TEXT NOT NULL DEFAULT '',
  village_city        TEXT NOT NULL DEFAULT '',
  pincode             TEXT NOT NULL DEFAULT '',
  -- Section 6: Caste & Health (Drives GR Tarij & જાતિવાર પરિણામ)
  category            VARCHAR(8) NOT NULL DEFAULT '' CHECK (category IN ('', 'SC', 'ST', 'OBC', 'GEN')),
  caste               TEXT NOT NULL DEFAULT '',
  sub_caste           TEXT NOT NULL DEFAULT '',
  religion            TEXT NOT NULL DEFAULT '',
  minority_status     VARCHAR(4) NOT NULL DEFAULT 'No' CHECK (minority_status IN ('Yes', 'No')),
  blood_group         VARCHAR(6) NOT NULL DEFAULT '',
  height_cm           TEXT NOT NULL DEFAULT '',
  weight_kg           TEXT NOT NULL DEFAULT '',
  -- Section 7: Bank & Scholarship Details
  bank_name           TEXT NOT NULL DEFAULT '',
  bank_branch         TEXT NOT NULL DEFAULT '',
  ifsc_code           TEXT NOT NULL DEFAULT '',
  account_holder_name TEXT NOT NULL DEFAULT '',
  account_no          TEXT NOT NULL DEFAULT '',
  ration_card_no      TEXT NOT NULL DEFAULT '',
  -- Section 8: Board & LC Lifecycle
  board_seat_no       TEXT NOT NULL DEFAULT '',
  board_reg_no        TEXT NOT NULL DEFAULT '',
  lc_no               TEXT NOT NULL DEFAULT '',
  leaving_date        DATE,
  leaving_reason      TEXT NOT NULL DEFAULT '',
  leaving_category    VARCHAR(24) NOT NULL DEFAULT '' CHECK (leaving_category IN ('', 'lc_issued', 'continuous_absence', 'death_accidental', 'dropout')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, gr_no)
);

-- ============================================================================
-- 8. GR TARIJ OVERRIDES (Per Academic Year, 31st July / Today Cutoff)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tarij_overrides (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year       TEXT NOT NULL,
  cutoff_mode         VARCHAR(12) NOT NULL DEFAULT 'july31' CHECK (cutoff_mode IN ('july31', 'today')),
  row_overrides       JSONB NOT NULL DEFAULT '{}'::jsonb,
  remarks             TEXT NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year)
);

-- ============================================================================
-- 9. EXAM PLANNING MODULE (Strictly Independent from res_marks)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.res_exam_plans (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  exam_type           VARCHAR(12) NOT NULL CHECK (exam_type IN ('term1', 'term2', 'annual')),
  timetable_rows      JSONB NOT NULL DEFAULT '[]'::jsonb,
  rooms_config        JSONB NOT NULL DEFAULT '[]'::jsonb,
  seating_map         JSONB NOT NULL DEFAULT '[]'::jsonb,
  invigilation_duties JSONB NOT NULL DEFAULT '[]'::jsonb,
  paper_checking      JSONB NOT NULL DEFAULT '[]'::jsonb,
  exam_attendance     JSONB NOT NULL DEFAULT '{}'::jsonb,
  hall_ticket_notes   TEXT NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year, exam_type)
);

-- ============================================================================
-- 10. RESULT & SECTION-FIRST MARKS (Strictly Independent from res_exam_plans)
-- Blank (NULL) vs Zero (0.0) vs Absent (is_absent = true) strictly distinct.
-- Supports 0.5 marks across Sections A-E, Direct Total, and Annual Internal.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.res_marks (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  exam_type           VARCHAR(12) NOT NULL CHECK (exam_type IN ('term1', 'term2', 'annual')),
  class_id            UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_id          UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  subject_id          UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  sec_a               NUMERIC(5,1) CHECK (sec_a IS NULL OR sec_a >= 0),
  sec_b               NUMERIC(5,1) CHECK (sec_b IS NULL OR sec_b >= 0),
  sec_c               NUMERIC(5,1) CHECK (sec_c IS NULL OR sec_c >= 0),
  sec_d               NUMERIC(5,1) CHECK (sec_d IS NULL OR sec_d >= 0),
  sec_e               NUMERIC(5,1) CHECK (sec_e IS NULL OR sec_e >= 0),
  direct_obtained     NUMERIC(5,1) CHECK (direct_obtained IS NULL OR direct_obtained >= 0),
  internal_obtained   NUMERIC(5,1) CHECK (internal_obtained IS NULL OR internal_obtained >= 0),
  is_absent           BOOLEAN NOT NULL DEFAULT false,
  remark              TEXT NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year, exam_type, student_id, subject_id)
);

-- ============================================================================
-- 11. RESULT STUDENT META (Per-Exam Attendance, Issue Date, Overall Remark)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.res_student_meta (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year       TEXT NOT NULL DEFAULT '2026-27',
  exam_type           VARCHAR(12) NOT NULL CHECK (exam_type IN ('term1', 'term2', 'annual')),
  student_id          UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  present_days        INTEGER CHECK (present_days IS NULL OR present_days >= 0),
  working_days        INTEGER CHECK (working_days IS NULL OR working_days >= 0),
  issue_date          DATE,
  overall_remark      TEXT NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (school_id, academic_year, exam_type, student_id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_staff_school          ON public.staff (school_id);
CREATE INDEX IF NOT EXISTS idx_classes_school_yr     ON public.classes (school_id, academic_year);
CREATE INDEX IF NOT EXISTS idx_subjects_school       ON public.subjects (school_id);
CREATE INDEX IF NOT EXISTS idx_csm_school_class      ON public.class_subject_map (school_id, class_id);
CREATE INDEX IF NOT EXISTS idx_students_school_cls   ON public.students (school_id, standard, division, status);
CREATE INDEX IF NOT EXISTS idx_students_school_gr    ON public.students (school_id, gr_no);
CREATE INDEX IF NOT EXISTS idx_exam_plans_lookup     ON public.res_exam_plans (school_id, academic_year, exam_type);
CREATE INDEX IF NOT EXISTS idx_res_marks_lookup      ON public.res_marks (school_id, academic_year, exam_type, class_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_res_marks_student     ON public.res_marks (school_id, academic_year, student_id);
CREATE INDEX IF NOT EXISTS idx_res_meta_lookup       ON public.res_student_meta (school_id, academic_year, exam_type);

-- ============================================================================
-- TRIGGERS, STRICT PER-SCHOOL RLS & LEAST-PRIVILEGE GRANTS
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'schools', 'staff', 'classes', 'subjects', 'class_subject_map',
    'timetables', 'students', 'tarij_overrides', 'res_exam_plans',
    'res_marks', 'res_student_meta'
  ] LOOP
    -- Updated-at trigger
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      tbl, tbl
    );

    -- Enable & Force RLS
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', tbl);

    -- Policies (strict per-school isolation)
    EXECUTE format('DROP POLICY IF EXISTS "school_isolation_select" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "school_isolation_insert" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "school_isolation_update" ON public.%I;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "school_isolation_delete" ON public.%I;', tbl);

    EXECUTE format('CREATE POLICY "school_isolation_select" ON public.%I FOR SELECT TO authenticated USING (auth.uid() = school_id);', tbl);
    EXECUTE format('CREATE POLICY "school_isolation_insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = school_id);', tbl);
    EXECUTE format('CREATE POLICY "school_isolation_update" ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = school_id) WITH CHECK (auth.uid() = school_id);', tbl);
    EXECUTE format('CREATE POLICY "school_isolation_delete" ON public.%I FOR DELETE TO authenticated USING (auth.uid() = school_id);', tbl);

    -- Least-privilege table grants
    EXECUTE format('REVOKE ALL ON public.%I FROM anon;', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated;', tbl);
  END LOOP;
END $$;

-- ============================================================================
-- PRIVATE SUPABASE STORAGE BUCKET & PER-SCHOOL FOLDER RLS
-- Folder paths:
--   {school_id}/students/{student_id}.jpg
--   {school_id}/branding/logo.png
--   {school_id}/branding/principal-sign.png
--   {school_id}/signatures/{staff_id}.png
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'school-assets',
  'school-assets',
  false,
  1572864, -- 1.5 MB per image
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "school_assets_select" ON storage.objects;
DROP POLICY IF EXISTS "school_assets_insert" ON storage.objects;
DROP POLICY IF EXISTS "school_assets_update" ON storage.objects;
DROP POLICY IF EXISTS "school_assets_delete" ON storage.objects;

CREATE POLICY "school_assets_select"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'school-assets' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "school_assets_insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'school-assets' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "school_assets_update"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'school-assets' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'school-assets' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "school_assets_delete"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'school-assets' AND (storage.foldername(name))[1] = auth.uid()::text);
