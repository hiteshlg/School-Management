/* ==========================================================================
   v2.2 A4 PDF TEMPLATES — SMC (#7), BAL SAMITI (#8) & PARENT MEETINGS (#9)
   Authentic Gujarati ઠરાવ બુક, Member Register, Notice, Attendance, SDP,
   Bal Samiti Roster & Parent Signature Sheets. ZERO UI footer credits.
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
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી / સભ્ય સચિવ') : (school.principal_desig_en || 'Principal / Member Secretary');
    const leftTxt = leftLabel || (isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign');

    return '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;padding-top:8px;border-top:1px dashed #94A3B8;margin-top:6px;">' +
      '<div style="text-align:center;min-width:175px;">' +
        '<div style="height:28px;"></div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.8px;font-weight:700;color:#1E3A5F;">' + esc(leftTxt) + '</div>' +
      '</div>' +
      '<div style="font-size:9px;color:#64748B;font-weight:600;text-align:center;">' + esc(pageInfo || '') + '</div>' +
      '<div style="text-align:center;min-width:175px;">' +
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

  const ROLE_GU = {
    CHAIRPERSON: 'અધ્યક્ષ (વાલી)',
    VICE_CHAIR: 'ઉપાધ્યક્ષ (વાલી)',
    MEMBER_SECRETARY: 'સભ્ય સચિવ (આચાર્ય)',
    PARENT: 'વાલી સભ્ય',
    TEACHER: 'શિક્ષક પ્રતિનિધિ',
    LOCAL_REP: 'ગ્રામ આગેવાન / પંચાયત',
    EDUCATIONIST: 'શિક્ષણવિદ / તજજ્ઞ'
  };
  const ROLE_EN = {
    CHAIRPERSON: 'Chairperson (Parent)',
    VICE_CHAIR: 'Vice-Chair (Parent)',
    MEMBER_SECRETARY: 'Member Secretary',
    PARENT: 'Parent Member',
    TEACHER: 'Teacher Rep.',
    LOCAL_REP: 'Local Rep.',
    EDUCATIONIST: 'Educationist'
  };

  /* ---------- 1. SMC MEMBER REGISTER PDF (A4 LANDSCAPE) ---------- */
  async function exportSmcMembersPdf(members, school, lang) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const active = (members || []).filter(function (m) { return m.is_active !== false; });
    const womenCnt = active.filter(function (m) { return m.gender === 'Female'; }).length;
    const parentCnt = active.filter(function (m) { return ['CHAIRPERSON', 'VICE_CHAIR', 'PARENT'].includes(m.role_type); }).length;
    const subtitle = isGu ? 'શાળા વ્યવસ્થાપન સમિતિ (SMC) સભ્ય રજીસ્ટર' : 'SCHOOL MANAGEMENT COMMITTEE (SMC) MEMBER REGISTER';
    const subMeta = (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27') +
      ' • ' + (isGu ? ('કુલ સભ્યો: ' + active.length + ' (મહિલા: ' + womenCnt + ' • વાલી: ' + parentCnt + ')') : ('Total: ' + active.length + ' (Women: ' + womenCnt + ' • Parents: ' + parentCnt + ')'));

    const chunks = paginate(active, 14);
    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (m, i) {
        const roleTxt = m.designation_gu || (isGu ? ROLE_GU[m.role_type] : ROLE_EN[m.role_type]) || m.role_type;
        return '<tr>' +
          '<td>' + cell(String(idx * 14 + i + 1), '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(m.member_name), 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(roleTxt), 'pdf-cell-left', 'font-size:8.6px;font-weight:600;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(m.gender === 'Female' ? (isGu ? 'મહિલા' : 'Female') : (isGu ? 'પુરુષ' : 'Male'), '', 'font-size:8.5px;') + '</td>' +
          '<td>' + cell(esc(m.category || 'GEN'), '', 'font-size:8.5px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(m.mobile || '—'), '', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(esc(m.child_info || '—'), 'pdf-cell-left', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell(esc((m.term_start ? fmtDate(m.term_start) : '—') + ' → ' + (m.term_end ? fmtDate(m.term_end) : '—')), '', 'font-size:8.2px;') + '</td>' +
          '<td>' + cell('', '', 'min-height:24px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="9">' + cell(isGu ? 'કોઈ SMC સભ્ય નોંધાયેલ નથી.' : 'No SMC members added.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:15px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, true) +
            '<table class="pdf-table">' +
              '<thead><tr style="background:#EEF4FA;">' +
                '<th style="width:4%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:20%;">' + cell(isGu ? 'સભ્યનું પૂરું નામ' : 'Member Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:15%;">' + cell(isGu ? 'હોદ્દો / પ્રતિનિધિત્વ' : 'Role', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'જાતિ' : 'Gen', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:7%;">' + cell(isGu ? 'કેટે.' : 'Cat', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:11%;">' + cell(isGu ? 'મોબાઇલ' : 'Mobile', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'બાળક / ધોરણ' : 'Child / Std', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'મુદત (Term)' : 'Term Dates', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
                '<th style="width:10%;">' + cell(isGu ? 'સહી' : 'Sign', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' + body + '</tbody>' +
            '</table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('SMC_Members_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 2. SMC MEETING NOTICE & AGENDA PDF (A4 PORTRAIT) ---------- */
  async function exportSmcNoticePdf(meeting, members, school, lang) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const active = (members || []).filter(function (m) { return m.is_active !== false; });
    const agendas = Array.isArray(meeting.agenda_items) ? meeting.agenda_items : [];
    const subtitle = isGu ? 'SMC સભા નોટિસ અને કાર્યસૂચિ (Notice & Agenda)' : 'SMC MEETING NOTICE & AGENDA';
    const subMeta = (meeting.meeting_no ? ((isGu ? 'સભા નં.: ' : 'Meeting No.: ') + meeting.meeting_no + ' • ') : '') +
      (isGu ? 'તારીખ: ' : 'Date: ') + fmtDate(meeting.meeting_date) + ' • ' + (isGu ? 'સમય: ' : 'Time: ') + (meeting.meeting_time || '11:00');

    const agendaHtml = agendas.length
      ? agendas.map(function (a, i) { return '<div style="padding:3px 0;"><strong>' + (i + 1) + '.</strong> ' + esc(a) + '</div>'; }).join('')
      : '<div>—</div>';

    const memRows = active.slice(0, 14).map(function (m, i) {
      const roleTxt = m.designation_gu || (isGu ? ROLE_GU[m.role_type] : ROLE_EN[m.role_type]) || '';
      return '<tr>' +
        '<td>' + cell(String(i + 1), '', 'min-height:22px;font-size:9px;') + '</td>' +
        '<td>' + cell(esc(m.member_name), 'pdf-cell-left', 'min-height:22px;font-size:9.2px;font-weight:600;') + '</td>' +
        '<td>' + cell(esc(roleTxt), 'pdf-cell-left', 'min-height:22px;font-size:8.8px;') + '</td>' +
        '<td>' + cell('', '', 'min-height:22px;') + '</td>' +
      '</tr>';
    }).join('');

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:22px 26px;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
        '<div style="font-size:11.5px;line-height:1.75;color:#0F172A;margin-bottom:10px;">' +
          (isGu
            ? ('આથી શાળા વ્યવસ્થાપન સમિતિ (SMC) ના સર્વે સભ્યશ્રીઓને જણાવવાનું કે આગામી SMC સભા તારીખ <strong>' + esc(fmtDate(meeting.meeting_date)) + '</strong> ના રોજ સમય <strong>' + esc(meeting.meeting_time || '11:00') + '</strong> કલાકે સ્થળ <strong>' + esc(meeting.venue || 'શાળા કાર્યાલય') + '</strong> ખાતે રાખવામાં આવેલ છે. નીચે મુજબની કાર્યસૂચિ (એજન્ડા) પર ચર્ચા-વિચારણા કરી ઠરાવ પસાર કરવા સમયસર હાજર રહેવા વિનંતી.')
            : ('All respected members of the School Management Committee (SMC) are hereby requested to attend the upcoming SMC meeting scheduled on <strong>' + esc(fmtDate(meeting.meeting_date)) + '</strong> at <strong>' + esc(meeting.meeting_time || '11:00') + '</strong> at <strong>' + esc(meeting.venue || 'School Office') + '</strong> to deliberate on the agenda items below.')) +
        '</div>' +
        '<div style="border:1.3px solid #1E3A5F;border-radius:9px;padding:10px 14px;background:#F8FAFC;margin-bottom:12px;font-size:10.8px;">' +
          '<div style="font-weight:700;color:#1E3A5F;margin-bottom:4px;">' + (isGu ? 'સભાની કાર્યસૂચિ (Agenda Items):' : 'Agenda Items:') + '</div>' +
          agendaHtml +
        '</div>' +
        '<div style="font-size:10.2px;font-weight:700;color:#1E3A5F;margin-bottom:4px;">' + (isGu ? 'નોટિસ જાણ બદલ SMC સભ્યોની સહી:' : 'Member Notice Acknowledgment Signatures:') + '</div>' +
        '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
          '<th style="width:7%;">' + cell('#', '', 'font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:38%;">' + cell(isGu ? 'સભ્યનું નામ' : 'Member Name', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:31%;">' + cell(isGu ? 'હોદ્દો' : 'Role', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
          '<th style="width:24%;">' + cell(isGu ? 'જાણ સહી' : 'Ack. Sign', '', 'font-size:9px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + (memRows || '<tr><td colspan="4">' + cell('—') + '</td></tr>') + '</tbody></table>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign', '') +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('SMC_Notice_' + meeting.meeting_date) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 3. SMC MEETING ATTENDANCE & SIGNATURE SHEET PDF (A4 PORTRAIT) ---------- */
  async function exportSmcAttendancePdf(meeting, members, school, lang) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const active = (members || []).filter(function (m) { return m.is_active !== false; });
    const presentSet = new Set(Array.isArray(meeting.present_member_ids) ? meeting.present_member_ids : []);
    const subtitle = isGu ? 'SMC સભા હાજરી અને સહી પત્રક (Attendance Sheet)' : 'SMC MEETING ATTENDANCE & SIGNATURE SHEET';
    const subMeta = (meeting.meeting_no ? (meeting.meeting_no + ' • ') : '') + fmtDate(meeting.meeting_date) + ' • ' + (meeting.meeting_time || '11:00') + ' • ' + (isGu ? 'હાજર: ' : 'Present: ') + presentSet.size + '/' + active.length;

    const rows = active.map(function (m, i) {
      const isP = presentSet.has(m.id);
      const roleTxt = m.designation_gu || (isGu ? ROLE_GU[m.role_type] : ROLE_EN[m.role_type]) || '';
      return '<tr>' +
        '<td>' + cell(String(i + 1), '', 'min-height:27px;font-size:9.2px;') + '</td>' +
        '<td>' + cell(esc(m.member_name), 'pdf-cell-left', 'min-height:27px;font-size:9.5px;font-weight:700;') + '</td>' +
        '<td>' + cell(esc(roleTxt), 'pdf-cell-left', 'min-height:27px;font-size:9px;') + '</td>' +
        '<td>' + cell(esc(m.mobile || '—'), '', 'min-height:27px;font-size:9px;') + '</td>' +
        '<td>' + cell(isP ? (isGu ? 'હાજર' : 'Present') : (isGu ? 'ગેરહાજર' : 'Absent'), '', 'min-height:27px;font-size:9px;font-weight:700;color:' + (isP ? '#15803D' : '#94A3B8') + ';') + '</td>' +
        '<td>' + cell('', '', 'min-height:27px;') + '</td>' +
      '</tr>';
    }).join('');

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:22px 24px;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
        '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
          '<th style="width:6%;">' + cell('#', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
          '<th style="width:28%;">' + cell(isGu ? 'SMC સભ્યનું નામ' : 'Member Name', 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</th>' +
          '<th style="width:22%;">' + cell(isGu ? 'હોદ્દો' : 'Role', 'pdf-cell-left', 'font-size:9.2px;font-weight:700;') + '</th>' +
          '<th style="width:14%;">' + cell(isGu ? 'મોબાઇલ' : 'Mobile', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
          '<th style="width:12%;">' + cell(isGu ? 'હાજરી' : 'Status', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
          '<th style="width:18%;">' + cell(isGu ? 'સભ્યની સહી' : 'Signature', '', 'font-size:9.2px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + (rows || '<tr><td colspan="6">' + cell('—') + '</td></tr>') + '</tbody></table>' +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign', '') +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('SMC_Attendance_' + meeting.meeting_date) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 4. OFFICIAL SMC ઠરાવ બુક (RESOLUTION BOOK — A4 PORTRAIT) ---------- */
  async function exportSmcResolutionBookPdf(resolutions, members, school, lang) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const memMap = {};
    (members || []).forEach(function (m) { memMap[m.id] = m; });
    const list = (resolutions || []).slice();
    const subtitle = isGu ? 'શાળા વ્યવસ્થાપન સમિતિ (SMC) — સત્તાવાર ઠરાવ બુક' : 'SMC OFFICIAL RESOLUTION BOOK (ઠરાવ બુક)';

    const pages = (list.length ? list : [null]).map(function (r, idx) {
      if (!r) {
        return {
          label: subtitle,
          html: '<div class="pdf-page"><div class="pdf-sheet">' +
            docHeaderHtml(school, lang, subtitle, '', logoUrl, false) +
            '<div style="flex:1;display:flex;align-items:center;justify-content:center;color:#64748B;font-size:13px;">' + (isGu ? 'હજુ કોઈ SMC ઠરાવ નોંધાયેલ નથી.' : 'No SMC resolutions recorded yet.') + '</div>' +
            sigFooterHtml(school, lang, signUrl, isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign', '') +
          '</div></div>'
        };
      }
      const pIds = Array.isArray(r.present_member_ids) && r.present_member_ids.length
        ? r.present_member_ids
        : (members || []).filter(function (m) { return m.is_active !== false; }).map(function (m) { return m.id; });
      const attending = pIds.map(function (id) { return memMap[id]; }).filter(Boolean);
      const decTxt = r.decision_mode === 'MAJORITY' ? (isGu ? 'બહુમતીથી મંજૂર (Majority)' : 'Passed by Majority') : (isGu ? 'સર્વાનુમતે મંજૂર (Unanimous)' : 'Passed Unanimously');

      // 2-column compact signature grid for attending SMC members on this resolution page
      const half = Math.ceil(attending.length / 2);
      let sigGridRows = '';
      for (let i = 0; i < Math.max(half, 1); i++) {
        const left = attending[i];
        const right = attending[i + half];
        sigGridRows += '<tr>' +
          '<td style="width:6%;">' + cell(left ? String(i + 1) : '', '', 'min-height:22px;font-size:8.6px;') + '</td>' +
          '<td style="width:27%;">' + cell(left ? esc(left.member_name) : '', 'pdf-cell-left', 'min-height:22px;font-size:8.8px;font-weight:600;') + '</td>' +
          '<td style="width:17%;">' + cell('', '', 'min-height:22px;') + '</td>' +
          '<td style="width:6%;">' + cell(right ? String(i + half + 1) : '', '', 'min-height:22px;font-size:8.6px;') + '</td>' +
          '<td style="width:27%;">' + cell(right ? esc(right.member_name) : '', 'pdf-cell-left', 'min-height:22px;font-size:8.8px;font-weight:600;') + '</td>' +
          '<td style="width:17%;">' + cell('', '', 'min-height:22px;') + '</td>' +
        '</tr>';
      }

      return {
        label: (r.resolution_no || ('Res ' + (idx + 1))),
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:20px 24px;border:2px solid #1E3A5F;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, true) +
            '<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 12px;border:1.2px solid #1E3A5F;border-radius:8px;background:#EEF4FA;font-size:10.5px;margin-bottom:10px;color:#1E3A5F;">' +
              '<span><strong>' + (isGu ? 'ઠરાવ નં.: ' : 'Resolution No.: ') + '</strong>' + esc(r.resolution_no || String(idx + 1)) + '</span>' +
              '<span><strong>' + (isGu ? 'તારીખ & સમય: ' : 'Date & Time: ') + '</strong>' + esc(fmtDate(r.resolution_date)) + ' (' + esc(r.resolution_time || '11:00') + ')</span>' +
              '<span><strong>' + esc(decTxt) + '</strong></span>' +
            '</div>' +

            '<table class="pdf-table" style="margin-bottom:10px;"><tbody>' +
              '<tr><td style="width:24%;background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'એજન્ડા / વિષય' : 'Agenda Subject', 'pdf-cell-left', 'font-size:10px;') + '</td>' +
                '<td style="width:76%;">' + cell(esc(r.agenda_title || '—'), 'pdf-cell-left', 'font-size:10.5px;font-weight:700;color:#1E3A5F;') + '</td></tr>' +
            '</tbody></table>' +

            '<div style="border:1.4px solid #0F766E;border-radius:10px;padding:13px 16px;background:#F0FDFA;min-height:240px;margin-bottom:10px;">' +
              '<div style="font-size:10.5px;font-weight:700;color:#0B5D57;margin-bottom:5px;">' + (isGu ? 'સભામાં પસાર થયેલ ઠરાવની વિગત:' : 'Resolution Passed:') + '</div>' +
              '<div style="font-size:11.8px;line-height:1.82;white-space:pre-wrap;color:#0F172A;">' + esc(r.resolution_text || '') + '</div>' +
            '</div>' +

            '<table class="pdf-table" style="margin-bottom:10px;"><tbody>' +
              '<tr><td style="width:24%;background:#F8FAFC;font-weight:700;">' + cell(isGu ? 'અમલીકરણ / સ્થિતિ' : 'Implementation', 'pdf-cell-left', 'font-size:9.5px;') + '</td>' +
                '<td style="width:76%;">' + cell(esc([r.status, r.implementation_note, r.remarks].filter(Boolean).join(' • ') || '—'), 'pdf-cell-left', 'font-size:9.5px;') + '</td></tr>' +
            '</tbody></table>' +

            '<div style="font-size:9.8px;font-weight:700;color:#1E3A5F;margin-bottom:4px;">' + (isGu ? 'હાજર રહેલ SMC / વાલી સભ્યોની સહી (' + attending.length + '):' : 'Attending SMC / Parent Member Signatures (' + attending.length + '):') + '</div>' +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th>' + cell('#', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'સભ્યનું નામ' : 'Member Name', 'pdf-cell-left', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'સહી' : 'Sign', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th>' + cell('#', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'સભ્યનું નામ' : 'Member Name', 'pdf-cell-left', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th>' + cell(isGu ? 'સહી' : 'Sign', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + sigGridRows + '</tbody></table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign', (isGu ? 'ઠરાવ પાનું ' : 'Resolution Page ') + (idx + 1) + ' / ' + list.length) +
        '</div></div>'
      };
    });

    const fname = list.length === 1
      ? ('SMC_Tharav_' + (list[0].resolution_no || list[0].resolution_date))
      : ('SMC_Tharav_Book_' + (school.academic_year || '2026-27'));
    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename(fname) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 5. SMC ANNUAL WORK PLAN / SDP PDF (A4 LANDSCAPE) ---------- */
  async function exportSmcWorkPlanPdf(plans, school, lang) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'SMC વાર્ષિક કાર્ય આયોજન / શાળા વિકાસ યોજના (SDP)' : 'SMC ANNUAL WORK PLAN / SCHOOL DEVELOPMENT PLAN (SDP)';
    const chunks = paginate(plans, 14);
    const totalEst = (plans || []).reduce(function (s, p) { return s + (Number(p.est_cost_rupees) || 0); }, 0);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (p, i) {
        return '<tr>' +
          '<td>' + cell(String(idx * 14 + i + 1), '', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(p.category || '—'), '', 'font-size:8.6px;font-weight:700;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(esc(p.work_title), 'pdf-cell-left', 'font-size:9px;font-weight:600;') + '</td>' +
          '<td>' + cell(esc(p.target_quarter || '—'), '', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell('₹' + (Number(p.est_cost_rupees) || 0).toLocaleString('en-IN'), 'pdf-cell-right', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(p.responsible || '—'), 'pdf-cell-left', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(esc(p.status || 'PLANNED'), '', 'font-size:8.4px;font-weight:700;') + '</td>' +
          '<td>' + cell(esc(p.remarks || '—'), 'pdf-cell-left', 'font-size:8.4px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8">' + cell(isGu ? 'કોઈ આયોજન નોંધાયેલ નથી.' : 'No work plan entries.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:15px 18px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27') + ' • ' + (isGu ? 'અંદાજિત કુલ: ₹' : 'Est. Total: ₹') + totalEst.toLocaleString('en-IN'), logoUrl, true) +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:4%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:13%;">' + cell(isGu ? 'વિભાગ' : 'Category', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:28%;">' + cell(isGu ? 'આયોજિત કાર્ય વિગત' : 'Planned Activity / Work', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:8%;">' + cell(isGu ? 'સમયગાળો' : 'Quarter', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:11%;">' + cell(isGu ? 'અંદાજિત ખર્ચ' : 'Est. Cost', 'pdf-cell-right', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:14%;">' + cell(isGu ? 'જવાબદારી' : 'Responsible', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'સ્થિતિ' : 'Status', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:13%;">' + cell(isGu ? 'નોંધ' : 'Remarks', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + body + '</tbody></table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('SMC_Annual_Plan_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'landscape' });
  }

  /* ---------- 6. BAL SAMITI / BAL SANSAD ROSTER PDF (A4 PORTRAIT) ---------- */
  async function exportBalSamitiPdf(samitis, stuMap, staffMap, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'શાળા બાળ સમિતિઓ / બાળ સંસદ રચના પત્રક' : 'SCHOOL BAL SAMITI / BAL SANSAD ROSTER';
    const chunks = paginate(samitis, 9);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (bs, i) {
        const pres = bs.president_student_id ? stuMap[bs.president_student_id] : null;
        const guide = bs.guide_staff_id ? staffMap[bs.guide_staff_id] : null;
        const presTxt = pres ? ((isGu ? (pres.full_name_gu || pres.full_name_en) : (pres.full_name_en || pres.full_name_gu)) + ' (' + pres.standard + '-' + (pres.division || 'A') + ')') : '—';
        const memNames = (Array.isArray(bs.member_student_ids) ? bs.member_student_ids : []).map(function (sid) {
          const s = stuMap[sid];
          return s ? ((isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + ' (' + s.standard + ')') : '';
        }).filter(Boolean).join(', ');

        return '<tr>' +
          '<td>' + cell(String(idx * 9 + i + 1), '', 'font-size:9px;min-height:36px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(pickBi(bs.committee_name_en, bs.committee_name_gu)) + '</strong>' + (bs.duties_desc ? ('<div style="font-size:8px;color:#475569;">' + esc(bs.duties_desc) + '</div>') : ''), 'pdf-cell-left', 'font-size:9.2px;min-height:36px;') + '</td>' +
          '<td>' + cell(esc(presTxt), 'pdf-cell-left', 'font-size:9px;font-weight:700;color:#0F766E;min-height:36px;') + '</td>' +
          '<td>' + cell(esc(memNames || '—'), 'pdf-cell-left', 'font-size:8.6px;min-height:36px;') + '</td>' +
          '<td>' + cell(esc(guide ? pickBi(guide.name_en, guide.name_gu) : '—'), 'pdf-cell-left', 'font-size:8.8px;min-height:36px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="5">' + cell(isGu ? 'કોઈ બાળ સમિતિ બનાવેલ નથી.' : 'No Bal Samitis created.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:20px 22px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27'), logoUrl, false) +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:5%;">' + cell('#', '', 'font-size:9px;font-weight:700;') + '</th>' +
              '<th style="width:24%;">' + cell(isGu ? 'બાળ સમિતિ / કામગીરી' : 'Committee & Duties', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
              '<th style="width:20%;">' + cell(isGu ? 'પ્રમુખ / મંત્રી (વિદ્યાર્થી)' : 'President / Minister', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
              '<th style="width:33%;">' + cell(isGu ? 'સમિતિના વિદ્યાર્થી સભ્યો' : 'Student Members', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
              '<th style="width:18%;">' + cell(isGu ? 'માર્ગદર્શક શિક્ષક' : 'Guide Teacher', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + body + '</tbody></table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'સંયોજક શિક્ષક સહી' : 'Coordinator Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Bal_Samiti_Roster_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'portrait' });
  }

  /* ---------- 7. PARENT-TEACHER MEETING (PTA) INVITE / ATTENDANCE / MINUTES PDF ---------- */
  async function exportPtaMeetingPdf(meeting, targetStudents, school, lang, mode) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const presentSet = new Set(Array.isArray(meeting.present_student_ids) ? meeting.present_student_ids : []);
    const subMeta = (meeting.target_label || (isGu ? 'સમગ્ર શાળા' : 'Whole School')) + ' • ' + fmtDate(meeting.meeting_date) + ' (' + (meeting.meeting_time || '10:30') + ')';

    if (mode === 'attendance') {
      const subtitle = isGu ? 'વાલી સભા હાજરી અને સહી પત્રક (Parent Attendance Sheet)' : 'PARENT MEETING ATTENDANCE & SIGNATURE SHEET';
      const chunks = paginate(targetStudents, 20);
      const pages = chunks.map(function (chunk, idx) {
        const body = chunk.length ? chunk.map(function (s, i) {
          const isP = presentSet.has(s.id);
          const sNm = isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
          const pNm = s.father_name || s.mother_full_name || '—';
          return '<tr>' +
            '<td>' + cell(String(idx * 20 + i + 1), '', 'min-height:24px;font-size:8.8px;') + '</td>' +
            '<td>' + cell(esc(s.gr_no), '', 'min-height:24px;font-size:8.8px;font-weight:700;') + '</td>' +
            '<td>' + cell(esc(sNm), 'pdf-cell-left', 'min-height:24px;font-size:9px;font-weight:700;') + '</td>' +
            '<td>' + cell(esc(pNm), 'pdf-cell-left', 'min-height:24px;font-size:8.8px;') + '</td>' +
            '<td>' + cell(esc(s.contact_no || s.mother_mobile || '—'), '', 'min-height:24px;font-size:8.6px;') + '</td>' +
            '<td>' + cell(isP ? (isGu ? 'હાજર' : 'P') : '', '', 'min-height:24px;font-size:8.8px;font-weight:700;color:#15803D;') + '</td>' +
            '<td>' + cell('', '', 'min-height:24px;') + '</td>' +
          '</tr>';
        }).join('') : '<tr><td colspan="7">' + cell('—') + '</td></tr>';

        return {
          label: subtitle,
          html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 22px;">' +
            '<div>' +
              docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, true) +
              '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
                '<th style="width:5%;">' + cell('#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:9%;">' + cell('GR', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:24%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:23%;">' + cell(isGu ? 'વાલી (પિતા/માતા) નામ' : 'Parent Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:13%;">' + cell(isGu ? 'મોબાઇલ' : 'Mobile', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:8%;">' + cell(isGu ? 'હાજરી' : 'Att.', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
                '<th style="width:18%;">' + cell(isGu ? 'વાલીની સહી' : 'Parent Sign', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '</tr></thead><tbody>' + body + '</tbody></table>' +
            '</div>' +
            sigFooterHtml(school, lang, signUrl, isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
          '</div></div>'
        };
      });
      await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('PTA_Attendance_' + meeting.meeting_date) + '.pdf', { orientation: 'portrait' });
      return;
    }

    const isInv = mode === 'invite';
    const subtitle = isInv
      ? (isGu ? 'વાલી સભા આમંત્રણ પત્રક (PTA Invitation)' : 'PARENT-TEACHER MEETING INVITATION')
      : (isGu ? 'વાલી સભા કાર્યવૃત્તાંત અને નિર્ણયો (PTA Minutes)' : 'PARENT-TEACHER MEETING MINUTES');

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:26px 30px;border:2px solid #1E3A5F;">' +
      '<div>' +
        docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, false) +
        '<div style="display:flex;justify-content:space-between;padding:8px 12px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;font-size:10.8px;margin-bottom:14px;">' +
          '<span><strong>' + (isGu ? 'વર્ગ / વિભાગ: ' : 'Scope: ') + '</strong>' + esc(meeting.target_label || (isGu ? 'સમગ્ર શાળા' : 'Whole School')) + '</span>' +
          '<span><strong>' + (isGu ? 'સ્થળ: ' : 'Venue: ') + '</strong>' + esc(meeting.venue || (isGu ? 'શાળા પ્રાંગણ' : 'School Campus')) + '</span>' +
          (!isInv ? ('<span><strong>' + (isGu ? 'હાજર વાલી: ' : 'Parents Present: ') + '</strong>' + presentSet.size + ' / ' + targetStudents.length + '</span>') : '') +
        '</div>' +
        (isInv
          ? ('<div style="font-size:12.5px;line-height:1.9;color:#0F172A;margin-bottom:16px;">' +
              (isGu
                ? ('પ્રિય વાલીશ્રી,<br/>આપના બાળકના શૈક્ષણિક વિકાસ, નિયમિત હાજરી તથા પરીક્ષાની તૈયારી અંગે ચર્ચા કરવા માટે તારીખ <strong>' + esc(fmtDate(meeting.meeting_date)) + '</strong> ના રોજ સમય <strong>' + esc(meeting.meeting_time || '10:30') + '</strong> કલાકે <strong>' + esc(meeting.venue || 'શાળા') + '</strong> ખાતે વાલી સભા (PTA) નું આયોજન કરવામાં આવેલ છે. આપની ઉપસ્થિતિ અનિવાર્ય છે.')
                : ('Dear Parent,<br/>You are cordially invited to attend the Parent-Teacher Meeting scheduled on <strong>' + esc(fmtDate(meeting.meeting_date)) + '</strong> at <strong>' + esc(meeting.meeting_time || '10:30') + '</strong> at <strong>' + esc(meeting.venue || 'School') + '</strong> to review academic progress and attendance.')) +
            '</div>')
          : '') +
        '<div style="border:1.2px solid #CBD5E1;border-radius:10px;padding:14px 16px;background:#F8FAFC;margin-bottom:14px;">' +
          '<div style="font-size:11px;font-weight:700;color:#1E3A5F;margin-bottom:5px;">' + (isGu ? 'સભાનો એજન્ડા / ચર્ચાના મુદ્દા:' : 'Meeting Agenda:') + '</div>' +
          '<div style="font-size:11.5px;line-height:1.75;white-space:pre-wrap;color:#0F172A;">' + esc(meeting.agenda_text || '—') + '</div>' +
        '</div>' +
        (!isInv
          ? ('<div style="border:1.4px solid #0F766E;border-radius:10px;padding:14px 16px;background:#F0FDFA;min-height:240px;">' +
              '<div style="font-size:11px;font-weight:700;color:#0B5D57;margin-bottom:5px;">' + (isGu ? 'વાલી સભામાં થયેલ ચર્ચા અને નિર્ણયો (Minutes):' : 'Discussions & Decisions:') + '</div>' +
              '<div style="font-size:11.5px;line-height:1.8;white-space:pre-wrap;color:#0F172A;">' + esc(meeting.minutes_text || '—') + '</div>' +
            '</div>')
          : '') +
      '</div>' +
      sigFooterHtml(school, lang, signUrl, isGu ? 'વર્ગ શિક્ષક સહી' : 'Class Teacher Sign', '') +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: subtitle, html: html }], global.SS_PDF.cleanFilename('PTA_' + mode + '_' + meeting.meeting_date) + '.pdf', { orientation: 'portrait' });
  }

  global.SS_COMM_PDF = {
    ROLE_GU,
    ROLE_EN,
    exportSmcMembersPdf,
    exportSmcNoticePdf,
    exportSmcAttendancePdf,
    exportSmcResolutionBookPdf,
    exportSmcWorkPlanPdf,
    exportBalSamitiPdf,
    exportPtaMeetingPdf
  };
})(window);
