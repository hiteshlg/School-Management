/* ==========================================================================
   v2.1 A4 PDF TEMPLATES — DIVYANG (#3), STAFF PROFILE / LEAVE / TRAINING (#4),
   AND DAILY AUTO-PROXY ARRANGEMENT SLIP (#5)
   True flexbox vertical middle alignment (.pdf-cell). ZERO UI footer credits.
   ========================================================================== */
(function (global) {
  'use strict';

  function cell(inner, alignCls, extraStyle) {
    return '<div class="pdf-cell ' + (alignCls || '') + '" style="' + (extraStyle || '') + '">' + inner + '</div>';
  }

  async function loadBranding(school) {
    const logoUrl = (school && school.logo_path && global.SS_PHOTOS)
      ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school && school.principal_sign_path && global.SS_PHOTOS)
      ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    return { logoUrl: logoUrl, signUrl: signUrl };
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const p = String(iso).slice(0, 10).split('-');
    return p.length === 3 ? (p[2] + '-' + p[1] + '-' + p[0]) : String(iso);
  }

  function docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, compact) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const name = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    return '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:' + (compact ? '6px' : '9px') + ';margin-bottom:' + (compact ? '7px' : '10px') + ';">' +
      (logoUrl ? '<img src="' + logoUrl + '" style="width:' + (compact ? '42px' : '52px') + ';height:' + (compact ? '42px' : '52px') + ';object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
      '<div style="flex:1;text-align:center;">' +
        '<div style="font-size:' + (compact ? '14px' : '16.5px') + ';font-weight:700;color:#1E3A5F;line-height:1.22;">' + esc(name) + '</div>' +
        (addr ? '<div style="font-size:9.5px;color:#475569;margin-top:1px;">' + esc(addr) + '</div>' : '') +
        '<div style="font-size:9.2px;font-weight:600;color:#334155;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') +
          (subMeta ? (' &bull; ' + esc(subMeta)) : '') + '</div>' +
        '<div style="margin-top:4px;display:inline-flex;align-items:center;justify-content:center;padding:3px 13px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10.2px;font-weight:700;">' + esc(subtitle) + '</div>' +
      '</div>' +
    '</div>';
  }

  function sigFooterHtml(school, lang, signUrl, leftLabel, pageInfo) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const pName = pickBi(school.principal_name_en, school.principal_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const leftTxt = leftLabel || (isGu ? 'તૈયાર કરનાર સહી' : 'Prepared By');

    return '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;padding-top:8px;border-top:1px dashed #94A3B8;margin-top:6px;">' +
      '<div style="text-align:center;min-width:170px;">' +
        '<div style="height:28px;"></div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.8px;font-weight:700;color:#1E3A5F;">' + esc(leftTxt) + '</div>' +
      '</div>' +
      '<div style="font-size:9px;color:#64748B;font-weight:600;text-align:center;">' + esc(pageInfo || '') + '</div>' +
      '<div style="text-align:center;min-width:170px;">' +
        '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') +
        '</div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.8px;font-weight:700;color:#1E3A5F;">' + esc(pDesig) + (pName ? (' (' + esc(pName) + ')') : '') + '</div>' +
      '</div>' +
    '</div>';
  }

  function paginate(list, perPage) {
    if (!list || !list.length) return [[]];
    const pages = [];
    for (let i = 0; i < list.length; i += perPage) pages.push(list.slice(i, i + perPage));
    return pages;
  }

  /* ---------- 1. DIVYANG (CWSN) STUDENT REGISTER PDF (LANDSCAPE) ---------- */
  async function exportDivyangRegisterPdf(rows, filterLabel, school, lang) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = (isGu ? 'દિવ્યાંગ (CWSN) વિદ્યાર્થી રજીસ્ટર' : 'DIVYANG (CWSN) STUDENT REGISTER') + (filterLabel ? (' — ' + filterLabel) : '');
    const chunks = paginate(rows, 14);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (item, i) {
        const s = item.student;
        const d = item.divyang;
        const nm = isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        const supp = [d.assistive_aids, d.reader_writer_needed ? (isGu ? 'લહિયા/વધુ સમય' : 'Writer/Extra Time') : '', d.escort_allowance ? (isGu ? 'એસ્કોર્ટ ભથ્થું' : 'Escort Allow.') : ''].filter(Boolean).join(' • ');
        return '<tr>' +
          '<td>' + cell(String(idx * 14 + i + 1), '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(s.gr_no), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(nm), 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc((s.standard || '—') + '-' + (s.division || 'A')), '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(d.disability_type || '—'), 'pdf-cell-left', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(String(d.disability_pct || 0) + '%', '', 'font-size:8.8px;font-weight:700;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(esc(d.udid_no || d.cert_no || '—'), '', 'font-size:8.5px;') + '</td>' +
          '<td>' + cell(esc(supp || '—'), 'pdf-cell-left', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell(esc(d.scholarship_status || 'PENDING'), '', 'font-size:8.2px;font-weight:700;') + '</td>' +
          '<td>' + cell(s.status === 'active' ? (isGu ? 'ચાલુ' : 'Active') : (isGu ? 'LC/કમી' : 'Left'), '', 'font-size:8.2px;font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="10">' + cell(isGu ? 'કોઈ દિવ્યાંગ વિદ્યાર્થી નોંધાયેલ નથી.' : 'No Divyang (CWSN) students recorded.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:15px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell('GR', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:18%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'ધો.' : 'Std', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:15%;">' + cell(isGu ? 'દિવ્યાંગતા પ્રકાર' : 'Disability Type', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:6%;">' + cell('%', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell('UDID / Cert No.', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:15%;">' + cell(isGu ? 'સાધન / લહિયા સહાય' : 'Aids & Exam Support', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:8%;">' + cell(isGu ? 'શિષ્યવૃત્તિ' : 'Schol.', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'સ્થિતિ' : 'Status', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'નોડલ શિક્ષક સહી' : 'Nodal Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Divyang_CWSN_Register_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 2. STAFF FULL PROFILE DIRECTORY PDF (LANDSCAPE) ---------- */
  async function exportStaffDirectoryPdf(staffList, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'શાળા સ્ટાફ સંપૂર્ણ પ્રોફાઈલ પત્રક (Staff Service Directory)' : 'SCHOOL STAFF SERVICE DIRECTORY';
    const chunks = paginate(staffList, 14);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (t, i) {
        return '<tr>' +
          '<td>' + cell(String(idx * 14 + i + 1), '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(pickBi(t.name_en, t.name_gu)), 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(pickBi(t.designation_en, t.designation_gu)), 'pdf-cell-left', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(esc(t.qualification || '—'), 'pdf-cell-left', 'font-size:8.5px;') + '</td>' +
          '<td>' + cell(esc(t.subject_specialty || '—'), 'pdf-cell-left', 'font-size:8.5px;') + '</td>' +
          '<td>' + cell(esc(fmtDate(t.joining_date)), '', 'font-size:8.5px;') + '</td>' +
          '<td>' + cell(esc(t.gpf_cpf_no || '—'), '', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell(esc(t.mobile || '—'), '', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(String(t.weekly_period_limit || 36), '', 'font-size:8.6px;font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="9">' + cell(isGu ? 'કોઈ સ્ટાફ ઉમેરેલ નથી.' : 'No staff members.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:15px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:20%;">' + cell(isGu ? 'શિક્ષક / કર્મચારી નામ' : 'Staff Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'હોદ્દો' : 'Designation', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'લાયકાત' : 'Qualification', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell(isGu ? 'મુખ્ય વિષય' : 'Specialty', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'દાખલ તારીખ' : 'Joining Date', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:12%;">' + cell('GPF/CPF/PRAN', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
                '<th style="width:11%;">' + cell(isGu ? 'મોબાઇલ' : 'Mobile', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:6%;">' + cell(isGu ? 'તાસ' : 'P/Wk', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'ક્લાર્ક / સિનિયર શિક્ષક' : 'Clerk / Senior Teacher', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Staff_Service_Directory_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 3. OFFICIAL GUJARAT STAFF LEAVE APPLICATION PDF (PORTRAIT) ---------- */
  async function exportLeaveApplicationPdf(leave, staffObj, inchargeObj, clUsedBefore, school, lang, compOffStats) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const staffSignUrl = (staffObj && staffObj.signature_path && global.SS_PHOTOS)
      ? await global.SS_PHOTOS.getAssetDataUrl(staffObj.signature_path) : '';
    const leaveNames = {
      CL: isGu ? 'પરચૂરણ રજા (Casual Leave — CL)' : 'Casual Leave (CL)',
      CO: isGu ? 'વળતર રજા (Compensatory Off — CO)' : 'Compensatory Off (CO)',
      HPL: isGu ? 'અર્ધ પગારી રજા (Half Pay Leave — HPL)' : 'Half Pay Leave (HPL)',
      ML: isGu ? 'મેડિકલ રજા (Medical Leave — ML)' : 'Medical Leave (ML)',
      EL: isGu ? 'પ્રાપ્ત રજા (Earned Leave — EL)' : 'Earned Leave (EL)',
      OD: isGu ? 'ફરજ પર / તાલીમ રજા (On Duty — OD)' : 'On Duty (OD)',
      RH: isGu ? 'મરજિયાત રજા (Restricted Holiday — RH)' : 'Restricted Holiday (RH)',
      CCL: isGu ? 'બાળ સંભાળ રજા (Child Care Leave)' : 'Child Care Leave (CCL)',
      LWP: isGu ? 'બિનપગારી રજા (Leave Without Pay)' : 'Leave Without Pay (LWP)'
    };
    const stNm = staffObj ? pickBi(staffObj.name_en, staffObj.name_gu) : '—';
    const stDesig = staffObj ? pickBi(staffObj.designation_en, staffObj.designation_gu) : '—';
    const incNm = inchargeObj ? pickBi(inchargeObj.name_en, inchargeObj.name_gu) : '—';
    const clQuota = Number((staffObj && staffObj.cl_quota) || 12);
    const clAfter = leave.leave_type === 'CL' ? (clUsedBefore + Number(leave.days_count || 0)) : clUsedBefore;
    const subtitle = isGu ? 'શિક્ષક / કર્મચારી રજા અરજી ફોર્મ (Leave Application)' : 'STAFF LEAVE APPLICATION FORM';

    const rows = [
      [isGu ? 'અરજદારનું પૂરું નામ' : 'Applicant Name', stNm],
      [isGu ? 'હોદ્દો અને વિષય' : 'Designation & Subject', stDesig + (staffObj && staffObj.subject_specialty ? (' (' + staffObj.subject_specialty + ')') : '')],
      [isGu ? 'રજાનો પ્રકાર' : 'Type of Leave', leaveNames[leave.leave_type] || leave.leave_type],
      [isGu ? 'રજાનો સમયગાળો (તારીખથી – સુધી)' : 'Leave Period (From – To)', fmtDate(leave.from_date) + '  →  ' + fmtDate(leave.to_date) + (leave.is_half_day ? (isGu ? ' (અડધો દિવસ)' : ' (Half Day)') : '')],
      [isGu ? 'કુલ રજાના દિવસો' : 'Total Leave Days', String(leave.days_count) + (isGu ? ' દિવસ' : ' Day(s)')],
      [isGu ? 'રજા લેવાનું કારણ' : 'Reason for Leave', leave.reason || '—'],
      [isGu ? 'રજા દરમિયાન સંપર્ક સરનામું / મોબાઇલ' : 'Address / Mobile during Leave', [leave.leave_address, staffObj && staffObj.mobile].filter(Boolean).join(' • ') || '—'],
      [isGu ? 'વર્ગ / ચાર્જ સંભાળનાર શિક્ષક' : 'Incharge / Class Arrangement', incNm],
      (leave.leave_type === 'CO' && compOffStats
        ? [isGu ? 'વળતર રજા (CO) બેલેન્સ વિગત' : 'Compensatory Off (CO) Balance', (isGu ? 'કુલ જમા: ' : 'Earned: ') + compOffStats.earned + ' | ' + (isGu ? 'અગાઉ ભોગવેલ: ' : 'Used Before: ') + compOffStats.usedBefore + ' | ' + (isGu ? 'આ પછી બાકી: ' : 'Remaining: ') + Math.max(0, Math.round((compOffStats.earned - compOffStats.usedBefore - Number(leave.days_count || 0)) * 10) / 10)]
        : [isGu ? 'ચાલુ વર્ષની CL વિગત' : 'Annual CL Balance Status', (isGu ? 'અગાઉ ભોગવેલ: ' : 'Used Before: ') + clUsedBefore + ' | ' + (isGu ? 'આ રજા સહિત: ' : 'After This: ') + clAfter + ' / ' + clQuota])
    ];

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:24px 28px;border:2px solid #1E3A5F;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, (isGu ? 'અરજી તારીખ: ' : 'Applied: ') + fmtDate(leave.applied_date), logoUrl, false) +
        '<div style="font-size:11.5px;margin-bottom:10px;line-height:1.6;color:#0F172A;">' +
          '<strong>' + (isGu ? 'પ્રતિ,' : 'To,') + '</strong><br/>' +
          esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'The Principal')) + ', ' +
          esc(pickBi(school.school_name_en, school.school_name_gu, '')) + '.<br/>' +
          (isGu ? 'સવિનય જણાવવાનું કે મને નીચે દર્શાવેલ વિગત મુજબ રજા મંજૂર કરવા વિનંતી છે:' : 'Respectfully, I request you to kindly sanction my leave as per the details below:') +
        '</div>' +
        '<table class="pdf-table" style="margin-bottom:14px;"><tbody>' +
          rows.map(function (r, idx) {
            return '<tr>' +
              '<td style="width:7%;background:#F8FAFC;font-weight:700;">' + cell(String(idx + 1), '', 'min-height:30px;font-size:10px;') + '</td>' +
              '<td style="width:38%;background:#F8FAFC;font-weight:700;">' + cell(esc(r[0]), 'pdf-cell-left', 'min-height:30px;font-size:10.2px;') + '</td>' +
              '<td style="width:55%;">' + cell(esc(r[1]), 'pdf-cell-left', 'min-height:30px;font-size:10.5px;font-weight:600;') + '</td>' +
            '</tr>';
          }).join('') +
        '</tbody></table>' +
        '<div style="border:1.2px solid #0F766E;border-radius:10px;padding:12px 16px;background:#F0FDFA;font-size:11px;line-height:1.7;">' +
          '<div style="font-weight:700;color:#0B5D57;margin-bottom:4px;">' + (isGu ? 'કચેરી હુકમ / આચાર્યશ્રીની મંજૂરી નોંધ:' : 'Office Order / Principal Sanction:') + '</div>' +
          '<div>' + (isGu ? 'સ્થિતિ: ' : 'Status: ') + '<strong>' + esc(leave.status === 'APPROVED' ? (isGu ? 'મંજૂર (APPROVED)' : 'APPROVED') : leave.status === 'REJECTED' ? (isGu ? 'નામંજૂર (REJECTED)' : 'REJECTED') : (isGu ? 'વિચારણા હેઠળ (PENDING)' : 'PENDING')) + '</strong>' +
          (leave.remarks ? (' &bull; ' + esc(leave.remarks)) : '') + '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;justify-content:space-between;align-items:flex-end;padding-top:26px;font-size:11px;font-weight:700;color:#1E3A5F;">' +
        '<div style="width:200px;text-align:center;">' +
          (staffSignUrl ? '<img src="' + staffSignUrl + '" style="max-height:34px;max-width:130px;object-fit:contain;margin-bottom:3px;" />' : '<div style="height:30px;"></div>') +
          '<div style="border-top:1px solid #334155;padding-top:4px;">' + (isGu ? 'અરજદારની સહી' : 'Applicant Signature') + '</div>' +
        '</div>' +
        '<div style="width:200px;text-align:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:34px;max-width:130px;object-fit:contain;margin-bottom:3px;" />' : '<div style="height:30px;"></div>') +
          '<div style="border-top:1px solid #334155;padding-top:4px;">' + esc(isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી સહી') : (school.principal_desig_en || 'Principal Signature')) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('Leave_Application_' + stNm + '_' + leave.from_date) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 4. STAFF LEAVE REGISTER PDF (LANDSCAPE) ---------- */
  async function exportLeaveRegisterPdf(leaves, staffMap, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'સ્ટાફ રજા રજીસ્ટર (Staff Leave Register)' : 'STAFF LEAVE REGISTER';
    const chunks = paginate(leaves, 15);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (lv, i) {
        const t = staffMap[lv.staff_id];
        const inc = lv.incharge_staff_id ? staffMap[lv.incharge_staff_id] : null;
        return '<tr>' +
          '<td>' + cell(String(idx * 15 + i + 1), '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(t ? pickBi(t.name_en, t.name_gu) : '—'), 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(lv.leave_type), '', 'font-size:8.8px;font-weight:700;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(esc(fmtDate(lv.from_date) + ' → ' + fmtDate(lv.to_date)), '', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(String(lv.days_count), '', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(lv.reason || '—'), 'pdf-cell-left', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(esc(inc ? pickBi(inc.name_en, inc.name_gu) : '—'), 'pdf-cell-left', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell(esc(lv.status), '', 'font-size:8.4px;font-weight:700;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8">' + cell(isGu ? 'કોઈ રજા અરજી નોંધાયેલ નથી.' : 'No leave records.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:15px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:20%;">' + cell(isGu ? 'શિક્ષક / કર્મચારી' : 'Staff Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'પ્રકાર' : 'Type', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:18%;">' + cell(isGu ? 'તારીખ ગાળો' : 'Period', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:6%;">' + cell(isGu ? 'દિવસ' : 'Days', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:23%;">' + cell(isGu ? 'કારણ' : 'Reason', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'ચાર્જ શિક્ષક' : 'Incharge', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell(isGu ? 'સ્થિતિ' : 'Status', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'ક્લાર્ક / રજીસ્ટર સહી' : 'Clerk Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Staff_Leave_Register_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 5. STAFF TRAINING REGISTER PDF (LANDSCAPE) ---------- */
  async function exportTrainingRegisterPdf(trainings, staffMap, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'શિક્ષક તાલીમ રજીસ્ટર (Staff Training Register)' : 'STAFF TRAINING REGISTER';
    const chunks = paginate(trainings, 15);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (tr, i) {
        const t = staffMap[tr.staff_id];
        return '<tr>' +
          '<td>' + cell(String(idx * 15 + i + 1), '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(t ? pickBi(t.name_en, t.name_gu) : '—'), 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(tr.training_title), 'pdf-cell-left', 'font-size:8.8px;font-weight:600;') + '</td>' +
          '<td>' + cell(esc(tr.organizer || '—'), 'pdf-cell-left', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(esc(fmtDate(tr.from_date) + ' → ' + fmtDate(tr.to_date)), '', 'font-size:8.5px;') + '</td>' +
          '<td>' + cell(String(tr.days_count || 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(tr.mode || 'OFFLINE'), '', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell(esc([tr.venue, tr.cert_no ? ('Cert:' + tr.cert_no) : ''].filter(Boolean).join(' • ') || '—'), 'pdf-cell-left', 'font-size:8.4px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8">' + cell(isGu ? 'કોઈ તાલીમ નોંધાયેલ નથી.' : 'No trainings logged.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:15px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:18%;">' + cell(isGu ? 'શિક્ષકનું નામ' : 'Staff Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:22%;">' + cell(isGu ? 'તાલીમનું નામ / વિષય' : 'Training Topic', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'આયોજક સંસ્થા' : 'Organizer', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:16%;">' + cell(isGu ? 'તારીખ ગાળો' : 'Dates', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:5%;">' + cell(isGu ? 'દિ.' : 'D', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'માધ્યમ' : 'Mode', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:15%;">' + cell(isGu ? 'સ્થળ / પ્રમાણપત્ર નં.' : 'Venue / Cert', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'તાલીમ સંયોજક સહી' : 'Coordinator Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Staff_Training_Register_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 6. DAILY AUTO-PROXY ARRANGEMENT SLIP PDF (PORTRAIT) ---------- */
  async function exportDailyProxySlipPdf(proxyRec, st, ttRecord, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const ctx = global.SS_TIMETABLE.buildContext(st);
    const isSat = proxyRec.day_key === 'Saturday';
    const tl = global.SS_TIMETABLE.computeTimeline(ttRecord && ttRecord.timing_config, isSat ? 'saturday' : 'monFri');
    const dayObj = global.SS_TIMETABLE.DAYS_CONFIG.find(function (d) { return d.key === proxyRec.day_key; });
    const dayLbl = dayObj ? (isGu ? dayObj.gu : dayObj.en) : (proxyRec.day_key || '');

    const absentNames = (proxyRec.absent_staff_ids || []).map(function (tid) {
      const t = ctx.staffById[tid];
      return t ? pickBi(t.name_en, t.name_gu) : '—';
    }).join(', ');

    const subtitle = isGu ? 'દૈનિક પ્રોક્સી / અવેજી તાસ વ્યવસ્થા પત્રક (Proxy Slip)' : 'DAILY PROXY TIMETABLE ARRANGEMENT SLIP';
    const subMeta = (isGu ? 'તારીખ: ' : 'Date: ') + fmtDate(proxyRec.proxy_date) + ' (' + dayLbl + ')';

    const arrs = (proxyRec.arrangements || []).slice().sort(function (a, b) {
      return a.period_idx !== b.period_idx ? a.period_idx - b.period_idx : String(a.class_id).localeCompare(String(b.class_id));
    });

    const rows = arrs.length ? arrs.map(function (ar, i) {
      const cls = ctx.clsById[ar.class_id];
      const sub = ctx.subById[ar.subject_id];
      const absT = ctx.staffById[ar.absent_teacher_id];
      const prxT = ctx.staffById[ar.proxy_teacher_id];
      const pt = tl.periods[ar.period_idx];
      const clsLbl = cls && global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(cls, isGu) : '—';

      return '<tr>' +
        '<td>' + cell(String(i + 1), '', 'font-size:9.2px;') + '</td>' +
        '<td>' + cell('<strong>' + esc(ar.period_label || ('P' + (ar.period_idx + 1))) + '</strong><div style="font-size:8px;color:#64748B;">' + esc(pt ? pt.range : '') + '</div>', '', 'font-size:9.2px;') + '</td>' +
        '<td>' + cell(esc(clsLbl), '', 'font-size:9.2px;font-weight:700;') + '</td>' +
        '<td>' + cell(esc(sub ? pickBi(sub.name_en, sub.name_gu) : '—'), 'pdf-cell-left', 'font-size:9px;') + '</td>' +
        '<td>' + cell(esc(absT ? pickBi(absT.name_en, absT.name_gu) : '—'), 'pdf-cell-left', 'font-size:8.8px;color:#BE123C;') + '</td>' +
        '<td>' + cell(esc(prxT ? pickBi(prxT.name_en, prxT.name_gu) : (isGu ? 'ખાલી / સંયુક્ત વર્ગ' : 'Unassigned')), 'pdf-cell-left', 'font-size:9.2px;font-weight:700;color:#0F766E;') + '</td>' +
        '<td>' + cell('', '', 'min-height:26px;') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="7">' + cell(isGu ? 'કોઈ અવેજી તાસ ગોઠવવાની જરૂર નથી.' : 'No proxy periods required.', '', 'min-height:36px;color:#15803D;') + '</tr>';

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:22px 24px;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
        '<div style="padding:8px 12px;border:1px solid #FECDD3;background:#FFF1F2;border-radius:8px;margin-bottom:12px;font-size:10.5px;color:#9F1239;">' +
          '<strong>' + (isGu ? 'રજા પર / ગેરહાજર શિક્ષકો: ' : 'Absent / On-Leave Staff: ') + '</strong>' + esc(absentNames || '—') +
        '</div>' +
        '<table class="pdf-table">' +
          '<thead><tr style="background:#EEF4FA;">' +
            '<th style="width:5%;">' + cell('#', '', 'font-size:9px;font-weight:700;') + '</th>' +
            '<th style="width:13%;">' + cell(isGu ? 'તાસ / સમય' : 'Period', '', 'font-size:9px;font-weight:700;') + '</th>' +
            '<th style="width:14%;">' + cell(isGu ? 'ધોરણ' : 'Class', '', 'font-size:9px;font-weight:700;') + '</th>' +
            '<th style="width:15%;">' + cell(isGu ? 'વિષય' : 'Subject', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
            '<th style="width:18%;">' + cell(isGu ? 'મૂળ શિક્ષક' : 'Absent Teacher', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
            '<th style="width:21%;">' + cell(isGu ? 'પ્રોક્સી શિક્ષક' : 'Proxy Teacher', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
            '<th style="width:14%;">' + cell(isGu ? 'સહી' : 'Sign', '', 'font-size:9px;font-weight:700;') + '</th>' +
          '</tr></thead><tbody>' + rows + '</tbody>' +
        '</table>' +
        (proxyRec.notes ? ('<div style="margin-top:10px;padding:7px 10px;border:1px solid #CBD5E1;border-radius:7px;background:#F8FAFC;font-size:10px;"><strong>' + (isGu ? 'નોંધ: ' : 'Note: ') + '</strong>' + esc(proxyRec.notes) + '</div>') : '') +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'ટાઇમટેબલ ઇન્ચાર્જ સહી' : 'Timetable Incharge Sign', '') +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('Proxy_Arrangement_' + proxyRec.proxy_date) + '.pdf', { orientation: 'portrait' });
  }

  global.SS_V2_PDF = {
    exportDivyangRegisterPdf,
    exportStaffDirectoryPdf,
    exportLeaveApplicationPdf,
    exportLeaveRegisterPdf,
    exportTrainingRegisterPdf,
    exportDailyProxySlipPdf
  };
})(window);
