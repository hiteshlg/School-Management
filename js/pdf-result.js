/* ==========================================================================
   RESULT MODULE A4 PDF BUILDERS (SILENT ENGINE FOR PHASE 6 REPORTS HUB)
   1. Individual & Bulk Student Marksheets (A4 Portrait, Bilingual, Logo & Signs)
   2. Class Consolidated Result Ledger (પરિણામપત્રક, A4 Landscape)
   3. Subject-Wise Section Diagnostic & Remedial Report (A4 Portrait)
   4. Cross-Exam Comparison Report — Term 1 vs Term 2 vs Annual (A4 Portrait)
   5. Official Category-Wise Result — જાતિવાર પરિણામ (A4 Landscape)
   Strictly NO UI footer credits inside any PDF.
   ========================================================================== */
(function (global) {
  'use strict';

  function cell(inner, alignCls, extraStyle) {
    return '<div class="pdf-cell ' + (alignCls || '') + '" style="' + (extraStyle || '') + '">' + inner + '</div>';
  }

  function examTitle(school, examType, lang) {
    const et = (school && school.exam_titles && school.exam_titles[examType]) || {};
    if (lang === 'gu') return et.gu || (examType === 'term1' ? 'પ્રથમ સત્રાંત પરીક્ષા' : examType === 'term2' ? 'દ્વિતીય સત્રાંત પરીક્ષા' : 'વાર્ષિક પરિણામ પત્રક');
    return et.en || (examType === 'term1' ? 'FIRST TERM EXAMINATION' : examType === 'term2' ? 'SECOND TERM EXAMINATION' : 'ANNUAL EXAMINATION');
  }

  function schoolHeader(school, lang, docBadge, logoUrl, compact) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const name = pickBi(school.school_name_en, school.school_name_gu, 'School Name');
    const sub = pickBi(school.subtitle_en, school.subtitle_gu, '');
    const addr = pickBi(school.address_en, school.address_gu, '');
    return '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:' + (compact ? '6px' : '10px') + ';margin-bottom:' + (compact ? '6px' : '10px') + ';">' +
      (logoUrl ? '<img src="' + logoUrl + '" style="width:' + (compact ? '46px' : '58px') + ';height:' + (compact ? '46px' : '58px') + ';object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
      '<div style="flex:1;text-align:center;">' +
        '<div style="font-size:' + (compact ? '14.5px' : '17.5px') + ';font-weight:700;color:#1E3A5F;line-height:1.22;">' + esc(name) + '</div>' +
        (sub ? '<div style="font-size:10px;font-weight:600;color:#0F766E;margin-top:1px;">' + esc(sub) + '</div>' : '') +
        (addr ? '<div style="font-size:9.5px;color:#475569;margin-top:1px;">' + esc(addr) + '</div>' : '') +
        '<div style="font-size:9px;font-weight:600;color:#334155;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') + (school.gseb_index_no ? (' &bull; GSEB Index: ' + esc(school.gseb_index_no)) : '') + ' &bull; ' + (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'Academic Year: ') + esc(school.academic_year || '2026-27') + '</div>' +
        '<div style="margin-top:5px;display:inline-flex;padding:3px 16px;border-radius:999px;background:#1E3A5F;color:#FFF;font-size:10.5px;font-weight:700;">' + esc(docBadge) + '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- 1. INDIVIDUAL STUDENT MARKSHEET (A4 PORTRAIT) ---------- */
  function buildStudentMarksheetPage(st, classRes, row, examType, lang, assets) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_RES_CALC;
    const grCalc = global.SS_GR_CALC;
    const exCalc = global.SS_EXAM_CALC;
    const isGu = lang === 'gu';
    const isAnnual = examType === 'annual';
    const school = st.school || {};
    const stu = row.student;
    const cls = classRes.cls;
    const a = assets || {};

    const showPartBMarks = Boolean(school.show_part_b_marks);
    const meta = row.meta || {};
    const issueIso = meta.issue_date || school.default_issue_date || new Date().toISOString().slice(0, 10);
    const attTxt = (meta.present_days != null && meta.working_days != null)
      ? (meta.present_days + ' / ' + meta.working_days + (meta.working_days > 0 ? (' (' + Math.round((meta.present_days / meta.working_days) * 100) + '%)') : ''))
      : '—';

    const statusText = row.overallStatus === 'pass' ? (isGu ? 'ઉત્તીર્ણ (PASS)' : 'PASS')
      : row.overallStatus === 'fail' ? (isGu ? 'અનુત્તીર્ણ (NEEDS IMPROVEMENT)' : 'NEEDS IMPROVEMENT')
      : row.overallStatus === 'absent' ? (isGu ? 'ગેરહાજર (ABSENT)' : 'ABSENT')
      : (isGu ? 'અધૂરું' : 'PENDING');
    const statusColor = row.overallStatus === 'pass' ? '#15803D' : '#BE123C';

    const vacNote = isGu ? (school.vacation_note_gu || school.vacation_note_en || '') : (school.vacation_note_en || school.vacation_note_gu || '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const ctObj = cls && (st.staff || []).find(function (t) { return t.id === cls.class_teacher_id; });

    // Part A table rows
    const partARows = classRes.partASubjects.map(function (spec, idx) {
      const ev = row.subResults[spec.subject.id];
      const subName = pickBi(spec.subject.name_en, spec.subject.name_gu);
      const isFail = ev && ev.status === 'entered' && !ev.passed;
      const isAb = ev && ev.status === 'absent';
      const valColor = (isFail || isAb) ? '#BE123C' : '#0F172A';

      if (isAnnual) {
        return '<tr>' +
          '<td>' + cell(idx + 1, '', 'min-height:26px;font-size:10px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(subName) + '</strong>', 'pdf-cell-left', 'min-height:26px;font-size:10.5px;') + '</td>' +
          '<td>' + cell(spec.writtenMax, '', 'min-height:26px;font-size:10px;') + '</td>' +
          '<td>' + cell('<span style="color:' + valColor + ';font-weight:600;">' + (isAb ? 'AB' : calc.fmtNum(ev && ev.writtenObt)) + '</span>', '', 'min-height:26px;font-size:10.5px;') + '</td>' +
          '<td>' + cell(spec.internalMax, '', 'min-height:26px;font-size:10px;') + '</td>' +
          '<td>' + cell(isAb ? '—' : calc.fmtNum(ev && ev.internalObt), '', 'min-height:26px;font-size:10.5px;') + '</td>' +
          '<td>' + cell(spec.totalMax, '', 'min-height:26px;font-size:10px;') + '</td>' +
          '<td>' + cell('<strong style="color:' + valColor + ';">' + (isAb ? 'AB' : calc.fmtNum(ev && ev.totalObt)) + '</strong>', '', 'min-height:26px;font-size:11px;') + '</td>' +
          '<td>' + cell('<strong style="color:' + valColor + ';">' + esc((ev && ev.grade) || '—') + '</strong>', '', 'min-height:26px;font-size:10.5px;') + '</td>' +
        '</tr>';
      }
      return '<tr>' +
        '<td>' + cell(idx + 1, '', 'min-height:28px;font-size:10px;') + '</td>' +
        '<td>' + cell('<strong>' + esc(subName) + '</strong>', 'pdf-cell-left', 'min-height:28px;font-size:10.8px;') + '</td>' +
        '<td>' + cell(spec.totalMax, '', 'min-height:28px;font-size:10.5px;') + '</td>' +
        '<td>' + cell(spec.passMarks, '', 'min-height:28px;font-size:10.5px;') + '</td>' +
        '<td>' + cell('<strong style="color:' + valColor + ';">' + (isAb ? 'AB' : calc.fmtNum(ev && ev.totalObt)) + '</strong>', '', 'min-height:28px;font-size:11px;') + '</td>' +
        '<td>' + cell('<strong style="color:' + valColor + ';">' + esc((ev && ev.grade) || '—') + '</strong>', '', 'min-height:28px;font-size:10.8px;') + '</td>' +
      '</tr>';
    }).join('');

    const partATable = isAnnual
      ? '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
          '<th style="width:6%;">' + cell('#', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:28%;">' + cell(isGu ? 'વિષય (ભાગ-અ)' : 'Subject (Part A)', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:9%;">' + cell(isGu ? 'લે.કુલ' : 'W.Max', '', 'color:#FFF;font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:10%;">' + cell(isGu ? 'લે.મેળ' : 'W.Obt', '', 'color:#FFF;font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:9%;">' + cell(isGu ? 'આં.કુલ' : 'I.Max', '', 'color:#FFF;font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:10%;">' + cell(isGu ? 'આં.મેળ' : 'I.Obt', '', 'color:#FFF;font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:9%;">' + cell(isGu ? 'કુલ' : 'Max', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:10%;">' + cell(isGu ? 'મેળવેલ' : 'Obt', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:9%;">' + cell(isGu ? 'ગ્રેડ' : 'Grade', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + partARows +
        '<tr style="background:#EEF4FA;font-weight:700;"><td colspan="6">' + cell(isGu ? 'કુલ સરવાળો (ભાગ-અ)' : 'GRAND TOTAL (PART A)', 'pdf-cell-right', 'font-size:10.5px;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(row.partAMax, '', 'font-size:11px;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(calc.fmtNum(row.partAObt), '', 'font-size:11.5px;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(esc(row.grade), '', 'font-size:11.5px;color:#0F766E;') + '</td></tr>' +
        '</tbody></table>'
      : '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
          '<th style="width:8%;">' + cell('#', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
          '<th style="width:40%;">' + cell(isGu ? 'વિષય (ભાગ-અ)' : 'Subject (Part A)', 'pdf-cell-left', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
          '<th style="width:13%;">' + cell(isGu ? 'કુલ ગુણ' : 'Max Marks', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
          '<th style="width:13%;">' + cell(isGu ? 'પાસિંગ' : 'Pass', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
          '<th style="width:14%;">' + cell(isGu ? 'મેળવેલ ગુણ' : 'Obtained', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
          '<th style="width:12%;">' + cell(isGu ? 'ગ્રેડ' : 'Grade', '', 'color:#FFF;font-size:10px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + partARows +
        '<tr style="background:#EEF4FA;font-weight:700;"><td colspan="2">' + cell(isGu ? 'કુલ સરવાળો (ભાગ-અ)' : 'GRAND TOTAL (PART A)', 'pdf-cell-right', 'font-size:11px;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(row.partAMax, '', 'font-size:11px;color:#1E3A5F;') + '</td>' +
          '<td>' + cell('—', '', 'font-size:10px;') + '</td>' +
          '<td>' + cell(calc.fmtNum(row.partAObt), '', 'font-size:11.5px;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(esc(row.grade), '', 'font-size:11.5px;color:#0F766E;') + '</td></tr>' +
        '</tbody></table>';

    // Part B table (if configured)
    const partBHtml = classRes.partBSubjects.length
      ? '<div style="margin-top:8px;">' +
          '<div style="font-size:10px;font-weight:700;color:#1E3A5F;margin-bottom:3px;">' + (isGu ? 'ભાગ-બ: સહ-અભ્યાસિક વિષયો (ગ્રેડ આધારિત)' : 'PART B: CO-CURRICULAR SUBJECTS (GRADED)') + '</div>' +
          '<table class="pdf-table"><thead><tr style="background:#F1F5F9;">' +
            '<th style="width:60%;">' + cell(isGu ? 'વિષય' : 'Subject', 'pdf-cell-left', 'min-height:22px;font-size:9.5px;font-weight:700;') + '</th>' +
            (showPartBMarks ? '<th style="width:20%;">' + cell(isGu ? 'ગુણ' : 'Marks', '', 'min-height:22px;font-size:9.5px;font-weight:700;') + '</th>' : '') +
            '<th style="width:' + (showPartBMarks ? '20%' : '40%') + ';">' + cell(isGu ? 'ગ્રેડ' : 'Grade', '', 'min-height:22px;font-size:9.5px;font-weight:700;') + '</th>' +
          '</tr></thead><tbody>' +
          classRes.partBSubjects.map(function (spec) {
            const ev = row.subResults[spec.subject.id];
            return '<tr>' +
              '<td>' + cell(esc(pickBi(spec.subject.name_en, spec.subject.name_gu)), 'pdf-cell-left', 'min-height:23px;font-size:10px;font-weight:600;') + '</td>' +
              (showPartBMarks ? '<td>' + cell(ev && ev.status === 'absent' ? 'AB' : (ev && ev.status === 'entered' ? (calc.fmtNum(ev.totalObt) + ' / ' + spec.totalMax) : '—'), '', 'min-height:23px;font-size:10px;') + '</td>' : '') +
              '<td>' + cell('<strong>' + esc((ev && ev.grade) || '—') + '</strong>', '', 'min-height:23px;font-size:10px;color:#0F766E;') + '</td>' +
            '</tr>';
          }).join('') +
          '</tbody></table>' +
        '</div>'
      : '';

    return '<div class="pdf-page" style="padding:18px 22px;"><div class="pdf-sheet" style="padding:18px 22px;border:2px solid #1E3A5F;">' +
      schoolHeader(school, lang, examTitle(school, examType, lang) + ' — ' + (isGu ? 'ગુણપત્રક (MARKSHEET)' : 'STATEMENT OF MARKS'), a.logoUrl, false) +

      // Student Info Card
      '<div style="display:flex;gap:12px;align-items:center;background:#F8FAFC;border:1.2px solid #CBD5E1;border-radius:9px;padding:9px 12px;margin-bottom:10px;">' +
        '<div style="flex:1;display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;font-size:10.5px;">' +
          '<div style="grid-column:1/-1;font-size:13px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) + '</div>' +
          '<div><strong>' + (isGu ? 'ધોરણ / વર્ગ: ' : 'Class / Div: ') + '</strong>' + esc(exCalc.classLabel(cls, isGu)) + '</div>' +
          '<div><strong>' + (isGu ? 'રોલ નં. / GR નં.: ' : 'Roll / GR No.: ') + '</strong>' + esc((stu.roll_no || '—') + ' / ' + (stu.gr_no || '—')) + '</div>' +
          '<div><strong>' + (isGu ? 'જન્મ તારીખ: ' : 'DOB: ') + '</strong>' + esc(grCalc.formatDisplayDate(stu.dob)) + '</div>' +
          '<div><strong>' + (isGu ? 'હાજરી: ' : 'Attendance: ') + '</strong>' + esc(attTxt) + '</div>' +
        '</div>' +
        (a.photoUrl ? '<img src="' + a.photoUrl + '" style="width:60px;height:72px;object-fit:cover;border-radius:7px;border:1.2px solid #1E3A5F;flex-shrink:0;" />' : '') +
      '</div>' +

      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:10px;">' +
        partATable +
        partBHtml +
        // Result Summary Boxes
        '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:4px;text-align:center;">' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:6px;background:#EEF4FA;"><div style="font-size:9px;color:#475569;font-weight:600;">' + (isGu ? 'ટકાવારી (%)' : 'Percentage') + '</div><div style="font-size:15px;font-weight:700;color:#1E3A5F;">' + (row.pct !== null ? (row.pct.toFixed(2) + '%') : '—') + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:6px;background:#F0FDFA;"><div style="font-size:9px;color:#475569;font-weight:600;">' + (isGu ? 'ગ્રેડ' : 'Grade') + '</div><div style="font-size:15px;font-weight:700;color:#0F766E;">' + esc(row.grade) + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:6px;background:#FFFBEB;"><div style="font-size:9px;color:#475569;font-weight:600;">' + (isGu ? 'વર્ગ ક્રમાંક' : 'Class Rank') + '</div><div style="font-size:15px;font-weight:700;color:#92400E;">' + (row.rank ? ('#' + row.rank) : '—') + '</div></div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:6px;background:#F8FAFC;"><div style="font-size:9px;color:#475569;font-weight:600;">' + (isGu ? 'પરિણામ' : 'Result') + '</div><div style="font-size:11px;font-weight:700;color:' + statusColor + ';margin-top:3px;">' + esc(statusText) + '</div></div>' +
        '</div>' +

        (meta.overall_remark ? '<div style="padding:7px 10px;border:1px solid #CBD5E1;border-radius:7px;background:#F8FAFC;font-size:10px;color:#0F172A;"><strong>' + (isGu ? 'વર્ગ શિક્ષક નોંધ: ' : 'Teacher Remark: ') + '</strong>' + esc(meta.overall_remark) + '</div>' : '') +
        (vacNote ? '<div style="padding:6px 10px;border:1px dashed #0F766E;border-radius:7px;background:#F0FDFA;font-size:9.5px;color:#0B5D57;text-align:center;font-weight:600;">' + esc(vacNote) + '</div>' : '') +
      '</div>' +

      // Issue Date & Signatures
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;align-items:end;padding-top:26px;font-size:10px;text-align:center;color:#1E3A5F;">' +
        '<div style="border-top:1px solid #334155;padding-top:4px;font-weight:700;">' + (isGu ? 'વાલીની સહી' : 'Parent Signature') + '<div style="font-size:8.5px;font-weight:500;color:#64748B;">' + (isGu ? 'તારીખ: ' : 'Date: ') + esc(grCalc.formatDisplayDate(issueIso)) + '</div></div>' +
        '<div>' + (a.ctSignUrl ? '<img src="' + a.ctSignUrl + '" style="max-height:32px;max-width:120px;object-fit:contain;margin-bottom:2px;" />' : '') +
          '<div style="border-top:1px solid #334155;padding-top:4px;font-weight:700;">' + (isGu ? 'વર્ગ શિક્ષકની સહી' : 'Class Teacher Sign') + (ctObj ? '<div style="font-size:8.5px;font-weight:500;color:#64748B;">' + esc(pickBi(ctObj.name_en, ctObj.name_gu)) + '</div>' : '') + '</div></div>' +
        '<div>' + (a.princSignUrl ? '<img src="' + a.princSignUrl + '" style="max-height:32px;max-width:120px;object-fit:contain;margin-bottom:2px;" />' : '') +
          '<div style="border-top:1px solid #334155;padding-top:4px;font-weight:700;">' + esc(pDesig) + '</div></div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- 2. CONSOLIDATED CLASS RESULT LEDGER (A4 LANDSCAPE) ---------- */
  function buildClassResultLedgerPages(st, classId, examType, lang, logoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_RES_CALC;
    const exCalc = global.SS_EXAM_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const res = calc.computeClassResult(st, classId, examType);
    const PER_PAGE = 14;
    const totalP = Math.max(1, Math.ceil(res.rows.length / PER_PAGE));
    const pages = [];

    for (let p = 0; p < totalP; p++) {
      const chunk = res.rows.slice(p * PER_PAGE, (p + 1) * PER_PAGE);
      const badge = examTitle(school, examType, lang) + ' — ' + exCalc.classLabel(res.cls, isGu) + ' (' + (isGu ? 'વર્ગ પરિણામપત્રક' : 'RESULT LEDGER') + ')';

      pages.push({
        label: 'Ledger Page ' + (p + 1) + '/' + totalP,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:14px 18px;">' +
          schoolHeader(school, lang, badge, logoUrl, true) +
          '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
            '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
              '<th style="width:5%;">' + cell('Roll', '', 'color:#FFF;font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:6%;">' + cell('GR', '', 'color:#FFF;font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:19%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'color:#FFF;font-size:9px;font-weight:700;') + '</th>' +
              res.partASubjects.map(function (sp) {
                return '<th>' + cell('<div>' + esc(pickBi(sp.subject.name_en, sp.subject.name_gu).slice(0, 9)) + '</div><div style="font-size:7.5px;color:#CCFBF1;">/' + sp.totalMax + '</div>', '', 'color:#FFF;font-size:8.5px;font-weight:700;') + '</th>';
              }).join('') +
              '<th style="width:7.5%;">' + cell(isGu ? 'કુલ' : 'Total', '', 'color:#FFF;font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:6.5%;">' + cell('%', '', 'color:#FFF;font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:5%;">' + cell(isGu ? 'ગ્રેડ' : 'Gr', '', 'color:#FFF;font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:5.5%;">' + cell(isGu ? 'ક્રમ' : 'Rank', '', 'color:#FFF;font-size:8.8px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' +
            (chunk.map(function (r) {
              return '<tr>' +
                '<td>' + cell(esc(r.student.roll_no || '—'), '', 'min-height:26px;font-size:9px;') + '</td>' +
                '<td>' + cell(esc(r.student.gr_no), '', 'min-height:26px;font-size:9px;') + '</td>' +
                '<td>' + cell('<strong>' + esc(isGu ? (r.student.full_name_gu || r.student.full_name_en) : (r.student.full_name_en || r.student.full_name_gu)) + '</strong>', 'pdf-cell-left', 'min-height:26px;font-size:9.2px;') + '</td>' +
                res.partASubjects.map(function (sp) {
                  const ev = r.subResults[sp.subject.id];
                  const bad = ev && (ev.status === 'absent' || (ev.status === 'entered' && !ev.passed));
                  return '<td>' + cell('<span style="color:' + (bad ? '#BE123C' : '#0F172A') + ';font-weight:' + (bad ? '700' : '500') + ';">' + (ev && ev.status === 'absent' ? 'AB' : calc.fmtNum(ev && ev.totalObt)) + '</span>', '', 'min-height:26px;font-size:9.2px;') + '</td>';
                }).join('') +
                '<td>' + cell('<strong>' + calc.fmtNum(r.partAObt) + '</strong>', '', 'min-height:26px;font-size:9.5px;color:#1E3A5F;') + '</td>' +
                '<td>' + cell(r.pct !== null ? (r.pct.toFixed(1) + '%') : '—', '', 'min-height:26px;font-size:9px;font-weight:600;') + '</td>' +
                '<td>' + cell('<strong>' + esc(r.grade) + '</strong>', '', 'min-height:26px;font-size:9.5px;') + '</td>' +
                '<td>' + cell(r.rank ? ('#' + r.rank) : '—', '', 'min-height:26px;font-size:9.5px;font-weight:700;color:#0F766E;') + '</td>' +
              '</tr>';
            }).join('') || '<tr><td colspan="' + (res.partASubjects.length + 7) + '">' + cell('—') + '</td></tr>') +
            '</tbody></table>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:700;color:#1E3A5F;padding-top:6px;">' +
            '<span>' + (isGu ? 'કુલ: ' : 'Total: ') + res.summary.total + ' &bull; ' + (isGu ? 'પાસ: ' : 'Pass: ') + res.summary.passed + ' (' + res.summary.passPct + '%) &bull; ' + (isGu ? 'સરેરાશ: ' : 'Avg: ') + res.summary.avgPct + '%</span>' +
            '<span>' + (isGu ? 'પાનું ' : 'Page ') + (p + 1) + ' / ' + totalP + '</span>' +
          '</div>' +
        '</div></div>'
      });
    }
    return pages;
  }

  /* ---------- 3. SUBJECT SECTION-WISE DIAGNOSTIC & REMEDIAL PDF (A4 PORTRAIT) ---------- */
  function buildSubjectDiagnosticPages(st, classId, subjectId, examType, lang, logoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_RES_CALC;
    const exCalc = global.SS_EXAM_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const diag = calc.computeSubjectDiagnostics(st, classId, subjectId, examType);
    if (!diag) return [];

    const clsRes = calc.computeClassResult(st, classId, examType);
    const subName = pickBi(diag.spec.subject.name_en, diag.spec.subject.name_gu);
    const badge = examTitle(school, examType, lang) + ' — ' + exCalc.classLabel(diag.cls, isGu) + ' • ' + subName + ' (' + (isGu ? 'વિભાગવાર નિદાન' : 'DIAGNOSTICS') + ')';

    const secBarsHtml = diag.sectionStats.length
      ? '<table class="pdf-table" style="margin-bottom:10px;"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
          '<th style="width:14%;">' + cell(isGu ? 'વિભાગ' : 'Section', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:34%;">' + cell(isGu ? 'કૌશલ્ય ટૅગ' : 'Skill Tag', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:14%;">' + cell(isGu ? 'સરેરાશ / કુલ' : 'Avg / Max', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:14%;">' + cell(isGu ? 'સરેરાશ %' : 'Avg %', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th style="width:24%;">' + cell(isGu ? 'ઉપચાર જરૂરી (<' + diag.remThreshold + '%)' : 'Remedial (<' + diag.remThreshold + '%)', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' +
        diag.sectionStats.map(function (sc) {
          return '<tr>' +
            '<td>' + cell('<strong>Sec ' + sc.key + '</strong>', '', 'min-height:24px;font-size:9.5px;') + '</td>' +
            '<td>' + cell(esc(sc.tag), 'pdf-cell-left', 'min-height:24px;font-size:9.5px;') + '</td>' +
            '<td>' + cell(calc.fmtNum(sc.avg) + ' / ' + sc.max, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
            '<td>' + cell('<strong style="color:' + (sc.avgPct < diag.remThreshold ? '#BE123C' : '#0F766E') + ';">' + sc.avgPct.toFixed(1) + '%</strong>', '', 'min-height:24px;font-size:9.5px;') + '</td>' +
            '<td>' + cell(sc.remedialStudents.length + ' ' + (isGu ? 'વિદ્યાર્થીઓ' : 'students'), '', 'min-height:24px;font-size:9.5px;') + '</td>' +
          '</tr>';
        }).join('') +
        '</tbody></table>'
      : '';

    const remList = diag.tiers.needs_improvement;
    const remHtml = '<div style="margin-top:8px;padding:8px 12px;border:1.2px solid #FECDD3;border-radius:8px;background:#FFF1F2;font-size:9.8px;">' +
      '<strong style="color:#BE123C;">⚠ ' + (isGu ? 'ઉપચાર જરૂરી વિદ્યાર્થીઓ (' : 'Remedial Priority Students (') + remList.length + '): </strong>' +
      esc(remList.map(function (x) { return (isGu ? (x.student.full_name_gu || x.student.full_name_en) : (x.student.full_name_en || x.student.full_name_gu)) + ' (' + x.ev.pct.toFixed(0) + '%)'; }).join(', ') || (isGu ? 'કોઈ નહીં' : 'None')) +
    '</div>';

    const buildStuTableRows = function (list) {
      return list.map(function (r) {
        const ev = r.subResults[subjectId];
        return '<tr>' +
          '<td>' + cell(esc(r.student.roll_no || r.student.gr_no), '', 'min-height:22px;font-size:9px;') + '</td>' +
          '<td>' + cell(esc(isGu ? (r.student.full_name_gu || r.student.full_name_en) : (r.student.full_name_en || r.student.full_name_gu)), 'pdf-cell-left', 'min-height:22px;font-size:9px;') + '</td>' +
          diag.spec.enabledSections.map(function (s) {
            return '<td>' + cell(ev && ev.status === 'absent' ? 'AB' : calc.fmtNum(ev && ev.secValues[s.key]), '', 'min-height:22px;font-size:9px;') + '</td>';
          }).join('') +
          '<td>' + cell('<strong>' + (ev && ev.status === 'absent' ? 'AB' : calc.fmtNum(ev && ev.totalObt)) + '</strong>', '', 'min-height:22px;font-size:9.2px;') + '</td>' +
          '<td>' + cell(ev && ev.pct !== null ? (ev.pct.toFixed(0) + '%') : '—', '', 'min-height:22px;font-size:9px;') + '</td>' +
          '<td>' + cell(esc(ev ? (isGu ? ev.tier.gu : ev.tier.en) : '—'), '', 'min-height:22px;font-size:8.5px;color:' + (ev ? ev.tier.color : '#64748B') + ';font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="' + (diag.spec.enabledSections.length + 5) + '">' + cell('—') + '</td></tr>';
    };

    const tableHead = '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
      '<th style="width:9%;">' + cell('Roll', '', 'min-height:22px;font-size:9px;font-weight:700;') + '</th>' +
      '<th style="width:28%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student', 'pdf-cell-left', 'min-height:22px;font-size:9px;font-weight:700;') + '</th>' +
      diag.spec.enabledSections.map(function (s) { return '<th>' + cell(s.key + '/' + s.max, '', 'min-height:22px;font-size:8.5px;font-weight:700;') + '</th>'; }).join('') +
      '<th style="width:11%;">' + cell(isGu ? 'કુલ' : 'Tot', '', 'min-height:22px;font-size:9px;font-weight:700;') + '</th>' +
      '<th style="width:9%;">' + cell('%', '', 'min-height:22px;font-size:9px;font-weight:700;') + '</th>' +
      '<th style="width:16%;">' + cell(isGu ? 'સ્તર' : 'Tier', '', 'min-height:22px;font-size:9px;font-weight:700;') + '</th>' +
    '</tr></thead><tbody>';

    const chunks = [];
    const FIRST_CHUNK = diag.sectionStats.length ? 15 : 22;
    chunks.push(clsRes.rows.slice(0, FIRST_CHUNK));
    for (let i = FIRST_CHUNK; i < clsRes.rows.length; i += 24) {
      chunks.push(clsRes.rows.slice(i, i + 24));
    }

    return chunks.map(function (chunk, idx) {
      const isFirst = idx === 0;
      const isLast = idx === chunks.length - 1;
      return {
        label: 'Diagnostics ' + subName + ' (' + (idx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:16px 20px;">' +
          schoolHeader(school, lang, badge + (chunks.length > 1 ? (' • ' + (idx + 1) + '/' + chunks.length) : ''), logoUrl, true) +
          '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
            (isFirst ? secBarsHtml : '') +
            tableHead + buildStuTableRows(chunk) + '</tbody></table>' +
            (isLast ? remHtml : '') +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;padding-top:18px;font-size:10px;font-weight:700;color:#1E3A5F;">' +
            '<div style="width:180px;border-top:1px solid #334155;padding-top:4px;text-align:center;">' + (isGu ? 'વિષય શિક્ષક સહી' : 'Subject Teacher') + '</div>' +
            '<div style="width:180px;border-top:1px solid #334155;padding-top:4px;text-align:center;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal')) + '</div>' +
          '</div>' +
        '</div></div>'
      };
    });
  }

  /* ---------- 4. CROSS-EXAM COMPARISON PDF (TERM 1 vs TERM 2 vs ANNUAL) ---------- */
  function buildCrossExamComparisonPages(st, classId, subjectIdFilter, lang, logoUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const calc = global.SS_RES_CALC;
    const exCalc = global.SS_EXAM_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const cmp = calc.computeCrossExamComparison(st, classId, subjectIdFilter);
    const subObj = subjectIdFilter && subjectIdFilter !== 'overall' ? (st.subjects || []).find(function (s) { return s.id === subjectIdFilter; }) : null;
    const scopeTxt = subObj ? pickBi(subObj.name_en, subObj.name_gu) : (isGu ? 'સમગ્ર પરિણામ (ભાગ-અ)' : 'Overall Result (Part A)');

    const PER_PAGE = 22;
    const totalP = Math.max(1, Math.ceil(cmp.rows.length / PER_PAGE));
    const pages = [];

    for (let p = 0; p < totalP; p++) {
      const chunk = cmp.rows.slice(p * PER_PAGE, (p + 1) * PER_PAGE);
      const badge = exCalc.classLabel(cmp.cls, isGu) + ' — ' + (isGu ? 'પરીક્ષા સરખામણી (' : 'EXAM COMPARISON (') + scopeTxt + ')';
      pages.push({
        label: 'Comparison Page ' + (p + 1) + '/' + totalP,
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:16px 20px;">' +
          schoolHeader(school, lang, badge, logoUrl, true) +
          '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
            '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
              '<th style="width:9%;">' + cell('Roll', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:31%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:15%;">' + cell(isGu ? 'પ્રથમ સત્ર' : 'Term 1', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:15%;">' + cell(isGu ? 'દ્વિતીય સત્ર' : 'Term 2', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:15%;">' + cell(isGu ? 'વાર્ષિક' : 'Annual', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
              '<th style="width:15%;">' + cell(isGu ? 'ફેરફાર (%)' : 'Change', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' +
            chunk.map(function (r) {
              const fmtCell = function (ex) {
                return ex.pct !== null ? ('<strong>' + ex.pct.toFixed(1) + '%</strong> <span style="font-size:8px;color:#64748B;">(' + calc.fmtNum(ex.obt) + '/' + ex.max + ')</span>') : '—';
              };
              const dColor = r.trend === 'up' ? '#15803D' : r.trend === 'down' ? '#BE123C' : '#475569';
              const dTxt = r.delta !== null ? ((r.delta > 0 ? '+' : '') + r.delta.toFixed(1) + '%') : '—';
              return '<tr>' +
                '<td>' + cell(esc(r.student.roll_no || r.student.gr_no), '', 'min-height:24px;font-size:9.5px;') + '</td>' +
                '<td>' + cell(esc(isGu ? (r.student.full_name_gu || r.student.full_name_en) : (r.student.full_name_en || r.student.full_name_gu)), 'pdf-cell-left', 'min-height:24px;font-size:9.5px;') + '</td>' +
                '<td>' + cell(fmtCell(r.term1), '', 'min-height:24px;font-size:9.2px;') + '</td>' +
                '<td>' + cell(fmtCell(r.term2), '', 'min-height:24px;font-size:9.2px;') + '</td>' +
                '<td>' + cell(fmtCell(r.annual), '', 'min-height:24px;font-size:9.2px;') + '</td>' +
                '<td>' + cell('<strong style="color:' + dColor + ';">' + dTxt + '</strong>', '', 'min-height:24px;font-size:9.5px;') + '</td>' +
              '</tr>';
            }).join('') +
            '</tbody></table>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:9.5px;font-weight:700;color:#1E3A5F;padding-top:8px;">' +
            '<span>' + (isGu ? 'વર્ગ સરેરાશ — પ્રથમ: ' : 'Class Avg — T1: ') + (cmp.avgs.term1 !== null ? cmp.avgs.term1 + '%' : '—') + ' | T2: ' + (cmp.avgs.term2 !== null ? cmp.avgs.term2 + '%' : '—') + ' | Ann: ' + (cmp.avgs.annual !== null ? cmp.avgs.annual + '%' : '—') + '</span>' +
            '<span>' + (isGu ? 'પાનું ' : 'Page ') + (p + 1) + ' / ' + totalP + '</span>' +
          '</div>' +
        '</div></div>'
      });
    }
    return pages;
  }

  /* ---------- 5. OFFICIAL CATEGORY-WISE RESULT (જાતિવાર પરિણામ, A4 LANDSCAPE) ---------- */
  function buildCategoryWiseResultPage(st, examType, scopeClassId, lang, logoUrl) {
    const { esc } = global.SS_I18N;
    const calc = global.SS_RES_CALC;
    const exCalc = global.SS_EXAM_CALC;
    const isGu = lang === 'gu';
    const school = st.school || {};
    const data = calc.computeCategoryWiseResult(st, examType, scopeClassId);
    const cls = scopeClassId && scopeClassId !== 'all' ? (st.classes || []).find(function (c) { return c.id === scopeClassId; }) : null;
    const scopeLbl = cls ? exCalc.classLabel(cls, isGu) : (isGu ? 'સમગ્ર શાળા (તમામ ધોરણો)' : 'Whole School (All Classes)');
    const badge = examTitle(school, examType, lang) + ' — ' + (isGu ? 'જાતિવાર પરિણામ પત્રક (' : 'CATEGORY-WISE RESULT (') + scopeLbl + ')';

    const rowHtml = function (catLbl, gLbl, b, bg) {
      return '<tr style="background:' + (bg || '#FFFFFF') + ';">' +
        '<td>' + cell('<strong>' + esc(catLbl) + '</strong>', '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell(esc(gLbl), '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell(b.enrolled, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell(b.appeared, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell('<strong style="color:#15803D;">' + b.passed + '</strong>', '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell('<strong style="color:#BE123C;">' + b.failed + '</strong>', '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell(b.absent, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell('<strong>' + b.passPct.toFixed(1) + '%</strong>', '', 'min-height:24px;font-size:9.5px;color:#1E3A5F;') + '</td>' +
        '<td>' + cell(b.grades.A, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell(b.grades.B, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell(b.grades.C, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell(b.grades.D, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
        '<td>' + cell(b.grades.E, '', 'min-height:24px;font-size:9.5px;') + '</td>' +
      '</tr>';
    };

    let bodyRows = '';
    data.cats.forEach(function (c) {
      bodyRows += rowHtml(c, isGu ? 'કુમાર' : 'Boys', data.matrix[c].Boy);
      bodyRows += rowHtml(c, isGu ? 'કન્યા' : 'Girls', data.matrix[c].Girl);
      bodyRows += rowHtml(c, isGu ? 'કુલ' : 'Total', data.matrix[c].Total, '#F8FAFC');
    });
    bodyRows += rowHtml(isGu ? 'કુલ સરવાળો' : 'GRAND TOTAL', isGu ? 'કુમાર' : 'Boys', data.grand.Boy, '#EEF4FA');
    bodyRows += rowHtml(isGu ? 'કુલ સરવાળો' : 'GRAND TOTAL', isGu ? 'કન્યા' : 'Girls', data.grand.Girl, '#EEF4FA');
    bodyRows += rowHtml(isGu ? 'કુલ સરવાળો' : 'GRAND TOTAL', isGu ? 'કુલ' : 'Total', data.grand.Total, '#DCFCE7');

    return '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:14px 18px;">' +
      schoolHeader(school, lang, badge, logoUrl, true) +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;">' +
        '<table class="pdf-table"><thead><tr style="background:#1E3A5F;color:#FFF;">' +
          '<th>' + cell(isGu ? 'કેટેગરી' : 'Category', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'જાતિ' : 'Gender', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'નોંધાયેલ' : 'Enrolled', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'ઉપસ્થિત' : 'Appeared', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'પાસ' : 'Pass', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'નાપાસ' : 'Fail', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'ગેરહાજર' : 'AB', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell(isGu ? 'પરિણામ %' : 'Pass %', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell('A', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell('B', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell('C', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell('D', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
          '<th>' + cell('E', '', 'color:#FFF;font-size:9.5px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + bodyRows + '</tbody></table>' +
      '</div>' +
      '<div style="display:flex;justify-content:flex-end;padding-top:16px;"><div style="width:200px;border-top:1px solid #1E3A5F;padding-top:4px;text-align:center;font-size:10.5px;font-weight:700;color:#1E3A5F;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal')) + '</div></div>' +
    '</div></div>';
  }

  global.SS_PDF_RESULT = {
    buildStudentMarksheetPage,
    buildClassResultLedgerPages,
    buildSubjectDiagnosticPages,
    buildCrossExamComparisonPages,
    buildCategoryWiseResultPage
  };
})(window);
