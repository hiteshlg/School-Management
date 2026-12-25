/* ==========================================================================
   MODULE 4: INDEPENDENT EXAM PLANNING MODULE (res_exam_plans)
   5 Sub-Tabs: Timetable | Visual Bench Seating | Smart Invigilation |
               Paper Checking (Sunday-Skip) | Attendance & Paper Bundles
   Strictly independent from Result Marks (res_marks).
   Zero scattered PDF buttons here — all PDFs live centrally in Reports!
   ========================================================================== */
(function (global) {
  'use strict';

  let activeExamType = 'term1'; // 'term1' | 'term2' | 'annual'
  let viewMode = 'hub'; // 'hub' | 'section'
  let activeSubTab = 'timetable'; // 'timetable' | 'seating' | 'invigilation' | 'checking' | 'attendance'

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

  // Seating UI state
  let seatRoomViewId = '';
  let seatSelectedKey = ''; // 'roomId|row|col|pos' for click-to-swap
  let seatSelectedClassIds = null; // null = default all classes
  let seatGenMode = 'mixed';
  let seatPrefixVal = '';
  let seatStartNoVal = '101';

  // Attendance UI state
  let attSlotKey = '';
  let attRoomId = '';

  function getCalc() { return global.SS_EXAM_CALC; }
  function getGrCalc() { return global.SS_GR_CALC; }

  function savePlan(plan) {
    const clean = Object.assign({}, plan);
    if (!clean.id) delete clean.id;
    global.SS_STORE.upsertRow('res_exam_plans', clean);
  }

  function render(container) {
    ensureUnifiedTileStyles();
    const { esc, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const st = global.SS_STORE.getState();
    if (!st) return;

    const calc = getCalc();
    const plan = calc.getOrInitExamPlan(st, activeExamType);
    const classes = st.classes || [];

    if (seatSelectedClassIds === null) {
      seatSelectedClassIds = classes.map(function (c) { return c.id; });
    } else {
      seatSelectedClassIds = seatSelectedClassIds.filter(function (id) {
        return classes.some(function (c) { return c.id === id; });
      });
      if (!seatSelectedClassIds.length && classes.length) {
        seatSelectedClassIds = classes.map(function (c) { return c.id; });
      }
    }

    const tabs = [
      { id: 'timetable',    icon: '🗓️', color: '#1E3A5F', label: isGu ? 'પરીક્ષા સમયપત્રક' : 'Exam Timetable', pill: plan.timetable_rows.length + (isGu ? ' પેપર' : ' Papers') },
      { id: 'seating',      icon: '🪑', color: '#0F766E', label: isGu ? 'બેઠક વ્યવસ્થા' : 'Bench Seating', pill: plan.seating_map.length + (isGu ? ' સીટ • ' : ' Seats • ') + plan.rooms_config.length + (isGu ? ' રૂમ' : ' Rm') },
      { id: 'invigilation', icon: '🧑‍🏫', color: '#2563EB', label: isGu ? 'નિરીક્ષણ ફરજ' : 'Invigilation', pill: plan.invigilation_duties.length + (isGu ? ' ફરજ' : ' Duties') },
      { id: 'checking',     icon: '✍️', color: '#D97706', label: isGu ? 'પેપર ચકાસણી' : 'Paper Checking', pill: plan.paper_checking.length + (isGu ? ' બંડલ' : ' Bundles') },
      { id: 'attendance',   icon: '📋', color: '#7C3AED', label: isGu ? 'હાજરી અને બંડલ' : 'Attendance & Bundle', pill: plan.rooms_config.length + (isGu ? ' પરીક્ષા ખંડ' : ' Rooms') }
    ];

    const examSelHtml =
      '<select id="ex-type-sel" class="ss-ws-select">' +
        calc.EXAM_TYPES.map(function (et) {
          return '<option value="' + et.key + '"' + (activeExamType === et.key ? ' selected' : '') + '>📝 ' + esc(isGu ? et.gu : et.en) + '</option>';
        }).join('') +
      '</select>';

    if (viewMode === 'hub') {
      const tilesHtml = tabs.map(function (tb) {
        return '<button type="button" class="ss-hub-tile" data-ex-open="' + tb.id + '">' +
          '<div class="ss-hub-circle" style="background:' + tb.color + ';">' + tb.icon + '</div>' +
          '<div class="ss-hub-name">' + esc(tb.label) + '</div>' +
          '<div class="ss-hub-pill">' + esc(tb.pill) + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-md">' +
          '<div class="ss-ws-bar">' +
            '<h2 class="ss-ws-title"><span>📝</span><span>' + (isGu ? 'પરીક્ષા આયોજન' : 'Exam Planning') + '</span></h2>' +
            '<div class="ss-ws-controls">' + examSelHtml + '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📚</span><span>' + (isGu ? 'પરીક્ષા વ્યવસ્થાપન (' + tabs.length + ' વિભાગ)' : 'Exam Planning Sections (' + tabs.length + ')') + '</span></h3></div>' +
              '<span class="badge badge-teal">' + (isGu ? 'વર્ષ: ' : 'AY: ') + esc(plan.academic_year) + '</span>' +
            '</div>' +
            '<div class="card-pad"><div class="ss-hub-grid">' + tilesHtml + '</div></div>' +
          '</div>' +
        '</div>';

      bindEvents(container, st, plan, isGu);
      return;
    }

    let bodyHtml = '';
    if (activeSubTab === 'timetable') bodyHtml = renderTimetableTab(st, plan, isGu, esc);
    else if (activeSubTab === 'seating') bodyHtml = renderSeatingTab(st, plan, isGu, esc);
    else if (activeSubTab === 'invigilation') bodyHtml = renderInvigilationTab(st, plan, isGu, esc);
    else if (activeSubTab === 'checking') bodyHtml = renderCheckingTab(st, plan, isGu, esc);
    else bodyHtml = renderAttendanceTab(st, plan, isGu, esc);

    container.innerHTML =
      '<div class="stack-md">' +
        '<div class="ss-ws-bar">' +
          '<div class="ss-ws-controls full-mob" style="flex:1;">' +
            '<button type="button" id="btn-ex-back-hub" class="btn btn-white-hero btn-sm" style="white-space:nowrap;flex-shrink:0;">← ' + (isGu ? 'પરીક્ષા મેનુ' : 'Exam Menu') + '</button>' +
            examSelHtml +
          '</div>' +
        '</div>' +
        '<div class="ss-sec-bar">' +
          '<select id="ex-sec-switch" class="ss-sec-select">' +
            tabs.map(function (tb) { return '<option value="' + tb.id + '"' + (tb.id === activeSubTab ? ' selected' : '') + '>' + tb.icon + ' ' + esc(tb.label) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        bodyHtml +
      '</div>';

    bindEvents(container, st, plan, isGu);
  }

  /* ========================================================================
     SUB-TAB 1: EXAM TIMETABLE + HALL TICKET NOTES
     ======================================================================== */
  function renderTimetableTab(st, plan, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const calc = getCalc();
    const grCalc = getGrCalc();
    const classes = st.classes || [];
    const subjects = st.subjects || [];
    const clsMap = {}, subMap = {};
    classes.forEach(function (c) { clsMap[c.id] = c; });
    subjects.forEach(function (s) { subMap[s.id] = s; });

    const todayIso = new Date().toISOString().slice(0, 10);
    const sortedRows = plan.timetable_rows.slice().sort(function (a, b) {
      if (a.date !== b.date) return String(a.date).localeCompare(String(b.date));
      return String(a.start_time || '').localeCompare(String(b.start_time || ''));
    });

    const tableHtml = sortedRows.length
      ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'તારીખ અને વાર' : 'Date & Day') + '</th>' +
          '<th>' + (isGu ? 'સત્ર અને સમય' : 'Shift & Time') + '</th>' +
          '<th>' + (isGu ? 'ધોરણ' : 'Class') + '</th>' +
          '<th>' + (isGu ? 'વિષય' : 'Subject') + '</th>' +
          '<th class="text-center">' + (isGu ? 'કુલ ગુણ' : 'Max Marks') + '</th>' +
          '<th class="text-right">' + (isGu ? 'દૂર કરો' : 'Remove') + '</th>' +
        '</tr></thead><tbody>' +
        sortedRows.map(function (r) {
          const c = clsMap[r.class_id];
          const s = subMap[r.subject_id];
          const sh = calc.SHIFTS.find(function (x) { return x.key === r.shift; }) || calc.SHIFTS[0];
          return '<tr>' +
            '<td><strong>' + esc(grCalc.formatDisplayDate(r.date)) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">' + esc(calc.getDayName(r.date, isGu)) + '</div></td>' +
            '<td><span class="badge badge-navy">' + esc(isGu ? sh.gu : sh.en) + '</span><div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">' + esc((r.start_time || '') + ' - ' + (r.end_time || '')) + '</div></td>' +
            '<td><strong>' + esc(calc.classLabel(c, isGu)) + '</strong></td>' +
            '<td><strong>' + esc(s ? pickBi(s.name_en, s.name_gu) : '—') + '</strong></td>' +
            '<td class="text-center"><span class="badge badge-teal">' + esc(r.max_marks || '—') + '</span></td>' +
            '<td class="text-right"><button type="button" class="btn btn-danger-soft btn-sm" data-ex-del-tt="' + esc(r.id) + '">🗑️</button></td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<div class="empty-inline-box"><div style="font-size:28px;">🗓️</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'આ પરીક્ષા માટે હજુ કોઈ પેપર ગોઠવેલ નથી' : 'No exam papers scheduled yet') + '</div><div style="font-size:12.5px;color:var(--text-muted);">' + (isGu ? 'ઉપરથી એક-એક પેપર ઉમેરો અથવા "ધોરણના બધા વિષયો ઓટો-ભરો" બટન વાપરો.' : 'Add papers above or use Auto-Fill Mapped Subjects (auto-skips Sundays).') + '</div></div>';

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>➕</span><span>' + (isGu ? 'પરીક્ષા પેપર ઉમેરો' : 'Schedule Exam Paper') + '</span></h3></div>' +
            (classes.length ? '<button type="button" id="btn-ex-autofill-tt" class="chip-preset">⚡ ' + (isGu ? 'ધોરણના બધા વિષયો ઓટો-ભરો (રવિવાર છોડીને)' : 'Auto-Fill Class Subjects (Skip Sundays)') + '</button>' : '') +
          '</div>' +
          '<form id="form-ex-tt" class="card-pad stack-md">' +
            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણ *' : 'Class *') + '</label>' +
                '<select id="ex-tt-cls" class="select-control">' +
                  (classes.length ? classes.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(calc.classLabel(c, isGu)) + '</option>'; }).join('') : '<option value="">' + (isGu ? 'પહેલા ધોરણ ઉમેરો' : 'Add classes first') + '</option>') +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વિષય *' : 'Subject *') + '</label>' +
                '<select id="ex-tt-sub" class="select-control">' +
                  (subjects.length ? subjects.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(pickBi(s.name_en, s.name_gu)) + '</option>'; }).join('') : '<option value="">—</option>') +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પરીક્ષા તારીખ *' : 'Exam Date *') + '</label><input type="date" id="ex-tt-date" class="input-control" value="' + esc(todayIso) + '" required /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'સત્ર (Shift)' : 'Shift') + '</label>' +
                '<select id="ex-tt-shift" class="select-control">' + calc.SHIFTS.map(function (sh) { return '<option value="' + sh.key + '">' + esc(isGu ? sh.gu : sh.en) + '</option>'; }).join('') + '</select></div>' +
            '</div>' +
            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શરૂ સમય' : 'Start Time') + '</label><input type="time" id="ex-tt-start" class="input-control" value="08:00" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પૂર્ણ સમય' : 'End Time') + '</label><input type="time" id="ex-tt-end" class="input-control" value="10:00" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'કુલ ગુણ (આપમેળે)' : 'Max Marks (Auto)') + '</label><input type="number" id="ex-tt-max" min="1" class="input-control text-center" value="50" /></div>' +
              '<div class="field-group" style="justify-content:flex-end;"><button type="submit" class="btn btn-teal" style="height:46px;">➕ ' + (isGu ? 'પેપર ઉમેરો' : 'Add Paper') + '</button></div>' +
            '</div>' +
          '</form>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<h3 class="card-title"><span>🗓️</span><span>' + (isGu ? 'ગોઠવાયેલ પરીક્ષા સમયપત્રક' : 'Scheduled Exam Timetable') + ' (' + sortedRows.length + ')</span></h3>' +
            (sortedRows.length ? '<button type="button" id="btn-ex-clear-tt" class="btn btn-danger-soft btn-sm">🗑️ ' + (isGu ? 'સમયપત્રક ખાલી કરો' : 'Clear All') + '</button>' : '') +
          '</div>' +
          '<div class="card-pad">' + tableHtml + '</div>' +
        '</div>' +

        // Hall Ticket General Instructions Card
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🎫</span><span>' + (isGu ? 'પ્રવેશપત્ર (Hall Ticket) માટેની સામાન્ય સૂચનાઓ' : 'Hall Ticket General Instructions') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'આ સૂચનાઓ રિપોર્ટ્સમાંથી બનતા સમયપત્રક અને હોલ ટિકિટ પર પ્રિન્ટ થશે.' : 'Printed on Exam Timetable & 2-per-A4 Hall Tickets in Reports.') + '</p></div>' +
            '<button type="button" id="btn-ex-save-notes" class="btn btn-primary btn-sm">💾 ' + (isGu ? 'સૂચના સેવ કરો' : 'Save Notes') + '</button>' +
          '</div>' +
          '<div class="card-pad">' +
            '<textarea id="ex-ht-notes" rows="2" class="textarea-control" placeholder="' + (isGu ? 'દા.ત. પરીક્ષા શરૂ થવાના 15 મિનિટ પહેલા હોલ ટિકિટ સાથે હાજર રહેવું. મોબાઈલ કે કેલ્ક્યુલેટર લાવવા નહીં.' : 'e.g. Report 15 minutes before exam with Hall Ticket. Electronic gadgets prohibited.') + '">' + esc(plan.hall_ticket_notes || '') + '</textarea>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 2: EXAM ROOMS + VISUAL BENCH SEATING BUILDER (1/2/3 + SWAP)
     ======================================================================== */
  function renderSeatingTab(st, plan, isGu, esc) {
    const calc = getCalc();
    const classes = st.classes || [];
    const rooms = plan.rooms_config || [];
    const seats = plan.seating_map || [];
    const stuMap = {}, clsMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    classes.forEach(function (c) { clsMap[c.id] = c; });

    const totalCapacity = calc.getTotalCapacity(rooms);
    const totalSelectedStu = classes.filter(function (c) { return seatSelectedClassIds.includes(c.id); })
      .reduce(function (sum, c) { return sum + calc.getActiveStudentsForClass(st, c).length; }, 0);
    const unseated = Math.max(0, totalSelectedStu - seats.length);

    if (!seatRoomViewId || !rooms.some(function (r) { return r.id === seatRoomViewId; })) {
      seatRoomViewId = (rooms[0] && rooms[0].id) || '';
    }
    const activeRoom = rooms.find(function (r) { return r.id === seatRoomViewId; });

    // Rooms list chips
    const roomsListHtml = rooms.length
      ? '<div class="btn-row">' + rooms.map(function (r) {
          const benches = Number(r.rows || 5) * Number(r.cols || 2);
          const cap = benches * Number(r.capacity_per_bench || 2);
          const occ = seats.filter(function (x) { return x.room_id === r.id; }).length;
          return '<div class="ex-room-pill ' + (r.id === seatRoomViewId ? 'active' : '') + '">' +
            '<button type="button" data-ex-view-room="' + esc(r.id) + '" style="display:flex;align-items:center;gap:6px;font-weight:700;color:inherit;">' +
              '<span>🚪 ' + (isGu ? 'રૂમ ' : 'Room ') + esc(r.room_no) + '</span>' +
              '<span style="font-size:11px;opacity:0.85;">(' + occ + '/' + cap + ' • ' + r.capacity_per_bench + '/B)</span>' +
            '</button>' +
            '<button type="button" data-ex-del-room="' + esc(r.id) + '" style="margin-left:6px;opacity:0.7;font-size:12px;" title="Delete Room">&times;</button>' +
          '</div>';
        }).join('') + '</div>'
      : '<div style="font-size:12.5px;color:var(--text-muted);">' + (isGu ? 'ઉપરથી પરીક્ષા ખંડ (Room/Block) ઉમેરો.' : 'Add at least one Exam Room above.') + '</div>';

    // Visual Classroom Bench Matrix for Active Room
    let visualGridHtml = '';
    if (!activeRoom) {
      visualGridHtml = '<div class="empty-inline-box"><div style="font-size:28px;">🪑</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'પહેલા રૂમ ઉમેરીને "ઓટો બેઠક ગોઠવો" પર ક્લિક કરો' : 'Add Rooms and click Auto-Generate Seating to preview benches') + '</div></div>';
    } else {
      const rRows = Math.max(1, Number(activeRoom.rows || 5));
      const rCols = Math.max(1, Number(activeRoom.cols || 2));
      const rCap = Math.max(1, Math.min(3, Number(activeRoom.capacity_per_bench || 2)));
      const roomSeats = seats.filter(function (x) { return x.room_id === activeRoom.id; });
      const seatLookup = {};
      roomSeats.forEach(function (x) { seatLookup[x.row_idx + '|' + x.col_idx + '|' + x.seat_pos] = x; });

      let colsHtml = '';
      for (let c = 1; c <= rCols; c++) {
        let benchesInCol = '';
        for (let r = 1; r <= rRows; r++) {
          const bNo = (c - 1) * rRows + r;
          let posHtml = '';
          for (let pos = 1; pos <= rCap; pos++) {
            const cellKey = activeRoom.id + '|' + r + '|' + c + '|' + pos;
            const seat = seatLookup[r + '|' + c + '|' + pos];
            const stu = seat && stuMap[seat.student_id];
            const cls = seat && clsMap[seat.class_id];
            const colObj = seat ? calc.getClassColor(seat.class_id, classes) : { bg: '#F8FAFC', border: '#E2E8F0', text: '#94A3B8' };
            const isSel = seatSelectedKey === cellKey;
            posHtml += '<button type="button" class="bench-seat-btn ' + (isSel ? 'is-selected' : '') + '" style="background:' + colObj.bg + ';border-color:' + colObj.border + ';" data-seat-cell="' + esc(cellKey) + '">' +
              (stu
                ? '<div class="bench-seat-no" style="color:' + colObj.text + ';">' + esc(seat.seat_no) + ' <span>' + esc(calc.classShort(cls)) + '</span></div>' +
                  '<div class="bench-stu-name">' + esc(isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) + '</div>' +
                  '<div class="bench-stu-gr">GR ' + esc(stu.gr_no) + '</div>'
                : '<div style="font-size:11px;color:#94A3B8;padding:8px 0;">' + (isGu ? 'ખાલી' : 'Empty') + '</div>') +
            '</button>';
          }
          benchesInCol += '<div class="bench-card">' +
            '<div class="bench-card-head">' + (isGu ? 'બેન્ચ #' : 'Bench #') + bNo + '</div>' +
            '<div class="bench-seats-row cols-' + rCap + '">' + posHtml + '</div>' +
          '</div>';
        }
        colsHtml += '<div class="bench-col-stack"><div class="bench-col-lbl">' + (isGu ? 'હરોળ ' : 'Column ') + c + '</div>' + benchesInCol + '</div>';
      }

      visualGridHtml =
        '<div class="stack-md">' +
          '<div class="tt-banner ' + (seatSelectedKey ? 'tt-banner-err' : 'tt-banner-ok') + '" style="font-size:12.5px;">' +
            '<span>' + (seatSelectedKey
              ? (isGu ? '🔄 બેઠક પસંદ થયેલ છે — અદલાબદલી કરવા બીજી કોઈપણ બેઠક પર ક્લિક કરો (અથવા તે જ બેઠક પર ફરી ક્લિક કરી રદ કરો).' : '🔄 Seat selected — click any second seat to SWAP students (or click same seat to cancel).')
              : (isGu ? '💡 કોઈપણ 2 વિદ્યાર્થીઓની બેઠક બદલવા માટે પહેલા એક બેઠક પર અને પછી બીજી બેઠક પર ક્લિક કરો.' : '💡 Click any two seats to instantly SWAP students across benches or rooms.')) + '</span>' +
            '<span class="badge badge-navy">' + (isGu ? 'રૂમ ' : 'Room ') + esc(activeRoom.room_no) + ': ' + roomSeats.length + ' / ' + (rRows * rCols * rCap) + '</span>' +
          '</div>' +
          '<div class="ex-blackboard-bar">▲ ' + (isGu ? 'બ્લેકબોર્ડ / નિરીક્ષક ટેબલ (રૂમ ' : 'BLACKBOARD / INVIGILATOR DESK (Room ') + esc(activeRoom.room_no) + ') ▲</div>' +
          '<div class="bench-room-grid" style="grid-template-columns:repeat(' + rCols + ',minmax(200px,1fr));">' + colsHtml + '</div>' +
        '</div>';
    }

    return (
      '<div class="stack-lg">' +
        // Card 1: Add Exam Rooms
        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>🚪</span><span>' + (isGu ? '1. પરીક્ષા ખંડ (Room / Block) ઉમેરો' : '1. Configure Exam Rooms / Blocks') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'કુલ ઉપલબ્ધ બેઠક: ' : 'Total Capacity: ') + '<strong>' + totalCapacity + '</strong> &bull; ' + (isGu ? 'પસંદ કરેલ વિદ્યાર્થીઓ: ' : 'Selected Active Students: ') + '<strong>' + totalSelectedStu + '</strong>' +
            (seats.length > 0 && unseated > 0 ? (' &bull; <strong style="color:var(--danger-700);">' + (isGu ? 'બાકી: ' : 'Unseated: ') + unseated + '</strong>') : '') + '</p></div></div>' +
          '<form id="form-ex-room" class="card-pad stack-md">' +
            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'રૂમ / બ્લોક નં. *' : 'Room / Block No. *') + '</label><input type="text" id="ex-rm-no" class="input-control" placeholder="1, 2, Hall-A" value="' + (rooms.length + 1) + '" required /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'રૂમનું નામ (વૈકલ્પિક)' : 'Room Name (Optional)') + '</label><input type="text" id="ex-rm-name" class="input-control" placeholder="દા.ત. ધોરણ 9 ખંડ" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'હરોળ × ઊભી લાઈન (Rows × Cols)' : 'Rows × Columns') + '</label>' +
                '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">' +
                  '<input type="number" id="ex-rm-rows" min="1" max="15" class="input-control text-center" value="5" title="Rows" />' +
                  '<input type="number" id="ex-rm-cols" min="1" max="5" class="input-control text-center" value="2" title="Cols" />' +
                '</div></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? '1 બેન્ચ પર વિદ્યાર્થી (1 / 2 / 3)' : 'Students / Bench') + '</label>' +
                '<div style="display:flex;gap:6px;">' +
                  '<select id="ex-rm-cap" class="select-control"><option value="1">1 / Bench</option><option value="2" selected>2 / Bench</option><option value="3">3 / Bench</option></select>' +
                  '<button type="submit" class="btn btn-primary" style="flex-shrink:0;">➕</button>' +
                '</div></div>' +
            '</div>' +
            roomsListHtml +
            (rooms.length > 0
              ? (totalSelectedStu > totalCapacity
                  ? '<div class="tt-banner tt-banner-err" style="font-size:12.5px;">⚠️ ' +
                      (isGu ? ('બેઠક ક્ષમતા ઓછી છે! પસંદ કરેલ ' + totalSelectedStu + ' વિદ્યાર્થીઓ માટે કુલ રૂમ ક્ષમતા માત્ર ' + totalCapacity + ' છે — વધુ ' + (totalSelectedStu - totalCapacity) + ' બેઠક માટે નવો રૂમ ઉમેરો.')
                            : ('Insufficient Room Capacity! ' + totalSelectedStu + ' selected students need ' + (totalSelectedStu - totalCapacity) + ' more seat(s) beyond total room capacity (' + totalCapacity + ').')) +
                    '</div>'
                  : '<div class="tt-banner tt-banner-ok" style="font-size:12.5px;">✅ ' +
                      (isGu ? ('બેઠક ક્ષમતા પૂરતી છે (' + totalSelectedStu + ' વિદ્યાર્થીઓ / ' + totalCapacity + ' કુલ બેઠક • ' + (totalCapacity - totalSelectedStu) + ' ખાલી બેઠક).')
                            : ('Room Capacity Validated (' + totalSelectedStu + ' students / ' + totalCapacity + ' seats • ' + (totalCapacity - totalSelectedStu) + ' spare).')) +
                    '</div>')
              : '') +
          '</form>' +
        '</div>' +

        // Card 2: Auto Seat Number & Mixed Class Bench Seating Generator
        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>⚡</span><span>' + (isGu ? '2. ઓટો બેઠક નંબર અને મિશ્ર વર્ગ બેઠક વ્યવસ્થા' : '2. Auto Seat Numbers & Mixed-Class Bench Generator') + '</span></h3></div></div>' +
          '<div class="card-pad stack-md">' +
            '<div class="field-group">' +
              '<label class="field-label">' + (isGu ? 'બેસાડવાના ધોરણ પસંદ કરો (એક બેન્ચ પર અલગ-અલગ ધોરણ માટે એકથી વધુ પસંદ કરો):' : 'Select Participating Classes (pick multiple for Mixed-Class anti-copying benches):') + '</label>' +
              '<div class="btn-row">' +
                (classes.length ? classes.map(function (c) {
                  const cnt = calc.getActiveStudentsForClass(st, c).length;
                  const colObj = calc.getClassColor(c.id, classes);
                  const chk = seatSelectedClassIds.includes(c.id);
                  return '<label class="check-pill" style="background:' + (chk ? colObj.bg : '#FFF') + ';border-color:' + (chk ? colObj.border : 'var(--border-main)') + ';color:' + (chk ? colObj.text : 'var(--text-body)') + ';">' +
                    '<input type="checkbox" class="ex-seat-cls-chk" value="' + esc(c.id) + '"' + (chk ? ' checked' : '') + ' />' +
                    '<span>' + esc(calc.classLabel(c, isGu)) + ' (' + cnt + ')</span>' +
                  '</label>';
                }).join('') : '<span style="font-size:12.5px;color:var(--text-muted);">' + (isGu ? 'કોઈ ધોરણ ઉમેરેલ નથી.' : 'No classes added.') + '</span>') +
              '</div>' +
            '</div>' +

            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'ગોઠવણી પદ્ધતિ' : 'Seating Strategy') + '</label>' +
                '<select id="ex-seat-mode" class="select-control">' +
                  '<option value="mixed"' + (seatGenMode === 'mixed' ? ' selected' : '') + '>' + (isGu ? 'મિશ્ર ધોરણ (અલગ ધોરણ બાજુમાં)' : 'Mixed / Interleaved Classes') + '</option>' +
                  '<option value="sequential"' + (seatGenMode === 'sequential' ? ' selected' : '') + '>' + (isGu ? 'ધોરણવાર ક્રમશઃ (Sequential)' : 'Class-wise Sequential') + '</option>' +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'બેઠક નં. પ્રિફિક્સ (વૈકલ્પિક)' : 'Seat No. Prefix (Optional)') + '</label><input type="text" id="ex-seat-prefix" class="input-control" value="' + esc(seatPrefixVal) + '" placeholder="e.g. EX- or blank" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શરૂઆતનો બેઠક નં.' : 'Starting Seat No.') + '</label><input type="number" id="ex-seat-start" min="1" class="input-control text-center" value="' + esc(seatStartNoVal) + '" /></div>' +
              '<div class="field-group" style="justify-content:flex-end;"><button type="button" id="btn-ex-gen-seating" class="btn btn-teal" style="height:46px;">🪑 ' + (isGu ? 'ઓટો બેઠક ગોઠવો' : 'Generate Seating') + '</button></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Card 3: Visual Classroom Bench Grid
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🗺️</span><span>' + (isGu ? 'વિઝ્યુઅલ ક્લાસરૂમ બેન્ચ લેઆઉટ' : 'Visual Classroom Bench Layout') + '</span></h3></div>' +
            (seats.length ? '<button type="button" id="btn-ex-clear-seating" class="btn btn-danger-soft btn-sm">🗑️ ' + (isGu ? 'બેઠક ખાલી કરો' : 'Clear Seating') + '</button>' : '') +
          '</div>' +
          '<div class="card-pad">' + visualGridHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 3: SMART INVIGILATION DUTY ROSTER (AUTO-SKIPS SUBJECT TEACHERS)
     ======================================================================== */
  function renderInvigilationTab(st, plan, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const calc = getCalc();
    const grCalc = getGrCalc();
    const rooms = plan.rooms_config || [];
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const slots = calc.getUniqueExamSlots(plan.timetable_rows);
    const val = calc.validateInvigilation(st, plan);

    const dutyLookup = {};
    plan.invigilation_duties.forEach(function (d) {
      dutyLookup[d.date + '|' + (d.shift || 'morning') + '|' + d.room_id] = d;
    });

    const balanceChips = staff.length
      ? '<div class="btn-row">' + staff.map(function (t) {
          return '<span class="badge badge-navy">' + esc(pickBi(t.name_en, t.name_gu)) + ': <strong>' + (val.teacherTotals[t.id] || 0) + '</strong></span>';
        }).join('') + '</div>'
      : '';

    let matrixHtml = '';
    if (!slots.length || !rooms.length) {
      matrixHtml = '<div class="empty-inline-box"><div style="font-size:28px;">🧑‍🏫</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'પહેલા પરીક્ષા સમયપત્રક અને પરીક્ષા ખંડ (Rooms) ઉમેરો' : 'Create Exam Timetable and Rooms first') + '</div></div>';
    } else {
      matrixHtml =
        '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'તારીખ / સત્ર' : 'Date / Shift') + '</th>' +
          rooms.map(function (r) {
            return '<th class="text-center">' + (isGu ? 'રૂમ ' : 'Room ') + esc(r.room_no) + '</th>';
          }).join('') +
        '</tr></thead><tbody>' +
        slots.map(function (sl) {
          return '<tr>' +
            '<td style="white-space:nowrap;"><strong>' + esc(grCalc.formatDisplayDate(sl.date)) + '</strong><div style="font-size:11px;color:var(--text-muted);">' + esc(calc.getDayName(sl.date, isGu)) + ' • ' + esc(sl.start_time + '-' + sl.end_time) + '</div></td>' +
            rooms.map(function (r) {
              const d = dutyLookup[sl.date + '|' + sl.shift + '|' + r.id];
              const issue = d ? val.issuesByDutyId[d.id] : '';
              const forbidden = calc.getForbiddenTeacherIdsForRoomSlot(st, plan, r.id, sl);
              const opts = '<option value="">' + (isGu ? '— નિરીક્ષક પસંદ કરો —' : '— Select Invigilator —') + '</option>' +
                staff.map(function (tr) {
                  const isSubT = forbidden.has(tr.id);
                  return '<option value="' + esc(tr.id) + '"' + (d && d.teacher_id === tr.id ? ' selected' : '') + '>' +
                    esc(pickBi(tr.name_en, tr.name_gu)) + (isSubT ? (isGu ? ' (વિષય શિક્ષક!)' : ' (Subject Tr!)') : '') +
                  '</option>';
                }).join('');

              return '<td>' +
                '<select class="select-control ex-invig-sel" data-date="' + esc(sl.date) + '" data-shift="' + esc(sl.shift) + '" data-room="' + esc(r.id) + '" style="height:36px;font-size:12.5px;' + (issue ? 'border-color:var(--danger-600);background:#FFF1F2;' : '') + '">' + opts + '</select>' +
                (issue === 'own_subject' ? '<div style="font-size:10.5px;color:var(--danger-700);font-weight:700;margin-top:2px;">⚠️ ' + (isGu ? 'પોતાના વિષયનો પેપર!' : 'Own subject paper!') + '</div>' : '') +
                (issue === 'double_booked' ? '<div style="font-size:10.5px;color:var(--danger-700);font-weight:700;margin-top:2px;">⚠️ ' + (isGu ? 'બે રૂમમાં ડબલ ફરજ!' : 'Double-booked!') + '</div>' : '') +
              '</td>';
            }).join('') +
          '</tr>';
        }).join('') +
        '</tbody></table></div>';
    }

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🧑‍🏫</span><span>' + (isGu ? 'સ્માર્ટ નિરીક્ષણ ફરજ ફાળવણી' : 'Smart Invigilation Duty Allocation') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'જે વિષયની પરીક્ષા હોય તેના વિષય શિક્ષકને તે રૂમમાં આપમેળે ટાળીને સમાન ફરજ ફાળવે છે.' : 'Auto-skips mapped subject teachers for active papers in each room & balances duties evenly.') + '</p></div>' +
            '<button type="button" id="btn-ex-autogen-invig" class="btn btn-teal btn-sm">⚡ ' + (isGu ? 'સ્માર્ટ ઓટો-ફાળવણી કરો' : 'Smart Auto-Assign') + '</button>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            balanceChips +
            matrixHtml +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 4: SUNDAY-SKIPPING PAPER CHECKING SCHEDULER
     ======================================================================== */
  function renderCheckingTab(st, plan, isGu, esc) {
    const { pickBi } = global.SS_I18N;
    const calc = getCalc();
    const grCalc = getGrCalc();
    const clsMap = {}, subMap = {};
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });
    (st.subjects || []).forEach(function (s) { subMap[s.id] = s; });
    const staff = st.staff || [];
    const list = plan.paper_checking || [];
    const doneCnt = list.filter(function (x) { return x.status === 'completed'; }).length;
    const pct = list.length ? Math.round((doneCnt / list.length) * 100) : 0;

    const tableHtml = list.length
      ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          '<th>' + (isGu ? 'ધોરણ અને વિષય' : 'Class & Subject') + '</th>' +
          '<th>' + (isGu ? 'તપાસનાર શિક્ષક' : 'Evaluator') + '</th>' +
          '<th class="text-center">' + (isGu ? 'બંડલ (પેપર)' : 'Papers') + '</th>' +
          '<th class="text-center">' + (isGu ? 'પરીક્ષા તારીખ' : 'Exam Date') + '</th>' +
          '<th class="text-center">' + (isGu ? 'જમા તારીખ (રવિવાર બાદ)' : 'Due Date (No Sun)') + '</th>' +
          '<th class="text-center">' + (isGu ? 'સ્થિતિ' : 'Status') + '</th>' +
        '</tr></thead><tbody>' +
        list.map(function (pc) {
          const c = clsMap[pc.class_id], s = subMap[pc.subject_id];
          const trOpts = '<option value="">—</option>' + staff.map(function (t) {
            return '<option value="' + esc(t.id) + '"' + (pc.evaluator_id === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>';
          }).join('');
          return '<tr>' +
            '<td><strong>' + esc(calc.classLabel(c, isGu)) + '</strong><div style="font-size:12px;color:var(--teal-700);font-weight:600;">' + esc(s ? pickBi(s.name_en, s.name_gu) : '—') + '</div></td>' +
            '<td><select class="select-control ex-chk-eval" data-pc-id="' + esc(pc.id) + '" style="height:36px;font-size:12.5px;">' + trOpts + '</select></td>' +
            '<td class="text-center"><strong>' + (pc.bundle_count || 0) + '</strong></td>' +
            '<td class="text-center">' + esc(grCalc.formatDisplayDate(pc.exam_date)) + '</td>' +
            '<td class="text-center"><input type="date" class="input-control ex-chk-due" data-pc-id="' + esc(pc.id) + '" style="height:34px;font-size:12.5px;width:140px;margin:0 auto;" value="' + esc(pc.due_date || '') + '" /></td>' +
            '<td class="text-center">' +
              '<select class="select-control ex-chk-status" data-pc-id="' + esc(pc.id) + '" style="height:34px;font-size:12px;width:125px;margin:0 auto;">' +
                '<option value="pending"' + (pc.status === 'pending' ? ' selected' : '') + '>' + (isGu ? '⏳ બાકી' : '⏳ Pending') + '</option>' +
                '<option value="in_progress"' + (pc.status === 'in_progress' ? ' selected' : '') + '>' + (isGu ? '✍️ ચાલુ' : '✍️ Checking') + '</option>' +
                '<option value="completed"' + (pc.status === 'completed' ? ' selected' : '') + '>' + (isGu ? '✅ પૂર્ણ' : '✅ Done') + '</option>' +
              '</select>' +
            '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table></div>'
      : '<div class="empty-inline-box"><div style="font-size:28px;">✍️</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'હજુ ઉત્તરવહી ચકાસણી પત્રક તૈયાર નથી' : 'Paper checking schedule not generated yet') + '</div></div>';

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>✍️</span><span>' + (isGu ? 'ઉત્તરવહી ચકાસણી સમયપત્રક (રવિવાર આપમેળે બાદ)' : 'Paper Checking Schedule (Auto-Skips Sundays)') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'પ્રગતિ: ' : 'Completed: ') + doneCnt + ' / ' + list.length + ' (' + pct + '%)</p></div>' +
            '<div class="btn-row">' +
              '<label style="font-size:12px;font-weight:600;color:var(--text-muted);">' + (isGu ? 'કાર્યદિવસો:' : 'Work Days:') + '</label>' +
              '<input type="number" id="ex-chk-days" min="1" max="15" class="input-control text-center" style="width:66px;height:36px;" value="3" />' +
              '<button type="button" id="btn-ex-gen-checking" class="btn btn-teal btn-sm">⚡ ' + (isGu ? 'સમયપત્રક બનાવો' : 'Generate Schedule') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            (list.length ? '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' : '') +
            tableHtml +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 5: EXAM ATTENDANCE (P / AB) & PAPER BUNDLE TRACKER
     ======================================================================== */
  function renderAttendanceTab(st, plan, isGu, esc) {
    const calc = getCalc();
    const grCalc = getGrCalc();
    const slots = calc.getUniqueExamSlots(plan.timetable_rows);
    const rooms = plan.rooms_config || [];
    const clsMap = {};
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });

    if (!slots.length || !rooms.length || !plan.seating_map.length) {
      return '<div class="empty-inline-box"><div style="font-size:28px;">📋</div><div style="font-weight:700;color:var(--navy-800);">' + (isGu ? 'હાજરી અને પેપર બંડલ માટે પહેલા સમયપત્રક અને બેઠક વ્યવસ્થા તૈયાર કરો' : 'Set up Exam Timetable and Bench Seating first to track attendance & paper bundles.') + '</div></div>';
    }

    if (!attSlotKey || !slots.some(function (s) { return s.key === attSlotKey; })) attSlotKey = slots[0].key;
    if (!attRoomId || !rooms.some(function (r) { return r.id === attRoomId; })) attRoomId = rooms[0].id;

    const curSlot = slots.find(function (s) { return s.key === attSlotKey; }) || slots[0];
    const sum = calc.getRoomAttendanceSummary(st, plan, curSlot.date, curSlot.shift, attRoomId);

    return (
      '<div class="stack-lg">' +
        '<div class="card"><div class="card-pad form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'પરીક્ષા તારીખ અને સત્ર' : 'Exam Date & Shift') + '</label>' +
            '<select id="ex-att-slot" class="select-control">' + slots.map(function (sl) {
              return '<option value="' + esc(sl.key) + '"' + (sl.key === attSlotKey ? ' selected' : '') + '>' + esc(grCalc.formatDisplayDate(sl.date) + ' (' + calc.getDayName(sl.date, isGu) + ') • ' + sl.start_time + '-' + sl.end_time) + '</option>';
            }).join('') + '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'પરીક્ષા ખંડ (Room)' : 'Exam Room') + '</label>' +
            '<select id="ex-att-room" class="select-control">' + rooms.map(function (r) {
              return '<option value="' + esc(r.id) + '"' + (r.id === attRoomId ? ' selected' : '') + '>' + (isGu ? 'રૂમ ' : 'Room ') + esc(r.room_no + (r.room_name ? ' — ' + r.room_name : '')) + '</option>';
            }).join('') + '</select></div>' +
        '</div></div>' +

        // Live Paper Bundle Summary KPIs
        '<div class="grid-kpi">' +
          '<div class="kpi-card accent-navy"><div class="kpi-label">' + (isGu ? 'રૂમમાં કુલ વિદ્યાર્થી' : 'Total Seated') + '</div><div class="kpi-value">' + sum.total + '</div></div>' +
          '<div class="kpi-card accent-teal"><div class="kpi-label">' + (isGu ? 'હાજર (ઉત્તરવહી બંડલ)' : 'Present (Answer Bundle)') + '</div><div class="kpi-value" style="color:var(--success-700);">' + sum.present + '</div></div>' +
          '<div class="kpi-card accent-amber"><div class="kpi-label">' + (isGu ? 'ગેરહાજર (AB)' : 'Absent (AB)') + '</div><div class="kpi-value" style="color:var(--danger-700);">' + sum.absent + '</div></div>' +
          '<div class="kpi-card accent-blue"><div class="kpi-label">' + (isGu ? 'ગેરહાજર બેઠક નં.' : 'Absent Seat Nos') + '</div><div style="font-size:13px;font-weight:700;color:var(--navy-800);margin-top:4px;">' + esc(sum.absentSeatNos.join(', ') || '—') + '</div></div>' +
        '</div>' +

        // Interactive Attendance Table
        '<div class="card">' +
          '<div class="card-head">' +
            '<h3 class="card-title"><span>📋</span><span>' + (isGu ? 'રૂમવાર હાજરી નોંધ (1-ક્લિક P / AB)' : 'Room-Wise Attendance Toggle (1-Click P / AB)') + '</span></h3>' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-ex-control-pdf" class="btn btn-teal btn-sm">📄 ' + (isGu ? 'પરીક્ષા-દિવસ કંટ્રોલ શીટ PDF' : 'Exam-Day Control Sheet PDF') + '</button>' +
              '<button type="button" id="btn-ex-mark-all-p" class="btn btn-soft btn-sm">✅ ' + (isGu ? 'બધાને હાજર (P) કરો' : 'Mark All Present') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad"><div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th class="text-center">' + (isGu ? 'બેઠક નં.' : 'Seat No') + '</th>' +
            '<th class="text-center">' + (isGu ? 'બેન્ચ' : 'Bench') + '</th>' +
            '<th>' + (isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name') + '</th>' +
            '<th class="text-center">' + (isGu ? 'ધોરણ' : 'Class') + '</th>' +
            '<th class="text-center">' + (isGu ? 'હાજરી' : 'Attendance') + '</th>' +
          '</tr></thead><tbody>' +
          sum.rows.map(function (row) {
            const cls = clsMap[row.seat.class_id];
            const isAb = row.status === 'AB';
            return '<tr style="' + (isAb ? 'background:#FFF1F2;' : '') + '">' +
              '<td class="text-center"><strong style="color:var(--navy-800);">' + esc(row.seat.seat_no) + '</strong></td>' +
              '<td class="text-center">#' + row.seat.bench_no + '</td>' +
              '<td><strong>' + esc(isGu ? (row.student.full_name_gu || row.student.full_name_en) : (row.student.full_name_en || row.student.full_name_gu)) + '</strong><div style="font-size:11px;color:var(--text-muted);">GR ' + esc(row.student.gr_no) + '</div></td>' +
              '<td class="text-center"><span class="badge badge-navy">' + esc(calc.classShort(cls)) + '</span></td>' +
              '<td class="text-center">' +
                '<button type="button" class="ex-att-toggle ' + (isAb ? 'is-ab' : 'is-p') + '" data-att-key="' + esc(row.attKey) + '">' + (isAb ? 'AB (ગેરહાજર)' : 'P (હાજર)') + '</button>' +
              '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table></div></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     BIND ALL PHASE 4 EVENTS
     ======================================================================== */
  function bindEvents(container, st, plan, isGu) {
    const calc = getCalc();

    const exTypeSel = document.getElementById('ex-type-sel');
    if (exTypeSel) {
      exTypeSel.addEventListener('change', function () {
        activeExamType = exTypeSel.value;
        seatSelectedKey = '';
        attSlotKey = '';
        render(container);
      });
    }
    container.querySelectorAll('[data-ex-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeSubTab = b.getAttribute('data-ex-open');
        viewMode = 'section';
        seatSelectedKey = '';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    const backExBtn = document.getElementById('btn-ex-back-hub');
    if (backExBtn) {
      backExBtn.addEventListener('click', function () {
        viewMode = 'hub';
        seatSelectedKey = '';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    const exSecSel = document.getElementById('ex-sec-switch');
    if (exSecSel) {
      exSecSel.addEventListener('change', function () {
        activeSubTab = exSecSel.value;
        viewMode = 'section';
        seatSelectedKey = '';
        render(container);
      });
    }

    /* --- TAB 1: TIMETABLE --- */
    const ttForm = document.getElementById('form-ex-tt');
    if (ttForm) {
      const clsSel = document.getElementById('ex-tt-cls');
      const subSel = document.getElementById('ex-tt-sub');
      const shSel  = document.getElementById('ex-tt-shift');
      const maxInp = document.getElementById('ex-tt-max');

      const syncAutoMax = function () {
        const cls = (st.classes || []).find(function (c) { return c.id === clsSel.value; });
        const sub = (st.subjects || []).find(function (s) { return s.id === subSel.value; });
        if (!cls || !sub) return;
        const m = (st.class_subject_map || []).find(function (x) { return x.class_id === cls.id && x.subject_id === sub.id; });
        if (global.SS_MOD_STAFF && global.SS_MOD_STAFF.resolveExamRule) {
          const rule = global.SS_MOD_STAFF.resolveExamRule(cls, sub, m, activeExamType);
          maxInp.value = rule.written_max || 50;
        }
      };
      clsSel.addEventListener('change', syncAutoMax);
      subSel.addEventListener('change', syncAutoMax);
      syncAutoMax();

      shSel.addEventListener('change', function () {
        const sh = calc.SHIFTS.find(function (x) { return x.key === shSel.value; });
        if (sh) {
          document.getElementById('ex-tt-start').value = sh.defStart;
          document.getElementById('ex-tt-end').value = sh.defEnd;
        }
      });

      ttForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!clsSel.value || !subSel.value) {
          global.SS_UI.showToast(isGu ? 'પહેલા સ્ટાફ અને વિષયમાં ધોરણ અને વિષય ઉમેરો.' : 'Add Classes & Subjects first.', 'error');
          return;
        }
        const dateVal = document.getElementById('ex-tt-date').value;
        if (!dateVal) return;

        plan.timetable_rows.push({
          id: global.SS_STORE.genUuid(),
          date: dateVal,
          shift: shSel.value,
          start_time: document.getElementById('ex-tt-start').value || '08:00',
          end_time: document.getElementById('ex-tt-end').value || '10:00',
          class_id: clsSel.value,
          subject_id: subSel.value,
          max_marks: Math.max(1, Number(maxInp.value || 50))
        });
        savePlan(plan);
        global.SS_UI.showToast(isGu ? 'પરીક્ષા પેપર ઉમેરાયું!' : 'Exam paper scheduled!', 'success');
        render(container);
      });

      const autoFillBtn = document.getElementById('btn-ex-autofill-tt');
      if (autoFillBtn) {
        autoFillBtn.addEventListener('click', function () {
          const cid = clsSel.value;
          const startDate = document.getElementById('ex-tt-date').value || new Date().toISOString().slice(0, 10);
          const rows = calc.buildAutoTimetableForClass(st, activeExamType, cid, startDate, shSel.value, document.getElementById('ex-tt-start').value, document.getElementById('ex-tt-end').value);
          if (!rows.length) {
            global.SS_UI.showToast(isGu ? 'આ ધોરણમાં કોઈ વિષય મેપ કરેલ નથી (સ્ટાફ અને વિષયમાં મેપ કરો).' : 'No subjects mapped for this class yet.', 'error');
            return;
          }
          // Replace existing rows for this class cleanly
          plan.timetable_rows = plan.timetable_rows.filter(function (r) { return r.class_id !== cid; }).concat(rows);
          savePlan(plan);
          global.SS_UI.showToast(isGu ? rows.length + ' વિષયો રવિવાર છોડીને ગોઠવાયા!' : 'Scheduled ' + rows.length + ' papers (Sundays skipped)!', 'success');
          render(container);
        });
      }

      container.querySelectorAll('[data-ex-del-tt]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-ex-del-tt');
          plan.timetable_rows = plan.timetable_rows.filter(function (r) { return r.id !== id; });
          savePlan(plan);
          render(container);
        });
      });

      const clrTt = document.getElementById('btn-ex-clear-tt');
      if (clrTt) {
        clrTt.addEventListener('click', function () {
          global.SS_UI.openConfirm(isGu ? 'પરીક્ષા સમયપત્રક ખાલી કરવું છે?' : 'Clear Exam Timetable?', isGu ? 'આ પરીક્ષાની તમામ પેપર તારીખો દૂર થશે.' : 'Remove all scheduled papers for this exam?', function () {
            plan.timetable_rows = [];
            savePlan(plan);
            render(container);
          });
        });
      }

      const saveNotesBtn = document.getElementById('btn-ex-save-notes');
      if (saveNotesBtn) {
        saveNotesBtn.addEventListener('click', function () {
          plan.hall_ticket_notes = document.getElementById('ex-ht-notes').value.trim();
          savePlan(plan);
          global.SS_UI.showToast(isGu ? 'પ્રવેશપત્ર સૂચના સેવ થઈ!' : 'Hall ticket instructions saved!', 'success');
        });
      }
    }

    /* --- TAB 2: ROOMS & VISUAL BENCH SEATING --- */
    const roomForm = document.getElementById('form-ex-room');
    if (roomForm) {
      roomForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const rNo = document.getElementById('ex-rm-no').value.trim();
        if (!rNo) return;
        const rows = Math.max(1, Math.min(15, Number(document.getElementById('ex-rm-rows').value || 5)));
        const cols = Math.max(1, Math.min(5, Number(document.getElementById('ex-rm-cols').value || 2)));
        const cap  = Math.max(1, Math.min(3, Number(document.getElementById('ex-rm-cap').value || 2)));
        const newRoom = {
          id: global.SS_STORE.genUuid(),
          room_no: rNo,
          room_name: document.getElementById('ex-rm-name').value.trim(),
          rows: rows, cols: cols, capacity_per_bench: cap, total_benches: rows * cols
        };
        plan.rooms_config.push(newRoom);
        seatRoomViewId = newRoom.id;
        savePlan(plan);
        global.SS_UI.showToast(isGu ? 'રૂમ ' + rNo + ' ઉમેરાયો!' : 'Room ' + rNo + ' added!', 'success');
        render(container);
      });

      container.querySelectorAll('[data-ex-view-room]').forEach(function (b) {
        b.addEventListener('click', function () {
          seatRoomViewId = b.getAttribute('data-ex-view-room');
          render(container);
        });
      });

      container.querySelectorAll('[data-ex-del-room]').forEach(function (b) {
        b.addEventListener('click', function () {
          const rid = b.getAttribute('data-ex-del-room');
          plan.rooms_config = plan.rooms_config.filter(function (r) { return r.id !== rid; });
          plan.seating_map = plan.seating_map.filter(function (s) { return s.room_id !== rid; });
          savePlan(plan);
          render(container);
        });
      });

      container.querySelectorAll('.ex-seat-cls-chk').forEach(function (chk) {
        chk.addEventListener('change', function () {
          seatSelectedClassIds = Array.from(container.querySelectorAll('.ex-seat-cls-chk:checked')).map(function (x) { return x.value; });
          render(container);
        });
      });

      const modeSel = document.getElementById('ex-seat-mode');
      const prefInp = document.getElementById('ex-seat-prefix');
      const stNoInp = document.getElementById('ex-seat-start');
      if (modeSel) modeSel.addEventListener('change', function () { seatGenMode = modeSel.value; });
      if (prefInp) prefInp.addEventListener('input', function () { seatPrefixVal = prefInp.value; });
      if (stNoInp) stNoInp.addEventListener('input', function () { seatStartNoVal = stNoInp.value; });

      const genSeatBtn = document.getElementById('btn-ex-gen-seating');
      if (genSeatBtn) {
        genSeatBtn.addEventListener('click', function () {
          const res = calc.generateVisualSeating(st, plan.rooms_config, seatSelectedClassIds, {
            mode: modeSel.value,
            seatPrefix: prefInp.value,
            startSeatNo: stNoInp.value
          });
          if (!res.ok) {
            global.SS_UI.showToast(res.error, 'error');
            return;
          }
          plan.seating_map = res.seatingMap;
          seatSelectedKey = '';
          savePlan(plan);
          global.SS_UI.showToast(
            res.unseatedCount > 0
              ? (isGu ? res.seatedCount + ' વિદ્યાર્થીઓ ગોઠવાયા, પણ ' + res.unseatedCount + ' માટે વધુ રૂમ જરૂરી છે!' : res.seatedCount + ' seated; add rooms for ' + res.unseatedCount + ' remaining!')
              : (isGu ? 'તમામ ' + res.seatedCount + ' વિદ્યાર્થીઓની બેઠક વ્યવસ્થા તૈયાર!' : 'Seated all ' + res.seatedCount + ' students!'),
            res.unseatedCount > 0 ? 'info' : 'success'
          );
          render(container);
        });
      }

      const clrSeatBtn = document.getElementById('btn-ex-clear-seating');
      if (clrSeatBtn) {
        clrSeatBtn.addEventListener('click', function () {
          plan.seating_map = [];
          seatSelectedKey = '';
          savePlan(plan);
          render(container);
        });
      }

      // Click-to-Swap Visual Bench Seats
      container.querySelectorAll('[data-seat-cell]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const key = btn.getAttribute('data-seat-cell');
          if (!seatSelectedKey) {
            seatSelectedKey = key;
            render(container);
            return;
          }
          if (seatSelectedKey === key) {
            seatSelectedKey = '';
            render(container);
            return;
          }
          // Perform swap between seatSelectedKey and key
          const p1 = seatSelectedKey.split('|'), p2 = key.split('|');
          const findIdx = function (p) {
            return plan.seating_map.findIndex(function (x) {
              return x.room_id === p[0] && String(x.row_idx) === p[1] && String(x.col_idx) === p[2] && String(x.seat_pos) === p[3];
            });
          };
          const i1 = findIdx(p1), i2 = findIdx(p2);
          const rm1 = plan.rooms_config.find(function (r) { return r.id === p1[0]; });
          const rm2 = plan.rooms_config.find(function (r) { return r.id === p2[0]; });
          const bNo1 = rm1 ? ((Number(p1[2]) - 1) * Number(rm1.rows) + Number(p1[1])) : 1;
          const bNo2 = rm2 ? ((Number(p2[2]) - 1) * Number(rm2.rows) + Number(p2[1])) : 1;

          if (i1 >= 0 && i2 >= 0) {
            const s1 = plan.seating_map[i1], s2 = plan.seating_map[i2];
            const tmp = { student_id: s1.student_id, class_id: s1.class_id, seat_no: s1.seat_no };
            s1.student_id = s2.student_id; s1.class_id = s2.class_id; s1.seat_no = s2.seat_no;
            s2.student_id = tmp.student_id; s2.class_id = tmp.class_id; s2.seat_no = tmp.seat_no;
          } else if (i1 >= 0 && i2 < 0) {
            Object.assign(plan.seating_map[i1], { room_id: p2[0], row_idx: Number(p2[1]), col_idx: Number(p2[2]), seat_pos: Number(p2[3]), bench_no: bNo2 });
          } else if (i2 >= 0 && i1 < 0) {
            Object.assign(plan.seating_map[i2], { room_id: p1[0], row_idx: Number(p1[1]), col_idx: Number(p1[2]), seat_pos: Number(p1[3]), bench_no: bNo1 });
          }

          seatSelectedKey = '';
          savePlan(plan);
          global.SS_UI.showToast(isGu ? 'બેઠક અદલાબદલી થઈ!' : 'Seats swapped!', 'success');
          render(container);
        });
      });
    }

    /* --- TAB 3: SMART INVIGILATION --- */
    const autoInvigBtn = document.getElementById('btn-ex-autogen-invig');
    if (autoInvigBtn) {
      autoInvigBtn.addEventListener('click', function () {
        const res = calc.autoGenerateInvigilation(st, plan);
        if (!res.ok) {
          global.SS_UI.showToast(res.error, 'error');
          return;
        }
        plan.invigilation_duties = res.duties;
        savePlan(plan);
        global.SS_UI.showToast(
          res.fallbackCount > 0
            ? (isGu ? 'ફરજ ફાળવાઈ (ઓછા સ્ટાફને કારણે ' + res.fallbackCount + ' રૂમમાં વિષય શિક્ષક મૂકવા પડ્યા).' : 'Assigned (' + res.fallbackCount + ' fallback due to small staff).')
            : (isGu ? '0 વિષય ક્લેશ સાથે સ્માર્ટ નિરીક્ષણ ફરજ તૈયાર!' : 'Smart invigilation roster generated with 0 conflicts!'),
          'success'
        );
        render(container);
      });
    }

    container.querySelectorAll('.ex-invig-sel').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const dt = sel.getAttribute('data-date'), sh = sel.getAttribute('data-shift'), rid = sel.getAttribute('data-room');
        const idx = plan.invigilation_duties.findIndex(function (d) { return d.date === dt && (d.shift || 'morning') === sh && d.room_id === rid; });
        if (idx >= 0) plan.invigilation_duties[idx].teacher_id = sel.value || '';
        else plan.invigilation_duties.push({ id: global.SS_STORE.genUuid(), date: dt, shift: sh, room_id: rid, teacher_id: sel.value || '', role: 'invigilator', note: '' });
        savePlan(plan);
        render(container);
      });
    });

    /* --- TAB 4: PAPER CHECKING --- */
    const genChkBtn = document.getElementById('btn-ex-gen-checking');
    if (genChkBtn) {
      genChkBtn.addEventListener('click', function () {
        const days = Number(document.getElementById('ex-chk-days').value || 3);
        const res = calc.generatePaperCheckingSchedule(st, plan, days);
        if (!res.ok) {
          global.SS_UI.showToast(res.error, 'error');
          return;
        }
        plan.paper_checking = res.schedule;
        savePlan(plan);
        global.SS_UI.showToast(isGu ? 'રવિવાર બાદ કરીને ચકાસણી સમયપત્રક તૈયાર!' : 'Paper checking schedule generated (Sundays skipped)!', 'success');
        render(container);
      });
    }

    container.querySelectorAll('.ex-chk-eval').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const pc = plan.paper_checking.find(function (x) { return x.id === sel.getAttribute('data-pc-id'); });
        if (pc) { pc.evaluator_id = sel.value || ''; savePlan(plan); }
      });
    });

    container.querySelectorAll('.ex-chk-due').forEach(function (inp) {
      inp.addEventListener('change', function () {
        const pc = plan.paper_checking.find(function (x) { return x.id === inp.getAttribute('data-pc-id'); });
        if (pc) { pc.due_date = inp.value; savePlan(plan); }
      });
    });

    container.querySelectorAll('.ex-chk-status').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const pc = plan.paper_checking.find(function (x) { return x.id === sel.getAttribute('data-pc-id'); });
        if (pc) { pc.status = sel.value; savePlan(plan); render(container); }
      });
    });

    /* --- TAB 5: ATTENDANCE & BUNDLES --- */
    const attSlotSel = document.getElementById('ex-att-slot');
    const attRoomSel = document.getElementById('ex-att-room');
    if (attSlotSel) attSlotSel.addEventListener('change', function () { attSlotKey = attSlotSel.value; render(container); });
    if (attRoomSel) attRoomSel.addEventListener('change', function () { attRoomId = attRoomSel.value; render(container); });

    container.querySelectorAll('[data-att-key]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const k = btn.getAttribute('data-att-key');
        plan.exam_attendance[k] = plan.exam_attendance[k] === 'AB' ? 'P' : 'AB';
        savePlan(plan);
        render(container);
      });
    });

    const markAllPBtn = document.getElementById('btn-ex-mark-all-p');
    if (markAllPBtn) {
      markAllPBtn.addEventListener('click', function () {
        container.querySelectorAll('[data-att-key]').forEach(function (btn) {
          plan.exam_attendance[btn.getAttribute('data-att-key')] = 'P';
        });
        savePlan(plan);
        global.SS_UI.showToast(isGu ? 'આ રૂમના બધા વિદ્યાર્થીઓ હાજર (P) નોંધાયા.' : 'Marked all students Present.', 'info');
        render(container);
      });
    }

    const ctrlPdfBtn = document.getElementById('btn-ex-control-pdf');
    if (ctrlPdfBtn) {
      ctrlPdfBtn.addEventListener('click', async function () {
        if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
          global.SS_UI.showToast(isGu ? 'PDF એન્જિન લોડ થયું નથી.' : 'PDF engine unavailable.', 'error');
          return;
        }
        const { esc, pickBi } = global.SS_I18N;
        const grCalc = getGrCalc();
        const slots = calc.getUniqueExamSlots(plan.timetable_rows);
        const curSlot = slots.find(function (s) { return s.key === attSlotKey; }) || slots[0];
        if (!curSlot) return;

        const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
        const subMap = {}; (st.subjects || []).forEach(function (s) { subMap[s.id] = s; });
        const clsMap = {}; (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });

        let grandTot = 0, grandPres = 0, grandAbs = 0;
        const roomRows = (plan.rooms_config || []).map(function (rm, idx) {
          const sum = calc.getRoomAttendanceSummary(st, plan, curSlot.date, curSlot.shift, rm.id);
          grandTot += sum.total; grandPres += sum.present; grandAbs += sum.absent;
          const duty = (plan.invigilation_duties || []).find(function (d) {
            return d.date === curSlot.date && (d.shift || 'morning') === curSlot.shift && d.room_id === rm.id;
          });
          const invig = duty && staffMap[duty.teacher_id] ? pickBi(staffMap[duty.teacher_id].name_en, staffMap[duty.teacher_id].name_gu) : '—';
          const seatedClassIds = Array.from(new Set(sum.rows.map(function (r) { return r.seat.class_id; })));
          const papers = (plan.timetable_rows || []).filter(function (tr) {
            return tr.date === curSlot.date && (tr.shift || 'morning') === curSlot.shift && seatedClassIds.includes(tr.class_id);
          }).map(function (tr) {
            const c = clsMap[tr.class_id], s = subMap[tr.subject_id];
            return calc.classShort(c) + ': ' + (s ? pickBi(s.name_en, s.name_gu) : '');
          }).join(', ') || '—';

          return '<tr>' +
            '<td><div class="pdf-cell">' + (idx + 1) + '</div></td>' +
            '<td><div class="pdf-cell"><strong>' + esc((isGu ? 'રૂમ ' : 'Room ') + rm.room_no) + '</strong></div></td>' +
            '<td><div class="pdf-cell pdf-cell-left" style="font-size:8.8px;">' + esc(papers) + '</div></td>' +
            '<td><div class="pdf-cell pdf-cell-left" style="font-size:9px;">' + esc(invig) + '</div></td>' +
            '<td><div class="pdf-cell"><strong>' + sum.total + '</strong></div></td>' +
            '<td><div class="pdf-cell" style="color:#15803D;font-weight:700;">' + sum.present + '</div></td>' +
            '<td><div class="pdf-cell" style="color:#B91C1C;font-weight:700;">' + sum.absent + '</div></td>' +
            '<td><div class="pdf-cell pdf-cell-left" style="font-size:8.5px;">' + esc(sum.absentSeatNos.join(', ') || '—') + '</div></td>' +
            '<td><div class="pdf-cell"></div></td>' +
          '</tr>';
        }).join('');

        const school = st.school || {};
        const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
        const title = isGu ? 'દૈનિક પરીક્ષા કંટ્રોલ શીટ અને બંડલ રજીસ્ટર (Exam-Day Control Sheet)' : 'DAILY EXAM-DAY CONTROL SHEET & BUNDLE SUMMARY';
        const pageHtml = '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div style="text-align:center;border-bottom:2px solid #1E3A5F;padding-bottom:6px;margin-bottom:10px;">' +
            '<div style="font-size:15px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
            '<div style="font-size:9.5px;color:#334155;">' + (isGu ? 'તારીખ: ' : 'Date: ') + esc(grCalc.formatDisplayDate(curSlot.date)) + ' (' + esc(calc.getDayName(curSlot.date, isGu)) + ') &bull; ' + (isGu ? 'સમય: ' : 'Time: ') + esc(curSlot.start_time + ' - ' + curSlot.end_time) + '</div>' +
            '<div style="margin-top:4px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(title) + '</div>' +
          '</div>' +
          '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
            '<th style="width:4%;"><div class="pdf-cell">#</div></th>' +
            '<th style="width:10%;"><div class="pdf-cell">' + (isGu ? 'રૂમ' : 'Room') + '</div></th>' +
            '<th style="width:22%;"><div class="pdf-cell pdf-cell-left">' + (isGu ? 'ધોરણ / વિષય' : 'Class / Subject') + '</div></th>' +
            '<th style="width:17%;"><div class="pdf-cell pdf-cell-left">' + (isGu ? 'નિરીક્ષક શિક્ષક' : 'Invigilator') + '</div></th>' +
            '<th style="width:7%;"><div class="pdf-cell">' + (isGu ? 'કુલ' : 'Total') + '</div></th>' +
            '<th style="width:8%;"><div class="pdf-cell">' + (isGu ? 'હાજર' : 'Present') + '</div></th>' +
            '<th style="width:7%;"><div class="pdf-cell">' + (isGu ? 'ગેર.' : 'AB') + '</div></th>' +
            '<th style="width:15%;"><div class="pdf-cell pdf-cell-left">' + (isGu ? 'ગેરહાજર બેઠક નં.' : 'Absent Seat Nos') + '</div></th>' +
            '<th style="width:10%;"><div class="pdf-cell">' + (isGu ? 'બંડલ સહી' : 'Bundle Sign') + '</div></th>' +
          '</tr></thead><tbody>' + roomRows +
            '<tr style="background:#EEF4FA;font-weight:700;">' +
              '<td colspan="4"><div class="pdf-cell pdf-cell-left">' + (isGu ? 'કુલ સરવાળો (GRAND TOTAL)' : 'GRAND TOTAL') + '</div></td>' +
              '<td><div class="pdf-cell">' + grandTot + '</div></td>' +
              '<td><div class="pdf-cell" style="color:#15803D;">' + grandPres + '</div></td>' +
              '<td><div class="pdf-cell" style="color:#B91C1C;">' + grandAbs + '</div></td>' +
              '<td colspan="2"><div class="pdf-cell"></div></td>' +
            '</tr>' +
          '</tbody></table>' +
          '<div style="display:flex;justify-content:space-between;margin-top:26px;">' +
            '<div style="text-align:center;min-width:170px;border-top:1px solid #334155;padding-top:4px;font-size:10px;font-weight:700;color:#1E3A5F;">' + (isGu ? 'પરીક્ષા નિયામક સહી' : 'Exam Coordinator') + '</div>' +
            '<div style="text-align:center;min-width:170px;border-top:1px solid #334155;padding-top:4px;font-size:10px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી સહી') : (school.principal_desig_en || 'Principal Signature')) + '</div>' +
          '</div>' +
        '</div></div>';

        await global.SS_PDF.renderPagesToPdf([{ label: title, html: pageHtml }], global.SS_PDF.cleanFilename('Exam_Control_Sheet_' + curSlot.date) + '.pdf', { orientation: 'landscape' });
      });
    }
  }

  global.SS_MOD_EXAM = { render };
})(window);
