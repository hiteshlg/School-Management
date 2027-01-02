// Phase 8.5 v1.2.1
/* ==========================================================================
   MODULE 9: CLASS MANAGEMENT (#14 — ક્લાસ મેનેજમેન્ટ)
   6 Sub-Tabs + 1-Tap Daily Attendance Bridge:
     1. Roster & Roll Nos (Class Teacher assign, inline Roll edit, Auto-Assign, PDF/Excel)
     2. Class Timetable (Live weekly timetable view pulled from Staff & Timetable)
     3. Class Performance & Grading (Result Performance + Attendance + Cleanliness,
        Behaviour, Assembly, Notebooks & Student Achievements -> Overall Class Grade)
     4. Homework, Behaviour & Parent Calls (Student-linked logs + Call + PDF)
     5. Class Tasks (Classroom action checklist with priority & Done toggle)
     6. Year-End Promote / Shuffle (Safe batch promotion & division transfer)
   ========================================================================== */
(function (global) {
  'use strict';

  let viewMode = 'hub'; // 'hub' | 'class'
  let activeTab = 'roster'; // roster | timetable | performance | logs | tasks | promote
  let selectedClassId = '';
  let logTypeFilter = 'ALL';
  let promoteSelectedIds = new Set();
  let lastPromoteClassId = '';
  let hostEl = null;

  const HUB_COLORS = [
    '#1E3A5F', '#0F766E', '#2563EB', '#7C3AED',
    '#D97706', '#BE123C', '#0369A1', '#15803D',
    '#4F46E5', '#C2410C'
  ];

  function ensureHubStyles() {
    if (document.getElementById('cm-hub-inline-css')) return;
    const style = document.createElement('style');
    style.id = 'cm-hub-inline-css';
    style.textContent =
      '.cm-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:18px;}' +
      '.cm-hub-tile{appearance:none;background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:18px;padding:24px 16px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;cursor:pointer;transition:transform 0.16s ease,box-shadow 0.16s ease,border-color 0.16s ease;font-family:inherit;min-height:192px;}' +
      '.cm-hub-tile:hover{transform:translateY(-3px);border-color:#1E3A5F;box-shadow:0 10px 24px rgba(30,58,95,0.10);}' +
      '.cm-hub-tile:active{transform:translateY(0);}' +
      '.cm-hub-circle{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-weight:700;font-size:22px;letter-spacing:-0.01em;box-shadow:0 6px 14px rgba(15,23,42,0.14);flex-shrink:0;}' +
      '.cm-hub-circle.is-compact{font-size:17px;}' +
      '.cm-hub-name{font-size:14px;font-weight:700;color:#1E3A5F;line-height:1.3;margin-top:2px;}' +
      '.cm-hub-count{font-size:28px;font-weight:700;color:#0F172A;line-height:1;font-variant-numeric:tabular-nums;}' +
      '.cm-hub-status{font-size:12px;font-weight:600;display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;}' +
      '.cm-hub-status.ok{color:#15803D;background:#DCFCE7;}' +
      '.cm-hub-status.pending{color:#DC2626;background:#FEE2E2;}' +
      '.cm-hub-status.holiday{color:#475569;background:#F1F5F9;}' +
      '.cm-ws-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}' +
      '.cm-ws-controls{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;}' +
      '@media (max-width:640px){.cm-ws-top{flex-direction:column;align-items:stretch;gap:8px;}.cm-ws-controls{width:100%;}.cm-ws-controls select{flex:1;min-width:0 !important;}}' +
      '@media (max-width:540px){.cm-hub-grid{grid-template-columns:repeat(2,1fr);gap:12px;}.cm-hub-tile{padding:18px 10px 16px;min-height:172px;}.cm-hub-circle{width:56px;height:56px;font-size:20px;}.cm-hub-count{font-size:24px;}}';
    document.head.appendChild(style);
  }

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }

  function classNameOf(cls, gu) {
    return global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(cls, gu) : ('Std ' + cls.standard + '-' + cls.division);
  }

  function ensureClass(st) {
    const classes = (st && st.classes) || [];
    if (!classes.length) {
      selectedClassId = '';
      viewMode = 'hub';
      return;
    }
    if (selectedClassId && !classes.some(function (c) { return c.id === selectedClassId; })) {
      selectedClassId = '';
      viewMode = 'hub';
    }
    if (viewMode === 'class' && !selectedClassId) {
      selectedClassId = classes[0].id;
    }
    if (lastPromoteClassId !== selectedClassId) {
      promoteSelectedIds = new Set();
      lastPromoteClassId = selectedClassId;
    }
  }

  function buildHubHtml(st, todaySum, gu) {
    const classes = st.classes || [];
    if (!classes.length) {
      return '<div class="card"><div class="card-pad"><div class="empty-inline-box"><div style="font-size:32px;">🏫</div><strong>' +
        (gu ? 'હજુ કોઈ ધોરણ ઉમેરેલ નથી' : 'No classes configured yet') +
        '</strong><span class="field-hint">' +
        (gu ? 'પહેલા સ્ટાફ અને વિષય વિભાગમાં ધોરણ 9–12 બનાવો.' : 'Create Classes 9–12 in Staff & Subject first.') +
        '</span><button type="button" class="btn btn-primary btn-sm" data-nav="staff">' +
        (gu ? 'સ્ટાફ અને વિષય ખોલો' : 'Open Staff & Subject') +
        '</button></div></div></div>';
    }

    const attById = {};
    (todaySum.byClass || []).forEach(function (c) {
      if (c && c.cls) attById[c.cls.id] = c;
    });

    // Count divisions per standard to decide crisp circle text ("9" vs "9-A")
    const stdCounts = {};
    classes.forEach(function (c) {
      const k = String(c.standard || '');
      stdCounts[k] = (stdCounts[k] || 0) + 1;
    });

    const isWorking = todaySum.dayStatus && todaySum.dayStatus.isWorking;

    const tilesHtml = classes.map(function (cls, idx) {
      const info = attById[cls.id] || { active: 0, marked: 0, P: 0 };
      const col = HUB_COLORS[idx % HUB_COLORS.length];
      const stdStr = String(cls.standard || '');
      const divStr = String(cls.division || '').trim();
      const multiDiv = (stdCounts[stdStr] || 0) > 1 && divStr;
      const circleTxt = multiDiv ? (stdStr + '-' + divStr) : stdStr;
      const isCompact = circleTxt.length >= 3;

      let stCls = 'pending';
      let stTxt = gu ? '● હાજરી બાકી' : '● Pending';
      if (!isWorking) {
        stCls = 'holiday';
        stTxt = gu ? '🗓️ રજા' : '🗓️ Holiday';
      } else if (info.marked > 0) {
        stCls = 'ok';
        stTxt = gu ? '✓ હાજરી નોંધાઈ' : '✓ Updated';
      }

      return '<button type="button" class="cm-hub-tile" data-cm-act="open-class" data-id="' + esc(cls.id) + '">' +
        '<div class="cm-hub-circle' + (isCompact ? ' is-compact' : '') + '" style="background:' + col + ';">' + esc(circleTxt || '—') + '</div>' +
        '<div class="cm-hub-name">' + esc(classNameOf(cls, gu)) + '</div>' +
        '<div class="cm-hub-count">' + info.active + '</div>' +
        '<div class="cm-hub-status ' + stCls + '">' + esc(stTxt) + '</div>' +
      '</button>';
    }).join('');

    const legendHtml = isWorking
      ? ('<div class="btn-row" style="font-size:12px;">' +
          '<span class="cm-hub-status ok">' + (gu ? '✓ હાજરી નોંધાઈ' : '✓ Updated') + '</span>' +
          '<span class="cm-hub-status pending">' + (gu ? '● હાજરી બાકી' : '● Pending') + '</span>' +
        '</div>')
      : ('<span class="cm-hub-status holiday">🗓️ ' + (gu ? 'આજે રજા / રવિવાર' : 'Holiday / Sunday') + '</span>');

    return (
      '<div class="stack-lg">' +
        '<div class="hero-banner">' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>🏫</span><span>' + (gu ? 'ક્લાસ મેનેજમેન્ટ (વર્ગ સંચાલન)' : 'Class & Division Management') + '</span></h2>' +
                '<p class="hero-banner-sub">' + (gu ? 'કોઈપણ ધોરણ પર ક્લિક કરો — વિદ્યાર્થી યાદી, રોલ નંબર, સમયપત્રક, પરફોર્મન્સ, નોંધ અને પ્રમોશન અંદર ઉપલબ્ધ છે.' : 'Click any class below to open its Roster, Timetable, Performance, Logs, Tasks & Promotion workspace.') + '</p>' +
              '</div>' +
              '<button type="button" class="btn btn-white-hero btn-sm" data-cm-act="open-hw-snippet" style="white-space:nowrap;flex-shrink:0;">📚 ' + (gu ? 'આજનું ગૃહકાર્ય (WhatsApp)' : 'WhatsApp Homework') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📚</span><span>' + (gu ? 'ધોરણ પસંદ કરો (' + classes.length + ' વર્ગ)' : 'Select Class (' + classes.length + ' Classes)') + '</span></h3></div>' +
            legendHtml +
          '</div>' +
          '<div class="card-pad">' +
            '<div class="cm-hub-grid">' + tilesHtml + '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  function render(container) {
    hostEl = container;
    ensureHubStyles();
    const st = global.SS_STORE.getState();
    if (!st) return;
    ensureClass(st);

    const gu = isGu();
    const calc = global.SS_OPS_CALC;
    const classes = st.classes || [];
    const todaySum = calc.computeSchoolDailySummary(st, calc.todayIso());

    if (viewMode === 'hub' || !classes.length || !selectedClassId) {
      container.innerHTML = buildHubHtml(st, todaySum, gu);
      bindEvents(container);
      return;
    }

    const snap = calc.computeClassMgmtSnapshot(st, selectedClassId);
    const perf = calc.computeClassPerformanceSummary(st, selectedClassId);
    const todayClsAtt = todaySum.byClass.find(function (c) { return c.cls.id === selectedClassId; }) || null;

    const tabs = [
      { id: 'roster',      icon: '👥', label: gu ? 'વર્ગ યાદી & રોલ નં.' : 'Roster & Roll Nos', count: snap ? snap.students.length : 0 },
      { id: 'timetable',   icon: '📅', label: gu ? 'વર્ગ સમયપત્રક' : 'Class Timetable' },
      { id: 'performance', icon: '⭐', label: gu ? 'વર્ગ પરફોર્મન્સ' : 'Class Performance', count: perf ? perf.entries.length : 0 },
      { id: 'logs',        icon: '📓', label: gu ? 'હોમવર્ક / વર્તન / કોલ' : 'Logs & Parent Calls', count: snap ? snap.notes.filter(function (n) { return n.entry_type !== 'TASK'; }).length : 0 },
      { id: 'tasks',       icon: '☑️', label: gu ? 'ક્લાસ કાર્યો' : 'Class Tasks', count: snap ? snap.openTasks.length : 0 },
      { id: 'promote',     icon: '🎓', label: gu ? 'પ્રમોશન / ફેરબદલ' : 'Promote / Transfer' }
    ];

    let body = '';
    if (!classes.length) {
      body = '<div class="empty-inline-box"><div style="font-size:28px;">🏫</div><strong>' + (gu ? 'હજુ કોઈ ધોરણ ઉમેરેલ નથી' : 'No classes configured yet') + '</strong><span class="field-hint">' + (gu ? 'પહેલા સ્ટાફ અને વિષય વિભાગમાં ધોરણ 9–12 બનાવો.' : 'Create Classes 9–12 in Staff & Subject first.') + '</span><button type="button" class="btn btn-primary btn-sm" data-nav="staff">' + (gu ? 'સ્ટાફ અને વિષય ખોલો' : 'Open Staff & Subject') + '</button></div>';
    } else if (activeTab === 'roster') {
      body = buildRosterHtml(st, snap, gu);
    } else if (activeTab === 'timetable') {
      body = buildTimetableHtml(st, snap, gu);
    } else if (activeTab === 'performance') {
      body = buildPerformanceHtml(st, perf, gu);
    } else if (activeTab === 'logs') {
      body = buildLogsHtml(st, snap, gu);
    } else if (activeTab === 'tasks') {
      body = buildTasksHtml(st, snap, gu);
    } else {
      body = buildPromoteHtml(st, snap, gu);
    }

    const rollStatus = snap && snap.rollCheck.isClean
      ? (gu ? '✅ રોલ નંબર ક્રમશઃ' : '✅ Rolls Clean')
      : (gu ? ('⚠️ ' + ((snap && snap.rollCheck.duplicates.length) || 0) + ' ડુપ્લિકેટ / ' + ((snap && snap.rollCheck.missing.length) || 0) + ' ખાલી') : '⚠️ Fix Roll Numbers');

    const attPillText = todayClsAtt && todayClsAtt.marked > 0
      ? (gu ? ('આજની હાજરી: ' + todayClsAtt.P + '/' + todayClsAtt.marked) : ('Today: ' + todayClsAtt.P + '/' + todayClsAtt.marked))
      : (gu ? 'દૈનિક હાજરી લો' : 'Mark Daily Attendance');

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="hero-banner" style="padding:14px 16px;">' +
          '<div class="hero-inner" style="gap:10px;">' +
            '<div class="cm-ws-top">' +
              '<div class="cm-ws-controls">' +
                '<button type="button" class="btn btn-white-hero btn-sm" data-cm-act="back-hub" style="white-space:nowrap;flex-shrink:0;">← ' + (gu ? 'બધા વર્ગો' : 'All Classes') + '</button>' +
                (classes.length
                  ? ('<select id="cm-cls-select" class="select-control" style="height:36px;width:auto;min-width:150px;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;border:none;border-radius:10px;">' +
                      classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === selectedClassId ? ' selected' : '') + '>' + esc(classNameOf(c, gu)) + '</option>'; }).join('') +
                    '</select>')
                  : '') +
              '</div>' +
            '</div>' +
            (snap
              ? ('<div class="hero-pills-row">' +
                  '<button type="button" class="hero-chip" data-cm-act="jump-att-daily" style="cursor:pointer;background:rgba(22,163,74,0.34);">✅ ' + esc(attPillText) + '</button>' +
                  '<span class="hero-chip">' + esc(rollStatus) + '</span>' +
                  '<span class="hero-chip">👨‍🏫 ' + esc(snap.teacher ? pickBi(snap.teacher.name_en, snap.teacher.name_gu) : (gu ? 'વર્ગ શિક્ષક બાકી' : 'No Class Teacher')) + '</span>' +
                  '<button type="button" class="hero-chip" data-cm-act="open-perf" style="cursor:pointer;background:rgba(245,158,11,0.34);">⭐ ' + (gu ? 'વર્ગ ગ્રેડિંગ નોંધો' : 'Rate Class') + '</button>' +
                  (function () {
                    if (!global.SS_ANALYTICS || !global.SS_ANALYTICS.getClassMissingSummary) return '';
                    const ms = global.SS_ANALYTICS.getClassMissingSummary(st, selectedClassId, gu);
                    return '<button type="button" class="hero-chip" data-cm-act="open-missing-docs" style="cursor:pointer;background:' + (ms.incompleteCount > 0 ? 'rgba(220,38,38,0.38)' : 'rgba(22,163,74,0.32)') + ';">📂 ' +
                      (ms.incompleteCount > 0 ? (gu ? ('ખૂટતી વિગત: ' + ms.incompleteCount) : ('Missing Docs: ' + ms.incompleteCount)) : (gu ? 'ડોક્યુમેન્ટ: 100% ✓' : 'Docs: 100% ✓')) +
                    '</button>';
                  })() +
                '</div>')
              : '') +
          '</div>' +
        '</div>' +

        (snap
          ? ('<div class="grid-kpi">' +
              '<div class="kpi-card accent-navy"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'ચાલુ વિદ્યાર્થી' : 'Class Strength') + '</span><span class="kpi-emoji-badge kpi-bg-navy">👥</span></div><div class="kpi-value fin-num">' + snap.students.length + '</div><div class="kpi-sub">' + (gu ? 'કુમાર: ' : 'Boys: ') + snap.boys + ' • ' + (gu ? 'કન્યા: ' : 'Girls: ') + snap.girls + '</div></div>' +
              '<button type="button" class="kpi-card accent-teal" data-cm-act="jump-att-monthly"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'ચાલુ માસ હાજરી %' : 'Month Att. %') + '</span><span class="kpi-emoji-badge kpi-bg-teal">✅</span></div><div class="kpi-value fin-num">' + (snap.monthAtt && snap.monthAtt.classAvgPct !== null ? (snap.monthAtt.classAvgPct + '%') : '—') + '</div><div class="kpi-sub">' + (gu ? 'નોંધાયેલ દિવસ: ' : 'Marked Days: ') + (snap.monthAtt ? snap.monthAtt.markedWorkingDays : 0) + '</div></button>' +
              '<button type="button" class="kpi-card accent-blue" data-cm-act="tab" data-val="performance"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'એકંદર વર્ગ ગ્રેડ' : 'Overall Class Grade') + '</span><span class="kpi-emoji-badge kpi-bg-blue">⭐</span></div><div class="kpi-value fin-num">' + esc(perf ? perf.overallGrade : '—') + '</div><div class="kpi-sub">' + (perf && perf.overallPct !== null ? (perf.overallPct + '% • ' + (gu ? 'પરિણામ + શિસ્ત' : 'Result + Rubric')) : (gu ? 'મૂલ્યાંકન બાકી' : 'Not rated yet')) + '</div></button>' +
              '<button type="button" class="kpi-card accent-amber" data-cm-act="tab" data-val="tasks"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'બાકી વર્ગ કાર્યો' : 'Open Tasks') + '</span><span class="kpi-emoji-badge kpi-bg-amber">☑️</span></div><div class="kpi-value fin-num">' + snap.openTasks.length + '</div><div class="kpi-sub">' + (gu ? 'ક્લાસ લોગ: ' : 'Total Notes: ') + snap.notes.length + '</div></button>' +
            '</div>')
          : '') +

        '<div class="subtab-bar">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn' + (activeTab === tb.id ? ' active' : '') + '" data-cm-act="tab" data-val="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
              (tb.count !== undefined ? ('<span class="subtab-count">' + tb.count + '</span>') : '') +
            '</button>';
          }).join('') +
        '</div>' +

        body +
      '</div>';

    bindEvents(container);
  }

  /* ---------- SUB-TAB 1: ROSTER & INLINE ROLL NUMBER EDITOR ---------- */
  function buildRosterHtml(st, snap, gu) {
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false && t.school_section !== 'Non-Teaching' && t.eligibility_exam !== 'NON_TEACHING' && Number(t.weekly_period_limit) !== 0; });
    const cls = snap.cls;

    const dupWarn = !snap.rollCheck.isClean
      ? '<div class="tt-banner tt-banner-err"><span>⚠️ ' +
          (gu
            ? ('રોલ નંબરમાં સુધારાની જરૂર: ' + (snap.rollCheck.duplicates.length ? ('ડુપ્લિકેટ [' + snap.rollCheck.duplicates.join(', ') + '] ') : '') + (snap.rollCheck.missing.length ? (snap.rollCheck.missing.length + ' વિદ્યાર્થીનો રોલ નં. ખાલી') : ''))
            : ('Roll number check: ' + (snap.rollCheck.duplicates.length ? ('Duplicates [' + snap.rollCheck.duplicates.join(', ') + '] ') : '') + (snap.rollCheck.missing.length ? (snap.rollCheck.missing.length + ' missing') : ''))) +
        '</span><button type="button" class="btn btn-primary btn-sm" data-cm-act="open-autoroll">🔢 ' + (gu ? 'ઓટો રોલ નંબર' : 'Auto-Assign') + '</button></div>'
      : '';

    const rows = snap.students.map(function (s) {
      const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
      const isDup = snap.rollCheck.duplicates.includes(String(s.roll_no || '').trim());
      return '<tr class="' + (isDup ? 'res-row-ab' : '') + '">' +
        '<td class="text-center" style="width:92px;"><input type="text" class="res-mark-inp cm-roll-inp" style="width:64px;" data-stu-id="' + esc(s.id) + '" value="' + esc(s.roll_no || '') + '" /></td>' +
        '<td><strong>' + esc(s.gr_no) + '</strong></td>' +
        '<td><strong>' + esc(nm) + '</strong><div class="field-hint">' + (s.gender === 'Boy' ? (gu ? 'કુમાર' : 'Boy') : (gu ? 'કન્યા' : 'Girl')) + ' • ' + esc(s.category || '—') + '</div></td>' +
        '<td>' + esc(s.contact_no || s.mother_mobile || '—') + '</td>' +
        '<td class="text-center"><div class="btn-row" style="justify-content:center;">' +
          '<button type="button" class="btn btn-outline btn-sm" data-cm-act="edit-stu-gr" data-id="' + esc(s.id) + '" title="' + (gu ? 'વિદ્યાર્થી GR સુધારો' : 'Edit Student GR') + '">✏️ GR</button>' +
          '<button type="button" class="btn btn-soft btn-sm" data-cm-act="open-note-stu" data-id="' + esc(s.id) + '">➕ ' + (gu ? 'નોંધ / કોલ' : 'Note') + '</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-md">' +
        dupWarn +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>👥</span><span>' + esc(classNameOf(cls, gu)) + ' — ' + (gu ? 'વિદ્યાર્થી યાદી અને રોલ નંબર' : 'Class Roster & Roll Numbers') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<select id="cm-teacher-sel" class="select-control" style="height:36px;width:auto;min-width:165px;font-size:12.5px;padding:0 10px;">' +
                '<option value="">' + (gu ? '— વર્ગ શિક્ષક પસંદ કરો —' : '— Assign Class Teacher —') + '</option>' +
                staff.map(function (t) {
                  return '<option value="' + esc(t.id) + '"' + (cls.class_teacher_id === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>';
                }).join('') +
              '</select>' +
              '<button type="button" class="btn btn-teal btn-sm" data-cm-act="open-autoroll">🔢 ' + (gu ? 'ઓટો રોલ' : 'Auto Roll') + '</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-cm-act="pdf-roster">📄 PDF</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-cm-act="xl-roster">📊 Excel</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (snap.students.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">' + (gu ? 'રોલ નં.' : 'Roll No') + '</th><th>GR</th><th>' + (gu ? 'વિદ્યાર્થીનું નામ' : 'Student Name') + '</th><th>' + (gu ? 'વાલી મોબાઇલ' : 'Parent Mobile') + '</th><th class="text-center">' + (gu ? 'GR / નોંધ' : 'GR / Log') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:26px;">👥</div><strong>' + (gu ? 'આ ધોરણમાં કોઈ ચાલુ વિદ્યાર્થી નથી' : 'No active students in this class') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 2: CLASS TIMETABLE (LIVE READ-ONLY FROM SS_TIMETABLE) ---------- */
  function buildTimetableHtml(st, snap, gu) {
    const tt = global.SS_TIMETABLE;
    const cls = snap.cls;
    if (!tt || !cls) return '';
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const rec = (st.timetables || []).find(function (x) { return x.academic_year === ay; }) || (st.timetables || [])[0] || null;
    const grid = (rec && rec.grid_data && rec.grid_data[cls.id]) || null;

    if (!grid) {
      return '<div class="card"><div class="card-pad"><div class="empty-inline-box"><div style="font-size:28px;">📅</div><strong>' +
        (gu ? 'આ ધોરણનું સમયપત્રક હજુ જનરેટ થયેલ નથી' : 'Timetable not generated for this class yet') +
        '</strong><span class="field-hint">' + (gu ? 'સ્ટાફ અને વિષયના ટાઇમટેબલ વિભાગમાં સમયપત્રક બનાવતા જ અહીં આપમેળે દેખાશે.' : 'Generate the timetable in Staff & Subject and it will appear here automatically.') + '</span>' +
        '<button type="button" class="btn btn-primary btn-sm" data-cm-act="jump-tt-edit">📅 ' + (gu ? 'ટાઇમટેબલ બનાવો' : 'Open Timetable Generator') + '</button></div></div></div>';
    }

    const ctx = tt.buildContext(st);
    const mfT = tt.computeTimeline(rec.timing_config, 'monFri');
    const satT = tt.computeTimeline(rec.timing_config, 'saturday');
    const dayDays = tt.DAYS_CONFIG.slice(0, 5);

    let mfRows = '<tr class="tt-prayer-row"><td><strong>' + (gu ? 'પ્રાર્થના' : 'Prayer') + '</strong><div class="tt-time">' + mfT.prayer.range + '</div></td><td colspan="5">🙏 ' + (gu ? 'સવારની પ્રાર્થના સભા' : 'Morning Prayer') + '</td></tr>';
    for (let p = 1; p <= 8; p++) {
      const pIdx = p - 1;
      const pt = mfT.periods[pIdx];
      const cells = dayDays.map(function (d) {
        const sl = (grid[d.key] && grid[d.key][pIdx]) || { subject_id: '', teacher_id: '' };
        const sub = ctx.subById[sl.subject_id];
        const tr = ctx.staffById[sl.teacher_id];
        return '<td style="background:' + tt.getSubjectBg(sl.subject_id) + ';height:48px;">' +
          '<div class="tt-sub-name">' + esc(sub ? pickBi(sub.name_en, sub.name_gu) : '—') + '</div>' +
          '<div class="tt-tr-name">' + esc(tr ? pickBi(tr.name_en, tr.name_gu) : '') + '</div>' +
        '</td>';
      }).join('');
      mfRows += '<tr><td class="tt-time-col"><strong>' + (gu ? 'તાસ ' : 'P') + p + '</strong><div class="tt-time">' + pt.range + '</div></td>' + cells + '</tr>';
      (mfT.recessesByAfter[p] || []).forEach(function (r) {
        mfRows += '<tr class="tt-recess-row"><td><strong>' + esc(r.name) + '</strong><div class="tt-time">' + r.range + '</div></td><td colspan="5">🍱 ' + esc(r.name) + ' (' + r.range + ')</td></tr>';
      });
    }

    let satRows = '<tr class="tt-prayer-row"><td><strong>' + (gu ? 'પ્રાર્થના' : 'Prayer') + '</strong><div class="tt-time">' + satT.prayer.range + '</div></td><td>🙏 ' + satT.prayer.range + '</td></tr>';
    for (let s = 1; s <= 5; s++) {
      const pIdx = s - 1;
      const stP = satT.periods[pIdx];
      if (pIdx === 0) {
        satRows += '<tr><td class="tt-time-col"><strong>M.D.</strong><div class="tt-time">' + stP.range + '</div></td><td style="background:#E0E7FF;font-weight:700;color:#1E3A5F;">M.D.</td></tr>';
      } else {
        const sl = (grid.Saturday && grid.Saturday[pIdx]) || { subject_id: '', teacher_id: '' };
        const sub = ctx.subById[sl.subject_id];
        const tr = ctx.staffById[sl.teacher_id];
        satRows += '<tr><td class="tt-time-col"><strong>' + (gu ? 'તાસ ' : 'P') + pIdx + '</strong><div class="tt-time">' + stP.range + '</div></td>' +
          '<td style="background:' + tt.getSubjectBg(sl.subject_id) + ';height:48px;"><div class="tt-sub-name">' + esc(sub ? pickBi(sub.name_en, sub.name_gu) : '—') + '</div><div class="tt-tr-name">' + esc(tr ? pickBi(tr.name_en, tr.name_gu) : '') + '</div></td></tr>';
      }
      (satT.recessesByAfter[s] || []).forEach(function (r) {
        satRows += '<tr class="tt-recess-row"><td><strong>' + esc(r.name) + '</strong><div class="tt-time">' + r.range + '</div></td><td>🍱 ' + esc(r.name) + '</td></tr>';
      });
    }

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📅</span><span>' + esc(classNameOf(cls, gu)) + ' — ' + (gu ? 'સાપ્તાહિક વર્ગ સમયપત્રક' : 'Class Weekly Timetable') + '</span></h3></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-outline btn-sm" data-cm-act="jump-tt-edit">✏️ ' + (gu ? 'સમયપત્રક સુધારો' : 'Edit in Timetable') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm-act="jump-tt-pdf">📄 ' + (gu ? 'PDF (રિપોર્ટ્સ)' : 'PDF in Reports') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="tt-connected-wrap">' +
          '<div class="tt-mf-pane"><table class="tt-grid"><thead><tr><th style="width:15%;">' + (gu ? 'તાસ' : 'Period') + '</th>' +
            dayDays.map(function (d) { return '<th style="width:17%;">' + (gu ? d.gu : d.en) + '</th>'; }).join('') +
          '</tr></thead><tbody>' + mfRows + '</tbody></table></div>' +
          '<div class="tt-sat-pane"><table class="tt-grid"><thead><tr><th style="width:44%;">' + (gu ? 'શનિ' : 'Sat') + '</th><th style="width:56%;">' + (gu ? 'શનિવાર' : 'Saturday') + '</th></tr></thead><tbody>' + satRows + '</tbody></table></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 3: CLASS OVERALL PERFORMANCE & GRADING ---------- */
  function buildPerformanceHtml(st, perf, gu) {
    const calc = global.SS_OPS_CALC;
    if (!perf || !perf.cls) return '';

    const gradeColor = perf.overallGrade === 'A+' ? 'var(--success-700)' : perf.overallGrade === 'A' ? 'var(--teal-700)' : perf.overallGrade === 'B' ? 'var(--warn-800)' : 'var(--danger-700)';

    const examTable = ['term1', 'term2', 'annual'].map(function (et) {
      const lbl = et === 'term1' ? (gu ? 'પ્રથમ સત્ર' : 'First Term') : et === 'term2' ? (gu ? 'દ્વિતીય સત્ર' : 'Second Term') : (gu ? 'વાર્ષિક પરીક્ષા' : 'Annual Exam');
      const sm = perf.examResults && perf.examResults[et];
      return '<tr>' +
        '<td><strong>' + esc(lbl) + '</strong></td>' +
        '<td class="text-center fin-num">' + (sm ? sm.appeared : '—') + '</td>' +
        '<td class="text-center fin-num" style="color:var(--success-700);font-weight:700;">' + (sm && sm.appeared > 0 ? (sm.passed + ' (' + sm.passPct + '%)') : '—') + '</td>' +
        '<td class="text-center fin-num" style="font-weight:700;color:var(--navy-800);">' + (sm && sm.appeared > 0 ? (sm.avgPct + '%') : '—') + '</td>' +
      '</tr>';
    }).join('');

    const dimBar = function (label, score10) {
      const pct = score10 !== null ? Math.round((score10 / 10) * 100) : 0;
      return '<div style="display:flex;flex-direction:column;gap:4px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:600;"><span>' + esc(label) + '</span><span class="fin-num">' + (score10 !== null ? (score10 + ' / 10') : '—') + '</span></div>' +
        '<div class="progress-track" style="height:7px;"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      '</div>';
    };

    const evalCards = perf.entries.length ? perf.entries.map(function (en) {
      const p = en.row;
      const sc = en.score;
      const gCls = sc.grade === 'A+' || sc.grade === 'A' ? 'badge-success' : sc.grade === 'B' ? 'badge-warn' : 'badge-danger';
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<div class="btn-row">' +
              '<span class="badge ' + gCls + '">⭐ ' + (gu ? 'ગ્રેડ ' : 'Grade ') + esc(sc.grade) + ' (' + sc.pct + '%)</span>' +
              '<strong>' + esc(p.period_label || calc.fmtDate(p.eval_date)) + '</strong>' +
              '<span class="field-hint">📅 ' + esc(calc.fmtDate(p.eval_date)) + '</span>' +
            '</div>' +
            '<div class="btn-row" style="margin-top:6px;">' +
              '<span class="badge badge-muted">🧹 ' + (gu ? 'સ્વચ્છતા: ' : 'Clean: ') + sc.cleanliness + '/10</span>' +
              '<span class="badge badge-muted">🤝 ' + (gu ? 'વર્તન: ' : 'Behav: ') + sc.behaviour + '/10</span>' +
              '<span class="badge badge-muted">🙏 ' + (gu ? 'પ્રાર્થના: ' : 'Assem: ') + sc.assembly + '/10</span>' +
              '<span class="badge badge-muted">📓 ' + (gu ? 'હોમવર્ક: ' : 'HW: ') + sc.homework + '/10</span>' +
              '<span class="badge badge-teal">🏆 ' + (gu ? 'સિદ્ધિઓ: ' : 'Achiev: ') + sc.achievement + '/10</span>' +
            '</div>' +
            (p.achievements_text ? ('<div style="font-size:13px;margin-top:6px;color:var(--navy-800);"><strong>🏆 ' + (gu ? 'વિદ્યાર્થી / વર્ગ સિદ્ધિઓ: ' : 'Achievements: ') + '</strong>' + esc(p.achievements_text) + '</div>') : '') +
            (p.remarks ? ('<div class="field-hint" style="margin-top:3px;">💬 ' + esc(p.remarks) + '</div>') : '') +
          '</div>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-cm-act="del-perf" data-id="' + esc(p.id) + '">🗑️</button>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">⭐</div><strong>' + (gu ? 'હજુ કોઈ વર્ગ ગ્રેડિંગ નોંધાયેલ નથી' : 'No class grading evaluations yet') + '</strong><span class="field-hint">' + (gu ? 'સ્વચ્છતા, શિસ્ત/વર્તન, પ્રાર્થના, હોમવર્ક અને વિદ્યાર્થી સિદ્ધિઓના ગુણ ઉમેરીને વર્ગને A+/A/B/C ગ્રેડ આપો.' : 'Rate Cleanliness, Behaviour, Assembly, Notebooks & Student Achievements to compute Overall Class Grade.') + '</span></div>';

    return (
      '<div class="stack-lg">' +
        '<div class="grid-2">' +
          // Left: Overall Grade & Result Performance (auto from SS_RES_CALC)
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🏆</span><span>' + (gu ? 'શૈક્ષણિક પરિણામ અને એકંદર ગ્રેડ' : 'Result Performance & Overall Grade') + '</span></h3></div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-soft btn-sm" data-cm-act="jump-result">' + (gu ? 'પરિણામ ખોલો' : 'Result') + '</button>' +
                '<button type="button" class="btn btn-primary btn-sm" data-cm-act="pdf-perf">📄 PDF</button>' +
              '</div>' +
            '</div>' +
            '<div class="card-pad stack-md">' +
              '<div class="sub-box" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">' +
                '<div><div style="font-size:12px;color:var(--text-muted);font-weight:600;">' + (gu ? 'એકંદર વર્ગ ગ્રેડ (પરિણામ 40% + સ્વચ્છતા/વર્તન/સિદ્ધિ 40% + હાજરી 20%)' : 'Overall Class Grade (Result 40% + Co-Scholastic 40% + Attendance 20%)') + '</div>' +
                '<div style="font-size:13px;font-weight:700;color:var(--navy-800);margin-top:2px;">' + (perf.overallPct !== null ? ((gu ? 'સંકલિત સ્કોર: ' : 'Composite Score: ') + perf.overallPct + '%') : (gu ? 'ડેટા ઉમેરતા જ આપમેળે ગણાશે' : 'Auto-calculates as data is entered')) + '</div></div>' +
                '<div style="min-width:56px;height:56px;border-radius:14px;background:#FFFFFF;border:2px solid ' + gradeColor + ';display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700;color:' + gradeColor + ';">' + esc(perf.overallGrade) + '</div>' +
              '</div>' +
              '<div class="table-wrap"><table class="data-table" style="min-width:320px;"><thead><tr><th>' + (gu ? 'પરીક્ષા' : 'Exam') + '</th><th class="text-center">' + (gu ? 'ઉપસ્થિત' : 'App.') + '</th><th class="text-center">' + (gu ? 'પાસ %' : 'Pass %') + '</th><th class="text-center">' + (gu ? 'સરેરાશ %' : 'Avg %') + '</th></tr></thead><tbody>' + examTable + '</tbody></table></div>' +
            '</div>' +
          '</div>' +

          // Right: Co-Scholastic & Achievements Averages
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>✨</span><span>' + (gu ? 'સ્વચ્છતા, વર્તન અને સિદ્ધિઓ સરેરાશ' : 'Cleanliness, Behaviour & Achievements Avg') + '</span></h3></div>' +
              '<button type="button" class="btn btn-teal btn-sm" data-cm-act="open-perf">➕ ' + (gu ? 'નવું મૂલ્યાંકન' : 'Add Rating') + '</button>' +
            '</div>' +
            '<div class="card-pad stack-sm">' +
              dimBar(gu ? '🧹 વર્ગ સ્વચ્છતા (Cleanliness)' : '🧹 Classroom Cleanliness', perf.dimAvgs.cleanliness) +
              dimBar(gu ? '🤝 શિસ્ત અને વર્તન (Behaviour & Discipline)' : '🤝 Behaviour & Discipline', perf.dimAvgs.behaviour) +
              dimBar(gu ? '🙏 પ્રાર્થના સભા અને હાજરી (Assembly)' : '🙏 Prayer Assembly & Punctuality', perf.dimAvgs.assembly) +
              dimBar(gu ? '📓 નોટબુક અને હોમવર્ક નિયમિતતા' : '📓 Notebooks & Homework Regularity', perf.dimAvgs.homework) +
              dimBar(gu ? '🏆 વિદ્યાર્થી અને વર્ગ સિદ્ધિઓ (Achievements)' : '🏆 Student & Class Achievements', perf.dimAvgs.achievement) +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📋</span><span>' + (gu ? 'માસિક / સત્રવાર વર્ગ મૂલ્યાંકન અને સિદ્ધિ નોંધવહી' : 'Periodic Class Grading & Achievements History') + '</span></h3></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm-act="open-perf">➕ ' + (gu ? 'વર્ગ ગ્રેડિંગ ઉમેરો' : 'Add Class Evaluation') + '</button>' +
          '</div>' +
          '<div class="card-pad"><div class="stack-sm">' + evalCards + '</div></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 4: HOMEWORK, CLASS LOG, BEHAVIOUR & PARENT CALLS ---------- */
  function buildLogsHtml(st, snap, gu) {
    const calc = global.SS_OPS_CALC;
    const stuMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });

    const list = snap.notes.filter(function (n) {
      if (n.entry_type === 'TASK') return false;
      return logTypeFilter === 'ALL' || n.entry_type === logTypeFilter;
    });

    const cards = list.length ? list.map(function (n) {
      const stu = n.student_id ? stuMap[n.student_id] : null;
      const stuNm = stu ? (gu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) : (gu ? 'આખો વર્ગ' : 'Whole Class');
      const phone = stu ? (stu.contact_no || stu.mother_mobile || '') : '';
      const badgeMap = { LOG: 'badge-navy', HOMEWORK: 'badge-teal', BEHAVIOUR: 'badge-warn', PARENT_CALL: 'badge-success' };
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div><span class="badge ' + (badgeMap[n.entry_type] || 'badge-muted') + '">' + esc(n.entry_type) + '</span> ' +
          '<strong style="color:var(--navy-800);margin-left:6px;">' + esc(n.title || stuNm) + '</strong>' +
          '<div class="field-hint">📅 ' + esc(calc.fmtDate(n.entry_date)) + ' • 👤 ' + esc(stuNm) + (n.followup_date ? (' • 🔔 ' + (gu ? 'ફોલો-અપ: ' : 'Follow-up: ') + esc(calc.fmtDate(n.followup_date))) : '') + '</div>' +
          (n.details ? ('<div style="font-size:13px;color:var(--text-body);margin-top:4px;white-space:pre-wrap;">' + esc(n.details) + '</div>') : '') +
          '</div>' +
          '<div class="btn-row">' +
            (phone ? '<a href="tel:' + esc(phone) + '" class="btn btn-outline btn-sm">📞</a>' : '') +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-cm-act="del-note" data-id="' + esc(n.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">📓</div><strong>' + (gu ? 'હજુ કોઈ વર્ગ નોંધ ઉમેરેલ નથી' : 'No class logs recorded yet') + '</strong></div>';

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📓</span><span>' + (gu ? 'હોમવર્ક, વર્તન અને વાલી સંપર્ક લોગબુક' : 'Homework, Behaviour & Parent Calls') + '</span></h3></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-cm-act="open-hw-snippet">💬 ' + (gu ? 'આજનું ગૃહકાર્ય (WhatsApp)' : 'WhatsApp HW') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-cm-act="pdf-logs">📄 PDF</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm-act="open-note" data-val="HOMEWORK">➕ ' + (gu ? 'નવી નોંધ ઉમેરો' : 'Add Entry') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row">' +
            ['ALL', 'HOMEWORK', 'LOG', 'BEHAVIOUR', 'PARENT_CALL'].map(function (tp) {
              return '<button type="button" class="filter-chip' + (logTypeFilter === tp ? ' active' : '') + '" data-cm-act="filter-log" data-val="' + tp + '">' + esc(tp) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="stack-sm">' + cards + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 5: CLASS TASKS ---------- */
  function buildTasksHtml(st, snap, gu) {
    const calc = global.SS_OPS_CALC;
    const tasks = snap.notes.filter(function (n) { return n.entry_type === 'TASK'; });
    const rows = tasks.map(function (t) {
      const done = t.status === 'DONE';
      const pBadge = t.priority === 'URGENT' ? 'badge-danger' : t.priority === 'HIGH' ? 'badge-warn' : 'badge-navy';
      return '<div class="ops-alert-card" style="' + (done ? 'opacity:0.6;' : '') + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
          '<div><span class="badge ' + pBadge + '">' + esc(t.priority || 'NORMAL') + '</span> ' +
          '<strong style="' + (done ? 'text-decoration:line-through;' : '') + 'margin-left:6px;color:var(--navy-800);">' + esc(t.title) + '</strong>' +
          '<div class="field-hint">' + (t.followup_date ? ('📅 ' + (gu ? 'મુદત: ' : 'Due: ') + esc(calc.fmtDate(t.followup_date))) : esc(calc.fmtDate(t.entry_date))) + (t.details ? (' • ' + esc(t.details)) : '') + '</div></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn ' + (done ? 'btn-outline' : 'btn-teal') + ' btn-sm" data-cm-act="toggle-task" data-id="' + esc(t.id) + '">' + (done ? '↩ ' + (gu ? 'ફરી ખોલો' : 'Reopen') : '✓ ' + (gu ? 'પૂર્ણ' : 'Done')) + '</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-cm-act="del-note" data-id="' + esc(t.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>☑️</span><span>' + (gu ? 'ક્લાસ કાર્યો અને ફોલો-અપ ચેકલિસ્ટ' : 'Class Tasks & Follow-Up Checklist') + '</span></h3></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-cm-act="open-note" data-val="TASK">➕ ' + (gu ? 'નવું કાર્ય ઉમેરો' : 'Add Task') + '</button>' +
        '</div>' +
        '<div class="card-pad">' +
          (tasks.length ? ('<div class="stack-sm">' + rows + '</div>') : '<div class="empty-inline-box"><div style="font-size:28px;">☑️</div><strong>' + (gu ? 'કોઈ વર્ગ કાર્ય બાકી નથી' : 'No class tasks added') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 6: SAFE BATCH PROMOTION / DIVISION TRANSFER ---------- */
  function buildPromoteHtml(st, snap, gu) {
    const classes = (st.classes || []).filter(function (c) { return c.id !== snap.cls.id; });
    const rows = snap.students.map(function (s) {
      const checked = promoteSelectedIds.has(s.id);
      const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
      return '<tr>' +
        '<td class="text-center" style="width:46px;"><input type="checkbox" class="cm-prom-chk" data-id="' + esc(s.id) + '"' + (checked ? ' checked' : '') + ' style="width:17px;height:17px;accent-color:var(--teal-700);" /></td>' +
        '<td><strong>' + esc(s.roll_no || '—') + '</strong></td>' +
        '<td>GR ' + esc(s.gr_no) + '</td>' +
        '<td><strong>' + esc(nm) + '</strong></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🎓</span><span>' + (gu ? 'વિદ્યાર્થી પ્રમોશન અને વિભાગ ફેરબદલ (Safe Transfer)' : 'Batch Promotion & Division Transfer') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'પસંદ કરેલ વિદ્યાર્થીઓને બીજા ધોરણ/વિભાગમાં સુરક્ષિત રીતે ખસેડો. (પહેલા JSON બેકઅપ લેવાની સલાહ છે.)' : 'Move selected active students safely to another class/division (take a JSON backup first).') + '</p></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-outline btn-sm" data-cm-act="prom-all">' + (gu ? 'બધા પસંદ કરો' : 'Select All') + '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-cm-act="prom-none">' + (gu ? 'કોઈ નહીં' : 'Clear') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          (classes.length
            ? ('<div class="sub-box form-grid-2">' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'લક્ષ્ય ધોરણ / વિભાગ (Target Class)' : 'Target Class / Division') + '</label><select id="cm-prom-target" class="select-control">' +
                  classes.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(classNameOf(c, gu) + ' (' + (c.academic_year || '') + ')') + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="field-group" style="justify-content:flex-end;"><button type="button" class="btn btn-teal" data-cm-act="run-promote">🎓 ' + (gu ? ('પસંદ કરેલ (' + promoteSelectedIds.size + ') ને ખસેડો') : ('Move Selected (' + promoteSelectedIds.size + ')')) + '</button></div>' +
              '</div>')
            : '<div class="tt-banner tt-banner-err"><span>' + (gu ? 'ફેરબદલ માટે ઓછામાં ઓછા 2 ધોરણ હોવા જરૂરી છે.' : 'Create at least 2 classes to transfer/promote students.') + '</span></div>') +
          (snap.students.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">✓</th><th>' + (gu ? 'રોલ' : 'Roll') + '</th><th>GR</th><th>' + (gu ? 'નામ' : 'Name') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><strong>' + (gu ? 'કોઈ ચાલુ વિદ્યાર્થી નથી' : 'No active students') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- MODALS ---------- */
  function openPerfModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    if (!selectedClassId) return;

    const scoreField = function (id, lbl) {
      return '<div class="field-group"><label class="field-label">' + esc(lbl) + ' (0–10)</label><input type="number" id="' + id + '" min="0" max="10" class="input-control text-center fin-num" value="8" /></div>';
    };

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મૂલ્યાંકન તારીખ' : 'Date') + '</label><input type="date" id="fcp-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'માસ / અવધિ (દા.ત. ડિસેમ્બર / સત્ર-1)' : 'Month / Term Label') + '</label><input type="text" id="fcp-period" class="input-control" value="' + esc(calc.fmtYmLabel(calc.currentYm(), gu ? 'gu' : 'en')) + '" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        scoreField('fcp-clean', gu ? '🧹 સ્વચ્છતા' : '🧹 Cleanliness') +
        scoreField('fcp-behav', gu ? '🤝 શિસ્ત & વર્તન' : '🤝 Behaviour') +
        scoreField('fcp-assem', gu ? '🙏 પ્રાર્થના સભા' : '🙏 Assembly') +
        scoreField('fcp-hw',    gu ? '📓 હોમવર્ક / નોટબુક' : '📓 Notebooks/HW') +
        scoreField('fcp-ach',   gu ? '🏆 વિદ્યાર્થી સિદ્ધિઓ' : '🏆 Achievements') +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થી / વર્ગ સિદ્ધિઓની વિગત (સ્પર્ધા, પ્રવૃત્તિ વગેરે)' : 'Student & Class Achievements (Competitions, Cleanliness Award, etc.)') + '</label><textarea id="fcp-ach-txt" rows="2" class="textarea-control" placeholder="' + (gu ? 'દા.ત., નિબંધ સ્પર્ધામાં પ્રથમ ક્રમ, શ્રેષ્ઠ સ્વચ્છ વર્ગ' : 'e.g., 1st in Essay Competition, Cleanest Class of Month') + '"></textarea></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'આચાર્ય / વર્ગ શિક્ષક નોંધ' : 'Remarks') + '</label><input type="text" id="fcp-rem" class="input-control" /></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fcp-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'મૂલ્યાંકન સેવ કરો' : 'Save Evaluation') + '</button>';
    global.SS_UI.openModal(gu ? '⭐ વર્ગ પરફોર્મન્સ અને ગ્રેડિંગ' : '⭐ Rate Class Performance & Grading', body, foot);

    document.getElementById('fcp-save').addEventListener('click', function () {
      const clamp10 = function (elId) { return Math.max(0, Math.min(10, parseInt(document.getElementById(elId).value, 10) || 0)); };
      const c = clamp10('fcp-clean'), b = clamp10('fcp-behav'), a = clamp10('fcp-assem'), h = clamp10('fcp-hw'), ac = clamp10('fcp-ach');
      const pct = Math.round(((c + b + a + h + ac) / 50) * 1000) / 10;
      const grade = calc.scoreToClassGrade(pct);

      global.SS_STORE.upsertRow('cls_performance', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        class_id: selectedClassId,
        eval_date: document.getElementById('fcp-date').value || calc.todayIso(),
        period_label: (document.getElementById('fcp-period').value || '').trim(),
        cleanliness_score: c,
        behaviour_score: b,
        assembly_score: a,
        homework_score: h,
        achievement_score: ac,
        achievements_text: (document.getElementById('fcp-ach-txt').value || '').trim(),
        remarks: (document.getElementById('fcp-rem').value || '').trim(),
        overall_grade: grade
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast((gu ? 'વર્ગ ગ્રેડિંગ સેવ થયું! ગ્રેડ: ' : 'Class rating saved! Grade: ') + grade, 'success');
      activeTab = 'performance';
      refresh();
    });
  }

  function openAutoRollModal(snap) {
    const gu = isGu();
    const body = '<div class="stack-md">' +
      '<p class="field-hint">' + (gu ? 'આ ધોરણના તમામ ચાલુ વિદ્યાર્થીઓને ક્રમશઃ 1, 2, 3... રોલ નંબર આપવામાં આવશે.' : 'Reassign sequential 1, 2, 3... roll numbers for all active students in this class.') + '</p>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'ક્રમ પસંદ કરો' : 'Sorting Order') + '</label>' +
        '<select id="cm-ar-mode" class="select-control">' +
          '<option value="alpha">' + (gu ? 'નામના કક્કાવારી / A–Z ક્રમમાં' : 'Alphabetical (A–Z)') + '</option>' +
          '<option value="boys_first">' + (gu ? 'પહેલા કુમાર, પછી કન્યા (A–Z)' : 'Boys First, then Girls (A–Z)') + '</option>' +
          '<option value="girls_first">' + (gu ? 'પહેલા કન્યા, પછી કુમાર (A–Z)' : 'Girls First, then Boys (A–Z)') + '</option>' +
          '<option value="gr">' + (gu ? 'GR નંબર ક્રમમાં' : 'GR Number Ascending') + '</option>' +
        '</select></div>' +
    '</div>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="cm-ar-apply" class="btn btn-teal btn-sm">🔢 ' + (gu ? 'રોલ નંબર લાગુ કરો' : 'Apply Roll Numbers') + '</button>';
    global.SS_UI.openModal(gu ? '🔢 ઓટો રોલ નંબર ગોઠવણી' : '🔢 Auto-Assign Roll Numbers', body, foot);

    document.getElementById('cm-ar-apply').addEventListener('click', function () {
      const mode = document.getElementById('cm-ar-mode').value;
      const plan = global.SS_OPS_CALC.buildRollAutoPlan(snap.students, mode);
      plan.forEach(function (item) {
        global.SS_STORE.upsertRow('students', Object.assign({}, item.student, { roll_no: item.newRoll }));
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? (plan.length + ' વિદ્યાર્થીઓના રોલ નંબર અપડેટ થયા!') : ('Updated ' + plan.length + ' roll numbers!'), 'success');
      refresh();
    });
  }

  function openNoteModal(defaultType, preStudentId) {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const snap = calc.computeClassMgmtSnapshot(st, selectedClassId);
    if (!snap || !snap.cls) return;

    const stuOpts = '<option value="">' + (gu ? '— આખો વર્ગ —' : '— Whole Class —') + '</option>' +
      snap.students.map(function (s) {
        return '<option value="' + esc(s.id) + '"' + (s.id === preStudentId ? ' selected' : '') + '>' + esc((s.roll_no ? '#' + s.roll_no + ' ' : '') + (gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu))) + '</option>';
      }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fcn-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Type') + '</label><select id="fcn-type" class="select-control">' +
          ['HOMEWORK', 'LOG', 'BEHAVIOUR', 'PARENT_CALL', 'TASK'].map(function (tp) {
            return '<option value="' + tp + '"' + (tp === defaultType ? ' selected' : '') + '>' + tp + '</option>';
          }).join('') +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મહત્વ' : 'Priority') + '</label><select id="fcn-prio" class="select-control"><option value="NORMAL">NORMAL</option><option value="HIGH">HIGH</option><option value="URGENT">URGENT</option></select></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થી (વૈકલ્પિક)' : 'Student (Optional)') + '</label><select id="fcn-stu" class="select-control">' + stuOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ફોલો-અપ / મુદત તારીખ' : 'Follow-Up / Due Date') + '</label><input type="date" id="fcn-due" class="input-control" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'શીર્ષક*' : 'Title*') + '</label><input type="text" id="fcn-title" class="input-control" placeholder="' + (gu ? 'દા.ત., ગણિત પ્રકરણ-3 હોમવર્ક / વાલી સાથે વાત' : 'e.g., Maths Ch-3 Homework / Called Parent') + '" /></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિગત' : 'Details') + '</label><textarea id="fcn-det" rows="3" class="textarea-control"></textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fcn-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'સેવ કરો' : 'Save Entry') + '</button>';
    global.SS_UI.openModal(gu ? '📓 નવી ક્લાસ નોંધ / કાર્ય' : '📓 Add Class Note / Task', body, foot);

    document.getElementById('fcn-save').addEventListener('click', function () {
      const title = (document.getElementById('fcn-title').value || '').trim();
      if (!title) { global.SS_UI.showToast(gu ? 'શીર્ષક દાખલ કરો.' : 'Enter a title.', 'error'); return; }
      global.SS_STORE.upsertRow('cls_notes', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        class_id: selectedClassId,
        student_id: document.getElementById('fcn-stu').value || null,
        subject_id: null,
        entry_date: document.getElementById('fcn-date').value || calc.todayIso(),
        entry_type: document.getElementById('fcn-type').value,
        title: title,
        details: (document.getElementById('fcn-det').value || '').trim(),
        followup_date: document.getElementById('fcn-due').value || null,
        priority: document.getElementById('fcn-prio').value,
        status: 'OPEN',
        created_by: ''
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'નોંધ સેવ થઈ!' : 'Saved!', 'success');
      refresh();
    });
  }

  /* ---------- DELEGATED EVENTS ---------- */
  function bindEvents(container) {
    if (container.dataset.cmBound === '1') return;
    container.dataset.cmBound = '1';

    container.addEventListener('change', function (e) {
      const st = global.SS_STORE.getState();
      if (e.target.id === 'cm-cls-select') {
        selectedClassId = e.target.value;
        refresh();
      } else if (e.target.id === 'cm-teacher-sel') {
        const cls = (st.classes || []).find(function (c) { return c.id === selectedClassId; });
        if (cls) {
          global.SS_STORE.upsertRow('classes', Object.assign({}, cls, { class_teacher_id: e.target.value || null }));
          global.SS_UI.showToast(isGu() ? 'વર્ગ શિક્ષક અપડેટ થયા!' : 'Class teacher updated!', 'success');
          refresh();
        }
      } else if (e.target.classList.contains('cm-roll-inp')) {
        const sid = e.target.getAttribute('data-stu-id');
        const stu = (st.students || []).find(function (s) { return s.id === sid; });
        if (stu) {
          global.SS_STORE.upsertRow('students', Object.assign({}, stu, { roll_no: e.target.value.trim() }));
          refresh();
        }
      } else if (e.target.classList.contains('cm-prom-chk')) {
        const sid = e.target.getAttribute('data-id');
        if (e.target.checked) promoteSelectedIds.add(sid);
        else promoteSelectedIds.delete(sid);
        refresh();
      }
    });

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-cm-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-cm-act');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';
      const st = global.SS_STORE.getState();
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';
      const snap = selectedClassId ? global.SS_OPS_CALC.computeClassMgmtSnapshot(st, selectedClassId) : null;

      if (act === 'open-class') {
        selectedClassId = id;
        viewMode = 'class';
        activeTab = 'roster';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'back-hub') {
        viewMode = 'hub';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'tab') { activeTab = val; refresh(); }
      else if (act === 'filter-log') { logTypeFilter = val; refresh(); }
      else if (act === 'open-autoroll' && snap) { openAutoRollModal(snap); }
      else if (act === 'open-perf') { openPerfModal(); }
      else if (act === 'open-missing-docs' && snap && global.SS_ANALYTICS) {
        global.SS_ANALYTICS.openClassMissingDocsModal(st, selectedClassId, classNameOf(snap.cls, gu));
      }
      else if (act === 'open-hw-snippet') {
        if (global.SS_HW_SNIPPET) global.SS_HW_SNIPPET.openHomeworkSnippetModal(st, { focusClassId: selectedClassId || '' });
      }
      else if (act === 'open-note') { openNoteModal(val || 'LOG', ''); }
      else if (act === 'open-note-stu') { openNoteModal('PARENT_CALL', id); }
      else if (act === 'edit-stu-gr') {
        if (global.SS_MOD_GR && typeof global.SS_MOD_GR.queueEditStudent === 'function') {
          global.SS_MOD_GR.queueEditStudent(id, 'class_mgmt');
        }
        if (global.SS_UI && typeof global.SS_UI.navigateTo === 'function') {
          global.SS_UI.navigateTo('gr', true);
        }
      }
      else if (act === 'jump-att-daily') {
        if (global.SS_MOD_ATTENDANCE && typeof global.SS_MOD_ATTENDANCE.openForClass === 'function') {
          global.SS_MOD_ATTENDANCE.openForClass(selectedClassId, 'daily');
        } else if (global.SS_UI) {
          global.SS_UI.navigateTo('attendance', true);
        }
      }
      else if (act === 'jump-att-monthly') {
        if (global.SS_MOD_ATTENDANCE && typeof global.SS_MOD_ATTENDANCE.openForClass === 'function') {
          global.SS_MOD_ATTENDANCE.openForClass(selectedClassId, 'monthly');
        } else if (global.SS_UI) {
          global.SS_UI.navigateTo('attendance', true);
        }
      }
      else if (act === 'jump-result') {
        if (global.SS_MOD_RESULT && typeof global.SS_MOD_RESULT.openForClass === 'function') {
          global.SS_MOD_RESULT.openForClass(selectedClassId, 'ledger');
        } else if (global.SS_UI) {
          global.SS_UI.navigateTo('result', true);
        }
      }
      else if (act === 'jump-tt-edit') {
        if (global.SS_MOD_STAFF && typeof global.SS_MOD_STAFF.openTimetableForClass === 'function') {
          global.SS_MOD_STAFF.openTimetableForClass(selectedClassId);
        } else if (global.SS_UI) {
          global.SS_UI.navigateTo('staff', true);
        }
      }
      else if (act === 'jump-tt-pdf') {
        if (global.SS_MOD_REPORTS && typeof global.SS_MOD_REPORTS.openForClass === 'function') {
          global.SS_MOD_REPORTS.openForClass('timetable', selectedClassId);
        } else if (global.SS_UI) {
          global.SS_UI.navigateTo('reports', true);
        }
      }
      else if (act === 'del-note') {
        global.SS_UI.openConfirm(gu ? 'નોંધ દૂર કરવી છે?' : 'Delete Note?', gu ? 'આ વર્ગ નોંધ કાયમ માટે દૂર થશે.' : 'This class note will be permanently removed.', function () {
          global.SS_STORE.deleteRow('cls_notes', id);
          global.SS_UI.showToast(gu ? 'નોંધ દૂર થઈ.' : 'Deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'del-perf') {
        global.SS_UI.openConfirm(gu ? 'વર્ગ મૂલ્યાંકન દૂર કરવું છે?' : 'Delete Class Rating?', gu ? 'આ ગ્રેડિંગ નોંધ દૂર થશે.' : 'Remove this class performance evaluation?', function () {
          global.SS_STORE.deleteRow('cls_performance', id);
          global.SS_UI.showToast(gu ? 'મૂલ્યાંકન દૂર થયું.' : 'Rating deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'toggle-task') {
        const n = (st.cls_notes || []).find(function (x) { return x.id === id; });
        if (n) {
          global.SS_STORE.upsertRow('cls_notes', Object.assign({}, n, { status: n.status === 'DONE' ? 'OPEN' : 'DONE' }));
          refresh();
        }
      }
      else if (act === 'prom-all' && snap) {
        snap.students.forEach(function (s) { promoteSelectedIds.add(s.id); });
        refresh();
      }
      else if (act === 'prom-none') {
        promoteSelectedIds = new Set();
        refresh();
      }
      else if (act === 'run-promote') {
        const targetSel = document.getElementById('cm-prom-target');
        const targetId = targetSel ? targetSel.value : '';
        const targetCls = (st.classes || []).find(function (c) { return c.id === targetId; });
        if (!targetCls || !promoteSelectedIds.size) {
          global.SS_UI.showToast(gu ? 'ઓછામાં ઓછો 1 વિદ્યાર્થી અને લક્ષ્ય ધોરણ પસંદ કરો.' : 'Select at least 1 student and target class.', 'error');
          return;
        }
        global.SS_UI.openConfirm(
          gu ? 'વિદ્યાર્થીઓને પ્રમોટ/ખસેડવા છે?' : 'Move Selected Students?',
          (gu ? (promoteSelectedIds.size + ' વિદ્યાર્થીઓને ' + classNameOf(targetCls, gu) + ' માં ખસેડવામાં આવશે.') : ('Move ' + promoteSelectedIds.size + ' student(s) to ' + classNameOf(targetCls, gu) + '?')),
          function () {
            const srcAy = (st.school && st.school.academic_year) || '2026-27';
            promoteSelectedIds.forEach(function (sid) {
              const stu = (st.students || []).find(function (s) { return s.id === sid; });
              if (stu) {
                const patch = {
                  class_id: targetCls.id,
                  standard: targetCls.standard,
                  division: targetCls.division,
                  stream: targetCls.stream || '',
                  academic_year: targetCls.academic_year || stu.academic_year
                };
                if (Number(targetCls.standard) > Number(stu.standard) && global.SS_OPS_CALC && global.SS_OPS_CALC.computeStudentPrevYearSnapshot) {
                  const py = global.SS_OPS_CALC.computeStudentPrevYearSnapshot(st, stu, srcAy);
                  if (py.attendanceText) patch.prev_year_attendance = py.attendanceText;
                  if (py.pctText) patch.prev_year_pct = py.pctText;
                }
                global.SS_STORE.upsertRow('students', Object.assign({}, stu, patch));
              }
            });
            const cnt = promoteSelectedIds.size;
            promoteSelectedIds = new Set();
            global.SS_UI.showToast(gu ? (cnt + ' વિદ્યાર્થીઓ સફળતાપૂર્વક ખસેડાયા!') : (cnt + ' students moved!'), 'success');
            refresh();
          }
        );
      }
      else if (act === 'pdf-roster' && snap) {
        await global.SS_OPS_PDF.exportClassRosterPdf(snap, st.school, lang);
      }
      else if (act === 'pdf-perf' && selectedClassId) {
        const pf = global.SS_OPS_CALC.computeClassPerformanceSummary(st, selectedClassId);
        await global.SS_OPS_PDF.exportClassPerformancePdf(pf, st.school, lang);
      }
      else if (act === 'xl-roster' && snap) {
        if (global.SS_EXCEL && global.SS_EXCEL.exportClassRosterWorkbook) {
          global.SS_EXCEL.exportClassRosterWorkbook(snap, lang);
        }
      }
      else if (act === 'pdf-logs' && snap) {
        const stuMap = {};
        (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
        await global.SS_OPS_PDF.exportClassLogsPdf(snap.notes.filter(function (n) { return n.entry_type !== 'TASK'; }), snap.cls, st.school, lang, stuMap);
      }
    });
  }

  global.SS_MOD_CLASS_MGMT = { render: render };
})(window);
