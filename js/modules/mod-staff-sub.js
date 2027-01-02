/* ==========================================================================
   MODULE 2: STAFF & SUBJECT + CLASSxSUBJECTxEXAM MATRIX + TIME TABLE GENERATOR
   Zero prefilled data on fresh login; optional 1-click preset chips included.
   NO separate Blueprints tab — Section A-E rules live inline per Class x Subject x Exam.
   ========================================================================== */
(function (global) {
  'use strict';

  const SEC_KEYS = ['A', 'B', 'C', 'D', 'E'];
  let viewMode = 'hub'; // 'hub' | 'section'
  let activeSubTab = 'staff'; // 'staff' | 'classes' | 'subjects' | 'timetable' | 'leaves' | 'trainings'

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
  let mapClassId = '';
  let ttHighlightTeacherId = '';
  let ttShowTimings = false;
  let ttViewClassId = 'all';
  let ttSubMode = 'grid'; // 'grid' | 'proxy'
  let proxyDateIso = '';
  let proxyAbsentIds = [];
  let proxyDraftArrs = [];
  let proxyDraftNotes = '';
  let proxyLoadedDate = '';
  let proxyReturnRoute = '';
  let leaveStaffFilter = 'ALL';
  let leaveSubMode = 'applications'; // 'applications' | 'ledger'
  let trainStaffFilter = 'ALL';
  let staffCategoryFilter = 'ALL'; // 'ALL' | 'TEACHING' | 'NON_TEACHING'

  /* ---------- HELPER: RESOLVE CLASS x SUBJECT x EXAM EFFECTIVE RULES ---------- */
  function resolveExamRule(cls, sub, mapping, examKey) {
    const isPartB = sub && sub.part === 'B';
    const defWritten = examKey === 'term1' ? Number(cls.t1_max || 50)
                     : examKey === 'term2' ? Number(cls.t2_max || 50)
                     : Number(cls.ann_written_max || 80);
    const defInternal = examKey === 'annual' ? Number(cls.ann_internal_max || 20) : 0;
    const defPass = examKey === 'term1' ? Number(cls.t1_pass || 17)
                  : examKey === 'term2' ? Number(cls.t2_pass || 17)
                  : Number(cls.ann_total_pass || 33);

    const saved = (mapping && mapping.exam_rules && mapping.exam_rules[examKey]) || null;
    if (saved) {
      return {
        mode: saved.mode || (isPartB ? 'direct' : 'sections'),
        written_max: Number(saved.written_max != null ? saved.written_max : defWritten),
        internal_max: examKey === 'annual' ? Number(saved.internal_max != null ? saved.internal_max : defInternal) : 0,
        pass_marks: Number(saved.pass_marks != null ? saved.pass_marks : defPass),
        sections: saved.sections || buildDefaultSections(defWritten, sub)
      };
    }

    const subDef = (sub && sub.default_section_rules) || {};
    const mode = isPartB ? 'direct' : (subDef.mode || 'direct');
    return {
      mode: mode,
      written_max: defWritten,
      internal_max: defInternal,
      pass_marks: defPass,
      sections: buildDefaultSections(defWritten, sub)
    };
  }

  function buildDefaultSections(writtenMax, sub) {
    const subDefSecs = (sub && sub.default_section_rules && sub.default_section_rules.sections) || {};
    const base = Math.floor(writtenMax / 5);
    const rem = writtenMax - base * 5;
    const defaultTags = { A: 'Objectives', B: 'Short Ans', C: 'Grammar / Concepts', D: 'Writing / Application', E: 'Long Ans' };
    const out = {};
    SEC_KEYS.forEach(function (k, idx) {
      const ds = subDefSecs[k] || {};
      out[k] = {
        enabled: ds.enabled !== undefined ? Boolean(ds.enabled) : true,
        tag: ds.tag || defaultTags[k],
        max: ds.max != null ? Number(ds.max) : (base + (idx < rem ? 1 : 0))
      };
    });
    return out;
  }

  function classLabel(cls, isGu) {
    if (!cls) return '—';
    return (isGu ? 'ધોરણ ' : 'Std ') + cls.standard + (cls.division ? '-' + cls.division : '') + (cls.stream ? ' (' + cls.stream + ')' : '');
  }

  function getOrInitTimetableRecord(st) {
    const ay = (st.school && st.school.academic_year) || '2026-27';
    let rec = (st.timetables || []).find(function (x) { return x.academic_year === ay; });
    if (!rec) {
      rec = {
        id: global.SS_STORE.genUuid(),
        academic_year: ay,
        timing_config: global.SS_TIMETABLE.createDefaultTimingConfig(),
        auto_gen_mode: 'default_varied',
        grid_data: global.SS_TIMETABLE.createBlankGrid(st.classes || [])
      };
    }
    return rec;
  }

  /* ---------- MAIN MODULE RENDERER ---------- */
  function render(container) {
    ensureUnifiedTileStyles();
    const { esc, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const st = global.SS_STORE.getState();
    if (!st) return;

    if (!mapClassId || !(st.classes || []).some(function (c) { return c.id === mapClassId; })) {
      mapClassId = (st.classes && st.classes[0] && st.classes[0].id) || '';
    }

    const ay = (st.school && st.school.academic_year) || '2026-27';
    const proxyCnt = (st.tt_proxies || []).length;

    const tabs = [
      { id: 'staff',     icon: '👨‍🏫', color: '#1E3A5F', label: isGu ? 'સ્ટાફ પ્રોફાઈલ' : 'Staff Profiles', pill: (st.staff || []).length + (isGu ? ' સ્ટાફ' : ' Staff') },
      { id: 'leaves',    icon: '📝',  color: '#D97706', label: isGu ? 'રજા & વળતર રજા' : 'Leaves & Comp-Off', pill: (st.staff_leaves || []).length + (isGu ? ' નોંધ' : ' Entries') },
      { id: 'trainings', icon: '🎓',  color: '#0F766E', label: isGu ? 'તાલીમ રજીસ્ટર' : 'Trainings', pill: (st.staff_trainings || []).length + (isGu ? ' તાલીમ' : ' Trainings') },
      { id: 'classes',   icon: '🏫',  color: '#2563EB', label: isGu ? 'ધોરણ અને ગુણ' : 'Classes & Marks', pill: (st.classes || []).length + (isGu ? ' વર્ગ' : ' Classes') },
      { id: 'subjects',  icon: '📚',  color: '#7C3AED', label: isGu ? 'વિષયો & A–E' : 'Subjects & A–E', pill: (st.subjects || []).length + (isGu ? ' વિષય' : ' Subjects') },
      { id: 'timetable', icon: '📅',  color: '#15803D', label: isGu ? 'ટાઇમટેબલ & પ્રોક્સી' : 'Timetable & Proxy', pill: proxyCnt > 0 ? (proxyCnt + (isGu ? ' પ્રોક્સી દિવસ' : ' Proxy Days')) : (isGu ? 'સાપ્તાહિક & અવેજી' : 'Weekly & Proxy') }
    ];

    if (viewMode === 'hub') {
      const tilesHtml = tabs.map(function (tb) {
        return '<button type="button" class="ss-hub-tile" data-ss-open="' + tb.id + '">' +
          '<div class="ss-hub-circle" style="background:' + tb.color + ';">' + tb.icon + '</div>' +
          '<div class="ss-hub-name">' + esc(tb.label) + '</div>' +
          '<div class="ss-hub-pill">' + esc(tb.pill) + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-md">' +
          '<div class="ss-ws-bar">' +
            '<h2 class="ss-ws-title"><span>👨‍🏫</span><span>' + (isGu ? 'સ્ટાફ, વિષય અને ટાઇમટેબલ' : 'Staff, Subjects & Timetable') + '</span></h2>' +
            '<span class="hero-chip" style="margin:0;">' + esc(ay) + '</span>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📚</span><span>' + (isGu ? 'વિભાગ પસંદ કરો (' + tabs.length + ')' : 'Select Section (' + tabs.length + ')') + '</span></h3></div>' +
              '<span class="badge badge-teal">' + (st.staff || []).length + ' ' + (isGu ? 'સ્ટાફ' : 'Staff') + ' &bull; ' + (st.classes || []).length + ' ' + (isGu ? 'વર્ગ' : 'Classes') + '</span>' +
            '</div>' +
            '<div class="card-pad"><div class="ss-hub-grid">' + tilesHtml + '</div></div>' +
          '</div>' +
        '</div>';

      bindEvents(container, st, isGu);
      return;
    }

    const activeSec = tabs.find(function (tb) { return tb.id === activeSubTab; }) || tabs[0];
    let bodyHtml = '';
    if (activeSubTab === 'staff') bodyHtml = renderStaffTab(st, isGu, esc);
    else if (activeSubTab === 'leaves') bodyHtml = renderLeavesTab(st, isGu, esc);
    else if (activeSubTab === 'trainings') bodyHtml = renderTrainingsTab(st, isGu, esc);
    else if (activeSubTab === 'classes') bodyHtml = renderClassesTab(st, isGu, esc);
    else if (activeSubTab === 'subjects') bodyHtml = renderSubjectsTab(st, isGu, esc);
    else bodyHtml = renderTimetableTab(st, isGu, esc);

    container.innerHTML =
      '<div class="stack-md">' +
        '<div class="ss-ws-bar">' +
          '<h2 class="ss-ws-title hide-mob"><span>' + activeSec.icon + '</span><span>' + esc(activeSec.label) + '</span></h2>' +
          '<div class="ss-ws-controls full-mob">' +
            '<button type="button" id="btn-ss-back-hub" class="btn btn-white-hero btn-sm" style="white-space:nowrap;flex-shrink:0;">← ' + (isGu ? 'સ્ટાફ મેનુ' : 'Staff Menu') + '</button>' +
            '<select id="ss-sec-switch" class="ss-ws-select">' +
              tabs.map(function (tb) { return '<option value="' + tb.id + '"' + (tb.id === activeSubTab ? ' selected' : '') + '>' + tb.icon + ' ' + esc(tb.label) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        bodyHtml +
      '</div>';

    bindEvents(container, st, isGu);
    if (activeSubTab === 'staff') hydrateStaffAssets(st);
  }

  /* ========================================================================
     SUB-TAB 1: CLEAN STAFF DIRECTORY + 3-TAB SERVICE PROFILE MODAL + PDF
     ======================================================================== */
  const STAFF_DESIG_PRESETS = [
    { key: 'SHIKSHAN_SAHAYAK',   gu: 'શિક્ષણ સહાયક',   en: 'Shikshan Sahayak' },
    { key: 'ASST_TEACHER',       gu: 'મદદનીશ શિક્ષક',   en: 'Assistant Teacher' },
    { key: 'GYAN_SAHAYAK',       gu: 'જ્ઞાન સહાયક',      en: 'Gyan Sahayak' },
    { key: 'PRINCIPAL',          gu: 'આચાર્ય',           en: 'Principal' },
    { key: 'INCHARGE_PRINCIPAL', gu: 'ઇનચાર્જ આચાર્ય',   en: 'Incharge Principal' }
  ];

  const NON_TEACHING_DESIG_PRESETS = [
    { key: 'JR_CLERK',   gu: 'જુનિયર ક્લાર્ક',        en: 'Junior Clerk' },
    { key: 'SR_CLERK',   gu: 'સિનિયર ક્લાર્ક',        en: 'Senior Clerk' },
    { key: 'LAB_ASST',   gu: 'પ્રયોગશાળા મદદનીશ',     en: 'Lab Assistant' },
    { key: 'PEON',       gu: 'પટાવાળા (વર્ગ-૪)',      en: 'Peon (Class-4)' },
    { key: 'WATCHMAN',   gu: 'ચોકીદાર',               en: 'Watchman' },
    { key: 'SWEEPER',    gu: 'સફાઈ કામદાર',           en: 'Safai Kamdar' },
    { key: 'COMP_OP',    gu: 'કોમ્પ્યુટર ઓપરેટર',      en: 'Computer Operator' }
  ];

  function isNonTeachingStaff(tr) {
    return Boolean(tr && (tr.school_section === 'Non-Teaching' || tr.eligibility_exam === 'NON_TEACHING' || Number(tr.weekly_period_limit) === 0));
  }

  function matchNonTeachingKey(guTxt, enTxt) {
    const g = String(guTxt || '').trim().toLowerCase();
    const e = String(enTxt || '').trim().toLowerCase();
    for (let i = 0; i < NON_TEACHING_DESIG_PRESETS.length; i++) {
      const p = NON_TEACHING_DESIG_PRESETS[i];
      if ((g && g === p.gu.toLowerCase()) || (e && e === p.en.toLowerCase())) return p.key;
    }
    return (g || e) ? 'OTHER' : 'JR_CLERK';
  }

  const STAFF_NATURE_OPTS = [
    { v: 'Regular',      gu: 'કાયમી (Regular)',            en: 'Regular' },
    { v: 'Fixed Pay',    gu: 'ફિક્સ પે (Fixed Pay)',       en: 'Fixed Pay' },
    { v: 'Gyan Sahayak', gu: 'જ્ઞાન સહાયક (Gyan Sahayak)', en: 'Gyan Sahayak' },
    { v: 'Contract',     gu: 'કરાર આધારિત (Contract)',     en: 'Contract' }
  ];

  const STAFF_SECTION_OPTS = [
    { v: '9-10',  gu: 'માધ્યમિક (9–10)',  en: 'Secondary (9–10)' },
    { v: '11-12', gu: 'ઉ.મા. (11–12)',     en: 'Higher Sec. (11–12)' },
    { v: '9-12',  gu: 'બંને (9–12)',       en: 'Both (9–12)' },
    { v: 'Admin', gu: 'વહીવટી (Admin)',    en: 'Admin' }
  ];

  const STAFF_DUTY_OPTS = [
    { v: 'IN_SCHOOL',   gu: 'શાળામાં હાજર (In School)',         en: 'In School' },
    { v: 'DEPUTATION',  gu: 'પ્રતિનિયુક્તિ / ચાર્જ (Deputation)', en: 'Deputation / Charge' },
    { v: 'TRANSFERRED', gu: 'બદલી થયેલ (Transferred)',          en: 'Transferred' }
  ];

  const STAFF_SUBJECT_SUGGESTIONS = [
    'Gujarati (ગુજરાતી)', 'English (અંગ્રેજી)', 'Maths–Science (ગણિત–વિજ્ઞાન)',
    'Social Science (સામાજિક વિજ્ઞાન)', 'Sanskrit (સંસ્કૃત)', 'Hindi (હિન્દી)',
    'Computer (કમ્પ્યુટર)', 'Drawing (ચિત્રકામ)', 'Yoga / P.T. (વ્યાયામ)',
    'Commerce / Account', 'Physics', 'Chemistry', 'Biology', 'Arts / Humanities', 'Administration'
  ];

  function matchDesignationKey(guTxt, enTxt) {
    const g = String(guTxt || '').trim().toLowerCase();
    const e = String(enTxt || '').trim().toLowerCase();
    for (let i = 0; i < STAFF_DESIG_PRESETS.length; i++) {
      const p = STAFF_DESIG_PRESETS[i];
      if ((g && g === p.gu.toLowerCase()) || (e && e === p.en.toLowerCase())) return p.key;
    }
    if (g.indexOf('ઇનચાર્જ') !== -1 || g.indexOf('ઈનચાર્જ') !== -1 || e.indexOf('incharge') !== -1 || e.indexOf('in-charge') !== -1) return 'INCHARGE_PRINCIPAL';
    if (g === 'આચાર્ય' || g === 'આચાર્યશ્રી' || e === 'principal') return 'PRINCIPAL';
    if (g.indexOf('જ્ઞાન') !== -1 || e.indexOf('gyan') !== -1) return 'GYAN_SAHAYAK';
    if (g.indexOf('શિક્ષણ સહાયક') !== -1 || e.indexOf('shikshan') !== -1) return 'SHIKSHAN_SAHAYAK';
    if (g.indexOf('મદદનીશ') !== -1 || e.indexOf('assistant') !== -1) return 'ASST_TEACHER';
    return (g || e) ? 'OTHER' : 'SHIKSHAN_SAHAYAK';
  }

  function calcRetirementAt58(dobIso) {
    if (!dobIso || !/^\d{4}-\d{2}-\d{2}$/.test(String(dobIso))) return '';
    const parts = String(dobIso).split('-').map(Number);
    const y = parts[0] + 58;
    const m = parts[1];
    const lastDay = new Date(y, m, 0).getDate();
    return y + '-' + String(m).padStart(2, '0') + '-' + String(lastDay).padStart(2, '0');
  }

  function fmtShortDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return '—';
    const p = String(iso).slice(0, 10).split('-');
    return p[2] + '-' + p[1] + '-' + p[0];
  }

  function staffProfileCompleteness(tr) {
    if (isNonTeachingStaff(tr)) {
      const ntChecks = [
        Boolean(tr.name_gu || tr.name_en),
        Boolean(tr.designation_gu || tr.designation_en),
        Boolean(tr.mobile && String(tr.mobile).length >= 10),
        Boolean(tr.current_joining_date || tr.joining_date)
      ];
      const d = ntChecks.filter(Boolean).length;
      return { done: d, total: ntChecks.length, isComplete: d === ntChecks.length };
    }
    const checks = [
      Boolean(tr.name_gu || tr.name_en),
      Boolean(tr.designation_gu || tr.designation_en),
      Boolean(tr.mobile && String(tr.mobile).length >= 10),
      Boolean(tr.dob),
      Boolean(tr.hrpn_no || tr.cts_teacher_code || tr.appointment_nature === 'Gyan Sahayak'),
      Boolean(tr.current_joining_date || tr.joining_date),
      Boolean(tr.academic_qual || tr.qualification)
    ];
    const done = checks.filter(Boolean).length;
    return { done: done, total: checks.length, isComplete: done === checks.length };
  }

  function natureBadgeInfo(nature, isGu) {
    const opt = STAFF_NATURE_OPTS.find(function (o) { return o.v === nature; }) || STAFF_NATURE_OPTS[0];
    const cls = nature === 'Gyan Sahayak' ? 'badge-warn' : nature === 'Fixed Pay' ? 'badge-teal' : nature === 'Contract' ? 'badge-muted' : 'badge-navy';
    return { label: isGu ? opt.gu.split(' (')[0] : opt.en, cls: cls };
  }

  function dutyBadgeInfo(duty, isGu) {
    if (duty === 'DEPUTATION') return { label: isGu ? 'પ્રતિનિયુક્તિ / ચાર્જ' : 'Deputation / Charge', cls: 'badge-warn' };
    if (duty === 'TRANSFERRED') return { label: isGu ? 'બદલી થયેલ' : 'Transferred', cls: 'badge-danger' };
    return { label: isGu ? 'શાળામાં હાજર' : 'In School', cls: 'badge-success' };
  }

  function renderStaffTab(st, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const staff = st.staff || [];
    const ttRec = getOrInitTimetableRecord(st);
    const val = global.SS_TIMETABLE.validateGrid(ttRec.grid_data, st);
    const csm = st.class_subject_map || [];

    const mappedStaffSet = new Set();
    const mappedSubCount = {};
    csm.forEach(function (m) {
      if (m.teacher_id) {
        mappedStaffSet.add(m.teacher_id);
        mappedSubCount[m.teacher_id] = (mappedSubCount[m.teacher_id] || 0) + 1;
      }
    });

    const teachingStaff = staff.filter(function (tr) { return !isNonTeachingStaff(tr); });
    const nonTeachingStaff = staff.filter(function (tr) { return isNonTeachingStaff(tr); });
    const filteredStaff = staffCategoryFilter === 'TEACHING'
      ? teachingStaff
      : staffCategoryFilter === 'NON_TEACHING'
        ? nonTeachingStaff
        : staff;

    const completeCnt = staff.filter(function (tr) { return staffProfileCompleteness(tr).isComplete; }).length;
    const mappedCnt = teachingStaff.filter(function (tr) { return mappedStaffSet.has(tr.id); }).length;
    const depCnt = staff.filter(function (tr) { return tr.duty_status === 'DEPUTATION'; }).length;

    const filterBarHtml =
      '<div class="btn-row" style="margin-bottom:12px;">' +
        '<button type="button" class="filter-chip' + (staffCategoryFilter === 'ALL' ? ' active' : '') + '" data-stf-cat="ALL">' + (isGu ? 'બધા (' + staff.length + ')' : 'All (' + staff.length + ')') + '</button>' +
        '<button type="button" class="filter-chip' + (staffCategoryFilter === 'TEACHING' ? ' active' : '') + '" data-stf-cat="TEACHING">👨‍🏫 ' + (isGu ? 'શૈક્ષણિક (' + teachingStaff.length + ')' : 'Teaching (' + teachingStaff.length + ')') + '</button>' +
        '<button type="button" class="filter-chip' + (staffCategoryFilter === 'NON_TEACHING' ? ' active' : '') + '" data-stf-cat="NON_TEACHING">🛠️ ' + (isGu ? 'બિન-શૈક્ષણિક (' + nonTeachingStaff.length + ')' : 'Non-Teaching (' + nonTeachingStaff.length + ')') + '</button>' +
      '</div>';

    const rowsHtml = filteredStaff.length
      ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'કર્મચારી અને હોદ્દો' : 'Staff Member & Designation') + '</th>' +
          '<th>' + (isGu ? 'નિમણૂક અને સેવા વિગત' : 'Service & Appointment') + '</th>' +
          '<th>' + (isGu ? 'સરકારી ID / ફરજ વિગત' : 'Govt IDs / Details') + '</th>' +
          '<th class="text-center">' + (isGu ? 'સ્થિતિ & તાસ' : 'Status & Load') + '</th>' +
          '<th class="text-center">' + (isGu ? 'સહી' : 'Sign') + '</th>' +
          '<th class="text-right">' + (isGu ? 'ક્રિયા' : 'Actions') + '</th>' +
        '</tr></thead><tbody>' +
        filteredStaff.map(function (tr) {
          const isNT = isNonTeachingStaff(tr);
          const assigned = val.teacherCounts[tr.id] || 0;
          const limit = Number(tr.weekly_period_limit || 36);
          const over = !isNT && assigned > limit;
          const ctClasses = isNT ? [] : (st.classes || []).filter(function (c) { return c.class_teacher_id === tr.id; });
          const prof = staffProfileCompleteness(tr);
          const subCnt = mappedSubCount[tr.id] || 0;
          const nat = natureBadgeInfo(tr.appointment_nature || 'Regular', isGu);
          const duty = dutyBadgeInfo(tr.duty_status || 'IN_SCHOOL', isGu);
          const joinDt = tr.current_joining_date || tr.joining_date || '';
          const mainSub = tr.main_subject || tr.subject_specialty || '';
          const pran = tr.pran_gpf_no || tr.gpf_cpf_no || '';
          const qualSummary = [tr.academic_qual, tr.professional_qual].filter(Boolean).join(', ') || tr.qualification || '';
          const examTag = (tr.eligibility_exam && tr.eligibility_exam !== 'None')
            ? (tr.eligibility_exam + (tr.eligibility_year ? (' ' + tr.eligibility_year) : ''))
            : '';
          const dispName = pickBi(tr.name_en, tr.name_gu);
          const initials = (tr.name_en || tr.name_gu || 'T').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('') || 'T';
          const coBal = computeCompOffStats(st, tr.id).balance;
          const clSum = global.SS_LEAVE_LEDGER ? global.SS_LEAVE_LEDGER.getClSummary(st, tr.id) : { used: computeClUsed(st, tr.id), total: Number(tr.cl_quota || 12) };

          return '<tr>' +
            '<td>' +
              '<div style="display:flex;align-items:center;gap:10px;">' +
                '<div id="staff-photo-box-' + esc(tr.id) + '" style="width:40px;height:40px;border-radius:50%;background:' + (isNT ? '#FFFBEB' : 'var(--navy-50)') + ';border:1.5px solid ' + (isNT ? '#FCD34D' : '#CBD5E1') + ';color:var(--navy-800);font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;">' + esc(initials) + '</div>' +
                '<div style="min-width:0;">' +
                  '<div style="font-weight:700;color:var(--navy-800);font-size:13.5px;">' + esc(dispName) + '</div>' +
                  '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:3px;align-items:center;">' +
                    '<span class="badge ' + (isNT ? 'badge-warn' : 'badge-navy') + '" style="font-size:10.5px;">' + esc(pickBi(tr.designation_en, tr.designation_gu)) + '</span>' +
                    (isNT ? ('<span class="badge badge-muted" style="font-size:10px;">🛠️ ' + (isGu ? 'બિન-શૈક્ષણિક' : 'Non-Teaching') + '</span>') : '') +
                    ctClasses.map(function (c) { return '<span class="badge badge-teal" style="font-size:10px;">CT: ' + esc(classLabel(c, isGu)) + '</span>'; }).join('') +
                  '</div>' +
                  (tr.mobile ? ('<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">📞 ' + esc(tr.mobile) + '</div>') : '') +
                '</div>' +
              '</div>' +
            '</td>' +
            '<td>' +
              '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
                '<span class="badge ' + nat.cls + '" style="font-size:10.5px;">' + esc(nat.label) + '</span>' +
                (!isNT ? ('<span class="badge badge-muted" style="font-size:10.5px;">' + esc(tr.school_section || '9-10') + '</span>') : '') +
                (tr.duty_status && tr.duty_status !== 'IN_SCHOOL' ? ('<span class="badge ' + duty.cls + '" style="font-size:10.5px;">' + esc(duty.label) + '</span>') : '') +
              '</div>' +
              (mainSub ? ('<div style="font-size:12px;font-weight:600;color:var(--text-main);margin-top:3px;">' + esc(mainSub) + '</div>') : '') +
              '<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">' +
                (isGu ? 'દાખલ: ' : 'Joined: ') + '<strong>' + esc(fmtShortDate(joinDt)) + '</strong>' +
                (tr.retirement_date ? (' • ' + (isGu ? 'નિવૃત્તિ: ' : 'Ret: ') + esc(fmtShortDate(tr.retirement_date))) : '') +
              '</div>' +
            '</td>' +
            '<td>' +
              (isNT
                ? ('<div style="font-size:12px;color:var(--navy-800);font-weight:600;">' + esc(tr.pay_grade || (isGu ? 'બિન-શૈક્ષણિક સેવા' : 'Non-Teaching Duty')) + '</div>' +
                   (tr.hrpn_no || tr.pan_no ? ('<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">' + [tr.hrpn_no ? ('HRPN: ' + tr.hrpn_no) : '', tr.pan_no ? ('PAN: ' + tr.pan_no) : ''].filter(Boolean).map(esc).join(' • ') + '</div>') : '') +
                   (tr.address ? ('<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">' + esc(tr.address) + '</div>') : ''))
                : ('<div style="font-size:12px;color:var(--navy-800);font-weight:700;">' +
                    (tr.hrpn_no ? ('HRPN: ' + esc(tr.hrpn_no)) : ('<span style="color:var(--text-faint);font-weight:500;">HRPN: —</span>')) +
                  '</div>' +
                  (tr.cts_teacher_code || tr.pan_no || pran
                    ? ('<div style="font-size:11px;color:var(--text-muted);margin-top:2px;">' +
                        [tr.cts_teacher_code ? ('CTS: ' + tr.cts_teacher_code) : '', tr.pan_no ? ('PAN: ' + tr.pan_no) : '', pran ? ('PRAN/GPF: ' + pran) : ''].filter(Boolean).map(esc).join(' • ') +
                      '</div>')
                    : '') +
                  (qualSummary || examTag
                    ? ('<div style="font-size:11.5px;color:var(--teal-700);font-weight:600;margin-top:3px;">' + esc([qualSummary, examTag].filter(Boolean).join(' • ')) + '</div>')
                    : ''))) +
            '</td>' +
            '<td class="text-center" style="min-width:136px;">' +
              '<div style="display:flex;flex-direction:column;align-items:center;gap:4px;">' +
                '<div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;">' +
                  (isNT
                    ? ('<span class="badge badge-teal" style="font-size:10.5px;">🛠️ ' + (isGu ? 'બિન-શૈક્ષણિક' : 'Non-Teaching') + '</span>')
                    : ('<span class="badge ' + (subCnt > 0 ? 'badge-success' : 'badge-danger') + '" style="font-size:10.5px;">' + (subCnt > 0 ? ('✓ ' + (isGu ? 'વિષય ' : 'Sub ') + subCnt) : ('● ' + (isGu ? 'વિષય બાકી' : 'Unmapped'))) + '</span>')) +
                  '<span class="badge ' + (prof.isComplete ? 'badge-success' : 'badge-warn') + '" style="font-size:10.5px;">' + (prof.isComplete ? ('✓ ' + (isGu ? 'પૂર્ણ' : 'Complete')) : ('● ' + prof.done + '/' + prof.total)) + '</span>' +
                '</div>' +
                '<div style="font-size:11px;color:' + (over ? 'var(--danger-700)' : 'var(--text-muted)') + ';font-weight:600;">' +
                  (isNT
                    ? ('CL: ' + clSum.used + '/' + clSum.total + (coBal > 0 ? (' • CO: ' + coBal) : ''))
                    : ((isGu ? 'તાસ: ' : 'Load: ') + assigned + '/' + limit + ' • CL: ' + clSum.used + '/' + clSum.total + (coBal > 0 ? (' • CO: ' + coBal) : ''))) +
                '</div>' +
              '</div>' +
            '</td>' +
            '<td class="text-center">' +
              '<div class="sign-mini-cell" id="staff-sign-box-' + esc(tr.id) + '">' + (tr.signature_path ? '...' : '<span style="font-size:11px;color:var(--text-faint);">—</span>') + '</div>' +
              '<button type="button" class="btn btn-soft btn-sm" style="margin-top:4px;padding:3px 8px;font-size:11px;" data-staff-sign="' + esc(tr.id) + '">✍️ ' + (isGu ? 'સહી' : 'Sign') + '</button>' +
            '</td>' +
            '<td class="text-right" style="white-space:nowrap;">' +
              (!isNT ? ('<button type="button" class="btn ' + (global.SS_STAFF_JOINING && global.SS_STAFF_JOINING.hasJoiningRecord(st, tr.id) ? 'btn-teal' : 'btn-soft') + ' btn-sm" data-join-staff="' + esc(tr.id) + '" title="' + (isGu ? 'હાજર પત્રકો (પત્રક 1–7)' : 'Joining Papers (Patrak 1–7)') + '">📋</button> ') : '') +
              '<button type="button" class="btn btn-outline btn-sm" data-edit-staff="' + esc(tr.id) + '" title="' + (isGu ? 'પ્રોફાઈલ સુધારો' : 'Edit Profile') + '">✏️</button> ' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-del-staff="' + esc(tr.id) + '" title="' + (isGu ? 'દૂર કરો' : 'Delete') + '">🗑️</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<div class="empty-inline-box"><div style="font-size:32px;">' + (staffCategoryFilter === 'NON_TEACHING' ? '🛠️' : '👨‍🏫') + '</div><div style="font-weight:700;color:var(--navy-800);">' +
          (staffCategoryFilter === 'NON_TEACHING' ? (isGu ? 'હજુ કોઈ બિન-શૈક્ષણિક સ્ટાફ ઉમેરેલ નથી' : 'No non-teaching staff added yet') : (isGu ? 'હજુ કોઈ સ્ટાફ ઉમેરેલ નથી' : 'No staff members added yet')) +
        '</div><div style="font-size:12.5px;color:var(--text-muted);">' +
          (staffCategoryFilter === 'NON_TEACHING' ? (isGu ? 'ક્લાર્ક, પટાવાળા, ચોકીદાર, સફાઈ કામદાર કે કરાર આધારિત બિન-શૈક્ષણિક સ્ટાફ અહીંથી ઉમેરો.' : 'Add Permanent or Contract Clerks, Lab Assistants, Peons, Watchmen or Helpers here.') : (isGu ? 'નવા શિક્ષક અથવા બિન-શૈક્ષણિક સ્ટાફ ઉમેરો — ટાઇમટેબલ અને હાજરી રજીસ્ટરમાં આપમેળે અલગ ગોઠવાશે.' : 'Add Teaching or Non-Teaching staff members cleanly.')) +
        '</div><div class="btn-row" style="justify-content:center;margin-top:8px;"><button type="button" id="btn-open-join-staff-empty" class="btn btn-primary btn-sm">📋 ' + (isGu ? 'શિક્ષકને હાજર કરો (પત્રકો)' : 'Join Teacher (Papers)') + '</button><button type="button" id="btn-open-add-staff-empty" class="btn btn-teal btn-sm">➕ ' + (isGu ? 'નવા શિક્ષક ઉમેરો' : 'Add Teacher') + '</button><button type="button" id="btn-open-add-nt-empty" class="btn btn-outline btn-sm">🛠️ ' + (isGu ? '+ બિન-શૈક્ષણિક સ્ટાફ' : '+ Non-Teaching Staff') + '</button></div></div>';

    return (
      '<div class="stack-lg">' +
        '<div class="grid-kpi">' +
          '<div class="kpi-card accent-navy"><div class="kpi-top"><span class="kpi-label">' + (isGu ? 'કુલ સ્ટાફ સંખ્યા' : 'Total Staff') + '</span><span class="kpi-emoji-badge kpi-bg-navy">👨‍🏫</span></div><div class="kpi-value fin-num">' + staff.length + '</div><div class="kpi-sub">' + (isGu ? ('શૈક્ષણિક: ' + teachingStaff.length + ' • બિન-શૈક્ષણિક: ' + nonTeachingStaff.length) : ('Teaching: ' + teachingStaff.length + ' • Non-Teaching: ' + nonTeachingStaff.length)) + '</div></div>' +
          '<div class="kpi-card accent-teal"><div class="kpi-top"><span class="kpi-label">' + (isGu ? 'પ્રોફાઈલ પૂર્ણ' : 'Profiles Complete') + '</span><span class="kpi-emoji-badge kpi-bg-teal">✅</span></div><div class="kpi-value fin-num">' + completeCnt + ' / ' + staff.length + '</div><div class="kpi-sub">' + (depCnt ? ((isGu ? 'પ્રતિનિયુક્તિ: ' : 'Deputation: ') + depCnt) : (isGu ? 'HRPN, દાખલ તારીખ અને વિગત' : 'Service Details Complete')) + '</div></div>' +
          '<div class="kpi-card accent-blue"><div class="kpi-top"><span class="kpi-label">' + (isGu ? 'વિષય મેપ (શૈક્ષણિક)' : 'Subjects Mapped') + '</span><span class="kpi-emoji-badge kpi-bg-blue">📚</span></div><div class="kpi-value fin-num">' + mappedCnt + ' / ' + teachingStaff.length + '</div><div class="kpi-sub">' + (isGu ? 'ટાઇમટેબલ અને પરિણામ સાથે જોડાયેલ' : 'Linked to Timetable & Result') + '</div></div>' +
          '<div class="kpi-card accent-amber"><div class="kpi-top"><span class="kpi-label">' + (isGu ? 'વળતર રજા જમા નોંધ' : 'Comp-Off Credits') + '</span><span class="kpi-emoji-badge kpi-bg-amber">🎁</span></div><div class="kpi-value fin-num">' + (st.staff_comp_offs || []).length + '</div><div class="kpi-sub">' + (isGu ? 'રજા અરજીઓ: ' : 'Leave entries: ') + (st.staff_leaves || []).length + '</div></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>👨‍🏫</span><span>' + (isGu ? 'શાળા સ્ટાફ રજિસ્ટર અને સર્વિસ પ્રોફાઈલ' : 'Staff Directory & Service Profiles') + ' (' + staff.length + ')</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'શૈક્ષણિક અને બિન-શૈક્ષણિક (કાયમી / કરાર આધારિત) સ્ટાફની સંપૂર્ણ વિગત અહીં સચવાશે.' : 'Manage Teaching & Non-Teaching (Permanent / Contract) staff cleanly.') + '</p></div>' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-open-join-staff" class="btn btn-primary btn-sm">📋 ' + (isGu ? 'શિક્ષકને હાજર કરો' : 'Join Teacher') + '</button>' +
              '<button type="button" id="btn-open-add-staff" class="btn btn-teal btn-sm">➕ ' + (isGu ? 'નવા શિક્ષક' : 'Add Teacher') + '</button>' +
              '<button type="button" id="btn-open-add-nt" class="btn btn-outline btn-sm">🛠️ ' + (isGu ? '+ બિન-શૈક્ષણિક' : '+ Non-Teaching') + '</button>' +
              '<button type="button" id="btn-stf-dir-pdf" class="btn btn-soft btn-sm">📄 ' + (isGu ? 'સર્વિસ પત્રક PDF' : 'Service PDF') + '</button>' +
              '<button type="button" id="btn-stf-dir-xl" class="btn btn-outline btn-sm">📊 Excel</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' + filterBarHtml + rowsHtml + '</div>' +
        '</div>' +
        '<input type="file" id="inp-staff-sign-file" accept="image/png,image/jpeg,image/webp" class="hidden" />' +
      '</div>'
    );
  }

  /* ---------- STREAMLINED NON-TEACHING STAFF MODAL (PERMANENT / CONTRACT) ---------- */
  function openNonTeachingStaffModal(st, editId, isGu, rootContainer) {
    const { esc } = global.SS_I18N;
    const existing = editId ? (st.staff || []).find(function (x) { return x.id === editId; }) : null;
    const initRoleKey = existing ? matchNonTeachingKey(existing.designation_gu, existing.designation_en) : 'JR_CLERK';

    const draft = {
      id: existing ? existing.id : '',
      name_gu: existing ? (existing.name_gu || '') : '',
      name_en: existing ? (existing.name_en || '') : '',
      role_key: initRoleKey,
      designation_gu: existing ? (existing.designation_gu || 'જુનિયર ક્લાર્ક') : 'જુનિયર ક્લાર્ક',
      designation_en: existing ? (existing.designation_en || 'Junior Clerk') : 'Junior Clerk',
      appointment_nature: existing ? (existing.appointment_nature || 'Regular') : 'Regular',
      mobile: existing ? (existing.mobile || '') : '',
      gender: existing ? (existing.gender || '') : '',
      current_joining_date: existing && (existing.current_joining_date || existing.joining_date) ? String(existing.current_joining_date || existing.joining_date).slice(0, 10) : '',
      duty_note: existing ? (existing.main_subject || existing.subject_specialty || '') : '',
      agency_or_pay: existing ? (existing.pay_grade || '') : '',
      hrpn_no: existing ? (existing.hrpn_no || '') : '',
      address: existing ? (existing.address || '') : '',
      cl_quota: existing && existing.cl_quota != null ? Number(existing.cl_quota) : 12
    };

    function syncNtDom() {
      const valOf = function (id, fb) { const el = document.getElementById(id); return el ? el.value : fb; };
      draft.name_gu = valOf('nt-name-gu', draft.name_gu).trim();
      draft.name_en = valOf('nt-name-en', draft.name_en).trim();
      draft.role_key = valOf('nt-role-key', draft.role_key);
      const p = NON_TEACHING_DESIG_PRESETS.find(function (x) { return x.key === draft.role_key; });
      if (p) {
        draft.designation_gu = p.gu;
        draft.designation_en = p.en;
      } else {
        draft.designation_gu = valOf('nt-desig-gu', draft.designation_gu).trim();
        draft.designation_en = valOf('nt-desig-en', draft.designation_en).trim();
      }
      draft.appointment_nature = valOf('nt-nature', draft.appointment_nature);
      draft.mobile = valOf('nt-mobile', draft.mobile).replace(/\D/g, '').slice(0, 10);
      draft.gender = valOf('nt-gender', draft.gender);
      draft.current_joining_date = valOf('nt-join-dt', draft.current_joining_date);
      draft.duty_note = valOf('nt-duty-note', draft.duty_note).trim();
      draft.agency_or_pay = valOf('nt-agency', draft.agency_or_pay).trim();
      draft.hrpn_no = valOf('nt-hrpn', draft.hrpn_no).trim();
      draft.address = valOf('nt-addr', draft.address).trim();
      draft.cl_quota = Math.max(0, Math.min(30, Number(valOf('nt-cl', draft.cl_quota))));
    }

    function renderNtModal() {
      const isOther = draft.role_key === 'OTHER';
      const body =
        '<div class="stack-md">' +
          '<div class="sub-box" style="background:#FFFBEB;border:1px solid #FDE68A;font-size:12px;color:#92400E;">' +
            '🛠️ ' + (isGu ? 'બિન-શૈક્ષણિક સ્ટાફ આપમેળે સ્ટાફ હાજરી (Muster) અને મૂવમેન્ટ રજીસ્ટરમાં દેખાશે, પરંતુ ટાઇમટેબલ / પ્રોક્સી / વિષય મેપિંગમાંથી અલગ રહેશે.' : 'Non-teaching staff appear in Staff Muster & Movement registers, and stay excluded from Timetable, Proxy & Subject Mapping.') +
          '</div>' +
          '<div class="form-grid-2">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'કર્મચારીનું પૂરું નામ (ગુજરાતી)*' : 'Full Name (Gujarati)*') + '</label><input type="text" id="nt-name-gu" class="input-control" value="' + esc(draft.name_gu) + '" placeholder="દા.ત., રમેશભાઈ પ્રજાપતિ" /></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'નામ (English — વૈકલ્પિક)' : 'Full Name (English)') + '</label><input type="text" id="nt-name-en" class="input-control" value="' + esc(draft.name_en) + '" placeholder="e.g., Rameshbhai Prajapati" /></div>' +
          '</div>' +
          '<div class="form-grid-2">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'હોદ્દો / કામગીરી (Role)*' : 'Role / Designation*') + '</label>' +
              '<select id="nt-role-key" class="select-control">' +
                NON_TEACHING_DESIG_PRESETS.map(function (p) {
                  return '<option value="' + p.key + '"' + (draft.role_key === p.key ? ' selected' : '') + '>' + esc(p.gu + ' (' + p.en + ')') + '</option>';
                }).join('') +
                '<option value="OTHER"' + (isOther ? ' selected' : '') + '>' + (isGu ? 'અન્ય (કસ્ટમ રોલ લખો)' : 'Other (Custom Role)') + '</option>' +
              '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'નિમણૂક પ્રકાર (Permanent / Contract)*' : 'Employment Type*') + '</label>' +
              '<select id="nt-nature" class="select-control">' +
                '<option value="Regular"' + (draft.appointment_nature === 'Regular' ? ' selected' : '') + '>' + (isGu ? 'કાયમી (Permanent / Regular)' : 'Permanent (Regular)') + '</option>' +
                '<option value="Fixed Pay"' + (draft.appointment_nature === 'Fixed Pay' ? ' selected' : '') + '>' + (isGu ? 'ફિક્સ પે (Fixed Pay)' : 'Fixed Pay') + '</option>' +
                '<option value="Contract"' + (draft.appointment_nature === 'Contract' ? ' selected' : '') + '>' + (isGu ? 'કરાર / આઉટસોર્સિંગ (Contract)' : 'Contract / Outsourced') + '</option>' +
              '</select></div>' +
          '</div>' +
          (isOther
            ? ('<div class="form-grid-2">' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'કસ્ટમ હોદ્દો (ગુજરાતી)*' : 'Custom Role (GU)*') + '</label><input type="text" id="nt-desig-gu" class="input-control" value="' + esc(draft.designation_gu) + '" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'કસ્ટમ હોદ્દો (English)' : 'Custom Role (EN)') + '</label><input type="text" id="nt-desig-en" class="input-control" value="' + esc(draft.designation_en) + '" /></div>' +
              '</div>')
            : '') +
          '<div class="form-grid-3">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'મોબાઇલ નંબર' : 'Mobile No.') + '</label><input type="tel" id="nt-mobile" maxlength="10" inputmode="numeric" class="input-control fin-num" value="' + esc(draft.mobile) + '" /></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'જાતિ (Gender)' : 'Gender') + '</label><select id="nt-gender" class="select-control">' +
              '<option value="">—</option>' +
              '<option value="Male"' + (draft.gender === 'Male' ? ' selected' : '') + '>' + (isGu ? 'પુરુષ' : 'Male') + '</option>' +
              '<option value="Female"' + (draft.gender === 'Female' ? ' selected' : '') + '>' + (isGu ? 'સ્ત્રી' : 'Female') + '</option>' +
            '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'દાખલ તારીખ' : 'Joining Date') + '</label><input type="date" id="nt-join-dt" class="input-control" value="' + esc(draft.current_joining_date) + '" /></div>' +
          '</div>' +
          '<div class="form-grid-3">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'કામગીરી વિગત / શિફ્ટ (વૈકલ્પિક)' : 'Duty / Shift Note') + '</label><input type="text" id="nt-duty-note" class="input-control" value="' + esc(draft.duty_note) + '" placeholder="' + (isGu ? 'દા.ત., ઓફિસ કામ / સફાઈ / રાત્રિ ચોકી' : 'e.g., Office / Night Watch') + '" /></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'એજન્સી નામ / પગાર ધોરણ' : 'Agency / Pay Grade') + '</label><input type="text" id="nt-agency" class="input-control" value="' + esc(draft.agency_or_pay) + '" placeholder="' + (isGu ? 'દા.ત., આઉટસોર્સિંગ એજન્સી / વર્ગ-૪' : 'e.g., Outsourcing Agency / Class-4') + '" /></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'વાર્ષિક CL ક્વોટા' : 'Annual CL Quota') + '</label><input type="number" id="nt-cl" min="0" max="30" step="0.5" class="input-control text-center fin-num" value="' + esc(draft.cl_quota) + '" /></div>' +
          '</div>' +
          '<div class="form-grid-2">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'HRPN / કર્મચારી ID (વૈકલ્પિક)' : 'HRPN / Staff ID (Optional)') + '</label><input type="text" id="nt-hrpn" class="input-control fin-num" value="' + esc(draft.hrpn_no) + '" /></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'સરનામું / ગામ (વૈકલ્પિક)' : 'Address (Optional)') + '</label><input type="text" id="nt-addr" class="input-control" value="' + esc(draft.address) + '" /></div>' +
          '</div>' +
        '</div>';

      const foot =
        '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
        '<button type="button" id="btn-nt-save" class="btn btn-teal btn-sm">💾 ' + (existing ? (isGu ? 'અપડેટ કરો' : 'Update') : (isGu ? 'બિન-શૈક્ષણિક સ્ટાફ સેવ કરો' : 'Save Non-Teaching Staff')) + '</button>';

      global.SS_UI.openModal(
        existing ? (isGu ? '✏️ બિન-શૈક્ષણિક સ્ટાફ સુધારો' : '✏️ Edit Non-Teaching Staff') : (isGu ? '🛠️ બિન-શૈક્ષણિક સ્ટાફ ઉમેરો' : '🛠️ Add Non-Teaching Staff'),
        body, foot
      );

      const roleSel = document.getElementById('nt-role-key');
      if (roleSel) roleSel.addEventListener('change', function () { syncNtDom(); renderNtModal(); });

      const natSel = document.getElementById('nt-nature');
      if (natSel && !existing) {
        natSel.addEventListener('change', function () {
          syncNtDom();
          const clEl = document.getElementById('nt-cl');
          if (clEl) clEl.value = (natSel.value === 'Contract') ? '0' : '12';
        });
      }

      document.getElementById('btn-nt-save').addEventListener('click', function () {
        syncNtDom();
        if (!draft.name_gu && !draft.name_en) {
          global.SS_UI.showToast(isGu ? 'કર્મચારીનું નામ દાખલ કરો.' : 'Enter staff name.', 'error');
          return;
        }
        const staffId = draft.id || global.SS_STORE.genUuid();
        global.SS_STORE.upsertRow('staff', Object.assign({}, existing || {}, {
          id: staffId,
          name_en: draft.name_en || draft.name_gu,
          name_gu: draft.name_gu || draft.name_en,
          designation_en: draft.designation_en || 'Non-Teaching Staff',
          designation_gu: draft.designation_gu || 'બિન-શૈક્ષણિક સ્ટાફ',
          mobile: draft.mobile,
          gender: draft.gender,
          hrpn_no: draft.hrpn_no,
          address: draft.address,
          appointment_nature: draft.appointment_nature || 'Regular',
          school_section: 'Non-Teaching',
          main_subject: draft.duty_note,
          subject_specialty: draft.duty_note,
          current_joining_date: draft.current_joining_date || null,
          joining_date: draft.current_joining_date || null,
          duty_status: (existing && existing.duty_status) || 'IN_SCHOOL',
          pay_grade: draft.agency_or_pay,
          weekly_period_limit: 1,
          cl_quota: draft.cl_quota,
          signature_path: existing ? (existing.signature_path || '') : '',
          is_active: true,
          sort_order: existing ? (existing.sort_order || 0) : (st.staff || []).length
        }));
        global.SS_UI.closeModal();
        global.SS_UI.showToast(existing ? (isGu ? 'બિન-શૈક્ષણિક સ્ટાફ અપડેટ થયો!' : 'Updated!') : (isGu ? 'બિન-શૈક્ષણિક સ્ટાફ ઉમેરાયો!' : 'Non-teaching staff added!'), 'success');
        render(rootContainer);
      });
    }

    renderNtModal();
  }

  /* ---------- 3-TAB ADD / EDIT STAFF SERVICE PROFILE MODAL ---------- */
  function openStaffModal(st, editId, isGu, rootContainer) {
    const { esc } = global.SS_I18N;
    const existing = editId ? (st.staff || []).find(function (x) { return x.id === editId; }) : null;
    const initDesigKey = existing ? matchDesignationKey(existing.designation_gu, existing.designation_en) : 'SHIKSHAN_SAHAYAK';
    let modalTab = 'personal'; // 'personal' | 'service' | 'qual'
    let pendingPhotoDataUrl = '';
    let photoRemoved = false;

    const draft = {
      id: existing ? existing.id : '',
      name_gu: existing ? (existing.name_gu || '') : '',
      name_en: existing ? (existing.name_en || '') : '',
      desig_key: initDesigKey,
      designation_gu: existing ? (existing.designation_gu || 'શિક્ષણ સહાયક') : 'શિક્ષણ સહાયક',
      designation_en: existing ? (existing.designation_en || 'Shikshan Sahayak') : 'Shikshan Sahayak',
      mobile: existing ? (existing.mobile || '') : '',
      email: existing ? (existing.email || '') : '',
      dob: existing && existing.dob ? String(existing.dob).slice(0, 10) : '',
      gender: existing ? (existing.gender || '') : '',
      social_category: existing ? (existing.social_category || '') : '',
      hrpn_no: existing ? (existing.hrpn_no || '') : '',
      cts_teacher_code: existing ? (existing.cts_teacher_code || '') : '',
      pan_no: existing ? (existing.pan_no || '') : '',
      pran_gpf_no: existing ? (existing.pran_gpf_no || existing.gpf_cpf_no || '') : '',
      address: existing ? (existing.address || '') : '',
      photo_path: existing ? (existing.photo_path || '') : '',
      appointment_nature: existing ? (existing.appointment_nature || 'Regular') : 'Regular',
      school_section: existing ? (existing.school_section || '9-10') : '9-10',
      main_subject: existing ? (existing.main_subject || existing.subject_specialty || '') : '',
      first_joining_date: existing && existing.first_joining_date ? String(existing.first_joining_date).slice(0, 10) : '',
      current_joining_date: existing && (existing.current_joining_date || existing.joining_date) ? String(existing.current_joining_date || existing.joining_date).slice(0, 10) : '',
      retirement_date: existing && existing.retirement_date ? String(existing.retirement_date).slice(0, 10) : '',
      duty_status: existing ? (existing.duty_status || 'IN_SCHOOL') : 'IN_SCHOOL',
      pay_grade: existing ? (existing.pay_grade || '') : '',
      weekly_period_limit: existing ? (existing.weekly_period_limit || 36) : 36,
      cl_quota: existing ? (existing.cl_quota || 12) : 12,
      academic_qual: existing ? (existing.academic_qual || '') : '',
      professional_qual: existing ? (existing.professional_qual || '') : '',
      qualification: existing ? (existing.qualification || '') : '',
      eligibility_exam: existing ? (existing.eligibility_exam || 'None') : 'None',
      eligibility_year: existing ? (existing.eligibility_year || '') : '',
      eligibility_seat_no: existing ? (existing.eligibility_seat_no || '') : ''
    };

    function syncDraftFromDom() {
      const valOf = function (id, fb) {
        const el = document.getElementById(id);
        return el ? el.value : fb;
      };
      if (modalTab === 'personal') {
        draft.name_gu = valOf('sm-name-gu', draft.name_gu).trim();
        draft.name_en = valOf('sm-name-en', draft.name_en).trim();
        draft.desig_key = valOf('sm-desig-key', draft.desig_key);
        const preset = STAFF_DESIG_PRESETS.find(function (p) { return p.key === draft.desig_key; });
        if (preset) {
          draft.designation_gu = preset.gu;
          draft.designation_en = preset.en;
        } else {
          draft.designation_gu = valOf('sm-desig-gu', draft.designation_gu).trim();
          draft.designation_en = valOf('sm-desig-en', draft.designation_en).trim();
        }
        draft.mobile = valOf('sm-mobile', draft.mobile).replace(/\D/g, '').slice(0, 10);
        draft.email = valOf('sm-email', draft.email).trim();
        const nextDob = valOf('sm-dob', draft.dob);
        if (nextDob && nextDob !== draft.dob && !draft.retirement_date) {
          draft.retirement_date = calcRetirementAt58(nextDob);
        }
        draft.dob = nextDob;
        draft.gender = valOf('sm-gender', draft.gender);
        draft.social_category = valOf('sm-cat', draft.social_category);
        draft.hrpn_no = valOf('sm-hrpn', draft.hrpn_no).trim();
        draft.cts_teacher_code = valOf('sm-cts', draft.cts_teacher_code).trim();
        draft.pan_no = valOf('sm-pan', draft.pan_no).trim().toUpperCase().slice(0, 10);
        draft.pran_gpf_no = valOf('sm-pran', draft.pran_gpf_no).trim();
        draft.address = valOf('sm-addr', draft.address).trim();
      } else if (modalTab === 'service') {
        draft.appointment_nature = valOf('sm-nature', draft.appointment_nature);
        draft.school_section = valOf('sm-section', draft.school_section);
        draft.main_subject = valOf('sm-subject', draft.main_subject).trim();
        draft.first_joining_date = valOf('sm-first-join', draft.first_joining_date);
        draft.current_joining_date = valOf('sm-cur-join', draft.current_joining_date);
        draft.retirement_date = valOf('sm-retire', draft.retirement_date);
        draft.duty_status = valOf('sm-duty', draft.duty_status);
        draft.pay_grade = valOf('sm-pay', draft.pay_grade).trim();
        draft.weekly_period_limit = Math.max(1, Math.min(48, Number(valOf('sm-limit', draft.weekly_period_limit) || 36)));
        draft.cl_quota = Math.max(0, Math.min(30, Number(valOf('sm-cl', draft.cl_quota) || 12)));
      } else if (modalTab === 'qual') {
        draft.academic_qual = valOf('sm-acad', draft.academic_qual);
        draft.professional_qual = valOf('sm-prof', draft.professional_qual);
        draft.qualification = valOf('sm-qual-txt', draft.qualification).trim();
        draft.eligibility_exam = valOf('sm-exam', draft.eligibility_exam);
        draft.eligibility_year = valOf('sm-exam-yr', draft.eligibility_year).replace(/\D/g, '').slice(0, 4);
        draft.eligibility_seat_no = valOf('sm-exam-seat', draft.eligibility_seat_no).trim().toUpperCase();
      }
    }

    function renderStaffModal() {
      const tabBar =
        '<div class="auth-mode-tabs" style="grid-template-columns:repeat(3,1fr);">' +
          '<button type="button" class="auth-mode-btn ' + (modalTab === 'personal' ? 'active' : '') + '" data-sm-tab="personal" style="min-height:38px;font-size:12.5px;">👤 ' + (isGu ? '૧. વ્યક્તિગત & ID' : '1. Personal & IDs') + '</button>' +
          '<button type="button" class="auth-mode-btn ' + (modalTab === 'service' ? 'active' : '') + '" data-sm-tab="service" style="min-height:38px;font-size:12.5px;">🏛️ ' + (isGu ? '૨. નોકરી & નિમણૂક' : '2. Service') + '</button>' +
          '<button type="button" class="auth-mode-btn ' + (modalTab === 'qual' ? 'active' : '') + '" data-sm-tab="qual" style="min-height:38px;font-size:12.5px;">🎓 ' + (isGu ? '૩. લાયકાત' : '3. Qualifications') + '</button>' +
        '</div>';

      let tabBody = '';
      if (modalTab === 'personal') {
        const isOther = draft.desig_key === 'OTHER';
        tabBody =
          '<div class="stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શિક્ષકનું પૂરું નામ (ગુજરાતી)*' : 'Full Name (Gujarati)*') + '</label><input type="text" id="sm-name-gu" class="input-control" value="' + esc(draft.name_gu) + '" placeholder="દા.ત. શ્રી હિતેશભાઈ એલ. ગૌસ્વામી" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શિક્ષકનું પૂરું નામ (English)*' : 'Full Name (English)*') + '</label><input type="text" id="sm-name-en" class="input-control" value="' + esc(draft.name_en) + '" placeholder="e.g. Mr. Hitesh L. Goswami" /></div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'હોદ્દો (Designation)*' : 'Designation*') + '</label>' +
                '<select id="sm-desig-key" class="select-control">' +
                  STAFF_DESIG_PRESETS.map(function (p) {
                    return '<option value="' + p.key + '"' + (draft.desig_key === p.key ? ' selected' : '') + '>' + esc(p.gu + ' (' + p.en + ')') + '</option>';
                  }).join('') +
                  '<option value="OTHER"' + (isOther ? ' selected' : '') + '>' + (isGu ? 'અન્ય (Other — કસ્ટમ લખો)' : 'Other (Custom)') + '</option>' +
                '</select>' +
              '</div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'મોબાઇલ નંબર' : 'Mobile No.') + '</label><input type="tel" id="sm-mobile" maxlength="10" inputmode="numeric" class="input-control fin-num" value="' + esc(draft.mobile) + '" placeholder="10-digit mobile" /></div>' +
            '</div>' +
            (isOther
              ? ('<div class="form-grid-2">' +
                  '<div class="field-group"><label class="field-label">' + (isGu ? 'કસ્ટમ હોદ્દો (ગુજરાતી)' : 'Custom Designation (GU)') + '</label><input type="text" id="sm-desig-gu" class="input-control" value="' + esc(draft.designation_gu) + '" /></div>' +
                  '<div class="field-group"><label class="field-label">' + (isGu ? 'કસ્ટમ હોદ્દો (English)' : 'Custom Designation (EN)') + '</label><input type="text" id="sm-desig-en" class="input-control" value="' + esc(draft.designation_en) + '" /></div>' +
                '</div>')
              : '') +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'જન્મ તારીખ (DOB)' : 'Date of Birth') + '</label><input type="date" id="sm-dob" class="input-control" value="' + esc(draft.dob) + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'જાતિ (Gender)' : 'Gender') + '</label><select id="sm-gender" class="select-control">' +
                '<option value="">—</option>' +
                '<option value="Male"' + (draft.gender === 'Male' ? ' selected' : '') + '>' + (isGu ? 'પુરુષ (Male)' : 'Male') + '</option>' +
                '<option value="Female"' + (draft.gender === 'Female' ? ' selected' : '') + '>' + (isGu ? 'સ્ત્રી (Female)' : 'Female') + '</option>' +
                '<option value="Other"' + (draft.gender === 'Other' ? ' selected' : '') + '>' + (isGu ? 'અન્ય (Other)' : 'Other') + '</option>' +
              '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'સામાજિક વર્ગ (Category)' : 'Social Category') + '</label><select id="sm-cat" class="select-control">' +
                '<option value="">—</option>' +
                ['GEN', 'OBC', 'SC', 'ST'].map(function (c) {
                  return '<option value="' + c + '"' + (draft.social_category === c ? ' selected' : '') + '>' + c + '</option>';
                }).join('') +
              '</select></div>' +
            '</div>' +
            '<div class="sub-box stack-sm">' +
              '<div class="sub-box-title" style="margin:0;">🏛️ ' + (isGu ? 'સરકારી સર્વિસ ID વિગતો (Govt. Service IDs)' : 'Government Service IDs') + '</div>' +
              '<div class="form-grid-2">' +
                '<div class="field-group"><label class="field-label">HRPN No. (8-digit)</label><input type="text" id="sm-hrpn" maxlength="12" class="input-control fin-num" value="' + esc(draft.hrpn_no) + '" placeholder="દા.ત. 12345678" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'CTS ટીચર કોડ' : 'CTS Teacher Code') + '</label><input type="text" id="sm-cts" class="input-control fin-num" value="' + esc(draft.cts_teacher_code) + '" /></div>' +
                '<div class="field-group"><label class="field-label">PAN No.</label><input type="text" id="sm-pan" maxlength="10" class="input-control fin-num" value="' + esc(draft.pan_no) + '" placeholder="ABCDE1234F" /></div>' +
                '<div class="field-group"><label class="field-label">GPF / CPF / PRAN No.</label><input type="text" id="sm-pran" class="input-control fin-num" value="' + esc(draft.pran_gpf_no) + '" /></div>' +
              '</div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">Email</label><input type="email" id="sm-email" class="input-control" value="' + esc(draft.email) + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'રહેઠાણનું સરનામું' : 'Address') + '</label><input type="text" id="sm-addr" class="input-control" value="' + esc(draft.address) + '" /></div>' +
            '</div>' +
            '<div class="sub-box" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">' +
              '<div style="display:flex;align-items:center;gap:10px;">' +
                '<div id="sm-photo-preview" style="width:48px;height:48px;border-radius:10px;border:1.5px solid #CBD5E1;background:#FFFFFF;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:20px;">📷</div>' +
                '<div><div style="font-size:12.5px;font-weight:700;color:var(--navy-800);">' + (isGu ? 'શિક્ષકનો ફોટો (વૈકલ્પિક)' : 'Staff Photo (Optional)') + '</div><div class="field-hint">' + (isGu ? 'સર્વિસ પ્રોફાઈલ અને ID કાર્ડ માટે' : 'Used in Staff Directory & ID Cards') + '</div></div>' +
              '</div>' +
              '<div class="btn-row">' +
                '<button type="button" id="btn-sm-photo-up" class="btn btn-soft btn-sm">📷 ' + (isGu ? 'ફોટો પસંદ કરો' : 'Upload Photo') + '</button>' +
                ((draft.photo_path && !photoRemoved) || pendingPhotoDataUrl ? '<button type="button" id="btn-sm-photo-rem" class="btn btn-danger-soft btn-sm">🗑️</button>' : '') +
                '<input type="file" id="inp-sm-photo-file" accept="image/*" class="hidden" />' +
              '</div>' +
            '</div>' +
          '</div>';
      } else if (modalTab === 'service') {
        const subDl = STAFF_SUBJECT_SUGGESTIONS.map(function (s) { return '<option value="' + esc(s) + '"></option>'; }).join('');
        tabBody =
          '<div class="stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'નિમણૂકનો પ્રકાર (Nature of Appointment)' : 'Nature of Appointment') + '</label>' +
                '<select id="sm-nature" class="select-control">' +
                  STAFF_NATURE_OPTS.map(function (o) {
                    return '<option value="' + o.v + '"' + (draft.appointment_nature === o.v ? ' selected' : '') + '>' + esc(isGu ? o.gu : o.en) + '</option>';
                  }).join('') +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વિભાગ (Section)' : 'School Section') + '</label>' +
                '<select id="sm-section" class="select-control">' +
                  STAFF_SECTION_OPTS.map(function (o) {
                    return '<option value="' + o.v + '"' + (draft.school_section === o.v ? ' selected' : '') + '>' + esc(isGu ? o.gu : o.en) + '</option>';
                  }).join('') +
                '</select></div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'મુખ્ય નિમણૂક વિષય (Main Subject)' : 'Main Appointed Subject') + '</label>' +
                '<input type="text" id="sm-subject" list="sm-sub-dl" class="input-control" value="' + esc(draft.main_subject) + '" placeholder="e.g. English / Maths–Science" />' +
                '<datalist id="sm-sub-dl">' + subDl + '</datalist>' +
              '</div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વર્તમાન ફરજ સ્થિતિ (Duty Status)' : 'Current Duty Status') + '</label>' +
                '<select id="sm-duty" class="select-control">' +
                  STAFF_DUTY_OPTS.map(function (o) {
                    return '<option value="' + o.v + '"' + (draft.duty_status === o.v ? ' selected' : '') + '>' + esc(isGu ? o.gu : o.en) + '</option>';
                  }).join('') +
                '</select></div>' +
            '</div>' +
            '<div class="sub-box stack-sm">' +
              '<div class="sub-box-title" style="margin:0;">📅 ' + (isGu ? 'મહત્વની સર્વિસ તારીખો' : 'Key Service Dates') + '</div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રથમ શાળામાં દાખલ તારીખ' : 'First School Joining') + '</label><input type="date" id="sm-first-join" class="input-control" value="' + esc(draft.first_joining_date) + '" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'હાલની શાળામાં દાખલ તારીખ' : 'Current School Joining') + '</label><input type="date" id="sm-cur-join" class="input-control" value="' + esc(draft.current_joining_date) + '" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'નિવૃત્તિ તારીખ (58 વર્ષ)' : 'Retirement Date (58 yrs)') + '</label>' +
                  '<div style="display:flex;gap:4px;">' +
                    '<input type="date" id="sm-retire" class="input-control" value="' + esc(draft.retirement_date) + '" />' +
                    '<button type="button" id="btn-sm-calc-ret" class="btn btn-soft btn-sm" title="' + (isGu ? 'DOB પરથી 58 વર્ષે ગણો' : 'Auto-calc at age 58 from DOB') + '">🔄</button>' +
                  '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પગાર ધોરણ / Pay Level' : 'Pay Grade / Level') + '</label><input type="text" id="sm-pay" class="input-control" value="' + esc(draft.pay_grade) + '" placeholder="e.g. Fixed / Level-7" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'સાપ્તાહિક તાસ મર્યાદા' : 'Weekly Period Limit') + '</label><input type="number" id="sm-limit" min="1" max="48" class="input-control text-center fin-num" value="' + esc(draft.weekly_period_limit) + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વાર્ષિક CL ક્વોટા' : 'Annual CL Quota') + '</label><input type="number" id="sm-cl" min="0" max="30" step="0.5" class="input-control text-center fin-num" value="' + esc(draft.cl_quota) + '" /></div>' +
            '</div>' +
            (existing && global.SS_LEAVE_LEDGER ? global.SS_LEAVE_LEDGER.renderProfileSummaryStrip(st, existing, isGu) : '') +
          '</div>';
      } else {
        const acadOpts = ['', 'Graduate (B.A. / B.Sc. / B.Com.)', 'Post Graduate (M.A. / M.Sc. / M.Com.)', 'M.Phil.', 'Ph.D.', 'Diploma / 12th', 'Other'];
        const profOpts = ['', 'B.Ed.', 'M.Ed.', 'B.P.Ed. / M.P.Ed.', 'Special B.Ed.', 'None'];
        const examOpts = ['None', 'TAT (Secondary)', 'TAT (Higher Secondary)', 'TET-2', 'HMAT'];
        tabBody =
          '<div class="stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શૈક્ષણિક લાયકાત (Academic Qualification)' : 'Academic Qualification') + '</label>' +
                '<select id="sm-acad" class="select-control">' +
                  acadOpts.map(function (v) {
                    return '<option value="' + esc(v) + '"' + (draft.academic_qual === v ? ' selected' : '') + '>' + esc(v || (isGu ? '— પસંદ કરો —' : '— Select —')) + '</option>';
                  }).join('') +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વ્યવસાયિક લાયકાત (Professional)' : 'Professional Qualification') + '</label>' +
                '<select id="sm-prof" class="select-control">' +
                  profOpts.map(function (v) {
                    return '<option value="' + esc(v) + '"' + (draft.professional_qual === v ? ' selected' : '') + '>' + esc(v || (isGu ? '— પસંદ કરો —' : '— Select —')) + '</option>';
                  }).join('') +
                '</select></div>' +
            '</div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'વિગતવાર ડિગ્રી / વિષય (દા.ત. M.A. English, B.Ed.)' : 'Detailed Degree Summary (e.g. M.A. English, B.Ed.)') + '</label>' +
              '<input type="text" id="sm-qual-txt" class="input-control" value="' + esc(draft.qualification) + '" placeholder="M.A. (English), B.Ed." /></div>' +
            '<div class="sub-box stack-sm">' +
              '<div class="sub-box-title" style="margin:0;">🏅 ' + (isGu ? 'પાત્રતા પરીક્ષા (TAT / TET / HMAT)' : 'Teacher Eligibility Exam (TAT / TET / HMAT)') + '</div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'પરીક્ષા' : 'Exam') + '</label>' +
                  '<select id="sm-exam" class="select-control">' +
                    examOpts.map(function (v) {
                      return '<option value="' + esc(v) + '"' + (draft.eligibility_exam === v ? ' selected' : '') + '>' + esc(v === 'None' ? (isGu ? 'નથી (None)' : 'None') : v) + '</option>';
                    }).join('') +
                  '</select></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'પાસ કર્યાનું વર્ષ' : 'Passing Year') + '</label><input type="text" id="sm-exam-yr" maxlength="4" inputmode="numeric" class="input-control text-center fin-num" value="' + esc(draft.eligibility_year) + '" placeholder="2023" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'બેઠક નંબર (Seat No.)' : 'Seat No.') + '</label><input type="text" id="sm-exam-seat" class="input-control fin-num" value="' + esc(draft.eligibility_seat_no) + '" /></div>' +
              '</div>' +
            '</div>' +
          '</div>';
      }

      const foot =
        '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
        '<button type="button" id="btn-sm-save" class="btn btn-teal btn-sm">💾 ' + (existing ? (isGu ? 'પ્રોફાઈલ અપડેટ કરો' : 'Update Staff') : (isGu ? 'શિક્ષક સેવ કરો' : 'Save Staff')) + '</button>';

      global.SS_UI.openModal(
        existing ? (isGu ? '✏️ શિક્ષક સર્વિસ પ્રોફાઈલ સુધારો' : '✏️ Edit Staff Service Profile') : (isGu ? '➕ નવા શિક્ષક ઉમેરો' : '➕ Add Staff Member'),
        '<div class="stack-md">' + tabBar + tabBody + '</div>',
        foot
      );

      // Hydrate photo preview in Tab 1
      if (modalTab === 'personal') {
        const pv = document.getElementById('sm-photo-preview');
        if (pv) {
          if (pendingPhotoDataUrl) {
            pv.innerHTML = '<img src="' + pendingPhotoDataUrl + '" style="width:100%;height:100%;object-fit:cover;" />';
          } else if (draft.photo_path && !photoRemoved && global.SS_PHOTOS) {
            global.SS_PHOTOS.getAssetDataUrl(draft.photo_path).then(function (u) {
              if (u && document.getElementById('sm-photo-preview')) {
                document.getElementById('sm-photo-preview').innerHTML = '<img src="' + u + '" style="width:100%;height:100%;object-fit:cover;" />';
              }
            });
          }
        }
        const desigEl = document.getElementById('sm-desig-key');
        if (desigEl) {
          desigEl.addEventListener('change', function () {
            syncDraftFromDom();
            if (draft.desig_key === 'GYAN_SAHAYAK') draft.appointment_nature = 'Gyan Sahayak';
            else if (draft.desig_key === 'SHIKSHAN_SAHAYAK' && !existing) draft.appointment_nature = 'Fixed Pay';
            renderStaffModal();
          });
        }
        const upBtn = document.getElementById('btn-sm-photo-up');
        const upInp = document.getElementById('inp-sm-photo-file');
        if (upBtn && upInp) {
          upBtn.addEventListener('click', function () { upInp.click(); });
          upInp.addEventListener('change', async function (ev) {
            const f = ev.target.files && ev.target.files[0];
            if (!f) return;
            try {
              const dataUrl = await global.SS_PHOTOS.compressImageFile(f, { maxW: 300, maxH: 300, quality: 0.82 });
              pendingPhotoDataUrl = dataUrl;
              photoRemoved = false;
              syncDraftFromDom();
              renderStaffModal();
            } catch (err) {
              global.SS_UI.showToast(isGu ? 'ફોટો અપલોડમાં ભૂલ આવી.' : 'Photo upload failed.', 'error');
            }
          });
        }
        const remBtn = document.getElementById('btn-sm-photo-rem');
        if (remBtn) {
          remBtn.addEventListener('click', function () {
            pendingPhotoDataUrl = '';
            photoRemoved = true;
            syncDraftFromDom();
            renderStaffModal();
          });
        }
      }

      if (modalTab === 'service') {
        const calcRetBtn = document.getElementById('btn-sm-calc-ret');
        if (calcRetBtn) {
          calcRetBtn.addEventListener('click', function () {
            if (!draft.dob) {
              global.SS_UI.showToast(isGu ? 'પહેલા Tab 1 માં જન્મ તારીખ (DOB) દાખલ કરો.' : 'Enter DOB in Tab 1 first.', 'info');
              return;
            }
            const ret = calcRetirementAt58(draft.dob);
            if (ret) {
              draft.retirement_date = ret;
              document.getElementById('sm-retire').value = ret;
              global.SS_UI.showToast(isGu ? ('નિવૃત્તિ તારીખ ગણાઈ: ' + fmtShortDate(ret)) : ('Retirement set: ' + fmtShortDate(ret)), 'success');
            }
          });
        }
        const openLedBtn = document.querySelector('[data-open-ledger-staff]');
        if (openLedBtn) {
          openLedBtn.addEventListener('click', function () {
            const targetSid = openLedBtn.getAttribute('data-open-ledger-staff') || 'ALL';
            global.SS_UI.closeModal();
            viewMode = 'section';
            activeSubTab = 'leaves';
            leaveSubMode = 'ledger';
            leaveStaffFilter = targetSid;
            render(rootContainer);
          });
        }
      }

      document.querySelectorAll('[data-sm-tab]').forEach(function (tb) {
        tb.addEventListener('click', function () {
          syncDraftFromDom();
          modalTab = tb.getAttribute('data-sm-tab');
          renderStaffModal();
        });
      });

      document.getElementById('btn-sm-save').addEventListener('click', async function () {
        syncDraftFromDom();
        if (!draft.name_gu && !draft.name_en) {
          modalTab = 'personal';
          renderStaffModal();
          global.SS_UI.showToast(isGu ? 'શિક્ષકનું નામ દાખલ કરો.' : 'Enter teacher name.', 'error');
          return;
        }
        const staffId = draft.id || global.SS_STORE.genUuid();
        let photoPath = photoRemoved ? '' : draft.photo_path;
        if (photoRemoved && draft.photo_path && global.SS_PHOTOS) {
          try { await global.SS_PHOTOS.deleteAsset(draft.photo_path); } catch (e) { /* ignore */ }
        }
        if (pendingPhotoDataUrl && global.SS_PHOTOS) {
          try {
            photoPath = await global.SS_PHOTOS.saveAsset('staff/' + staffId + '.jpg', pendingPhotoDataUrl);
          } catch (e) { /* keep old */ }
        }

        const autoQual = draft.qualification || [draft.academic_qual, draft.professional_qual, (draft.eligibility_exam && draft.eligibility_exam !== 'None' ? draft.eligibility_exam : '')].filter(Boolean).join(', ');
        const retDate = draft.retirement_date || (draft.dob ? calcRetirementAt58(draft.dob) : '');

        global.SS_STORE.upsertRow('staff', {
          id: staffId,
          name_en: draft.name_en || draft.name_gu,
          name_gu: draft.name_gu || draft.name_en,
          designation_en: draft.designation_en || 'Shikshan Sahayak',
          designation_gu: draft.designation_gu || 'શિક્ષણ સહાયક',
          mobile: draft.mobile,
          email: draft.email,
          address: draft.address,
          dob: draft.dob || null,
          gender: draft.gender,
          social_category: draft.social_category,
          hrpn_no: draft.hrpn_no,
          cts_teacher_code: draft.cts_teacher_code,
          pan_no: draft.pan_no,
          pran_gpf_no: draft.pran_gpf_no,
          gpf_cpf_no: draft.pran_gpf_no,
          photo_path: photoPath,
          appointment_nature: draft.appointment_nature || 'Regular',
          school_section: draft.school_section || '9-10',
          main_subject: draft.main_subject,
          subject_specialty: draft.main_subject,
          first_joining_date: draft.first_joining_date || null,
          current_joining_date: draft.current_joining_date || null,
          joining_date: draft.current_joining_date || draft.first_joining_date || null,
          retirement_date: retDate || null,
          duty_status: draft.duty_status || 'IN_SCHOOL',
          pay_grade: draft.pay_grade,
          weekly_period_limit: draft.weekly_period_limit,
          cl_quota: draft.cl_quota,
          academic_qual: draft.academic_qual,
          professional_qual: draft.professional_qual,
          qualification: autoQual,
          eligibility_exam: draft.eligibility_exam || 'None',
          eligibility_year: draft.eligibility_year,
          eligibility_seat_no: draft.eligibility_seat_no,
          signature_path: existing ? (existing.signature_path || '') : '',
          is_active: true,
          sort_order: existing ? (existing.sort_order || 0) : (st.staff || []).length
        });
        global.SS_UI.closeModal();
        global.SS_UI.showToast(existing ? (isGu ? 'શિક્ષક પ્રોફાઈલ અપડેટ થઈ!' : 'Staff profile updated!') : (isGu ? 'નવા શિક્ષક ઉમેરાયા!' : 'Staff member added!'), 'success');
        render(rootContainer);
      });
    }

    renderStaffModal();
  }

  /* ---------- STAFF SERVICE REGISTER A4 LANDSCAPE PDF ---------- */
  async function exportStaffServicePdf(st, isGu) {
    const { esc, pickBi } = global.SS_I18N;
    const school = st.school || {};
    const staff = st.staff || [];
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportStaffDirectoryPdf(staff, school, isGu ? 'gu' : 'en');
      return;
    }
    const logoUrl = (school.logo_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school.principal_sign_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    const ay = school.academic_year || '2026-27';
    const subtitle = isGu ? 'શાળા સ્ટાફ સર્વિસ રજિસ્ટર પત્રક (Staff Service Profile)' : 'SCHOOL STAFF SERVICE REGISTER';

    const cell = function (inner, cls, sty) {
      return '<div class="pdf-cell ' + (cls || '') + '" style="' + (sty || '') + '">' + inner + '</div>';
    };

    const perPage = 12;
    const chunks = [];
    for (let i = 0; i < Math.max(1, staff.length); i += perPage) chunks.push(staff.slice(i, i + perPage));

    const pages = chunks.map(function (chunk, pIdx) {
      const rows = chunk.length ? chunk.map(function (tr, idx) {
        const nat = natureBadgeInfo(tr.appointment_nature || 'Regular', isGu).label;
        const duty = dutyBadgeInfo(tr.duty_status || 'IN_SCHOOL', isGu).label;
        const ids = [
          tr.hrpn_no ? ('HRPN: ' + tr.hrpn_no) : '',
          tr.cts_teacher_code ? ('CTS: ' + tr.cts_teacher_code) : '',
          tr.pan_no ? ('PAN: ' + tr.pan_no) : '',
          (tr.pran_gpf_no || tr.gpf_cpf_no) ? ('PRAN/GPF: ' + (tr.pran_gpf_no || tr.gpf_cpf_no)) : ''
        ].filter(Boolean).join('<br/>') || '—';
        const dates = [
          tr.dob ? ((isGu ? 'જન્મ: ' : 'DOB: ') + fmtShortDate(tr.dob)) : '',
          tr.first_joining_date ? ((isGu ? 'પ્રથમ: ' : '1st: ') + fmtShortDate(tr.first_joining_date)) : '',
          (tr.current_joining_date || tr.joining_date) ? ((isGu ? 'શાળા: ' : 'Sch: ') + fmtShortDate(tr.current_joining_date || tr.joining_date)) : '',
          tr.retirement_date ? ((isGu ? 'નિવૃત્તિ: ' : 'Ret: ') + fmtShortDate(tr.retirement_date)) : ''
        ].filter(Boolean).join('<br/>') || '—';
        const qual = [
          tr.qualification || [tr.academic_qual, tr.professional_qual].filter(Boolean).join(', '),
          (tr.eligibility_exam && tr.eligibility_exam !== 'None') ? (tr.eligibility_exam + (tr.eligibility_year ? (' (' + tr.eligibility_year + ')') : '') + (tr.eligibility_seat_no ? (' • ' + tr.eligibility_seat_no) : '')) : ''
        ].filter(Boolean).join('<br/>') || '—';

        return '<tr>' +
          '<td>' + cell(String(pIdx * perPage + idx + 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell('<strong>' + esc(pickBi(tr.name_en, tr.name_gu)) + '</strong>' + (tr.mobile ? ('<div style="font-size:8px;color:#475569;">📞 ' + esc(tr.mobile) + '</div>') : ''), 'pdf-cell-left', 'font-size:9px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(pickBi(tr.designation_en, tr.designation_gu)) + '</strong><div style="font-size:8px;color:#0F766E;">' + esc(nat + ' • ' + (tr.school_section || '9-10')) + '</div>' + (tr.main_subject || tr.subject_specialty ? ('<div style="font-size:7.8px;color:#475569;">' + esc(tr.main_subject || tr.subject_specialty) + '</div>') : ''), 'pdf-cell-left', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(ids, 'pdf-cell-left', 'font-size:8.2px;line-height:1.35;') + '</td>' +
          '<td>' + cell(dates, 'pdf-cell-left', 'font-size:8.2px;line-height:1.35;') + '</td>' +
          '<td>' + cell(qual, 'pdf-cell-left', 'font-size:8.2px;line-height:1.35;') + '</td>' +
          '<td>' + cell(esc(duty), '', 'font-size:8.2px;font-weight:700;color:' + (tr.duty_status === 'DEPUTATION' ? '#B45309' : '#15803D') + ';') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7">' + cell(isGu ? 'કોઈ સ્ટાફ નોંધાયેલ નથી.' : 'No staff recorded.', '', 'color:#64748B;') + '</td></tr>';

      return {
        label: subtitle + ' (' + (pIdx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:6px;margin-bottom:8px;">' +
              (logoUrl ? '<img src="' + logoUrl + '" style="width:42px;height:42px;object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
              '<div style="flex:1;text-align:center;">' +
                '<div style="font-size:14.5px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
                (addr ? '<div style="font-size:9px;color:#475569;">' + esc(addr) + '</div>' : '') +
                '<div style="font-size:9px;font-weight:600;color:#334155;">UDISE: ' + esc(school.udise_code || '—') + ' &bull; ' + (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + esc(ay) + ' &bull; ' + (isGu ? 'કુલ સ્ટાફ: ' : 'Total Staff: ') + staff.length + '</div>' +
                '<div style="margin-top:4px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(subtitle) + '</div>' +
              '</div>' +
            '</div>' +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:4%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:18%;">' + cell(isGu ? 'શિક્ષકનું નામ / મોબાઇલ' : 'Staff Name / Mobile', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:17%;">' + cell(isGu ? 'હોદ્દો / નિમણૂક / વિષય' : 'Designation / Nature', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:17%;">' + cell(isGu ? 'સરકારી ID (HRPN/CTS/PAN)' : 'Govt Service IDs', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:16%;">' + cell(isGu ? 'જન્મ / દાખલ / નિવૃત્તિ' : 'Service Dates', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:18%;">' + cell(isGu ? 'લાયકાત / TAT-TET' : 'Qualifications', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:10%;">' + cell(isGu ? 'ફરજ સ્થિતિ' : 'Duty Status', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table>' +
          '</div>' +
          '<div style="display:flex;align-items:flex-end;justify-content:space-between;padding-top:8px;border-top:1px dashed #94A3B8;margin-top:8px;">' +
            '<div style="font-size:9px;color:#64748B;font-weight:600;">' + (isGu ? 'પેજ ' : 'Page ') + (pIdx + 1) + ' / ' + chunks.length + '</div>' +
            '<div style="text-align:center;min-width:170px;">' +
              '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') + '</div>' +
              '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.8px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી સહી') : (school.principal_desig_en || 'Principal Sign')) + '</div>' +
            '</div>' +
          '</div>' +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Staff_Service_Register_' + ay) + '.pdf', { orientation: 'landscape' });
  }

  async function hydrateStaffAssets(st) {
    const staff = st.staff || [];
    for (let i = 0; i < staff.length; i++) {
      const tr = staff[i];
      if (tr.signature_path) {
        const sBox = document.getElementById('staff-sign-box-' + tr.id);
        if (sBox) {
          const sUrl = await global.SS_PHOTOS.getAssetDataUrl(tr.signature_path);
          if (sUrl) sBox.innerHTML = '<img src="' + sUrl + '" alt="Sign" style="max-height:28px;max-width:78px;object-fit:contain;" />';
        }
      }
      if (tr.photo_path) {
        const pBox = document.getElementById('staff-photo-box-' + tr.id);
        if (pBox) {
          const pUrl = await global.SS_PHOTOS.getAssetDataUrl(tr.photo_path);
          if (pUrl) pBox.innerHTML = '<img src="' + pUrl + '" alt="Photo" style="width:100%;height:100%;object-fit:cover;" />';
        }
      }
    }
  }

  /* ========================================================================
     SUB-TAB 2: DYNAMIC CLASSES (9-12, DIV A-E, STREAM) + PER-CLASS EXAM TOTALS
     ======================================================================== */
  function renderClassesTab(st, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const classes = st.classes || [];
    const staff = (st.staff || []).filter(function (t) { return !isNonTeachingStaff(t); });
    const staffMap = {};
    staff.forEach(function (t) { staffMap[t.id] = t; });

    const staffOptions = '<option value="">' + (isGu ? '— વર્ગ શિક્ષક પસંદ કરો —' : '— Select Class Teacher —') + '</option>' +
      staff.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('');

    const listHtml = classes.length
      ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'ધોરણ / વર્ગ' : 'Class / Div') + '</th>' +
          '<th>' + (isGu ? 'વર્ગ શિક્ષક' : 'Class Teacher') + '</th>' +
          '<th class="text-center">' + (isGu ? 'પ્રથમ સત્ર (કુલ / પાસ)' : 'Term 1 (Max / Pass)') + '</th>' +
          '<th class="text-center">' + (isGu ? 'દ્વિતીય સત્ર (કુલ / પાસ)' : 'Term 2 (Max / Pass)') + '</th>' +
          '<th class="text-center">' + (isGu ? 'વાર્ષિક (લેખિત+આંત. / પાસ)' : 'Annual (W+I / Pass)') + '</th>' +
          '<th class="text-right">' + (isGu ? 'કાર્યવાહી' : 'Actions') + '</th>' +
        '</tr></thead><tbody>' +
        classes.map(function (c) {
          const ct = staffMap[c.class_teacher_id];
          return '<tr>' +
            '<td><strong style="color:var(--navy-800);font-size:14.5px;">' + esc(classLabel(c, isGu)) + '</strong></td>' +
            '<td>' + esc(ct ? pickBi(ct.name_en, ct.name_gu) : '—') + '</td>' +
            '<td class="text-center"><span class="badge badge-navy">' + c.t1_max + ' / ' + c.t1_pass + '</span></td>' +
            '<td class="text-center"><span class="badge badge-teal">' + c.t2_max + ' / ' + c.t2_pass + '</span></td>' +
            '<td class="text-center"><span class="badge badge-success">' + c.ann_written_max + ' + ' + c.ann_internal_max + ' / ' + c.ann_total_pass + '</span></td>' +
            '<td class="text-right" style="white-space:nowrap;">' +
              '<button type="button" class="btn btn-outline btn-sm" data-edit-class="' + esc(c.id) + '">✏️</button> ' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-del-class="' + esc(c.id) + '">🗑️</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<div class="empty-inline-box"><div style="font-size:28px;">🏫</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'હજુ કોઈ ધોરણ ઉમેરેલ નથી' : 'No classes configured yet') + '</div>' +
        '<div style="font-size:12.5px;color:var(--text-muted);margin-bottom:8px;">' + (isGu ? 'દરેક ધોરણ માટે અલગ પ્રથમ સત્ર, દ્વિતીય સત્ર અને વાર્ષિક કુલ ગુણ સેટ કરી શકો છો.' : 'Each class supports independent Term 1, Term 2, and Annual Written + Internal totals.') + '</div>' +
        '<button type="button" id="btn-preset-cls-9-10" class="chip-preset">⚡ ' + (isGu ? '1-ક્લિક પ્રીસેટ: ધોરણ 9-A અને 10-A ઉમેરો (50 / 50 / 80+20)' : '1-Click Preset: Add Class 9-A & 10-A (50 / 50 / 80+20)') + '</button></div>';

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🏫</span><span id="cls-form-heading">' + (isGu ? 'નવું ધોરણ અને ડિફોલ્ટ પરીક્ષા ગુણ ઉમેરો' : 'Add Class & Default Exam Totals') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'દરેક વિષય × પરીક્ષા મુજબ અલગ ગુણ આગળના ટૅબમાં પણ બદલી શકાશે.' : 'Subject-specific overrides per exam can also be customized in the Subjects tab.') + '</p></div>' +
            '<button type="button" id="btn-cancel-cls-edit" class="btn btn-outline btn-sm hidden">' + (isGu ? 'રદ કરો' : 'Cancel Edit') + '</button>' +
          '</div>' +
          '<form id="form-add-class" class="card-pad stack-md">' +
            '<input type="hidden" id="cls-edit-id" value="" />' +
            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણ *' : 'Standard *') + '</label>' +
                '<select id="cls-std" class="select-control"><option value="9">9</option><option value="10">10</option><option value="11">11</option><option value="12">12</option></select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વર્ગ (Division)' : 'Division') + '</label>' +
                '<select id="cls-div" class="select-control"><option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option><option value="E">E</option><option value="">' + (isGu ? 'વર્ગ વિના' : 'None') + '</option></select></div>' +
              '<div class="field-group" id="cls-stream-wrap"><label class="field-label">' + (isGu ? 'પ્રવાહ (ધો. 11–12)' : 'Stream (11–12)') + '</label>' +
                '<select id="cls-stream" class="select-control"><option value="">—</option><option value="Arts">Arts</option><option value="Commerce">Commerce</option><option value="Science">Science</option></select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વર્ગ શિક્ષક (તાસ 1)' : 'Class Teacher (Period 1)') + '</label>' +
                '<select id="cls-teacher" class="select-control">' + staffOptions + '</select></div>' +
            '</div>' +

            '<div class="sub-box">' +
              '<div class="sub-box-title">' + (isGu ? 'ધોરણ મુજબ ડિફોલ્ટ પરીક્ષા કુલ ગુણ અને પાસિંગ ગુણ' : 'Default Per-Class Exam Total Marks & Passing Marks') + '</div>' +
              '<div class="form-grid-4">' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રથમ સત્ર કુલ' : 'Term 1 Max') + '</label><input type="number" id="cls-t1-max" min="1" class="input-control text-center" value="50" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રથમ સત્ર પાસ' : 'Term 1 Pass') + '</label><input type="number" id="cls-t1-pass" min="0" class="input-control text-center" value="17" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'દ્વિતીય સત્ર કુલ' : 'Term 2 Max') + '</label><input type="number" id="cls-t2-max" min="1" class="input-control text-center" value="50" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'દ્વિતીય સત્ર પાસ' : 'Term 2 Pass') + '</label><input type="number" id="cls-t2-pass" min="0" class="input-control text-center" value="17" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'વાર્ષિક લેખિત' : 'Annual Written') + '</label><input type="number" id="cls-ann-w" min="1" class="input-control text-center" value="80" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'વાર્ષિક આંતરિક' : 'Annual Internal') + '</label><input type="number" id="cls-ann-i" min="0" class="input-control text-center" value="20" /></div>' +
                '<div class="field-group"><label class="field-label">' + (isGu ? 'વાર્ષિક પાસ (/100)' : 'Annual Pass (/100)') + '</label><input type="number" id="cls-ann-pass" min="0" class="input-control text-center" value="33" /></div>' +
                '<div class="field-group" style="justify-content:flex-end;"><button type="submit" id="btn-save-cls" class="btn btn-teal" style="height:46px;">💾 ' + (isGu ? 'ધોરણ સેવ કરો' : 'Save Class') + '</button></div>' +
              '</div>' +
            '</div>' +
          '</form>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>📋</span><span>' + (isGu ? 'ચાલુ ધોરણોની યાદી' : 'Configured Classes') + ' (' + classes.length + ')</span></h3></div></div>' +
          '<div class="card-pad">' + listHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 3: SUBJECTS + INLINE CLASS x SUBJECT x EXAM SECTION A-E MATRIX
     ======================================================================== */
  function renderSubjectsTab(st, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const subjects = st.subjects || [];
    const classes = st.classes || [];
    const staff = (st.staff || []).filter(function (t) { return !isNonTeachingStaff(t); });
    const csm = st.class_subject_map || [];

    const subTableHtml = subjects.length
      ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'વિષયનું નામ' : 'Subject') + '</th>' +
          '<th class="text-center">' + (isGu ? 'ભાગ (A/B)' : 'Part') + '</th>' +
          '<th class="text-center">' + (isGu ? 'અગ્રતા (1–4)' : 'Priority') + '</th>' +
          '<th class="text-center">' + (isGu ? 'સાપ્તાહિક તાસ' : 'Wk Limit') + '</th>' +
          '<th class="text-center">' + (isGu ? 'ટાઇમટેબલ નિયમ' : 'Slot Rule') + '</th>' +
          '<th class="text-right">' + (isGu ? 'કાર્યવાહી' : 'Actions') + '</th>' +
        '</tr></thead><tbody>' +
        subjects.map(function (s) {
          const slotTxt = s.slot_rule === 'strict_last' ? (isGu ? 'માત્ર 8મો તાસ (PT)' : 'Strict P8 (PT)')
                        : s.slot_rule === 'last_two' ? (isGu ? 'તાસ 7–8' : 'Period 7–8')
                        : (isGu ? 'સામાન્ય' : 'Normal');
          return '<tr>' +
            '<td><strong style="color:var(--navy-800);">' + esc(pickBi(s.name_en, s.name_gu)) + '</strong>' +
              (s.name_en && s.name_gu ? '<div style="font-size:11.5px;color:var(--text-muted);">' + esc(isGu ? s.name_en : s.name_gu) + '</div>' : '') + '</td>' +
            '<td class="text-center"><span class="badge ' + (s.part === 'A' ? 'badge-navy' : 'badge-warn') + '">' + (s.part === 'A' ? (isGu ? 'ભાગ-અ (મુખ્ય)' : 'Part A') : (isGu ? 'ભાગ-બ (ગ્રેડ)' : 'Part B')) + '</span></td>' +
            '<td class="text-center">' + (s.priority >= 1 ? '<span class="badge badge-teal">P#' + s.priority + '</span>' : '<span style="color:var(--text-faint);">—</span>') + '</td>' +
            '<td class="text-center"><strong>' + (s.weekly_limit || 6) + '</strong></td>' +
            '<td class="text-center" style="font-size:12px;">' + esc(slotTxt) + '</td>' +
            '<td class="text-right" style="white-space:nowrap;">' +
              '<button type="button" class="btn btn-outline btn-sm" data-edit-sub="' + esc(s.id) + '">✏️</button> ' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-del-sub="' + esc(s.id) + '">🗑️</button>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<div class="empty-inline-box"><div style="font-size:28px;">📚</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'હજુ કોઈ વિષય ઉમેરેલ નથી' : 'No subjects added yet') + '</div>' +
        '<button type="button" id="btn-preset-gseb-subs" class="chip-preset" style="margin-top:8px;">⚡ ' + (isGu ? '1-ક્લિક પ્રીસેટ: GSEB ધોરણ 9–10 વિષયો ઉમેરો (9 વિષયો)' : '1-Click Preset: Load GSEB Class 9–10 Subjects (9 Subjects)') + '</button></div>';

    // Class x Subject x Exam Mapping Matrix Card
    const activeCls = classes.find(function (c) { return c.id === mapClassId; });
    let matrixHtml = '';
    if (!classes.length || !subjects.length) {
      matrixHtml = '<div class="empty-inline-box"><div style="font-size:13px;color:var(--text-muted);">' + (isGu ? 'ધોરણ અને વિષયો ઉમેર્યા પછી અહીં વિષય શિક્ષક અને દરેક પરીક્ષાના અલગ ગુણ / વિભાગ A–E સેટ કરી શકાશે.' : 'Add at least one Class and Subject to map teachers and customize Class × Subject × Exam rules.') + '</div></div>';
    } else {
      matrixHtml =
        '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '<label class="field-label" style="margin:0;">' + (isGu ? 'ધોરણ પસંદ કરો:' : 'Select Class:') + '</label>' +
            '<select id="map-class-select" class="select-control" style="width:auto;min-width:190px;height:40px;">' +
              classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === mapClassId ? ' selected' : '') + '>' + esc(classLabel(c, isGu)) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<button type="button" id="btn-map-all-subs" class="chip-preset">✅ ' + (isGu ? 'બધા વિષયો આ ધોરણમાં ઉમેરો' : 'Enable All Subjects for Class') + '</button>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th style="width:44px;" class="text-center">' + (isGu ? 'લાગુ' : 'Use') + '</th>' +
          '<th>' + (isGu ? 'વિષય' : 'Subject') + '</th>' +
          '<th>' + (isGu ? 'વિષય શિક્ષક' : 'Subject Teacher') + '</th>' +
          '<th>' + (isGu ? 'પરીક્ષા ગુણ (પ્રથમ / દ્વિતીય / વાર્ષિક)' : 'Exam Marks (T1 / T2 / Annual)') + '</th>' +
          '<th class="text-right">' + (isGu ? 'વિભાગ A–E નિયમો' : 'Section A–E Rules') + '</th>' +
        '</tr></thead><tbody>' +
        subjects.map(function (sub) {
          const mapRow = csm.find(function (m) { return m.class_id === mapClassId && m.subject_id === sub.id; });
          const isMapped = Boolean(mapRow);
          const r1 = activeCls ? resolveExamRule(activeCls, sub, mapRow, 'term1') : null;
          const r2 = activeCls ? resolveExamRule(activeCls, sub, mapRow, 'term2') : null;
          const rA = activeCls ? resolveExamRule(activeCls, sub, mapRow, 'annual') : null;
          const tOpts = '<option value="">' + (isGu ? '— શિક્ષક પસંદ કરો —' : '— Select Teacher —') + '</option>' +
            staff.map(function (tr) {
              return '<option value="' + esc(tr.id) + '"' + (mapRow && mapRow.teacher_id === tr.id ? ' selected' : '') + '>' + esc(pickBi(tr.name_en, tr.name_gu)) + '</option>';
            }).join('');

          return '<tr class="' + (isMapped ? '' : 'row-muted') + '">' +
            '<td class="text-center"><input type="checkbox" class="map-sub-toggle" data-sub-id="' + esc(sub.id) + '"' + (isMapped ? ' checked' : '') + ' style="width:18px;height:18px;accent-color:var(--teal-700);cursor:pointer;" /></td>' +
            '<td><strong>' + esc(pickBi(sub.name_en, sub.name_gu)) + '</strong> <span class="badge ' + (sub.part === 'A' ? 'badge-navy' : 'badge-warn') + '" style="font-size:10px;margin-left:4px;">' + sub.part + '</span></td>' +
            '<td><select class="select-control map-teacher-sel" data-sub-id="' + esc(sub.id) + '" style="height:36px;font-size:13px;"' + (isMapped ? '' : ' disabled') + '>' + tOpts + '</select></td>' +
            '<td style="font-size:12px;">' +
              (isMapped && r1
                ? '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                    '<span class="badge badge-navy" style="font-size:11px;">T1: ' + r1.written_max + (r1.mode === 'sections' ? ' (A–E)' : '') + '</span>' +
                    '<span class="badge badge-teal" style="font-size:11px;">T2: ' + r2.written_max + (r2.mode === 'sections' ? ' (A–E)' : '') + '</span>' +
                    '<span class="badge badge-success" style="font-size:11px;">Ann: ' + rA.written_max + '+' + rA.internal_max + (rA.mode === 'sections' ? ' (A–E)' : '') + '</span>' +
                  '</div>'
                : '<span style="color:var(--text-faint);">—</span>') +
            '</td>' +
            '<td class="text-right">' +
              (isMapped
                ? '<button type="button" class="btn btn-primary btn-sm" data-edit-rules="' + esc(mapRow.id) + '">⚙️ ' + (isGu ? 'ગુણ અને વિભાગ A–E' : 'Marks & Sec A–E') + '</button>'
                : '<span style="font-size:11.5px;color:var(--text-faint);">' + (isGu ? 'પ્રથમ લાગુ કરો' : 'Enable first') + '</span>') +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';
    }

    return (
      '<div class="stack-lg">' +
        // Card 1: Add / Edit Subject Master
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📚</span><span id="sub-form-heading">' + (isGu ? 'નવો વિષય ઉમેરો (ભાગ-અ / ભાગ-બ)' : 'Add Subject (Part A / Part B)') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-preset-gseb-subs-top" class="chip-preset">⚡ ' + (isGu ? '+ GSEB વિષયો' : '+ GSEB Subjects') + '</button>' +
              '<button type="button" id="btn-cancel-sub-edit" class="btn btn-outline btn-sm hidden">' + (isGu ? 'રદ કરો' : 'Cancel Edit') + '</button>' +
            '</div>' +
          '</div>' +
          '<form id="form-add-subject" class="card-pad stack-md">' +
            '<input type="hidden" id="sub-edit-id" value="" />' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વિષયનું નામ (ગુજરાતી) *' : 'Subject Name (GU)') + '</label><input type="text" id="sub-name-gu" class="input-control" placeholder="દા.ત. ગણિત" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વિષયનું નામ (અંગ્રેજી) *' : 'Subject Name (EN) *') + '</label><input type="text" id="sub-name-en" class="input-control" placeholder="e.g. Maths" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વિભાગ (Part A / B)' : 'Category (Part A / B)') + '</label>' +
                '<select id="sub-part" class="select-control"><option value="A">' + (isGu ? 'ભાગ-અ (મુખ્ય — કુલ અને % માં ગણાય)' : 'Part A — Main Scholastic') + '</option><option value="B">' + (isGu ? 'ભાગ-બ (સહ-અભ્યાસિક — માત્ર ગ્રેડ)' : 'Part B — Graded Co-Curricular') + '</option></select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'ટાઇમટેબલ અગ્રતા (પ્રથમ 4 તાસ)' : 'Timetable Priority (First 4 Periods)') + '</label>' +
                '<select id="sub-prio" class="select-control"><option value="0">' + (isGu ? 'સામાન્ય (તાસ 5–8)' : 'Normal (No Priority)') + '</option><option value="1">Priority 1 (1st)</option><option value="2">Priority 2 (2nd)</option><option value="3">Priority 3 (3rd)</option><option value="4">Priority 4 (4th)</option></select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'સાપ્તાહિક તાસ મર્યાદા' : 'Weekly Period Limit') + '</label><input type="number" id="sub-wk-limit" min="1" max="44" class="input-control text-center" value="6" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'તાસ સ્થાન નિયમ' : 'Period Slot Rule') + '</label>' +
                '<select id="sub-slot-rule" class="select-control"><option value="normal">' + (isGu ? 'સામાન્ય' : 'Normal') + '</option><option value="last_two">' + (isGu ? 'છેલ્લા 2 તાસ (તાસ 7–8: ચિત્ર/કમ્પ્યુટર)' : 'Last 2 Periods (P7–P8)') + '</option><option value="strict_last">' + (isGu ? 'માત્ર 8મો તાસ (PT / વ્યાયામ)' : 'Strict 8th Period (PT)') + '</option></select></div>' +
            '</div>' +
            '<div style="display:flex;justify-content:flex-end;">' +
              '<button type="submit" id="btn-save-sub" class="btn btn-teal">💾 ' + (isGu ? 'વિષય સેવ કરો' : 'Save Subject') + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +

        // Card 2: Subject List
        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>📖</span><span>' + (isGu ? 'વિષય માસ્ટર યાદી' : 'Subjects Master List') + ' (' + subjects.length + ')</span></h3></div></div>' +
          '<div class="card-pad">' + subTableHtml + '</div>' +
        '</div>' +

        // Card 3: Class x Subject x Exam Inline Mapping & Section A-E Rules
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🧩</span><span>' + (isGu ? 'ધોરણ × વિષય શિક્ષક મેપિંગ અને પરીક્ષાવાર વિભાગ A–E નિયમો' : 'Class × Subject Teacher Mapping & Per-Exam Section A–E Rules') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'અહીં દરેક ધોરણના દરેક વિષય માટે પ્રથમ સત્ર, દ્વિતીય સત્ર અને વાર્ષિકના અલગ-અલગ કુલ ગુણ અને વિભાગ A–E ગોઠવો.' : 'Configure differing subject totals, pass marks, and Section A–E splits per Class × Subject × Exam.') + '</p></div>' +
          '</div>' +
          '<div class="card-pad">' + matrixHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- INLINE MODAL: CLASS x SUBJECT x EXAM SECTION A-E RULES ---------- */
  function openExamRulesModal(mapId, st, isGu, rootContainer) {
    const { esc, pickBi } = global.SS_I18N;
    const mapping = (st.class_subject_map || []).find(function (m) { return m.id === mapId; });
    if (!mapping) return;
    const cls = (st.classes || []).find(function (c) { return c.id === mapping.class_id; });
    const sub = (st.subjects || []).find(function (s) { return s.id === mapping.subject_id; });
    if (!cls || !sub) return;

    const draft = {
      term1:  resolveExamRule(cls, sub, mapping, 'term1'),
      term2:  resolveExamRule(cls, sub, mapping, 'term2'),
      annual: resolveExamRule(cls, sub, mapping, 'annual')
    };
    let currentExamTab = 'term1';

    function renderModalBody() {
      const rule = draft[currentExamTab];
      const isAnnual = currentExamTab === 'annual';
      const secSum = SEC_KEYS.reduce(function (sum, k) {
        return sum + (rule.sections[k] && rule.sections[k].enabled ? Number(rule.sections[k].max || 0) : 0);
      }, 0);
      const sumMismatch = rule.mode === 'sections' && Math.abs(secSum - Number(rule.written_max)) > 0.01;

      const html =
        '<div class="stack-md">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:9px 12px;border-radius:10px;background:var(--navy-50);">' +
            '<strong style="color:var(--navy-800);">' + esc(classLabel(cls, isGu)) + ' &bull; ' + esc(pickBi(sub.name_en, sub.name_gu)) + '</strong>' +
            '<span class="badge ' + (sub.part === 'A' ? 'badge-navy' : 'badge-warn') + '">Part ' + sub.part + '</span>' +
          '</div>' +

          // 3 Exam Tabs (First Term / Second Term / Annual)
          '<div class="auth-mode-tabs" style="grid-template-columns:repeat(3,1fr);">' +
            '<button type="button" class="auth-mode-btn ' + (currentExamTab === 'term1' ? 'active' : '') + '" data-rule-exam="term1" style="min-height:38px;font-size:13px;">' + (isGu ? 'પ્રથમ સત્ર' : 'First Term') + '</button>' +
            '<button type="button" class="auth-mode-btn ' + (currentExamTab === 'term2' ? 'active' : '') + '" data-rule-exam="term2" style="min-height:38px;font-size:13px;">' + (isGu ? 'દ્વિતીય સત્ર' : 'Second Term') + '</button>' +
            '<button type="button" class="auth-mode-btn ' + (currentExamTab === 'annual' ? 'active' : '') + '" data-rule-exam="annual" style="min-height:38px;font-size:13px;">' + (isGu ? 'વાર્ષિક' : 'Annual') + '</button>' +
          '</div>' +

          // Mode Toggle: Section A-E vs Direct Total
          '<div class="form-grid-3">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'ગુણ એન્ટ્રી પદ્ધતિ' : 'Entry Mode') + '</label>' +
              '<select id="rule-mode" class="select-control" style="height:40px;font-size:13px;">' +
                '<option value="sections"' + (rule.mode === 'sections' ? ' selected' : '') + '>' + (isGu ? 'વિભાગવાર (Section A–E)' : 'Section-First (A–E)') + '</option>' +
                '<option value="direct"' + (rule.mode === 'direct' ? ' selected' : '') + '>' + (isGu ? 'સીધા કુલ ગુણ (Direct)' : 'Direct Total Fallback') + '</option>' +
              '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'લેખિત કુલ ગુણ' : 'Written Max') + '</label><input type="number" id="rule-wmax" min="1" class="input-control text-center" style="height:40px;" value="' + rule.written_max + '" /></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'પાસિંગ ગુણ' : 'Pass Marks') + '</label><input type="number" id="rule-pass" min="0" class="input-control text-center" style="height:40px;" value="' + rule.pass_marks + '" /></div>' +
          '</div>' +

          (isAnnual ? '<div class="field-group" style="max-width:200px;"><label class="field-label">' + (isGu ? 'વાર્ષિક આંતરિક ગુણ (Internal)' : 'Annual Internal Max') + '</label><input type="number" id="rule-imax" min="0" class="input-control text-center" style="height:40px;" value="' + rule.internal_max + '" /></div>' : '') +

          (rule.mode === 'sections'
            ? '<div class="sub-box stack-sm">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;">' +
                  '<span class="sub-box-title" style="margin:0;">' + (isGu ? 'વિભાગ A–E કૌશલ્ય ટૅગ અને મહત્તમ ગુણ' : 'Section A–E Skill Tags & Max Marks') + '</span>' +
                  '<span id="rule-sec-sum" class="badge ' + (sumMismatch ? 'badge-danger' : 'badge-success') + '">' + (isGu ? 'સરવાળો: ' : 'Sum: ') + secSum + ' / ' + rule.written_max + '</span>' +
                '</div>' +
                SEC_KEYS.map(function (k) {
                  const sec = rule.sections[k] || { enabled: false, tag: 'Section ' + k, max: 0 };
                  return '<div style="display:grid;grid-template-columns:76px 1fr 78px;gap:8px;align-items:center;">' +
                    '<label style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;cursor:pointer;"><input type="checkbox" class="r-sec-en" data-k="' + k + '"' + (sec.enabled ? ' checked' : '') + ' /> Sec ' + k + '</label>' +
                    '<input type="text" class="input-control r-sec-tag" data-k="' + k + '" style="height:36px;font-size:13px;" value="' + esc(sec.tag) + '" />' +
                    '<input type="number" class="input-control text-center r-sec-max" data-k="' + k + '" min="0" step="0.5" style="height:36px;font-size:13px;" value="' + sec.max + '" />' +
                  '</div>';
                }).join('') +
              '</div>'
            : '<div style="font-size:12.5px;color:var(--text-muted);padding:10px;background:var(--bg-subtle);border-radius:10px;">' + (isGu ? 'સીધા કુલ ગુણ મોડમાં વિભાગ A–E વિના સીધા મેળવેલ ગુણ દાખલ થશે (ભાગ-બ કે અવિભાજિત વિષયો માટે ઉત્તમ).' : 'Direct Total mode skips Section A–E and lets teachers enter obtained marks directly.') + '</div>') +

          '<div class="btn-row" style="justify-content:space-between;padding-top:4px;">' +
            '<button type="button" id="btn-copy-t1-t2" class="chip-preset">📋 ' + (isGu ? 'પ્રથમ સત્ર → દ્વિતીય સત્ર કોપી' : 'Copy T1 → T2') + '</button>' +
            '<button type="button" id="btn-apply-all-classes" class="chip-preset">🔁 ' + (isGu ? 'આ વિષયના નિયમો બધા ધોરણમાં લાગુ કરો' : 'Apply to All Classes for Subject') + '</button>' +
          '</div>' +
        '</div>';

      const footer =
        '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
        '<button type="button" id="btn-save-exam-rules" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'નિયમો સેવ કરો' : 'Save Rules') + '</button>';

      global.SS_UI.openModal(isGu ? 'પરીક્ષાવાર ગુણ અને વિભાગ A–E નિયમો' : 'Per-Exam Marks & Section A–E Rules', html, footer);

      function syncDraftFromModal() {
        const cur = draft[currentExamTab];
        const mEl = document.getElementById('rule-mode');
        const wEl = document.getElementById('rule-wmax');
        const pEl = document.getElementById('rule-pass');
        const iEl = document.getElementById('rule-imax');
        if (mEl) cur.mode = mEl.value;
        if (wEl) cur.written_max = Math.max(1, Number(wEl.value || 50));
        if (pEl) cur.pass_marks = Math.max(0, Number(pEl.value || 0));
        if (iEl) cur.internal_max = Math.max(0, Number(iEl.value || 0));
        document.querySelectorAll('.r-sec-en').forEach(function (chk) {
          const k = chk.getAttribute('data-k');
          cur.sections[k] = {
            enabled: chk.checked,
            tag: document.querySelector('.r-sec-tag[data-k="' + k + '"]').value.trim() || ('Section ' + k),
            max: Number(document.querySelector('.r-sec-max[data-k="' + k + '"]').value || 0)
          };
        });
      }

      function updateLiveSumBadge() {
        const cur = draft[currentExamTab];
        const sumEl = document.getElementById('rule-sec-sum');
        if (!sumEl) return;
        const sum = SEC_KEYS.reduce(function (acc, k) {
          return acc + (cur.sections[k] && cur.sections[k].enabled ? Number(cur.sections[k].max || 0) : 0);
        }, 0);
        const bad = Math.abs(sum - cur.written_max) > 0.01;
        sumEl.className = 'badge ' + (bad ? 'badge-danger' : 'badge-success');
        sumEl.textContent = (isGu ? 'સરવાળો: ' : 'Sum: ') + sum + ' / ' + cur.written_max;
      }

      document.querySelectorAll('[data-rule-exam]').forEach(function (b) {
        b.addEventListener('click', function () {
          syncDraftFromModal();
          currentExamTab = b.getAttribute('data-rule-exam');
          renderModalBody();
        });
      });

      const modeSel = document.getElementById('rule-mode');
      if (modeSel) {
        modeSel.addEventListener('change', function () {
          syncDraftFromModal();
          renderModalBody();
        });
      }

      ['rule-wmax', 'rule-pass', 'rule-imax'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', function () { syncDraftFromModal(); updateLiveSumBadge(); });
      });
      document.querySelectorAll('.r-sec-en, .r-sec-max').forEach(function (el) {
        el.addEventListener('input', function () { syncDraftFromModal(); updateLiveSumBadge(); });
        el.addEventListener('change', function () { syncDraftFromModal(); updateLiveSumBadge(); });
      });

      const copyBtn = document.getElementById('btn-copy-t1-t2');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          syncDraftFromModal();
          draft.term2 = JSON.parse(JSON.stringify(draft.term1));
          global.SS_UI.showToast(isGu ? 'પ્રથમ સત્રના નિયમો દ્વિતીય સત્રમાં કોપી થયા!' : 'Copied Term 1 rules to Term 2!', 'info');
          if (currentExamTab === 'term2') renderModalBody();
        });
      }

      const applyAllBtn = document.getElementById('btn-apply-all-classes');
      if (applyAllBtn) {
        applyAllBtn.addEventListener('click', function () {
          syncDraftFromModal();
          const allMaps = (global.SS_STORE.getState().class_subject_map || []).filter(function (m) { return m.subject_id === sub.id; });
          allMaps.forEach(function (m) {
            global.SS_STORE.upsertRow('class_subject_map', Object.assign({}, m, { exam_rules: JSON.parse(JSON.stringify(draft)) }));
          });
          global.SS_UI.closeModal();
          global.SS_UI.showToast(isGu ? allMaps.length + ' ધોરણમાં નિયમો લાગુ થયા!' : 'Applied rules to ' + allMaps.length + ' class(es)!', 'success');
          render(rootContainer);
        });
      }

      const saveBtn = document.getElementById('btn-save-exam-rules');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          syncDraftFromModal();
          // Validate section sums for exams in 'sections' mode
          const exams = ['term1', 'term2', 'annual'];
          for (let i = 0; i < exams.length; i++) {
            const ek = exams[i];
            const r = draft[ek];
            if (r.mode === 'sections') {
              const s = SEC_KEYS.reduce(function (a, k) { return a + (r.sections[k] && r.sections[k].enabled ? Number(r.sections[k].max || 0) : 0); }, 0);
              if (Math.abs(s - r.written_max) > 0.01) {
                currentExamTab = ek;
                renderModalBody();
                global.SS_UI.showToast(isGu ? 'વિભાગ A–E નો સરવાળો (' + s + ') લેખિત કુલ ગુણ (' + r.written_max + ') જેટલો હોવો જોઈએ.' : 'Section A–E sum (' + s + ') must match Written Max (' + r.written_max + ').', 'error');
                return;
              }
            }
          }
          global.SS_STORE.upsertRow('class_subject_map', Object.assign({}, mapping, { exam_rules: draft }));
          global.SS_UI.closeModal();
          global.SS_UI.showToast(isGu ? 'પરીક્ષાવાર નિયમો સેવ થયા!' : 'Per-exam rules saved!', 'success');
          render(rootContainer);
        });
      }
    }

    renderModalBody();
  }

  /* ========================================================================
     SUB-TAB 4: INTEGRATED PRIORITY 1-4 TIME TABLE GENERATOR
     ======================================================================== */
  function renderTimetableTab(st, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const classes = st.classes || [];
    const staff = (st.staff || []).filter(function (t) { return !isNonTeachingStaff(t); });
    const ttRec = getOrInitTimetableRecord(st);
    const grid = ttRec.grid_data || {};
    const ctx = global.SS_TIMETABLE.buildContext(st);
    const val = global.SS_TIMETABLE.validateGrid(grid, st);
    const mfT = global.SS_TIMETABLE.computeTimeline(ttRec.timing_config, 'monFri');
    const satT = global.SS_TIMETABLE.computeTimeline(ttRec.timing_config, 'saturday');

    const teacherOpts = '<option value="">' + (isGu ? 'બધા શિક્ષકો' : 'All Teachers') + '</option>' +
      staff.map(function (tr) {
        return '<option value="' + esc(tr.id) + '"' + (tr.id === ttHighlightTeacherId ? ' selected' : '') + '>' + esc(pickBi(tr.name_en, tr.name_gu)) + '</option>';
      }).join('');

    const classFilterOpts = '<option value="all">' + (isGu ? 'બધા ધોરણો' : 'All Classes') + '</option>' +
      classes.map(function (c) {
        return '<option value="' + esc(c.id) + '"' + (c.id === ttViewClassId ? ' selected' : '') + '>' + esc(classLabel(c, isGu)) + '</option>';
      }).join('');

    // Bell Timings Collapsible Panel
    const timingPanelHtml = ttShowTimings ? renderTimingEditorHtml(ttRec.timing_config, mfT, satT, isGu, esc) : '';

    // Validation Status Bar
    const conflictBanner = classes.length
      ? (val.violations.length === 0
          ? '<div class="tt-banner tt-banner-ok">✅ ' + (isGu ? '0 ક્લેશ — તમામ પ્રાથમિકતા 1–4, વર્ગ શિક્ષક તાસ-1 અને સાપ્તાહિક મર્યાદા નિયમો સંતુષ્ટ છે!' : '0 Conflicts — All Priority 1–4, Class Teacher P1 & workload rules satisfied!') + '</div>'
          : '<div class="tt-banner tt-banner-err"><div>⚠️ ' + val.violations.length + ' ' + (isGu ? 'નિયમ તફાવત મળ્યા:' : 'rule conflict(s) detected:') + ' ' + esc(val.violations[0].msg) + '</div>' +
              '<button type="button" id="btn-tt-autofix" class="btn btn-danger-soft btn-sm">🔧 ' + (isGu ? 'ઓટો-ફિક્સ કરો' : 'Auto-Fix') + '</button></div>')
      : '';

    const visibleClasses = ttViewClassId === 'all' ? classes : classes.filter(function (c) { return c.id === ttViewClassId; });

    const gridsHtml = visibleClasses.length
      ? visibleClasses.map(function (cls) { return buildInteractiveClassGrid(cls, grid, ctx, val, mfT, satT, isGu, esc); }).join('')
      : '<div class="empty-inline-box"><div style="font-size:28px;">📅</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'ટાઇમટેબલ બનાવવા પહેલા ધોરણ અને વિષય મેપ કરો' : 'Add Classes & Map Subjects to generate Time Table') + '</div></div>';

    return (
      '<div class="stack-lg">' +
        // Top Action Toolbar (with Lock Timetable + Auto-Proxy Switcher)
        '<div class="card">' +
          '<div class="card-pad" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">' +
            '<div class="btn-row">' +
              '<button type="button" class="filter-chip ' + (ttSubMode === 'grid' ? 'active' : '') + '" data-tt-submode="grid">📅 ' + (isGu ? 'મુખ્ય સમયપત્રક' : 'Master Grid') + '</button>' +
              '<button type="button" class="filter-chip ' + (ttSubMode === 'proxy' ? 'active' : '') + '" data-tt-submode="proxy">🔄 ' + (isGu ? 'ઓટો-પ્રોક્સી વ્યવસ્થા' : 'Auto-Proxy') + '</button>' +
              '<button type="button" id="btn-tt-lock-toggle" class="btn ' + (ttRec.is_locked ? 'btn-teal' : 'btn-outline') + ' btn-sm">' + (ttRec.is_locked ? ('🔒 ' + (isGu ? 'ફાઇનલ લોક છે (Unlock)' : 'Locked (Unlock)')) : ('🔓 ' + (isGu ? 'ટાઇમટેબલ લોક કરો' : 'Lock Final'))) + '</button>' +
            '</div>' +
            (ttSubMode === 'grid'
              ? ('<div class="btn-row">' +
                  '<button type="button" id="btn-tt-autogen" class="btn btn-primary btn-sm"' + (ttRec.is_locked ? ' disabled' : '') + '>⚡ ' + (isGu ? 'ઓટો-જનરેટ' : 'Auto-Generate') + '</button>' +
                  '<button type="button" id="btn-tt-toggle-timings" class="btn btn-outline btn-sm">⏰ ' + (isGu ? 'બેલ ટાઇમિંગ' : 'Bell Timings') + '</button>' +
                  '<button type="button" id="btn-tt-workload-pdf" class="btn btn-soft btn-sm">📊 ' + (isGu ? 'શિક્ષક તાસ પત્રક PDF' : 'Workload PDF') + '</button>' +
                  '<select id="tt-class-view-sel" class="select-control" style="height:36px;width:auto;font-size:12.5px;">' + classFilterOpts + '</select>' +
                  '<select id="tt-hl-teacher-sel" class="select-control" style="height:36px;width:auto;font-size:12.5px;">' + teacherOpts + '</select>' +
                '</div>')
              : '') +
          '</div>' +
        '</div>' +
        (ttSubMode === 'proxy'
          ? renderAutoProxyHtml(st, ttRec, isGu, esc)
          : (timingPanelHtml + conflictBanner + gridsHtml)) +
      '</div>'
    );
  }

  function renderTimingEditorHtml(tc, mfT, satT, isGu, esc) {
    const def = global.SS_TIMETABLE.createDefaultTimingConfig();
    const mf = (tc && tc.monFri) || def.monFri;
    const sat = (tc && tc.saturday) || def.saturday;
    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>⏰</span><span>' + (isGu ? 'શાળા બેલ ટાઇમિંગ અને રિસેસ ગોઠવણી' : 'School Bell Timings & Multiple Recesses') + '</span></h3></div>' +
          '<button type="button" id="btn-save-timings" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'ટાઇમિંગ સેવ કરો' : 'Save Timings') + '</button>' +
        '</div>' +
        '<div class="card-pad form-grid-2">' +
          '<div class="sub-box stack-sm">' +
            '<div class="sub-box-title">' + (isGu ? 'સોમવાર – શુક્રવાર (8 તાસ)' : 'Monday – Friday (8 Periods)') + '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રાર્થના શરૂ સમય' : 'Prayer Start') + '</label><input type="time" id="tt-mf-start" class="input-control" style="height:38px;" value="' + esc(mf.startTime) + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રાર્થના (મિનિટ)' : 'Prayer (mins)') + '</label><input type="number" id="tt-mf-pray" class="input-control text-center" style="height:38px;" value="' + mf.prayerDuration + '" /></div>' +
            '</div>' +
            '<div class="form-grid-4">' +
              mfT.periods.map(function (p, i) {
                return '<div class="field-group"><label class="field-label" style="font-size:11px;">P' + (i + 1) + ' (' + p.range + ')</label><input type="number" class="input-control text-center tt-mf-pdur" data-idx="' + i + '" style="height:34px;font-size:12.5px;" value="' + p.duration + '" /></div>';
              }).join('') +
            '</div>' +
          '</div>' +

          '<div class="sub-box stack-sm">' +
            '<div class="sub-box-title">' + (isGu ? 'શનિવાર (M.D. + 4 તાસ)' : 'Saturday (M.D. + 4 Periods)') + '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શનિવાર શરૂ સમય' : 'Saturday Start') + '</label><input type="time" id="tt-sat-start" class="input-control" style="height:38px;" value="' + esc(sat.startTime) + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રાર્થના (મિનિટ)' : 'Prayer (mins)') + '</label><input type="number" id="tt-sat-pray" class="input-control text-center" style="height:38px;" value="' + sat.prayerDuration + '" /></div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              satT.periods.map(function (p, i) {
                return '<div class="field-group"><label class="field-label" style="font-size:11px;">' + (i === 0 ? 'M.D.' : ('P' + i)) + ' (' + p.range + ')</label><input type="number" class="input-control text-center tt-sat-pdur" data-idx="' + i + '" style="height:34px;font-size:12.5px;" value="' + p.duration + '" /></div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildInteractiveClassGrid(cls, grid, ctx, val, mfT, satT, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const ct = ctx.staffById[cls.class_teacher_id];
    const dayDays = global.SS_TIMETABLE.DAYS_CONFIG.slice(0, 5);

    let mfRows = '<tr class="tt-prayer-row"><td><strong>' + (isGu ? 'પ્રાર્થના' : 'Prayer') + '</strong><div class="tt-time">' + mfT.prayer.range + '</div></td><td colspan="5">🙏 ' + (isGu ? 'સવારની પ્રાર્થના સભા' : 'Morning Prayer & Assembly') + ' (' + mfT.prayer.range + ')</td></tr>';

    for (let p = 1; p <= 8; p++) {
      const pIdx = p - 1;
      const pt = mfT.periods[pIdx];
      const cells = dayDays.map(function (d) {
        const sl = (grid[cls.id] && grid[cls.id][d.key] && grid[cls.id][d.key][pIdx]) || { subject_id: '', teacher_id: '' };
        const sub = ctx.subById[sl.subject_id];
        const tr = ctx.staffById[sl.teacher_id];
        const errs = val.cellErrors[cls.id + '|' + d.key + '|' + pIdx] || [];
        const dim = ttHighlightTeacherId && sl.teacher_id !== ttHighlightTeacherId;
        const bg = errs.length ? '#FEF2F2' : global.SS_TIMETABLE.getSubjectBg(sl.subject_id);
        return '<td class="tt-slot-cell ' + (errs.length ? 'tt-conflict' : '') + (dim ? ' tt-dim' : '') + '" style="background:' + bg + ';" data-tt-edit="' + esc(cls.id) + '|' + d.key + '|' + pIdx + '">' +
          '<div class="tt-sub-name">' + esc(sub ? pickBi(sub.name_en, sub.name_gu) : '—') + (pIdx === 0 ? ' <span class="tt-ct-tag">CT</span>' : '') + '</div>' +
          '<div class="tt-tr-name">' + esc(tr ? pickBi(tr.name_en, tr.name_gu) : '') + '</div>' +
        '</td>';
      }).join('');

      mfRows += '<tr><td class="tt-time-col"><strong>' + (isGu ? 'તાસ ' : 'P') + p + '</strong><div class="tt-time">' + pt.range + '</div></td>' + cells + '</tr>';

      (mfT.recessesByAfter[p] || []).forEach(function (r) {
        mfRows += '<tr class="tt-recess-row"><td><strong>' + esc(r.name) + '</strong><div class="tt-time">' + r.range + '</div></td><td colspan="5">🍱 ' + esc(r.name) + ' (' + r.range + ')</td></tr>';
      });
    }

    let satRows = '<tr class="tt-prayer-row"><td><strong>' + (isGu ? 'પ્રાર્થના' : 'Prayer') + '</strong><div class="tt-time">' + satT.prayer.range + '</div></td><td>🙏 ' + satT.prayer.range + '</td></tr>';
    for (let s = 1; s <= 5; s++) {
      const pIdx = s - 1;
      const stP = satT.periods[pIdx];
      if (pIdx === 0) {
        satRows += '<tr><td class="tt-time-col"><strong>M.D.</strong><div class="tt-time">' + stP.range + '</div></td><td style="background:#E0E7FF;font-weight:700;color:#1E3A5F;">M.D. (Mass Drill)</td></tr>';
      } else {
        const sl = (grid[cls.id] && grid[cls.id].Saturday && grid[cls.id].Saturday[pIdx]) || { subject_id: '', teacher_id: '' };
        const sub = ctx.subById[sl.subject_id];
        const tr = ctx.staffById[sl.teacher_id];
        const errs = val.cellErrors[cls.id + '|Saturday|' + pIdx] || [];
        const dim = ttHighlightTeacherId && sl.teacher_id !== ttHighlightTeacherId;
        const bg = errs.length ? '#FEF2F2' : global.SS_TIMETABLE.getSubjectBg(sl.subject_id);
        satRows += '<tr><td class="tt-time-col"><strong>' + (isGu ? 'તાસ ' : 'P') + pIdx + '</strong><div class="tt-time">' + stP.range + '</div></td>' +
          '<td class="tt-slot-cell ' + (errs.length ? 'tt-conflict' : '') + (dim ? ' tt-dim' : '') + '" style="background:' + bg + ';" data-tt-edit="' + esc(cls.id) + '|Saturday|' + pIdx + '">' +
            '<div class="tt-sub-name">' + esc(sub ? pickBi(sub.name_en, sub.name_gu) : '—') + (pIdx === 1 ? ' <span class="tt-ct-tag">CT</span>' : '') + '</div>' +
            '<div class="tt-tr-name">' + esc(tr ? pickBi(tr.name_en, tr.name_gu) : '') + '</div>' +
          '</td></tr>';
      }
      (satT.recessesByAfter[s] || []).forEach(function (r) {
        satRows += '<tr class="tt-recess-row"><td><strong>' + esc(r.name) + '</strong><div class="tt-time">' + r.range + '</div></td><td>🍱 ' + esc(r.name) + '</td></tr>';
      });
    }

    return (
      '<div class="card">' +
        '<div class="tt-class-bar">' +
          '<span><strong>' + esc(classLabel(cls, isGu)) + '</strong> — ' + (isGu ? 'સાપ્તાહિક સમયપત્રક' : 'Weekly Time Table') + '</span>' +
          '<span style="font-size:12px;color:#CCFBF1;">' + (isGu ? 'વર્ગ શિક્ષક: ' : 'Class Teacher: ') + '<strong>' + esc(ct ? pickBi(ct.name_en, ct.name_gu) : '—') + '</strong></span>' +
        '</div>' +
        '<div class="tt-connected-wrap">' +
          '<div class="tt-mf-pane"><table class="tt-grid"><thead><tr><th style="width:15%;">' + (isGu ? 'તાસ / સમય' : 'Period') + '</th>' +
            dayDays.map(function (d) { return '<th style="width:17%;">' + (isGu ? d.gu : d.en) + '</th>'; }).join('') +
          '</tr></thead><tbody>' + mfRows + '</tbody></table></div>' +
          '<div class="tt-sat-pane"><table class="tt-grid"><thead><tr><th style="width:44%;">' + (isGu ? 'શનિ / સમય' : 'Sat Time') + '</th><th style="width:56%;">' + (isGu ? 'શનિવાર' : 'Saturday') + '</th></tr></thead><tbody>' + satRows + '</tbody></table></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- v2.1 HELPERS: CL BALANCE, LEAVES, TRAININGS & AUTO-PROXY ---------- */
  function computeClUsed(st, staffId) {
    if (global.SS_LEAVE_LEDGER) return global.SS_LEAVE_LEDGER.getClSummary(st, staffId).used;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    let total = 0;
    (st.staff_leaves || []).forEach(function (lv) {
      if (lv.staff_id === staffId && lv.leave_type === 'CL' && lv.status !== 'REJECTED' && lv.academic_year === ay) {
        total += Number(lv.days_count || 0);
      }
    });
    return Math.round(total * 10) / 10;
  }

  function computeCompOffStats(st, staffId) {
    if (global.SS_LEAVE_LEDGER) return global.SS_LEAVE_LEDGER.getCompOffSummary(st, staffId);
    const ay = (st.school && st.school.academic_year) || '2026-27';
    let earned = 0;
    let used = 0;
    (st.staff_comp_offs || []).forEach(function (c) {
      if (c.staff_id === staffId && c.academic_year === ay) {
        earned += Number(c.days_earned || 0);
      }
    });
    (st.staff_leaves || []).forEach(function (lv) {
      if (lv.staff_id === staffId && lv.leave_type === 'CO' && lv.status !== 'REJECTED' && lv.academic_year === ay) {
        used += Number(lv.days_count || 0);
      }
    });
    earned = Math.round(earned * 10) / 10;
    used = Math.round(used * 10) / 10;
    const balance = Math.round((earned - used) * 10) / 10;
    return { earned: earned, used: used, balance: balance };
  }

  function calcWorkingDaysBetween(fromIso, toIso, isHalf) {
    if (isHalf) return 0.5;
    if (!fromIso || !toIso) return 1;
    const p1 = fromIso.split('-').map(Number);
    const p2 = toIso.split('-').map(Number);
    const d1 = new Date(Date.UTC(p1[0], p1[1] - 1, p1[2]));
    const d2 = new Date(Date.UTC(p2[0], p2[1] - 1, p2[2]));
    if (d2 < d1) return 1;
    let cnt = 0;
    const cur = new Date(d1.getTime());
    while (cur <= d2 && cnt < 60) {
      if (cur.getUTCDay() !== 0) cnt++; // skip Sundays
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return Math.max(1, cnt);
  }

  function syncLeaveToStaffMuster(st, lv) {
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const p1 = String(lv.from_date).slice(0, 10).split('-').map(Number);
    const p2 = String(lv.to_date).slice(0, 10).split('-').map(Number);
    const d1 = new Date(Date.UTC(p1[0], p1[1] - 1, p1[2]));
    const d2 = new Date(Date.UTC(p2[0], p2[1] - 1, p2[2]));
    const code = lv.is_half_day ? 'HD' : (['CL', 'CO', 'ML', 'EL', 'OD'].includes(lv.leave_type) ? lv.leave_type : 'CL');
    const cur = new Date(d1.getTime());
    let syncedDays = 0;
    while (cur <= d2 && syncedDays < 31) {
      if (cur.getUTCDay() !== 0) {
        const iso = cur.getUTCFullYear() + '-' + String(cur.getUTCMonth() + 1).padStart(2, '0') + '-' + String(cur.getUTCDate()).padStart(2, '0');
        const ex = (st.att_staff_daily || []).find(function (r) { return String(r.att_date || '').slice(0, 10) === iso; });
        const nextRecs = Object.assign({}, (ex && ex.records) || {});
        nextRecs[lv.staff_id] = { status: code, note: lv.reason || lv.leave_type };
        global.SS_STORE.upsertRow('att_staff_daily', {
          id: ex ? ex.id : undefined,
          academic_year: ay,
          att_date: iso,
          records: nextRecs
        });
        syncedDays++;
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return syncedDays;
  }

  /* ---------- SUB-TAB 5: STAFF LEAVE APPLICATION, CL & વળતર રજા (COMP-OFF) ---------- */
  function renderLeavesTab(st, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const staffMap = {};
    (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });

    const switcherBar =
      '<div class="card"><div class="card-pad" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
        '<div class="btn-row">' +
          '<button type="button" class="filter-chip ' + (leaveSubMode === 'applications' ? 'active' : '') + '" data-lv-submode="applications">📝 ' + (isGu ? 'રજા અરજી અને વળતર' : 'Leave Applications & CO') + '</button>' +
          '<button type="button" class="filter-chip ' + (leaveSubMode === 'ledger' ? 'active' : '') + '" data-lv-submode="ledger">📒 ' + (isGu ? 'રજા ખાતું, બેલેન્સ & જમા' : 'Leave Ledger, Opening & Credits') + '</button>' +
        '</div>' +
        (global.SS_LEAVE_LEDGER ? ('<span class="badge badge-teal">' + esc(global.SS_LEAVE_LEDGER.getTimelineBadgeText(st, isGu)) + '</span>') : '') +
      '</div></div>';

    if (leaveSubMode === 'ledger' && global.SS_LEAVE_LEDGER) {
      return '<div class="stack-lg">' + switcherBar + global.SS_LEAVE_LEDGER.renderLedgerHtml(st, isGu, esc, leaveStaffFilter) + '</div>';
    }

    const list = (st.staff_leaves || []).filter(function (lv) {
      return leaveStaffFilter === 'ALL' || lv.staff_id === leaveStaffFilter;
    }).sort(function (a, b) {
      return String(b.from_date || '').localeCompare(String(a.from_date || ''));
    });

    const compList = (st.staff_comp_offs || []).filter(function (c) {
      return leaveStaffFilter === 'ALL' || c.staff_id === leaveStaffFilter;
    }).sort(function (a, b) {
      return String(b.work_date || '').localeCompare(String(a.work_date || ''));
    });

    const clSummaryChips = staff.map(function (t) {
      const clS = global.SS_LEAVE_LEDGER ? global.SS_LEAVE_LEDGER.getClSummary(st, t.id) : { used: computeClUsed(st, t.id), total: Number(t.cl_quota || 12), balance: Math.max(0, Math.round((Number(t.cl_quota || 12) - computeClUsed(st, t.id)) * 10) / 10) };
      const co = computeCompOffStats(st, t.id);
      return '<span class="badge ' + (clS.balance <= 2 ? 'badge-warn' : 'badge-navy') + '">' +
        esc(pickBi(t.name_en, t.name_gu)) + ': CL ' + clS.used + '/' + clS.total +
        ' • ' + (isGu ? 'વળતર: ' : 'CO: ') + co.balance + '/' + co.earned +
      '</span>';
    }).join('');

    const rows = list.map(function (lv) {
      const t = staffMap[lv.staff_id];
      const inc = lv.incharge_staff_id ? staffMap[lv.incharge_staff_id] : null;
      const stCls = lv.status === 'APPROVED' ? 'badge-success' : lv.status === 'REJECTED' ? 'badge-danger' : 'badge-warn';
      const tpBadge = lv.leave_type === 'CO' ? 'badge-teal' : 'badge-navy';
      const tpTxt = lv.leave_type === 'CO' ? (isGu ? 'વળતર (CO)' : 'CO') : lv.leave_type;
      return '<tr>' +
        '<td><strong>' + esc(t ? pickBi(t.name_en, t.name_gu) : '—') + '</strong><div class="field-hint">' + (inc ? ((isGu ? 'ચાર્જ: ' : 'Incharge: ') + esc(pickBi(inc.name_en, inc.name_gu))) : '') + '</div></td>' +
        '<td><span class="badge ' + tpBadge + '">' + esc(tpTxt) + '</span>' + (lv.is_half_day ? ' <span class="badge badge-muted">0.5</span>' : '') + '</td>' +
        '<td><strong>' + esc(lv.from_date) + '</strong> → ' + esc(lv.to_date) + '<div class="field-hint">' + lv.days_count + ' ' + (isGu ? 'દિવસ' : 'Day(s)') + '</div></td>' +
        '<td>' + esc(lv.reason || '—') + '</td>' +
        '<td class="text-center"><span class="badge ' + stCls + '">' + esc(lv.status) + '</span></td>' +
        '<td><div class="btn-row">' +
          '<button type="button" class="btn btn-teal btn-sm" data-lv-pdf="' + esc(lv.id) + '">📄 ' + (isGu ? 'અરજી PDF' : 'App PDF') + '</button>' +
          '<button type="button" class="btn btn-soft btn-sm" data-lv-sync="' + esc(lv.id) + '" title="' + (isGu ? 'સ્ટાફ હાજરી મસ્ટરમાં ઉમેરો' : 'Sync to Staff Muster') + '">🔄</button>' +
          (lv.status !== 'REJECTED' ? '<button type="button" class="btn btn-outline btn-sm" data-lv-proxy="' + esc(lv.id) + '" title="' + (isGu ? 'આ તારીખની અવેજી (Proxy) ગોઠવો' : 'Arrange Proxy for this Date') + '">⚡ ' + (isGu ? 'પ્રોક્સી' : 'Proxy') + '</button>' : '') +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-lv-del="' + esc(lv.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    const compRows = compList.map(function (c) {
      const t = staffMap[c.staff_id];
      const co = computeCompOffStats(st, c.staff_id);
      return '<tr>' +
        '<td><strong>' + esc(c.work_date) + '</strong></td>' +
        '<td><strong>' + esc(t ? pickBi(t.name_en, t.name_gu) : '—') + '</strong><div class="field-hint">' + (isGu ? 'બાકી વળતર: ' : 'Avail CO: ') + '<strong>' + co.balance + '</strong></div></td>' +
        '<td class="text-center"><span class="badge badge-success">+' + c.days_earned + '</span></td>' +
        '<td>' + esc(c.reason || '—') + (c.order_ref ? ('<div class="field-hint">' + (isGu ? 'આદેશ: ' : 'Order: ') + esc(c.order_ref) + '</div>') : '') + (c.remarks ? ('<div class="field-hint">' + esc(c.remarks) + '</div>') : '') + '</td>' +
        '<td><div class="btn-row">' +
          (co.balance > 0 ? '<button type="button" class="btn btn-teal btn-sm" data-co-use="' + esc(c.staff_id) + '">✅ ' + (isGu ? 'વળતર ભોગવો' : 'Use CO') + '</button>' : '') +
          '<button type="button" class="btn btn-outline btn-sm" data-co-edit="' + esc(c.id) + '" title="' + (isGu ? 'સુધારો' : 'Edit') + '">✏️</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-co-del="' + esc(c.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        switcherBar +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📝</span><span>' + (isGu ? 'સ્ટાફ રજા અરજી, CL અને વળતર રજા રજીસ્ટર' : 'Staff Leave Applications, CL & Comp-Off Register') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'ગુજરાત સરકારી નમૂનાની પ્રિન્ટેબલ રજા અરજી PDF, વળતર રજા જમા/વપરાશ અને સ્ટાફ મસ્ટર સિંક.' : 'Printable Gujarat-format Leave PDFs, Compensatory Off (વળતર રજા) earn/use & Staff Muster sync.') + '</p></div>' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-co-add" class="btn btn-teal btn-sm">➕ ' + (isGu ? 'વળતર રજા જમા કરો' : 'Add Comp-Off') + '</button>' +
              '<button type="button" id="btn-lv-add" class="btn btn-primary btn-sm">➕ ' + (isGu ? 'નવી રજા / વળતર અરજી' : 'New Leave / CO') + '</button>' +
              '<button type="button" id="btn-lv-reg-pdf" class="btn btn-soft btn-sm">📄 ' + (isGu ? 'રજા રજીસ્ટર PDF' : 'Register PDF') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            (clSummaryChips ? ('<div class="btn-row">' + clSummaryChips + '</div>') : '') +
            '<div class="btn-row">' +
              '<select id="lv-staff-flt" class="select-control" style="height:36px;width:auto;min-width:190px;font-size:12.5px;">' +
                '<option value="ALL">' + (isGu ? 'બધા સ્ટાફ સભ્યો' : 'All Staff Members') + '</option>' +
                staff.map(function (t) { return '<option value="' + esc(t.id) + '"' + (leaveStaffFilter === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('') +
              '</select>' +
            '</div>' +
            (list.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (isGu ? 'શિક્ષક' : 'Staff') + '</th><th>' + (isGu ? 'પ્રકાર' : 'Type') + '</th><th>' + (isGu ? 'તારીખ / દિવસ' : 'Dates / Days') + '</th><th>' + (isGu ? 'કારણ' : 'Reason') + '</th><th class="text-center">' + (isGu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (isGu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:28px;">📝</div><strong>' + (isGu ? 'હજુ કોઈ રજા અરજી નોંધાયેલ નથી' : 'No leave applications yet') + '</strong></div>') +
          '</div>' +
        '</div>' +

        // Earned Comp-Off (વળતર રજા જમા રજીસ્ટર) Card
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🎁</span><span>' + (isGu ? 'વળતર રજા જમા રજીસ્ટર (Earned Comp-Off Credits)' : 'Compensatory Off (વળતર રજા) Earned Credits') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'રવિવાર, જાહેર રજા કે વેકેશનમાં કરેલ સરકારી ફરજ બદલ જમા થયેલ વળતર રજા — અહીંથી સીધી "વળતર ભોગવો" કરી શકાશે.' : 'Credits earned for official duty on Sundays/Holidays — click Use CO to apply directly.') + '</p></div>' +
            '<button type="button" id="btn-co-add-2" class="btn btn-teal btn-sm">➕ ' + (isGu ? 'વળતર રજા જમા કરો' : 'Earn Comp-Off') + '</button>' +
          '</div>' +
          '<div class="card-pad">' +
            (compList.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (isGu ? 'ફરજ તારીખ' : 'Duty Date') + '</th><th>' + (isGu ? 'શિક્ષક (બાકી વળતર)' : 'Staff (Avail CO)') + '</th><th class="text-center">' + (isGu ? 'જમા દિવસ' : 'Earned') + '</th><th>' + (isGu ? 'રજાના દિવસે કરેલ ફરજ વિગત' : 'Holiday Duty Reason') + '</th><th>' + (isGu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + compRows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:26px;">🎁</div><strong>' + (isGu ? 'હજુ કોઈ વળતર રજા જમા કરેલ નથી' : 'No Compensatory Off credits logged yet') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function openCompOffModal(st, isGu, rootContainer, editId) {
    const { esc, pickBi } = global.SS_I18N;
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    if (!staff.length) { global.SS_UI.showToast(isGu ? 'પહેલા સ્ટાફ સભ્ય ઉમેરો.' : 'Add staff first.', 'error'); return; }
    const ex = editId ? (st.staff_comp_offs || []).find(function (c) { return c.id === editId; }) : null;
    const today = global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10);
    const staffOpts = staff.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (ex && ex.staff_id === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>';
    }).join('');
    const dayPresets = [0.5, 1, 1.5, 2, 3, 5];
    const reasonPresets = isGu
      ? ['રવિવાર ફરજ', 'જાહેર રજા ફરજ', 'બોર્ડ પરીક્ષા ફરજ', 'ચૂંટણી કામગીરી', 'વેકેશન / પ્રવાસ ફરજ', 'અગાઉની બાકી વળતર જમા']
      : ['Sunday Duty', 'Public Holiday Duty', 'Board Exam Duty', 'Election Duty', 'Vacation / Tour Duty', 'Opening Comp-Off Balance'];

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'શિક્ષક / કર્મચારી*' : 'Staff Member*') + '</label><select id="fco-staff" class="select-control">' + staffOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'રજાના દિવસે ફરજ બજાવી તારીખ*' : 'Holiday Duty Date*') + '</label><input type="date" id="fco-date" class="input-control" value="' + esc(ex ? ex.work_date : today) + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group">' +
          '<label class="field-label">' + (isGu ? 'જમા વળતર રજા દિવસ (મેન્યુઅલ દાખલ કરો)*' : 'Comp-Off Days Earned (Manual)*') + '</label>' +
          '<input type="number" id="fco-days" class="input-control fin-num" min="0.5" max="999" step="0.5" value="' + esc(ex ? ex.days_earned : 1) + '" placeholder="દા.ત. 0.5, 1, 3, 7..." />' +
          '<div class="btn-row" style="margin-top:6px;">' +
            dayPresets.map(function (d) {
              return '<button type="button" class="chip-preset fco-day-chip" data-days="' + d + '">+' + d + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'હુકમ / આદેશ નં. (વૈકલ્પિક)' : 'Order Ref (Optional)') + '</label><input type="text" id="fco-order" class="input-control" value="' + esc(ex ? ex.order_ref : '') + '" placeholder="દા.ત., DEO / ચૂંટણી / બોર્ડ આદેશ" /></div>' +
      '</div>' +
      '<div class="field-group">' +
        '<label class="field-label">' + (isGu ? 'ફરજનું કારણ / કામગીરી વિગત*' : 'Reason / Holiday Duty Description*') + '</label>' +
        '<input type="text" id="fco-reason" class="input-control" value="' + esc(ex ? ex.reason : '') + '" placeholder="' + (isGu ? 'દા.ત., રવિવાર બોર્ડ પરીક્ષા ફરજ / ચૂંટણી કામગીરી / તાલીમ' : 'e.g., Sunday Board Exam Duty / Election Duty') + '" />' +
        '<div class="btn-row" style="margin-top:6px;">' +
          reasonPresets.map(function (rp) {
            return '<button type="button" class="chip-preset fco-reason-chip" data-reason="' + esc(rp) + '">' + esc(rp) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (isGu ? 'વિશેષ નોંધ (વૈકલ્પિક)' : 'Remarks (Optional)') + '</label><input type="text" id="fco-remarks" class="input-control" value="' + esc(ex ? ex.remarks : '') + '" /></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fco-save" class="btn btn-teal btn-sm">💾 ' + (ex ? (isGu ? 'વળતર રજા અપડેટ કરો' : 'Update Comp-Off') : (isGu ? 'વળતર રજા જમા કરો' : 'Credit Comp-Off')) + '</button>';
    global.SS_UI.openModal(ex ? (isGu ? '✏️ વળતર રજા નોંધ સુધારો' : '✏️ Edit Comp-Off Credit') : (isGu ? '🎁 વળતર રજા જમા કરો (Earn Comp-Off)' : '🎁 Credit Compensatory Off (વળતર રજા)'), body, foot);

    document.querySelectorAll('.fco-day-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.getElementById('fco-days').value = btn.getAttribute('data-days');
      });
    });
    document.querySelectorAll('.fco-reason-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.getElementById('fco-reason').value = btn.getAttribute('data-reason');
      });
    });

    document.getElementById('fco-save').addEventListener('click', function () {
      const reason = (document.getElementById('fco-reason').value || '').trim();
      const rawDays = Number(document.getElementById('fco-days').value);
      if (!Number.isFinite(rawDays) || rawDays <= 0 || rawDays > 999) {
        global.SS_UI.showToast(isGu ? 'યોગ્ય વળતર રજા દિવસ (0.5 થી 999) દાખલ કરો.' : 'Enter valid Comp-Off days (0.5 to 999).', 'error');
        return;
      }
      if (!reason) { global.SS_UI.showToast(isGu ? 'ફરજનું કારણ દાખલ કરો.' : 'Enter holiday duty reason.', 'error'); return; }
      const cleanDays = Math.round(rawDays * 10) / 10;
      global.SS_STORE.upsertRow('staff_comp_offs', {
        id: ex ? ex.id : undefined,
        academic_year: (ex && ex.academic_year) || (st.school && st.school.academic_year) || '2026-27',
        staff_id: document.getElementById('fco-staff').value,
        work_date: document.getElementById('fco-date').value || today,
        days_earned: cleanDays,
        reason: reason,
        order_ref: (document.getElementById('fco-order').value || '').trim(),
        remarks: (document.getElementById('fco-remarks').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(ex ? (isGu ? 'વળતર રજા નોંધ અપડેટ થઈ!' : 'Comp-Off updated!') : (isGu ? 'વળતર રજા ખાતામાં જમા થઈ!' : 'Comp-Off credited!'), 'success');
      render(rootContainer);
    });
  }

  function openLeaveModal(st, isGu, rootContainer, preStaffId, preLeaveType) {
    const { esc, pickBi } = global.SS_I18N;
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    if (!staff.length) { global.SS_UI.showToast(isGu ? 'પહેલા સ્ટાફ સભ્ય ઉમેરો.' : 'Add staff first.', 'error'); return; }
    const today = global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10);
    const staffOpts = staff.map(function (t) {
      return '<option value="' + esc(t.id) + '"' + (preStaffId && t.id === preStaffId ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>';
    }).join('');
    const initType = preLeaveType || 'CL';

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'અરજદાર શિક્ષક*' : 'Staff Member*') + '</label><select id="flv-staff" class="select-control">' + staffOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'રજા પ્રકાર' : 'Leave Type') + '</label><select id="flv-type" class="select-control">' +
          '<option value="CL"' + (initType === 'CL' ? ' selected' : '') + '>CL — ' + (isGu ? 'પરચૂરણ રજા' : 'Casual Leave') + '</option>' +
          '<option value="CO"' + (initType === 'CO' ? ' selected' : '') + '>CO — ' + (isGu ? 'વળતર રજા (Comp-Off)' : 'Compensatory Off (વળતર રજા)') + '</option>' +
          '<option value="HPL">HPL — ' + (isGu ? 'અર્ધ પગારી રજા' : 'Half Pay Leave') + '</option>' +
          '<option value="ML">ML — ' + (isGu ? 'મેડિકલ / રૂપાંતરિત રજા' : 'Medical / Commuted Leave') + '</option>' +
          '<option value="EL">EL — ' + (isGu ? 'પ્રાપ્ત રજા' : 'Earned Leave') + '</option>' +
          '<option value="OD">OD — ' + (isGu ? 'ફરજ પર / તાલીમ' : 'On Duty') + '</option>' +
          '<option value="RH">RH — ' + (isGu ? 'મરજિયાત રજા' : 'Restricted Holiday') + '</option>' +
          '<option value="CCL">CCL — ' + (isGu ? 'બાળ સંભાળ રજા' : 'Child Care Leave') + '</option>' +
          '<option value="MAT">MAT — ' + (isGu ? 'પ્રસૂતિ રજા (Maternity)' : 'Maternity Leave') + '</option>' +
          '<option value="PAT">PAT — ' + (isGu ? 'પિતૃત્વ રજા (Paternity)' : 'Paternity Leave') + '</option>' +
          '<option value="LWP">LWP — ' + (isGu ? 'બિનપગારી રજા' : 'Leave Without Pay') + '</option>' +
          '<option value="SPL">SPL — ' + (isGu ? 'ખાસ / અન્ય રજા' : 'Special / Other Leave') + '</option>' +
        '</select></div>' +
      '</div>' +
      '<div id="flv-bal-banner" class="sub-box" style="font-size:12.5px;font-weight:600;color:var(--navy-800);"></div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'તારીખથી*' : 'From Date*') + '</label><input type="date" id="flv-from" class="input-control" value="' + today + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'તારીખ સુધી*' : 'To Date*') + '</label><input type="date" id="flv-to" class="input-control" value="' + today + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'દિવસો' : 'Days') + '</label><input type="number" step="0.5" min="0.5" id="flv-days" class="input-control text-center fin-num" value="1" /></div>' +
      '</div>' +
      '<div class="btn-row">' +
        '<label class="check-pill"><input type="checkbox" id="flv-half" /> ' + (isGu ? 'અડધો દિવસ (0.5)' : 'Half Day (0.5)') + '</label>' +
        '<label class="check-pill"><input type="checkbox" id="flv-sync-muster" checked /> 🔄 ' + (isGu ? 'સ્ટાફ હાજરી મસ્ટરમાં આપમેળે નોંધો' : 'Auto-Sync to Staff Muster') + '</label>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'ચાર્જ સંભાળનાર શિક્ષક' : 'Incharge Teacher') + '</label><select id="flv-inc" class="select-control"><option value="">—</option>' + staffOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'મંજૂરી સ્થિતિ' : 'Status') + '</label><select id="flv-status" class="select-control"><option value="APPROVED">' + (isGu ? 'મંજૂર (APPROVED)' : 'APPROVED') + '</option><option value="PENDING">' + (isGu ? 'બાકી (PENDING)' : 'PENDING') + '</option><option value="REJECTED">' + (isGu ? 'નામંજૂર (REJECTED)' : 'REJECTED') + '</option></select></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (isGu ? 'રજાનું કારણ*' : 'Reason*') + '</label><input type="text" id="flv-reason" class="input-control" placeholder="' + (isGu ? 'દા.ત., ઘરગથ્થુ અગત્યનું કામ / રવિવારની ફરજ બદલ વળતર રજા' : 'e.g., Personal work / Availing earned Comp-Off') + '" /></div>' +
      '<div class="field-group"><label class="field-label">' + (isGu ? 'રજા દરમિયાન સરનામું (વૈકલ્પિક)' : 'Address during Leave') + '</label><input type="text" id="flv-addr" class="input-control" /></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="flv-save" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'રજા અરજી સેવ કરો' : 'Save Leave') + '</button>';
    global.SS_UI.openModal(isGu ? '📝 નવી સ્ટાફ રજા / વળતર રજા અરજી' : '📝 New Staff Leave / Comp-Off Application', body, foot);

    const updateBalBanner = function () {
      const sid = document.getElementById('flv-staff').value;
      const tp = document.getElementById('flv-type').value;
      const reqDays = Number(document.getElementById('flv-days').value || 1);
      const fromDt = document.getElementById('flv-from').value || today;
      const bEl = document.getElementById('flv-bal-banner');
      if (global.SS_LEAVE_LEDGER) {
        bEl.innerHTML = global.SS_LEAVE_LEDGER.renderModalBalanceBanner(st, sid, tp, reqDays, fromDt, isGu);
        return;
      }
      const tr = staff.find(function (x) { return x.id === sid; });
      const clU = computeClUsed(st, sid);
      const clQ = Number((tr && tr.cl_quota) || 12);
      const co = computeCompOffStats(st, sid);
      if (tp === 'CO') {
        bEl.innerHTML = '🎁 ' + (isGu ? 'વળતર રજા (CO) સ્થિતિ — કુલ જમા: ' : 'Comp-Off Status — Earned: ') + '<strong>' + co.earned + '</strong> • ' +
          (isGu ? 'ભોગવેલ: ' : 'Used: ') + '<strong>' + co.used + '</strong> • ' +
          (isGu ? 'ઉપલબ્ધ બાકી: ' : 'Available: ') + '<strong style="color:' + (co.balance > 0 ? 'var(--success-700)' : 'var(--danger-700)') + ';">' + co.balance + '</strong>';
      } else {
        bEl.innerHTML = '📊 ' + (isGu ? 'ચાલુ વર્ષ CL: ' : 'Annual CL: ') + '<strong>' + clU + ' / ' + clQ + '</strong> • ' +
          (isGu ? 'ઉપલબ્ધ વળતર રજા (CO): ' : 'Available Comp-Off: ') + '<strong>' + co.balance + '</strong>';
      }
    };
    updateBalBanner();
    document.getElementById('flv-staff').addEventListener('change', updateBalBanner);
    document.getElementById('flv-type').addEventListener('change', updateBalBanner);
    document.getElementById('flv-days').addEventListener('input', updateBalBanner);

    const recalcDays = function () {
      const fr = document.getElementById('flv-from').value;
      const to = document.getElementById('flv-to').value;
      const half = document.getElementById('flv-half').checked;
      document.getElementById('flv-days').value = calcWorkingDaysBetween(fr, to, half);
      updateBalBanner();
    };
    document.getElementById('flv-from').addEventListener('change', function () {
      if (document.getElementById('flv-to').value < this.value) document.getElementById('flv-to').value = this.value;
      recalcDays();
    });
    document.getElementById('flv-to').addEventListener('change', recalcDays);
    document.getElementById('flv-half').addEventListener('change', recalcDays);

    document.getElementById('flv-save').addEventListener('click', function () {
      const sid = document.getElementById('flv-staff').value;
      const lType = document.getElementById('flv-type').value;
      const daysVal = Math.max(0.5, Number(document.getElementById('flv-days').value) || 1);
      const reason = (document.getElementById('flv-reason').value || '').trim();
      if (!reason) { global.SS_UI.showToast(isGu ? 'રજાનું કારણ દાખલ કરો.' : 'Enter reason for leave.', 'error'); return; }

      // Guard: Cannot use more વળતર રજા than available balance
      if (lType === 'CO' && document.getElementById('flv-status').value !== 'REJECTED') {
        const co = computeCompOffStats(st, sid);
        if (daysVal > co.balance) {
          global.SS_UI.showToast(isGu ? ('ઉપલબ્ધ વળતર રજા માત્ર ' + co.balance + ' દિવસ છે. પહેલા "વળતર રજા જમા કરો".') : ('Only ' + co.balance + ' Comp-Off day(s) available. Credit Comp-Off first.'), 'error');
          return;
        }
      }

      const row = {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        staff_id: sid,
        leave_type: lType,
        from_date: document.getElementById('flv-from').value || today,
        to_date: document.getElementById('flv-to').value || today,
        days_count: daysVal,
        is_half_day: document.getElementById('flv-half').checked,
        reason: reason,
        leave_address: (document.getElementById('flv-addr').value || '').trim(),
        incharge_staff_id: document.getElementById('flv-inc').value || null,
        status: document.getElementById('flv-status').value,
        applied_date: today,
        remarks: ''
      };
      const saved = global.SS_STORE.upsertRow('staff_leaves', row);
      if (saved && row.status === 'APPROVED' && document.getElementById('flv-sync-muster').checked) {
        syncLeaveToStaffMuster(global.SS_STORE.getState(), saved);
      }
      global.SS_UI.closeModal();
      global.SS_UI.showToast(isGu ? 'રજા અરજી સેવ થઈ!' : 'Leave application saved!', 'success');
      render(rootContainer);
    });
  }

  /* ---------- SUB-TAB 6: STAFF TRAINING LOG (તાલીમ રજીસ્ટર) ---------- */
  function renderTrainingsTab(st, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const staffMap = {};
    (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });

    const list = (st.staff_trainings || []).filter(function (tr) {
      return trainStaffFilter === 'ALL' || tr.staff_id === trainStaffFilter;
    }).sort(function (a, b) {
      return String(b.from_date || '').localeCompare(String(a.from_date || ''));
    });

    const rows = list.map(function (tr) {
      const t = staffMap[tr.staff_id];
      return '<tr>' +
        '<td><strong>' + esc(t ? pickBi(t.name_en, t.name_gu) : '—') + '</strong></td>' +
        '<td><strong>' + esc(tr.training_title) + '</strong><div class="field-hint">' + esc([tr.organizer, tr.venue].filter(Boolean).join(' • ')) + '</div></td>' +
        '<td>' + esc(tr.from_date) + ' → ' + esc(tr.to_date) + '<div class="field-hint">' + (tr.days_count || 1) + ' ' + (isGu ? 'દિવસ' : 'Day(s)') + '</div></td>' +
        '<td><span class="badge badge-teal">' + esc(tr.mode || 'OFFLINE') + '</span>' + (tr.cert_no ? ('<div class="field-hint">Cert: ' + esc(tr.cert_no) + '</div>') : '') + '</td>' +
        '<td class="text-center"><button type="button" class="btn btn-danger-soft btn-sm" data-trn-del="' + esc(tr.id) + '">🗑️</button></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🎓</span><span>' + (isGu ? 'શિક્ષક તાલીમ રજીસ્ટર (DIET / GCERT / NISHTHA / DIKSHA)' : 'Staff Training Log (DIET / GCERT / NISHTHA / DIKSHA)') + '</span></h3></div>' +
          '<div class="btn-row">' +
            '<button type="button" id="btn-trn-pdf" class="btn btn-soft btn-sm">📄 PDF</button>' +
            '<button type="button" id="btn-trn-add" class="btn btn-primary btn-sm">➕ ' + (isGu ? 'તાલીમ નોંધો' : 'Add Training') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row">' +
            '<select id="trn-staff-flt" class="select-control" style="height:36px;width:auto;min-width:190px;font-size:12.5px;">' +
              '<option value="ALL">' + (isGu ? 'બધા સ્ટાફ સભ્યો' : 'All Staff Members') + '</option>' +
              staff.map(function (t) { return '<option value="' + esc(t.id) + '"' + (trainStaffFilter === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          (list.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (isGu ? 'શિક્ષક' : 'Staff') + '</th><th>' + (isGu ? 'તાલીમ વિષય / આયોજક' : 'Training / Organizer') + '</th><th>' + (isGu ? 'તારીખ / દિવસ' : 'Dates / Days') + '</th><th>' + (isGu ? 'માધ્યમ / પ્રમાણપત્ર' : 'Mode / Cert') + '</th><th class="text-center">' + (isGu ? 'દૂર કરો' : 'Del') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">🎓</div><strong>' + (isGu ? 'હજુ કોઈ તાલીમ નોંધાયેલ નથી' : 'No trainings logged yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  function openTrainingModal(st, isGu, rootContainer) {
    const { esc, pickBi } = global.SS_I18N;
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    if (!staff.length) { global.SS_UI.showToast(isGu ? 'પહેલા સ્ટાફ સભ્ય ઉમેરો.' : 'Add staff first.', 'error'); return; }
    const today = global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10);
    const staffOpts = staff.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'શિક્ષક*' : 'Staff Member*') + '</label><select id="ftrn-staff" class="select-control">' + staffOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'માધ્યમ' : 'Mode') + '</label><select id="ftrn-mode" class="select-control"><option value="OFFLINE">OFFLINE</option><option value="ONLINE">ONLINE</option><option value="DIKSHA">DIKSHA</option></select></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (isGu ? 'તાલીમનું નામ / વિષય*' : 'Training Topic*') + '</label><input type="text" id="ftrn-title" class="input-control" placeholder="દા.ત., NEP-2020 / NISHTHA / અંગ્રેજી વિષય તાલીમ" /></div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'તારીખથી' : 'From Date') + '</label><input type="date" id="ftrn-from" class="input-control" value="' + today + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'તારીખ સુધી' : 'To Date') + '</label><input type="date" id="ftrn-to" class="input-control" value="' + today + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'દિવસો' : 'Days') + '</label><input type="number" min="1" id="ftrn-days" class="input-control text-center fin-num" value="1" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'આયોજક સંસ્થા' : 'Organizer') + '</label><input type="text" id="ftrn-org" class="input-control" placeholder="DIET / GCERT / Samagra Shiksha" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'સ્થળ' : 'Venue') + '</label><input type="text" id="ftrn-venue" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'આદેશ નં.' : 'Order Ref') + '</label><input type="text" id="ftrn-order" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રમાણપત્ર નં.' : 'Certificate No.') + '</label><input type="text" id="ftrn-cert" class="input-control" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="ftrn-save" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'તાલીમ સેવ કરો' : 'Save Training') + '</button>';
    global.SS_UI.openModal(isGu ? '🎓 નવી તાલીમ નોંધ' : '🎓 Add Staff Training', body, foot);

    document.getElementById('ftrn-save').addEventListener('click', function () {
      const title = (document.getElementById('ftrn-title').value || '').trim();
      if (!title) { global.SS_UI.showToast(isGu ? 'તાલીમનું નામ દાખલ કરો.' : 'Enter training topic.', 'error'); return; }
      global.SS_STORE.upsertRow('staff_trainings', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        staff_id: document.getElementById('ftrn-staff').value,
        training_title: title,
        organizer: (document.getElementById('ftrn-org').value || '').trim(),
        from_date: document.getElementById('ftrn-from').value || today,
        to_date: document.getElementById('ftrn-to').value || today,
        days_count: Math.max(1, parseInt(document.getElementById('ftrn-days').value, 10) || 1),
        mode: document.getElementById('ftrn-mode').value,
        venue: (document.getElementById('ftrn-venue').value || '').trim(),
        order_ref: (document.getElementById('ftrn-order').value || '').trim(),
        cert_no: (document.getElementById('ftrn-cert').value || '').trim(),
        remarks: ''
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(isGu ? 'તાલીમ નોંધાઈ!' : 'Training logged!', 'success');
      render(rootContainer);
    });
  }

  /* ---------- AUTO-PROXY TIMETABLE SUB-PANEL (#5) ---------- */
  function loadProxyStateForDate(st, dateIso) {
    if (proxyLoadedDate === dateIso) return;
    proxyLoadedDate = dateIso;
    const saved = (st.tt_proxies || []).find(function (p) { return String(p.proxy_date || '').slice(0, 10) === dateIso; });
    if (saved) {
      proxyAbsentIds = Array.isArray(saved.absent_staff_ids) ? saved.absent_staff_ids.slice() : [];
      proxyDraftArrs = Array.isArray(saved.arrangements) ? saved.arrangements.map(function (x) { return Object.assign({}, x); }) : [];
      proxyDraftNotes = saved.notes || '';
    } else {
      proxyAbsentIds = global.SS_TIMETABLE.detectAbsentStaffForDate(st, dateIso);
      proxyDraftArrs = [];
      proxyDraftNotes = '';
    }
  }

  function renderAutoProxyHtml(st, ttRec, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const tt = global.SS_TIMETABLE;
    const ctx = tt.buildContext(st);
    const today = global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10);
    if (!proxyDateIso) proxyDateIso = today;
    loadProxyStateForDate(st, proxyDateIso);

    const dayKey = tt.getDayKeyFromIso(proxyDateIso);
    const isSunday = dayKey === 'Sunday';
    const dayObj = tt.DAYS_CONFIG.find(function (d) { return d.key === dayKey; });
    const dayLbl = isSunday ? (isGu ? 'રવિવાર (રજા)' : 'Sunday') : (dayObj ? (isGu ? dayObj.gu : dayObj.en) : dayKey);

    const staffChips = ctx.staff.map(function (t) {
      const isAbs = proxyAbsentIds.includes(t.id);
      return '<button type="button" class="filter-chip' + (isAbs ? ' active' : '') + '" style="' + (isAbs ? 'background:var(--danger-600);border-color:var(--danger-600);' : '') + '" data-prx-toggle-abs="' + esc(t.id) + '">' +
        (isAbs ? '❌ ' : '👤 ') + esc(pickBi(t.name_en, t.name_gu)) +
      '</button>';
    }).join('');

    const presentStaff = ctx.staff.filter(function (t) { return !proxyAbsentIds.includes(t.id); });

    const arrRows = proxyDraftArrs.map(function (ar, idx) {
      const cls = ctx.clsById[ar.class_id];
      const sub = ctx.subById[ar.subject_id];
      const absT = ctx.staffById[ar.absent_teacher_id];
      const freeSet = new Set(ar.free_teacher_ids || []);
      const opts = '<option value="">' + (isGu ? '— ખાલી / સંયુક્ત વર્ગ —' : '— Unassigned —') + '</option>' +
        presentStaff.map(function (t) {
          const isFree = freeSet.size === 0 || freeSet.has(t.id);
          return '<option value="' + esc(t.id) + '"' + (ar.proxy_teacher_id === t.id ? ' selected' : '') + '>' +
            esc(pickBi(t.name_en, t.name_gu)) + (isFree ? (isGu ? ' (ખાલી)' : ' (Free)') : (isGu ? ' (વ્યસ્ત)' : ' (Busy)')) +
          '</option>';
        }).join('');
      return '<tr>' +
        '<td class="text-center"><strong>' + esc(ar.period_label || ('P' + (ar.period_idx + 1))) + '</strong></td>' +
        '<td><strong>' + esc(cls ? classLabel(cls, isGu) : '—') + '</strong></td>' +
        '<td>' + esc(sub ? pickBi(sub.name_en, sub.name_gu) : '—') + '</td>' +
        '<td style="color:var(--danger-700);font-weight:600;">' + esc(absT ? pickBi(absT.name_en, absT.name_gu) : '—') + '</td>' +
        '<td><select class="select-control prx-assign-sel" data-idx="' + idx + '" style="height:36px;font-size:12.5px;">' + opts + '</select></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🔄</span><span>' + (isGu ? 'દૈનિક ઓટો-પ્રોક્સી વ્યવસ્થા (Auto-Proxy)' : 'Daily Auto-Proxy Timetable Arrangement') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'ગેરહાજર શિક્ષકો પસંદ કરો — સિસ્ટમ આપમેળે ખાલી અને ઓછા તાસ ધરાવતા શિક્ષકોને અવેજી તાસ ફાળવશે.' : 'Pick absent teachers — auto-assigns free present teachers balanced by lowest daily load.') + '</p></div>' +
            '<div class="btn-row">' +
              (proxyReturnRoute === 'attendance'
                ? '<button type="button" id="btn-prx-back-att" class="btn btn-outline btn-sm">← ' + (isGu ? 'સ્ટાફ હાજરી' : 'Staff Muster') + '</button>'
                : '') +
              '<input type="date" id="prx-date-inp" class="input-control" style="height:36px;width:auto;font-size:13px;" value="' + esc(proxyDateIso) + '" />' +
              '<span class="badge ' + (isSunday ? 'badge-danger' : 'badge-navy') + '">' + esc(dayLbl) + '</span>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="sub-box stack-sm">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
                '<strong style="font-size:13px;color:var(--navy-800);">' + (isGu ? '1. ગેરહાજર / રજા પર રહેલ શિક્ષકો પસંદ કરો (' + proxyAbsentIds.length + '):' : '1. Select Absent / On-Leave Teachers (' + proxyAbsentIds.length + '):') + '</strong>' +
                '<button type="button" id="btn-prx-pull-muster" class="chip-preset">📥 ' + (isGu ? 'હાજરી & રજામાંથી લાવો' : 'Pull from Muster / Leaves') + '</button>' +
              '</div>' +
              '<div class="btn-row">' + (staffChips || '<span class="field-hint">No active staff</span>') + '</div>' +
            '</div>' +

            '<div class="btn-row">' +
              '<button type="button" id="btn-prx-autogen" class="btn btn-teal btn-sm"' + (isSunday ? ' disabled' : '') + '>⚡ ' + (isGu ? 'ઓટો-પ્રોક્સી ગોઠવો' : 'Auto-Assign Proxies') + '</button>' +
              '<button type="button" id="btn-prx-save" class="btn btn-primary btn-sm">💾 ' + (isGu ? 'પ્રોક્સી સેવ કરો' : 'Save Arrangement') + '</button>' +
              '<button type="button" id="btn-prx-pdf" class="btn btn-soft btn-sm">📄 ' + (isGu ? 'પ્રોક્સી સ્લિપ PDF' : 'Proxy Slip PDF') + '</button>' +
              '<button type="button" id="btn-prx-wa" class="btn btn-outline btn-sm">📋 ' + (isGu ? 'WhatsApp કોપી' : 'Copy for WhatsApp') + '</button>' +
              '<button type="button" id="btn-prx-wa-share" class="btn btn-outline btn-sm">💬 ' + (isGu ? 'WhatsApp શેર' : 'Share WhatsApp') + '</button>' +
            '</div>' +

            (proxyDraftArrs.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">' + (isGu ? 'તાસ' : 'Period') + '</th><th>' + (isGu ? 'ધોરણ' : 'Class') + '</th><th>' + (isGu ? 'વિષય' : 'Subject') + '</th><th>' + (isGu ? 'ગેરહાજર શિક્ષક' : 'Absent Teacher') + '</th><th>' + (isGu ? 'પ્રોક્સી શિક્ષક (બદલી શકાય)' : 'Proxy Teacher (Editable)') + '</th></tr></thead><tbody>' + arrRows + '</tbody></table></div>' +
                 '<div class="field-group"><label class="field-label">' + (isGu ? 'ખાસ સૂચના / નોંધ' : 'Special Note') + '</label><input type="text" id="prx-notes-inp" class="input-control" style="height:40px;" value="' + esc(proxyDraftNotes) + '" placeholder="' + (isGu ? 'દા.ત., વર્ગમાં રિવિઝન / સ્વ-અભ્યાસ કરાવવો' : 'e.g., Revision work assigned') + '" /></div>')
              : '<div class="empty-inline-box"><div style="font-size:26px;">🔄</div><strong>' + (isGu ? 'ગેરહાજર શિક્ષક પસંદ કરી "ઓટો-પ્રોક્સી ગોઠવો" પર ક્લિક કરો' : 'Select absent teacher(s) and click Auto-Assign Proxies') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- BIND ALL MODULE 2 EVENTS ---------- */
  function bindEvents(container, st, isGu) {
    const { esc, pickBi } = global.SS_I18N;

    // Hub tiles & section navigation
    container.querySelectorAll('[data-ss-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeSubTab = btn.getAttribute('data-ss-open');
        viewMode = 'section';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    const backSsBtn = document.getElementById('btn-ss-back-hub');
    if (backSsBtn) {
      backSsBtn.addEventListener('click', function () {
        viewMode = 'hub';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    const ssSwitchSel = document.getElementById('ss-sec-switch');
    if (ssSwitchSel) {
      ssSwitchSel.addEventListener('change', function () {
        activeSubTab = ssSwitchSel.value;
        viewMode = 'section';
        render(container);
      });
    }

    /* --- STAFF EVENTS (3-TAB SERVICE MODAL + JOINING PACK + SIGN UPLOAD + DELETE) --- */
    ['btn-open-join-staff', 'btn-open-join-staff-empty'].forEach(function (bid) {
      const el = document.getElementById(bid);
      if (el) el.addEventListener('click', function () {
        if (global.SS_STAFF_JOINING) global.SS_STAFF_JOINING.openJoiningModal(st, '', container, function () { render(container); });
      });
    });
    container.querySelectorAll('[data-join-staff]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (global.SS_STAFF_JOINING) global.SS_STAFF_JOINING.openJoiningModal(st, b.getAttribute('data-join-staff'), container, function () { render(container); });
      });
    });
    container.querySelectorAll('[data-stf-cat]').forEach(function (b) {
      b.addEventListener('click', function () {
        staffCategoryFilter = b.getAttribute('data-stf-cat') || 'ALL';
        render(container);
      });
    });

    ['btn-open-add-staff', 'btn-open-add-staff-empty'].forEach(function (bid) {
      const el = document.getElementById(bid);
      if (el) el.addEventListener('click', function () { openStaffModal(st, '', isGu, container); });
    });

    ['btn-open-add-nt', 'btn-open-add-nt-empty'].forEach(function (bid) {
      const el = document.getElementById(bid);
      if (el) el.addEventListener('click', function () { openNonTeachingStaffModal(st, '', isGu, container); });
    });

    container.querySelectorAll('[data-edit-staff]').forEach(function (b) {
      b.addEventListener('click', function () {
        const sid = b.getAttribute('data-edit-staff');
        const tr = (st.staff || []).find(function (x) { return x.id === sid; });
        if (tr && isNonTeachingStaff(tr)) openNonTeachingStaffModal(st, sid, isGu, container);
        else openStaffModal(st, sid, isGu, container);
      });
    });

    container.querySelectorAll('[data-del-staff]').forEach(function (b) {
      b.addEventListener('click', function () {
        const id = b.getAttribute('data-del-staff');
        global.SS_UI.openConfirm(isGu ? 'શિક્ષક દૂર કરવા છે?' : 'Delete Staff Member?', isGu ? 'આ શિક્ષકની વિગત યાદીમાંથી દૂર થશે.' : 'Remove this teacher from staff directory?', function () {
          global.SS_STORE.deleteRow('staff', id);
          global.SS_UI.showToast(isGu ? 'શિક્ષક દૂર થયા.' : 'Staff deleted.', 'info');
          render(container);
        });
      });
    });

    // Staff Signature Upload (preserved 100% for Marksheets & Certificates)
    let pendingSignStaffId = '';
    const signInp = document.getElementById('inp-staff-sign-file');
    container.querySelectorAll('[data-staff-sign]').forEach(function (b) {
      b.addEventListener('click', function () {
        pendingSignStaffId = b.getAttribute('data-staff-sign');
        if (signInp) signInp.click();
      });
    });
    if (signInp) {
      signInp.addEventListener('change', async function (e) {
        const f = e.target.files && e.target.files[0];
        if (!f || !pendingSignStaffId) return;
        const tr = (global.SS_STORE.getState().staff || []).find(function (x) { return x.id === pendingSignStaffId; });
        if (!tr) return;
        try {
          const dataUrl = await global.SS_PHOTOS.compressImageFile(f, { maxW: 360, maxH: 140, preservePng: true });
          const path = await global.SS_PHOTOS.saveAsset('signatures/' + tr.id + '.png', dataUrl);
          global.SS_STORE.upsertRow('staff', Object.assign({}, tr, { signature_path: path }));
          global.SS_UI.showToast(isGu ? 'શિક્ષકની સહી સેવ થઈ!' : 'Teacher signature uploaded!', 'success');
          render(container);
        } catch (err) {
          global.SS_UI.showToast(isGu ? 'સહી અપલોડમાં ખામી આવી.' : 'Signature upload failed.', 'error');
        }
        e.target.value = '';
      });
    }

    /* --- CLASSES EVENTS --- */
    const clsForm = document.getElementById('form-add-class');
    if (clsForm) {
      const stdSel = document.getElementById('cls-std');
      const syncStreamVis = function () {
        const isHs = stdSel.value === '11' || stdSel.value === '12';
        document.getElementById('cls-stream').disabled = !isHs;
        if (!isHs) document.getElementById('cls-stream').value = '';
      };
      stdSel.addEventListener('change', syncStreamVis);
      syncStreamVis();

      clsForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const editId = document.getElementById('cls-edit-id').value;
        const std = document.getElementById('cls-std').value;
        const div = document.getElementById('cls-div').value;
        const stream = (std === '11' || std === '12') ? document.getElementById('cls-stream').value : '';
        const ay = (st.school && st.school.academic_year) || '2026-27';

        const dup = (st.classes || []).find(function (c) {
          return c.id !== editId && c.academic_year === ay && c.standard === std && c.division === div && (c.stream || '') === stream;
        });
        if (dup) {
          global.SS_UI.showToast(isGu ? 'આ ધોરણ અને વર્ગ પહેલેથી મોજૂદ છે!' : 'This Class & Division already exists!', 'error');
          return;
        }

        global.SS_STORE.upsertRow('classes', {
          id: editId || undefined,
          academic_year: ay,
          standard: std,
          division: div,
          stream: stream,
          class_teacher_id: document.getElementById('cls-teacher').value || null,
          t1_max: Math.max(1, Number(document.getElementById('cls-t1-max').value || 50)),
          t1_pass: Math.max(0, Number(document.getElementById('cls-t1-pass').value || 17)),
          t2_max: Math.max(1, Number(document.getElementById('cls-t2-max').value || 50)),
          t2_pass: Math.max(0, Number(document.getElementById('cls-t2-pass').value || 17)),
          ann_written_max: Math.max(1, Number(document.getElementById('cls-ann-w').value || 80)),
          ann_internal_max: Math.max(0, Number(document.getElementById('cls-ann-i').value || 20)),
          ann_total_pass: Math.max(0, Number(document.getElementById('cls-ann-pass').value || 33)),
          sort_order: editId ? ((st.classes.find(function (x) { return x.id === editId; }) || {}).sort_order || 0) : (st.classes || []).length
        });
        global.SS_UI.showToast(isGu ? 'ધોરણ અને પરીક્ષા ગુણ સેવ થયા!' : 'Class saved!', 'success');
        render(container);
      });

      const presetCls = document.getElementById('btn-preset-cls-9-10');
      if (presetCls) {
        presetCls.addEventListener('click', function () {
          const ay = (st.school && st.school.academic_year) || '2026-27';
          ['9', '10'].forEach(function (std, idx) {
            global.SS_STORE.upsertRow('classes', {
              academic_year: ay, standard: std, division: 'A', stream: '', class_teacher_id: null,
              t1_max: 50, t1_pass: 17, t2_max: 50, t2_pass: 17,
              ann_written_max: 80, ann_internal_max: 20, ann_total_pass: 33, sort_order: idx
            });
          });
          global.SS_UI.showToast(isGu ? 'ધોરણ 9-A અને 10-A ઉમેરાયા!' : 'Added Class 9-A & 10-A!', 'success');
          render(container);
        });
      }

      const cancelCls = document.getElementById('btn-cancel-cls-edit');
      if (cancelCls) cancelCls.addEventListener('click', function () { render(container); });

      container.querySelectorAll('[data-edit-class]').forEach(function (b) {
        b.addEventListener('click', function () {
          const c = (st.classes || []).find(function (x) { return x.id === b.getAttribute('data-edit-class'); });
          if (!c) return;
          document.getElementById('cls-edit-id').value = c.id;
          document.getElementById('cls-std').value = c.standard;
          document.getElementById('cls-div').value = c.division || '';
          syncStreamVis();
          document.getElementById('cls-stream').value = c.stream || '';
          document.getElementById('cls-teacher').value = c.class_teacher_id || '';
          document.getElementById('cls-t1-max').value = c.t1_max;
          document.getElementById('cls-t1-pass').value = c.t1_pass;
          document.getElementById('cls-t2-max').value = c.t2_max;
          document.getElementById('cls-t2-pass').value = c.t2_pass;
          document.getElementById('cls-ann-w').value = c.ann_written_max;
          document.getElementById('cls-ann-i').value = c.ann_internal_max;
          document.getElementById('cls-ann-pass').value = c.ann_total_pass;
          document.getElementById('cls-form-heading').textContent = isGu ? 'ધોરણ વિગત સુધારો' : 'Edit Class & Exam Totals';
          document.getElementById('btn-cancel-cls-edit').classList.remove('hidden');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      container.querySelectorAll('[data-del-class]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-del-class');
          global.SS_UI.openConfirm(isGu ? 'ધોરણ દૂર કરવું છે?' : 'Delete Class?', isGu ? 'આ ધોરણ અને તેના વિષય મેપિંગ દૂર થશે.' : 'Delete this class and its subject mappings?', function () {
            global.SS_STORE.deleteRow('classes', id);
            global.SS_UI.showToast(isGu ? 'ધોરણ દૂર થયું.' : 'Class deleted.', 'info');
            render(container);
          });
        });
      });
    }

    /* --- SUBJECTS & CLASS x SUBJECT x EXAM MATRIX EVENTS --- */
    const subForm = document.getElementById('form-add-subject');
    if (subForm) {
      subForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const editId = document.getElementById('sub-edit-id').value;
        const nGu = document.getElementById('sub-name-gu').value.trim();
        const nEn = document.getElementById('sub-name-en').value.trim();
        if (!nGu && !nEn) {
          global.SS_UI.showToast(isGu ? 'વિષયનું નામ દાખલ કરો.' : 'Enter subject name.', 'error');
          return;
        }
        const part = document.getElementById('sub-part').value === 'B' ? 'B' : 'A';
        const existing = editId ? (st.subjects || []).find(function (x) { return x.id === editId; }) : null;
        global.SS_STORE.upsertRow('subjects', {
          id: editId || undefined,
          name_en: nEn || nGu,
          name_gu: nGu || nEn,
          part: part,
          is_core: part === 'A',
          priority: Number(document.getElementById('sub-prio').value || 0),
          weekly_limit: Math.max(1, Math.min(44, Number(document.getElementById('sub-wk-limit').value || 6))),
          slot_rule: document.getElementById('sub-slot-rule').value || 'normal',
          default_section_rules: existing ? existing.default_section_rules : { mode: part === 'A' ? 'sections' : 'direct', sections: {} },
          sort_order: existing ? existing.sort_order : (st.subjects || []).length
        });
        global.SS_UI.showToast(isGu ? 'વિષય સેવ થયો!' : 'Subject saved!', 'success');
        render(container);
      });

      const loadGsebPreset = function () {
        const preset = [
          { en: 'Gujarati',           gu: 'ગુજરાતી',         part: 'A', prio: 0, wk: 7, rule: 'normal' },
          { en: 'Maths',              gu: 'ગણિત',            part: 'A', prio: 1, wk: 6, rule: 'normal' },
          { en: 'Science',            gu: 'વિજ્ઞાન',          part: 'A', prio: 2, wk: 6, rule: 'normal' },
          { en: 'English',            gu: 'અંગ્રેજી',         part: 'A', prio: 3, wk: 6, rule: 'normal' },
          { en: 'Social Science',     gu: 'સામાજિક વિજ્ઞાન',  part: 'A', prio: 4, wk: 6, rule: 'normal' },
          { en: 'Sanskrit',           gu: 'સંસ્કૃત',          part: 'A', prio: 0, wk: 5, rule: 'normal' },
          { en: 'Hindi',              gu: 'હિન્દી',           part: 'A', prio: 0, wk: 5, rule: 'normal' },
          { en: 'Computer',           gu: 'કમ્પ્યુટર',        part: 'B', prio: 0, wk: 3, rule: 'last_two' },
          { en: 'Physical Education', gu: 'શારીરિક શિક્ષણ',   part: 'B', prio: 0, wk: 3, rule: 'strict_last' }
        ];
        const existingNames = new Set((st.subjects || []).map(function (s) { return s.name_en.toLowerCase(); }));
        let added = 0;
        preset.forEach(function (p, idx) {
          if (existingNames.has(p.en.toLowerCase())) return;
          global.SS_STORE.upsertRow('subjects', {
            name_en: p.en, name_gu: p.gu, part: p.part, is_core: p.part === 'A',
            priority: p.prio, weekly_limit: p.wk, slot_rule: p.rule,
            default_section_rules: { mode: p.part === 'A' ? 'sections' : 'direct', sections: {} },
            sort_order: (st.subjects || []).length + idx
          });
          added++;
        });
        global.SS_UI.showToast(isGu ? added + ' GSEB વિષયો ઉમેરાયા!' : 'Added ' + added + ' GSEB subjects!', 'success');
        render(container);
      };

      ['btn-preset-gseb-subs', 'btn-preset-gseb-subs-top'].forEach(function (id) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', loadGsebPreset);
      });

      const cancelSub = document.getElementById('btn-cancel-sub-edit');
      if (cancelSub) cancelSub.addEventListener('click', function () { render(container); });

      container.querySelectorAll('[data-edit-sub]').forEach(function (b) {
        b.addEventListener('click', function () {
          const s = (st.subjects || []).find(function (x) { return x.id === b.getAttribute('data-edit-sub'); });
          if (!s) return;
          document.getElementById('sub-edit-id').value = s.id;
          document.getElementById('sub-name-gu').value = s.name_gu || '';
          document.getElementById('sub-name-en').value = s.name_en || '';
          document.getElementById('sub-part').value = s.part || 'A';
          document.getElementById('sub-prio').value = String(s.priority || 0);
          document.getElementById('sub-wk-limit').value = s.weekly_limit || 6;
          document.getElementById('sub-slot-rule').value = s.slot_rule || 'normal';
          document.getElementById('sub-form-heading').textContent = isGu ? 'વિષય સુધારો' : 'Edit Subject';
          document.getElementById('btn-cancel-sub-edit').classList.remove('hidden');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });

      container.querySelectorAll('[data-del-sub]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-del-sub');
          global.SS_UI.openConfirm(isGu ? 'વિષય દૂર કરવો છે?' : 'Delete Subject?', isGu ? 'આ વિષય યાદીમાંથી દૂર થશે.' : 'Remove this subject from master list?', function () {
            global.SS_STORE.deleteRow('subjects', id);
            global.SS_UI.showToast(isGu ? 'વિષય દૂર થયો.' : 'Subject deleted.', 'info');
            render(container);
          });
        });
      });

      // Class x Subject Mapping Events
      const mapClsSel = document.getElementById('map-class-select');
      if (mapClsSel) {
        mapClsSel.addEventListener('change', function () {
          mapClassId = mapClsSel.value;
          render(container);
        });
      }

      const mapAllBtn = document.getElementById('btn-map-all-subs');
      if (mapAllBtn && mapClassId) {
        mapAllBtn.addEventListener('click', function () {
          (st.subjects || []).forEach(function (sub) {
            const exists = (st.class_subject_map || []).some(function (m) { return m.class_id === mapClassId && m.subject_id === sub.id; });
            if (!exists) {
              global.SS_STORE.upsertRow('class_subject_map', {
                class_id: mapClassId, subject_id: sub.id, teacher_id: null, weekly_limit_override: null, exam_rules: {}
              });
            }
          });
          global.SS_UI.showToast(isGu ? 'તમામ વિષયો ધોરણમાં ઉમેરાયા!' : 'All subjects mapped to class!', 'success');
          render(container);
        });
      }

      container.querySelectorAll('.map-sub-toggle').forEach(function (chk) {
        chk.addEventListener('change', function () {
          const subId = chk.getAttribute('data-sub-id');
          const curMap = (global.SS_STORE.getState().class_subject_map || []).find(function (m) {
            return m.class_id === mapClassId && m.subject_id === subId;
          });
          if (chk.checked && !curMap) {
            global.SS_STORE.upsertRow('class_subject_map', {
              class_id: mapClassId, subject_id: subId, teacher_id: null, weekly_limit_override: null, exam_rules: {}
            });
          } else if (!chk.checked && curMap) {
            global.SS_STORE.deleteRow('class_subject_map', curMap.id);
          }
          render(container);
        });
      });

      container.querySelectorAll('.map-teacher-sel').forEach(function (sel) {
        sel.addEventListener('change', function () {
          const subId = sel.getAttribute('data-sub-id');
          const curMap = (global.SS_STORE.getState().class_subject_map || []).find(function (m) {
            return m.class_id === mapClassId && m.subject_id === subId;
          });
          if (curMap) {
            global.SS_STORE.upsertRow('class_subject_map', Object.assign({}, curMap, { teacher_id: sel.value || null }));
          }
        });
      });

      container.querySelectorAll('[data-edit-rules]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          openExamRulesModal(btn.getAttribute('data-edit-rules'), global.SS_STORE.getState(), isGu, container);
        });
      });
    }

    /* --- TIMETABLE EVENTS --- */
    const toggleTimingsBtn = document.getElementById('btn-tt-toggle-timings');
    if (toggleTimingsBtn) {
      toggleTimingsBtn.addEventListener('click', function () {
        ttShowTimings = !ttShowTimings;
        render(container);
      });
    }

    const saveTimingsBtn = document.getElementById('btn-save-timings');
    if (saveTimingsBtn) {
      saveTimingsBtn.addEventListener('click', function () {
        const rec = getOrInitTimetableRecord(st);
        const def = global.SS_TIMETABLE.createDefaultTimingConfig();
        const tc = JSON.parse(JSON.stringify(rec.timing_config || def));
        tc.monFri.startTime = document.getElementById('tt-mf-start').value || '10:50';
        tc.monFri.prayerDuration = Number(document.getElementById('tt-mf-pray').value || 20);
        tc.monFri.periodDurations = Array.from(document.querySelectorAll('.tt-mf-pdur')).map(function (i) { return Math.max(15, Number(i.value || 35)); });
        tc.saturday.startTime = document.getElementById('tt-sat-start').value || '07:30';
        tc.saturday.prayerDuration = Number(document.getElementById('tt-sat-pray').value || 15);
        tc.saturday.periodDurations = Array.from(document.querySelectorAll('.tt-sat-pdur')).map(function (i) { return Math.max(15, Number(i.value || 35)); });
        rec.timing_config = tc;
        global.SS_STORE.upsertRow('timetables', rec);
        global.SS_UI.showToast(isGu ? 'બેલ ટાઇમિંગ સેવ થયા!' : 'Bell timings saved!', 'success');
        render(container);
      });
    }

    const clsViewSel = document.getElementById('tt-class-view-sel');
    if (clsViewSel) clsViewSel.addEventListener('change', function () { ttViewClassId = clsViewSel.value; render(container); });

    const hlSel = document.getElementById('tt-hl-teacher-sel');
    if (hlSel) hlSel.addEventListener('change', function () { ttHighlightTeacherId = hlSel.value; render(container); });

    const runGen = function (mode) {
      const res = global.SS_TIMETABLE.generateTimetable(st, mode);
      if (!res.ok) {
        global.SS_UI.showToast(res.error, 'error');
        return;
      }
      const rec = getOrInitTimetableRecord(st);
      rec.auto_gen_mode = mode;
      rec.grid_data = res.grid;
      global.SS_STORE.upsertRow('timetables', rec);
      global.SS_UI.showToast(isGu ? 'ટાઇમટેબલ સફળતાપૂર્વક તૈયાર થયું! (ક્લેશ: ' + res.conflicts + ')' : 'Timetable generated! (Conflicts: ' + res.conflicts + ')', 'success');
      render(container);
    };

    const autoFixBtn = document.getElementById('btn-tt-autofix');
    if (autoFixBtn) {
      autoFixBtn.addEventListener('click', function () {
        const rec = getOrInitTimetableRecord(st);
        runGen(rec.auto_gen_mode || 'default_varied');
      });
    }

    const autoGenBtn = document.getElementById('btn-tt-autogen');
    if (autoGenBtn) {
      autoGenBtn.addEventListener('click', function () {
        const body =
          '<div class="stack-md">' +
            '<p style="margin:0;font-size:13px;color:var(--text-muted);">' + (isGu ? 'ટાઇમટેબલ જનરેટ કરવાની પદ્ધતિ પસંદ કરો (અગ્રતા 1–4 અને શિક્ષક મર્યાદા સાથે):' : 'Choose generation mode (enforces Priority 1–4 & teacher workload limits):') + '</p>' +
            '<button type="button" class="module-hub-card" id="tt-mode-same"><span class="module-hub-icon" style="background:#EEF4FA;">1️⃣</span><div><div class="module-hub-title">' + (isGu ? 'સોમથી શુક્ર એકસરખું ટાઇમટેબલ' : 'Same Daily Pattern (Mon–Fri)') + '</div><div class="module-hub-desc">' + (isGu ? 'સોમવારથી શુક્રવાર સરખો ક્રમ રહેશે અને શનિવાર 5-સ્લોટ M.D. રહેશે.' : 'Uniform weekday schedule with 5-slot M.D. Saturday.') + '</div></div></button>' +
            '<button type="button" class="module-hub-card" id="tt-mode-varied"><span class="module-hub-icon" style="background:#E6FAF7;">2️⃣</span><div><div class="module-hub-title">' + (isGu ? 'સંતુલિત સાપ્તાહિક ટાઇમટેબલ (ડિફોલ્ટ)' : 'Balanced Varied Weekly Timetable') + '</div><div class="module-hub-desc">' + (isGu ? 'સોમથી શનિ વિષયવાર સાપ્તાહિક મર્યાદા મુજબ આપમેળે ગોઠવણી.' : 'Automatically balances subjects across Mon–Sat.') + '</div></div></button>' +
          '</div>';
        global.SS_UI.openModal(isGu ? 'ઓટો-જનરેટ ટાઇમટેબલ' : 'Auto-Generate Timetable', body, '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>');
        document.getElementById('tt-mode-same').addEventListener('click', function () { global.SS_UI.closeModal(); runGen('same_weekdays'); });
        document.getElementById('tt-mode-varied').addEventListener('click', function () { global.SS_UI.closeModal(); runGen('default_varied'); });
      });
    }

    // Manual Cell Edit Modal (respects Final Lock)
    container.querySelectorAll('[data-tt-edit]').forEach(function (td) {
      td.addEventListener('click', function () {
        const rec = getOrInitTimetableRecord(st);
        if (rec.is_locked) {
          global.SS_UI.showToast(isGu ? '🔒 ટાઇમટેબલ લોક છે. ફેરફાર કરવા પહેલા Unlock કરો.' : '🔒 Timetable is locked. Unlock first to edit.', 'info');
          return;
        }
        const parts = td.getAttribute('data-tt-edit').split('|');
        const cid = parts[0], dayKey = parts[1], pIdx = Number(parts[2]);
        const curSlot = (rec.grid_data[cid] && rec.grid_data[cid][dayKey] && rec.grid_data[cid][dayKey][pIdx]) || { subject_id: '', teacher_id: '' };

        const subOpts = '<option value="">' + (isGu ? '— ખાલી —' : '— Empty —') + '</option>' +
          (st.subjects || []).map(function (s) { return '<option value="' + esc(s.id) + '"' + (s.id === curSlot.subject_id ? ' selected' : '') + '>' + esc(pickBi(s.name_en, s.name_gu)) + '</option>'; }).join('');
        const trOpts = '<option value="">' + (isGu ? '— શિક્ષક પસંદ કરો —' : '— Select Teacher —') + '</option>' +
          (st.staff || []).filter(function (t) { return !isNonTeachingStaff(t); }).map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === curSlot.teacher_id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('');

        const body =
          '<div class="stack-md">' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'વિષય' : 'Subject') + '</label><select id="tt-cell-sub" class="select-control">' + subOpts + '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'શિક્ષક' : 'Teacher') + '</label><select id="tt-cell-tr" class="select-control">' + trOpts + '</select></div>' +
          '</div>';
        const footer =
          '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
          '<button type="button" id="btn-save-tt-cell" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'લાગુ કરો' : 'Apply') + '</button>';

        global.SS_UI.openModal(dayKey + ' • P' + (dayKey === 'Saturday' ? pIdx : pIdx + 1), body, footer);

        // Auto-pick mapped teacher when subject changes
        document.getElementById('tt-cell-sub').addEventListener('change', function () {
          const m = (st.class_subject_map || []).find(function (x) { return x.class_id === cid && x.subject_id === this.value; }, this);
          if (m && m.teacher_id) document.getElementById('tt-cell-tr').value = m.teacher_id;
        });

        document.getElementById('btn-save-tt-cell').addEventListener('click', function () {
          const pickedSub = document.getElementById('tt-cell-sub').value || '';
          const pickedTr = document.getElementById('tt-cell-tr').value || '';

          // Hard Clash Rule: Block double-booking the same teacher in two classes at the exact same period
          if (pickedTr) {
            const clashClass = (st.classes || []).find(function (otherCls) {
              if (otherCls.id === cid) return false;
              const otherSlot = rec.grid_data && rec.grid_data[otherCls.id] && rec.grid_data[otherCls.id][dayKey] && rec.grid_data[otherCls.id][dayKey][pIdx];
              return otherSlot && otherSlot.teacher_id === pickedTr;
            });
            if (clashClass) {
              global.SS_UI.showToast(
                isGu
                  ? ('❌ શિક્ષક ક્લેશ! આ શિક્ષક આ જ તાસમાં ' + classLabel(clashClass, true) + ' માં પહેલેથી ફાળવેલ છે.')
                  : ('❌ Teacher Clash! This teacher is already assigned to ' + classLabel(clashClass, false) + ' in this exact period.'),
                'error'
              );
              return;
            }
          }

          if (!rec.grid_data[cid]) rec.grid_data[cid] = global.SS_TIMETABLE.createBlankGrid([{ id: cid }])[cid];
          rec.grid_data[cid][dayKey][pIdx] = {
            subject_id: pickedSub,
            teacher_id: pickedTr
          };
          global.SS_STORE.upsertRow('timetables', rec);
          global.SS_UI.closeModal();
          render(container);
        });
      });
    });

    // Printable Teacher-Wise Weekly Workload Statement PDF
    const btnWorkloadPdf = document.getElementById('btn-tt-workload-pdf');
    if (btnWorkloadPdf) {
      btnWorkloadPdf.addEventListener('click', async function () {
        if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
          global.SS_UI.showToast(isGu ? 'PDF એન્જિન લોડ થયું નથી.' : 'PDF engine unavailable.', 'error');
          return;
        }
        const rec = getOrInitTimetableRecord(st);
        const grid = rec.grid_data || {};
        const school = st.school || {};
        const ay = school.academic_year || '2026-27';
        const staffList = (st.staff || []).filter(function (t) { return t.is_active !== false && !isNonTeachingStaff(t); });
        const subMap = {}; (st.subjects || []).forEach(function (s) { subMap[s.id] = s; });
        const clsMap = {}; (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });
        const mfDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

        const rowsHtml = staffList.map(function (tr, idx) {
          let mfCnt = 0, satCnt = 0;
          const subSet = new Set(), clsSet = new Set();
          Object.keys(grid).forEach(function (cid) {
            mfDays.forEach(function (dk) {
              ((grid[cid] && grid[cid][dk]) || []).forEach(function (sl) {
                if (sl && sl.teacher_id === tr.id) {
                  mfCnt++;
                  if (sl.subject_id && subMap[sl.subject_id]) subSet.add(pickBi(subMap[sl.subject_id].name_en, subMap[sl.subject_id].name_gu));
                  if (clsMap[cid]) clsSet.add(classLabel(clsMap[cid], isGu));
                }
              });
            });
            ((grid[cid] && grid[cid].Saturday) || []).forEach(function (sl, pIdx) {
              if (pIdx > 0 && sl && sl.teacher_id === tr.id) {
                satCnt++;
                if (sl.subject_id && subMap[sl.subject_id]) subSet.add(pickBi(subMap[sl.subject_id].name_en, subMap[sl.subject_id].name_gu));
                if (clsMap[cid]) clsSet.add(classLabel(clsMap[cid], isGu));
              }
            });
          });
          const tot = mfCnt + satCnt;
          const lim = Number(tr.weekly_period_limit || 36);
          const ctOf = (st.classes || []).filter(function (c) { return c.class_teacher_id === tr.id; }).map(function (c) { return classLabel(c, isGu); }).join(', ') || '—';
          return '<tr>' +
            '<td><div class="pdf-cell">' + (idx + 1) + '</div></td>' +
            '<td><div class="pdf-cell pdf-cell-left"><strong>' + esc(pickBi(tr.name_en, tr.name_gu)) + '</strong><div style="font-size:8.5px;color:#475569;">' + esc(pickBi(tr.designation_en, tr.designation_gu)) + '</div></div></td>' +
            '<td><div class="pdf-cell">' + esc(ctOf) + '</div></td>' +
            '<td><div class="pdf-cell pdf-cell-left" style="font-size:9px;">' + esc(Array.from(subSet).join(', ') || '—') + '</div></td>' +
            '<td><div class="pdf-cell">' + mfCnt + '</div></td>' +
            '<td><div class="pdf-cell">' + satCnt + '</div></td>' +
            '<td><div class="pdf-cell" style="font-weight:700;color:' + (tot > lim ? '#B91C1C' : '#0F766E') + ';">' + tot + ' / ' + lim + '</div></td>' +
          '</tr>';
        }).join('');

        const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
        const title = isGu ? 'શિક્ષકવાર સાપ્તાહિક તાસ કાર્યભાર પત્રક (Teacher Workload Statement)' : 'TEACHER-WISE WEEKLY WORKLOAD STATEMENT';
        const pageHtml = '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 20px;">' +
          '<div style="text-align:center;border-bottom:2px solid #1E3A5F;padding-bottom:8px;margin-bottom:10px;">' +
            '<div style="font-size:15px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
            '<div style="font-size:10px;color:#475569;">UDISE: ' + esc(school.udise_code || '—') + ' &bull; ' + (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + esc(ay) + '</div>' +
            '<div style="margin-top:5px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10.5px;font-weight:700;">' + esc(title) + '</div>' +
          '</div>' +
          '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
            '<th style="width:5%;"><div class="pdf-cell">#</div></th>' +
            '<th style="width:26%;"><div class="pdf-cell pdf-cell-left">' + (isGu ? 'શિક્ષકનું નામ / હોદ્દો' : 'Teacher / Designation') + '</div></th>' +
            '<th style="width:14%;"><div class="pdf-cell">' + (isGu ? 'વર્ગ શિક્ષક' : 'Class Teacher') + '</div></th>' +
            '<th style="width:25%;"><div class="pdf-cell pdf-cell-left">' + (isGu ? 'ફાળવેલ વિષયો' : 'Subjects Taught') + '</div></th>' +
            '<th style="width:9%;"><div class="pdf-cell">' + (isGu ? 'સોમ-શુક્ર' : 'Mon-Fri') + '</div></th>' +
            '<th style="width:8%;"><div class="pdf-cell">' + (isGu ? 'શનિ' : 'Sat') + '</div></th>' +
            '<th style="width:13%;"><div class="pdf-cell">' + (isGu ? 'કુલ / મર્યાદા' : 'Total / Limit') + '</div></th>' +
          '</tr></thead><tbody>' + (rowsHtml || '<tr><td colspan="7"><div class="pdf-cell">—</div></td></tr>') + '</tbody></table>' +
          '<div style="display:flex;justify-content:flex-end;margin-top:26px;">' +
            '<div style="text-align:center;min-width:170px;border-top:1px solid #334155;padding-top:4px;font-size:10px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી સહી') : (school.principal_desig_en || 'Principal Signature')) + '</div>' +
          '</div>' +
        '</div></div>';

        await global.SS_PDF.renderPagesToPdf([{ label: title, html: pageHtml }], global.SS_PDF.cleanFilename('Teacher_Workload_' + ay) + '.pdf', { orientation: 'portrait' });
      });
    }

    // Staff Service Directory PDF / Excel
    const btnStfPdf = document.getElementById('btn-stf-dir-pdf');
    if (btnStfPdf) btnStfPdf.addEventListener('click', function () {
      exportStaffServicePdf(st, isGu);
    });
    const btnStfXl = document.getElementById('btn-stf-dir-xl');
    if (btnStfXl) btnStfXl.addEventListener('click', function () {
      if (global.SS_EXCEL && global.SS_EXCEL.exportStaffMasterWorkbook) global.SS_EXCEL.exportStaffMasterWorkbook(st, isGu ? 'gu' : 'en');
    });

    // Leaves & Comp-Off (વળતર રજા) Tab Events + Leave Ledger Sub-Tab
    container.querySelectorAll('[data-lv-submode]').forEach(function (b) {
      b.addEventListener('click', function () {
        leaveSubMode = b.getAttribute('data-lv-submode') === 'ledger' ? 'ledger' : 'applications';
        render(container);
      });
    });
    if (activeSubTab === 'leaves' && leaveSubMode === 'ledger' && global.SS_LEAVE_LEDGER) {
      global.SS_LEAVE_LEDGER.bindLedgerEvents(container, st, isGu, function () { render(container); }, function (nextFlt) { leaveStaffFilter = nextFlt; });
    }
    const btnLvAdd = document.getElementById('btn-lv-add');
    if (btnLvAdd) btnLvAdd.addEventListener('click', function () { openLeaveModal(st, isGu, container); });
    ['btn-co-add', 'btn-co-add-2'].forEach(function (cid) {
      const el = document.getElementById(cid);
      if (el) el.addEventListener('click', function () { openCompOffModal(st, isGu, container); });
    });
    container.querySelectorAll('[data-co-use]').forEach(function (b) {
      b.addEventListener('click', function () { openLeaveModal(st, isGu, container, b.getAttribute('data-co-use'), 'CO'); });
    });
    container.querySelectorAll('[data-co-edit]').forEach(function (b) {
      b.addEventListener('click', function () { openCompOffModal(st, isGu, container, b.getAttribute('data-co-edit')); });
    });
    container.querySelectorAll('[data-co-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        const coId = b.getAttribute('data-co-del');
        global.SS_UI.openConfirm(isGu ? 'વળતર રજા જમા નોંધ દૂર કરવી છે?' : 'Delete Comp-Off Credit?', isGu ? 'આ જમા વળતર રજાની નોંધ દૂર થશે.' : 'Remove this earned Comp-Off credit?', function () {
          global.SS_STORE.deleteRow('staff_comp_offs', coId);
          global.SS_UI.showToast(isGu ? 'વળતર રજા નોંધ દૂર થઈ.' : 'Comp-Off removed.', 'info');
          render(container);
        });
      });
    });
    const lvFlt = document.getElementById('lv-staff-flt');
    if (lvFlt) lvFlt.addEventListener('change', function () { leaveStaffFilter = lvFlt.value; render(container); });
    const btnLvRegPdf = document.getElementById('btn-lv-reg-pdf');
    if (btnLvRegPdf) btnLvRegPdf.addEventListener('click', function () {
      const sm = {}; (st.staff || []).forEach(function (t) { sm[t.id] = t; });
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportLeaveRegisterPdf(st.staff_leaves || [], sm, st.school, isGu ? 'gu' : 'en');
    });
    container.querySelectorAll('[data-lv-pdf]').forEach(function (b) {
      b.addEventListener('click', function () {
        const lv = (st.staff_leaves || []).find(function (x) { return x.id === b.getAttribute('data-lv-pdf'); });
        if (!lv) return;
        const t = (st.staff || []).find(function (x) { return x.id === lv.staff_id; });
        const inc = lv.incharge_staff_id ? (st.staff || []).find(function (x) { return x.id === lv.incharge_staff_id; }) : null;
        const usedBefore = Math.max(0, computeClUsed(st, lv.staff_id) - (lv.leave_type === 'CL' ? Number(lv.days_count || 0) : 0));
        const coCur = computeCompOffStats(st, lv.staff_id);
        const coStats = {
          earned: coCur.earned,
          usedBefore: Math.max(0, Math.round((coCur.used - (lv.leave_type === 'CO' ? Number(lv.days_count || 0) : 0)) * 10) / 10)
        };
        if (global.SS_V2_PDF) global.SS_V2_PDF.exportLeaveApplicationPdf(lv, t, inc, usedBefore, st.school, isGu ? 'gu' : 'en', coStats);
      });
    });
    container.querySelectorAll('[data-lv-sync]').forEach(function (b) {
      b.addEventListener('click', function () {
        const lv = (st.staff_leaves || []).find(function (x) { return x.id === b.getAttribute('data-lv-sync'); });
        if (!lv) return;
        const n = syncLeaveToStaffMuster(st, lv);
        global.SS_UI.showToast(isGu ? (n + ' દિવસ સ્ટાફ હાજરી મસ્ટરમાં સિંક થયા!') : ('Synced ' + n + ' day(s) to Staff Muster!'), 'success');
      });
    });
    container.querySelectorAll('[data-lv-proxy]').forEach(function (b) {
      b.addEventListener('click', function () {
        const lv = (st.staff_leaves || []).find(function (x) { return x.id === b.getAttribute('data-lv-proxy'); });
        if (!lv) return;
        const dt = String(lv.from_date || '').slice(0, 10);
        const detected = global.SS_TIMETABLE ? global.SS_TIMETABLE.detectAbsentStaffForDate(st, dt) : [];
        const merged = Array.from(new Set(detected.concat([lv.staff_id])));
        openProxyForDate(dt, merged, { autoGenerate: true, fromRoute: '' });
      });
    });
    container.querySelectorAll('[data-lv-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        const lid = b.getAttribute('data-lv-del');
        global.SS_UI.openConfirm(isGu ? 'રજા અરજી દૂર કરવી છે?' : 'Delete Leave Record?', isGu ? 'આ રજા અરજી કાયમ માટે દૂર થશે.' : 'Permanently remove this leave entry?', function () {
          global.SS_STORE.deleteRow('staff_leaves', lid);
          global.SS_UI.showToast(isGu ? 'રજા અરજી દૂર થઈ.' : 'Deleted.', 'info');
          render(container);
        });
      });
    });

    // Trainings Tab Events
    const btnTrnAdd = document.getElementById('btn-trn-add');
    if (btnTrnAdd) btnTrnAdd.addEventListener('click', function () { openTrainingModal(st, isGu, container); });
    const trnFlt = document.getElementById('trn-staff-flt');
    if (trnFlt) trnFlt.addEventListener('change', function () { trainStaffFilter = trnFlt.value; render(container); });
    const btnTrnPdf = document.getElementById('btn-trn-pdf');
    if (btnTrnPdf) btnTrnPdf.addEventListener('click', function () {
      const sm = {}; (st.staff || []).forEach(function (t) { sm[t.id] = t; });
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportTrainingRegisterPdf(st.staff_trainings || [], sm, st.school, isGu ? 'gu' : 'en');
    });
    container.querySelectorAll('[data-trn-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        const tid = b.getAttribute('data-trn-del');
        global.SS_UI.openConfirm(isGu ? 'તાલીમ નોંધ દૂર કરવી છે?' : 'Delete Training?', isGu ? 'આ તાલીમ નોંધ કાયમ માટે દૂર થશે.' : 'Remove this training log?', function () {
          global.SS_STORE.deleteRow('staff_trainings', tid);
          global.SS_UI.showToast(isGu ? 'તાલીમ નોંધ દૂર થઈ.' : 'Deleted.', 'info');
          render(container);
        });
      });
    });

    // Timetable Submode (Grid vs Auto-Proxy) & Lock Toggle
    container.querySelectorAll('[data-tt-submode]').forEach(function (b) {
      b.addEventListener('click', function () { ttSubMode = b.getAttribute('data-tt-submode'); render(container); });
    });
    const btnLockTt = document.getElementById('btn-tt-lock-toggle');
    if (btnLockTt) {
      btnLockTt.addEventListener('click', function () {
        const rec = getOrInitTimetableRecord(st);
        const nextLock = !rec.is_locked;
        rec.is_locked = nextLock;
        rec.locked_at = nextLock ? new Date().toISOString() : null;
        global.SS_STORE.upsertRow('timetables', rec);
        global.SS_UI.showToast(nextLock ? (isGu ? '🔒 ટાઇમટેબલ ફાઇનલ લોક થયું!' : '🔒 Timetable locked as final!') : (isGu ? '🔓 ટાઇમટેબલ અનલોક થયું.' : '🔓 Timetable unlocked.'), 'info');
        render(container);
      });
    }

    // Auto-Proxy Controls
    const prxDateInp = document.getElementById('prx-date-inp');
    if (prxDateInp) {
      prxDateInp.addEventListener('change', function () {
        proxyDateIso = prxDateInp.value || proxyDateIso;
        proxyLoadedDate = '';
        render(container);
      });
    }
    container.querySelectorAll('[data-prx-toggle-abs]').forEach(function (b) {
      b.addEventListener('click', function () {
        const tid = b.getAttribute('data-prx-toggle-abs');
        if (proxyAbsentIds.includes(tid)) proxyAbsentIds = proxyAbsentIds.filter(function (x) { return x !== tid; });
        else proxyAbsentIds.push(tid);
        render(container);
      });
    });
    const btnPullMuster = document.getElementById('btn-prx-pull-muster');
    if (btnPullMuster) {
      btnPullMuster.addEventListener('click', function () {
        proxyAbsentIds = global.SS_TIMETABLE.detectAbsentStaffForDate(st, proxyDateIso);
        global.SS_UI.showToast(isGu ? (proxyAbsentIds.length + ' ગેરહાજર/રજા શિક્ષકો મળ્યા.') : ('Detected ' + proxyAbsentIds.length + ' absent/on-leave staff.'), 'info');
        render(container);
      });
    }
    const btnPrxGen = document.getElementById('btn-prx-autogen');
    if (btnPrxGen) {
      btnPrxGen.addEventListener('click', function () {
        if (!proxyAbsentIds.length) {
          global.SS_UI.showToast(isGu ? 'ઓછામાં ઓછો 1 ગેરહાજર શિક્ષક પસંદ કરો.' : 'Select at least 1 absent teacher.', 'error');
          return;
        }
        const rec = getOrInitTimetableRecord(st);
        const res = global.SS_TIMETABLE.generateAutoProxies(st, rec, proxyDateIso, proxyAbsentIds);
        if (!res.ok) { global.SS_UI.showToast(res.error, 'error'); return; }
        proxyDraftArrs = res.arrangements;
        global.SS_UI.showToast(isGu ? (proxyDraftArrs.length + ' અવેજી તાસ આપમેળે ગોઠવાયા!') : ('Auto-arranged ' + proxyDraftArrs.length + ' proxy period(s)!'), 'success');
        render(container);
      });
    }
    container.querySelectorAll('.prx-assign-sel').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const idx = Number(sel.getAttribute('data-idx'));
        if (proxyDraftArrs[idx]) proxyDraftArrs[idx].proxy_teacher_id = sel.value || '';
      });
    });
    const prxNotesEl = document.getElementById('prx-notes-inp');
    if (prxNotesEl) prxNotesEl.addEventListener('input', function () { proxyDraftNotes = prxNotesEl.value; });

    function buildProxyPayload() {
      const existing = (st.tt_proxies || []).find(function (p) { return String(p.proxy_date || '').slice(0, 10) === proxyDateIso; });
      return {
        id: existing ? existing.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        proxy_date: proxyDateIso,
        day_key: global.SS_TIMETABLE.getDayKeyFromIso(proxyDateIso),
        absent_staff_ids: proxyAbsentIds.slice(),
        arrangements: proxyDraftArrs.slice(),
        notes: (proxyDraftNotes || '').trim()
      };
    }

    const btnPrxSave = document.getElementById('btn-prx-save');
    if (btnPrxSave) {
      btnPrxSave.addEventListener('click', function () {
        global.SS_STORE.upsertRow('tt_proxies', buildProxyPayload());
        global.SS_UI.showToast(isGu ? 'પ્રોક્સી વ્યવસ્થા સેવ થઈ!' : 'Proxy arrangement saved!', 'success');
      });
    }
    const btnPrxPdf = document.getElementById('btn-prx-pdf');
    if (btnPrxPdf) {
      btnPrxPdf.addEventListener('click', function () {
        const rec = getOrInitTimetableRecord(st);
        const payload = buildProxyPayload();
        if (global.SS_V2_PDF) global.SS_V2_PDF.exportDailyProxySlipPdf(payload, st, rec, st.school, isGu ? 'gu' : 'en');
      });
    }
    const btnPrxBackAtt = document.getElementById('btn-prx-back-att');
    if (btnPrxBackAtt) {
      btnPrxBackAtt.addEventListener('click', function () {
        proxyReturnRoute = '';
        if (global.SS_MOD_ATTENDANCE && typeof global.SS_MOD_ATTENDANCE.openForClass === 'function') {
          global.SS_MOD_ATTENDANCE.openForClass('', 'staff');
        } else if (global.SS_UI) {
          global.SS_UI.navigateTo('attendance', true);
        }
      });
    }

    function buildProxyWaText() {
      const ctx = global.SS_TIMETABLE.buildContext(st);
      const lines = [
        '🔄 ' + (isGu ? 'દૈનિક અવેજી (પ્રોક્સી) વ્યવસ્થા — ' : 'Daily Proxy Arrangement — ') + proxyDateIso,
        (isGu ? 'ગેરહાજર: ' : 'Absent: ') + proxyAbsentIds.map(function (tid) { const t = ctx.staffById[tid]; return t ? pickBi(t.name_en, t.name_gu) : '—'; }).join(', '),
        ''
      ];
      proxyDraftArrs.forEach(function (ar) {
        const cls = ctx.clsById[ar.class_id];
        const prx = ctx.staffById[ar.proxy_teacher_id];
        lines.push('• ' + (ar.period_label || ('P' + (ar.period_idx + 1))) + ' | ' + (cls ? classLabel(cls, isGu) : '') + ' → ' + (prx ? pickBi(prx.name_en, prx.name_gu) : '—'));
      });
      if (proxyDraftNotes && proxyDraftNotes.trim()) {
        lines.push('', (isGu ? 'નોંધ: ' : 'Note: ') + proxyDraftNotes.trim());
      }
      return lines.join('\n');
    }

    const btnPrxWa = document.getElementById('btn-prx-wa');
    if (btnPrxWa) {
      btnPrxWa.addEventListener('click', async function () {
        const txt = buildProxyWaText();
        if (navigator.clipboard) {
          try {
            await navigator.clipboard.writeText(txt);
            global.SS_UI.showToast(isGu ? '📋 પ્રોક્સી યાદી WhatsApp માટે કોપી થઈ!' : '📋 Proxy list copied!', 'success');
          } catch (e) { /* ignore */ }
        }
      });
    }

    const btnPrxWaShare = document.getElementById('btn-prx-wa-share');
    if (btnPrxWaShare) {
      btnPrxWaShare.addEventListener('click', function () {
        const txt = buildProxyWaText();
        window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank', 'noopener,noreferrer');
      });
    }

  }

  function openTimetableForClass(classId) {
    viewMode = 'section';
    activeSubTab = 'timetable';
    ttSubMode = 'grid';
    ttViewClassId = classId || 'all';
    proxyReturnRoute = '';
    if (global.SS_UI && typeof global.SS_UI.navigateTo === 'function') {
      global.SS_UI.navigateTo('staff', true);
    }
  }

  function openProxyForDate(dateIso, absentStaffIds, opts) {
    const o = opts || {};
    const st = global.SS_STORE.getState();
    const today = global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10);
    const dt = String(dateIso || today).slice(0, 10);

    viewMode = 'section';
    activeSubTab = 'timetable';
    ttSubMode = 'proxy';
    proxyDateIso = dt;
    proxyLoadedDate = dt;
    proxyReturnRoute = o.fromRoute || '';

    if (st) {
      const saved = (st.tt_proxies || []).find(function (p) { return String(p.proxy_date || '').slice(0, 10) === dt; });
      const incoming = Array.isArray(absentStaffIds) && absentStaffIds.length
        ? Array.from(new Set(absentStaffIds.filter(Boolean)))
        : (global.SS_TIMETABLE ? global.SS_TIMETABLE.detectAbsentStaffForDate(st, dt) : []);

      proxyAbsentIds = incoming.slice();
      proxyDraftNotes = saved ? (saved.notes || '') : '';

      const savedIds = saved && Array.isArray(saved.absent_staff_ids) ? saved.absent_staff_ids.slice().sort().join(',') : '';
      const curIds = proxyAbsentIds.slice().sort().join(',');

      if (saved && Array.isArray(saved.arrangements) && saved.arrangements.length && savedIds === curIds) {
        proxyDraftArrs = saved.arrangements.map(function (x) { return Object.assign({}, x); });
      } else if (o.autoGenerate !== false && proxyAbsentIds.length > 0 && global.SS_TIMETABLE) {
        const dayKey = global.SS_TIMETABLE.getDayKeyFromIso(dt);
        if (dayKey !== 'Sunday') {
          const rec = getOrInitTimetableRecord(st);
          const res = global.SS_TIMETABLE.generateAutoProxies(st, rec, dt, proxyAbsentIds);
          proxyDraftArrs = (res && res.ok && Array.isArray(res.arrangements)) ? res.arrangements : [];
        } else {
          proxyDraftArrs = [];
        }
      } else {
        proxyDraftArrs = [];
      }
    }

    if (global.SS_UI && typeof global.SS_UI.navigateTo === 'function') {
      global.SS_UI.navigateTo('staff', true);
    }
  }

  global.SS_MOD_STAFF = { render, resolveExamRule, openTimetableForClass, openProxyForDate };
})(window);
