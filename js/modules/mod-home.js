/* ==========================================================================
   MODULE 1: HOME OVERVIEW DASHBOARD — COMPACT, BALANCED & ZERO DEAD SPACE
   ========================================================================== */
(function (global) {
  'use strict';

  function renderHome(container) {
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

    const modulesList = [
      { id: 'attendance', icon: '✅',  bg: '#DCFCE7', title: t('navAttendance'), desc: t('modAttendanceDesc') },
      { id: 'class_mgmt', icon: '🏫',  bg: '#E0F2FE', title: t('navClassMgmt'),  desc: t('modClassMgmtDesc') },
      { id: 'staff',      icon: '👨‍🏫', bg: '#E6FAF7', title: t('navStaff'),      desc: t('modStaffDesc') },
      { id: 'gr',      icon: '🗂️',  bg: '#EFF6FF', title: t('navGr'),      desc: t('modGrDesc') },
      { id: 'exam',    icon: '📝',  bg: '#FEF3C7', title: t('navExam'),    desc: t('modExamDesc') },
      { id: 'result',  icon: '🏆',  bg: '#F0FDF4', title: t('navResult'),  desc: t('modResultDesc') },
      { id: 'finance',    icon: '💰',  bg: '#ECFDF5', title: t('navFinance'),   desc: t('modFinanceDesc') },
      { id: 'committees', icon: '🤝',  bg: '#FFF7ED', title: t('navCommittees'), desc: t('modCommitteesDesc') },
      { id: 'activities', icon: '🎉',  bg: '#FDF2F8', title: t('navActivities'), desc: t('modActivitiesDesc') },
      { id: 'omr',        icon: '📷',  bg: '#ECFEFF', title: t('navOmr'),        desc: t('modOmrDesc') },
      { id: 'principal',  icon: '🎖️',  bg: '#FEF3C7', title: t('navPrincipal'), desc: t('modPrincipalDesc') },
      { id: 'reports',    icon: '📄',  bg: '#F5F3FF', title: t('navReports'),   desc: t('modReportsDesc') },
      { id: 'setting', icon: '⚙️',  bg: '#EEF4FA', title: t('navSetting'), desc: t('modSettingDesc') }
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
            '<div class="module-cards-grid">' +
              modulesList.map(function (m) {
                return '<button type="button" class="module-hub-card" data-nav="' + m.id + '">' +
                  '<span class="module-hub-icon" style="background:' + m.bg + ';">' + m.icon + '</span>' +
                  '<div><div class="module-hub-title">' + esc(m.title) + '</div><div class="module-hub-desc">' + esc(m.desc) + '</div></div>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  global.SS_MOD_HOME = { render: renderHome };
})(window);
