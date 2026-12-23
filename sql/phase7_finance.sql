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
