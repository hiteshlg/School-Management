/* ==========================================================================
   EXAM PLANNING A4 PDF BUILDERS (SILENT ENGINE FOR PHASE 6 REPORTS HUB)
   1. Exam Timetable (A4 Portrait)
   2. Visual Room Seating Chart (A4 Landscape)
   3. Desk Stickers 12-Up Sheet (A4 Portrait)
   4. Hall Tickets 2-Per-A4 Sheet (A4 Portrait)
   5. Smart Invigilation Duty Roster (A4 Portrait)
   6. Paper Checking Schedule (A4 Portrait)
   7. Room Attendance & Paper Bundle Cover Sheet (A4 Portrait)
   Strictly NO UI footer credits inside any PDF.
   ========================================================================== */
(function (global) {
  'use strict';

  function cell(inner, alignCls, extraStyle) {
    return '<div class="pdf-cell ' + (alignCls || '') + '" style="' + (extraStyle || '') + '">' + inner + '</div>';
  }

  function examTitle(school, examType, lang) {
    const et = (school && school.exam_titles && school.exam_titles[examType]) || {};
    if (lang === 'gu') return et.gu || (examType === 'term1' ? 'પ્રથમ સત્રાંત પરીક્ષા' : examType === 'term2' ? 'દ્વિતીય સત્રાંત પરીક્ષા' : 'વાર્ષિક પરીક્ષા');
    return et.en || (examType === 'term1' ? 'FIRST TERM EXAMINATION' : examType === 'term2' ? 'SECOND TERM EXAMINATION' : 'ANNUAL EXAMINATION');
  }

  function headerBar(school, lang, docBadge, logoUrl, compact) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const name = pickBi(school.school_name_en, school.school_name_gu, 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    return '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:' + (compact ? '6px' : '9px') + ';margin-bottom:' + (compact ? '6px' : '10px') + ';">' +
      (logoUrl ? '<img src="' + logoUrl + '" style="width:' + (compact ? '42px' : '52px') + ';height:' + (compact ? '42px' : '52px') + ';object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
      '<div style="flex:1;text-align:center;">' +
        '<div style="font-size:' + (compact ? '14px' : '16.5px') + ';font-weight:700;color:#1E3A5F;">' + esc(name) + '</div>' +
        (addr ? '<div style="font-size:9.5px;color:#475569;">' + esc(addr) + '</div>' : '') +
        '<div style="font-size:9px;font-weight:600;color:#334155;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') + ' &bull; ' + (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'Academic Year: ') + esc(school.academic_year || '2026-27') + '</div>' +
        '<div style="margin-top:4px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFF;font-size:10px;font-weight:700;">' + esc(docBadge) + '</div>' +
      '</div>' +
    '</div>';
  }

  function signFooter(school, lang, leftLabel) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    return '<div style="display:flex;justify-content:space-between;padding-top:24px;font-size:10.5px;font-weight:700;color:#1E3A5F;">' +
      '<div style="width:200px;border-top:1px solid #334155;padding-top:5px;text-align:center;">' + esc(leftLabel || (isGu ? 'પરીક્ષા કન્વીનરની સહી' : 'Exam Convener Signature')) + '</div>' +
      '<div style="width:200px;border-top:1px solid #334155;padding-top:5px;text-align:center;">' + esc(pDesig) + '</div>' +
    '</div>';
  }

  /* ---------- 1. EXAM TIMETABLE PDF (A4 PORTRAIT) ---------- */
  function buildExamTimetablePage(st, plan, lang, logoUrl, filterClassId) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_EXAM_CALC;
    const grCalc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const clsMap = {}, subMap = {};
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });
    (st.subjects || []).forEach(function (s) { subMap[s.id] = s; });

    const rows = (plan.timetable_rows || []).filter(function (r) {
      return !filterClassId || filterClassId === 'all' || r.class_id === filterClassId;
    }).sort(function (a, b) {
      if (a.date !== b.date) return String(a.date).localeCompare(String(b.date));
      return String(a.start_time || '').localeCompare(String(b.start_time || ''));
    });

    const badge = examTitle(school, plan.exam_type, lang) + ' — ' + (isGu ? 'પરીક્ષા સમયપત્રક' : 'EXAM TIME TABLE');
    return '<div class="pdf-page"><div class="pdf-sheet">' +
      headerBar(school, lang, badge, logoUrl, false) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;">' +
        '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
          '<th style="width:16%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:14%;">' + cell(isGu ? 'વાર' : 'Day', '', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:18%;">' + cell(isGu ? 'સમય' : 'Time', '', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:16%;">' + cell(isGu ? 'ધોરણ' : 'Class', '', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:24%;">' + cell(isGu ? 'વિષય' : 'Subject', 'pdf-cell-left', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:12%;">' + cell(isGu ? 'કુલ ગુણ' : 'Marks', '', 'color:#FFF;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' +
        (rows.length ? rows.map(function (r) {
          const c = clsMap[r.class_id];
          const s = subMap[r.subject_id];
          return '<tr>' +
            '<td>' + cell(esc(grCalc.formatDisplayDate(r.date))) + '</td>' +
            '<td>' + cell(esc(calc.getDayName(r.date, isGu))) + '</td>' +
            '<td>' + cell(esc((r.start_time || '') + ' - ' + (r.end_time || ''))) + '</td>' +
            '<td>' + cell('<strong>' + esc(calc.classLabel(c, isGu)) + '</strong>') + '</td>' +
            '<td>' + cell('<strong>' + esc(s ? pickBi(s.name_en, s.name_gu) : '—') + '</strong>', 'pdf-cell-left') + '</td>' +
            '<td>' + cell(esc(r.max_marks || '—')) + '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="6">' + cell('—') + '</td></tr>') +
        '</tbody></table>' +
        (plan.hall_ticket_notes ? '<div style="padding:8px 12px;border:1px solid #CBD5E1;border-radius:8px;background:#F8FAFC;font-size:10px;color:#334155;"><strong>' + (isGu ? 'સૂચનાઓ: ' : 'Instructions: ') + '</strong>' + esc(plan.hall_ticket_notes) + '</div>' : '') +
      '</div>' +
      signFooter(school, lang) +
    '</div></div>';
  }

  /* ---------- 2. VISUAL ROOM SEATING CHARTS (A4 LANDSCAPE, 1 ROOM / PAGE) ---------- */
  function buildSeatingChartPages(st, plan, lang, logoUrl) {
    const { esc } = global.SS_I18N;
    const calc = global.SS_EXAM_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const stuMap = {}, clsMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });

    return (plan.rooms_config || []).map(function (room) {
      const rows = Math.max(1, Number(room.rows || 5));
      const cols = Math.max(1, Number(room.cols || 2));
      const cap = Math.max(1, Math.min(3, Number(room.capacity_per_bench || 2)));
      const roomSeats = (plan.seating_map || []).filter(function (x) { return x.room_id === room.id; });
      const seatLookup = {};
      roomSeats.forEach(function (x) { seatLookup[x.row_idx + '|' + x.col_idx + '|' + x.seat_pos] = x; });

      let gridHtml = '<div style="display:grid;grid-template-columns:repeat(' + cols + ',1fr);gap:10px;width:100%;">';
      for (let c = 1; c <= cols; c++) {
        gridHtml += '<div style="display:flex;flex-direction:column;gap:7px;">';
        for (let r = 1; r <= rows; r++) {
          const bNo = (c - 1) * rows + r;
          gridHtml += '<div style="border:1.3px solid #1E3A5F;border-radius:7px;overflow:hidden;background:#FFFFFF;">' +
            '<div style="background:#EEF4FA;color:#1E3A5F;font-size:8.5px;font-weight:700;padding:2px 6px;text-align:center;border-bottom:1px solid #CBD5E1;">' + (isGu ? 'બેન્ચ ' : 'Bench ') + bNo + '</div>' +
            '<div style="display:grid;grid-template-columns:repeat(' + cap + ',1fr);gap:4px;padding:4px;">';
          for (let pos = 1; pos <= cap; pos++) {
            const seat = seatLookup[r + '|' + c + '|' + pos];
            const stu = seat && stuMap[seat.student_id];
            const cls = seat && clsMap[seat.class_id];
            const colObj = seat ? calc.getClassColor(seat.class_id, st.classes || []) : { bg: '#F8FAFC', border: '#E2E8F0', text: '#94A3B8' };
            gridHtml += '<div style="background:' + colObj.bg + ';border:1px solid ' + colObj.border + ';border-radius:5px;padding:3px 4px;text-align:center;min-height:40px;display:flex;flex-direction:column;justify-content:center;">' +
              (stu
                ? '<div style="font-size:9.5px;font-weight:700;color:' + colObj.text + ';">' + esc(seat.seat_no) + ' <span style="font-size:8px;">(' + esc(calc.classShort(cls)) + ')</span></div>' +
                  '<div style="font-size:8px;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) + '</div>'
                : '<div style="font-size:8px;color:#94A3B8;">—</div>') +
            '</div>';
          }
          gridHtml += '</div></div>';
        }
        gridHtml += '</div>';
      }
      gridHtml += '</div>';

      const badge = examTitle(school, plan.exam_type, lang) + ' — ' + (isGu ? 'રૂમ નં. ' : 'Room ') + room.room_no + (room.room_name ? (' (' + room.room_name + ')') : '') + ' • ' + (isGu ? 'કુલ વિદ્યાર્થીઓ: ' : 'Total: ') + roomSeats.length;
      return {
        label: 'Seating Room ' + room.room_no,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:14px 18px;">' +
          headerBar(school, lang, badge, logoUrl, true) +
          '<div style="background:#1E3A5F;color:#FFF;text-align:center;font-size:9.5px;font-weight:700;padding:3px;border-radius:6px;margin-bottom:6px;">' + (isGu ? '▲ બ્લેકબોર્ડ / નિરીક્ષક ટેબલ ▲' : '▲ BLACKBOARD / INVIGILATOR DESK ▲') + '</div>' +
          '<div style="flex:1;display:flex;align-items:center;justify-content:center;">' + gridHtml + '</div>' +
          signFooter(school, lang) +
        '</div></div>'
      };
    });
  }

  /* ---------- 3. CUT-READY DESK STICKERS (12 PER A4 PORTRAIT) ---------- */
  function buildDeskStickersPages(st, plan, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_EXAM_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const stuMap = {}, clsMap = {}, roomMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });
    (plan.rooms_config || []).forEach(function (r) { roomMap[r.id] = r; });

    const seats = (plan.seating_map || []).filter(function (x) { return stuMap[x.student_id]; });
    const PER_PAGE = 12;
    const pages = [];
    for (let i = 0; i < seats.length; i += PER_PAGE) {
      const chunk = seats.slice(i, i + PER_PAGE);
      pages.push({
        label: 'Desk Stickers Page ' + (Math.floor(i / PER_PAGE) + 1),
        html: '<div class="pdf-page" style="padding:20px;"><div style="width:100%;height:100%;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(4,1fr);gap:10px;">' +
          chunk.map(function (seat) {
            const stu = stuMap[seat.student_id];
            const cls = clsMap[seat.class_id];
            const rm = roomMap[seat.room_id];
            return '<div style="border:1.6px dashed #1E3A5F;border-radius:10px;padding:10px;display:flex;flex-direction:column;justify-content:space-between;text-align:center;background:#FFF;">' +
              '<div style="font-size:8.5px;font-weight:700;color:#0F766E;border-bottom:1px solid #DCE4EE;padding-bottom:3px;">' + esc(pickBi(school.school_name_en, school.school_name_gu, '')) + '</div>' +
              '<div>' +
                '<div style="font-size:22px;font-weight:700;color:#1E3A5F;line-height:1.15;">' + esc(seat.seat_no) + '</div>' +
                '<div style="font-size:10px;font-weight:700;color:#0F172A;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) + '</div>' +
                '<div style="font-size:9px;color:#475569;margin-top:2px;">' + esc(calc.classLabel(cls, isGu)) + ' &bull; GR: ' + esc(stu.gr_no) + '</div>' +
              '</div>' +
              '<div style="background:#EEF4FA;border-radius:6px;padding:3px 6px;font-size:9px;font-weight:700;color:#1E3A5F;">' +
                (isGu ? 'રૂમ ' : 'Room ') + esc(rm ? rm.room_no : '—') + ' &bull; ' + (isGu ? 'બેન્ચ ' : 'Bench ') + seat.bench_no +
              '</div>' +
            '</div>';
          }).join('') +
        '</div></div>'
      });
    }
    return pages;
  }

  /* ---------- 4. HALL TICKETS (2 PER A4 PORTRAIT PAGE) ---------- */
  function buildHallTicketsPages(st, plan, photoMap, lang, logoUrl, filterClassId) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_EXAM_CALC;
    const grCalc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const stuMap = {}, clsMap = {}, subMap = {}, roomMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });
    (st.subjects || []).forEach(function (s) { subMap[s.id] = s; });
    (plan.rooms_config || []).forEach(function (r) { roomMap[r.id] = r; });

    const seats = (plan.seating_map || []).filter(function (x) {
      return stuMap[x.student_id] && (!filterClassId || filterClassId === 'all' || x.class_id === filterClassId);
    });

    const pages = [];
    for (let i = 0; i < seats.length; i += 2) {
      const pair = seats.slice(i, i + 2);
      pages.push({
        label: 'Hall Tickets ' + (i + 1) + '-' + (i + pair.length),
        html: '<div class="pdf-page" style="padding:18px 22px;"><div style="width:100%;height:100%;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">' +
          pair.map(function (seat) {
            const stu = stuMap[seat.student_id];
            const cls = clsMap[seat.class_id];
            const rm = roomMap[seat.room_id];
            const papers = (plan.timetable_rows || []).filter(function (p) { return p.class_id === seat.class_id; })
              .sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
            const photo = (photoMap && photoMap[stu.id]) || '';

            return '<div style="flex:1;border:1.8px solid #1E3A5F;border-radius:10px;padding:12px 16px;display:flex;flex-direction:column;justify-content:space-between;background:#FFF;">' +
              headerBar(school, lang, examTitle(school, plan.exam_type, lang) + ' — ' + (isGu ? 'પ્રવેશપત્ર (HALL TICKET)' : 'HALL TICKET'), logoUrl, true) +
              '<div style="display:flex;gap:12px;align-items:center;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;padding:7px 10px;margin-bottom:6px;">' +
                '<div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;font-size:10px;">' +
                  '<div style="grid-column:1/-1;font-size:12px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) + '</div>' +
                  '<div><strong>' + (isGu ? 'બેઠક નં.: ' : 'Seat No.: ') + '</strong><span style="font-size:11.5px;font-weight:700;color:#0F766E;">' + esc(seat.seat_no) + '</span></div>' +
                  '<div><strong>GR No.:</strong> ' + esc(stu.gr_no) + '</div>' +
                  '<div><strong>' + (isGu ? 'ધોરણ: ' : 'Class: ') + '</strong>' + esc(calc.classLabel(cls, isGu)) + '</div>' +
                  '<div><strong>' + (isGu ? 'રૂમ / બેન્ચ: ' : 'Room / Bench: ') + '</strong>' + esc(rm ? rm.room_no : '—') + ' / #' + seat.bench_no + '</div>' +
                '</div>' +
                '<div style="width:54px;height:66px;border:1px solid #94A3B8;border-radius:6px;overflow:hidden;background:#EEF4FA;display:flex;align-items:center;justify-content:center;font-size:9px;color:#64748B;flex-shrink:0;">' +
                  (photo ? '<img src="' + photo + '" style="width:100%;height:100%;object-fit:cover;" />' : 'Photo') +
                '</div>' +
              '</div>' +
              '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
                '<th style="width:20%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'min-height:20px;font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:24%;">' + cell(isGu ? 'સમય' : 'Time', '', 'min-height:20px;font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:36%;">' + cell(isGu ? 'વિષય' : 'Subject', 'pdf-cell-left', 'min-height:20px;font-size:9px;font-weight:700;') + '</th>' +
                '<th style="width:20%;">' + cell(isGu ? 'નિરીક્ષક સહી' : 'Invig. Sign', '', 'min-height:20px;font-size:9px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' +
              (papers.slice(0, 7).map(function (p) {
                const sub = subMap[p.subject_id];
                return '<tr><td>' + cell(esc(grCalc.formatDisplayDate(p.date)), '', 'min-height:20px;font-size:9px;') + '</td>' +
                  '<td>' + cell(esc((p.start_time || '') + '-' + (p.end_time || '')), '', 'min-height:20px;font-size:8.8px;') + '</td>' +
                  '<td>' + cell('<strong>' + esc(sub ? pickBi(sub.name_en, sub.name_gu) : '—') + '</strong>', 'pdf-cell-left', 'min-height:20px;font-size:9px;') + '</td>' +
                  '<td>' + cell('&nbsp;', '', 'min-height:20px;') + '</td></tr>';
              }).join('') || '<tr><td colspan="4">' + cell('—', '', 'min-height:20px;') + '</td></tr>') +
              '</tbody></table>' +
              '<div style="display:flex;justify-content:space-between;padding-top:16px;font-size:9.5px;font-weight:700;color:#1E3A5F;">' +
                '<div style="width:160px;border-top:1px dashed #64748B;padding-top:3px;text-align:center;">' + (isGu ? 'વિદ્યાર્થીની સહી' : 'Student Signature') + '</div>' +
                '<div style="width:160px;border-top:1px dashed #64748B;padding-top:3px;text-align:center;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal')) + '</div>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div></div>'
      });
    }
    return pages;
  }

  /* ---------- 5. INVIGILATION DUTY ROSTER (A4 PORTRAIT) ---------- */
  function buildInvigilationDutyPage(st, plan, lang, logoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_EXAM_CALC;
    const grCalc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const staffMap = {};
    (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });

    const slots = calc.getUniqueExamSlots(plan.timetable_rows);
    const rooms = plan.rooms_config || [];
    const dutyLookup = {};
    (plan.invigilation_duties || []).forEach(function (d) {
      dutyLookup[d.date + '|' + (d.shift || 'morning') + '|' + d.room_id] = d;
    });

    const badge = examTitle(school, plan.exam_type, lang) + ' — ' + (isGu ? 'નિરીક્ષણ ફરજ પત્રક' : 'INVIGILATION DUTY ROSTER');
    return '<div class="pdf-page"><div class="pdf-sheet">' +
      headerBar(school, lang, badge, logoUrl, false) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
        '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
          '<th style="width:22%;">' + cell(isGu ? 'તારીખ / સત્ર' : 'Date / Shift', '', 'color:#FFF;font-weight:700;') + '</th>' +
          rooms.map(function (r) {
            return '<th>' + cell((isGu ? 'રૂમ ' : 'Room ') + esc(r.room_no), '', 'color:#FFF;font-weight:700;') + '</th>';
          }).join('') +
        '</tr></thead><tbody>' +
        (slots.length && rooms.length ? slots.map(function (sl) {
          return '<tr><td>' + cell('<strong>' + esc(grCalc.formatDisplayDate(sl.date)) + '</strong><div style="font-size:9px;color:#475569;">' + esc(sl.start_time + '-' + sl.end_time) + '</div>') + '</td>' +
            rooms.map(function (r) {
              const d = dutyLookup[sl.date + '|' + sl.shift + '|' + r.id];
              const tr = d && staffMap[d.teacher_id];
              return '<td>' + cell(esc(tr ? pickBi(tr.name_en, tr.name_gu) : '—')) + '</td>';
            }).join('') + '</tr>';
        }).join('') : '<tr><td colspan="' + (rooms.length + 1) + '">' + cell('—') + '</td></tr>') +
        '</tbody></table>' +
      '</div>' +
      signFooter(school, lang) +
    '</div></div>';
  }

  /* ---------- 6. PAPER CHECKING SCHEDULE (A4 PORTRAIT) ---------- */
  function buildPaperCheckingPage(st, plan, lang, logoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_EXAM_CALC;
    const grCalc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const clsMap = {}, subMap = {}, staffMap = {};
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });
    (st.subjects || []).forEach(function (s) { subMap[s.id] = s; });
    (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });

    const badge = examTitle(school, plan.exam_type, lang) + ' — ' + (isGu ? 'ઉત્તરવહી ચકાસણી સમયપત્રક' : 'PAPER CHECKING SCHEDULE');
    return '<div class="pdf-page"><div class="pdf-sheet">' +
      headerBar(school, lang, badge, logoUrl, false) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
        '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
          '<th style="width:15%;">' + cell(isGu ? 'ધોરણ' : 'Class', '', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:21%;">' + cell(isGu ? 'વિષય' : 'Subject', 'pdf-cell-left', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:22%;">' + cell(isGu ? 'તપાસનાર શિક્ષક' : 'Evaluator', 'pdf-cell-left', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:10%;">' + cell(isGu ? 'બંડલ' : 'Papers', '', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:16%;">' + cell(isGu ? 'પરીક્ષા તારીખ' : 'Exam Date', '', 'color:#FFF;font-weight:700;') + '</th>' +
          '<th style="width:16%;">' + cell(isGu ? 'જમા તારીખ' : 'Due Date', '', 'color:#FFF;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' +
        ((plan.paper_checking || []).map(function (pc) {
          const c = clsMap[pc.class_id], s = subMap[pc.subject_id], tr = staffMap[pc.evaluator_id];
          return '<tr>' +
            '<td>' + cell('<strong>' + esc(calc.classLabel(c, isGu)) + '</strong>') + '</td>' +
            '<td>' + cell(esc(s ? pickBi(s.name_en, s.name_gu) : '—'), 'pdf-cell-left') + '</td>' +
            '<td>' + cell(esc(tr ? pickBi(tr.name_en, tr.name_gu) : '—'), 'pdf-cell-left') + '</td>' +
            '<td>' + cell(pc.bundle_count || 0) + '</td>' +
            '<td>' + cell(esc(grCalc.formatDisplayDate(pc.exam_date))) + '</td>' +
            '<td>' + cell('<strong>' + esc(grCalc.formatDisplayDate(pc.due_date)) + '</strong>') + '</td>' +
          '</tr>';
        }).join('') || '<tr><td colspan="6">' + cell('—') + '</td></tr>') +
        '</tbody></table>' +
      '</div>' +
      signFooter(school, lang) +
    '</div></div>';
  }

  /* ---------- 7. ROOM ATTENDANCE & PAPER BUNDLE COVER SHEET (A4 PORTRAIT) ---------- */
  function buildRoomAttendanceBundlePages(st, plan, date, shift, lang, logoUrl) {
    const { esc } = global.SS_I18N;
    const calc = global.SS_EXAM_CALC;
    const grCalc = global.SS_GR_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const clsMap = {};
    (st.classes || []).forEach(function (c) { clsMap[c.id] = c; });

    return (plan.rooms_config || []).map(function (room) {
      const sum = calc.getRoomAttendanceSummary(st, plan, date, shift, room.id);
      const badge = examTitle(school, plan.exam_type, lang) + ' — ' + (isGu ? 'રૂમ હાજરી અને બંડલ પત્રક (રૂમ ' : 'ATTENDANCE & BUNDLE SHEET (Room ') + room.room_no + ')';

      return {
        label: 'Attendance Room ' + room.room_no,
        html: '<div class="pdf-page"><div class="pdf-sheet">' +
          headerBar(school, lang, badge, logoUrl, true) +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:8px;font-size:10px;text-align:center;">' +
            '<div style="border:1px solid #CBD5E1;border-radius:7px;padding:5px;background:#F8FAFC;"><strong>' + (isGu ? 'તારીખ' : 'Date') + '</strong><div>' + esc(grCalc.formatDisplayDate(date)) + '</div></div>' +
            '<div style="border:1px solid #CBD5E1;border-radius:7px;padding:5px;background:#EEF4FA;"><strong>' + (isGu ? 'નોંધાયેલ' : 'Total') + '</strong><div style="font-size:13px;font-weight:700;color:#1E3A5F;">' + sum.total + '</div></div>' +
            '<div style="border:1px solid #BBF7D0;border-radius:7px;padding:5px;background:#F0FDF4;"><strong>' + (isGu ? 'હાજર (P)' : 'Present') + '</strong><div style="font-size:13px;font-weight:700;color:#15803D;">' + sum.present + '</div></div>' +
            '<div style="border:1px solid #FECDD3;border-radius:7px;padding:5px;background:#FFF1F2;"><strong>' + (isGu ? 'ગેરહાજર (AB)' : 'Absent') + '</strong><div style="font-size:13px;font-weight:700;color:#BE123C;">' + sum.absent + '</div></div>' +
          '</div>' +
          '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
            '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
              '<th style="width:12%;">' + cell(isGu ? 'બેઠક નં.' : 'Seat No', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:10%;">' + cell('GR', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:14%;">' + cell(isGu ? 'ધોરણ' : 'Class', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:36%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:12%;">' + cell(isGu ? 'હાજરી' : 'Status', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:16%;">' + cell(isGu ? 'વિદ્યાર્થી સહી' : 'Sign', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' +
            (sum.rows.map(function (r) {
              const cls = clsMap[r.seat.class_id];
              return '<tr>' +
                '<td>' + cell('<strong>' + esc(r.seat.seat_no) + '</strong>', '', 'min-height:22px;font-size:9.5px;') + '</td>' +
                '<td>' + cell(esc(r.student.gr_no), '', 'min-height:22px;font-size:9px;') + '</td>' +
                '<td>' + cell(esc(calc.classShort(cls)), '', 'min-height:22px;font-size:9px;') + '</td>' +
                '<td>' + cell(esc(isGu ? (r.student.full_name_gu || r.student.full_name_en) : (r.student.full_name_en || r.student.full_name_gu)), 'pdf-cell-left', 'min-height:22px;font-size:9.5px;') + '</td>' +
                '<td>' + cell('<strong style="color:' + (r.status === 'AB' ? '#BE123C' : '#15803D') + ';">' + r.status + '</strong>', '', 'min-height:22px;font-size:9.5px;') + '</td>' +
                '<td>' + cell('&nbsp;', '', 'min-height:22px;') + '</td>' +
              '</tr>';
            }).join('') || '<tr><td colspan="6">' + cell('—') + '</td></tr>') +
            '</tbody></table>' +
            '<div style="margin-top:8px;padding:7px 10px;border:1px solid #CBD5E1;border-radius:7px;background:#F8FAFC;font-size:9.5px;"><strong>' + (isGu ? 'ગેરહાજર બેઠક નંબરો: ' : 'Absent Seat Numbers: ') + '</strong>' + esc(sum.absentSeatNos.join(', ') || (isGu ? 'કોઈ નહીં (100% હાજરી)' : 'None (100% Present)')) + '</div>' +
          '</div>' +
          signFooter(school, lang, isGu ? 'ખંડ નિરીક્ષકની સહી' : 'Room Invigilator Signature') +
        '</div></div>'
      };
    });
  }

  global.SS_PDF_EXAM = {
    buildExamTimetablePage,
    buildSeatingChartPages,
    buildDeskStickersPages,
    buildHallTicketsPages,
    buildInvigilationDutyPage,
    buildPaperCheckingPage,
    buildRoomAttendanceBundlePages
  };
})(window);
