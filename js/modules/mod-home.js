/* ==========================================================================
   MODULE 1: HOME OVERVIEW DASHBOARD — COMPACT, BALANCED & ZERO DEAD SPACE
   ========================================================================== */
(function (global) {
  'use strict';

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

  function renderHome(container) {
    ensureUnifiedTileStyles();
    const { t, esc, pickBi } = global.SS_I18N;
    const st = global.SS_STORE.getState();
    if (!st) return;

    const school = st.school || {};
    const students = Array.isArray(st.students) ? st.students : [];
    const staff = Array.isArray(st.staff) ? st.staff : [];
    const classes = Array.isArray(st.classes) ? st.classes : [];
    const subjects = Array.isArray(st.subjects) ? st.subjects : [];
    const csm = Array.isArray(st.class_subject_map) ? st.class_subject_map : [];
    const examPlans = Array.isArray(st.res_exam_plans) ? st.res_exam_plans : [];
    const marks = Array.isArray(st.res_marks) ? st.res_marks : [];

    const activeStudents = students.filter(function (s) { return s.status === 'active'; });
    const draftCount = students.filter(function (s) { return s.status === 'draft'; }).length;
    const lcCount = students.filter(function (s) { return s.status === 'lc_issued'; }).length;

    // Category x Gender Counts (Active GR)
    const cats = ['GEN', 'SC', 'ST', 'OBC'];
    const catMap = { GEN: { b: 0, g: 0, t: 0 }, SC: { b: 0, g: 0, t: 0 }, ST: { b: 0, g: 0, t: 0 }, OBC: { b: 0, g: 0, t: 0 } };
    let totalBoys = 0;
    let totalGirls = 0;

    // Standard-wise Counts (9-12)
    const stds = ['9', '10', '11', '12'];
    const stdMap = { '9': { b: 0, g: 0, t: 0 }, '10': { b: 0, g: 0, t: 0 }, '11': { b: 0, g: 0, t: 0 }, '12': { b: 0, g: 0, t: 0 } };

    activeStudents.forEach(function (s) {
      const c = catMap[s.category] ? s.category : 'GEN';
      catMap[c].t += 1;
      if (s.gender === 'Boy') { catMap[c].b += 1; totalBoys += 1; }
      else if (s.gender === 'Girl') { catMap[c].g += 1; totalGirls += 1; }

      const stdKey = String(s.standard || '');
      if (stdMap[stdKey]) {
        stdMap[stdKey].t += 1;
        if (s.gender === 'Boy') stdMap[stdKey].b += 1;
        else if (s.gender === 'Girl') stdMap[stdKey].g += 1;
      }
    });

    const totalGendered = totalBoys + totalGirls;
    const boysPct = totalGendered > 0 ? Math.round((totalBoys / totalGendered) * 100) : 50;
    const girlsPct = totalGendered > 0 ? (100 - boysPct) : 50;

    // Exam terms readiness
    const hasTerm = function (examType) {
      return examPlans.some(function (p) { return p.exam_type === examType; }) ||
             marks.some(function (m) { return m.exam_type === examType; });
    };
    const termStates = [
      { key: 'term1',  label: t('term1Short'),  ready: hasTerm('term1') },
      { key: 'term2',  label: t('term2Short'),  ready: hasTerm('term2') },
      { key: 'annual', label: t('annualShort'), ready: hasTerm('annual') }
    ];

    const expectedEntries = activeStudents.length > 0 && csm.length > 0
      ? activeStudents.reduce(function (sum, stu) {
          return sum + csm.filter(function (m) { return m.class_id === stu.class_id; }).length;
        }, 0)
      : 0;
    const enteredCount = marks.length;
    const marksPct = expectedEntries > 0 ? Math.min(100, Math.round((enteredCount / expectedEntries) * 100)) : 0;

    const schoolDisplayName = pickBi(school.school_name_en, school.school_name_gu, t('appTitle'));

    const isGu = global.SS_I18N.getLang() === 'gu';
    const toursCnt = Array.isArray(st.school_tours) ? st.school_tours.length : 0;
    const modulesList = [
      { id: 'attendance', icon: '✅',  color: '#15803D', title: t('navAttendance'), pill: isGu ? 'દૈનિક હાજરી' : 'Daily Roll Call' },
      { id: 'class_mgmt', icon: '🏫',  color: '#0369A1', title: t('navClassMgmt'),  pill: classes.length + (isGu ? ' વર્ગ' : ' Classes') },
      { id: 'staff',      icon: '👨‍🏫', color: '#0F766E', title: t('navStaff'),      pill: staff.length + (isGu ? ' સ્ટાફ' : ' Staff') },
      { id: 'gr',         icon: '🗂️',  color: '#1E3A5F', title: t('navGr'),         pill: activeStudents.length + (isGu ? ' વિદ્યાર્થી' : ' Students') },
      { id: 'exam',       icon: '📝',  color: '#D97706', title: t('navExam'),       pill: examPlans.length + '/3 ' + (isGu ? 'સત્ર' : 'Terms') },
      { id: 'result',     icon: '🏆',  color: '#2563EB', title: t('navResult'),     pill: marksPct + '% ' + (isGu ? 'એન્ટ્રી' : 'Entered') },
      { id: 'finance',    icon: '💰',  color: '#047857', title: t('navFinance'),    pill: isGu ? '૩ ખાતા & બિલ' : '3 Accounts' },
      { id: 'committees', icon: '🤝',  color: '#C2410C', title: t('navCommittees'), pill: isGu ? 'SMC & બાળ સમિતિ' : 'SMC & Bal Samiti' },
      { id: 'tour',       icon: '🚌',  color: '#0D9488', title: isGu ? 'શાળા પ્રવાસ' : 'School Tours', pill: toursCnt + (isGu ? ' પ્રવાસ' : ' Tours') },
      { id: 'activities', icon: '🎉',  color: '#BE123C', title: t('navActivities'), pill: (st.act_events || []).length + (isGu ? ' પ્રવૃત્તિ' : ' Events') },
      { id: 'omr',        icon: '📷',  color: '#4F46E5', title: t('navOmr'),        pill: (st.omr_tests || []).length + (isGu ? ' ટેસ્ટ' : ' Tests') },
      { id: 'principal',  icon: '🎖️',  color: '#B45309', title: t('navPrincipal'),  pill: isGu ? 'નોટિસ & રજીસ્ટર' : 'Office Desk' },
      { id: 'reports',    icon: '📄',  color: '#7C3AED', title: t('navReports'),    pill: 'A4 PDF & Excel' },
      { id: 'setting',    icon: '⚙️',  color: '#334155', title: t('navSetting'),    pill: school.academic_year || '2026-27' }
    ];

    container.innerHTML =
      '<div class="stack-lg">' +
        // 1. Compact Shala Pravas Style Hero Banner (Desktop Full CTA, Mobile Compact Pill)
        '<div class="hero-banner">' +
          '<svg class="hero-bg-art" width="150" height="90" viewBox="0 0 150 90" fill="none" aria-hidden="true">' +
            '<rect x="18" y="46" width="18" height="44" rx="5" fill="#FFFFFF"/>' +
            '<rect x="46" y="30" width="18" height="60" rx="5" fill="#5EEAD4"/>' +
            '<rect x="74" y="18" width="18" height="72" rx="5" fill="#FFFFFF"/>' +
            '<rect x="102" y="8" width="18" height="82" rx="5" fill="#FBBF24"/>' +
          '</svg>' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>🏫</span><span>' + esc(schoolDisplayName) + '</span></h2>' +
                '<p class="hero-banner-sub">' + esc(t('heroSubtitle')) + '</p>' +
              '</div>' +
              '<button type="button" class="btn btn-white-hero hero-cta-desktop" data-nav="setting">⚙️ ' + esc(t('heroCtaSetup')) + '</button>' +
              '<button type="button" class="hero-cta-mobile" data-nav="setting">⚙️ ' + esc(t('heroCtaShort')) + '</button>' +
            '</div>' +
            '<div class="hero-pills-row">' +
              '<span class="hero-chip">' + esc(t('chipOfflineReady')) + '</span>' +
              '<span class="hero-chip">' + esc(school.pin_enabled ? t('chipPinOn') : t('chipPinOff')) + '</span>' +
              '<span class="hero-chip">' + esc(t('academicYear')) + ': ' + esc(school.academic_year || '2026-27') + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // 2. 4 Colourful Clickable KPI Cards
        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card accent-navy" data-nav="gr">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiStudents')) + '</span><span class="kpi-emoji-badge kpi-bg-navy">🗂️</span></div>' +
            '<div class="kpi-value">' + activeStudents.length + '</div>' +
            '<div class="kpi-sub">' + esc(activeStudents.length === 0 && draftCount === 0 && lcCount === 0 ? t('kpiStudentsEmpty') : t('kpiStudentsSub', { draft: draftCount, lc: lcCount })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card accent-teal" data-nav="staff">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiClassesStaff')) + '</span><span class="kpi-emoji-badge kpi-bg-teal">👨‍🏫</span></div>' +
            '<div class="kpi-value">' + classes.length + '</div>' +
            '<div class="kpi-sub">' + esc(classes.length === 0 && staff.length === 0 ? t('kpiClassesEmpty') : t('kpiClassesStaffSub', { staff: staff.length, subjects: subjects.length })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card accent-blue" data-nav="result">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiMarksProgress')) + '</span><span class="kpi-emoji-badge kpi-bg-blue">🏆</span></div>' +
            '<div class="kpi-value">' + marksPct + '%</div>' +
            '<div class="kpi-sub">' + esc(t('kpiMarksProgressSub', { entered: enteredCount, expected: expectedEntries })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card accent-amber" data-nav="exam">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiExamReadiness')) + '</span><span class="kpi-emoji-badge kpi-bg-amber">📝</span></div>' +
            '<div class="kpi-value">' + examPlans.length + ' / 3</div>' +
            '<div class="kpi-sub">' + esc(t('kpiExamReadinessSub', { plans: examPlans.length })) + '</div>' +
          '</button>' +
        '</div>' +

        // 3. Quick Actions Row (ઝડપી કાર્યો)
        '<div class="card">' +
          '<div class="card-pad stack-md">' +
            '<h3 class="card-title"><span>⚡</span><span>' + esc(t('quickActionsTitle')) + '</span></h3>' +
            '<div class="quick-actions-wrap">' +
              '<button type="button" class="qa-btn qa-btn-navy" data-nav="attendance"><span>✅</span><span>' + esc(t('qaAttendance')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-navy" data-nav="gr"><span>🗂️</span><span>' + esc(t('qaAddStudent')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-teal" data-nav="result"><span>🏆</span><span>' + esc(t('qaEnterMarks')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="exam"><span>📝</span><span>' + esc(t('qaExamPlan')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="staff"><span>👨‍🏫</span><span>' + esc(t('qaStaffSubject')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="staff"><span>📅</span><span>' + esc(t('qaTimetable')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="class_mgmt"><span>🏫</span><span>' + esc(t('qaClassMgmt')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="finance"><span>💰</span><span>' + esc(t('qaFinance')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="committees"><span>🤝</span><span>' + esc(t('qaCommittees')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="activities"><span>🎉</span><span>' + esc(t('qaActivities')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="tour"><span>🚌</span><span>' + esc(isGu ? 'શાળા પ્રવાસ' : 'School Tours') + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="omr"><span>📷</span><span>' + esc(t('qaOmr')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="principal"><span>🎖️</span><span>' + esc(t('qaPrincipal')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="reports"><span>📄</span><span>' + esc(t('qaReports')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="setting"><span>🏫</span><span>' + esc(t('qaSettings')) + '</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // 4. Balanced 2-Column Insights (Zero Blank Space: Category+Gender Ratio & Class Strength+Exam Terms)
        '<div class="grid-2">' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📊</span><span>' + esc(t('catCardTitle')) + '</span></h3><p class="card-subtitle">' + esc(t('catCardSub')) + '</p></div>' +
              '<button type="button" class="btn btn-soft btn-sm" data-nav="gr">' + esc(t('openLabel')) + '</button>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="cat-mini-grid">' +
                cats.map(function (c) {
                  return '<div class="cat-mini-box">' +
                    '<div class="cat-mini-head"><span>' + c + '</span></div>' +
                    '<div class="cat-mini-val">' + catMap[c].t + '</div>' +
                    '<div class="cat-mini-split">' + esc(t('boysShort')) + ': <strong>' + catMap[c].b + '</strong> &bull; ' + esc(t('girlsShort')) + ': <strong>' + catMap[c].g + '</strong></div>' +
                  '</div>';
                }).join('') +
              '</div>' +
              '<div class="card-summary-strip">' +
                '<div class="ratio-meta-row">' +
                  '<span>👦 ' + esc(t('boysShort')) + ': <strong>' + totalBoys + '</strong> &bull; 👧 ' + esc(t('girlsShort')) + ': <strong>' + totalGirls + '</strong></span>' +
                  '<span class="badge badge-navy">' + esc(t('totalActiveLabel')) + ': ' + activeStudents.length + '</span>' +
                '</div>' +
                '<div class="ratio-bar-track" aria-hidden="true">' +
                  '<div class="ratio-bar-boys" style="width:' + (totalGendered > 0 ? boysPct : 0) + '%;"></div>' +
                  '<div class="ratio-bar-girls" style="width:' + (totalGendered > 0 ? girlsPct : 0) + '%;"></div>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🏫</span><span>' + esc(t('classStrengthTitle')) + '</span></h3><p class="card-subtitle">' + esc(t('classStrengthSub')) + '</p></div>' +
              '<button type="button" class="btn btn-soft btn-sm" data-nav="staff">' + esc(t('openLabel')) + '</button>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="cat-mini-grid">' +
                stds.map(function (sd) {
                  return '<div class="cat-mini-box">' +
                    '<div class="cat-mini-head"><span>' + esc(t('stdPrefix')) + ' ' + sd + '</span></div>' +
                    '<div class="cat-mini-val">' + stdMap[sd].t + '</div>' +
                    '<div class="cat-mini-split">' + esc(t('boysShort')) + ': <strong>' + stdMap[sd].b + '</strong> &bull; ' + esc(t('girlsShort')) + ': <strong>' + stdMap[sd].g + '</strong></div>' +
                  '</div>';
                }).join('') +
              '</div>' +
              '<div class="card-summary-strip">' +
                '<div class="term-status-row">' +
                  termStates.map(function (ts) {
                    return '<div class="term-status-chip ' + (ts.ready ? 'ready' : '') + '">' +
                      '<span class="term-status-name">' + esc(ts.label) + '</span>' +
                      '<span class="term-status-val">' + esc(ts.ready ? t('termReady') : t('termPending')) + '</span>' +
                    '</div>';
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // 5. Main App Modules Directory (એપના મુખ્ય વિભાગો)
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🧩</span><span>' + esc(t('mainSectionsTitle')) + '</span></h3><p class="card-subtitle">' + esc(t('mainSectionsSub')) + '</p></div>' +
          '</div>' +
          '<div class="card-pad">' +
            '<div class="ss-hub-grid">' +
              modulesList.map(function (m) {
                return '<button type="button" class="ss-hub-tile" data-nav="' + m.id + '">' +
                  '<div class="ss-hub-circle" style="background:' + m.color + ';">' + m.icon + '</div>' +
                  '<div class="ss-hub-name">' + esc(m.title) + '</div>' +
                  '<div class="ss-hub-pill">' + esc(m.pill) + '</div>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  global.SS_MOD_HOME = { render: renderHome };
})(window);
