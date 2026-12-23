// Phase 8 v1.2.0
/* ==========================================================================
   MODULE 10: PRINCIPAL DESK (#17 — આચાર્ય વિભાગ)
   5 Sub-Tabs:
     1. Executive Brief (Cross-module live pulse + Inspection Brief PDF + 8 Self-Tests)
     2. Inward / Outward Circulars (Letters register + PDF + Excel)
     3. Meetings & Resolutions (Staff / SMC / PTA minutes + Official Resolution PDF)
     4. Daily Logbook & Inspections (DEO/TPEO/CRC visits, observations, tasks)
     5. Quick Notice Drafts (School-profile-filled Gujarati/English copy-paste drafts)
   ========================================================================== */
(function (global) {
  'use strict';

  let activeTab = 'brief'; // brief | circulars | meetings | logs | drafts
  let dirFilter = 'ALL'; // ALL | INWARD | OUTWARD
  let logFilter = 'ALL'; // ALL | DAILY | INSPECTION | OBSERVATION | TASK
  let lastOpsDiag = null;
  let hostEl = null;

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  function render(container) {
    hostEl = container;
    const st = global.SS_STORE.getState();
    if (!st) return;

    const calc = global.SS_OPS_CALC;
    const snap = calc.computePrincipalSnapshot(st, calc.todayIso());
    const gu = isGu();

    const tabs = [
      { id: 'brief',     icon: '📊', label: gu ? 'શાળા સારાંશ' : 'Executive Brief' },
      { id: 'circulars', icon: '📨', label: gu ? 'આવક–જાવક પત્રો' : 'Circulars', count: snap.pendingInward.length + snap.pendingOutward.length },
      { id: 'meetings',  icon: '🤝', label: gu ? 'સભા & ઠરાવ' : 'Meetings', count: snap.meetings.length },
      { id: 'logs',      icon: '📔', label: gu ? 'લોગબુક & નિરીક્ષણ' : 'Logbook & Visits', count: snap.openLogs.length },
      { id: 'drafts',    icon: '📝', label: gu ? 'ઝડપી સૂચના ડ્રાફ્ટ' : 'Notice Drafts' }
    ];

    let body = '';
    if (activeTab === 'brief') body = buildBriefHtml(st, snap, gu);
    else if (activeTab === 'circulars') body = buildCircularsHtml(st, gu);
    else if (activeTab === 'meetings') body = buildMeetingsHtml(st, gu);
    else if (activeTab === 'logs') body = buildLogsHtml(st, gu);
    else body = buildDraftsHtml(st, gu);

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="hero-banner">' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>🎖️</span><span>' + (gu ? 'આચાર્ય વિભાગ અને વહીવટી ડેસ્ક' : 'Principal Administrative Desk') + '</span></h2>' +
                '<p class="hero-banner-sub">' + (gu ? 'સમગ્ર શાળાની એક-નજરે સ્થિતિ, આવક–જાવક પત્રવ્યવહાર, SMC/સ્ટાફ ઠરાવો અને નિરીક્ષણ લોગબુક.' : 'One-glance school pulse, inward/outward letters, SMC/staff resolutions & inspection logbook.') + '</p>' +
              '</div>' +
              '<button type="button" class="btn btn-white-hero" data-prn-act="pdf-brief">📄 ' + (gu ? 'નિરીક્ષણ બ્રીફ PDF' : 'Inspection Brief PDF') + '</button>' +
            '</div>' +
            '<div class="hero-pills-row">' +
              '<button type="button" class="hero-chip" data-prn-act="open-circ" style="cursor:pointer;">📨 ' + (gu ? 'પત્ર નોંધો' : 'Add Letter') + '</button>' +
              '<button type="button" class="hero-chip" data-prn-act="open-meet" style="cursor:pointer;">🤝 ' + (gu ? 'સભા / ઠરાવ' : 'New Meeting') + '</button>' +
              '<button type="button" class="hero-chip" data-prn-act="open-log" style="cursor:pointer;">📔 ' + (gu ? 'લોગ / મુલાકાત' : 'Log Entry') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card accent-navy" data-nav="attendance">' +
            '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'આજની વિદ્યાર્થી હાજરી' : "Today's Students") + '</span><span class="kpi-emoji-badge kpi-bg-navy">✅</span></div>' +
            '<div class="kpi-value fin-num">' + (snap.schoolAtt.pct !== null ? (snap.schoolAtt.pct + '%') : '—') + '</div>' +
            '<div class="kpi-sub">' + snap.schoolAtt.P + ' / ' + snap.schoolAtt.marked + ' • GR: ' + snap.activeTotal + '</div>' +
          '</button>' +
          '<button type="button" class="kpi-card accent-teal" data-nav="attendance">' +
            '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'સ્ટાફ હાજર આજે' : 'Staff Present') + '</span><span class="kpi-emoji-badge kpi-bg-teal">👨‍🏫</span></div>' +
            '<div class="kpi-value fin-num">' + snap.staffPresent + ' / ' + snap.staffCount + '</div>' +
            '<div class="kpi-sub">' + (gu ? 'રજા પર: ' : 'Leave: ') + snap.staffOnLeave + '</div>' +
          '</button>' +
          '<button type="button" class="kpi-card accent-blue" data-prn-act="tab" data-val="circulars">' +
            '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'બાકી પત્રવ્યવહાર' : 'Pending Letters') + '</span><span class="kpi-emoji-badge kpi-bg-blue">📨</span></div>' +
            '<div class="kpi-value fin-num">' + (snap.pendingInward.length + snap.pendingOutward.length) + '</div>' +
            '<div class="kpi-sub">' + (gu ? 'આવક: ' : 'In: ') + snap.pendingInward.length + ' • ' + (gu ? 'જાવક: ' : 'Out: ') + snap.pendingOutward.length + '</div>' +
          '</button>' +
          '<button type="button" class="kpi-card accent-amber" data-nav="finance">' +
            '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'કુલ શાળા ભંડોળ' : 'School Balance') + '</span><span class="kpi-emoji-badge kpi-bg-amber">💰</span></div>' +
            '<div class="kpi-value fin-num" style="font-size:20px;">' + esc((snap.finClosing !== null && global.SS_FIN_CALC) ? global.SS_FIN_CALC.fmtRs(snap.finClosing) : '—') + '</div>' +
            '<div class="kpi-sub">' + (gu ? 'બાકી બિલ: ' : 'Pending Bills: ') + snap.finPendingBills + '</div>' +
          '</button>' +
        '</div>' +

        '<div class="subtab-bar">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn' + (activeTab === tb.id ? ' active' : '') + '" data-prn-act="tab" data-val="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
              (tb.count !== undefined ? ('<span class="subtab-count">' + tb.count + '</span>') : '') +
            '</button>';
          }).join('') +
        '</div>' +

        body +
      '</div>';

    bindEvents(container);
  }

  /* ---------- SUB-TAB 1: EXECUTIVE BRIEF & SELF-TESTS ---------- */
  function buildBriefHtml(st, snap, gu) {
    const classRows = snap.schoolAtt.byClass.map(function (c) {
      const nm = global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(c.cls, gu) : ('Std ' + c.cls.standard);
      return '<tr><td><strong>' + esc(nm) + '</strong></td><td class="text-center fin-num">' + c.active + '</td><td class="text-center fin-num" style="color:var(--success-700);font-weight:700;">' + (c.marked ? c.P : '—') + '</td><td class="text-center fin-num" style="color:var(--danger-700);font-weight:700;">' + (c.marked ? c.A : '—') + '</td><td class="text-center fin-num" style="font-weight:700;">' + (c.pct !== null ? (c.pct + '%') : (gu ? 'બાકી' : 'Pending')) + '</td></tr>';
    }).join('');

    const diagHtml = lastOpsDiag ? (
      '<div class="stack-sm">' +
        '<div class="tt-banner ' + (lastOpsDiag.allPassed ? 'tt-banner-ok' : 'tt-banner-err') + '">' +
          '<span>' + (lastOpsDiag.allPassed ? '✅ ' : '❌ ') + (gu ? ('ફેઝ 8: ' + lastOpsDiag.passedCount + ' / ' + lastOpsDiag.totalCount + ' ટેસ્ટ પાસ!') : ('Phase 8: ' + lastOpsDiag.passedCount + ' / ' + lastOpsDiag.totalCount + ' Self-Tests Passed!')) + '</span>' +
          '<span class="badge badge-navy">RAM-Isolated</span>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>' + (gu ? 'ટેસ્ટ' : 'Test') + '</th><th>' + (gu ? 'વિગત' : 'Detail') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th></tr></thead><tbody>' +
          lastOpsDiag.results.map(function (r, idx) {
            return '<tr><td>' + (idx + 1) + '</td><td><strong>' + esc(gu ? r.nameGu : r.nameEn) + '</strong></td><td class="fin-num" style="font-size:12px;">' + esc(r.detail) + '</td><td><span class="badge ' + (r.pass ? 'badge-success' : 'badge-danger') + '">' + (r.pass ? 'PASS' : 'FAIL') + '</span></td></tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>'
    ) : '<div class="empty-inline-box"><div style="font-size:24px;">🧪</div><strong>' + (gu ? 'ફેઝ 8 ના 8 સ્વચાલિત ટેસ્ટ ચલાવો' : 'Run Phase 8 Automated Diagnostics') + '</strong><span class="field-hint">' + (gu ? 'હાજરી, રજા, રોલ નંબર, ગુણપત્રક સિંક અને આચાર્ય સારાંશ ચકાસો (તમારો અસલ ડેટા બદલાતો નથી).' : 'Verifies attendance, holidays, roll numbers, marksheet bridge & principal rollup in isolated RAM.') + '</span></div>';

    return (
      '<div class="stack-lg">' +
        '<div class="grid-2">' +
          '<div class="card">' +
            '<div class="card-head"><div><h3 class="card-title"><span>📋</span><span>' + (gu ? 'આજની ધોરણવાર હાજરી' : "Today's Class Attendance") + '</span></h3></div>' +
            '<button type="button" class="btn btn-soft btn-sm" data-nav="attendance">' + (gu ? 'હાજરી ખોલો' : 'Open') + '</button></div>' +
            '<div class="card-pad">' +
              (classRows
                ? ('<div class="table-wrap"><table class="data-table" style="min-width:340px;"><thead><tr><th>' + (gu ? 'ધોરણ' : 'Class') + '</th><th class="text-center">' + (gu ? 'કુલ' : 'Tot') + '</th><th class="text-center">P</th><th class="text-center">A</th><th class="text-center">%</th></tr></thead><tbody>' + classRows + '</tbody></table></div>')
                : '<div class="empty-inline-box"><strong>' + (gu ? 'હજુ ધોરણ ઉમેરેલ નથી' : 'No classes added') + '</strong></div>') +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head"><div><h3 class="card-title"><span>📌</span><span>' + (gu ? 'વહીવટી સારાંશ અને નિકાસ' : 'Administrative Actions & Export') + '</span></h3></div></div>' +
            '<div class="card-pad stack-md">' +
              '<div class="sub-box" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:13px;">' +
                '<span>📨 ' + (gu ? 'કુલ પત્રો: ' : 'Total Letters: ') + '<strong>' + snap.totalCirculars + '</strong></span>' +
                '<span>🤝 ' + (gu ? 'સભાઓ: ' : 'Meetings: ') + '<strong>' + snap.meetings.length + '</strong></span>' +
                '<span>☑️ ' + (gu ? 'બાકી વર્ગ કાર્યો: ' : 'Open Class Tasks: ') + '<strong>' + snap.openClassTasks.length + '</strong></span>' +
              '</div>' +
              '<div class="quick-actions-wrap">' +
                '<button type="button" class="qa-btn qa-btn-navy" data-prn-act="pdf-brief">📄 ' + (gu ? 'નિરીક્ષણ બ્રીફ PDF' : 'Inspection Brief PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-teal" data-prn-act="xl-all">📊 ' + (gu ? 'સંપૂર્ણ Excel વર્કબુક' : 'Principal Excel (.xlsx)') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-prn-act="pdf-circ">📨 ' + (gu ? 'આવક-જાવક PDF' : 'Circular Register PDF') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>🧪</span><span>' + (gu ? 'ફેઝ 8 સ્વચાલિત ચોકસાઈ ટેસ્ટ (Diagnostics)' : 'Phase 8 Automated Diagnostics') + '</span></h3></div>' +
          '<button type="button" class="btn btn-teal btn-sm" data-prn-act="run-diag">▶ ' + (gu ? '8 ઓટો-ટેસ્ટ ચલાવો' : 'Run 8 Self-Tests') + '</button></div>' +
          '<div class="card-pad">' + diagHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 2: INWARD / OUTWARD CIRCULARS ---------- */
  function buildCircularsHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const list = (st.prn_circulars || []).filter(function (c) {
      return dirFilter === 'ALL' || c.direction === dirFilter;
    }).sort(function (a, b) { return String(b.letter_date || '').localeCompare(String(a.letter_date || '')); });

    const rows = list.map(function (c) {
      const stCls = c.status === 'FILED' ? 'badge-success' : c.status === 'REPLIED' ? 'badge-teal' : 'badge-warn';
      return '<tr>' +
        '<td><span class="badge ' + (c.direction === 'INWARD' ? 'badge-navy' : 'badge-teal') + '">' + (c.direction === 'INWARD' ? (gu ? 'આવક' : 'IN') : (gu ? 'જાવક' : 'OUT')) + '</span></td>' +
        '<td><strong>' + esc(c.ref_no || '—') + '</strong><div class="field-hint">' + esc(calc.fmtDate(c.letter_date)) + '</div></td>' +
        '<td><strong>' + esc(c.subject) + '</strong><div class="field-hint">' + esc(c.party_office || '') + (c.due_date ? (' • ⏰ ' + esc(calc.fmtDate(c.due_date))) : '') + '</div></td>' +
        '<td><span class="badge ' + stCls + '">' + esc(c.status) + '</span></td>' +
        '<td><div class="btn-row">' +
          (c.drive_url ? '<a href="' + esc(c.drive_url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔗</a>' : '') +
          '<button type="button" class="btn btn-soft btn-sm" data-prn-act="cycle-circ" data-id="' + esc(c.id) + '">' + (gu ? 'સ્થિતિ' : 'Status') + '</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-circ" data-id="' + esc(c.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📨</span><span>' + (gu ? 'આવક–જાવક પત્રવ્યવહાર રજીસ્ટર' : 'Inward / Outward Letter Register') + '</span></h3></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft btn-sm" data-prn-act="pdf-circ">📄 PDF</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-circ">➕ ' + (gu ? 'નવો પત્ર નોંધો' : 'Add Letter') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row">' +
            ['ALL', 'INWARD', 'OUTWARD'].map(function (d) {
              const lbl = d === 'ALL' ? (gu ? 'બધા' : 'All') : d === 'INWARD' ? (gu ? 'આવક' : 'Inward') : (gu ? 'જાવક' : 'Outward');
              return '<button type="button" class="filter-chip' + (dirFilter === d ? ' active' : '') + '" data-prn-act="filter-dir" data-val="' + d + '">' + lbl + '</button>';
            }).join('') +
          '</div>' +
          (list.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'પ્રકાર' : 'Dir') + '</th><th>' + (gu ? 'પત્ર નં. / તારીખ' : 'Ref / Date') + '</th><th>' + (gu ? 'વિષય / કચેરી' : 'Subject / Office') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">📨</div><strong>' + (gu ? 'કોઈ પત્ર નોંધાયેલ નથી' : 'No letters recorded yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 3: MEETINGS & RESOLUTIONS ---------- */
  function buildMeetingsHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const list = (st.prn_meetings || []).slice().sort(function (a, b) {
      return String(b.meeting_date || '').localeCompare(String(a.meeting_date || ''));
    });

    const cards = list.map(function (m) {
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div><span class="badge badge-navy">' + esc(m.meeting_type) + '</span> ' +
          '<strong>' + esc(m.meeting_no || calc.fmtDate(m.meeting_date)) + '</strong>' +
          '<div class="field-hint">📅 ' + esc(calc.fmtDate(m.meeting_date)) + (m.chairperson ? (' • ' + esc(m.chairperson)) : '') + '</div>' +
          '<div style="font-size:13px;margin-top:4px;white-space:pre-wrap;color:var(--text-body);">' + esc(m.resolutions || m.agenda || '') + '</div></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-prn-act="pdf-meet" data-id="' + esc(m.id) + '">📄 ' + (gu ? 'ઠરાવ PDF' : 'Minutes PDF') + '</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-meet" data-id="' + esc(m.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🤝</span><span>' + (gu ? 'સ્ટાફ, SMC અને PTA સભા & ઠરાવ નોંધવહી' : 'Staff, SMC & PTA Meetings & Resolutions') + '</span></h3></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-meet">➕ ' + (gu ? 'નવી સભા નોંધો' : 'Add Meeting') + '</button>' +
        '</div>' +
        '<div class="card-pad">' +
          (list.length ? ('<div class="stack-sm">' + cards + '</div>') : '<div class="empty-inline-box"><div style="font-size:28px;">🤝</div><strong>' + (gu ? 'કોઈ સભા નોંધાયેલ નથી' : 'No meetings logged yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 4: DAILY LOGBOOK & INSPECTIONS ---------- */
  function buildLogsHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const list = (st.prn_logs || []).filter(function (l) {
      return logFilter === 'ALL' || l.log_type === logFilter;
    }).sort(function (a, b) { return String(b.log_date || '').localeCompare(String(a.log_date || '')); });

    const cards = list.map(function (l) {
      const done = l.status === 'DONE';
      return '<div class="ops-alert-card" style="' + (done ? 'opacity:0.6;' : '') + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div><span class="badge badge-teal">' + esc(l.log_type) + '</span> ' +
          '<strong style="color:var(--navy-800);margin-left:6px;">' + esc(l.title) + '</strong>' +
          '<div class="field-hint">📅 ' + esc(calc.fmtDate(l.log_date)) + (l.officer_or_staff ? (' • 👤 ' + esc(l.officer_or_staff)) : '') + (l.followup_date ? (' • 🔔 ' + esc(calc.fmtDate(l.followup_date))) : '') + '</div>' +
          (l.details ? ('<div style="font-size:13px;color:var(--text-body);margin-top:4px;white-space:pre-wrap;">' + esc(l.details) + '</div>') : '') + '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn ' + (done ? 'btn-outline' : 'btn-teal') + ' btn-sm" data-prn-act="toggle-log" data-id="' + esc(l.id) + '">' + (done ? '↩' : '✓') + '</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-log" data-id="' + esc(l.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📔</span><span>' + (gu ? 'રોજિંદી લોગબુક, DEO/TPEO/CRC મુલાકાત અને નિરીક્ષણ' : 'Daily Logbook & Inspection Visits') + '</span></h3></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-log">➕ ' + (gu ? 'નવી લોગ નોંધ' : 'Add Log Entry') + '</button>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row">' +
            ['ALL', 'DAILY', 'INSPECTION', 'OBSERVATION', 'TASK'].map(function (tp) {
              return '<button type="button" class="filter-chip' + (logFilter === tp ? ' active' : '') + '" data-prn-act="filter-log" data-val="' + tp + '">' + tp + '</button>';
            }).join('') +
          '</div>' +
          (list.length ? ('<div class="stack-sm">' + cards + '</div>') : '<div class="empty-inline-box"><div style="font-size:28px;">📔</div><strong>' + (gu ? 'કોઈ લોગ નોંધાયેલ નથી' : 'No logbook entries yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 5: QUICK NOTICE & WHATSAPP DRAFTS ---------- */
  function buildDraftsHtml(st, gu) {
    const s = st.school || {};
    const calc = global.SS_OPS_CALC;
    const schoolNm = pickBi(s.school_name_en, s.school_name_gu, gu ? 'શાળા' : 'School');
    const udise = s.udise_code || '—';
    const prn = pickBi(s.principal_name_en, s.principal_name_gu, gu ? 'આચાર્યશ્રી' : 'Principal');
    const dt = calc.fmtDate(calc.todayIso());

    const drafts = [
      {
        id: 'staff-meet',
        title: gu ? 'સ્ટાફ સભાની સૂચના (WhatsApp / નોટિસ)' : 'Staff Meeting Notice',
        text: gu
          ? (schoolNm + ' (UDISE: ' + udise + ')\nતારીખ: ' + dt + '\n\nસર્વ શિક્ષક મિત્રોને જણાવવાનું કે આજે બપોરે રિસેસ બાદ/શાળા છૂટ્યે મહત્વપૂર્ણ સ્ટાફ સભાનું આયોજન કરવામાં આવેલ છે. સર્વેએ સમયસર હાજર રહેવા વિનંતી.\n\n— ' + prn)
          : (schoolNm + ' (UDISE: ' + udise + ')\nDate: ' + dt + '\n\nAll teaching staff members are requested to attend a brief staff meeting after school hours today to discuss academics and upcoming activities.\n\n— ' + prn)
      },
      {
        id: 'smc-call',
        title: gu ? 'SMC બેઠક આમંત્રણ સંદેશ' : 'SMC Meeting Invitation',
        text: gu
          ? ('નમસ્તે,\n' + schoolNm + ' (UDISE: ' + udise + ')\nતારીખ: ' + dt + '\n\nઆપશ્રી SMC સભ્યશ્રીને સવિનય જણાવવાનું કે શાળા વિકાસ, હાજરી અને ગ્રાન્ટ વપરાશ અંગે ચર્ચા કરવા આગામી SMC બેઠકમાં સમયસર ઉપસ્થિત રહેવા નમ્ર વિનંતી.\n\n— ' + prn)
          : ('Dear SMC Member,\nYou are cordially invited to attend the upcoming SMC meeting at ' + schoolNm + ' (UDISE: ' + udise + ') to review school progress, attendance, and grant utilization.\n\nRegards,\n' + prn)
      },
      {
        id: 'low-att',
        title: gu ? 'વાલીઓને નિયમિત હાજરી માટે સૂચના' : 'Parent Regular Attendance Appeal',
        text: gu
          ? ('નમસ્તે વાલીશ્રી,\n' + schoolNm + ' તરફથી નમ્ર વિનંતી છે કે આપના બાળકને દરરોજ સમયસર અને નિયમિત શાળાએ મોકલો. સતત ગેરહાજરીથી અભ્યાસ અને પરીક્ષા પરિણામ પર અસર થાય છે. કોઈ સમસ્યા હોય તો શાળાએ રૂબરૂ મળવા વિનંતી.\n\n— ' + prn)
          : ('Dear Parent,\nGreetings from ' + schoolNm + '. Please ensure your child attends school regularly and on time. Continuous absence impacts exam preparation and results. Kindly contact the school for any support.\n\n— ' + prn)
      }
    ];

    return (
      '<div class="stack-md">' +
        drafts.map(function (dr) {
          return '<div class="card"><div class="card-head"><div><h4 class="card-title">📝 ' + esc(dr.title) + '</h4></div>' +
            '<button type="button" class="btn btn-teal btn-sm" data-prn-act="copy-draft" data-id="' + dr.id + '">📋 ' + (gu ? 'કોપી કરો' : 'Copy Text') + '</button></div>' +
            '<div class="card-pad"><pre id="prn-draft-' + dr.id + '" class="ops-copy-box">' + esc(dr.text) + '</pre></div></div>';
        }).join('') +
      '</div>'
    );
  }

  /* ---------- MODALS ---------- */
  function openCircularModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Direction') + '</label><select id="fpc-dir" class="select-control"><option value="INWARD">' + (gu ? 'આવક (Inward)' : 'Inward') + '</option><option value="OUTWARD">' + (gu ? 'જાવક (Outward)' : 'Outward') + '</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પત્ર નં.' : 'Ref No.') + '</label><input type="text" id="fpc-ref" class="input-control" placeholder="IN/2026/01" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Letter Date') + '</label><input type="date" id="fpc-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કચેરી / મોકલનાર*' : 'Office / Party*') + '</label><input type="text" id="fpc-office" class="input-control" placeholder="દા.ત., DEO કચેરી" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જવાબની અંતિમ તારીખ' : 'Due Date (Optional)') + '</label><input type="date" id="fpc-due" class="input-control" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિષય*' : 'Subject*') + '</label><input type="text" id="fpc-subj" class="input-control" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કરેલ કાર્યવાહી' : 'Action Summary') + '</label><input type="text" id="fpc-act" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'Google Drive લિંક (વૈકલ્પિક)' : 'Drive Scan Link') + '</label><input type="url" id="fpc-url" class="input-control" placeholder="https://drive.google.com/..." /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpc-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'પત્ર સેવ કરો' : 'Save Letter') + '</button>';
    global.SS_UI.openModal(gu ? '📨 નવો આવક / જાવક પત્ર' : '📨 Add Inward / Outward Letter', body, foot);

    document.getElementById('fpc-save').addEventListener('click', function () {
      const subj = (document.getElementById('fpc-subj').value || '').trim();
      if (!subj) { global.SS_UI.showToast(gu ? 'વિષય દાખલ કરો.' : 'Enter subject.', 'error'); return; }
      global.SS_STORE.upsertRow('prn_circulars', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        direction: document.getElementById('fpc-dir').value,
        ref_no: (document.getElementById('fpc-ref').value || '').trim(),
        letter_date: document.getElementById('fpc-date').value || calc.todayIso(),
        party_office: (document.getElementById('fpc-office').value || '').trim(),
        subject: subj,
        action_summary: (document.getElementById('fpc-act').value || '').trim(),
        due_date: document.getElementById('fpc-due').value || null,
        status: 'PENDING',
        drive_url: (document.getElementById('fpc-url').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'પત્ર નોંધાયો!' : 'Letter saved!', 'success');
      refresh();
    });
  }

  function openMeetingModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સભા પ્રકાર' : 'Type') + '</label><select id="fpm-type" class="select-control"><option value="STAFF">STAFF</option><option value="SMC">SMC</option><option value="PTA">PTA</option><option value="OTHER">OTHER</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સભા / ઠરાવ નં.' : 'Meeting No.') + '</label><input type="text" id="fpm-no" class="input-control" placeholder="ઠરાવ-01" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fpm-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અધ્યક્ષ' : 'Chairperson') + '</label><input type="text" id="fpm-chair" class="input-control" value="' + esc(pickBi(st.school.principal_name_en, st.school.principal_name_gu, '')) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'હાજર સભ્યો' : 'Attendees') + '</label><input type="text" id="fpm-att" class="input-control" placeholder="' + (gu ? 'નામ અલ્પવિરામથી અલગ લખો' : 'Comma-separated names') + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'એજન્ડા' : 'Agenda') + '</label><textarea id="fpm-ag" rows="2" class="textarea-control"></textarea></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'ચર્ચા અને ઠરાવો*' : 'Resolutions Passed*') + '</label><textarea id="fpm-res" rows="3" class="textarea-control"></textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpm-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'સભા સેવ કરો' : 'Save Meeting') + '</button>';
    global.SS_UI.openModal(gu ? '🤝 નવી સભા અને ઠરાવ નોંધ' : '🤝 Add Meeting & Resolutions', body, foot);

    document.getElementById('fpm-save').addEventListener('click', function () {
      const resTxt = (document.getElementById('fpm-res').value || '').trim();
      const agTxt = (document.getElementById('fpm-ag').value || '').trim();
      if (!resTxt && !agTxt) { global.SS_UI.showToast(gu ? 'એજન્ડા અથવા ઠરાવ દાખલ કરો.' : 'Enter agenda or resolutions.', 'error'); return; }
      global.SS_STORE.upsertRow('prn_meetings', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        meeting_type: document.getElementById('fpm-type').value,
        meeting_date: document.getElementById('fpm-date').value || calc.todayIso(),
        meeting_no: (document.getElementById('fpm-no').value || '').trim(),
        chairperson: (document.getElementById('fpm-chair').value || '').trim(),
        attendees_text: (document.getElementById('fpm-att').value || '').trim(),
        agenda: agTxt,
        resolutions: resTxt,
        status: 'COMPLETED'
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'સભા અને ઠરાવ સેવ થયા!' : 'Meeting saved!', 'success');
      refresh();
    });
  }

  function openLogModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Type') + '</label><select id="fpl-type" class="select-control"><option value="DAILY">DAILY</option><option value="INSPECTION">INSPECTION</option><option value="OBSERVATION">OBSERVATION</option><option value="TASK">TASK</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fpl-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ફોલો-અપ તારીખ' : 'Follow-Up') + '</label><input type="date" id="fpl-due" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અધિકારી / શિક્ષક નામ' : 'Officer / Teacher') + '</label><input type="text" id="fpl-off" class="input-control" placeholder="દા.ત., DEO / CRC / શિક્ષક" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'શીર્ષક*' : 'Title*') + '</label><input type="text" id="fpl-title" class="input-control" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિગત / સૂચનો' : 'Details / Remarks') + '</label><textarea id="fpl-det" rows="3" class="textarea-control"></textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpl-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'લોગ સેવ કરો' : 'Save Log') + '</button>';
    global.SS_UI.openModal(gu ? '📔 આચાર્ય લોગબુક / મુલાકાત નોંધ' : '📔 Add Principal Log Entry', body, foot);

    document.getElementById('fpl-save').addEventListener('click', function () {
      const title = (document.getElementById('fpl-title').value || '').trim();
      if (!title) { global.SS_UI.showToast(gu ? 'શીર્ષક લખો.' : 'Enter title.', 'error'); return; }
      global.SS_STORE.upsertRow('prn_logs', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        log_date: document.getElementById('fpl-date').value || calc.todayIso(),
        log_type: document.getElementById('fpl-type').value,
        officer_or_staff: (document.getElementById('fpl-off').value || '').trim(),
        title: title,
        details: (document.getElementById('fpl-det').value || '').trim(),
        rating: '',
        followup_date: document.getElementById('fpl-due').value || null,
        status: 'OPEN'
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'લોગબુક નોંધાઈ!' : 'Log entry saved!', 'success');
      refresh();
    });
  }

  /* ---------- DELEGATED EVENTS ---------- */
  function bindEvents(container) {
    if (container.dataset.prnBound === '1') return;
    container.dataset.prnBound = '1';

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-prn-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-prn-act');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';
      const st = global.SS_STORE.getState();
      const calc = global.SS_OPS_CALC;
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';

      if (act === 'tab') { activeTab = val; refresh(); }
      else if (act === 'filter-dir') { dirFilter = val; refresh(); }
      else if (act === 'filter-log') { logFilter = val; refresh(); }
      else if (act === 'open-circ') { openCircularModal(); }
      else if (act === 'open-meet') { openMeetingModal(); }
      else if (act === 'open-log') { openLogModal(); }
      else if (act === 'cycle-circ') {
        const c = (st.prn_circulars || []).find(function (x) { return x.id === id; });
        if (c) {
          const next = c.status === 'PENDING' ? 'REPLIED' : c.status === 'REPLIED' ? 'FILED' : 'PENDING';
          global.SS_STORE.upsertRow('prn_circulars', Object.assign({}, c, { status: next }));
          refresh();
        }
      }
      else if (act === 'del-circ') { global.SS_STORE.deleteRow('prn_circulars', id); refresh(); }
      else if (act === 'del-meet') { global.SS_STORE.deleteRow('prn_meetings', id); refresh(); }
      else if (act === 'del-log') { global.SS_STORE.deleteRow('prn_logs', id); refresh(); }
      else if (act === 'toggle-log') {
        const l = (st.prn_logs || []).find(function (x) { return x.id === id; });
        if (l) {
          global.SS_STORE.upsertRow('prn_logs', Object.assign({}, l, { status: l.status === 'DONE' ? 'OPEN' : 'DONE' }));
          refresh();
        }
      }
      else if (act === 'run-diag') {
        lastOpsDiag = calc.runOpsSelfDiagnostics();
        global.SS_UI.showToast(
          lastOpsDiag.allPassed ? (gu ? '✅ ફેઝ 8 ના તમામ 8 ટેસ્ટ પાસ!' : '✅ All 8 Phase 8 Tests Passed!') : (gu ? '⚠️ ટેસ્ટમાં ખામી મળી' : '⚠️ Some tests failed'),
          lastOpsDiag.allPassed ? 'success' : 'error'
        );
        refresh();
      }
      else if (act === 'pdf-brief') {
        const snap = calc.computePrincipalSnapshot(st, calc.todayIso());
        await global.SS_OPS_PDF.exportPrincipalBriefPdf(snap, st.school, lang);
      }
      else if (act === 'pdf-circ') {
        await global.SS_OPS_PDF.exportCircularRegisterPdf(st.prn_circulars || [], dirFilter, st.school, lang);
      }
      else if (act === 'pdf-meet') {
        const m = (st.prn_meetings || []).find(function (x) { return x.id === id; });
        if (m) await global.SS_OPS_PDF.exportMeetingMinutesPdf(m, st.school, lang);
      }
      else if (act === 'xl-all') {
        if (global.SS_EXCEL && global.SS_EXCEL.exportPrincipalWorkbook) {
          global.SS_EXCEL.exportPrincipalWorkbook(st, lang);
        }
      }
      else if (act === 'copy-draft') {
        const pre = document.getElementById('prn-draft-' + id);
        if (pre && navigator.clipboard) {
          try {
            await navigator.clipboard.writeText(pre.textContent);
            global.SS_UI.showToast(gu ? '📋 સૂચના કોપી થઈ ગઈ!' : '📋 Draft copied!', 'success');
          } catch (err) {
            global.SS_UI.showToast(gu ? 'કોપી કરવામાં મુશ્કેલી આવી.' : 'Copy failed.', 'error');
          }
        }
      }
    });
  }

  global.SS_MOD_PRINCIPAL = { render: render };
})(window);
