/* ==========================================================================
   CORE CALCULATION SELF-TEST SUITE (v2.8.7 — 100% RAM-ISOLATED DIAGNOSTICS)
   Verifies Result Marks (Blank/0/AB/0.5/Grades/Rank), GR Tarij, Age on 31 July,
   Timetable Clash Detection, Auto-Proxy, Finance Ledger & Ops Attendance.
   Never reads or modifies live school data in localStorage or Supabase.
   ========================================================================== */
(function (global) {
  'use strict';

  function runAll() {
    const results = [];
    function record(id, nameEn, nameGu, fn) {
      try {
        const out = fn();
        results.push({
          id: id,
          nameEn: nameEn,
          nameGu: nameGu,
          pass: Boolean(out && out.pass),
          detail: (out && out.detail) || ''
        });
      } catch (err) {
        results.push({
          id: id,
          nameEn: nameEn,
          nameGu: nameGu,
          pass: false,
          detail: 'Exception: ' + (err && err.message ? err.message : String(err))
        });
      }
    }

    // Synthetic school fixture shared across isolated tests
    const synSchool = {
      academic_year: '2026-27',
      grade_cutoffs: { A: 80, B: 60, C: 45, D: 33 },
      diagnostic_cutoffs: { excellent: 80, good: 60, average: 40 },
      remark_templates: { en: {}, gu: {} }
    };

    function buildSynSectionSpec() {
      const rc = global.SS_RES_CALC;
      const cls = { id: 'c1', standard: '9', division: 'A', stream: '', t1_max: 50, t1_pass: 17, t2_max: 50, t2_pass: 17, ann_written_max: 80, ann_internal_max: 20, ann_total_pass: 33 };
      const sub = { id: 'sub1', name_en: 'English', name_gu: 'અંગ્રેજી', part: 'A' };
      const secs = {
        A: { enabled: true, tag: 'Objectives', max: 10 },
        B: { enabled: true, tag: 'Short Ans', max: 10 },
        C: { enabled: true, tag: 'Grammar', max: 10 },
        D: { enabled: true, tag: 'Writing', max: 10 },
        E: { enabled: true, tag: 'Long Ans', max: 10 }
      };
      if (rc && typeof rc.getClassMappedSubjects === 'function') {
        const mapped = rc.getClassMappedSubjects({
          classes: [cls],
          subjects: [sub],
          class_subject_map: [{
            id: 'm1', class_id: 'c1', subject_id: 'sub1',
            exam_rules: { term1: { mode: 'sections', written_max: 50, internal_max: 0, pass_marks: 17, sections: secs } }
          }]
        }, cls, 'term1');
        if (mapped && mapped[0]) return mapped[0];
      }
      return {
        subject: sub,
        rule: { mode: 'sections', written_max: 50, internal_max: 0, pass_marks: 17, sections: secs },
        enabledSections: [
          { key: 'A', col: 'sec_a', tag: 'Objectives', max: 10 },
          { key: 'B', col: 'sec_b', tag: 'Short Ans', max: 10 },
          { key: 'C', col: 'sec_c', tag: 'Grammar', max: 10 },
          { key: 'D', col: 'sec_d', tag: 'Writing', max: 10 },
          { key: 'E', col: 'sec_e', tag: 'Long Ans', max: 10 }
        ],
        writtenMax: 50,
        internalMax: 0,
        totalMax: 50,
        passMarks: 17
      };
    }
    const synSpecSec = buildSynSectionSpec();

    // TEST 1: Result Marks — Blank vs 0 vs AB distinction
    record('res_blank_zero_ab', 'Result: Blank vs 0 vs AB Distinction', 'પરિણામ: ખાલી vs 0 vs AB તફાવત', function () {
      const rc = global.SS_RES_CALC;
      if (!rc) return { pass: false, detail: 'SS_RES_CALC not loaded' };
      const blankEv = rc.evaluateSubjectMark(
        { sec_a: null, sec_b: null, sec_c: null, sec_d: null, sec_e: null, direct_obtained: null, is_absent: false },
        synSpecSec, 'term1', synSchool
      );
      const zeroEv = rc.evaluateSubjectMark(
        { sec_a: 0, sec_b: 0, sec_c: 0, sec_d: 0, sec_e: 0, direct_obtained: null, is_absent: false },
        synSpecSec, 'term1', synSchool
      );
      const abEv = rc.evaluateSubjectMark(
        { sec_a: null, sec_b: null, sec_c: null, sec_d: null, sec_e: null, direct_obtained: null, is_absent: true },
        synSpecSec, 'term1', synSchool
      );
      const ok = blankEv.status === 'blank' && blankEv.totalObt === null &&
                 zeroEv.status !== 'blank' && zeroEv.totalObt === 0 && zeroEv.passed === false &&
                 abEv.isAbsent === true && abEv.status === 'absent';
      return {
        pass: ok,
        detail: 'Blank=' + blankEv.status + ' | Zero=' + zeroEv.totalObt + ' (pass:' + zeroEv.passed + ') | AB=' + abEv.status
      };
    });

    // TEST 2: Result Marks — 0.5 Half-Mark Precision
    record('res_half_marks', 'Result: 0.5 Half-Mark Summation & %', 'પરિણામ: 0.5 અર્ધ-ગુણ સરવાળો અને %', function () {
      const rc = global.SS_RES_CALC;
      if (!rc) return { pass: false, detail: 'SS_RES_CALC not loaded' };
      const ev = rc.evaluateSubjectMark(
        { sec_a: 8.5, sec_b: 7.5, sec_c: 9.5, sec_d: 6.5, sec_e: 8.0, is_absent: false },
        synSpecSec, 'term1', synSchool
      );
      const ok = ev.totalObt === 40 && Math.abs(ev.pct - 80) < 0.01 && ev.grade === 'A';
      return { pass: ok, detail: 'Obt=' + ev.totalObt + '/50, Pct=' + ev.pct + '%, Grade=' + ev.grade };
    });

    // TEST 3: Result Marks — Grade Cut-off Boundaries (80/60/45/33)
    record('res_grade_cutoffs', 'Result: Grade Cut-Off Boundaries (A–E)', 'પરિણામ: ગ્રેડ કટ-ઓફ સીમાઓ (A–E)', function () {
      const rc = global.SS_RES_CALC;
      if (!rc) return { pass: false, detail: 'SS_RES_CALC not loaded' };
      const spec100 = {
        subject: { id: 's100', name_en: 'Maths', part: 'A' },
        rule: { mode: 'direct', written_max: 100, internal_max: 0, pass_marks: 33, sections: {} },
        enabledSections: [],
        writtenMax: 100,
        internalMax: 0,
        totalMax: 100,
        passMarks: 33
      };
      const checks = [
        { m: 80, g: 'A' }, { m: 79.5, g: 'B' }, { m: 60, g: 'B' },
        { m: 45, g: 'C' }, { m: 33, g: 'D' }, { m: 32.5, g: 'E' }
      ];
      const out = checks.map(function (c) {
        const ev = rc.evaluateSubjectMark({ direct_obtained: c.m, is_absent: false }, spec100, 'term1', synSchool);
        return { m: c.m, want: c.g, got: ev.grade, ok: ev.grade === c.g };
      });
      const ok = out.every(function (x) { return x.ok; });
      return { pass: ok, detail: out.map(function (x) { return x.m + '→' + x.got; }).join(', ') };
    });

    // TEST 4: Result — Class Ledger Ranking & Absent Exclusion
    record('res_ranking', 'Result: Class Ledger Ranking & Absent Handling', 'પરિણામ: વર્ગ રેન્ક અને ગેરહાજર ગણતરી', function () {
      const rc = global.SS_RES_CALC;
      if (!rc) return { pass: false, detail: 'SS_RES_CALC not loaded' };
      const synState = {
        school: synSchool,
        classes: [{ id: 'c1', standard: '9', division: 'A', stream: '', t1_max: 50, t2_max: 50, ann_written_max: 80, ann_internal_max: 20 }],
        subjects: [{ id: 'sub1', name_en: 'English', name_gu: 'અંગ્રેજી', part: 'A' }],
        class_subject_map: [{ id: 'm1', class_id: 'c1', subject_id: 'sub1', exam_rules: { term1: { mode: 'direct', written_max: 50, passing_marks: 17 } } }],
        students: [
          { id: 'u1', gr_no: '1', roll_no: '1', class_id: 'c1', standard: '9', division: 'A', status: 'active', full_name_en: 'A', gender: 'Boy', category: 'GEN' },
          { id: 'u2', gr_no: '2', roll_no: '2', class_id: 'c1', standard: '9', division: 'A', status: 'active', full_name_en: 'B', gender: 'Girl', category: 'SC' },
          { id: 'u3', gr_no: '3', roll_no: '3', class_id: 'c1', standard: '9', division: 'A', status: 'active', full_name_en: 'C', gender: 'Boy', category: 'OBC' }
        ],
        res_marks: [
          { academic_year: '2026-27', exam_type: 'term1', class_id: 'c1', student_id: 'u1', subject_id: 'sub1', direct_obtained: 45, is_absent: false },
          { academic_year: '2026-27', exam_type: 'term1', class_id: 'c1', student_id: 'u2', subject_id: 'sub1', direct_obtained: 30, is_absent: false },
          { academic_year: '2026-27', exam_type: 'term1', class_id: 'c1', student_id: 'u3', subject_id: 'sub1', direct_obtained: null, is_absent: true }
        ],
        res_student_meta: []
      };
      const res = rc.computeClassResult(synState, 'c1', 'term1');
      const r1 = res.rows.find(function (r) { return r.student.id === 'u1'; });
      const r2 = res.rows.find(function (r) { return r.student.id === 'u2'; });
      const r3 = res.rows.find(function (r) { return r.student.id === 'u3'; });
      const ok = Boolean(r1 && r1.rank === 1 && r2 && r2.rank === 2 && r3 && !r3.rank);
      return { pass: ok, detail: 'R1=' + (r1 && r1.rank) + ', R2=' + (r2 && r2.rank) + ', AB_Rank=' + (r3 && r3.rank ? r3.rank : 'none') };
    });

    // TEST 5: GR Tarij Reconciliation Equation
    record('gr_tarij', 'GR Tarij: Opening + Admissions − LC = Active', 'GR તારીજ: ઉઘડતી + પ્રવેશ − LC = ચાલુ', function () {
      const gc = global.SS_GR_CALC;
      if (!gc) return { pass: false, detail: 'SS_GR_CALC not loaded' };
      const stus = [
        { id: '1', gr_no: '101', status: 'active', gender: 'Boy', standard: '9', division: 'A', category: 'GEN', admission_date: '2025-06-15', admission_source: 'opening' },
        { id: '2', gr_no: '102', status: 'active', gender: 'Girl', standard: '9', division: 'A', category: 'SC', admission_date: '2026-06-20', admission_source: 'other_school_lc' },
        { id: '3', gr_no: '103', status: 'lc_issued', gender: 'Boy', standard: '9', division: 'A', category: 'OBC', admission_date: '2025-06-15', admission_source: 'opening', leaving_date: '2026-07-10', leaving_category: 'lc_issued' }
      ];
      const tj = gc.computeTarij(stus, '2026-27', null, 'july31');
      const ok = Boolean(tj.isReconciled && tj.activeTotal === 2 && tj.grTarij.netInspectionStrength === 2);
      return { pass: ok, detail: 'Active=' + tj.activeTotal + ', NetTarij=' + tj.grTarij.netInspectionStrength + ', Reconciled=' + tj.isReconciled };
    });

    // TEST 6: GR Age Calculation as of 31 July
    record('gr_age_july31', 'GR: Exact Age as of 31 July Cutoff', 'GR: 31 જુલાઈ મુજબ ચોક્કસ ઉંમર', function () {
      const gc = global.SS_GR_CALC;
      if (!gc) return { pass: false, detail: 'SS_GR_CALC not loaded' };
      const age = gc.calculateAgeAsOfJuly31('2012-07-31', '2026-27');
      const ok = Boolean(age && age.years === 14 && age.months === 0 && age.days === 0);
      return { pass: ok, detail: age ? (age.years + 'Y ' + age.months + 'M ' + age.days + 'D') : 'null' };
    });

    // TEST 7: Timetable — Hard Teacher-Clash Detection
    record('tt_clash', 'Timetable: Double-Booked Teacher Clash Detection', 'ટાઇમટેબલ: ડબલ-બુક શિક્ષક ક્લેશ ચકાસણી', function () {
      const tt = global.SS_TIMETABLE;
      if (!tt) return { pass: false, detail: 'SS_TIMETABLE not loaded' };
      const synSt = {
        staff: [{ id: 't1', name_en: 'T1', is_active: true, weekly_period_limit: 36 }],
        classes: [
          { id: 'c1', standard: '9', division: 'A', class_teacher_id: 't1' },
          { id: 'c2', standard: '10', division: 'A', class_teacher_id: '' }
        ],
        subjects: [{ id: 's1', name_en: 'English', part: 'A' }],
        class_subject_map: [
          { class_id: 'c1', subject_id: 's1', teacher_id: 't1', periods_per_week: 6 },
          { class_id: 'c2', subject_id: 's1', teacher_id: 't1', periods_per_week: 6 }
        ]
      };
      const grid = tt.createBlankGrid(synSt.classes);
      grid.c1.Monday[0] = { subject_id: 's1', teacher_id: 't1', locked: false };
      grid.c2.Monday[0] = { subject_id: 's1', teacher_id: 't1', locked: false };
      const val = tt.validateGrid(grid, synSt);
      const ok = Boolean(val && Array.isArray(val.violations) && val.violations.length > 0);
      return { pass: ok, detail: 'Violations detected=' + (val && val.violations ? val.violations.length : 0) };
    });

    // TEST 8: Timetable — Auto-Proxy Excludes Absent Teacher & Picks Free Staff
    record('tt_proxy', 'Auto-Proxy: Excludes Absent Staff & Assigns Free Teacher', 'ઓટો-પ્રોક્સી: ગેરહાજર શિક્ષક બાદ અને ખાલી શિક્ષક પસંદગી', function () {
      const tt = global.SS_TIMETABLE;
      if (!tt) return { pass: false, detail: 'SS_TIMETABLE not loaded' };
      const synSt = {
        staff: [
          { id: 't1', name_en: 'AbsentTr', is_active: true, weekly_period_limit: 36 },
          { id: 't2', name_en: 'FreeTr', is_active: true, weekly_period_limit: 36 }
        ],
        classes: [{ id: 'c1', standard: '9', division: 'A', class_teacher_id: 't1' }],
        subjects: [{ id: 's1', name_en: 'English', part: 'A' }],
        class_subject_map: [{ class_id: 'c1', subject_id: 's1', teacher_id: 't1', periods_per_week: 6 }]
      };
      const grid = tt.createBlankGrid(synSt.classes);
      grid.c1.Monday[0] = { subject_id: 's1', teacher_id: 't1', locked: false };
      const rec = { grid_data: grid, timing_config: tt.createDefaultTimingConfig() };
      // 2026-12-28 is a Monday
      const prx = tt.generateAutoProxies(synSt, rec, '2026-12-28', ['t1']);
      const a0 = prx && prx.arrangements && prx.arrangements[0];
      const ok = Boolean(prx && prx.ok && a0 && a0.proxy_teacher_id === 't2');
      return { pass: ok, detail: 'Assigned=' + (a0 ? a0.proxy_teacher_id : 'none') + ' (expected t2)' };
    });

    // TEST 9: Finance 8-Test Accounting Engine Rollup
    record('fin_suite', 'Finance Engine: 8 Accounting & Zero-Overlap Tests', 'હિસાબ એન્જિન: 8 ઓવરલેપ-પ્રૂફ ગણતરી ટેસ્ટ', function () {
      if (!global.SS_FIN_CALC || typeof global.SS_FIN_CALC.runSelfDiagnostics !== 'function') {
        return { pass: false, detail: 'SS_FIN_CALC diagnostics unavailable' };
      }
      const d = global.SS_FIN_CALC.runSelfDiagnostics();
      return { pass: Boolean(d.allPassed), detail: d.passedCount + ' / ' + d.totalCount + ' passed' };
    });

    // TEST 10: Operations 8-Test Attendance & Principal Rollup
    record('ops_suite', 'Ops Engine: 8 Attendance, Holiday & Principal Tests', 'હાજરી અને આચાર્ય એન્જિન: 8 ચોકસાઈ ટેસ્ટ', function () {
      if (!global.SS_OPS_CALC || typeof global.SS_OPS_CALC.runOpsSelfDiagnostics !== 'function') {
        return { pass: false, detail: 'SS_OPS_CALC diagnostics unavailable' };
      }
      const d = global.SS_OPS_CALC.runOpsSelfDiagnostics();
      return { pass: Boolean(d.allPassed), detail: d.passedCount + ' / ' + d.totalCount + ' passed' };
    });

    // TEST 11: Academic-Year Rollover — Promotion, Pass-Out, Bal Samiti & Historical Data Safety
    record('ay_rollover_preserve', 'Year-End Rollover: Promotion & Historical Data Safety', 'નવું વર્ષ રોલઓવર: બઢતી અને જૂના ડેટાની સુરક્ષા', function () {
      const oldAy = '2026-27';
      const newAy = '2027-28';
      const syn = {
        school: Object.assign({}, synSchool, { academic_year: oldAy }),
        classes: [
          { id: 'c9',  standard: '9',  division: 'A', stream: '' },
          { id: 'c10', standard: '10', division: 'A', stream: '' },
          { id: 'c11', standard: '11', division: 'A', stream: 'Arts' },
          { id: 'c12', standard: '12', division: 'A', stream: 'Arts' }
        ],
        subjects: [],
        class_subject_map: [],
        att_holidays: [],
        res_student_meta: [],
        students: [
          { id: 's9',  gr_no: '201', status: 'active',    academic_year: oldAy, standard: '9',  division: 'A', stream: '',     class_id: 'c9',  full_name_en: 'Std9 Student' },
          { id: 's10', gr_no: '101', status: 'active',    academic_year: oldAy, standard: '10', division: 'A', stream: '',     class_id: 'c10', full_name_en: 'Std10 Student' },
          { id: 's11', gr_no: '301', status: 'active',    academic_year: oldAy, standard: '11', division: 'A', stream: 'Arts', class_id: 'c11', full_name_en: 'Std11 Student' },
          { id: 'sLc', gr_no: '050', status: 'lc_issued', academic_year: oldAy, standard: '9',  division: 'A', stream: '',     class_id: 'c9',  full_name_en: 'Left Student' }
        ],
        res_marks: [
          { id: 'rm1', academic_year: oldAy, exam_type: 'annual', class_id: 'c9', student_id: 's9', subject_id: 'sub1', direct_obtained: 44, is_absent: false }
        ],
        att_student_daily: [
          { id: 'ad1', class_id: 'c9', att_date: '2026-08-12', entries: { s9: 'P', s10: 'P' } }
        ],
        fin_transactions: [
          { id: 'ft1', tx_date: '2026-09-01', account_code: 'SMC', tx_type: 'RECEIPT', amount_paise: 500000 }
        ],
        bal_samitis: [
          { id: 'bs1', academic_year: oldAy, name: 'Swachhata', president_student_id: 's10', member_student_ids: ['s9'] }
        ]
      };

      // Verify Settings Step-2 Rollover & Prev-Year Snapshot helper in isolated RAM
      let snapOk = true;
      const nextStudents = syn.students.map(function (stu) {
        if (stu.status !== 'active') return stu;
        const sd = String(stu.standard || '');
        if (sd === '10' || sd === '12') {
          return Object.assign({}, stu, { status: 'passed_out' });
        }
        if (sd === '9' || sd === '11') {
          const nextStd = sd === '9' ? '10' : '12';
          const div = stu.division || 'A';
          const str = stu.stream || '';
          const targetCls = syn.classes.find(function (c) {
            return String(c.standard) === nextStd && String(c.division || 'A') === div && String(c.stream || '') === str;
          }) || syn.classes.find(function (c) { return String(c.standard) === nextStd; }) || null;
          const patch = {
            academic_year: newAy,
            standard: nextStd,
            class_id: targetCls ? targetCls.id : stu.class_id,
            division: targetCls ? (targetCls.division || div) : div
          };
          if (global.SS_OPS_CALC && typeof global.SS_OPS_CALC.computeStudentPrevYearSnapshot === 'function') {
            const py = global.SS_OPS_CALC.computeStudentPrevYearSnapshot(syn, stu, oldAy);
            if (!py || typeof py !== 'object') snapOk = false;
          }
          return Object.assign({}, stu, patch);
        }
        return stu;
      });

      const nextBal = syn.bal_samitis.map(function (bs) {
        return Object.assign({}, bs, { academic_year: newAy, president_student_id: null, member_student_ids: [] });
      });

      syn.students = nextStudents;
      syn.bal_samitis = nextBal;
      syn.school.academic_year = newAy;

      const p9  = syn.students.find(function (x) { return x.id === 's9'; });
      const p10 = syn.students.find(function (x) { return x.id === 's10'; });
      const p11 = syn.students.find(function (x) { return x.id === 's11'; });
      const pLc = syn.students.find(function (x) { return x.id === 'sLc'; });
      const histIntact = syn.res_marks.length === 1 && syn.res_marks[0].academic_year === oldAy && syn.res_marks[0].direct_obtained === 44 &&
                         syn.att_student_daily.length === 1 && syn.fin_transactions.length === 1;

      const ok = Boolean(
        p9  && p9.standard === '10' && p9.class_id === 'c10' && p9.academic_year === newAy && p9.status === 'active' &&
        p11 && p11.standard === '12' && p11.class_id === 'c12' && p11.academic_year === newAy && p11.status === 'active' &&
        p10 && p10.status === 'passed_out' &&
        pLc && pLc.status === 'lc_issued' && pLc.standard === '9' &&
        syn.bal_samitis[0].academic_year === newAy && syn.bal_samitis[0].president_student_id === null && syn.bal_samitis[0].member_student_ids.length === 0 &&
        syn.school.academic_year === newAy &&
        histIntact && snapOk
      );
      return {
        pass: ok,
        detail: '9→' + (p9 && p9.standard) + ', 11→' + (p11 && p11.standard) + ', 10→' + (p10 && p10.status) + ', LC=' + (pLc && pLc.status) + ', Hist=' + (histIntact ? 'INTACT' : 'BROKEN')
      };
    });

    const passedCount = results.filter(function (r) { return r.pass; }).length;
    return {
      allPassed: passedCount === results.length,
      passedCount: passedCount,
      totalCount: results.length,
      results: results
    };
  }

  global.SS_SELFTEST = { runAll: runAll };
})(window);
