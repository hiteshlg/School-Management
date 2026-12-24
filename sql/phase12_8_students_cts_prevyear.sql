-- ============================================================================
-- SECONDARY SCHOOL MANAGEMENT SUITE — v2.4.8 ADDITIVE STUDENTS COLUMNS
-- Adds CTS Official ID Name, BPL/AAY, NCC/NSS/Scouts, Free Bicycle,
-- and Previous Year Attendance & Result % (Hybrid Auto-Pull + Manual).
-- 100% Safe & Idempotent: Never deletes or modifies existing student records.
-- ============================================================================

ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS id_card_name         TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS bpl_status           VARCHAR(12) NOT NULL DEFAULT 'None',
  ADD COLUMN IF NOT EXISTS ncc_nss              VARCHAR(16) NOT NULL DEFAULT 'None',
  ADD COLUMN IF NOT EXISTS free_bicycle         VARCHAR(4) NOT NULL DEFAULT 'No',
  ADD COLUMN IF NOT EXISTS prev_year_attendance TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS prev_year_pct        TEXT NOT NULL DEFAULT '';

NOTIFY pgrst, 'reload schema';
