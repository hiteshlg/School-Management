/* ==========================================================================
   MODULE 1: HOME OVERVIEW DASHBOARD & EMPTY-STATE SETUP CHECKLIST
   Zero sample data on fresh login; every card & checklist row is clickable.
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

    // Setup Checklist Status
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
    const isFreshEmpty = !hasStudents && !hasAcademics;

    // Category x Gender Counts (Active GR)
    const cats = ['GEN', 'SC', 'ST', 'OBC'];
    const catMap = { GEN: { b: 0, g: 0, t: 0 }, SC: { b: 0, g: 0, t: 0 }, ST: { b: 0, g: 0, t: 0 }, OBC: { b: 0, g: 0, t: 0 } };
    activeStudents.forEach(function (s) {
      const c = catMap[s.category] ? s.category : 'GEN';
      catMap[c].t += 1;
      if (s.gender === 'Boy') catMap[c].b += 1;
      else if (s.gender === 'Girl') catMap[c].g += 1;
    });

    // Marks progress estimate (active students x mapped subjects for current term1 baseline)
    const expectedEntries = activeStudents.length > 0 && csm.length > 0
      ? activeStudents.reduce(function (sum, stu) {
          const mappedCount = csm.filter(function (m) { return m.class_id === stu.class_id; }).length;
          return sum + mappedCount;
        }, 0)
      : 0;
    const enteredCount = marks.length;
    const marksPct = expectedEntries > 0 ? Math.min(100, Math.round((enteredCount / expectedEntries) * 100)) : 0;

    const schoolDisplayName = pickBi(school.school_name_en, school.school_name_gu, 'UDISE ' + (school.udise_code || ''));

    container.innerHTML =
      '<div class="stack-lg">' +
        // Hero Banner
        '<div class="hero-banner">' +
          '<div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
              '<span class="badge" style="background:rgba(255,255,255,0.16);color:#FFFFFF;">' + esc(t('udiseLabel')) + ': ' + esc(school.udise_code || '—') + '</span>' +
              '<span class="badge" style="background:rgba(204,251,241,0.2);color:#CCFBF1;">' + esc(t('academicYear')) + ': ' + esc(school.academic_year || '2026-27') + '</span>' +
            '</div>' +
            '<h2>' + esc(isFreshEmpty ? t('homeWelcomeEmpty') : schoolDisplayName) + '</h2>' +
            '<p>' + esc(isFreshEmpty ? t('homeWelcomeEmptySub') : t('homeWelcomeActiveSub')) + '</p>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="btn btn-teal" data-nav="gr">+ ' + esc(t('navGr')) + '</button>' +
            '<button type="button" class="btn" style="background:rgba(255,255,255,0.14);color:#FFFFFF;border:1px solid rgba(255,255,255,0.25);" data-nav="result">' + esc(t('navResult')) + '</button>' +
          '</div>' +
        '</div>' +

        // 4 Clickable Overview KPI Cards
        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card" data-nav="gr">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiStudents')) + '</span><span class="kpi-icon kpi-icon-navy"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg></span></div>' +
            '<div class="kpi-value">' + activeStudents.length + '</div>' +
            '<div class="kpi-sub">' + esc(t('kpiStudentsSub', { draft: draftCount, lc: lcCount })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card" data-nav="staff">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiClassesStaff')) + '</span><span class="kpi-icon kpi-icon-teal"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg></span></div>' +
            '<div class="kpi-value">' + classes.length + '</div>' +
            '<div class="kpi-sub">' + esc(t('kpiClassesStaffSub', { staff: staff.length, subjects: subjects.length })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card" data-nav="result">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiMarksProgress')) + '</span><span class="kpi-icon kpi-icon-info"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg></span></div>' +
            '<div class="kpi-value">' + marksPct + '%</div>' +
            '<div class="kpi-sub">' + esc(t('kpiMarksProgressSub', { entered: enteredCount, expected: expectedEntries })) + '</div>' +
          '</button>' +

          '<button type="button" class="kpi-card" data-nav="exam">' +
            '<div class="kpi-top"><span class="kpi-label">' + esc(t('kpiExamReadiness')) + '</span><span class="kpi-icon kpi-icon-warn"><svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg></span></div>' +
            '<div class="kpi-value">' + examPlans.length + ' / 3</div>' +
            '<div class="kpi-sub">' + esc(t('kpiExamReadinessSub', { plans: examPlans.length })) + '</div>' +
          '</button>' +
        '</div>' +

        // Setup Checklist Card (Shown prominently until all 5 steps complete)
        (doneCount < steps.length
          ? '<div class="card">' +
              '<div class="card-head">' +
                '<div><h3 class="card-title">' + esc(t('setupChecklistTitle')) + '</h3><p class="card-subtitle">' + doneCount + ' / ' + steps.length + ' ' + esc(t('setupProgressLabel')) + ' (' + pctDone + '%)</p></div>' +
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
            '</div>'
          : '') +

        // Lower 2-Column Insights: Category Snapshot + Exam & System Readiness
        '<div class="grid-2">' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title">' + esc(t('catCardTitle')) + '</h3><p class="card-subtitle">' + esc(t('catCardSub')) + '</p></div>' +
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

          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title">' + esc(t('readinessCardTitle')) + '</h3><p class="card-subtitle">' + esc(t('readinessCardSub')) + '</p></div>' +
            '</div>' +
            '<div class="card-pad stack-md">' +
              renderReadinessRow('setting', t('readinessProfile'), hasProfile ? t('statusReady') : t('statusPending'), hasProfile) +
              renderReadinessRow('staff',   t('readinessSubjects'), csm.length > 0 ? (csm.length + ' ' + t('statusReady')) : t('statusPending'), csm.length > 0) +
              renderReadinessRow('gr',      t('readinessGr'), hasStudents ? (activeStudents.length + ' ' + t('statusReady')) : t('statusPending'), hasStudents) +
              renderReadinessRow('exam',    t('readinessExam'), hasExamPlan ? (examPlans.length + ' ' + t('statusReady')) : t('statusPending'), hasExamPlan) +
              renderReadinessRow('setting', t('readinessPin'), school.pin_enabled ? t('statusOn') : t('statusOff'), Boolean(school.pin_enabled)) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function renderReadinessRow(route, label, statusText, isOk) {
    const esc = global.SS_I18N.esc;
    return '<button type="button" class="checklist-item" style="padding:10px 13px;" data-nav="' + route + '">' +
      '<span style="font-size:13px;font-weight:700;color:var(--text-main);">' + esc(label) + '</span>' +
      '<span class="badge ' + (isOk ? 'badge-success' : 'badge-muted') + '">' + esc(statusText) + '</span>' +
    '</button>';
  }

  global.SS_MOD_HOME = { render: renderHome };
})(window);
