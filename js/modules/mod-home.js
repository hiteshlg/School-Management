/* ==========================================================================
   MODULE 1: HOME OVERVIEW DASHBOARD — SHALA PRAVAS VISUAL STANDARD
   Hero Banner + 4 Colourful KPIs + ઝડપી કાર્યો + Setup Checklist + 7 Modules Hub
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

    const hasProfile = Boolean((school.school_name_en && school.school_name_en.trim()) || (school.school_name_gu && school.school_name_gu.trim()));
    const hasAcademics = classes.length > 0 && subjects.length > 0;
    const hasStudents = activeStudents.length > 0;
    const hasExamPlan = examPlans.length > 0;
    const hasMarks = marks.length > 0;

    const steps = [
      { id: 'setting', done: hasProfile,   title: t('step1Title'), desc: t('step1Desc') },
      { id: 'staff',   done: hasAcademics, title: t('step2Title'), desc: t('step2Desc') },
      { id: 'gr',      done: hasStudents,  title: t('step3Title'), desc: t('step3Desc') },
      { id: 'exam',    done: hasExamPlan,  title: t('step4Title'), desc: t('step4Desc') },
      { id: 'result',  done: hasMarks,     title: t('step5Title'), desc: t('step5Desc') }
    ];

    const doneCount = steps.filter(function (s) { return s.done; }).length;
    const pctDone = Math.round((doneCount / steps.length) * 100);

    // Category x Gender Counts (Active GR)
    const cats = ['GEN', 'SC', 'ST', 'OBC'];
    const catMap = { GEN: { b: 0, g: 0, t: 0 }, SC: { b: 0, g: 0, t: 0 }, ST: { b: 0, g: 0, t: 0 }, OBC: { b: 0, g: 0, t: 0 } };
    activeStudents.forEach(function (s) {
      const c = catMap[s.category] ? s.category : 'GEN';
      catMap[c].t += 1;
      if (s.gender === 'Boy') catMap[c].b += 1;
      else if (s.gender === 'Girl') catMap[c].g += 1;
    });

    const expectedEntries = activeStudents.length > 0 && csm.length > 0
      ? activeStudents.reduce(function (sum, stu) {
          return sum + csm.filter(function (m) { return m.class_id === stu.class_id; }).length;
        }, 0)
      : 0;
    const enteredCount = marks.length;
    const marksPct = expectedEntries > 0 ? Math.min(100, Math.round((enteredCount / expectedEntries) * 100)) : 0;

    const schoolDisplayName = pickBi(school.school_name_en, school.school_name_gu, t('appTitle'));

    const modulesList = [
      { id: 'staff',   icon: '👨‍🏫', bg: '#E6FAF7', title: t('navStaff'),   desc: t('modStaffDesc') },
      { id: 'gr',      icon: '🎒',  bg: '#EFF6FF', title: t('navGr'),      desc: t('modGrDesc') },
      { id: 'exam',    icon: '📝',  bg: '#FEF3C7', title: t('navExam'),    desc: t('modExamDesc') },
      { id: 'result',  icon: '🏆',  bg: '#F0FDF4', title: t('navResult'),  desc: t('modResultDesc') },
      { id: 'reports', icon: '📄',  bg: '#F5F3FF', title: t('navReports'), desc: t('modReportsDesc') },
      { id: 'setting', icon: '⚙️',  bg: '#EEF4FA', title: t('navSetting'), desc: t('modSettingDesc') }
    ];

    container.innerHTML =
      '<div class="stack-lg">' +
        // 1. Shala Pravas Style Hero Banner
        '<div class="hero-banner">' +
          '<div style="min-width:0;flex:1;">' +
            '<h2 class="hero-banner-title"><span>🏫</span><span>' + esc(schoolDisplayName) + '</span></h2>' +
            '<p class="hero-banner-sub">' + esc(t('heroSubtitle')) + '</p>' +
            '<div class="hero-pills-row">' +
              '<span class="hero-chip">' + esc(t('chipOfflineReady')) + '</span>' +
              '<span class="hero-chip">' + esc(school.pin_enabled ? t('chipPinOn') : t('chipPinOff')) + '</span>' +
              '<span class="hero-chip">' + esc(t('academicYear')) + ': ' + esc(school.academic_year || '2026-27') + '</span>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="btn btn-white-hero" data-nav="setting">' + esc(t('heroCtaSetup')) + '</button>' +
        '</div>' +

        // 2. 4 Colourful Clickable KPI Cards
        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card accent-navy" data-nav="gr">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiStudents')) + '</span><span class="kpi-emoji-badge kpi-bg-navy">🎒</span></div>' +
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

        // 3. Quick Actions Row (ઝડપી કાર્યો — Shala Pravas Style)
        '<div class="card">' +
          '<div class="card-pad stack-md">' +
            '<h3 class="card-title"><span>⚡</span><span>' + esc(t('quickActionsTitle')) + '</span></h3>' +
            '<div class="quick-actions-wrap">' +
              '<button type="button" class="qa-btn qa-btn-navy" data-nav="gr"><span>🎒</span><span>' + esc(t('qaAddStudent')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-teal" data-nav="result"><span>🏆</span><span>' + esc(t('qaEnterMarks')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="exam"><span>📝</span><span>' + esc(t('qaExamPlan')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="staff"><span>👨‍🏫</span><span>' + esc(t('qaStaffSubject')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="staff"><span>📅</span><span>' + esc(t('qaTimetable')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="reports"><span>📄</span><span>' + esc(t('qaReports')) + '</span></button>' +
              '<button type="button" class="qa-btn qa-btn-soft" data-nav="setting"><span>🏫</span><span>' + esc(t('qaSettings')) + '</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // 4. Setup Checklist + Category Snapshot
        '<div class="grid-2">' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>✅</span><span>' + esc(t('setupChecklistTitle')) + '</span></h3><p class="card-subtitle">' + doneCount + ' / ' + steps.length + ' ' + esc(t('setupProgressLabel')) + ' (' + pctDone + '%)</p></div>' +
              '<span class="badge ' + (doneCount === steps.length ? 'badge-success' : 'badge-teal') + '">' + pctDone + '%</span>' +
            '</div>' +
            '<div class="card-pad stack-md">' +
              '<div class="progress-track"><div class="progress-fill" style="width:' + pctDone + '%;"></div></div>' +
              '<div class="checklist-list">' +
                steps.map(function (step, idx) {
                  return '<button type="button" class="checklist-item ' + (step.done ? 'done' : '') + '" data-nav="' + step.id + '">' +
                    '<div class="checklist-left">' +
                      '<span class="checklist-num">' + (step.done ? '&#10003;' : (idx + 1)) + '</span>' +
                      '<div><div class="checklist-title">' + esc(step.title) + '</div><div class="checklist-desc">' + esc(step.desc) + '</div></div>' +
                    '</div>' +
                    '<span class="badge ' + (step.done ? 'badge-success' : 'badge-navy') + '">' + esc(step.done ? t('stepDone') : t('stepStart')) + ' &rarr;</span>' +
                  '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📊</span><span>' + esc(t('catCardTitle')) + '</span></h3><p class="card-subtitle">' + esc(t('catCardSub')) + '</p></div>' +
              '<button type="button" class="btn btn-soft btn-sm" data-nav="gr">' + esc(t('stepStart')) + '</button>' +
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
            '</div>' +
          '</div>' +
        '</div>' +

        // 5. Main App Modules Directory (એપના મુખ્ય વિભાગો — Shala Pravas Style)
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
