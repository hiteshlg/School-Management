-- Phase 8.5 v1.2.1 — Additive Stabilisation & Completion Migration
-- ============================================================================
-- Adds 4 clean tables to complete Class Performance (#14) & Principal Desk (#17):
--   1. cls_performance — Overall Class Grading (Cleanliness, Behaviour, Assembly,
--                        Notebooks, Student Achievements + Result/Attendance rollup)
--   2. prn_notices     — Saved & Printable 4-Type Official Notices
--                        (TEACHER, SCHOOL, CLASS, PARENT)
--   3. prn_visitors    — Official Visitor Register (મુલાકાતી રજીસ્ટર)
--   4. prn_movements   — Official Staff Movement Register (મૂવમેન્ટ રજીસ્ટર)
-- Safe & Idempotent: Does NOT alter any Phase 0-8 tables.
-- Isolation: Strict Per-School RLS (auth.uid() = school_id)
-- ============================================================================

-- 1. CLASS OVERALL PERFORMANCE & GRADING
CREATE TABLE IF NOT EXISTS public.cls_performance (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id            UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year        TEXT NOT NULL DEFAULT '2026-27',
  class_id             UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  eval_date            DATE NOT NULL,
  period_label         TEXT NOT NULL DEFAULT '',
  cleanliness_score    INTEGER NOT NULL DEFAULT 8 CHECK (cleanliness_score BETWEEN 0 AND 10),
  behaviour_score      INTEGER NOT NULL DEFAULT 8 CHECK (behaviour_score BETWEEN 0 AND 10),
  assembly_score       INTEGER NOT NULL DEFAULT 8 CHECK (assembly_score BETWEEN 0 AND 10),
  homework_score       INTEGER NOT NULL DEFAULT 8 CHECK (homework_score BETWEEN 0 AND 10),
  achievement_score    INTEGER NOT NULL DEFAULT 8 CHECK (achievement_score BETWEEN 0 AND 10),
  achievements_text    TEXT NOT NULL DEFAULT '',
  remarks              TEXT NOT NULL DEFAULT '',
  overall_grade        TEXT NOT NULL DEFAULT 'A' CHECK (overall_grade IN ('A+', 'A', 'B', 'C')),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. PRINCIPAL DESK: SAVED & PRINTABLE 4-TYPE NOTICES
CREATE TABLE IF NOT EXISTS public.prn_notices (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  notice_no      TEXT NOT NULL DEFAULT '',
  notice_date    DATE NOT NULL,
  notice_type    TEXT NOT NULL DEFAULT 'SCHOOL' CHECK (notice_type IN ('TEACHER', 'SCHOOL', 'CLASS', 'PARENT')),
  target_label   TEXT NOT NULL DEFAULT '',
  subject        TEXT NOT NULL DEFAULT '',
  body_text      TEXT NOT NULL DEFAULT '',
  issued_by      TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. PRINCIPAL DESK: VISITOR REGISTER (મુલાકાતી રજીસ્ટર)
CREATE TABLE IF NOT EXISTS public.prn_visitors (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  visit_date     DATE NOT NULL,
  visitor_name   TEXT NOT NULL DEFAULT '',
  mobile         TEXT NOT NULL DEFAULT '',
  org_desig      TEXT NOT NULL DEFAULT '',
  purpose        TEXT NOT NULL DEFAULT '',
  in_time        TEXT NOT NULL DEFAULT '',
  out_time       TEXT NOT NULL DEFAULT '',
  remarks        TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. PRINCIPAL DESK: STAFF MOVEMENT REGISTER (મૂવમેન્ટ રજીસ્ટર)
CREATE TABLE IF NOT EXISTS public.prn_movements (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year  TEXT NOT NULL DEFAULT '2026-27',
  move_date      DATE NOT NULL,
  staff_id       UUID REFERENCES public.staff(id) ON DELETE SET NULL,
  staff_name     TEXT NOT NULL DEFAULT '',
  reason         TEXT NOT NULL DEFAULT '',
  out_time       TEXT NOT NULL DEFAULT '',
  in_time        TEXT NOT NULL DEFAULT '',
  status         TEXT NOT NULL DEFAULT 'OUT' CHECK (status IN ('OUT', 'RETURNED')),
  remarks        TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_cls_perf_school_cls     ON public.cls_performance (school_id, class_id, eval_date);
CREATE INDEX IF NOT EXISTS idx_prn_notices_school_type ON public.prn_notices (school_id, notice_type, notice_date);
CREATE INDEX IF NOT EXISTS idx_prn_vis_school_date     ON public.prn_visitors (school_id, visit_date);
CREATE INDEX IF NOT EXISTS idx_prn_mov_school_date     ON public.prn_movements (school_id, move_date);

-- TRIGGERS, STRICT PER-SCHOOL RLS & GRANTS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'cls_performance', 'prn_notices', 'prn_visitors', 'prn_movements'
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
