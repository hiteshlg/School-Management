// Phase 8 v1.2.0
/* ==========================================================================
   MODULE 9: CLASS MANAGEMENT (#14 — ક્લાસ મેનેજમેન્ટ)
   4 Sub-Tabs:
     1. Roster & Roll Nos (Class Teacher assign, inline Roll edit, Auto-Assign, PDF/Excel)
     2. Homework, Behaviour & Parent Calls (Student-linked logs + Call/WhatsApp + PDF)
     3. Class Tasks (Classroom action checklist with priority & Done toggle)
     4. Year-End Promote / Shuffle (Safe batch promotion & division transfer)
   ========================================================================== */
(function (global) {
  'use strict';

  let activeTab = 'roster'; // roster | logs | tasks | promote
  let selectedClassId = '';
  let logTypeFilter = 'ALL';
  let promoteSelectedIds = new Set();
  let lastPromoteClassId = '';
  let hostEl = null;

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }

  function classNameOf(cls, gu) {
    return global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(cls, gu) : ('Std ' + cls.standard + '-' + cls.division);
  }

  function ensureClass(st) {
    const classes = (st && st.classes) || [];
    if (!selectedClassId || !classes.some(function (c) { return c.id === selectedClassId; })) {
      selectedClassId = (classes[0] && classes[0].id) || '';
    }
    if (lastPromoteClassId !== selectedClassId) {
      promoteSelectedIds = new Set();
      lastPromoteClassId = selectedClassId;
    }
  }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  function render(container) {
    hostEl = container;
    const st = global.SS_STORE.getState();
    if (!st) return;
    ensureClass(st);

    const gu = isGu();
    const classes = st.classes || [];
    const snap = selectedClassId ? global.SS_OPS_CALC.computeClassMgmtSnapshot(st, selectedClassId) : null;

    const tabs = [
      { id: 'roster',  icon: '👥', label: gu ? 'વર્ગ યાદી & રોલ નં.' : 'Roster & Roll Nos', count: snap ? snap.students.length : 0 },
      { id: 'logs',    icon: '📓', label: gu ? 'હોમવર્ક / વર્તન / કોલ' : 'Logs & Parent Calls', count: snap ? snap.notes.filter(function (n) { return n.entry_type !== 'TASK'; }).length : 0 },
      { id: 'tasks',   icon: '☑️', label: gu ? 'ક્લાસ કાર્યો' : 'Class Tasks', count: snap ? snap.openTasks.length : 0 },
      { id: 'promote', icon: '🎓', label: gu ? 'પ્રમોશન / ફેરબદલ' : 'Promote / Transfer' }
    ];

    let body = '';
    if (!classes.length) {
      body = '<div class="empty-inline-box"><div style="font-size:28px;">🏫</div><strong>' + (gu ? 'હજુ કોઈ ધોરણ ઉમેરેલ નથી' : 'No classes configured yet') + '</strong><span class="field-hint">' + (gu ? 'પહેલા સ્ટાફ અને વિષય વિભાગમાં ધોરણ 9–12 બનાવો.' : 'Create Classes 9–12 in Staff & Subject first.') + '</span><button type="button" class="btn btn-primary btn-sm" data-nav="staff">' + (gu ? 'સ્ટાફ અને વિષય ખોલો' : 'Open Staff & Subject') + '</button></div>';
    } else if (activeTab === 'roster') {
      body = buildRosterHtml(st, snap, gu);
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

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="hero-banner">' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>🏫</span><span>' + (gu ? 'ક્લાસ મેનેજમેન્ટ (વર્ગ સંચાલન)' : 'Class & Division Management') + '</span></h2>' +
                '<p class="hero-banner-sub">' + (gu ? 'રોલ નંબર ગોઠવણી, વર્ગ શિક્ષક, હોમવર્ક, વર્તન નોંધ, વાલી સંપર્ક અને વર્ષાંત પ્રમોશન.' : 'Roll numbering, class teacher assignment, homework, behaviour notes, parent calls & safe promotion.') + '</p>' +
              '</div>' +
              (classes.length
                ? ('<select id="cm-cls-select" class="select-control" style="height:36px;width:auto;min-width:140px;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;">' +
                    classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === selectedClassId ? ' selected' : '') + '>' + esc(classNameOf(c, gu)) + '</option>'; }).join('') +
                  '</select>')
                : '') +
            '</div>' +
            (snap
              ? ('<div class="hero-pills-row">' +
                  '<span class="hero-chip">' + esc(rollStatus) + '</span>' +
                  '<span class="hero-chip">👨‍🏫 ' + esc(snap.teacher ? pickBi(snap.teacher.name_en, snap.teacher.name_gu) : (gu ? 'વર્ગ શિક્ષક બાકી' : 'No Class Teacher')) + '</span>' +
                  '<button type="button" class="hero-chip" data-cm-act="open-note" data-val="PARENT_CALL" style="cursor:pointer;background:rgba(20,145,135,0.4);">📞 ' + (gu ? 'વાલી કોલ નોંધો' : 'Log Parent Call') + '</button>' +
                '</div>')
              : '') +
          '</div>' +
        '</div>' +

        (snap
          ? ('<div class="grid-kpi">' +
              '<div class="kpi-card accent-navy"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'ચાલુ વિદ્યાર્થી' : 'Class Strength') + '</span><span class="kpi-emoji-badge kpi-bg-navy">👥</span></div><div class="kpi-value fin-num">' + snap.students.length + '</div><div class="kpi-sub">' + (gu ? 'કુમાર: ' : 'Boys: ') + snap.boys + ' • ' + (gu ? 'કન્યા: ' : 'Girls: ') + snap.girls + '</div></div>' +
              '<div class="kpi-card accent-teal"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'ચાલુ માસ હાજરી %' : 'Month Att. %') + '</span><span class="kpi-emoji-badge kpi-bg-teal">✅</span></div><div class="kpi-value fin-num">' + (snap.monthAtt && snap.monthAtt.classAvgPct !== null ? (snap.monthAtt.classAvgPct + '%') : '—') + '</div><div class="kpi-sub">' + (gu ? 'નોંધાયેલ દિવસ: ' : 'Marked Days: ') + (snap.monthAtt ? snap.monthAtt.markedWorkingDays : 0) + '</div></div>' +
              '<div class="kpi-card accent-blue"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'જાતિવાર સંખ્યા' : 'Category Split') + '</span><span class="kpi-emoji-badge kpi-bg-blue">📊</span></div><div class="kpi-value fin-num" style="font-size:15.5px;padding-top:6px;">SC ' + snap.catCount.SC + ' • ST ' + snap.catCount.ST + '</div><div class="kpi-sub">OBC ' + snap.catCount.OBC + ' • GEN ' + snap.catCount.GEN + '</div></div>' +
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
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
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
        '<td class="text-center"><button type="button" class="btn btn-soft btn-sm" data-cm-act="open-note-stu" data-id="' + esc(s.id) + '">➕ ' + (gu ? 'નોંધ / કોલ' : 'Note') + '</button></td>' +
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
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">' + (gu ? 'રોલ નં.' : 'Roll No') + '</th><th>GR</th><th>' + (gu ? 'વિદ્યાર્થીનું નામ' : 'Student Name') + '</th><th>' + (gu ? 'વાલી મોબાઇલ' : 'Parent Mobile') + '</th><th class="text-center">' + (gu ? 'નોંધ' : 'Log') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:26px;">👥</div><strong>' + (gu ? 'આ ધોરણમાં કોઈ ચાલુ વિદ્યાર્થી નથી' : 'No active students in this class') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 2: HOMEWORK, CLASS LOG, BEHAVIOUR & PARENT CALLS ---------- */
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

  /* ---------- SUB-TAB 3: CLASS TASKS ---------- */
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

  /* ---------- SUB-TAB 4: SAFE BATCH PROMOTION / DIVISION TRANSFER ---------- */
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

      if (act === 'tab') { activeTab = val; refresh(); }
      else if (act === 'filter-log') { logTypeFilter = val; refresh(); }
      else if (act === 'open-autoroll' && snap) { openAutoRollModal(snap); }
      else if (act === 'open-note') { openNoteModal(val || 'LOG', ''); }
      else if (act === 'open-note-stu') { openNoteModal('PARENT_CALL', id); }
      else if (act === 'del-note') {
        global.SS_STORE.deleteRow('cls_notes', id);
        global.SS_UI.showToast(gu ? 'નોંધ દૂર થઈ.' : 'Deleted.', 'info');
        refresh();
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
            promoteSelectedIds.forEach(function (sid) {
              const stu = (st.students || []).find(function (s) { return s.id === sid; });
              if (stu) {
                global.SS_STORE.upsertRow('students', Object.assign({}, stu, {
                  class_id: targetCls.id,
                  standard: targetCls.standard,
                  division: targetCls.division,
                  stream: targetCls.stream || '',
                  academic_year: targetCls.academic_year || stu.academic_year
                }));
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
