/* ==========================================================================
   v2.3 A4 PDF TEMPLATES — ANNUAL ACTIVITIES (#12) & OMR SNAPGRADE (#16)
   Anek Gujarati A4 Direct PDFs + Shared OMR Fiducial Coordinate Geometry.
   ZERO UI footer credits in printed A4 pages.
   ========================================================================== */
(function (global) {
  'use strict';

  const CAT_GU = {
    NATIONAL: 'રાષ્ટ્રીય ઉત્સવ', CULTURAL: 'સાંસ્કૃતિક', SPORTS: 'રમતગમત',
    SCIENCE: 'વિજ્ઞાન / ગણિત', SOCIAL: 'સામાજિક / પર્યાવરણ',
    EXCURSION: 'પ્રવાસ / મુલાકાત', ACADEMIC: 'શૈક્ષણિક', OTHER: 'અન્ય'
  };
  const CAT_EN = {
    NATIONAL: 'National Day', CULTURAL: 'Cultural', SPORTS: 'Sports',
    SCIENCE: 'Science / Math', SOCIAL: 'Social / Eco',
    EXCURSION: 'Excursion', ACADEMIC: 'Academic', OTHER: 'Other'
  };
  const LVL_GU = { SCHOOL: 'શાળા કક્ષા', CRC: 'CRC / ક્લસ્ટર', TALUKA: 'તાલુકા કક્ષા', DISTRICT: 'જિલ્લા કક્ષા', STATE: 'રાજ્ય કક્ષા' };
  const LVL_EN = { SCHOOL: 'School Level', CRC: 'CRC Level', TALUKA: 'Taluka Level', DISTRICT: 'District Level', STATE: 'State Level' };
  const RANK_GU = { '1ST': 'પ્રથમ (૧લો નંબર)', '2ND': 'દ્વિતીય (૨જો નંબર)', '3RD': 'તૃતીય (૩જો નંબર)', CONSOLATION: 'આશ્વાસન ઈનામ', PARTICIPATION: 'સહભાગીતા', SPECIAL: 'વિશેષ સિદ્ધિ' };
  const RANK_EN = { '1ST': '1st Place', '2ND': '2nd Place', '3RD': '3rd Place', CONSOLATION: 'Consolation', PARTICIPATION: 'Participation', SPECIAL: 'Special Award' };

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

  function paginate(list, perPage) {
    if (!list || !list.length) return [[]];
    const pages = [];
    for (let i = 0; i < list.length; i += perPage) pages.push(list.slice(i, i + perPage));
    return pages;
  }

  function docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, compact) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const name = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    return '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:' + (compact ? '6px' : '9px') + ';margin-bottom:' + (compact ? '7px' : '10px') + ';">' +
      (logoUrl ? '<img src="' + logoUrl + '" style="width:' + (compact ? '40px' : '50px') + ';height:' + (compact ? '40px' : '50px') + ';object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
      '<div style="flex:1;text-align:center;">' +
        '<div style="font-size:' + (compact ? '13.5px' : '16px') + ';font-weight:700;color:#1E3A5F;line-height:1.22;">' + esc(name) + '</div>' +
        (addr ? '<div style="font-size:9.3px;color:#475569;margin-top:1px;">' + esc(addr) + '</div>' : '') +
        '<div style="font-size:9px;font-weight:600;color:#334155;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') +
          (subMeta ? (' &bull; ' + esc(subMeta)) : '') + '</div>' +
        '<div style="margin-top:4px;display:inline-flex;align-items:center;justify-content:center;padding:3px 13px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(subtitle) + '</div>' +
      '</div>' +
    '</div>';
  }

  function sigFooterHtml(school, lang, signUrl, leftLabel, pageInfo) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const pName = pickBi(school.principal_name_en, school.principal_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const leftTxt = leftLabel || (isGu ? 'સંયોજક શિક્ષક સહી' : 'Coordinator Sign');

    return '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;padding-top:8px;border-top:1px dashed #94A3B8;margin-top:6px;">' +
      '<div style="text-align:center;min-width:170px;">' +
        '<div style="height:26px;"></div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.5px;font-weight:700;color:#1E3A5F;">' + esc(leftTxt) + '</div>' +
      '</div>' +
      '<div style="font-size:8.8px;color:#64748B;font-weight:600;text-align:center;">' + esc(pageInfo || '') + '</div>' +
      '<div style="text-align:center;min-width:170px;">' +
        '<div style="height:26px;display:flex;align-items:center;justify-content:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:24px;max-width:110px;object-fit:contain;" />' : '') +
        '</div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.5px;font-weight:700;color:#1E3A5F;">' + esc(pDesig) + (pName ? (' (' + esc(pName) + ')') : '') + '</div>' +
      '</div>' +
    '</div>';
  }

  /* ==========================================================================
     PART A: ANNUAL ACTIVITIES (#12) A4 PDFs
     ========================================================================== */

  async function exportActivitiesRegisterPdf(events, staffMap, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'વાર્ષિક શૈક્ષણિક પ્રવૃત્તિ અને ઉજવણી રજીસ્ટર' : 'ANNUAL SCHOOL ACTIVITIES & EVENTS REGISTER';
    const sorted = (events || []).slice().sort(function (a, b) {
      return String(a.event_date || '').localeCompare(String(b.event_date || ''));
    });
    const chunks = paginate(sorted, 12);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (ev, i) {
        const coord = ev.coordinator_staff_id ? staffMap[ev.coordinator_staff_id] : null;
        const catLbl = (isGu ? CAT_GU[ev.category] : CAT_EN[ev.category]) || ev.category;
        const lvlLbl = (isGu ? LVL_GU[ev.level] : LVL_EN[ev.level]) || ev.level;
        const totPart = (Number(ev.boys_count) || 0) + (Number(ev.girls_count) || 0);
        return '<tr>' +
          '<td>' + cell(String(idx * 12 + i + 1), '', 'font-size:8.6px;font-weight:700;min-height:30px;') + '</td>' +
          '<td>' + cell(esc(fmtDate(ev.event_date)), '', 'font-size:8.6px;min-height:30px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(pickBi(ev.title_en, ev.title_gu)) + '</strong>' + (ev.venue ? ('<div style="font-size:7.8px;color:#475569;">📍 ' + esc(ev.venue) + '</div>') : ''), 'pdf-cell-left', 'font-size:9px;min-height:30px;') + '</td>' +
          '<td>' + cell(esc(catLbl) + '<div style="font-size:7.8px;color:#0F766E;">' + esc(lvlLbl) + '</div>', '', 'font-size:8.4px;min-height:30px;') + '</td>' +
          '<td>' + cell(String(totPart) + '<div style="font-size:7.6px;color:#475569;">' + (isGu ? 'કુ.' : 'B:') + (ev.boys_count || 0) + ' / ' + (isGu ? 'ક.' : 'G:') + (ev.girls_count || 0) + '</div>', '', 'font-size:8.6px;font-weight:700;min-height:30px;') + '</td>' +
          '<td>' + cell(esc(coord ? pickBi(coord.name_en, coord.name_gu) : '—'), 'pdf-cell-left', 'font-size:8.5px;min-height:30px;') + '</td>' +
          '<td>' + cell(esc(ev.report_text || '—'), 'pdf-cell-left', 'font-size:8.2px;min-height:30px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7">' + cell(isGu ? 'કોઈ વાર્ષિક પ્રવૃત્તિ નોંધાયેલ નથી.' : 'No annual events recorded.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 22px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27') + ' • ' + (isGu ? 'કુલ ઇવેન્ટ્સ: ' : 'Total: ') + sorted.length, logoUrl, true) +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:5%;">' + cell('#', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:11%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:23%;">' + cell(isGu ? 'પ્રવૃત્તિ / ઉજવણી' : 'Event Title', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:14%;">' + cell(isGu ? 'પ્રકાર / કક્ષા' : 'Category / Level', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:10%;">' + cell(isGu ? 'સહભાગી' : 'Count', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:15%;">' + cell(isGu ? 'સંયોજક' : 'Coordinator', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:22%;">' + cell(isGu ? 'અહેવાલ / નોંધ' : 'Report', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + body + '</tbody></table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'સાંસ્કૃતિક સંયોજક સહી' : 'Activity Coordinator Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Annual_Activities_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'portrait' });
  }

  async function exportAwardsRegisterPdf(awards, stuMap, staffMap, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const subtitle = isGu ? 'શાળા સ્પર્ધા વિજેતા અને વિદ્યાર્થી સિદ્ધિ પત્રક' : 'COMPETITION WINNERS & STUDENT AWARDS REGISTER';
    const sorted = (awards || []).slice().sort(function (a, b) {
      return String(b.award_date || '').localeCompare(String(a.award_date || ''));
    });
    const chunks = paginate(sorted, 15);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (aw, i) {
        const s = aw.student_id ? stuMap[aw.student_id] : null;
        const g = aw.guide_staff_id ? staffMap[aw.guide_staff_id] : null;
        const stNm = s ? ((isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + ' (' + (s.standard || '') + (s.division ? '-' + s.division : '') + ')') : (aw.student_label || '—');
        const rkLbl = (isGu ? RANK_GU[aw.rank_position] : RANK_EN[aw.rank_position]) || aw.rank_position;
        const lvlLbl = (isGu ? LVL_GU[aw.level] : LVL_EN[aw.level]) || aw.level;
        return '<tr>' +
          '<td>' + cell(String(idx * 15 + i + 1), '', 'font-size:8.6px;font-weight:700;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(fmtDate(aw.award_date)), '', 'font-size:8.5px;min-height:26px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(stNm) + '</strong>', 'pdf-cell-left', 'font-size:8.8px;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(aw.competition_name || '—'), 'pdf-cell-left', 'font-size:8.8px;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(lvlLbl), '', 'font-size:8.4px;min-height:26px;') + '</td>' +
          '<td>' + cell('<strong style="color:#0F766E;">' + esc(rkLbl) + '</strong>', '', 'font-size:8.5px;min-height:26px;') + '</td>' +
          '<td>' + cell(esc(g ? pickBi(g.name_en, g.name_gu) : (aw.cert_no || '—')), 'pdf-cell-left', 'font-size:8.3px;min-height:26px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="7">' + cell(isGu ? 'કોઈ સ્પર્ધા વિજેતા નોંધાયેલ નથી.' : 'No awards recorded.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 22px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, (isGu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + (school.academic_year || '2026-27') + ' • ' + (isGu ? 'કુલ વિજેતા: ' : 'Total: ') + sorted.length, logoUrl, true) +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:5%;">' + cell('#', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:11%;">' + cell(isGu ? 'તારીખ' : 'Date', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:24%;">' + cell(isGu ? 'વિદ્યાર્થી (ધોરણ)' : 'Student (Std)', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:22%;">' + cell(isGu ? 'સ્પર્ધાનું નામ' : 'Competition', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:11%;">' + cell(isGu ? 'કક્ષા' : 'Level', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:13%;">' + cell(isGu ? 'ક્રમ / સિદ્ધિ' : 'Rank', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
              '<th style="width:14%;">' + cell(isGu ? 'માર્ગદર્શક' : 'Guide', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + body + '</tbody></table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'સંયોજક શિક્ષક સહી' : 'Coordinator Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('Competition_Awards_' + (school.academic_year || '2026-27')) + '.pdf', { orientation: 'portrait' });
  }

  async function exportAwardCertificatePdf(award, stu, guideStaff, school, lang) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    const ay = school.academic_year || '2026-27';
    const stNm = stu ? (isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) : (award.student_label || '—');
    const stdTxt = stu ? ((isGu ? 'ધોરણ ' : 'Std ') + (stu.standard || '—') + (stu.division ? '-' + stu.division : '')) : '';
    const rkLbl = (isGu ? RANK_GU[award.rank_position] : RANK_EN[award.rank_position]) || award.rank_position;
    const lvlLbl = (isGu ? LVL_GU[award.level] : LVL_EN[award.level]) || award.level;
    const pName = pickBi(school.principal_name_en, school.principal_name_gu, '');
    const pDesig = isGu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const isPart = award.rank_position === 'PARTICIPATION';
    const certTitle = isGu ? (isPart ? 'સહભાગીતા પ્રમાણપત્ર' : 'પ્રશસ્તિ અને યોગ્યતા પ્રમાણપત્ર') : (isPart ? 'CERTIFICATE OF PARTICIPATION' : 'CERTIFICATE OF MERIT');

    const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:26px;">' +
      '<div style="flex:1;border:7px double #B45309;border-radius:16px;padding:34px 32px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(180deg,#FFFBEB 0%,#FFFFFF 32%,#FFFFFF 100%);text-align:center;">' +
        '<div>' +
          (logoUrl ? '<img src="' + logoUrl + '" style="width:62px;height:62px;object-fit:contain;margin:0 auto 10px;border:1px solid #FDE68A;border-radius:10px;padding:3px;background:#FFFFFF;" />' : '') +
          '<div style="font-size:21px;font-weight:700;color:#1E3A5F;line-height:1.3;">' + esc(sName) + '</div>' +
          (addr ? '<div style="font-size:11.5px;color:#475569;margin-top:3px;">' + esc(addr) + '</div>' : '') +
          '<div style="font-size:10.5px;color:#64748B;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') + (award.cert_no ? (' &bull; ' + (isGu ? 'પ્રમાણપત્ર નં.: ' : 'Cert No.: ') + esc(award.cert_no)) : '') + '</div>' +
          '<div style="margin:26px auto 18px;display:inline-flex;align-items:center;justify-content:center;background:#B45309;color:#FFFFFF;padding:8px 32px;border-radius:999px;font-size:21px;font-weight:700;letter-spacing:0.5px;">🏆 ' + esc(certTitle) + '</div>' +
          '<div style="font-size:14.5px;color:#1E293B;line-height:2.15;margin:16px auto;max-width:610px;">' +
            (isGu
              ? ('આથી પ્રમાણિત કરવામાં આવે છે કે શૈક્ષણિક વર્ષ <strong>' + esc(ay) + '</strong> દરમિયાન<br/>' +
                 '<span style="display:inline-block;font-size:22px;font-weight:700;color:#1E3A5F;border-bottom:2px solid #B45309;padding:0 16px;margin:6px 0;">' + esc(stNm) + '</span>' +
                 (stdTxt ? ('<br/>(<strong>' + esc(stdTxt) + '</strong>)') : '') + '<br/>એ તા. <strong>' + esc(fmtDate(award.award_date)) + '</strong> ના રોજ યોજાયેલ <strong>' + esc(lvlLbl) + '</strong> ની<br/>' +
                 '<strong>' + esc(award.competition_name || '—') + '</strong> સ્પર્ધામાં ઉત્કૃષ્ટ પ્રદર્શન કરી<br/>' +
                 '<strong style="color:#0F766E;font-size:16.5px;">' + esc(rkLbl) + '</strong> પ્રાપ્ત કરેલ છે.<br/>શાળા પરિવાર તેમના ઉજ્જવળ ભવિષ્ય માટે હાર્દિક શુભેચ્છાઓ પાઠવે છે.')
              : ('This is to certify that during Academic Year <strong>' + esc(ay) + '</strong>,<br/>' +
                 '<span style="display:inline-block;font-size:22px;font-weight:700;color:#1E3A5F;border-bottom:2px solid #B45309;padding:0 16px;margin:6px 0;">' + esc(stNm) + '</span>' +
                 (stdTxt ? ('<br/>(<strong>' + esc(stdTxt) + '</strong>)') : '') + '<br/>participated in the <strong>' + esc(lvlLbl) + ' — ' + esc(award.competition_name || '—') + '</strong> held on <strong>' + esc(fmtDate(award.award_date)) + '</strong><br/>and achieved <strong style="color:#0F766E;font-size:16.5px;">' + esc(rkLbl) + '</strong>.<br/>We wish them continued excellence.')) +
          '</div>' +
        '</div>' +
        '<div>' +
          '<div style="display:flex;justify-content:space-between;align-items:flex-end;padding:0 24px;margin-top:34px;font-size:12px;font-weight:700;color:#1E3A5F;">' +
            '<div style="width:42%;text-align:center;">' +
              '<div style="height:36px;"></div>' +
              '<div style="border-top:1.5px solid #475569;padding-top:6px;">' + (isGu ? 'માર્ગદર્શક શિક્ષક' : 'Guide Teacher') +
                (guideStaff ? ('<div style="font-size:10.5px;font-weight:500;color:#475569;">' + esc(pickBi(guideStaff.name_en, guideStaff.name_gu)) + '</div>') : '') +
              '</div>' +
            '</div>' +
            '<div style="width:42%;text-align:center;">' +
              '<div style="height:36px;display:flex;align-items:center;justify-content:center;">' +
                (signUrl ? '<img src="' + signUrl + '" style="max-height:34px;max-width:130px;object-fit:contain;" />' : '') +
              '</div>' +
              '<div style="border-top:1.5px solid #475569;padding-top:6px;">' + esc(pDesig) +
                (pName ? ('<div style="font-size:10.5px;font-weight:500;color:#475569;">' + esc(pName) + '</div>') : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div style="margin-top:18px;font-size:10.5px;color:#64748B;">' + (isGu ? 'તારીખ: ' : 'Date: ') + esc(fmtDate(new Date().toISOString().slice(0, 10))) + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';

    await global.SS_PDF.renderPagesToPdf([{ label: certTitle, html: html }], global.SS_PDF.cleanFilename('Award_Certificate_' + stNm) + '.pdf', { orientation: 'portrait' });
  }

  /* ==========================================================================
     PART B: OMR SNAPGRADE (#16) — SHARED FIDUCIAL GEOMETRY & A4 PDFs
     ========================================================================== */
  function getOmrGridGeometry(questionCount, optionsCount) {
    const qCnt = Math.max(5, Math.min(100, parseInt(questionCount, 10) || 25));
    const oCnt = optionsCount === 5 ? 5 : 4;
    const cols = qCnt <= 50 ? 2 : (qCnt <= 75 ? 3 : 4);
    const rowsPerCol = Math.ceil(qCnt / cols);
    const frameW = 680;
    const frameH = 740;
    const fidSize = 18;
    const fidHalf = fidSize / 2;
    const spanW = frameW - fidSize;
    const spanH = frameH - fidSize;

    const padX = 28;
    const padTop = 30;
    const padBot = 24;
    const colGap = cols === 2 ? 32 : (cols === 3 ? 20 : 14);
    const innerW = frameW - padX * 2;
    const innerH = frameH - padTop - padBot;
    const colW = (innerW - colGap * (cols - 1)) / cols;
    const rowH = Math.min(34, innerH / Math.max(1, rowsPerCol));
    const bubbleD = Math.max(15, Math.min(22, Math.floor(Math.min(rowH - 6, (colW - 44) / (oCnt + 0.6)))));
    const bubbleR = bubbleD / 2;

    const bubbles = [];
    const optChars = ['A', 'B', 'C', 'D', 'E'].slice(0, oCnt);

    for (let q = 0; q < qCnt; q++) {
      const col = Math.floor(q / rowsPerCol);
      const row = q % rowsPerCol;
      const colLeft = padX + col * (colW + colGap);
      const cy = padTop + row * rowH + rowH / 2;
      const qNumW = 30;
      const optsStartX = colLeft + qNumW + 8;
      const optsAvailW = colW - qNumW - 14;
      const stepX = optsAvailW / oCnt;

      for (let o = 0; o < oCnt; o++) {
        const cx = optsStartX + stepX * o + stepX / 2;
        const u = (cx - fidHalf) / spanW;
        const v = (cy - fidHalf) / spanH;
        bubbles.push({
          qIdx: q,
          optIdx: o,
          optChar: optChars[o],
          xPx: cx,
          yPx: cy,
          col: col,
          row: row,
          qLabelX: colLeft + 2,
          u: u,
          v: v,
          rU: bubbleR / spanW,
          rV: bubbleR / spanH
        });
      }
    }

    return {
      qCnt: qCnt, oCnt: oCnt, optChars: optChars, cols: cols, rowsPerCol: rowsPerCol,
      frameW: frameW, frameH: frameH, fidSize: fidSize, bubbleD: bubbleD, rowH: rowH, colW: colW, bubbles: bubbles
    };
  }

  function buildOmrSheetPageHtml(test, stu, clsLabel, subLabel, school, lang, logoUrl, compactHalf) {
    const { esc, pickBi } = global.SS_I18N;
    const isGu = lang === 'gu';
    const sName = pickBi(school.school_name_en, school.school_name_gu, isGu ? 'શાળાનું નામ' : 'School Name');
    const geom = getOmrGridGeometry(test.question_count, test.options_count);
    const scaleY = compactHalf ? 0.43 : 1;
    const scaleX = compactHalf ? 0.94 : 1;
    const frameW = Math.round(geom.frameW * scaleX);
    const frameH = Math.round(geom.frameH * scaleY);
    const fidS = compactHalf ? 12 : geom.fidSize;
    const bD = compactHalf ? Math.max(12, Math.round(geom.bubbleD * 0.72)) : geom.bubbleD;

    const stName = stu ? (isGu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu)) : '';
    const rollTxt = stu ? (stu.roll_no || '') : '';
    const grTxt = stu ? (stu.gr_no || '') : '';

    let qHtml = '';
    for (let q = 0; q < geom.qCnt; q++) {
      const qBubs = geom.bubbles.filter(function (b) { return b.qIdx === q; });
      if (!qBubs.length) continue;
      const yPx = Math.round(qBubs[0].yPx * scaleY);
      const xLbl = Math.round(qBubs[0].qLabelX * scaleX);
      qHtml += '<div style="position:absolute;left:' + xLbl + 'px;top:' + (yPx - Math.round(bD / 2)) + 'px;width:28px;height:' + bD + 'px;display:flex;align-items:center;justify-content:flex-end;font-size:' + (compactHalf ? '9px' : '11px') + ';font-weight:700;color:#0F172A;padding-right:4px;">' + (q + 1) + '.</div>';
      qBubs.forEach(function (b) {
        const cx = Math.round(b.xPx * scaleX);
        const cy = Math.round(b.yPx * scaleY);
        qHtml += '<div style="position:absolute;left:' + (cx - Math.round(bD / 2)) + 'px;top:' + (cy - Math.round(bD / 2)) + 'px;width:' + bD + 'px;height:' + bD + 'px;border-radius:999px;border:1.5px solid #0F172A;display:flex;align-items:center;justify-content:center;font-size:' + (compactHalf ? '7.5px' : '9.5px') + ';font-weight:700;color:#334155;background:#FFFFFF;box-sizing:border-box;">' + b.optChar + '</div>';
      });
    }

    const fidStyle = 'position:absolute;width:' + fidS + 'px;height:' + fidS + 'px;background:#000000;';
    const fiducials =
      '<div style="' + fidStyle + 'left:0;top:0;"></div>' +
      '<div style="' + fidStyle + 'right:0;top:0;"></div>' +
      '<div style="' + fidStyle + 'left:0;bottom:0;"></div>' +
      '<div style="' + fidStyle + 'right:0;bottom:0;"></div>';

    const headerHtml =
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:2px solid #1E3A5F;padding-bottom:' + (compactHalf ? '4px' : '8px') + ';margin-bottom:' + (compactHalf ? '5px' : '9px') + ';">' +
        (logoUrl && !compactHalf ? '<img src="' + logoUrl + '" style="width:42px;height:42px;object-fit:contain;border:1px solid #CBD5E1;border-radius:6px;padding:2px;" />' : '') +
        '<div style="flex:1;text-align:center;">' +
          '<div style="font-size:' + (compactHalf ? '12.5px' : '15.5px') + ';font-weight:700;color:#1E3A5F;line-height:1.2;">' + esc(sName) + '</div>' +
          '<div style="font-size:' + (compactHalf ? '9.5px' : '11px') + ';font-weight:700;color:#0F766E;margin-top:2px;">' + esc(test.title || 'MCQ OMR Test') + ' &bull; ' + esc(clsLabel) + (subLabel ? (' &bull; ' + esc(subLabel)) : '') + ' &bull; ' + esc(fmtDate(test.test_date)) + '</div>' +
        '</div>' +
        '<div style="text-align:right;font-size:' + (compactHalf ? '8.5px' : '9.5px') + ';font-weight:700;color:#334155;border:1px solid #94A3B8;border-radius:6px;padding:3px 7px;background:#F8FAFC;">' +
          '<div>Q: ' + geom.qCnt + '</div><div>' + (isGu ? 'ગુણ: ' : 'Marks: ') + (Math.round(geom.qCnt * (Number(test.marks_per_q) || 1) * 10) / 10) + '</div>' +
        '</div>' +
      '</div>';

    const stuBoxHtml =
      '<div style="display:grid;grid-template-columns:2.4fr 1fr 1fr 1fr;gap:8px;border:1.2px solid #334155;border-radius:7px;padding:' + (compactHalf ? '4px 8px' : '7px 11px') + ';margin-bottom:' + (compactHalf ? '5px' : '10px') + ';font-size:' + (compactHalf ? '9.2px' : '10.5px') + ';background:#F8FAFC;">' +
        '<div><strong>' + (isGu ? 'વિદ્યાર્થીનું નામ: ' : 'Student Name: ') + '</strong>' + (stName ? ('<span style="font-weight:700;color:#0F172A;">' + esc(stName) + '</span>') : '______________________') + '</div>' +
        '<div><strong>' + (isGu ? 'રોલ નં.: ' : 'Roll: ') + '</strong>' + (rollTxt ? ('<strong>' + esc(rollTxt) + '</strong>') : '_______') + '</div>' +
        '<div><strong>GR: </strong>' + (grTxt ? ('<strong>' + esc(grTxt) + '</strong>') : '_______') + '</div>' +
        '<div><strong>' + (isGu ? 'મેળવેલ ગુણ: ' : 'Score: ') + '</strong>_____/' + (Math.round(geom.qCnt * (Number(test.marks_per_q) || 1) * 10) / 10) + '</div>' +
      '</div>';

    const instrHtml = compactHalf ? '' :
      '<div style="font-size:9px;color:#475569;text-align:center;margin-bottom:8px;">' +
        (isGu ? 'સૂચના: સાચા વિકલ્પનું વર્તુળ કાળી કે ભૂરી પેનથી પૂરેપૂરું ઘાટું કરો (●). ચારેય ખૂણાના કાળા ચોરસ સ્કેનિંગ માટે છે — તેના પર લીટા ન કરવા.' : 'Instruction: Completely darken the correct circle (●) with black/blue pen. Keep the 4 corner black squares clean for camera scanning.') +
      '</div>';

    return '<div style="display:flex;flex-direction:column;align-items:center;">' +
      '<div style="width:100%;">' + headerHtml + stuBoxHtml + instrHtml + '</div>' +
      '<div style="position:relative;width:' + frameW + 'px;height:' + frameH + 'px;border:1px dashed #CBD5E1;background:#FFFFFF;">' +
        fiducials + qHtml +
      '</div>' +
      (compactHalf ? '' : '<div style="width:100%;display:flex;justify-content:space-between;margin-top:12px;font-size:9.5px;font-weight:700;color:#334155;padding:0 12px;"><span>' + (isGu ? 'વિદ્યાર્થીની સહી: __________________' : 'Student Sign: __________________') + '</span><span>' + (isGu ? 'શિક્ષકની સહી: __________________' : 'Teacher Sign: __________________') + '</span></div>') +
    '</div>';
  }

  async function exportOmrBlankSheetPdf(test, clsLabel, subLabel, school, lang, twoInOne) {
    const isGu = lang === 'gu';
    const { logoUrl } = await loadBranding(school);
    const useTwo = Boolean(twoInOne) && (Number(test.question_count) || 25) <= 30;
    let html = '';
    if (useTwo) {
      const half = buildOmrSheetPageHtml(test, null, clsLabel, subLabel, school, lang, logoUrl, true);
      html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:14px 24px;justify-content:space-between;">' +
        half +
        '<div style="border-top:1.5px dashed #64748B;margin:6px 0;text-align:center;font-size:9px;color:#64748B;">✂ ' + (isGu ? 'અહીંથી કાપો' : 'Cut Here') + '</div>' +
        half +
      '</div></div>';
    } else {
      html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:20px 26px;">' +
        buildOmrSheetPageHtml(test, null, clsLabel, subLabel, school, lang, logoUrl, false) +
      '</div></div>';
    }
    await global.SS_PDF.renderPagesToPdf([{ label: 'OMR Sheet', html: html }], global.SS_PDF.cleanFilename('OMR_Blank_' + (test.title || 'Test') + (useTwo ? '_2in1' : '')) + '.pdf', { orientation: 'portrait' });
  }

  async function exportOmrClassPackPdf(test, students, clsLabel, subLabel, school, lang) {
    const { logoUrl } = await loadBranding(school);
    const list = (students || []).length ? students : [null];
    const pages = list.map(function (stu) {
      return {
        label: 'OMR Sheet',
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:20px 26px;">' +
          buildOmrSheetPageHtml(test, stu, clsLabel, subLabel, school, lang, logoUrl, false) +
        '</div></div>'
      };
    });
    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('OMR_ClassPack_' + (test.title || 'Test')) + '.pdf', { orientation: 'portrait' });
  }

  async function exportOmrScoreboardPdf(test, results, clsLabel, subLabel, school, lang) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const sorted = (results || []).slice().sort(function (a, b) {
      return (Number(b.score) || 0) - (Number(a.score) || 0);
    });
    const maxScore = Math.round((Number(test.question_count) || 25) * (Number(test.marks_per_q) || 1) * 10) / 10;
    const avgPct = sorted.length ? Math.round((sorted.reduce(function (s, r) { return s + (Number(r.percentage) || 0); }, 0) / sorted.length) * 10) / 10 : 0;
    const subtitle = (isGu ? 'OMR એકમ કસોટી પરિણામ પત્રક — ' : 'OMR UNIT TEST SCOREBOARD — ') + (test.title || '');
    const subMeta = clsLabel + (subLabel ? (' • ' + subLabel) : '') + ' • ' + fmtDate(test.test_date) + ' • ' + (isGu ? 'સરેરાશ: ' : 'Avg: ') + avgPct + '%';
    const chunks = paginate(sorted, 18);

    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.length ? chunk.map(function (r, i) {
        const rank = idx * 18 + i + 1;
        return '<tr>' +
          '<td>' + cell(String(rank), '', 'font-size:8.8px;font-weight:700;min-height:24px;') + '</td>' +
          '<td>' + cell(esc(r.roll_no || '—'), '', 'font-size:8.8px;min-height:24px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(r.student_name || '—') + '</strong>', 'pdf-cell-left', 'font-size:9px;min-height:24px;') + '</td>' +
          '<td>' + cell(String(r.correct_count || 0), '', 'font-size:8.8px;color:#15803D;font-weight:700;min-height:24px;') + '</td>' +
          '<td>' + cell(String(r.wrong_count || 0), '', 'font-size:8.8px;color:#BE123C;min-height:24px;') + '</td>' +
          '<td>' + cell(String(r.blank_count || 0), '', 'font-size:8.8px;color:#64748B;min-height:24px;') + '</td>' +
          '<td>' + cell('<strong>' + r.score + ' / ' + maxScore + '</strong>', '', 'font-size:9px;color:#1E3A5F;min-height:24px;') + '</td>' +
          '<td>' + cell('<strong>' + r.percentage + '%</strong>', '', 'font-size:9px;color:' + (Number(r.percentage) >= 35 ? '#0F766E' : '#BE123C') + ';min-height:24px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8">' + cell(isGu ? 'હજુ કોઈ વિદ્યાર્થીનું મૂલ્યાંકન થયું નથી.' : 'No evaluated sheets yet.', '', 'min-height:36px;color:#64748B;') + '</tr>';

      return {
        label: subtitle,
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 22px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, true) +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:7%;">' + cell(isGu ? 'ક્રમ' : 'Rank', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'રોલ' : 'Roll', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:32%;">' + cell(isGu ? 'વિદ્યાર્થીનું નામ' : 'Student Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'સાચા' : 'Right', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'ખોટા' : 'Wrong', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'ખાલી' : 'Blank', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:14%;">' + cell(isGu ? 'મેળવેલ ગુણ' : 'Score', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:11%;">' + cell('%', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + body + '</tbody></table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'વિષય શિક્ષક સહી' : 'Subject Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('OMR_Scoreboard_' + (test.title || 'Test')) + '.pdf', { orientation: 'portrait' });
  }

  async function exportOmrItemAnalysisPdf(test, results, clsLabel, subLabel, school, lang) {
    const { esc } = global.SS_I18N;
    const isGu = lang === 'gu';
    const { logoUrl, signUrl } = await loadBranding(school);
    const qCnt = Number(test.question_count) || 25;
    const key = Array.isArray(test.answer_key) ? test.answer_key : [];
    const totalRes = (results || []).length;
    const items = [];
    for (let q = 0; q < qCnt; q++) {
      let c = 0, w = 0, bl = 0;
      const dist = { A: 0, B: 0, C: 0, D: 0, E: 0 };
      const k = (key[q] || '').toUpperCase();
      (results || []).forEach(function (r) {
        const resp = (Array.isArray(r.responses) ? (r.responses[q] || '') : '').toUpperCase();
        if (dist[resp] !== undefined) dist[resp]++;
        if (!resp) bl++;
        else if (k && resp === k) c++;
        else w++;
      });
      const pct = totalRes ? Math.round((c / totalRes) * 100) : 0;
      items.push({ q: q + 1, key: k || '—', c: c, w: w, bl: bl, pct: pct, dist: dist });
    }

    const subtitle = (isGu ? 'OMR પ્રશ્નવાર મુશ્કેલી વિશ્લેષણ — ' : 'OMR QUESTION-WISE ITEM ANALYSIS — ') + (test.title || '');
    const subMeta = clsLabel + (subLabel ? (' • ' + subLabel) : '') + ' • ' + (isGu ? 'તપાસેલ પેપર: ' : 'Papers: ') + totalRes;
    const chunks = paginate(items, 20);
    const pages = chunks.map(function (chunk, idx) {
      const body = chunk.map(function (it) {
        const diff = it.pct >= 75 ? (isGu ? 'સરળ' : 'Easy') : (it.pct >= 40 ? (isGu ? 'મધ્યમ' : 'Medium') : (isGu ? 'કઠિન (પુનરાવર્તન)' : 'Hard (Revise)'));
        const diffCol = it.pct >= 75 ? '#15803D' : (it.pct >= 40 ? '#B45309' : '#BE123C');
        return '<tr>' +
          '<td>' + cell('Q' + it.q, '', 'font-size:8.6px;font-weight:700;min-height:22px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(it.key) + '</strong>', '', 'font-size:8.8px;color:#1E3A5F;min-height:22px;') + '</td>' +
          '<td>' + cell(String(it.c), '', 'font-size:8.6px;color:#15803D;font-weight:700;min-height:22px;') + '</td>' +
          '<td>' + cell(String(it.w), '', 'font-size:8.6px;color:#BE123C;min-height:22px;') + '</td>' +
          '<td>' + cell(String(it.bl), '', 'font-size:8.6px;color:#64748B;min-height:22px;') + '</td>' +
          '<td>' + cell('A:' + it.dist.A + ' B:' + it.dist.B + ' C:' + it.dist.C + ' D:' + it.dist.D + (test.options_count === 5 ? (' E:' + it.dist.E) : ''), '', 'font-size:8.2px;min-height:22px;') + '</td>' +
          '<td>' + cell('<strong>' + it.pct + '%</strong>', '', 'font-size:8.8px;color:' + diffCol + ';min-height:22px;') + '</td>' +
          '<td>' + cell('<strong style="color:' + diffCol + ';">' + esc(diff) + '</strong>', '', 'font-size:8.4px;min-height:22px;') + '</td>' +
        '</tr>';
      }).join('');

      return {
        label: subtitle,
        html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 22px;">' +
          '<div>' +
            docHeaderHtml(school, lang, subtitle, subMeta, logoUrl, true) +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:7%;">' + cell('Q#', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:8%;">' + cell(isGu ? 'સાચો' : 'Key', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'સાચા' : 'Right', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'ખોટા' : 'Wrong', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(isGu ? 'ખાલી' : 'Blank', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:28%;">' + cell(isGu ? 'વિકલ્પ વિતરણ' : 'Option Split', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:11%;">' + cell(isGu ? 'ચોકસાઈ %' : 'Acc %', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
              '<th style="width:19%;">' + cell(isGu ? 'સ્તર' : 'Difficulty', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + body + '</tbody></table>' +
          '</div>' +
          sigFooterHtml(school, lang, signUrl, isGu ? 'વિષય શિક્ષક સહી' : 'Subject Teacher Sign', (isGu ? 'પેજ ' : 'Page ') + (idx + 1) + ' / ' + chunks.length) +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('OMR_ItemAnalysis_' + (test.title || 'Test')) + '.pdf', { orientation: 'portrait' });
  }

  global.SS_P11_PDF = {
    CAT_GU, CAT_EN, LVL_GU, LVL_EN, RANK_GU, RANK_EN,
    getOmrGridGeometry,
    exportActivitiesRegisterPdf,
    exportAwardsRegisterPdf,
    exportAwardCertificatePdf,
    exportOmrBlankSheetPdf,
    exportOmrClassPackPdf,
    exportOmrScoreboardPdf,
    exportOmrItemAnalysisPdf
  };
})(window);
