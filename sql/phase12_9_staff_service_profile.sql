-- ============================================================================
-- SECONDARY SCHOOL MANAGEMENT SUITE — v2.4.9 STAFF SERVICE PROFILE MIGRATION
-- Adds Govt Service IDs, Appointment/Service Dates, Duty Status & Qualifications.
-- 100% Safe & Idempotent: Never deletes or modifies existing staff records.
-- ============================================================================

ALTER TABLE public.staff
  ADD COLUMN IF NOT EXISTS photo_path            TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS dob                   DATE,
  ADD COLUMN IF NOT EXISTS gender                VARCHAR(12) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS social_category       VARCHAR(12) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS email                 TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS hrpn_no               TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS cts_teacher_code      TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pan_no                TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pran_gpf_no           TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS appointment_nature    VARCHAR(24) NOT NULL DEFAULT 'Regular',
  ADD COLUMN IF NOT EXISTS school_section        VARCHAR(16) NOT NULL DEFAULT '9-10',
  ADD COLUMN IF NOT EXISTS main_subject          TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS first_joining_date    DATE,
  ADD COLUMN IF NOT EXISTS current_joining_date  DATE,
  ADD COLUMN IF NOT EXISTS retirement_date       DATE,
  ADD COLUMN IF NOT EXISTS duty_status           VARCHAR(24) NOT NULL DEFAULT 'IN_SCHOOL',
  ADD COLUMN IF NOT EXISTS academic_qual         TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS professional_qual     TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS eligibility_exam      VARCHAR(24) NOT NULL DEFAULT 'None',
  ADD COLUMN IF NOT EXISTS eligibility_year      VARCHAR(8) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS eligibility_seat_no   TEXT NOT NULL DEFAULT '';

NOTIFY pgrst, 'reload schema';
