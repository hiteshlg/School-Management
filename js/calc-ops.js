// Phase 8 v1.2.0
/* ==========================================================================
   PHASE 8 OPERATIONS ENGINE: ATTENDANCE (#1), CLASS MGMT (#14), PRINCIPAL (#17)
   Single Source of Truth: Reads straight from st.students, st.classes,
   st.staff, st.res_marks, and SS_FIN_CALC without duplicating records.
   ========================================================================== */
(function (global) {
  'use strict';

  const STU_STATUSES = Object.freeze([
    { code: 'P', gu: 'હાજર',    en: 'Present', short: 'P', bg: '#DCFCE7', fg: '#15803D', border: '#86EFAC' },
    { code: 'A', gu: 'ગેરહાજર', en: 'Absent',  short: 'A', bg: '#FFE4E6', fg: '#BE123C', border: '#FDA4AF' },
    { code: 'L', gu: 'રજા',     en: 'Leave',   short: 'L', bg: '#FEF3C7', fg: '#92400E', border: '#FCD34D' }
  ]);

  const STAFF_STATUSES = Object.freeze([
    { code: 'P',  gu: 'હાજર',     en: 'Present',         bg: '#DCFCE7', fg: '#15803D' },
    { code: 'CL', gu: 'CL',       en: 'Casual Leave',    bg: '#FEF3C7', fg: '#92400E' },
    { code: 'CO', gu: 'વળતર',     en: 'Comp Off',        bg: '#FCE7F3', fg: '#9D174D' },
    { code: 'ML', gu: 'ML',       en: 'Medical Leave',   bg: '#DBEAFE', fg: '#1D4ED8' },
    { code: 'EL', gu: 'EL',       en: 'Earned Leave',    bg: '#E0E7FF', fg: '#4338CA' },
    { code: 'OD', gu: 'OD',       en: 'On Duty / Train', bg: '#CCFBF1', fg: '#0F766E' },
    { code: 'HD', gu: 'HD',       en: 'Half Day',        bg: '#F3E8FF', fg: '#6D28D9' },
    { code: 'AB', gu: 'ગેરહાજર',  en: 'Absent',          bg: '#FFE4E6', fg: '#BE123C' }
  ]);

  const MONTH_NAMES_GU = ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર'];
  const MONTH_NAMES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAY_SHORT_GU = ['રવિ', 'સોમ', 'મંગળ', 'બુધ', 'ગુરુ', 'શુક્ર', 'શનિ'];
  const DAY_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  function pad2(n) { return String(n).padStart(2, '0'); }

  function todayIso() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function currentYm() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }

  function currentTimeHHMM() {
    const d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function nextNoticeNo(notices, ay) {
    const pref = 'NOT/' + (ay || '2026-27') + '/';
    let maxN = 0;
    (notices || []).forEach(function (n) {
      const v = String(n.notice_no || '').trim().toUpperCase();
      const m = v.match(/(\d+)$/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (Number.isFinite(num) && num > maxN) maxN = num;
      }
    });
    return pref + String(maxN + 1).padStart(3, '0');
  }

  function nextOutwardNo(stOrCirculars, ayOverride) {
    const isState = stOrCirculars && !Array.isArray(stOrCirculars) && typeof stOrCirculars === 'object';
    const st = isState ? stOrCirculars : null;
    const circulars = isState ? (st.prn_circulars || []) : (Array.isArray(stOrCirculars) ? stOrCirculars : []);
    const ay = String(ayOverride || (st && st.school && st.school.academic_year) || '2026-27').trim();
    const escAy = ay.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const reAy = new RegExp('(?:^|/)' + escAy + '/(\\d+)\\s*$', 'i');
    let maxN = 0;

    function scanRef(raw) {
      const s = String(raw || '').trim();
      if (!s) return;
      const m = s.match(reAy);
      if (m) {
        const num = parseInt(m[1], 10);
        if (Number.isFinite(num) && num > maxN) maxN = num;
      }
    }

    circulars.forEach(function (c) {
      if (c && c.direction === 'OUTWARD') scanRef(c.ref_no);
    });

    if (st && st.school && st.school.remark_templates && st.school.remark_templates._staff_joining) {
      const sj = st.school.remark_templates._staff_joining;
      if (Array.isArray(sj.letters)) {
        sj.letters.forEach(function (lt) { if (lt) scanRef(lt.outward_no); });
      }
      if (sj.records && typeof sj.records === 'object') {
        Object.keys(sj.records).forEach(function (k) {
          const r = sj.records[k];
          if (!r) return;
          scanRef(r.p2_outward_no);
          scanRef(r.p3_outward_no);
          scanRef(r.p4_outward_no);
          if (Array.isArray(r.verify_letters)) {
            r.verify_letters.forEach(function (vl) { if (vl) scanRef(vl.outward_no); });
          }
        });
      }
    }

    return ay + '/' + String(maxN + 1).padStart(2, '0');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const p = String(iso).slice(0, 10).split('-');
    return p.length === 3 ? (p[2] + '-' + p[1] + '-' + p[0]) : String(iso);
  }

  function fmtYmLabel(ym, lang) {
    const p = String(ym || currentYm()).split('-');
    const y = parseInt(p[0], 10) || 2026;
    const mIdx = Math.max(0, Math.min(11, (parseInt(p[1], 10) || 1) - 1));
    return (lang === 'en' ? MONTH_NAMES_EN[mIdx] : MONTH_NAMES_GU[mIdx]) + ' ' + y;
  }

  function parseDateUtc(iso) {
    const p = String(iso || '').slice(0, 10).split('-');
    if (p.length !== 3) return null;
    return new Date(Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10)));
  }

  function getDayOfWeek(iso) {
    const d = parseDateUtc(iso);
    return d ? d.getUTCDay() : 0; // 0 = Sunday
  }

  function getMonthDays(ym) {
    const p = String(ym || currentYm()).split('-');
    const y = parseInt(p[0], 10) || 2026;
    const m = parseInt(p[1], 10) || 1;
    const total = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const out = [];
    for (let day = 1; day <= total; day++) {
      const iso = y + '-' + pad2(m) + '-' + pad2(day);
      out.push({ day: day, iso: iso, dow: new Date(Date.UTC(y, m - 1, day)).getUTCDay() });
    }
    return out;
  }

  function getTermDateRange(academicYear, termKey) {
    const parts = String(academicYear || '2026-27').split('-');
    const startY = parseInt(parts[0], 10) || 2026;
    const endY = startY + 1;
    if (termKey === 'term1')  return { from: startY + '-06-01', to: startY + '-10-31' };
    if (termKey === 'term2')  return { from: startY + '-11-01', to: endY + '-04-30' };
    return { from: startY + '-06-01', to: endY + '-04-30' };
  }

  function cleanPhoneForWa(raw) {
    const digits = String(raw || '').replace(/[^0-9]/g, '');
    if (digits.length === 10) return '91' + digits;
    if (digits.length === 12 && digits.startsWith('91')) return digits;
    return '';
  }

  /* ---------- HOLIDAY & WORKING DAY RESOLUTION ---------- */
  function getHolidayMap(holidays) {
    const map = {};
    (holidays || []).forEach(function (h) {
      if (h && h.holiday_date) map[String(h.holiday_date).slice(0, 10)] = h;
    });
    return map;
  }

  function getDayStatus(iso, holidayMap) {
    const h = holidayMap ? holidayMap[iso] : null;
    if (h && h.holiday_type === 'SPECIAL_WORKING') {
      return { isWorking: true, isSunday: getDayOfWeek(iso) === 0, holiday: h, code: 'W' };
    }
    if (h && (h.holiday_type === 'HOLIDAY' || h.holiday_type === 'VACATION')) {
      return { isWorking: false, isSunday: getDayOfWeek(iso) === 0, holiday: h, code: 'H' };
    }
    if (getDayOfWeek(iso) === 0) {
      return { isWorking: false, isSunday: true, holiday: h || null, code: 'S' };
    }
    return { isWorking: true, isSunday: false, holiday: h || null, code: h && h.holiday_type === 'EXAM_DAY' ? 'E' : 'W' };
  }

  function getClassStudents(st, cls) {
    if (global.SS_EXAM_CALC && typeof global.SS_EXAM_CALC.getActiveStudentsForClass === 'function') {
      return global.SS_EXAM_CALC.getActiveStudentsForClass(st, cls);
    }
    return ((st && st.students) || []).filter(function (s) {
      return s.status === 'active' && cls && s.class_id === cls.id;
    }).sort(function (a, b) {
      return (parseInt(a.roll_no, 10) || 9999) - (parseInt(b.roll_no, 10) || 9999);
    });
  }

  /* ---------- STUDENT ATTENDANCE: MONTHLY & RANGE AGGREGATION ---------- */
  function computeClassMonthlyAttendance(st, cls, ym) {
    const days = getMonthDays(ym);
    const hMap = getHolidayMap(st.att_holidays);
    const students = cls ? getClassStudents(st, cls) : [];
    const boysEnrolled = students.filter(function (s) { return s.gender === 'Boy'; }).length;
    const girlsEnrolled = students.filter(function (s) { return s.gender === 'Girl'; }).length;
    const recsByDate = {};
    (st.att_student_daily || []).forEach(function (row) {
      if (cls && row.class_id === cls.id && String(row.att_date || '').startsWith(ym)) {
        recsByDate[String(row.att_date).slice(0, 10)] = row;
      }
    });

    const dayMeta = days.map(function (d) {
      const ds = getDayStatus(d.iso, hMap);
      const recRow = recsByDate[d.iso] || null;
      const hasMarks = Boolean(ds.isWorking && recRow && recRow.records && Object.keys(recRow.records).length > 0);
      return Object.assign({}, d, ds, { hasMarks: hasMarks, recRow: recRow });
    });

    const scheduledWorkingDays = dayMeta.filter(function (d) { return d.isWorking; }).length;

    const dailyTotals = {};
    let sumMarkedPres = 0, sumMarkedAbsent = 0, sumMarkedLeave = 0, sumMarkedTotal = 0;
    let sumBoysPres = 0, sumGirlsPres = 0;
    let markedWorkingDays = 0;

    dayMeta.forEach(function (dm) {
      let p = 0, a = 0, l = 0, bP = 0, gP = 0;
      if (dm.isWorking && dm.recRow && dm.recRow.records) {
        students.forEach(function (stu) {
          const val = dm.recRow.records[stu.id];
          if (val === 'P') {
            p++;
            if (stu.gender === 'Boy') bP++;
            else if (stu.gender === 'Girl') gP++;
          } else if (val === 'A') a++;
          else if (val === 'L') l++;
        });
      }
      const tot = p + a + l;
      dailyTotals[dm.iso] = { P: p, A: a, L: l, boysP: bP, girlsP: gP, total: tot };
      if (dm.isWorking && tot > 0) {
        markedWorkingDays++;
        sumMarkedPres += p;
        sumMarkedAbsent += a;
        sumMarkedLeave += l;
        sumBoysPres += bP;
        sumGirlsPres += gP;
        sumMarkedTotal += tot;
      }
    });

    const rows = students.map(function (stu) {
      let P = 0, A = 0, L = 0;
      const byDay = {};
      dayMeta.forEach(function (dm) {
        const val = (dm.isWorking && dm.recRow && dm.recRow.records) ? (dm.recRow.records[stu.id] || '') : '';
        byDay[dm.day] = val;
        if (val === 'P') P++;
        else if (val === 'A') A++;
        else if (val === 'L') L++;
      });
      const marked = P + A + L;
      const pct = marked > 0 ? Math.round((P / marked) * 1000) / 10 : null;
      return { student: stu, byDay: byDay, P: P, A: A, L: L, marked: marked, pct: pct };
    });

    const classAvgPct = sumMarkedTotal > 0 ? Math.round((sumMarkedPres / sumMarkedTotal) * 1000) / 10 : null;
    const avgAttendance = markedWorkingDays > 0 ? Math.round((sumMarkedPres / markedWorkingDays) * 100) / 100 : null;
    const avgBoysAttendance = markedWorkingDays > 0 ? Math.round((sumBoysPres / markedWorkingDays) * 100) / 100 : null;
    const avgGirlsAttendance = markedWorkingDays > 0 ? Math.round((sumGirlsPres / markedWorkingDays) * 100) / 100 : null;

    return {
      ym: ym,
      days: dayMeta,
      scheduledWorkingDays: scheduledWorkingDays,
      markedWorkingDays: markedWorkingDays,
      totalStudents: students.length,
      boysEnrolled: boysEnrolled,
      girlsEnrolled: girlsEnrolled,
      totalPresentDays: sumMarkedPres,
      totalAbsentDays: sumMarkedAbsent,
      totalLeaveDays: sumMarkedLeave,
      totalBoysPresentDays: sumBoysPres,
      totalGirlsPresentDays: sumGirlsPres,
      avgAttendance: avgAttendance,
      avgBoysAttendance: avgBoysAttendance,
      avgGirlsAttendance: avgGirlsAttendance,
      rows: rows,
      dailyTotals: dailyTotals,
      classAvgPct: classAvgPct
    };
  }

  function computeAllClassesMonthlyAverage(st, ym) {
    const classes = (st && st.classes) || [];
    let schoolEnrolled = 0;
    let schoolAvgSum = 0;
    let hasAnyAvg = false;

    const list = classes.map(function (cls) {
      const m = computeClassMonthlyAttendance(st, cls, ym);
      schoolEnrolled += m.totalStudents;
      if (m.avgAttendance !== null) {
        schoolAvgSum += m.avgAttendance;
        hasAnyAvg = true;
      }
      return {
        cls: cls,
        totalStudents: m.totalStudents,
        boysEnrolled: m.boysEnrolled,
        girlsEnrolled: m.girlsEnrolled,
        markedWorkingDays: m.markedWorkingDays,
        totalPresentDays: m.totalPresentDays,
        totalBoysPresentDays: m.totalBoysPresentDays,
        totalGirlsPresentDays: m.totalGirlsPresentDays,
        avgAttendance: m.avgAttendance,
        avgBoysAttendance: m.avgBoysAttendance,
        avgGirlsAttendance: m.avgGirlsAttendance,
        classAvgPct: m.classAvgPct
      };
    });

    return {
      ym: ym,
      classes: list,
      schoolEnrolled: schoolEnrolled,
      schoolAvgAttendance: hasAnyAvg ? Math.round(schoolAvgSum * 100) / 100 : null
    };
  }

  function computeStudentAttendanceRange(st, classId, fromIso, toIso) {
    const cls = (st.classes || []).find(function (c) { return c.id === classId; });
    const students = cls ? getClassStudents(st, cls) : [];
    const hMap = getHolidayMap(st.att_holidays);

    const matchingRows = (st.att_student_daily || []).filter(function (row) {
      const dt = String(row.att_date || '').slice(0, 10);
      if (classId && row.class_id !== classId) return false;
      if (fromIso && dt < fromIso) return false;
      if (toIso && dt > toIso) return false;
      const ds = getDayStatus(dt, hMap);
      return ds.isWorking && row.records && Object.keys(row.records).length > 0;
    }).sort(function (a, b) {
      return String(a.att_date || '').localeCompare(String(b.att_date || ''));
    });

    const totalWorkingDays = matchingRows.length;
    const stats = students.map(function (stu) {
      let P = 0, A = 0, L = 0, curStreakA = 0, maxStreakA = 0, lastAbsentDate = '';
      matchingRows.forEach(function (row) {
        const val = row.records[stu.id];
        if (!val) return;
        if (val === 'P') {
          P++;
          curStreakA = 0;
        } else if (val === 'A') {
          A++;
          curStreakA++;
          lastAbsentDate = String(row.att_date).slice(0, 10);
          if (curStreakA > maxStreakA) maxStreakA = curStreakA;
        } else if (val === 'L') {
          L++;
          curStreakA = 0;
        }
      });
      const marked = P + A + L;
      const pct = marked > 0 ? Math.round((P / marked) * 1000) / 10 : null;
      return {
        student: stu,
        P: P,
        A: A,
        L: L,
        marked: marked,
        workingDays: totalWorkingDays,
        pct: pct,
        currentAbsentStreak: curStreakA,
        maxAbsentStreak: maxStreakA,
        lastAbsentDate: lastAbsentDate,
        isLow: pct !== null && pct < 75,
        isCritical: pct !== null && pct < 60,
        isStreakAlert: curStreakA >= 3
      };
    });

    return {
      cls: cls,
      from: fromIso,
      to: toIso,
      workingDays: totalWorkingDays,
      stats: stats,
      lowList: stats.filter(function (x) { return x.isLow || x.isStreakAlert; })
    };
  }

  function computeSchoolDailySummary(st, dateIso) {
    const classes = st.classes || [];
    const hMap = getHolidayMap(st.att_holidays);
    const dayStatus = getDayStatus(dateIso, hMap);
    const byClass = [];
    let totActive = 0, totP = 0, totA = 0, totL = 0, boysP = 0, girlsP = 0, markedClasses = 0;

    classes.forEach(function (cls) {
      const stuList = getClassStudents(st, cls);
      const rec = (st.att_student_daily || []).find(function (r) {
        return r.class_id === cls.id && String(r.att_date || '').slice(0, 10) === dateIso;
      });
      let p = 0, a = 0, l = 0, bP = 0, gP = 0;
      if (rec && rec.records) {
        stuList.forEach(function (stu) {
          const v = rec.records[stu.id];
          if (v === 'P') { p++; if (stu.gender === 'Boy') bP++; else if (stu.gender === 'Girl') gP++; }
          else if (v === 'A') a++;
          else if (v === 'L') l++;
        });
      }
      const marked = p + a + l;
      if (marked > 0) markedClasses++;
      totActive += stuList.length;
      totP += p; totA += a; totL += l; boysP += bP; girlsP += gP;
      byClass.push({ cls: cls, active: stuList.length, P: p, A: a, L: l, boysP: bP, girlsP: gP, marked: marked, pct: marked > 0 ? Math.round((p / marked) * 1000) / 10 : null });
    });

    const totalMarked = totP + totA + totL;
    return {
      dateIso: dateIso,
      dayStatus: dayStatus,
      totalClasses: classes.length,
      markedClasses: markedClasses,
      totalActive: totActive,
      P: totP, A: totA, L: totL, boysP: boysP, girlsP: girlsP,
      marked: totalMarked,
      pct: totalMarked > 0 ? Math.round((totP / totalMarked) * 1000) / 10 : null,
      byClass: byClass
    };
  }

  /* ---------- BRIDGE: COMPUTE RESULT META ATTENDANCE PATCH ---------- */
  function buildResultMetaAttendancePatch(st, classId, examType, fromIso, toIso) {
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const range = computeStudentAttendanceRange(st, classId, fromIso, toIso);
    const existingMeta = st.res_student_meta || [];
    const patches = [];
    range.stats.forEach(function (sr) {
      if (sr.marked === 0) return;
      const ex = existingMeta.find(function (m) {
        return m.academic_year === ay && m.exam_type === examType && m.student_id === sr.student.id;
      });
      patches.push({
        id: ex ? ex.id : undefined,
        academic_year: ay,
        exam_type: examType,
        student_id: sr.student.id,
        present_days: sr.P,
        working_days: sr.marked,
        issue_date: ex ? (ex.issue_date || null) : null,
        overall_remark: ex ? (ex.overall_remark || '') : ''
      });
    });
    return { workingDays: range.workingDays, patches: patches };
  }

  /* ---------- STAFF MONTHLY MUSTER & LEAVE SUMMARY ---------- */
  function computeStaffMonthlyAttendance(st, ym) {
    const days = getMonthDays(ym);
    const hMap = getHolidayMap(st.att_holidays);
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const yearPrefix = String(ym).slice(0, 4);

    const monthRecs = {};
    (st.att_staff_daily || []).forEach(function (row) {
      const dt = String(row.att_date || '').slice(0, 10);
      if (dt.startsWith(ym)) monthRecs[dt] = row;
    });

    const yearRows = (st.att_staff_daily || []).filter(function (row) {
      return String(row.att_date || '').startsWith(yearPrefix);
    });

    const dayMeta = days.map(function (d) {
      const ds = getDayStatus(d.iso, hMap);
      return Object.assign({}, d, ds, { recRow: monthRecs[d.iso] || null });
    });

    const rows = staff.map(function (t) {
      const counts = { P: 0, CL: 0, CO: 0, ML: 0, EL: 0, OD: 0, HD: 0, AB: 0 };
      const byDay = {};
      dayMeta.forEach(function (dm) {
        const entry = dm.recRow && dm.recRow.records ? dm.recRow.records[t.id] : null;
        const code = entry ? (typeof entry === 'string' ? entry : (entry.status || '')) : '';
        byDay[dm.day] = code;
        if (code && Object.prototype.hasOwnProperty.call(counts, code)) counts[code]++;
      });

      let clYearUsed = 0;
      yearRows.forEach(function (yr) {
        const entry = yr.records ? yr.records[t.id] : null;
        const code = entry ? (typeof entry === 'string' ? entry : (entry.status || '')) : '';
        if (code === 'CL') clYearUsed++;
        else if (code === 'HD') clYearUsed += 0.5;
      });

      return { staff: t, byDay: byDay, counts: counts, clYearUsed: clYearUsed };
    });

    return { ym: ym, days: dayMeta, rows: rows };
  }

  /* ---------- CLASS MANAGEMENT: ROLL NUMBER VALIDATION & SNAPSHOT ---------- */
  function analyzeClassRolls(students) {
    const seen = {};
    const duplicates = [];
    const missing = [];
    (students || []).forEach(function (s) {
      const r = String(s.roll_no || '').trim();
      if (!r) { missing.push(s); return; }
      if (seen[r]) {
        if (!duplicates.includes(r)) duplicates.push(r);
      } else {
        seen[r] = true;
      }
    });
    return { missing: missing, duplicates: duplicates, isClean: missing.length === 0 && duplicates.length === 0 };
  }

  function buildRollAutoPlan(students, mode) {
    const list = (students || []).slice();
    const cmpName = function (a, b) {
      const na = String(a.full_name_gu || a.full_name_en || '').toLowerCase();
      const nb = String(b.full_name_gu || b.full_name_en || '').toLowerCase();
      return na.localeCompare(nb);
    };
    const cmpGr = function (a, b) {
      return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0);
    };

    if (mode === 'boys_first') {
      list.sort(function (a, b) {
        const ga = a.gender === 'Boy' ? 0 : 1;
        const gb = b.gender === 'Boy' ? 0 : 1;
        return ga !== gb ? ga - gb : cmpName(a, b);
      });
    } else if (mode === 'girls_first') {
      list.sort(function (a, b) {
        const ga = a.gender === 'Girl' ? 0 : 1;
        const gb = b.gender === 'Girl' ? 0 : 1;
        return ga !== gb ? ga - gb : cmpName(a, b);
      });
    } else if (mode === 'gr') {
      list.sort(cmpGr);
    } else {
      list.sort(cmpName);
    }

    return list.map(function (s, idx) {
      return { student: s, newRoll: String(idx + 1) };
    });
  }

  function computeClassMgmtSnapshot(st, classId) {
    const cls = (st.classes || []).find(function (c) { return c.id === classId; });
    const students = cls ? getClassStudents(st, cls) : [];
    const rollCheck = analyzeClassRolls(students);
    const notes = (st.cls_notes || []).filter(function (n) { return n.class_id === classId; })
      .sort(function (a, b) { return String(b.entry_date || '').localeCompare(String(a.entry_date || '')); });
    const openTasks = notes.filter(function (n) { return n.entry_type === 'TASK' && n.status !== 'DONE'; });
    const teacher = cls && cls.class_teacher_id ? (st.staff || []).find(function (t) { return t.id === cls.class_teacher_id; }) : null;
    const monthAtt = cls ? computeClassMonthlyAttendance(st, cls, currentYm()) : null;

    let boys = 0, girls = 0;
    const catCount = { GEN: 0, SC: 0, ST: 0, OBC: 0 };
    students.forEach(function (s) {
      if (s.gender === 'Boy') boys++;
      else if (s.gender === 'Girl') girls++;
      if (catCount[s.category] !== undefined) catCount[s.category]++;
    });

    return {
      cls: cls,
      teacher: teacher,
      students: students,
      boys: boys,
      girls: girls,
      catCount: catCount,
      rollCheck: rollCheck,
      notes: notes,
      openTasks: openTasks,
      monthAtt: monthAtt
    };
  }

  /* ---------- CLASS OVERALL PERFORMANCE & GRADING ENGINE (#14) ---------- */
  function scoreToClassGrade(pct) {
    if (pct === null || pct === undefined || isNaN(pct)) return '—';
    if (pct >= 88) return 'A+';
    if (pct >= 74) return 'A';
    if (pct >= 58) return 'B';
    return 'C';
  }

  function computeRubricEntry(e) {
    const c = Math.max(0, Math.min(10, Number(e.cleanliness_score || 0)));
    const b = Math.max(0, Math.min(10, Number(e.behaviour_score || 0)));
    const a = Math.max(0, Math.min(10, Number(e.assembly_score || 0)));
    const h = Math.max(0, Math.min(10, Number(e.homework_score || 0)));
    const s = Math.max(0, Math.min(10, Number(e.achievement_score || 0)));
    const total50 = c + b + a + h + s;
    const pct = Math.round((total50 / 50) * 1000) / 10;
    return {
      cleanliness: c, behaviour: b, assembly: a, homework: h, achievement: s,
      total50: total50, pct: pct, grade: scoreToClassGrade(pct)
    };
  }

  function computeClassPerformanceSummary(st, classId) {
    const cls = (st.classes || []).find(function (c) { return c.id === classId; }) || null;
    const teacher = cls && cls.class_teacher_id ? (st.staff || []).find(function (t) { return t.id === cls.class_teacher_id; }) : null;
    const students = cls ? getClassStudents(st, cls) : [];
    const monthAtt = cls ? computeClassMonthlyAttendance(st, cls, currentYm()) : null;

    // Pull live academic result performance from SS_RES_CALC (Term 1 / Term 2 / Annual)
    const examResults = {};
    let latestExamAvg = null;
    let latestPassPct = null;
    if (cls && global.SS_RES_CALC) {
      ['term1', 'term2', 'annual'].forEach(function (et) {
        try {
          const r = global.SS_RES_CALC.computeClassResult(st, cls.id, et);
          examResults[et] = r.summary;
          if (r.summary && r.summary.appeared > 0) {
            latestExamAvg = r.summary.avgPct;
            latestPassPct = r.summary.passPct;
          }
        } catch (err) {
          examResults[et] = null;
        }
      });
    }

    // Class co-scholastic & achievements grading records (cls_performance)
    const entries = (st.cls_performance || []).filter(function (p) {
      return p.class_id === classId;
    }).sort(function (a, b) {
      return String(b.eval_date || '').localeCompare(String(a.eval_date || ''));
    }).map(function (p) {
      return { row: p, score: computeRubricEntry(p) };
    });

    let rubricAvgPct = null;
    const dimAvgs = { cleanliness: null, behaviour: null, assembly: null, homework: null, achievement: null };
    if (entries.length) {
      let sC = 0, sB = 0, sA = 0, sH = 0, sAc = 0, sPct = 0;
      entries.forEach(function (en) {
        sC += en.score.cleanliness;
        sB += en.score.behaviour;
        sA += en.score.assembly;
        sH += en.score.homework;
        sAc += en.score.achievement;
        sPct += en.score.pct;
      });
      const n = entries.length;
      dimAvgs.cleanliness = Math.round((sC / n) * 10) / 10;
      dimAvgs.behaviour   = Math.round((sB / n) * 10) / 10;
      dimAvgs.assembly    = Math.round((sA / n) * 10) / 10;
      dimAvgs.homework    = Math.round((sH / n) * 10) / 10;
      dimAvgs.achievement = Math.round((sAc / n) * 10) / 10;
      rubricAvgPct = Math.round((sPct / n) * 10) / 10;
    }

    // Weighted overall class score: combines available dimensions cleanly
    // Academic Result (40%) + Co-Scholastic/Cleanliness/Behaviour/Achievements (40%) + Attendance (20%)
    let wSum = 0, wTot = 0;
    if (latestExamAvg !== null) { wSum += latestExamAvg * 0.4; wTot += 0.4; }
    if (rubricAvgPct !== null)  { wSum += rubricAvgPct * 0.4;  wTot += 0.4; }
    if (monthAtt && monthAtt.classAvgPct !== null) { wSum += monthAtt.classAvgPct * 0.2; wTot += 0.2; }
    const overallPct = wTot > 0 ? Math.round((wSum / wTot) * 10) / 10 : null;
    const overallGrade = scoreToClassGrade(overallPct);

    return {
      cls: cls,
      teacher: teacher,
      studentCount: students.length,
      examResults: examResults,
      latestExamAvg: latestExamAvg,
      latestPassPct: latestPassPct,
      monthAttPct: monthAtt ? monthAtt.classAvgPct : null,
      rubricAvgPct: rubricAvgPct,
      dimAvgs: dimAvgs,
      entries: entries,
      overallPct: overallPct,
      overallGrade: overallGrade
    };
  }

  /* ---------- PRINCIPAL DESK: CROSS-MODULE EXECUTIVE SNAPSHOT ---------- */
  function computePrincipalSnapshot(st, dateIso) {
    const dt = dateIso || todayIso();
    const students = (st.students || []);
    const activeStudents = students.filter(function (s) { return s.status === 'active'; });
    const activeBoys = activeStudents.filter(function (s) { return s.gender === 'Boy'; }).length;
    const activeGirls = activeStudents.filter(function (s) { return s.gender === 'Girl'; }).length;
    const staffActive = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const schoolAtt = computeSchoolDailySummary(st, dt);

    // Staff attendance for dt
    const stRec = (st.att_staff_daily || []).find(function (r) { return String(r.att_date || '').slice(0, 10) === dt; });
    let staffPresent = 0, staffOnLeave = 0, staffMarked = 0;
    if (stRec && stRec.records) {
      staffActive.forEach(function (t) {
        const entry = stRec.records[t.id];
        const code = entry ? (typeof entry === 'string' ? entry : (entry.status || '')) : '';
        if (!code) return;
        staffMarked++;
        if (code === 'P' || code === 'OD' || code === 'HD') staffPresent++;
        else staffOnLeave++;
      });
    }

    // Finance summary (optional read-only bridge to Phase 7)
    let finClosing = null, finPendingBills = 0;
    if (global.SS_FIN_CALC) {
      try {
        const fy = global.SS_FIN_CALC.getDefaultFY();
        const fSnap = global.SS_FIN_CALC.computeFinanceSnapshot(st, fy);
        finClosing = fSnap.totals.closing;
        finPendingBills = fSnap.bills.filter(function (b) { return b.status !== 'PAID'; }).length;
      } catch (e) { /* safe fallback */ }
    }

    const circulars = (st.prn_circulars || []);
    const pendingInward = circulars.filter(function (c) { return c.direction === 'INWARD' && c.status === 'PENDING'; });
    const pendingOutward = circulars.filter(function (c) { return c.direction === 'OUTWARD' && c.status === 'PENDING'; });
    const meetings = (st.prn_meetings || []).slice().sort(function (a, b) { return String(b.meeting_date || '').localeCompare(String(a.meeting_date || '')); });
    const logs = (st.prn_logs || []).slice().sort(function (a, b) { return String(b.log_date || '').localeCompare(String(a.log_date || '')); });
    const openLogs = logs.filter(function (l) { return l.status !== 'DONE' && (l.log_type === 'TASK' || Boolean(l.followup_date)); });
    const openClassTasks = (st.cls_notes || []).filter(function (n) { return n.entry_type === 'TASK' && n.status !== 'DONE'; });

    const notices = (st.prn_notices || []).slice().sort(function (a, b) { return String(b.notice_date || '').localeCompare(String(a.notice_date || '')); });
    const visitors = (st.prn_visitors || []).slice().sort(function (a, b) { return String(b.visit_date || '').localeCompare(String(a.visit_date || '')); });
    const todayVisitors = visitors.filter(function (v) { return String(v.visit_date || '').slice(0, 10) === dt; });
    const movements = (st.prn_movements || []).slice().sort(function (a, b) { return String(b.move_date || '').localeCompare(String(a.move_date || '')); });
    const currentlyOutStaff = movements.filter(function (m) { return m.status === 'OUT'; });

    return {
      dateIso: dt,
      activeTotal: activeStudents.length,
      activeBoys: activeBoys,
      activeGirls: activeGirls,
      draftCount: students.filter(function (s) { return s.status === 'draft'; }).length,
      lcCount: students.filter(function (s) { return s.status === 'lc_issued'; }).length,
      staffCount: staffActive.length,
      classCount: (st.classes || []).length,
      schoolAtt: schoolAtt,
      staffPresent: staffPresent,
      staffOnLeave: staffOnLeave,
      staffMarked: staffMarked,
      finClosing: finClosing,
      finPendingBills: finPendingBills,
      pendingInward: pendingInward,
      pendingOutward: pendingOutward,
      totalCirculars: circulars.length,
      meetings: meetings,
      logs: logs,
      openLogs: openLogs,
      openClassTasks: openClassTasks,
      notices: notices,
      visitors: visitors,
      todayVisitors: todayVisitors,
      movements: movements,
      currentlyOutStaff: currentlyOutStaff,
      smcMembersCount: (st.smc_members || []).filter(function (m) { return m.is_active !== false; }).length,
      smcResolutionsCount: (st.smc_resolutions || []).length,
      balSamitisCount: (st.bal_samitis || []).length,
      ptaMeetingsCount: (st.pta_meetings || []).length,
      eventsCount: (st.act_events || []).length,
      awardsCount: (st.act_awards || []).length,
      omrTestsCount: (st.omr_tests || []).length,
      omrGradedCount: (st.omr_results || []).length,
      compOffCreditsCount: (st.staff_comp_offs || []).length
    };
  }

  /* ---------- 8 RAM-ISOLATED SELF-DIAGNOSTICS TESTS ---------- */
  function runOpsSelfDiagnostics() {
    const results = [];
    function check(nameGu, nameEn, cond, detail) {
      results.push({ nameGu: nameGu, nameEn: nameEn, pass: Boolean(cond), detail: detail || '' });
    }

    const sim = {
      school: { academic_year: '2026-27' },
      classes: [{ id: 'c1', standard: '9', division: 'A', stream: '' }],
      staff: [{ id: 't1', name_en: 'T1', is_active: true }, { id: 't2', name_en: 'T2', is_active: true }],
      students: [
        { id: 's1', gr_no: '101', class_id: 'c1', standard: '9', division: 'A', status: 'active', gender: 'Boy', roll_no: '1', full_name_en: 'Amit' },
        { id: 's2', gr_no: '102', class_id: 'c1', standard: '9', division: 'A', status: 'active', gender: 'Girl', roll_no: '1', full_name_en: 'Priya' },
        { id: 's3', gr_no: '103', class_id: 'c1', standard: '9', division: 'A', status: 'active', gender: 'Boy', roll_no: '', full_name_en: 'Ravi' }
      ],
      att_holidays: [
        { holiday_date: '2026-08-15', holiday_type: 'HOLIDAY', title_en: 'Independence Day' },
        { holiday_date: '2026-08-16', holiday_type: 'SPECIAL_WORKING', title_en: 'Sunday Exam Prep' } // Sunday override!
      ],
      att_student_daily: [
        { class_id: 'c1', att_date: '2026-08-12', records: { s1: 'P', s2: 'A', s3: 'P' } },
        { class_id: 'c1', att_date: '2026-08-13', records: { s1: 'P', s2: 'A', s3: 'L' } },
        { class_id: 'c1', att_date: '2026-08-14', records: { s1: 'P', s2: 'A', s3: 'P' } },
        { class_id: 'c1', att_date: '2026-08-15', records: { s1: 'A', s2: 'A', s3: 'A' } }, // HOLIDAY — must be ignored!
        { class_id: 'c1', att_date: '2026-08-16', records: { s1: 'P', s2: 'P', s3: 'P' } }  // SPECIAL_WORKING Sunday — must count!
      ],
      att_staff_daily: [
        { att_date: '2026-08-12', records: { t1: { status: 'P' }, t2: { status: 'CL' } } },
        { att_date: '2026-08-13', records: { t1: { status: 'OD' }, t2: { status: 'HD' } } }
      ],
      res_student_meta: [
        { id: 'm1', academic_year: '2026-27', exam_type: 'term1', student_id: 's1', overall_remark: 'Good student' }
      ],
      cls_notes: [{ class_id: 'c1', entry_type: 'TASK', status: 'OPEN' }],
      prn_circulars: [{ direction: 'INWARD', status: 'PENDING' }],
      prn_meetings: [],
      prn_logs: [{ log_type: 'TASK', status: 'OPEN' }]
    };

    // 1. Holiday exclusion & Sunday override
    const hm = getHolidayMap(sim.att_holidays);
    const d15 = getDayStatus('2026-08-15', hm);
    const d16 = getDayStatus('2026-08-16', hm); // Sunday overridden to working
    const d09 = getDayStatus('2026-08-09', hm); // Plain Sunday
    check('1. રવિવાર/રજા બાદ & ખાસ ચાલુ દિવસ ઓવરરાઈડ', '1. Sunday/Holiday Exclusion & Special Working Override',
      !d15.isWorking && d16.isWorking && !d09.isWorking,
      '15 Aug=' + d15.code + ', 16 Aug(Sun Override)=' + d16.code + ', 9 Aug(Sun)=' + d09.code);

    // 2. Range attendance ignores holiday row
    const rg = computeStudentAttendanceRange(sim, 'c1', '2026-08-01', '2026-08-31');
    const s1 = rg.stats.find(function (x) { return x.student.id === 's1'; });
    const s2 = rg.stats.find(function (x) { return x.student.id === 's2'; });
    const s3 = rg.stats.find(function (x) { return x.student.id === 's3'; });
    check('2. વિદ્યાર્થી હાજરી % (રજા ગણાતી નથી)', '2. Student Attendance % (Holidays Excluded)',
      rg.workingDays === 4 && s1.P === 4 && s1.pct === 100 && s2.P === 1 && s2.pct === 25 && s3.P === 3 && s3.L === 1,
      'WD=' + rg.workingDays + ' | s1=' + s1.pct + '% s2=' + s2.pct + '% s3=' + s3.P + 'P/' + s3.L + 'L');

    // 3. Consecutive absence streak detector
    check('3. સતત ગેરહાજરી એલર્ટ (3+ દિવસ)', '3. Consecutive Absence Streak Detector (3+ Days)',
      s2.maxAbsentStreak === 3 && s2.currentAbsentStreak === 0 && s2.isLow && s2.isCritical,
      's2 maxStreak=' + s2.maxAbsentStreak + ', critical=' + s2.isCritical);

    // 4. Low attendance watchlist (< 75%)
    check('4. ઓછી હાજરી વોચલિસ્ટ (< 75%)', '4. Low-Attendance Watchlist (< 75%)',
      rg.lowList.length === 1 && rg.lowList[0].student.id === 's2',
      'Flagged count=' + rg.lowList.length + ' (' + rg.lowList[0].student.full_name_en + ')');

    // 5. Result Marksheet bridge preserves remarks & existing meta ID
    const bridge = buildResultMetaAttendancePatch(sim, 'c1', 'term1', '2026-08-01', '2026-08-31');
    const p1 = bridge.patches.find(function (p) { return p.student_id === 's1'; });
    check('5. ગુણપત્રક હાજરી સિંક (નોંધ સુરક્ષિત)', '5. Result Marksheet Bridge (Preserves Remarks)',
      bridge.patches.length === 3 && p1.id === 'm1' && p1.present_days === 4 && p1.working_days === 4 && p1.overall_remark === 'Good student',
      's1=' + p1.present_days + '/' + p1.working_days + ' remark="' + p1.overall_remark + '"');

    // 6. Staff Muster & CL tally
    const sm = computeStaffMonthlyAttendance(sim, '2026-08');
    const st1 = sm.rows.find(function (r) { return r.staff.id === 't1'; });
    const st2 = sm.rows.find(function (r) { return r.staff.id === 't2'; });
    check('6. સ્ટાફ હાજરી અને CL રજા ગણતરી (HD = 0.5 CL)', '6. Staff Muster & CL Tally (HD = 0.5 CL)',
      st1.counts.P === 1 && st1.counts.OD === 1 && st2.clYearUsed === 1.5,
      't1 P/OD=' + st1.counts.P + '/' + st1.counts.OD + ' | t2 CL=' + st2.clYearUsed);

    // 7. Class roll duplicate/missing detection + auto-numbering
    const rc = analyzeClassRolls(sim.students);
    const rp = buildRollAutoPlan(sim.students, 'alpha');
    check('7. રોલ નંબર ડુપ્લિકેટ તપાસ & ઓટો-એસાઇન', '7. Roll Duplicate/Missing Check & Auto-Assign',
      !rc.isClean && rc.duplicates.includes('1') && rc.missing.length === 1 && rp[0].newRoll === '1' && rp[2].newRoll === '3',
      'Dups=' + rc.duplicates.join(',') + ', Missing=' + rc.missing.length + ', Planned=1..3');

    // 8. Principal Executive Snapshot (handles empty & populated workspaces)
    const ps = computePrincipalSnapshot(sim, '2026-08-12');
    const psEmpty = computePrincipalSnapshot({ students: [], classes: [], staff: [] }, '2026-08-12');
    check('8. આચાર્ય સારાંશ (ખાલી/ભરેલ ડેટા સુરક્ષિત)', '8. Principal Executive Rollup (Zero-Crash Safe)',
      ps.activeTotal === 3 && ps.pendingInward.length === 1 && ps.openClassTasks.length === 1 && psEmpty.activeTotal === 0,
      'Active=' + ps.activeTotal + ', PendingLetters=' + ps.pendingInward.length + ', Tasks=' + ps.openClassTasks.length);

    return {
      allPassed: results.every(function (r) { return r.pass; }),
      passedCount: results.filter(function (r) { return r.pass; }).length,
      totalCount: results.length,
      results: results
    };
  }


  /* ---------- PREVIOUS ACADEMIC YEAR SNAPSHOT (ATTENDANCE + ANNUAL RESULT %) ---------- */
  function getPrevAcademicYear(ay) {
    const m = String(ay || '2026-27').match(/^(\d{4})[-–](\d{2,4})$/);
    if (!m) return '2025-26';
    const y1 = parseInt(m[1], 10) - 1;
    const y2 = String(y1 + 1).slice(-2);
    return y1 + '-' + y2;
  }

  function computeStudentPrevYearSnapshot(st, student, sourceAy) {
    if (!st || !student || !student.id) {
      return { found: false, sourceAy: sourceAy || '', attendanceText: '', presentDays: 0, workingDays: 0, pctText: '', pctValue: null, examUsed: '' };
    }
    const ay = sourceAy || (st.school && st.school.academic_year) || '2026-27';
    const range = getTermDateRange(ay, 'annual');
    const hMap = getHolidayMap(st.att_holidays);
    const sid = student.id;

    // 1. Attendance from att_student_daily (matching academic_year or date range)
    let pDays = 0;
    let mDays = 0;
    (st.att_student_daily || []).forEach(function (row) {
      if (!row || !row.records || !row.records[sid]) return;
      const dt = String(row.att_date || '').slice(0, 10);
      const matchAy = row.academic_year ? (String(row.academic_year) === String(ay)) : (dt >= range.from && dt <= range.to);
      if (!matchAy) return;
      const ds = getDayStatus(dt, hMap);
      if (!ds.isWorking) return;
      const val = row.records[sid];
      if (val === 'P') { pDays++; mDays++; }
      else if (val === 'A' || val === 'L') { mDays++; }
    });

    // Fallback to res_student_meta (annual -> term2 -> term1) if daily attendance wasn't logged
    if (mDays === 0) {
      const metaList = (st.res_student_meta || []).filter(function (m) {
        return m.student_id === sid && String(m.academic_year || '') === String(ay);
      });
      const prefOrder = ['annual', 'term2', 'term1'];
      for (let i = 0; i < prefOrder.length; i++) {
        const hit = metaList.find(function (m) {
          return m.exam_type === prefOrder[i] && ((Number(m.present_days) || 0) > 0 || (Number(m.working_days) || 0) > 0);
        });
        if (hit) {
          pDays = Number(hit.present_days) || 0;
          mDays = Number(hit.working_days) || 0;
          break;
        }
      }
    }

    const attendanceText = mDays > 0
      ? (pDays + '/' + mDays)
      : (pDays > 0 ? String(pDays) : '');

    // 2. Result % from SS_RES_CALC (prefer annual -> term2 -> term1) with direct res_marks fallback
    let pctValue = null;
    let examUsed = '';

    // Determine candidate class IDs for this student in sourceAy
    const stuMarks = (st.res_marks || []).filter(function (m) {
      return m.student_id === sid && String(m.academic_year || '') === String(ay);
    });
    const candidateClassIds = [];
    if (stuMarks.length) {
      stuMarks.forEach(function (m) {
        if (m.class_id && candidateClassIds.indexOf(m.class_id) === -1) candidateClassIds.push(m.class_id);
      });
    }
    if (student.class_id && candidateClassIds.indexOf(student.class_id) === -1) {
      candidateClassIds.push(student.class_id);
    }

    const examOrder = ['annual', 'term2', 'term1'];
    if (global.SS_RES_CALC && typeof global.SS_RES_CALC.computeClassResult === 'function' && candidateClassIds.length) {
      const stForAy = Object.assign({}, st, {
        school: Object.assign({}, st.school || {}, { academic_year: ay })
      });
      outerLoop:
      for (let eIdx = 0; eIdx < examOrder.length; eIdx++) {
        const et = examOrder[eIdx];
        for (let cIdx = 0; cIdx < candidateClassIds.length; cIdx++) {
          try {
            const cRes = global.SS_RES_CALC.computeClassResult(stForAy, candidateClassIds[cIdx], et);
            if (cRes && Array.isArray(cRes.rows)) {
              const sRow = cRes.rows.find(function (r) { return r && r.student && r.student.id === sid; });
              if (sRow) {
                const rawPct = (sRow.pct !== undefined && sRow.pct !== null)
                  ? sRow.pct
                  : (sRow.percentage !== undefined && sRow.percentage !== null)
                    ? sRow.percentage
                    : (sRow.grandPct !== undefined && sRow.grandPct !== null ? sRow.grandPct : null);
                if (rawPct !== null && Number.isFinite(Number(rawPct)) && (Number(sRow.totalObt || sRow.obtained || rawPct) > 0)) {
                  pctValue = Math.round(Number(rawPct) * 100) / 100;
                  examUsed = et;
                  break outerLoop;
                }
              }
            }
          } catch (err) { /* ignore and try fallback */ }
        }
      }
    }

    // Direct res_marks fallback if computeClassResult didn't match (e.g. student already promoted to next class)
    if (pctValue === null && stuMarks.length) {
      for (let eIdx = 0; eIdx < examOrder.length; eIdx++) {
        const et = examOrder[eIdx];
        const em = stuMarks.filter(function (m) { return m.exam_type === et && !m.is_absent; });
        if (!em.length) continue;
        let totObt = 0, totMax = 0;
        em.forEach(function (m) {
          const obt = Number(m.marks_obtained !== undefined ? m.marks_obtained : (m.obtained !== undefined ? m.obtained : m.total_marks)) || 0;
          const mx = Number(m.max_marks || m.total_max || 0);
          totObt += obt;
          if (mx > 0) totMax += mx;
        });
        if (totMax > 0 && totObt > 0) {
          pctValue = Math.round((totObt / totMax) * 10000) / 100;
          examUsed = et;
          break;
        }
      }
    }

    const pctText = pctValue !== null ? String(pctValue) : '';
    return {
      found: Boolean(attendanceText || pctText),
      sourceAy: ay,
      attendanceText: attendanceText,
      presentDays: pDays,
      workingDays: mDays,
      pctText: pctText,
      pctValue: pctValue,
      examUsed: examUsed
    };
  }

  global.SS_OPS_CALC = {
    STU_STATUSES,
    STAFF_STATUSES,
    MONTH_NAMES_GU,
    MONTH_NAMES_EN,
    DAY_SHORT_GU,
    DAY_SHORT_EN,
    todayIso,
    currentYm,
    fmtDate,
    fmtYmLabel,
    getDayOfWeek,
    getMonthDays,
    getTermDateRange,
    cleanPhoneForWa,
    getHolidayMap,
    getDayStatus,
    getClassStudents,
    computeClassMonthlyAttendance,
    computeAllClassesMonthlyAverage,
    computeStudentAttendanceRange,
    computeSchoolDailySummary,
    buildResultMetaAttendancePatch,
    computeStaffMonthlyAttendance,
    analyzeClassRolls,
    buildRollAutoPlan,
    currentTimeHHMM,
    nextNoticeNo,
    nextOutwardNo,
    scoreToClassGrade,
    computeRubricEntry,
    computeClassPerformanceSummary,
    computeClassMgmtSnapshot,
    getPrevAcademicYear,
    computeStudentPrevYearSnapshot,
    computePrincipalSnapshot,
    runOpsSelfDiagnostics
  };
})(window);
