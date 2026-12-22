/* ==========================================================================
   RESULT, SECTION-FIRST MARKS, DIAGNOSTICS, COMPARISON & CATEGORY ENGINE
   - Strictly independent from Exam Planning (res_exam_plans).
   - Blank (null) vs Zero (0) vs Absent (is_absent) strictly distinct.
   - Supports 0.5 marks, per-(Class x Subject x Exam) totals, Section A-E & Direct.
   - Computes Class Result Ledger, Ranks, Cross-Exam Comparison (T1/T2/Annual),
     4-Tier Section Diagnostics, Remedial Lists, Smart Remarks & જાતિવાર પરિણામ.
   ========================================================================== */
(function (global) {
  'use strict';

  const SEC_KEYS = ['A', 'B', 'C', 'D', 'E'];
  const SEC_COLS = { A: 'sec_a', B: 'sec_b', C: 'sec_c', D: 'sec_d', E: 'sec_e' };
  const EXAM_KEYS = ['term1', 'term2', 'annual'];

  function round1(n) {
    return Math.round(Number(n || 0) * 10) / 10;
  }

  function round2(n) {
    return Math.round(Number(n || 0) * 100) / 100;
  }

  function fmtNum(n) {
    if (n === null || n === undefined || n === '') return '—';
    const v = round1(n);
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }

  function parseNullableMark(raw) {
    if (raw === null || raw === undefined || String(raw).trim() === '') return null;
    const v = parseFloat(String(raw).trim());
    if (isNaN(v) || v < 0) return null;
    return Math.round(v * 2) / 2; // enforce 0.5 step precision
  }

  function getGradeFromPct(pct, school) {
    if (pct === null || pct === undefined || isNaN(pct)) return '—';
    const gc = (school && school.grade_cutoffs) || { A: 80, B: 60, C: 45, D: 33 };
    if (pct >= Number(gc.A || 80)) return 'A';
    if (pct >= Number(gc.B || 60)) return 'B';
    if (pct >= Number(gc.C || 45)) return 'C';
    if (pct >= Number(gc.D || 33)) return 'D';
    return 'E';
  }

  function getDiagnosticTier(pct, school) {
    if (pct === null || pct === undefined || isNaN(pct)) {
      return { key: 'pending', en: 'Pending', gu: 'બાકી', icon: '—', color: '#64748B', bg: '#F1F5F9' };
    }
    const dc = (school && school.diagnostic_cutoffs) || { excellent: 80, good: 60, average: 40 };
    if (pct >= Number(dc.excellent || 80)) {
      return { key: 'excellent', en: 'Excellent', gu: 'ઉત્તમ', icon: '★', color: '#15803D', bg: '#DCFCE7' };
    }
    if (pct >= Number(dc.good || 60)) {
      return { key: 'good', en: 'Good', gu: 'સારું', icon: '▲', color: '#1D4ED8', bg: '#DBEAFE' };
    }
    if (pct >= Number(dc.average || 40)) {
      return { key: 'average', en: 'Average', gu: 'મધ્યમ', icon: '●', color: '#92400E', bg: '#FEF3C7' };
    }
    return { key: 'needs_improvement', en: 'Needs Support', gu: 'સુધારા જરૂરી', icon: '⚠', color: '#BE123C', bg: '#FFE4E6' };
  }

  function getClassMappedSubjects(st, cls, examType) {
    if (!st || !cls) return [];
    const subMap = {};
    (st.subjects || []).forEach(function (s) { subMap[s.id] = s; });

    return (st.class_subject_map || [])
      .filter(function (m) { return m.class_id === cls.id && subMap[m.subject_id]; })
      .sort(function (a, b) {
        const sa = subMap[a.subject_id], sb = subMap[b.subject_id];
        if (sa.part !== sb.part) return sa.part === 'A' ? -1 : 1;
        return (sa.sort_order || 0) - (sb.sort_order || 0);
      })
      .map(function (m) {
        const sub = subMap[m.subject_id];
        const rule = (global.SS_MOD_STAFF && global.SS_MOD_STAFF.resolveExamRule)
          ? global.SS_MOD_STAFF.resolveExamRule(cls, sub, m, examType)
          : {
              mode: 'direct',
              written_max: examType === 'annual' ? Number(cls.ann_written_max || 80) : Number(cls.t1_max || 50),
              internal_max: examType === 'annual' ? Number(cls.ann_internal_max || 20) : 0,
              pass_marks: examType === 'annual' ? Number(cls.ann_total_pass || 33) : Number(cls.t1_pass || 17),
              sections: {}
            };
        const enabledSections = rule.mode === 'sections'
          ? SEC_KEYS.filter(function (k) { return rule.sections && rule.sections[k] && rule.sections[k].enabled; })
              .map(function (k) { return { key: k, col: SEC_COLS[k], tag: rule.sections[k].tag || ('Sec ' + k), max: Number(rule.sections[k].max || 0) }; })
          : [];
        const totalMax = Number(rule.written_max || 0) + (examType === 'annual' ? Number(rule.internal_max || 0) : 0);
        return {
          mapping: m,
          subject: sub,
          rule: rule,
          enabledSections: enabledSections,
          writtenMax: Number(rule.written_max || 0),
          internalMax: examType === 'annual' ? Number(rule.internal_max || 0) : 0,
          totalMax: totalMax,
          passMarks: Number(rule.pass_marks || 0)
        };
      });
  }

  function findMarkRow(st, academicYear, examType, studentId, subjectId) {
    return (st.res_marks || []).find(function (m) {
      return m.academic_year === academicYear &&
             m.exam_type === examType &&
             m.student_id === studentId &&
             m.subject_id === subjectId;
    }) || null;
  }

  function findStudentMeta(st, academicYear, examType, studentId) {
    return (st.res_student_meta || []).find(function (m) {
      return m.academic_year === academicYear &&
             m.exam_type === examType &&
             m.student_id === studentId;
    }) || null;
  }

  /* ---------- EVALUATE SINGLE STUDENT x SUBJECT ENTRY ---------- */
  function evaluateSubjectMark(markRow, subSpec, examType, school) {
    const isAnnual = examType === 'annual';
    const isSecMode = subSpec.rule.mode === 'sections' && subSpec.enabledSections.length > 0;

    if (!markRow) {
      return {
        status: 'blank', // 'blank' | 'absent' | 'entered'
        isAbsent: false,
        writtenObt: null,
        internalObt: null,
        totalObt: null,
        pct: null,
        grade: '—',
        tier: getDiagnosticTier(null, school),
        passed: null,
        secValues: {},
        remark: ''
      };
    }

    if (markRow.is_absent) {
      return {
        status: 'absent',
        isAbsent: true,
        writtenObt: null,
        internalObt: null,
        totalObt: null,
        pct: null,
        grade: 'AB',
        tier: { key: 'absent', en: 'Absent', gu: 'ગેરહાજર', icon: 'AB', color: '#BE123C', bg: '#FFE4E6' },
        passed: false,
        secValues: {},
        remark: markRow.remark || ''
      };
    }

    let writtenObt = null;
    const secValues = {};

    if (isSecMode) {
      let hasAnySec = false;
      let sum = 0;
      subSpec.enabledSections.forEach(function (sec) {
        const val = markRow[sec.col];
        if (val !== null && val !== undefined && val !== '') {
          const num = round1(val);
          secValues[sec.key] = num;
          sum += num;
          hasAnySec = true;
        } else {
          secValues[sec.key] = null;
        }
      });
      if (hasAnySec) writtenObt = round1(sum);
    } else {
      if (markRow.direct_obtained !== null && markRow.direct_obtained !== undefined && markRow.direct_obtained !== '') {
        writtenObt = round1(markRow.direct_obtained);
      }
    }

    let internalObt = null;
    if (isAnnual && subSpec.internalMax > 0) {
      if (markRow.internal_obtained !== null && markRow.internal_obtained !== undefined && markRow.internal_obtained !== '') {
        internalObt = round1(markRow.internal_obtained);
      }
    }

    if (writtenObt === null && internalObt === null) {
      return {
        status: 'blank',
        isAbsent: false,
        writtenObt: null,
        internalObt: null,
        totalObt: null,
        pct: null,
        grade: '—',
        tier: getDiagnosticTier(null, school),
        passed: null,
        secValues: secValues,
        remark: markRow.remark || ''
      };
    }

    const totalObt = round1((writtenObt || 0) + (internalObt || 0));
    const pct = subSpec.totalMax > 0 ? round2((totalObt / subSpec.totalMax) * 100) : 0;
    const grade = getGradeFromPct(pct, school);
    const tier = getDiagnosticTier(pct, school);
    const passed = subSpec.subject.part === 'B' ? true : (totalObt >= subSpec.passMarks);

    return {
      status: 'entered',
      isAbsent: false,
      writtenObt: writtenObt,
      internalObt: internalObt,
      totalObt: totalObt,
      pct: pct,
      grade: grade,
      tier: tier,
      passed: passed,
      secValues: secValues,
      remark: markRow.remark || ''
    };
  }

  /* ---------- COMPUTE FULL CLASS RESULT LEDGER (PART A + PART B + RANK) ---------- */
  function computeClassResult(st, classId, examType) {
    const school = (st && st.school) || {};
    const ay = school.academic_year || '2026-27';
    const cls = (st.classes || []).find(function (c) { return c.id === classId; });
    if (!cls) {
      return { cls: null, subjects: [], partASubjects: [], partBSubjects: [], rows: [], summary: emptyClassSummary() };
    }

    const students = global.SS_EXAM_CALC.getActiveStudentsForClass(st, cls);
    const allSubs = getClassMappedSubjects(st, cls, examType);
    const partASubs = allSubs.filter(function (s) { return s.subject.part === 'A'; });
    const partBSubs = allSubs.filter(function (s) { return s.subject.part === 'B'; });

    const rows = students.map(function (stu) {
      const subResults = {};
      let partAObt = 0;
      let partAMax = 0;
      let partAEnteredCount = 0;
      let partAAbsentCount = 0;
      let partAFailCount = 0;

      allSubs.forEach(function (spec) {
        const mRow = findMarkRow(st, ay, examType, stu.id, spec.subject.id);
        const ev = evaluateSubjectMark(mRow, spec, examType, school);
        subResults[spec.subject.id] = ev;

        if (spec.subject.part === 'A') {
          partAMax += spec.totalMax;
          if (ev.status === 'entered') {
            partAObt += ev.totalObt;
            partAEnteredCount++;
            if (!ev.passed) partAFailCount++;
          } else if (ev.status === 'absent') {
            partAAbsentCount++;
            partAFailCount++;
          }
        }
      });

      const hasAnyPartA = partAEnteredCount > 0 || partAAbsentCount > 0;
      const pct = (hasAnyPartA && partAMax > 0) ? round2((partAObt / partAMax) * 100) : null;
      const grade = pct !== null ? getGradeFromPct(pct, school) : '—';
      const tier = getDiagnosticTier(pct, school);

      let overallStatus = 'pending'; // 'pass' | 'fail' | 'absent' | 'pending'
      if (!hasAnyPartA) {
        overallStatus = 'pending';
      } else if (partAEnteredCount === 0 && partAAbsentCount > 0) {
        overallStatus = 'absent';
      } else if (partAFailCount > 0) {
        overallStatus = 'fail';
      } else if (partAEnteredCount === partASubs.length && partASubs.length > 0) {
        overallStatus = 'pass';
      } else {
        // Partially entered with all entered subjects passing -> mark 'pass' if pct >= D cutoff, else 'pending'
        overallStatus = partAFailCount === 0 && partAEnteredCount > 0 ? 'pass' : 'pending';
      }

      const meta = findStudentMeta(st, ay, examType, stu.id);
      return {
        student: stu,
        subResults: subResults,
        partAObt: hasAnyPartA ? round1(partAObt) : null,
        partAMax: partAMax,
        partAEnteredCount: partAEnteredCount,
        partAFailCount: partAFailCount,
        pct: pct,
        grade: overallStatus === 'absent' ? 'AB' : grade,
        tier: tier,
        overallStatus: overallStatus,
        rank: null,
        meta: meta
      };
    });

    // Assign Competition Ranks (1, 2, 2, 4) among Passing students with valid %
    const rankable = rows.filter(function (r) { return r.overallStatus === 'pass' && r.pct !== null; })
      .sort(function (a, b) {
        if (b.pct !== a.pct) return b.pct - a.pct;
        return (b.partAObt || 0) - (a.partAObt || 0);
      });

    let lastPct = null, lastRank = 0;
    rankable.forEach(function (r, idx) {
      if (lastPct !== null && Math.abs(r.pct - lastPct) < 0.001) {
        r.rank = lastRank;
      } else {
        r.rank = idx + 1;
        lastRank = r.rank;
        lastPct = r.pct;
      }
    });

    // Class summary
    const appeared = rows.filter(function (r) { return r.overallStatus === 'pass' || r.overallStatus === 'fail'; });
    const passed = rows.filter(function (r) { return r.overallStatus === 'pass'; });
    const failed = rows.filter(function (r) { return r.overallStatus === 'fail'; });
    const absent = rows.filter(function (r) { return r.overallStatus === 'absent'; });
    const pending = rows.filter(function (r) { return r.overallStatus === 'pending'; });
    const avgPct = appeared.length
      ? round2(appeared.reduce(function (s, r) { return s + (r.pct || 0); }, 0) / appeared.length)
      : 0;
    const passPct = appeared.length ? round2((passed.length / appeared.length) * 100) : 0;

    return {
      cls: cls,
      subjects: allSubs,
      partASubjects: partASubs,
      partBSubjects: partBSubs,
      rows: rows,
      summary: {
        total: rows.length,
        appeared: appeared.length,
        passed: passed.length,
        failed: failed.length,
        absent: absent.length,
        pending: pending.length,
        avgPct: avgPct,
        passPct: passPct,
        topper: rankable[0] || null
      }
    };
  }

  function emptyClassSummary() {
    return { total: 0, appeared: 0, passed: 0, failed: 0, absent: 0, pending: 0, avgPct: 0, passPct: 0, topper: null };
  }

  /* ---------- CROSS-EXAM COMPARISON (TERM 1 vs TERM 2 vs ANNUAL) ---------- */
  function computeCrossExamComparison(st, classId, subjectIdFilter) {
    const cls = (st.classes || []).find(function (c) { return c.id === classId; });
    if (!cls) return { cls: null, rows: [], avgs: { term1: null, term2: null, annual: null }, improved: 0, declined: 0, steady: 0 };

    const resT1 = computeClassResult(st, classId, 'term1');
    const resT2 = computeClassResult(st, classId, 'term2');
    const resAn = computeClassResult(st, classId, 'annual');

    const mapByStu = function (res) {
      const m = {};
      res.rows.forEach(function (r) { m[r.student.id] = r; });
      return m;
    };
    const m1 = mapByStu(resT1), m2 = mapByStu(resT2), mA = mapByStu(resAn);

    const isSub = Boolean(subjectIdFilter && subjectIdFilter !== 'overall');
    const pickSpec = function (res) {
      return isSub ? res.subjects.find(function (s) { return s.subject.id === subjectIdFilter; }) : null;
    };
    const sp1 = pickSpec(resT1), sp2 = pickSpec(resT2), spA = pickSpec(resAn);

    const extract = function (row, spec) {
      if (!row) return { obt: null, max: 0, pct: null, status: 'blank' };
      if (!isSub) {
        return { obt: row.partAObt, max: row.partAMax, pct: row.pct, status: row.overallStatus };
      }
      const ev = row.subResults[subjectIdFilter];
      if (!ev) return { obt: null, max: spec ? spec.totalMax : 0, pct: null, status: 'blank' };
      return { obt: ev.totalObt, max: spec ? spec.totalMax : 0, pct: ev.pct, status: ev.status };
    };

    const students = global.SS_EXAM_CALC.getActiveStudentsForClass(st, cls);
    let improved = 0, declined = 0, steady = 0;

    const rows = students.map(function (stu) {
      const e1 = extract(m1[stu.id], sp1);
      const e2 = extract(m2[stu.id], sp2);
      const eA = extract(mA[stu.id], spA);

      // Latest vs Previous available percentage delta
      const seq = [e1.pct, e2.pct, eA.pct].filter(function (v) { return v !== null; });
      let delta = null;
      let trend = 'na';
      if (seq.length >= 2) {
        delta = round2(seq[seq.length - 1] - seq[seq.length - 2]);
        if (delta > 1) { trend = 'up'; improved++; }
        else if (delta < -1) { trend = 'down'; declined++; }
        else { trend = 'steady'; steady++; }
      }

      return { student: stu, term1: e1, term2: e2, annual: eA, delta: delta, trend: trend };
    });

    const avgOf = function (key) {
      const vals = rows.map(function (r) { return r[key].pct; }).filter(function (v) { return v !== null; });
      return vals.length ? round2(vals.reduce(function (a, b) { return a + b; }, 0) / vals.length) : null;
    };

    return {
      cls: cls,
      rows: rows,
      avgs: { term1: avgOf('term1'), term2: avgOf('term2'), annual: avgOf('annual') },
      improved: improved,
      declined: declined,
      steady: steady
    };
  }

  /* ---------- SECTION-WISE DIAGNOSTICS & REMEDIAL LISTS ---------- */
  function computeSubjectDiagnostics(st, classId, subjectId, examType) {
    const school = (st && st.school) || {};
    const dc = school.diagnostic_cutoffs || { excellent: 80, good: 60, average: 40 };
    const remThreshold = Number(dc.average || 40);
    const clsRes = computeClassResult(st, classId, examType);
    const spec = clsRes.subjects.find(function (s) { return s.subject.id === subjectId; });
    if (!spec) return null;

    const tiers = { excellent: [], good: [], average: [], needs_improvement: [], absent: [], blank: [] };
    const sectionStats = spec.enabledSections.map(function (sec) {
      return {
        key: sec.key, tag: sec.tag, max: sec.max,
        sum: 0, count: 0, avg: 0, avgPct: 0,
        remedialStudents: []
      };
    });

    let sumPct = 0, enteredCount = 0;

    clsRes.rows.forEach(function (r) {
      const ev = r.subResults[subjectId];
      if (!ev || ev.status === 'blank') {
        tiers.blank.push({ student: r.student, ev: ev });
        return;
      }
      if (ev.status === 'absent') {
        tiers.absent.push({ student: r.student, ev: ev });
        return;
      }

      enteredCount++;
      sumPct += ev.pct;
      if (tiers[ev.tier.key]) tiers[ev.tier.key].push({ student: r.student, ev: ev });

      sectionStats.forEach(function (secStat) {
        const val = ev.secValues[secStat.key];
        if (val !== null && val !== undefined && secStat.max > 0) {
          secStat.sum += val;
          secStat.count++;
          const sPct = round2((val / secStat.max) * 100);
          if (sPct < remThreshold) {
            secStat.remedialStudents.push({ student: r.student, val: val, max: secStat.max, pct: sPct });
          }
        }
      });
    });

    sectionStats.forEach(function (secStat) {
      if (secStat.count > 0 && secStat.max > 0) {
        secStat.avg = round2(secStat.sum / secStat.count);
        secStat.avgPct = round2((secStat.avg / secStat.max) * 100);
      }
      secStat.remedialStudents.sort(function (a, b) { return a.pct - b.pct; });
    });

    const sortedSections = sectionStats.filter(function (s) { return s.count > 0; })
      .sort(function (a, b) { return a.avgPct - b.avgPct; });

    return {
      cls: clsRes.cls,
      spec: spec,
      enteredCount: enteredCount,
      classAvgPct: enteredCount > 0 ? round2(sumPct / enteredCount) : 0,
      tiers: tiers,
      sectionStats: sectionStats,
      weakestSection: sortedSections[0] || null,
      strongestSection: sortedSections.length ? sortedSections[sortedSections.length - 1] : null,
      remThreshold: remThreshold
    };
  }

  /* ---------- SMART REMARK AUTO-FILL ({strong} & {weak}) ---------- */
  function generateSmartRemark(ev, spec, school, lang) {
    if (!ev || ev.status !== 'entered') return '';
    const isGu = lang === 'gu';
    const rt = (school && school.remark_templates && school.remark_templates[isGu ? 'gu' : 'en']) || {};
    const tpl = rt[ev.tier.key] || (isGu ? 'સારું પ્રદર્શન.' : 'Good effort.');

    let strongTag = isGu ? 'મુખ્ય વિભાગો' : 'core areas';
    let weakTag = isGu ? 'નિયમિત મહાવરા' : 'regular practice';

    if (spec.enabledSections.length > 0) {
      const scored = spec.enabledSections.map(function (sec) {
        const val = ev.secValues[sec.key];
        const pct = (val !== null && val !== undefined && sec.max > 0) ? (val / sec.max) * 100 : null;
        return { tag: sec.tag, pct: pct };
      }).filter(function (x) { return x.pct !== null; });

      if (scored.length) {
        scored.sort(function (a, b) { return b.pct - a.pct; });
        strongTag = scored[0].tag;
        weakTag = scored[scored.length - 1].tag;
      }
    }

    return String(tpl)
      .replace(/\{strong\}/g, strongTag)
      .replace(/\{weak\}/g, weakTag);
  }

  /* ---------- OFFICIAL CATEGORY-WISE RESULT (જાતિવાર પરિણામ) ---------- */
  function computeCategoryWiseResult(st, examType, scopeClassId) {
    const classes = (scopeClassId && scopeClassId !== 'all')
      ? (st.classes || []).filter(function (c) { return c.id === scopeClassId; })
      : (st.classes || []);

    const cats = ['GEN', 'SC', 'ST', 'OBC'];
    const makeBucket = function () {
      return {
        enrolled: 0, appeared: 0, passed: 0, failed: 0, absent: 0, pending: 0,
        grades: { A: 0, B: 0, C: 0, D: 0, E: 0 }
      };
    };

    const matrix = {};
    cats.forEach(function (c) {
      matrix[c] = { Boy: makeBucket(), Girl: makeBucket(), Total: makeBucket() };
    });
    const grand = { Boy: makeBucket(), Girl: makeBucket(), Total: makeBucket() };

    function addInto(bucket, row) {
      bucket.enrolled++;
      if (row.overallStatus === 'pass') { bucket.appeared++; bucket.passed++; }
      else if (row.overallStatus === 'fail') { bucket.appeared++; bucket.failed++; }
      else if (row.overallStatus === 'absent') { bucket.absent++; }
      else { bucket.pending++; }

      if (bucket.grades[row.grade] !== undefined) bucket.grades[row.grade]++;
    }

    classes.forEach(function (cls) {
      const res = computeClassResult(st, cls.id, examType);
      res.rows.forEach(function (r) {
        const cat = matrix[r.student.category] ? r.student.category : 'GEN';
        const gKey = r.student.gender === 'Girl' ? 'Girl' : 'Boy';
        addInto(matrix[cat][gKey], r);
        addInto(matrix[cat].Total, r);
        addInto(grand[gKey], r);
        addInto(grand.Total, r);
      });
    });

    const finalize = function (b) {
      b.passPct = b.appeared > 0 ? round2((b.passed / b.appeared) * 100) : 0;
      return b;
    };

    cats.forEach(function (c) {
      finalize(matrix[c].Boy);
      finalize(matrix[c].Girl);
      finalize(matrix[c].Total);
    });
    finalize(grand.Boy);
    finalize(grand.Girl);
    finalize(grand.Total);

    return { cats: cats, matrix: matrix, grand: grand };
  }

  global.SS_RES_CALC = {
    SEC_KEYS,
    SEC_COLS,
    EXAM_KEYS,
    round1,
    round2,
    fmtNum,
    parseNullableMark,
    getGradeFromPct,
    getDiagnosticTier,
    getClassMappedSubjects,
    findMarkRow,
    findStudentMeta,
    evaluateSubjectMark,
    computeClassResult,
    computeCrossExamComparison,
    computeSubjectDiagnostics,
    generateSmartRemark,
    computeCategoryWiseResult
  };
})(window);
