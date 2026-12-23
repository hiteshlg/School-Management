/* ==========================================================================
   PHASE 7 FINANCE CALCULATION & AUDIT ENGINE (INTEGER-PAISE PRECISION)
   Single Source of Truth across 3 Accounts:
     - CASH      (રોકડ)           -> CSH-001...
     - PRINCIPAL (આચાર્ય ખાતું)    -> PRN-001...
     - SMC       (SMC ખાતું)      -> SMC-001...
   Zero overlapping: Contra excluded from Income/Expense; Reversals offset
   originals cleanly; Split-grant Bills strictly capped at bill total;
   In-Kind Donations stay strictly outside Cash/Principal/SMC accounts.
   ========================================================================== */
(function (global) {
  'use strict';

  const ACCOUNTS = Object.freeze([
    { code: 'CASH',      prefix: 'CSH', icon: '💵', gu: 'રોકડ (Cash)',           en: 'Cash in Hand',      shortGu: 'રોકડ',      shortEn: 'Cash' },
    { code: 'PRINCIPAL', prefix: 'PRN', icon: '🏛️', gu: 'આચાર્ય ખાતું',         en: 'Principal Account', shortGu: 'આચાર્ય',    shortEn: 'Principal' },
    { code: 'SMC',       prefix: 'SMC', icon: '🤝', gu: 'SMC ખાતું',            en: 'SMC Account',       shortGu: 'SMC',       shortEn: 'SMC' }
  ]);

  const ACCOUNT_MAP = {};
  ACCOUNTS.forEach(function (a) { ACCOUNT_MAP[a.code] = a; });

  function getAccountMeta(code) {
    return ACCOUNT_MAP[code] || ACCOUNTS[0];
  }

  function getAccountLabel(code, lang) {
    const m = getAccountMeta(code);
    return (lang === 'en') ? m.en : m.gu;
  }

  /* ---------- INTEGER-PAISE MONEY HELPERS ---------- */
  function toPaise(val) {
    if (val === null || val === undefined || val === '') return 0;
    const cleaned = String(val).replace(/[₹,\s]/g, '');
    const num = Number(cleaned);
    if (!Number.isFinite(num)) return 0;
    return Math.round(num * 100);
  }

  function fromPaise(paise) {
    const p = Math.round(Number(paise) || 0);
    return p / 100;
  }

  function formatIndianNumber(absRupees) {
    const fixed = absRupees.toFixed(2);
    const parts = fixed.split('.');
    let intPart = parts[0];
    const decPart = parts[1];
    if (intPart.length > 3) {
      const last3 = intPart.slice(-3);
      const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
      intPart = rest + ',' + last3;
    }
    return intPart + '.' + decPart;
  }

  function fmtRs(paise, opts) {
    const o = opts || {};
    const p = Math.round(Number(paise) || 0);
    const neg = p < 0;
    const formatted = formatIndianNumber(Math.abs(p) / 100);
    const prefix = o.noSymbol ? '' : '₹';
    return (neg ? '-' : '') + prefix + formatted;
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const parts = String(iso).slice(0, 10).split('-');
    if (parts.length !== 3) return String(iso);
    return parts[2] + '-' + parts[1] + '-' + parts[0];
  }

  /* ---------- INDIAN FINANCIAL YEAR (1 APRIL - 31 MARCH) ---------- */
  function getDefaultFY(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = d.getMonth() + 1; // 1..12
    const startYear = m >= 4 ? y : (y - 1);
    return startYear + '-' + String((startYear + 1) % 100).padStart(2, '0');
  }

  function getFYOptions(stateObj) {
    const set = new Set();
    const cur = getDefaultFY();
    const curStart = parseInt(cur.slice(0, 4), 10) || 2026;
    for (let y = curStart - 2; y <= curStart + 2; y++) {
      set.add(y + '-' + String((y + 1) % 100).padStart(2, '0'));
    }
    if (stateObj) {
      ['fin_grants', 'fin_bills', 'fin_transactions', 'fin_donors', 'fin_consumables', 'fin_reconciliations'].forEach(function (tbl) {
        (stateObj[tbl] || []).forEach(function (r) {
          if (r && r.financial_year) set.add(String(r.financial_year));
        });
      });
    }
    return Array.from(set).sort().reverse();
  }

  /* ---------- SEQUENTIAL PER-ACCOUNT VOUCHER & RECEIPT NUMBERS ---------- */
  function nextVoucherNo(txList, fy, accountCode) {
    const meta = getAccountMeta(accountCode);
    const pref = meta.prefix + '-';
    let maxNum = 0;
    (txList || []).forEach(function (tx) {
      if (tx.financial_year !== fy) return;
      const v = String(tx.voucher_no || '').trim().toUpperCase();
      if (v.startsWith(pref)) {
        const n = parseInt(v.slice(pref.length), 10);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
      }
    });
    return pref + String(maxNum + 1).padStart(3, '0');
  }

  function nextDonorReceiptNo(donorList, fy) {
    const pref = 'DON-';
    let maxNum = 0;
    (donorList || []).forEach(function (d) {
      if (d.financial_year !== fy) return;
      const v = String(d.receipt_no || '').trim().toUpperCase();
      if (v.startsWith(pref)) {
        const n = parseInt(v.slice(pref.length), 10);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
      }
    });
    return pref + String(maxNum + 1).padStart(3, '0');
  }

  function findDuplicateBill(bills, fy, vendor, billNo, excludeId) {
    const vNorm = String(vendor || '').trim().toLowerCase();
    const bNorm = String(billNo || '').trim().toLowerCase();
    if (!vNorm || !bNorm) return null;
    return (bills || []).find(function (b) {
      if (b.id === excludeId) return false;
      return b.financial_year === fy &&
        String(b.vendor || '').trim().toLowerCase() === vNorm &&
        String(b.bill_no || '').trim().toLowerCase() === bNorm;
    }) || null;
  }

  /* ---------- CORE IMMUTABLE LEDGER & RECONCILIATION ENGINE ---------- */
  function computeFinanceSnapshot(dataObj, fy) {
    const grants = (dataObj.fin_grants || []).filter(function (g) { return g.financial_year === fy; });
    const bills  = (dataObj.fin_bills || []).filter(function (b) { return b.financial_year === fy; });
    const donors = (dataObj.fin_donors || []).filter(function (d) { return d.financial_year === fy; });
    const txsRaw = (dataObj.fin_transactions || []).filter(function (x) { return x.financial_year === fy; });
    const assets = (dataObj.fin_assets || []).slice();
    const cons   = (dataObj.fin_consumables || []).filter(function (c) { return c.financial_year === fy; });
    const recons = (dataObj.fin_reconciliations || []).filter(function (r) { return r.financial_year === fy; });

    // Chronological sort (OPENING first, then tx_date, then created_at)
    const txs = txsRaw.slice().sort(function (a, b) {
      const aOpen = a.tx_type === 'OPENING' ? 0 : 1;
      const bOpen = b.tx_type === 'OPENING' ? 0 : 1;
      if (aOpen !== bOpen) return aOpen - bOpen;
      const dCmp = String(a.tx_date || '').localeCompare(String(b.tx_date || ''));
      if (dCmp !== 0) return dCmp;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });

    const txById = {};
    txs.forEach(function (x) { txById[x.id] = x; });

    // Identify which original transactions have been reversed
    const reversedMap = {}; // originalId -> reversalTx
    const orphanReversals = [];
    txs.forEach(function (x) {
      if (x.tx_type === 'REVERSAL') {
        if (x.reversal_of_id && txById[x.reversal_of_id]) {
          reversedMap[x.reversal_of_id] = x;
        } else {
          orphanReversals.push(x);
        }
      }
    });

    // Account accumulators
    const acc = {};
    ACCOUNTS.forEach(function (a) {
      acc[a.code] = {
        code: a.code,
        opening: 0,
        receipts: 0,
        payments: 0,
        contraIn: 0,
        contraOut: 0,
        closing: 0
      };
    });

    // Grant accumulators
    const grantStats = {};
    grants.forEach(function (g) {
      const openP = Math.round(Number(g.opening_paise) || 0);
      grantStats[g.id] = {
        grant: g,
        sanctioned: Math.round(Number(g.sanctioned_paise) || 0),
        opening: openP,
        received: 0,
        spent: 0,
        closing: openP,
        utilPct: 0,
        daysToDeadline: null
      };
    });

    // Unallocated general pool (money not tagged to any specific grant)
    let unallocatedOpening = 0;
    let unallocatedReceived = 0;
    let unallocatedSpent = 0;

    // Bill paid accumulators
    const billPaidMap = {};
    bills.forEach(function (b) { billPaidMap[b.id] = 0; });

    // Helper: apply signed effect (+1 for normal tx, -1 when applying a REVERSAL of orig)
    function applyTxEffect(src, sign) {
      const amt = Math.round(Number(src.amount_paise) || 0) * sign;
      const a = acc[src.account_code];
      if (!a) return;

      if (src.tx_type === 'OPENING') {
        a.opening += amt;
        if (src.grant_id && grantStats[src.grant_id]) {
          // Opening tagged to grant is reflected via account opening; grant opening comes from fin_grants.opening_paise
          // To avoid double-counting between fin_grants.opening_paise and OPENING tx, we track account opening separately
          // and derive unallocated opening = totalAccountOpening - sum(grantOpening) after loop!
        }
      } else if (src.tx_type === 'RECEIPT') {
        a.receipts += amt;
        if (src.grant_id && grantStats[src.grant_id]) {
          grantStats[src.grant_id].received += amt;
        } else {
          unallocatedReceived += amt;
        }
      } else if (src.tx_type === 'PAYMENT') {
        a.payments += amt;
        if (src.grant_id && grantStats[src.grant_id]) {
          grantStats[src.grant_id].spent += amt;
        } else {
          unallocatedSpent += amt;
        }
        if (src.bill_id && Object.prototype.hasOwnProperty.call(billPaidMap, src.bill_id)) {
          billPaidMap[src.bill_id] += amt;
        }
      } else if (src.tx_type === 'CONTRA') {
        const dest = acc[src.contra_to_account];
        if (dest && src.contra_to_account !== src.account_code) {
          a.contraOut += amt;
          dest.contraIn += amt;
        }
      }
    }

    // Track per-account running balances for ledger table display
    const runningByAcc = { CASH: 0, PRINCIPAL: 0, SMC: 0 };
    let runningTotal = 0;
    const enrichedTxs = [];

    txs.forEach(function (tx) {
      let deltaByAcc = { CASH: 0, PRINCIPAL: 0, SMC: 0 };
      const amt = Math.round(Number(tx.amount_paise) || 0);

      if (tx.tx_type === 'REVERSAL') {
        const orig = tx.reversal_of_id ? txById[tx.reversal_of_id] : null;
        if (orig) {
          applyTxEffect(orig, -1);
          const oAmt = Math.round(Number(orig.amount_paise) || 0);
          if (orig.tx_type === 'OPENING' || orig.tx_type === 'RECEIPT') {
            deltaByAcc[orig.account_code] -= oAmt;
          } else if (orig.tx_type === 'PAYMENT') {
            deltaByAcc[orig.account_code] += oAmt;
          } else if (orig.tx_type === 'CONTRA' && orig.contra_to_account) {
            deltaByAcc[orig.account_code] += oAmt;
            deltaByAcc[orig.contra_to_account] -= oAmt;
          }
        }
      } else {
        applyTxEffect(tx, +1);
        if (tx.tx_type === 'OPENING' || tx.tx_type === 'RECEIPT') {
          deltaByAcc[tx.account_code] += amt;
        } else if (tx.tx_type === 'PAYMENT') {
          deltaByAcc[tx.account_code] -= amt;
        } else if (tx.tx_type === 'CONTRA' && tx.contra_to_account) {
          deltaByAcc[tx.account_code] -= amt;
          deltaByAcc[tx.contra_to_account] += amt;
        }
      }

      ACCOUNTS.forEach(function (ac) {
        runningByAcc[ac.code] += deltaByAcc[ac.code];
        runningTotal += deltaByAcc[ac.code];
      });

      enrichedTxs.push({
        tx: tx,
        isReversed: Boolean(reversedMap[tx.id]),
        reversedBy: reversedMap[tx.id] || null,
        deltaByAcc: deltaByAcc,
        runningByAcc: { CASH: runningByAcc.CASH, PRINCIPAL: runningByAcc.PRINCIPAL, SMC: runningByAcc.SMC },
        runningTotal: runningTotal
      });
    });

    // Finalize account closings & combined totals
    let totOpening = 0, totReceipts = 0, totPayments = 0, totClosing = 0, netContra = 0;
    ACCOUNTS.forEach(function (ac) {
      const a = acc[ac.code];
      a.closing = a.opening + a.receipts - a.payments + a.contraIn - a.contraOut;
      totOpening  += a.opening;
      totReceipts += a.receipts;
      totPayments += a.payments;
      totClosing  += a.closing;
      netContra   += (a.contraIn - a.contraOut);
    });

    // Finalize grant closings, utilization % and deadline countdown
    let sumGrantOpening = 0, sumGrantClosing = 0, sumGrantReceived = 0, sumGrantSpent = 0;
    const todayMs = new Date(todayIso() + 'T00:00:00').getTime();
    Object.keys(grantStats).forEach(function (gid) {
      const gs = grantStats[gid];
      gs.closing = gs.opening + gs.received - gs.spent;
      const denom = gs.opening + gs.received;
      gs.utilPct = denom > 0 ? Math.min(100, Math.round((gs.spent / denom) * 100)) : 0;
      if (gs.grant.deadline) {
        const dlMs = new Date(String(gs.grant.deadline).slice(0, 10) + 'T00:00:00').getTime();
        if (Number.isFinite(dlMs)) {
          gs.daysToDeadline = Math.round((dlMs - todayMs) / 86400000);
        }
      }
      sumGrantOpening  += gs.opening;
      sumGrantReceived += gs.received;
      sumGrantSpent    += gs.spent;
      sumGrantClosing  += gs.closing;
    });

    unallocatedOpening = totOpening - sumGrantOpening;
    const unallocatedClosing = unallocatedOpening + unallocatedReceived - unallocatedSpent;

    // Enrich Bills with live paid/remaining status
    const overpaidBills = [];
    const enrichedBills = bills.map(function (b) {
      const amt = Math.round(Number(b.amount_paise) || 0);
      const paid = Math.round(billPaidMap[b.id] || 0);
      const remaining = amt - paid;
      let status = 'PENDING';
      if (paid > amt) { status = 'OVERPAID'; overpaidBills.push(b); }
      else if (paid === amt && amt > 0) status = 'PAID';
      else if (paid > 0) status = 'PARTIAL';
      return { bill: b, amountPaise: amt, paidPaise: paid, remainingPaise: remaining, status: status };
    }).sort(function (a, b) {
      return String(b.bill.bill_date || '').localeCompare(String(a.bill.bill_date || ''));
    });

    // Unbilled payments check (active non-reversed PAYMENT >= Rs. 500 without bill_id)
    const UNBILLED_THRESHOLD_PAISE = 50000;
    const unbilledPayments = enrichedTxs.filter(function (row) {
      return row.tx.tx_type === 'PAYMENT' &&
        !row.isReversed &&
        !row.tx.bill_id &&
        Math.round(Number(row.tx.amount_paise) || 0) >= UNBILLED_THRESHOLD_PAISE;
    });

    // Consumables stock summary per item
    const consSummaryMap = {};
    cons.forEach(function (c) {
      const key = String(c.item_name || '').trim().toLowerCase() + '||' + String(c.unit || 'Nos').trim().toLowerCase();
      if (!consSummaryMap[key]) {
        consSummaryMap[key] = { item_name: c.item_name, unit: c.unit || 'Nos', qtyIn: 0, qtyOut: 0, balance: 0 };
      }
      const q = Number(c.qty) || 0;
      if (c.entry_type === 'IN') consSummaryMap[key].qtyIn += q;
      else consSummaryMap[key].qtyOut += q;
      consSummaryMap[key].balance = Math.round((consSummaryMap[key].qtyIn - consSummaryMap[key].qtyOut) * 100) / 100;
    });
    const consumablesSummary = Object.keys(consSummaryMap).map(function (k) { return consSummaryMap[k]; })
      .sort(function (a, b) { return a.item_name.localeCompare(b.item_name); });

    // Donor summary
    let donorCashTotal = 0, donorInKindTotal = 0, donorCashCount = 0, donorInKindCount = 0;
    donors.forEach(function (d) {
      const p = Math.round(Number(d.amount_paise) || 0);
      if (d.donation_type === 'CASH') { donorCashTotal += p; donorCashCount++; }
      else { donorInKindTotal += p; donorInKindCount++; }
    });

    // Dead Stock summary
    let assetActiveQty = 0, assetActiveValue = 0, assetWrittenOffCount = 0;
    assets.forEach(function (a) {
      if (a.condition === 'WRITTEN_OFF') {
        assetWrittenOffCount++;
      } else {
        assetActiveQty += (Number(a.qty) || 0);
        assetActiveValue += Math.round(Number(a.total_paise) || 0);
      }
    });

    // 4-Point Automated Reconciliation Health Strip
    const ledgerExpectedClosing = totOpening + totReceipts - totPayments;
    const check1Ok = (ledgerExpectedClosing === totClosing) && (netContra === 0);
    const check2Ok = ((sumGrantClosing + unallocatedClosing) === totClosing);
    const check3Ok = (unbilledPayments.length === 0);
    const check4Ok = (overpaidBills.length === 0 && orphanReversals.length === 0);

    const health = {
      allPassed: check1Ok && check2Ok && check3Ok && check4Ok,
      mathPassed: check1Ok && check2Ok && check4Ok,
      checks: [
        {
          id: 'ledger_balance',
          ok: check1Ok,
          gu: check1Ok ? 'રોજમેળ & કોન્ટ્રા સંતુલન બરાબર (₹0 તફાવત)' : 'રોજમેળ સંતુલનમાં તફાવત!',
          en: check1Ok ? 'Ledger & Contra balanced (₹0 diff)' : 'Ledger balance mismatch!'
        },
        {
          id: 'grant_parity',
          ok: check2Ok,
          gu: check2Ok ? 'ગ્રાન્ટ + જનરલ બેલેન્સ = 3 ખાતા કુલ' : 'ગ્રાન્ટ અને ખાતા કુલમાં તફાવત!',
          en: check2Ok ? 'Grants + General Pool = 3 Accounts Total' : 'Grant vs Account total mismatch!'
        },
        {
          id: 'unbilled_payments',
          ok: check3Ok,
          warnOnly: true,
          count: unbilledPayments.length,
          gu: check3Ok ? '₹500+ ના તમામ ખર્ચ સાથે બિલ જોડાયેલ' : (unbilledPayments.length + ' ખર્ચ (₹500+) માં બિલ લિંક બાકી'),
          en: check3Ok ? 'All ₹500+ payments linked to a Bill' : (unbilledPayments.length + ' payment(s) ≥ ₹500 missing Bill link')
        },
        {
          id: 'bill_parity',
          ok: check4Ok,
          gu: check4Ok ? 'બિલ-વાઉચર પેરિટી અને રિવર્સલ 100% ચોક્કસ' : 'બિલ ઓવરપેમેન્ટ અથવા અમાન્ય રિવર્સલ મળ્યું!',
          en: check4Ok ? 'Bill-Voucher parity & reversals 100% clean' : 'Bill overpayment or orphan reversal detected!'
        }
      ],
      unbilledPayments: unbilledPayments,
      overpaidBills: overpaidBills,
      orphanReversals: orphanReversals
    };

    return {
      fy: fy,
      accounts: acc,
      totals: {
        opening: totOpening,
        receipts: totReceipts,
        payments: totPayments,
        closing: totClosing,
        netContra: netContra
      },
      grants: Object.keys(grantStats).map(function (k) { return grantStats[k]; }),
      grantMap: grantStats,
      grantTotals: {
        opening: sumGrantOpening,
        received: sumGrantReceived,
        spent: sumGrantSpent,
        closing: sumGrantClosing,
        unallocatedOpening: unallocatedOpening,
        unallocatedClosing: unallocatedClosing
      },
      txs: enrichedTxs,
      bills: enrichedBills,
      donors: donors.slice().sort(function (a, b) { return String(b.donor_date || '').localeCompare(String(a.donor_date || '')); }),
      donorSummary: { cashTotal: donorCashTotal, inKindTotal: donorInKindTotal, cashCount: donorCashCount, inKindCount: donorInKindCount },
      assets: assets,
      assetSummary: { activeQty: assetActiveQty, activeValue: assetActiveValue, writtenOffCount: assetWrittenOffCount, totalRows: assets.length },
      consumables: cons,
      consumablesSummary: consumablesSummary,
      reconciliations: recons.slice().sort(function (a, b) { return String(b.verified_date || '').localeCompare(String(a.verified_date || '')); }),
      health: health
    };
  }

  /* ---------- BUILT-IN 8-SCENARIO AUTOMATED DIAGNOSTICS (PURE RAM) ---------- */
  function runSelfDiagnostics() {
    const fy = '2026-27';
    const results = [];
    function assertTest(nameGu, nameEn, cond, detail) {
      results.push({ nameGu: nameGu, nameEn: nameEn, pass: Boolean(cond), detail: detail || '' });
    }

    // 1. Integer-paise precision
    const pSum = toPaise('0.1') + toPaise('0.2');
    assertTest(
      '1. પૂર્ણાંક-પૈસા ગણતરી (Float ડ્રિફ્ટ મુક્ત)',
      '1. Integer-Paise Precision (Zero Float Drift)',
      pSum === 30 && fmtRs(pSum) === '₹0.30',
      '0.1 + 0.2 = ' + fmtRs(pSum)
    );

    // Build synthetic isolated ledger in RAM
    const sim = {
      fin_grants: [
        { id: 'g1', financial_year: fy, name_gu: 'કમ્પોઝિટ ગ્રાન્ટ', name_en: 'Composite Grant', opening_paise: 1000000, sanctioned_paise: 5000000 },
        { id: 'g2', financial_year: fy, name_gu: 'દાન ફંડ', name_en: 'Donation Fund', opening_paise: 0, sanctioned_paise: 0 }
      ],
      fin_bills: [
        { id: 'b1', financial_year: fy, bill_no: 'INV-101', bill_date: '2026-04-15', vendor: 'Gujarat Stationery', amount_paise: 1000000 }
      ],
      fin_donors: [
        { id: 'd1', financial_year: fy, receipt_no: 'DON-001', donor_date: '2026-04-08', donor_name: 'Patel Donor', donation_type: 'CASH', amount_paise: 500000, account_code: 'PRINCIPAL', grant_id: 'g2' },
        { id: 'd2', financial_year: fy, receipt_no: 'DON-002', donor_date: '2026-04-10', donor_name: 'Shah Donor', donation_type: 'IN_KIND', amount_paise: 400000, item_desc: '2 Ceiling Fans' }
      ],
      fin_assets: [
        { id: 'a1', item_name: 'Ceiling Fan', qty: 2, rate_paise: 200000, total_paise: 400000, acquired_date: '2026-04-10', source: 'DONOR', donor_id: 'd2', room_location: 'Std 9', condition: 'GOOD' }
      ],
      fin_transactions: [
        // 1 April Openings: Cash 2,000 + Principal 3,000 + SMC 10,000 = 15,000
        { id: 't1', financial_year: fy, tx_date: '2026-04-01', tx_type: 'OPENING', voucher_no: 'CSH-001', account_code: 'CASH', amount_paise: 200000 },
        { id: 't2', financial_year: fy, tx_date: '2026-04-01', tx_type: 'OPENING', voucher_no: 'PRN-001', account_code: 'PRINCIPAL', amount_paise: 300000 },
        { id: 't3', financial_year: fy, tx_date: '2026-04-01', tx_type: 'OPENING', voucher_no: 'SMC-001', account_code: 'SMC', amount_paise: 1000000 },
        // Grant receipt in SMC: +25,000
        { id: 't4', financial_year: fy, tx_date: '2026-04-05', tx_type: 'RECEIPT', voucher_no: 'SMC-002', account_code: 'SMC', grant_id: 'g1', amount_paise: 2500000 },
        // Cash donation receipt in Principal: +5,000 (Donation Fund)
        { id: 't5', financial_year: fy, tx_date: '2026-04-08', tx_type: 'RECEIPT', voucher_no: 'PRN-002', account_code: 'PRINCIPAL', grant_id: 'g2', donor_id: 'd1', amount_paise: 500000 },
        // Contra transfer SMC -> Cash: 4,000 (must NOT alter income/expense/grants)
        { id: 't6', financial_year: fy, tx_date: '2026-04-12', tx_type: 'CONTRA', voucher_no: 'SMC-003', account_code: 'SMC', contra_to_account: 'CASH', amount_paise: 400000 },
        // Split-Grant Bill Payment on b1 (Rs. 10,000): Rs. 6,000 from SMC Composite + Rs. 4,000 from Principal Donation
        { id: 't7', financial_year: fy, tx_date: '2026-04-16', tx_type: 'PAYMENT', voucher_no: 'SMC-004', account_code: 'SMC', grant_id: 'g1', bill_id: 'b1', amount_paise: 600000 },
        { id: 't8', financial_year: fy, tx_date: '2026-04-16', tx_type: 'PAYMENT', voucher_no: 'PRN-003', account_code: 'PRINCIPAL', grant_id: 'g2', bill_id: 'b1', amount_paise: 400000 },
        // Mistaken Cash Payment Rs. 1,500 + Immediate Reversal
        { id: 't9', financial_year: fy, tx_date: '2026-04-18', tx_type: 'PAYMENT', voucher_no: 'CSH-002', account_code: 'CASH', amount_paise: 150000 },
        { id: 't10', financial_year: fy, tx_date: '2026-04-18', tx_type: 'REVERSAL', voucher_no: 'CSH-003', account_code: 'CASH', amount_paise: 150000, reversal_of_id: 't9' }
      ],
      fin_consumables: [
        { id: 'c1', financial_year: fy, entry_date: '2026-04-11', item_name: 'Chalk Box', unit: 'Box', entry_type: 'IN', qty: 10 },
        { id: 'c2', financial_year: fy, entry_date: '2026-04-20', item_name: 'Chalk Box', unit: 'Box', entry_type: 'OUT', qty: 3 }
      ],
      fin_reconciliations: []
    };

    const snap = computeFinanceSnapshot(sim, fy);

    // 2. 3-Account balances exactness
    // Cash: 2000 + 4000 (contra in) - 1500 + 1500 (rev) = 6000
    // Principal: 3000 + 5000 - 4000 = 4000
    // SMC: 10000 + 25000 - 4000 (contra out) - 6000 = 25000
    // Total: 35000
    assertTest(
      '2. ત્રણેય ખાતાનું સચોટ બેલેન્સ (Cash / Principal / SMC)',
      '2. Exact 3-Account Closings (Cash / Principal / SMC)',
      snap.accounts.CASH.closing === 600000 &&
      snap.accounts.PRINCIPAL.closing === 400000 &&
      snap.accounts.SMC.closing === 2500000 &&
      snap.totals.closing === 3500000,
      'Cash ' + fmtRs(snap.accounts.CASH.closing) + ' | Principal ' + fmtRs(snap.accounts.PRINCIPAL.closing) + ' | SMC ' + fmtRs(snap.accounts.SMC.closing)
    );

    // 3. Contra zero-inflation check
    assertTest(
      '3. કોન્ટ્રા ટ્રાન્સફર (SMC→Cash) આવક/ખર્ચમાં ગણાતું નથી',
      '3. Contra Transfer (SMC→Cash) Zero Income/Expense Inflation',
      snap.totals.receipts === 3000000 && snap.totals.payments === 1000000 && snap.totals.netContra === 0,
      'Receipts ' + fmtRs(snap.totals.receipts) + ' | Payments ' + fmtRs(snap.totals.payments)
    );

    // 4. Split-grant bill locked at 100%
    const b1 = snap.bills[0];
    assertTest(
      '4. સ્પ્લિટ-ગ્રાન્ટ બિલ ચૂકવણી (₹6,000 + ₹4,000 = ₹10,000 PAID)',
      '4. Split-Grant Bill Parity (₹6,000 + ₹4,000 = ₹10,000 PAID)',
      b1 && b1.status === 'PAID' && b1.paidPaise === 1000000 && b1.remainingPaise === 0,
      'Status: ' + (b1 ? b1.status : 'NA') + ' | Paid: ' + fmtRs(b1 ? b1.paidPaise : 0)
    );

    // 5. Voucher reversal restores exact balance & excludes reversed from unbilled warnings
    assertTest(
      '5. વાઉચર રિવર્સલ (અફર ઓડિટ ટ્રેઇલ અને સંપૂર્ણ બેલેન્સ પુનઃસ્થાપન)',
      '5. Immutable Reversal Restores Exact Balance & Audit Trail',
      snap.accounts.CASH.closing === 600000 && snap.health.unbilledPayments.length === 0,
      'Cash restored to ' + fmtRs(snap.accounts.CASH.closing) + ', unbilled warnings: 0'
    );

    // 6. Grant vs Account parity
    assertTest(
      '6. ગ્રાન્ટ બેલેન્સ + જનરલ બેલેન્સ = 3 ખાતા કુલ',
      '6. Grants + Unallocated Balance == 3 Accounts Total',
      snap.health.mathPassed && snap.grantMap.g1.closing === 2900000 && snap.grantMap.g2.closing === 100000,
      'Composite ' + fmtRs(snap.grantMap.g1.closing) + ' + Donation ' + fmtRs(snap.grantMap.g2.closing) + ' + General ' + fmtRs(snap.grantTotals.unallocatedClosing)
    );

    // 7. In-kind donation isolated from Cash/Bank, present in Dead Stock
    assertTest(
      '7. વસ્તુ દાન (In-Kind) ખાતાને અસર કર્યા વિના ડેડસ્ટોકમાં',
      '7. In-Kind Donation Isolated from Accounts & Linked to Dead Stock',
      snap.donorSummary.inKindTotal === 400000 && snap.assetSummary.activeValue === 400000 && snap.totals.receipts === 3000000,
      'In-Kind ' + fmtRs(snap.donorSummary.inKindTotal) + ' | Dead Stock ' + fmtRs(snap.assetSummary.activeValue)
    );

    // 8. Separate account voucher sequences & Consumables balance
    const nextC = nextVoucherNo(sim.fin_transactions, fy, 'CASH');
    const nextP = nextVoucherNo(sim.fin_transactions, fy, 'PRINCIPAL');
    const nextS = nextVoucherNo(sim.fin_transactions, fy, 'SMC');
    const cBal = snap.consumablesSummary[0] ? snap.consumablesSummary[0].balance : -1;
    assertTest(
      '8. ખાતાવાર અલગ વાઉચર નંબર (CSH/PRN/SMC) & કન્ઝ્યુમેબલ સ્ટોક',
      '8. Independent Account Voucher Series & Consumables Stock',
      nextC === 'CSH-004' && nextP === 'PRN-004' && nextS === 'SMC-005' && cBal === 7,
      nextC + ' / ' + nextP + ' / ' + nextS + ' | Chalk bal: ' + cBal
    );

    return {
      allPassed: results.every(function (r) { return r.pass; }),
      passedCount: results.filter(function (r) { return r.pass; }).length,
      totalCount: results.length,
      results: results
    };
  }

  global.SS_FIN_CALC = {
    ACCOUNTS,
    getAccountMeta,
    getAccountLabel,
    toPaise,
    fromPaise,
    fmtRs,
    todayIso,
    fmtDate,
    getDefaultFY,
    getFYOptions,
    nextVoucherNo,
    nextDonorReceiptNo,
    findDuplicateBill,
    computeFinanceSnapshot,
    runSelfDiagnostics
  };
})(window);
