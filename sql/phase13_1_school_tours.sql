-- ============================================================================
-- SECONDARY SCHOOL MANAGEMENT SUITE — v2.6.0 SHALA PRAVAS (SCHOOL TOURS)
-- Creates public.school_tours table with owner-only RLS.
-- 100% Safe & Idempotent: Never deletes or modifies existing tables.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.school_tours (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  academic_year TEXT NOT NULL DEFAULT '2026-27',
  tour_title TEXT NOT NULL DEFAULT '',
  from_date DATE,
  to_date DATE,
  district TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'PLANNING' CHECK (status IN ('PLANNING', 'APPROVED', 'COMPLETED')),
  tour_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_school_tours_school
  ON public.school_tours (school_id, academic_year);

ALTER TABLE public.school_tours ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS school_tours_owner_all ON public.school_tours;
CREATE POLICY school_tours_owner_all
  ON public.school_tours
  FOR ALL
  USING (school_id = auth.uid())
  WITH CHECK (school_id = auth.uid());

NOTIFY pgrst, 'reload schema';
