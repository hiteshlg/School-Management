-- ============================================================================
-- ALL-IN-ONE SAFE IDEMPOTENT MIGRATION (PHASES 7 TO 11 — v2.4.5)
-- Safe to run multiple times. Creates ONLY missing tables/indexes/RLS.
-- NEVER deletes or alters existing schools, classes, staff, or GR data.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


-- >>> BEGIN phase7_finance.sql <<<

-- ============================================================================
-- SECONDARY SCHOOL MANAGEMENT SUITE — PHASE 7 ADDITIVE MIGRATION
-- Module: હિસાબ સંચાલન & બિલ મેનેજમેન્ટ (Accounts, Grants, Bills, Donors, Dead Stock)
-- Accounts: CASH (રોકડ), PRINCIPAL (આચાર્ય ખાતું), SMC (SMC ખાતું)
-- Safe & Idempotent: Does NOT alter any Phase 0-6 tables.
-- Isolation: Strict Per-School RLS (auth.uid() = school_id)
-- ============================================================================

-- 1. GRANTS / FUND HEADS (Configurable per Financial Year)
CREATE TABLE IF NOT EXISTS public.fin_grants (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  financial_year    TEXT NOT NULL DEFAULT '2026-27',
  name_gu           TEXT NOT NULL DEFAULT '',
  name_en           TEXT NOT NULL DEFAULT '',
  order_ref         TEXT NOT NULL DEFAULT '',
  sanctioned_paise  BIGINT NOT NULL DEFAULT 0 CHECK (sanctioned_paise >= 0),
  opening_paise     BIGINT NOT NULL DEFAULT 0 CHECK (opening_paise >= 0),
  deadline          DATE,
  status            TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  remarks           TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. BILL VAULT (Manual Entry + Drive Link / Compressed Scan Path)
CREATE TABLE IF NOT EXISTS public.fin_bills (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  financial_year    TEXT NOT NULL DEFAULT '2026-27',
  bill_no           TEXT NOT NULL,
  bill_date         DATE NOT NULL,
  file_no           TEXT NOT NULL DEFAULT '',
  vendor            TEXT NOT NULL,
  items_summary     TEXT NOT NULL DEFAULT '',
  amount_paise      BIGINT NOT NULL CHECK (amount_paise > 0),
  grant_id          UUID REFERENCES public.fin_grants(id) ON DELETE SET NULL,
  smc_res_no        TEXT NOT NULL DEFAULT '',
  drive_url         TEXT NOT NULL DEFAULT '',
  scan_path         TEXT NOT NULL DEFAULT '',
  notes             TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Prevent duplicate vendor bill entry within the same school & financial year
CREATE UNIQUE INDEX IF NOT EXISTS uq_fin_bills_school_fy_vendor_no
  ON public.fin_bills (school_id, financial_year, lower(trim(vendor)), lower(trim(bill_no)));

-- 3. DONOR REGISTER (Cash Donations -> Ledger | In-Kind Donations -> Dead Stock)
CREATE TABLE IF NOT EXISTS public.fin_donors (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  financial_year    TEXT NOT NULL DEFAULT '2026-27',
  receipt_no        TEXT NOT NULL DEFAULT '',
  donor_date        DATE NOT NULL,
  donor_name        TEXT NOT NULL,
  village_org       TEXT NOT NULL DEFAULT '',
  mobile            TEXT NOT NULL DEFAULT '',
  donation_type     TEXT NOT NULL CHECK (donation_type IN ('CASH', 'IN_KIND')),
  amount_paise      BIGINT NOT NULL DEFAULT 0 CHECK (amount_paise >= 0),
  item_desc         TEXT NOT NULL DEFAULT '',
  occasion          TEXT NOT NULL DEFAULT '',
  account_code      TEXT NOT NULL DEFAULT '' CHECK (account_code IN ('', 'CASH', 'PRINCIPAL', 'SMC')),
  grant_id          UUID REFERENCES public.fin_grants(id) ON DELETE SET NULL,
  linked_tx_id      UUID,
  linked_asset_id   UUID,
  drive_url         TEXT NOT NULL DEFAULT '',
  remarks           TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. SINGLE IMMUTABLE LEDGER (Cash, Principal Account, SMC Account)
CREATE TABLE IF NOT EXISTS public.fin_transactions (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  financial_year    TEXT NOT NULL DEFAULT '2026-27',
  tx_date           DATE NOT NULL,
  tx_type           TEXT NOT NULL CHECK (tx_type IN ('OPENING', 'RECEIPT', 'PAYMENT', 'CONTRA', 'REVERSAL')),
  voucher_no        TEXT NOT NULL DEFAULT '',
  account_code      TEXT NOT NULL CHECK (account_code IN ('CASH', 'PRINCIPAL', 'SMC')),
  contra_to_account TEXT CHECK (contra_to_account IS NULL OR contra_to_account IN ('CASH', 'PRINCIPAL', 'SMC')),
  grant_id          UUID REFERENCES public.fin_grants(id) ON DELETE SET NULL,
  bill_id           UUID REFERENCES public.fin_bills(id) ON DELETE SET NULL,
  donor_id          UUID REFERENCES public.fin_donors(id) ON DELETE SET NULL,
  smc_res_no        TEXT NOT NULL DEFAULT '',
  mode              TEXT NOT NULL DEFAULT 'Cash' CHECK (mode IN ('Cash', 'Cheque', 'UPI', 'PFMS', 'Bank', 'Contra', 'Opening')),
  party             TEXT NOT NULL DEFAULT '',
  narration         TEXT NOT NULL DEFAULT '',
  amount_paise      BIGINT NOT NULL CHECK (amount_paise >= 0),
  reversal_of_id    UUID REFERENCES public.fin_transactions(id) ON DELETE RESTRICT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (tx_type <> 'CONTRA' OR (contra_to_account IS NOT NULL AND contra_to_account <> account_code)),
  CHECK (tx_type = 'OPENING' OR amount_paise > 0)
);

-- 5. PERMANENT DEAD STOCK REGISTER
CREATE TABLE IF NOT EXISTS public.fin_assets (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id           UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  register_page       TEXT NOT NULL DEFAULT '',
  asset_code          TEXT NOT NULL DEFAULT '',
  item_name           TEXT NOT NULL,
  category            TEXT NOT NULL DEFAULT 'Furniture',
  specs               TEXT NOT NULL DEFAULT '',
  qty                 INTEGER NOT NULL DEFAULT 1 CHECK (qty > 0),
  rate_paise          BIGINT NOT NULL DEFAULT 0 CHECK (rate_paise >= 0),
  total_paise         BIGINT NOT NULL DEFAULT 0 CHECK (total_paise >= 0),
  acquired_date       DATE NOT NULL,
  source              TEXT NOT NULL DEFAULT 'GRANT' CHECK (source IN ('GRANT', 'DONOR', 'GOVT')),
  bill_id             UUID REFERENCES public.fin_bills(id) ON DELETE SET NULL,
  donor_id            UUID REFERENCES public.fin_donors(id) ON DELETE SET NULL,
  room_location       TEXT NOT NULL DEFAULT 'Office',
  condition           TEXT NOT NULL DEFAULT 'GOOD' CHECK (condition IN ('GOOD', 'REPAIR', 'UNUSABLE', 'WRITTEN_OFF')),
  writeoff_date       DATE,
  writeoff_smc_res    TEXT NOT NULL DEFAULT '',
  last_verified_date  DATE,
  verify_status       TEXT NOT NULL DEFAULT '' CHECK (verify_status IN ('', 'VERIFIED', 'MISSING', 'NEEDS_REPAIR')),
  remarks             TEXT NOT NULL DEFAULT '',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. CONSUMABLES STOCK REGISTER (Chalk, Stationery, Lab Items)
CREATE TABLE IF NOT EXISTS public.fin_consumables (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  financial_year    TEXT NOT NULL DEFAULT '2026-27',
  entry_date        DATE NOT NULL,
  item_name         TEXT NOT NULL,
  unit              TEXT NOT NULL DEFAULT 'Nos',
  entry_type        TEXT NOT NULL CHECK (entry_type IN ('IN', 'OUT')),
  qty               NUMERIC(10,2) NOT NULL CHECK (qty > 0),
  rate_paise        BIGINT NOT NULL DEFAULT 0 CHECK (rate_paise >= 0),
  bill_id           UUID REFERENCES public.fin_bills(id) ON DELETE SET NULL,
  issued_to         TEXT NOT NULL DEFAULT '',
  remarks           TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. PASSBOOK / PHYSICAL CASH RECONCILIATION LOG
CREATE TABLE IF NOT EXISTS public.fin_reconciliations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  financial_year    TEXT NOT NULL DEFAULT '2026-27',
  account_code      TEXT NOT NULL CHECK (account_code IN ('CASH', 'PRINCIPAL', 'SMC')),
  verified_date     DATE NOT NULL,
  physical_paise    BIGINT NOT NULL DEFAULT 0,
  book_paise        BIGINT NOT NULL DEFAULT 0,
  diff_paise        BIGINT NOT NULL DEFAULT 0,
  remarks           TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_fin_grants_school_fy      ON public.fin_grants (school_id, financial_year);
CREATE INDEX IF NOT EXISTS idx_fin_bills_school_fy       ON public.fin_bills (school_id, financial_year, bill_date);
CREATE INDEX IF NOT EXISTS idx_fin_donors_school_fy      ON public.fin_donors (school_id, financial_year, donor_date);
CREATE INDEX IF NOT EXISTS idx_fin_tx_school_fy_date     ON public.fin_transactions (school_id, financial_year, tx_date);
CREATE INDEX IF NOT EXISTS idx_fin_tx_school_acc         ON public.fin_transactions (school_id, financial_year, account_code);
CREATE INDEX IF NOT EXISTS idx_fin_tx_bill               ON public.fin_transactions (school_id, bill_id);
CREATE INDEX IF NOT EXISTS idx_fin_tx_grant              ON public.fin_transactions (school_id, grant_id);
CREATE INDEX IF NOT EXISTS idx_fin_assets_school_room    ON public.fin_assets (school_id, room_location, condition);
CREATE INDEX IF NOT EXISTS idx_fin_cons_school_fy        ON public.fin_consumables (school_id, financial_year, item_name);
CREATE INDEX IF NOT EXISTS idx_fin_recon_school_fy       ON public.fin_reconciliations (school_id, financial_year, account_code);

-- TRIGGERS, STRICT PER-SCHOOL RLS & GRANTS
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'fin_grants', 'fin_bills', 'fin_donors', 'fin_transactions',
    'fin_assets', 'fin_consumables', 'fin_reconciliations'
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


-- >>> END phase7_finance.sql <<<


-- >>> BEGIN phase8_ops.sql <<<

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


-- >>> END phase8_ops.sql <<<


-- >>> BEGIN phase8_5_patch.sql <<<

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


-- >>> END phase8_5_patch.sql <<<


-- >>> BEGIN phase9_v2_academic_staff.sql <<<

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


-- >>> END phase9_v2_academic_staff.sql <<<


-- >>> BEGIN phase10_v2_committees_compoff.sql <<<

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


-- >>> END phase10_v2_committees_compoff.sql <<<


-- >>> BEGIN phase11_v23_activities_omr.sql <<<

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


-- >>> END phase11_v23_activities_omr.sql <<<


-- Force Supabase PostgREST to reload schema cache immediately
NOTIFY pgrst, 'reload schema';
