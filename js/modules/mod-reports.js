/* ==========================================================================
   MODULE 6: CENTRAL REPORTS & EXPORT HUB (ALL A4 PDFs & EXCEL WORKBOOKS)
   4 Organized Tabs:
     1. Result & Marksheets (Marksheets, Ledger, Diagnostics, Compare, Category, Excel)
     2. Exam Planning (Timetable, Seating Charts, Desk Stickers, Hall Tickets, Invigilation, Checking, Attendance)
     3. GR & Certificates (Student Form, ID Card, Bonafide, Bilingual LC + Blank Form, 8-Up IDs, Vaypatrak, IO, Tarij, Excel)
     4. Staff & Time Table (Class, Teacher, Blank, General Bell Schedule + Staff Workload Excel)
   Supports direct jump via SS_MOD_REPORTS.openForStudent(studentId).
   ========================================================================== */
(function (global) {
  'use strict';

  let viewMode = 'hub'; // 'hub' | 'category'
  let activeTab = 'result'; // 'result' | 'exam' | 'gr' | 'timetable' | 'finance' | 'ops' | 'comm' | 'act_omr'

  function ensureRepHubStyles() {
    if (document.getElementById('rep-hub-inline-css')) return;
    const style = document.createElement('style');
    style.id = 'rep-hub-inline-css';
    style.textContent =
      '.rep-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:18px;}' +
      '.rep-hub-tile{appearance:none;background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:18px;padding:24px 16px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;cursor:pointer;transition:transform 0.16s ease,box-shadow 0.16s ease,border-color 0.16s ease;font-family:inherit;min-height:186px;}' +
      '.rep-hub-tile:hover{transform:translateY(-3px);border-color:#1E3A5F;box-shadow:0 10px 24px rgba(30,58,95,0.10);}' +
      '.rep-hub-tile:active{transform:translateY(0);}' +
      '.rep-hub-circle{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;line-height:1;box-shadow:0 6px 14px rgba(15,23,42,0.12);flex-shrink:0;}' +
      '.rep-hub-name{font-size:14.5px;font-weight:700;color:#1E3A5F;line-height:1.35;}' +
      '.rep-hub-count{font-size:12px;font-weight:600;color:#0F766E;background:#F0FDFA;border:1px solid #CCFBF1;padding:3px 11px;border-radius:999px;font-variant-numeric:tabular-nums;}' +
      '.rep-ws-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 16px;border-radius:16px;background:linear-gradient(135deg,#1E3A5F 0%,#0F766E 100%);color:#FFFFFF;box-shadow:0 4px 14px rgba(30,58,95,0.14);}' +
      '.rep-ws-title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#FFFFFF;margin:0;line-height:1.25;}' +
      '.rep-ws-controls{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;}' +
      '.rep-ws-select{height:36px;border-radius:10px;border:none;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;min-width:170px;max-width:250px;cursor:pointer;}' +
      '@media (max-width:640px){.rep-ws-bar{padding:10px 12px;gap:8px;}.rep-ws-title{display:none;}.rep-ws-controls{width:100%;}.rep-ws-select{flex:1;min-width:0;max-width:none;}}' +
      '@media (max-width:540px){.rep-hub-grid{grid-template-columns:repeat(2,1fr);gap:12px;}.rep-hub-tile{padding:18px 10px 16px;min-height:164px;gap:9px;}.rep-hub-circle{width:56px;height:56px;font-size:24px;}.rep-hub-name{font-size:13.2px;}}';
    document.head.appendChild(style);
  }

  // Shared Filter States
  let resExamType = 'term1';
  let resClassId = '';
  let resStudentId = '';
  let resSubjectId = '';
  let resCmpScope = 'overall';
  let resCatScope = 'class';

  let exExamType = 'term1';
  let exClassFilter = 'all';
  let exAttSlotKey = '';

  let grYear = '';
  let grStdFilter = 'all';
  let grStudentId = '';
  let grTarijCutoff = 'july31';
  let grSearch = '';

  let ttClassId = '';
  let ttTeacherId = '';

  let finFy = '';

  let opsClassId = '';
  let opsYm = '';
  let repOmrTestId = '';

  function openForStudent(studentId) {
    viewMode = 'category';
    activeTab = 'gr';
    grStudentId = studentId || '';
    grSearch = '';
    global.SS_UI.navigateTo('reports', true);
  }

  function openForClass(tab, classId) {
    viewMode = 'category';
    activeTab = tab || 'timetable';
    if (classId) {
      ttClassId = classId;
      resClassId = classId;
      opsClassId = classId;
      exClassFilter = classId;
    }
    global.SS_UI.navigateTo('reports', true);
  }

  async function loadBranding(st) {
    const school = (st && st.school) || {};
    const logoUrl = school.logo_path ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const princSignUrl = school.principal_sign_path ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    return { logoUrl: logoUrl, princSignUrl: princSignUrl };
  }

  function render(container) {
    const { esc, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const st = global.SS_STORE.getState();
    if (!st) return;

    const ay = (st.school && st.school.academic_year) || '2026-27';
    if (!grYear) grYear = ay;

    const classes = st.classes || [];
    const staff = st.staff || [];
    const students = st.students || [];

    if (!resClassId || !classes.some(function (c) { return c.id === resClassId; })) resClassId = (classes[0] && classes[0].id) || '';
    if (!ttClassId || !classes.some(function (c) { return c.id === ttClassId; })) ttClassId = (classes[0] && classes[0].id) || '';
    if (!ttTeacherId || !staff.some(function (t) { return t.id === ttTeacherId; })) ttTeacherId = (staff[0] && staff[0].id) || '';
    if (!grStudentId || !students.some(function (s) { return s.id === grStudentId; })) {
      const firstAct = students.find(function (s) { return s.status === 'active'; }) || students[0];
      grStudentId = firstAct ? firstAct.id : '';
    }

    ensureRepHubStyles();

    const tabs = [
      { id: 'result',    icon: '🏆', color: '#1E3A5F', count: 7,  label: isGu ? 'પરિણામ અને ગુણપત્રક' : 'Result & Marksheets' },
      { id: 'exam',      icon: '📝', color: '#2563EB', count: 7,  label: isGu ? 'પરીક્ષા આયોજન' : 'Exam Planning' },
      { id: 'gr',        icon: '🗂️', color: '#0F766E', count: 15, label: isGu ? 'GR અને પ્રમાણપત્રો' : 'GR & Certificates' },
      { id: 'timetable', icon: '📅', color: '#7C3AED', count: 8,  label: isGu ? 'સ્ટાફ અને ટાઇમટેબલ' : 'Staff & Time Table' },
      { id: 'finance',   icon: '💰', color: '#D97706', count: 8,  label: isGu ? 'હિસાબ અને બિલ' : 'Accounts & Bills' },
      { id: 'ops',       icon: '✅', color: '#15803D', count: 8,  label: isGu ? 'હાજરી, ક્લાસ & આચાર્ય' : 'Attendance, Class & Principal' },
      { id: 'comm',      icon: '🤝', color: '#0369A1', count: 6,  label: isGu ? 'સમિતિ & સભા' : 'Committees & SMC' },
      { id: 'act_omr',   icon: '🎉', color: '#BE123C', count: 7,  label: isGu ? 'પ્રવૃત્તિ & OMR' : 'Activities & OMR' },
      { id: 'smart',     icon: '🎯', color: '#0D9488', count: 3,  label: isGu ? 'UDISE+, કસ્ટમ & ઉપચાર' : 'UDISE+, Custom & Radar' }
    ];

    if (viewMode === 'hub') {
      const hubTilesHtml = tabs.map(function (tb) {
        return '<button type="button" class="rep-hub-tile" data-rep-open="' + tb.id + '">' +
          '<div class="rep-hub-circle" style="background:' + tb.color + ';">' + tb.icon + '</div>' +
          '<div class="rep-hub-name">' + esc(tb.label) + '</div>' +
          '<div class="rep-hub-count">' + tb.count + ' ' + (isGu ? 'રિપોર્ટ્સ' : 'Reports') + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-lg">' +
          '<div class="rep-ws-bar" style="padding:14px 16px;">' +
            '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
              '<span style="font-size:20px;line-height:1;">📄</span>' +
              '<h2 style="margin:0;font-size:16px;font-weight:700;color:#FFFFFF;line-height:1.25;">' + (isGu ? 'A4 PDF & Excel રિપોર્ટ્સ હબ' : 'A4 PDF & Excel Reports Hub') + '</h2>' +
            '</div>' +
            '<span class="hero-chip" style="margin:0;">' + (isGu ? 'ભાષા: ગુજરાતી' : 'Lang: English') + '</span>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📚</span><span>' + (isGu ? 'રિપોર્ટ વિભાગ પસંદ કરો (' + tabs.length + ' વિભાગ)' : 'Select Report Category (' + tabs.length + ' Categories)') + '</span></h3></div>' +
              '<span class="badge badge-teal">A4 PDF &amp; Excel</span>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="rep-hub-grid">' + hubTilesHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      bindEvents(container, st, isGu);
      return;
    }

    const activeCat = tabs.find(function (tb) { return tb.id === activeTab; }) || tabs[0];
    let bodyHtml = '';
    if (activeTab === 'result') bodyHtml = renderResultReports(st, isGu, esc);
    else if (activeTab === 'exam') bodyHtml = renderExamReports(st, isGu, esc);
    else if (activeTab === 'gr') bodyHtml = renderGrReports(st, isGu, esc);
    else if (activeTab === 'timetable') bodyHtml = renderTimetableReports(st, isGu, esc);
    else if (activeTab === 'finance') bodyHtml = renderFinanceReports(st, isGu, esc);
    else if (activeTab === 'ops') bodyHtml = renderOpsReports(st, isGu, esc);
    else if (activeTab === 'comm') bodyHtml = renderCommitteesReports(st, isGu, esc);
    else if (activeTab === 'smart') bodyHtml = (global.SS_ANALYTICS ? global.SS_ANALYTICS.renderSmartReportsTab(st, isGu) : '');
    else bodyHtml = renderActivitiesOmrReports(st, isGu, esc);

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="rep-ws-bar">' +
          '<h2 class="rep-ws-title"><span>' + activeCat.icon + '</span><span>' + esc(activeCat.label) + '</span></h2>' +
          '<div class="rep-ws-controls">' +
            '<button type="button" id="btn-rep-back-hub" class="btn btn-white-hero btn-sm" style="white-space:nowrap;flex-shrink:0;">← ' + (isGu ? 'બધા રિપોર્ટ્સ' : 'All Reports') + '</button>' +
            '<select id="rep-cat-switch" class="rep-ws-select">' +
              tabs.map(function (tb) { return '<option value="' + tb.id + '"' + (tb.id === activeTab ? ' selected' : '') + '>' + tb.icon + ' ' + esc(tb.label) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        bodyHtml +
      '</div>';

    bindEvents(container, st, isGu);
  }

  function reportTile(icon, bg, title, desc, metaBadge, actionHtml) {
    return '<div class="rep-tile-card">' +
      '<div class="rep-tile-head">' +
        '<span class="module-hub-icon" style="background:' + bg + ';">' + icon + '</span>' +
        '<div style="min-width:0;flex:1;">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
            '<div class="module-hub-title">' + title + '</div>' +
            (metaBadge ? '<span class="badge badge-navy" style="font-size:10.5px;">' + metaBadge + '</span>' : '') +
          '</div>' +
          '<div class="module-hub-desc">' + desc + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="rep-tile-foot">' + actionHtml + '</div>' +
    '</div>';
  }

  /* ========================================================================
     TAB 1: RESULT & MARKSHEET REPORTS
     ======================================================================== */
  function renderResultReports(st, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const exCalc = global.SS_EXAM_CALC;
    const resCalc = global.SS_RES_CALC;
    const classes = st.classes || [];
    const activeCls = classes.find(function (c) { return c.id === resClassId; });
    const mappedSubs = activeCls ? resCalc.getClassMappedSubjects(st, activeCls, resExamType) : [];
    const classStudents = activeCls ? exCalc.getActiveStudentsForClass(st, activeCls) : [];

    if (!resStudentId || !classStudents.some(function (s) { return s.id === resStudentId; })) {
      resStudentId = (classStudents[0] && classStudents[0].id) || '';
    }
    if (!resSubjectId || !mappedSubs.some(function (s) { return s.subject.id === resSubjectId; })) {
      resSubjectId = (mappedSubs[0] && mappedSubs[0].subject.id) || '';
    }

    if (!classes.length) {
      return '<div class="empty-inline-box"><div style="font-size:28px;">🏆</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'રિપોર્ટ્સ માટે પહેલા ધોરણ અને વિદ્યાર્થીઓ ઉમેરો' : 'Add Classes & Students first to generate Result reports') + '</div></div>';
    }

    return (
      '<div class="stack-lg">' +
        // Result Filters Card
        '<div class="card"><div class="card-pad stack-md">' +
          '<div class="form-grid-3">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'પરીક્ષા પસંદ કરો' : 'Exam Term') + '</label>' +
              '<select id="rep-res-exam" class="select-control" style="height:42px;">' +
                exCalc.EXAM_TYPES.map(function (et) { return '<option value="' + et.key + '"' + (resExamType === et.key ? ' selected' : '') + '>' + esc(isGu ? et.gu : et.en) + '</option>'; }).join('') +
              '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણ / વર્ગ' : 'Class / Division') + '</label>' +
              '<select id="rep-res-cls" class="select-control" style="height:42px;">' +
                classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === resClassId ? ' selected' : '') + '>' + esc(exCalc.classLabel(c, isGu)) + '</option>'; }).join('') +
              '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'વિદ્યાર્થી (સિંગલ ગુણપત્રક માટે)' : 'Student (Single Marksheet)') + '</label>' +
              '<select id="rep-res-stu" class="select-control" style="height:42px;">' +
                (classStudents.length ? classStudents.map(function (s) {
                  return '<option value="' + esc(s.id) + '"' + (s.id === resStudentId ? ' selected' : '') + '>' + esc((s.roll_no ? '#' + s.roll_no + ' ' : '') + (isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + ' (GR ' + s.gr_no + ')') + '</option>';
                }).join('') : '<option value="">' + (isGu ? 'આ ધોરણમાં વિદ્યાર્થી નથી' : 'No students') + '</option>') +
              '</select></div>' +
          '</div>' +
        '</div></div>' +

        // Result Report Tiles Grid
        '<div class="grid-2">' +
          reportTile('🎓', '#EEF4FA',
            isGu ? 'સિંગલ વિદ્યાર્થી ગુણપત્રક (Marksheet)' : 'Individual Student Marksheet',
            isGu ? 'ઉપર પસંદ કરેલ વિદ્યાર્થીનું લોગો, ફોટો, હાજરી, ક્રમાંક અને સહી સાથે A4 ગુણપત્રક.' : 'Single-page A4 Portrait marksheet with logo, photo, attendance, rank & signatures.',
            'A4 Portrait',
            '<button type="button" id="btn-rep-res-single-ms" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'ગુણપત્રક PDF' : 'Download Marksheet PDF') + '</button>'
          ) +

          reportTile('📚', '#E6FAF7',
            isGu ? 'આખા ધોરણના બલ્ક ગુણપત્રકો (' + classStudents.length + ')' : 'Bulk Class Marksheets (' + classStudents.length + ')',
            isGu ? 'પસંદ કરેલ ધોરણના તમામ ચાલુ વિદ્યાર્થીઓના ગુણપત્રકો એક જ પ્રિન્ટ-રેડી PDF માં.' : 'All active students of the selected class combined in one print-ready A4 PDF.',
            'Multi-Page A4',
            '<button type="button" id="btn-rep-res-bulk-ms" class="btn btn-teal btn-sm">⬇️ ' + (isGu ? 'તમામ ગુણપત્રકો PDF' : 'Download Bulk Marksheets') + '</button>'
          ) +

          reportTile('📊', '#EFF6FF',
            isGu ? 'એકત્રિત વર્ગ પરિણામપત્રક (Result Ledger)' : 'Consolidated Class Result Ledger',
            isGu ? 'ધોરણના તમામ વિદ્યાર્થીઓના વિષયવાર ગુણ, કુલ, %, ગ્રેડ અને ક્રમાંકની રજીસ્ટર શીટ.' : 'Master class result sheet with all Part A subjects, totals, %, grade & rank.',
            'A4 Landscape',
            '<button type="button" id="btn-rep-res-ledger" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'પરિણામપત્રક PDF' : 'Download Ledger PDF') + '</button>'
          ) +

          reportTile('🎯', '#FFF1F2',
            isGu ? 'વિભાગવાર નિદાન અને ઉપચાર રિપોર્ટ' : 'Subject Section Diagnostics & Remedial',
            isGu ? 'પસંદ કરેલ વિષયના વિભાગ A–E સરેરાશ, સ્તર વિતરણ અને ઉપચાર યાદી.' : 'Section A–E mastery averages, 4-tier breakdown & remedial priority list.',
            'A4 Portrait',
            '<div style="display:flex;gap:8px;width:100%;align-items:center;">' +
              '<select id="rep-res-diag-sub" class="select-control" style="height:36px;font-size:12.5px;flex:1;">' +
                (mappedSubs.length ? mappedSubs.map(function (sp) { return '<option value="' + esc(sp.subject.id) + '"' + (sp.subject.id === resSubjectId ? ' selected' : '') + '>' + esc(pickBi(sp.subject.name_en, sp.subject.name_gu)) + '</option>'; }).join('') : '<option value="">—</option>') +
              '</select>' +
              '<button type="button" id="btn-rep-res-diag" class="btn btn-primary btn-sm">⬇️ PDF</button>' +
            '</div>'
          ) +

          reportTile('📈', '#FEF3C7',
            isGu ? 'પરીક્ષા સરખામણી રિપોર્ટ (T1 vs T2 vs વાર્ષિક)' : 'Cross-Exam Comparison (T1 vs T2 vs Annual)',
            isGu ? 'ત્રણેય પરીક્ષાના % પ્રદર્શન અને વિદ્યાર્થીવાર સુધારા/ઘટાડાની તુલના.' : 'Normalized % progression and delta across First Term, Second Term & Annual.',
            'A4 Portrait',
            '<div style="display:flex;gap:8px;width:100%;align-items:center;">' +
              '<select id="rep-res-cmp-scope" class="select-control" style="height:36px;font-size:12.5px;flex:1;">' +
                '<option value="overall"' + (resCmpScope === 'overall' ? ' selected' : '') + '>' + (isGu ? 'સમગ્ર પરિણામ (%)' : 'Overall Result (%)') + '</option>' +
                mappedSubs.map(function (sp) { return '<option value="' + esc(sp.subject.id) + '"' + (resCmpScope === sp.subject.id ? ' selected' : '') + '>' + esc(pickBi(sp.subject.name_en, sp.subject.name_gu)) + '</option>'; }).join('') +
              '</select>' +
              '<button type="button" id="btn-rep-res-cmp" class="btn btn-primary btn-sm">⬇️ PDF</button>' +
            '</div>'
          ) +

          reportTile('🏛️', '#F5F3FF',
            isGu ? 'જાતિવાર પરિણામ પત્રક (Category Result)' : 'Official Category-Wise Result (જાતિવાર)',
            isGu ? 'GEN / SC / ST / OBC × કુમાર / કન્યા મુજબ પાસ %, ગ્રેડ A–E નિરીક્ષણ પત્રક.' : 'Official GEN/SC/ST/OBC × Boys/Girls pass % and Grade A–E inspection ledger.',
            'A4 Landscape',
            '<div style="display:flex;gap:8px;width:100%;align-items:center;">' +
              '<select id="rep-res-cat-scope" class="select-control" style="height:36px;font-size:12.5px;flex:1;">' +
                '<option value="class"' + (resCatScope === 'class' ? ' selected' : '') + '>' + (isGu ? 'પસંદ કરેલ ધોરણ' : 'Selected Class') + '</option>' +
                '<option value="school"' + (resCatScope === 'school' ? ' selected' : '') + '>' + (isGu ? 'સમગ્ર શાળા' : 'Whole School') + '</option>' +
              '</select>' +
              '<button type="button" id="btn-rep-res-cat" class="btn btn-primary btn-sm">⬇️ PDF</button>' +
            '</div>'
          ) +

          reportTile('📗', '#DCFCE7',
            isGu ? 'પરિણામ Excel વર્કબુક (.xlsx)' : 'Complete Result Excel Workbook (.xlsx)',
            isGu ? '4 શીટ્સ: વર્ગ પરિણામપત્રક, વિભાગવાર ગુણ, પરીક્ષા સરખામણી અને જાતિવાર પરિણામ.' : '4 Sheets: Class Ledger, Section-Wise Marks, Exam Comparison & Category Result.',
            '4-Sheet XLSX',
            '<button type="button" id="btn-rep-res-excel" class="btn btn-teal btn-sm">📊 ' + (isGu ? 'Excel ડાઉનલોડ (.xlsx)' : 'Download Excel (.xlsx)') + '</button>'
          ) +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     TAB 2: EXAM PLANNING REPORTS
     ======================================================================== */
  function renderExamReports(st, isGu, esc) {
    const exCalc = global.SS_EXAM_CALC;
    const grCalc = global.SS_GR_CALC;
    const classes = st.classes || [];
    const plan = exCalc.getOrInitExamPlan(st, exExamType);
    const slots = exCalc.getUniqueExamSlots(plan.timetable_rows);
    if (!exAttSlotKey || !slots.some(function (s) { return s.key === exAttSlotKey; })) {
      exAttSlotKey = (slots[0] && slots[0].key) || '';
    }

    return (
      '<div class="stack-lg">' +
        '<div class="card"><div class="card-pad form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'પરીક્ષા પસંદ કરો' : 'Exam Term') + '</label>' +
            '<select id="rep-ex-exam" class="select-control" style="height:42px;">' +
              exCalc.EXAM_TYPES.map(function (et) { return '<option value="' + et.key + '"' + (exExamType === et.key ? ' selected' : '') + '>' + esc(isGu ? et.gu : et.en) + '</option>'; }).join('') +
            '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણ ફિલ્ટર (સમયપત્રક / હોલ ટિકિટ)' : 'Class Filter (Timetable / Hall Tickets)') + '</label>' +
            '<select id="rep-ex-cls" class="select-control" style="height:42px;">' +
              '<option value="all"' + (exClassFilter === 'all' ? ' selected' : '') + '>' + (isGu ? 'તમામ ધોરણો' : 'All Classes') + '</option>' +
              classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (exClassFilter === c.id ? ' selected' : '') + '>' + esc(exCalc.classLabel(c, isGu)) + '</option>'; }).join('') +
            '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'પરીક્ષા તારીખ (હાજરી અને બંડલ માટે)' : 'Exam Slot (Attendance Sheets)') + '</label>' +
            '<select id="rep-ex-slot" class="select-control" style="height:42px;">' +
              (slots.length ? slots.map(function (sl) {
                return '<option value="' + esc(sl.key) + '"' + (sl.key === exAttSlotKey ? ' selected' : '') + '>' + esc(grCalc.formatDisplayDate(sl.date) + ' (' + sl.start_time + '-' + sl.end_time + ')') + '</option>';
              }).join('') : '<option value="">' + (isGu ? 'પહેલા પરીક્ષા સમયપત્રક બનાવો' : 'Schedule timetable first') + '</option>') +
            '</select></div>' +
        '</div></div>' +

        '<div class="grid-2">' +
          reportTile('🗓️', '#EEF4FA',
            isGu ? 'પરીક્ષા સમયપત્રક PDF' : 'Exam Timetable PDF',
            isGu ? 'તારીખ, વાર, સમય, ધોરણ, વિષય, કુલ ગુણ અને સૂચનાઓ સાથે નોટિસ-બોર્ડ રેડી PDF.' : 'Notice-board ready A4 exam schedule with dates, timings, marks & instructions.',
            plan.timetable_rows.length + ' ' + (isGu ? 'પેપર' : 'Papers'),
            '<button type="button" id="btn-rep-ex-tt" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'સમયપત્રક PDF' : 'Download Timetable') + '</button>'
          ) +

          reportTile('🗺️', '#E6FAF7',
            isGu ? 'વિઝ્યુઅલ રૂમ બેઠક ચાર્ટ PDF' : 'Visual Room Seating Charts PDF',
            isGu ? 'દરેક પરીક્ષા ખંડ માટે અલગ A4 લેન્ડસ્કેપ પાનું (રંગીન બેન્ચ લેઆઉટ સાથે).' : 'One colour-coded A4 Landscape bench map per exam room.',
            plan.rooms_config.length + ' ' + (isGu ? 'રૂમ' : 'Rooms'),
            '<button type="button" id="btn-rep-ex-seating" class="btn btn-teal btn-sm">⬇️ ' + (isGu ? 'બેઠક ચાર્ટ PDF' : 'Download Seating Charts') + '</button>'
          ) +

          reportTile('🏷️', '#FEF3C7',
            isGu ? 'કટ-રેડી ડેસ્ક સ્ટીકર્સ (12-Up A4)' : 'Cut-Ready Desk Stickers (12-Up A4)',
            isGu ? 'બેન્ચ પર ચોંટાડવા માટે મોટા બેઠક નં., નામ, ધોરણ અને રૂમ નં. વાળી શીટ.' : '12 stickers per A4 page with large Seat No., Name, Class, Room & Bench.',
            plan.seating_map.length + ' ' + (isGu ? 'સ્ટીકર' : 'Stickers'),
            '<button type="button" id="btn-rep-ex-stickers" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'ડેસ્ક સ્ટીકર્સ PDF' : 'Download Desk Stickers') + '</button>'
          ) +

          reportTile('🎫', '#EFF6FF',
            isGu ? 'વિદ્યાર્થી પ્રવેશપત્ર (Hall Tickets — 2/A4)' : 'Student Hall Tickets (2 Per A4)',
            isGu ? 'વિદ્યાર્થીનો ફોટો, બેઠક નં., રૂમ, પરીક્ષા સમયપત્રક અને નિરીક્ષક સહી ખાના સાથે.' : '2-per-A4 admit cards with photo, Seat No., room, timetable & sign slots.',
            '2-Per-A4',
            '<button type="button" id="btn-rep-ex-hall" class="btn btn-teal btn-sm">⬇️ ' + (isGu ? 'હોલ ટિકિટ PDF' : 'Download Hall Tickets') + '</button>'
          ) +

          reportTile('🧑‍🏫', '#F5F3FF',
            isGu ? 'નિરીક્ષણ ફરજ પત્રક (Invigilation Roster)' : 'Smart Invigilation Duty Roster',
            isGu ? 'તારીખ અને રૂમવાર ખંડ નિરીક્ષકની ફરજની અધિકૃત યાદી.' : 'Date × Room official invigilation duty allocation matrix.',
            plan.invigilation_duties.length + ' ' + (isGu ? 'ફરજ' : 'Duties'),
            '<button type="button" id="btn-rep-ex-invig" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'ફરજ પત્રક PDF' : 'Download Duty Roster') + '</button>'
          ) +

          reportTile('✍️', '#F0FDF4',
            isGu ? 'ઉત્તરવહી ચકાસણી સમયપત્રક PDF' : 'Paper Checking Schedule PDF',
            isGu ? 'તપાસનાર શિક્ષક, ઉત્તરવહી બંડલ અને રવિવાર બાદ જમા તારીખ પત્રક.' : 'Evaluator assignments, bundle counts & Sunday-skipped submission dates.',
            plan.paper_checking.length + ' ' + (isGu ? 'બંડલ' : 'Bundles'),
            '<button type="button" id="btn-rep-ex-check" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'ચકાસણી પત્રક PDF' : 'Download Checking Sheet') + '</button>'
          ) +

          reportTile('📋', '#FFF1F2',
            isGu ? 'રૂમ હાજરી અને પેપર બંડલ પત્રક PDF' : 'Room Attendance & Paper Bundle Sheets',
            isGu ? 'ઉપર પસંદ કરેલ તારીખ માટે દરેક રૂમનું હાજર/ગેરહાજર અને સહી પત્રક.' : 'One A4 room attendance & answer-sheet bundle cover sheet per room.',
            'A4 Portrait',
            '<button type="button" id="btn-rep-ex-att" class="btn btn-teal btn-sm">⬇️ ' + (isGu ? 'હાજરી અને બંડલ PDF' : 'Download Attendance PDF') + '</button>'
          ) +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     TAB 3: GR REGISTER & STUDENT CERTIFICATES
     ======================================================================== */
  function renderGrReports(st, isGu, esc) {
    const grCalc = global.SS_GR_CALC;
    const students = st.students || [];
    const q = grSearch.trim().toLowerCase();
    const matchedStu = students.filter(function (s) {
      if (!q) return true;
      return [s.full_name_gu, s.full_name_en, s.gr_no, s.standard].join(' ').toLowerCase().indexOf(q) >= 0;
    }).sort(function (a, b) {
      return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0);
    });

    const selectedStu = students.find(function (s) { return s.id === grStudentId; }) || matchedStu[0] || null;
    if (selectedStu) grStudentId = selectedStu.id;

    return (
      '<div class="stack-lg">' +
        // Card 1: Single-Student Certificates & Forms (Pre-selected when jumped from GR!)
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🎓</span><span>' + (isGu ? '1. વ્યક્તિગત વિદ્યાર્થી પ્રમાણપત્રો (ફોર્મ / ID / બોનાફાઈડ / LC)' : '1. Individual Student Documents (Form / ID / Bonafide / LC)') + '</span></h3></div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વિદ્યાર્થી શોધો (GR નં. કે નામ)' : 'Quick Search Student') + '</label>' +
                '<input type="search" id="rep-gr-search" class="input-control" style="height:40px;" value="' + esc(grSearch) + '" placeholder="' + (isGu ? 'GR નંબર કે નામ લખો...' : 'Type GR No. or Name...') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વિદ્યાર્થી પસંદ કરો' : 'Select Student') + '</label>' +
                '<select id="rep-gr-stu" class="select-control" style="height:40px;">' +
                  (matchedStu.length ? matchedStu.map(function (s) {
                    const stTag = s.status === 'lc_issued' ? ' [LC]' : (s.status === 'draft' ? ' [Draft]' : '');
                    return '<option value="' + esc(s.id) + '"' + (selectedStu && s.id === selectedStu.id ? ' selected' : '') + '>' +
                      esc('GR ' + s.gr_no + ' — ' + (isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + ' (Std ' + s.standard + ')' + stTag) +
                    '</option>';
                  }).join('') : '<option value="">' + (isGu ? 'કોઈ વિદ્યાર્થી નથી' : 'No students') + '</option>') +
                '</select></div>' +
            '</div>' +

            (selectedStu
              ? '<div class="sub-box" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
                  '<div><strong style="color:var(--navy-800);font-size:14.5px;">' + esc(selectedStu.full_name_gu || selectedStu.full_name_en) + '</strong>' +
                    '<div style="font-size:12px;color:var(--text-muted);">GR ' + esc(selectedStu.gr_no) + ' &bull; ' + (isGu ? 'ધો. ' : 'Std ') + esc(selectedStu.standard + (selectedStu.division ? '-' + selectedStu.division : '')) + ' &bull; Status: <strong>' + esc(String(selectedStu.status).toUpperCase()) + '</strong></div></div>' +
                  '<div class="btn-row">' +
                    '<button type="button" id="btn-rep-gr-form" class="btn btn-primary btn-sm">📄 ' + (isGu ? 'પ્રવેશ ફોર્મ' : 'Adm Form') + '</button>' +
                    '<button type="button" id="btn-rep-gr-id" class="btn btn-outline btn-sm">🪪 ' + (isGu ? 'ID કાર્ડ' : 'ID Card') + '</button>' +
                    '<button type="button" id="btn-rep-gr-bona" class="btn btn-teal btn-sm">🏅 ' + (isGu ? 'બોનાફાઈડ' : 'Bonafide') + '</button>' +
                    '<button type="button" id="btn-rep-gr-char" class="btn btn-soft btn-sm">🌟 ' + (isGu ? 'ચારિત્ર્ય' : 'Character') + '</button>' +
                    '<button type="button" id="btn-rep-gr-study" class="btn btn-soft btn-sm">📘 ' + (isGu ? 'અભ્યાસ' : 'Study Cert') + '</button>' +
                    '<button type="button" id="btn-rep-gr-extract" class="btn btn-soft btn-sm">📑 ' + (isGu ? 'જન્મ/જાતિ ઉતારો' : 'GR Extract') + '</button>' +
                    '<button type="button" id="btn-rep-gr-transfer" class="btn btn-outline btn-sm">✉️ ' + (isGu ? 'ફેરબદલી પત્ર' : 'Transfer Letter') + '</button>' +
                    '<button type="button" id="btn-rep-gr-lc" class="btn btn-danger-soft btn-sm">📜 ' + (isGu ? 'દ્વિભાષી LC' : 'Bilingual LC') + '</button>' +
                  '</div>' +
                '</div>'
              : '<div style="font-size:12.5px;color:var(--text-muted);">' + (isGu ? 'GR રજિસ્ટરમાં વિદ્યાર્થી ઉમેર્યા બાદ અહીંથી તમામ પ્રમાણપત્રો ડાઉનલોડ કરી શકાશે.' : 'Add students in GR Register first.') + '</div>') +
          '</div>' +
        '</div>' +

        // Card 2: School-Wide GR Registers & Filters
        '<div class="card"><div class="card-pad form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'શૈક્ષણિક વર્ષ (તારીજ / આવક-જાવક)' : 'Academic Year (Tarij / IO)') + '</label>' +
            '<select id="rep-gr-year" class="select-control" style="height:40px;">' +
              grCalc.ACADEMIC_YEARS.map(function (y) { return '<option value="' + y + '"' + (y === grYear ? ' selected' : '') + '>' + y + '</option>'; }).join('') +
            '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણ ફિલ્ટર (8-Up ID શીટ)' : 'Standard Filter (8-Up IDs)') + '</label>' +
            '<select id="rep-gr-std" class="select-control" style="height:40px;">' +
              '<option value="all"' + (grStdFilter === 'all' ? ' selected' : '') + '>' + (isGu ? 'તમામ ધોરણો (9–12)' : 'All Standards (9–12)') + '</option>' +
              grCalc.STANDARDS.map(function (sd) { return '<option value="' + sd + '"' + (grStdFilter === sd ? ' selected' : '') + '>' + (isGu ? 'ધોરણ ' : 'Std ') + sd + '</option>'; }).join('') +
            '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'GR તારીજ કટઓફ' : 'GR Tarij Cutoff') + '</label>' +
            '<select id="rep-gr-cutoff" class="select-control" style="height:40px;">' +
              '<option value="july31"' + (grTarijCutoff === 'july31' ? ' selected' : '') + '>' + (isGu ? '31 જુલાઈ કટઓફ' : '31 July Cutoff') + '</option>' +
              '<option value="today"' + (grTarijCutoff === 'today' ? ' selected' : '') + '>' + (isGu ? 'આજ સુધી' : 'Up to Today') + '</option>' +
            '</select></div>' +
        '</div></div>' +

        '<div class="grid-2">' +
          reportTile('📝', '#EEF4FA',
            isGu ? 'ખાલી પ્રવેશ અરજી ફોર્મ (Blank Form)' : 'Blank Admission Form PDF',
            isGu ? 'નવા પ્રવેશ માટે વાલીને હાથથી ભરવા આપવાનો ખાલી A4 નમૂનો.' : 'Clean blank A4 admission form template for parent hand-filling.',
            'A4 Portrait',
            '<button type="button" id="btn-rep-gr-blank" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'ખાલી ફોર્મ PDF' : 'Download Blank Form') + '</button>'
          ) +

          reportTile('🪪', '#E6FAF7',
            isGu ? '8-Up આડા ID કાર્ડ શીટ PDF' : '8-Up Horizontal ID Card Sheet',
            isGu ? 'એક A4 પાના પર 8 કટ-રેડી પાસપોર્ટ ફોટો સાથેના વિદ્યાર્થી ઓળખપત્રો.' : '8 cut-ready horizontal student ID cards per A4 page with photos.',
            '8-Up A4',
            '<button type="button" id="btn-rep-gr-idsheet" class="btn btn-teal btn-sm">⬇️ ' + (isGu ? '8-Up ID શીટ PDF' : 'Download 8-Up IDs') + '</button>'
          ) +

          reportTile('📖', '#EFF6FF',
            isGu ? 'વયપત્રક / જનરલ રજીસ્ટર (GR) લેજર' : 'Vaypatrak / Master GR Ledger Book',
            isGu ? 'તમામ નોંધાયેલ વિદ્યાર્થીઓનું સત્તાવાર વયપત્રક રજીસ્ટર (10 હરોળ/પાનું).' : 'Official A4 Landscape Vaypatrak ledger book (10 students per page).',
            'A4 Landscape',
            '<button type="button" id="btn-rep-gr-vay" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'વયપત્રક PDF' : 'Download Vaypatrak') + '</button>'
          ) +

          reportTile('🔄', '#FEF3C7',
            isGu ? 'આવક-જાવક રજીસ્ટર (Inward–Outward)' : 'Inward–Outward Register PDF & Excel',
            isGu ? '1લી જૂન સંખ્યા + નવા પ્રવેશ - LC કમી = ચાલુ સંખ્યાનો સત્તાવાર હિસાબ.' : '1st June Opening + Inward Admissions - Outward LC = Current Strength.',
            grYear,
            '<div class="btn-row">' +
              '<button type="button" id="btn-rep-gr-io-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button>' +
              '<button type="button" id="btn-rep-gr-io-xl" class="btn btn-teal btn-sm">📊 Excel</button>' +
            '</div>'
          ) +

          reportTile('📋', '#F5F3FF',
            isGu ? 'GR તારીજ (1 પાનું / ત્રણેય પાનાં)' : 'Official GR Tarij Pack (1 or 3 Pages)',
            isGu ? 'GR તારીજ, ધોરણ-પ્રવાહ સંખ્યા અને જાતિવાર મેટ્રિક્સ નિરીક્ષણ પત્રકો.' : 'GR Tarij, Class-Stream strength & Category Matrix inspection sheets.',
            grYear,
            '<div class="btn-row">' +
              '<button type="button" id="btn-rep-gr-tj1" class="btn btn-outline btn-sm">⬇️ ' + (isGu ? 'માત્ર GR તારીજ' : 'GR Tarij Only') + '</button>' +
              '<button type="button" id="btn-rep-gr-tj3" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'ત્રણેય પાનાં PDF' : 'All 3 Pages PDF') + '</button>' +
            '</div>'
          ) +

          reportTile('♿', '#E0F2FE',
            isGu ? 'દિવ્યાંગ (CWSN) વિદ્યાર્થી રજીસ્ટર PDF & Excel' : 'Divyang (CWSN) Student Register PDF & Excel',
            isGu ? 'UDID, દિવ્યાંગતા %, સાધન સહાય, પરીક્ષા લહિયા અને શિષ્યવૃત્તિ સાથે સત્તાવાર પત્રક.' : 'Official CWSN register with UDID, disability %, aids, exam writer & scholarship.',
            (st.gr_divyang || []).length + ' CWSN',
            '<div class="btn-row"><button type="button" id="btn-rep-gr-div-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button><button type="button" id="btn-rep-gr-div-xl" class="btn btn-teal btn-sm">📊 Excel</button></div>'
          ) +

          reportTile('📗', '#DCFCE7',
            isGu ? 'માસ્ટર GR Excel વર્કબુક (.xlsx)' : 'Master GR Excel Workbook (.xlsx)',
            isGu ? '4 શીટ્સ: સંપૂર્ણ વિદ્યાર્થી GR યાદી, ધોરણવાર સંખ્યા, જાતિ મેટ્રિક્સ અને આવક-જાવક.' : '4 Sheets: Full Master GR, Class-Stream, Category Matrix & Inward-Outward.',
            '4-Sheet XLSX',
            '<button type="button" id="btn-rep-gr-excel" class="btn btn-teal btn-sm">📊 ' + (isGu ? 'માસ્ટર Excel (.xlsx)' : 'Download Master Excel') + '</button>'
          ) +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     TAB 4: STAFF & TIME TABLE REPORTS
     ======================================================================== */
  function renderTimetableReports(st, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const exCalc = global.SS_EXAM_CALC;
    const classes = st.classes || [];
    const staff = st.staff || [];

    return (
      '<div class="stack-lg">' +
        '<div class="card"><div class="card-pad form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણવાર ટાઇમટેબલ માટે ધોરણ પસંદ કરો' : 'Select Class for Class Time Table') + '</label>' +
            '<select id="rep-tt-cls" class="select-control" style="height:42px;">' +
              (classes.length ? classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === ttClassId ? ' selected' : '') + '>' + esc(exCalc.classLabel(c, isGu)) + '</option>'; }).join('') : '<option value="">—</option>') +
            '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'શિક્ષકવાર ટાઇમટેબલ માટે શિક્ષક પસંદ કરો' : 'Select Teacher for Teacher Time Table') + '</label>' +
            '<select id="rep-tt-tr" class="select-control" style="height:42px;">' +
              (staff.length ? staff.map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === ttTeacherId ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('') : '<option value="">—</option>') +
            '</select></div>' +
        '</div></div>' +

        '<div class="grid-2">' +
          reportTile('🏫', '#EEF4FA',
            isGu ? 'ધોરણવાર સાપ્તાહિક સમયપત્રક PDF' : 'Class Weekly Time Table PDF',
            isGu ? 'સોમ–શુક્ર 8 તાસ + શનિવાર M.D. અને 4 તાસ સાથે સિંગલ A4 લેન્ડસ્કેપ.' : 'Single-page A4 Landscape Mon–Fri (8P) + Saturday (M.D. + 4P).',
            'A4 Landscape',
            '<button type="button" id="btn-rep-tt-class" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'ધોરણ ટાઇમટેબલ PDF' : 'Download Class PDF') + '</button>'
          ) +

          reportTile('👨‍🏫', '#E6FAF7',
            isGu ? 'શિક્ષકવાર વ્યક્તિગત સમયપત્રક PDF' : 'Particular Teacher Time Table PDF',
            isGu ? 'પસંદ કરેલ શિક્ષકના તમામ ધોરણ અને ખાલી તાસ દર્શાવતું સિંગલ A4.' : 'Shows every assigned class & free slot for the selected teacher.',
            'A4 Landscape',
            '<button type="button" id="btn-rep-tt-teacher" class="btn btn-teal btn-sm">⬇️ ' + (isGu ? 'શિક્ષક ટાઇમટેબલ PDF' : 'Download Teacher PDF') + '</button>'
          ) +

          reportTile('📝', '#FEF3C7',
            isGu ? 'ખાલી ટાઇમટેબલ નમૂનો (Blank Template)' : 'Blank Handwritten Time Table PDF',
            isGu ? 'શાળાના બેલ ટાઇમિંગ અને રિસેસ સાથે હાથથી લખવા માટેનો ખાલી નમૂનો.' : 'Blank fillable grid preserving your exact school bell timings & recesses.',
            'A4 Landscape',
            '<button type="button" id="btn-rep-tt-blank" class="btn btn-outline btn-sm">⬇️ ' + (isGu ? 'ખાલી ટાઇમટેબલ PDF' : 'Download Blank PDF') + '</button>'
          ) +

          reportTile('⏰', '#EFF6FF',
            isGu ? 'સામાન્ય શાળા બેલ ટાઇમિંગ શીટ' : 'General School Bell Schedule PDF',
            isGu ? 'પ્રાર્થના, તાસ અને રિસેસના સમય દર્શાવતું સામાન્ય શાળા સમયપત્રક.' : 'Notice-board school prayer, period & recess bell schedule.',
            'A4 Landscape',
            '<button type="button" id="btn-rep-tt-general" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'બેલ શેડ્યૂલ PDF' : 'Download Bell PDF') + '</button>'
          ) +

          reportTile('👨‍🏫', '#E0F2FE',
            isGu ? 'સ્ટાફ સંપૂર્ણ સર્વિસ પ્રોફાઈલ પત્રક PDF' : 'Staff Full Service Directory PDF',
            isGu ? 'લાયકાત, વિષય, દાખલ તારીખ, GPF/CPF અને મોબાઇલ સાથે સંપૂર્ણ સ્ટાફ પત્રક.' : 'A4 Landscape service directory with qualification, joining date, GPF/CPF & mobile.',
            'A4 Landscape',
            '<button type="button" id="btn-rep-stf-dir-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +

          reportTile('📝', '#FEF3C7',
            isGu ? 'સ્ટાફ રજા અને તાલીમ રજીસ્ટર PDF' : 'Staff Leave & Training Registers PDF',
            isGu ? 'CL/HPL/ML રજા રજીસ્ટર તથા DIET/GCERT/DIKSHA તાલીમ રજીસ્ટર PDF.' : 'Official A4 Landscape Staff Leave Register and Staff Training Register PDFs.',
            'A4 Landscape',
            '<div class="btn-row"><button type="button" id="btn-rep-stf-lv-pdf" class="btn btn-primary btn-sm">📝 ' + (isGu ? 'રજા રજી.' : 'Leaves') + '</button><button type="button" id="btn-rep-stf-trn-pdf" class="btn btn-teal btn-sm">🎓 ' + (isGu ? 'તાલીમ રજી.' : 'Trainings') + '</button></div>'
          ) +

          reportTile('🔄', '#FFF1F2',
            isGu ? 'તાજેતરની દૈનિક પ્રોક્સી વ્યવસ્થા સ્લિપ PDF' : 'Latest Daily Proxy Arrangement Slip PDF',
            isGu ? 'છેલ્લે સેવ કરેલ ઓટો-પ્રોક્સી અવેજી તાસ વ્યવસ્થા પત્રક (શિક્ષક સહી ખાના સાથે).' : 'Latest saved daily auto-proxy timetable slip with teacher signature column.',
            (st.tt_proxies || []).length + ' ' + (isGu ? 'દિવસ' : 'Days'),
            '<button type="button" id="btn-rep-tt-proxy-pdf" class="btn btn-primary btn-sm">⬇️ ' + (isGu ? 'પ્રોક્સી સ્લિપ PDF' : 'Latest Proxy PDF') + '</button>'
          ) +

          reportTile('📊', '#DCFCE7',
            isGu ? 'સ્ટાફ માસ્ટર Excel વર્કબુક (3-Sheet .xlsx)' : 'Staff Master Excel Workbook (3-Sheet .xlsx)',
            isGu ? '3 શીટ્સ: સ્ટાફ સર્વિસ પ્રોફાઈલ, રજા રજીસ્ટર અને તાલીમ રજીસ્ટર.' : '3 Sheets: Staff Service Profiles, Leave Register & Training Log.',
            '3-Sheet XLSX',
            '<button type="button" id="btn-rep-tt-staff-xl" class="btn btn-teal btn-sm">📊 ' + (isGu ? 'સ્ટાફ Excel (.xlsx)' : 'Download Staff Excel') + '</button>'
          ) +
        '</div>' +
      '</div>'
    );
  }


  /* ========================================================================
     TAB 5: FINANCE, ACCOUNTS, GRANTS, BILLS & DEAD STOCK REPORTS
     ======================================================================== */
  function renderFinanceReports(st, isGu, esc) {
    const calc = global.SS_FIN_CALC;
    if (!calc) return '';
    if (!finFy) finFy = calc.getDefaultFY();
    const fyOpts = calc.getFYOptions(st);
    const snap = calc.computeFinanceSnapshot(st, finFy);

    return (
      '<div class="stack-lg">' +
        '<div class="card"><div class="card-pad" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
          '<div class="btn-row">' +
            '<label class="field-label" style="margin:0;">' + (isGu ? 'નાણાકીય વર્ષ (FY):' : 'Financial Year:') + '</label>' +
            '<select id="rep-fin-fy" class="select-control" style="height:40px;width:auto;min-width:130px;">' +
              fyOpts.map(function (y) { return '<option value="' + esc(y) + '"' + (y === finFy ? ' selected' : '') + '>FY ' + esc(y) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<span class="badge badge-navy">' + (isGu ? 'સંકલિત બેલેન્સ: ' : 'Combined Balance: ') + esc(calc.fmtRs(snap.totals.closing)) + '</span>' +
        '</div></div>' +

        '<div class="grid-2">' +
          reportTile('📑', '#EEF4FA',
            isGu ? 'સંકલિત 3-ખાતા હિસાબ સારાંશ PDF' : 'Combined 3-Account Summary PDF',
            isGu ? 'રોકડ, આચાર્ય ખાતું, SMC ખાતું, ગ્રાન્ટ બેલેન્સ અને ઓડિટ પેરિટી રિપોર્ટ.' : 'Cash, Principal & SMC closings, Grant balances & Audit health summary.',
            'A4 Portrait',
            '<button type="button" id="btn-rep-fin-summary" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('💵', '#E6FAF7',
            isGu ? 'રોકડ રોજમેળ (Cash Book) PDF' : 'School Cash Book PDF',
            isGu ? 'તમામ રોકડ આવક, ખર્ચ, કોન્ટ્રા અને ચાલુ સિલક સાથે A4 લેન્ડસ્કેપ રોજમેળ.' : 'Complete Cash account ledger with running balance.',
            'A4 Landscape',
            '<button type="button" id="btn-rep-fin-cash" class="btn btn-teal btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('🏛️', '#EFF6FF',
            isGu ? 'આચાર્ય ખાતાવહી (Principal Book) PDF' : 'Principal Account Book PDF',
            isGu ? 'આચાર્ય બેંક ખાતાની વાઉચરવાર ખાતાવહી અને બંધ સિલક પત્રક.' : 'Voucher-by-voucher Principal bank account ledger.',
            'A4 Landscape',
            '<button type="button" id="btn-rep-fin-prn" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('🤝', '#F0FDFA',
            isGu ? 'SMC ખાતાવહી (SMC Account Book) PDF' : 'SMC Account Book PDF',
            isGu ? 'SMC ઠરાવ નંબર, ગ્રાન્ટ અને ખર્ચ સાથે SMC ખાતાની સત્તાવાર ખાતાવહી.' : 'Official SMC bank ledger with resolution numbers & grants.',
            'A4 Landscape',
            '<button type="button" id="btn-rep-fin-smc" class="btn btn-teal btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('🧾', '#FEF3C7',
            isGu ? 'બિલ ફાઈલ ઇન્ડેક્સ પત્રક PDF' : 'Bill Vault Box-File Index PDF',
            isGu ? 'ફાઈલ નં., બિલ નં., વેપારી, કુલ રકમ અને ચૂકવણી સ્થિતિનો ઇન્ડેક્સ.' : 'Box-file cover index with bill numbers, vendors & payment status.',
            snap.bills.length + ' Bills',
            '<button type="button" id="btn-rep-fin-bills" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('🎁', '#F5F3FF',
            isGu ? 'શાળા દાતા રજીસ્ટર PDF' : 'School Donor Register PDF',
            isGu ? 'રોકડ અને વસ્તુ દાન આપનાર તમામ દાતાઓનું નાણાકીય વર્ષવાર રજીસ્ટર.' : 'Complete Cash & In-Kind Donor register for FY ' + finFy + '.',
            snap.donors.length + ' Donors',
            '<button type="button" id="btn-rep-fin-donors" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('🪑', '#FFF1F2',
            isGu ? 'કાયમી ડેડસ્ટોક રજીસ્ટર PDF' : 'Permanent Dead Stock Register PDF',
            isGu ? 'રૂમ, જથ્થો, કિંમત, સ્રોત અને રાઇટ-ઓફ ઠરાવ નંબર સાથે ડેડસ્ટોક.' : 'Full asset register with room, qty, value, source & condition.',
            snap.assets.length + ' Items',
            '<button type="button" id="btn-rep-fin-assets" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('📗', '#DCFCE7',
            isGu ? 'સંપૂર્ણ હિસાબ Excel વર્કબુક (.xlsx)' : 'Complete Finance Excel Workbook (.xlsx)',
            isGu ? '6 શીટ્સ: 3-ખાતા સારાંશ, રોજમેળ, ગ્રાન્ટ, બિલ વોલ્ટ, દાતા અને ડેડસ્ટોક.' : '6 Sheets: Summary, Cashbook, Grants, Bills, Donors & Dead Stock.',
            '6-Sheet XLSX',
            '<button type="button" id="btn-rep-fin-xl" class="btn btn-teal btn-sm">📊 Excel (.xlsx)</button>'
          ) +
        '</div>' +
      '</div>'
    );
  }


  /* ========================================================================
     TAB 6: ATTENDANCE, CLASS MANAGEMENT & PRINCIPAL DESK REPORTS (PHASE 8)
     ======================================================================== */
  function renderOpsReports(st, isGu, esc) {
    const calc = global.SS_OPS_CALC;
    const exCalc = global.SS_EXAM_CALC;
    if (!calc) return '';
    const classes = st.classes || [];
    if (!opsClassId || !classes.some(function (c) { return c.id === opsClassId; })) {
      opsClassId = (classes[0] && classes[0].id) || '';
    }
    if (!opsYm) opsYm = calc.currentYm();

    return (
      '<div class="stack-lg">' +
        '<div class="card"><div class="card-pad form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણ / વર્ગ (હાજરી અને યાદી માટે)' : 'Class / Division') + '</label>' +
            '<select id="rep-ops-cls" class="select-control" style="height:40px;">' +
              (classes.length
                ? classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === opsClassId ? ' selected' : '') + '>' + esc(exCalc ? exCalc.classLabel(c, isGu) : ('Std ' + c.standard + '-' + c.division)) + '</option>'; }).join('')
                : '<option value="">—</option>') +
            '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'માસ પસંદ કરો (માસિક રજીસ્ટર / સ્ટાફ મસ્ટર)' : 'Month (Monthly Register / Staff Muster)') + '</label>' +
            '<input type="month" id="rep-ops-ym" class="input-control" style="height:40px;" value="' + esc(opsYm) + '" /></div>' +
        '</div></div>' +

        '<div class="grid-2">' +
          reportTile('📅', '#DCFCE7',
            isGu ? 'માસિક વિદ્યાર્થી હાજરી પત્રક PDF' : 'Monthly Student Attendance Register PDF',
            isGu ? '1 થી 31 તારીખ, રવિવાર/રજા, P/A/L અને % સાથે A4 લેન્ડસ્કેપ હાજરી પત્રક.' : 'A4 Landscape 1–31 monthly register with Sundays/holidays, P/A/L & %.',
            'A4 Landscape',
            '<div class="btn-row"><button type="button" id="btn-rep-ops-att-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button><button type="button" id="btn-rep-ops-att-xl" class="btn btn-teal btn-sm">📊 Excel</button></div>'
          ) +
          reportTile('🚨', '#FFF1F2',
            isGu ? 'ઓછી હાજરી (<75%) & ગેરહાજર યાદી PDF' : 'Low Attendance (<75%) & Absence List PDF',
            isGu ? 'સત્ર દરમિયાન 75% થી ઓછી હાજરી અથવા સતત 3+ દિવસ ગેરહાજર વિદ્યાર્થીઓ.' : 'Students below 75% attendance or 3+ consecutive absent days.',
            'A4 Portrait',
            '<button type="button" id="btn-rep-ops-alerts-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('👨‍🏫', '#E6FAF7',
            isGu ? 'સ્ટાફ હાજરી અને CL મસ્ટર રોલ PDF' : 'Staff Monthly Muster & CL Roll PDF',
            isGu ? 'તમામ સ્ટાફની માસિક હાજરી, CL, ML, EL, OD અને વર્ષના કુલ CL સાથે.' : 'Monthly staff muster roll with P/CL/ML/EL/OD & YTD CL count.',
            'A4 Landscape',
            '<div class="btn-row"><button type="button" id="btn-rep-ops-staff-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button><button type="button" id="btn-rep-ops-staff-xl" class="btn btn-teal btn-sm">📊 Excel</button></div>'
          ) +
          reportTile('👥', '#EFF6FF',
            isGu ? 'વર્ગ વિદ્યાર્થી યાદી (Class Roster) PDF' : 'Class Student Roster PDF & Excel',
            isGu ? 'રોલ નંબર, GR, નામ, જાતિ, કેટેગરી અને વાલી મોબાઇલ સાથે વર્ગ યાદી.' : 'Roll no, GR, full name, gender, category & parent mobile roster.',
            'A4 Portrait',
            '<div class="btn-row"><button type="button" id="btn-rep-ops-roster-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button><button type="button" id="btn-rep-ops-roster-xl" class="btn btn-teal btn-sm">📊 Excel</button></div>'
          ) +
          reportTile('🎖️', '#FEF3C7',
            isGu ? 'આચાર્ય શાળા નિરીક્ષણ બ્રીફ PDF' : 'Principal Executive Inspection Brief PDF',
            isGu ? 'GR સંખ્યા, આજની હાજરી, સ્ટાફ, ભંડોળ અને બાકી પત્રોનો 1-પેજ સારાંશ.' : 'One-page executive summary across GR, attendance, staff, funds & letters.',
            'A4 Portrait',
            '<button type="button" id="btn-rep-ops-brief-pdf" class="btn btn-teal btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('⭐', '#FEF3C7',
            isGu ? 'વર્ગ પરફોર્મન્સ & ગ્રેડિંગ પત્રક PDF' : 'Class Overall Performance & Grading PDF',
            isGu ? 'પરિણામ સરેરાશ, હાજરી, સ્વચ્છતા, શિસ્ત/વર્તન અને વિદ્યાર્થી સિદ્ધિઓ સાથે વર્ગ ગ્રેડ.' : 'Academic result avg, attendance, cleanliness, behaviour & achievements card.',
            'A4 Portrait',
            '<button type="button" id="btn-rep-ops-perf-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('🧾', '#E6FAF7',
            isGu ? 'મુલાકાતી & સ્ટાફ મૂવમેન્ટ રજીસ્ટર PDF' : 'Visitor & Staff Movement Registers PDF',
            isGu ? 'શાળા મુલાકાતી રજીસ્ટર અને સ્ટાફ મૂવમેન્ટ રજીસ્ટરના સત્તાવાર A4 લેન્ડસ્કેપ PDF.' : 'Official A4 Landscape Visitor Register and Staff Movement Register PDFs.',
            'A4 Landscape',
            '<div class="btn-row"><button type="button" id="btn-rep-ops-vis-pdf" class="btn btn-primary btn-sm">🧾 ' + (isGu ? 'મુલાકાતી' : 'Visitors') + '</button><button type="button" id="btn-rep-ops-mov-pdf" class="btn btn-teal btn-sm">🚶 ' + (isGu ? 'મૂવમેન્ટ' : 'Movement') + '</button></div>'
          ) +
          reportTile('📨', '#F5F3FF',
            isGu ? 'આવક–જાવક પત્ર રજીસ્ટર & આચાર્ય Excel' : 'Circular Register PDF & Principal Excel',
            isGu ? 'આવક–જાવક, નોટિસ, મુલાકાતી, મૂવમેન્ટ, સભા અને લોગબુકની 6-શીટ Excel વર્કબુક.' : 'Inward/Outward A4 register PDF plus 6-sheet Principal Excel workbook.',
            'PDF + XLSX',
            '<div class="btn-row"><button type="button" id="btn-rep-ops-circ-pdf" class="btn btn-primary btn-sm">⬇️ PDF</button><button type="button" id="btn-rep-ops-prn-xl" class="btn btn-teal btn-sm">📊 Excel</button></div>'
          ) +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     TAB 7: COMMITTEES & MEETINGS REPORTS (SMC, BAL SAMITI & PTA)
     ======================================================================== */
  function renderCommitteesReports(st, isGu, esc) {
    return (
      '<div class="grid-2">' +
        reportTile('🤝', '#EEF4FA',
          isGu ? 'SMC સભ્ય રજીસ્ટર PDF' : 'SMC Member Register PDF',
          isGu ? 'અધ્યક્ષ, ઉપાધ્યક્ષ, સભ્ય સચિવ, વાલી સભ્યો, જાતિ, મોબાઇલ અને મુદત સાથે A4 લેન્ડસ્કેપ.' : 'A4 Landscape SMC member directory with roles, gender, category, mobile & term dates.',
          (st.smc_members || []).length + ' ' + (isGu ? 'સભ્યો' : 'Members'),
          '<button type="button" id="btn-rep-comm-smc-mem" class="btn btn-primary btn-sm">⬇️ PDF</button>'
        ) +
        reportTile('📜', '#E6FAF7',
          isGu ? 'સત્તાવાર SMC ઠરાવ બુક (Resolution Book) PDF' : 'Official SMC ઠરાવ બુક (Resolution Book) PDF',
          isGu ? 'દરેક ઠરાવ માટે અલગ A4 પાનું, હાજર SMC સભ્યોની સહી ખાના અને અમલીકરણ નોંધ સાથે.' : 'One A4 page per resolution with attending SMC member signature blocks.',
          (st.smc_resolutions || []).length + ' ' + (isGu ? 'ઠરાવ' : 'Res.'),
          '<button type="button" id="btn-rep-comm-smc-res" class="btn btn-teal btn-sm">📖 ' + (isGu ? 'ઠરાવ બુક PDF' : 'Resolution Book') + '</button>'
        ) +
        reportTile('📋', '#EFF6FF',
          isGu ? 'SMC વાર્ષિક કાર્ય આયોજન / SDP PDF' : 'SMC Annual Work Plan (SDP) PDF',
          isGu ? 'ત્રિમાસિક આયોજન, અંદાજિત બજેટ ₹ અને કાર્ય સ્થિતિ સાથે શાળા વિકાસ યોજના.' : 'School Development Plan with quarters, estimated budget & completion status.',
          (st.smc_work_plan || []).length + ' ' + (isGu ? 'કાર્યો' : 'Items'),
          '<button type="button" id="btn-rep-comm-smc-plan" class="btn btn-primary btn-sm">⬇️ PDF</button>'
        ) +
        reportTile('🧒', '#FEF3C7',
          isGu ? 'બાળ સમિતિ પત્રક & હોદ્દેદાર બેજ PDF' : 'Bal Samiti Roster & Leader ID Badges PDF',
          isGu ? 'બાળ સમિતિ રચના પત્રક તથા તમામ પ્રમુખ/સભ્યોના 8-per-page કટ-રેડી બેજ A4 PDF.' : 'Student committee roster plus 8-per-page cut-ready student leader ID badges.',
          (st.bal_samitis || []).length + ' ' + (isGu ? 'સમિતિ' : 'Comm.'),
          '<div class="btn-row"><button type="button" id="btn-rep-comm-bal" class="btn btn-primary btn-sm">📄 ' + (isGu ? 'પત્રક PDF' : 'Roster PDF') + '</button><button type="button" id="btn-rep-comm-badges" class="btn btn-teal btn-sm">🪪 ' + (isGu ? 'બેજ PDF' : 'Badges PDF') + '</button></div>'
        ) +
        reportTile('👨‍👩‍👧', '#FFF1F2',
          isGu ? 'તાજેતરની વાલી સભા (PTA) હાજરી & મિનિટ્સ PDF' : 'Latest Parent Meeting (PTA) Attendance & Minutes PDF',
          isGu ? 'છેલ્લી વાલી સભાની વિદ્યાર્થી–વાલી સહી શીટ તથા સભા મિનિટ્સ PDF.' : 'Auto-populated Parent Signature Attendance Sheet and Minutes PDF for latest PTA.',
          (st.pta_meetings || []).length + ' PTA',
          '<div class="btn-row"><button type="button" id="btn-rep-comm-pta-att" class="btn btn-teal btn-sm">✍️ ' + (isGu ? 'હાજરી PDF' : 'Sign Sheet') + '</button><button type="button" id="btn-rep-comm-pta-min" class="btn btn-primary btn-sm">📄 ' + (isGu ? 'મિનિટ્સ' : 'Minutes') + '</button></div>'
        ) +
        reportTile('📗', '#DCFCE7',
          isGu ? 'સમિતિ અને સભા માસ્ટર Excel (5-Sheet .xlsx)' : 'Committees & Meetings Master Excel (5-Sheet .xlsx)',
          isGu ? '5 શીટ્સ: SMC સભ્યો, ઠરાવ બુક, વાર્ષિક આયોજન, બાળ સમિતિઓ અને વાલી સભા.' : '5 Sheets: SMC Members, Resolutions, Work Plan, Bal Samitis & Parent Meetings.',
          '5-Sheet XLSX',
          '<button type="button" id="btn-rep-comm-xl" class="btn btn-teal btn-sm">📊 Excel (.xlsx)</button>'
        ) +
      '</div>'
    );
  }


  function renderActivitiesOmrReports(st, isGu, esc) {
    const tests = (st.omr_tests || []).slice().sort(function (a, b) {
      return String(b.test_date || '').localeCompare(String(a.test_date || ''));
    });
    if (!repOmrTestId || !tests.some(function (t) { return t.id === repOmrTestId; })) {
      repOmrTestId = tests[0] ? tests[0].id : '';
    }
    const selTest = tests.find(function (t) { return t.id === repOmrTestId; }) || null;
    const selResCount = selTest ? (st.omr_results || []).filter(function (r) { return r.test_id === selTest.id; }).length : 0;

    return (
      '<div class="stack-lg">' +
        '<div class="grid-2">' +
          reportTile('🎉', '#FDF2F8',
            isGu ? 'વાર્ષિક પ્રવૃત્તિ અને ઉજવણી રજીસ્ટર PDF' : 'Annual School Activities & Events Register PDF',
            isGu ? 'શાળાના તમામ રાષ્ટ્રીય ઉત્સવો, રમતોત્સવ, વિજ્ઞાન મેળો, સહભાગી કુમાર/કન્યા અને અહેવાલ.' : 'Complete annual event calendar, coordinator, Boy/Girl counts & reports on A4.',
            (st.act_events || []).length + ' ' + (isGu ? 'ઇવેન્ટ્સ' : 'Events'),
            '<button type="button" id="btn-rep-act-events" class="btn btn-primary btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('🏆', '#FFFBEB',
            isGu ? 'સ્પર્ધા વિજેતા અને વિદ્યાર્થી સિદ્ધિ પત્રક PDF' : 'Competition Winners & Student Awards List PDF',
            isGu ? 'શાળા, તાલુકા, જિલ્લા અને રાજ્ય કક્ષાના તમામ વિજેતા વિદ્યાર્થીઓની GR આધારિત યાદી.' : 'GR-linked competition winners, ranks, levels & guide teachers A4 register.',
            (st.act_awards || []).length + ' ' + (isGu ? 'વિજેતા' : 'Awards'),
            '<button type="button" id="btn-rep-act-awards" class="btn btn-teal btn-sm">⬇️ PDF</button>'
          ) +
          reportTile('📗', '#DCFCE7',
            isGu ? 'વાર્ષિક પ્રવૃત્તિ & વિજેતા Excel (.xlsx)' : 'Annual Activities & Winners Excel (.xlsx)',
            isGu ? '2 શીટ્સ: Annual Events અને Competition Winners સીધા Excel માં નિકાસ કરો.' : '2 Sheets: Annual Events & Competition Winners workbook.',
            '2-Sheet XLSX',
            '<button type="button" id="btn-rep-act-xl" class="btn btn-teal btn-sm">📊 Excel (.xlsx)</button>'
          ) +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📷</span><span>' + (isGu ? 'OMR SnapGrade (એકમ કસોટી / MCQ) રિપોર્ટ્સ' : 'OMR SnapGrade (Unit Test / MCQ) Reports') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'કોઈપણ OMR ટેસ્ટ પસંદ કરીને શીટ્સ, સ્કોરબોર્ડ, પ્રશ્નવાર વિશ્લેષણ PDF અને Excel ડાઉનલોડ કરો.' : 'Select any OMR test to download Blank/Class OMR sheets, Scoreboard, Item Analysis PDFs & Excel.') + '</p></div>' +
            (tests.length ? (
              '<select id="rep-omr-test-sel" class="select-control" style="max-width:340px;height:36px;font-size:12.5px;">' +
                tests.map(function (t) {
                  return '<option value="' + esc(t.id) + '"' + (t.id === repOmrTestId ? ' selected' : '') + '>' + esc(t.title + ' (' + (t.test_date || '') + ')') + '</option>';
                }).join('') +
              '</select>'
            ) : '<span class="badge badge-muted">' + (isGu ? 'કોઈ OMR ટેસ્ટ નથી' : 'No OMR Tests') + '</span>') +
          '</div>' +
          '<div class="card-pad">' +
            (selTest ? (
              '<div class="grid-2">' +
                reportTile('📄', '#ECFEFF',
                  isGu ? 'કોરી OMR શીટ PDF (Full & 2-in-1 A4)' : 'Blank OMR Sheet PDF (Full & 2-in-1 A4)',
                  isGu ? '4 કોર્નર સ્કેન માર્કર સાથે ફોટોકોપી માટે તૈયાર કોરી A4 OMR શીટ.' : 'Print-ready blank OMR sheet with 4 corner alignment fiducials.',
                  selTest.question_count + ' Q',
                  '<div class="btn-row"><button type="button" id="btn-rep-omr-blank" class="btn btn-primary btn-sm">📄 Full A4</button>' + (Number(selTest.question_count) <= 30 ? '<button type="button" id="btn-rep-omr-blank2" class="btn btn-soft btn-sm">📄 2-in-1</button>' : '') + '</div>'
                ) +
                reportTile('🖨️', '#EEF4FA',
                  isGu ? 'ક્લાસ પ્રી-ફિલ્ડ OMR પેક PDF (GR)' : 'GR Pre-Filled Class OMR Pack PDF',
                  isGu ? 'દરેક વિદ્યાર્થીનું નામ, રોલ નંબર અને GR નંબર અગાઉથી છાપેલી OMR શીટ્સ.' : 'Pre-printed student name, Roll No. & GR No. OMR sheets for the class.',
                  'GR Pack',
                  '<button type="button" id="btn-rep-omr-pack" class="btn btn-teal btn-sm">🖨️ Class Pack PDF</button>'
                ) +
                reportTile('🏆', '#F0FDF4',
                  isGu ? 'OMR સ્કોરબોર્ડ અને ક્રમ પત્રક PDF' : 'OMR Ranked Scoreboard PDF',
                  isGu ? 'વિદ્યાર્થીવાર સાચા, ખોટા, ખાલી, મેળવેલ ગુણ, ટકા અને વર્ગ સરેરાશ સાથે A4 પત્રક.' : 'Ranked unit test scores, accuracy % & class average on A4.',
                  selResCount + ' ' + (isGu ? 'શીટ્સ' : 'Graded'),
                  '<button type="button" id="btn-rep-omr-scores" class="btn btn-primary btn-sm">⬇️ Scoreboard PDF</button>'
                ) +
                reportTile('📊', '#FEF3C7',
                  isGu ? 'પ્રશ્નવાર વિશ્લેષણ PDF & Excel (.xlsx)' : 'Question-wise Item Analysis PDF & Excel',
                  isGu ? 'દરેક પ્રશ્નની ચોકસાઈ %, મુશ્કેલી સ્તર (સરળ/મધ્યમ/કઠિન) અને વિકલ્પ વિતરણ.' : 'Per-question accuracy %, difficulty classification & 2-sheet Excel workbook.',
                  selTest.question_count + ' Q + XLSX',
                  '<div class="btn-row"><button type="button" id="btn-rep-omr-analysis" class="btn btn-primary btn-sm">📄 PDF</button><button type="button" id="btn-rep-omr-xl" class="btn btn-teal btn-sm">📊 Excel</button></div>'
                ) +
              '</div>'
            ) : '<div class="empty-inline-box"><div style="font-size:26px;">📷</div><strong>' + (isGu ? 'પહેલા OMR SnapGrade વિભાગમાં ટેસ્ટ બનાવો' : 'Create a test in OMR SnapGrade first') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     BIND ALL CENTRAL REPORT DOWNLOAD EVENTS
     ======================================================================== */
  function bindEvents(container, st, isGu) {
    const lang = isGu ? 'gu' : 'en';
    const exCalc = global.SS_EXAM_CALC;
    const resCalc = global.SS_RES_CALC;
    const ay = (st.school && st.school.academic_year) || '2026-27';

    container.querySelectorAll('[data-rep-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeTab = b.getAttribute('data-rep-open');
        viewMode = 'category';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const backHubBtn = document.getElementById('btn-rep-back-hub');
    if (backHubBtn) {
      backHubBtn.addEventListener('click', function () {
        viewMode = 'hub';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const catSwitchSel = document.getElementById('rep-cat-switch');
    if (catSwitchSel) {
      catSwitchSel.addEventListener('change', function () {
        activeTab = catSwitchSel.value;
        viewMode = 'category';
        render(container);
      });
    }

    /* --- TAB 1: RESULT REPORT EVENTS --- */
    const rEx = document.getElementById('rep-res-exam');
    const rCl = document.getElementById('rep-res-cls');
    const rSt = document.getElementById('rep-res-stu');
    const rDg = document.getElementById('rep-res-diag-sub');
    const rCm = document.getElementById('rep-res-cmp-scope');
    const rCt = document.getElementById('rep-res-cat-scope');
    if (rEx) rEx.addEventListener('change', function () { resExamType = rEx.value; render(container); });
    if (rCl) rCl.addEventListener('change', function () { resClassId = rCl.value; render(container); });
    if (rSt) rSt.addEventListener('change', function () { resStudentId = rSt.value; });
    if (rDg) rDg.addEventListener('change', function () { resSubjectId = rDg.value; });
    if (rCm) rCm.addEventListener('change', function () { resCmpScope = rCm.value; });
    if (rCt) rCt.addEventListener('change', function () { resCatScope = rCt.value; });

    async function getCtSign(cls) {
      if (!cls || !cls.class_teacher_id) return '';
      const ct = (st.staff || []).find(function (t) { return t.id === cls.class_teacher_id; });
      return (ct && ct.signature_path) ? await global.SS_PHOTOS.getAssetDataUrl(ct.signature_path) : '';
    }

    const btnSingleMs = document.getElementById('btn-rep-res-single-ms');
    if (btnSingleMs) {
      btnSingleMs.addEventListener('click', async function () {
        if (!resClassId || !resStudentId) {
          global.SS_UI.showToast(isGu ? 'પહેલા ધોરણ અને વિદ્યાર્થી પસંદ કરો.' : 'Select class and student first.', 'error');
          return;
        }
        const classRes = resCalc.computeClassResult(st, resClassId, resExamType);
        const row = classRes.rows.find(function (r) { return r.student.id === resStudentId; });
        if (!row) return;
        const brand = await loadBranding(st);
        const ctSignUrl = await getCtSign(classRes.cls);
        const photoUrl = row.student.photo_path ? await global.SS_PHOTOS.getAssetDataUrl(row.student.photo_path) : '';
        const html = global.SS_PDF_RESULT.buildStudentMarksheetPage(st, classRes, row, resExamType, lang, {
          logoUrl: brand.logoUrl, princSignUrl: brand.princSignUrl, ctSignUrl: ctSignUrl, photoUrl: photoUrl
        });
        const fname = 'Marksheet_GR_' + global.SS_PDF.cleanFilename(row.student.gr_no) + '_' + resExamType + '.pdf';
        await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'GR ' + row.student.gr_no }], fname, { orientation: 'portrait' });
      });
    }

    const btnBulkMs = document.getElementById('btn-rep-res-bulk-ms');
    if (btnBulkMs) {
      btnBulkMs.addEventListener('click', async function () {
        if (!resClassId) return;
        const classRes = resCalc.computeClassResult(st, resClassId, resExamType);
        if (!classRes.rows.length) {
          global.SS_UI.showToast(isGu ? 'આ ધોરણમાં કોઈ વિદ્યાર્થી નથી.' : 'No students in this class.', 'error');
          return;
        }
        const brand = await loadBranding(st);
        const ctSignUrl = await getCtSign(classRes.cls);
        const pages = [];
        for (let i = 0; i < classRes.rows.length; i++) {
          const row = classRes.rows[i];
          const photoUrl = row.student.photo_path ? await global.SS_PHOTOS.getAssetDataUrl(row.student.photo_path) : '';
          pages.push({
            label: 'Marksheet ' + (i + 1) + '/' + classRes.rows.length,
            html: global.SS_PDF_RESULT.buildStudentMarksheetPage(st, classRes, row, resExamType, lang, {
              logoUrl: brand.logoUrl, princSignUrl: brand.princSignUrl, ctSignUrl: ctSignUrl, photoUrl: photoUrl
            })
          });
        }
        const fname = 'Marksheets_' + global.SS_PDF.cleanFilename(exCalc.classShort(classRes.cls)) + '_' + resExamType + '.pdf';
        await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
      });
    }

    const btnLedger = document.getElementById('btn-rep-res-ledger');
    if (btnLedger) {
      btnLedger.addEventListener('click', async function () {
        if (!resClassId) return;
        const brand = await loadBranding(st);
        const pages = global.SS_PDF_RESULT.buildClassResultLedgerPages(st, resClassId, resExamType, lang, brand.logoUrl);
        const cls = (st.classes || []).find(function (c) { return c.id === resClassId; });
        const fname = 'Result_Ledger_' + global.SS_PDF.cleanFilename(exCalc.classShort(cls)) + '_' + resExamType + '.pdf';
        await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'landscape' });
      });
    }

    const btnDiag = document.getElementById('btn-rep-res-diag');
    if (btnDiag) {
      btnDiag.addEventListener('click', async function () {
        const subId = rDg ? rDg.value : resSubjectId;
        if (!resClassId || !subId) {
          global.SS_UI.showToast(isGu ? 'પહેલા વિષય મેપ કરો.' : 'Map subjects first.', 'error');
          return;
        }
        const brand = await loadBranding(st);
        const pages = global.SS_PDF_RESULT.buildSubjectDiagnosticPages(st, resClassId, subId, resExamType, lang, brand.logoUrl);
        if (!pages.length) return;
        await global.SS_PDF.renderPagesToPdf(pages, 'Diagnostics_' + resExamType + '.pdf', { orientation: 'portrait' });
      });
    }

    const btnCmp = document.getElementById('btn-rep-res-cmp');
    if (btnCmp) {
      btnCmp.addEventListener('click', async function () {
        if (!resClassId) return;
        const brand = await loadBranding(st);
        const scope = rCm ? rCm.value : 'overall';
        const pages = global.SS_PDF_RESULT.buildCrossExamComparisonPages(st, resClassId, scope, lang, brand.logoUrl);
        await global.SS_PDF.renderPagesToPdf(pages, 'Exam_Comparison_' + ay + '.pdf', { orientation: 'portrait' });
      });
    }

    const btnCat = document.getElementById('btn-rep-res-cat');
    if (btnCat) {
      btnCat.addEventListener('click', async function () {
        const brand = await loadBranding(st);
        const scopeId = (rCt && rCt.value === 'school') ? 'all' : resClassId;
        const html = global.SS_PDF_RESULT.buildCategoryWiseResultPage(st, resExamType, scopeId, lang, brand.logoUrl);
        await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Category Result' }], 'Category_Result_' + resExamType + '.pdf', { orientation: 'landscape' });
      });
    }

    const btnResXl = document.getElementById('btn-rep-res-excel');
    if (btnResXl) {
      btnResXl.addEventListener('click', function () {
        global.SS_EXCEL.exportResultWorkbook(st, { classId: resClassId, examType: resExamType });
      });
    }

    /* --- TAB 2: EXAM REPORT EVENTS --- */
    const eEx = document.getElementById('rep-ex-exam');
    const eCl = document.getElementById('rep-ex-cls');
    const eSl = document.getElementById('rep-ex-slot');
    if (eEx) eEx.addEventListener('change', function () { exExamType = eEx.value; exAttSlotKey = ''; render(container); });
    if (eCl) eCl.addEventListener('change', function () { exClassFilter = eCl.value; });
    if (eSl) eSl.addEventListener('change', function () { exAttSlotKey = eSl.value; });

    const btnExTt = document.getElementById('btn-rep-ex-tt');
    if (btnExTt) {
      btnExTt.addEventListener('click', async function () {
        const plan = exCalc.getOrInitExamPlan(st, exExamType);
        if (!plan.timetable_rows.length) { global.SS_UI.showToast(isGu ? 'પહેલા પરીક્ષા સમયપત્રક બનાવો.' : 'Create Exam Timetable first.', 'error'); return; }
        const brand = await loadBranding(st);
        const html = global.SS_PDF_EXAM.buildExamTimetablePage(st, plan, lang, brand.logoUrl, exClassFilter);
        await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Exam Timetable' }], 'Exam_Timetable_' + exExamType + '.pdf', { orientation: 'portrait' });
      });
    }

    const btnExSeat = document.getElementById('btn-rep-ex-seating');
    if (btnExSeat) {
      btnExSeat.addEventListener('click', async function () {
        const plan = exCalc.getOrInitExamPlan(st, exExamType);
        if (!plan.rooms_config.length || !plan.seating_map.length) { global.SS_UI.showToast(isGu ? 'પહેલા બેઠક વ્યવસ્થા ગોઠવો.' : 'Generate Bench Seating first.', 'error'); return; }
        const brand = await loadBranding(st);
        const pages = global.SS_PDF_EXAM.buildSeatingChartPages(st, plan, lang, brand.logoUrl);
        await global.SS_PDF.renderPagesToPdf(pages, 'Exam_Seating_Charts_' + exExamType + '.pdf', { orientation: 'landscape' });
      });
    }

    const btnExStick = document.getElementById('btn-rep-ex-stickers');
    if (btnExStick) {
      btnExStick.addEventListener('click', async function () {
        const plan = exCalc.getOrInitExamPlan(st, exExamType);
        if (!plan.seating_map.length) { global.SS_UI.showToast(isGu ? 'પહેલા બેઠક વ્યવસ્થા ગોઠવો.' : 'Generate Bench Seating first.', 'error'); return; }
        const pages = global.SS_PDF_EXAM.buildDeskStickersPages(st, plan, lang);
        await global.SS_PDF.renderPagesToPdf(pages, 'Exam_Desk_Stickers_' + exExamType + '.pdf', { orientation: 'portrait' });
      });
    }

    const btnExHall = document.getElementById('btn-rep-ex-hall');
    if (btnExHall) {
      btnExHall.addEventListener('click', async function () {
        const plan = exCalc.getOrInitExamPlan(st, exExamType);
        if (!plan.seating_map.length) { global.SS_UI.showToast(isGu ? 'પહેલા બેઠક વ્યવસ્થા ગોઠવો.' : 'Generate Bench Seating first.', 'error'); return; }
        const brand = await loadBranding(st);
        const photoMap = {};
        const stuList = st.students || [];
        for (let i = 0; i < stuList.length; i++) {
          if (stuList[i].photo_path) photoMap[stuList[i].id] = await global.SS_PHOTOS.getAssetDataUrl(stuList[i].photo_path);
        }
        const pages = global.SS_PDF_EXAM.buildHallTicketsPages(st, plan, photoMap, lang, brand.logoUrl, exClassFilter);
        if (!pages.length) { global.SS_UI.showToast(isGu ? 'પસંદ કરેલ ધોરણ માટે બેઠક વ્યવસ્થા નથી.' : 'No seated students for selected class.', 'error'); return; }
        await global.SS_PDF.renderPagesToPdf(pages, 'Hall_Tickets_' + exExamType + '.pdf', { orientation: 'portrait' });
      });
    }

    const btnExInvig = document.getElementById('btn-rep-ex-invig');
    if (btnExInvig) {
      btnExInvig.addEventListener('click', async function () {
        const plan = exCalc.getOrInitExamPlan(st, exExamType);
        if (!plan.invigilation_duties.length) { global.SS_UI.showToast(isGu ? 'પહેલા નિરીક્ષણ ફરજ ફાળવો.' : 'Assign Invigilation Duties first.', 'error'); return; }
        const brand = await loadBranding(st);
        const html = global.SS_PDF_EXAM.buildInvigilationDutyPage(st, plan, lang, brand.logoUrl);
        await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Invigilation Roster' }], 'Invigilation_Roster_' + exExamType + '.pdf', { orientation: 'portrait' });
      });
    }

    const btnExChk = document.getElementById('btn-rep-ex-check');
    if (btnExChk) {
      btnExChk.addEventListener('click', async function () {
        const plan = exCalc.getOrInitExamPlan(st, exExamType);
        if (!plan.paper_checking.length) { global.SS_UI.showToast(isGu ? 'પહેલા પેપર ચકાસણી સમયપત્રક બનાવો.' : 'Generate Paper Checking Schedule first.', 'error'); return; }
        const brand = await loadBranding(st);
        const html = global.SS_PDF_EXAM.buildPaperCheckingPage(st, plan, lang, brand.logoUrl);
        await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Paper Checking' }], 'Paper_Checking_' + exExamType + '.pdf', { orientation: 'portrait' });
      });
    }

    const btnExAtt = document.getElementById('btn-rep-ex-att');
    if (btnExAtt) {
      btnExAtt.addEventListener('click', async function () {
        const plan = exCalc.getOrInitExamPlan(st, exExamType);
        if (!exAttSlotKey || !plan.rooms_config.length || !plan.seating_map.length) {
          global.SS_UI.showToast(isGu ? 'પહેલા પરીક્ષા સમયપત્રક અને બેઠક વ્યવસ્થા તૈયાર કરો.' : 'Set up Timetable & Bench Seating first.', 'error');
          return;
        }
        const parts = exAttSlotKey.split('|');
        const brand = await loadBranding(st);
        const pages = global.SS_PDF_EXAM.buildRoomAttendanceBundlePages(st, plan, parts[0], parts[1] || 'morning', lang, brand.logoUrl);
        await global.SS_PDF.renderPagesToPdf(pages, 'Exam_Attendance_' + parts[0] + '.pdf', { orientation: 'portrait' });
      });
    }

    /* --- TAB 3: GR & CERTIFICATES EVENTS --- */
    const gSrch = document.getElementById('rep-gr-search');
    const gStu  = document.getElementById('rep-gr-stu');
    const gYr   = document.getElementById('rep-gr-year');
    const gStd  = document.getElementById('rep-gr-std');
    const gCut  = document.getElementById('rep-gr-cutoff');
    if (gSrch) gSrch.addEventListener('input', function () { grSearch = gSrch.value; render(container); });
    if (gStu)  gStu.addEventListener('change', function () { grStudentId = gStu.value; render(container); });
    if (gYr)   gYr.addEventListener('change', function () { grYear = gYr.value; render(container); });
    if (gStd)  gStd.addEventListener('change', function () { grStdFilter = gStd.value; });
    if (gCut)  gCut.addEventListener('change', function () { grTarijCutoff = gCut.value; });

    const getSelGrStu = function () { return (st.students || []).find(function (s) { return s.id === grStudentId; }); };

    const bGrForm = document.getElementById('btn-rep-gr-form');
    if (bGrForm) bGrForm.addEventListener('click', async function () {
      const s = getSelGrStu(); if (!s) return;
      const brand = await loadBranding(st);
      const photo = s.photo_path ? await global.SS_PHOTOS.getAssetDataUrl(s.photo_path) : '';
      const html = global.SS_PDF_GR.buildAdmissionFormPage(s, st.school || {}, lang, brand.logoUrl, photo, false);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'GR ' + s.gr_no }], 'Admission_GR_' + global.SS_PDF.cleanFilename(s.gr_no) + '.pdf', { orientation: 'portrait' });
    });

    const bGrId = document.getElementById('btn-rep-gr-id');
    if (bGrId) bGrId.addEventListener('click', async function () {
      const s = getSelGrStu(); if (!s) return;
      const photo = s.photo_path ? await global.SS_PHOTOS.getAssetDataUrl(s.photo_path) : '';
      const html = global.SS_PDF_GR.buildSingleIdCardPage(s, st.school || {}, lang, photo);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'ID GR ' + s.gr_no }], 'IDCard_GR_' + global.SS_PDF.cleanFilename(s.gr_no) + '.pdf', { orientation: 'portrait' });
    });

    const bGrBona = document.getElementById('btn-rep-gr-bona');
    if (bGrBona) bGrBona.addEventListener('click', async function () {
      const s = getSelGrStu(); if (!s) return;
      const brand = await loadBranding(st);
      const photo = s.photo_path ? await global.SS_PHOTOS.getAssetDataUrl(s.photo_path) : '';
      const html = global.SS_PDF_GR.buildBonafidePage(s, st.school || {}, lang, brand.logoUrl, brand.princSignUrl, photo);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Bonafide GR ' + s.gr_no }], 'Bonafide_GR_' + global.SS_PDF.cleanFilename(s.gr_no) + '.pdf', { orientation: 'portrait' });
    });

    const bGrChar = document.getElementById('btn-rep-gr-char');
    if (bGrChar) bGrChar.addEventListener('click', async function () {
      const s = getSelGrStu(); if (!s) return;
      const brand = await loadBranding(st);
      const photo = s.photo_path ? await global.SS_PHOTOS.getAssetDataUrl(s.photo_path) : '';
      const html = global.SS_PDF_GR.buildCharacterCertPage(s, st.school || {}, lang, brand.logoUrl, brand.princSignUrl, photo);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Character GR ' + s.gr_no }], 'Character_GR_' + global.SS_PDF.cleanFilename(s.gr_no) + '.pdf', { orientation: 'portrait' });
    });

    const bGrStudy = document.getElementById('btn-rep-gr-study');
    if (bGrStudy) bGrStudy.addEventListener('click', async function () {
      const s = getSelGrStu(); if (!s) return;
      const brand = await loadBranding(st);
      const photo = s.photo_path ? await global.SS_PHOTOS.getAssetDataUrl(s.photo_path) : '';
      const html = global.SS_PDF_GR.buildStudyCertPage(s, st.school || {}, lang, brand.logoUrl, brand.princSignUrl, photo);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Study GR ' + s.gr_no }], 'Study_Cert_GR_' + global.SS_PDF.cleanFilename(s.gr_no) + '.pdf', { orientation: 'portrait' });
    });

    const bGrExt = document.getElementById('btn-rep-gr-extract');
    if (bGrExt) bGrExt.addEventListener('click', async function () {
      const s = getSelGrStu(); if (!s) return;
      const brand = await loadBranding(st);
      const html = global.SS_PDF_GR.buildDobCasteExtractPage(s, st.school || {}, lang, brand.logoUrl, brand.princSignUrl);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'GR Extract ' + s.gr_no }], 'GR_Extract_' + global.SS_PDF.cleanFilename(s.gr_no) + '.pdf', { orientation: 'portrait' });
    });

    const bGrTrans = document.getElementById('btn-rep-gr-transfer');
    if (bGrTrans) bGrTrans.addEventListener('click', async function () {
      const s = getSelGrStu(); if (!s) return;
      const brand = await loadBranding(st);
      const html = global.SS_PDF_GR.buildTransferLetterPage(s, st.school || {}, lang, brand.logoUrl, brand.princSignUrl);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Transfer GR ' + s.gr_no }], 'Transfer_Letter_GR_' + global.SS_PDF.cleanFilename(s.gr_no) + '.pdf', { orientation: 'portrait' });
    });

    const bGrDivPdf = document.getElementById('btn-rep-gr-div-pdf');
    if (bGrDivPdf) bGrDivPdf.addEventListener('click', function () {
      const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
      const rows = (st.gr_divyang || []).map(function (d) { return { divyang: d, student: stuMap[d.student_id] || null }; }).filter(function (x) { return Boolean(x.student); });
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportDivyangRegisterPdf(rows, isGu ? 'બધા' : 'All', st.school, lang);
    });
    const bGrDivXl = document.getElementById('btn-rep-gr-div-xl');
    if (bGrDivXl) bGrDivXl.addEventListener('click', function () {
      if (global.SS_EXCEL && global.SS_EXCEL.exportDivyangWorkbook) global.SS_EXCEL.exportDivyangWorkbook(st, lang);
    });

    const bGrLc = document.getElementById('btn-rep-gr-lc');
    if (bGrLc) bGrLc.addEventListener('click', async function () {
      const s = getSelGrStu(); if (!s) return;
      if (s.status !== 'lc_issued') {
        global.SS_UI.showToast(isGu ? 'નોંધ: આ વિદ્યાર્થીને હજુ LC આપેલ નથી (ડ્રાફ્ટ LC PDF બની રહ્યું છે).' : 'Note: LC not formally issued yet (generating draft LC PDF).', 'info');
      }
      const brand = await loadBranding(st);
      const html = global.SS_PDF_GR.buildBilingualLcPage(s, st.school || {}, brand.logoUrl, brand.princSignUrl);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'LC GR ' + s.gr_no }], 'LC_GR_' + global.SS_PDF.cleanFilename(s.gr_no) + '.pdf', { orientation: 'portrait' });
    });

    const bGrBlank = document.getElementById('btn-rep-gr-blank');
    if (bGrBlank) bGrBlank.addEventListener('click', async function () {
      const brand = await loadBranding(st);
      const html = global.SS_PDF_GR.buildAdmissionFormPage(null, st.school || {}, lang, brand.logoUrl, '', true);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Blank Form' }], 'Blank_Admission_Form.pdf', { orientation: 'portrait' });
    });

    const bGrId8 = document.getElementById('btn-rep-gr-idsheet');
    if (bGrId8) bGrId8.addEventListener('click', async function () {
      const list = (st.students || []).filter(function (s) {
        return s.status === 'active' && (grStdFilter === 'all' || String(s.standard) === grStdFilter);
      });
      if (!list.length) { global.SS_UI.showToast(isGu ? 'કોઈ ચાલુ વિદ્યાર્થી નથી.' : 'No active students found.', 'error'); return; }
      const photoMap = {};
      for (let i = 0; i < list.length; i++) {
        if (list[i].photo_path) photoMap[list[i].id] = await global.SS_PHOTOS.getAssetDataUrl(list[i].photo_path);
      }
      const pages = global.SS_PDF_GR.buildEightUpIdCardPages(list, photoMap, st.school || {}, lang);
      await global.SS_PDF.renderPagesToPdf(pages, 'ID_Cards_8Up_' + (grStdFilter === 'all' ? 'All' : ('Std_' + grStdFilter)) + '.pdf', { orientation: 'portrait' });
    });

    const bGrVay = document.getElementById('btn-rep-gr-vay');
    if (bGrVay) bGrVay.addEventListener('click', async function () {
      const brand = await loadBranding(st);
      const pages = global.SS_PDF_GR.buildVaypatrakPages(st.students || [], st.school || {}, lang, brand.logoUrl);
      await global.SS_PDF.renderPagesToPdf(pages, 'Vaypatrak_GR_Ledger.pdf', { orientation: 'landscape' });
    });

    const bGrIoPdf = document.getElementById('btn-rep-gr-io-pdf');
    if (bGrIoPdf) bGrIoPdf.addEventListener('click', async function () {
      const brand = await loadBranding(st);
      const html = global.SS_PDF_GR.buildInwardOutwardPage(st.students || [], st.school || {}, grYear, lang, brand.logoUrl);
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'Inward-Outward' }], 'Inward_Outward_' + grYear + '.pdf', { orientation: 'portrait' });
    });

    const bGrIoXl = document.getElementById('btn-rep-gr-io-xl');
    if (bGrIoXl) bGrIoXl.addEventListener('click', function () { global.SS_EXCEL.exportGrWorkbook(st, { onlyInwardOutward: true, academicYear: grYear }); });

    const runTarij = async function (mode) {
      const brand = await loadBranding(st);
      const ov = (st.tarij_overrides || []).find(function (o) { return o.academic_year === grYear; });
      const pages = global.SS_PDF_GR.buildTarijPages(st.students || [], st.school || {}, grYear, ov, lang, mode, grTarijCutoff, brand.logoUrl);
      await global.SS_PDF.renderPagesToPdf(pages, 'GR_Tarij_' + mode + '_' + grYear + '.pdf', { orientation: 'portrait' });
    };
    const bTj1 = document.getElementById('btn-rep-gr-tj1');
    const bTj3 = document.getElementById('btn-rep-gr-tj3');
    if (bTj1) bTj1.addEventListener('click', function () { runTarij('gr_tarij'); });
    if (bTj3) bTj3.addEventListener('click', function () { runTarij('all'); });

    const bGrXl = document.getElementById('btn-rep-gr-excel');
    if (bGrXl) bGrXl.addEventListener('click', function () { global.SS_EXCEL.exportGrWorkbook(st, { scope: 'all', academicYear: grYear }); });

    /* --- TAB 4: STAFF & TIME TABLE EVENTS --- */
    const tCl = document.getElementById('rep-tt-cls');
    const tTr = document.getElementById('rep-tt-tr');
    if (tCl) tCl.addEventListener('change', function () { ttClassId = tCl.value; });
    if (tTr) tTr.addEventListener('change', function () { ttTeacherId = tTr.value; });

    async function exportTt(type, targetId) {
      if ((type === 'class' && !targetId) || (type === 'teacher' && !targetId)) {
        global.SS_UI.showToast(isGu ? 'પહેલા ધોરણ અથવા શિક્ષક પસંદ કરો.' : 'Select a class or teacher first.', 'error');
        return;
      }
      const brand = await loadBranding(st);
      const rec = (st.timetables || []).find(function (x) { return x.academic_year === ay; }) || {
        timing_config: global.SS_TIMETABLE.createDefaultTimingConfig(),
        grid_data: {}
      };
      const html = global.SS_TIMETABLE.buildTimetablePdfHtml(st, rec, type, targetId, brand.logoUrl);
      const fname = 'Timetable_' + type + '_' + global.SS_PDF.cleanFilename(ay) + '.pdf';
      await global.SS_PDF.renderPagesToPdf([{ html: html, label: fname }], fname, { orientation: 'landscape' });
    }

    const bTtC = document.getElementById('btn-rep-tt-class');
    const bTtT = document.getElementById('btn-rep-tt-teacher');
    const bTtB = document.getElementById('btn-rep-tt-blank');
    const bTtG = document.getElementById('btn-rep-tt-general');
    const bTtX = document.getElementById('btn-rep-tt-staff-xl');
    if (bTtC) bTtC.addEventListener('click', function () { exportTt('class', ttClassId); });
    if (bTtT) bTtT.addEventListener('click', function () { exportTt('teacher', ttTeacherId); });
    if (bTtB) bTtB.addEventListener('click', function () { exportTt('blank', ''); });
    if (bTtG) bTtG.addEventListener('click', function () { exportTt('general', ''); });
    if (bTtX) bTtX.addEventListener('click', function () {
      if (global.SS_EXCEL && global.SS_EXCEL.exportStaffMasterWorkbook) global.SS_EXCEL.exportStaffMasterWorkbook(st, lang);
    });
    const bStfDirPdf = document.getElementById('btn-rep-stf-dir-pdf');
    if (bStfDirPdf) bStfDirPdf.addEventListener('click', function () {
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportStaffDirectoryPdf(st.staff || [], st.school, lang);
    });
    const bStfLvPdf = document.getElementById('btn-rep-stf-lv-pdf');
    if (bStfLvPdf) bStfLvPdf.addEventListener('click', function () {
      const sm = {}; (st.staff || []).forEach(function (t) { sm[t.id] = t; });
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportLeaveRegisterPdf(st.staff_leaves || [], sm, st.school, lang);
    });
    const bStfTrnPdf = document.getElementById('btn-rep-stf-trn-pdf');
    if (bStfTrnPdf) bStfTrnPdf.addEventListener('click', function () {
      const sm = {}; (st.staff || []).forEach(function (t) { sm[t.id] = t; });
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportTrainingRegisterPdf(st.staff_trainings || [], sm, st.school, lang);
    });
    const bTtPrxPdf = document.getElementById('btn-rep-tt-proxy-pdf');
    if (bTtPrxPdf) bTtPrxPdf.addEventListener('click', function () {
      const sorted = (st.tt_proxies || []).slice().sort(function (a, b) { return String(b.proxy_date || '').localeCompare(String(a.proxy_date || '')); });
      if (!sorted.length) {
        global.SS_UI.showToast(isGu ? 'હજુ કોઈ પ્રોક્સી વ્યવસ્થા સેવ કરેલ નથી.' : 'No saved proxy arrangement yet.', 'error');
        return;
      }
      const rec = (st.timetables || []).find(function (x) { return x.academic_year === ay; }) || { timing_config: global.SS_TIMETABLE.createDefaultTimingConfig() };
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportDailyProxySlipPdf(sorted[0], st, rec, st.school, lang);
    });

    /* --- TAB 5: FINANCE REPORTS EVENTS --- */
    const fFySel = document.getElementById('rep-fin-fy');
    if (fFySel) fFySel.addEventListener('change', function () { finFy = fFySel.value; render(container); });

    const getFinSnap = function () {
      const fy = finFy || global.SS_FIN_CALC.getDefaultFY();
      return global.SS_FIN_CALC.computeFinanceSnapshot(st, fy);
    };
    const bindFinBtn = function (id, fn) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bindFinBtn('btn-rep-fin-summary', function () { global.SS_FIN_PDF.exportCombinedSummaryPdf(getFinSnap(), st.school, lang); });
    bindFinBtn('btn-rep-fin-cash',    function () { global.SS_FIN_PDF.exportAccountBookPdf(getFinSnap(), 'CASH', st.school, lang); });
    bindFinBtn('btn-rep-fin-prn',     function () { global.SS_FIN_PDF.exportAccountBookPdf(getFinSnap(), 'PRINCIPAL', st.school, lang); });
    bindFinBtn('btn-rep-fin-smc',     function () { global.SS_FIN_PDF.exportAccountBookPdf(getFinSnap(), 'SMC', st.school, lang); });
    bindFinBtn('btn-rep-fin-bills',   function () { global.SS_FIN_PDF.exportBillIndexPdf(getFinSnap(), st.school, lang); });
    bindFinBtn('btn-rep-fin-donors',  function () { global.SS_FIN_PDF.exportDonorRegisterPdf(getFinSnap(), st.school, lang); });
    bindFinBtn('btn-rep-fin-assets',  function () { global.SS_FIN_PDF.exportDeadStockPdf(getFinSnap(), st.school, lang, ''); });
    bindFinBtn('btn-rep-fin-xl',      function () { global.SS_EXCEL.exportFinanceWorkbook(getFinSnap(), lang); });

    /* --- TAB 6: PHASE 8 OPS REPORTS EVENTS --- */
    const oClsSel = document.getElementById('rep-ops-cls');
    const oYmInp  = document.getElementById('rep-ops-ym');
    if (oClsSel) oClsSel.addEventListener('change', function () { opsClassId = oClsSel.value; });
    if (oYmInp)  oYmInp.addEventListener('change',  function () { opsYm = oYmInp.value || global.SS_OPS_CALC.currentYm(); });

    const getOpsCls = function () { return (st.classes || []).find(function (c) { return c.id === opsClassId; }) || (st.classes || [])[0] || null; };
    const bindOpsBtn = function (id, fn) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bindOpsBtn('btn-rep-ops-att-pdf', function () {
      const cls = getOpsCls(); if (!cls) { global.SS_UI.showToast(isGu ? 'પહેલા ધોરણ ઉમેરો.' : 'Add a class first.', 'error'); return; }
      const md = global.SS_OPS_CALC.computeClassMonthlyAttendance(st, cls, opsYm || global.SS_OPS_CALC.currentYm());
      global.SS_OPS_PDF.exportMonthlyAttendancePdf(md, cls, st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-att-xl', function () {
      const cls = getOpsCls(); if (!cls) { global.SS_UI.showToast(isGu ? 'પહેલા ધોરણ ઉમેરો.' : 'Add a class first.', 'error'); return; }
      global.SS_EXCEL.exportAttendanceWorkbook(st, cls, opsYm || global.SS_OPS_CALC.currentYm(), lang);
    });
    bindOpsBtn('btn-rep-ops-alerts-pdf', function () {
      const cls = getOpsCls(); if (!cls) { global.SS_UI.showToast(isGu ? 'પહેલા ધોરણ ઉમેરો.' : 'Add a class first.', 'error'); return; }
      const def = global.SS_OPS_CALC.getTermDateRange(ay, 'annual');
      const rg = global.SS_OPS_CALC.computeStudentAttendanceRange(st, cls.id, def.from, global.SS_OPS_CALC.todayIso());
      global.SS_OPS_PDF.exportAbsenteeListPdf(rg, st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-staff-pdf', function () {
      const sd = global.SS_OPS_CALC.computeStaffMonthlyAttendance(st, opsYm || global.SS_OPS_CALC.currentYm());
      global.SS_OPS_PDF.exportStaffMusterPdf(sd, st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-staff-xl', function () {
      global.SS_EXCEL.exportStaffMusterWorkbook(st, opsYm || global.SS_OPS_CALC.currentYm(), lang);
    });
    bindOpsBtn('btn-rep-ops-roster-pdf', function () {
      const cls = getOpsCls(); if (!cls) { global.SS_UI.showToast(isGu ? 'પહેલા ધોરણ ઉમેરો.' : 'Add a class first.', 'error'); return; }
      const snap = global.SS_OPS_CALC.computeClassMgmtSnapshot(st, cls.id);
      global.SS_OPS_PDF.exportClassRosterPdf(snap, st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-roster-xl', function () {
      const cls = getOpsCls(); if (!cls) { global.SS_UI.showToast(isGu ? 'પહેલા ધોરણ ઉમેરો.' : 'Add a class first.', 'error'); return; }
      const snap = global.SS_OPS_CALC.computeClassMgmtSnapshot(st, cls.id);
      global.SS_EXCEL.exportClassRosterWorkbook(snap, lang);
    });
    bindOpsBtn('btn-rep-ops-brief-pdf', function () {
      const snap = global.SS_OPS_CALC.computePrincipalSnapshot(st, global.SS_OPS_CALC.todayIso());
      global.SS_OPS_PDF.exportPrincipalBriefPdf(snap, st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-circ-pdf', function () {
      global.SS_OPS_PDF.exportCircularRegisterPdf(st.prn_circulars || [], 'ALL', st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-perf-pdf', function () {
      const cls = getOpsCls(); if (!cls) { global.SS_UI.showToast(isGu ? 'પહેલા ધોરણ ઉમેરો.' : 'Add a class first.', 'error'); return; }
      const pf = global.SS_OPS_CALC.computeClassPerformanceSummary(st, cls.id);
      global.SS_OPS_PDF.exportClassPerformancePdf(pf, st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-vis-pdf', function () {
      global.SS_OPS_PDF.exportVisitorRegisterPdf(st.prn_visitors || [], st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-mov-pdf', function () {
      global.SS_OPS_PDF.exportMovementRegisterPdf(st.prn_movements || [], st.school, lang);
    });
    bindOpsBtn('btn-rep-ops-prn-xl', function () {
      global.SS_EXCEL.exportPrincipalWorkbook(st, lang);
    });

    /* --- TAB 7: COMMITTEES & MEETINGS REPORT EVENTS --- */
    const bindCommBtn = function (id, fn) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', fn);
    };
    bindCommBtn('btn-rep-comm-smc-mem', function () {
      if (global.SS_COMM_PDF) global.SS_COMM_PDF.exportSmcMembersPdf(st.smc_members || [], st.school, lang);
    });
    bindCommBtn('btn-rep-comm-smc-res', function () {
      const sorted = (st.smc_resolutions || []).slice().sort(function (a, b) {
        return String(a.resolution_date || '').localeCompare(String(b.resolution_date || ''));
      });
      if (global.SS_COMM_PDF) global.SS_COMM_PDF.exportSmcResolutionBookPdf(sorted, st.smc_members || [], st.school, lang);
    });
    bindCommBtn('btn-rep-comm-smc-plan', function () {
      if (global.SS_COMM_PDF) global.SS_COMM_PDF.exportSmcWorkPlanPdf(st.smc_work_plan || [], st.school, lang);
    });
    bindCommBtn('btn-rep-comm-bal', function () {
      const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
      const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
      if (global.SS_COMM_PDF) global.SS_COMM_PDF.exportBalSamitiPdf(st.bal_samitis || [], stuMap, staffMap, st.school, lang);
    });
    const runLatestPta = function (mode) {
      const sorted = (st.pta_meetings || []).slice().sort(function (a, b) { return String(b.meeting_date || '').localeCompare(String(a.meeting_date || '')); });
      if (!sorted.length) {
        global.SS_UI.showToast(isGu ? 'હજુ કોઈ વાલી સભા નોંધાયેલ નથી.' : 'No Parent Meetings logged yet.', 'error');
        return;
      }
      const pt = sorted[0];
      let targetStus = [];
      if (pt.class_id && global.SS_OPS_CALC) {
        const cls = (st.classes || []).find(function (c) { return c.id === pt.class_id; });
        targetStus = cls ? global.SS_OPS_CALC.getClassStudents(st, cls) : [];
      } else {
        targetStus = (st.students || []).filter(function (s) { return s.status === 'active'; });
      }
      if (global.SS_COMM_PDF) global.SS_COMM_PDF.exportPtaMeetingPdf(pt, targetStus, st.school, lang, mode);
    };
    bindCommBtn('btn-rep-comm-pta-att', function () { runLatestPta('attendance'); });
    bindCommBtn('btn-rep-comm-pta-min', function () { runLatestPta('minutes'); });
    bindCommBtn('btn-rep-comm-badges', function () {
      const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
      const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
      if (global.SS_COMM_PDF && global.SS_COMM_PDF.exportBalSamitiBadgesPdf) {
        global.SS_COMM_PDF.exportBalSamitiBadgesPdf(st.bal_samitis || [], 'ALL_MEMBERS', stuMap, staffMap, st.school, lang);
      }
    });
    bindCommBtn('btn-rep-comm-xl', function () {
      if (global.SS_EXCEL && global.SS_EXCEL.exportCommitteesWorkbook) global.SS_EXCEL.exportCommitteesWorkbook(st, lang);
    });

    /* --- TAB 8: ANNUAL ACTIVITIES & OMR SNAPGRADE REPORT EVENTS --- */
    const omrSel = document.getElementById('rep-omr-test-sel');
    if (omrSel) omrSel.addEventListener('change', function () { repOmrTestId = omrSel.value; render(container); });

    const getSelOmrTest = function () {
      return (st.omr_tests || []).find(function (t) { return t.id === repOmrTestId; }) || (st.omr_tests || [])[0] || null;
    };
    const omrClsLbl = function (t) {
      const c = t && t.class_id ? (st.classes || []).find(function (x) { return x.id === t.class_id; }) : null;
      return c ? ((isGu ? 'ધો. ' : 'Std ') + c.standard + (c.division ? '-' + c.division : '')) : (isGu ? 'બધા વર્ગ' : 'All Classes');
    };
    const omrSubLbl = function (t) {
      const s = t && t.subject_id ? (st.subjects || []).find(function (x) { return x.id === t.subject_id; }) : null;
      return s ? global.SS_I18N.pickBi(s.name_en, s.name_gu) : '';
    };

    bindCommBtn('btn-rep-act-events', function () {
      const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
      if (global.SS_P11_PDF) global.SS_P11_PDF.exportActivitiesRegisterPdf(st.act_events || [], staffMap, st.school, lang);
    });
    bindCommBtn('btn-rep-act-awards', function () {
      const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
      const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
      if (global.SS_P11_PDF) global.SS_P11_PDF.exportAwardsRegisterPdf(st.act_awards || [], stuMap, staffMap, st.school, lang);
    });
    bindCommBtn('btn-rep-act-xl', function () {
      if (global.SS_EXCEL && global.SS_EXCEL.exportActivitiesWorkbook) global.SS_EXCEL.exportActivitiesWorkbook(st, lang);
    });
    bindCommBtn('btn-rep-omr-blank', function () {
      const t = getSelOmrTest();
      if (t && global.SS_P11_PDF) global.SS_P11_PDF.exportOmrBlankSheetPdf(t, omrClsLbl(t), omrSubLbl(t), st.school, lang, false);
    });
    bindCommBtn('btn-rep-omr-blank2', function () {
      const t = getSelOmrTest();
      if (t && global.SS_P11_PDF) global.SS_P11_PDF.exportOmrBlankSheetPdf(t, omrClsLbl(t), omrSubLbl(t), st.school, lang, true);
    });
    bindCommBtn('btn-rep-omr-pack', function () {
      const t = getSelOmrTest();
      if (!t || !global.SS_P11_PDF) return;
      let stus = (st.students || []).filter(function (s) { return s.status === 'active'; });
      if (t.class_id) {
        const cls = (st.classes || []).find(function (c) { return c.id === t.class_id; });
        if (cls) stus = stus.filter(function (s) { return s.class_id === cls.id || (String(s.standard) === String(cls.standard) && String(s.division || 'A') === String(cls.division || 'A')); });
      }
      stus.sort(function (a, b) { return (parseInt(a.roll_no, 10) || parseInt(a.gr_no, 10) || 9999) - (parseInt(b.roll_no, 10) || parseInt(b.gr_no, 10) || 9999); });
      global.SS_P11_PDF.exportOmrClassPackPdf(t, stus, omrClsLbl(t), omrSubLbl(t), st.school, lang);
    });
    bindCommBtn('btn-rep-omr-scores', function () {
      const t = getSelOmrTest();
      if (!t || !global.SS_P11_PDF) return;
      const res = (st.omr_results || []).filter(function (r) { return r.test_id === t.id; });
      global.SS_P11_PDF.exportOmrScoreboardPdf(t, res, omrClsLbl(t), omrSubLbl(t), st.school, lang);
    });
    bindCommBtn('btn-rep-omr-analysis', function () {
      const t = getSelOmrTest();
      if (!t || !global.SS_P11_PDF) return;
      const res = (st.omr_results || []).filter(function (r) { return r.test_id === t.id; });
      global.SS_P11_PDF.exportOmrItemAnalysisPdf(t, res, omrClsLbl(t), omrSubLbl(t), st.school, lang);
    });
    bindCommBtn('btn-rep-omr-xl', function () {
      const t = getSelOmrTest();
      if (t && global.SS_EXCEL && global.SS_EXCEL.exportOmrWorkbook) global.SS_EXCEL.exportOmrWorkbook(st, t, lang);
    });

    /* --- TAB 9: SMART ANALYTICS, CUSTOM COLUMN-PICKER & UDISE+ --- */
    if (activeTab === 'smart' && global.SS_ANALYTICS && typeof global.SS_ANALYTICS.bindSmartReportsEvents === 'function') {
      global.SS_ANALYTICS.bindSmartReportsEvents(container, st, isGu, function () { render(container); });
    }
  }

  global.SS_MOD_REPORTS = { render, openForStudent, openForClass };
})(window);
