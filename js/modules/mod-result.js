/* ==========================================================================
   MODULE 5: RESULT, SECTION-FIRST MARKS, COMPARISON, DIAGNOSTICS & જાતિવાર પરિણામ
   Strictly independent from Exam Planning (res_exam_plans).
   Zero scattered PDF/Excel buttons — all downloads live centrally in Reports!
   ========================================================================== */
(function (global) {
  'use strict';

  let activeExamType = 'term1'; // 'term1' | 'term2' | 'annual'
  let viewMode = 'hub';         // 'hub' | 'section'
  let activeSubTab = 'entry';   // 'entry' | 'ledger' | 'compare' | 'diag' | 'category'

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
  let selectedClassId = '';
  let selectedSubjectId = '';
  let cmpSubjectFilter = 'overall';
  let catScope = 'class';       // 'class' | 'school'

  function getCalc()   { return global.SS_RES_CALC; }
  function getExCalc() { return global.SS_EXAM_CALC; }

  function getResultLockKey(st, examType) {
    const ay = (st && st.school && st.school.academic_year) || '2026-27';
    return ay + '|' + (examType || activeExamType);
  }

  function isResultLocked(st, examType) {
    const locks = st && st.school && st.school.exam_titles && st.school.exam_titles._result_locks;
    const key = getResultLockKey(st, examType);
    return Boolean(locks && locks[key] && locks[key].locked);
  }

  function setResultLocked(st, examType, locked) {
    const curTitles = Object.assign({}, (st && st.school && st.school.exam_titles) || {});
    const locks = Object.assign({}, curTitles._result_locks || {});
    const key = getResultLockKey(st, examType);
    locks[key] = { locked: Boolean(locked), updated_at: new Date().toISOString() };
    curTitles._result_locks = locks;
    global.SS_STORE.updateSchool({ exam_titles: curTitles });
  }

  function render(container) {
    ensureUnifiedTileStyles();
    const { esc, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const st = global.SS_STORE.getState();
    if (!st) return;

    const classes = st.classes || [];
    const exCalc = getExCalc();

    if (!selectedClassId || !classes.some(function (c) { return c.id === selectedClassId; })) {
      selectedClassId = (classes[0] && classes[0].id) || '';
    }

    const activeCls = classes.find(function (c) { return c.id === selectedClassId; });
    const mappedSubs = activeCls ? getCalc().getClassMappedSubjects(st, activeCls, activeExamType) : [];
    const clsStuCnt = activeCls ? exCalc.getActiveStudentsForClass(st, activeCls).length : 0;

    if (!selectedSubjectId || !mappedSubs.some(function (s) { return s.subject.id === selectedSubjectId; })) {
      selectedSubjectId = (mappedSubs[0] && mappedSubs[0].subject.id) || '';
    }

    const tabs = [
      { id: 'entry',    icon: '✍️', color: '#1E3A5F', label: isGu ? 'વિભાગવાર ગુણ એન્ટ્રી' : 'Section-First Entry', pill: mappedSubs.length + (isGu ? ' વિષય' : ' Subjects') },
      { id: 'ledger',   icon: '📊', color: '#0F766E', label: isGu ? 'વર્ગ પરિણામપત્રક' : 'Class Ledger', pill: clsStuCnt + (isGu ? ' વિદ્યાર્થી' : ' Students') },
      { id: 'compare',  icon: '📈', color: '#2563EB', label: isGu ? 'પરીક્ષા સરખામણી' : 'Exam Comparison', pill: isGu ? 'T1 • T2 • વાર્ષિક' : 'T1 • T2 • Annual' },
      { id: 'diag',     icon: '🎯', color: '#D97706', label: isGu ? 'નિદાન અને ઉપચાર' : 'Diagnostics & Remedial', pill: isGu ? 'વિભાગ A–E' : 'Sections A–E' },
      { id: 'category', icon: '🏛️', color: '#7C3AED', label: isGu ? 'જાતિવાર પરિણામ' : 'Category Result', pill: 'GEN • SC • ST • OBC' }
    ];

    const examSelHtml =
      '<select id="res-exam-sel" class="ss-ws-select" style="min-width:130px;">' +
        exCalc.EXAM_TYPES.map(function (et) {
          return '<option value="' + et.key + '"' + (activeExamType === et.key ? ' selected' : '') + '>🏆 ' + esc(isGu ? et.gu : et.en) + '</option>';
        }).join('') +
      '</select>';

    const clsSelHtml = classes.length
      ? ('<select id="res-class-sel" class="ss-ws-select" style="min-width:120px;">' +
          classes.map(function (c) {
            return '<option value="' + esc(c.id) + '"' + (c.id === selectedClassId ? ' selected' : '') + '>🏫 ' + esc(exCalc.classLabel(c, isGu)) + '</option>';
          }).join('') +
        '</select>')
      : '';

    if (viewMode === 'hub') {
      const tilesHtml = tabs.map(function (tb) {
        return '<button type="button" class="ss-hub-tile" data-res-open="' + tb.id + '">' +
          '<div class="ss-hub-circle" style="background:' + tb.color + ';">' + tb.icon + '</div>' +
          '<div class="ss-hub-name">' + esc(tb.label) + '</div>' +
          '<div class="ss-hub-pill">' + esc(tb.pill) + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-md">' +
          '<div class="ss-ws-bar">' +
            '<h2 class="ss-ws-title hide-mob"><span>🏆</span><span>' + (isGu ? 'પરિણામ અને વિશ્લેષણ' : 'Result & Analytics') + '</span></h2>' +
            '<div class="ss-ws-controls full-mob">' + examSelHtml + clsSelHtml + '</div>' +
          '</div>' +
          (!classes.length
            ? ('<div class="empty-inline-box"><div style="font-size:32px;">🏆</div><div style="font-weight:700;color:var(--navy-800);">' +
                (isGu ? 'પરિણામ માટે પહેલા "સ્ટાફ અને વિષય" માં ધોરણ અને વિષયો ઉમેરો' : 'Add Classes & Map Subjects in Staff & Subject first') +
                '</div><button type="button" class="btn btn-teal btn-sm" style="margin-top:8px;" data-nav="staff">👨‍🏫 ' + (isGu ? 'સ્ટાફ અને વિષય ખોલો' : 'Open Staff & Subject') + '</button></div>')
            : ('<div class="card">' +
                '<div class="card-head">' +
                  '<div><h3 class="card-title"><span>📚</span><span>' + (isGu ? 'પરિણામ વિભાગ પસંદ કરો (' + tabs.length + ')' : 'Select Result Section (' + tabs.length + ')') + '</span></h3></div>' +
                  (activeCls ? '<span class="badge badge-teal">' + esc(exCalc.classLabel(activeCls, isGu)) + '</span>' : '') +
                '</div>' +
                '<div class="card-pad"><div class="ss-hub-grid">' + tilesHtml + '</div></div>' +
              '</div>')) +
        '</div>';

      bindEvents(container, st, activeCls, mappedSubs, isGu);
      return;
    }

    let bodyHtml = '';
    if (!classes.length) {
      bodyHtml = '<div class="empty-inline-box"><div style="font-size:32px;">🏆</div><div style="font-weight:700;color:var(--navy-800);">' +
        (isGu ? 'પરિણામ માટે પહેલા "સ્ટાફ અને વિષય" માં ધોરણ અને વિષયો ઉમેરો' : 'Add Classes & Map Subjects in Staff & Subject first') +
        '</div><button type="button" class="btn btn-teal btn-sm" style="margin-top:8px;" data-nav="staff">👨‍🏫 ' + (isGu ? 'સ્ટાફ અને વિષય ખોલો' : 'Open Staff & Subject') + '</button></div>';
    } else if (activeSubTab === 'entry') {
      bodyHtml = renderMarksEntryTab(st, activeCls, mappedSubs, isGu, esc);
    } else if (activeSubTab === 'ledger') {
      bodyHtml = renderLedgerTab(st, activeCls, isGu, esc);
    } else if (activeSubTab === 'compare') {
      bodyHtml = renderCompareTab(st, activeCls, mappedSubs, isGu, esc);
    } else if (activeSubTab === 'diag') {
      bodyHtml = renderDiagnosticsTab(st, activeCls, mappedSubs, isGu, esc);
    } else {
      bodyHtml = renderCategoryTab(st, activeCls, isGu, esc);
    }

    container.innerHTML =
      '<div class="stack-md">' +
        '<div class="ss-ws-bar">' +
          '<div class="ss-ws-controls full-mob" style="flex:1;">' +
            '<button type="button" id="btn-res-back-hub" class="btn btn-white-hero btn-sm" style="white-space:nowrap;flex-shrink:0;">← ' + (isGu ? 'પરિણામ મેનુ' : 'Result Menu') + '</button>' +
            clsSelHtml + examSelHtml +
            '<button type="button" id="btn-res-lock-toggle" class="btn ' + (isResultLocked(st, activeExamType) ? 'btn-danger-soft' : 'btn-white-hero') + ' btn-sm" style="white-space:nowrap;flex-shrink:0;" title="' + (isGu ? 'પ્રકાશિત પરિણામ લોક/અનલોક કરો' : 'Lock/Unlock Published Result') + '">' +
              (isResultLocked(st, activeExamType) ? ('🔒 ' + (isGu ? 'લોક છે' : 'Locked')) : ('🔓 ' + (isGu ? 'લોક કરો' : 'Lock'))) +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="ss-sec-bar">' +
          '<select id="res-sec-switch" class="ss-sec-select">' +
            tabs.map(function (tb) { return '<option value="' + tb.id + '"' + (tb.id === activeSubTab ? ' selected' : '') + '>' + tb.icon + ' ' + esc(tb.label) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        bodyHtml +
      '</div>';

    bindEvents(container, st, activeCls, mappedSubs, isGu);
  }

  /* ========================================================================
     SUB-TAB 1: SECTION-FIRST MARKS ENTRY (A-E + DIRECT FALLBACK + 0.5 STEP)
     ======================================================================== */
  function renderMarksEntryTab(st, cls, mappedSubs, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const calc = getCalc();
    const exCalc = getExCalc();
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const students = exCalc.getActiveStudentsForClass(st, cls);

    if (!mappedSubs.length) {
      return '<div class="empty-inline-box"><div style="font-size:28px;">📚</div><div style="font-weight:700;color:var(--navy-800);">' +
        (isGu ? 'આ ધોરણમાં કોઈ વિષય મેપ કરેલ નથી' : 'No subjects mapped to this class') +
        '</div><button type="button" class="btn btn-teal btn-sm" style="margin-top:8px;" data-nav="staff">⚙️ ' + (isGu ? 'વિષયો મેપ કરો' : 'Map Subjects') + '</button></div>';
    }
    if (!students.length) {
      return '<div class="empty-inline-box"><div style="font-size:28px;">🗂️</div><div style="font-weight:700;color:var(--navy-800);">' +
        (isGu ? 'આ ધોરણમાં કોઈ ચાલુ GR વિદ્યાર્થી નથી' : 'No Active GR students in this class') +
        '</div><button type="button" class="btn btn-teal btn-sm" style="margin-top:8px;" data-nav="gr">➕ ' + (isGu ? 'GR માં વિદ્યાર્થી ઉમેરો' : 'Add Students in GR') + '</button></div>';
    }

    const activeSpec = mappedSubs.find(function (s) { return s.subject.id === selectedSubjectId; }) || mappedSubs[0];
    const isSecMode = activeSpec.rule.mode === 'sections' && activeSpec.enabledSections.length > 0;
    const hasInternal = activeExamType === 'annual' && activeSpec.internalMax > 0;

    // Subject selector pills with live progress counts
    const subPillsHtml = '<div class="btn-row">' + mappedSubs.map(function (sp) {
      let filled = 0;
      students.forEach(function (stu) {
        const mr = calc.findMarkRow(st, ay, activeExamType, stu.id, sp.subject.id);
        const ev = calc.evaluateSubjectMark(mr, sp, activeExamType, st.school);
        if (ev.status === 'entered' || ev.status === 'absent') filled++;
      });
      const isAct = sp.subject.id === activeSpec.subject.id;
      const done = filled === students.length && students.length > 0;
      return '<button type="button" class="filter-chip ' + (isAct ? 'active' : (done ? 'done' : '')) + '" data-res-sub="' + esc(sp.subject.id) + '">' +
        '<span>' + esc(pickBi(sp.subject.name_en, sp.subject.name_gu)) + '</span>' +
        '<span style="font-size:10.5px;opacity:0.85;">(' + filled + '/' + students.length + ')</span>' +
      '</button>';
    }).join('') + '</div>';

    // Check if Exam Planning has attendance data for this exam (optional helper button)
    const examPlan = (st.res_exam_plans || []).find(function (p) { return p.academic_year === ay && p.exam_type === activeExamType; });
    const hasExamAtt = Boolean(examPlan && examPlan.exam_attendance && Object.keys(examPlan.exam_attendance).length > 0);

    // Build Spreadsheet Rows
    const rowsHtml = students.map(function (stu) {
      const mRow = calc.findMarkRow(st, ay, activeExamType, stu.id, activeSpec.subject.id);
      const ev = calc.evaluateSubjectMark(mRow, activeSpec, activeExamType, st.school);
      const resLocked = isResultLocked(st, activeExamType);
      const dis = (ev.isAbsent || resLocked) ? ' disabled' : '';

      const secInputsHtml = isSecMode
        ? activeSpec.enabledSections.map(function (sec) {
            const val = (mRow && mRow[sec.col] !== null && mRow[sec.col] !== undefined) ? mRow[sec.col] : '';
            return '<td class="text-center" style="padding:6px 4px;">' +
              '<input type="number" step="0.5" min="0" max="' + sec.max + '" class="res-mark-inp" data-stu="' + esc(stu.id) + '" data-field="' + sec.col + '" data-max="' + sec.max + '" value="' + esc(val) + '"' + dis + ' placeholder="—" />' +
            '</td>';
          }).join('')
        : '<td class="text-center" style="padding:6px 4px;">' +
            '<input type="number" step="0.5" min="0" max="' + activeSpec.writtenMax + '" class="res-mark-inp res-mark-wide" data-stu="' + esc(stu.id) + '" data-field="direct_obtained" data-max="' + activeSpec.writtenMax + '" value="' + esc((mRow && mRow.direct_obtained !== null && mRow.direct_obtained !== undefined) ? mRow.direct_obtained : '') + '"' + dis + ' placeholder="—" />' +
          '</td>';

      const intInputHtml = hasInternal
        ? '<td class="text-center" style="padding:6px 4px;">' +
            '<input type="number" step="0.5" min="0" max="' + activeSpec.internalMax + '" class="res-mark-inp" data-stu="' + esc(stu.id) + '" data-field="internal_obtained" data-max="' + activeSpec.internalMax + '" value="' + esc((mRow && mRow.internal_obtained !== null && mRow.internal_obtained !== undefined) ? mRow.internal_obtained : '') + '"' + dis + ' placeholder="—" />' +
          '</td>'
        : '';

      const totalDisplay = ev.isAbsent ? 'AB' : calc.fmtNum(ev.totalObt);
      const pctDisplay = ev.pct !== null ? (ev.pct.toFixed(1) + '%') : '—';
      const tierBadge = '<span class="res-tier-pill" style="background:' + ev.tier.bg + ';color:' + ev.tier.color + ';">' + esc(ev.tier.icon + ' ' + (isGu ? ev.tier.gu : ev.tier.en)) + '</span>';

      return '<tr id="res-row-' + esc(stu.id) + '" class="' + (ev.isAbsent ? 'res-row-ab' : '') + '">' +
        '<td class="text-center" style="font-weight:700;color:var(--navy-800);white-space:nowrap;">' + esc(stu.roll_no || '—') + '<div style="font-size:10px;color:var(--text-muted);font-weight:500;">GR ' + esc(stu.gr_no) + '</div></td>' +
        '<td style="min-width:155px;"><strong style="color:var(--text-main);">' + esc(isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) + '</strong></td>' +
        '<td class="text-center"><button type="button" class="res-ab-btn ' + (ev.isAbsent ? 'is-ab' : '') + '" data-res-ab="' + esc(stu.id) + '"' + (resLocked ? ' disabled' : '') + '>AB</button></td>' +
        secInputsHtml +
        intInputHtml +
        '<td class="text-center" id="res-tot-' + esc(stu.id) + '" style="font-weight:700;color:' + (ev.passed === false ? 'var(--danger-700)' : 'var(--navy-800)') + ';">' + esc(totalDisplay) + '</td>' +
        '<td class="text-center" id="res-pct-' + esc(stu.id) + '" style="font-size:12.5px;font-weight:600;">' + esc(pctDisplay) + '</td>' +
        '<td class="text-center" id="res-grd-' + esc(stu.id) + '"><strong>' + esc(ev.grade) + '</strong></td>' +
        '<td class="text-center" id="res-tier-' + esc(stu.id) + '">' + tierBadge + '</td>' +
        '<td style="min-width:170px;"><input type="text" class="res-rem-inp" data-stu="' + esc(stu.id) + '" value="' + esc(ev.remark || '') + '"' + (resLocked ? ' disabled' : '') + ' placeholder="' + (isGu ? 'વિષય નોંધ...' : 'Subject remark...') + '" /></td>' +
      '</tr>';
    }).join('');

    const examLockedNow = isResultLocked(st, activeExamType);
    return (
      '<div class="stack-lg">' +
        (examLockedNow
          ? '<div class="tt-banner tt-banner-err"><span>🔒 ' +
              (isGu ? 'આ પરીક્ષાનું પરિણામ ફાઇનલ લોક કરેલ છે — ભૂલથી ગુણ બદલાય નહીં તે માટે એન્ટ્રી બંધ છે. ફેરફાર કરવા ઉપરનું "🔒 લોક છે" બટન દબાવી અનલોક કરો.'
                    : 'This exam result is finalised & locked to prevent accidental mark edits. Click "Locked" above to unlock.') +
            '</span></div>'
          : '') +
        '<div class="card"><div class="card-pad stack-md">' +
          '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
            '<div style="font-size:13px;font-weight:700;color:var(--navy-800);">📚 ' + (isGu ? 'વિષય પસંદ કરો:' : 'Select Subject:') + '</div>' +
            '<div class="btn-row">' +
              '<span class="badge badge-navy">' + (isSecMode ? (isGu ? 'વિભાગવાર (A–E)' : 'Section-First (A–E)') : (isGu ? 'સીધા કુલ ગુણ' : 'Direct Mode')) + ' • ' + (isGu ? 'કુલ: ' : 'Max: ') + activeSpec.totalMax + ' • ' + (isGu ? 'પાસ: ' : 'Pass: ') + activeSpec.passMarks + '</span>' +
              '<button type="button" id="btn-res-autofill-rem" class="chip-preset">✨ ' + (isGu ? 'ઓટો-નોંધ ભરો' : 'Auto-Fill Remarks') + '</button>' +
              (hasExamAtt ? '<button type="button" id="btn-res-import-ab" class="chip-preset">📥 ' + (isGu ? 'પરીક્ષા હાજરીમાંથી AB લાવો' : 'Sync AB from Exam') + '</button>' : '') +
            '</div>' +
          '</div>' +
          subPillsHtml +
        '</div></div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>✍️</span><span>' + esc(exCalc.classLabel(cls, isGu)) + ' — ' + esc(pickBi(activeSpec.subject.name_en, activeSpec.subject.name_gu)) + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? '0.5 ગુણ માન્ય છે • ખાલી બોક્સ = દાખલ બાકી, 0 = શૂન્ય ગુણ, AB = ગેરહાજર • Enter દબાવી નીચેની હરોળમાં જાઓ.' : 'Supports 0.5 marks • Blank = Pending, 0 = Zero, AB = Absent • Press Enter/ArrowDown to move quickly.') + '</p></div>' +
          '</div>' +
          '<div class="card-pad"><div class="table-wrap"><table class="data-table" style="min-width:760px;"><thead><tr>' +
            '<th class="text-center" style="width:66px;">' + (isGu ? 'રોલ/GR' : 'Roll/GR') + '</th>' +
            '<th>' + (isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name') + '</th>' +
            '<th class="text-center" style="width:56px;">AB</th>' +
            (isSecMode
              ? activeSpec.enabledSections.map(function (sec) {
                  return '<th class="text-center" style="min-width:74px;"><div>Sec ' + sec.key + ' / ' + sec.max + '</div><div style="font-size:10px;font-weight:500;color:var(--text-muted);">' + esc(sec.tag.slice(0, 14)) + '</div></th>';
                }).join('')
              : '<th class="text-center" style="min-width:92px;">' + (isGu ? 'લેખિત' : 'Obtained') + ' / ' + activeSpec.writtenMax + '</th>') +
            (hasInternal ? '<th class="text-center" style="min-width:80px;">' + (isGu ? 'આંતરિક' : 'Int.') + ' / ' + activeSpec.internalMax + '</th>' : '') +
            '<th class="text-center" style="width:68px;">' + (isGu ? 'કુલ' : 'Total') + '/' + activeSpec.totalMax + '</th>' +
            '<th class="text-center" style="width:64px;">%</th>' +
            '<th class="text-center" style="width:54px;">' + (isGu ? 'ગ્રેડ' : 'Gr') + '</th>' +
            '<th class="text-center" style="width:105px;">' + (isGu ? 'સ્તર' : 'Tier') + '</th>' +
            '<th>' + (isGu ? 'શિક્ષક નોંધ' : 'Remark') + '</th>' +
          '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 2: CLASS CONSOLIDATED RESULT LEDGER + ATTENDANCE & META MODAL
     ======================================================================== */
  function renderLedgerTab(st, cls, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const calc = getCalc();
    const res = calc.computeClassResult(st, cls.id, activeExamType);
    const sm = res.summary;

    const tableHtml = res.rows.length
      ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th class="text-center">' + (isGu ? 'રોલ' : 'Roll') + '</th>' +
          '<th>' + (isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name') + '</th>' +
          res.partASubjects.map(function (sp) {
            return '<th class="text-center"><div>' + esc(pickBi(sp.subject.name_en, sp.subject.name_gu).slice(0, 10)) + '</div><div style="font-size:10px;font-weight:500;color:var(--text-muted);">/' + sp.totalMax + '</div></th>';
          }).join('') +
          res.partBSubjects.map(function (sp) {
            return '<th class="text-center" style="background:#FFFBEB;"><div>' + esc(pickBi(sp.subject.name_en, sp.subject.name_gu).slice(0, 8)) + '</div><div style="font-size:9.5px;color:#92400E;">Part B</div></th>';
          }).join('') +
          '<th class="text-center">' + (isGu ? 'કુલ' : 'Total') + '</th>' +
          '<th class="text-center">%</th>' +
          '<th class="text-center">' + (isGu ? 'ગ્રેડ' : 'Gr') + '</th>' +
          '<th class="text-center">' + (isGu ? 'ક્રમ' : 'Rank') + '</th>' +
          '<th class="text-center">' + (isGu ? 'હાજરી' : 'Att.') + '</th>' +
          '<th class="text-right">' + (isGu ? 'વિગત' : 'View') + '</th>' +
        '</tr></thead><tbody>' +
        res.rows.map(function (r) {
          const attTxt = r.meta && r.meta.present_days != null && r.meta.working_days != null
            ? (r.meta.present_days + '/' + r.meta.working_days) : '—';
          const badgeCls = r.overallStatus === 'pass' ? 'badge-success' : (r.overallStatus === 'fail' || r.overallStatus === 'absent' ? 'badge-danger' : 'badge-muted');
          return '<tr>' +
            '<td class="text-center"><strong>' + esc(r.student.roll_no || '—') + '</strong></td>' +
            '<td><strong>' + esc(isGu ? (r.student.full_name_gu || r.student.full_name_en) : (r.student.full_name_en || r.student.full_name_gu)) + '</strong><div style="font-size:11px;color:var(--text-muted);">GR ' + esc(r.student.gr_no) + '</div></td>' +
            res.partASubjects.map(function (sp) {
              const ev = r.subResults[sp.subject.id];
              const bad = ev && (ev.status === 'absent' || (ev.status === 'entered' && !ev.passed));
              return '<td class="text-center" style="color:' + (bad ? 'var(--danger-700)' : 'inherit') + ';font-weight:' + (bad ? '700' : '500') + ';">' + (ev && ev.status === 'absent' ? 'AB' : calc.fmtNum(ev && ev.totalObt)) + '</td>';
            }).join('') +
            res.partBSubjects.map(function (sp) {
              const ev = r.subResults[sp.subject.id];
              return '<td class="text-center" style="background:#FFFDF5;font-weight:700;color:var(--teal-700);">' + esc((ev && ev.grade) || '—') + '</td>';
            }).join('') +
            '<td class="text-center"><strong style="color:var(--navy-800);">' + calc.fmtNum(r.partAObt) + '</strong><span style="font-size:10.5px;color:var(--text-muted);">/' + r.partAMax + '</span></td>' +
            '<td class="text-center"><strong>' + (r.pct !== null ? (r.pct.toFixed(1) + '%') : '—') + '</strong></td>' +
            '<td class="text-center"><span class="badge ' + badgeCls + '">' + esc(r.grade) + '</span></td>' +
            '<td class="text-center"><strong style="color:var(--teal-700);">' + (r.rank ? ('#' + r.rank) : '—') + '</strong></td>' +
            '<td class="text-center"><button type="button" class="btn btn-soft btn-sm" style="padding:3px 8px;font-size:11px;" data-res-meta="' + esc(r.student.id) + '">' + esc(attTxt) + '</button></td>' +
            '<td class="text-right"><button type="button" class="btn btn-outline btn-sm" data-res-preview="' + esc(r.student.id) + '">👁️</button></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<div class="empty-inline-box">' + (isGu ? 'આ ધોરણમાં કોઈ વિદ્યાર્થી નથી.' : 'No students in this class.') + '</div>';

    return (
      '<div class="stack-lg">' +
        '<div class="grid-kpi">' +
          '<div class="kpi-card accent-navy"><div class="kpi-label">' + (isGu ? 'કુલ / ઉપસ્થિત' : 'Total / Appeared') + '</div><div class="kpi-value">' + sm.total + ' <span style="font-size:14px;color:var(--text-muted);">(' + sm.appeared + ')</span></div></div>' +
          '<div class="kpi-card accent-teal"><div class="kpi-label">' + (isGu ? 'ઉત્તીર્ણ (Pass %)' : 'Passed (Pass %)') + '</div><div class="kpi-value" style="color:var(--success-700);">' + sm.passed + ' <span style="font-size:14px;">(' + sm.passPct + '%)</span></div></div>' +
          '<div class="kpi-card accent-blue"><div class="kpi-label">' + (isGu ? 'વર્ગ સરેરાશ %' : 'Class Average %') + '</div><div class="kpi-value">' + sm.avgPct + '%</div></div>' +
          '<div class="kpi-card accent-amber"><div class="kpi-label">' + (isGu ? 'પ્રથમ ક્રમાંક (Topper)' : 'Class Topper (#1)') + '</div><div style="font-size:13.5px;font-weight:700;color:var(--navy-800);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' +
            (sm.topper ? esc((isGu ? (sm.topper.student.full_name_gu || sm.topper.student.full_name_en) : (sm.topper.student.full_name_en || sm.topper.student.full_name_gu)) + ' (' + sm.topper.pct.toFixed(1) + '%)') : '—') +
          '</div></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📊</span><span>' + (isGu ? 'એકત્રિત વર્ગ પરિણામપત્રક' : 'Consolidated Class Result Ledger') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'ગુણપત્રક PDF અને Excel રિપોર્ટ્સ વિભાગમાંથી ડાઉનલોડ કરી શકાશે.' : 'Download Marksheet PDFs & Excel workbooks centrally from Reports.') + '</p></div>' +
            '<button type="button" id="btn-res-bulk-workdays" class="chip-preset">📅 ' + (isGu ? 'બધા માટે કુલ કાર્યદિવસો સેટ કરો' : 'Bulk Set Working Days') + '</button>' +
          '</div>' +
          '<div class="card-pad">' + tableHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 3: CROSS-EXAM COMPARISON (TERM 1 vs TERM 2 vs ANNUAL)
     ======================================================================== */
  function renderCompareTab(st, cls, mappedSubs, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const calc = getCalc();
    const cmp = calc.computeCrossExamComparison(st, cls.id, cmpSubjectFilter);

    const barHtml = function (label, val, color) {
      const w = val !== null ? Math.max(4, Math.min(100, Math.round(val))) : 0;
      return '<div style="display:grid;grid-template-columns:110px 1fr 56px;gap:10px;align-items:center;">' +
        '<span style="font-size:12.5px;font-weight:700;color:var(--navy-800);">' + esc(label) + '</span>' +
        '<div class="progress-track" style="height:14px;"><div class="progress-fill" style="width:' + w + '%;background:' + color + ';"></div></div>' +
        '<strong style="text-align:right;font-size:13px;color:' + color + ';">' + (val !== null ? (val.toFixed(1) + '%') : '—') + '</strong>' +
      '</div>';
    };

    const fmtExCell = function (ex) {
      if (ex.pct === null) return '<span style="color:var(--text-faint);">—</span>';
      return '<strong>' + ex.pct.toFixed(1) + '%</strong><div style="font-size:10.5px;color:var(--text-muted);">' + calc.fmtNum(ex.obt) + ' / ' + ex.max + '</div>';
    };

    return (
      '<div class="stack-lg">' +
        '<div class="card"><div class="card-pad" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
          '<div class="btn-row">' +
            '<label class="field-label" style="margin:0;">' + (isGu ? 'સરખામણી વિષય:' : 'Compare Scope:') + '</label>' +
            '<select id="res-cmp-sub-sel" class="select-control" style="width:auto;min-width:210px;height:38px;font-size:13px;">' +
              '<option value="overall"' + (cmpSubjectFilter === 'overall' ? ' selected' : '') + '>' + (isGu ? 'સમગ્ર પરિણામ (ભાગ-અ કુલ %)' : 'Overall Result (Part A %)') + '</option>' +
              mappedSubs.map(function (sp) {
                return '<option value="' + esc(sp.subject.id) + '"' + (cmpSubjectFilter === sp.subject.id ? ' selected' : '') + '>' + esc(pickBi(sp.subject.name_en, sp.subject.name_gu)) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="btn-row">' +
            '<span class="badge badge-success">↑ ' + (isGu ? 'સુધારો: ' : 'Improved: ') + cmp.improved + '</span>' +
            '<span class="badge badge-muted">→ ' + (isGu ? 'સ્થિર: ' : 'Steady: ') + cmp.steady + '</span>' +
            '<span class="badge badge-danger">↓ ' + (isGu ? 'ઘટાડો: ' : 'Declined: ') + cmp.declined + '</span>' +
          '</div>' +
        '</div></div>' +

        // Class Average Comparison Bars
        '<div class="card">' +
          '<div class="card-head"><h3 class="card-title"><span>📈</span><span>' + (isGu ? 'વર્ગ સરેરાશ સરખામણી (પ્રથમ સત્ર vs દ્વિતીય સત્ર vs વાર્ષિક)' : 'Class Average Progression (Term 1 vs Term 2 vs Annual)') + '</span></h3></div>' +
          '<div class="card-pad stack-md">' +
            barHtml(isGu ? 'પ્રથમ સત્ર' : 'First Term', cmp.avgs.term1, '#1E3A5F') +
            barHtml(isGu ? 'દ્વિતીય સત્ર' : 'Second Term', cmp.avgs.term2, '#0F766E') +
            barHtml(isGu ? 'વાર્ષિક પરીક્ષા' : 'Annual Exam', cmp.avgs.annual, '#D97706') +
          '</div>' +
        '</div>' +

        // Student-by-Student Normalized % Table
        '<div class="card">' +
          '<div class="card-head"><h3 class="card-title"><span>👥</span><span>' + (isGu ? 'વિદ્યાર્થીવાર પ્રગતિ તુલના (% આધારિત)' : 'Student-Wise Progression (% Normalized across differing totals)') + '</span></h3></div>' +
          '<div class="card-pad"><div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th class="text-center">' + (isGu ? 'રોલ' : 'Roll') + '</th>' +
            '<th>' + (isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name') + '</th>' +
            '<th class="text-center">' + (isGu ? 'પ્રથમ સત્ર' : 'First Term') + '</th>' +
            '<th class="text-center">' + (isGu ? 'દ્વિતીય સત્ર' : 'Second Term') + '</th>' +
            '<th class="text-center">' + (isGu ? 'વાર્ષિક' : 'Annual') + '</th>' +
            '<th class="text-center">' + (isGu ? 'ફેરફાર' : 'Delta') + '</th>' +
          '</tr></thead><tbody>' +
          (cmp.rows.map(function (r) {
            const dBadge = r.delta === null
              ? '<span style="color:var(--text-faint);">—</span>'
              : '<span class="badge ' + (r.trend === 'up' ? 'badge-success' : r.trend === 'down' ? 'badge-danger' : 'badge-muted') + '">' +
                  (r.trend === 'up' ? '↑ +' : r.trend === 'down' ? '↓ ' : '→ ') + r.delta.toFixed(1) + '%' +
                '</span>';
            return '<tr>' +
              '<td class="text-center"><strong>' + esc(r.student.roll_no || r.student.gr_no) + '</strong></td>' +
              '<td><strong>' + esc(isGu ? (r.student.full_name_gu || r.student.full_name_en) : (r.student.full_name_en || r.student.full_name_gu)) + '</strong></td>' +
              '<td class="text-center">' + fmtExCell(r.term1) + '</td>' +
              '<td class="text-center">' + fmtExCell(r.term2) + '</td>' +
              '<td class="text-center">' + fmtExCell(r.annual) + '</td>' +
              '<td class="text-center">' + dBadge + '</td>' +
            '</tr>';
          }).join('') || '<tr><td colspan="6" class="text-center">—</td></tr>') +
          '</tbody></table></div></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 4: SECTION-WISE DIAGNOSTICS & REMEDIAL LISTS
     ======================================================================== */
  function renderDiagnosticsTab(st, cls, mappedSubs, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const calc = getCalc();
    if (!mappedSubs.length) return '<div class="empty-inline-box">—</div>';

    const diag = calc.computeSubjectDiagnostics(st, cls.id, selectedSubjectId, activeExamType);
    if (!diag) return '<div class="empty-inline-box">—</div>';

    const subPills = '<div class="btn-row">' + mappedSubs.map(function (sp) {
      return '<button type="button" class="filter-chip ' + (sp.subject.id === selectedSubjectId ? 'active' : '') + '" data-res-sub="' + esc(sp.subject.id) + '">' +
        esc(pickBi(sp.subject.name_en, sp.subject.name_gu)) + '</button>';
    }).join('') + '</div>';

    const secMasteryHtml = diag.sectionStats.length
      ? diag.sectionStats.map(function (sc) {
          const isWeak = sc.avgPct < diag.remThreshold;
          const barCol = isWeak ? '#E11D48' : (sc.avgPct >= 75 ? '#16A34A' : '#0F766E');
          return '<div class="sub-box stack-sm">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '<div><strong style="color:var(--navy-800);">Sec ' + sc.key + ': ' + esc(sc.tag) + '</strong> <span style="font-size:11.5px;color:var(--text-muted);">(' + (isGu ? 'સરેરાશ: ' : 'Avg: ') + calc.fmtNum(sc.avg) + '/' + sc.max + ')</span></div>' +
              '<span class="badge ' + (isWeak ? 'badge-danger' : 'badge-teal') + '">' + sc.avgPct.toFixed(1) + '%</span>' +
            '</div>' +
            '<div class="progress-track" style="height:10px;"><div class="progress-fill" style="width:' + Math.min(100, Math.round(sc.avgPct)) + '%;background:' + barCol + ';"></div></div>' +
            (sc.remedialStudents.length
              ? '<div style="font-size:12px;color:#BE123C;"><strong>⚠ ' + (isGu ? 'ઉપચાર જૂથ (' : 'Remedial Group (') + sc.remedialStudents.length + '): </strong>' +
                  esc(sc.remedialStudents.map(function (x) { return (isGu ? (x.student.full_name_gu || x.student.full_name_en) : (x.student.full_name_en || x.student.full_name_gu)) + ' (' + calc.fmtNum(x.val) + '/' + x.max + ')'; }).join(', ')) +
                '</div>'
              : '<div style="font-size:11.5px;color:var(--success-700);">✅ ' + (isGu ? 'આ વિભાગમાં કોઈ વિદ્યાર્થી ઉપચાર યાદીમાં નથી.' : 'No students below remedial cut-off in this section.') + '</div>') +
          '</div>';
        }).join('')
      : '<div style="font-size:13px;color:var(--text-muted);">' + (isGu ? 'આ વિષય સીધા કુલ ગુણ મોડમાં છે. વિભાગ A–E નિદાન માટે સ્ટાફ અને વિષયમાં વિભાગવાર મોડ ચાલુ કરો.' : 'This subject uses Direct Total mode. Switch to Section-First (A–E) in Staff & Subject for section-level mastery bars.') + '</div>';

    return (
      '<div class="stack-lg">' +
        '<div class="card"><div class="card-pad stack-sm">' +
          '<div style="font-size:12.5px;font-weight:700;color:var(--navy-800);">🎯 ' + (isGu ? 'વિષય પસંદ કરો:' : 'Select Subject for Diagnostics:') + '</div>' +
          subPills +
        '</div></div>' +

        // 4-Tier Distribution Cards
        '<div class="grid-kpi">' +
          '<div class="kpi-card accent-teal"><div class="kpi-label">★ ' + (isGu ? 'ઉત્તમ (Excellent)' : 'Excellent') + '</div><div class="kpi-value" style="color:var(--success-700);">' + diag.tiers.excellent.length + '</div></div>' +
          '<div class="kpi-card accent-blue"><div class="kpi-label">▲ ' + (isGu ? 'સારું (Good)' : 'Good') + '</div><div class="kpi-value" style="color:var(--info-700);">' + diag.tiers.good.length + '</div></div>' +
          '<div class="kpi-card accent-amber"><div class="kpi-label">● ' + (isGu ? 'મધ્યમ (Average)' : 'Average') + '</div><div class="kpi-value" style="color:var(--warn-800);">' + diag.tiers.average.length + '</div></div>' +
          '<div class="kpi-card accent-navy" style="border-top-color:#E11D48;"><div class="kpi-label">⚠ ' + (isGu ? 'ઉપચાર જરૂરી (<' + diag.remThreshold + '%)' : 'Needs Support (<' + diag.remThreshold + '%)') + '</div><div class="kpi-value" style="color:var(--danger-700);">' + diag.tiers.needs_improvement.length + '</div></div>' +
        '</div>' +

        // Section A-E Mastery & Skill-Specific Remedial Groups
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🧩</span><span>' + (isGu ? 'વિભાગવાર (Section A–E) નિદાન અને ઉપચાર જૂથો' : 'Section A–E Skill Mastery & Targeted Remedial Groups') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'વિષય સરેરાશ: ' : 'Subject Avg: ') + '<strong>' + diag.classAvgPct + '%</strong>' +
              (diag.weakestSection ? (' &bull; ' + (isGu ? 'સૌથી નબળો વિભાગ: ' : 'Focus Area: ') + '<strong style="color:var(--danger-700);">Sec ' + diag.weakestSection.key + ' (' + esc(diag.weakestSection.tag) + ' — ' + diag.weakestSection.avgPct + '%)</strong>') : '') + '</p></div>' +
          '</div>' +
          '<div class="card-pad stack-md">' + secMasteryHtml + '</div>' +
        '</div>' +

        // Overall Subject Remedial Priority Table
        '<div class="card">' +
          '<div class="card-head"><h3 class="card-title" style="color:var(--danger-700);">⚠️ ' + (isGu ? 'વિષયવાર ઉપચાર યાદી (Remedial List)' : 'Subject Remedial Priority List') + ' (' + diag.tiers.needs_improvement.length + ')</h3></div>' +
          '<div class="card-pad">' +
            (diag.tiers.needs_improvement.length
              ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Roll</th><th>' + (isGu ? 'વિદ્યાર્થીનું નામ' : 'Student') + '</th><th class="text-center">' + (isGu ? 'ગુણ' : 'Marks') + '</th><th class="text-center">%</th><th>' + (isGu ? 'નોંધ' : 'Remark') + '</th></tr></thead><tbody>' +
                diag.tiers.needs_improvement.map(function (x) {
                  return '<tr><td><strong>' + esc(x.student.roll_no || x.student.gr_no) + '</strong></td>' +
                    '<td><strong>' + esc(isGu ? (x.student.full_name_gu || x.student.full_name_en) : (x.student.full_name_en || x.student.full_name_gu)) + '</strong></td>' +
                    '<td class="text-center" style="color:var(--danger-700);font-weight:700;">' + calc.fmtNum(x.ev.totalObt) + ' / ' + diag.spec.totalMax + '</td>' +
                    '<td class="text-center"><span class="badge badge-danger">' + x.ev.pct.toFixed(1) + '%</span></td>' +
                    '<td style="font-size:12.5px;">' + esc(x.ev.remark || '—') + '</td></tr>';
                }).join('') + '</tbody></table></div>'
              : '<div style="text-align:center;padding:16px;color:var(--success-700);font-weight:600;">✅ ' + (isGu ? 'આ વિષયમાં કોઈ વિદ્યાર્થી ઉપચાર યાદીમાં નથી!' : 'No students require remedial intervention in this subject!') + '</div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 5: OFFICIAL CATEGORY-WISE RESULT (જાતિવાર પરિણામ)
     ======================================================================== */
  function renderCategoryTab(st, cls, isGu, esc) {
    const calc = getCalc();
    const data = calc.computeCategoryWiseResult(st, activeExamType, catScope === 'school' ? 'all' : cls.id);

    const rowHtml = function (catLbl, gLbl, b, bg) {
      return '<tr style="background:' + (bg || '#FFFFFF') + ';">' +
        '<td><strong>' + esc(catLbl) + '</strong></td>' +
        '<td>' + esc(gLbl) + '</td>' +
        '<td class="text-center">' + b.enrolled + '</td>' +
        '<td class="text-center">' + b.appeared + '</td>' +
        '<td class="text-center" style="color:var(--success-700);font-weight:700;">' + b.passed + '</td>' +
        '<td class="text-center" style="color:var(--danger-700);font-weight:700;">' + b.failed + '</td>' +
        '<td class="text-center">' + b.absent + '</td>' +
        '<td class="text-center"><strong>' + b.passPct.toFixed(1) + '%</strong></td>' +
        '<td class="text-center">' + b.grades.A + '</td>' +
        '<td class="text-center">' + b.grades.B + '</td>' +
        '<td class="text-center">' + b.grades.C + '</td>' +
        '<td class="text-center">' + b.grades.D + '</td>' +
        '<td class="text-center">' + b.grades.E + '</td>' +
      '</tr>';
    };

    let rows = '';
    data.cats.forEach(function (c) {
      rows += rowHtml(c, isGu ? 'કુમાર' : 'Boys', data.matrix[c].Boy);
      rows += rowHtml(c, isGu ? 'કન્યા' : 'Girls', data.matrix[c].Girl);
      rows += rowHtml(c, isGu ? 'કુલ' : 'Total', data.matrix[c].Total, '#F8FAFC');
    });
    rows += rowHtml(isGu ? 'કુલ સરવાળો' : 'GRAND TOTAL', isGu ? 'કુમાર' : 'Boys', data.grand.Boy, '#EEF4FA');
    rows += rowHtml(isGu ? 'કુલ સરવાળો' : 'GRAND TOTAL', isGu ? 'કન્યા' : 'Girls', data.grand.Girl, '#EEF4FA');
    rows += rowHtml(isGu ? 'કુલ સરવાળો' : 'GRAND TOTAL', isGu ? 'કુલ' : 'Total', data.grand.Total, '#DCFCE7');

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🏛️</span><span>' + (isGu ? 'જાતિવાર અને લિંગવાર પરિણામ પત્રક (GR આધારિત)' : 'Official Category & Gender-Wise Result (Auto from GR)') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="filter-chip ' + (catScope === 'class' ? 'active' : '') + '" data-res-cat-scope="class">' + (isGu ? 'પસંદ કરેલ ધોરણ' : 'Selected Class') + '</button>' +
              '<button type="button" class="filter-chip ' + (catScope === 'school' ? 'active' : '') + '" data-res-cat-scope="school">' + (isGu ? 'સમગ્ર શાળા' : 'Whole School') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad"><div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th>' + (isGu ? 'કેટેગરી' : 'Category') + '</th>' +
            '<th>' + (isGu ? 'જાતિ' : 'Gender') + '</th>' +
            '<th class="text-center">' + (isGu ? 'નોંધાયેલ' : 'Enrolled') + '</th>' +
            '<th class="text-center">' + (isGu ? 'ઉપસ્થિત' : 'Appeared') + '</th>' +
            '<th class="text-center">' + (isGu ? 'પાસ' : 'Pass') + '</th>' +
            '<th class="text-center">' + (isGu ? 'નાપાસ' : 'Fail') + '</th>' +
            '<th class="text-center">' + (isGu ? 'ગેરહાજર' : 'AB') + '</th>' +
            '<th class="text-center">' + (isGu ? 'પરિણામ %' : 'Pass %') + '</th>' +
            '<th class="text-center">A</th><th class="text-center">B</th><th class="text-center">C</th><th class="text-center">D</th><th class="text-center">E</th>' +
          '</tr></thead><tbody>' + rows + '</tbody></table></div></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     MODALS: STUDENT ATTENDANCE/META & ON-SCREEN MARKSHEET QUICK PREVIEW
     ======================================================================== */
  function openStudentMetaModal(stuId, st, isGu, rootContainer) {
    const { esc } = global.SS_I18N;
    const calc = getCalc();
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const stu = (st.students || []).find(function (s) { return s.id === stuId; });
    if (!stu) return;
    const meta = calc.findStudentMeta(st, ay, activeExamType, stuId) || {};
    const defIssue = meta.issue_date || (st.school && st.school.default_issue_date) || new Date().toISOString().slice(0, 10);

    const body =
      '<div class="stack-md">' +
        '<div class="sub-box"><strong>' + esc(isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) + '</strong> (GR ' + esc(stu.gr_no) + ')</div>' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'હાજર દિવસો' : 'Present Days') + '</label><input type="number" id="rm-pres" min="0" class="input-control text-center" value="' + esc(meta.present_days != null ? meta.present_days : '') + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'કુલ કાર્યદિવસો' : 'Working Days') + '</label><input type="number" id="rm-work" min="0" class="input-control text-center" value="' + esc(meta.working_days != null ? meta.working_days : '') + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'પરિણામ તારીખ' : 'Issue Date') + '</label><input type="date" id="rm-date" class="input-control" value="' + esc(defIssue) + '" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'ગુણપત્રક સામાન્ય નોંધ' : 'Overall Marksheet Remark') + '</label><textarea id="rm-rem" rows="2" class="textarea-control">' + esc(meta.overall_remark || '') + '</textarea></div>' +
      '</div>';

    const footer = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button><button type="button" id="btn-save-stu-meta" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'સેવ કરો' : 'Save') + '</button>';
    global.SS_UI.openModal(isGu ? 'વિદ્યાર્થી હાજરી અને ગુણપત્રક નોંધ' : 'Student Attendance & Marksheet Meta', body, footer);

    document.getElementById('btn-save-stu-meta').addEventListener('click', function () {
      const pRaw = document.getElementById('rm-pres').value.trim();
      const wRaw = document.getElementById('rm-work').value.trim();
      global.SS_STORE.upsertRow('res_student_meta', {
        id: meta.id || undefined,
        academic_year: ay,
        exam_type: activeExamType,
        student_id: stuId,
        present_days: pRaw === '' ? null : Math.max(0, parseInt(pRaw, 10) || 0),
        working_days: wRaw === '' ? null : Math.max(0, parseInt(wRaw, 10) || 0),
        issue_date: document.getElementById('rm-date').value || null,
        overall_remark: document.getElementById('rm-rem').value.trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(isGu ? 'હાજરી વિગત સેવ થઈ!' : 'Attendance & remark saved!', 'success');
      render(rootContainer);
    });
  }

  function openMarksheetQuickPreview(stuId, st, cls, isGu) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = getCalc();
    const res = calc.computeClassResult(st, cls.id, activeExamType);
    const row = res.rows.find(function (r) { return r.student.id === stuId; });
    if (!row) return;

    const body =
      '<div class="stack-md">' +
        '<div class="sub-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
          '<div><strong style="font-size:15px;color:var(--navy-800);">' + esc(isGu ? (row.student.full_name_gu || row.student.full_name_en) : (row.student.full_name_en || row.student.full_name_gu)) + '</strong>' +
            '<div style="font-size:12px;color:var(--text-muted);">GR ' + esc(row.student.gr_no) + ' &bull; Roll ' + esc(row.student.roll_no || '—') + '</div></div>' +
          '<div class="btn-row"><span class="badge badge-navy">' + (row.pct !== null ? row.pct.toFixed(2) + '%' : '—') + '</span><span class="badge badge-teal">' + esc(row.grade) + '</span>' + (row.rank ? '<span class="badge badge-warn">#' + row.rank + '</span>' : '') + '</div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table" style="min-width:340px;"><thead><tr><th>' + (isGu ? 'વિષય' : 'Subject') + '</th><th class="text-center">' + (isGu ? 'મેળવેલ / કુલ' : 'Obt / Max') + '</th><th class="text-center">' + (isGu ? 'ગ્રેડ' : 'Grade') + '</th></tr></thead><tbody>' +
        res.subjects.map(function (sp) {
          const ev = row.subResults[sp.subject.id];
          return '<tr><td><strong>' + esc(pickBi(sp.subject.name_en, sp.subject.name_gu)) + '</strong> <span style="font-size:10px;color:var(--text-muted);">(' + sp.subject.part + ')</span></td>' +
            '<td class="text-center">' + (ev && ev.status === 'absent' ? '<strong style="color:var(--danger-700);">AB</strong>' : (calc.fmtNum(ev && ev.totalObt) + ' / ' + sp.totalMax)) + '</td>' +
            '<td class="text-center"><strong>' + esc((ev && ev.grade) || '—') + '</strong></td></tr>';
        }).join('') +
        '</tbody></table></div>' +
      '</div>';

    global.SS_UI.openModal(isGu ? 'ગુણપત્રક ઝલક (Marksheet Preview)' : 'Student Marksheet Preview', body,
      '<button type="button" class="btn btn-primary btn-sm" data-close-modal="1">' + (isGu ? 'બંધ કરો' : 'Close') + '</button>');
  }

  /* ========================================================================
     BIND ALL PHASE 5 EVENTS (IN-PLACE LIVE UPDATES, ZERO FOCUS LOSS)
     ======================================================================== */
  function bindEvents(container, st, cls, mappedSubs, isGu) {
    const calc = getCalc();
    const ay = (st.school && st.school.academic_year) || '2026-27';

    const exSel = document.getElementById('res-exam-sel');
    if (exSel) exSel.addEventListener('change', function () { activeExamType = exSel.value; render(container); });

    const lockToggleBtn = document.getElementById('btn-res-lock-toggle');
    if (lockToggleBtn) {
      lockToggleBtn.addEventListener('click', function () {
        const curSt = global.SS_STORE.getState();
        const currentlyLocked = isResultLocked(curSt, activeExamType);
        if (!currentlyLocked) {
          global.SS_UI.openConfirm(
            isGu ? '🔒 પરિણામ ફાઇનલ લોક કરવું છે?' : '🔒 Finalise & Lock Exam Result?',
            isGu ? 'લોક કર્યા પછી આ પરીક્ષાના ગુણ, AB અને નોંધમાં ભૂલથી કોઈ ફેરફાર નહીં થઈ શકે. જરૂર પડ્યે તમે ફરી અનલોક કરી શકશો.'
                 : 'Once locked, marks, AB toggles, and remarks for this exam cannot be edited accidentally. You can unlock anytime with confirmation.',
            function () {
              setResultLocked(curSt, activeExamType, true);
              global.SS_UI.showToast(isGu ? '🔒 પરિણામ સફળતાપૂર્વક લોક થયું!' : '🔒 Exam result locked!', 'success');
              render(container);
            }
          );
        } else {
          const doUnlock = function () {
            setResultLocked(curSt, activeExamType, false);
            global.SS_UI.showToast(isGu ? '🔓 પરિણામ અનલોક થયું — હવે સુધારો કરી શકાશે.' : '🔓 Exam result unlocked for editing.', 'info');
            render(container);
          };
          global.SS_UI.openConfirm(
            isGu ? '🔓 લોક કરેલ પરિણામ અનલોક કરવું છે?' : '🔓 Unlock Finalised Result?',
            isGu ? 'અનલોક કરવાથી ફરીથી ગુણમાં ફેરફાર થઈ શકશે. શું તમે આગળ વધવા માંગો છો?' : 'Unlocking allows editing marks again. Proceed?',
            function () {
              if (curSt.school && curSt.school.pin_enabled && global.SS_UI.requestPinUnlock) {
                global.SS_UI.requestPinUnlock(doUnlock);
              } else {
                doUnlock();
              }
            }
          );
        }
      });
    }
    const clsSel = document.getElementById('res-class-sel');
    if (clsSel) clsSel.addEventListener('change', function () { selectedClassId = clsSel.value; render(container); });

    container.querySelectorAll('[data-res-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeSubTab = b.getAttribute('data-res-open');
        viewMode = 'section';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    const backResBtn = document.getElementById('btn-res-back-hub');
    if (backResBtn) {
      backResBtn.addEventListener('click', function () {
        viewMode = 'hub';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    const resSecSel = document.getElementById('res-sec-switch');
    if (resSecSel) {
      resSecSel.addEventListener('change', function () {
        activeSubTab = resSecSel.value;
        viewMode = 'section';
        render(container);
      });
    }

    container.querySelectorAll('[data-res-sub]').forEach(function (b) {
      b.addEventListener('click', function () { selectedSubjectId = b.getAttribute('data-res-sub'); render(container); });
    });

    /* --- TAB 1: SECTION-FIRST MARKS ENTRY --- */
    const activeSpec = mappedSubs.find(function (s) { return s.subject.id === selectedSubjectId; });
    if (activeSubTab === 'entry' && cls && activeSpec) {
      function upsertStudentMark(stuId, mutatorFn, refreshFull) {
        const curState = global.SS_STORE.getState();
        if (isResultLocked(curState, activeExamType)) {
          global.SS_UI.showToast(isGu ? '🔒 પરિણામ લોક છે. ફેરફાર કરવા પહેલા અનલોક કરો.' : '🔒 Result is locked. Unlock first to edit.', 'error');
          return;
        }
        const existing = calc.findMarkRow(curState, ay, activeExamType, stuId, activeSpec.subject.id);
        const row = Object.assign({
          id: existing ? existing.id : undefined,
          academic_year: ay,
          exam_type: activeExamType,
          class_id: cls.id,
          student_id: stuId,
          subject_id: activeSpec.subject.id,
          sec_a: null, sec_b: null, sec_c: null, sec_d: null, sec_e: null,
          direct_obtained: null,
          internal_obtained: null,
          is_absent: false,
          remark: ''
        }, existing || {});

        mutatorFn(row);
        const saved = global.SS_STORE.upsertRow('res_marks', row);

        if (refreshFull) {
          render(container);
          return;
        }

        // Fast in-place row update without losing keyboard focus!
        const ev = calc.evaluateSubjectMark(saved, activeSpec, activeExamType, curState.school);
        const totEl = document.getElementById('res-tot-' + stuId);
        const pctEl = document.getElementById('res-pct-' + stuId);
        const grdEl = document.getElementById('res-grd-' + stuId);
        const trEl  = document.getElementById('res-tier-' + stuId);
        if (totEl) {
          totEl.textContent = ev.isAbsent ? 'AB' : calc.fmtNum(ev.totalObt);
          totEl.style.color = ev.passed === false ? 'var(--danger-700)' : 'var(--navy-800)';
        }
        if (pctEl) pctEl.textContent = ev.pct !== null ? (ev.pct.toFixed(1) + '%') : '—';
        if (grdEl) grdEl.innerHTML = '<strong>' + global.SS_I18N.esc(ev.grade) + '</strong>';
        if (trEl) trEl.innerHTML = '<span class="res-tier-pill" style="background:' + ev.tier.bg + ';color:' + ev.tier.color + ';">' + global.SS_I18N.esc(ev.tier.icon + ' ' + (isGu ? ev.tier.gu : ev.tier.en)) + '</span>';
      }

      // Numeric mark inputs (0.5 step + max clamp + Enter/ArrowDown fast navigation)
      container.querySelectorAll('.res-mark-inp').forEach(function (inp) {
        inp.addEventListener('change', function () {
          const stuId = inp.getAttribute('data-stu');
          const field = inp.getAttribute('data-field');
          const maxV = Number(inp.getAttribute('data-max') || 100);
          let val = calc.parseNullableMark(inp.value);
          if (val !== null && val > maxV) {
            val = maxV;
            inp.value = String(maxV);
            global.SS_UI.showToast((isGu ? 'મહત્તમ ગુણ મર્યાદા: ' : 'Max marks limit: ') + maxV, 'error');
          } else if (val !== null) {
            inp.value = String(val);
          } else {
            inp.value = '';
          }
          upsertStudentMark(stuId, function (r) { r[field] = val; r.is_absent = false; }, false);
        });

        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const field = inp.getAttribute('data-field');
            const sameCol = Array.from(container.querySelectorAll('.res-mark-inp[data-field="' + field + '"]:not(:disabled)'));
            const idx = sameCol.indexOf(inp);
            const nextIdx = e.key === 'ArrowUp' ? idx - 1 : idx + 1;
            if (sameCol[nextIdx]) {
              inp.dispatchEvent(new Event('change'));
              sameCol[nextIdx].focus();
              sameCol[nextIdx].select();
            }
          }
        });
      });

      // Single Subject-Level AB Toggle
      container.querySelectorAll('[data-res-ab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const stuId = btn.getAttribute('data-res-ab');
          upsertStudentMark(stuId, function (r) { r.is_absent = !r.is_absent; }, true);
        });
      });

      // Remark Input
      container.querySelectorAll('.res-rem-inp').forEach(function (inp) {
        inp.addEventListener('change', function () {
          const stuId = inp.getAttribute('data-stu');
          upsertStudentMark(stuId, function (r) { r.remark = inp.value.trim(); }, false);
        });
      });

      // Smart Auto-Fill Remarks ({strong} / {weak})
      const autoRemBtn = document.getElementById('btn-res-autofill-rem');
      if (autoRemBtn) {
        autoRemBtn.addEventListener('click', function () {
          const curState = global.SS_STORE.getState();
          const students = getExCalc().getActiveStudentsForClass(curState, cls);
          let updatedCnt = 0;
          students.forEach(function (stu) {
            const mr = calc.findMarkRow(curState, ay, activeExamType, stu.id, activeSpec.subject.id);
            const ev = calc.evaluateSubjectMark(mr, activeSpec, activeExamType, curState.school);
            if (ev.status === 'entered') {
              const txt = calc.generateSmartRemark(ev, activeSpec, curState.school, isGu ? 'gu' : 'en');
              if (txt) {
                global.SS_STORE.upsertRow('res_marks', Object.assign({}, mr, { remark: txt }));
                updatedCnt++;
              }
            }
          });
          global.SS_UI.showToast(isGu ? updatedCnt + ' વિદ્યાર્થીઓ માટે સ્માર્ટ નોંધ ભરાઈ!' : 'Auto-filled remarks for ' + updatedCnt + ' student(s)!', 'success');
          render(container);
        });
      }

      // Optional Import AB from Exam Planning Attendance
      const impAbBtn = document.getElementById('btn-res-import-ab');
      if (impAbBtn) {
        impAbBtn.addEventListener('click', function () {
          const curState = global.SS_STORE.getState();
          const plan = (curState.res_exam_plans || []).find(function (p) { return p.academic_year === ay && p.exam_type === activeExamType; });
          if (!plan) return;
          const paperRow = (plan.timetable_rows || []).find(function (r) { return r.class_id === cls.id && r.subject_id === activeSpec.subject.id; });
          if (!paperRow) {
            global.SS_UI.showToast(isGu ? 'પરીક્ષા સમયપત્રકમાં આ વિષયની તારીખ મળેલ નથી.' : 'Subject date not found in Exam Timetable.', 'info');
            return;
          }
          const att = plan.exam_attendance || {};
          const students = getExCalc().getActiveStudentsForClass(curState, cls);
          let abCnt = 0;
          students.forEach(function (stu) {
            const isAb = Object.keys(att).some(function (k) {
              return att[k] === 'AB' && k.startsWith(paperRow.date + '|' + (paperRow.shift || 'morning') + '|') && k.endsWith('|' + stu.id);
            });
            if (isAb) {
              upsertStudentMark(stu.id, function (r) { r.is_absent = true; }, false);
              abCnt++;
            }
          });
          global.SS_UI.showToast(isGu ? abCnt + ' ગેરહાજર (AB) વિદ્યાર્થીઓ પરીક્ષા હાજરીમાંથી સિંક થયા.' : 'Synced ' + abCnt + ' AB student(s) from Exam Attendance.', 'success');
          render(container);
        });
      }
    }

    /* --- TAB 2: LEDGER META & PREVIEW --- */
    container.querySelectorAll('[data-res-meta]').forEach(function (b) {
      b.addEventListener('click', function () { openStudentMetaModal(b.getAttribute('data-res-meta'), st, isGu, container); });
    });
    container.querySelectorAll('[data-res-preview]').forEach(function (b) {
      b.addEventListener('click', function () { openMarksheetQuickPreview(b.getAttribute('data-res-preview'), st, cls, isGu); });
    });

    const bulkWdBtn = document.getElementById('btn-res-bulk-workdays');
    if (bulkWdBtn && cls) {
      bulkWdBtn.addEventListener('click', function () {
        const body =
          '<div class="stack-md">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'આ પરીક્ષાના કુલ કાર્યદિવસો (આખા ધોરણ માટે)' : 'Total Working Days (All Students in Class)') + '</label><input type="number" id="res-bulk-wd" min="1" max="300" class="input-control text-center" value="100" /></div>' +
          '</div>';
        const footer = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button><button type="button" id="btn-apply-bulk-wd" class="btn btn-teal btn-sm">✅ ' + (isGu ? 'લાગુ કરો' : 'Apply') + '</button>';
        global.SS_UI.openModal(isGu ? 'કુલ કાર્યદિવસો ગોઠવો' : 'Bulk Set Working Days', body, footer);
        document.getElementById('btn-apply-bulk-wd').addEventListener('click', function () {
          const wd = Math.max(1, parseInt(document.getElementById('res-bulk-wd').value, 10) || 100);
          const students = getExCalc().getActiveStudentsForClass(st, cls);
          students.forEach(function (stu) {
            const ex = calc.findStudentMeta(st, ay, activeExamType, stu.id) || {};
            global.SS_STORE.upsertRow('res_student_meta', {
              id: ex.id || undefined,
              academic_year: ay, exam_type: activeExamType, student_id: stu.id,
              present_days: ex.present_days != null ? ex.present_days : null,
              working_days: wd,
              issue_date: ex.issue_date || null,
              overall_remark: ex.overall_remark || ''
            });
          });
          global.SS_UI.closeModal();
          global.SS_UI.showToast(isGu ? 'કુલ કાર્યદિવસો સેવ થયા!' : 'Working days updated for class!', 'success');
          render(container);
        });
      });
    }

    /* --- TAB 3: COMPARE SCOPE --- */
    const cmpSel = document.getElementById('res-cmp-sub-sel');
    if (cmpSel) cmpSel.addEventListener('change', function () { cmpSubjectFilter = cmpSel.value; render(container); });

    /* --- TAB 5: CATEGORY SCOPE --- */
    container.querySelectorAll('[data-res-cat-scope]').forEach(function (b) {
      b.addEventListener('click', function () { catScope = b.getAttribute('data-res-cat-scope'); render(container); });
    });
  }

  function openForClass(classId, tab) {
    viewMode = 'section';
    if (classId) selectedClassId = classId;
    if (tab && ['entry', 'ledger', 'compare', 'diag', 'category'].indexOf(tab) !== -1) {
      activeSubTab = tab;
    } else {
      activeSubTab = 'ledger';
    }
    if (global.SS_UI && typeof global.SS_UI.navigateTo === 'function') {
      global.SS_UI.navigateTo('result', true);
    }
  }

  global.SS_MOD_RESULT = { render, openForClass };
})(window);
