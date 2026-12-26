/* ==========================================================================
   STANDALONE HELPER: TEACHER LEAVE LEDGER, OPENING BALANCES, CREDITS & TIMELINES
   - Supports ALL Gujarat Govt Secondary School leave types (12 types, 3 buckets)
   - Dual Leave Year Cycle: Jan-Dec (Calendar Year) & June-May (Academic Year)
   - Opening Balances (Single & All-Staff), Manual +Credit/Adjustment,
     1-Click Bulk Annual (CL/RH) & Half-Yearly (1 Jan / 1 Jul HPL/EL) Credits
   - Auto 2x HPL deduction for Medical/Commuted (ML) leave (toggleable)
   - Zero SQL changes: persisted cleanly in schools.remark_templates._leave_ledger
   ========================================================================== */
(function (global) {
  'use strict';

  const LEAVE_TYPES = [
    { code: 'CL',  bucket: 'ANNUAL',   gu: 'પરચૂરણ રજા',          en: 'Casual Leave',         shortGu: 'CL',   badge: 'badge-navy' },
    { code: 'RH',  bucket: 'ANNUAL',   gu: 'મરજિયાત રજા',         en: 'Restricted Holiday',   shortGu: 'RH',   badge: 'badge-teal' },
    { code: 'HPL', bucket: 'ACCUM',    gu: 'અર્ધ પગારી રજા',       en: 'Half Pay Leave',       shortGu: 'HPL',  badge: 'badge-navy' },
    { code: 'ML',  bucket: 'COMMUTED', gu: 'મેડિકલ / રૂપાંતરિત',   en: 'Medical / Commuted',   shortGu: 'ML',   badge: 'badge-warn' },
    { code: 'EL',  bucket: 'ACCUM',    gu: 'પ્રાપ્ત રજા',          en: 'Earned Leave',         shortGu: 'EL',   badge: 'badge-success' },
    { code: 'CCL', bucket: 'ACCUM',    gu: 'બાળ સંભાળ રજા',       en: 'Child Care Leave',     shortGu: 'CCL',  badge: 'badge-teal' },
    { code: 'CO',  bucket: 'ACCUM',    gu: 'વળતર રજા',            en: 'Compensatory Off',     shortGu: 'વળતર', badge: 'badge-teal' },
    { code: 'OD',  bucket: 'EVENT',    gu: 'ફરજ પર / તાલીમ',       en: 'On Duty',              shortGu: 'OD',   badge: 'badge-muted' },
    { code: 'MAT', bucket: 'EVENT',    gu: 'પ્રસૂતિ રજા',          en: 'Maternity Leave',      shortGu: 'MAT',  badge: 'badge-warn', capHint: 180 },
    { code: 'PAT', bucket: 'EVENT',    gu: 'પિતૃત્વ રજા',          en: 'Paternity Leave',      shortGu: 'PAT',  badge: 'badge-muted', capHint: 15 },
    { code: 'LWP', bucket: 'EVENT',    gu: 'બિનપગારી રજા',         en: 'Leave Without Pay',    shortGu: 'LWP',  badge: 'badge-danger' },
    { code: 'SPL', bucket: 'EVENT',    gu: 'ખાસ / અન્ય રજા',       en: 'Special / Other',      shortGu: 'SPL',  badge: 'badge-muted' }
  ];

  const BALANCE_CODES = ['CL', 'RH', 'HPL', 'EL', 'CCL', 'CO'];
  const ANNUAL_CODES  = ['CL', 'RH'];
  const ACCUM_CODES   = ['HPL', 'EL', 'CCL', 'CO'];
  const EVENT_CODES   = ['OD', 'MAT', 'PAT', 'LWP', 'SPL'];

  let selectedPeriodKey = '';
  let creditTypeFilter = 'ALL';

  function round1(val) {
    const n = Number(val || 0);
    return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
  }

  function todayIso() {
    if (global.SS_OPS_CALC && typeof global.SS_OPS_CALC.todayIso === 'function') {
      return global.SS_OPS_CALC.todayIso();
    }
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function fmtDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return '—';
    const p = String(iso).slice(0, 10).split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function getTypeMeta(code) {
    return LEAVE_TYPES.find(function (t) { return t.code === code; }) || LEAVE_TYPES[0];
  }

  /* ---------- PERSISTENCE (ZERO SQL — STORED IN schools.remark_templates._leave_ledger) ---------- */
  function createDefaultLedger() {
    return {
      version: 1,
      cycle: 'JAN_DEC', // 'JAN_DEC' | 'JUN_MAY'
      commuted_2x_hpl: true,
      openings: {},
      credits: []
    };
  }

  function getLedgerConfig(st) {
    const raw = st && st.school && st.school.remark_templates && st.school.remark_templates._leave_ledger;
    const def = createDefaultLedger();
    if (!raw || typeof raw !== 'object') return def;
    return {
      version: 1,
      cycle: raw.cycle === 'JUN_MAY' ? 'JUN_MAY' : 'JAN_DEC',
      commuted_2x_hpl: raw.commuted_2x_hpl !== false,
      openings: (raw.openings && typeof raw.openings === 'object') ? raw.openings : {},
      credits: Array.isArray(raw.credits) ? raw.credits : []
    };
  }

  function saveLedgerConfig(st, nextCfg) {
    if (!st || !st.school || !global.SS_STORE) return;
    const curRt = (st.school.remark_templates && typeof st.school.remark_templates === 'object')
      ? st.school.remark_templates
      : { en: {}, gu: {} };
    const nextRt = Object.assign({}, curRt, {
      _leave_ledger: {
        version: 1,
        cycle: nextCfg.cycle === 'JUN_MAY' ? 'JUN_MAY' : 'JAN_DEC',
        commuted_2x_hpl: nextCfg.commuted_2x_hpl !== false,
        openings: nextCfg.openings || {},
        credits: Array.isArray(nextCfg.credits) ? nextCfg.credits : []
      }
    });
    global.SS_STORE.updateSchool({ remark_templates: nextRt });
  }

  function cloneConfig(cfg) {
    return JSON.parse(JSON.stringify(cfg));
  }

  /* ---------- TWO-TIMELINE ENGINE: JAN-DEC vs JUNE-MAY ---------- */
  function getPeriodForDate(dateIso, cycle) {
    const clean = (dateIso && /^\d{4}-\d{2}-\d{2}/.test(String(dateIso))) ? String(dateIso).slice(0, 10) : todayIso();
    const parts = clean.split('-').map(Number);
    const y = parts[0] || new Date().getFullYear();
    const m = parts[1] || 1;
    if (cycle === 'JUN_MAY') {
      const sy = m >= 6 ? y : (y - 1);
      const eyShort = String((sy + 1) % 100).padStart(2, '0');
      const key = sy + '-' + eyShort;
      return {
        key: key,
        start: sy + '-06-01',
        end: (sy + 1) + '-05-31',
        label: sy + '–' + eyShort,
        rangeText: '01/06/' + sy + ' – 31/05/' + (sy + 1)
      };
    }
    const key = String(y);
    return {
      key: key,
      start: y + '-01-01',
      end: y + '-12-31',
      label: key,
      rangeText: '01/01/' + y + ' – 31/12/' + y
    };
  }

  function getPeriodRange(periodKey, cycle) {
    const pk = String(periodKey || '').trim();
    if (cycle === 'JUN_MAY') {
      const m = pk.match(/^(\d{4})/);
      if (m) {
        const sy = Number(m[1]);
        const eyShort = String((sy + 1) % 100).padStart(2, '0');
        return {
          key: sy + '-' + eyShort,
          start: sy + '-06-01',
          end: (sy + 1) + '-05-31',
          label: sy + '–' + eyShort,
          rangeText: '01/06/' + sy + ' – 31/05/' + (sy + 1)
        };
      }
      return getPeriodForDate(todayIso(), 'JUN_MAY');
    }
    const m = pk.match(/^(\d{4})/);
    if (m) {
      const y = Number(m[1]);
      return {
        key: String(y),
        start: y + '-01-01',
        end: y + '-12-31',
        label: String(y),
        rangeText: '01/01/' + y + ' – 31/12/' + y
      };
    }
    return getPeriodForDate(todayIso(), 'JAN_DEC');
  }

  function getActivePeriod(st, overrideKey) {
    const cfg = getLedgerConfig(st);
    const cur = getPeriodForDate(todayIso(), cfg.cycle);
    if (overrideKey) return getPeriodRange(overrideKey, cfg.cycle);
    if (selectedPeriodKey) {
      const isJunFmt = selectedPeriodKey.indexOf('-') !== -1;
      if ((cfg.cycle === 'JUN_MAY' && isJunFmt) || (cfg.cycle === 'JAN_DEC' && !isJunFmt)) {
        return getPeriodRange(selectedPeriodKey, cfg.cycle);
      }
    }
    selectedPeriodKey = cur.key;
    return cur;
  }

  function getAvailablePeriods(st) {
    const cfg = getLedgerConfig(st);
    const map = {};
    const addKey = function (pk) {
      const pr = getPeriodRange(pk, cfg.cycle);
      map[pr.key] = pr;
    };
    const today = todayIso();
    const curY = Number(today.slice(0, 4)) || new Date().getFullYear();
    if (cfg.cycle === 'JUN_MAY') {
      [curY - 1, curY, curY + 1].forEach(function (sy) {
        addKey(sy + '-' + String((sy + 1) % 100).padStart(2, '0'));
      });
      if (st && st.school && st.school.academic_year) addKey(st.school.academic_year);
    } else {
      [curY - 1, curY, curY + 1].forEach(function (y) { addKey(String(y)); });
    }
    (st && st.staff_leaves || []).forEach(function (lv) {
      if (lv && lv.from_date) addKey(getPeriodForDate(lv.from_date, cfg.cycle).key);
    });
    (cfg.credits || []).forEach(function (c) {
      if (c && c.credit_date) addKey(getPeriodForDate(c.credit_date, cfg.cycle).key);
    });
    return Object.keys(map).sort().reverse().map(function (k) { return map[k]; });
  }

  function inPeriod(dateIso, period) {
    if (!dateIso || !period) return false;
    const d = String(dateIso).slice(0, 10);
    return d >= period.start && d <= period.end;
  }

  /* ---------- CORE BALANCE ENGINE ---------- */
  function computeStaffLedger(st, staffId, periodKeyOverride) {
    const cfg = getLedgerConfig(st);
    const period = getActivePeriod(st, periodKeyOverride);
    const tr = (st && st.staff || []).find(function (x) { return x.id === staffId; }) || null;
    const op = cfg.openings[staffId] || {};
    const annOp = (op.annual && op.annual[period.key]) || {};
    const asOn = (op.as_on && /^\d{4}-\d{2}-\d{2}/.test(String(op.as_on))) ? String(op.as_on).slice(0, 10) : '';

    const leaves = (st && st.staff_leaves || []).filter(function (lv) {
      return lv && lv.staff_id === staffId && lv.status !== 'REJECTED';
    });
    const staffCredits = (cfg.credits || []).filter(function (c) {
      return c && c.staff_id === staffId;
    });
    const compOffRows = (st && st.staff_comp_offs || []).filter(function (co) {
      return co && co.staff_id === staffId;
    });

    const balances = {};

    // 1. Annual Lapsing Leaves (CL, RH) — strictly within active timeline period
    ANNUAL_CODES.forEach(function (code) {
      const hasExplicit = typeof annOp[code] === 'number' && Number.isFinite(annOp[code]);
      const defaultOp = code === 'CL' ? Number(tr && tr.cl_quota != null ? tr.cl_quota : 12) : 0;
      const opening = round1(hasExplicit ? annOp[code] : defaultOp);

      let credits = 0;
      staffCredits.forEach(function (c) {
        if (c.leave_type !== code) return;
        const matchDate = c.credit_date ? inPeriod(c.credit_date, period) : (c.period_key === period.key);
        if (matchDate) credits += Number(c.days || 0);
      });

      let used = 0;
      leaves.forEach(function (lv) {
        if (lv.leave_type === code && inPeriod(lv.from_date, period)) {
          used += Number(lv.days_count || 0);
        }
      });

      credits = round1(credits);
      used = round1(used);
      const total = round1(opening + credits);
      balances[code] = {
        code: code,
        opening: opening,
        isDefault: !hasExplicit,
        credits: credits,
        total: total,
        used: used,
        balance: round1(total - used)
      };
    });

    // 2. Accumulating Leaves (HPL, EL, CCL, CO) — running balance from asOn date onward
    let mlSinceAsOn = 0;
    let mlInPeriod = 0;
    leaves.forEach(function (lv) {
      if (lv.leave_type === 'ML') {
        const d = String(lv.from_date || '').slice(0, 10);
        if (!asOn || !d || d >= asOn) mlSinceAsOn += Number(lv.days_count || 0);
        if (inPeriod(d, period)) mlInPeriod += Number(lv.days_count || 0);
      }
    });
    mlSinceAsOn = round1(mlSinceAsOn);
    mlInPeriod = round1(mlInPeriod);

    ACCUM_CODES.forEach(function (code) {
      const opening = round1(Number(op[code] || 0));
      let credits = 0;
      staffCredits.forEach(function (c) {
        if (c.leave_type !== code) return;
        const d = String(c.credit_date || '').slice(0, 10);
        if (!asOn || !d || d >= asOn) credits += Number(c.days || 0);
      });

      // Integrate existing staff_comp_offs table seamlessly into CO credits
      let compOffTableDays = 0;
      if (code === 'CO') {
        compOffRows.forEach(function (co) {
          const d = String(co.work_date || '').slice(0, 10);
          if (!asOn || !d || d >= asOn) compOffTableDays += Number(co.days_earned || 0);
        });
        credits += compOffTableDays;
      }

      let directUsed = 0;
      leaves.forEach(function (lv) {
        if (lv.leave_type !== code) return;
        const d = String(lv.from_date || '').slice(0, 10);
        if (!asOn || !d || d >= asOn) directUsed += Number(lv.days_count || 0);
      });

      const commutedDeduct = (code === 'HPL' && cfg.commuted_2x_hpl) ? round1(mlSinceAsOn * 2) : 0;
      credits = round1(credits);
      directUsed = round1(directUsed);
      const used = round1(directUsed + commutedDeduct);
      const total = round1(opening + credits);

      balances[code] = {
        code: code,
        opening: opening,
        credits: credits,
        compOffTableDays: round1(compOffTableDays),
        total: total,
        directUsed: directUsed,
        commutedDeduct: commutedDeduct,
        mlDays: code === 'HPL' ? mlSinceAsOn : 0,
        used: used,
        balance: round1(total - used)
      };
    });

    // 3. Event / Track-Only Leaves (OD, MAT, PAT, LWP, SPL) + ML raw count
    const events = { ML: { period: mlInPeriod, all: mlSinceAsOn } };
    EVENT_CODES.forEach(function (code) {
      let pDays = 0;
      let allDays = 0;
      leaves.forEach(function (lv) {
        if (lv.leave_type !== code) return;
        const d = Number(lv.days_count || 0);
        allDays += d;
        if (inPeriod(lv.from_date, period)) pDays += d;
      });
      events[code] = { period: round1(pDays), all: round1(allDays) };
    });

    return {
      staffId: staffId,
      period: period,
      cycle: cfg.cycle,
      commuted_2x_hpl: cfg.commuted_2x_hpl,
      asOn: asOn,
      note: op.note || '',
      balances: balances,
      events: events
    };
  }

  /* ---------- PUBLIC HOOKS FOR mod-staff-sub.js ---------- */
  function getClSummary(st, staffId, dateIso) {
    const cfg = getLedgerConfig(st);
    const pk = dateIso ? getPeriodForDate(dateIso, cfg.cycle).key : getActivePeriod(st).key;
    const led = computeStaffLedger(st, staffId, pk);
    return led.balances.CL;
  }

  function getCompOffSummary(st, staffId) {
    const led = computeStaffLedger(st, staffId);
    const co = led.balances.CO;
    return { earned: co.total, used: co.used, balance: co.balance, opening: co.opening, credits: co.credits };
  }

  function getTimelineBadgeText(st, isGu) {
    const cfg = getLedgerConfig(st);
    const p = getActivePeriod(st);
    if (cfg.cycle === 'JUN_MAY') {
      return (isGu ? '🎓 જૂન–મે: ' : '🎓 Jun–May: ') + p.label;
    }
    return (isGu ? '📅 જાન્યુ–ડિસે: ' : '📅 Jan–Dec: ') + p.label;
  }

  function renderProfileSummaryStrip(st, staffObj, isGu) {
    if (!staffObj || !staffObj.id) return '';
    const { esc } = global.SS_I18N;
    const led = computeStaffLedger(st, staffObj.id);
    const pills = BALANCE_CODES.map(function (code) {
      const b = led.balances[code];
      const cls = b.balance < 0 ? 'badge-danger' : b.balance === 0 ? 'badge-muted' : 'badge-navy';
      return '<span class="badge ' + cls + '" style="font-size:11px;">' + code + ': ' + b.balance + '</span>';
    }).join(' ');
    return (
      '<div class="sub-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#F8FAFC;">' +
        '<div>' +
          '<div style="font-size:12px;font-weight:700;color:var(--navy-800);margin-bottom:4px;">📒 ' +
            (isGu ? 'વર્તમાન રજા બેલેન્સ' : 'Current Leave Balances') + ' (' + esc(led.period.label) + ')' +
          '</div>' +
          '<div class="btn-row" style="gap:5px;">' + pills + '</div>' +
        '</div>' +
        '<button type="button" class="btn btn-soft btn-sm" data-open-ledger-staff="' + esc(staffObj.id) + '">📒 ' +
          (isGu ? 'રજા ખાતામાં મેનેજ કરો →' : 'Manage in Leave Ledger →') +
        '</button>' +
      '</div>'
    );
  }

  function renderModalBalanceBanner(st, staffId, leaveType, daysRequested, fromDateIso, isGu) {
    const cfg = getLedgerConfig(st);
    const pk = fromDateIso ? getPeriodForDate(fromDateIso, cfg.cycle).key : getActivePeriod(st).key;
    const led = computeStaffLedger(st, staffId, pk);
    const req = round1(Number(daysRequested || 0));
    const meta = getTypeMeta(leaveType);

    if (leaveType === 'ML') {
      if (cfg.commuted_2x_hpl) {
        const hpl = led.balances.HPL;
        const deduct = round1(req * 2);
        const after = round1(hpl.balance - deduct);
        const warn = after < 0;
        return '<div style="color:' + (warn ? 'var(--danger-700)' : 'var(--navy-800)') + ';">' +
          '🩺 ' + (isGu ? 'મેડિકલ / રૂપાંતરિત (2× HPL નિયમ): ' : 'Medical / Commuted (2× HPL rule): ') +
          '<strong>' + req + '</strong> ' + (isGu ? 'દિવસ = ' : 'd = ') + '<strong>' + deduct + ' HPL</strong> ' + (isGu ? 'કપાશે' : 'deducted') +
          ' • ' + (isGu ? 'હાલ ઉપલબ્ધ HPL: ' : 'Available HPL: ') + '<strong>' + hpl.balance + '</strong>' +
          (warn ? (' — ⚠️ ' + (isGu ? 'HPL બેલેન્સ ઓછું પડશે (' + after + ')' : 'HPL balance will go negative (' + after + ')')) : (' → ' + (isGu ? 'બાકી રહેશે: ' : 'After: ') + '<strong>' + after + '</strong>')) +
        '</div>';
      }
      return '🩺 ' + (isGu ? 'મેડિકલ રજા (અલગ નોંધ): આ સમયગાળામાં લીધેલ: ' : 'Medical Leave (separate): Taken in period: ') + '<strong>' + led.events.ML.period + '</strong>';
    }

    if (BALANCE_CODES.includes(leaveType)) {
      const b = led.balances[leaveType];
      const after = round1(b.balance - req);
      const warn = after < 0;
      const scopeTxt = ANNUAL_CODES.includes(leaveType)
        ? (' (' + (cfg.cycle === 'JUN_MAY' ? (isGu ? 'જૂન–મે ' : 'Jun–May ') : (isGu ? 'જાન્યુ–ડિસે ' : 'Jan–Dec ')) + led.period.label + ')')
        : (led.asOn ? (' (' + (isGu ? 'તા. ' : 'from ') + fmtDate(led.asOn) + ')') : '');
      return '<div style="color:' + (warn ? 'var(--danger-700)' : 'var(--navy-800)') + ';">' +
        '📊 <strong>' + leaveType + '</strong>' + scopeTxt + ' — ' +
        (isGu ? 'શરૂઆત: ' : 'Op: ') + '<strong>' + b.opening + '</strong>' +
        ' + ' + (isGu ? 'જમા: ' : 'Cr: ') + '<strong>' + b.credits + '</strong>' +
        ' − ' + (isGu ? 'લીધેલ: ' : 'Used: ') + '<strong>' + b.used + '</strong>' +
        ' = ' + (isGu ? 'ઉપલબ્ધ: ' : 'Avail: ') + '<strong style="color:' + (b.balance > 0 ? 'var(--success-700)' : 'var(--danger-700)') + ';">' + b.balance + '</strong>' +
        (warn ? (' &nbsp;⚠️ ' + (isGu ? 'બેલેન્સ ઓછું (' + after + ')' : 'Insufficient (' + after + ')')) : '') +
      '</div>';
    }

    // Event / Track-Only leaves (OD, MAT, PAT, LWP, SPL)
    const ev = led.events[leaveType] || { period: 0, all: 0 };
    const capTxt = meta.capHint
      ? (' • ' + (isGu ? 'મર્યાદા: ' : 'Cap: ') + meta.capHint + (isGu ? ' દિવસ' : 'd') + (req > meta.capHint ? (' ⚠️ ' + (isGu ? 'મર્યાદાથી વધુ!' : 'Exceeds cap!')) : ''))
      : '';
    return '📌 <strong>' + (isGu ? meta.gu : meta.en) + '</strong> — ' +
      (isGu ? 'આ સમયગાળામાં: ' : 'This period: ') + '<strong>' + ev.period + '</strong> • ' +
      (isGu ? 'કુલ નોંધ: ' : 'Total logged: ') + '<strong>' + ev.all + '</strong>' + capTxt;
  }

  /* ---------- MAIN LEAVE LEDGER VIEW RENDERER ---------- */
  function renderLedgerHtml(st, isGu, esc, staffFilter) {
    const { pickBi } = global.SS_I18N;
    const cfg = getLedgerConfig(st);
    const period = getActivePeriod(st);
    const periods = getAvailablePeriods(st);
    const allStaff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const staffMap = {};
    (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });

    const visibleStaff = allStaff.filter(function (t) {
      return !staffFilter || staffFilter === 'ALL' || t.id === staffFilter;
    });

    const fmtBalCell = function (b, extraNote) {
      const color = b.balance < 0 ? 'var(--danger-700)' : b.balance === 0 ? 'var(--text-muted)' : 'var(--navy-800)';
      const bg = b.balance < 0 ? '#FEF2F2' : b.balance > 0 ? '#F0FDFA' : 'transparent';
      return '<td class="text-center" style="background:' + bg + ';">' +
        '<div class="fin-num" style="font-size:14px;font-weight:700;color:' + color + ';">' + b.balance + '</div>' +
        '<div style="font-size:10.5px;color:var(--text-muted);white-space:nowrap;">' +
          b.opening + (b.credits ? ((b.credits > 0 ? '+' : '') + b.credits) : '') + '−' + b.used +
        '</div>' +
        (extraNote ? ('<div style="font-size:9.8px;color:#B45309;font-weight:600;">' + extraNote + '</div>') : '') +
      '</td>';
    };

    const rowsHtml = visibleStaff.map(function (tr) {
      const led = computeStaffLedger(st, tr.id, period.key);
      const b = led.balances;
      const ev = led.events;
      const evChips = [];
      if (ev.OD.period > 0) evChips.push('OD:' + ev.OD.period);
      if (ev.ML.period > 0) evChips.push('ML:' + ev.ML.period);
      if (ev.MAT.all > 0) evChips.push('MAT:' + ev.MAT.all);
      if (ev.PAT.all > 0) evChips.push('PAT:' + ev.PAT.all);
      if (ev.LWP.period > 0) evChips.push('LWP:' + ev.LWP.period);
      if (ev.SPL.period > 0) evChips.push('SPL:' + ev.SPL.period);
      const hplNote = (cfg.commuted_2x_hpl && b.HPL.mlDays > 0)
        ? ('ML ' + b.HPL.mlDays + '×2')
        : '';

      return '<tr>' +
        '<td>' +
          '<strong style="color:var(--navy-800);">' + esc(pickBi(tr.name_en, tr.name_gu)) + '</strong>' +
          '<div class="field-hint">' + esc(tr.appointment_nature || 'Regular') +
            (led.asOn ? (' • ' + (isGu ? 'તા. ' : 'As on ') + fmtDate(led.asOn)) : '') +
          '</div>' +
        '</td>' +
        fmtBalCell(b.CL, b.CL.isDefault ? (isGu ? 'ડિફોલ્ટ' : 'Default') : '') +
        fmtBalCell(b.RH, '') +
        fmtBalCell(b.HPL, hplNote) +
        fmtBalCell(b.EL, '') +
        fmtBalCell(b.CCL, '') +
        fmtBalCell(b.CO, '') +
        '<td style="font-size:11.5px;">' + (evChips.length ? evChips.map(function (x) { return '<span class="badge badge-muted" style="font-size:10px;margin:1px;">' + esc(x) + '</span>'; }).join('') : '<span style="color:var(--text-faint);">—</span>') + '</td>' +
        '<td class="text-right" style="white-space:nowrap;">' +
          '<button type="button" class="btn btn-outline btn-sm" data-ll-open-op="' + esc(tr.id) + '" title="' + (isGu ? 'શરૂઆતનું બેલેન્સ સુધારો' : 'Edit Opening Balance') + '">⚙️</button> ' +
          '<button type="button" class="btn btn-teal btn-sm" data-ll-add-cr="' + esc(tr.id) + '" title="' + (isGu ? 'રજા જમા / સુધારો' : 'Add Credit / Adjustment') + '">➕</button> ' +
          '<button type="button" class="btn btn-soft btn-sm" data-ll-passbook="' + esc(tr.id) + '" title="' + (isGu ? 'શિક્ષક રજા પાસબુક અને PDF' : 'Teacher Passbook & PDF') + '">👁️</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    // Credit & Adjustment History Table
    const creditRows = (cfg.credits || []).filter(function (c) {
      const okStaff = !staffFilter || staffFilter === 'ALL' || c.staff_id === staffFilter;
      const okType = creditTypeFilter === 'ALL' || c.leave_type === creditTypeFilter;
      return okStaff && okType;
    }).sort(function (a, b) {
      return String(b.credit_date || '').localeCompare(String(a.credit_date || ''));
    });

    const creditTableHtml = creditRows.length
      ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'તારીખ' : 'Date') + '</th>' +
          '<th>' + (isGu ? 'શિક્ષક' : 'Staff') + '</th>' +
          '<th class="text-center">' + (isGu ? 'રજા પ્રકાર' : 'Leave Type') + '</th>' +
          '<th class="text-center">' + (isGu ? 'દિવસ (+/-)' : 'Days (+/-)') + '</th>' +
          '<th>' + (isGu ? 'વિગત / આદેશ' : 'Remark / Order Ref') + '</th>' +
          '<th class="text-right">' + (isGu ? 'ક્રિયા' : 'Action') + '</th>' +
        '</tr></thead><tbody>' +
        creditRows.map(function (c) {
          const t = staffMap[c.staff_id];
          const meta = getTypeMeta(c.leave_type);
          const pos = Number(c.days || 0) >= 0;
          return '<tr>' +
            '<td style="white-space:nowrap;"><strong>' + esc(fmtDate(c.credit_date)) + '</strong></td>' +
            '<td><strong>' + esc(t ? pickBi(t.name_en, t.name_gu) : '—') + '</strong></td>' +
            '<td class="text-center"><span class="badge ' + meta.badge + '">' + esc(c.leave_type) + '</span></td>' +
            '<td class="text-center"><span class="badge ' + (pos ? 'badge-success' : 'badge-danger') + ' fin-num">' + (pos ? '+' : '') + c.days + '</span></td>' +
            '<td>' + esc(c.remark || '—') + (c.order_ref ? ('<div class="field-hint">' + (isGu ? 'આદેશ: ' : 'Order: ') + esc(c.order_ref) + '</div>') : '') + '</td>' +
            '<td class="text-right" style="white-space:nowrap;">' +
              '<button type="button" class="btn btn-outline btn-sm" data-ll-edit-cr="' + esc(c.id) + '">✏️</button> ' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-ll-del-cr="' + esc(c.id) + '">🗑️</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<div class="empty-inline-box"><div style="font-size:24px;">📒</div><strong>' +
          (isGu ? 'હજુ કોઈ મેન્યુઅલ કે બલ્ક રજા જમા નોંધ નથી' : 'No credit or adjustment entries logged yet') +
        '</strong><div class="field-hint">' +
          (isGu ? '1 Jan / 1 Jul અર્ધ-વાર્ષિક HPL/EL જમા અથવા મેન્યુઅલ +Credit ઉમેરવા ઉપરના બટનનો ઉપયોગ કરો.' : 'Use + Credit or 1-Click Bulk Credit above to credit CL, RH, HPL, EL, CCL or CO.') +
        '</div></div>';

    return (
      '<div class="stack-lg">' +
        // Card 1: Timeline Settings + Action Bar + Teacher-wise Balance Matrix
        '<div class="card">' +
          '<div class="card-head">' +
            '<div>' +
              '<h3 class="card-title"><span>📒</span><span>' + (isGu ? 'શિક્ષક રજા ખાતું, શરૂઆતનું બેલેન્સ અને રજા જમા' : 'Teacher Leave Ledger, Opening Balances & Credits') + '</span></h3>' +
              '<p class="card-subtitle">' + (isGu ? 'દરેક ખાનામાં ઉપર બાકી બેલેન્સ અને નીચે (શરૂઆત + જમા − લીધેલ) ગણતરી દેખાશે.' : 'Each cell shows live Available balance on top and (Opening + Credit − Used) below.') + '</p>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-ll-bulk-op" class="btn btn-outline btn-sm">⚙️ ' + (isGu ? 'બધાનું શરૂઆત બેલેન્સ' : 'All Opening Balances') + '</button>' +
              '<button type="button" id="btn-ll-add-cr" class="btn btn-teal btn-sm">➕ ' + (isGu ? 'રજા જમા / સુધારો' : '+ Credit / Adjust') + '</button>' +
              '<button type="button" id="btn-ll-bulk-cr" class="btn btn-primary btn-sm">⚡ ' + (isGu ? '1-ક્લિક બલ્ક જમા' : '1-Click Bulk Credit') + '</button>' +
              '<button type="button" id="btn-ll-pdf" class="btn btn-soft btn-sm">📄 ' + (isGu ? 'રજા ખાતું PDF' : 'Ledger PDF') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            // School Leave Timeline & Rules Strip
            '<div class="sub-box" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#F8FAFC;">' +
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                '<strong style="font-size:12.5px;color:var(--navy-800);">' + (isGu ? 'રજા વર્ષ સમયગાળો (CL / RH):' : 'Leave Year Timeline (CL / RH):') + '</strong>' +
                '<button type="button" class="filter-chip ' + (cfg.cycle === 'JAN_DEC' ? 'active' : '') + '" data-ll-cycle="JAN_DEC">📅 ' + (isGu ? 'જાન્યુ – ડિસે (Jan–Dec)' : 'Jan – Dec') + '</button>' +
                '<button type="button" class="filter-chip ' + (cfg.cycle === 'JUN_MAY' ? 'active' : '') + '" data-ll-cycle="JUN_MAY">🎓 ' + (isGu ? 'જૂન – મે (June–May)' : 'June – May') + '</button>' +
              '</div>' +
              '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
                '<select id="ll-period-sel" class="select-control" style="height:34px;width:auto;font-size:12.5px;font-weight:700;">' +
                  periods.map(function (p) {
                    return '<option value="' + esc(p.key) + '"' + (p.key === period.key ? ' selected' : '') + '>' + esc(p.label + ' (' + p.rangeText + ')') + '</option>';
                  }).join('') +
                '</select>' +
                '<label class="check-pill" style="font-size:12px;margin:0;" title="' + (isGu ? 'ગુજરાત સરકારી નિયમ મુજબ રૂપાંતરિત (મેડિકલ) રજા માટે 2× HPL કપાય' : 'Deduct 2× HPL for Medical/Commuted leave per BCSR') + '">' +
                  '<input type="checkbox" id="ll-chk-2x-hpl"' + (cfg.commuted_2x_hpl ? ' checked' : '') + ' /> ' +
                  (isGu ? 'ML = 2× HPL' : 'ML = 2× HPL') +
                '</label>' +
              '</div>' +
            '</div>' +

            // Filter Bar
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
              '<select id="ll-staff-flt" class="select-control" style="height:36px;width:auto;min-width:200px;font-size:12.5px;">' +
                '<option value="ALL">' + (isGu ? 'બધા સ્ટાફ સભ્યો (' + allStaff.length + ')' : 'All Staff Members (' + allStaff.length + ')') + '</option>' +
                allStaff.map(function (t) {
                  return '<option value="' + esc(t.id) + '"' + (staffFilter === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>';
                }).join('') +
              '</select>' +
              '<div style="font-size:11.5px;color:var(--text-muted);">' +
                (isGu
                  ? '💡 <strong>CL & RH</strong> પસંદ કરેલ વર્ષ (' + esc(period.label) + ') પૂરતી ગણાય છે; <strong>HPL, EL, CCL, CO</strong> સર્વિસ બુક મુજબ આગળ ખેંચાય છે.'
                  : '💡 <strong>CL & RH</strong> track within ' + esc(period.label) + '; <strong>HPL, EL, CCL, CO</strong> carry forward continuously from As-on Date.') +
              '</div>' +
            '</div>' +

            // Teacher-wise Balance Table
            (visibleStaff.length
              ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
                  '<th>' + (isGu ? 'શિક્ષક / નિમણૂક' : 'Staff / Cadre') + '</th>' +
                  '<th class="text-center">CL<div style="font-size:10px;font-weight:500;">' + esc(period.label) + '</div></th>' +
                  '<th class="text-center">RH<div style="font-size:10px;font-weight:500;">' + esc(period.label) + '</div></th>' +
                  '<th class="text-center">HPL<div style="font-size:10px;font-weight:500;">' + (cfg.commuted_2x_hpl ? 'incl. ML×2' : 'Accum.') + '</div></th>' +
                  '<th class="text-center">EL<div style="font-size:10px;font-weight:500;">' + (isGu ? 'પ્રાપ્ત' : 'Earned') + '</div></th>' +
                  '<th class="text-center">CCL<div style="font-size:10px;font-weight:500;">' + (isGu ? 'બાળ સં.' : 'Child') + '</div></th>' +
                  '<th class="text-center">' + (isGu ? 'વળતર' : 'CO') + '<div style="font-size:10px;font-weight:500;">Comp-Off</div></th>' +
                  '<th>' + (isGu ? 'અન્ય નોંધ' : 'Event Taken') + '</th>' +
                  '<th class="text-right">' + (isGu ? 'ક્રિયા' : 'Action') + '</th>' +
                '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>'
              : '<div class="empty-inline-box"><div style="font-size:28px;">👨‍🏫</div><strong>' + (isGu ? 'પહેલા સ્ટાફ પ્રોફાઈલમાં શિક્ષકો ઉમેરો' : 'Add staff members first') + '</strong></div>') +
          '</div>' +
        '</div>' +

        // Card 2: Credit & Adjustment Ledger
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>➕</span><span>' + (isGu ? 'રજા જમા અને સુધારા રજીસ્ટર (Credits & Adjustments)' : 'Leave Credit & Adjustment Log') + ' (' + creditRows.length + ')</span></h3></div>' +
            '<div class="btn-row">' +
              '<select id="ll-cr-type-flt" class="select-control" style="height:34px;width:auto;font-size:12px;">' +
                '<option value="ALL">' + (isGu ? 'બધા પ્રકાર' : 'All Types') + '</option>' +
                BALANCE_CODES.map(function (c) {
                  return '<option value="' + c + '"' + (creditTypeFilter === c ? ' selected' : '') + '>' + c + '</option>';
                }).join('') +
              '</select>' +
              '<button type="button" id="btn-ll-add-cr-2" class="btn btn-teal btn-sm">➕ ' + (isGu ? 'નવી જમા નોંધ' : 'Add Credit') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' + creditTableHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- MODAL 1: SINGLE TEACHER OPENING BALANCE EDITOR ---------- */
  function openOpeningModal(st, staffId, isGu, onDone) {
    const { esc, pickBi } = global.SS_I18N;
    const cfg = getLedgerConfig(st);
    const period = getActivePeriod(st);
    const tr = (st.staff || []).find(function (x) { return x.id === staffId; });
    if (!tr) return;

    const op = cfg.openings[staffId] || {};
    const annOp = (op.annual && op.annual[period.key]) || {};
    const clVal = typeof annOp.CL === 'number' ? annOp.CL : Number(tr.cl_quota != null ? tr.cl_quota : 12);
    const rhVal = typeof annOp.RH === 'number' ? annOp.RH : 0;
    const asOnVal = op.as_on || period.start;

    const body =
      '<div class="stack-md">' +
        '<div style="padding:10px 12px;border-radius:10px;background:var(--navy-50);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
          '<strong style="color:var(--navy-800);">' + esc(pickBi(tr.name_en, tr.name_gu)) + '</strong>' +
          '<span class="badge badge-navy">' + esc(tr.appointment_nature || 'Regular') + ' • ' + esc(period.label) + '</span>' +
        '</div>' +
        '<div class="sub-box stack-sm">' +
          '<div class="sub-box-title" style="margin:0;">📅 ' + (isGu ? 'વાર્ષિક રજા શરૂઆત બેલેન્સ (' + esc(period.label) + ' — ' + esc(period.rangeText) + ')' : 'Annual Lapsing Opening (' + esc(period.label) + ')') + '</div>' +
          '<div class="form-grid-2">' +
            '<div class="field-group"><label class="field-label">CL (' + (isGu ? 'પરચૂરણ રજા' : 'Casual Leave') + ')</label><input type="number" step="0.5" min="0" id="ll-op-cl" class="input-control text-center fin-num" value="' + clVal + '" /></div>' +
            '<div class="field-group"><label class="field-label">RH (' + (isGu ? 'મરજિયાત રજા' : 'Restricted Holiday') + ')</label><input type="number" step="0.5" min="0" id="ll-op-rh" class="input-control text-center fin-num" value="' + rhVal + '" /></div>' +
          '</div>' +
        '</div>' +
        '<div class="sub-box stack-sm">' +
          '<div class="sub-box-title" style="margin:0;">📘 ' + (isGu ? 'સર્વિસ બુક આગળ ખેંચાતી રજા (Accumulating Opening Balance)' : 'Service Book Carry-Forward Opening Balances') + '</div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'બેલેન્સ અમલ તારીખ (As on Date — આ તારીખથી લીધેલ/જમા રજા ગણાશે)' : 'Effective As-on Date (counts credits & leaves on/after this date)') + '</label>' +
            '<input type="date" id="ll-op-ason" class="input-control" value="' + esc(asOnVal) + '" /></div>' +
          '<div class="form-grid-2">' +
            '<div class="field-group"><label class="field-label">HPL (' + (isGu ? 'અર્ધ પગારી' : 'Half Pay Leave') + ')</label><input type="number" step="0.5" min="0" id="ll-op-hpl" class="input-control text-center fin-num" value="' + Number(op.HPL || 0) + '" /></div>' +
            '<div class="field-group"><label class="field-label">EL (' + (isGu ? 'પ્રાપ્ત રજા' : 'Earned Leave') + ')</label><input type="number" step="0.5" min="0" id="ll-op-el" class="input-control text-center fin-num" value="' + Number(op.EL || 0) + '" /></div>' +
            '<div class="field-group"><label class="field-label">CCL (' + (isGu ? 'બાળ સંભાળ' : 'Child Care Leave') + ')</label><input type="number" step="0.5" min="0" id="ll-op-ccl" class="input-control text-center fin-num" value="' + Number(op.CCL || 0) + '" /></div>' +
            '<div class="field-group"><label class="field-label">CO (' + (isGu ? 'જૂની બાકી વળતર રજા' : 'Opening Comp-Off') + ')</label><input type="number" step="0.5" min="0" id="ll-op-co" class="input-control text-center fin-num" value="' + Number(op.CO || 0) + '" /></div>' +
          '</div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'સર્વિસ બુક / નોંધ (વૈકલ્પિક)' : 'Service Book Reference / Note (Optional)') + '</label>' +
          '<input type="text" id="ll-op-note" class="input-control" value="' + esc(op.note || '') + '" placeholder="' + (isGu ? 'દા.ત., સર્વિસ બુક પાના નં. 12 મુજબ ચકાસેલ' : 'e.g., Verified from Service Book pg. 12') + '" /></div>' +
      '</div>';

    const foot =
      '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="btn-ll-save-op" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'શરૂઆત બેલેન્સ સેવ કરો' : 'Save Opening Balance') + '</button>';

    global.SS_UI.openModal(isGu ? '⚙️ શિક્ષકનું શરૂઆતનું રજા બેલેન્સ' : '⚙️ Teacher Opening Leave Balance', body, foot);

    document.getElementById('btn-ll-save-op').addEventListener('click', function () {
      const next = cloneConfig(getLedgerConfig(global.SS_STORE.getState()));
      const curOp = next.openings[staffId] || {};
      const curAnn = (curOp.annual && typeof curOp.annual === 'object') ? curOp.annual : {};
      curAnn[period.key] = {
        CL: Math.max(0, round1(document.getElementById('ll-op-cl').value)),
        RH: Math.max(0, round1(document.getElementById('ll-op-rh').value))
      };
      next.openings[staffId] = {
        as_on: document.getElementById('ll-op-ason').value || period.start,
        HPL: Math.max(0, round1(document.getElementById('ll-op-hpl').value)),
        EL:  Math.max(0, round1(document.getElementById('ll-op-el').value)),
        CCL: Math.max(0, round1(document.getElementById('ll-op-ccl').value)),
        CO:  Math.max(0, round1(document.getElementById('ll-op-co').value)),
        annual: curAnn,
        note: (document.getElementById('ll-op-note').value || '').trim()
      };
      saveLedgerConfig(global.SS_STORE.getState(), next);
      global.SS_UI.closeModal();
      global.SS_UI.showToast(isGu ? 'શરૂઆતનું રજા બેલેન્સ સેવ થયું!' : 'Opening leave balances saved!', 'success');
      if (typeof onDone === 'function') onDone();
    });
  }

  /* ---------- MODAL 2: ALL-STAFF BULK OPENING BALANCE EDITOR ---------- */
  function openBulkOpeningModal(st, isGu, onDone) {
    const { esc, pickBi } = global.SS_I18N;
    const cfg = getLedgerConfig(st);
    const period = getActivePeriod(st);
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    if (!staff.length) { global.SS_UI.showToast(isGu ? 'પહેલા સ્ટાફ સભ્ય ઉમેરો.' : 'Add staff first.', 'error'); return; }

    const rows = staff.map(function (tr) {
      const op = cfg.openings[tr.id] || {};
      const ann = (op.annual && op.annual[period.key]) || {};
      const clV = typeof ann.CL === 'number' ? ann.CL : Number(tr.cl_quota != null ? tr.cl_quota : 12);
      const rhV = typeof ann.RH === 'number' ? ann.RH : 0;
      return '<tr data-bop-sid="' + esc(tr.id) + '">' +
        '<td style="min-width:130px;"><strong>' + esc(pickBi(tr.name_en, tr.name_gu)) + '</strong><div class="field-hint">' + esc(tr.appointment_nature || 'Regular') + '</div></td>' +
        '<td><input type="date" class="input-control bop-ason" style="height:34px;font-size:11.5px;min-width:118px;" value="' + esc(op.as_on || period.start) + '" /></td>' +
        '<td><input type="number" step="0.5" min="0" class="input-control text-center fin-num bop-cl" style="height:34px;width:58px;" value="' + clV + '" /></td>' +
        '<td><input type="number" step="0.5" min="0" class="input-control text-center fin-num bop-rh" style="height:34px;width:54px;" value="' + rhV + '" /></td>' +
        '<td><input type="number" step="0.5" min="0" class="input-control text-center fin-num bop-hpl" style="height:34px;width:62px;" value="' + Number(op.HPL || 0) + '" /></td>' +
        '<td><input type="number" step="0.5" min="0" class="input-control text-center fin-num bop-el" style="height:34px;width:62px;" value="' + Number(op.EL || 0) + '" /></td>' +
        '<td><input type="number" step="0.5" min="0" class="input-control text-center fin-num bop-ccl" style="height:34px;width:62px;" value="' + Number(op.CCL || 0) + '" /></td>' +
        '<td><input type="number" step="0.5" min="0" class="input-control text-center fin-num bop-co" style="height:34px;width:58px;" value="' + Number(op.CO || 0) + '" /></td>' +
      '</tr>';
    }).join('');

    const body =
      '<div class="stack-sm">' +
        '<div class="field-hint">' + (isGu ? 'સર્વિસ બુક મુજબ બધા શિક્ષકોનું શરૂઆતનું બેલેન્સ એક જ ટેબલમાં ભરી સેવ કરો (' + esc(period.label) + ').' : 'Enter Service Book opening balances for all teachers in one table (' + esc(period.label) + ').') + '</div>' +
        '<div class="table-wrap" style="max-height:55vh;overflow:auto;"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'શિક્ષક' : 'Staff') + '</th>' +
          '<th>' + (isGu ? 'અમલ તા.' : 'As On') + '</th>' +
          '<th class="text-center">CL</th>' +
          '<th class="text-center">RH</th>' +
          '<th class="text-center">HPL</th>' +
          '<th class="text-center">EL</th>' +
          '<th class="text-center">CCL</th>' +
          '<th class="text-center">CO</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div>';

    const foot =
      '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="btn-ll-save-bop" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'બધાનું બેલેન્સ સેવ કરો' : 'Save All Opening Balances') + '</button>';

    global.SS_UI.openModal(isGu ? '⚙️ બધા સ્ટાફનું શરૂઆતનું રજા બેલેન્સ' : '⚙️ All-Staff Opening Balances', body, foot);

    document.getElementById('btn-ll-save-bop').addEventListener('click', function () {
      const next = cloneConfig(getLedgerConfig(global.SS_STORE.getState()));
      document.querySelectorAll('[data-bop-sid]').forEach(function (trEl) {
        const sid = trEl.getAttribute('data-bop-sid');
        const curOp = next.openings[sid] || {};
        const curAnn = (curOp.annual && typeof curOp.annual === 'object') ? curOp.annual : {};
        curAnn[period.key] = {
          CL: Math.max(0, round1(trEl.querySelector('.bop-cl').value)),
          RH: Math.max(0, round1(trEl.querySelector('.bop-rh').value))
        };
        next.openings[sid] = {
          as_on: trEl.querySelector('.bop-ason').value || period.start,
          HPL: Math.max(0, round1(trEl.querySelector('.bop-hpl').value)),
          EL:  Math.max(0, round1(trEl.querySelector('.bop-el').value)),
          CCL: Math.max(0, round1(trEl.querySelector('.bop-ccl').value)),
          CO:  Math.max(0, round1(trEl.querySelector('.bop-co').value)),
          annual: curAnn,
          note: curOp.note || ''
        };
      });
      saveLedgerConfig(global.SS_STORE.getState(), next);
      global.SS_UI.closeModal();
      global.SS_UI.showToast(isGu ? 'તમામ સ્ટાફનું શરૂઆતનું બેલેન્સ સેવ થયું!' : 'All opening balances saved!', 'success');
      if (typeof onDone === 'function') onDone();
    });
  }

  /* ---------- MODAL 3: MANUAL +CREDIT / ADJUSTMENT MODAL ---------- */
  function openCreditModal(st, preStaffId, editCreditId, isGu, onDone) {
    const { esc, pickBi } = global.SS_I18N;
    const cfg = getLedgerConfig(st);
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    if (!staff.length) { global.SS_UI.showToast(isGu ? 'પહેલા સ્ટાફ સભ્ય ઉમેરો.' : 'Add staff first.', 'error'); return; }
    const ex = editCreditId ? (cfg.credits || []).find(function (c) { return c.id === editCreditId; }) : null;
    const initStaff = ex ? ex.staff_id : (preStaffId || staff[0].id);
    const initType = ex ? ex.leave_type : 'HPL';
    const initDate = ex ? ex.credit_date : todayIso();
    const initDays = ex ? ex.days : 10;

    const presets = [
      { t: 'HPL', d: 10, r: isGu ? 'અર્ધ-વાર્ષિક HPL જમા (1 Jan / 1 Jul)' : 'Half-yearly HPL credit (1 Jan / 1 Jul)' },
      { t: 'EL',  d: 15, r: isGu ? 'અર્ધ-વાર્ષિક / વેકેશન ફરજ EL જમા' : 'Half-yearly / Vacation duty EL credit' },
      { t: 'CL',  d: 12, r: isGu ? 'વાર્ષિક / પ્રો-રાટા CL જમા' : 'Annual / Pro-rata CL credit' },
      { t: 'RH',  d: 2,  r: isGu ? 'વાર્ષિક RH જમા' : 'Annual RH credit' },
      { t: 'CO',  d: 1,  r: isGu ? 'રજાના દિવસે ફરજ બદલ વળતર જમા' : 'Holiday duty Comp-Off credit' },
      { t: 'CL',  d: -1, r: isGu ? 'હિસાબ સુધારો (-1)' : 'Balance correction (-1)' }
    ];

    const body =
      '<div class="stack-md">' +
        '<div class="btn-row">' +
          presets.map(function (p, i) {
            return '<button type="button" class="chip-preset ll-cr-preset" data-idx="' + i + '">' + (p.d > 0 ? '+' : '') + p.d + ' ' + p.t + '</button>';
          }).join('') +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'શિક્ષક*' : 'Staff Member*') + '</label>' +
            '<select id="ll-cr-staff" class="select-control">' +
              staff.map(function (t) {
                return '<option value="' + esc(t.id) + '"' + (t.id === initStaff ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>';
              }).join('') +
            '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'રજાનો પ્રકાર*' : 'Leave Type*') + '</label>' +
            '<select id="ll-cr-type" class="select-control">' +
              BALANCE_CODES.map(function (code) {
                const m = getTypeMeta(code);
                return '<option value="' + code + '"' + (code === initType ? ' selected' : '') + '>' + code + ' — ' + esc(isGu ? m.gu : m.en) + '</option>';
              }).join('') +
            '</select></div>' +
        '</div>' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'જમા તારીખ*' : 'Credit Date*') + '</label><input type="date" id="ll-cr-date" class="input-control" value="' + esc(initDate) + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'દિવસ (+ જમા / − બાદ)*' : 'Days (+ Credit / − Adj)*') + '</label><input type="number" step="0.5" id="ll-cr-days" class="input-control text-center fin-num" value="' + initDays + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'આદેશ નં. (વૈકલ્પિક)' : 'Order Ref (Opt.)') + '</label><input type="text" id="ll-cr-order" class="input-control" value="' + esc(ex ? ex.order_ref : '') + '" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'કારણ / નોંધ*' : 'Remark / Reason*') + '</label>' +
          '<input type="text" id="ll-cr-remark" class="input-control" value="' + esc(ex ? ex.remark : '') + '" placeholder="' + (isGu ? 'દા.ત., 1 જુલાઈ HPL જમા / વેકેશન ફરજ EL / પ્રો-રાટા CL' : 'e.g., 1 July HPL credit / Vacation duty EL / Pro-rata CL') + '" /></div>' +
      '</div>';

    const foot =
      '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="btn-ll-save-cr" class="btn btn-teal btn-sm">💾 ' + (ex ? (isGu ? 'સુધારો સેવ કરો' : 'Update Entry') : (isGu ? 'રજા જમા કરો' : 'Save Credit')) + '</button>';

    global.SS_UI.openModal(ex ? (isGu ? '✏️ રજા જમા નોંધ સુધારો' : '✏️ Edit Credit Entry') : (isGu ? '➕ રજા જમા / સુધારો (+ Credit)' : '➕ Credit / Adjust Leave Balance'), body, foot);

    document.querySelectorAll('.ll-cr-preset').forEach(function (b) {
      b.addEventListener('click', function () {
        const p = presets[Number(b.getAttribute('data-idx'))];
        if (!p) return;
        document.getElementById('ll-cr-type').value = p.t;
        document.getElementById('ll-cr-days').value = p.d;
        if (!document.getElementById('ll-cr-remark').value.trim()) {
          document.getElementById('ll-cr-remark').value = p.r;
        }
      });
    });

    document.getElementById('btn-ll-save-cr').addEventListener('click', function () {
      const days = round1(document.getElementById('ll-cr-days').value);
      const remark = (document.getElementById('ll-cr-remark').value || '').trim();
      const dt = document.getElementById('ll-cr-date').value || todayIso();
      if (!Number.isFinite(days) || days === 0) {
        global.SS_UI.showToast(isGu ? '0 સિવાયના માન્ય દિવસ (+ કે −) દાખલ કરો.' : 'Enter valid non-zero days (+ or -).', 'error');
        return;
      }
      if (!remark) {
        global.SS_UI.showToast(isGu ? 'નોંધ / કારણ દાખલ કરો.' : 'Enter a short remark.', 'error');
        return;
      }
      const next = cloneConfig(getLedgerConfig(global.SS_STORE.getState()));
      const row = {
        id: ex ? ex.id : global.SS_STORE.genUuid(),
        staff_id: document.getElementById('ll-cr-staff').value,
        leave_type: document.getElementById('ll-cr-type').value,
        days: days,
        credit_date: dt,
        period_key: getPeriodForDate(dt, next.cycle).key,
        batch_key: ex ? (ex.batch_key || '') : '',
        order_ref: (document.getElementById('ll-cr-order').value || '').trim(),
        remark: remark
      };
      const idx = next.credits.findIndex(function (x) { return x.id === row.id; });
      if (idx >= 0) next.credits[idx] = row;
      else next.credits.push(row);
      saveLedgerConfig(global.SS_STORE.getState(), next);
      global.SS_UI.closeModal();
      global.SS_UI.showToast(ex ? (isGu ? 'નોંધ અપડેટ થઈ!' : 'Entry updated!') : (isGu ? 'રજા ખાતામાં જમા થઈ!' : 'Leave credit saved!'), 'success');
      if (typeof onDone === 'function') onDone();
    });
  }

  /* ---------- MODAL 4: 1-CLICK BULK CREDIT (ANNUAL CL/RH & HALF-YEARLY HPL/EL) ---------- */
  function openBulkCreditModal(st, isGu, onDone) {
    const { esc, pickBi } = global.SS_I18N;
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    if (!staff.length) { global.SS_UI.showToast(isGu ? 'પહેલા સ્ટાફ સભ્ય ઉમેરો.' : 'Add staff first.', 'error'); return; }

    let tab = 'annual'; // 'annual' | 'half'
    const nowY = Number(todayIso().slice(0, 4)) || new Date().getFullYear();
    const nowM = Number(todayIso().slice(5, 7)) || 1;
    let halfYear = nowY;
    let halfSlot = nowM >= 7 ? 'H2' : 'H1'; // H1 = 1 Jan, H2 = 1 Jul

    function renderBulkModal() {
      const cfg = getLedgerConfig(global.SS_STORE.getState());
      const period = getActivePeriod(global.SS_STORE.getState());

      const tabBar =
        '<div class="auth-mode-tabs" style="grid-template-columns:1fr 1fr;">' +
          '<button type="button" class="auth-mode-btn ' + (tab === 'annual' ? 'active' : '') + '" data-bk-tab="annual" style="min-height:38px;font-size:12.5px;">📅 ' + (isGu ? 'વાર્ષિક CL / RH (' + esc(period.label) + ')' : 'Annual CL / RH (' + esc(period.label) + ')') + '</button>' +
          '<button type="button" class="auth-mode-btn ' + (tab === 'half' ? 'active' : '') + '" data-bk-tab="half" style="min-height:38px;font-size:12.5px;">📆 ' + (isGu ? 'અર્ધ-વાર્ષિક HPL / EL (1 Jan / 1 Jul)' : 'Half-Yearly HPL / EL (1 Jan / 1 Jul)') + '</button>' +
        '</div>';

      let content = '';
      if (tab === 'annual') {
        const alreadySet = staff.some(function (t) {
          const op = cfg.openings[t.id];
          return op && op.annual && op.annual[period.key];
        });
        const rows = staff.map(function (t) {
          const nat = t.appointment_nature || 'Regular';
          const defCl = Number(t.cl_quota != null ? t.cl_quota : 12);
          const defRh = (nat === 'Regular' || nat === 'Fixed Pay') ? 2 : 0;
          return '<tr data-bka-sid="' + esc(t.id) + '">' +
            '<td><strong>' + esc(pickBi(t.name_en, t.name_gu)) + '</strong><div class="field-hint">' + esc(nat) + '</div></td>' +
            '<td class="text-center"><input type="number" step="0.5" min="0" class="input-control text-center fin-num bka-cl" style="height:34px;width:68px;" value="' + defCl + '" /></td>' +
            '<td class="text-center"><input type="number" step="0.5" min="0" class="input-control text-center fin-num bka-rh" style="height:34px;width:68px;" value="' + defRh + '" /></td>' +
          '</tr>';
        }).join('');

        content =
          (alreadySet
            ? '<div class="sub-box" style="background:#FFFBEB;border:1px solid #FDE68A;color:#92400E;font-size:12px;">⚠️ ' +
                (isGu ? 'વર્ષ ' + esc(period.label) + ' માટે CL/RH પહેલેથી સેટ થયેલ છે. નીચે સેવ કરવાથી નવી સંખ્યા અપડેટ થશે (ડબલ ગણતરી નહીં થાય).' : 'Annual CL/RH is already set for ' + esc(period.label) + '. Saving will cleanly update the opening allotment (no double counting).') +
              '</div>'
            : '<div class="field-hint">' + (isGu ? 'સમયગાળો: ' + esc(period.rangeText) + ' — સેવ કરતા પહેલા કોઈપણ શિક્ષકના CL/RH બદલી શકો છો (દા.ત., વર્ષ વચ્ચે દાખલ થયેલ માટે પ્રો-રાટા).' : 'Period: ' + esc(period.rangeText) + ' — adjust any teacher before applying.') + '</div>') +
          '<div class="table-wrap" style="max-height:46vh;overflow:auto;"><table class="data-table"><thead><tr>' +
            '<th>' + (isGu ? 'શિક્ષક / નિમણૂક' : 'Staff / Cadre') + '</th>' +
            '<th class="text-center">CL (' + (isGu ? 'વાર્ષિક' : 'Annual') + ')</th>' +
            '<th class="text-center">RH (' + (isGu ? 'મરજિયાત' : 'RH') + ')</th>' +
          '</tr></thead><tbody>' + rows + '</tbody></table></div>';
      } else {
        const batchKey = 'HALF_' + halfYear + '_' + halfSlot;
        const alreadyDone = (cfg.credits || []).some(function (c) { return c.batch_key === batchKey; });
        const creditDate = halfYear + (halfSlot === 'H1' ? '-01-01' : '-07-01');
        const rows = staff.map(function (t) {
          const nat = t.appointment_nature || 'Regular';
          const isPerm = nat === 'Regular';
          const isAdmin = t.school_section === 'Admin';
          const defHpl = isPerm ? 10 : 0;
          const defEl  = (isPerm && isAdmin) ? 15 : 0;
          return '<tr data-bkh-sid="' + esc(t.id) + '">' +
            '<td><strong>' + esc(pickBi(t.name_en, t.name_gu)) + '</strong><div class="field-hint">' + esc(nat + ' • ' + (t.school_section || '9-10')) + '</div></td>' +
            '<td class="text-center"><input type="number" step="0.5" min="0" class="input-control text-center fin-num bkh-hpl" style="height:34px;width:68px;" value="' + defHpl + '" /></td>' +
            '<td class="text-center"><input type="number" step="0.5" min="0" class="input-control text-center fin-num bkh-el" style="height:34px;width:68px;" value="' + defEl + '" /></td>' +
          '</tr>';
        }).join('');

        content =
          '<div class="form-grid-2">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'વર્ષ' : 'Year') + '</label>' +
              '<select id="bkh-year" class="select-control" style="height:38px;">' +
                [nowY - 1, nowY, nowY + 1].map(function (y) {
                  return '<option value="' + y + '"' + (y === halfYear ? ' selected' : '') + '>' + y + '</option>';
                }).join('') +
              '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'અર્ધ-વાર્ષિક તબક્કો' : 'Half-Year Slot') + '</label>' +
              '<select id="bkh-slot" class="select-control" style="height:38px;">' +
                '<option value="H1"' + (halfSlot === 'H1' ? ' selected' : '') + '>1 Jan (' + (isGu ? 'જાન્યુઆરી – જૂન' : 'Jan – Jun') + ')</option>' +
                '<option value="H2"' + (halfSlot === 'H2' ? ' selected' : '') + '>1 Jul (' + (isGu ? 'જુલાઈ – ડિસેમ્બર' : 'Jul – Dec') + ')</option>' +
              '</select></div>' +
          '</div>' +
          (alreadyDone
            ? '<div class="sub-box" style="background:#FEF2F2;border:1px solid #FECACA;color:#B91C1C;font-size:12px;">⚠️ ' +
                (isGu ? 'આ તબક્કા (' + fmtDate(creditDate) + ') ની અર્ધ-વાર્ષિક રજા પહેલેથી જમા થઈ ચૂકી છે! ડબલ જમા ન થાય તેની ખાતરી કરો.' : 'Credits for ' + fmtDate(creditDate) + ' were ALREADY posted! Avoid duplicate crediting.') +
              '</div>'
            : '<div class="field-hint">' + (isGu ? 'કાયમી સ્ટાફ માટે HPL +10 (અને વહીવટી સ્ટાફ માટે EL +15) પ્રી-ફિલ કરેલ છે — ફેરફાર કરી શકો છો.' : 'Pre-filled HPL +10 for Regular staff (+15 EL for Admin) — edit any row before applying.') + '</div>') +
          '<div class="table-wrap" style="max-height:42vh;overflow:auto;"><table class="data-table"><thead><tr>' +
            '<th>' + (isGu ? 'શિક્ષક / કેડર' : 'Staff / Cadre') + '</th>' +
            '<th class="text-center">+HPL</th>' +
            '<th class="text-center">+EL</th>' +
          '</tr></thead><tbody>' + rows + '</tbody></table></div>';
      }

      const foot =
        '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
        '<button type="button" id="btn-ll-apply-bulk" class="btn btn-teal btn-sm">⚡ ' +
          (tab === 'annual' ? (isGu ? 'વાર્ષિક CL/RH લાગુ કરો' : 'Apply Annual CL/RH') : (isGu ? 'અર્ધ-વાર્ષિક HPL/EL જમા કરો' : 'Post Half-Yearly Credit')) +
        '</button>';

      global.SS_UI.openModal(isGu ? '⚡ 1-ક્લિક બલ્ક રજા જમા' : '⚡ 1-Click Bulk Leave Credit', '<div class="stack-md">' + tabBar + content + '</div>', foot);

      document.querySelectorAll('[data-bk-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          tab = b.getAttribute('data-bk-tab');
          renderBulkModal();
        });
      });

      const yrSel = document.getElementById('bkh-year');
      const slSel = document.getElementById('bkh-slot');
      if (yrSel) yrSel.addEventListener('change', function () { halfYear = Number(yrSel.value); renderBulkModal(); });
      if (slSel) slSel.addEventListener('change', function () { halfSlot = slSel.value; renderBulkModal(); });

      document.getElementById('btn-ll-apply-bulk').addEventListener('click', function () {
        const next = cloneConfig(getLedgerConfig(global.SS_STORE.getState()));
        if (tab === 'annual') {
          let cnt = 0;
          document.querySelectorAll('[data-bka-sid]').forEach(function (trEl) {
            const sid = trEl.getAttribute('data-bka-sid');
            const cl = Math.max(0, round1(trEl.querySelector('.bka-cl').value));
            const rh = Math.max(0, round1(trEl.querySelector('.bka-rh').value));
            if (!next.openings[sid]) next.openings[sid] = { as_on: period.start, HPL: 0, EL: 0, CCL: 0, CO: 0, annual: {}, note: '' };
            if (!next.openings[sid].annual) next.openings[sid].annual = {};
            next.openings[sid].annual[period.key] = { CL: cl, RH: rh };
            cnt++;
          });
          saveLedgerConfig(global.SS_STORE.getState(), next);
          global.SS_UI.closeModal();
          global.SS_UI.showToast(isGu ? (cnt + ' શિક્ષકોના ' + period.label + ' CL/RH સેટ થયા!') : ('Updated ' + period.label + ' CL/RH for ' + cnt + ' staff!'), 'success');
          if (typeof onDone === 'function') onDone();
        } else {
          const batchKey = 'HALF_' + halfYear + '_' + halfSlot;
          const dt = halfYear + (halfSlot === 'H1' ? '-01-01' : '-07-01');
          const lbl = halfSlot === 'H1' ? ('1 Jan ' + halfYear) : ('1 Jul ' + halfYear);
          let added = 0;
          document.querySelectorAll('[data-bkh-sid]').forEach(function (trEl) {
            const sid = trEl.getAttribute('data-bkh-sid');
            const hpl = Math.max(0, round1(trEl.querySelector('.bkh-hpl').value));
            const el  = Math.max(0, round1(trEl.querySelector('.bkh-el').value));
            if (hpl > 0) {
              next.credits.push({
                id: global.SS_STORE.genUuid(),
                staff_id: sid,
                leave_type: 'HPL',
                days: hpl,
                credit_date: dt,
                period_key: getPeriodForDate(dt, next.cycle).key,
                batch_key: batchKey,
                order_ref: 'BCSR Half-Yearly',
                remark: (isGu ? 'અર્ધ-વાર્ષિક HPL જમા (' + lbl + ')' : 'Half-yearly HPL credit (' + lbl + ')')
              });
              added++;
            }
            if (el > 0) {
              next.credits.push({
                id: global.SS_STORE.genUuid(),
                staff_id: sid,
                leave_type: 'EL',
                days: el,
                credit_date: dt,
                period_key: getPeriodForDate(dt, next.cycle).key,
                batch_key: batchKey,
                order_ref: 'BCSR Half-Yearly',
                remark: (isGu ? 'અર્ધ-વાર્ષિક EL જમા (' + lbl + ')' : 'Half-yearly EL credit (' + lbl + ')')
              });
              added++;
            }
          });
          if (!added) {
            global.SS_UI.showToast(isGu ? 'કોઈ જમા રકમ (> 0) દાખલ કરેલ નથી.' : 'No positive credits entered.', 'info');
            return;
          }
          saveLedgerConfig(global.SS_STORE.getState(), next);
          global.SS_UI.closeModal();
          global.SS_UI.showToast(isGu ? (added + ' અર્ધ-વાર્ષિક જમા નોંધ સેવ થઈ!') : ('Posted ' + added + ' half-yearly credit(s)!'), 'success');
          if (typeof onDone === 'function') onDone();
        }
      });
    }

    renderBulkModal();
  }

  /* ---------- MODAL 5: TEACHER LEAVE PASSBOOK + INDIVIDUAL PDF ---------- */
  function openPassbookModal(st, staffId, isGu) {
    const { esc, pickBi } = global.SS_I18N;
    const tr = (st.staff || []).find(function (x) { return x.id === staffId; });
    if (!tr) return;
    const led = computeStaffLedger(st, staffId);
    const cfg = getLedgerConfig(st);

    const summaryRows = BALANCE_CODES.map(function (code) {
      const m = getTypeMeta(code);
      const b = led.balances[code];
      const scope = ANNUAL_CODES.includes(code) ? led.period.label : (led.asOn ? ('≥ ' + fmtDate(led.asOn)) : 'All');
      return '<tr>' +
        '<td><strong>' + code + '</strong> <span class="field-hint">' + esc(isGu ? m.gu : m.en) + '</span></td>' +
        '<td class="text-center" style="font-size:11px;color:var(--text-muted);">' + esc(scope) + '</td>' +
        '<td class="text-center fin-num">' + b.opening + '</td>' +
        '<td class="text-center fin-num" style="color:var(--success-700);">' + (b.credits >= 0 ? '+' : '') + b.credits + '</td>' +
        '<td class="text-center fin-num" style="color:var(--danger-700);">' + b.used + (code === 'HPL' && b.commutedDeduct > 0 ? (' <span style="font-size:10px;">(ML×2)</span>') : '') + '</td>' +
        '<td class="text-center fin-num"><strong style="color:' + (b.balance < 0 ? 'var(--danger-700)' : 'var(--navy-800)') + ';">' + b.balance + '</strong></td>' +
      '</tr>';
    }).join('');

    // Chronological transactions (Credits + Comp-Offs + Leaves)
    const tx = [];
    (cfg.credits || []).forEach(function (c) {
      if (c.staff_id === staffId) {
        tx.push({ date: c.credit_date || '', kind: 'CREDIT', type: c.leave_type, days: (c.days >= 0 ? '+' : '') + c.days, note: c.remark || '' });
      }
    });
    (st.staff_comp_offs || []).forEach(function (co) {
      if (co.staff_id === staffId) {
        tx.push({ date: co.work_date || '', kind: 'COMP', type: 'CO', days: '+' + co.days_earned, note: co.reason || '' });
      }
    });
    (st.staff_leaves || []).forEach(function (lv) {
      if (lv.staff_id === staffId && lv.status !== 'REJECTED') {
        tx.push({ date: lv.from_date || '', kind: 'LEAVE', type: lv.leave_type, days: '−' + lv.days_count, note: (lv.from_date !== lv.to_date ? (fmtDate(lv.from_date) + '→' + fmtDate(lv.to_date) + ' • ') : '') + (lv.reason || '') });
      }
    });
    tx.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });

    const txHtml = tx.length
      ? '<div class="table-wrap" style="max-height:220px;overflow:auto;"><table class="data-table"><thead><tr><th>' + (isGu ? 'તારીખ' : 'Date') + '</th><th class="text-center">' + (isGu ? 'પ્રકાર' : 'Type') + '</th><th class="text-center">' + (isGu ? 'દિવસ' : 'Days') + '</th><th>' + (isGu ? 'વિગત' : 'Particulars') + '</th></tr></thead><tbody>' +
        tx.slice(0, 40).map(function (r) {
          const isSub = r.kind === 'LEAVE';
          return '<tr>' +
            '<td style="white-space:nowrap;font-size:12px;">' + esc(fmtDate(r.date)) + '</td>' +
            '<td class="text-center"><span class="badge ' + getTypeMeta(r.type).badge + '" style="font-size:10.5px;">' + esc(r.type) + '</span></td>' +
            '<td class="text-center fin-num" style="font-weight:700;color:' + (isSub ? 'var(--danger-700)' : 'var(--success-700)') + ';">' + esc(r.days) + '</td>' +
            '<td style="font-size:12px;">' + esc(r.note) + '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<div class="field-hint">' + (isGu ? 'કોઈ વ્યવહાર નોંધાયેલ નથી.' : 'No transactions recorded yet.') + '</div>';

    const body =
      '<div class="stack-md">' +
        '<div style="padding:10px 12px;border-radius:10px;background:var(--navy-50);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">' +
          '<div><strong style="color:var(--navy-800);">' + esc(pickBi(tr.name_en, tr.name_gu)) + '</strong><div class="field-hint">' + esc(pickBi(tr.designation_en, tr.designation_gu)) + ' • ' + esc(tr.appointment_nature || 'Regular') + '</div></div>' +
          '<span class="badge badge-teal">' + esc(led.period.label) + ' (' + esc(led.period.rangeText) + ')</span>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'રજા પ્રકાર' : 'Leave Type') + '</th>' +
          '<th class="text-center">' + (isGu ? 'સમયગાળો' : 'Scope') + '</th>' +
          '<th class="text-center">' + (isGu ? 'શરૂઆત' : 'Opening') + '</th>' +
          '<th class="text-center">' + (isGu ? 'જમા' : 'Credit') + '</th>' +
          '<th class="text-center">' + (isGu ? 'લીધેલ' : 'Used') + '</th>' +
          '<th class="text-center">' + (isGu ? 'બાકી' : 'Avail.') + '</th>' +
        '</tr></thead><tbody>' + summaryRows + '</tbody></table></div>' +
        (led.note ? ('<div class="field-hint">📝 ' + esc(led.note) + '</div>') : '') +
        '<div><strong style="font-size:12.5px;color:var(--navy-800);display:block;margin-bottom:6px;">' + (isGu ? 'તાજેતરના વ્યવહારો (' + tx.length + ')' : 'Recent Ledger History (' + tx.length + ')') + '</strong>' + txHtml + '</div>' +
      '</div>';

    const foot =
      '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'બંધ કરો' : 'Close') + '</button>' +
      '<button type="button" id="btn-ll-passbook-pdf" class="btn btn-primary btn-sm">📄 ' + (isGu ? 'શિક્ષક રજા ખાતું PDF' : 'Teacher Passbook PDF') + '</button>';

    global.SS_UI.openModal(isGu ? '📘 શિક્ષક રજા પાસબુક (Leave Passbook)' : '📘 Teacher Leave Passbook', body, foot);

    document.getElementById('btn-ll-passbook-pdf').addEventListener('click', function () {
      exportTeacherPassbookPdf(st, staffId, isGu);
    });
  }

  /* ---------- EXPORT 1: SCHOOL-WIDE LEAVE ACCOUNT PDF (A4 LANDSCAPE, ZERO APP CREDITS) ---------- */
  async function exportLeaveLedgerPdf(st, isGu) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
      global.SS_UI.showToast(isGu ? 'PDF એન્જિન ઉપલબ્ધ નથી.' : 'PDF engine unavailable.', 'error');
      return;
    }
    const { esc, pickBi } = global.SS_I18N;
    const school = st.school || {};
    const cfg = getLedgerConfig(st);
    const period = getActivePeriod(st);
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const logoUrl = (school.logo_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school.principal_sign_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    const cycleLbl = cfg.cycle === 'JUN_MAY' ? (isGu ? 'જૂન–મે' : 'June–May') : (isGu ? 'જાન્યુ–ડિસે' : 'Jan–Dec');
    const title = isGu
      ? ('શિક્ષકવાર રજા ખાતું અને બેલેન્સ પત્રક (' + cycleLbl + ' ' + period.label + ')')
      : ('STAFF LEAVE ACCOUNT & BALANCE REGISTER (' + cycleLbl + ' ' + period.label + ')');

    const cell = function (inner, cls, sty) {
      return '<div class="pdf-cell ' + (cls || '') + '" style="' + (sty || '') + '">' + inner + '</div>';
    };
    const balTd = function (b) {
      return '<td>' + cell(
        '<strong style="font-size:10px;color:' + (b.balance < 0 ? '#B91C1C' : '#1E3A5F') + ';">' + b.balance + '</strong>' +
        '<div style="font-size:7.6px;color:#475569;">' + b.opening + (b.credits ? ((b.credits > 0 ? '+' : '') + b.credits) : '') + '−' + b.used + '</div>',
        '', 'line-height:1.2;'
      ) + '</td>';
    };

    const perPage = 13;
    const chunks = [];
    for (let i = 0; i < Math.max(1, staff.length); i += perPage) chunks.push(staff.slice(i, i + perPage));

    const pages = chunks.map(function (chunk, pIdx) {
      const rows = chunk.length ? chunk.map(function (tr, idx) {
        const led = computeStaffLedger(st, tr.id, period.key);
        const b = led.balances;
        const ev = led.events;
        const evTxt = [
          ev.OD.period ? ('OD:' + ev.OD.period) : '',
          ev.ML.period ? ('ML:' + ev.ML.period) : '',
          ev.MAT.all ? ('MAT:' + ev.MAT.all) : '',
          ev.PAT.all ? ('PAT:' + ev.PAT.all) : '',
          ev.LWP.period ? ('LWP:' + ev.LWP.period) : '',
          ev.SPL.period ? ('SPL:' + ev.SPL.period) : ''
        ].filter(Boolean).join(', ') || '—';

        return '<tr>' +
          '<td>' + cell(String(pIdx * perPage + idx + 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell('<strong>' + esc(pickBi(tr.name_en, tr.name_gu)) + '</strong><div style="font-size:7.8px;color:#475569;">' + esc(tr.appointment_nature || 'Regular') + (led.asOn ? (' • As on ' + fmtDate(led.asOn)) : '') + '</div>', 'pdf-cell-left', 'font-size:8.8px;') + '</td>' +
          balTd(b.CL) + balTd(b.RH) + balTd(b.HPL) + balTd(b.EL) + balTd(b.CCL) + balTd(b.CO) +
          '<td>' + cell(esc(evTxt), 'pdf-cell-left', 'font-size:8px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="9">' + cell('—') + '</td></tr>';

      return {
        label: title + ' (' + (pIdx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:6px;margin-bottom:8px;">' +
              (logoUrl ? '<img src="' + logoUrl + '" style="width:42px;height:42px;object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
              '<div style="flex:1;text-align:center;">' +
                '<div style="font-size:14.5px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
                (addr ? '<div style="font-size:9px;color:#475569;">' + esc(addr) + '</div>' : '') +
                '<div style="font-size:9px;font-weight:600;color:#334155;">UDISE: ' + esc(school.udise_code || '—') + ' &bull; ' + esc(period.rangeText) + (cfg.commuted_2x_hpl ? ' &bull; ML = 2× HPL' : '') + '</div>' +
                '<div style="margin-top:4px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(title) + '</div>' +
              '</div>' +
            '</div>' +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:4%;">' + cell('#', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:24%;">' + cell(isGu ? 'શિક્ષકનું નામ / કેડર' : 'Staff Name / Cadre', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell('CL<div style="font-size:7px;">Op+Cr−U</div>', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell('RH<div style="font-size:7px;">Op+Cr−U</div>', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:10%;">' + cell('HPL<div style="font-size:7px;">Op+Cr−U</div>', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell('EL<div style="font-size:7px;">Op+Cr−U</div>', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell('CCL<div style="font-size:7px;">Op+Cr−U</div>', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'વળતર (CO)<div style="font-size:7px;">Op+Cr−U</div>' : 'CO<div style="font-size:7px;">Op+Cr−U</div>', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:17%;">' + cell(isGu ? 'અન્ય રજા નોંધ' : 'Event Leaves Taken', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table>' +
          '</div>' +
          '<div style="display:flex;align-items:flex-end;justify-content:space-between;padding-top:8px;border-top:1px dashed #94A3B8;margin-top:8px;">' +
            '<div style="font-size:8.8px;color:#64748B;font-weight:600;">' + (isGu ? 'નોંધ: ઉપર ઉપલબ્ધ બેલેન્સ અને નીચે (શરૂઆત + જમા − લીધેલ) દર્શાવેલ છે. | પેજ ' : 'Note: Top = Available Balance; Bottom = Opening + Credit − Used. | Page ') + (pIdx + 1) + '/' + chunks.length + '</div>' +
            '<div style="text-align:center;min-width:170px;">' +
              '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') + '</div>' +
              '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.8px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી સહી') : (school.principal_desig_en || 'Principal Sign')) + '</div>' +
            '</div>' +
          '</div>' +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Staff_Leave_Account_' + period.key) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- EXPORT 2: INDIVIDUAL TEACHER LEAVE PASSBOOK PDF (A4 PORTRAIT, ZERO APP CREDITS) ---------- */
  async function exportTeacherPassbookPdf(st, staffId, isGu) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) return;
    const { esc, pickBi } = global.SS_I18N;
    const school = st.school || {};
    const tr = (st.staff || []).find(function (x) { return x.id === staffId; });
    if (!tr) return;
    const led = computeStaffLedger(st, staffId);
    const cfg = getLedgerConfig(st);
    const logoUrl = (school.logo_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school.principal_sign_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const tName = pickBi(tr.name_en, tr.name_gu);
    const title = isGu ? 'વ્યક્તિગત શિક્ષક રજા ખાતું પત્રક (Leave Passbook)' : 'INDIVIDUAL STAFF LEAVE ACCOUNT STATEMENT';

    const cell = function (inner, cls, sty) {
      return '<div class="pdf-cell ' + (cls || '') + '" style="' + (sty || '') + '">' + inner + '</div>';
    };

    const balRows = BALANCE_CODES.map(function (code) {
      const m = getTypeMeta(code);
      const b = led.balances[code];
      const scope = ANNUAL_CODES.includes(code) ? led.period.rangeText : (led.asOn ? ((isGu ? 'તા. ' : 'From ') + fmtDate(led.asOn)) : (isGu ? 'કુલ' : 'Running'));
      return '<tr>' +
        '<td>' + cell('<strong>' + code + '</strong> — ' + esc(isGu ? m.gu : m.en), 'pdf-cell-left', 'font-size:9.2px;') + '</td>' +
        '<td>' + cell(esc(scope), '', 'font-size:8.4px;color:#475569;') + '</td>' +
        '<td>' + cell(String(b.opening), '', 'font-size:9.5px;') + '</td>' +
        '<td>' + cell((b.credits >= 0 ? '+' : '') + b.credits, '', 'font-size:9.5px;color:#15803D;') + '</td>' +
        '<td>' + cell(String(b.used) + (code === 'HPL' && b.commutedDeduct > 0 ? ' (ML×2)' : ''), '', 'font-size:9.5px;color:#B91C1C;') + '</td>' +
        '<td>' + cell('<strong style="color:' + (b.balance < 0 ? '#B91C1C' : '#1E3A5F') + ';">' + b.balance + '</strong>', '', 'font-size:10px;') + '</td>' +
      '</tr>';
    }).join('');

    const tx = [];
    (cfg.credits || []).forEach(function (c) {
      if (c.staff_id === staffId) tx.push({ date: c.credit_date || '', type: c.leave_type, days: (c.days >= 0 ? '+' : '') + c.days, note: c.remark || '' });
    });
    (st.staff_comp_offs || []).forEach(function (co) {
      if (co.staff_id === staffId) tx.push({ date: co.work_date || '', type: 'CO', days: '+' + co.days_earned, note: co.reason || '' });
    });
    (st.staff_leaves || []).forEach(function (lv) {
      if (lv.staff_id === staffId && lv.status !== 'REJECTED') {
        tx.push({ date: lv.from_date || '', type: lv.leave_type, days: '−' + lv.days_count, note: (lv.from_date !== lv.to_date ? (fmtDate(lv.from_date) + ' – ' + fmtDate(lv.to_date) + ' | ') : '') + (lv.reason || '') });
      }
    });
    tx.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });

    const txRows = tx.slice(0, 22).map(function (r, idx) {
      return '<tr>' +
        '<td>' + cell(String(idx + 1), '', 'font-size:8.5px;') + '</td>' +
        '<td>' + cell(esc(fmtDate(r.date)), '', 'font-size:8.5px;') + '</td>' +
        '<td>' + cell('<strong>' + esc(r.type) + '</strong>', '', 'font-size:8.5px;') + '</td>' +
        '<td>' + cell('<strong>' + esc(r.days) + '</strong>', '', 'font-size:8.8px;') + '</td>' +
        '<td>' + cell(esc(r.note), 'pdf-cell-left', 'font-size:8.5px;') + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="5">' + cell('—') + '</td></tr>';

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 20px;">' +
      '<div>' +
        '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:8px;margin-bottom:10px;">' +
          (logoUrl ? '<img src="' + logoUrl + '" style="width:44px;height:44px;object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
          '<div style="flex:1;text-align:center;">' +
            '<div style="font-size:15px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
            '<div style="font-size:9.5px;color:#475569;">UDISE: ' + esc(school.udise_code || '—') + ' &bull; ' + esc(led.period.label) + ' (' + esc(led.period.rangeText) + ')</div>' +
            '<div style="margin-top:5px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(title) + '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px 10px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;margin-bottom:10px;font-size:9.5px;">' +
          '<div><strong>' + (isGu ? 'શિક્ષકનું નામ:' : 'Staff Name:') + '</strong> ' + esc(tName) + '</div>' +
          '<div><strong>' + (isGu ? 'હોદ્દો / નિમણૂક:' : 'Designation / Cadre:') + '</strong> ' + esc(pickBi(tr.designation_en, tr.designation_gu)) + ' (' + esc(tr.appointment_nature || 'Regular') + ')</div>' +
          '<div><strong>HRPN / CTS:</strong> ' + esc(tr.hrpn_no || tr.cts_teacher_code || '—') + '</div>' +
          '<div><strong>' + (isGu ? 'અમલ તારીખ:' : 'As-on Date:') + '</strong> ' + esc(led.asOn ? fmtDate(led.asOn) : '—') + '</div>' +
        '</div>' +
        '<table class="pdf-table" style="margin-bottom:12px;"><thead><tr style="background:#EEF4FA;">' +
          '<th style="width:32%;">' + cell(isGu ? 'રજાનો પ્રકાર' : 'Leave Type', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:24%;">' + cell(isGu ? 'સમયગાળો' : 'Period / Scope', '', 'font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:11%;">' + cell(isGu ? 'શરૂઆત' : 'Opening', '', 'font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:11%;">' + cell(isGu ? 'જમા' : 'Credit', '', 'font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:11%;">' + cell(isGu ? 'લીધેલ' : 'Used', '', 'font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:11%;">' + cell(isGu ? 'બાકી' : 'Balance', '', 'font-size:9px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + balRows + '</tbody></table>' +
        '<div style="font-size:10px;font-weight:700;color:#1E3A5F;margin-bottom:5px;">' + (isGu ? 'રજા જમા અને વપરાશ વિગત (તાજેતરની નોંધ)' : 'Credit & Leave History (Recent Entries)') + '</div>' +
        '<table class="pdf-table"><thead><tr style="background:#F1F5F9;">' +
          '<th style="width:6%;">' + cell('#', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:16%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:12%;">' + cell(isGu ? 'પ્રકાર' : 'Type', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:12%;">' + cell(isGu ? 'દિવસ' : 'Days', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:54%;">' + cell(isGu ? 'વિગત / કારણ' : 'Particulars', 'pdf-cell-left', 'font-size:8.5px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + txRows + '</tbody></table>' +
      '</div>' +
      '<div style="display:flex;align-items:flex-end;justify-content:space-between;padding-top:14px;margin-top:12px;">' +
        '<div style="text-align:center;min-width:150px;"><div style="height:28px;"></div><div style="border-top:1px solid #334155;padding-top:3px;font-size:9.5px;font-weight:700;color:#1E3A5F;">' + (isGu ? 'શિક્ષકની સહી' : 'Staff Signature') + '</div></div>' +
        '<div style="text-align:center;min-width:170px;">' +
          '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') + '</div>' +
          '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.5px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી સહી') : (school.principal_desig_en || 'Principal Signature')) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: tName, html: html }], global.SS_PDF.cleanFilename('Leave_Passbook_' + tName + '_' + led.period.key) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- BIND ALL LEAVE LEDGER UI EVENTS ---------- */
  function bindLedgerEvents(container, st, isGu, rerender, onStaffFilterChange) {
    // Timeline toggle (Jan-Dec vs June-May)
    container.querySelectorAll('[data-ll-cycle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const nextCycle = btn.getAttribute('data-ll-cycle') === 'JUN_MAY' ? 'JUN_MAY' : 'JAN_DEC';
        const cur = getLedgerConfig(global.SS_STORE.getState());
        if (cur.cycle === nextCycle) return;
        const next = cloneConfig(cur);
        next.cycle = nextCycle;
        selectedPeriodKey = getPeriodForDate(todayIso(), nextCycle).key;
        saveLedgerConfig(global.SS_STORE.getState(), next);
        global.SS_UI.showToast(
          nextCycle === 'JUN_MAY'
            ? (isGu ? 'રજા વર્ષ સમયગાળો: જૂન – મે (June–May) સેટ થયો!' : 'Leave cycle switched to June – May!')
            : (isGu ? 'રજા વર્ષ સમયગાળો: જાન્યુઆરી – ડિસેમ્બર (Jan–Dec) સેટ થયો!' : 'Leave cycle switched to Jan – Dec!'),
          'success'
        );
        rerender();
      });
    });

    // Period dropdown
    const perSel = document.getElementById('ll-period-sel');
    if (perSel) {
      perSel.addEventListener('change', function () {
        selectedPeriodKey = perSel.value;
        rerender();
      });
    }

    // Commuted ML = 2x HPL toggle
    const chk2x = document.getElementById('ll-chk-2x-hpl');
    if (chk2x) {
      chk2x.addEventListener('change', function () {
        const next = cloneConfig(getLedgerConfig(global.SS_STORE.getState()));
        next.commuted_2x_hpl = chk2x.checked;
        saveLedgerConfig(global.SS_STORE.getState(), next);
        global.SS_UI.showToast(
          chk2x.checked
            ? (isGu ? 'મેડિકલ (ML) = 2× HPL કપાત ચાલુ!' : 'ML = 2× HPL deduction enabled!')
            : (isGu ? 'મેડિકલ (ML) અલગ ગણતરી મોડ ચાલુ.' : 'ML tracked separately from HPL.'),
          'info'
        );
        rerender();
      });
    }

    // Staff filter
    const stfFlt = document.getElementById('ll-staff-flt');
    if (stfFlt) {
      stfFlt.addEventListener('change', function () {
        if (typeof onStaffFilterChange === 'function') onStaffFilterChange(stfFlt.value);
        rerender();
      });
    }

    // Credit type filter
    const crFlt = document.getElementById('ll-cr-type-flt');
    if (crFlt) {
      crFlt.addEventListener('change', function () {
        creditTypeFilter = crFlt.value;
        rerender();
      });
    }

    // Top action buttons
    const btnBulkOp = document.getElementById('btn-ll-bulk-op');
    if (btnBulkOp) btnBulkOp.addEventListener('click', function () { openBulkOpeningModal(global.SS_STORE.getState(), isGu, rerender); });

    ['btn-ll-add-cr', 'btn-ll-add-cr-2'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', function () { openCreditModal(global.SS_STORE.getState(), '', '', isGu, rerender); });
    });

    const btnBulkCr = document.getElementById('btn-ll-bulk-cr');
    if (btnBulkCr) btnBulkCr.addEventListener('click', function () { openBulkCreditModal(global.SS_STORE.getState(), isGu, rerender); });

    const btnPdf = document.getElementById('btn-ll-pdf');
    if (btnPdf) btnPdf.addEventListener('click', function () { exportLeaveLedgerPdf(global.SS_STORE.getState(), isGu); });

    // Per-row actions
    container.querySelectorAll('[data-ll-open-op]').forEach(function (b) {
      b.addEventListener('click', function () {
        openOpeningModal(global.SS_STORE.getState(), b.getAttribute('data-ll-open-op'), isGu, rerender);
      });
    });
    container.querySelectorAll('[data-ll-add-cr]').forEach(function (b) {
      b.addEventListener('click', function () {
        openCreditModal(global.SS_STORE.getState(), b.getAttribute('data-ll-add-cr'), '', isGu, rerender);
      });
    });
    container.querySelectorAll('[data-ll-passbook]').forEach(function (b) {
      b.addEventListener('click', function () {
        openPassbookModal(global.SS_STORE.getState(), b.getAttribute('data-ll-passbook'), isGu);
      });
    });
    container.querySelectorAll('[data-ll-edit-cr]').forEach(function (b) {
      b.addEventListener('click', function () {
        openCreditModal(global.SS_STORE.getState(), '', b.getAttribute('data-ll-edit-cr'), isGu, rerender);
      });
    });
    container.querySelectorAll('[data-ll-del-cr]').forEach(function (b) {
      b.addEventListener('click', function () {
        const cid = b.getAttribute('data-ll-del-cr');
        global.SS_UI.openConfirm(
          isGu ? 'રજા જમા નોંધ દૂર કરવી છે?' : 'Delete Credit Entry?',
          isGu ? 'આ રજા જમા / સુધારા નોંધ કાયમ માટે દૂર થશે.' : 'Remove this leave credit / adjustment entry?',
          function () {
            const next = cloneConfig(getLedgerConfig(global.SS_STORE.getState()));
            next.credits = (next.credits || []).filter(function (c) { return c.id !== cid; });
            saveLedgerConfig(global.SS_STORE.getState(), next);
            global.SS_UI.showToast(isGu ? 'જમા નોંધ દૂર થઈ.' : 'Credit entry deleted.', 'info');
            rerender();
          }
        );
      });
    });
  }

  global.SS_LEAVE_LEDGER = {
    LEAVE_TYPES: LEAVE_TYPES,
    BALANCE_CODES: BALANCE_CODES,
    getLedgerConfig: getLedgerConfig,
    getActivePeriod: getActivePeriod,
    getPeriodForDate: getPeriodForDate,
    computeStaffLedger: computeStaffLedger,
    getClSummary: getClSummary,
    getCompOffSummary: getCompOffSummary,
    getTimelineBadgeText: getTimelineBadgeText,
    renderProfileSummaryStrip: renderProfileSummaryStrip,
    renderModalBalanceBanner: renderModalBalanceBanner,
    renderLedgerHtml: renderLedgerHtml,
    bindLedgerEvents: bindLedgerEvents,
    openOpeningModal: openOpeningModal,
    openCreditModal: openCreditModal,
    openBulkCreditModal: openBulkCreditModal,
    exportLeaveLedgerPdf: exportLeaveLedgerPdf
  };
})(window);
