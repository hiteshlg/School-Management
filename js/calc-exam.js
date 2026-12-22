/* ==========================================================================
   EXAM PLANNING CALCULATION ENGINE (STRICTLY INDEPENDENT FROM RESULT MARKS)
   - Exam Timetable with Sunday-skipping auto-fill
   - Visual Bench Seating Generator (1/2/3 per bench, Mixed Classes / Seq, Seat Nos)
   - Smart Invigilation Allocator (auto-skips subject teachers of active papers)
   - Sunday-Skipping Paper Checking Scheduler
   - Room Attendance & Paper Bundle Aggregator
   ========================================================================== */
(function (global) {
  'use strict';

  const EXAM_TYPES = [
    { key: 'term1',  gu: 'પ્રથમ સત્રાંત પરીક્ષા', en: 'First Term Exam' },
    { key: 'term2',  gu: 'દ્વિતીય સત્રાંત પરીક્ષા', en: 'Second Term Exam' },
    { key: 'annual', gu: 'વાર્ષિક પરીક્ષા',       en: 'Annual Exam' }
  ];

  const SHIFTS = [
    { key: 'morning',   gu: 'સવાર (Morning)',   en: 'Morning',   defStart: '08:00', defEnd: '10:00' },
    { key: 'noon',      gu: 'બપોર (Noon)',      en: 'Afternoon', defStart: '11:30', defEnd: '13:30' },
    { key: 'afternoon', gu: 'સાંજ (Late)',      en: 'Late Noon', defStart: '14:30', defEnd: '16:30' }
  ];

  const CLASS_COLORS = [
    { bg: '#EFF6FF', border: '#93C5FD', text: '#1E40AF', badge: '#DBEAFE' },
    { bg: '#ECFDF5', border: '#6EE7B7', text: '#065F46', badge: '#D1FAE5' },
    { bg: '#FEF3C7', border: '#FCD34D', text: '#92400E', badge: '#FDE68A' },
    { bg: '#F5F3FF', border: '#C4B5FD', text: '#5B21B6', badge: '#EDE9FE' },
    { bg: '#FFF1F2', border: '#FDA4AF', text: '#9F1239', badge: '#FFE4E6' },
    { bg: '#F0FDFA', border: '#5EEAD4', text: '#115E59', badge: '#CCFBF1' }
  ];

  const DAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_NAMES_GU = ['રવિવાર', 'સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર'];

  function createEmptyExamPlan(academicYear, examType) {
    return {
      id: '',
      academic_year: academicYear || '2026-27',
      exam_type: examType || 'term1',
      timetable_rows: [],
      rooms_config: [],
      seating_map: [],
      invigilation_duties: [],
      paper_checking: [],
      exam_attendance: {},
      hall_ticket_notes: ''
    };
  }

  function getOrInitExamPlan(st, examType) {
    const ay = (st && st.school && st.school.academic_year) || '2026-27';
    const existing = (st && st.res_exam_plans || []).find(function (p) {
      return p.academic_year === ay && p.exam_type === examType;
    });
    if (existing) {
      const base = createEmptyExamPlan(ay, examType);
      return Object.assign(base, existing, {
        timetable_rows: Array.isArray(existing.timetable_rows) ? existing.timetable_rows : [],
        rooms_config: Array.isArray(existing.rooms_config) ? existing.rooms_config : [],
        seating_map: Array.isArray(existing.seating_map) ? existing.seating_map : [],
        invigilation_duties: Array.isArray(existing.invigilation_duties) ? existing.invigilation_duties : [],
        paper_checking: Array.isArray(existing.paper_checking) ? existing.paper_checking : [],
        exam_attendance: (existing.exam_attendance && typeof existing.exam_attendance === 'object') ? existing.exam_attendance : {}
      });
    }
    return createEmptyExamPlan(ay, examType);
  }

  function getDayName(isoDate, isGu) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate))) return '—';
    const p = String(isoDate).split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    if (isNaN(d.getTime())) return '—';
    return isGu ? DAY_NAMES_GU[d.getDay()] : DAY_NAMES_EN[d.getDay()];
  }

  function addWorkingDaysSkippingSunday(isoDate, workingDays) {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(isoDate))) return '';
    const p = String(isoDate).split('-').map(Number);
    const d = new Date(p[0], p[1] - 1, p[2]);
    if (isNaN(d.getTime())) return '';
    let added = 0;
    const target = Math.max(0, parseInt(workingDays, 10) || 0);
    if (target === 0) {
      while (d.getDay() === 0) d.setDate(d.getDate() + 1);
    } else {
      while (added < target) {
        d.setDate(d.getDate() + 1);
        if (d.getDay() !== 0) added++;
      }
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dd;
  }

  function nextNonSundayDate(isoDate) {
    return addWorkingDaysSkippingSunday(isoDate, 1);
  }

  function getClassColor(classId, classes) {
    const idx = (classes || []).findIndex(function (c) { return c.id === classId; });
    return CLASS_COLORS[(idx >= 0 ? idx : 0) % CLASS_COLORS.length];
  }

  function classLabel(cls, isGu) {
    if (!cls) return '—';
    return (isGu ? 'ધોરણ ' : 'Std ') + cls.standard + (cls.division ? '-' + cls.division : '') + (cls.stream ? ' (' + cls.stream + ')' : '');
  }

  function classShort(cls) {
    if (!cls) return '—';
    return cls.standard + (cls.division ? '-' + cls.division : '') + (cls.stream ? ' ' + cls.stream.slice(0, 3) : '');
  }

  function getActiveStudentsForClass(st, cls) {
    if (!st || !cls) return [];
    const students = st.students || [];
    return students.filter(function (s) {
      if (s.status !== 'active') return false;
      if (s.class_id && s.class_id === cls.id) return true;
      return String(s.standard) === String(cls.standard) &&
             String(s.division || 'A').toUpperCase() === String(cls.division || 'A').toUpperCase() &&
             String(s.stream || '') === String(cls.stream || '');
    }).sort(function (a, b) {
      const ra = parseInt(a.roll_no, 10);
      const rb = parseInt(b.roll_no, 10);
      if (!isNaN(ra) && !isNaN(rb) && ra !== rb) return ra - rb;
      return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0);
    });
  }

  /* ---------- AUTO-FILL EXAM TIMETABLE (SKIPS SUNDAYS) ---------- */
  function buildAutoTimetableForClass(st, examType, classId, startDate, shiftKey, startTime, endTime) {
    const cls = (st.classes || []).find(function (c) { return c.id === classId; });
    if (!cls) return [];
    const subMap = {};
    (st.subjects || []).forEach(function (s) { subMap[s.id] = s; });

    const mapped = (st.class_subject_map || []).filter(function (m) {
      return m.class_id === classId && subMap[m.subject_id];
    }).sort(function (a, b) {
      return (subMap[a.subject_id].sort_order || 0) - (subMap[b.subject_id].sort_order || 0);
    });

    if (!mapped.length) return [];
    let curDate = addWorkingDaysSkippingSunday(startDate, 0);
    const rows = [];

    mapped.forEach(function (m, idx) {
      if (idx > 0) curDate = nextNonSundayDate(curDate);
      const sub = subMap[m.subject_id];
      const rule = (global.SS_MOD_STAFF && global.SS_MOD_STAFF.resolveExamRule)
        ? global.SS_MOD_STAFF.resolveExamRule(cls, sub, m, examType)
        : { written_max: examType === 'annual' ? cls.ann_written_max : cls.t1_max };

      rows.push({
        id: global.SS_STORE.genUuid(),
        date: curDate,
        shift: shiftKey || 'morning',
        start_time: startTime || '08:00',
        end_time: endTime || '10:00',
        class_id: classId,
        subject_id: m.subject_id,
        max_marks: Number(rule.written_max || 50)
      });
    });

    return rows;
  }

  /* ---------- VISUAL BENCH SEATING GENERATOR (1 / 2 / 3 PER BENCH) ---------- */
  function getTotalCapacity(rooms) {
    return (rooms || []).reduce(function (sum, r) {
      const benches = Math.max(1, Number(r.rows || 5) * Number(r.cols || 2));
      const cap = Math.max(1, Math.min(3, Number(r.capacity_per_bench || 2)));
      return sum + (benches * cap);
    }, 0);
  }

  function generateVisualSeating(st, rooms, selectedClassIds, opts) {
    const options = opts || {};
    const mode = options.mode === 'sequential' ? 'sequential' : 'mixed';
    const seatPrefix = String(options.seatPrefix || '').trim();
    const startNo = Math.max(1, parseInt(options.startSeatNo, 10) || 101);
    const padDigits = Math.max(0, parseInt(options.padDigits, 10) || 0);

    const classes = (st.classes || []).filter(function (c) {
      return selectedClassIds.includes(c.id);
    });

    if (!rooms.length) return { ok: false, error: 'Add at least 1 Exam Room / Block first.' };
    if (!classes.length) return { ok: false, error: 'Select at least 1 Class to seat.' };

    // Build queues per class
    const queues = classes.map(function (cls) {
      return {
        class_id: cls.id,
        cls: cls,
        students: getActiveStudentsForClass(st, cls).slice()
      };
    }).filter(function (q) { return q.students.length > 0; });

    const totalStudents = queues.reduce(function (sum, q) { return sum + q.students.length; }, 0);
    if (totalStudents === 0) return { ok: false, error: 'Selected classes have 0 Active GR students.' };

    // Pre-assign sequential Seat Numbers per class order so Seat Numbers are clean & predictable
    const seatNoByStudentId = {};
    let seatCounter = startNo;
    queues.forEach(function (q) {
      q.students.forEach(function (stu) {
        const numStr = padDigits > 0 ? String(seatCounter).padStart(padDigits, '0') : String(seatCounter);
        seatNoByStudentId[stu.id] = seatPrefix + numStr;
        seatCounter++;
      });
    });

    const seatingMap = [];
    let nextClassIdx = 0;

    function popFromQueue(qIdx) {
      const q = queues[qIdx];
      if (!q || !q.students.length) return null;
      return { student: q.students.shift(), class_id: q.class_id };
    }

    function pickStudentForPosition(benchClassIds, posIdx) {
      const nonEmpty = queues.map(function (q, idx) { return { idx: idx, rem: q.students.length, cid: q.class_id }; })
        .filter(function (x) { return x.rem > 0; });
      if (!nonEmpty.length) return null;

      if (mode === 'sequential') {
        return popFromQueue(nonEmpty[0].idx);
      }

      // Mixed / Interleaved mode: prefer a class NOT already sitting on this same bench
      const diffClass = nonEmpty.filter(function (x) { return !benchClassIds.includes(x.cid); });
      if (diffClass.length) {
        // Rotate fairly among different classes, preferring the largest remaining queue to avoid bunching at the end
        diffClass.sort(function (a, b) {
          if (b.rem !== a.rem) return b.rem - a.rem;
          return ((a.idx - nextClassIdx + queues.length) % queues.length) - ((b.idx - nextClassIdx + queues.length) % queues.length);
        });
        const chosen = diffClass[0];
        nextClassIdx = (chosen.idx + 1) % queues.length;
        return popFromQueue(chosen.idx);
      }

      // If only 1 class remains (or bench capacity > number of classes), pick largest remaining queue
      nonEmpty.sort(function (a, b) { return b.rem - a.rem; });
      return popFromQueue(nonEmpty[0].idx);
    }

    rooms.forEach(function (room) {
      const rows = Math.max(1, Number(room.rows || 5));
      const cols = Math.max(1, Number(room.cols || 2));
      const cap = Math.max(1, Math.min(3, Number(room.capacity_per_bench || 2)));
      let benchNo = 1;

      // Fill column-by-column, row-by-row (standard Indian exam hall bench numbering)
      for (let c = 1; c <= cols; c++) {
        for (let r = 1; r <= rows; r++) {
          const benchClassIds = [];
          for (let pos = 1; pos <= cap; pos++) {
            const picked = pickStudentForPosition(benchClassIds, pos);
            if (!picked) continue;
            benchClassIds.push(picked.class_id);
            seatingMap.push({
              room_id: room.id,
              bench_no: benchNo,
              row_idx: r,
              col_idx: c,
              seat_pos: pos, // 1=Left, 2=Mid/Right, 3=Right
              student_id: picked.student.id,
              class_id: picked.class_id,
              seat_no: seatNoByStudentId[picked.student.id]
            });
          }
          benchNo++;
        }
      }
    });

    const unseated = queues.reduce(function (sum, q) { return sum + q.students.length; }, 0);
    return {
      ok: true,
      seatingMap: seatingMap,
      seatedCount: seatingMap.length,
      totalStudents: totalStudents,
      unseatedCount: unseated
    };
  }

  /* ---------- SMART INVIGILATION ALLOCATOR (AUTO-SKIPS SUBJECT TEACHERS) ---------- */
  function getUniqueExamSlots(timetableRows) {
    const map = {};
    (timetableRows || []).forEach(function (r) {
      if (!r.date) return;
      const key = r.date + '|' + (r.shift || 'morning');
      if (!map[key]) {
        map[key] = {
          key: key,
          date: r.date,
          shift: r.shift || 'morning',
          start_time: r.start_time || '',
          end_time: r.end_time || '',
          papers: []
        };
      }
      map[key].papers.push(r);
    });
    return Object.values(map).sort(function (a, b) {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.shift.localeCompare(b.shift);
    });
  }

  function getForbiddenTeacherIdsForRoomSlot(st, plan, roomId, slot) {
    const forbidden = new Set();
    // Which classes are seated in this room?
    const roomClassIds = new Set(
      (plan.seating_map || []).filter(function (x) { return x.room_id === roomId; }).map(function (x) { return x.class_id; })
    );
    // Find papers scheduled in this slot for those classes (or all papers if room has no seating yet)
    const activePapers = (slot.papers || []).filter(function (p) {
      return roomClassIds.size === 0 || roomClassIds.has(p.class_id);
    });
    activePapers.forEach(function (paper) {
      (st.class_subject_map || []).forEach(function (m) {
        if (m.class_id === paper.class_id && m.subject_id === paper.subject_id && m.teacher_id) {
          forbidden.add(m.teacher_id);
        }
      });
    });
    return forbidden;
  }

  function autoGenerateInvigilation(st, plan) {
    const slots = getUniqueExamSlots(plan.timetable_rows);
    const rooms = plan.rooms_config || [];
    const activeStaff = (st.staff || []).filter(function (t) { return t.is_active !== false; });

    if (!slots.length) return { ok: false, error: 'Create Exam Timetable rows first.' };
    if (!rooms.length) return { ok: false, error: 'Add at least 1 Exam Room first.' };
    if (!activeStaff.length) return { ok: false, error: 'Add Staff members in Staff & Subject first.' };

    const dutyCounts = {};
    activeStaff.forEach(function (t) { dutyCounts[t.id] = 0; });

    const duties = [];
    let skippedSubjectConflicts = 0;

    slots.forEach(function (slot) {
      const assignedThisSlot = new Set();
      rooms.forEach(function (room) {
        // Check if any paper in this slot involves classes seated in this room (if seating exists)
        const roomClassIds = new Set(
          (plan.seating_map || []).filter(function (x) { return x.room_id === room.id; }).map(function (x) { return x.class_id; })
        );
        const roomHasPaper = roomClassIds.size === 0 || slot.papers.some(function (p) { return roomClassIds.has(p.class_id); });
        if (!roomHasPaper) return;

        const forbidden = getForbiddenTeacherIdsForRoomSlot(st, plan, room.id, slot);
        // Pick available teacher not already in this slot AND not teaching an active subject in this room
        let candidates = activeStaff.filter(function (t) {
          return !assignedThisSlot.has(t.id) && !forbidden.has(t.id);
        });

        let note = '';
        if (!candidates.length) {
          // Relax subject-teacher skip only if school has very few teachers
          candidates = activeStaff.filter(function (t) { return !assignedThisSlot.has(t.id); });
          if (candidates.length) {
            note = 'subject_teacher_fallback';
            skippedSubjectConflicts++;
          }
        }

        if (candidates.length) {
          candidates.sort(function (a, b) {
            const diff = (dutyCounts[a.id] || 0) - (dutyCounts[b.id] || 0);
            if (diff !== 0) return diff;
            return (a.sort_order || 0) - (b.sort_order || 0);
          });
          const picked = candidates[0];
          assignedThisSlot.add(picked.id);
          dutyCounts[picked.id] = (dutyCounts[picked.id] || 0) + 1;
          duties.push({
            id: global.SS_STORE.genUuid(),
            date: slot.date,
            shift: slot.shift,
            room_id: room.id,
            teacher_id: picked.id,
            role: 'invigilator',
            note: note
          });
        } else {
          duties.push({
            id: global.SS_STORE.genUuid(),
            date: slot.date,
            shift: slot.shift,
            room_id: room.id,
            teacher_id: '',
            role: 'invigilator',
            note: 'unassigned'
          });
        }
      });
    });

    return { ok: true, duties: duties, fallbackCount: skippedSubjectConflicts };
  }

  function validateInvigilation(st, plan) {
    const slots = getUniqueExamSlots(plan.timetable_rows);
    const slotMap = {};
    slots.forEach(function (sl) { slotMap[sl.key] = sl; });

    const issuesByDutyId = {};
    const teacherTotals = {};
    (st.staff || []).forEach(function (t) { teacherTotals[t.id] = 0; });

    const seenSlotTeacher = {};
    (plan.invigilation_duties || []).forEach(function (d) {
      if (!d.teacher_id) return;
      if (teacherTotals[d.teacher_id] !== undefined) teacherTotals[d.teacher_id]++;

      const sk = d.date + '|' + (d.shift || 'morning');
      const dupKey = sk + '|' + d.teacher_id;
      if (!seenSlotTeacher[dupKey]) seenSlotTeacher[dupKey] = [];
      seenSlotTeacher[dupKey].push(d.id);

      const slotObj = slotMap[sk];
      if (slotObj && d.room_id) {
        const forbidden = getForbiddenTeacherIdsForRoomSlot(st, plan, d.room_id, slotObj);
        if (forbidden.has(d.teacher_id)) {
          issuesByDutyId[d.id] = 'own_subject';
        }
      }
    });

    Object.keys(seenSlotTeacher).forEach(function (k) {
      if (seenSlotTeacher[k].length > 1) {
        seenSlotTeacher[k].forEach(function (did) { issuesByDutyId[did] = 'double_booked'; });
      }
    });

    return { issuesByDutyId: issuesByDutyId, teacherTotals: teacherTotals };
  }

  /* ---------- PAPER CHECKING SCHEDULER (SUNDAY-SKIPPING) ---------- */
  function generatePaperCheckingSchedule(st, plan, workingDaysAllowed) {
    const days = Math.max(1, parseInt(workingDaysAllowed, 10) || 3);
    const rows = (plan.timetable_rows || []).slice().sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || ''));
    });
    if (!rows.length) return { ok: false, error: 'Create Exam Timetable rows first.' };

    const existingMap = {};
    (plan.paper_checking || []).forEach(function (pc) {
      existingMap[pc.class_id + '|' + pc.subject_id] = pc;
    });

    const out = rows.map(function (r) {
      const cls = (st.classes || []).find(function (c) { return c.id === r.class_id; });
      const csmRow = (st.class_subject_map || []).find(function (m) {
        return m.class_id === r.class_id && m.subject_id === r.subject_id;
      });
      const prev = existingMap[r.class_id + '|' + r.subject_id];
      const stuCount = cls ? getActiveStudentsForClass(st, cls).length : 0;
      const dueDate = addWorkingDaysSkippingSunday(r.date, days);

      return {
        id: (prev && prev.id) || global.SS_STORE.genUuid(),
        timetable_row_id: r.id,
        class_id: r.class_id,
        subject_id: r.subject_id,
        exam_date: r.date,
        evaluator_id: (prev && prev.evaluator_id) || (csmRow && csmRow.teacher_id) || '',
        bundle_count: stuCount,
        working_days: days,
        due_date: dueDate,
        status: (prev && prev.status) || 'pending',
        notes: (prev && prev.notes) || ''
      };
    });

    return { ok: true, schedule: out };
  }

  /* ---------- ROOM ATTENDANCE & PAPER BUNDLE SUMMARY ---------- */
  function getRoomAttendanceSummary(st, plan, date, shift, roomId) {
    const att = plan.exam_attendance || {};
    const stuById = {};
    (st.students || []).forEach(function (s) { stuById[s.id] = s; });

    const seats = (plan.seating_map || []).filter(function (x) {
      return x.room_id === roomId && stuById[x.student_id];
    }).sort(function (a, b) {
      if (a.bench_no !== b.bench_no) return a.bench_no - b.bench_no;
      return a.seat_pos - b.seat_pos;
    });

    let present = 0, absent = 0;
    const absentSeatNos = [];
    const byClass = {};

    const detailed = seats.map(function (seat) {
      const key = date + '|' + shift + '|' + roomId + '|' + seat.student_id;
      const status = att[key] === 'AB' ? 'AB' : 'P';
      if (status === 'AB') {
        absent++;
        absentSeatNos.push(seat.seat_no);
      } else {
        present++;
      }
      if (!byClass[seat.class_id]) byClass[seat.class_id] = { total: 0, present: 0, absent: 0 };
      byClass[seat.class_id].total++;
      if (status === 'AB') byClass[seat.class_id].absent++;
      else byClass[seat.class_id].present++;

      return {
        seat: seat,
        student: stuById[seat.student_id],
        attKey: key,
        status: status
      };
    });

    return {
      total: detailed.length,
      present: present,
      absent: absent,
      absentSeatNos: absentSeatNos,
      byClass: byClass,
      rows: detailed
    };
  }

  global.SS_EXAM_CALC = {
    EXAM_TYPES,
    SHIFTS,
    CLASS_COLORS,
    createEmptyExamPlan,
    getOrInitExamPlan,
    getDayName,
    addWorkingDaysSkippingSunday,
    nextNonSundayDate,
    getClassColor,
    classLabel,
    classShort,
    getActiveStudentsForClass,
    buildAutoTimetableForClass,
    getTotalCapacity,
    generateVisualSeating,
    getUniqueExamSlots,
    getForbiddenTeacherIdsForRoomSlot,
    autoGenerateInvigilation,
    validateInvigilation,
    generatePaperCheckingSchedule,
    getRoomAttendanceSummary
  };
})(window);
