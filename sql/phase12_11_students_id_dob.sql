-- ============================================================================
-- SECONDARY SCHOOL MANAGEMENT SUITE — v2.5.1 GR OFFICIAL ID DOB MISMATCH
-- Adds optional id_card_dob column to public.students for DOB mismatch alerts.
-- 100% Safe & Idempotent: Never deletes or modifies existing student records.
-- ============================================================================

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS id_card_dob DATE;

NOTIFY pgrst, 'reload schema';
