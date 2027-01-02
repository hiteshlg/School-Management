/* ==========================================================================
   PRIORITY 1-4 STRICT FIRST-4-PERIODS TIMETABLE SOLVER & VALIDATOR
   Integrated directly with staff, classes, subjects, class_subject_map.
   Supports Mon-Fri (8 periods) + Saturday (M.D. + 4 periods), multiple recesses,
   2 auto-gen modes (same_weekdays | default_varied), and 4 A4 Landscape PDFs.
   ========================================================================== */
(function (global) {
  'use strict';

  const DAYS_CONFIG = [
    { key: 'Monday',    en: 'Monday',    gu: 'સોમવાર',    periods: 8 },
    { key: 'Tuesday',   en: 'Tuesday',   gu: 'મંગળવાર',   periods: 8 },
    { key: 'Wednesday', en: 'Wednesday', gu: 'બુધવાર',    periods: 8 },
    { key: 'Thursday',  en: 'Thursday',  gu: 'ગુરુવાર',    periods: 8 },
    { key: 'Friday',    en: 'Friday',    gu: 'શુક્રવાર',   periods: 8 },
    { key: 'Saturday',  en: 'Saturday',  gu: 'શનિવાર',    periods: 5 } // 0 = M.D., 1..4 = P1..P4
  ];

  const PASTEL_PALETTE = [
    '#EFF6FF', '#ECFDF5', '#F5F3FF', '#FFFBEB', '#FFF1F2', '#F0FDFA', '#F0F9FF', '#FEFCE8', '#FDF4FF', '#F1F5F9'
  ];

  function createDefaultTimingConfig() {
    return {
      monFri: {
        startTime: '10:50',
        prayerDuration: 20,
        recesses: [
          { id: 'rec_mf_1', name: 'ટૂંકી રિસેસ 1', afterPeriod: 2, duration: 10 },
          { id: 'rec_mf_2', name: 'મોટી રિસેસ (લંચ)', afterPeriod: 4, duration: 40 },
          { id: 'rec_mf_3', name: 'ટૂંકી રિસેસ 2', afterPeriod: 6, duration: 10 }
        ],
        periodDurations: [45, 35, 35, 35, 35, 35, 35, 35]
      },
      saturday: {
        startTime: '07:30',
        prayerDuration: 15,
        recesses: [
          { id: 'rec_sat_1', name: 'શનિવાર રિસેસ', afterPeriod: 3, duration: 15 }
        ],
        periodDurations: [35, 35, 35, 35, 35]
      }
    };
  }

  function getSubjectBg(subId) {
    if (!subId) return '#FFFFFF';
    if (subId === 'MD_FIXED') return '#E0E7FF';
    let h = 0;
    const s = String(subId);
    for (let i = 0; i < s.length; i++) h = s.charCodeAt(i) + ((h << 5) - h);
    return PASTEL_PALETTE[Math.abs(h) % PASTEL_PALETTE.length];
  }

  function parseTimeMins(str) {
    const p = String(str || '10:50').split(':');
    return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
  }

  function formatMins(total) {
    const m = ((total % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60);
    const min = m % 60;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return String(h12).padStart(2, '0') + ':' + String(min).padStart(2, '0');
  }

  function computeTimeline(timingCfg, scheduleKey) {
    const def = createDefaultTimingConfig();
    const cfg = (timingCfg && timingCfg[scheduleKey]) ? timingCfg[scheduleKey] : def[scheduleKey];
    const totalP = scheduleKey === 'saturday' ? 5 : 8;
    let cur = parseTimeMins(cfg.startTime);

    const pStart = formatMins(cur);
    cur += Number(cfg.prayerDuration || 15);
    const pEnd = formatMins(cur);

    const periods = [];
    const recessesByAfter = {};
    const durs = Array.isArray(cfg.periodDurations) ? cfg.periodDurations : def[scheduleKey].periodDurations;

    for (let p = 1; p <= totalP; p++) {
      const d = Number(durs[p - 1] || 35);
      const s = formatMins(cur);
      cur += d;
      const e = formatMins(cur);
      periods.push({ num: p, duration: d, start: s, end: e, range: s + ' - ' + e });

      const recs = (cfg.recesses || []).filter(function (r) { return Number(r.afterPeriod) === p; });
      if (recs.length) {
        recessesByAfter[p] = recs.map(function (r) {
          const rs = formatMins(cur);
          cur += Number(r.duration || 10);
          const re = formatMins(cur);
          return Object.assign({}, r, { start: rs, end: re, range: rs + ' - ' + re });
        });
      }
    }

    return {
      prayer: { start: pStart, end: pEnd, range: pStart + ' - ' + pEnd, duration: Number(cfg.prayerDuration || 15) },
      periods: periods,
      recessesByAfter: recessesByAfter
    };
  }

  function createBlankGrid(classes) {
    const grid = {};
    classes.forEach(function (cls) {
      grid[cls.id] = {};
      DAYS_CONFIG.forEach(function (d) {
        grid[cls.id][d.key] = [];
        for (let p = 0; p < d.periods; p++) {
          grid[cls.id][d.key].push(
            (d.key === 'Saturday' && p === 0)
              ? { subject_id: 'MD_FIXED', teacher_id: 'MD_FIXED' }
              : { subject_id: '', teacher_id: '' }
          );
        }
      });
    });
    return grid;
  }

  function isNonTeachingStaff(t) {
    return Boolean(t && (t.school_section === 'Non-Teaching' || t.eligibility_exam === 'NON_TEACHING' || Number(t.weekly_period_limit) === 0));
  }

  function buildContext(st) {
    const classes = (st.classes || []).slice();
    const subjects = (st.subjects || []).slice();
    const staff = (st.staff || []).filter(function (x) { return x.is_active !== false && !isNonTeachingStaff(x); });
    const csm = (st.class_subject_map || []).slice();

    const subById = {};
    subjects.forEach(function (s) { subById[s.id] = s; });
    const staffById = {};
    staff.forEach(function (t) { staffById[t.id] = t; });
    const clsById = {};
    classes.forEach(function (c) { clsById[c.id] = c; });

    // For each class, list mapped entries: [{ subject_id, teacher_id, weekly_limit, priority, slot_rule, is_core }]
    const classEntries = {};
    classes.forEach(function (cls) {
      const mapped = csm.filter(function (m) { return m.class_id === cls.id && subById[m.subject_id]; });
      classEntries[cls.id] = mapped.map(function (m) {
        const sub = subById[m.subject_id];
        return {
          subject_id: m.subject_id,
          teacher_id: m.teacher_id || '',
          weekly_limit: Number(m.weekly_limit_override || sub.weekly_limit || 6),
          priority: Number(sub.priority || 0),
          slot_rule: sub.slot_rule || 'normal',
          is_core: sub.is_core !== false
        };
      });
    });

    return { classes, subjects, staff, csm, subById, staffById, clsById, classEntries };
  }

  function isPriority(sub) {
    return sub && Number(sub.priority) >= 1 && Number(sub.priority) <= 4;
  }

  function isStrictLast(sub) {
    return sub && sub.slot_rule === 'strict_last';
  }

  function isLastTwo(sub) {
    return sub && (sub.slot_rule === 'last_two' || sub.slot_rule === 'strict_last');
  }

  function isBusyElsewhere(grid, classes, excludeClassId, dayKey, pIdx, teacherId) {
    if (!teacherId || teacherId === 'MD_FIXED') return false;
    for (let i = 0; i < classes.length; i++) {
      const cid = classes[i].id;
      if (cid === excludeClassId) continue;
      const slot = grid[cid] && grid[cid][dayKey] && grid[cid][dayKey][pIdx];
      if (slot && slot.teacher_id === teacherId) return true;
    }
    return false;
  }

  /* ---------- REAL-TIME TIMETABLE VALIDATOR ---------- */
  function validateGrid(grid, st) {
    const ctx = buildContext(st);
    const cellErrors = {};
    const violations = [];
    const teacherCounts = {};
    ctx.staff.forEach(function (t) { teacherCounts[t.id] = 0; });

    function addErr(cid, dayKey, pIdx, rule, msg) {
      const key = cid + '|' + dayKey + '|' + pIdx;
      if (!cellErrors[key]) cellErrors[key] = [];
      if (!cellErrors[key].some(function (e) { return e.msg === msg; })) {
        cellErrors[key].push({ rule: rule, msg: msg });
      }
      violations.push({ cid: cid, dayKey: dayKey, pIdx: pIdx, rule: rule, msg: msg });
    }

    // Count workloads
    ctx.classes.forEach(function (cls) {
      DAYS_CONFIG.forEach(function (d) {
        const slots = (grid && grid[cls.id] && grid[cls.id][d.key]) || [];
        for (let p = 0; p < d.periods; p++) {
          if (d.key === 'Saturday' && p === 0) continue;
          const sl = slots[p];
          if (sl && sl.teacher_id && teacherCounts[sl.teacher_id] !== undefined) {
            teacherCounts[sl.teacher_id] += 1;
          }
        }
      });
    });

    // Check per-class rules
    ctx.classes.forEach(function (cls) {
      const clsName = 'Std ' + cls.standard + (cls.division ? '-' + cls.division : '');
      const ctId = cls.class_teacher_id || '';
      DAYS_CONFIG.forEach(function (d) {
        const slots = (grid && grid[cls.id] && grid[cls.id][d.key]) || [];
        const firstP = d.key === 'Saturday' ? 1 : 0;

        if (ctId && slots[firstP] && slots[firstP].teacher_id && slots[firstP].teacher_id !== ctId) {
          addErr(cls.id, d.key, firstP, 'Class Teacher P1', clsName + ' ' + d.key + ' 1st Period should be Class Teacher.');
        }

        for (let p = 0; p < d.periods; p++) {
          if (d.key === 'Saturday' && p === 0) continue;
          const sl = slots[p];
          if (!sl || !sl.subject_id) {
            addErr(cls.id, d.key, p, 'Empty Slot', clsName + ' ' + d.key + ' P' + (d.key === 'Saturday' ? p : p + 1) + ' is empty.');
            continue;
          }
          const sub = ctx.subById[sl.subject_id];
          // No back-to-back identical subject
          if (p >= 1 && !(d.key === 'Saturday' && p === 1) && slots[p - 1] && slots[p - 1].subject_id === sl.subject_id) {
            addErr(cls.id, d.key, p, 'Back-to-Back', (sub ? sub.name_en : 'Subject') + ' repeated consecutively in ' + clsName + '.');
          }
          // Max 2 consecutive periods for same teacher
          if (p >= 2 && sl.teacher_id && slots[p - 1] && slots[p - 2] &&
              slots[p - 1].teacher_id === sl.teacher_id && slots[p - 2].teacher_id === sl.teacher_id) {
            addErr(cls.id, d.key, p, 'Consecutive Limit', 'Teacher exceeds 2 consecutive periods in ' + clsName + '.');
          }
          // Slot rules (PT = Period 8, Drawing/Computer = P7/P8)
          if (isStrictLast(sub) && (d.key === 'Saturday' || p !== 7)) {
            addErr(cls.id, d.key, p, '8th Period Rule', (sub.name_en) + ' must be in Period 8.');
          } else if (isLastTwo(sub) && !isStrictLast(sub) && (d.key === 'Saturday' || p < 6)) {
            addErr(cls.id, d.key, p, 'Last Periods Rule', (sub.name_en) + ' must be in Period 7 or 8.');
          }
        }
      });
    });

    // Double Booking Check across all classes
    DAYS_CONFIG.forEach(function (d) {
      for (let p = 0; p < d.periods; p++) {
        if (d.key === 'Saturday' && p === 0) continue;
        const map = {};
        ctx.classes.forEach(function (cls) {
          const sl = grid && grid[cls.id] && grid[cls.id][d.key] && grid[cls.id][d.key][p];
          if (sl && sl.teacher_id) {
            if (!map[sl.teacher_id]) map[sl.teacher_id] = [];
            map[sl.teacher_id].push(cls.id);
          }
        });
        Object.keys(map).forEach(function (tid) {
          if (map[tid].length > 1) {
            const tObj = ctx.staffById[tid];
            const msg = (tObj ? tObj.name_en : 'Teacher') + ' double-booked on ' + d.key + ' Slot ' + (p + 1) + '.';
            map[tid].forEach(function (cid) { addErr(cid, d.key, p, 'Double Booking', msg); });
          }
        });
      }
    });

    // Weekly Workload Check
    ctx.staff.forEach(function (t) {
      const cnt = teacherCounts[t.id] || 0;
      if (cnt > Number(t.weekly_period_limit || 36)) {
        violations.push({ cid: '', dayKey: '', pIdx: -1, rule: 'Workload Limit', msg: t.name_en + ' has ' + cnt + '/' + t.weekly_period_limit + ' periods.' });
      }
    });

    const unique = [];
    const seen = new Set();
    violations.forEach(function (v) {
      const k = v.rule + '|' + v.msg;
      if (!seen.has(k)) { seen.add(k); unique.push(v); }
    });

    return { cellErrors: cellErrors, violations: unique, teacherCounts: teacherCounts };
  }

  /* ---------- PRIORITY 1-4 CONSTRAINT-SATISFACTION SOLVER ---------- */
  function generateTimetable(st, mode) {
    const ctx = buildContext(st);
    if (!ctx.classes.length) return { ok: false, error: 'Add at least 1 Class first.' };
    const hasMapped = ctx.classes.some(function (c) { return (ctx.classEntries[c.id] || []).length > 0; });
    if (!hasMapped) return { ok: false, error: 'Map at least 1 Subject to your Class(es) in the Subjects & Mapping tab first.' };

    const sameWeekdays = mode === 'same_weekdays';
    let bestGrid = null;
    let bestErrCount = Infinity;

    for (let attempt = 0; attempt < 24; attempt++) {
      const grid = createBlankGrid(ctx.classes);
      const remTeacher = {};
      ctx.staff.forEach(function (t) { remTeacher[t.id] = Number(t.weekly_period_limit || 36); });

      const remSub = {};
      ctx.classes.forEach(function (cls) {
        remSub[cls.id] = {};
        (ctx.classEntries[cls.id] || []).forEach(function (e) {
          remSub[cls.id][e.subject_id] = e.weekly_limit;
        });
      });

      for (let dIdx = 0; dIdx < DAYS_CONFIG.length; dIdx++) {
        const d = DAYS_CONFIG[dIdx];
        const isSat = d.key === 'Saturday';
        const firstP = isSat ? 1 : 0;

        // Period 1: Lock Class Teacher where possible
        const usedP1 = new Set();
        ctx.classes.forEach(function (cls, cIdx) {
          const entries = ctx.classEntries[cls.id] || [];
          if (!entries.length) return;
          const ctId = cls.class_teacher_id || '';
          let ctEntries = ctId ? entries.filter(function (e) { return e.teacher_id === ctId && !isLastTwo(ctx.subById[e.subject_id]); }) : [];
          if (!ctEntries.length && ctId) ctEntries = entries.filter(function (e) { return e.teacher_id === ctId; });

          if (ctEntries.length && !usedP1.has(ctId)) {
            ctEntries.sort(function (a, b) {
              const pA = a.priority >= 1 ? a.priority : 9;
              const pB = b.priority >= 1 ? b.priority : 9;
              if (pA !== pB) return pA - pB;
              return (remSub[cls.id][b.subject_id] || 0) - (remSub[cls.id][a.subject_id] || 0);
            });
            const pick = sameWeekdays && dIdx > 0 && !isSat
              ? (ctEntries.find(function (e) { return grid[cls.id].Monday[0] && e.subject_id === grid[cls.id].Monday[0].subject_id; }) || ctEntries[0])
              : ctEntries[(dIdx + attempt + cIdx) % ctEntries.length];

            grid[cls.id][d.key][firstP] = { subject_id: pick.subject_id, teacher_id: pick.teacher_id };
            if (pick.teacher_id) {
              usedP1.add(pick.teacher_id);
              if (remTeacher[pick.teacher_id] !== undefined) remTeacher[pick.teacher_id] -= 1;
            }
            remSub[cls.id][pick.subject_id] = (remSub[cls.id][pick.subject_id] || 1) - 1;
          }
        });

        // Remaining periods of day
        for (let p = firstP; p < d.periods; p++) {
          const usedInSlot = new Set();
          ctx.classes.forEach(function (cls) {
            const existing = grid[cls.id][d.key][p];
            if (existing && existing.teacher_id) usedInSlot.add(existing.teacher_id);
          });

          // Order classes (rotate slightly by day/attempt for fairness)
          const ordered = ctx.classes.slice().sort(function (a, b) {
            if (!isSat && p === 7) {
              const aPt = (ctx.classEntries[a.id] || []).some(function (e) { return isStrictLast(ctx.subById[e.subject_id]) && (remSub[a.id][e.subject_id] || 0) > 0; }) ? 1 : 0;
              const bPt = (ctx.classEntries[b.id] || []).some(function (e) { return isStrictLast(ctx.subById[e.subject_id]) && (remSub[b.id][e.subject_id] || 0) > 0; }) ? 1 : 0;
              if (aPt !== bPt) return bPt - aPt;
            }
            return ((ctx.classes.indexOf(a) + dIdx + attempt + p) % ctx.classes.length) - ((ctx.classes.indexOf(b) + dIdx + attempt + p) % ctx.classes.length);
          });

          ordered.forEach(function (cls) {
            const already = grid[cls.id][d.key][p];
            if (already && already.subject_id) return;

            const entries = ctx.classEntries[cls.id] || [];
            if (!entries.length) return;

            const slotsToday = grid[cls.id][d.key];
            const prevSub = (p >= 1 && !(isSat && p === 1)) ? (slotsToday[p - 1].subject_id || '') : '';
            const prev1T = p >= 1 ? (slotsToday[p - 1].teacher_id || '') : '';
            const prev2T = p >= 2 ? (slotsToday[p - 2].teacher_id || '') : '';

            const usedTodayCount = {};
            for (let k = firstP; k < p; k++) {
              const sid = slotsToday[k].subject_id;
              if (sid) usedTodayCount[sid] = (usedTodayCount[sid] || 0) + 1;
            }

            const p1Sub = ctx.subById[slotsToday[firstP].subject_id];
            const prioZoneEnd = isSat ? 5 : ((p1Sub && !isPriority(p1Sub)) ? 5 : 4);
            const inMorningPrio = p < prioZoneEnd;
            const inLastTwo = !isSat && (p === 6 || p === 7);
            const inEighth = !isSat && p === 7;
            const monSlot = (!isSat && dIdx > 0) ? grid[cls.id].Monday[p] : null;

            const scored = [];
            entries.forEach(function (e) {
              const sub = ctx.subById[e.subject_id];
              const tid = e.teacher_id || '';
              if (tid && usedInSlot.has(tid)) return;
              if (prevSub && e.subject_id === prevSub) return;
              if (p >= 2 && tid && prev1T === tid && prev2T === tid) return;
              if (isStrictLast(sub) && !inEighth) return;
              if (isLastTwo(sub) && !inLastTwo) return;

              const rem = remSub[cls.id][e.subject_id] || 0;
              const cntToday = usedTodayCount[e.subject_id] || 0;
              let score = 0;

              if (inMorningPrio) {
                if (isPriority(sub) && cntToday === 0) score += 60000 - (sub.priority * 5000);
                else if (e.is_core && !isPriority(sub) && cntToday === 0) score += 12000;
                else score += 4000 - (cntToday * 800);
              } else if (inLastTwo) {
                if (inEighth && isStrictLast(sub) && rem > 0 && cntToday === 0) score += 70000 + rem * 1500;
                else if (isLastTwo(sub) && !isStrictLast(sub) && rem > 0 && cntToday === 0) score += 45000 + rem * 1000;
                else if (!isPriority(sub) && cntToday === 0) score += 18000;
                else if (!isPriority(sub)) score += 9000 - (cntToday * 700);
                else score += 1000;
              } else {
                if (isPriority(sub) && cntToday === 0 && rem > 0) score += 50000 - (sub.priority * 4000);
                else if (!isPriority(sub) && e.is_core && cntToday === 0) score += 22000;
                else if (!isPriority(sub)) score += 12000 - (cntToday * 800);
                else score += 1500 - (cntToday * 500);
              }

              // Respect subject weekly quota & teacher remaining capacity
              if (rem > 0) score += Math.min(rem, 12) * 350;
              else score -= 6000;

              if (tid && remTeacher[tid] !== undefined) {
                if (remTeacher[tid] > 0) score += Math.min(remTeacher[tid], 36) * 20;
                else score -= 12000;
              }

              if (sameWeekdays && monSlot && monSlot.subject_id === e.subject_id) score += 2400;
              if (tid && prev1T === tid) score -= 200;
              if (!sameWeekdays && attempt > 0) score += Math.random() * 60;

              scored.push({ entry: e, score: score });
            });

            // Fallback if constraints were too tight
            if (!scored.length) {
              entries.forEach(function (e) {
                const sub = ctx.subById[e.subject_id];
                if (isStrictLast(sub) && !inEighth) return;
                if (isLastTwo(sub) && !inLastTwo) return;
                const tid = e.teacher_id || '';
                const clashPenalty = (tid && usedInSlot.has(tid)) ? -50000 : 0;
                const b2bPenalty = (prevSub && e.subject_id === prevSub) ? -10000 : 0;
                scored.push({ entry: e, score: clashPenalty + b2bPenalty + (remSub[cls.id][e.subject_id] || 0) * 100 });
              });
            }

            if (scored.length) {
              scored.sort(function (a, b) { return b.score - a.score; });
              const chosen = scored[0].entry;
              grid[cls.id][d.key][p] = { subject_id: chosen.subject_id, teacher_id: chosen.teacher_id };
              if (chosen.teacher_id) {
                usedInSlot.add(chosen.teacher_id);
                if (remTeacher[chosen.teacher_id] !== undefined) remTeacher[chosen.teacher_id] -= 1;
              }
              remSub[cls.id][chosen.subject_id] = (remSub[cls.id][chosen.subject_id] || 1) - 1;
            }
          });
        }
      }

      const check = validateGrid(grid, st);
      if (check.violations.length < bestErrCount) {
        bestErrCount = check.violations.length;
        bestGrid = grid;
      }
      if (bestErrCount === 0) break;
    }

    return { ok: true, grid: bestGrid, conflicts: bestErrCount };
  }

  /* ---------- SINGLE-PAGE A4 LANDSCAPE PDF BUILDER (4 MODES) ---------- */
  function buildTimetablePdfHtml(st, ttRecord, exportType, targetId, logoDataUrl) {
    const { esc, pickBi, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const ctx = buildContext(st);
    const school = st.school || {};
    const grid = (ttRecord && ttRecord.grid_data) || {};
    const mfT = computeTimeline(ttRecord && ttRecord.timing_config, 'monFri');
    const satT = computeTimeline(ttRecord && ttRecord.timing_config, 'saturday');

    const schoolName = pickBi(school.school_name_en, school.school_name_gu, 'School Name');
    const schoolSub = pickBi(school.subtitle_en, school.subtitle_gu, pickBi(school.address_en, school.address_gu, ''));

    let bannerLeft = '';
    let bannerRight = '';
    let leftSign = isGu ? 'વર્ગ શિક્ષકની સહી' : 'Class Teacher Signature';
    const rightSign = pickBi(school.principal_desig_en, school.principal_desig_gu, isGu ? 'આચાર્યશ્રીની સહી' : 'Principal Signature');

    if (exportType === 'class') {
      const cls = ctx.clsById[targetId] || ctx.classes[0];
      const ct = cls && ctx.staffById[cls.class_teacher_id];
      const cLabel = cls ? ((isGu ? 'ધોરણ ' : 'Class ') + cls.standard + (cls.division ? '-' + cls.division : '') + (cls.stream ? ' (' + cls.stream + ')' : '')) : '';
      bannerLeft = cLabel + (isGu ? ' — સાપ્તાહિક સમયપત્રક' : ' — WEEKLY TIME TABLE');
      bannerRight = (isGu ? 'વર્ગ શિક્ષક: ' : 'Class Teacher: ') + (ct ? pickBi(ct.name_en, ct.name_gu) : '—');
      leftSign = cLabel + ' ' + (isGu ? 'વર્ગ શિક્ષકની સહી' : 'Class Teacher Sign');
    } else if (exportType === 'teacher') {
      const tr = ctx.staffById[targetId] || ctx.staff[0];
      const trName = tr ? pickBi(tr.name_en, tr.name_gu) : '';
      bannerLeft = (isGu ? 'શિક્ષક સમયપત્રક — ' : 'TEACHER TIME TABLE — ') + trName;
      bannerRight = (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'Academic Year: ') + (school.academic_year || '2026-27');
      leftSign = (isGu ? 'શિક્ષકની સહી' : 'Teacher Signature') + (trName ? ' (' + trName + ')' : '');
    } else if (exportType === 'blank') {
      bannerLeft = isGu ? 'ખાલી સમયપત્રક નમૂનો (હાથથી લખવા માટે)' : 'BLANK TIME TABLE TEMPLATE';
      bannerRight = isGu ? 'ધોરણ / વર્ગ: ______________' : 'Class / Div: ______________';
    } else {
      bannerLeft = isGu ? 'સામાન્ય શાળા સમયપત્રક અને બેલ ટાઇમિંગ' : 'GENERAL SCHOOL TIME TABLE & BELL SCHEDULE';
      bannerRight = isGu ? 'સોમ–શુક્ર: 8 તાસ • શનિવાર: M.D. + 4 તાસ' : 'Mon–Fri: 8 Periods • Sat: M.D. + 4 Periods';
    }

    function cellWrap(inner) {
      return '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;width:100%;height:100%;line-height:1.22;padding:2px 3px;box-sizing:border-box;">' + inner + '</div>';
    }

    function slotHtml(dayKey, pIdx) {
      if (exportType === 'general') {
        const num = dayKey === 'Saturday' ? pIdx : pIdx + 1;
        return { bg: '#FFFFFF', html: cellWrap('<div style="font-weight:700;font-size:10.5px;color:#334155;">' + (isGu ? 'તાસ ' : 'Period ') + num + '</div>') };
      }
      if (exportType === 'blank') {
        return { bg: '#FFFFFF', html: cellWrap('<div style="font-size:9px;color:#94A3B8;line-height:1.45;"><div>' + (isGu ? 'વિષય: ________' : 'Sub: ________') + '</div><div>' + (isGu ? 'શિક્ષક: ________' : 'Tr: ________') + '</div></div>') };
      }
      if (exportType === 'class') {
        const sl = grid[targetId] && grid[targetId][dayKey] && grid[targetId][dayKey][pIdx];
        const sub = sl && ctx.subById[sl.subject_id];
        const tr = sl && ctx.staffById[sl.teacher_id];
        return {
          bg: getSubjectBg(sl && sl.subject_id),
          html: cellWrap(
            '<div style="font-weight:700;font-size:10.5px;color:#0F172A;">' + esc(sub ? pickBi(sub.name_en, sub.name_gu) : '—') + '</div>' +
            '<div style="font-size:9px;font-weight:500;color:#475569;margin-top:1px;">' + esc(tr ? pickBi(tr.name_en, tr.name_gu) : '') + '</div>'
          )
        };
      }
      if (exportType === 'teacher') {
        for (let i = 0; i < ctx.classes.length; i++) {
          const cls = ctx.classes[i];
          const sl = grid[cls.id] && grid[cls.id][dayKey] && grid[cls.id][dayKey][pIdx];
          if (sl && sl.teacher_id === targetId) {
            const sub = ctx.subById[sl.subject_id];
            const cTxt = (isGu ? 'ધો. ' : 'Std ') + cls.standard + (cls.division ? '-' + cls.division : '');
            return {
              bg: i % 2 === 0 ? '#EEF2FF' : '#ECFDF5',
              html: cellWrap(
                '<div style="font-weight:700;font-size:10.5px;color:#1E3A5F;">' + esc(cTxt) + '</div>' +
                '<div style="font-size:9.5px;font-weight:600;color:#0F766E;">' + esc(sub ? pickBi(sub.name_en, sub.name_gu) : '') + '</div>'
              )
            };
          }
        }
        return { bg: '#FFFFFF', html: cellWrap('<div style="font-size:9.5px;color:#94A3B8;">— ' + (isGu ? 'ખાલી' : 'Free') + ' —</div>') };
      }
      return { bg: '#FFFFFF', html: '' };
    }

    // Build Mon-Fri rows
    let mfRows = '<tr style="background:#FEF3C7;height:26px;">' +
      '<td style="border:1px solid #64748B;font-weight:700;font-size:9.5px;">' + cellWrap('<div>' + (isGu ? 'પ્રાર્થના' : 'Prayer') + '</div><div style="font-size:8.5px;">' + mfT.prayer.range + '</div>') + '</td>' +
      '<td colspan="5" style="border:1px solid #64748B;font-weight:700;font-size:10.5px;color:#92400E;">' + cellWrap((isGu ? 'સવારની પ્રાર્થના સભા' : 'Morning Prayer & Assembly') + ' (' + mfT.prayer.range + ')') + '</td>' +
    '</tr>';

    for (let p = 1; p <= 8; p++) {
      const pIdx = p - 1;
      const pt = mfT.periods[pIdx];
      const tds = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(function (dk) {
        const s = slotHtml(dk, pIdx);
        return '<td style="border:1px solid #64748B;background:' + s.bg + ';height:42px;">' + s.html + '</td>';
      }).join('');
      mfRows += '<tr><td style="border:1px solid #64748B;background:#F8FAFC;font-weight:700;font-size:9.5px;">' +
        cellWrap('<div>' + (isGu ? 'તાસ ' : 'P') + p + '</div><div style="font-size:8.5px;color:#475569;">' + pt.range + '</div>') +
      '</td>' + tds + '</tr>';

      (mfT.recessesByAfter[p] || []).forEach(function (r) {
        mfRows += '<tr style="background:#DCFCE7;height:24px;">' +
          '<td style="border:1px solid #64748B;font-weight:700;font-size:9px;color:#166534;">' + cellWrap('<div>' + esc(r.name) + '</div><div style="font-size:8px;">' + r.range + '</div>') + '</td>' +
          '<td colspan="5" style="border:1px solid #64748B;font-weight:700;font-size:10px;color:#166534;">' + cellWrap(esc(r.name) + ' (' + r.range + ')') + '</td>' +
        '</tr>';
      });
    }

    // Build Saturday rows
    let satRows = '<tr style="background:#FEF3C7;height:26px;">' +
      '<td style="border:1px solid #64748B;font-weight:700;font-size:9.5px;">' + cellWrap('<div>' + (isGu ? 'પ્રાર્થના' : 'Prayer') + '</div><div style="font-size:8.5px;">' + satT.prayer.range + '</div>') + '</td>' +
      '<td style="border:1px solid #64748B;font-weight:700;font-size:10px;color:#92400E;">' + cellWrap((isGu ? 'શનિવાર પ્રાર્થના' : 'Sat Prayer') + ' (' + satT.prayer.range + ')') + '</td>' +
    '</tr>';

    for (let s = 1; s <= 5; s++) {
      const pIdx = s - 1;
      const stP = satT.periods[pIdx];
      if (pIdx === 0) {
        satRows += '<tr><td style="border:1px solid #64748B;background:#E0E7FF;font-weight:700;font-size:9.5px;">' + cellWrap('<div>M.D.</div><div style="font-size:8.5px;">' + stP.range + '</div>') + '</td>' +
          '<td style="border:1px solid #64748B;background:#E0E7FF;height:42px;font-weight:700;font-size:10px;color:#1E3A5F;">' + cellWrap('M.D. (Mass Drill)') + '</td></tr>';
      } else {
        const sl = slotHtml('Saturday', pIdx);
        satRows += '<tr><td style="border:1px solid #64748B;background:#F8FAFC;font-weight:700;font-size:9.5px;">' + cellWrap('<div>' + (isGu ? 'તાસ ' : 'P') + pIdx + '</div><div style="font-size:8.5px;color:#475569;">' + stP.range + '</div>') + '</td>' +
          '<td style="border:1px solid #64748B;background:' + sl.bg + ';height:42px;">' + sl.html + '</td></tr>';
      }

      (satT.recessesByAfter[s] || []).forEach(function (r) {
        satRows += '<tr style="background:#DCFCE7;height:24px;">' +
          '<td style="border:1px solid #64748B;font-weight:700;font-size:9px;color:#166534;">' + cellWrap('<div>' + esc(r.name) + '</div><div style="font-size:8px;">' + r.range + '</div>') + '</td>' +
          '<td style="border:1px solid #64748B;font-weight:700;font-size:9.5px;color:#166534;">' + cellWrap(esc(r.name) + ' (' + r.range + ')') + '</td>' +
        '</tr>';
      });
    }

    const dayHeaders = DAYS_CONFIG.slice(0, 5).map(function (d) {
      return '<th style="border:1px solid #64748B;width:17%;background:#F1F5F9;height:30px;font-size:10.5px;">' + cellWrap(isGu ? d.gu : d.en) + '</th>';
    }).join('');

    return '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 20px;">' +
      '<div style="display:flex;align-items:center;justify-content:center;gap:14px;border-bottom:2px solid #1E3A5F;padding-bottom:8px;">' +
        (logoDataUrl ? '<img src="' + logoDataUrl + '" style="width:48px;height:48px;object-fit:contain;border-radius:8px;border:1px solid #CBD5E1;padding:2px;" />' : '') +
        '<div style="text-align:center;">' +
          '<div style="font-size:18px;font-weight:700;color:#1E3A5F;">' + esc(schoolName) + '</div>' +
          (schoolSub ? '<div style="font-size:10.5px;color:#475569;">' + esc(schoolSub) + '</div>' : '') +
        '</div>' +
      '</div>' +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;margin:8px 0;">' +
        '<div style="background:#1E3A5F;color:#FFFFFF;padding:7px 14px;border-radius:7px 7px 0 0;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:700;">' +
          '<span>' + esc(bannerLeft) + '</span>' +
          '<span style="font-weight:500;color:#CCFBF1;">' + esc(bannerRight) + '</span>' +
        '</div>' +
        '<div style="display:flex;width:100%;border:1.6px solid #1E3A5F;">' +
          '<div style="width:74%;"><table style="width:100%;border-collapse:collapse;table-layout:fixed;"><thead><tr><th style="border:1px solid #64748B;width:15%;background:#F1F5F9;height:30px;font-size:10px;">' + cellWrap(isGu ? 'તાસ / સમય' : 'Period / Time') + '</th>' + dayHeaders + '</tr></thead><tbody>' + mfRows + '</tbody></table></div>' +
          '<div style="width:26%;border-left:2.5px solid #1E3A5F;"><table style="width:100%;border-collapse:collapse;table-layout:fixed;"><thead><tr><th style="border:1px solid #64748B;width:44%;background:#F1F5F9;height:30px;font-size:10px;">' + cellWrap(isGu ? 'શનિ / સમય' : 'Sat / Time') + '</th><th style="border:1px solid #64748B;width:56%;background:#F1F5F9;height:30px;font-size:10.5px;">' + cellWrap(isGu ? 'શનિવાર' : 'Saturday') + '</th></tr></thead><tbody>' + satRows + '</tbody></table></div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;padding:18px 20px 2px;font-size:11px;font-weight:700;color:#1E3A5F;">' +
        '<div style="width:240px;border-top:1px dashed #64748B;padding-top:5px;text-align:center;">' + esc(leftSign) + '</div>' +
        '<div style="width:240px;border-top:1px dashed #64748B;padding-top:5px;text-align:center;">' + esc(rightSign) + '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- AUTO-PROXY ENGINE (v2.1) ---------- */
  function getDayKeyFromIso(isoDate) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate))) return 'Monday';
    const p = String(isoDate).split('-').map(Number);
    const dow = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay(); // 0=Sun..6=Sat
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return names[dow] || 'Monday';
  }

  function detectAbsentStaffForDate(st, isoDate) {
    const dt = String(isoDate || '').slice(0, 10);
    const absentSet = new Set();
    if (!dt) return [];

    // 1. Check daily staff muster (att_staff_daily)
    const dayRec = (st.att_staff_daily || []).find(function (r) {
      return String(r.att_date || '').slice(0, 10) === dt;
    });
    if (dayRec && dayRec.records) {
      Object.keys(dayRec.records).forEach(function (tid) {
        const entry = dayRec.records[tid];
        const code = entry ? (typeof entry === 'string' ? entry : (entry.status || '')) : '';
        if (code && code !== 'P' && code !== 'HD') absentSet.add(tid);
      });
    }

    // 2. Check approved leave applications (staff_leaves)
    (st.staff_leaves || []).forEach(function (lv) {
      if (lv.status === 'REJECTED') return;
      const fr = String(lv.from_date || '').slice(0, 10);
      const to = String(lv.to_date || '').slice(0, 10);
      if (fr && to && dt >= fr && dt <= to && !lv.is_half_day) {
        absentSet.add(lv.staff_id);
      }
    });

    return Array.from(absentSet);
  }

  function generateAutoProxies(st, ttRecord, isoDate, absentStaffIds) {
    const dayKey = getDayKeyFromIso(isoDate);
    if (dayKey === 'Sunday') {
      return { ok: false, dayKey: dayKey, error: 'Selected date is Sunday (no regular classes).' };
    }
    const ctx = buildContext(st);
    const grid = (ttRecord && ttRecord.grid_data) || {};
    const absentSet = new Set(absentStaffIds || []);
    const dayCfg = DAYS_CONFIG.find(function (d) { return d.key === dayKey; });
    if (!dayCfg) return { ok: false, dayKey: dayKey, error: 'Invalid day.' };

    const presentStaff = ctx.staff.filter(function (t) { return !absentSet.has(t.id); });
    const startP = dayKey === 'Saturday' ? 1 : 0;

    // Count baseline daily periods for each present teacher + which classes they teach
    const baseDailyLoad = {};
    const proxyAssignedCount = {};
    const teacherClassesMap = {};
    presentStaff.forEach(function (t) {
      baseDailyLoad[t.id] = 0;
      proxyAssignedCount[t.id] = 0;
      teacherClassesMap[t.id] = new Set();
    });

    (st.class_subject_map || []).forEach(function (m) {
      if (m.teacher_id && teacherClassesMap[m.teacher_id]) {
        teacherClassesMap[m.teacher_id].add(m.class_id);
      }
    });

    // Track busy map per period: busyAt[pIdx] = Set of teacherIds
    const busyAt = {};
    for (let p = startP; p < dayCfg.periods; p++) {
      busyAt[p] = new Set();
      ctx.classes.forEach(function (cls) {
        const sl = grid[cls.id] && grid[cls.id][dayKey] && grid[cls.id][dayKey][p];
        if (sl && sl.teacher_id) {
          busyAt[p].add(sl.teacher_id);
          if (baseDailyLoad[sl.teacher_id] !== undefined) baseDailyLoad[sl.teacher_id] += 1;
        }
      });
    }

    const arrangements = [];
    for (let p = startP; p < dayCfg.periods; p++) {
      ctx.classes.forEach(function (cls) {
        const sl = grid[cls.id] && grid[cls.id][dayKey] && grid[cls.id][dayKey][p];
        if (!sl || !sl.teacher_id || !absentSet.has(sl.teacher_id)) return;

        // Free present teachers in period p
        const candidates = presentStaff.filter(function (t) {
          return !busyAt[p].has(t.id);
        }).map(function (t) {
          const totalLoad = (baseDailyLoad[t.id] || 0) + (proxyAssignedCount[t.id] || 0);
          const knowsClass = teacherClassesMap[t.id] && teacherClassesMap[t.id].has(cls.id);
          const busyPrev = p > startP && busyAt[p - 1] && busyAt[p - 1].has(t.id);
          const busyPrev2 = p > startP + 1 && busyAt[p - 2] && busyAt[p - 2].has(t.id);
          const busyNext = p + 1 < dayCfg.periods && busyAt[p + 1] && busyAt[p + 1].has(t.id);

          // Higher score = better candidate
          let score = 1000 - (totalLoad * 120) - ((proxyAssignedCount[t.id] || 0) * 180);
          if (knowsClass) score += 160;
          if (busyPrev && busyPrev2) score -= 240; // avoid 3+ consecutive
          if (busyPrev && busyNext) score -= 90;
          return { teacher: t, score: score, totalLoad: totalLoad };
        });

        candidates.sort(function (a, b) { return b.score - a.score; });
        const picked = candidates.length ? candidates[0].teacher : null;

        if (picked) {
          busyAt[p].add(picked.id);
          proxyAssignedCount[picked.id] = (proxyAssignedCount[picked.id] || 0) + 1;
        }

        arrangements.push({
          class_id: cls.id,
          period_idx: p,
          period_label: dayKey === 'Saturday' ? ('P' + p) : ('P' + (p + 1)),
          subject_id: sl.subject_id || '',
          absent_teacher_id: sl.teacher_id,
          proxy_teacher_id: picked ? picked.id : '',
          free_teacher_ids: candidates.map(function (c) { return c.teacher.id; })
        });
      });
    }

    return {
      ok: true,
      dayKey: dayKey,
      arrangements: arrangements,
      proxyAssignedCount: proxyAssignedCount,
      baseDailyLoad: baseDailyLoad
    };
  }

  global.SS_TIMETABLE = {
    isNonTeachingStaff,
    DAYS_CONFIG,
    createDefaultTimingConfig,
    getSubjectBg,
    computeTimeline,
    createBlankGrid,
    buildContext,
    validateGrid,
    generateTimetable,
    buildTimetablePdfHtml,
    getDayKeyFromIso,
    detectAbsentStaffForDate,
    generateAutoProxies
  };
})(window);
