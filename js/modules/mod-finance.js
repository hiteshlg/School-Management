/* ==========================================================================
   MODULE 7: FINANCE & BILL MANAGEMENT (હિસાબ સંચાલન & બિલ મેનેજમેન્ટ)
   3 Fixed Accounts: CASH (રોકડ), PRINCIPAL (આચાર્ય ખાતું), SMC (SMC ખાતું)
   7 Sub-Tabs: Overview | Cashbook | Grants | Bill Vault | Donors | Dead Stock | Audit
   Zero prefilled demo data. Integer-paise math. 100% Native Suite UI.
   ========================================================================== */
(function (global) {
  'use strict';

  let viewMode = 'hub'; // 'hub' | 'section'
  let activeTab = 'overview'; // overview | ledger | grants | bills | donors | deadstock | audit

  function ensureUnifiedTileStyles() {
    if (document.getElementById('ss-unified-tiles-css')) return;
    const style = document.createElement('style');
    style.id = 'ss-unified-tiles-css';
    style.textContent =
      '.ss-ws-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 15px;border-radius:16px;background:linear-gradient(135deg,#1E3A5F 0%,#0F766E 100%);color:#FFFFFF;box-shadow:0 4px 14px rgba(30,58,95,0.14);}' +
      '.ss-ws-title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#FFFFFF;margin:0;line-height:1.25;min-width:0;}' +
      '.ss-ws-controls{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;}' +
      '.ss-ws-select{height:36px;border-radius:10px;border:none;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;min-width:140px;max-width:250px;cursor:pointer;}' +
      '.ss-sec-bar{display:flex;align-items:center;gap:10px;padding:9px 13px;border-radius:14px;background:#FFFFFF;border:1.5px solid #CBD5E1;box-shadow:0 2px 8px rgba(15,23,42,0.05);}' +
      '.ss-sec-select{height:38px;border-radius:10px;border:1.5px solid #0F766E;font-size:13.5px;font-weight:700;padding:0 12px;background:#F0FDFA;color:#1E3A5F;flex:1;min-width:0;cursor:pointer;}' +
      '.ss-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px;}' +
      '.ss-hub-tile{appearance:none;background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:18px;padding:22px 14px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:11px;cursor:pointer;transition:transform 0.16s ease,box-shadow 0.16s ease,border-color 0.16s ease;font-family:inherit;min-height:178px;width:100%;}' +
      '.ss-hub-tile:hover{transform:translateY(-3px);border-color:#1E3A5F;box-shadow:0 10px 24px rgba(30,58,95,0.10);}' +
      '.ss-hub-tile:active{transform:translateY(0);}' +
      '.ss-hub-circle{width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:27px;line-height:1;box-shadow:0 6px 14px rgba(15,23,42,0.12);flex-shrink:0;}' +
      '.ss-hub-name{font-size:14.2px;font-weight:700;color:#1E3A5F;line-height:1.32;}' +
      '.ss-hub-pill{font-size:11.8px;font-weight:600;color:#0F766E;background:#F0FDFA;border:1px solid #CCFBF1;padding:3px 11px;border-radius:999px;font-variant-numeric:tabular-nums;}' +
      '.ss-hub-pill.is-warn{color:#92400E;background:#FFFBEB;border-color:#FDE68A;}' +
      '.ss-hub-pill.is-danger{color:#B91C1C;background:#FEF2F2;border-color:#FECACA;}' +
      '@media (max-width:640px){.ss-ws-bar{padding:10px 12px;gap:8px;}.ss-ws-title.hide-mob{display:none;}.ss-ws-controls.full-mob{width:100%;}.ss-ws-controls.full-mob .ss-ws-select{flex:1;min-width:0;max-width:none;}.ss-sec-bar{padding:8px 10px;gap:8px;}}' +
      '@media (max-width:540px){.ss-hub-grid{grid-template-columns:repeat(2,1fr);gap:12px;}.ss-hub-tile{padding:16px 10px 14px;min-height:158px;gap:8px;}.ss-hub-circle{width:54px;height:54px;font-size:23px;}.ss-hub-name{font-size:13px;}.ss-hub-pill{font-size:11px;padding:2.5px 9px;}}';
    document.head.appendChild(style);
  }
  let selectedFY = '';
  let ledgerAccFilter = 'ALL'; // ALL | CASH | PRINCIPAL | SMC
  let ledgerTypeFilter = 'ALL';
  let ledgerSearch = '';
  let billStatusFilter = 'ALL';
  let billSearch = '';
  let deadStockSub = 'permanent'; // permanent | consumables
  let assetRoomFilter = 'ALL';
  let assetRegFilter = 'ALL';   // ALL | DSR | SSA
  let assetCatFilter = 'ALL';
  let assetCondFilter = 'ALL';
  let assetSearch = '';

  const DS_CAT_PREFIX = { Furniture: 'F', Electronics: 'E', Lab: 'L', Sports: 'S', Library: 'B', Other: 'O' };

  function getAssetRegType(a) {
    return /^SSA/i.test(String((a && a.asset_code) || '').trim()) ? 'SSA' : 'DSR';
  }

  function nextAssetCode(assets, regType, category) {
    const reg = regType === 'SSA' ? 'SSA' : 'DSR';
    const cp = DS_CAT_PREFIX[category] || 'O';
    const pref = reg + '/' + cp + '/';
    let maxN = 0;
    (assets || []).forEach(function (a) {
      const code = String(a.asset_code || '').trim().toUpperCase();
      if (code.indexOf(pref) === 0) {
        const n = parseInt(code.slice(pref.length), 10);
        if (Number.isFinite(n) && n > maxN) maxN = n;
      }
    });
    return pref + String(maxN + 1).padStart(2, '0');
  }

  function getSuggestedRooms(st) {
    const set = new Set(['Office', 'Staff Room', 'Computer Lab', 'Science Lab', 'Library', 'Store Room', 'Hall']);
    (st.classes || []).forEach(function (c) {
      set.add('Std ' + c.standard + (c.division ? ('-' + c.division) : ''));
    });
    (st.fin_assets || []).forEach(function (a) {
      if (a.room_location) set.add(a.room_location);
    });
    return Array.from(set).sort();
  }

  function findRoomTeacherName(st, roomName) {
    if (!roomName || !st) return '';
    const norm = String(roomName).trim().toLowerCase();
    const cls = (st.classes || []).find(function (c) {
      const lblEn = ('std ' + c.standard + (c.division ? ('-' + c.division) : '')).toLowerCase();
      const lblShort = (c.standard + (c.division ? ('-' + c.division) : '')).toLowerCase();
      const lblGu = ('ધોરણ ' + c.standard + (c.division ? ('-' + c.division) : '')).toLowerCase();
      return norm === lblEn || norm === lblShort || norm === lblGu;
    });
    if (!cls || !cls.class_teacher_id) return '';
    const tr = (st.staff || []).find(function (t) { return t.id === cls.class_teacher_id; });
    return tr ? pickBi(tr.name_en, tr.name_gu) : '';
  }
  let lastDiagResult = null;
  let hostEl = null;

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }

  function getFY(st) {
    if (!selectedFY) selectedFY = global.SS_FIN_CALC.getDefaultFY();
    return selectedFY;
  }

  function getFinLocks(st) {
    const raw = st && st.school && st.school.exam_titles && st.school.exam_titles._fin_locks;
    return (raw && typeof raw === 'object') ? raw : { months: [], fys: [] };
  }

  function saveFinLocks(st, nextLocks) {
    const curTitles = Object.assign({}, (st && st.school && st.school.exam_titles) || {});
    curTitles._fin_locks = nextLocks;
    global.SS_STORE.updateSchool({ exam_titles: curTitles });
  }

  function isFinanceDateLocked(st, isoDate, fy) {
    const locks = getFinLocks(st);
    const ym = String(isoDate || '').slice(0, 7);
    if (fy && Array.isArray(locks.fys) && locks.fys.includes(fy)) {
      return { locked: true, reason: 'FY ' + fy };
    }
    if (ym && Array.isArray(locks.months) && locks.months.includes(ym)) {
      return { locked: true, reason: ym };
    }
    return { locked: false, reason: '' };
  }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  /* ---------- MAIN RENDER ---------- */
  function render(container) {
    hostEl = container;
    ensureUnifiedTileStyles();
    const st = global.SS_STORE.getState();
    if (!st) return;

    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const fyOpts = calc.getFYOptions(st);
    const snap = calc.computeFinanceSnapshot(st, fy);
    const gu = isGu();

    const pendingBills = snap.bills.filter(function (b) { return b.status !== 'PAID'; }).length;
    const healthOk = snap.health.allPassed;
    const mathOk = snap.health.mathPassed;

    const tabs = [
      { id: 'overview',  icon: '📊', color: '#1E3A5F', label: gu ? 'સારાંશ & PDF' : 'Overview & PDF', pill: calc.fmtRs(snap.totals.closing) },
      { id: 'ledger',    icon: '📒', color: '#0F766E', label: gu ? 'રોજમેળ (Cashbook)' : 'Cashbook', pill: snap.txs.length + (gu ? ' વાઉચર' : ' Vouchers') },
      { id: 'grants',    icon: '🏛️', color: '#2563EB', label: gu ? 'ગ્રાન્ટ & ફંડ' : 'Grants & Funds', pill: snap.grants.length + (gu ? ' ગ્રાન્ટ' : ' Grants') },
      { id: 'bills',     icon: '🧾', color: '#D97706', label: gu ? 'બિલ વોલ્ટ' : 'Bill Vault', pill: pendingBills > 0 ? ('⏳ ' + pendingBills + (gu ? ' બાકી' : ' Pending')) : (snap.bills.length + (gu ? ' બિલ' : ' Bills')), warn: pendingBills > 0 },
      { id: 'donors',    icon: '🤝', color: '#7C3AED', label: gu ? 'દાતા રજીસ્ટર' : 'Donor Register', pill: snap.donors.length + (gu ? ' દાતા' : ' Donors') },
      { id: 'deadstock', icon: '🪑', color: '#15803D', label: gu ? 'ડેડસ્ટોક & સ્ટોક' : 'Dead Stock', pill: snap.assets.length + (gu ? ' વસ્તુ' : ' Items') },
      { id: 'audit',     icon: '🛡️', color: '#BE123C', label: gu ? 'ઓડિટ & ટેસ્ટ' : 'Audit & Tests', pill: healthOk ? (gu ? '✅ 100% બરાબર' : '✅ Balanced') : (mathOk ? (gu ? '⚠️ બિલ તપાસો' : '⚠️ Check Bills') : (gu ? '❌ તફાવત' : '❌ Check')), warn: !healthOk }
    ];

    const fySelectHtml =
      '<select id="fin-fy-select" class="ss-ws-select" style="min-width:112px;max-width:130px;">' +
        fyOpts.map(function (y) { return '<option value="' + esc(y) + '"' + (y === fy ? ' selected' : '') + '>FY ' + esc(y) + '</option>'; }).join('') +
      '</select>';

    if (viewMode === 'hub') {
      const tilesHtml = tabs.map(function (tb) {
        return '<button type="button" class="ss-hub-tile" data-fin-act="open-sec" data-val="' + tb.id + '">' +
          '<div class="ss-hub-circle" style="background:' + tb.color + ';">' + tb.icon + '</div>' +
          '<div class="ss-hub-name">' + esc(tb.label) + '</div>' +
          '<div class="ss-hub-pill' + (tb.warn ? ' is-warn' : '') + '">' + esc(tb.pill) + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-md">' +
          '<div class="ss-ws-bar">' +
            '<h2 class="ss-ws-title"><span>💰</span><span>' + (gu ? 'હિસાબ અને બિલ' : 'Accounts & Bills') + '</span></h2>' +
            '<div class="ss-ws-controls">' + fySelectHtml + '</div>' +
          '</div>' +

          // 4 Live Account Balance Cards (tap any account to jump directly to its ledger)
          '<div class="grid-kpi">' +
            '<button type="button" class="kpi-card accent-navy" data-fin-act="jump-acc" data-val="CASH">' +
              '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'રોકડ (Cash)' : 'Cash in Hand') + '</span><span class="kpi-emoji-badge kpi-bg-navy">💵</span></div>' +
              '<div class="kpi-value fin-num">' + esc(calc.fmtRs(snap.accounts.CASH.closing)) + '</div>' +
              '<div class="kpi-sub">' + (gu ? 'ઉઘડતી: ' : 'Open: ') + esc(calc.fmtRs(snap.accounts.CASH.opening)) + '</div>' +
            '</button>' +
            '<button type="button" class="kpi-card accent-blue" data-fin-act="jump-acc" data-val="PRINCIPAL">' +
              '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'આચાર્ય ખાતું' : 'Principal Account') + '</span><span class="kpi-emoji-badge kpi-bg-blue">🏛️</span></div>' +
              '<div class="kpi-value fin-num">' + esc(calc.fmtRs(snap.accounts.PRINCIPAL.closing)) + '</div>' +
              '<div class="kpi-sub">' + (gu ? 'ઉઘડતી: ' : 'Open: ') + esc(calc.fmtRs(snap.accounts.PRINCIPAL.opening)) + '</div>' +
            '</button>' +
            '<button type="button" class="kpi-card accent-teal" data-fin-act="jump-acc" data-val="SMC">' +
              '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'SMC ખાતું' : 'SMC Account') + '</span><span class="kpi-emoji-badge kpi-bg-teal">🤝</span></div>' +
              '<div class="kpi-value fin-num">' + esc(calc.fmtRs(snap.accounts.SMC.closing)) + '</div>' +
              '<div class="kpi-sub">' + (gu ? 'ઉઘડતી: ' : 'Open: ') + esc(calc.fmtRs(snap.accounts.SMC.opening)) + '</div>' +
            '</button>' +
            '<button type="button" class="kpi-card accent-amber" data-fin-act="open-sec" data-val="overview">' +
              '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'કુલ શાળા બેલેન્સ' : 'Combined Balance') + '</span><span class="kpi-emoji-badge kpi-bg-amber">💰</span></div>' +
              '<div class="kpi-value fin-num">' + esc(calc.fmtRs(snap.totals.closing)) + '</div>' +
              '<div class="kpi-sub">' + (gu ? 'આવક: ' : 'In: ') + esc(calc.fmtRs(snap.totals.receipts)) + ' • ' + (gu ? 'ખર્ચ: ' : 'Out: ') + esc(calc.fmtRs(snap.totals.payments)) + '</div>' +
            '</button>' +
          '</div>' +

          // Spacious 7-Tile Finance Hub with Quick Entry Actions in Header
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📚</span><span>' + (gu ? 'હિસાબ વિભાગો (' + tabs.length + ')' : 'Finance Sections (' + tabs.length + ')') + '</span></h3></div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-teal btn-sm" data-fin-act="open-tx" data-val="RECEIPT">➕ ' + (gu ? 'આવક' : 'Receipt') + '</button>' +
                '<button type="button" class="btn btn-primary btn-sm" data-fin-act="open-tx" data-val="PAYMENT">➖ ' + (gu ? 'ખર્ચ' : 'Payment') + '</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-fin-act="open-contra">⇄ ' + (gu ? 'કોન્ટ્રા' : 'Contra') + '</button>' +
                '<button type="button" class="btn btn-soft btn-sm" data-fin-act="open-bill">🧾 ' + (gu ? 'બિલ' : 'Bill') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="card-pad"><div class="ss-hub-grid">' + tilesHtml + '</div></div>' +
          '</div>' +
        '</div>';

      bindContainerEvents(container);
      return;
    }

    const activeSec = tabs.find(function (tb) { return tb.id === activeTab; }) || tabs[0];
    let tabBody = '';
    if (activeTab === 'overview') tabBody = buildOverviewHtml(snap, st, gu);
    else if (activeTab === 'ledger') tabBody = buildLedgerHtml(snap, gu);
    else if (activeTab === 'grants') tabBody = buildGrantsHtml(snap, gu);
    else if (activeTab === 'bills') tabBody = buildBillsHtml(snap, gu);
    else if (activeTab === 'donors') tabBody = buildDonorsHtml(snap, gu);
    else if (activeTab === 'deadstock') tabBody = buildDeadStockHtml(snap, gu);
    else tabBody = buildAuditHtml(snap, gu);

    container.innerHTML =
      '<div class="stack-md">' +
        '<div class="ss-ws-bar">' +
          '<div class="ss-ws-controls full-mob" style="flex:1;">' +
            '<button type="button" class="btn btn-white-hero btn-sm" data-fin-act="back-hub" style="white-space:nowrap;flex-shrink:0;">← ' + (gu ? 'બધા હિસાબ' : 'All Finance') + '</button>' +
            '<select id="fin-sec-switch" class="ss-ws-select">' +
              tabs.map(function (tb) { return '<option value="' + tb.id + '"' + (tb.id === activeTab ? ' selected' : '') + '>' + tb.icon + ' ' + esc(tb.label) + '</option>'; }).join('') +
            '</select>' +
            fySelectHtml +
          '</div>' +
        '</div>' +
        tabBody +
      '</div>';

    bindContainerEvents(container);
  }

  /* ---------- SUB-TAB 1: OVERVIEW & RECONCILIATION ---------- */
  function buildOverviewHtml(snap, st, gu) {
    const calc = global.SS_FIN_CALC;
    const checksHtml = snap.health.checks.map(function (c) {
      const cls = c.ok ? 'fin-health-ok' : (c.warnOnly ? 'fin-health-warn' : 'fin-health-err');
      const icon = c.ok ? '✅' : (c.warnOnly ? '⚠️' : '❌');
      return '<div class="fin-health-pill ' + cls + '"><span>' + icon + '</span><span>' + esc(gu ? c.gu : c.en) + '</span></div>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        // Live Health Strip
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🛡️</span><span>' + (gu ? 'સ્વચાલિત હિસાબ મેળવણી તપાસ (Zero-Overlap Guard)' : 'Live Reconciliation Health Strip') + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'દરેક એન્ટ્રી વખતે ત્રણેય ખાતા, કોન્ટ્રા, ગ્રાન્ટ અને બિલ આપમેળે ક્રોસ-ચેક થાય છે.' : 'Real-time cross-check across 3 accounts, contra transfers, grants & bills.') + '</p></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-outline btn-sm" data-fin-act="open-opening">🏁 ' + (gu ? '1 એપ્રિલ ઉઘડતી સિલક' : 'Set Opening Balances') + '</button>' +
              '<button type="button" class="btn btn-teal btn-sm" data-fin-act="run-diag">🧪 ' + (gu ? 'ઓટો-ટેસ્ટ ચલાવો' : 'Run 8 Self-Tests') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad"><div class="fin-health-grid">' + checksHtml + '</div></div>' +
        '</div>' +

        // 2-Column Account Breakdown + PDF/Excel Export Hub
        '<div class="grid-2">' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🏦</span><span>' + (gu ? 'ખાતાવાર હિસાબ સારાંશ (FY ' + snap.fy + ')' : 'Account-Wise Summary (FY ' + snap.fy + ')') + '</span></h3></div>' +
              '<button type="button" class="btn btn-soft btn-sm" data-fin-act="open-recon">✔️ ' + (gu ? 'પાસબુક મેળવણી' : 'Verify Passbook') + '</button>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="table-wrap"><table class="data-table" style="min-width:460px;">' +
                '<thead><tr>' +
                  '<th>' + (gu ? 'ખાતું' : 'Account') + '</th>' +
                  '<th class="text-right">' + (gu ? 'ઉઘડતી' : 'Open') + '</th>' +
                  '<th class="text-right">' + (gu ? 'આવક' : 'In') + '</th>' +
                  '<th class="text-right">' + (gu ? 'ખર્ચ' : 'Out') + '</th>' +
                  '<th class="text-right">' + (gu ? 'કોન્ટ્રા' : 'Contra') + '</th>' +
                  '<th class="text-right">' + (gu ? 'સિલક' : 'Closing') + '</th>' +
                '</tr></thead>' +
                '<tbody>' +
                  calc.ACCOUNTS.map(function (m) {
                    const a = snap.accounts[m.code];
                    return '<tr>' +
                      '<td><strong>' + m.icon + ' ' + esc(gu ? m.shortGu : m.shortEn) + '</strong></td>' +
                      '<td class="text-right fin-num">' + esc(calc.fmtRs(a.opening)) + '</td>' +
                      '<td class="text-right fin-num" style="color:var(--success-700);font-weight:600;">' + esc(calc.fmtRs(a.receipts)) + '</td>' +
                      '<td class="text-right fin-num" style="color:var(--danger-700);font-weight:600;">' + esc(calc.fmtRs(a.payments)) + '</td>' +
                      '<td class="text-right fin-num" style="color:var(--info-700);">' + esc(calc.fmtRs(a.contraIn - a.contraOut)) + '</td>' +
                      '<td class="text-right fin-num" style="color:var(--navy-800);font-weight:700;">' + esc(calc.fmtRs(a.closing)) + '</td>' +
                    '</tr>';
                  }).join('') +
                  '<tr style="background:var(--navy-50);font-weight:700;">' +
                    '<td>' + (gu ? 'કુલ' : 'Total') + '</td>' +
                    '<td class="text-right fin-num">' + esc(calc.fmtRs(snap.totals.opening)) + '</td>' +
                    '<td class="text-right fin-num" style="color:var(--success-700);">' + esc(calc.fmtRs(snap.totals.receipts)) + '</td>' +
                    '<td class="text-right fin-num" style="color:var(--danger-700);">' + esc(calc.fmtRs(snap.totals.payments)) + '</td>' +
                    '<td class="text-right fin-num">' + esc(calc.fmtRs(snap.totals.netContra)) + '</td>' +
                    '<td class="text-right fin-num" style="color:var(--navy-800);">' + esc(calc.fmtRs(snap.totals.closing)) + '</td>' +
                  '</tr>' +
                '</tbody>' +
              '</table></div>' +
            '</div>' +
          '</div>' +

          // Direct A4 PDF & Excel Download Card
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📄</span><span>' + (gu ? 'A4 PDF રજિસ્ટર અને Excel ડાઉનલોડ' : 'Direct A4 PDF & Excel Reports') + '</span></h3>' +
              '<p class="card-subtitle">' + (gu ? 'ઓડિટ અને તપાસ માટે તરત ડાઉનલોડ કરો' : 'One-click audit-ready registers') + '</p></div>' +
            '</div>' +
            '<div class="card-pad stack-md">' +
              '<div class="quick-actions-wrap">' +
                '<button type="button" class="qa-btn qa-btn-navy" data-fin-act="pdf-summary">📑 ' + (gu ? 'સંકલિત 3-ખાતા PDF' : 'Combined Summary PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-teal" data-fin-act="export-excel">📊 ' + (gu ? 'સંપૂર્ણ Excel વર્કબુક' : 'Full Excel Workbook') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-fin-act="pdf-acc" data-val="CASH">💵 ' + (gu ? 'રોકડ રોજમેળ PDF' : 'Cash Book PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-fin-act="pdf-acc" data-val="PRINCIPAL">🏛️ ' + (gu ? 'આચાર્ય ખાતાવહી PDF' : 'Principal Book PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-fin-act="pdf-acc" data-val="SMC">🤝 ' + (gu ? 'SMC ખાતાવહી PDF' : 'SMC Book PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-fin-act="pdf-bills">🧾 ' + (gu ? 'બિલ ઇન્ડેક્સ PDF' : 'Bill Index PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-fin-act="pdf-donors">🎁 ' + (gu ? 'દાતા રજીસ્ટર PDF' : 'Donor Register PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-fin-act="pdf-assets">🪑 ' + (gu ? 'ડેડસ્ટોક રજીસ્ટર PDF' : 'Dead Stock PDF') + '</button>' +
              '</div>' +
              '<div class="sub-box" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:12.5px;">' +
                '<span>🧾 ' + (gu ? 'બાકી બિલ: ' : 'Pending Bills: ') + '<strong>' + snap.bills.filter(function (b) { return b.status !== 'PAID'; }).length + '</strong></span>' +
                '<span>🎁 ' + (gu ? 'રોકડ દાન: ' : 'Cash Donors: ') + '<strong>' + esc(calc.fmtRs(snap.donorSummary.cashTotal)) + '</strong></span>' +
                '<span>🪑 ' + (gu ? 'ડેડસ્ટોક: ' : 'Active Assets: ') + '<strong>' + snap.assetSummary.activeQty + ' (' + esc(calc.fmtRs(snap.assetSummary.activeValue)) + ')</strong></span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 2: CASHBOOK / IMMUTABLE LEDGER ---------- */
  function buildLedgerHtml(snap, gu) {
    const calc = global.SS_FIN_CALC;
    const q = ledgerSearch.trim().toLowerCase();

    const filtered = snap.txs.filter(function (row) {
      const tx = row.tx;
      if (ledgerAccFilter !== 'ALL') {
        if (tx.tx_type === 'REVERSAL') {
          if (row.deltaByAcc[ledgerAccFilter] === 0) return false;
        } else if (tx.account_code !== ledgerAccFilter && tx.contra_to_account !== ledgerAccFilter) {
          return false;
        }
      }
      if (ledgerTypeFilter !== 'ALL' && tx.tx_type !== ledgerTypeFilter) return false;
      if (q) {
        const hay = [tx.voucher_no, tx.party, tx.narration, tx.smc_res_no, tx.mode].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).slice().reverse(); // newest first for convenient daily view

    const rowsHtml = filtered.length ? filtered.map(function (row) {
      const tx = row.tx;
      const gObj = tx.grant_id && snap.grantMap[tx.grant_id] ? snap.grantMap[tx.grant_id].grant : null;
      const gLabel = gObj ? pickBi(gObj.name_en, gObj.name_gu, '') : (gu ? 'જનરલ' : 'General');
      const badgeMap = {
        OPENING:  'badge-navy',
        RECEIPT:  'badge-success',
        PAYMENT:  'badge-danger',
        CONTRA:   'badge-teal',
        REVERSAL: 'badge-warn'
      };
      const accTxt = tx.tx_type === 'CONTRA'
        ? (calc.getAccountMeta(tx.account_code)[gu ? 'shortGu' : 'shortEn'] + ' → ' + calc.getAccountMeta(tx.contra_to_account)[gu ? 'shortGu' : 'shortEn'])
        : calc.getAccountMeta(tx.account_code)[gu ? 'shortGu' : 'shortEn'];
      const runBal = ledgerAccFilter === 'ALL' ? row.runningTotal : row.runningByAcc[ledgerAccFilter];
      const canReverse = !row.isReversed && tx.tx_type !== 'REVERSAL' && tx.tx_type !== 'OPENING';

      return '<tr class="' + (row.isReversed ? 'row-muted' : '') + '">' +
        '<td style="white-space:nowrap;">' + esc(calc.fmtDate(tx.tx_date)) + '</td>' +
        '<td><strong>' + esc(tx.voucher_no || '—') + '</strong></td>' +
        '<td><span class="badge ' + (badgeMap[tx.tx_type] || 'badge-muted') + '">' + esc(tx.tx_type) + '</span>' + (row.isReversed ? ' <span class="badge badge-warn">REV</span>' : '') + '</td>' +
        '<td>' + esc(accTxt) + '</td>' +
        '<td>' + esc(gLabel) + '</td>' +
        '<td><div><strong>' + esc(tx.party || '—') + '</strong></div><div style="font-size:12px;color:var(--text-muted);">' + esc(tx.narration || '') + (tx.smc_res_no ? (' • ઠરાવ: ' + esc(tx.smc_res_no)) : '') + '</div></td>' +
        '<td class="text-right fin-num" style="font-weight:700;color:' + (tx.tx_type === 'RECEIPT' ? 'var(--success-700)' : tx.tx_type === 'PAYMENT' ? 'var(--danger-700)' : 'var(--navy-800)') + ';">' + esc(calc.fmtRs(tx.amount_paise)) + '</td>' +
        '<td class="text-right fin-num" style="font-weight:700;color:var(--navy-800);">' + esc(calc.fmtRs(runBal)) + '</td>' +
        '<td class="text-center">' +
          (canReverse ? '<button type="button" class="btn btn-danger-soft btn-sm" data-fin-act="reverse-tx" data-id="' + esc(tx.id) + '">↩ ' + (gu ? 'રિવર્સ' : 'Reverse') + '</button>' : '<span style="font-size:11.5px;color:var(--text-faint);">—</span>') +
        '</td>' +
      '</tr>';
    }).join('') : '';

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📒</span><span>' + (gu ? 'શાળા રોજમેળ અને ખાતાવહી (Immutable Ledger)' : 'School Cashbook & Account Ledger') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'નોંધાયેલ વાઉચર ભૂંસી શકાતા નથી — ભૂલ સુધારવા માટે "રિવર્સ" વાપરો જેથી ઓડિટ નંબર સળંગ રહે.' : 'Posted vouchers are immutable — use Reverse to correct errors while keeping voucher numbers sequential.') + '</p></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-fin-act="open-tx" data-val="RECEIPT">➕ ' + (gu ? 'આવક' : 'Receipt') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-fin-act="open-tx" data-val="PAYMENT">➖ ' + (gu ? 'ખર્ચ' : 'Payment') + '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-fin-act="open-contra">⇄ ' + (gu ? 'કોન્ટ્રા' : 'Contra') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row" style="justify-content:space-between;">' +
            '<div class="btn-row">' +
              ['ALL', 'CASH', 'PRINCIPAL', 'SMC'].map(function (code) {
                const lbl = code === 'ALL' ? (gu ? 'બધા ખાતા' : 'All Accounts') : calc.getAccountLabel(code, gu ? 'gu' : 'en');
                return '<button type="button" class="filter-chip' + (ledgerAccFilter === code ? ' active' : '') + '" data-fin-act="filter-acc" data-val="' + code + '">' + esc(lbl) + '</button>';
              }).join('') +
            '</div>' +
            '<div class="btn-row">' +
              '<select id="fin-ledger-type" class="select-control" style="height:36px;width:auto;font-size:12.5px;padding:0 10px;">' +
                '<option value="ALL">' + (gu ? 'બધા પ્રકાર' : 'All Types') + '</option>' +
                ['OPENING', 'RECEIPT', 'PAYMENT', 'CONTRA', 'REVERSAL'].map(function (tp) {
                  return '<option value="' + tp + '"' + (ledgerTypeFilter === tp ? ' selected' : '') + '>' + tp + '</option>';
                }).join('') +
              '</select>' +
              '<input type="search" id="fin-ledger-search" class="input-control" style="height:36px;width:190px;font-size:13px;" placeholder="' + (gu ? 'વાઉચર / પાર્ટી શોધો...' : 'Search voucher / party...') + '" value="' + esc(ledgerSearch) + '" />' +
              (ledgerAccFilter !== 'ALL' ? ('<button type="button" class="btn btn-soft btn-sm" data-fin-act="pdf-acc" data-val="' + ledgerAccFilter + '">📄 PDF</button>') : '') +
            '</div>' +
          '</div>' +
          (filtered.length
            ? ('<div class="table-wrap"><table class="data-table">' +
                '<thead><tr>' +
                  '<th>' + (gu ? 'તારીખ' : 'Date') + '</th>' +
                  '<th>' + (gu ? 'વાઉચર' : 'Voucher') + '</th>' +
                  '<th>' + (gu ? 'પ્રકાર' : 'Type') + '</th>' +
                  '<th>' + (gu ? 'ખાતું' : 'Account') + '</th>' +
                  '<th>' + (gu ? 'ગ્રાન્ટ' : 'Grant') + '</th>' +
                  '<th>' + (gu ? 'પાર્ટી / વિગત' : 'Party / Narration') + '</th>' +
                  '<th class="text-right">' + (gu ? 'રકમ' : 'Amount') + '</th>' +
                  '<th class="text-right">' + (gu ? 'સિલક' : 'Balance') + '</th>' +
                  '<th class="text-center">' + (gu ? 'ક્રિયા' : 'Action') + '</th>' +
                '</tr></thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
              '</table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">📒</div><strong>' + (gu ? 'હજુ કોઈ રોજમેળ એન્ટ્રી નથી' : 'No ledger entries yet') + '</strong><span class="field-hint">' + (gu ? 'સૌપ્રથમ 1 એપ્રિલની ઉઘડતી સિલક અથવા પ્રથમ આવક/ખર્ચ નોંધો.' : 'Start by setting 1 April opening balances or posting your first receipt/payment.') + '</span></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 3: GRANTS & FUNDS ---------- */
  function buildGrantsHtml(snap, gu) {
    const calc = global.SS_FIN_CALC;
    const cardsHtml = snap.grants.length ? snap.grants.map(function (gs) {
      const g = gs.grant;
      const nm = pickBi(g.name_en, g.name_gu, 'Grant');
      let dlBadge = '';
      if (g.deadline) {
        const cls = gs.daysToDeadline !== null && gs.daysToDeadline <= 30 ? 'badge-danger' : 'badge-warn';
        dlBadge = '<span class="badge ' + cls + '">📅 ' + esc(calc.fmtDate(g.deadline)) + (gs.daysToDeadline !== null ? (' (' + gs.daysToDeadline + 'd)') : '') + '</span>';
      }
      return '<div class="card"><div class="card-pad stack-md">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div><h4 style="margin:0;font-size:15px;color:var(--navy-800);">🏛️ ' + esc(nm) + '</h4>' +
          (g.order_ref ? '<div class="field-hint">' + (gu ? 'આદેશ નં.: ' : 'Order Ref: ') + esc(g.order_ref) + '</div>' : '') + '</div>' +
          '<div class="btn-row">' + dlBadge +
            '<button type="button" class="btn btn-teal btn-sm" data-fin-act="open-tx-grant" data-id="' + esc(g.id) + '">➕ ' + (gu ? 'ગ્રાન્ટ આવક' : 'Receive') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-fin-act="pdf-grant" data-id="' + esc(g.id) + '">📄 PDF</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-fin-act="edit-grant" data-id="' + esc(g.id) + '">✏️</button>' +
          '</div>' +
        '</div>' +
        '<div class="form-grid-4">' +
          '<div class="cat-mini-box"><span class="cat-mini-head">' + (gu ? 'મંજૂર / ઉઘડતી' : 'Sanctioned / Open') + '</span><span class="fin-num" style="font-weight:700;">' + esc(calc.fmtRs(gs.sanctioned)) + '</span><span class="cat-mini-split">' + (gu ? 'ઉઘડતી: ' : 'Open: ') + esc(calc.fmtRs(gs.opening)) + '</span></div>' +
          '<div class="cat-mini-box"><span class="cat-mini-head">' + (gu ? 'મળેલ રકમ' : 'Received') + '</span><span class="fin-num" style="font-weight:700;color:var(--success-700);">' + esc(calc.fmtRs(gs.received)) + '</span></div>' +
          '<div class="cat-mini-box"><span class="cat-mini-head">' + (gu ? 'કુલ ખર્ચ' : 'Spent') + '</span><span class="fin-num" style="font-weight:700;color:var(--danger-700);">' + esc(calc.fmtRs(gs.spent)) + '</span></div>' +
          '<div class="cat-mini-box"><span class="cat-mini-head">' + (gu ? 'બાકી સિલક' : 'Balance') + '</span><span class="fin-num" style="font-weight:700;color:var(--navy-800);">' + esc(calc.fmtRs(gs.closing)) + '</span></div>' +
        '</div>' +
        '<div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;margin-bottom:4px;"><span>' + (gu ? 'ગ્રાન્ટ વપરાશ પ્રગતિ' : 'Utilization') + '</span><span>' + gs.utilPct + '%</span></div>' +
          '<div class="progress-track"><div class="progress-fill" style="width:' + gs.utilPct + '%;"></div></div>' +
        '</div>' +
      '</div></div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">🏛️</div><strong>' + (gu ? 'હજુ કોઈ ગ્રાન્ટ હેડ ઉમેરેલ નથી' : 'No Grant Heads defined yet') + '</strong><span class="field-hint">' + (gu ? 'તમારી શાળાની કમ્પોઝિટ ગ્રાન્ટ, સમારકામ, લાઇબ્રેરી કે દાન ફંડ ઉમેરો.' : 'Add your school Composite Grant, Maintenance, Library or Donation Fund.') + '</span></div>';

    return (
      '<div class="stack-md">' +
        '<div class="card"><div class="card-head">' +
          '<div><h3 class="card-title"><span>🏛️</span><span>' + (gu ? 'ગ્રાન્ટ અને ફંડ મેનેજમેન્ટ (FY ' + snap.fy + ')' : 'Grant & Fund Management') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'ગ્રાન્ટ ખર્ચ સીધો રોજમેળ અને બિલમાંથી ગણાય છે — અલગ એન્ટ્રી કરવાની જરૂર નથી.' : 'Grant utilization auto-computes from ledger payments — zero duplicate entry.') + '</p></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-fin-act="open-grant">➕ ' + (gu ? 'નવી ગ્રાન્ટ હેડ ઉમેરો' : 'Add Grant Head') + '</button>' +
        '</div></div>' +
        cardsHtml +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 4: BILL VAULT (MANUAL + UPLOAD/LINK + SPLIT-GRANT PAY) ---------- */
  function buildBillsHtml(snap, gu) {
    const calc = global.SS_FIN_CALC;
    const q = billSearch.trim().toLowerCase();
    const list = snap.bills.filter(function (eb) {
      if (billStatusFilter !== 'ALL' && eb.status !== billStatusFilter) return false;
      if (q) {
        const b = eb.bill;
        const hay = [b.bill_no, b.file_no, b.vendor, b.items_summary, b.smc_res_no].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const rowsHtml = list.length ? list.map(function (eb) {
      const b = eb.bill;
      const stCls = eb.status === 'PAID' ? 'badge-success' : eb.status === 'PARTIAL' ? 'badge-warn' : eb.status === 'OVERPAID' ? 'badge-danger' : 'badge-muted';
      const stLbl = eb.status === 'PAID' ? (gu ? 'ચૂકવેલ' : 'Paid')
        : eb.status === 'PARTIAL' ? (gu ? 'અંશતઃ' : 'Partial')
        : eb.status === 'OVERPAID' ? 'OVERPAID'
        : (gu ? 'બાકી' : 'Pending');
      return '<tr>' +
        '<td><strong>' + esc(b.file_no || '—') + '</strong></td>' +
        '<td><strong>' + esc(b.bill_no) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">' + esc(calc.fmtDate(b.bill_date)) + '</div></td>' +
        '<td><strong>' + esc(b.vendor) + '</strong><div style="font-size:12px;color:var(--text-muted);">' + esc(b.items_summary || '') + '</div></td>' +
        '<td class="text-right fin-num" style="font-weight:700;">' + esc(calc.fmtRs(eb.amountPaise)) + '</td>' +
        '<td class="text-right fin-num" style="color:var(--success-700);font-weight:600;">' + esc(calc.fmtRs(eb.paidPaise)) + '</td>' +
        '<td class="text-right fin-num" style="color:' + (eb.remainingPaise > 0 ? 'var(--danger-700)' : 'var(--text-muted)') + ';font-weight:700;">' + esc(calc.fmtRs(eb.remainingPaise)) + '</td>' +
        '<td><span class="badge ' + stCls + '">' + esc(stLbl) + '</span></td>' +
        '<td><div class="btn-row">' +
          (eb.remainingPaise > 0 ? '<button type="button" class="btn btn-teal btn-sm" data-fin-act="pay-bill" data-id="' + esc(b.id) + '">💳 ' + (gu ? 'ચૂકવો / સ્પ્લિટ' : 'Pay / Split') + '</button>' : '') +
          '<button type="button" class="btn btn-soft btn-sm" data-fin-act="bill-to-asset" data-id="' + esc(b.id) + '" title="' + (gu ? 'ડેડસ્ટોકમાં ઉમેરો' : 'Add to Dead Stock') + '">🪑</button>' +
          (b.drive_url ? '<a href="' + esc(b.drive_url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm" title="Drive">🔗</a>' : '') +
          (b.scan_path ? '<button type="button" class="btn btn-outline btn-sm" data-fin-act="view-bill-scan" data-id="' + esc(b.id) + '" title="Scan">🖼️</button>' : '') +
          (eb.paidPaise === 0 ? '<button type="button" class="btn btn-danger-soft btn-sm" data-fin-act="del-bill" data-id="' + esc(b.id) + '">🗑️</button>' : '') +
        '</div></td>' +
      '</tr>';
    }).join('') : '';

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🧾</span><span>' + (gu ? 'બિલ વોલ્ટ (અપલોડ & મેન્યુઅલ ફિલિંગ)' : 'Bill Vault (Upload & Manual Entry)') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'એક બિલને એક અથવા બહુવિધ ગ્રાન્ટ/ખાતામાંથી (Split-Grant) ચૂકવી શકાય; ઓવરપેમેન્ટ અને ડુપ્લિકેટ બિલ આપમેળે અટકે છે.' : 'Pay any bill from one or multiple grants/accounts (Split-Grant); blocks duplicate bills and overpayment.') + '</p></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft btn-sm" data-fin-act="pdf-bills">📄 ' + (gu ? 'બિલ ઇન્ડેક્સ PDF' : 'Bill Index PDF') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-fin-act="open-bill">➕ ' + (gu ? 'નવું બિલ ઉમેરો' : 'Add Bill') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row" style="justify-content:space-between;">' +
            '<div class="btn-row">' +
              ['ALL', 'PENDING', 'PARTIAL', 'PAID'].map(function (stCode) {
                const lbl = stCode === 'ALL' ? (gu ? 'બધા' : 'All') : stCode === 'PENDING' ? (gu ? 'બાકી' : 'Pending') : stCode === 'PARTIAL' ? (gu ? 'અંશતઃ' : 'Partial') : (gu ? 'ચૂકવેલ' : 'Paid');
                return '<button type="button" class="filter-chip' + (billStatusFilter === stCode ? ' active' : '') + '" data-fin-act="filter-bill" data-val="' + stCode + '">' + esc(lbl) + '</button>';
              }).join('') +
            '</div>' +
            '<input type="search" id="fin-bill-search" class="input-control" style="height:36px;width:220px;font-size:13px;" placeholder="' + (gu ? 'બિલ નં. / વેપારી શોધો...' : 'Search bill no / vendor...') + '" value="' + esc(billSearch) + '" />' +
          '</div>' +
          (list.length
            ? ('<div class="table-wrap"><table class="data-table">' +
                '<thead><tr>' +
                  '<th>' + (gu ? 'ફાઈલ' : 'File') + '</th>' +
                  '<th>' + (gu ? 'બિલ નં. / તારીખ' : 'Bill No / Date') + '</th>' +
                  '<th>' + (gu ? 'વેપારી અને વસ્તુ' : 'Vendor & Items') + '</th>' +
                  '<th class="text-right">' + (gu ? 'કુલ રકમ' : 'Amount') + '</th>' +
                  '<th class="text-right">' + (gu ? 'ચૂકવેલ' : 'Paid') + '</th>' +
                  '<th class="text-right">' + (gu ? 'બાકી' : 'Balance') + '</th>' +
                  '<th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th>' +
                  '<th>' + (gu ? 'ક્રિયા' : 'Actions') + '</th>' +
                '</tr></thead>' +
                '<tbody>' + rowsHtml + '</tbody>' +
              '</table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">🧾</div><strong>' + (gu ? 'કોઈ બિલ નોંધાયેલ નથી' : 'No bills recorded yet') + '</strong><span class="field-hint">' + (gu ? 'બિલ ઉમેરીને સીધું રોજમેળમાં ચૂકવો અથવા ડેડસ્ટોકમાં દાખલ કરો.' : 'Record vendor bills once and link directly to cashbook payments or dead stock.') + '</span></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 5: DONOR REGISTER ---------- */
  function buildDonorsHtml(snap, gu) {
    const calc = global.SS_FIN_CALC;
    const rows = snap.donors.map(function (d) {
      const isCash = d.donation_type === 'CASH';
      return '<tr>' +
        '<td><strong>' + esc(d.receipt_no || '—') + '</strong><div style="font-size:11.5px;color:var(--text-muted);">' + esc(calc.fmtDate(d.donor_date)) + '</div></td>' +
        '<td><strong>' + esc(d.donor_name) + '</strong><div style="font-size:12px;color:var(--text-muted);">' + esc([d.village_org, d.occasion].filter(Boolean).join(' • ')) + '</div></td>' +
        '<td><span class="badge ' + (isCash ? 'badge-success' : 'badge-teal') + '">' + (isCash ? (gu ? '💵 રોકડ દાન' : '💵 Cash') : (gu ? '🎁 વસ્તુ દાન' : '🎁 In-Kind')) + '</span></td>' +
        '<td>' + esc(isCash ? calc.getAccountLabel(d.account_code || 'CASH', gu ? 'gu' : 'en') : (d.item_desc || '—')) + '</td>' +
        '<td class="text-right fin-num" style="font-weight:700;color:var(--teal-800);">' + esc(calc.fmtRs(d.amount_paise)) + '</td>' +
        '<td><div class="btn-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-fin-act="pdf-donor-receipt" data-id="' + esc(d.id) + '">📄 ' + (gu ? 'પહોંચ PDF' : 'Receipt') + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🤝</span><span>' + (gu ? 'શાળા દાતા રજીસ્ટર (રોકડ & વસ્તુ દાન)' : 'School Donor Register (Cash & In-Kind)') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'રોકડ દાન સીધું રોજમેળમાં જમા થઈ શકે; વસ્તુ દાન રોજમેળને અસર કર્યા વિના સીધું ડેડસ્ટોકમાં નોંધાય છે.' : 'Cash donations post directly to selected account; In-Kind gifts add to Dead Stock without affecting cash/bank balances.') + '</p></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft btn-sm" data-fin-act="pdf-donors">📄 ' + (gu ? 'દાતા રજીસ્ટર PDF' : 'Register PDF') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-fin-act="open-donor">➕ ' + (gu ? 'નવો દાતા ઉમેરો' : 'Add Donor') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="form-grid-2">' +
            '<div class="sub-box"><strong>💵 ' + (gu ? 'કુલ રોકડ દાન: ' : 'Total Cash Donations: ') + '</strong><span class="fin-num" style="font-weight:700;color:var(--success-700);">' + esc(calc.fmtRs(snap.donorSummary.cashTotal)) + '</span> (' + snap.donorSummary.cashCount + ')</div>' +
            '<div class="sub-box"><strong>🎁 ' + (gu ? 'કુલ વસ્તુ દાન (અંદાજિત): ' : 'Total In-Kind Value: ') + '</strong><span class="fin-num" style="font-weight:700;color:var(--teal-700);">' + esc(calc.fmtRs(snap.donorSummary.inKindTotal)) + '</span> (' + snap.donorSummary.inKindCount + ')</div>' +
          '</div>' +
          (snap.donors.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr>' +
                '<th>' + (gu ? 'પહોંચ / તારીખ' : 'Receipt / Date') + '</th>' +
                '<th>' + (gu ? 'દાતાનું નામ' : 'Donor Name') + '</th>' +
                '<th>' + (gu ? 'પ્રકાર' : 'Type') + '</th>' +
                '<th>' + (gu ? 'ખાતું / વસ્તુ વિગત' : 'Account / Item') + '</th>' +
                '<th class="text-right">' + (gu ? 'રકમ / કિંમત' : 'Amount / Value') + '</th>' +
                '<th>' + (gu ? 'પહોંચ' : 'Receipt') + '</th>' +
              '</tr></thead><tbody>' + rows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">🤝</div><strong>' + (gu ? 'હજુ કોઈ દાતા નોંધાયેલ નથી' : 'No donors recorded yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 6: DEAD STOCK (PERMANENT + CONSUMABLES) ---------- */
  function buildDeadStockHtml(snap, gu) {
    const calc = global.SS_FIN_CALC;
    const rooms = Array.from(new Set(snap.assets.map(function (a) { return a.room_location || 'Office'; }))).sort();

    if (deadStockSub === 'consumables') {
      const sumRows = snap.consumablesSummary.map(function (c) {
        return '<tr><td><strong>' + esc(c.item_name) + '</strong></td><td>' + esc(c.unit) + '</td><td class="text-right fin-num" style="color:var(--success-700);">' + c.qtyIn + '</td><td class="text-right fin-num" style="color:var(--danger-700);">' + c.qtyOut + '</td><td class="text-right fin-num" style="font-weight:700;color:var(--navy-800);">' + c.balance + '</td></tr>';
      }).join('');

      const logRows = snap.consumables.slice().sort(function (a, b) {
        return String(b.entry_date || '').localeCompare(String(a.entry_date || ''));
      }).map(function (c) {
        return '<tr>' +
          '<td>' + esc(calc.fmtDate(c.entry_date)) + '</td>' +
          '<td><strong>' + esc(c.item_name) + '</strong></td>' +
          '<td><span class="badge ' + (c.entry_type === 'IN' ? 'badge-success' : 'badge-warn') + '">' + (c.entry_type === 'IN' ? (gu ? 'આવક (IN)' : 'IN') : (gu ? 'વપરાશ (OUT)' : 'OUT')) + '</span></td>' +
          '<td class="text-right fin-num" style="font-weight:700;">' + c.qty + ' ' + esc(c.unit) + '</td>' +
          '<td>' + esc(c.issued_to || c.remarks || '—') + '</td>' +
        '</tr>';
      }).join('');

      return (
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📦</span><span>' + (gu ? 'કન્ઝ્યુમેબલ સ્ટોક રજીસ્ટર (ચોક, સ્ટેશનરી, લેબ)' : 'Consumables Stock Register') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-outline btn-sm" data-fin-act="ds-sub" data-val="permanent">🪑 ' + (gu ? 'કાયમી ડેડસ્ટોક' : 'Permanent Assets') + '</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-fin-act="open-cons">➕ ' + (gu ? 'સ્ટોક IN / OUT' : 'Stock IN / OUT') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            (snap.consumablesSummary.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'વસ્તુ' : 'Item') + '</th><th>' + (gu ? 'એકમ' : 'Unit') + '</th><th class="text-right">IN</th><th class="text-right">OUT</th><th class="text-right">' + (gu ? 'હાલનો સ્ટોક' : 'Balance') + '</th></tr></thead><tbody>' + sumRows + '</tbody></table></div>' +
                 '<div class="sub-box-title" style="margin-top:6px;">' + (gu ? 'તાજેતરની સ્ટોક એન્ટ્રીઓ' : 'Recent Stock Log') + '</div>' +
                 '<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'વસ્તુ' : 'Item') + '</th><th>' + (gu ? 'પ્રકાર' : 'Type') + '</th><th class="text-right">' + (gu ? 'જથ્થો' : 'Qty') + '</th><th>' + (gu ? 'નોંધ / આપેલ' : 'Issued To / Notes') + '</th></tr></thead><tbody>' + logRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:28px;">📦</div><strong>' + (gu ? 'કોઈ કન્ઝ્યુમેબલ સ્ટોક નોંધાયેલ નથી' : 'No consumable stock entries yet') + '</strong></div>') +
          '</div>' +
        '</div>'
      );
    }

    const dsrCount = snap.assets.filter(function (a) { return getAssetRegType(a) === 'DSR'; }).length;
    const ssaCount = snap.assets.filter(function (a) { return getAssetRegType(a) === 'SSA'; }).length;
    const verCount = snap.assets.filter(function (a) { return a.condition !== 'WRITTEN_OFF' && a.verify_status === 'VERIFIED'; }).length;
    const woOrUnuCount = snap.assets.filter(function (a) { return a.condition === 'WRITTEN_OFF' || a.condition === 'UNUSABLE'; }).length;
    const q = assetSearch.trim().toLowerCase();

    const filteredAssets = snap.assets.filter(function (a) {
      if (assetRegFilter !== 'ALL' && getAssetRegType(a) !== assetRegFilter) return false;
      if (assetCatFilter !== 'ALL' && (a.category || 'Other') !== assetCatFilter) return false;
      if (assetCondFilter !== 'ALL' && (a.condition || 'GOOD') !== assetCondFilter) return false;
      if (assetRoomFilter !== 'ALL' && (a.room_location || 'Office') !== assetRoomFilter) return false;
      if (q) {
        const hay = [a.item_name, a.asset_code, a.register_page, a.specs, a.room_location, a.writeoff_smc_res, a.remarks].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    const filteredActiveQty = filteredAssets.reduce(function (s, a) { return s + (a.condition === 'WRITTEN_OFF' ? 0 : (Number(a.qty) || 1)); }, 0);
    const filteredActiveVal = filteredAssets.reduce(function (s, a) { return s + (a.condition === 'WRITTEN_OFF' ? 0 : (Number(a.total_paise) || 0)); }, 0);

    const aRows = filteredAssets.map(function (a) {
      const reg = getAssetRegType(a);
      const condBadge = a.condition === 'GOOD' ? 'badge-success' : a.condition === 'REPAIR' ? 'badge-warn' : a.condition === 'WRITTEN_OFF' ? 'badge-muted' : 'badge-danger';
      const verTag = a.verify_status === 'MISSING'
        ? '<div style="font-size:11px;color:var(--danger-700);font-weight:600;">⚠️ ' + (gu ? 'ખૂટતી' : 'Missing') + (a.last_verified_date ? (' (' + esc(calc.fmtDate(a.last_verified_date)) + ')') : '') + '</div>'
        : a.verify_status === 'NEEDS_REPAIR'
          ? '<div style="font-size:11px;color:var(--warn-700);font-weight:600;">🔧 ' + (gu ? 'સમારકામ' : 'Repair') + (a.last_verified_date ? (' (' + esc(calc.fmtDate(a.last_verified_date)) + ')') : '') + '</div>'
          : (a.last_verified_date ? ('<div style="font-size:11px;color:var(--teal-700);">✔ ' + esc(calc.fmtDate(a.last_verified_date)) + '</div>') : '');

      return '<tr class="' + (a.condition === 'WRITTEN_OFF' ? 'row-muted' : '') + '">' +
        '<td>' +
          '<div><span class="badge ' + (reg === 'SSA' ? 'badge-teal' : 'badge-navy') + '" style="font-size:10px;">' + reg + '</span> <strong>' + esc(a.asset_code || a.register_page || '—') + '</strong></div>' +
          (a.asset_code && a.register_page ? ('<div style="font-size:11px;color:var(--text-muted);">' + (gu ? 'પેજ: ' : 'Pg: ') + esc(a.register_page) + '</div>') : '') +
        '</td>' +
        '<td><strong>' + esc(a.item_name) + '</strong><div style="font-size:12px;color:var(--text-muted);">' + esc([a.category, a.specs].filter(Boolean).join(' • ')) + '</div>' + (a.remarks ? ('<div style="font-size:11px;color:var(--text-faint);">' + esc(a.remarks) + '</div>') : '') + '</td>' +
        '<td class="text-center fin-num"><strong>' + (a.qty || 1) + '</strong></td>' +
        '<td class="text-right fin-num" style="font-weight:700;">' + esc(calc.fmtRs(a.total_paise)) + '</td>' +
        '<td><span class="badge badge-navy">' + esc(a.source) + '</span><div style="font-size:11.5px;color:var(--text-muted);">' + esc(calc.fmtDate(a.acquired_date)) + '</div></td>' +
        '<td>' + esc(a.room_location || 'Office') + '</td>' +
        '<td><span class="badge ' + condBadge + '">' + esc(a.condition) + '</span>' +
          verTag +
          (a.writeoff_smc_res ? ('<div style="font-size:11px;color:var(--text-muted);">ઠરાવ: ' + esc(a.writeoff_smc_res) + '</div>') : '') +
        '</td>' +
        '<td><div class="btn-row">' +
          '<button type="button" class="btn btn-outline btn-sm" data-fin-act="edit-asset" data-id="' + esc(a.id) + '" title="' + (gu ? 'સુધારો' : 'Edit') + '">✏️</button>' +
          (a.condition !== 'WRITTEN_OFF'
            ? ('<button type="button" class="btn btn-soft btn-sm" data-fin-act="verify-asset" data-id="' + esc(a.id) + '" title="' + (gu ? 'ઝડપી ચકાસણી' : 'Quick Verify') + '">✔</button>' +
               '<button type="button" class="btn btn-danger-soft btn-sm" data-fin-act="writeoff-asset" data-id="' + esc(a.id) + '">' + (gu ? 'રાઇટ-ઓફ' : 'Write-Off') + '</button>')
            : '') +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🪑</span><span>' + (gu ? 'કાયમી ડેડસ્ટોક રજીસ્ટર (શાળા DSR & સમગ્ર શિક્ષા SSA)' : 'Permanent Dead Stock Register (DSR & SSA)') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'Excel આયાત, શરૂઆતની સિલક, વાર્ષિક તારીજ, ભૌતિક ખરાઈ પ્રમાણપત્ર, રૂમ કાર્ડ અને SMC ઠરાવ સાથે બાદપત્રક + DEO પત્ર.' : 'Excel bulk import, Opening Stock grid, 31-March Tarij, Physical Verification Cert, Room Cards & Write-Off DEO pack.') + '</p></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-outline btn-sm" data-fin-act="ds-sub" data-val="consumables">📦 ' + (gu ? 'કન્ઝ્યુમેબલ' : 'Consumables') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-fin-act="open-asset-opening">📋 ' + (gu ? 'શરૂઆતની સિલક' : 'Opening Grid') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-fin-act="open-asset-import">📥 ' + (gu ? 'Excel આયાત' : 'Excel Import') + '</button>' +
            '<button type="button" class="btn btn-teal btn-sm" data-fin-act="open-asset-verify">✔️ ' + (gu ? 'ભૌતિક ખરાઈ' : 'Verify & Cert') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-fin-act="open-asset">➕ ' + (gu ? 'વસ્તુ ઉમેરો' : 'Add Asset') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          // Live Summary Strip + Formal Audit PDF Buttons
          '<div class="sub-box" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
            '<div class="btn-row" style="font-size:12.5px;">' +
              '<span class="badge badge-navy">' + (gu ? 'સક્રિય નંગ: ' : 'Active Qty: ') + filteredActiveQty + '</span>' +
              '<span class="badge badge-teal">' + (gu ? 'મૂલ્ય: ' : 'Value: ') + esc(calc.fmtRs(filteredActiveVal)) + '</span>' +
              '<span class="badge badge-success">✔ ' + (gu ? 'ખરાઈ: ' : 'Verified: ') + verCount + '</span>' +
              (woOrUnuCount ? ('<span class="badge badge-danger">' + (gu ? 'કમી/બિનઉપયોગી: ' : 'WO/Unusable: ') + woOrUnuCount + '</span>') : '') +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-soft btn-sm" data-fin-act="pdf-assets">📄 ' + (gu ? 'રજીસ્ટર PDF' : 'Register PDF') + '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-fin-act="pdf-ds-tarij">📊 ' + (gu ? 'તારીજ PDF (31 માર્ચ)' : 'Tarij PDF') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-fin-act="pdf-ds-writeoff">📑 ' + (gu ? 'બાદપત્રક & DEO પત્ર' : 'Write-Off & DEO PDF') + '</button>' +
            '</div>' +
          '</div>' +

          // Register Filter Pills + Search + Category/Condition Filters
          '<div class="btn-row" style="justify-content:space-between;">' +
            '<div class="btn-row">' +
              '<button type="button" class="filter-chip' + (assetRegFilter === 'ALL' ? ' active' : '') + '" data-fin-act="filter-reg" data-val="ALL">' + (gu ? 'બધા રજીસ્ટર' : 'All') + ' (' + snap.assets.length + ')</button>' +
              '<button type="button" class="filter-chip' + (assetRegFilter === 'DSR' ? ' active' : '') + '" data-fin-act="filter-reg" data-val="DSR">📘 ' + (gu ? 'શાળા DSR' : 'School DSR') + ' (' + dsrCount + ')</button>' +
              '<button type="button" class="filter-chip' + (assetRegFilter === 'SSA' ? ' active' : '') + '" data-fin-act="filter-reg" data-val="SSA">📗 ' + (gu ? 'સમગ્ર શિક્ષા SSA' : 'SSA Register') + ' (' + ssaCount + ')</button>' +
            '</div>' +
            '<div class="btn-row">' +
              '<input type="text" id="fin-asset-search" class="input-control" style="height:34px;width:190px;font-size:12.5px;" value="' + esc(assetSearch) + '" placeholder="' + (gu ? '🔍 વસ્તુ, કોડ, પેજ શોધો...' : '🔍 Search item, code...') + '" />' +
              '<select id="fin-asset-cat" class="select-control" style="height:34px;width:auto;font-size:12px;">' +
                '<option value="ALL">' + (gu ? 'બધા વર્ગ' : 'All Categories') + '</option>' +
                ['Furniture', 'Electronics', 'Lab', 'Sports', 'Library', 'Other'].map(function (c) {
                  return '<option value="' + c + '"' + (assetCatFilter === c ? ' selected' : '') + '>' + c + '</option>';
                }).join('') +
              '</select>' +
              '<select id="fin-asset-cond" class="select-control" style="height:34px;width:auto;font-size:12px;">' +
                '<option value="ALL">' + (gu ? 'બધી સ્થિતિ' : 'All Conditions') + '</option>' +
                '<option value="GOOD"' + (assetCondFilter === 'GOOD' ? ' selected' : '') + '>GOOD</option>' +
                '<option value="REPAIR"' + (assetCondFilter === 'REPAIR' ? ' selected' : '') + '>REPAIR</option>' +
                '<option value="UNUSABLE"' + (assetCondFilter === 'UNUSABLE' ? ' selected' : '') + '>UNUSABLE</option>' +
                '<option value="WRITTEN_OFF"' + (assetCondFilter === 'WRITTEN_OFF' ? ' selected' : '') + '>WRITTEN_OFF</option>' +
              '</select>' +
            '</div>' +
          '</div>' +

          // Room Filter Pills + Room Card PDF
          '<div class="btn-row" style="justify-content:space-between;">' +
            '<div class="btn-row">' +
              '<button type="button" class="filter-chip' + (assetRoomFilter === 'ALL' ? ' active' : '') + '" data-fin-act="filter-room" data-val="ALL">' + (gu ? 'બધા રૂમ' : 'All Rooms') + '</button>' +
              rooms.map(function (rm) {
                return '<button type="button" class="filter-chip' + (assetRoomFilter === rm ? ' active' : '') + '" data-fin-act="filter-room" data-val="' + esc(rm) + '">' + esc(rm) + '</button>';
              }).join('') +
            '</div>' +
            (assetRoomFilter !== 'ALL' ? '<button type="button" class="btn btn-teal btn-sm" data-fin-act="pdf-room-card" data-val="' + esc(assetRoomFilter) + '">🏷️ ' + (gu ? 'રૂમ કાર્ડ PDF (' + esc(assetRoomFilter) + ')' : 'Room Card PDF') + '</button>' : '') +
          '</div>' +

          (filteredAssets.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr>' +
                '<th>' + (gu ? 'કોડ / પેજ' : 'Code/Page') + '</th>' +
                '<th>' + (gu ? 'વસ્તુ અને વિગત' : 'Item & Specs') + '</th>' +
                '<th class="text-center">' + (gu ? 'નંગ' : 'Qty') + '</th>' +
                '<th class="text-right">' + (gu ? 'કુલ કિંમત' : 'Total Cost') + '</th>' +
                '<th>' + (gu ? 'સ્રોત / તારીખ' : 'Source / Date') + '</th>' +
                '<th>' + (gu ? 'રૂમ' : 'Room') + '</th>' +
                '<th>' + (gu ? 'સ્થિતિ / ખરાઈ' : 'Condition') + '</th>' +
                '<th>' + (gu ? 'ક્રિયા' : 'Actions') + '</th>' +
              '</tr></thead><tbody>' + aRows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">🪑</div><strong>' + (gu ? 'કોઈ ડેડસ્ટોક નોંધાયેલ નથી (અથવા ફિલ્ટરમાં મળ્યું નથી)' : 'No dead stock items match') + '</strong><span class="field-hint">' + (gu ? 'જૂનું રજીસ્ટર એકસાથે ઉમેરવા ઉપરનું "📋 શરૂઆતની સિલક" અથવા "📥 Excel આયાત" વાપરો.' : 'Use "Opening Grid" or "Excel Import" above to load existing school registers quickly.') + '</span></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 7: AUDIT, PASSBOOK VERIFICATION & 8 SELF-TESTS ---------- */
  function buildAuditHtml(snap, gu) {
    const calc = global.SS_FIN_CALC;
    const reconRows = snap.reconciliations.map(function (r) {
      const ok = Number(r.diff_paise) === 0;
      return '<tr>' +
        '<td>' + esc(calc.fmtDate(r.verified_date)) + '</td>' +
        '<td><strong>' + esc(calc.getAccountLabel(r.account_code, gu ? 'gu' : 'en')) + '</strong></td>' +
        '<td class="text-right fin-num">' + esc(calc.fmtRs(r.book_paise)) + '</td>' +
        '<td class="text-right fin-num">' + esc(calc.fmtRs(r.physical_paise)) + '</td>' +
        '<td class="text-right fin-num" style="font-weight:700;color:' + (ok ? 'var(--success-700)' : 'var(--danger-700)') + ';">' + esc(calc.fmtRs(r.diff_paise)) + '</td>' +
        '<td>' + esc(r.remarks || '—') + '</td>' +
      '</tr>';
    }).join('');

    const diagHtml = lastDiagResult ? (
      '<div class="stack-sm">' +
        '<div class="tt-banner ' + (lastDiagResult.allPassed ? 'tt-banner-ok' : 'tt-banner-err') + '">' +
          '<span>' + (lastDiagResult.allPassed ? '✅ ' : '❌ ') + (gu ? ('કુલ ' + lastDiagResult.passedCount + ' / ' + lastDiagResult.totalCount + ' હિસાબ ચોકસાઈ ટેસ્ટ પાસ!') : (lastDiagResult.passedCount + ' / ' + lastDiagResult.totalCount + ' Accounting Accuracy Tests Passed!')) + '</span>' +
          '<span class="badge badge-navy">' + (gu ? 'RAM-Isolated (તમારો ડેટા સુરક્ષિત)' : 'Isolated RAM Test') + '</span>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>' + (gu ? 'ટેસ્ટ વિગત' : 'Test Case') + '</th><th>' + (gu ? 'પરિણામ' : 'Details') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th></tr></thead><tbody>' +
          lastDiagResult.results.map(function (r, idx) {
            return '<tr><td>' + (idx + 1) + '</td><td><strong>' + esc(gu ? r.nameGu : r.nameEn) + '</strong></td><td class="fin-num" style="font-size:12.5px;">' + esc(r.detail) + '</td><td><span class="badge ' + (r.pass ? 'badge-success' : 'badge-danger') + '">' + (r.pass ? 'PASS' : 'FAIL') + '</span></td></tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>'
    ) : '<div class="empty-inline-box"><div style="font-size:26px;">🧪</div><strong>' + (gu ? '8 સ્વચાલિત ગણતરી ટેસ્ટ ચલાવો' : 'Run 8 Automated Math & Overlap Tests') + '</strong><span class="field-hint">' + (gu ? 'આ ટેસ્ટ અલગ મેમરીમાં ચાલે છે — તમારા શાળાના અસલ ડેટામાં કોઈ ફેરફાર થતો નથી.' : 'Runs purely in isolated memory without touching your school data.') + '</span></div>';

    const curSt = global.SS_STORE.getState();
    const finLocks = getFinLocks(curSt);
    const lockedFys = Array.isArray(finLocks.fys) ? finLocks.fys : [];
    const lockedMonths = Array.isArray(finLocks.months) ? finLocks.months : [];
    const isCurFyLocked = lockedFys.includes(snap.fy);
    const fyStartYr = parseInt(String(snap.fy).slice(0, 4), 10) || new Date().getFullYear();
    const fyMonthList = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3].map(function (m) {
      const yr = m >= 4 ? fyStartYr : (fyStartYr + 1);
      return yr + '-' + String(m).padStart(2, '0');
    });

    // Cashbook vs Bank Passbook Discrepancy Summary (Latest verification per account vs live closing)
    const discRows = calc.ACCOUNTS.map(function (acc) {
      const liveClosing = snap.accounts[acc.code].closing;
      const latestRec = snap.reconciliations
        .filter(function (r) { return r.account_code === acc.code; })
        .sort(function (a, b) { return String(b.verified_date || '').localeCompare(String(a.verified_date || '')); })[0] || null;
      const phys = latestRec ? Number(latestRec.physical_paise || 0) : null;
      const diff = latestRec ? (phys - liveClosing) : null;
      const statusBadge = !latestRec
        ? '<span class="badge badge-muted">' + (gu ? 'મેળવણી બાકી' : 'Not Verified') + '</span>'
        : diff === 0
          ? '<span class="badge badge-success">✅ ' + (gu ? 'મેળ ખાય છે' : 'Matched') + '</span>'
          : '<span class="badge badge-danger">⚠️ ' + (gu ? 'તફાવત' : 'Discrepancy') + '</span>';
      return '<tr>' +
        '<td><strong>' + acc.icon + ' ' + esc(gu ? acc.shortGu : acc.shortEn) + '</strong></td>' +
        '<td>' + (latestRec ? esc(calc.fmtDate(latestRec.verified_date)) : '—') + '</td>' +
        '<td class="text-right fin-num"><strong>' + esc(calc.fmtRs(liveClosing)) + '</strong></td>' +
        '<td class="text-right fin-num">' + (phys !== null ? esc(calc.fmtRs(phys)) : '—') + '</td>' +
        '<td class="text-right fin-num" style="font-weight:700;color:' + (diff === null ? 'var(--text-muted)' : diff === 0 ? 'var(--success-700)' : 'var(--danger-700)') + ';">' + (diff !== null ? esc(calc.fmtRs(diff)) : '—') + '</td>' +
        '<td class="text-center">' + statusBadge + '</td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        // Card A: Cashbook vs Bank Passbook Discrepancy Summary
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🏦</span><span>' + (gu ? 'રોજમેળ vs પાસબુક તફાવત સારાંશ (Discrepancy Report)' : 'Cashbook vs. Bank Passbook Discrepancy Summary') + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'હાલની ચોપડા સિલક અને છેલ્લી નોંધાયેલ પાસબુક/રોકડ સિલક વચ્ચેનો તફાવત.' : 'Compares live cashbook closing balance against latest verified passbook/cash balance.') + '</p></div>' +
            '<button type="button" class="btn btn-teal btn-sm" data-fin-act="open-recon">✔️ ' + (gu ? 'પાસબુક મેળવો' : 'Verify Now') + '</button>' +
          '</div>' +
          '<div class="card-pad"><div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th>' + (gu ? 'ખાતું' : 'Account') + '</th>' +
            '<th>' + (gu ? 'છેલ્લી તારીખ' : 'Last Verified') + '</th>' +
            '<th class="text-right">' + (gu ? 'હાલનો રોજમેળ' : 'Live Cashbook') + '</th>' +
            '<th class="text-right">' + (gu ? 'પાસબુક / રોકડ' : 'Last Passbook') + '</th>' +
            '<th class="text-right">' + (gu ? 'તફાવત' : 'Discrepancy') + '</th>' +
            '<th class="text-center">' + (gu ? 'સ્થિતિ' : 'Status') + '</th>' +
          '</tr></thead><tbody>' + discRows + '</tbody></table></div></div>' +
        '</div>' +

        // Card B: Financial Period Lock (Month / FY Lock to prevent backdated edits)
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🔒</span><span>' + (gu ? 'હિસાબ મહિનો / નાણાકીય વર્ષ લોક (Period Lock)' : 'Financial Month & FY Lock (Prevent Backdated Edits)') + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'ઓડિટ અથવા પાસબુક મેળવણી પૂર્ણ થયેલ મહિનો લોક કરો જેથી તેમાં ભૂલથી જૂની તારીખની એન્ટ્રી ન થાય.' : 'Lock reconciled months or the full FY so no accidental backdated vouchers can be posted.') + '</p></div>' +
            '<button type="button" class="btn ' + (isCurFyLocked ? 'btn-danger-soft' : 'btn-outline') + ' btn-sm" data-fin-act="toggle-fy-lock">' +
              (isCurFyLocked ? ('🔒 ' + (gu ? 'FY ' + snap.fy + ' લોક છે (Unlock)' : 'FY ' + snap.fy + ' Locked (Unlock)')) : ('🔓 ' + (gu ? 'આખું FY ' + snap.fy + ' લોક કરો' : 'Lock Entire FY ' + snap.fy))) +
            '</button>' +
          '</div>' +
          '<div class="card-pad"><div class="btn-row">' +
            fyMonthList.map(function (ym) {
              const isLk = isCurFyLocked || lockedMonths.includes(ym);
              return '<button type="button" class="filter-chip' + (isLk ? ' active' : '') + '" style="' + (isLk ? 'background:#B91C1C;border-color:#B91C1C;color:#FFFFFF;' : '') + '" data-fin-act="toggle-month-lock" data-val="' + ym + '"' + (isCurFyLocked ? ' disabled' : '') + '>' +
                (isLk ? '🔒 ' : '🔓 ') + ym +
              '</button>';
            }).join('') +
          '</div></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🧪</span><span>' + (gu ? 'સ્વચાલિત ગણતરી અને ઓવરલેપ-પ્રૂફ ટેસ્ટ (Diagnostics)' : 'Automated Accounting & Anti-Overlap Diagnostics') + '</span></h3></div>' +
            '<button type="button" class="btn btn-teal btn-sm" data-fin-act="run-diag">▶ ' + (gu ? 'હમણાં ઓટો-ટેસ્ટ ચલાવો' : 'Run 8 Self-Tests Now') + '</button>' +
          '</div>' +
          '<div class="card-pad">' + diagHtml + '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>✔️</span><span>' + (gu ? 'પાસબુક / રોકડ ભૌતિક મેળવણી નોંધ (Reconciliation Log)' : 'Passbook & Physical Cash Verification Log') + '</span></h3></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-fin-act="open-recon">➕ ' + (gu ? 'નવી મેળવણી નોંધો' : 'Record Verification') + '</button>' +
          '</div>' +
          '<div class="card-pad">' +
            (snap.reconciliations.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'ખાતું' : 'Account') + '</th><th class="text-right">' + (gu ? 'ચોપડા મુજબ' : 'Book') + '</th><th class="text-right">' + (gu ? 'પાસબુક / રોકડ' : 'Actual') + '</th><th class="text-right">' + (gu ? 'તફાવત' : 'Diff') + '</th><th>' + (gu ? 'નોંધ' : 'Remarks') + '</th></tr></thead><tbody>' + reconRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:26px;">✔️</div><strong>' + (gu ? 'હજુ કોઈ પાસબુક મેળવણી નોંધેલ નથી' : 'No reconciliation stamps recorded yet') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ==========================================================================
     MODALS & SAFE ACTION HANDLERS
     ========================================================================== */
  function openOpeningModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const snap = calc.computeFinanceSnapshot(st, fy);

    const body = '<form id="fin-opening-form" class="stack-md">' +
      '<p class="field-hint">' + (gu ? ('નાણાકીય વર્ષ FY ' + fy + ' ની 1 એપ્રિલની ઉઘડતી સિલક દાખલ કરો. દરેક ખાતા માટે અલગ OPENING નોંધ સુરક્ષિત રીતે સેવ થશે.') : ('Set 1 April opening balances for FY ' + fy + '.')) + '</p>' +
      calc.ACCOUNTS.map(function (a) {
        return '<div class="field-group">' +
          '<label class="field-label">' + a.icon + ' ' + esc(gu ? a.gu : a.en) + ' (₹)</label>' +
          '<input type="number" step="0.01" min="0" id="fin-open-' + a.code + '" class="input-control fin-num" value="' + calc.fromPaise(snap.accounts[a.code].opening).toFixed(2) + '" />' +
        '</div>';
      }).join('') +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fin-save-opening" class="btn btn-primary btn-sm">💾 ' + (gu ? 'ઉઘડતી સિલક સેવ કરો' : 'Save Opening Balances') + '</button>';
    global.SS_UI.openModal(gu ? '🏁 1 એપ્રિલ ઉઘડતી સિલક (FY ' + fy + ')' : '🏁 Set Opening Balances (FY ' + fy + ')', body, foot);

    document.getElementById('fin-save-opening').addEventListener('click', function () {
      const startYear = fy.slice(0, 4);
      const openDate = startYear + '-04-01';
      calc.ACCOUNTS.forEach(function (a) {
        const valP = calc.toPaise(document.getElementById('fin-open-' + a.code).value);
        const existing = (st.fin_transactions || []).find(function (t) {
          return t.financial_year === fy && t.tx_type === 'OPENING' && t.account_code === a.code;
        });
        if (existing) {
          global.SS_STORE.upsertRow('fin_transactions', Object.assign({}, existing, { amount_paise: valP }));
        } else if (valP > 0) {
          global.SS_STORE.upsertRow('fin_transactions', {
            financial_year: fy,
            tx_date: openDate,
            tx_type: 'OPENING',
            voucher_no: calc.nextVoucherNo(st.fin_transactions, fy, a.code),
            account_code: a.code,
            contra_to_account: null,
            grant_id: null,
            bill_id: null,
            donor_id: null,
            smc_res_no: '',
            mode: 'Opening',
            party: gu ? 'ઉઘડતી સિલક' : 'Opening Balance',
            narration: 'FY ' + fy + ' Opening',
            amount_paise: valP,
            reversal_of_id: null
          });
        }
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'ઉઘડતી સિલક અપડેટ થઈ!' : 'Opening balances saved!', 'success');
      refresh();
    });
  }

  function openTxModal(txType, preGrantId) {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const snap = calc.computeFinanceSnapshot(st, fy);
    const isRec = txType === 'RECEIPT';

    const grantOpts = '<option value="">' + (gu ? '— જનરલ / બિન-ગ્રાન્ટ —' : '— General / Unallocated —') + '</option>' +
      snap.grants.map(function (gs) {
        const g = gs.grant;
        return '<option value="' + esc(g.id) + '"' + (g.id === preGrantId ? ' selected' : '') + '>' + esc(pickBi(g.name_en, g.name_gu, 'Grant')) + ' (' + calc.fmtRs(gs.closing) + ')</option>';
      }).join('');

    const billOpts = '<option value="">' + (gu ? '— બિલ વિના / સીધો ખર્ચ —' : '— No Bill Linked —') + '</option>' +
      snap.bills.filter(function (eb) { return eb.remainingPaise > 0; }).map(function (eb) {
        return '<option value="' + esc(eb.bill.id) + '">' + esc(eb.bill.bill_no + ' • ' + eb.bill.vendor + ' (બાકી ' + calc.fmtRs(eb.remainingPaise) + ')') + '</option>';
      }).join('');

    const body = '<form id="fin-tx-form" class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="ftx-date" class="input-control" value="' + calc.todayIso() + '" required /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ખાતું પસંદ કરો' : 'Account') + '</label><select id="ftx-acc" class="select-control">' +
          calc.ACCOUNTS.map(function (a) { return '<option value="' + a.code + '">' + a.icon + ' ' + esc(gu ? a.gu : a.en) + ' (' + calc.fmtRs(snap.accounts[a.code].closing) + ')</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રકમ (₹)' : 'Amount (₹)') + '</label><input type="number" step="0.01" min="0.01" id="ftx-amt" class="input-control fin-num" placeholder="0.00" required /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ચૂકવણી / આવક મોડ' : 'Mode') + '</label><select id="ftx-mode" class="select-control">' +
          ['Cash', 'PFMS', 'Cheque', 'UPI', 'Bank'].map(function (m) { return '<option value="' + m + '">' + m + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ગ્રાન્ટ / ફંડ હેડ' : 'Grant / Fund Head') + '</label><select id="ftx-grant" class="select-control">' + grantOpts + '</select></div>' +
        (!isRec ? ('<div class="field-group"><label class="field-label">' + (gu ? 'બિલ લિંક (વૈકલ્પિક)' : 'Link Bill (Optional)') + '</label><select id="ftx-bill" class="select-control">' + billOpts + '</select></div>') :
          '<div class="field-group"><label class="field-label">' + (gu ? 'SMC ઠરાવ / આદેશ નં.' : 'SMC Res / Order No.') + '</label><input type="text" id="ftx-smc" class="input-control" placeholder="દા.ત., ઠરાવ-04" /></div>') +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પાર્ટી / કચેરીનું નામ' : 'Party / Vendor / Office') + '</label><input type="text" id="ftx-party" class="input-control" placeholder="' + (gu ? 'દા.ત., જિલ્લા શિક્ષણ કચેરી / વેપારી' : 'e.g., DEO Office / Vendor') + '" /></div>' +
        (!isRec ? '<div class="field-group"><label class="field-label">' + (gu ? 'SMC ઠરાવ નં. (વૈકલ્પિક)' : 'SMC Resolution No.') + '</label><input type="text" id="ftx-smc" class="input-control" placeholder="દા.ત., ઠરાવ-05" /></div>' : '<div></div>') +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિગત (Narration)' : 'Narration / Purpose') + '</label><input type="text" id="ftx-narr" class="input-control" placeholder="' + (gu ? 'ખર્ચ અથવા આવકની ટૂંકી વિગત' : 'Short description') + '" /></div>' +
      '<div id="ftx-err" class="field-error hidden"></div>' +
    '</form>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="ftx-save" class="btn ' + (isRec ? 'btn-teal' : 'btn-primary') + ' btn-sm">💾 ' + (isRec ? (gu ? 'આવક નોંધો' : 'Post Receipt') : (gu ? 'ખર્ચ નોંધો' : 'Post Payment')) + '</button>';

    global.SS_UI.openModal(isRec ? (gu ? '➕ નવી આવક નોંધો (Receipt)' : '➕ Record Receipt') : (gu ? '➖ નવો ખર્ચ નોંધો (Payment)' : '➖ Record Payment'), body, foot);

    document.getElementById('ftx-save').addEventListener('click', function () {
      const btn = this;
      const errBox = document.getElementById('ftx-err');
      errBox.classList.add('hidden');
      const amtP = calc.toPaise(document.getElementById('ftx-amt').value);
      const accCode = document.getElementById('ftx-acc').value;
      const grantId = document.getElementById('ftx-grant').value || null;
      const billEl = document.getElementById('ftx-bill');
      const billId = billEl ? (billEl.value || null) : null;
      const txDate = document.getElementById('ftx-date').value || calc.todayIso();

      const lk = isFinanceDateLocked(st, txDate, fy);
      if (lk.locked) {
        errBox.textContent = gu ? ('🔒 ' + lk.reason + ' લોક કરેલ છે — લોક કરેલ મહિના/વર્ષમાં નવી એન્ટ્રી અટકાવેલ છે. પહેલા ઓડિટ ટૅબમાં અનલોક કરો.') : ('🔒 Period ' + lk.reason + ' is locked. Unlock it in Audit tab first.');
        errBox.classList.remove('hidden');
        return;
      }
      if (amtP <= 0) {
        errBox.textContent = gu ? 'કૃપા કરીને 0 થી વધુ રકમ દાખલ કરો.' : 'Enter an amount greater than 0.';
        errBox.classList.remove('hidden');
        return;
      }

      // Bill overpayment hard guard
      if (!isRec && billId) {
        const eb = snap.bills.find(function (x) { return x.bill.id === billId; });
        if (eb && amtP > eb.remainingPaise) {
          errBox.textContent = gu
            ? ('આ બિલની બાકી રકમ માત્ર ' + calc.fmtRs(eb.remainingPaise) + ' છે — વધુ ચૂકવણી અટકાવેલ છે.')
            : ('Bill remaining balance is only ' + calc.fmtRs(eb.remainingPaise) + '. Overpayment blocked.');
          errBox.classList.remove('hidden');
          return;
        }
      }

      const doCommit = function () {
        btn.disabled = true;
        const vNo = calc.nextVoucherNo(st.fin_transactions, fy, accCode);
        global.SS_STORE.upsertRow('fin_transactions', {
          financial_year: fy,
          tx_date: txDate,
          tx_type: txType,
          voucher_no: vNo,
          account_code: accCode,
          contra_to_account: null,
          grant_id: grantId,
          bill_id: billId,
          donor_id: null,
          smc_res_no: (document.getElementById('ftx-smc').value || '').trim(),
          mode: document.getElementById('ftx-mode').value,
          party: (document.getElementById('ftx-party').value || '').trim(),
          narration: (document.getElementById('ftx-narr').value || '').trim(),
          amount_paise: amtP,
          reversal_of_id: null
        });
        global.SS_UI.closeModal();
        global.SS_UI.showToast((gu ? 'વાઉચર નોંધાયું: ' : 'Voucher posted: ') + vNo, 'success');
        refresh();
      };

      // Soft negative balance warning guard
      if (!isRec) {
        const accBal = snap.accounts[accCode].closing;
        const gBal = grantId && snap.grantMap[grantId] ? snap.grantMap[grantId].closing : null;
        if (amtP > accBal || (gBal !== null && amtP > gBal)) {
          const warnMsg = gu
            ? ('ચેતવણી: આ ખર્ચ (' + calc.fmtRs(amtP) + ') હાલની ખાતા/ગ્રાન્ટ સિલક કરતાં વધુ છે. શું તમે ખરેખર આગળ વધવા માંગો છો?')
            : ('Warning: This payment (' + calc.fmtRs(amtP) + ') exceeds current account or grant balance. Proceed anyway?');
          global.SS_UI.openConfirm(gu ? 'ઓછી સિલક ચેતવણી' : 'Low Balance Warning', warnMsg, doCommit);
          return;
        }
      }
      doCommit();
    });
  }

  function openContraModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const snap = calc.computeFinanceSnapshot(st, fy);

    const accOpts = calc.ACCOUNTS.map(function (a) {
      return '<option value="' + a.code + '">' + a.icon + ' ' + esc(gu ? a.gu : a.en) + ' (' + calc.fmtRs(snap.accounts[a.code].closing) + ')</option>';
    }).join('');

    const body = '<form id="fin-contra-form" class="stack-md">' +
      '<p class="field-hint">' + (gu ? 'ખાતા વચ્ચે રોકડ ઉપાડ/જમા (દા.ત., SMC ખાતું → રોકડ). આનાથી કુલ શાળા આવક કે ખર્ચ બદલાતા નથી.' : 'Internal transfer between accounts (e.g., SMC → Cash). Zero impact on total income/expense.') + '</p>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fc-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રકમ (₹)' : 'Amount (₹)') + '</label><input type="number" step="0.01" min="0.01" id="fc-amt" class="input-control fin-num" placeholder="0.00" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કયા ખાતામાંથી (From)' : 'From Account') + '</label><select id="fc-from" class="select-control">' + accOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કયા ખાતામાં (To)' : 'To Account') + '</label><select id="fc-to" class="select-control">' + accOpts + '</select></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ / ચેક નં.' : 'Narration / Cheque No.') + '</label><input type="text" id="fc-narr" class="input-control" placeholder="' + (gu ? 'દા.ત., રોકડ ઉપાડ / Self Cheque' : 'e.g., Self cash withdrawal') + '" /></div>' +
      '<div id="fc-err" class="field-error hidden"></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fc-save" class="btn btn-primary btn-sm">⇄ ' + (gu ? 'ટ્રાન્સફર નોંધો' : 'Post Contra') + '</button>';

    global.SS_UI.openModal(gu ? '⇄ કોન્ટ્રા ટ્રાન્સફર (ખાતા વચ્ચે ફેરબદલ)' : '⇄ Contra Transfer (Internal)', body, foot);
    document.getElementById('fc-from').value = 'SMC';
    document.getElementById('fc-to').value = 'CASH';

    document.getElementById('fc-save').addEventListener('click', function () {
      const errBox = document.getElementById('fc-err');
      errBox.classList.add('hidden');
      const fromA = document.getElementById('fc-from').value;
      const toA = document.getElementById('fc-to').value;
      const amtP = calc.toPaise(document.getElementById('fc-amt').value);
      if (fromA === toA) {
        errBox.textContent = gu ? 'બંને ખાતા અલગ હોવા જોઈએ.' : 'Source and destination accounts must differ.';
        errBox.classList.remove('hidden');
        return;
      }
      const cDate = document.getElementById('fc-date').value || calc.todayIso();
      const cLk = isFinanceDateLocked(st, cDate, fy);
      if (cLk.locked) {
        errBox.textContent = gu ? ('🔒 ' + cLk.reason + ' લોક કરેલ છે — આ તારીખમાં કોન્ટ્રા એન્ટ્રી અટકાવેલ છે.') : ('🔒 Period ' + cLk.reason + ' is locked.');
        errBox.classList.remove('hidden');
        return;
      }
      if (amtP <= 0) {
        errBox.textContent = gu ? 'માન્ય રકમ દાખલ કરો.' : 'Enter a valid amount.';
        errBox.classList.remove('hidden');
        return;
      }
      const vNo = calc.nextVoucherNo(st.fin_transactions, fy, fromA);
      global.SS_STORE.upsertRow('fin_transactions', {
        financial_year: fy,
        tx_date: document.getElementById('fc-date').value || calc.todayIso(),
        tx_type: 'CONTRA',
        voucher_no: vNo,
        account_code: fromA,
        contra_to_account: toA,
        grant_id: null,
        bill_id: null,
        donor_id: null,
        smc_res_no: '',
        mode: 'Contra',
        party: calc.getAccountLabel(fromA, gu ? 'gu' : 'en') + ' → ' + calc.getAccountLabel(toA, gu ? 'gu' : 'en'),
        narration: (document.getElementById('fc-narr').value || '').trim() || (gu ? 'આંતરિક ટ્રાન્સફર' : 'Internal Contra Transfer'),
        amount_paise: amtP,
        reversal_of_id: null
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast((gu ? 'કોન્ટ્રા નોંધાયું: ' : 'Contra posted: ') + vNo, 'success');
      refresh();
    });
  }

  function openReverseModal(txId) {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const gu = isGu();
    const orig = (st.fin_transactions || []).find(function (x) { return x.id === txId; });
    if (!orig) return;

    const body = '<div class="stack-md">' +
      '<div class="sub-box"><strong>' + esc(orig.voucher_no) + '</strong> • ' + esc(orig.tx_type) + ' • <strong>' + esc(calc.fmtRs(orig.amount_paise)) + '</strong><div class="field-hint">' + esc(orig.party + ' ' + orig.narration) + '</div></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'રિવર્સ કરવાનું કારણ (ફરજિયાત)' : 'Reason for Reversal (Required)') + '</label><input type="text" id="frev-reason" class="input-control" placeholder="' + (gu ? 'દા.ત., ખોટી રકમ / ખોટું ખાતું પસંદ થયેલ' : 'e.g., Wrong amount or account selected') + '" /></div>' +
    '</div>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="frev-ok" class="btn btn-danger-soft btn-sm">↩ ' + (gu ? 'રિવર્સ વાઉચર નોંધો' : 'Confirm Reversal') + '</button>';
    global.SS_UI.openModal(gu ? '↩ વાઉચર રિવર્સ કરો (Immutable Audit)' : '↩ Reverse Posted Voucher', body, foot);

    document.getElementById('frev-ok').addEventListener('click', function () {
      const reason = (document.getElementById('frev-reason').value || '').trim();
      if (!reason) { global.SS_UI.showToast(gu ? 'રિવર્સનું કારણ લખો.' : 'Enter reversal reason.', 'error'); return; }
      const vNo = calc.nextVoucherNo(st.fin_transactions, orig.financial_year, orig.account_code);
      global.SS_STORE.upsertRow('fin_transactions', {
        financial_year: orig.financial_year,
        tx_date: calc.todayIso(),
        tx_type: 'REVERSAL',
        voucher_no: vNo,
        account_code: orig.account_code,
        contra_to_account: orig.contra_to_account || null,
        grant_id: orig.grant_id || null,
        bill_id: orig.bill_id || null,
        donor_id: orig.donor_id || null,
        smc_res_no: orig.smc_res_no || '',
        mode: orig.mode || 'Cash',
        party: 'REVERSAL of ' + orig.voucher_no,
        narration: reason,
        amount_paise: orig.amount_paise,
        reversal_of_id: orig.id
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast((gu ? 'રિવર્સલ નોંધાયું: ' : 'Reversal posted: ') + vNo, 'success');
      refresh();
    });
  }

  function openGrantModal(editId) {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const g = editId ? (st.fin_grants || []).find(function (x) { return x.id === editId; }) : null;

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ગ્રાન્ટ નામ (ગુજરાતી)' : 'Grant Name (Gujarati)') + '</label><input type="text" id="fg-gu" class="input-control" value="' + esc(g ? g.name_gu : '') + '" placeholder="દા.ત., કમ્પોઝિટ સ્કૂલ ગ્રાન્ટ" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ગ્રાન્ટ નામ (English)' : 'Grant Name (English)') + '</label><input type="text" id="fg-en" class="input-control" value="' + esc(g ? g.name_en : '') + '" placeholder="e.g., Composite School Grant" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મંજૂર રકમ (₹)' : 'Sanctioned (₹)') + '</label><input type="number" step="0.01" min="0" id="fg-sanc" class="input-control fin-num" value="' + (g ? calc.fromPaise(g.sanctioned_paise).toFixed(2) : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? '1 એપ્રિલ ઉઘડતી (₹)' : 'Opening Carry-Fwd (₹)') + '</label><input type="number" step="0.01" min="0" id="fg-open" class="input-control fin-num" value="' + (g ? calc.fromPaise(g.opening_paise).toFixed(2) : '0.00') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વપરાશ અંતિમ તારીખ' : 'Utilization Deadline') + '</label><input type="date" id="fg-dl" class="input-control" value="' + esc(g && g.deadline ? String(g.deadline).slice(0, 10) : '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'આદેશ / પત્ર નં.' : 'Order / Letter Ref') + '</label><input type="text" id="fg-ref" class="input-control" value="' + esc(g ? g.order_ref : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ' : 'Remarks') + '</label><input type="text" id="fg-rem" class="input-control" value="' + esc(g ? g.remarks : '') + '" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fg-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'સેવ કરો' : 'Save Grant') + '</button>';
    global.SS_UI.openModal(g ? (gu ? '✏️ ગ્રાન્ટ સુધારો' : '✏️ Edit Grant') : (gu ? '➕ નવી ગ્રાન્ટ હેડ' : '➕ Add Grant Head'), body, foot);

    document.getElementById('fg-save').addEventListener('click', function () {
      const nmGu = (document.getElementById('fg-gu').value || '').trim();
      const nmEn = (document.getElementById('fg-en').value || '').trim();
      if (!nmGu && !nmEn) { global.SS_UI.showToast(gu ? 'ગ્રાન્ટનું નામ લખો.' : 'Enter grant name.', 'error'); return; }
      global.SS_STORE.upsertRow('fin_grants', Object.assign({}, g || {}, {
        financial_year: fy,
        name_gu: nmGu || nmEn,
        name_en: nmEn || nmGu,
        order_ref: (document.getElementById('fg-ref').value || '').trim(),
        sanctioned_paise: calc.toPaise(document.getElementById('fg-sanc').value),
        opening_paise: calc.toPaise(document.getElementById('fg-open').value),
        deadline: document.getElementById('fg-dl').value || null,
        status: 'active',
        remarks: (document.getElementById('fg-rem').value || '').trim()
      }));
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'ગ્રાન્ટ સેવ થઈ!' : 'Grant saved!', 'success');
      refresh();
    });
  }

  function openBillModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const snap = calc.computeFinanceSnapshot(st, fy);

    const grantOpts = '<option value="">' + (gu ? '— કોઈ પણ / સ્પ્લિટ ગ્રાન્ટ —' : '— Any / Split Grant —') + '</option>' +
      snap.grants.map(function (gs) { return '<option value="' + esc(gs.grant.id) + '">' + esc(pickBi(gs.grant.name_en, gs.grant.name_gu, 'Grant')) + '</option>'; }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બિલ નં.*' : 'Bill No.*') + '</label><input type="text" id="fb-no" class="input-control" placeholder="INV-001" required /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બિલ તારીખ*' : 'Bill Date*') + '</label><input type="date" id="fb-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ફાઈલ નં.' : 'Box File No.') + '</label><input type="text" id="fb-file" class="input-control" placeholder="F-01" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વેપારી / દુકાનનું નામ*' : 'Vendor Name*') + '</label><input type="text" id="fb-vendor" class="input-control" required /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કુલ રકમ (₹)*' : 'Total Amount (₹)*') + '</label><input type="number" step="0.01" min="0.01" id="fb-amt" class="input-control fin-num" required /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વસ્તુ વિગત' : 'Items Summary') + '</label><input type="text" id="fb-items" class="input-control" placeholder="' + (gu ? 'દા.ત., રજીસ્ટર, પેન, ચોક બોક્સ' : 'e.g., Registers, pens, chalk boxes') + '" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સૂચિત ગ્રાન્ટ' : 'Default Grant') + '</label><select id="fb-grant" class="select-control">' + grantOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'SMC ઠરાવ નં.' : 'SMC Res. No.') + '</label><input type="text" id="fb-smc" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'Google Drive લિંક (શ્રેષ્ઠ)' : 'Google Drive Scan Link (Recommended)') + '</label><input type="url" id="fb-drive" class="input-control" placeholder="https://drive.google.com/..." /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અથવા બિલ ફોટો અપલોડ (કમ્પ્રેસ્ડ)' : 'Or Upload Bill Photo (Compressed)') + '</label><input type="file" id="fb-scan" accept="image/*" class="input-control" style="padding-top:9px;" /></div>' +
      '</div>' +
      '<div id="fb-err" class="field-error hidden"></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fb-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'બિલ સેવ કરો' : 'Save Bill') + '</button>';
    global.SS_UI.openModal(gu ? '🧾 નવું બિલ દાખલ કરો' : '🧾 Add Vendor Bill', body, foot);

    document.getElementById('fb-save').addEventListener('click', async function () {
      const btn = this;
      const errBox = document.getElementById('fb-err');
      errBox.classList.add('hidden');
      const billNo = (document.getElementById('fb-no').value || '').trim();
      const vendor = (document.getElementById('fb-vendor').value || '').trim();
      const amtP = calc.toPaise(document.getElementById('fb-amt').value);
      if (!billNo || !vendor || amtP <= 0) {
        errBox.textContent = gu ? 'બિલ નં., વેપારીનું નામ અને રકમ ફરજિયાત છે.' : 'Bill No., Vendor and Amount are required.';
        errBox.classList.remove('hidden');
        return;
      }
      if (calc.findDuplicateBill(st.fin_bills, fy, vendor, billNo)) {
        errBox.textContent = gu ? 'આ વેપારીનો આ બિલ નંબર પહેલેથી નોંધાયેલ છે! ડુપ્લિકેટ બિલ અટકાવેલ છે.' : 'Duplicate bill detected for this vendor & FY!';
        errBox.classList.remove('hidden');
        return;
      }

      btn.disabled = true;
      const billId = global.SS_STORE.genUuid();
      let scanPath = '';
      const fileInp = document.getElementById('fb-scan');
      if (fileInp && fileInp.files && fileInp.files[0] && global.SS_PHOTOS) {
        try {
          const dataUrl = await global.SS_PHOTOS.compressImageFile(fileInp.files[0], { maxW: 1100, maxH: 1500, preservePng: false, quality: 0.74 });
          scanPath = await global.SS_PHOTOS.saveAsset('bills/' + billId + '.jpg', dataUrl);
        } catch (e) { console.warn('Bill image save skipped:', e); scanPath = ''; }
      }

      global.SS_STORE.upsertRow('fin_bills', {
        id: billId,
        financial_year: fy,
        bill_no: billNo,
        bill_date: document.getElementById('fb-date').value || calc.todayIso(),
        file_no: (document.getElementById('fb-file').value || '').trim(),
        vendor: vendor,
        items_summary: (document.getElementById('fb-items').value || '').trim(),
        amount_paise: amtP,
        grant_id: document.getElementById('fb-grant').value || null,
        smc_res_no: (document.getElementById('fb-smc').value || '').trim(),
        drive_url: (document.getElementById('fb-drive').value || '').trim(),
        scan_path: scanPath,
        notes: ''
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'બિલ વોલ્ટમાં સેવ થયું!' : 'Bill saved to Vault!', 'success');
      refresh();
    });
  }

  /* ---------- SPLIT-GRANT & MULTI-ACCOUNT BILL PAYMENT MODAL ---------- */
  function openPayBillModal(billId) {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const snap = calc.computeFinanceSnapshot(st, fy);
    const eb = snap.bills.find(function (x) { return x.bill.id === billId; });
    if (!eb || eb.remainingPaise <= 0) return;

    const b = eb.bill;
    const accOpts = calc.ACCOUNTS.map(function (a) {
      return '<option value="' + a.code + '">' + a.icon + ' ' + esc(gu ? a.shortGu : a.shortEn) + ' (' + calc.fmtRs(snap.accounts[a.code].closing) + ')</option>';
    }).join('');
    const grantOpts = '<option value="">' + (gu ? 'જનરલ' : 'General') + '</option>' +
      snap.grants.map(function (gs) {
        return '<option value="' + esc(gs.grant.id) + '"' + (gs.grant.id === b.grant_id ? ' selected' : '') + '>' + esc(pickBi(gs.grant.name_en, gs.grant.name_gu, 'Grant')) + ' (' + calc.fmtRs(gs.closing) + ')</option>';
      }).join('');

    function splitRowHtml(idx, defaultAmt) {
      return '<div class="sub-box fin-split-row" data-idx="' + idx + '">' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ખાતું' : 'Account') + '</label><select class="select-control fsp-acc">' + accOpts + '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ગ્રાન્ટ / ફંડ' : 'Grant / Fund') + '</label><select class="select-control fsp-grant">' + grantOpts + '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'રકમ (₹)' : 'Amount (₹)') + '</label><input type="number" step="0.01" min="0.01" class="input-control fin-num fsp-amt" value="' + (defaultAmt || '') + '" /></div>' +
        '</div>' +
      '</div>';
    }

    const body = '<div class="stack-md">' +
      '<div class="sub-box" style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">' +
        '<div><strong>🧾 ' + esc(b.bill_no) + '</strong> • ' + esc(b.vendor) + '</div>' +
        '<div>' + (gu ? 'બાકી ચૂકવણી: ' : 'Remaining: ') + '<strong class="fin-num" style="color:var(--danger-700);">' + esc(calc.fmtRs(eb.remainingPaise)) + '</strong></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ચૂકવણી તારીખ' : 'Payment Date') + '</label><input type="date" id="fsp-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ચૂકવણી મોડ' : 'Mode') + '</label><select id="fsp-mode" class="select-control"><option value="PFMS">PFMS</option><option value="Cheque">Cheque</option><option value="Cash">Cash</option><option value="UPI">UPI</option><option value="Bank">Bank</option></select></div>' +
      '</div>' +
      '<div id="fsp-rows" class="stack-sm">' + splitRowHtml(0, calc.fromPaise(eb.remainingPaise).toFixed(2)) + '</div>' +
      '<button type="button" id="fsp-add-row" class="btn btn-outline btn-sm">➕ ' + (gu ? 'બીજી ગ્રાન્ટ / ખાતું ઉમેરો (Split-Grant)' : 'Add Another Grant / Account Split') + '</button>' +
      '<div id="fsp-err" class="field-error hidden"></div>' +
    '</div>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fsp-save" class="btn btn-teal btn-sm">💳 ' + (gu ? 'ચૂકવણી વાઉચર નોંધો' : 'Post Payment Voucher(s)') + '</button>';

    global.SS_UI.openModal(gu ? '💳 બિલ ચૂકવણી / સ્પ્લિટ-ગ્રાન્ટ' : '💳 Pay Bill (Single or Split-Grant)', body, foot);

    document.getElementById('fsp-add-row').addEventListener('click', function () {
      const wrap = document.getElementById('fsp-rows');
      const div = document.createElement('div');
      div.innerHTML = splitRowHtml(wrap.children.length, '');
      wrap.appendChild(div.firstElementChild);
    });

    document.getElementById('fsp-save').addEventListener('click', function () {
      const errBox = document.getElementById('fsp-err');
      errBox.classList.add('hidden');
      const rows = Array.from(document.querySelectorAll('#fsp-rows .fin-split-row'));
      const parts = [];
      let sumP = 0;
      for (let i = 0; i < rows.length; i++) {
        const amtP = calc.toPaise(rows[i].querySelector('.fsp-amt').value);
        if (amtP <= 0) continue;
        sumP += amtP;
        parts.push({
          acc: rows[i].querySelector('.fsp-acc').value,
          grantId: rows[i].querySelector('.fsp-grant').value || null,
          amtP: amtP
        });
      }
      if (!parts.length) {
        errBox.textContent = gu ? 'ઓછામાં ઓછી એક માન્ય રકમ દાખલ કરો.' : 'Enter at least one valid amount.';
        errBox.classList.remove('hidden');
        return;
      }
      if (sumP > eb.remainingPaise) {
        errBox.textContent = gu
          ? ('કુલ ચૂકવણી (' + calc.fmtRs(sumP) + ') બાકી બિલ રકમ (' + calc.fmtRs(eb.remainingPaise) + ') કરતાં વધુ છે! ઓવરપેમેન્ટ અટકાવેલ છે.')
          : ('Total split (' + calc.fmtRs(sumP) + ') exceeds remaining bill balance (' + calc.fmtRs(eb.remainingPaise) + ')!');
        errBox.classList.remove('hidden');
        return;
      }

      const payDate = document.getElementById('fsp-date').value || calc.todayIso();
      const pLk = isFinanceDateLocked(st, payDate, fy);
      if (pLk.locked) {
        errBox.textContent = gu ? ('🔒 ' + pLk.reason + ' લોક કરેલ છે — ચૂકવણી તારીખ બદલો અથવા ઓડિટમાં અનલોક કરો.') : ('🔒 Period ' + pLk.reason + ' is locked.');
        errBox.classList.remove('hidden');
        return;
      }
      const mode = document.getElementById('fsp-mode').value;
      parts.forEach(function (p) {
        const vNo = calc.nextVoucherNo(st.fin_transactions, fy, p.acc);
        global.SS_STORE.upsertRow('fin_transactions', {
          financial_year: fy,
          tx_date: payDate,
          tx_type: 'PAYMENT',
          voucher_no: vNo,
          account_code: p.acc,
          contra_to_account: null,
          grant_id: p.grantId,
          bill_id: b.id,
          donor_id: null,
          smc_res_no: b.smc_res_no || '',
          mode: mode,
          party: b.vendor,
          narration: (gu ? 'બિલ નં. ' : 'Bill ') + b.bill_no + (b.items_summary ? (' — ' + b.items_summary) : ''),
          amount_paise: p.amtP,
          reversal_of_id: null
        });
      });

      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? (parts.length + ' ચૂકવણી વાઉચર સફળતાપૂર્વક નોંધાયા!') : (parts.length + ' payment voucher(s) posted!'), 'success');
      refresh();
    });
  }

  function openDonorModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const snap = calc.computeFinanceSnapshot(st, fy);

    const grantOpts = '<option value="">' + (gu ? '— જનરલ —' : '— General —') + '</option>' +
      snap.grants.map(function (gs) { return '<option value="' + esc(gs.grant.id) + '">' + esc(pickBi(gs.grant.name_en, gs.grant.name_gu, 'Grant')) + '</option>'; }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fd-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'દાન પ્રકાર' : 'Type') + '</label><select id="fd-type" class="select-control"><option value="CASH">' + (gu ? '💵 રોકડ / બેંક દાન' : '💵 Cash Donation') + '</option><option value="IN_KIND">' + (gu ? '🎁 વસ્તુ દાન (In-Kind)' : '🎁 In-Kind Item') + '</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રકમ / અંદાજિત કિંમત (₹)' : 'Amount / Value (₹)') + '</label><input type="number" step="0.01" min="0" id="fd-amt" class="input-control fin-num" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'દાતાનું નામ*' : 'Donor Name*') + '</label><input type="text" id="fd-name" class="input-control" required /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ગામ / સંસ્થા' : 'Village / Org') + '</label><input type="text" id="fd-org" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નિમિત્ત (દા.ત., તિથિ, સ્મૃતિ)' : 'Occasion') + '</label><input type="text" id="fd-occ" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વસ્તુ વિગત (વસ્તુ દાન માટે)' : 'Item Description (for In-Kind)') + '</label><input type="text" id="fd-item" class="input-control" placeholder="' + (gu ? 'દા.ત., 2 પંખા / વોટર કૂલર' : 'e.g., 2 Ceiling Fans') + '" /></div>' +
      '</div>' +
      '<div id="fd-cash-opts" class="sub-box stack-sm">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'કયા ખાતામાં જમા?' : 'Deposit Account') + '</label><select id="fd-acc" class="select-control">' +
            calc.ACCOUNTS.map(function (a) { return '<option value="' + a.code + '">' + a.icon + ' ' + esc(gu ? a.gu : a.en) + '</option>'; }).join('') +
          '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ફંડ / ગ્રાન્ટ ટેગ' : 'Fund Tag') + '</label><select id="fd-grant" class="select-control">' + grantOpts + '</select></div>' +
        '</div>' +
        '<label class="check-row"><input type="checkbox" id="fd-post-ledger" checked /><span>' + (gu ? 'આ રોકડ દાનની સીધી રોજમેળ આવક (Receipt) નોંધો' : 'Auto-post Cash Donation Receipt to Ledger') + '</span></label>' +
      '</div>' +
      '<div id="fd-inkind-opts" class="sub-box hidden">' +
        '<label class="check-row"><input type="checkbox" id="fd-post-asset" checked /><span>' + (gu ? 'આ વસ્તુને સીધી ડેડસ્ટોક રજીસ્ટરમાં ઉમેરો (ખાતા બેલેન્સને અસર કર્યા વિના)' : 'Auto-add In-Kind Item to Dead Stock (zero cashbook impact)') + '</span></label>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fd-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'દાતા સેવ કરો' : 'Save Donor') + '</button>';

    global.SS_UI.openModal(gu ? '🤝 નવો દાતા ઉમેરો' : '🤝 Add Donor Entry', body, foot);

    const typeSel = document.getElementById('fd-type');
    typeSel.addEventListener('change', function () {
      const isCash = this.value === 'CASH';
      document.getElementById('fd-cash-opts').classList.toggle('hidden', !isCash);
      document.getElementById('fd-inkind-opts').classList.toggle('hidden', isCash);
    });

    document.getElementById('fd-save').addEventListener('click', function () {
      const name = (document.getElementById('fd-name').value || '').trim();
      if (!name) { global.SS_UI.showToast(gu ? 'દાતાનું નામ લખો.' : 'Enter donor name.', 'error'); return; }
      const dType = typeSel.value;
      const amtP = calc.toPaise(document.getElementById('fd-amt').value);
      const dDate = document.getElementById('fd-date').value || calc.todayIso();
      const itemDesc = (document.getElementById('fd-item').value || '').trim();
      const recNo = calc.nextDonorReceiptNo(st.fin_donors, fy);
      const donorId = global.SS_STORE.genUuid();
      const accCode = dType === 'CASH' ? document.getElementById('fd-acc').value : '';
      const grantId = dType === 'CASH' ? (document.getElementById('fd-grant').value || null) : null;

      const willPostTx = (dType === 'CASH' && amtP > 0 && document.getElementById('fd-post-ledger').checked);
      const willPostAsset = (dType === 'IN_KIND' && document.getElementById('fd-post-asset').checked);
      const linkedTxId = willPostTx ? global.SS_STORE.genUuid() : null;
      const linkedAssetId = willPostAsset ? global.SS_STORE.genUuid() : null;

      // 1. Save Donor row ONCE first (strictly before child FK rows so Supabase sync never hits FK errors)
      global.SS_STORE.upsertRow('fin_donors', {
        id: donorId,
        financial_year: fy,
        receipt_no: recNo,
        donor_date: dDate,
        donor_name: name,
        village_org: (document.getElementById('fd-org').value || '').trim(),
        mobile: '',
        donation_type: dType,
        amount_paise: amtP,
        item_desc: itemDesc,
        occasion: (document.getElementById('fd-occ').value || '').trim(),
        account_code: accCode,
        grant_id: grantId,
        linked_tx_id: linkedTxId,
        linked_asset_id: linkedAssetId,
        drive_url: '',
        remarks: ''
      });

      // 2. Auto-bridge: Cash -> Ledger Receipt OR In-Kind -> Dead Stock (parent fin_donors is already queued ahead)
      if (willPostTx) {
        const vNo = calc.nextVoucherNo(st.fin_transactions, fy, accCode);
        global.SS_STORE.upsertRow('fin_transactions', {
          id: linkedTxId,
          financial_year: fy,
          tx_date: dDate,
          tx_type: 'RECEIPT',
          voucher_no: vNo,
          account_code: accCode,
          contra_to_account: null,
          grant_id: grantId,
          bill_id: null,
          donor_id: donorId,
          smc_res_no: '',
          mode: accCode === 'CASH' ? 'Cash' : 'Bank',
          party: name,
          narration: (gu ? 'દાતા પહોંચ ' : 'Donor Receipt ') + recNo,
          amount_paise: amtP,
          reversal_of_id: null
        });
      } else if (willPostAsset) {
        global.SS_STORE.upsertRow('fin_assets', {
          id: linkedAssetId,
          register_page: '',
          asset_code: recNo,
          item_name: itemDesc || (gu ? 'દાતા ભેટ વસ્તુ' : 'Donated Item'),
          category: 'Donation',
          specs: (gu ? 'દાતા: ' : 'Donor: ') + name,
          qty: 1,
          rate_paise: amtP,
          total_paise: amtP,
          acquired_date: dDate,
          source: 'DONOR',
          bill_id: null,
          donor_id: donorId,
          room_location: 'Office',
          condition: 'GOOD',
          writeoff_date: null,
          writeoff_smc_res: '',
          last_verified_date: null,
          verify_status: '',
          remarks: recNo
        });
      }

      global.SS_UI.closeModal();
      global.SS_UI.showToast((gu ? 'દાતા નોંધાયા: ' : 'Donor recorded: ') + recNo, 'success');
      refresh();
    });
  }

  function openAssetModal(prefillBill, editAssetId) {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const gu = isGu();
    const ex = editAssetId ? (st.fin_assets || []).find(function (x) { return x.id === editAssetId; }) : null;
    const initReg = ex ? getAssetRegType(ex) : (assetRegFilter === 'SSA' ? 'SSA' : 'DSR');
    const initCat = ex ? (ex.category || 'Furniture') : 'Furniture';
    const initCode = ex ? (ex.asset_code || nextAssetCode(st.fin_assets, initReg, initCat)) : nextAssetCode(st.fin_assets, initReg, initCat);
    const roomDatalist = getSuggestedRooms(st).map(function (rm) { return '<option value="' + esc(rm) + '"></option>'; }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રજીસ્ટર પ્રકાર*' : 'Register Type*') + '</label>' +
          '<select id="fa-reg" class="select-control">' +
            '<option value="DSR"' + (initReg === 'DSR' ? ' selected' : '') + '>📘 ' + (gu ? 'શાળા ડેડસ્ટોક (DSR)' : 'School Dead Stock (DSR)') + '</option>' +
            '<option value="SSA"' + (initReg === 'SSA' ? ' selected' : '') + '>📗 ' + (gu ? 'સમગ્ર શિક્ષા (SSA)' : 'Samagra Shiksha (SSA)') + '</option>' +
          '</select>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ઓટો એસેટ કોડ' : 'Asset Code') + '</label><input type="text" id="fa-code" class="input-control fin-num" value="' + esc(initCode) + '" placeholder="DSR/F/01" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ભૌતિક રજીસ્ટર પેજ નં.' : 'Register Page No.') + '</label><input type="text" id="fa-page" class="input-control" value="' + esc(ex ? ex.register_page : '') + '" placeholder="P-12" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વસ્તુનું નામ*' : 'Item Name*') + '</label><input type="text" id="fa-name" class="input-control" value="' + esc(ex ? ex.item_name : (prefillBill ? prefillBill.items_summary : '')) + '" required /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રૂમ / સ્થળ (વર્ગ સૂચન સાથે)' : 'Room / Location') + '</label><input type="text" id="fa-room" list="fa-room-list" class="input-control" value="' + esc(ex ? (ex.room_location || 'Office') : (assetRoomFilter !== 'ALL' ? assetRoomFilter : 'Office')) + '" placeholder="Office / Std 9-A / Lab" /><datalist id="fa-room-list">' + roomDatalist + '</datalist></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વર્ગ (Category)' : 'Category') + '</label><select id="fa-cat" class="select-control">' +
          ['Furniture', 'Electronics', 'Lab', 'Sports', 'Library', 'Other'].map(function (c) {
            return '<option value="' + c + '"' + (initCat === c ? ' selected' : '') + '>' + c + '</option>';
          }).join('') +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નંગ (Qty)' : 'Quantity') + '</label><input type="number" min="1" id="fa-qty" class="input-control fin-num" value="' + (ex ? (ex.qty || 1) : 1) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'એકમ ભાવ (₹)' : 'Unit Rate (₹)') + '</label><input type="number" step="0.01" min="0" id="fa-rate" class="input-control fin-num" value="' + (ex ? calc.fromPaise(ex.rate_paise).toFixed(2) : (prefillBill ? calc.fromPaise(prefillBill.amount_paise).toFixed(2) : '0.00')) + '" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ખરીદ/પ્રાપ્ત તારીખ' : 'Acquired Date') + '</label><input type="date" id="fa-date" class="input-control" value="' + esc(ex ? ex.acquired_date : (prefillBill ? prefillBill.bill_date : calc.todayIso())) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સ્રોત' : 'Source') + '</label><select id="fa-src" class="select-control">' +
          '<option value="GRANT"' + (!ex || ex.source === 'GRANT' ? ' selected' : '') + '>' + (gu ? 'ગ્રાન્ટ' : 'Grant') + '</option>' +
          '<option value="DONOR"' + (ex && ex.source === 'DONOR' ? ' selected' : '') + '>' + (gu ? 'દાતા' : 'Donor') + '</option>' +
          '<option value="GOVT"' + (ex && ex.source === 'GOVT' ? ' selected' : '') + '>' + (gu ? 'સરકારી પુરવઠો' : 'Govt Supply') + '</option>' +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થિતિ' : 'Condition') + '</label><select id="fa-cond" class="select-control"' + (ex && ex.condition === 'WRITTEN_OFF' ? ' disabled' : '') + '>' +
          '<option value="GOOD"' + (!ex || ex.condition === 'GOOD' ? ' selected' : '') + '>' + (gu ? 'સારી (GOOD)' : 'GOOD') + '</option>' +
          '<option value="REPAIR"' + (ex && ex.condition === 'REPAIR' ? ' selected' : '') + '>' + (gu ? 'સમારકામ (REPAIR)' : 'REPAIR') + '</option>' +
          '<option value="UNUSABLE"' + (ex && ex.condition === 'UNUSABLE' ? ' selected' : '') + '>' + (gu ? 'બિનઉપયોગી (UNUSABLE)' : 'UNUSABLE') + '</option>' +
          (ex && ex.condition === 'WRITTEN_OFF' ? '<option value="WRITTEN_OFF" selected>WRITTEN_OFF</option>' : '') +
        '</select></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બ્રાન્ડ / મોડેલ / બિલ વિગત' : 'Brand / Specs') + '</label><input type="text" id="fa-specs" class="input-control" value="' + esc(ex ? ex.specs : (prefillBill ? ('Bill ' + prefillBill.bill_no + ' • ' + prefillBill.vendor) : '')) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ (વૈકલ્પિક)' : 'Remarks') + '</label><input type="text" id="fa-rem" class="input-control" value="' + esc(ex ? ex.remarks : '') + '" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fa-save" class="btn btn-primary btn-sm">💾 ' + (ex ? (gu ? 'અપડેટ કરો' : 'Update Asset') : (gu ? 'ડેડસ્ટોક સેવ કરો' : 'Save Asset')) + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ ડેડસ્ટોક વસ્તુ સુધારો' : '✏️ Edit Dead Stock Asset') : (gu ? '🪑 ડેડસ્ટોક વસ્તુ ઉમેરો' : '🪑 Add Dead Stock Asset'), body, foot);

    const syncAutoCode = function () {
      if (ex && ex.asset_code) return;
      const rSel = document.getElementById('fa-reg').value;
      const cSel = document.getElementById('fa-cat').value;
      document.getElementById('fa-code').value = nextAssetCode(st.fin_assets, rSel, cSel);
    };
    document.getElementById('fa-reg').addEventListener('change', syncAutoCode);
    document.getElementById('fa-cat').addEventListener('change', syncAutoCode);

    document.getElementById('fa-save').addEventListener('click', function () {
      const name = (document.getElementById('fa-name').value || '').trim();
      if (!name) { global.SS_UI.showToast(gu ? 'વસ્તુનું નામ લખો.' : 'Enter item name.', 'error'); return; }
      const qty = Math.max(1, parseInt(document.getElementById('fa-qty').value, 10) || 1);
      const rateP = calc.toPaise(document.getElementById('fa-rate').value);
      const regVal = document.getElementById('fa-reg').value;
      const catVal = document.getElementById('fa-cat').value;
      let codeVal = (document.getElementById('fa-code').value || '').trim().toUpperCase();
      if (!codeVal) codeVal = nextAssetCode(st.fin_assets, regVal, catVal);
      // Ensure code prefix reflects selected register if user switched DSR <-> SSA on edit
      if (regVal === 'SSA' && !/^SSA/i.test(codeVal)) codeVal = 'SSA/' + codeVal.replace(/^DSR\//i, '');
      if (regVal === 'DSR' && /^SSA/i.test(codeVal)) codeVal = 'DSR/' + codeVal.replace(/^SSA\//i, '');

      global.SS_STORE.upsertRow('fin_assets', {
        id: ex ? ex.id : undefined,
        register_page: (document.getElementById('fa-page').value || '').trim(),
        asset_code: codeVal,
        item_name: name,
        category: catVal,
        specs: (document.getElementById('fa-specs').value || '').trim(),
        qty: qty,
        rate_paise: rateP,
        total_paise: qty * rateP,
        acquired_date: document.getElementById('fa-date').value || calc.todayIso(),
        source: document.getElementById('fa-src').value,
        bill_id: ex ? ex.bill_id : (prefillBill ? prefillBill.id : null),
        donor_id: ex ? ex.donor_id : null,
        room_location: (document.getElementById('fa-room').value || 'Office').trim(),
        condition: (ex && ex.condition === 'WRITTEN_OFF') ? 'WRITTEN_OFF' : (document.getElementById('fa-cond').value || 'GOOD'),
        writeoff_date: ex ? ex.writeoff_date : null,
        writeoff_smc_res: ex ? ex.writeoff_smc_res : '',
        last_verified_date: ex ? ex.last_verified_date : null,
        verify_status: ex ? ex.verify_status : '',
        remarks: (document.getElementById('fa-rem').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(ex ? (gu ? 'ડેડસ્ટોક અપડેટ થયું!' : 'Asset updated!') : (gu ? 'ડેડસ્ટોકમાં ઉમેરાયું!' : 'Added to Dead Stock!'), 'success');
      refresh();
    });
  }

  function openWriteOffModal(assetId) {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const gu = isGu();
    const a = (st.fin_assets || []).find(function (x) { return x.id === assetId; });
    if (!a) return;
    const smcRes = (st.smc_resolutions || []).slice().sort(function (x, y) {
      return String(y.resolution_date || '').localeCompare(String(x.resolution_date || ''));
    });
    const smcPick = smcRes.length
      ? ('<div class="field-group"><label class="field-label">' + (gu ? 'નોંધાયેલ SMC ઠરાવમાંથી પસંદ કરો (વૈકલ્પિક)' : 'Pick from Saved SMC Resolutions (Optional)') + '</label>' +
          '<select id="fwo-smc-pick" class="select-control"><option value="">— ' + (gu ? 'પસંદ કરો' : 'Select') + ' —</option>' +
            smcRes.map(function (r) { return '<option value="' + esc(r.resolution_no) + '">' + esc('ઠરાવ નં. ' + r.resolution_no + ' (' + calc.fmtDate(r.resolution_date) + ') — ' + String(r.agenda_title || '').slice(0, 42)) + '</option>'; }).join('') +
          '</select></div>')
      : '';

    const body = '<div class="stack-md">' +
      '<div class="sub-box"><strong>' + esc(a.item_name) + '</strong> (' + (a.qty || 1) + ' • ' + esc(calc.fmtRs(a.total_paise)) + ' • ' + esc(a.room_location) + ')</div>' +
      smcPick +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રાઇટ-ઓફ તારીખ' : 'Write-Off Date') + '</label><input type="date" id="fwo-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'SMC ઠરાવ નં.*' : 'SMC Resolution No.*') + '</label><input type="text" id="fwo-smc" class="input-control" placeholder="દા.ત., ઠરાવ-12" required /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'કમી કરવાનું કારણ (વૈકલ્પિક)' : 'Condemnation Reason (Optional)') + '</label><input type="text" id="fwo-rem" class="input-control" value="' + esc(a.remarks || '') + '" placeholder="' + (gu ? 'દા.ત. સંપૂર્ણ તૂટેલ / સમારકામ થઈ શકે તેમ નથી' : 'e.g. Damaged beyond economical repair') + '" /></div>' +
    '</div>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fwo-ok" class="btn btn-danger-soft btn-sm">' + (gu ? 'રાઇટ-ઓફ નોંધો' : 'Confirm Write-Off') + '</button>';
    global.SS_UI.openModal(gu ? '⚠️ ડેડસ્ટોક રાઇટ-ઓફ (SMC ઠરાવ સાથે)' : '⚠️ Write-Off Asset', body, foot);

    const pickEl = document.getElementById('fwo-smc-pick');
    if (pickEl) {
      pickEl.addEventListener('change', function () {
        if (pickEl.value) document.getElementById('fwo-smc').value = pickEl.value;
      });
    }

    document.getElementById('fwo-ok').addEventListener('click', function () {
      const resNo = (document.getElementById('fwo-smc').value || '').trim();
      if (!resNo) { global.SS_UI.showToast(gu ? 'SMC ઠરાવ નંબર ફરજિયાત છે.' : 'SMC Resolution No. required.', 'error'); return; }
      global.SS_STORE.upsertRow('fin_assets', Object.assign({}, a, {
        condition: 'WRITTEN_OFF',
        writeoff_date: document.getElementById('fwo-date').value || calc.todayIso(),
        writeoff_smc_res: resNo,
        remarks: (document.getElementById('fwo-rem').value || a.remarks || '').trim()
      }));
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'રાઇટ-ઓફ નોંધાયું.' : 'Asset marked Written Off.', 'success');
      refresh();
    });
  }

  /* ---------- NEW v2.4.1 MODAL 1: QUICK OPENING STOCK GRID ---------- */
  function openOpeningStockModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const gu = isGu();
    const fy = getFY(st);
    const fyYear = parseInt(String(fy).slice(0, 4), 10) || new Date().getFullYear();
    const defaultDate = (fyYear - 1) + '-04-01';
    const roomOpts = getSuggestedRooms(st).map(function (rm) { return '<option value="' + esc(rm) + '"></option>'; }).join('');
    let rowIdx = 0;

    function buildRowTr() {
      rowIdx++;
      return '<tr class="fos-row">' +
        '<td><input type="text" class="input-control fos-page" style="height:32px;font-size:12px;" placeholder="P-' + rowIdx + '" /></td>' +
        '<td><input type="text" class="input-control fos-name" style="height:32px;font-size:12px;" placeholder="' + (gu ? 'વસ્તુનું નામ...' : 'Item name...') + '" /></td>' +
        '<td><select class="select-control fos-cat" style="height:32px;font-size:12px;"><option value="Furniture">Furniture</option><option value="Electronics">Electronics</option><option value="Lab">Lab</option><option value="Sports">Sports</option><option value="Library">Library</option><option value="Other">Other</option></select></td>' +
        '<td><input type="number" min="1" class="input-control fin-num fos-qty" style="height:32px;font-size:12px;width:64px;" value="1" /></td>' +
        '<td><input type="number" min="0" step="0.01" class="input-control fin-num fos-val" style="height:32px;font-size:12px;width:96px;" placeholder="0" /></td>' +
        '<td><input type="text" list="fos-room-dl" class="input-control fos-room" style="height:32px;font-size:12px;width:105px;" value="Office" /></td>' +
      '</tr>';
    }

    const initRows = [1, 2, 3, 4, 5].map(buildRowTr).join('');
    const body = '<div class="stack-md">' +
      '<p class="field-hint">' + (gu ? 'જૂના ભૌતિક ડેડસ્ટોક રજીસ્ટરની શરૂઆતની સિલક ઝડપથી એકસાથે દાખલ કરો. દરેક વસ્તુને આપમેળે DSR / SSA કોડ મળી જશે.' : 'Quickly enter existing physical register opening stock in batch. Auto DSR/SSA codes are assigned.') + '</p>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'રજીસ્ટર પ્રકાર' : 'Register') + '</label><select id="fos-reg" class="select-control"><option value="DSR">📘 ' + (gu ? 'શાળા DSR' : 'School DSR') + '</option><option value="SSA">📗 ' + (gu ? 'સમગ્ર શિક્ષા SSA' : 'SSA') + '</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'શરૂઆતની તારીખ (FY પહેલા)' : 'Opening Date') + '</label><input type="date" id="fos-date" class="input-control" value="' + defaultDate + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મૂળ સ્રોત' : 'Source') + '</label><select id="fos-src" class="select-control"><option value="GOVT">' + (gu ? 'સરકારી પુરવઠો' : 'Govt Supply') + '</option><option value="GRANT">' + (gu ? 'ગ્રાન્ટ' : 'Grant') + '</option><option value="DONOR">' + (gu ? 'દાતા' : 'Donor') + '</option></select></div>' +
      '</div>' +
      '<datalist id="fos-room-dl">' + roomOpts + '</datalist>' +
      '<div class="table-wrap" style="max-height:280px;overflow-y:auto;">' +
        '<table class="data-table"><thead><tr>' +
          '<th style="width:12%;">' + (gu ? 'પેજ' : 'Page') + '</th>' +
          '<th>' + (gu ? 'વસ્તુનું નામ*' : 'Item Name*') + '</th>' +
          '<th style="width:18%;">' + (gu ? 'વર્ગ' : 'Category') + '</th>' +
          '<th style="width:10%;">' + (gu ? 'નંગ' : 'Qty') + '</th>' +
          '<th style="width:16%;">' + (gu ? 'કુલ મૂલ્ય ₹' : 'Total ₹') + '</th>' +
          '<th style="width:16%;">' + (gu ? 'રૂમ' : 'Room') + '</th>' +
        '</tr></thead><tbody id="fos-tbody">' + initRows + '</tbody></table>' +
      '</div>' +
      '<div><button type="button" id="fos-add5" class="btn btn-outline btn-sm">➕ ' + (gu ? 'વધુ 5 હરોળ ઉમેરો' : 'Add 5 More Rows') + '</button></div>' +
    '</div>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fos-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'તમામ શરૂઆતની સિલક સેવ કરો' : 'Save Opening Stock') + '</button>';
    global.SS_UI.openModal(gu ? '📋 ડેડસ્ટોક શરૂઆતની સિલક (Quick Opening Grid)' : '📋 Quick Opening Stock Entry', body, foot);

    document.getElementById('fos-add5').addEventListener('click', function () {
      const tb = document.getElementById('fos-tbody');
      if (tb) tb.insertAdjacentHTML('beforeend', [1, 2, 3, 4, 5].map(buildRowTr).join(''));
    });

    document.getElementById('fos-save').addEventListener('click', function () {
      const reg = document.getElementById('fos-reg').value;
      const dt = document.getElementById('fos-date').value || defaultDate;
      const src = document.getElementById('fos-src').value;
      const trs = Array.from(document.querySelectorAll('#fos-tbody .fos-row'));
      let added = 0;
      const workingAssets = (global.SS_STORE.getState().fin_assets || []).slice();

      trs.forEach(function (tr) {
        const name = (tr.querySelector('.fos-name').value || '').trim();
        if (!name) return;
        const page = (tr.querySelector('.fos-page').value || '').trim();
        const cat = tr.querySelector('.fos-cat').value || 'Furniture';
        const qty = Math.max(1, parseInt(tr.querySelector('.fos-qty').value, 10) || 1);
        const totP = calc.toPaise(tr.querySelector('.fos-val').value || 0);
        const rateP = qty > 0 ? Math.round(totP / qty) : totP;
        const room = (tr.querySelector('.fos-room').value || 'Office').trim();
        const code = nextAssetCode(workingAssets, reg, cat);
        const rowObj = {
          register_page: page,
          asset_code: code,
          item_name: name,
          category: cat,
          specs: gu ? 'શરૂઆતની સિલક' : 'Opening Stock',
          qty: qty,
          rate_paise: rateP,
          total_paise: totP,
          acquired_date: dt,
          source: src,
          bill_id: null,
          donor_id: null,
          room_location: room,
          condition: 'GOOD',
          writeoff_date: null,
          writeoff_smc_res: '',
          last_verified_date: null,
          verify_status: '',
          remarks: ''
        };
        workingAssets.push(rowObj);
        global.SS_STORE.upsertRow('fin_assets', rowObj);
        added++;
      });

      if (!added) { global.SS_UI.showToast(gu ? 'ઓછામાં ઓછી એક વસ્તુનું નામ દાખલ કરો.' : 'Enter at least one item name.', 'error'); return; }
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? (added + ' ડેડસ્ટોક વસ્તુઓ શરૂઆતની સિલકમાં ઉમેરાઈ!') : (added + ' opening stock items saved!'), 'success');
      refresh();
    });
  }

  /* ---------- NEW v2.4.1 MODAL 2: EXCEL BULK IMPORT (TEMPLATE + UPLOAD) ---------- */
  function openAssetImportModal() {
    const calc = global.SS_FIN_CALC;
    const gu = isGu();
    let parsedRows = [];

    const body = '<div class="stack-md">' +
      '<div class="sub-box stack-sm">' +
        '<div style="font-weight:700;font-size:13px;color:var(--navy-800);">' + (gu ? 'સ્ટેપ ૧: તૈયાર Excel ટેમ્પલેટ ડાઉનલોડ કરો' : 'Step 1: Download Excel Template') + '</div>' +
        '<div class="field-hint">' + (gu ? 'આ નમૂનામાં જૂના ડેડસ્ટોકની યાદી ભરો (DSR અથવા SSA) અને નીચે અપલોડ કરો.' : 'Fill your existing school dead stock rows (DSR or SSA) and upload below.') + '</div>' +
        '<div><button type="button" id="fai-tpl" class="btn btn-soft btn-sm">📥 ' + (gu ? 'Excel ટેમ્પલેટ ડાઉનલોડ (.xlsx)' : 'Download Template (.xlsx)') + '</button></div>' +
      '</div>' +
      '<div class="sub-box stack-sm">' +
        '<div style="font-weight:700;font-size:13px;color:var(--navy-800);">' + (gu ? 'સ્ટેપ ૨: ભરેલી Excel (.xlsx / .csv) ફાઇલ અપલોડ કરો' : 'Step 2: Upload Filled Excel / CSV') + '</div>' +
        '<input type="file" id="fai-file" accept=".xlsx,.xls,.csv" class="input-control" />' +
        '<div id="fai-preview" class="field-hint">' + (gu ? 'ફાઇલ પસંદ કરતા જ અહીં પ્રિવ્યુ દેખાશે...' : 'Preview will appear here after selecting file...') + '</div>' +
      '</div>' +
    '</div>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fai-import" class="btn btn-teal btn-sm" disabled>📥 ' + (gu ? 'તમામ વસ્તુઓ આયાત કરો' : 'Import All Items') + '</button>';
    global.SS_UI.openModal(gu ? '📥 ડેડસ્ટોક Excel બલ્ક આયાત' : '📥 Bulk Import Dead Stock from Excel', body, foot);

    document.getElementById('fai-tpl').addEventListener('click', function () {
      if (!global.XLSX) { global.SS_UI.showToast(gu ? 'XLSX લાઇબ્રેરી લોડ થઈ નથી.' : 'XLSX library not loaded.', 'error'); return; }
      const sample = [
        { Register: 'DSR', 'Page No': 'P-01', 'Item Name': 'Steel Bench (3 Seater)', Category: 'Furniture', Qty: 15, 'Rate (Rs)': 3500, 'Date (YYYY-MM-DD)': '2024-06-15', Source: 'GRANT', Room: 'Std 9-A', Condition: 'GOOD', Specs: 'Heavy Iron Frame' },
        { Register: 'SSA', 'Page No': 'P-04', 'Item Name': 'Smart TV 55 Inch', Category: 'Electronics', Qty: 1, 'Rate (Rs)': 42000, 'Date (YYYY-MM-DD)': '2025-02-10', Source: 'GOVT', Room: 'Computer Lab', Condition: 'GOOD', Specs: 'Gyankunj SSA Supply' }
      ];
      const wb = global.XLSX.utils.book_new();
      const ws = global.XLSX.utils.json_to_sheet(sample);
      global.XLSX.utils.book_append_sheet(wb, ws, 'DeadStock_Import');
      global.XLSX.writeFile(wb, 'DeadStock_Import_Template.xlsx');
      global.SS_UI.showToast(gu ? 'ટેમ્પલેટ ડાઉનલોડ થયું!' : 'Template downloaded!', 'success');
    });

    function pickCol(row, keys) {
      const rKeys = Object.keys(row || {});
      for (let i = 0; i < keys.length; i++) {
        const want = keys[i].toLowerCase();
        const found = rKeys.find(function (k) { return k.trim().toLowerCase() === want || k.trim().toLowerCase().indexOf(want) !== -1; });
        if (found && row[found] !== undefined && row[found] !== null && String(row[found]).trim() !== '') return String(row[found]).trim();
      }
      return '';
    }

    function normCat(v) {
      const s = String(v || '').toLowerCase();
      if (/furn|ફર્નિચર|bench|table|chair/.test(s)) return 'Furniture';
      if (/elec|ઇલેક્ટ્રો|comp|tv|fan|print|it/.test(s)) return 'Electronics';
      if (/lab|પ્રયોગ|sci/.test(s)) return 'Lab';
      if (/sport|રમત/.test(s)) return 'Sports';
      if (/lib|પુસ્તક|book/.test(s)) return 'Library';
      return 'Other';
    }

    function normDate(v) {
      if (!v) return calc.todayIso();
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
      const m = v.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
      if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
      const num = Number(v);
      if (Number.isFinite(num) && num > 20000 && num < 70000) {
        const d = new Date(Math.round((num - 25569) * 86400 * 1000));
        if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
      }
      return calc.todayIso();
    }

    document.getElementById('fai-file').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file || !global.XLSX) return;
      const reader = new FileReader();
      reader.onload = function (ev) {
        try {
          const wb = global.XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
          const ws = wb.Sheets[wb.SheetNames[0]];
          const raw = global.XLSX.utils.sheet_to_json(ws, { defval: '' });
          parsedRows = raw.map(function (r) {
            const name = pickCol(r, ['item name', 'item', 'વસ્તુ', 'name']);
            if (!name) return null;
            const regRaw = pickCol(r, ['register', 'રજીસ્ટર', 'type']).toUpperCase();
            const reg = regRaw.indexOf('SSA') !== -1 ? 'SSA' : 'DSR';
            const qty = Math.max(1, parseInt(pickCol(r, ['qty', 'quantity', 'નંગ']), 10) || 1);
            const rateRs = Number(pickCol(r, ['rate', 'ભાવ', 'price'])) || 0;
            const totRs = Number(pickCol(r, ['total', 'કુલ', 'amount', 'value'])) || 0;
            const rateP = rateRs > 0 ? calc.toPaise(rateRs) : (totRs > 0 ? Math.round(calc.toPaise(totRs) / qty) : 0);
            const totalP = totRs > 0 ? calc.toPaise(totRs) : (qty * rateP);
            const srcRaw = pickCol(r, ['source', 'સ્રોત']).toUpperCase();
            const src = srcRaw.indexOf('DON') !== -1 ? 'DONOR' : srcRaw.indexOf('GOV') !== -1 ? 'GOVT' : 'GRANT';
            const condRaw = pickCol(r, ['condition', 'સ્થિતિ']).toUpperCase();
            const cond = condRaw.indexOf('REP') !== -1 ? 'REPAIR' : condRaw.indexOf('UNU') !== -1 ? 'UNUSABLE' : 'GOOD';
            return {
              reg: reg,
              register_page: pickCol(r, ['page', 'પેજ']),
              item_name: name,
              category: normCat(pickCol(r, ['category', 'વર્ગ'])),
              qty: qty,
              rate_paise: rateP,
              total_paise: totalP,
              acquired_date: normDate(pickCol(r, ['date', 'તારીખ'])),
              source: src,
              room_location: pickCol(r, ['room', 'location', 'રૂમ', 'સ્થળ']) || 'Office',
              condition: cond,
              specs: pickCol(r, ['specs', 'brand', 'વિગત', 'remarks'])
            };
          }).filter(Boolean);

          const prevEl = document.getElementById('fai-preview');
          const btnEl = document.getElementById('fai-import');
          if (!parsedRows.length) {
            prevEl.innerHTML = '<span style="color:var(--danger-700);">' + (gu ? 'કોઈ માન્ય વસ્તુ મળી નથી. કૃપા કરીને ટેમ્પલેટ કોલમ તપાસો.' : 'No valid rows found. Check template headers.') + '</span>';
            btnEl.disabled = true;
            return;
          }
          prevEl.innerHTML = '<strong style="color:var(--success-700);">✅ ' + parsedRows.length + (gu ? ' વસ્તુઓ આયાત માટે તૈયાર:' : ' items ready to import:') + '</strong><div style="margin-top:4px;max-height:130px;overflow-y:auto;">' +
            parsedRows.slice(0, 8).map(function (r, idx) {
              return '<div>' + (idx + 1) + '. [' + r.reg + '] <strong>' + esc(r.item_name) + '</strong> (' + r.qty + ' • ' + esc(calc.fmtRs(r.total_paise)) + ' • ' + esc(r.room_location) + ')</div>';
            }).join('') +
            (parsedRows.length > 8 ? ('<div>... +' + (parsedRows.length - 8) + ' more</div>') : '') + '</div>';
          btnEl.disabled = false;
        } catch (err) {
          global.SS_UI.showToast(gu ? 'Excel ફાઇલ વાંચવામાં ભૂલ આવી.' : 'Failed to parse Excel file.', 'error');
        }
      };
      reader.readAsArrayBuffer(file);
    });

    document.getElementById('fai-import').addEventListener('click', function () {
      if (!parsedRows.length) return;
      const workingAssets = (global.SS_STORE.getState().fin_assets || []).slice();
      parsedRows.forEach(function (r) {
        const code = nextAssetCode(workingAssets, r.reg, r.category);
        const obj = {
          register_page: r.register_page,
          asset_code: code,
          item_name: r.item_name,
          category: r.category,
          specs: r.specs,
          qty: r.qty,
          rate_paise: r.rate_paise,
          total_paise: r.total_paise,
          acquired_date: r.acquired_date,
          source: r.source,
          bill_id: null,
          donor_id: null,
          room_location: r.room_location,
          condition: r.condition,
          writeoff_date: null,
          writeoff_smc_res: '',
          last_verified_date: null,
          verify_status: '',
          remarks: ''
        };
        workingAssets.push(obj);
        global.SS_STORE.upsertRow('fin_assets', obj);
      });
      const cnt = parsedRows.length;
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? (cnt + ' ડેડસ્ટોક વસ્તુઓ Excel માંથી સફળતાપૂર્વક આયાત થઈ!') : (cnt + ' assets imported from Excel!'), 'success');
      refresh();
    });
  }

  /* ---------- NEW v2.4.1 MODAL 3: PHYSICAL VERIFICATION & CERTIFICATE PDF ---------- */
  function openVerificationModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const gu = isGu();
    const fy = getFY(st);
    const activeAssets = (st.fin_assets || []).filter(function (a) {
      if (a.condition === 'WRITTEN_OFF') return false;
      if (assetRegFilter !== 'ALL' && getAssetRegType(a) !== assetRegFilter) return false;
      return true;
    });
    if (!activeAssets.length) {
      global.SS_UI.showToast(gu ? 'ખરાઈ માટે કોઈ સક્રિય ડેડસ્ટોક વસ્તુ નથી.' : 'No active assets to verify.', 'error');
      return;
    }

    const rows = activeAssets.map(function (a) {
      const cur = a.verify_status || 'VERIFIED';
      return '<tr>' +
        '<td><strong>' + esc(a.asset_code || a.register_page || '—') + '</strong></td>' +
        '<td><strong>' + esc(a.item_name) + '</strong><div class="field-hint">' + esc(a.room_location || 'Office') + ' • ' + (a.qty || 1) + '</div></td>' +
        '<td><select class="select-control fver-sel" data-aid="' + esc(a.id) + '" style="height:32px;font-size:12px;">' +
          '<option value="VERIFIED"' + (cur === 'VERIFIED' ? ' selected' : '') + '>✔ ' + (gu ? 'બરાબર (Verified)' : 'Verified OK') + '</option>' +
          '<option value="NEEDS_REPAIR"' + (cur === 'NEEDS_REPAIR' ? ' selected' : '') + '>🔧 ' + (gu ? 'સમારકામ જરૂરી' : 'Needs Repair') + '</option>' +
          '<option value="MISSING"' + (cur === 'MISSING' ? ' selected' : '') + '>⚠️ ' + (gu ? 'ખૂટતી (Missing)' : 'Missing') + '</option>' +
        '</select></td>' +
      '</tr>';
    }).join('');

    const body = '<div class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ખરાઈ તારીખ*' : 'Verification Date*') + '</label><input type="date" id="fver-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ડેડસ્ટોક ઇન્ચાર્જ શિક્ષક' : 'Stock Incharge') + '</label><input type="text" id="fver-inc" class="input-control" placeholder="' + (gu ? 'શિક્ષકનું નામ' : 'Incharge Name') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પંચ / SMC પ્રતિનિધિ' : 'SMC Witness') + '</label><input type="text" id="fver-wit" class="input-control" placeholder="' + (gu ? 'SMC સભ્યનું નામ' : 'Witness Name') + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'ખરાઈ નોંધ (વૈકલ્પિક)' : 'Remarks') + '</label><input type="text" id="fver-rem" class="input-control" placeholder="' + (gu ? 'દા.ત. વાર્ષિક રૂમ-વાર ભૌતિક ખરાઈ પૂર્ણ' : 'e.g. Annual room-wise verification completed') + '" /></div>' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
        '<strong style="font-size:12.5px;">' + (gu ? ('કુલ સક્રિય વસ્તુઓ: ' + activeAssets.length) : ('Active Assets: ' + activeAssets.length)) + '</strong>' +
        '<button type="button" id="fver-all-ok" class="btn btn-soft btn-sm">✔ ' + (gu ? 'બધા બરાબર (All OK)' : 'Mark All Verified') + '</button>' +
      '</div>' +
      '<div class="table-wrap" style="max-height:240px;overflow-y:auto;">' +
        '<table class="data-table"><thead><tr><th style="width:22%;">' + (gu ? 'કોડ' : 'Code') + '</th><th>' + (gu ? 'વસ્તુ / રૂમ' : 'Item / Room') + '</th><th style="width:36%;">' + (gu ? 'ભૌતિક સ્થિતિ' : 'Status') + '</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '</div>' +
    '</div>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fver-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'માત્ર સેવ કરો' : 'Save Only') + '</button>' +
      '<button type="button" id="fver-save-pdf" class="btn btn-teal btn-sm">📄 ' + (gu ? 'સેવ & પ્રમાણપત્ર PDF' : 'Save & Certificate PDF') + '</button>';
    global.SS_UI.openModal(gu ? '✔️ વાર્ષિક ભૌતિક ખરાઈ (Physical Verification)' : '✔️ Annual Physical Verification', body, foot);

    document.getElementById('fver-all-ok').addEventListener('click', function () {
      document.querySelectorAll('.fver-sel').forEach(function (el) { el.value = 'VERIFIED'; });
    });

    const commitVerify = async function (exportPdf) {
      const vDate = document.getElementById('fver-date').value || calc.todayIso();
      const inc = (document.getElementById('fver-inc').value || '').trim();
      const wit = (document.getElementById('fver-wit').value || '').trim();
      const rem = (document.getElementById('fver-rem').value || '').trim();
      const updatedList = [];

      document.querySelectorAll('.fver-sel').forEach(function (sel) {
        const aid = sel.getAttribute('data-aid');
        const vSt = sel.value || 'VERIFIED';
        const a = activeAssets.find(function (x) { return x.id === aid; });
        if (!a) return;
        const nextCond = (vSt === 'NEEDS_REPAIR' && a.condition === 'GOOD') ? 'REPAIR' : a.condition;
        const upd = Object.assign({}, a, { last_verified_date: vDate, verify_status: vSt, condition: nextCond });
        global.SS_STORE.upsertRow('fin_assets', upd);
        updatedList.push(upd);
      });

      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? (updatedList.length + ' વસ્તુઓની ભૌતિક ખરાઈ સેવ થઈ!') : (updatedList.length + ' assets verified!'), 'success');
      refresh();

      if (exportPdf && global.SS_FIN_PDF && global.SS_FIN_PDF.exportVerificationCertPdf) {
        await global.SS_FIN_PDF.exportVerificationCertPdf(updatedList, {
          verifyDate: vDate, inchargeName: inc, witnessName: wit, remarks: rem, fy: fy
        }, st.school, global.SS_I18N.getLang());
      }
    };

    document.getElementById('fver-save').addEventListener('click', function () { commitVerify(false); });
    document.getElementById('fver-save-pdf').addEventListener('click', function () { commitVerify(true); });
  }

  function openConsumableModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fco-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Type') + '</label><select id="fco-type" class="select-control"><option value="IN">' + (gu ? 'આવક (Stock IN)' : 'Stock IN') + '</option><option value="OUT">' + (gu ? 'વપરાશ (Stock OUT)' : 'Stock OUT') + '</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જથ્થો' : 'Quantity') + '</label><input type="number" step="0.5" min="0.5" id="fco-qty" class="input-control fin-num" value="1" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વસ્તુનું નામ*' : 'Item Name*') + '</label><input type="text" id="fco-name" class="input-control" placeholder="' + (gu ? 'દા.ત., ચોક બોક્સ / ફુલસ્કેપ' : 'e.g., Chalk Box / Paper Rim') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'એકમ' : 'Unit') + '</label><input type="text" id="fco-unit" class="input-control" value="Box" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'આપેલ / નોંધ' : 'Issued To / Notes') + '</label><input type="text" id="fco-rem" class="input-control" /></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fco-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'સેવ કરો' : 'Save Stock') + '</button>';
    global.SS_UI.openModal(gu ? '📦 કન્ઝ્યુમેબલ સ્ટોક IN / OUT' : '📦 Consumable Stock Entry', body, foot);

    document.getElementById('fco-save').addEventListener('click', function () {
      const nm = (document.getElementById('fco-name').value || '').trim();
      const qty = Number(document.getElementById('fco-qty').value) || 0;
      if (!nm || qty <= 0) { global.SS_UI.showToast(gu ? 'વસ્તુનું નામ અને જથ્થો દાખલ કરો.' : 'Enter item & qty.', 'error'); return; }
      global.SS_STORE.upsertRow('fin_consumables', {
        financial_year: fy,
        entry_date: document.getElementById('fco-date').value || calc.todayIso(),
        item_name: nm,
        unit: (document.getElementById('fco-unit').value || 'Nos').trim(),
        entry_type: document.getElementById('fco-type').value,
        qty: qty,
        rate_paise: 0,
        bill_id: null,
        issued_to: (document.getElementById('fco-rem').value || '').trim(),
        remarks: ''
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'સ્ટોક અપડેટ થયો!' : 'Consumable stock updated!', 'success');
      refresh();
    });
  }

  function openReconModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_FIN_CALC;
    const fy = getFY(st);
    const gu = isGu();
    const snap = calc.computeFinanceSnapshot(st, fy);

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ખાતું' : 'Account') + '</label><select id="frc-acc" class="select-control">' +
          calc.ACCOUNTS.map(function (a) { return '<option value="' + a.code + '">' + a.icon + ' ' + esc(gu ? a.gu : a.en) + ' (' + calc.fmtRs(snap.accounts[a.code].closing) + ')</option>'; }).join('') +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Verified Date') + '</label><input type="date" id="frc-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'પાસબુક / હાથ પર રહેલ અસલ રકમ (₹)' : 'Actual Passbook / Physical Cash (₹)') + '</label><input type="number" step="0.01" id="frc-phys" class="input-control fin-num" value="' + calc.fromPaise(snap.accounts.CASH.closing).toFixed(2) + '" /></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ' : 'Remarks') + '</label><input type="text" id="frc-rem" class="input-control" placeholder="' + (gu ? 'દા.ત., માસિક પાસબુક મેળવણી બરાબર' : 'e.g., Monthly passbook tally OK') + '" /></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="frc-save" class="btn btn-teal btn-sm">✔️ ' + (gu ? 'મેળવણી નોંધો' : 'Save Verification') + '</button>';
    global.SS_UI.openModal(gu ? '✔️ પાસબુક / રોકડ મેળવણી સ્ટેમ્પ' : '✔️ Record Passbook / Cash Verification', body, foot);

    document.getElementById('frc-acc').addEventListener('change', function () {
      document.getElementById('frc-phys').value = calc.fromPaise(snap.accounts[this.value].closing).toFixed(2);
    });
    document.getElementById('frc-save').addEventListener('click', function () {
      const code = document.getElementById('frc-acc').value;
      const bookP = snap.accounts[code].closing;
      const physP = calc.toPaise(document.getElementById('frc-phys').value);
      global.SS_STORE.upsertRow('fin_reconciliations', {
        financial_year: fy,
        account_code: code,
        verified_date: document.getElementById('frc-date').value || calc.todayIso(),
        physical_paise: physP,
        book_paise: bookP,
        diff_paise: physP - bookP,
        remarks: (document.getElementById('frc-rem').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'મેળવણી નોંધાઈ!' : 'Verification logged!', 'success');
      refresh();
    });
  }

  /* ---------- DELEGATED EVENT BINDING ---------- */
  function bindContainerEvents(container) {
    if (container.dataset.finBound === '1') return;
    container.dataset.finBound = '1';

    container.addEventListener('change', function (e) {
      if (e.target.id === 'fin-fy-select') {
        selectedFY = e.target.value;
        refresh();
      } else if (e.target.id === 'fin-sec-switch') {
        activeTab = e.target.value;
        viewMode = 'section';
        refresh();
      } else if (e.target.id === 'fin-ledger-type') {
        ledgerTypeFilter = e.target.value;
        refresh();
      } else if (e.target.id === 'fin-asset-cat') {
        assetCatFilter = e.target.value;
        refresh();
      } else if (e.target.id === 'fin-asset-cond') {
        assetCondFilter = e.target.value;
        refresh();
      }
    });

    container.addEventListener('input', function (e) {
      if (e.target.id === 'fin-ledger-search' || e.target.id === 'fin-bill-search' || e.target.id === 'fin-asset-search') {
        const fid = e.target.id;
        const pos = e.target.selectionStart || e.target.value.length;
        if (fid === 'fin-ledger-search') ledgerSearch = e.target.value;
        else if (fid === 'fin-bill-search') billSearch = e.target.value;
        else assetSearch = e.target.value;
        refresh();
        const nextInp = document.getElementById(fid);
        if (nextInp) {
          nextInp.focus();
          try { nextInp.setSelectionRange(pos, pos); } catch (err) { /* ignore */ }
        }
      }
    });

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-fin-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-fin-act');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';
      const st = global.SS_STORE.getState();
      const calc = global.SS_FIN_CALC;
      const fy = getFY(st);
      const snap = calc.computeFinanceSnapshot(st, fy);
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';

      if (act === 'open-sec' || act === 'tab') {
        activeTab = val;
        viewMode = 'section';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'back-hub') {
        viewMode = 'hub';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'jump-acc') {
        activeTab = 'ledger';
        viewMode = 'section';
        ledgerAccFilter = val;
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'filter-acc') { ledgerAccFilter = val; refresh(); }
      else if (act === 'filter-bill') { billStatusFilter = val; refresh(); }
      else if (act === 'ds-sub') { deadStockSub = val; refresh(); }
      else if (act === 'filter-room') { assetRoomFilter = val; refresh(); }
      else if (act === 'filter-reg') { assetRegFilter = val; refresh(); }
      else if (act === 'open-opening') { openOpeningModal(); }
      else if (act === 'open-tx') { openTxModal(val || 'PAYMENT'); }
      else if (act === 'open-tx-grant') { openTxModal('RECEIPT', id); }
      else if (act === 'open-contra') { openContraModal(); }
      else if (act === 'reverse-tx') { openReverseModal(id); }
      else if (act === 'open-grant') { openGrantModal(null); }
      else if (act === 'edit-grant') { openGrantModal(id); }
      else if (act === 'open-bill') { openBillModal(); }
      else if (act === 'pay-bill') { openPayBillModal(id); }
      else if (act === 'del-bill') {
        global.SS_UI.openConfirm(gu ? 'બિલ કાઢી નાખવું છે?' : 'Delete Unpaid Bill?', gu ? 'આ બિલ પર હજુ કોઈ ચૂકવણી થયેલ નથી.' : 'This bill has no linked payments.', function () {
          global.SS_STORE.deleteRow('fin_bills', id);
          global.SS_UI.showToast(gu ? 'બિલ દૂર થયું.' : 'Bill deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'bill-to-asset') {
        const b = (st.fin_bills || []).find(function (x) { return x.id === id; });
        if (b) openAssetModal(b);
      }
      else if (act === 'view-bill-scan') {
        const b = (st.fin_bills || []).find(function (x) { return x.id === id; });
        if (b && b.scan_path && global.SS_PHOTOS) {
          const url = await global.SS_PHOTOS.getAssetDataUrl(b.scan_path);
          if (url) {
            global.SS_UI.openModal('🖼️ ' + b.bill_no + ' — ' + b.vendor, '<div style="text-align:center;"><img src="' + url + '" style="max-width:100%;border-radius:10px;border:1px solid #CBD5E1;" /></div>', '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'બંધ કરો' : 'Close') + '</button>');
          } else {
            global.SS_UI.showToast(gu ? 'સ્કેન ઇમેજ લોડ થઈ શકી નથી.' : 'Scan image unavailable.', 'error');
          }
        }
      }
      else if (act === 'open-donor') { openDonorModal(); }
      else if (act === 'open-asset') { openAssetModal(null, null); }
      else if (act === 'edit-asset') { openAssetModal(null, id); }
      else if (act === 'open-asset-opening') { openOpeningStockModal(); }
      else if (act === 'open-asset-import') { openAssetImportModal(); }
      else if (act === 'open-asset-verify') { openVerificationModal(); }
      else if (act === 'verify-asset') {
        const a = (st.fin_assets || []).find(function (x) { return x.id === id; });
        if (a) {
          global.SS_STORE.upsertRow('fin_assets', Object.assign({}, a, { last_verified_date: calc.todayIso(), verify_status: 'VERIFIED' }));
          global.SS_UI.showToast(gu ? 'વાર્ષિક ચકાસણી નોંધાઈ!' : 'Physical verification stamped!', 'success');
          refresh();
        }
      }
      else if (act === 'writeoff-asset') { openWriteOffModal(id); }
      else if (act === 'open-cons') { openConsumableModal(); }
      else if (act === 'open-recon') { openReconModal(); }
      else if (act === 'toggle-fy-lock') {
        const curL = getFinLocks(st);
        const fys = Array.isArray(curL.fys) ? curL.fys.slice() : [];
        const idx = fys.indexOf(fy);
        if (idx >= 0) fys.splice(idx, 1); else fys.push(fy);
        saveFinLocks(st, { months: Array.isArray(curL.months) ? curL.months : [], fys: fys });
        global.SS_UI.showToast(idx >= 0 ? (gu ? '🔓 FY ' + fy + ' અનલોક થયું.' : '🔓 FY ' + fy + ' unlocked.') : (gu ? '🔒 FY ' + fy + ' લોક થયું!' : '🔒 FY ' + fy + ' locked!'), 'info');
        refresh();
      }
      else if (act === 'toggle-month-lock') {
        const curL = getFinLocks(st);
        const ms = Array.isArray(curL.months) ? curL.months.slice() : [];
        const idx = ms.indexOf(val);
        if (idx >= 0) ms.splice(idx, 1); else ms.push(val);
        saveFinLocks(st, { months: ms, fys: Array.isArray(curL.fys) ? curL.fys : [] });
        global.SS_UI.showToast(idx >= 0 ? ('🔓 ' + val + (gu ? ' અનલોક થયું.' : ' unlocked.')) : ('🔒 ' + val + (gu ? ' લોક થયું!' : ' locked!')), 'info');
        refresh();
      }
      else if (act === 'run-diag') {
        lastDiagResult = calc.runSelfDiagnostics();
        viewMode = 'section';
        activeTab = 'audit';
        global.SS_UI.showToast(
          lastDiagResult.allPassed
            ? (gu ? '✅ તમામ 8 હિસાબ ટેસ્ટ 100% પાસ!' : '✅ All 8 Accounting Tests Passed!')
            : (gu ? '⚠️ ટેસ્ટમાં ખામી મળી' : '⚠️ Some tests failed'),
          lastDiagResult.allPassed ? 'success' : 'error'
        );
        refresh();
      }
      else if (act === 'pdf-acc') { await global.SS_FIN_PDF.exportAccountBookPdf(snap, val, st.school, lang); }
      else if (act === 'pdf-summary') { await global.SS_FIN_PDF.exportCombinedSummaryPdf(snap, st.school, lang); }
      else if (act === 'pdf-grant') { await global.SS_FIN_PDF.exportGrantPdf(snap, id, st.school, lang); }
      else if (act === 'pdf-bills') { await global.SS_FIN_PDF.exportBillIndexPdf(snap, st.school, lang); }
      else if (act === 'pdf-donors') { await global.SS_FIN_PDF.exportDonorRegisterPdf(snap, st.school, lang); }
      else if (act === 'pdf-donor-receipt') {
        const d = (st.fin_donors || []).find(function (x) { return x.id === id; });
        if (d) await global.SS_FIN_PDF.exportDonorReceiptPdf(d, fy, st.school, lang);
      }
      else if (act === 'pdf-assets') { await global.SS_FIN_PDF.exportDeadStockPdf(snap, st.school, lang, '', { regFilter: assetRegFilter }); }
      else if (act === 'pdf-room-card') { await global.SS_FIN_PDF.exportDeadStockPdf(snap, st.school, lang, val, { regFilter: assetRegFilter, roomTeacher: findRoomTeacherName(st, val) }); }
      else if (act === 'pdf-ds-tarij') { await global.SS_FIN_PDF.exportDeadStockTarijPdf(snap, st.school, lang, assetRegFilter); }
      else if (act === 'pdf-ds-writeoff') { await global.SS_FIN_PDF.exportWriteOffPackPdf(snap, st.school, lang, assetRegFilter); }
      else if (act === 'export-excel') {
        if (global.SS_EXCEL && typeof global.SS_EXCEL.exportFinanceWorkbook === 'function') {
          global.SS_EXCEL.exportFinanceWorkbook(snap, lang);
        }
      }
    });
  }

  global.SS_MOD_FINANCE = { render: render };
})(window);
