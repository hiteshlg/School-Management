// Phase 8 v1.2.0
/* ==========================================================================
   MODULE 8: DAILY ATTENDANCE (#1 — દૈનિક હાજરી અને રજા રજિસ્ટર)
   5 Sub-Tabs:
     1. Daily Roll Call (1-tap P/A/L, Copy Prev Day, Mark All P, School Summary)
     2. Monthly Register (Interactive 1..31 matrix + Landscape A4 PDF + Excel)
     3. Alerts & Sync (<75% Watchlist, 3+ Day Streak, WhatsApp Parent Alert, Result Bridge)
     4. Staff Muster (P/CL/ML/EL/OD/HD/AB daily + monthly matrix + CL counter)
     5. Holiday Calendar (Holidays, Vacations, Exam Days, Special Sunday Working)
   Single Source of Truth: Reads st.students, st.classes, st.staff.
   ========================================================================== */
(function (global) {
  'use strict';

  let activeTab = 'daily'; // daily | monthly | alerts | staff | holidays
  let selectedDate = '';
  let selectedYm = '';
  let selectedClassId = '';
  let staffViewMode = 'daily'; // daily | monthly
  let alertFrom = '';
  let alertTo = '';
  let hostEl = null;

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }

  function ensureDefaults(st) {
    const calc = global.SS_OPS_CALC;
    const today = calc.todayIso();
    const curYm = calc.currentYm();
    if (!selectedDate || selectedDate > today) selectedDate = today;
    if (!selectedYm || selectedYm > curYm) selectedYm = curYm;
    const classes = (st && st.classes) || [];
    if (!selectedClassId || !classes.some(function (c) { return c.id === selectedClassId; })) {
      selectedClassId = (classes[0] && classes[0].id) || '';
    }
    const ay = (st && st.school && st.school.academic_year) || '2026-27';
    if (!alertFrom || !alertTo) {
      const def = calc.getTermDateRange(ay, 'annual');
      alertFrom = def.from > today ? today : def.from;
      alertTo = today < def.to ? today : def.to;
    }
    if (alertFrom > today) alertFrom = today;
    if (alertTo > today) alertTo = today;
  }

  function formatMins12h(totalMins) {
    const m = ((Math.round(totalMins) % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60);
    const min = m % 60;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return String(h12).padStart(2, '0') + ':' + String(min).padStart(2, '0') + ' ' + ampm;
  }

  function getSchoolEndTimeInfo(st, dateIso) {
    const calc = global.SS_OPS_CALC;
    const dow = calc.getDayOfWeek(dateIso);
    const scheduleKey = dow === 6 ? 'saturday' : 'monFri';
    const totalP = scheduleKey === 'saturday' ? 5 : 8;

    const defCfg = (global.SS_TIMETABLE && typeof global.SS_TIMETABLE.createDefaultTimingConfig === 'function')
      ? global.SS_TIMETABLE.createDefaultTimingConfig()
      : {
          monFri: {
            startTime: '10:50',
            prayerDuration: 20,
            recesses: [
              { afterPeriod: 2, duration: 10 },
              { afterPeriod: 4, duration: 40 },
              { afterPeriod: 6, duration: 10 }
            ],
            periodDurations: [45, 35, 35, 35, 35, 35, 35, 35]
          },
          saturday: {
            startTime: '07:30',
            prayerDuration: 15,
            recesses: [{ afterPeriod: 3, duration: 15 }],
            periodDurations: [35, 35, 35, 35, 35]
          }
        };

    const ay = (st && st.school && st.school.academic_year) || '2026-27';
    const tts = (st && st.timetables) || [];
    const ttRec = tts.find(function (x) { return x.academic_year === ay; }) || tts[0] || null;
    const cfg = (ttRec && ttRec.timing_config && ttRec.timing_config[scheduleKey])
      ? ttRec.timing_config[scheduleKey]
      : defCfg[scheduleKey];

    const parts = String(cfg.startTime || (scheduleKey === 'saturday' ? '07:30' : '10:50')).split(':');
    let cur = (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
    cur += Number(cfg.prayerDuration || 15);

    const durs = Array.isArray(cfg.periodDurations) ? cfg.periodDurations : defCfg[scheduleKey].periodDurations;
    const recs = Array.isArray(cfg.recesses) ? cfg.recesses : [];
    for (let p = 1; p <= totalP; p++) {
      cur += Number(durs[p - 1] || 35);
      recs.forEach(function (r) {
        if (Number(r.afterPeriod) === p) cur += Number(r.duration || 10);
      });
    }

    return {
      endMins: cur,
      label12: formatMins12h(cur),
      scheduleKey: scheduleKey
    };
  }

  function getDateEditState(st, dateIso) {
    const calc = global.SS_OPS_CALC;
    const today = calc.todayIso();
    const dt = String(dateIso || '').slice(0, 10);
    const hMap = calc.getHolidayMap((st && st.att_holidays) || []);
    const ds = calc.getDayStatus(dt, hMap);
    const schoolEnd = getSchoolEndTimeInfo(st, dt);

    if (dt > today) return { canEdit: false, reason: 'FUTURE', dayStatus: ds, today: today, schoolEnd: schoolEnd };
    if (dt < today) return { canEdit: false, reason: 'PAST', dayStatus: ds, today: today, schoolEnd: schoolEnd };
    if (!ds.isWorking) return { canEdit: false, reason: 'HOLIDAY', dayStatus: ds, today: today, schoolEnd: schoolEnd };

    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    if (nowMins >= schoolEnd.endMins) {
      return { canEdit: false, reason: 'AFTER_HOURS', dayStatus: ds, today: today, schoolEnd: schoolEnd };
    }
    return { canEdit: true, reason: 'OK', dayStatus: ds, today: today, schoolEnd: schoolEnd };
  }

  function notifyLockReason(editState, gu) {
    if (!editState || editState.canEdit) return;
    if (editState.reason === 'FUTURE') {
      global.SS_UI.showToast(gu ? 'ભવિષ્યની તારીખ માટે હાજરી નોંધી શકાતી નથી.' : 'Future dates cannot be marked.', 'error');
    } else if (editState.reason === 'PAST') {
      global.SS_UI.showToast(gu ? 'પાછલી તારીખ માત્ર જોવા માટે (Look-Only) છે — ફેરફાર શક્ય નથી.' : 'Previous dates are look-only and cannot be modified.', 'info');
    } else if (editState.reason === 'HOLIDAY') {
      global.SS_UI.showToast(gu ? 'રવિવાર અથવા રજાના દિવસે હાજરી નોંધી શકાતી નથી.' : 'Attendance cannot be marked on Sundays or Holidays.', 'error');
    } else if (editState.reason === 'AFTER_HOURS') {
      const endLbl = (editState.schoolEnd && editState.schoolEnd.label12) || '';
      global.SS_UI.showToast(
        gu
          ? ('શાળા સમય (' + endLbl + ') પૂર્ણ થઈ ગયો છે — હવે આજની હાજરી રદ કે ફેરફાર કરી શકાતી નથી.')
          : ("School timing ended at " + endLbl + " — today's attendance is locked and cannot be undone."),
        'error'
      );
    }
  }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  function getOrCreateDailyRow(st, classId, dateIso) {
    return (st.att_student_daily || []).find(function (r) {
      return r.class_id === classId && String(r.att_date || '').slice(0, 10) === dateIso;
    }) || null;
  }

  function saveStudentStatus(st, classId, dateIso, studentId, status) {
    if (!getDateEditState(st, dateIso).canEdit) return false;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const ex = getOrCreateDailyRow(st, classId, dateIso);
    const nextRecs = Object.assign({}, (ex && ex.records) || {});
    if (status) nextRecs[studentId] = status;
    else delete nextRecs[studentId];

    global.SS_STORE.upsertRow('att_student_daily', {
      id: ex ? ex.id : undefined,
      academic_year: ay,
      class_id: classId,
      att_date: dateIso,
      records: nextRecs,
      notes: ex ? (ex.notes || '') : '',
      marked_by: ex ? (ex.marked_by || '') : ''
    });
  }

  function saveBulkDay(st, classId, dateIso, recordsMap, notesText) {
    if (!getDateEditState(st, dateIso).canEdit) return false;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const ex = getOrCreateDailyRow(st, classId, dateIso);
    global.SS_STORE.upsertRow('att_student_daily', {
      id: ex ? ex.id : undefined,
      academic_year: ay,
      class_id: classId,
      att_date: dateIso,
      records: recordsMap,
      notes: notesText !== undefined ? notesText : (ex ? (ex.notes || '') : ''),
      marked_by: ex ? (ex.marked_by || '') : ''
    });
  }

  function saveStaffStatus(st, dateIso, staffId, status, note) {
    if (!getDateEditState(st, dateIso).canEdit) return false;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const ex = (st.att_staff_daily || []).find(function (r) {
      return String(r.att_date || '').slice(0, 10) === dateIso;
    });
    const nextRecs = Object.assign({}, (ex && ex.records) || {});
    if (status) {
      const prevNote = nextRecs[staffId] && typeof nextRecs[staffId] === 'object' ? (nextRecs[staffId].note || '') : '';
      nextRecs[staffId] = { status: status, note: note !== undefined ? note : prevNote };
    } else {
      delete nextRecs[staffId];
    }
    global.SS_STORE.upsertRow('att_staff_daily', {
      id: ex ? ex.id : undefined,
      academic_year: ay,
      att_date: dateIso,
      records: nextRecs
    });
  }

  function getAbsentStaffForDate(st, dateIso) {
    const dt = String(dateIso || '').slice(0, 10);
    const activeStaff = ((st && st.staff) || []).filter(function (t) { return t.is_active !== false; });
    const dayRec = ((st && st.att_staff_daily) || []).find(function (r) {
      return String(r.att_date || '').slice(0, 10) === dt;
    });
    const recs = (dayRec && dayRec.records) || {};
    const leaves = (st && st.staff_leaves) || [];
    const out = [];

    activeStaff.forEach(function (t) {
      const entry = recs[t.id];
      const code = entry ? (typeof entry === 'string' ? entry : (entry.status || '')) : '';
      if (code === 'P') return; // explicitly present in muster
      if (code) {
        out.push({ id: t.id, staff: t, code: code });
        return;
      }
      // Fallback: active approved/pending leave covering dt
      const lv = leaves.find(function (x) {
        if (x.staff_id !== t.id || x.status === 'REJECTED') return false;
        const fd = String(x.from_date || '').slice(0, 10);
        const td = String(x.to_date || x.from_date || '').slice(0, 10);
        return fd && dt >= fd && dt <= td;
      });
      if (lv) {
        out.push({ id: t.id, staff: t, code: lv.leave_type || 'CL' });
      }
    });
    return out;
  }

  function findSavedProxyForDate(st, dateIso) {
    const dt = String(dateIso || '').slice(0, 10);
    return ((st && st.tt_proxies) || []).find(function (p) {
      return String(p.proxy_date || '').slice(0, 10) === dt;
    }) || null;
  }

  function classNameOf(cls, gu) {
    return global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(cls, gu) : ('Std ' + cls.standard + '-' + cls.division);
  }

  function fmtAvg2(val) {
    return (val !== null && val !== undefined && Number.isFinite(Number(val))) ? Number(val).toFixed(2) : '—';
  }

  function buildClassMonthlyAvgTilesHtml(st, ym, gu, activeClsId, showJumpToMonthly) {
    const calc = global.SS_OPS_CALC;
    if (!calc || typeof calc.computeAllClassesMonthlyAverage !== 'function') return '';
    const allAvg = calc.computeAllClassesMonthlyAverage(st, ym);
    if (!allAvg.classes || !allAvg.classes.length) return '';

    const mLabel = calc.fmtYmLabel(ym, gu ? 'gu' : 'en');
    const tiles = allAvg.classes.map(function (c) {
      const isAct = c.cls.id === activeClsId;
      const pctCls = c.classAvgPct === null ? 'badge-muted' : (c.classAvgPct >= 80 ? 'badge-success' : c.classAvgPct >= 65 ? 'badge-warn' : 'badge-danger');
      const borderCol = isAct ? '#0F766E' : '#CBD5E1';
      const bgCol = isAct ? '#F0FDFA' : '#FFFFFF';
      return '<button type="button" data-att-act="' + (showJumpToMonthly ? 'sel-cls-open-monthly' : 'sel-cls') + '" data-id="' + esc(c.cls.id) + '" ' +
        'style="text-align:left;padding:12px 14px;border-radius:14px;border:1.5px solid ' + borderCol + ';background:' + bgCol + ';cursor:pointer;display:flex;flex-direction:column;gap:5px;transition:all 0.15s ease;font-family:inherit;">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;">' +
          '<strong style="font-size:13.5px;color:#1E3A5F;">🏫 ' + esc(classNameOf(c.cls, gu)) + '</strong>' +
          '<span class="badge ' + pctCls + '" style="font-size:10.8px;">' + (c.classAvgPct !== null ? (c.classAvgPct + '%') : (gu ? 'બાકી' : 'No Data')) + '</span>' +
        '</div>' +
        '<div style="display:flex;align-items:baseline;gap:6px;">' +
          '<span class="fin-num" style="font-size:21px;font-weight:700;color:#0F766E;line-height:1.15;">' + esc(fmtAvg2(c.avgAttendance)) + '</span>' +
          '<span style="font-size:12px;color:#64748B;font-weight:600;">/ ' + c.totalStudents + ' ' + (gu ? 'વિદ્યાર્થી' : 'Students') + '</span>' +
        '</div>' +
        '<div style="font-size:11.2px;color:#334155;font-weight:600;">' +
          (c.markedWorkingDays > 0
            ? (c.totalPresentDays + ' ÷ ' + c.markedWorkingDays + ' ' + (gu ? 'કાર્ય દિવસ' : 'working days'))
            : (gu ? 'આ મહિનાની હાજરી નોંધાયેલ નથી' : 'No attendance marked this month')) +
        '</div>' +
        '<div style="font-size:11px;color:#64748B;">' +
          (gu ? ('કુમાર: ' + fmtAvg2(c.avgBoysAttendance) + ' • કન્યા: ' + fmtAvg2(c.avgGirlsAttendance))
              : ('Boys: ' + fmtAvg2(c.avgBoysAttendance) + ' • Girls: ' + fmtAvg2(c.avgGirlsAttendance))) +
        '</div>' +
      '</button>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div>' +
            '<h3 class="card-title"><span>📊</span><span>' + (gu ? 'મહિનાની સરેરાશ હાજરી (ધોરણવાર) — ' : 'Monthly Average Attendance (Class-Wise) — ') + esc(mLabel) + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'સૂત્ર: મહિનાના કુલ હાજર વિદ્યાર્થી-દિવસ ÷ કુલ કાર્ય દિવસ' : 'Formula: Total Present Student-Days ÷ Total Working Days') + '</p>' +
          '</div>' +
          '<div class="btn-row">' +
            (allAvg.classes.length > 1 && allAvg.schoolAvgAttendance !== null
              ? ('<span class="badge badge-navy">' + (gu ? 'શાળા સરેરાશ: ' : 'School Avg: ') + esc(fmtAvg2(allAvg.schoolAvgAttendance)) + ' / ' + allAvg.schoolEnrolled + '</span>')
              : '') +
            (showJumpToMonthly
              ? ('<button type="button" class="btn btn-soft btn-sm" data-att-act="tab" data-val="monthly">📅 ' + (gu ? 'માસિક રજીસ્ટર' : 'Monthly Register') + '</button>')
              : '') +
          '</div>' +
        '</div>' +
        '<div class="card-pad">' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:12px;">' + tiles + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- MAIN RENDER ---------- */
  function render(container) {
    hostEl = container;
    const st = global.SS_STORE.getState();
    if (!st) return;
    ensureDefaults(st);

    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const sum = calc.computeSchoolDailySummary(st, selectedDate);
    const rangeAlert = selectedClassId ? calc.computeStudentAttendanceRange(st, selectedClassId, alertFrom, alertTo) : { lowList: [] };

    const tabs = [
      { id: 'daily',    icon: '✅', label: gu ? 'દૈનિક હાજરી' : 'Daily Roll Call' },
      { id: 'monthly',  icon: '📅', label: gu ? 'માસિક રજીસ્ટર' : 'Monthly Register' },
      { id: 'alerts',   icon: '🚨', label: gu ? 'ગેરહાજર / સિંક' : 'Alerts & Sync', count: rangeAlert.lowList.length },
      { id: 'staff',    icon: '👨‍🏫', label: gu ? 'સ્ટાફ હાજરી' : 'Staff Muster' },
      { id: 'holidays', icon: '🗓️', label: gu ? 'રજા કેલેન્ડર' : 'Holidays', count: (st.att_holidays || []).length }
    ];

    let body = '';
    if (activeTab === 'daily') body = buildDailyHtml(st, sum, gu);
    else if (activeTab === 'monthly') body = buildMonthlyHtml(st, gu);
    else if (activeTab === 'alerts') body = buildAlertsHtml(st, gu);
    else if (activeTab === 'staff') body = buildStaffHtml(st, gu);
    else body = buildHolidaysHtml(st, gu);

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="hero-banner" style="padding:14px 16px;">' +
          '<div class="hero-inner" style="gap:10px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
              '<h2 class="hero-banner-title" style="margin:0;font-size:16px;"><span>✅</span><span>' + (gu ? 'દૈનિક હાજરી' : 'Daily Attendance') + '</span></h2>' +
              '<input type="date" id="att-global-date" class="input-control" style="height:36px;width:auto;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;border:none;border-radius:10px;" value="' + esc(selectedDate) + '" max="' + esc(calc.todayIso()) + '" />' +
            '</div>' +
            '<div class="hero-pills-row">' +
              '<span class="hero-chip">📅 ' + esc(calc.fmtDate(selectedDate)) + '</span>' +
              '<span class="hero-chip">' + (sum.dayStatus.isWorking ? (gu ? '🟢 શાળા ચાલુ દિવસ' : '🟢 Working Day') : (gu ? '🔴 રવિવાર / રજા' : '🔴 Holiday / Sun')) + '</span>' +
              (function () {
                const es = getDateEditState(st, selectedDate);
                if (es.reason === 'PAST') {
                  return '<span class="hero-chip" style="background:rgba(245,158,11,0.35);">🔒 ' + (gu ? 'માત્ર જોવા માટે (Look-Only)' : 'Look-Only Mode') + '</span>';
                }
                if (es.reason === 'AFTER_HOURS') {
                  return '<span class="hero-chip" style="background:rgba(245,158,11,0.38);">🔒 ' + (gu ? ('શાળા સમય પૂર્ણ (' + es.schoolEnd.label12 + ')') : ('Locked After ' + es.schoolEnd.label12)) + '</span>';
                }
                if (es.canEdit && es.schoolEnd) {
                  return '<span class="hero-chip">⏰ ' + (gu ? ('શાળા સમય: ' + es.schoolEnd.label12 + ' સુધી') : ('Editable until ' + es.schoolEnd.label12)) + '</span>';
                }
                return '';
              })() +
              '<button type="button" class="hero-chip" data-att-act="open-sync-result" style="cursor:pointer;background:rgba(20,145,135,0.4);">🔄 ' + (gu ? 'ગુણપત્રકમાં હાજરી મોકલો' : 'Sync to Result Marksheet') + '</button>' +
              (function () {
                const absList = getAbsentStaffForDate(st, selectedDate);
                if (!absList.length) return '';
                const sp = findSavedProxyForDate(st, selectedDate);
                const bg = sp ? 'rgba(22,163,74,0.38)' : 'rgba(245,158,11,0.42)';
                return '<button type="button" class="hero-chip" data-att-act="jump-proxy" style="cursor:pointer;background:' + bg + ';">🔄 ' +
                  (gu ? ('અવેજી (Proxy): ' + absList.length + ' સ્ટાફ' + (sp ? ' ✓' : '')) : ('Auto-Proxy: ' + absList.length + ' Staff' + (sp ? ' ✓' : ''))) +
                '</button>';
              })() +
            '</div>' +
          '</div>' +
        '</div>' +

        // 4 Live KPI Cards
        '<div class="grid-kpi">' +
          '<div class="kpi-card accent-navy">' +
            '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'આજે હાજર (P)' : 'Present Today') + '</span><span class="kpi-emoji-badge kpi-bg-navy">✅</span></div>' +
            '<div class="kpi-value fin-num">' + sum.P + ' / ' + (sum.marked || sum.totalActive) + '</div>' +
            '<div class="kpi-sub">' + (gu ? ('કુમાર: ' + sum.boysP + ' • કન્યા: ' + sum.girlsP) : ('Boys: ' + sum.boysP + ' • Girls: ' + sum.girlsP)) + '</div>' +
          '</div>' +
          '<div class="kpi-card accent-amber">' +
            '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'ગેરહાજર (A) / રજા (L)' : 'Absent / Leave') + '</span><span class="kpi-emoji-badge kpi-bg-amber">⚠️</span></div>' +
            '<div class="kpi-value fin-num">' + sum.A + ' / ' + sum.L + '</div>' +
            '<div class="kpi-sub">' + (gu ? 'નોંધાયેલ ધોરણો: ' : 'Marked classes: ') + sum.markedClasses + ' / ' + sum.totalClasses + '</div>' +
          '</div>' +
          '<div class="kpi-card accent-teal">' +
            '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'આજની હાજરી %' : "Today's Rate") + '</span><span class="kpi-emoji-badge kpi-bg-teal">📈</span></div>' +
            '<div class="kpi-value fin-num">' + (sum.pct !== null ? (sum.pct + '%') : '—') + '</div>' +
            '<div class="kpi-sub">' + (gu ? 'કુલ ચાલુ વિદ્યાર્થી: ' : 'Active GR: ') + sum.totalActive + '</div>' +
          '</div>' +
          '<button type="button" class="kpi-card accent-blue" data-att-act="tab" data-val="alerts">' +
            '<div class="kpi-top"><span class="kpi-label">' + (gu ? 'ઓછી હાજરી એલર્ટ' : 'Attendance Alerts') + '</span><span class="kpi-emoji-badge kpi-bg-blue">🚨</span></div>' +
            '<div class="kpi-value fin-num">' + rangeAlert.lowList.length + '</div>' +
            '<div class="kpi-sub">' + (gu ? '< 75% અથવા 3+ દિવસ ગેરહાજર' : '< 75% or 3+ consecutive days') + '</div>' +
          '</button>' +
        '</div>' +

        '<div class="subtab-bar">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn' + (activeTab === tb.id ? ' active' : '') + '" data-att-act="tab" data-val="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
              (tb.count !== undefined ? ('<span class="subtab-count">' + tb.count + '</span>') : '') +
            '</button>';
          }).join('') +
        '</div>' +

        body +
      '</div>';

    bindEvents(container);
  }

  /* ---------- SUB-TAB 1: DAILY ROLL CALL ---------- */
  function buildDailyHtml(st, sum, gu) {
    const calc = global.SS_OPS_CALC;
    const classes = st.classes || [];
    if (!classes.length) {
      return '<div class="empty-inline-box"><div style="font-size:28px;">🏫</div><strong>' + (gu ? 'પહેલા ધોરણ અને વિદ્યાર્થીઓ ઉમેરો' : 'Add Classes & Students first') + '</strong><span class="field-hint">' + (gu ? 'સ્ટાફ અને વિષયમાં ધોરણ બનાવી GR માં વિદ્યાર્થીઓ ઉમેરો.' : 'Create classes in Staff & Subject and add students in GR.') + '</span><button type="button" class="btn btn-primary btn-sm" data-nav="staff">' + (gu ? 'સ્ટાફ અને વિષય ખોલો' : 'Open Staff & Subject') + '</button></div>';
    }

    const cls = classes.find(function (c) { return c.id === selectedClassId; }) || classes[0];
    const students = calc.getClassStudents(st, cls);
    const dailyRow = getOrCreateDailyRow(st, cls.id, selectedDate);
    const recs = (dailyRow && dailyRow.records) || {};

    let pCnt = 0, aCnt = 0, lCnt = 0;
    students.forEach(function (s) {
      if (recs[s.id] === 'P') pCnt++;
      else if (recs[s.id] === 'A') aCnt++;
      else if (recs[s.id] === 'L') lCnt++;
    });

    const classChips = sum.byClass.map(function (c) {
      const active = c.cls.id === cls.id;
      const doneBadge = c.marked > 0 ? (' ✓ ' + c.P + '/' + c.marked) : '';
      return '<button type="button" class="filter-chip' + (active ? ' active' : (c.marked > 0 ? ' done' : '')) + '" data-att-act="sel-cls" data-id="' + esc(c.cls.id) + '">' +
        esc(classNameOf(c.cls, gu) + doneBadge) +
      '</button>';
    }).join('');

    const editState = getDateEditState(st, selectedDate);
    const canEdit = editState.canEdit;
    const holTitle = editState.dayStatus.holiday ? pickBi(editState.dayStatus.holiday.title_en, editState.dayStatus.holiday.title_gu, '') : '';

    let statusBanner = '';
    if (editState.reason === 'PAST') {
      statusBanner = '<div class="tt-banner tt-banner-err"><span>🔒 ' +
        (gu ? ('પાછલી તારીખ (' + calc.fmtDate(selectedDate) + ') માત્ર જોવા માટે (Look-Only) છે — જૂની હાજરીમાં ફેરફાર કરી શકાતો નથી.')
            : ('Previous date (' + calc.fmtDate(selectedDate) + ') is Look-Only — past attendance cannot be modified.')) +
        '</span><button type="button" class="btn btn-teal btn-sm" data-att-act="go-today">📅 ' + (gu ? 'આજની તારીખે જાઓ' : 'Go to Today') + '</button></div>';
    } else if (editState.reason === 'HOLIDAY') {
      statusBanner = '<div class="tt-banner tt-banner-err"><span>🔴 ' +
        (gu ? ('આ તારીખ રવિવાર અથવા જાહેર કરેલ રજા' + (holTitle ? (' (' + esc(holTitle) + ')') : '') + ' છે — રજાના દિવસે હાજરી નોંધી શકાતી નથી. જો શાળા ચાલુ હોય તો રજા કેલેન્ડરમાં "Special Working" ઉમેરો.')
            : ('This date is a Sunday or Holiday' + (holTitle ? (' (' + esc(holTitle) + ')') : '') + ' — attendance marking is disabled. Add "Special Working" under Holidays if school is open.')) +
        '</span><button type="button" class="btn btn-outline btn-sm" data-att-act="tab" data-val="holidays">🗓️ ' + (gu ? 'કેલેન્ડર' : 'Calendar') + '</button></div>';
    } else if (editState.reason === 'AFTER_HOURS') {
      statusBanner = '<div class="tt-banner tt-banner-err"><span>🔒 ' +
        (gu ? ('શાળાનો સમય (' + esc(editState.schoolEnd.label12) + ') પૂર્ણ થઈ ગયો છે — આજની હાજરી લોક થઈ ગઈ છે અને રદ (Undo/Clear) કે ફેરફાર કરી શકાતી નથી.')
            : ("School hours ended at " + esc(editState.schoolEnd.label12) + " — today's attendance is locked and cannot be undone or modified.")) +
        '</span><button type="button" class="btn btn-outline btn-sm" data-nav="staff">⏰ ' + (gu ? 'શાળા સમય (ટાઇમટેબલ)' : 'Bell Timing') + '</button></div>';
    }

    const rowsHtml = students.length ? students.map(function (s, idx) {
      const cur = recs[s.id] || '';
      const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
      const mkBtn = function (code, label, clsOn) {
        const isSelected = cur === code;
        const lockStyle = !canEdit ? (' style="cursor:not-allowed;opacity:' + (isSelected ? '1' : '0.35') + ';"') : '';
        return '<button type="button" class="att-pill-btn' + (isSelected ? (' ' + clsOn) : '') + '" data-att-act="mark-stu" data-id="' + esc(s.id) + '" data-val="' + code + '"' + (!canEdit ? ' disabled' : '') + lockStyle + '>' + label + '</button>';
      };
      return '<tr class="' + (cur === 'A' ? 'res-row-ab' : '') + '">' +
        '<td class="text-center"><strong>' + esc(s.roll_no || String(idx + 1)) + '</strong></td>' +
        '<td><strong>' + esc(nm) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">GR ' + esc(s.gr_no) + ' • ' + (s.gender === 'Boy' ? (gu ? 'કુમાર' : 'Boy') : (gu ? 'કન્યા' : 'Girl')) + '</div></td>' +
        '<td class="text-center"><div class="att-toggle-group">' +
          mkBtn('P', gu ? 'P હાજર' : 'P', 'is-p') +
          mkBtn('A', gu ? 'A ગેર.' : 'A', 'is-a') +
          mkBtn('L', gu ? 'L રજા' : 'L', 'is-l') +
        '</div></td>' +
      '</tr>';
    }).join('') : '';

    return (
      '<div class="stack-md">' +
        statusBanner +
        '<div class="card"><div class="card-pad stack-md">' +
          '<div class="btn-row" style="justify-content:space-between;">' +
            '<div class="btn-row">' + classChips + '</div>' +
            (canEdit
              ? ('<div class="btn-row">' +
                  '<button type="button" class="btn btn-teal btn-sm" data-att-act="mark-all-p">✅ ' + (gu ? 'બધા હાજર (All P)' : 'Mark All P') + '</button>' +
                  '<button type="button" class="btn btn-outline btn-sm" data-att-act="copy-prev">📋 ' + (gu ? 'આગલા દિવસની કોપી' : 'Copy Prev Day') + '</button>' +
                  '<button type="button" class="btn btn-danger-soft btn-sm" data-att-act="clear-day">🗑️ ' + (gu ? 'ખાલી કરો' : 'Clear') + '</button>' +
                '</div>')
              : ('<span class="badge ' + (editState.reason === 'HOLIDAY' ? 'badge-danger' : 'badge-warn') + '">' +
                  (editState.reason === 'HOLIDAY'
                    ? (gu ? '🔴 રજા — હાજરી બંધ' : '🔴 Holiday — Locked')
                    : editState.reason === 'AFTER_HOURS'
                      ? (gu ? ('🔒 સમય પૂર્ણ (' + editState.schoolEnd.label12 + ')') : ('🔒 Locked After ' + editState.schoolEnd.label12))
                      : (gu ? '🔒 માત્ર જોવા માટે (Look-Only)' : '🔒 Look-Only')) +
                '</span>')) +
          '</div>' +
          '<div class="sub-box" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;font-size:13px;">' +
            '<span><strong>' + esc(classNameOf(cls, gu)) + '</strong> — ' + esc(calc.fmtDate(selectedDate)) + '</span>' +
            '<span class="btn-row">' +
              '<span class="badge badge-success">P: ' + pCnt + '</span>' +
              '<span class="badge badge-danger">A: ' + aCnt + '</span>' +
              '<span class="badge badge-warn">L: ' + lCnt + '</span>' +
              '<span class="badge badge-navy">' + (gu ? 'બાકી: ' : 'Unmarked: ') + Math.max(0, students.length - (pCnt + aCnt + lCnt)) + '</span>' +
            '</span>' +
          '</div>' +
          (students.length
            ? ('<div class="table-wrap"><table class="data-table" style="min-width:460px;"><thead><tr>' +
                '<th style="width:68px;" class="text-center">' + (gu ? 'રોલ નં.' : 'Roll') + '</th>' +
                '<th>' + (gu ? 'વિદ્યાર્થીનું નામ' : 'Student Name') + '</th>' +
                '<th style="width:240px;" class="text-center">' + (canEdit ? (gu ? 'હાજરી સ્થિતિ (1-ક્લિક)' : 'Status (1-Tap)') : (gu ? 'નોંધાયેલ હાજરી (માત્ર જોવા)' : 'Recorded Status (Read-Only)')) + '</th>' +
              '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
              '<div class="field-group"><label class="field-label">' + (gu ? 'દૈનિક વર્ગ નોંધ (વૈકલ્પિક)' : 'Daily Remarks (Optional)') + '</label>' +
                '<div style="display:flex;gap:8px;"><input type="text" id="att-day-note" class="input-control" style="height:40px;" value="' + esc(dailyRow ? (dailyRow.notes || '') : '') + '" placeholder="' + (gu ? 'દા.ત., વરસાદને લીધે ઓછી હાજરી / રમતગમત કાર્યક્રમ' : 'e.g., Heavy rain / Sports event') + '"' + (!canEdit ? ' readonly disabled' : '') + ' />' +
                (canEdit ? '<button type="button" class="btn btn-primary btn-sm" data-att-act="save-day-note">💾</button>' : '') + '</div>' +
              '</div>')
            : '<div class="empty-inline-box"><div style="font-size:26px;">👨‍🎓</div><strong>' + (gu ? 'આ ધોરણમાં કોઈ ચાલુ વિદ્યાર્થી નથી' : 'No active students in this class') + '</strong></div>') +
        '</div></div>' +
        buildClassMonthlyAvgTilesHtml(st, selectedDate.slice(0, 7), gu, cls.id, true) +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 2: MONTHLY MATRIX ---------- */
  function buildMonthlyHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const classes = st.classes || [];
    if (!classes.length) {
      return '<div class="empty-inline-box"><div style="font-size:28px;">📅</div><strong>' + (gu ? 'પહેલા ધોરણ ઉમેરો' : 'Add classes first') + '</strong></div>';
    }
    const cls = classes.find(function (c) { return c.id === selectedClassId; }) || classes[0];
    const mData = calc.computeClassMonthlyAttendance(st, cls, selectedYm);
    const days = mData.days;

    const headCols = days.map(function (dm) {
      return '<th class="' + (!dm.isWorking ? 'att-col-off' : '') + '">' + dm.day + '</th>';
    }).join('');

    const today = calc.todayIso();
    const curYm = calc.currentYm();
    const todayEditState = getDateEditState(st, today);
    const rowsHtml = mData.rows.map(function (r) {
      const s = r.student;
      const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
      const cells = days.map(function (dm) {
        const cur = r.byDay[dm.day] || '';
        if (!dm.isWorking) return '<td class="att-col-off">' + dm.code + '</td>';
        if (dm.iso > today) return '<td style="text-align:center;color:var(--text-faint);font-size:11px;">—</td>';
        const cCls = cur === 'P' ? 'att-m-p' : cur === 'A' ? 'att-m-a' : cur === 'L' ? 'att-m-l' : '';
        if (dm.iso < today || !todayEditState.canEdit) {
          return '<td class="' + cCls + '" style="text-align:center;font-weight:700;font-size:11px;">' + (cur || '·') + '</td>';
        }
        return '<td><button type="button" class="att-cell-btn ' + cCls + '" data-att-act="cycle-cell" data-date="' + dm.iso + '" data-id="' + esc(s.id) + '" data-cur="' + cur + '">' + (cur || '·') + '</button></td>';
      }).join('');
      return '<tr>' +
        '<td class="att-sticky-col"><strong>' + esc(s.roll_no || '—') + '</strong> ' + esc(nm) + '</td>' +
        cells +
        '<td class="text-center" style="color:var(--success-700);font-weight:700;">' + r.P + '</td>' +
        '<td class="text-center" style="color:var(--danger-700);font-weight:700;">' + r.A + '</td>' +
        '<td class="text-center" style="color:var(--warn-800);font-weight:700;">' + r.L + '</td>' +
        '<td class="text-center" style="font-weight:700;color:var(--navy-800);">' + (r.pct !== null ? (r.pct + '%') : '—') + '</td>' +
      '</tr>';
    }).join('');

    const dailyFootCells = days.map(function (dm) {
      const dt = mData.dailyTotals[dm.iso];
      if (!dm.isWorking) return '<td class="att-col-off"></td>';
      return '<td style="text-align:center;font-weight:700;font-size:11px;color:var(--success-700);background:#F0FDF4;">' + (dt && dt.total > 0 ? dt.P : '') + '</td>';
    }).join('');

    const footTr =
      '<tr style="background:#EEF4FA;font-weight:700;">' +
        '<td class="att-sticky-col" style="background:#EEF4FA;color:var(--navy-800);font-weight:700;">' + (gu ? 'કુલ હાજર (P)' : 'Daily Present (P)') + '</td>' +
        dailyFootCells +
        '<td class="text-center" style="color:var(--success-700);font-weight:700;background:#DCFCE7;">' + mData.totalPresentDays + '</td>' +
        '<td class="text-center" style="color:var(--danger-700);font-weight:700;background:#FFE4E6;">' + mData.totalAbsentDays + '</td>' +
        '<td class="text-center" style="color:var(--warn-800);font-weight:700;background:#FEF3C7;">' + mData.totalLeaveDays + '</td>' +
        '<td class="text-center" style="color:var(--navy-800);font-weight:700;">' + (mData.classAvgPct !== null ? (mData.classAvgPct + '%') : '—') + '</td>' +
      '</tr>';

    const monthlyAvgFooterBox =
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:14px;">' +
        '<div class="sub-box" style="text-align:center;background:#F8FAFC;">' +
          '<div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">' + (gu ? 'કુલ કાર્ય દિવસ' : 'Total Working Days') + '</div>' +
          '<div class="fin-num" style="font-size:20px;font-weight:700;color:var(--navy-800);margin-top:2px;">' + mData.markedWorkingDays + '</div>' +
          '<div style="font-size:11px;color:var(--text-muted);">' + (gu ? ('નોંધાયેલ સંખ્યા: ' + mData.totalStudents + ' (' + mData.boysEnrolled + ' કુ. / ' + mData.girlsEnrolled + ' ક.)') : ('Enrolled: ' + mData.totalStudents + ' (' + mData.boysEnrolled + 'B / ' + mData.girlsEnrolled + 'G)')) + '</div>' +
        '</div>' +
        '<div class="sub-box" style="text-align:center;background:#F0FDF4;border:1px solid #BBF7D0;">' +
          '<div style="font-size:11.5px;color:#15803D;font-weight:700;">' + (gu ? 'કુલ હાજર સંખ્યા (તારીખ ૧ થી છેલ્લી)' : 'Total Present Student-Days') + '</div>' +
          '<div class="fin-num" style="font-size:20px;font-weight:700;color:#15803D;margin-top:2px;">' + mData.totalPresentDays + '</div>' +
          '<div style="font-size:11px;color:#334155;">' + (gu ? ('કુમાર: ' + mData.totalBoysPresentDays + ' • કન્યા: ' + mData.totalGirlsPresentDays) : ('Boys: ' + mData.totalBoysPresentDays + ' • Girls: ' + mData.totalGirlsPresentDays)) + '</div>' +
        '</div>' +
        '<div class="sub-box" style="text-align:center;background:#F0FDFA;border:1.5px solid #0F766E;">' +
          '<div style="font-size:11.5px;color:#0F766E;font-weight:700;">' + (gu ? 'મહિનાની સરેરાશ હાજરી' : 'Monthly Avg Attendance') + '</div>' +
          '<div class="fin-num" style="font-size:21px;font-weight:700;color:#0B5D57;margin-top:2px;">' + esc(fmtAvg2(mData.avgAttendance)) + '</div>' +
          '<div style="font-size:11px;color:#0F766E;font-weight:600;">' +
            (mData.markedWorkingDays > 0 ? (mData.totalPresentDays + ' ÷ ' + mData.markedWorkingDays + ' • ') : '') +
            (gu ? ('કુ.: ' + fmtAvg2(mData.avgBoysAttendance) + ' / ક.: ' + fmtAvg2(mData.avgGirlsAttendance)) : ('B: ' + fmtAvg2(mData.avgBoysAttendance) + ' / G: ' + fmtAvg2(mData.avgGirlsAttendance))) +
          '</div>' +
        '</div>' +
        '<div class="sub-box" style="text-align:center;background:#EFF6FF;border:1px solid #BFDBFE;">' +
          '<div style="font-size:11.5px;color:#1D4ED8;font-weight:700;">' + (gu ? 'સરેરાશ હાજરી ટકાવારી (%)' : 'Average Attendance %') + '</div>' +
          '<div class="fin-num" style="font-size:20px;font-weight:700;color:var(--navy-800);margin-top:2px;">' + (mData.classAvgPct !== null ? (mData.classAvgPct + '%') : '—') + '</div>' +
          '<div style="font-size:11px;color:var(--text-muted);">' + (gu ? ('ગેરહાજર: ' + mData.totalAbsentDays + ' • રજા: ' + mData.totalLeaveDays) : ('Absent: ' + mData.totalAbsentDays + ' • Leave: ' + mData.totalLeaveDays)) + '</div>' +
        '</div>' +
      '</div>';

    return (
      '<div class="stack-md">' +
        buildClassMonthlyAvgTilesHtml(st, selectedYm, gu, cls.id, false) +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📅</span><span>' + (gu ? 'માસિક હાજરી રજીસ્ટર — ' : 'Monthly Attendance Matrix — ') + esc(calc.fmtYmLabel(selectedYm, gu ? 'gu' : 'en')) + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'મહિનાની સરેરાશ હાજરી: ' : 'Monthly Avg Attendance: ') + '<strong>' + esc(fmtAvg2(mData.avgAttendance)) + '</strong>' + (mData.classAvgPct !== null ? (' (' + mData.classAvgPct + '%)') : '') + ' • ' + (gu ? 'કુલ કાર્ય દિવસ: ' : 'Working Days: ') + mData.markedWorkingDays + '</p></div>' +
            '<div class="btn-row">' +
              '<select id="att-month-cls" class="select-control" style="height:36px;width:auto;font-size:12.5px;padding:0 10px;">' +
                classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === cls.id ? ' selected' : '') + '>' + esc(classNameOf(c, gu)) + '</option>'; }).join('') +
              '</select>' +
              '<input type="month" id="att-month-inp" class="input-control" style="height:36px;width:auto;font-size:12.5px;padding:0 10px;" value="' + esc(selectedYm) + '" max="' + esc(curYm) + '" />' +
              '<button type="button" class="btn btn-primary btn-sm" data-att-act="pdf-monthly">📄 PDF</button>' +
              '<button type="button" class="btn btn-teal btn-sm" data-att-act="xl-monthly">📊 Excel</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (mData.rows.length
              ? ('<div class="table-wrap"><table class="att-matrix-table"><thead><tr><th class="att-sticky-col">' + (gu ? 'રોલ / વિદ્યાર્થી' : 'Roll / Student') + '</th>' + headCols + '<th>P</th><th>A</th><th>L</th><th>%</th></tr></thead><tbody>' + rowsHtml + '</tbody><tfoot>' + footTr + '</tfoot></table></div>' + monthlyAvgFooterBox)
              : '<div class="empty-inline-box"><div style="font-size:26px;">👨‍🎓</div><strong>' + (gu ? 'કોઈ ચાલુ વિદ્યાર્થી નથી' : 'No active students') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 3: LOW ATTENDANCE ALERTS & RESULT SYNC ---------- */
  function buildAlertsHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const classes = st.classes || [];
    if (!classes.length) return '<div class="empty-inline-box"><strong>' + (gu ? 'પહેલા ધોરણ ઉમેરો' : 'Add classes first') + '</strong></div>';
    const cls = classes.find(function (c) { return c.id === selectedClassId; }) || classes[0];
    const range = calc.computeStudentAttendanceRange(st, cls.id, alertFrom, alertTo);

    const cards = range.lowList.length ? range.lowList.map(function (it) {
      const s = it.student;
      const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
      const phoneRaw = s.contact_no || s.mother_mobile || '';
      const waPhone = calc.cleanPhoneForWa(phoneRaw);
      const schoolNm = pickBi(st.school.school_name_en, st.school.school_name_gu, '');
      const waMsg = gu
        ? ('નમસ્તે, ' + schoolNm + ' તરફથી સૂચના: આપના બાળક ' + nm + ' (ધો. ' + s.standard + '-' + s.division + ') ની હાજરી ' + (it.pct !== null ? (it.pct + '%') : 'ઓછી') + ' (' + it.P + '/' + it.marked + ' દિવસ)' + (it.isStreakAlert ? (' તથા છેલ્લા ' + it.currentAbsentStreak + ' દિવસથી સતત ગેરહાજર') : '') + ' છે. કૃપા કરી બાળકને નિયમિત શાળાએ મોકલવા વિનંતી.')
        : ('Notice from ' + schoolNm + ': Attendance of ' + nm + ' (Std ' + s.standard + '-' + s.division + ') is ' + (it.pct !== null ? (it.pct + '%') : 'low') + ' (' + it.P + '/' + it.marked + ' days). Kindly ensure regular attendance.');
      const badgeCls = it.isStreakAlert || it.isCritical ? 'badge-danger' : 'badge-warn';

      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div><strong style="color:var(--navy-800);">' + esc(nm) + '</strong> <span class="badge badge-muted">GR ' + esc(s.gr_no) + '</span>' +
          '<div class="field-hint">' + (gu ? 'હાજર: ' : 'Present: ') + '<strong>' + it.P + ' / ' + it.marked + '</strong> (' + (it.pct !== null ? (it.pct + '%') : '—') + ')' + (phoneRaw ? (' • 📞 ' + esc(phoneRaw)) : '') + '</div></div>' +
          '<span class="badge ' + badgeCls + '">' + (it.isStreakAlert ? (gu ? ('સતત ' + it.currentAbsentStreak + ' દિવસ ગેરહાજર') : (it.currentAbsentStreak + 'd Streak')) : (it.isCritical ? '< 60%' : '< 75%')) + '</span>' +
        '</div>' +
        (phoneRaw
          ? ('<div class="btn-row" style="margin-top:8px;">' +
              '<a href="tel:' + esc(phoneRaw) + '" class="btn btn-outline btn-sm">📞 ' + (gu ? 'કોલ કરો' : 'Call') + '</a>' +
              (waPhone ? '<a href="https://wa.me/' + waPhone + '?text=' + encodeURIComponent(waMsg) + '" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm">💬 WhatsApp</a>' : '') +
            '</div>')
          : '') +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">🎉</div><strong>' + (gu ? 'બધા વિદ્યાર્થીઓની હાજરી સંતોષકારક છે!' : 'All students have healthy attendance!') + '</strong></div>';

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🚨</span><span>' + (gu ? 'ઓછી હાજરી (< 75%) અને સતત ગેરહાજરી એલર્ટ' : 'Low Attendance (< 75%) & Continuous Absence') + '</span></h3></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft btn-sm" data-att-act="pdf-alerts">📄 ' + (gu ? 'યાદી PDF' : 'Alerts PDF') + '</button>' +
            '<button type="button" class="btn btn-teal btn-sm" data-att-act="open-sync-result">🔄 ' + (gu ? 'ગુણપત્રકમાં સિંક' : 'Sync to Result') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="form-grid-3">' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ' : 'Class') + '</label><select id="att-al-cls" class="select-control" style="height:40px;">' +
              classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === cls.id ? ' selected' : '') + '>' + esc(classNameOf(c, gu)) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખથી' : 'From Date') + '</label><input type="date" id="att-al-from" class="input-control" style="height:40px;" value="' + esc(alertFrom) + '" max="' + esc(calc.todayIso()) + '" /></div>' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ સુધી' : 'To Date') + '</label><input type="date" id="att-al-to" class="input-control" style="height:40px;" value="' + esc(alertTo) + '" max="' + esc(calc.todayIso()) + '" /></div>' +
          '</div>' +
          '<div class="sub-box" style="font-size:12.5px;">' + (gu ? 'કુલ નોંધાયેલ કાર્યદિવસો: ' : 'Total Marked Working Days: ') + '<strong>' + range.workingDays + '</strong> • ' + (gu ? 'એલર્ટ વિદ્યાર્થી: ' : 'Flagged: ') + '<strong>' + range.lowList.length + '</strong></div>' +
          '<div class="stack-sm">' + cards + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 4: STAFF MUSTER & LEAVE REGISTER ---------- */
  function buildStaffHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    if (!staff.length) {
      return '<div class="empty-inline-box"><div style="font-size:28px;">👨‍🏫</div><strong>' + (gu ? 'હજુ કોઈ સ્ટાફ ઉમેરેલ નથી' : 'No staff members added yet') + '</strong><button type="button" class="btn btn-primary btn-sm" data-nav="staff">' + (gu ? 'સ્ટાફ ઉમેરો' : 'Add Staff') + '</button></div>';
    }

    const headBar = '<div class="card-head">' +
      '<div><h3 class="card-title"><span>👨‍🏫</span><span>' + (gu ? 'સ્ટાફ હાજરી અને રજા રજીસ્ટર (Muster Roll)' : 'Staff Attendance & Leave Muster') + '</span></h3></div>' +
      '<div class="btn-row">' +
        '<button type="button" class="filter-chip' + (staffViewMode === 'daily' ? ' active' : '') + '" data-att-act="staff-mode" data-val="daily">' + (gu ? 'દૈનિક' : 'Daily') + '</button>' +
        '<button type="button" class="filter-chip' + (staffViewMode === 'monthly' ? ' active' : '') + '" data-att-act="staff-mode" data-val="monthly">' + (gu ? 'માસિક' : 'Monthly') + '</button>' +
        '<button type="button" class="btn btn-primary btn-sm" data-att-act="pdf-staff">📄 PDF</button>' +
        '<button type="button" class="btn btn-teal btn-sm" data-att-act="xl-staff">📊 Excel</button>' +
      '</div>' +
    '</div>';

    if (staffViewMode === 'monthly') {
      const sData = calc.computeStaffMonthlyAttendance(st, selectedYm);
      const headDays = sData.days.map(function (dm) { return '<th class="' + (!dm.isWorking ? 'att-col-off' : '') + '">' + dm.day + '</th>'; }).join('');
      const rows = sData.rows.map(function (r) {
        const cells = sData.days.map(function (dm) {
          if (!dm.isWorking) return '<td class="att-col-off">' + dm.code + '</td>';
          const code = r.byDay[dm.day] || '';
          const cCls = code === 'P' ? 'att-m-p' : code === 'AB' ? 'att-m-a' : code ? 'att-m-l' : '';
          return '<td class="' + cCls + '" style="font-size:10px;font-weight:700;text-align:center;">' + esc(code || '·') + '</td>';
        }).join('');
        return '<tr><td class="att-sticky-col">' + esc(pickBi(r.staff.name_en, r.staff.name_gu)) + '</td>' + cells +
          '<td class="text-center" style="font-weight:700;color:var(--success-700);">' + r.counts.P + '</td>' +
          '<td class="text-center" style="font-weight:700;color:var(--warn-800);">' + r.counts.CL + '</td>' +
          '<td class="text-center" style="font-weight:700;color:var(--navy-800);">' + r.clYearUsed + '</td>' +
        '</tr>';
      }).join('');
      return '<div class="card">' + headBar + '<div class="card-pad stack-md">' +
        '<div class="btn-row"><label class="field-label" style="margin:0;">' + (gu ? 'માસ:' : 'Month:') + '</label><input type="month" id="att-staff-ym" class="input-control" style="height:36px;width:auto;" value="' + esc(selectedYm) + '" max="' + esc(calc.currentYm()) + '" /></div>' +
        '<div class="table-wrap"><table class="att-matrix-table"><thead><tr><th class="att-sticky-col">' + (gu ? 'શિક્ષક નામ' : 'Staff Name') + '</th>' + headDays + '<th>P</th><th>CL</th><th>YTD CL</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '</div></div>';
    }

    const dayRec = (st.att_staff_daily || []).find(function (r) { return String(r.att_date || '').slice(0, 10) === selectedDate; });
    const recs = (dayRec && dayRec.records) || {};
    const mYear = calc.computeStaffMonthlyAttendance(st, selectedDate.slice(0, 7));
    const clMap = {};
    mYear.rows.forEach(function (r) { clMap[r.staff.id] = r.clYearUsed; });

    const editState = getDateEditState(st, selectedDate);
    const canEdit = editState.canEdit;
    const holTitle = editState.dayStatus.holiday ? pickBi(editState.dayStatus.holiday.title_en, editState.dayStatus.holiday.title_gu, '') : '';
    let staffBanner = '';
    if (editState.reason === 'PAST') {
      staffBanner = '<div class="tt-banner tt-banner-err"><span>🔒 ' +
        (gu ? ('પાછલી તારીખ (' + calc.fmtDate(selectedDate) + ') ની સ્ટાફ હાજરી માત્ર જોવા માટે (Look-Only) છે.') : ('Previous date (' + calc.fmtDate(selectedDate) + ') staff muster is Look-Only.')) +
        '</span><button type="button" class="btn btn-teal btn-sm" data-att-act="go-today">📅 ' + (gu ? 'આજની તારીખે જાઓ' : 'Go to Today') + '</button></div>';
    } else if (editState.reason === 'HOLIDAY') {
      staffBanner = '<div class="tt-banner tt-banner-err"><span>🔴 ' +
        (gu ? ('રવિવાર / જાહેર રજા' + (holTitle ? (' (' + esc(holTitle) + ')') : '') + ' ના દિવસે સ્ટાફ હાજરી નોંધી શકાતી નથી.') : ('Staff attendance cannot be marked on Sundays or Holidays' + (holTitle ? (' (' + esc(holTitle) + ')') : '') + '.')) +
        '</span><button type="button" class="btn btn-outline btn-sm" data-att-act="tab" data-val="holidays">🗓️ ' + (gu ? 'કેલેન્ડર' : 'Calendar') + '</button></div>';
    } else if (editState.reason === 'AFTER_HOURS') {
      staffBanner = '<div class="tt-banner tt-banner-err"><span>🔒 ' +
        (gu ? ('શાળાનો સમય (' + esc(editState.schoolEnd.label12) + ') પૂર્ણ થઈ ગયો છે — આજની સ્ટાફ હાજરી લોક થઈ ગઈ છે અને રદ કે ફેરફાર કરી શકાતી નથી.')
            : ("School hours ended at " + esc(editState.schoolEnd.label12) + " — today's staff attendance is locked and cannot be undone.")) +
        '</span><button type="button" class="btn btn-outline btn-sm" data-nav="staff">⏰ ' + (gu ? 'શાળા સમય' : 'Bell Timing') + '</button></div>';
    }

    const rowsHtml = staff.map(function (t) {
      const entry = recs[t.id];
      const cur = entry ? (typeof entry === 'string' ? entry : (entry.status || '')) : '';
      return '<tr>' +
        '<td><strong>' + esc(pickBi(t.name_en, t.name_gu)) + '</strong><div class="field-hint">' + esc(pickBi(t.designation_en, t.designation_gu)) + ' • YTD CL: <strong>' + (clMap[t.id] || 0) + '</strong></div></td>' +
        '<td><div class="att-toggle-group">' +
          calc.STAFF_STATUSES.map(function (stObj) {
            const on = cur === stObj.code;
            const styleStr = (on ? ('background:' + stObj.bg + ';color:' + stObj.fg + ';border-color:' + stObj.fg + ';') : '') + (!canEdit ? ('cursor:not-allowed;opacity:' + (on ? '1' : '0.35') + ';') : '');
            return '<button type="button" class="att-pill-btn' + (on ? ' is-staff-on' : '') + '" style="' + styleStr + '" data-att-act="mark-staff" data-id="' + esc(t.id) + '" data-val="' + stObj.code + '"' + (!canEdit ? ' disabled' : '') + '>' + stObj.code + '</button>';
          }).join('') +
        '</div></td>' +
      '</tr>';
    }).join('');

    const absentList = getAbsentStaffForDate(st, selectedDate);
    const savedPrx = findSavedProxyForDate(st, selectedDate);
    const savedPrxCnt = (savedPrx && Array.isArray(savedPrx.arrangements)) ? savedPrx.arrangements.length : 0;
    const proxyBridgeBanner = absentList.length
      ? ('<div style="padding:11px 14px;border-radius:14px;border:1.5px solid ' + (savedPrx ? '#16A34A' : '#D97706') + ';background:' + (savedPrx ? '#F0FDF4' : '#FFFBEB') + ';display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:210px;">' +
            '<div style="font-size:13px;font-weight:700;color:' + (savedPrx ? '#166534' : '#92400E') + ';display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
              '<span>' + (savedPrx ? '✅' : '🔄') + '</span>' +
              '<span>' + (gu ? ('ગેરહાજર / રજા સ્ટાફ (' + absentList.length + '):') : ('Absent / On-Leave Staff (' + absentList.length + '):')) + '</span>' +
              (savedPrx
                ? ('<span class="badge badge-success">' + (gu ? ('પ્રોક્સી સેવ (' + savedPrxCnt + ' તાસ)') : ('Proxy Saved (' + savedPrxCnt + ')')) + '</span>')
                : ('<span class="badge badge-warn">' + (gu ? 'અવેજી બાકી' : 'Proxy Pending') + '</span>')) +
            '</div>' +
            '<div class="btn-row" style="margin-top:6px;">' +
              absentList.map(function (a) {
                return '<span class="badge badge-danger">' + esc(pickBi(a.staff.name_en, a.staff.name_gu)) + ' (' + esc(a.code) + ')</span>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<button type="button" class="btn ' + (savedPrx ? 'btn-primary' : 'btn-teal') + ' btn-sm" data-att-act="jump-proxy" style="white-space:nowrap;">🔄 ' +
            (savedPrx
              ? (gu ? 'અવેજી (Proxy) જુઓ / સુધારો' : 'View / Edit Proxy')
              : (gu ? 'આજની અવેજી (Proxy) ગોઠવો' : 'Arrange Auto-Proxy')) +
          '</button>' +
        '</div>')
      : '';

    return '<div class="card">' + headBar + '<div class="card-pad stack-md">' +
      staffBanner +
      proxyBridgeBanner +
      '<div class="btn-row" style="justify-content:space-between;"><span class="badge badge-navy">📅 ' + esc(calc.fmtDate(selectedDate)) + '</span>' +
      (canEdit
        ? '<button type="button" class="btn btn-teal btn-sm" data-att-act="staff-all-p">✅ ' + (gu ? 'બધા સ્ટાફ હાજર (All P)' : 'Mark All Staff P') + '</button>'
        : ('<span class="badge ' + (editState.reason === 'HOLIDAY' ? 'badge-danger' : 'badge-warn') + '">' + (editState.reason === 'HOLIDAY' ? (gu ? '🔴 રજા — બંધ' : '🔴 Holiday') : editState.reason === 'AFTER_HOURS' ? (gu ? ('🔒 સમય પૂર્ણ (' + editState.schoolEnd.label12 + ')') : ('🔒 Locked After ' + editState.schoolEnd.label12)) : (gu ? '🔒 Look-Only' : '🔒 Look-Only')) + '</span>')) +
      '</div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'શિક્ષક / કર્મચારી' : 'Staff Member') + '</th><th>' + (gu ? 'હાજરી / રજા પ્રકાર' : 'Status / Leave') + '</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<p class="field-hint">' + (gu ? 'P = હાજર • CL = પરચૂરણ રજા • CO = વળતર રજા • ML = મેડિકલ • EL = પ્રાપ્ત • OD = ફરજ પર/તાલીમ • HD = અડધો દિવસ (0.5 CL) • AB = ગેરહાજર' : 'P = Present • CL = Casual Leave • CO = Comp Off • ML = Medical • EL = Earned • OD = On Duty • HD = Half Day (0.5 CL) • AB = Absent') + '</p>' +
    '</div></div>';
  }

  /* ---------- SUB-TAB 5: HOLIDAY & WORKING-DAY CALENDAR ---------- */
  function buildHolidaysHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const list = (st.att_holidays || []).slice().sort(function (a, b) {
      return String(b.holiday_date || '').localeCompare(String(a.holiday_date || ''));
    });

    const rows = list.map(function (h) {
      const badgeCls = h.holiday_type === 'SPECIAL_WORKING' ? 'badge-success' : h.holiday_type === 'EXAM_DAY' ? 'badge-warn' : 'badge-navy';
      return '<tr>' +
        '<td><strong>' + esc(calc.fmtDate(h.holiday_date)) + '</strong></td>' +
        '<td><span class="badge ' + badgeCls + '">' + esc(h.holiday_type) + '</span></td>' +
        '<td>' + esc(pickBi(h.title_en, h.title_gu, '—')) + '</td>' +
        '<td class="text-center"><button type="button" class="btn btn-danger-soft btn-sm" data-att-act="del-hol" data-id="' + esc(h.id) + '">🗑️</button></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🗓️</span><span>' + (gu ? 'રજા અને ખાસ ચાલુ દિવસ કેલેન્ડર' : 'Holiday & Working-Day Calendar') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'રવિવાર આપમેળે રજા ગણાય છે. કોઈ રવિવારે શાળા ચાલુ હોય તો "SPECIAL_WORKING" ઉમેરો.' : 'Sundays are auto-holidays unless overridden as SPECIAL_WORKING.') + '</p></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-att-act="open-hol">➕ ' + (gu ? 'રજા / દિવસ ઉમેરો' : 'Add Date Rule') + '</button>' +
        '</div>' +
        '<div class="card-pad">' +
          (list.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'પ્રકાર' : 'Type') + '</th><th>' + (gu ? 'વિગત' : 'Title') + '</th><th class="text-center">' + (gu ? 'દૂર કરો' : 'Remove') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">🗓️</div><strong>' + (gu ? 'હજુ કોઈ જાહેર રજા ઉમેરેલ નથી' : 'No custom holidays declared yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- MODALS: HOLIDAY & RESULT MARKSHEET SYNC ---------- */
  function openHolidayModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fhol-date" class="input-control" value="' + esc(selectedDate) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Type') + '</label><select id="fhol-type" class="select-control">' +
          '<option value="HOLIDAY">' + (gu ? 'જાહેર રજા (Holiday)' : 'Public Holiday') + '</option>' +
          '<option value="VACATION">' + (gu ? 'વેકેશન (Vacation)' : 'Vacation Day') + '</option>' +
          '<option value="EXAM_DAY">' + (gu ? 'પરીક્ષા દિવસ (Exam Day)' : 'Exam Day') + '</option>' +
          '<option value="SPECIAL_WORKING">' + (gu ? 'ખાસ ચાલુ દિવસ (Sunday Override)' : 'Special Working Day') + '</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિગત (ગુજરાતી)' : 'Title (GU)') + '</label><input type="text" id="fhol-gu" class="input-control" placeholder="દા.ત., ઉત્તરાયણ / દિવાળી વેકેશન" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિગત (English)' : 'Title (EN)') + '</label><input type="text" id="fhol-en" class="input-control" placeholder="e.g., Uttarayan" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fhol-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'સેવ કરો' : 'Save') + '</button>';
    global.SS_UI.openModal(gu ? '🗓️ રજા / ચાલુ દિવસ ઉમેરો' : '🗓️ Add Holiday / Date Rule', body, foot);

    document.getElementById('fhol-save').addEventListener('click', function () {
      const dt = document.getElementById('fhol-date').value;
      if (!dt) return;
      const ex = (st.att_holidays || []).find(function (h) { return String(h.holiday_date).slice(0, 10) === dt; });
      const guT = (document.getElementById('fhol-gu').value || '').trim();
      const enT = (document.getElementById('fhol-en').value || '').trim();
      global.SS_STORE.upsertRow('att_holidays', {
        id: ex ? ex.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        holiday_date: dt,
        holiday_type: document.getElementById('fhol-type').value,
        title_gu: guT || enT,
        title_en: enT || guT
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'તારીખ નિયમ સેવ થયો!' : 'Holiday rule saved!', 'success');
      refresh();
    });
  }

  function openSyncResultModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const classes = st.classes || [];
    if (!classes.length) { global.SS_UI.showToast(gu ? 'પહેલા ધોરણ ઉમેરો.' : 'Add classes first.', 'error'); return; }
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const defT1 = calc.getTermDateRange(ay, 'term1');

    const body = '<div class="stack-md">' +
      '<p class="field-hint">' + (gu ? 'પસંદ કરેલ તારીખ ગાળાની હાજરી સીધી પરિણામ ગુણપત્રક (res_student_meta) માં મોકલો. જૂની શિક્ષક નોંધ સુરક્ષિત રહેશે.' : 'Push real marked attendance directly into Result marksheet meta. Existing remarks are preserved.') + '</p>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ' : 'Class') + '</label><select id="fsr-cls" class="select-control">' +
          classes.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === selectedClassId ? ' selected' : '') + '>' + esc(classNameOf(c, gu)) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પરીક્ષા સત્ર' : 'Exam Term') + '</label><select id="fsr-term" class="select-control">' +
          '<option value="term1">' + (gu ? 'પ્રથમ સત્ર (Term 1)' : 'First Term') + '</option>' +
          '<option value="term2">' + (gu ? 'દ્વિતીય સત્ર (Term 2)' : 'Second Term') + '</option>' +
          '<option value="annual">' + (gu ? 'વાર્ષિક (Annual)' : 'Annual') + '</option>' +
        '</select></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખથી' : 'From Date') + '</label><input type="date" id="fsr-from" class="input-control" value="' + defT1.from + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ સુધી' : 'To Date') + '</label><input type="date" id="fsr-to" class="input-control" value="' + defT1.to + '" /></div>' +
      '</div>' +
    '</div>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fsr-run" class="btn btn-teal btn-sm">🔄 ' + (gu ? 'હમણાં સિંક કરો' : 'Sync to Marksheets') + '</button>';
    global.SS_UI.openModal(gu ? '🔄 ગુણપત્રકમાં હાજરી સિંક કરો' : '🔄 Sync Attendance to Marksheets', body, foot);

    document.getElementById('fsr-term').addEventListener('change', function () {
      const r = calc.getTermDateRange(ay, this.value);
      document.getElementById('fsr-from').value = r.from;
      document.getElementById('fsr-to').value = r.to;
    });
    document.getElementById('fsr-run').addEventListener('click', function () {
      const cId = document.getElementById('fsr-cls').value;
      const term = document.getElementById('fsr-term').value;
      const fromD = document.getElementById('fsr-from').value;
      const toD = document.getElementById('fsr-to').value;
      const res = calc.buildResultMetaAttendancePatch(st, cId, term, fromD, toD);
      if (!res.patches.length) {
        global.SS_UI.showToast(gu ? 'આ તારીખ ગાળામાં કોઈ નોંધાયેલ હાજરી મળી નથી.' : 'No marked attendance found in that range.', 'error');
        return;
      }
      res.patches.forEach(function (patch) { global.SS_STORE.upsertRow('res_student_meta', patch); });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? (res.patches.length + ' વિદ્યાર્થીઓની હાજરી ગુણપત્રકમાં અપડેટ થઈ!') : (res.patches.length + ' students synced to marksheets!'), 'success');
    });
  }

  /* ---------- DELEGATED EVENTS ---------- */
  function bindEvents(container) {
    if (container.dataset.attBound === '1') return;
    container.dataset.attBound = '1';

    container.addEventListener('change', function (e) {
      const calc = global.SS_OPS_CALC;
      const today = calc.todayIso();
      const curYm = calc.currentYm();
      const gu = isGu();
      if (e.target.id === 'att-global-date') {
        let picked = e.target.value || today;
        if (picked > today) {
          picked = today;
          e.target.value = today;
          global.SS_UI.showToast(gu ? 'ભવિષ્યની તારીખ પસંદ કરી શકાતી નથી.' : 'Future dates cannot be selected.', 'error');
        }
        selectedDate = picked;
        selectedYm = selectedDate.slice(0, 7);
        refresh();
      } else if (e.target.id === 'att-month-cls' || e.target.id === 'att-al-cls') {
        selectedClassId = e.target.value;
        refresh();
      } else if (e.target.id === 'att-month-inp' || e.target.id === 'att-staff-ym') {
        let ym = e.target.value || curYm;
        if (ym > curYm) {
          ym = curYm;
          e.target.value = curYm;
          global.SS_UI.showToast(gu ? 'ભવિષ્યનો મહિનો પસંદ કરી શકાતો નથી.' : 'Future months cannot be selected.', 'error');
        }
        selectedYm = ym;
        refresh();
      } else if (e.target.id === 'att-al-from') {
        let v = e.target.value || today;
        if (v > today) { v = today; e.target.value = today; }
        alertFrom = v;
        refresh();
      } else if (e.target.id === 'att-al-to') {
        let v = e.target.value || today;
        if (v > today) { v = today; e.target.value = today; }
        alertTo = v;
        refresh();
      }
    });

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-att-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-att-act');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';
      const st = global.SS_STORE.getState();
      const calc = global.SS_OPS_CALC;
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';

      if (act === 'tab') { activeTab = val; refresh(); }
      else if (act === 'go-today') {
        selectedDate = calc.todayIso();
        selectedYm = selectedDate.slice(0, 7);
        refresh();
      }
      else if (act === 'sel-cls') { selectedClassId = id; refresh(); }
      else if (act === 'sel-cls-open-monthly') { selectedClassId = id; selectedYm = selectedDate.slice(0, 7); activeTab = 'monthly'; refresh(); }
      else if (act === 'staff-mode') { staffViewMode = val; refresh(); }
      else if (act === 'mark-stu') {
        const es = getDateEditState(st, selectedDate);
        if (!es.canEdit) { notifyLockReason(es, gu); refresh(); return; }
        saveStudentStatus(st, selectedClassId, selectedDate, id, val);
        refresh();
      }
      else if (act === 'cycle-cell') {
        const dt = btn.getAttribute('data-date');
        const es = getDateEditState(st, dt);
        if (!es.canEdit) { notifyLockReason(es, gu); refresh(); return; }
        const cur = btn.getAttribute('data-cur') || '';
        const nxt = cur === '' ? 'P' : cur === 'P' ? 'A' : cur === 'A' ? 'L' : '';
        saveStudentStatus(st, selectedClassId, dt, id, nxt);
        refresh();
      }
      else if (act === 'mark-all-p') {
        const es = getDateEditState(st, selectedDate);
        if (!es.canEdit) { notifyLockReason(es, gu); refresh(); return; }
        const cls = (st.classes || []).find(function (c) { return c.id === selectedClassId; });
        if (!cls) return;
        const map = {};
        calc.getClassStudents(st, cls).forEach(function (s) { map[s.id] = 'P'; });
        saveBulkDay(st, cls.id, selectedDate, map);
        global.SS_UI.showToast(gu ? 'બધા વિદ્યાર્થીઓ હાજર (P) નોંધાયા!' : 'All students marked Present!', 'success');
        refresh();
      }
      else if (act === 'copy-prev') {
        const es = getDateEditState(st, selectedDate);
        if (!es.canEdit) { notifyLockReason(es, gu); refresh(); return; }
        const prev = (st.att_student_daily || []).filter(function (r) {
          return r.class_id === selectedClassId && String(r.att_date || '').slice(0, 10) < selectedDate;
        }).sort(function (a, b) { return String(b.att_date).localeCompare(String(a.att_date)); })[0];
        if (!prev || !prev.records) {
          global.SS_UI.showToast(gu ? 'આગલા દિવસની કોઈ હાજરી ઉપલબ્ધ નથી.' : 'No previous day record found.', 'error');
          return;
        }
        saveBulkDay(st, selectedClassId, selectedDate, Object.assign({}, prev.records));
        global.SS_UI.showToast(gu ? (calc.fmtDate(prev.att_date) + ' ની હાજરી કોપી થઈ!') : ('Copied from ' + calc.fmtDate(prev.att_date)), 'success');
        refresh();
      }
      else if (act === 'clear-day') {
        const es = getDateEditState(st, selectedDate);
        if (!es.canEdit) { notifyLockReason(es, gu); refresh(); return; }
        global.SS_UI.openConfirm(gu ? 'આજની હાજરી ખાલી કરવી છે?' : 'Clear Day Attendance?', gu ? 'આ ધોરણની આ તારીખની હાજરી ખાલી થશે.' : 'Clears all marks for this class & date.', function () {
          saveBulkDay(st, selectedClassId, selectedDate, {}, '');
          refresh();
        });
      }
      else if (act === 'save-day-note') {
        const es = getDateEditState(st, selectedDate);
        if (!es.canEdit) { notifyLockReason(es, gu); refresh(); return; }
        const noteEl = document.getElementById('att-day-note');
        const ex = getOrCreateDailyRow(st, selectedClassId, selectedDate);
        saveBulkDay(st, selectedClassId, selectedDate, (ex && ex.records) || {}, noteEl ? noteEl.value.trim() : '');
        global.SS_UI.showToast(gu ? 'દૈનિક નોંધ સેવ થઈ!' : 'Daily note saved!', 'success');
      }
      else if (act === 'mark-staff') {
        const es = getDateEditState(st, selectedDate);
        if (!es.canEdit) { notifyLockReason(es, gu); refresh(); return; }
        saveStaffStatus(st, selectedDate, id, val);
        refresh();
      }
      else if (act === 'staff-all-p') {
        const es = getDateEditState(st, selectedDate);
        if (!es.canEdit) { notifyLockReason(es, gu); refresh(); return; }
        const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
        const map = {};
        staff.forEach(function (t) { map[t.id] = { status: 'P', note: '' }; });
        const ex = (st.att_staff_daily || []).find(function (r) { return String(r.att_date || '').slice(0, 10) === selectedDate; });
        global.SS_STORE.upsertRow('att_staff_daily', {
          id: ex ? ex.id : undefined,
          academic_year: (st.school && st.school.academic_year) || '2026-27',
          att_date: selectedDate,
          records: map
        });
        global.SS_UI.showToast(gu ? 'બધા સ્ટાફ હાજર (P)!' : 'All staff marked Present!', 'success');
        refresh();
      }
      else if (act === 'jump-proxy') {
        const absIds = getAbsentStaffForDate(st, selectedDate).map(function (x) { return x.id; });
        if (global.SS_MOD_STAFF && typeof global.SS_MOD_STAFF.openProxyForDate === 'function') {
          global.SS_MOD_STAFF.openProxyForDate(selectedDate, absIds, { autoGenerate: true, fromRoute: 'attendance' });
        } else if (global.SS_UI) {
          global.SS_UI.navigateTo('staff', true);
        }
      }
      else if (act === 'open-hol') { openHolidayModal(); }
      else if (act === 'del-hol') {
        global.SS_STORE.deleteRow('att_holidays', id);
        global.SS_UI.showToast(gu ? 'તારીખ નિયમ દૂર થયો.' : 'Holiday removed.', 'info');
        refresh();
      }
      else if (act === 'open-sync-result') { openSyncResultModal(); }
      else if (act === 'pdf-monthly') {
        const cls = (st.classes || []).find(function (c) { return c.id === selectedClassId; });
        if (!cls) return;
        const mData = calc.computeClassMonthlyAttendance(st, cls, selectedYm);
        await global.SS_OPS_PDF.exportMonthlyAttendancePdf(mData, cls, st.school, lang);
      }
      else if (act === 'xl-monthly') {
        const cls = (st.classes || []).find(function (c) { return c.id === selectedClassId; });
        if (cls && global.SS_EXCEL && global.SS_EXCEL.exportAttendanceWorkbook) {
          global.SS_EXCEL.exportAttendanceWorkbook(st, cls, selectedYm, lang);
        }
      }
      else if (act === 'pdf-alerts') {
        const rg = calc.computeStudentAttendanceRange(st, selectedClassId, alertFrom, alertTo);
        await global.SS_OPS_PDF.exportAbsenteeListPdf(rg, st.school, lang);
      }
      else if (act === 'pdf-staff') {
        const sd = calc.computeStaffMonthlyAttendance(st, selectedYm);
        await global.SS_OPS_PDF.exportStaffMusterPdf(sd, st.school, lang);
      }
      else if (act === 'xl-staff') {
        if (global.SS_EXCEL && global.SS_EXCEL.exportStaffMusterWorkbook) {
          global.SS_EXCEL.exportStaffMusterWorkbook(st, selectedYm, lang);
        }
      }
    });
  }

  function openForClass(classId, tab) {
    if (classId) selectedClassId = classId;
    if (tab && ['daily', 'monthly', 'alerts', 'staff', 'holidays'].indexOf(tab) !== -1) {
      activeTab = tab;
    } else {
      activeTab = 'daily';
    }
    if (global.SS_UI && typeof global.SS_UI.navigateTo === 'function') {
      global.SS_UI.navigateTo('attendance', true);
    }
  }

  global.SS_MOD_ATTENDANCE = { render: render, openForClass: openForClass };
})(window);
