/* ==========================================================================
   SHALA PRAVAS (SCHOOL TOURS) A4 PDF GENERATOR — v2.6.0 (PHASE 1)
   Aligned with Gujarat Education Dept. GR ED/Miss/e-file/3/2024/4381/CHH (24/10/2024).
   Uses SS_PDF.renderPagesToPdf & SS_PHOTOS.getAssetDataUrl.
   Strict flexbox vertical/horizontal alignment via .pdf-cell. ZERO UI credits.
   ========================================================================== */
(function (global) {
  'use strict';

  const STATE_GR_REF = 'ED/Miss/e-file/3/2024/4381/CHH, તા.૨૪/૧૦/૨૦૨૪';
  const COMMISSIONER_REF = 'માધ્ય/ઘ-૩/૨૦૨૪/૧૦૪૧૨-૪૪૭, તા.૨૪/૧૦/૨૦૨૪';
  const DEFAULT_DEO_REF = 'જિ.શિ.અ. કચેરીના પત્રક્રમાંક: મા.વિ.૩-૪/પ્રવાસ/૨૦૨૪-૨૫/૨૭૦૮૮, તા.૦૯/૧૧/૨૦૨૪';
  const DEO_8PAGE_IDS = [
    'forwarding_letter',
    'parishisht_1',
    'student_list',
    'teacher_duties',
    'cert_parent_consent',
    'cert_gr_compliance',
    'cert_fire_safety',
    'cert_id_cards'
  ];

  const FIRST_AID_ITEMS = [
    'બેન્ડેજ પટ્ટી (Crepe Bandage) અને સ્ટરાઇલ ગોઝ પેડ',
    'એન્ટિસેપ્ટિક લોશન (Dettol / Savlon) અને કોટન રોલ',
    'બેન્ડ-એઇડ સ્ટ્રીપ્સ (વિવિધ સાઈઝ) અને મેડિકલ ટેપ',
    'ORS પાઉડર પેકેટ્સ અને ગ્લુકોઝ પાઉડર (પૂરતા પ્રમાણમાં)',
    'ઉલટી / ચક્કર માટેની પ્રાથમિક દવા (તબીબી સલાહ મુજબ)',
    'તાવ, માથાના દુખાવા અને પેટના દુખાવાની પ્રાથમિક ગોળીઓ',
    'ડિજિટલ થર્મોમીટર, નાની કાતર અને હેન્ડ સેનિટાઇઝર',
    'બરફનો પેક / પેઇન રિલીફ સ્પ્રે (મચકોડ માટે)',
    'પીવાના સ્વચ્છ પાણીનો વધારાનો જથ્થો અને ડિસ્પોઝેબલ ગ્લાસ',
    'શાળાની વિદ્યાર્થી યાદી, વાલી મોબાઈલ નંબર અને ૧૦૮ / ૧૧૨ હેલ્પલાઇન નોંધ'
  ];

  const DOC_CATALOG = [
    { id: 'forwarding_letter',   official: true,  defaultOn: true,  titleGu: '૧. DEO મંજુરી દરખાસ્ત પત્ર (સત્તાવાર ૧૪-મુદ્દા કોષ્ટક)',         titleEn: '1. DEO Approval Proposal Letter (14-Point Table)' },
    { id: 'parishisht_1',        official: true,  defaultOn: true,  titleGu: '૨. પરિશિષ્ટ-૧ : ૧૪-મુદ્દા સત્તાવાર ચેકલીસ્ટ (પેજ નં. સાથે)',    titleEn: '2. Parishisht-1: 14-Point Official Checklist' },
    { id: 'student_list',        official: true,  defaultOn: true,  titleGu: '૩. પ્રવાસમાં જોડાનાર વિદ્યાર્થીઓની યાદી (ધોરણવાર સારાંશ સાથે)', titleEn: '3. Participating Students List (Std Summary)' },
    { id: 'teacher_duties',      official: true,  defaultOn: true,  titleGu: '૪. પ્રવાસમાં જોડાનાર શૈક્ષણિક સ્ટાફની વિગત (૧૫:૧ પ્રમાણ)',      titleEn: '4. Escort Teaching Staff Sheet (15:1 Ratio)' },
    { id: 'cert_parent_consent', official: true,  defaultOn: true,  titleGu: '૫. પ્રમાણપત્ર — વાલી બેઠક અને સંમતિપત્રક શાળા કક્ષાએ છે',      titleEn: '5. Certificate — Parent Meeting & Consent' },
    { id: 'cert_gr_compliance',  official: true,  defaultOn: true,  titleGu: '૬. પ્રમાણપત્ર — તા.૨૪/૧૦/૨૦૨૪ ઠરાવના ચુસ્ત પાલનની બાંહેધરી',  titleEn: '6. Certificate — 24/10/2024 GR Compliance' },
    { id: 'cert_fire_safety',    official: true,  defaultOn: true,  titleGu: '૭. પ્રમાણપત્ર — વાહનમાં ફાયર સેફ્ટીના સાધનો ઉપલબ્ધ છે',         titleEn: '7. Certificate — Bus Fire Safety Equipment' },
    { id: 'cert_id_cards',       official: true,  defaultOn: true,  titleGu: '૮. પ્રમાણપત્ર — તમામ સ્ટાફ તથા વિદ્યાર્થીઓ પાસે ઓળખકાર્ડ છે',   titleEn: '8. Certificate — Staff & Student ID Cards' },
    { id: 'smc_tharaav',         official: true,  defaultOn: true,  titleGu: 'વધારાનું: SMC / SMDC / શાળા મંડળ ઠરાવ નમૂનો',                   titleEn: 'Extra: SMC / SMDC Resolution Copy' },
    { id: 'route_schedule',      official: true,  defaultOn: true,  titleGu: 'વધારાનું: શૈક્ષણિક પ્રવાસનો પ્રતિદિન (Day-to-Day) કાર્યક્રમ',   titleEn: 'Extra: Day-to-Day Tour Route Schedule' },
    { id: 'police_letter',       official: true,  defaultOn: true,  titleGu: 'વધારાનું: સ્થાનિક પોલીસ સ્ટેશનને આગોતરી જાણ પત્ર',              titleEn: 'Extra: Local Police Station Intimation Letter' },
    { id: 'rto_letter',          official: true,  defaultOn: true,  titleGu: 'વધારાનું: પ્રાદેશિક વાહન વ્યવહાર કચેરી (RTO) ને જાણ પત્ર',      titleEn: 'Extra: Regional Transport Office (RTO) Letter' },
    { id: 'ticket_age_list',     official: false, defaultOn: false, titleGu: 'વૈકલ્પિક: ટિકિટ કાઉન્ટર — ઉંમર મુજબ વિદ્યાર્થી યાદી',           titleEn: 'Optional: Ticket Counter Age-Bracket List' },
    { id: 'parent_consent',      official: false, defaultOn: false, titleGu: 'વૈકલ્પિક: વાલી સંમતિ અને બાંહેધરી પત્ર (2-Up Prefilled)',       titleEn: 'Optional: 2-Up Prefilled Parent Consent Forms' },
    { id: 'first_aid_kit',       official: false, defaultOn: false, titleGu: 'વૈકલ્પિક: પ્રાથમિક સારવાર અને ફર્સ્ટ-એઇડ કિટ ચેકલિસ્ટ',        titleEn: 'Optional: First-Aid Kit Checklist' },
    { id: 'driver_undertaking',  official: false, defaultOn: false, titleGu: 'વૈકલ્પિક: વાહન અને ડ્રાઇવર સુરક્ષા બાંહેધરી પત્રક',              titleEn: 'Optional: Vehicle & Driver Undertaking' }
  ];

  function esc(v) { return global.SS_I18N ? global.SS_I18N.esc(v) : String(v == null ? '' : v); }
  function pickBi(en, gu, fb) { return global.SS_I18N ? global.SS_I18N.pickBi(en, gu, fb) : (gu || en || fb || ''); }

  function toGuDigits(val) {
    const map = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];
    return String(val == null ? '' : val).replace(/\d/g, function (d) { return map[Number(d)]; });
  }

  function fmtDateIN(iso) {
    const s = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '—';
    const p = s.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function calcDays(fromIso, toIso) {
    if (!fromIso) return 1;
    const f = String(fromIso).slice(0, 10).split('-').map(Number);
    const t = String(toIso || fromIso).slice(0, 10).split('-').map(Number);
    if (f.length !== 3 || t.length !== 3) return 1;
    const d1 = Date.UTC(f[0], f[1] - 1, f[2]);
    const d2 = Date.UTC(t[0], t[1] - 1, t[2]);
    return Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
  }

  function calcAgeYears(dobIso, refIso) {
    const d = String(dobIso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
    const bp = d.split('-').map(Number);
    const r = String(refIso || new Date().toISOString().slice(0, 10)).slice(0, 10);
    const rp = /^\d{4}-\d{2}-\d{2}$/.test(r) ? r.split('-').map(Number) : [new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()];
    let age = rp[0] - bp[0];
    if (rp[1] < bp[1] || (rp[1] === bp[1] && rp[2] < bp[2])) age--;
    return age >= 0 && age <= 100 ? age : null;
  }

  function getScopeGu(scope) {
    if (scope === 'out-of-state') return 'રાજ્ય બહારનો પ્રવાસ';
    if (scope === 'foreign') return 'વિદેશ પ્રવાસ';
    return 'રાજ્યમાં (ગુજરાત અંદર)';
  }

  function getModeGu(mode) {
    if (mode === 'govt-bus') return 'સરકારી બસ (ST)';
    if (mode === 'rail') return 'રેલવે';
    if (mode === 'air') return 'વિમાન';
    return 'ખાનગી બસ (ટ્રાવેલ્સ)';
  }

  function getGovBody(type) {
    if (type === 'smdc') return { short: 'SMDC', full: 'શાળા વ્યવસ્થાપન અને વિકાસ સમિતિ (SMDC)', chair: 'અધ્યક્ષશ્રી, SMDC' };
    if (type === 'trust') return { short: 'શાળા મંડળ', full: 'શાળા સંચાલક મંડળ', chair: 'પ્રમુખ / મંત્રીશ્રી, શાળા મંડળ' };
    return { short: 'SMC', full: 'શાળા વ્યવસ્થાપન સમિતિ (SMC)', chair: 'અધ્યક્ષશ્રી, SMC' };
  }

  function getDefaultAddressee(scope, district) {
    const dist = district || '________';
    if (scope === 'out-of-state') {
      return 'કમિશ્નરશ્રી શાળાઓની કચેરી,\nવિદ્યા સમીક્ષા કેન્દ્ર, બીજો માળ,\nસેક્ટર-૧૯, ગાંધીનગર';
    }
    if (scope === 'foreign') {
      return 'શિક્ષણ વિભાગ,\nસચિવાલય,\nગાંધીનગર';
    }
    return 'જિલ્લા શિક્ષણાધિકારીશ્રી,\nજિલ્લા શિક્ષણાધિકારીની કચેરી,\nજિલ્લો: ' + dist;
  }

  function cell(inner, cls, sty) {
    return '<div class="pdf-cell ' + (cls || '') + '" style="' + (sty || '') + '">' + inner + '</div>';
  }

  function fmtRangeGu(r) {
    if (!r) return '—';
    return r.start === r.end ? toGuDigits(r.start) : (toGuDigits(r.start) + ' થી ' + toGuDigits(r.end));
  }

  async function loadBranding(school) {
    const logoUrl = (school && school.logo_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school && school.principal_sign_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    const saraswatiUrl = (global.SS_OPS_PDF && typeof global.SS_OPS_PDF.getSaraswatiDataUrl === 'function')
      ? await global.SS_OPS_PDF.getSaraswatiDataUrl()
      : './assets/saraswati.png';
    return { logoUrl: logoUrl, signUrl: signUrl, saraswatiUrl: saraswatiUrl };
  }

  function letterheadHtml(ctx, showOutward) {
    const sc = ctx.school || {};
    const pm = ctx.pm || {};
    const sName = sc.school_name_gu || sc.school_name_en || 'શાળાનું નામ';
    const addr = sc.address_gu || sc.address_en || sc.subtitle_gu || sc.subtitle_en || '';
    const meta = [
      sc.udise_code ? ('UDISE: ' + sc.udise_code) : '',
      sc.gseb_index_no ? ('Index: ' + sc.gseb_index_no) : '',
      ctx.taluka ? ('તાલુકો: ' + ctx.taluka) : '',
      ctx.district ? ('જિલ્લો: ' + ctx.district) : ''
    ].filter(Boolean).join(' &bull; ');
    const iconH = addr ? '56px' : '48px';
    const leftLogoSlot = ctx.logoUrl
      ? '<img src="' + ctx.logoUrl + '" style="height:' + iconH + ';width:' + iconH + ';object-fit:contain;flex-shrink:0;" />'
      : '<div style="width:' + iconH + ';flex-shrink:0;"></div>';
    const rightIconSlot = '<img src="' + (ctx.saraswatiUrl || './assets/saraswati.png') + '" style="height:' + iconH + ';width:auto;max-width:' + iconH + ';object-fit:contain;flex-shrink:0;" />';

    return (
      '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:22px;border-bottom:2px solid #1E3A5F;padding:0 22px 7px;margin-bottom:8px;">' +
        leftLogoSlot +
        '<div style="flex:1;text-align:center;padding:0 10px;">' +
          '<div style="font-size:15.5px;font-weight:700;color:#1E3A5F;line-height:1.18;">' + esc(sName) + '</div>' +
          (addr ? '<div style="font-size:9.3px;color:#475569;margin-top:2px;">' + esc(addr) + '</div>' : '') +
          (meta ? '<div style="font-size:9.2px;font-weight:600;color:#334155;margin-top:2px;">' + esc(meta) + '</div>' : '') +
        '</div>' +
        rightIconSlot +
      '</div>' +
      (showOutward
        ? ('<div style="display:flex;justify-content:space-between;font-size:9.6px;font-weight:600;color:#1E293B;margin-bottom:7px;">' +
            '<span>જાવક નં.: <strong>' + esc(pm.outwardNo || '________') + '</strong></span>' +
            '<span>તારીખ: <strong>' + esc(fmtDateIN(pm.outwardDate)) + '</strong></span>' +
          '</div>')
        : '')
    );
  }

  function docBannerHtml(title) {
    return '<div style="text-align:center;margin-bottom:9px;"><div style="display:inline-flex;align-items:center;justify-content:center;padding:4px 16px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10.5px;font-weight:700;">' + esc(title) + '</div></div>';
  }

  function signFooterHtml(ctx, leftLabel, pageNum, totalPages) {
    const sc = ctx.school || {};
    const pName = sc.principal_name_gu || sc.principal_name_en || '';
    const pDesig = sc.principal_desig_gu || 'આચાર્યશ્રી સહી સિક્કો';
    return (
      '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:14px;padding-top:8px;border-top:1px dashed #94A3B8;margin-top:10px;">' +
        '<div style="text-align:center;min-width:165px;">' +
          '<div style="height:28px;"></div>' +
          '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.4px;font-weight:700;color:#1E3A5F;">' + esc(leftLabel || ('સ્થળ: ' + (ctx.taluka || ctx.district || '________'))) + '</div>' +
        '</div>' +
        '<div style="font-size:8.8px;color:#64748B;font-weight:600;text-align:center;">' + (pageNum && totalPages ? ('પેજ ' + toGuDigits(pageNum) + ' / ' + toGuDigits(totalPages)) : '') + '</div>' +
        '<div style="text-align:center;min-width:185px;">' +
          '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' +
            (ctx.signUrl ? '<img src="' + ctx.signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') +
          '</div>' +
          '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.4px;font-weight:700;color:#1E3A5F;">' + esc(pDesig) + (pName ? (' (' + esc(pName) + ')') : '') + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function wrapPortraitPage(bodyHtml, footerHtml) {
    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 22px;display:flex;flex-direction:column;justify-content:space-between;">' +
      '<div>' + bodyHtml + '</div>' + footerHtml + '</div></div>';
  }

  /* ==================== 1. FORWARDING LETTER (EXACT 14-POINT DEO PROPOSAL) ==================== */
  function buildForwardingLetter(ctx) {
    const td = ctx.td;
    const pm = ctx.pm;
    const sc = ctx.school || {};
    const sName = sc.school_name_gu || sc.school_name_en || '—';
    const sType = pm.schoolType || 'સરકારી';
    const days = calcDays(ctx.tour.from_date, ctx.tour.to_date);
    const venuesStr = (td.venues || []).join(', ') || ctx.tour.tour_title || '—';
    const conv = ctx.leadStaff;
    const convStr = conv ? (conv.name + (conv.mobile ? (' (મો. ' + conv.mobile + ')') : '')) : (sc.principal_name_gu || '—');
    const princName = sc.principal_name_gu || sc.principal_name_en || '—';
    const princMob = pm.principalMobile || sc.phone || '';
    const princStr = princName + (princMob ? (' (મો. ' + princMob + ')') : '');
    const busTypeStr = ctx.buses.length
      ? Array.from(new Set(ctx.buses.map(function (b) { return getModeGu(b.mode) + (b.regNo ? (' — ' + b.regNo) : ''); }))).join(' ; ')
      : 'સરકારી / ખાનગી બસ';
    const busCapStr = ctx.buses.length
      ? ctx.buses.map(function (b) { return toGuDigits(b.capacity || 0) + ' સીટ' + (ctx.buses.length > 1 && b.regNo ? (' (' + b.regNo + ')') : ''); }).join(' ; ')
      : '—';
    const addrLines = String(pm.deoAddressee || ('પ્રતિ,\n' + getDefaultAddressee(td.tourScope, ctx.district)))
      .split('\n').map(esc).join('<br/>');
    const deoRef = pm.deoRefNo || DEFAULT_DEO_REF;
    const dtStr = 'તા. ' + fmtDateIN(ctx.tour.from_date) + (ctx.tour.to_date && ctx.tour.to_date !== ctx.tour.from_date ? (' થી તા. ' + fmtDateIN(ctx.tour.to_date)) : '');

    const rows = [
      ['૧',  'શાળાનું નામ', sName],
      ['૨',  'તાલુકો', (ctx.taluka || '—') + (ctx.district ? (', જિ. ' + ctx.district) : '')],
      ['૩',  'શાળાનો યુ-ડાયસ કોડ (UDISE)', sc.udise_code || '—'],
      ['૪',  'શાળાનો પ્રકાર', sType],
      ['૫',  'પ્રવાસનો પ્રકાર (રાજ્યમાં / રાજ્ય બહાર / વિદેશ)', getScopeGu(td.tourScope)],
      ['૬',  'પ્રવાસની તારીખ', dtStr],
      ['૭',  'પ્રવાસના કુલ દિવસો', toGuDigits(days) + ' દિવસ'],
      ['૮',  'પ્રવાસના સ્થળો', venuesStr],
      ['૯',  'પ્રવાસ કન્વીનરનું નામ, મોબાઈલ નંબર', convStr],
      ['૧૦', 'આચાર્યનું નામ, મોબાઈલ નંબર', princStr],
      ['૧૧', 'પ્રવાસમાં જનાર બાળકોની સંખ્યા', 'કુલ ' + toGuDigits(ctx.students.length) + ' (કુમાર: ' + toGuDigits(ctx.boysCount) + ', કન્યા: ' + toGuDigits(ctx.girlsCount) + ')'],
      ['૧૨', 'પ્રવાસમાં જનાર શિક્ષકોની સંખ્યા', 'કુલ ' + toGuDigits(ctx.staff.length) + (ctx.femaleStaffCount > 0 ? (' (મહિલા એસ્કોર્ટ: ' + toGuDigits(ctx.femaleStaffCount) + ')') : '')],
      ['૧૩', 'પ્રવાસમાં કરેલ બસ (સરકારી / ખાનગી)', busTypeStr],
      ['૧૪', 'પ્રવાસમાં જનાર બસની સીટીંગ કેપેસીટી', busCapStr]
    ];

    const body =
      letterheadHtml(ctx, true) +
      '<div style="font-size:10.3px;font-weight:600;line-height:1.42;margin-bottom:6px;">' + addrLines + '</div>' +
      '<div style="font-size:10px;line-height:1.45;margin-bottom:6px;padding:6px 10px;background:#F8FAFC;border-left:3px solid #1E3A5F;border-radius:4px;">' +
        '<div><strong>વિષય :</strong> શૈક્ષણિક પ્રવાસની મંજુરી આપવા બાબત.</div>' +
        '<div><strong>સંદર્ભ :</strong> (૧) ' + esc(deoRef) + ' &nbsp;|&nbsp; (૨) શિ.વિ. ઠરાવ: ' + STATE_GR_REF + '</div>' +
      '</div>' +
      '<div style="font-size:10px;font-weight:600;margin-bottom:3px;">મે. સાહેબશ્રી,</div>' +
      '<p style="font-size:9.8px;line-height:1.45;text-align:justify;text-indent:24px;margin:0 0 7px;">સવિનય ઉપરોક્ત વિષયના અનુસંધાને જણાવવાનું કે, શૈક્ષણિક પ્રવાસમાં જવા અંગેની અમારી શાળાની નીચેની વિગતે નિયત નમુનાની દરખાસ્ત આ સાથે સામેલ રાખી સાદર કરવામાં આવે છે. જે ધ્યાને લઈ સદર પ્રવાસમાં જવા અંગેની મંજુરી આપવા આપ સાહેબશ્રીને નમ્ર વિનંતી છે.</p>' +
      '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
        '<th style="width:7%;">' + cell('ક્રમ', '', 'font-size:9px;font-weight:700;') + '</th>' +
        '<th style="width:41%;">' + cell('વિગત', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
        '<th style="width:52%;">' + cell('માહિતી', 'pdf-cell-left', 'font-size:9px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr>' +
          '<td>' + cell(r[0], '', 'font-size:8.6px;font-weight:700;padding:3px 4px;') + '</td>' +
          '<td>' + cell(esc(r[1]), 'pdf-cell-left', 'font-size:8.6px;font-weight:600;color:#1E3A5F;padding:3px 6px;') + '</td>' +
          '<td>' + cell(esc(r[2]), 'pdf-cell-left', 'font-size:8.6px;padding:3px 6px;') + '</td>' +
        '</tr>';
      }).join('') +
      '</tbody></table>' +
      '<div style="font-size:9.6px;margin-top:6px;"><strong>બિડાણ :</strong> નિયત નમુનાની દરખાસ્ત (પરિશિષ્ટ-૧, વિદ્યાર્થી યાદી, સ્ટાફ યાદી અને તમામ પ્રમાણપત્રો).</div>';

    return [{ label: '૧. DEO દરખાસ્ત પત્ર', body: body, leftSign: 'પ્રવાસ કન્વીનર સહી' }];
  }

  /* ==================== 2. PARISHISHT-1 (19-POINT CHECKLIST) ==================== */
  function buildParishisht1(ctx) {
    const td = ctx.td;
    const pm = ctx.pm;
    const pr = ctx.pageRanges || {};
    const busModes = ctx.buses.length
      ? Array.from(new Set(ctx.buses.map(function (b) { return getModeGu(b.mode); }))).join(', ')
      : 'ખાનગી બસ / ST બસ';
    const pucDates = ctx.buses.map(function (b) { return b.pucExpiry; }).filter(Boolean).map(fmtDateIN).join(', ');
    const driverInfo = ctx.buses.map(function (b) { return b.driverName ? (b.driverName + (b.licenceNo ? (' (DL: ' + b.licenceNo + ')') : '')) : ''; }).filter(Boolean).join(' ; ');
    const riskyDetail = td.riskyVenue === 'yes' ? ('હા — ' + (td.riskyVenueNote || 'સુરક્ષા વ્યવસ્થા સાથે')) : 'ના (સુરક્ષિત શૈક્ષણિક સ્થળ છે)';

    const rows = [
      ['૧', 'પ્રવાસનો પ્રકાર (રાજ્યમાં / રાજ્ય બહાર / વિદેશ પ્રવાસ)', getScopeGu(td.tourScope), fmtRangeGu(pr.forwarding_letter)],
      ['૨', 'પ્રવાસમાં જનાર વિદ્યાર્થીઓની સંખ્યા (ધોરણવાર / કુમાર-કન્યા = કુલ પત્રક સામેલ)', 'કુલ ' + toGuDigits(ctx.students.length) + ' (કુ. ' + toGuDigits(ctx.boysCount) + ', ક. ' + toGuDigits(ctx.girlsCount) + ')', fmtRangeGu(pr.student_list)],
      ['૩', 'પ્રવાસમાં જનાર અધિકારી / શિક્ષકની સંખ્યા (નામ અને હોદ્દો સહિત પત્રક સામેલ)', 'કુલ ' + toGuDigits(ctx.staff.length) + ' (મહિલા: ' + toGuDigits(ctx.femaleStaffCount) + ')', fmtRangeGu(pr.teacher_duties)],
      ['૪', 'તમામ વિદ્યાર્થીઓના વાલીના સંમતિપત્રક મેળવેલ છે? (આચાર્યનું પ્રમાણપત્ર)', 'હા, પ્રમાણપત્ર સામેલ છે', fmtRangeGu(pr.cert_parent_consent)],
      ['૫', 'મુલાકાતનું સ્થળ જોખમી છે કે કેમ? (એડવેન્ચર, રોપ-વે, બોટિંગ વગેરે)', riskyDetail, fmtRangeGu(pr.route_schedule)],
      ['૬', 'શૈક્ષણિક પ્રવાસ આયોજન અંતર્ગત SMC / SMDC / શાળા મંડળનો ઠરાવ', ctx.gov.short + ' ઠરાવ નં. ' + (pm.smcResNo || '૦૧'), fmtRangeGu(pr.smc_tharaav)],
      ['૭', 'પ્રવાસમાં જવા માટેનો વાહનનો પ્રકાર (સરકારી બસ, ખાનગી બસ, રેલવે વગેરે)', busModes, 'સામેલ'],
      ['૮', 'ટ્રાવેલ્સ (ખાનગી) હોય તો આચાર્યના સહી-સિક્કા સહિત: ૧. આર.સી.બુક, ૨. આર.ટી.ઓ. બસ પરમીટ, ૩. વાહનના વીમાની નકલ, ૪. ફિટનેસ સર્ટીફીકેટ, ૫. પી.યુ.સી. (અપડેટ તારીખ)', (ctx.buses.length ? 'પ્રમાણિત નકલો સામેલ' : '—') + (pucDates ? (' (PUC: ' + pucDates + ')') : ''), 'બિડાણ'],
      ['૯', 'પ્રવાસની આગોતરી જાણ સ્થાનિક પોલીસ સ્ટેશનને કર્યા બદલ પત્ર / પહોંચ', pr.police_letter ? 'પત્ર સામેલ છે' : 'બાકી', fmtRangeGu(pr.police_letter)],
      ['૧૦', 'પ્રવાસની આગોતરી જાણ સ્થાનિક RTO કચેરીને કર્યા બદલ પત્ર / પહોંચ', pr.rto_letter ? 'પત્ર સામેલ છે' : 'બાકી', fmtRangeGu(pr.rto_letter)],
      ['૧૧', 'ડ્રાઇવર અધિકૃત ડ્રાઇવિંગ લાયસન્સ તથા બેઝ ધરાવે છે (પ્રમાણિત નકલ)', driverInfo || 'પ્રમાણિત નકલ જોડવી', fmtRangeGu(pr.driver_undertaking)],
      ['૧૨', 'તમામ સ્ટાફ તથા વિદ્યાર્થીઓ પાસે ઓળખકાર્ડ છે તે અંગેનું શાળાનું પ્રમાણપત્ર', 'હા, પ્રમાણપત્ર સામેલ છે', fmtRangeGu(pr.cert_id_cards)],
      ['૧૩', 'વાહનમાં ફાયર સેફ્ટીના સાધનોની ઉપલબ્ધતા બદલનું શાળાનું પ્રમાણપત્ર', 'હા, પ્રમાણપત્ર સામેલ છે', fmtRangeGu(pr.cert_fire_safety)],
      ['૧૪', 'શિ.વિ. તા.૨૪/૧૦/૨૦૨૪ ના પરિપત્રની સૂચનાઓના પાલનની બાંહેધરી પ્રમાણપત્ર', 'હા, પ્રમાણપત્ર સામેલ છે', fmtRangeGu(pr.cert_gr_compliance)]
    ];

    const body =
      letterheadHtml(ctx, false) +
      docBannerHtml('પરિશિષ્ટ - ૧ : શૈક્ષણિક પ્રવાસ દરખાસ્ત ચેકલીસ્ટ') +
      '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
        '<th style="width:6%;">' + cell('ક્રમ', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
        '<th style="width:56%;">' + cell('ચેકલીસ્ટ', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
        '<th style="width:27%;">' + cell('વિગત / સ્થિતિ', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
        '<th style="width:11%;">' + cell('પેજ નં.', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr>' +
          '<td>' + cell(r[0], '', 'font-size:8.5px;font-weight:700;padding:3.5px 4px;') + '</td>' +
          '<td>' + cell(esc(r[1]), 'pdf-cell-left', 'font-size:8.4px;line-height:1.3;padding:3.5px 5px;') + '</td>' +
          '<td>' + cell(esc(r[2]), 'pdf-cell-left', 'font-size:8.3px;font-weight:600;color:#1E3A5F;padding:3.5px 5px;') + '</td>' +
          '<td>' + cell(esc(r[3]), '', 'font-size:8.4px;font-weight:700;padding:3.5px 4px;') + '</td>' +
        '</tr>';
      }).join('') +
      '</tbody></table>';

    return [{ label: '૨. પરિશિષ્ટ-૧', body: body }];
  }

  /* ==================== 3. STUDENT LIST WITH STD SUMMARY + AUTO AGE ==================== */
  function buildStudentList(ctx) {
    const list = ctx.students;
    const stdMap = {};
    list.forEach(function (s) {
      const k = s.std || 'અન્ય';
      if (!stdMap[k]) stdMap[k] = { std: k, boys: 0, girls: 0, total: 0 };
      if (s.gender === 'Girl') stdMap[k].girls++;
      else stdMap[k].boys++;
      stdMap[k].total++;
    });
    const stdRows = Object.keys(stdMap).sort(function (a, b) { return a.localeCompare(b, 'en', { numeric: true }); }).map(function (k) { return stdMap[k]; });

    const summaryHtml =
      '<table class="pdf-table" style="margin-bottom:8px;"><thead><tr style="background:#EEF4FA;">' +
        '<th>' + cell('ધોરણ', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th>' + cell('કુમાર', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th>' + cell('કન્યા', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th>' + cell('કુલ વિદ્યાર્થી', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' +
      stdRows.map(function (r) {
        return '<tr>' +
          '<td>' + cell('<strong>ધોરણ ' + esc(r.std) + '</strong>', '', 'font-size:8.5px;padding:3px;') + '</td>' +
          '<td>' + cell(toGuDigits(r.boys), '', 'font-size:8.5px;padding:3px;') + '</td>' +
          '<td>' + cell(toGuDigits(r.girls), '', 'font-size:8.5px;padding:3px;') + '</td>' +
          '<td>' + cell('<strong>' + toGuDigits(r.total) + '</strong>', '', 'font-size:8.5px;padding:3px;') + '</td>' +
        '</tr>';
      }).join('') +
      '<tr style="background:#F0FDFA;">' +
        '<td>' + cell('<strong>કુલ સરવાળો</strong>', '', 'font-size:8.8px;padding:3.5px;color:#0F766E;') + '</td>' +
        '<td>' + cell('<strong>' + toGuDigits(ctx.boysCount) + '</strong>', '', 'font-size:8.8px;padding:3.5px;') + '</td>' +
        '<td>' + cell('<strong>' + toGuDigits(ctx.girlsCount) + '</strong>', '', 'font-size:8.8px;padding:3.5px;') + '</td>' +
        '<td>' + cell('<strong>' + toGuDigits(list.length) + '</strong>', '', 'font-size:8.8px;padding:3.5px;color:#1E3A5F;') + '</td>' +
      '</tr></tbody></table>';

    const firstCap = stdRows.length <= 4 ? 17 : 13;
    const nextCap = 24;
    const chunks = [];
    if (!list.length) chunks.push([]);
    else {
      chunks.push(list.slice(0, firstCap));
      for (let i = firstCap; i < list.length; i += nextCap) chunks.push(list.slice(i, i + nextCap));
    }

    let running = 0;
    return chunks.map(function (ch, idx) {
      const startNo = running;
      running += ch.length;
      const trHtml = ch.length ? ch.map(function (s, i) {
        return '<tr>' +
          '<td>' + cell(toGuDigits(startNo + i + 1), '', 'font-size:8.8px;font-weight:700;padding:3.5px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(s.name) + '</strong>', 'pdf-cell-left', 'font-size:9px;padding:3.5px 6px;') + '</td>' +
          '<td>' + cell(s.gender === 'Girl' ? 'કન્યા' : 'કુમાર', '', 'font-size:8.8px;padding:3.5px;') + '</td>' +
          '<td>' + cell(esc(s.grNo || '—'), '', 'font-size:8.8px;padding:3.5px;') + '</td>' +
          '<td>' + cell('ધોરણ ' + esc(s.std + (s.div ? ('-' + s.div) : '')), '', 'font-size:8.8px;padding:3.5px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="5">' + cell('કોઈ વિદ્યાર્થી પસંદ કરેલ નથી.', '', 'color:#64748B;padding:12px;') + '</td></tr>';

      const body =
        letterheadHtml(ctx, false) +
        docBannerHtml('શૈક્ષણિક પ્રવાસમાં જોડાનાર વિદ્યાર્થીઓની યાદી દર્શાવતું પત્રક' + (chunks.length > 1 ? (' (ભાગ ' + toGuDigits(idx + 1) + '/' + toGuDigits(chunks.length) + ')') : '')) +
        '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:5px 10px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:7px;font-size:9.2px;font-weight:600;color:#1E3A5F;margin-bottom:7px;">' +
          '<span>શાળાનો પ્રકાર: <strong>' + esc((ctx.pm && ctx.pm.schoolType) || 'સરકારી') + '</strong></span>' +
          '<span>પ્રવાસ: <strong>' + esc(ctx.tour.tour_title || '—') + '</strong> (' + esc(fmtDateIN(ctx.tour.from_date)) + ')</span>' +
        '</div>' +
        (idx === 0 ? summaryHtml : '') +
        '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
          '<th style="width:8%;">' + cell('ક્રમ', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
          '<th style="width:46%;">' + cell('વિદ્યાર્થીનું નામ', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
          '<th style="width:15%;">' + cell('કુમાર-કન્યા', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
          '<th style="width:15%;">' + cell('જી.આર.નંબર', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
          '<th style="width:16%;">' + cell('ધોરણ', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + trHtml + '</tbody></table>';

      return { label: '૩. વિદ્યાર્થી યાદી (' + (idx + 1) + ')', body: body, leftSign: 'પ્રવાસ કન્વીનર સહી' };
    });
  }

  /* ==================== 4. TEACHER DUTIES SHEET ==================== */
  function buildTeacherDuties(ctx) {
    const busMap = {};
    ctx.buses.forEach(function (b) { busMap[b.id] = b.regNo || b.label || 'બસ'; });
    const rows = ctx.staff.length ? ctx.staff.map(function (t, i) {
      return '<tr>' +
        '<td>' + cell(toGuDigits(i + 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
        '<td>' + cell('<strong>' + esc(t.name) + '</strong>', 'pdf-cell-left', 'font-size:9px;padding:4px 6px;') + '</td>' +
        '<td>' + cell(esc(t.designation || 'શિક્ષક'), '', 'font-size:8.6px;') + '</td>' +
        '<td>' + cell(t.gender === 'Female' ? 'મહિલા' : 'પુરુષ', '', 'font-size:8.6px;') + '</td>' +
        '<td>' + cell('<strong>' + esc(t.role || 'એસ્કોર્ટ શિક્ષક') + '</strong>', 'pdf-cell-left', 'font-size:8.6px;color:#0F766E;padding:4px 6px;') + '</td>' +
        '<td>' + cell(esc(t.busId && busMap[t.busId] ? busMap[t.busId] : 'તમામ'), '', 'font-size:8.4px;') + '</td>' +
        '<td>' + cell(esc(t.mobile || '—'), '', 'font-size:8.6px;') + '</td>' +
        '<td>' + cell('', '', 'min-height:24px;') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="8">' + cell('કોઈ એસ્કોર્ટ સ્ટાફ ઉમેરેલ નથી.', '', 'color:#64748B;padding:12px;') + '</td></tr>';

    const conv = ctx.leadStaff;
    const body =
      letterheadHtml(ctx, false) +
      docBannerHtml('શૈક્ષણિક પ્રવાસમાં જોડાનાર શૈક્ષણિક સ્ટાફની વિગત દર્શાવતું પત્રક') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;padding:7px 11px;border:1px solid #CBD5E1;border-radius:7px;background:#F8FAFC;font-size:9.3px;color:#1E3A5F;margin-bottom:9px;">' +
        '<div>શાળાનો પ્રકાર: <strong>' + esc((ctx.pm && ctx.pm.schoolType) || 'સરકારી') + '</strong></div>' +
        '<div>તાલુકો / જિલ્લો: <strong>' + esc([ctx.taluka, ctx.district].filter(Boolean).join(', ') || '—') + '</strong></div>' +
        '<div>પ્રવાસ કન્વીનરનું નામ: <strong>' + esc((conv && conv.name) || ctx.school.principal_name_gu || '—') + '</strong></div>' +
        '<div>કન્વીનર મોબાઈલ નં.: <strong>' + esc((conv && conv.mobile) || (ctx.pm && ctx.pm.principalMobile) || '—') + '</strong></div>' +
      '</div>' +
      '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
        '<th style="width:5%;">' + cell('ક્રમ', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:23%;">' + cell('સ્ટાફ કર્મચારીનું નામ', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:13%;">' + cell('હોદ્દો', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:8%;">' + cell('જાતિ', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:17%;">' + cell('પ્રવાસ ફરજ / જવાબદારી', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:11%;">' + cell('બસ નં.', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:12%;">' + cell('મોબાઈલ નં.', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:11%;">' + cell('સહી', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div style="margin-top:8px;font-size:9.5px;font-weight:700;color:#1E3A5F;">નોંધ :- ૧૫ વિદ્યાર્થી દીઠ ૧ શૈક્ષણિક સ્ટાફ (કુલ વિદ્યાર્થી: ' + toGuDigits(ctx.students.length) + ' | સાથે રહેલ સ્ટાફ: ' + toGuDigits(ctx.staff.length) + ').</div>';

    return [{ label: '૪. સ્ટાફ ફરજ પત્રક', body: body, leftSign: 'પ્રવાસ કન્વીનર સહી' }];
  }

  /* ==================== 5, 6, 18, 19. SEPARATE OFFICIAL CERTIFICATES ==================== */
  function buildCertPage(ctx, title, subTitle, bodyHtml, metaLines) {
    const body =
      '<div style="border:2px solid #1E3A5F;border-radius:12px;padding:22px 24px;display:flex;flex-direction:column;justify-content:flex-start;">' +
        letterheadHtml(ctx, false) +
        '<div style="text-align:center;margin:22px 0 6px;font-size:21px;font-weight:700;color:#1E3A5F;letter-spacing:1px;">પ્રમાણપત્ર</div>' +
        '<div style="text-align:center;font-size:11px;font-weight:600;color:#0F766E;margin-bottom:20px;">' + esc(subTitle) + '</div>' +
        '<p style="font-size:12.5px;line-height:1.95;text-align:justify;color:#0F172A;text-indent:36px;margin:0 0 20px;">' + bodyHtml + '</p>' +
        '<div style="background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;padding:10px 14px;font-size:10.5px;line-height:1.7;color:#1E293B;">' +
          metaLines.map(function (l) { return '<div>' + l + '</div>'; }).join('') +
        '</div>' +
        '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:14px;margin-top:46px;padding-top:16px;border-top:1px dashed #CBD5E1;">' +
          '<div style="font-size:11px;line-height:1.75;">' +
            '<div><strong>સ્થળ :</strong> ' + esc(ctx.taluka || ctx.district || '________') + '</div>' +
            '<div><strong>તારીખ :</strong> ' + esc(fmtDateIN(ctx.pm.outwardDate)) + '</div>' +
          '</div>' +
          '<div style="width:76px;height:76px;border:1.5px dashed #94A3B8;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;color:#64748B;font-weight:600;line-height:1.3;">શાળાનો<br/>રાઉન્ડ સીલ</div>' +
          '<div style="text-align:center;min-width:190px;">' +
            '<div style="height:36px;display:flex;align-items:center;justify-content:center;">' +
              (ctx.signUrl ? '<img src="' + ctx.signUrl + '" style="max-height:32px;max-width:120px;object-fit:contain;" />' : '') +
            '</div>' +
            '<div style="border-top:1px solid #334155;padding-top:4px;font-size:10.5px;font-weight:700;color:#1E3A5F;">' + esc(ctx.school.principal_desig_gu || 'આચાર્યશ્રી સહી સિક્કો') + '</div>' +
            '<div style="font-size:9.5px;color:#475569;">' + esc(ctx.school.principal_name_gu || ctx.school.principal_name_en || '') + '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    return [{ label: title, body: body, rawNoFooter: true }];
  }

  /* ==================== 7. SMC / SMDC THARAAV ==================== */
  function buildSmcTharaav(ctx) {
    const pm = ctx.pm;
    const td = ctx.td;
    const smcMembers = (ctx.smcMembers || []).filter(function (m) { return m.is_active !== false; });
    const signSlots = smcMembers.length >= 2
      ? smcMembers.slice(0, 8).map(function (m) { return m.member_name + (m.designation_gu ? (' (' + m.designation_gu + ')') : ''); })
      : [ctx.gov.chair, 'આચાર્યશ્રી (સભ્ય સચિવ)', 'વાલી સભ્ય ૧', 'વાલી સભ્ય ૨', 'મહિલા પ્રતિનિધિ', 'શિક્ષક પ્રતિનિધિ'];

    const signRows = [];
    for (let i = 0; i < signSlots.length; i += 2) {
      signRows.push(
        '<tr>' +
          '<td style="width:50%;">' + cell(esc(toGuDigits(i + 1) + '. ' + signSlots[i]), 'pdf-cell-left', 'font-size:9px;padding:9px 8px;') + '</td>' +
          '<td style="width:50%;">' + cell(signSlots[i + 1] ? esc(toGuDigits(i + 2) + '. ' + signSlots[i + 1]) : '&nbsp;', 'pdf-cell-left', 'font-size:9px;padding:9px 8px;') + '</td>' +
        '</tr>'
      );
    }

    const body =
      letterheadHtml(ctx, false) +
      docBannerHtml(ctx.gov.full + ' — ઠરાવ બુકની પ્રમાણિત નકલ') +
      '<div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;padding:6px 10px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:7px;margin-bottom:10px;color:#1E3A5F;">' +
        '<span>ઠરાવ નં.: ' + esc(pm.smcResNo || '૦૧') + '</span>' +
        '<span>સભા તારીખ: ' + esc(fmtDateIN(pm.smcResDate)) + '</span>' +
        '<span>શૈક્ષણિક વર્ષ: ' + esc(ctx.tour.academic_year || '2026-27') + '</span>' +
      '</div>' +
      '<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin-bottom:8px;">વિષય : શાળાના શૈક્ષણિક પ્રવાસ ("' + esc(ctx.tour.tour_title || '—') + '") ના આયોજન અને પૂર્વ મંજૂરી દરખાસ્તને બહાલી આપવા બાબત.</div>' +
      '<p style="font-size:10.3px;line-height:1.75;text-align:justify;margin:0 0 10px;">આજ રોજ તા. <strong>' + esc(fmtDateIN(pm.smcResDate)) + '</strong> ના રોજ ' + esc(ctx.gov.full) + ' ની ખાસ બેઠક શાળા કાર્યાલય ખાતે અધ્યક્ષશ્રીના અધ્યક્ષસ્થાને મળી. સભામાં શિક્ષણ વિભાગના ઠરાવ ક્રમાંક <strong>' + STATE_GR_REF + '</strong> અન્વયે શાળાના વિદ્યાર્થીઓના સર્વાંગી વિકાસ હેતુ તા. <strong>' + esc(fmtDateIN(ctx.tour.from_date)) + '</strong>' + (ctx.tour.to_date && ctx.tour.to_date !== ctx.tour.from_date ? (' થી તા. <strong>' + esc(fmtDateIN(ctx.tour.to_date)) + '</strong>') : '') + ' દરમિયાન <strong>' + esc((td.venues || []).join(', ') || ctx.tour.tour_title || '—') + '</strong> ખાતે શૈક્ષણિક પ્રવાસ યોજવા અંગે વિસ્તૃત ચર્ચા કરવામાં આવી.</p>' +
      '<p style="font-size:10.3px;line-height:1.75;text-align:justify;margin:0 0 12px;">સભામાં કુલ <strong>' + toGuDigits(ctx.students.length) + ' વિદ્યાર્થીઓ</strong> (કુમાર ' + toGuDigits(ctx.boysCount) + ', કન્યા ' + toGuDigits(ctx.girlsCount) + ') તથા <strong>' + toGuDigits(ctx.staff.length) + ' સ્ટાફ સભ્યો</strong> (મહિલા એસ્કોર્ટ: ' + toGuDigits(ctx.femaleStaffCount) + ') સાથે સુરક્ષિત વાહન, ફર્સ્ટ-એઇડ કિટ, વાલી સંમતિ પત્રકો અને તમામ સુરક્ષા નિયમોના પાલન સાથે પ્રવાસ યોજવા તથા જિલ્લા શિક્ષણાધિકારીશ્રીની પૂર્વ મંજૂરી મેળવવાની દરખાસ્તને <strong>સર્વાનુમતે મંજૂર</strong> કરવામાં આવે છે.</p>' +
      '<div style="font-size:10px;font-weight:700;color:#1E3A5F;margin-bottom:5px;">સભામાં હાજર રહેલ સમિતિના સભ્યશ્રીઓના નામ અને સહી:</div>' +
      '<table class="pdf-table"><tbody>' + signRows.join('') + '</tbody></table>';

    return [{ label: '૭. SMC ઠરાવ નકલ', body: body, leftSign: ctx.gov.chair + ' સહી' }];
  }

  /* ==================== 8. DAY-TO-DAY ROUTE SCHEDULE ==================== */
  function buildRouteSchedule(ctx) {
    const stops = ctx.td.routeStops || [];
    const rows = stops.length ? stops.map(function (st, i) {
      return '<tr>' +
        '<td>' + cell('દિવસ ' + toGuDigits(st.day || 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
        '<td>' + cell('<strong>' + esc(st.place || '—') + '</strong>', 'pdf-cell-left', 'font-size:9px;padding:4px 6px;') + '</td>' +
        '<td>' + cell(esc(st.arrival || '—'), '', 'font-size:8.6px;') + '</td>' +
        '<td>' + cell(esc(st.departure || '—'), '', 'font-size:8.6px;') + '</td>' +
        '<td>' + cell(esc(st.halt || '—'), '', 'font-size:8.5px;color:#0F766E;font-weight:600;') + '</td>' +
        '<td>' + cell(esc(st.notes || '—'), 'pdf-cell-left', 'font-size:8.5px;padding:4px 6px;') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="6">' + cell('હજુ કોઈ રૂટ સ્ટોપ ઉમેરેલ નથી.', '', 'color:#64748B;padding:14px;') + '</td></tr>';

    const body =
      letterheadHtml(ctx, false) +
      docBannerHtml('શૈક્ષણિક પ્રવાસનો પ્રતિદિન (Day-to-Day) કાર્યક્રમ અને રૂટ વિગત') +
      '<div style="padding:6px 10px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:7px;font-size:9.3px;font-weight:600;color:#1E3A5F;margin-bottom:9px;">' +
        'પ્રવાસ: <strong>' + esc(ctx.tour.tour_title || '—') + '</strong> &bull; તા. ' + esc(fmtDateIN(ctx.tour.from_date)) + ' થી ' + esc(fmtDateIN(ctx.tour.to_date || ctx.tour.from_date)) + ' &bull; પ્રસ્થાન: ' + esc(ctx.td.departTime || '—') + ' | પરત: ' + esc(ctx.td.returnTime || '—') +
      '</div>' +
      '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
        '<th style="width:11%;">' + cell('દિવસ', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:28%;">' + cell('મુલાકાતનું સ્થળ / સ્ટોપ', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:12%;">' + cell('આગમન', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:12%;">' + cell('પ્રસ્થાન', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:12%;">' + cell('રોકાણ', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:25%;">' + cell('વિગત / ભોજન / રાત્રિ રોકાણ', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';

    return [{ label: '૮. પ્રતિદિન રૂટ', body: body, leftSign: 'પ્રવાસ કન્વીનર સહી' }];
  }

  /* ==================== 16. POLICE STATION LETTER ==================== */
  function buildPoliceLetter(ctx) {
    const td = ctx.td;
    const pm = ctx.pm;
    const addr = String(pm.policeStation || ('પોલીસ ઇન્સ્પેક્ટરશ્રી,\nસ્થાનિક પોલીસ સ્ટેશન,\nતાલુકો: ' + (ctx.taluka || '________') + ', જિલ્લો: ' + (ctx.district || '________')))
      .split('\n').map(esc).join('<br/>');
    const busTxt = ctx.buses.map(function (b) { return (b.regNo || '—') + ' (' + (b.driverName || '—') + ', મો. ' + (b.driverMobile || '—') + ')'; }).join(' ; ') || '—';

    const body =
      letterheadHtml(ctx, true) +
      docBannerHtml('સ્થાનિક પોલીસ સ્ટેશનને શૈક્ષણિક પ્રવાસની આગોતરી જાણ પત્ર') +
      '<div style="font-size:10.5px;font-weight:600;line-height:1.5;margin-bottom:9px;">પ્રતિ,<br/>' + addr + '</div>' +
      '<div style="font-size:10.2px;line-height:1.5;margin-bottom:9px;"><strong>વિષય :</strong> શાળાના શૈક્ષણિક પ્રવાસ "' + esc(ctx.tour.tour_title || '—') + '" અંગે દિન-૧૫ અગાઉ આગોતરી જાણ કરવા બાબત.<br/><strong>સંદર્ભ :</strong> શિક્ષણ વિભાગ ઠરાવ ક્રમાંક: ' + STATE_GR_REF + '</div>' +
      '<p style="font-size:10.2px;line-height:1.65;margin:0 0 10px;">મહોદયશ્રી, સવિનય જણાવવાનું કે અમારી શાળાના વિદ્યાર્થીઓનો શૈક્ષણિક પ્રવાસ તા. <strong>' + esc(fmtDateIN(ctx.tour.from_date)) + '</strong>' + (ctx.tour.to_date && ctx.tour.to_date !== ctx.tour.from_date ? (' થી તા. <strong>' + esc(fmtDateIN(ctx.tour.to_date)) + '</strong>') : '') + ' દરમિયાન <strong>' + esc((td.venues || []).join(', ') || ctx.tour.tour_title || '—') + '</strong> ખાતે યોજવામાં આવેલ છે. વિદ્યાર્થીઓની સુરક્ષા અને કટોકટીના સમયે સંકલન હેતુ પ્રવાસની વિગતો નીચે મુજબ જાણ સારુ રજૂ કરીએ છીએ:</p>' +
      '<table class="pdf-table"><tbody>' +
        '<tr><td style="width:36%;background:#F8FAFC;">' + cell('<strong>પ્રવાસ તારીખ અને સમય</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell('તા. ' + esc(fmtDateIN(ctx.tour.from_date)) + ' | પ્રસ્થાન: ' + esc(td.departTime || '—') + ' | પરત: ' + esc(td.returnTime || '—'), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>મુલાકાતના સ્થળો / રૂટ</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell(esc((td.venues || []).join(', ') || ctx.tour.tour_title || '—'), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>કુલ વિદ્યાર્થી અને સ્ટાફ</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell('વિદ્યાર્થી: ' + toGuDigits(ctx.students.length) + ' (કુમાર ' + toGuDigits(ctx.boysCount) + ', કન્યા ' + toGuDigits(ctx.girlsCount) + ') | સ્ટાફ: ' + toGuDigits(ctx.staff.length), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>વાહન નંબર અને ડ્રાઇવર</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell(esc(busTxt), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>પ્રવાસ કન્વીનર સંપર્ક</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell(esc((ctx.leadStaff && ctx.leadStaff.name) || ctx.school.principal_name_gu || '—') + ' — મો. ' + esc((ctx.leadStaff && ctx.leadStaff.mobile) || '—'), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
      '</tbody></table>' +
      '<p style="font-size:10px;line-height:1.6;margin-top:12px;">આપશ્રીની કચેરીની જાણ અને જરૂર પડે ત્યારે યોગ્ય સુરક્ષા સહયોગ મળી રહે તે માટે આ પત્ર પાઠવવામાં આવે છે.</p>';

    return [{ label: '૧૬. પોલીસ જાણ પત્ર', body: body, leftSign: 'પોલીસ સ્ટેશન પહોંચ સહી/સિક્કો' }];
  }

  /* ==================== 17. RTO INTIMATION LETTER ==================== */
  function buildRtoLetter(ctx) {
    const pm = ctx.pm;
    const addr = String(pm.rtoOffice || ('પ્રાદેશિક વાહન વ્યવહાર અધિકારીશ્રી (RTO),\nRTO કચેરી,\nજિલ્લો: ' + (ctx.district || '________')))
      .split('\n').map(esc).join('<br/>');

    const rows = ctx.buses.length ? ctx.buses.map(function (b) {
      return '<tr>' +
        '<td>' + cell('<strong>' + esc(b.regNo || '—') + '</strong><div style="font-size:8px;color:#475569;">' + esc((b.operator || getModeGu(b.mode)) + (b.hasGps !== false ? ' · GPS' : '') + (b.hasFireSafety !== false ? ' · Fire' : '')) + '</div>', 'pdf-cell-left', 'font-size:8.8px;padding:4px 6px;') + '</td>' +
        '<td>' + cell(toGuDigits(b.capacity || 0), '', 'font-size:8.6px;font-weight:700;') + '</td>' +
        '<td>' + cell(esc(fmtDateIN(b.rcExpiry)), '', 'font-size:8.3px;') + '</td>' +
        '<td>' + cell(esc(fmtDateIN(b.insExpiry)), '', 'font-size:8.3px;') + '</td>' +
        '<td>' + cell(esc(fmtDateIN(b.fitnessExpiry)), '', 'font-size:8.3px;') + '</td>' +
        '<td>' + cell(esc(fmtDateIN(b.permitExpiry)), '', 'font-size:8.3px;') + '</td>' +
        '<td>' + cell(esc(fmtDateIN(b.pucExpiry)), '', 'font-size:8.3px;') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="7">' + cell('આ પ્રવાસ માટે હજુ કોઈ વાહન ઉમેરેલ નથી.', '', 'color:#64748B;padding:12px;') + '</td></tr>';

    const body =
      letterheadHtml(ctx, true) +
      docBannerHtml('પ્રાદેશિક વાહન વ્યવહાર કચેરી (RTO) ને પ્રવાસ વાહન અંગે જાણ પત્ર') +
      '<div style="font-size:10.5px;font-weight:600;line-height:1.5;margin-bottom:9px;">પ્રતિ,<br/>' + addr + '</div>' +
      '<div style="font-size:10.2px;line-height:1.5;margin-bottom:9px;"><strong>વિષય :</strong> શાળાના શૈક્ષણિક પ્રવાસમાં વપરાનાર વાહનની વિગતો દિન-૧૫ અગાઉ જાણ સારુ રજૂ કરવા બાબત.<br/><strong>સંદર્ભ :</strong> શિક્ષણ વિભાગ ઠરાવ ક્રમાંક: ' + STATE_GR_REF + '</div>' +
      '<p style="font-size:10px;line-height:1.6;margin:0 0 10px;">મહોદયશ્રી, અમારી શાળા દ્વારા તા. <strong>' + esc(fmtDateIN(ctx.tour.from_date)) + '</strong> ના રોજ આયોજિત શૈક્ષણિક પ્રવાસ <strong>"' + esc(ctx.tour.tour_title || '—') + '"</strong> માટે નીચે મુજબના વાહનની પસંદગી કરવામાં આવેલ છે. વાહનના જરૂરી કાગળોની માન્યતા વિગત આપની જાણ સારુ રજૂ છે:</p>' +
      '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
        '<th style="width:28%;">' + cell('વાહન નંબર અને માલિક', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:9%;">' + cell('ક્ષમતા', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:12%;">' + cell('RC મુદત', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:12%;">' + cell('વીમો', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:13%;">' + cell('ફિટનેસ', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:13%;">' + cell('પરમીટ', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '<th style="width:13%;">' + cell('PUC', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p style="font-size:10px;line-height:1.6;margin-top:12px;">ઉપરોક્ત વાહનમાં નક્કી કરેલ પરમીટ ક્ષમતા મુજબ જ વિદ્યાર્થીઓ (કુલ ' + toGuDigits(ctx.students.length) + ') તથા સ્ટાફ (' + toGuDigits(ctx.staff.length) + ') મુસાફરી કરશે અને ટ્રાફિક નિયમોનું સંપૂર્ણ પાલન કરવામાં આવશે.</p>';

    return [{ label: '૧૭. RTO જાણ પત્ર', body: body, leftSign: 'RTO કચેરી પહોંચ સહી/સિક્કો' }];
  }

  /* ==================== OPTIONAL: TICKET COUNTER AGE-BRACKET LIST ==================== */
  function buildTicketAgeList(ctx) {
    const list = ctx.students;
    let u12 = 0, b12_15 = 0, a15 = 0, unk = 0;
    list.forEach(function (s) {
      if (s.age == null) unk++;
      else if (s.age < 12) u12++;
      else if (s.age <= 15) b12_15++;
      else a15++;
    });

    const summary =
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:8px;text-align:center;">' +
        '<div style="border:1px solid #CBD5E1;border-radius:7px;padding:6px;background:#F0FDFA;"><div style="font-size:8.2px;color:#0F766E;font-weight:700;">૧૨ વર્ષથી નીચે</div><div style="font-size:14px;font-weight:700;color:#1E3A5F;">' + toGuDigits(u12) + '</div></div>' +
        '<div style="border:1px solid #CBD5E1;border-radius:7px;padding:6px;background:#EEF4FA;"><div style="font-size:8.2px;color:#1E3A5F;font-weight:700;">૧૨ થી ૧૫ વર્ષ</div><div style="font-size:14px;font-weight:700;color:#1E3A5F;">' + toGuDigits(b12_15) + '</div></div>' +
        '<div style="border:1px solid #CBD5E1;border-radius:7px;padding:6px;background:#FFFBEB;"><div style="font-size:8.2px;color:#B45309;font-weight:700;">૧૫+ વર્ષ</div><div style="font-size:14px;font-weight:700;color:#1E3A5F;">' + toGuDigits(a15) + '</div></div>' +
        '<div style="border:1px solid #CBD5E1;border-radius:7px;padding:6px;background:#F8FAFC;"><div style="font-size:8.2px;color:#475569;font-weight:700;">કુલ (વિદ્યાર્થી+સ્ટાફ)</div><div style="font-size:14px;font-weight:700;color:#0F766E;">' + toGuDigits(list.length + ctx.staff.length) + '</div></div>' +
      '</div>';

    const perPage = 22;
    const chunks = [];
    if (!list.length) chunks.push([]);
    else for (let i = 0; i < list.length; i += perPage) chunks.push(list.slice(i, i + perPage));

    return chunks.map(function (ch, idx) {
      const trHtml = ch.length ? ch.map(function (s, i) {
        const bracket = s.age == null ? '—' : s.age < 12 ? 'અર્ધ ટિકિટ (<12)' : s.age <= 15 ? '૧૨–૧૫ વર્ષ' : '૧૫+ વર્ષ';
        return '<tr>' +
          '<td>' + cell(toGuDigits(idx * perPage + i + 1), '', 'font-size:8.4px;font-weight:700;padding:3px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(s.name) + '</strong>', 'pdf-cell-left', 'font-size:8.6px;padding:3px 6px;') + '</td>' +
          '<td>' + cell(esc(s.std + (s.div ? ('-' + s.div) : '')), '', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell(esc(fmtDateIN(s.dob)), '', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell('<strong>' + (s.age != null ? (toGuDigits(s.age) + ' વર્ષ') : '—') + '</strong>', '', 'font-size:8.5px;color:#1E3A5F;') + '</td>' +
          '<td>' + cell(esc(bracket), '', 'font-size:8.2px;color:#0F766E;font-weight:600;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="6">' + cell('કોઈ વિદ્યાર્થી નથી.', '', 'color:#64748B;') + '</td></tr>';

      const body =
        letterheadHtml(ctx, false) +
        docBannerHtml('ટિકિટ કાઉન્ટર — ઉંમર મુજબ વિદ્યાર્થી યાદી (તા. ' + fmtDateIN(ctx.tour.from_date) + ' મુજબ)') +
        (idx === 0 ? summary : '') +
        '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
          '<th style="width:7%;">' + cell('ક્રમ', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:36%;">' + cell('વિદ્યાર્થીનું નામ', 'pdf-cell-left', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:11%;">' + cell('ધોરણ', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:15%;">' + cell('જન્મ તારીખ', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:12%;">' + cell('ઉંમર', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
          '<th style="width:19%;">' + cell('ટિકિટ જૂથ', '', 'font-size:8.5px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + trHtml + '</tbody></table>';

      return { label: 'ટિકિટ ઉંમર યાદી (' + (idx + 1) + ')', body: body, leftSign: 'પ્રવાસ કન્વીનર સહી' };
    });
  }

  /* ==================== OPTIONAL: 2-UP PREFILLED PARENT CONSENT FORMS ==================== */
  function buildConsentCard(ctx, s) {
    const sName = ctx.school.school_name_gu || ctx.school.school_name_en || 'શાળા';
    const venues = (ctx.td.venues || []).join(', ') || ctx.tour.tour_title || '________';
    const feeTxt = ctx.td.defaultFee ? ('₹' + Number(ctx.td.defaultFee).toLocaleString('en-IN')) : '₹______';
    return (
      '<div style="border:1.5px solid #1E3A5F;border-radius:10px;padding:12px 15px;background:#FFFFFF;">' +
        '<div style="text-align:center;border-bottom:1.5px solid #1E3A5F;padding-bottom:5px;margin-bottom:7px;">' +
          '<div style="font-size:12.5px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
          '<div style="display:inline-block;margin-top:3px;padding:2px 12px;border-radius:999px;background:#0F766E;color:#FFF;font-size:9.3px;font-weight:700;">શૈક્ષણિક પ્રવાસ — વાલી સંમતિ અને બાંહેધરી પત્રક</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:1.4fr 1fr;gap:4px 12px;font-size:9.3px;margin-bottom:6px;background:#F8FAFC;padding:6px 9px;border-radius:6px;border:1px solid #E2E8F0;">' +
          '<div>વિદ્યાર્થીનું નામ: <strong>' + esc(s ? s.name : '_______________________') + '</strong></div>' +
          '<div>ધોરણ / GR: <strong>' + esc(s ? (s.std + (s.div ? ('-' + s.div) : '') + (s.grNo ? (' | GR ' + s.grNo) : '')) : '________') + '</strong></div>' +
          '<div>પ્રવાસ સ્થળ: <strong>' + esc(venues) + '</strong></div>' +
          '<div>તા. <strong>' + esc(fmtDateIN(ctx.tour.from_date)) + '</strong> &bull; ફાળો: <strong>' + esc(feeTxt) + '</strong></div>' +
          '<div>વાલી મોબાઈલ: <strong>' + esc(s && s.parentMobile ? s.parentMobile : '______________') + '</strong></div>' +
          '<div>બ્લડ ગ્રુપ / એલર્જી: <strong>' + esc(s && s.bloodGroup ? s.bloodGroup : 'સામાન્ય') + '</strong></div>' +
        '</div>' +
        '<p style="font-size:9px;line-height:1.52;text-align:justify;margin:0 0 8px;color:#1E293B;">' +
          'હું નીચે સહી કરનાર માતા/પિતા/વાલી સ્વેચ્છાએ મારા બાળકને શાળા દ્વારા આયોજિત ઉપરોક્ત શૈક્ષણિક પ્રવાસમાં મોકલવાની સંપૂર્ણ સંમતિ આપું છું. મારા બાળકની તબિયત પ્રવાસ માટે સક્ષમ છે અને પ્રવાસ દરમિયાન શાળાના શિક્ષકોની તમામ સૂચનાઓ તથા શિસ્તનું પાલન કરવા બાંહેધરી આપું છું. અનિવાર્ય સંજોગોમાં પ્રાથમિક સારવાર આપવા શાળાને અધિકૃત કરું છું.' +
        '</p>' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px;font-size:9.1px;font-weight:700;color:#1E3A5F;">' +
          '<div>તારીખ: ____ / ____ / 20____</div>' +
          '<div style="text-align:center;min-width:170px;border-top:1px solid #334155;padding-top:3px;">વાલીનું નામ અને સહી</div>' +
          '<div style="text-align:center;min-width:120px;border-top:1px solid #334155;padding-top:3px;">વર્ગ શિક્ષક સહી</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildParentConsents2Up(ctx) {
    const list = ctx.students.length ? ctx.students : [null, null];
    const out = [];
    for (let i = 0; i < list.length; i += 2) {
      const c1 = buildConsentCard(ctx, list[i]);
      const c2 = list[i + 1] ? buildConsentCard(ctx, list[i + 1]) : (ctx.students.length ? '' : buildConsentCard(ctx, null));
      const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 20px;display:flex;flex-direction:column;justify-content:space-between;gap:14px;">' +
        c1 +
        (c2 ? '<div style="border-top:1.5px dashed #94A3B8;text-align:center;font-size:8px;color:#64748B;line-height:0;"><span style="background:#FFF;padding:0 8px;">✂ અહીંથી કાપો</span></div>' + c2 : '<div></div>') +
      '</div></div>';
      out.push({ label: 'વાલી સંમતિ (' + (Math.floor(i / 2) + 1) + ')', rawPageHtml: html });
    }
    return out;
  }

  /* ==================== OPTIONAL: FIRST-AID KIT & DRIVER UNDERTAKING ==================== */
  function buildFirstAidKit(ctx) {
    const rows = FIRST_AID_ITEMS.map(function (it, i) {
      return '<tr>' +
        '<td>' + cell(toGuDigits(i + 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
        '<td>' + cell(esc(it), 'pdf-cell-left', 'font-size:9px;padding:4px 6px;') + '</td>' +
        '<td>' + cell('☐ ઉપલબ્ધ', '', 'font-size:8.6px;font-weight:600;color:#0F766E;') + '</td>' +
      '</tr>';
    }).join('');
    const body =
      letterheadHtml(ctx, false) +
      docBannerHtml('પ્રાથમિક સારવાર (First-Aid Kit) ચેકલિસ્ટ અને કટોકટી સંપર્ક') +
      '<div style="padding:6px 10px;background:#FEF2F2;border:1px solid #FCA5A5;border-radius:7px;font-size:9.3px;font-weight:700;color:#B91C1C;margin-bottom:10px;text-align:center;">' +
        'કટોકટી હેલ્પલાઇન: ૧૦૮ (એમ્બ્યુલન્સ) &bull; ૧૧૨ (પોલીસ/ઇમરજન્સી) &bull; ૧૦૯૮ (ચાઇલ્ડ હેલ્પલાઇન)' +
      '</div>' +
      '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
        '<th style="width:8%;">' + cell('ક્રમ', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
        '<th style="width:74%;">' + cell('પ્રાથમિક સારવાર સામગ્રી', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
        '<th style="width:18%;">' + cell('ચકાસણી', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
    return [{ label: 'ફર્સ્ટ-એઇડ કિટ', body: body, leftSign: 'ફર્સ્ટ-એઇડ ઇન્ચાર્જ સહી' }];
  }

  function buildDriverUndertaking(ctx) {
    const b = ctx.buses[0] || {};
    const body =
      letterheadHtml(ctx, false) +
      docBannerHtml('વાહન અને ડ્રાઇવર સુરક્ષા બાંહેધરી પત્રક') +
      '<table class="pdf-table" style="margin-bottom:12px;"><tbody>' +
        '<tr><td style="width:32%;background:#F8FAFC;">' + cell('<strong>વાહન રજીસ્ટ્રેશન નં.</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell(esc(b.regNo || '________________'), 'pdf-cell-left', 'font-size:9.5px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>ટ્રાવેલ્સ / ડેપો નામ</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell(esc(b.operator || getModeGu(b.mode)), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>ડ્રાઇવરનું નામ & મોબાઈલ</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell(esc((b.driverName || '________________') + (b.driverMobile ? (' (મો. ' + b.driverMobile + ')') : '')), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>ડ્રાઇવિંગ લાયસન્સ નં.</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell(esc(b.licenceNo || '________________'), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>સહાયક / કંડક્ટર નામ</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell(esc((b.conductorName || '—') + (b.conductorMobile ? (' (મો. ' + b.conductorMobile + ')') : '')), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
      '</tbody></table>' +
      '<div style="font-size:10.3px;line-height:1.75;color:#1E293B;">' +
        '<p style="margin:0 0 8px;">હું નીચે સહી કરનાર વાહન ચાલક બાંહેધરી આપું છું કે:</p>' +
        '<ol style="margin:0;padding-left:20px;">' +
          '<li>મારા પાસે ભારે પેસેન્જર વાહન ચલાવવાનું માન્ય ડ્રાઇવિંગ લાયસન્સ તથા બેઝ છે અને વાહનના તમામ કાગળો (RC, વીમો, પરમીટ, ફિટનેસ, PUC) ચાલુ સ્થિતિમાં છે.</li>' +
          '<li>પ્રવાસ દરમિયાન કોઈપણ પ્રકારના વ્યસન કે નશાનું સેવન કરીશ નહીં અને વાહન નિયત ગતિ મર્યાદામાં જ ચલાવીશ.</li>' +
          '<li>રાત્રિના સમયે જોખમી ડ્રાઇવિંગ ટાળીશ તથા વિદ્યાર્થીઓની સલામતીને સર્વોચ્ચ પ્રાથમિકતા આપીશ.</li>' +
          '<li>વાહનમાં કાર્યરત ફાયર એક્સટિંગ્વિશર, ફર્સ્ટ-એઇડ બોક્સ અને ઇમરજન્સી એક્ઝિટ ખુલ્લું રાખીશ.</li>' +
        '</ol>' +
      '</div>';
    return [{ label: 'ડ્રાઇવર બાંહેધરી', body: body, leftSign: 'વાહન ચાલક (ડ્રાઇવર) સહી' }];
  }

  /* ==================== MAIN 19-POINT APPROVAL PACK EXPORT ==================== */
  async function exportApprovalPackPdf(tour, resolved, selectedDocIds, st) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) return;
    const school = (st && st.school) || {};
    const td = (tour && tour.tour_data) || {};
    const pm = td.packetMeta || {};
    const brand = await loadBranding(school);

    const ctx = {
      tour: tour,
      td: td,
      pm: pm,
      school: school,
      district: tour.district || td.district || '',
      taluka: td.taluka || '',
      gov: getGovBody(pm.govBodyType || 'smc'),
      logoUrl: brand.logoUrl,
      signUrl: brand.signUrl,
      saraswatiUrl: brand.saraswatiUrl,
      students: resolved.students || [],
      boysCount: resolved.boysCount || 0,
      girlsCount: resolved.girlsCount || 0,
      staff: resolved.staff || [],
      femaleStaffCount: resolved.femaleStaffCount || 0,
      leadStaff: resolved.leadStaff || null,
      buses: td.buses || [],
      smcMembers: (st && st.smc_members) || [],
      pageRanges: {}
    };

    const activeIds = (Array.isArray(selectedDocIds) && selectedDocIds.length)
      ? selectedDocIds
      : DOC_CATALOG.filter(function (d) { return d.defaultOn; }).map(function (d) { return d.id; });

    const renderDoc = function (id) {
      if (id === 'forwarding_letter') return buildForwardingLetter(ctx);
      if (id === 'parishisht_1') return buildParishisht1(ctx);
      if (id === 'student_list') return buildStudentList(ctx);
      if (id === 'teacher_duties') return buildTeacherDuties(ctx);
      if (id === 'cert_parent_consent') {
        return buildCertPage(ctx, '૫. પ્રમાણપત્ર — વાલી સંમતિ',
          '(વાલી બેઠક તથા સંમતિ પત્રક અંગેનું પ્રમાણપત્ર — ક્રમ નં. ૫)',
          'આથી પ્રમાણપત્ર આપવામાં આવે છે કે, શાળા દ્વારા શિક્ષણ વિભાગના ઠરાવ ક્રમાંક: <strong>' + STATE_GR_REF + '</strong> માં સૂચવેલ સૂચનાઓ મુજબ જે વિદ્યાર્થીઓ શૈક્ષણિક પ્રવાસમાં સામેલ છે તેમના વાલીઓ સાથે બેઠક' + (td.parentMeetingDate ? (' (તા. <strong>' + esc(fmtDateIN(td.parentMeetingDate)) + '</strong>)') : '') + ' યોજીને તેમને સૂચિત શૈક્ષણિક પ્રવાસ આયોજનથી અવગત કરેલ છે તથા પ્રવાસમાં જોડાનાર બાળકોના વાલી પાસેથી લેખિત સંમતિ તથા ઓળખ પુરાવો મેળવી શાળા કક્ષાએ સુરક્ષિત રાખવામાં આવેલ છે.',
          [
            '<strong>પ્રવાસનું નામ :</strong> ' + esc(tour.tour_title || '—') + ' &nbsp;|&nbsp; <strong>પ્રવાસ તારીખ :</strong> ' + esc(fmtDateIN(tour.from_date)),
            '<strong>ભાગ લેનાર વિદ્યાર્થીઓ :</strong> કુલ ' + toGuDigits(ctx.students.length) + ' (કુમાર: ' + toGuDigits(ctx.boysCount) + ', કન્યા: ' + toGuDigits(ctx.girlsCount) + ')'
          ]);
      }
      if (id === 'cert_gr_compliance') {
        return buildCertPage(ctx, '૬. પ્રમાણપત્ર — પરિપત્ર પાલન',
          '(તા.૨૪/૧૦/૨૦૨૪ ના ઠરાવની સૂચનાઓના પાલનની બાંહેધરી — ક્રમ નં. ૬)',
          'આથી પ્રમાણપત્ર આપવામાં આવે છે કે, શાળા દ્વારા શિક્ષણ વિભાગના ઠરાવ ક્રમાંક: <strong>' + STATE_GR_REF + '</strong> માં સૂચવેલ તમામ સૂચનાઓ, વિદ્યાર્થી સુરક્ષા ધોરણો તેમજ કાર્યપદ્ધતિનું ચુસ્તપણે પાલન કરવાની સંપૂર્ણ બાંહેધરી આપવામાં આવે છે.',
          [
            '<strong>પ્રવાસનું નામ :</strong> ' + esc(tour.tour_title || '—') + ' &nbsp;|&nbsp; <strong>સ્થળ :</strong> ' + esc((td.venues || []).join(', ') || '—'),
            '<strong>શિક્ષક-વિદ્યાર્થી પ્રમાણ :</strong> ' + toGuDigits(ctx.students.length) + ' વિદ્યાર્થી સામે ' + toGuDigits(ctx.staff.length) + ' સ્ટાફ (મહિલા એસ્કોર્ટ: ' + toGuDigits(ctx.femaleStaffCount) + ')'
          ]);
      }
      if (id === 'smc_tharaav') return buildSmcTharaav(ctx);
      if (id === 'route_schedule') return buildRouteSchedule(ctx);
      if (id === 'police_letter') return buildPoliceLetter(ctx);
      if (id === 'rto_letter') return buildRtoLetter(ctx);
      if (id === 'cert_id_cards') {
        return buildCertPage(ctx, '૧૮. પ્રમાણપત્ર — ઓળખકાર્ડ',
          '(તમામ સ્ટાફ તથા વિદ્યાર્થીઓના ઓળખકાર્ડ અંગેનું પ્રમાણપત્ર — ક્રમ નં. ૧૮)',
          'આથી પ્રમાણપત્ર આપવામાં આવે છે કે, શાળા દ્વારા શિક્ષણ વિભાગના ઠરાવ ક્રમાંક: <strong>' + STATE_GR_REF + '</strong> માં સૂચવેલ સૂચનાઓ મુજબ શૈક્ષણિક પ્રવાસમાં જોડાનાર તમામ સ્ટાફ, વાહન ચાલક-સહાયક તથા વિદ્યાર્થીઓ પાસે જરૂરી માહિતી અને કટોકટી સંપર્ક સાથેના ઓળખકાર્ડ (ID Card) ઉપલબ્ધ છે અને પ્રવાસ દરમિયાન અચૂકપણે સાથે રાખવામાં આવશે.',
          [
            '<strong>પ્રવાસનું નામ :</strong> ' + esc(tour.tour_title || '—') + ' &nbsp;|&nbsp; <strong>તારીખ :</strong> ' + esc(fmtDateIN(tour.from_date)),
            '<strong>કુલ ઓળખકાર્ડ :</strong> વિદ્યાર્થીઓ (' + toGuDigits(ctx.students.length) + ') + શૈક્ષણિક સ્ટાફ (' + toGuDigits(ctx.staff.length) + ') + વાહન સ્ટાફ'
          ]);
      }
      if (id === 'cert_fire_safety') {
        const bDesc = ctx.buses.length
          ? ctx.buses.map(function (b) { return (b.regNo || b.label || 'બસ') + ' (' + (b.operator || getModeGu(b.mode)) + (b.hasGps !== false ? ', GPS યુક્ત' : '') + ')'; }).join(' ; ')
          : '—';
        return buildCertPage(ctx, '૧૯. પ્રમાણપત્ર — ફાયર સેફ્ટી',
          '(વાહનમાં ફાયર સેફ્ટીના સાધનોની ઉપલબ્ધતા અંગેનું પ્રમાણપત્ર — ક્રમ નં. ૧૯)',
          'આથી પ્રમાણપત્ર આપવામાં આવે છે કે, શાળા દ્વારા શિક્ષણ વિભાગના ઠરાવ ક્રમાંક: <strong>' + STATE_GR_REF + '</strong> માં સૂચવેલ સૂચનાઓ મુજબ શૈક્ષણિક પ્રવાસમાં ઉપયોગમાં લેનાર વાહનમાં ફાયર સેફ્ટીના સાધનો (Fire Extinguisher) પૂરતા પ્રમાણમાં અને કાર્યરત સ્થિતિમાં ઉપલબ્ધ છે તથા તેના ઉપયોગ અંગે સ્ટાફ અને વિદ્યાર્થીઓને પ્રાથમિક જાણકારી આપવામાં આવેલ છે.',
          [
            '<strong>પ્રવાસનું નામ :</strong> ' + esc(tour.tour_title || '—') + ' &nbsp;|&nbsp; <strong>તારીખ :</strong> ' + esc(fmtDateIN(tour.from_date)),
            '<strong>વાહન વિગત :</strong> ' + esc(bDesc)
          ]);
      }
      if (id === 'ticket_age_list') return buildTicketAgeList(ctx);
      if (id === 'parent_consent') return buildParentConsents2Up(ctx);
      if (id === 'first_aid_kit') return buildFirstAidKit(ctx);
      if (id === 'driver_undertaking') return buildDriverUndertaking(ctx);
      return [];
    };

    // Pass 1: Compute exact page ranges for Parishisht-1
    let cursor = 1;
    activeIds.forEach(function (id) {
      const items = renderDoc(id);
      if (items.length) {
        ctx.pageRanges[id] = { start: cursor, end: cursor + items.length - 1 };
        cursor += items.length;
      }
    });
    const totalPages = Math.max(1, cursor - 1);

    // Pass 2: Render final pages with accurate page ranges & page numbers
    const finalPages = [];
    let pNum = 1;
    activeIds.forEach(function (id) {
      const items = renderDoc(id);
      items.forEach(function (item) {
        if (item.rawPageHtml) {
          finalPages.push({ label: item.label, html: item.rawPageHtml });
        } else if (item.rawNoFooter) {
          finalPages.push({
            label: item.label,
            html: '<div class="pdf-page"><div class="pdf-sheet" style="padding:16px 20px;">' + item.body + '</div></div>'
          });
        } else {
          finalPages.push({
            label: item.label,
            html: wrapPortraitPage(item.body, signFooterHtml(ctx, item.leftSign, pNum, totalPages))
          });
        }
        pNum++;
      });
    });

    const fname = 'Shala_Pravas_Approval_' + global.SS_PDF.cleanFilename(tour.tour_title || 'Tour') + '.pdf';
    await global.SS_PDF.renderPagesToPdf(finalPages, fname, { orientation: 'portrait' });
  }

  /* ==================== BUS SEATING CHART A4 PDF ==================== */
  async function exportBusSeatingPdf(tour, bus, layout, busMap, resolved, st) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) return;
    const school = (st && st.school) || {};
    const brand = await loadBranding(school);
    const stuById = {};
    (resolved.students || []).forEach(function (s) { stuById[s.id] = s; });
    const stfById = {};
    (resolved.staff || []).forEach(function (t) { stfById[t.id] = t; });

    const ctx = {
      tour: tour,
      td: tour.tour_data || {},
      pm: (tour.tour_data && tour.tour_data.packetMeta) || {},
      school: school,
      district: tour.district || '',
      taluka: (tour.tour_data && tour.tour_data.taluka) || '',
      logoUrl: brand.logoUrl,
      signUrl: brand.signUrl,
      saraswatiUrl: brand.saraswatiUrl
    };

    let boys = 0, girls = 0, tchs = 0;
    const seatRows = [];
    layout.allSeats.forEach(function (s) {
      const occ = busMap[String(s.seatNo)];
      if (!occ) return;
      if (occ.type === 'teacher') {
        tchs++;
        const tr = stfById[occ.id];
        if (tr) seatRows.push({ seatNo: s.seatNo, name: tr.name, tag: 'શિક્ષક (' + (tr.role || 'એસ્કોર્ટ') + ')', std: 'સ્ટાફ', mob: tr.mobile || '—' });
      } else {
        const stObj = stuById[occ.id];
        if (stObj) {
          if (stObj.gender === 'Girl') girls++;
          else boys++;
          seatRows.push({ seatNo: s.seatNo, name: stObj.name, tag: stObj.gender === 'Girl' ? 'કન્યા' : 'કુમાર', std: stObj.std + (stObj.div ? ('-' + stObj.div) : ''), mob: stObj.parentMobile || '—' });
        }
      }
    });

    const seatBox = function (seatObj) {
      const occ = busMap[String(seatObj.seatNo)];
      let bg = '#F8FAFC', bdr = '#CBD5E1', col = '#64748B', nm = 'ખાલી', sub = '';
      if (occ && occ.type === 'teacher') {
        const tr = stfById[occ.id];
        bg = '#FEF3C7'; bdr = '#D97706'; col = '#92400E';
        nm = tr ? tr.name.split(/\s+/).slice(0, 2).join(' ') : 'શિક્ષક';
        sub = 'સ્ટાફ';
      } else if (occ) {
        const stObj = stuById[occ.id];
        if (stObj) {
          const isG = stObj.gender === 'Girl';
          bg = isG ? '#FCE7F3' : '#DBEAFE';
          bdr = isG ? '#DB2777' : '#2563EB';
          col = isG ? '#9D174D' : '#1E40AF';
          nm = stObj.name.split(/\s+/).slice(0, 2).join(' ');
          sub = 'ધો.' + (stObj.std || '');
        }
      }
      return '<div style="border:1.2px solid ' + bdr + ';background:' + bg + ';border-radius:6px;padding:3px 4px;text-align:center;min-height:36px;display:flex;flex-direction:column;justify-content:center;">' +
        '<div style="font-size:8px;font-weight:700;color:' + col + ';">#' + seatObj.seatNo + (sub ? (' · ' + esc(sub)) : '') + '</div>' +
        '<div style="font-size:8px;font-weight:700;color:#0F172A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(nm) + '</div>' +
      '</div>';
    };

    const gridRowsHtml = layout.rows.map(function (row) {
      return '<div style="display:grid;grid-template-columns:' + layout.leftCols + 'fr 22px ' + layout.rightCols + 'fr;gap:5px;margin-bottom:5px;align-items:center;">' +
        '<div style="display:grid;grid-template-columns:repeat(' + layout.leftCols + ',1fr);gap:4px;">' + row.left.map(seatBox).join('') + '</div>' +
        '<div style="text-align:center;font-size:7.5px;color:#94A3B8;font-weight:700;">R' + (row.row + 1) + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(' + layout.rightCols + ',1fr);gap:4px;">' + row.right.map(seatBox).join('') + '</div>' +
      '</div>';
    }).join('') +
    (layout.rearBench.length
      ? ('<div style="margin-top:6px;padding-top:6px;border-top:1.5px dashed #94A3B8;display:grid;grid-template-columns:repeat(' + layout.rearBench.length + ',1fr);gap:4px;">' + layout.rearBench.map(seatBox).join('') + '</div>')
      : '');

    const page1Body =
      letterheadHtml(ctx, false) +
      docBannerHtml('બસ બેઠક વ્યવસ્થા ચાર્ટ — ' + (bus.regNo || bus.label || 'બસ')) +
      '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:6px 10px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:7px;font-size:9px;font-weight:600;color:#1E3A5F;margin-bottom:8px;">' +
        '<span>પ્રવાસ: <strong>' + esc(tour.tour_title || '—') + '</strong> (' + esc(fmtDateIN(tour.from_date)) + ')</span>' +
        '<span>ડ્રાઇવર: ' + esc(bus.driverName || '—') + ' (' + esc(bus.driverMobile || '—') + ')</span>' +
        '<span>સ્ટાફ: ' + toGuDigits(tchs) + ' | કુમાર: ' + toGuDigits(boys) + ' | કન્યા: ' + toGuDigits(girls) + ' / ' + toGuDigits(layout.capacity) + '</span>' +
      '</div>' +
      '<div style="border:1.5px solid #1E3A5F;border-radius:10px;padding:10px;background:#FFFFFF;">' +
        '<div style="display:flex;justify-content:space-between;font-size:8.8px;font-weight:700;color:#1E3A5F;margin-bottom:6px;padding-bottom:4px;border-bottom:1px solid #E2E8F0;"><span>🚪 પ્રવેશ દ્વાર (આગળ)</span><span>🛞 ડ્રાઇવર કેબિન</span></div>' +
        gridRowsHtml +
      '</div>';

    const pages = [];
    const perPage = 24;
    const listChunks = [];
    for (let i = 0; i < seatRows.length; i += perPage) listChunks.push(seatRows.slice(i, i + perPage));
    const totalP = 1 + listChunks.length;

    pages.push({ label: 'બસ સીટ નકશો', html: wrapPortraitPage(page1Body, signFooterHtml(ctx, 'બસ ઇન્ચાર્જ સહી', 1, totalP)) });

    listChunks.forEach(function (ch, idx) {
      const trs = ch.map(function (r) {
        return '<tr>' +
          '<td>' + cell('<strong>#' + r.seatNo + '</strong>', '', 'font-size:8.6px;color:#1E3A5F;padding:3.5px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(r.name) + '</strong>', 'pdf-cell-left', 'font-size:8.8px;padding:3.5px 6px;') + '</td>' +
          '<td>' + cell(esc(r.std), '', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell(esc(r.tag), '', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell(esc(r.mob), '', 'font-size:8.4px;') + '</td>' +
        '</tr>';
      }).join('');
      const bHtml =
        letterheadHtml(ctx, false) +
        docBannerHtml('સીટવાર મુસાફર યાદી — ' + (bus.regNo || bus.label || 'બસ')) +
        '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
          '<th style="width:10%;">' + cell('સીટ નં.', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
          '<th style="width:42%;">' + cell('મુસાફરનું નામ', 'pdf-cell-left', 'font-size:8.6px;font-weight:700;') + '</th>' +
          '<th style="width:14%;">' + cell('ધોરણ', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
          '<th style="width:16%;">' + cell('વિગત', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
          '<th style="width:18%;">' + cell('સંપર્ક નં.', '', 'font-size:8.6px;font-weight:700;') + '</th>' +
        '</tr></thead><tbody>' + trs + '</tbody></table>';
      pages.push({ label: 'સીટ યાદી (' + (idx + 1) + ')', html: wrapPortraitPage(bHtml, signFooterHtml(ctx, 'બસ ઇન્ચાર્જ સહી', idx + 2, totalP)) });
    });

    const fname = 'Bus_Seating_' + global.SS_PDF.cleanFilename(bus.regNo || tour.tour_title || 'Bus') + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
  }


  /* ==========================================================================
     PHASE 2 (v2.6.1): ZERO-DEPENDENCY OFFLINE QR ENCODER (ISO/IEC 18004 V1-V4)
     ========================================================================== */
  const QR_GF_EXP = new Array(512);
  const QR_GF_LOG = new Array(256);
  (function initQrGalois() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      QR_GF_EXP[i] = x;
      QR_GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  })();

  function qrGfMul(a, b) {
    return (a === 0 || b === 0) ? 0 : QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
  }

  function qrRsEncode(data, ecLen) {
    let gen = [1];
    for (let i = 0; i < ecLen; i++) {
      const nxt = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) {
        nxt[j] ^= gen[j];
        nxt[j + 1] ^= qrGfMul(gen[j], QR_GF_EXP[i]);
      }
      gen = nxt;
    }
    const rem = data.slice();
    for (let k = 0; k < ecLen; k++) rem.push(0);
    for (let i = 0; i < data.length; i++) {
      const coef = rem[i];
      if (coef !== 0) {
        for (let j = 1; j < gen.length; j++) rem[i + j] ^= qrGfMul(gen[j], coef);
      }
    }
    return rem.slice(data.length);
  }

  function buildQrMatrix(text) {
    const raw = [];
    const str = String(text || '');
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 128) raw.push(c);
      else raw.push(63); // ASCII safe fallback for compact QR payload
    }
    const specs = [
      { sz: 21, dcw: 19, eccw: 7,  align: 0 },
      { sz: 25, dcw: 34, eccw: 10, align: 18 },
      { sz: 29, dcw: 55, eccw: 15, align: 22 },
      { sz: 33, dcw: 80, eccw: 20, align: 26 }
    ];
    const sp = specs.find(function (s) { return raw.length <= s.dcw - 2; });
    if (!sp) return null;

    const bits = [];
    const pushBits = function (val, n) {
      for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(4, 4); // Byte mode
    pushBits(raw.length, 8);
    raw.forEach(function (b) { pushBits(b, 8); });
    const remBits = sp.dcw * 8 - bits.length;
    pushBits(0, Math.min(4, Math.max(0, remBits)));
    while (bits.length % 8 !== 0) bits.push(0);

    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      data.push(v);
    }
    const pads = [0xEC, 0x11];
    let pi = 0;
    while (data.length < sp.dcw) { data.push(pads[pi & 1]); pi++; }

    const codewords = data.concat(qrRsEncode(data, sp.eccw));
    const sz = sp.sz;
    const mat = Array.from({ length: sz }, function () { return new Array(sz).fill(0); });
    const isFunc = Array.from({ length: sz }, function () { return new Array(sz).fill(false); });

    const setFunc = function (r, c, v) {
      if (r >= 0 && r < sz && c >= 0 && c < sz) {
        mat[r][c] = v ? 1 : 0;
        isFunc[r][c] = true;
      }
    };
    const placeFinder = function (r0, c0) {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r >= 0 && r < sz && c >= 0 && c < sz) {
            const on = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
              (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
            setFunc(r, c, on ? 1 : 0);
          }
        }
      }
    };
    placeFinder(0, 0);
    placeFinder(0, sz - 7);
    placeFinder(sz - 7, 0);
    for (let i = 8; i < sz - 8; i++) {
      setFunc(6, i, i % 2 === 0 ? 1 : 0);
      setFunc(i, 6, i % 2 === 0 ? 1 : 0);
    }
    if (sp.align) {
      const ar = sp.align;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(ar + dr, ar + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1 ? 1 : 0);
        }
      }
    }
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) setFunc(8, i, 0);
      if (!isFunc[i][8]) setFunc(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, sz - 1 - i, 0);
      setFunc(sz - 1 - i, 8, 0);
    }
    setFunc(sz - 8, 8, 1);

    const allBits = [];
    codewords.forEach(function (cw) {
      for (let i = 7; i >= 0; i--) allBits.push((cw >> i) & 1);
    });
    let bi = 0, up = true;
    for (let col = sz - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < sz; step++) {
        const r = up ? (sz - 1 - step) : step;
        for (let d = 0; d < 2; d++) {
          const c = col - d;
          if (!isFunc[r][c]) {
            let bit = bi < allBits.length ? allBits[bi++] : 0;
            if ((r + c) % 2 === 0) bit ^= 1; // Mask 0
            mat[r][c] = bit;
          }
        }
      }
      up = !up;
    }

    // Format info: ECC Level L (01) + Mask 0 (000)
    const fmtData = (1 << 3) | 0;
    let rem = fmtData << 10;
    for (let i = 4; i >= 0; i--) {
      if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
    }
    const fmt = ((fmtData << 10) | rem) ^ 0x5412;
    for (let i = 0; i < 6; i++) {
      const b = (fmt >> i) & 1;
      mat[8][sz - 1 - i] = b;
      mat[i][8] = b;
    }
    mat[8][sz - 7] = (fmt >> 6) & 1;
    mat[7][8] = (fmt >> 6) & 1;
    mat[8][sz - 8] = (fmt >> 7) & 1;
    mat[8][8] = (fmt >> 7) & 1;
    mat[8][7] = (fmt >> 8) & 1;
    mat[sz - 7][8] = (fmt >> 8) & 1;
    for (let i = 9; i < 15; i++) {
      const b = (fmt >> i) & 1;
      mat[8][14 - i] = b;
      mat[sz - 15 + i][8] = b;
    }
    return mat;
  }

  function makeQrDataUrl(text) {
    try {
      const mat = buildQrMatrix(text);
      if (!mat) return '';
      const sz = mat.length;
      const cellPx = 4;
      const quiet = 3;
      const dim = (sz + quiet * 2) * cellPx;
      const canvas = document.createElement('canvas');
      canvas.width = dim;
      canvas.height = dim;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, dim, dim);
      ctx.fillStyle = '#0F172A';
      for (let r = 0; r < sz; r++) {
        for (let c = 0; c < sz; c++) {
          if (mat[r][c]) ctx.fillRect((c + quiet) * cellPx, (r + quiet) * cellPx, cellPx, cellPx);
        }
      }
      return canvas.toDataURL('image/png');
    } catch (e) {
      return '';
    }
  }

  function qrShortCode(id) {
    return (String(id || 'NONE').replace(/[^A-Za-z0-9]/g, '').slice(-8) || 'NONE').toUpperCase();
  }

  function qrCrc16(str) {
    let crc = 0xFFFF;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i);
      for (let j = 0; j < 8; j++) {
        crc = (crc & 1) ? ((crc >>> 1) ^ 0xA001) : (crc >>> 1);
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  function encodeStudentQrPayload(tourId, studentId) {
    const body = 'SP1|' + qrShortCode(tourId) + '|' + qrShortCode(studentId);
    return body + '|' + qrCrc16(body);
  }

  function decodeStudentQrPayload(rawText) {
    const parts = String(rawText || '').trim().split('|');
    if (parts.length !== 4 || parts[0] !== 'SP1') return null;
    const body = parts.slice(0, 3).join('|');
    if (qrCrc16(body) !== String(parts[3] || '').toUpperCase()) return null;
    return { tourShort: parts[1], stuShort: parts[2] };
  }

  /* ==================== BUS SEAT STICKERS PDF (18-UP CUT-READY A4) ==================== */
  async function exportSeatStickersPdf(tour, bus, layout, busMap, resolved, st) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) return;
    const school = (st && st.school) || {};
    const sName = school.school_name_gu || school.school_name_en || 'શાળા પ્રવાસ';
    const stuById = {}; (resolved.students || []).forEach(function (s) { stuById[s.id] = s; });
    const stfById = {}; (resolved.staff || []).forEach(function (t) { stfById[t.id] = t; });

    const items = layout.allSeats.map(function (s) {
      const occ = busMap[String(s.seatNo)];
      let name = 'ખાલી સીટ', sub = '—', tag = 'ખાલી', accent = '#64748B', bg = '#F8FAFC';
      if (occ && occ.type === 'teacher') {
        const tr = stfById[occ.id];
        name = tr ? tr.name : 'શિક્ષક';
        sub = tr ? (tr.designation || 'સ્ટાફ') : 'સ્ટાફ';
        tag = 'શિક્ષક'; accent = '#B45309'; bg = '#FEF3C7';
      } else if (occ) {
        const stu = stuById[occ.id];
        if (stu) {
          name = stu.name;
          sub = 'ધો.' + (stu.std || '') + (stu.div ? ('-' + stu.div) : '') + (stu.grNo ? (' · GR ' + stu.grNo) : '');
          if (stu.gender === 'Girl') { tag = 'કન્યા'; accent = '#0F766E'; bg = '#E6F4F1'; }
          else { tag = 'કુમાર'; accent = '#1E3A5F'; bg = '#E9EFF7'; }
        }
      }
      return { seatNo: s.seatNo, name: name, sub: sub, tag: tag, accent: accent, bg: bg };
    });

    const perPage = 18; // 3 cols x 6 rows
    const pages = [];
    for (let i = 0; i < items.length; i += perPage) {
      const ch = items.slice(i, i + perPage);
      const pNum = pages.length + 1;
      const gridHtml = ch.map(function (it) {
        return '<div style="border:1.5px dashed #94A3B8;border-radius:10px;padding:7px 8px;background:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.22;">' +
          '<div style="font-size:8.5px;color:#475569;font-weight:600;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(sName) + '</div>' +
          '<div style="margin:5px 0 4px;display:inline-flex;align-items:center;justify-content:center;background:' + it.accent + ';color:#FFFFFF;font-size:14.5px;font-weight:700;padding:3px 13px;border-radius:8px;">સીટ ' + toGuDigits(it.seatNo) + '</div>' +
          '<div style="font-size:11.2px;font-weight:700;color:#0F172A;word-break:break-word;">' + esc(it.name) + '</div>' +
          '<div style="font-size:9px;color:#475569;margin-top:2px;">' + esc(it.sub) + '</div>' +
          '<div style="margin-top:4px;display:flex;align-items:center;justify-content:center;gap:5px;">' +
            '<span style="background:' + it.bg + ';color:' + it.accent + ';font-size:8.8px;font-weight:700;padding:1.5px 8px;border-radius:99px;">' + esc(it.tag) + '</span>' +
            '<span style="font-size:8.4px;color:#64748B;font-weight:600;">' + esc(bus.regNo || '') + '</span>' +
          '</div>' +
        '</div>';
      }).join('');

      const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:16px 18px;display:flex;flex-direction:column;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid #1E3A5F;padding-bottom:6px;margin-bottom:9px;font-size:10.5px;">' +
          '<strong style="color:#1E3A5F;">🏷️ સીટ નંબર સ્ટીકર — ' + esc(bus.regNo || bus.label || 'બસ') + '</strong>' +
          '<span style="color:#475569;">' + esc(tour.tour_title || '') + ' • પેજ ' + toGuDigits(pNum) + '</span>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:repeat(6,154px);gap:8px;flex:1;">' + gridHtml + '</div>' +
      '</div></div>';
      pages.push({ label: 'સીટ સ્ટીકર્સ (' + pNum + ')', html: html });
    }

    const fname = 'Seat_Stickers_' + global.SS_PDF.cleanFilename(bus.regNo || tour.tour_title || 'Bus') + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
  }

  /* ==================== SAFETY ID CARDS PDF — STUDENTS (4 FOLD-PAIRS / A4) ==================== */
  async function exportStudentIdCardsPdf(tour, resolved, seatLookup, st, options) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) return;
    const opts = options || {};
    const hideParentPhone = Boolean(opts.hideParentPhone);
    const school = (st && st.school) || {};
    const sName = school.school_name_gu || school.school_name_en || 'શાળા પ્રવાસ';
    const brand = await loadBranding(school);
    const students = resolved.students || [];
    if (!students.length) return;

    // Load student photos via SS_PHOTOS
    const photoMap = {};
    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      if (s.photoPath && global.SS_PHOTOS) {
        try {
          const u = await global.SS_PHOTOS.getAssetDataUrl(s.photoPath);
          if (u) photoMap[s.id] = u;
        } catch (e) { /* ignore */ }
      }
    }

    const busesById = {};
    (tour.tour_data && tour.tour_data.buses || []).forEach(function (b) { busesById[b.id] = b; });
    const lead = resolved.leadStaff;
    const pName = school.principal_name_gu || school.principal_name_en || '';

    const buildPairHtml = function (stu) {
      const sl = seatLookup[stu.id] || {};
      const bus = sl.busId ? busesById[sl.busId] : null;
      const accent = stu.gender === 'Girl' ? '#0F766E' : '#1E3A5F';
      const softBg = stu.gender === 'Girl' ? '#E6F4F1' : '#E9EFF7';
      const qrUrl = makeQrDataUrl(encodeStudentQrPayload(tour.id, stu.id));
      const busTeacher = (resolved.staff || []).find(function (t) { return bus && t.busId === bus.id && t.mobile; });

      const contacts = [];
      if (lead && lead.mobile) contacts.push({ lbl: 'પ્રવાસ કન્વીનર', nm: lead.name, mob: lead.mobile });
      if (busTeacher && (!lead || busTeacher.id !== lead.id)) contacts.push({ lbl: 'બસ ઇન્ચાર્જ', nm: busTeacher.name, mob: busTeacher.mobile });
      if (bus && bus.driverMobile) contacts.push({ lbl: 'બસ ડ્રાઇવર', nm: bus.driverName || 'ડ્રાઇવર', mob: bus.driverMobile });
      if (!contacts.length && pName) contacts.push({ lbl: 'આચાર્યશ્રી', nm: pName, mob: '' });

      const front =
        '<div style="border:1.8px solid ' + accent + ';border-radius:10px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#FFFFFF;height:224px;">' +
          '<div style="background:' + accent + ';color:#FFFFFF;padding:5px 8px;display:flex;align-items:center;gap:6px;">' +
            (brand.logoUrl ? '<img src="' + brand.logoUrl + '" style="width:24px;height:24px;border-radius:5px;background:#FFF;padding:1px;object-fit:contain;flex-shrink:0;" />' : '') +
            '<div style="min-width:0;flex:1;">' +
              '<div style="font-size:9.2px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(sName) + '</div>' +
              '<div style="font-size:7.6px;opacity:0.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc((tour.tour_title || '') + ' · ' + fmtDateIN(tour.from_date)) + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;padding:7px 8px;flex:1;">' +
            '<div style="width:58px;display:flex;flex-direction:column;align-items:center;gap:3px;flex-shrink:0;">' +
              (photoMap[stu.id]
                ? '<img src="' + photoMap[stu.id] + '" style="width:54px;height:66px;object-fit:cover;border-radius:6px;border:1.2px solid #CBD5E1;" />'
                : '<div style="width:54px;height:66px;border-radius:6px;border:1.2px dashed #94A3B8;background:#F8FAFC;display:flex;align-items:center;justify-content:center;text-align:center;font-size:7.8px;color:#64748B;">પાસપોર્ટ<br/>ફોટો</div>') +
              (stu.bloodGroup ? '<span style="background:#FEF2F2;color:#B91C1C;border:1px solid #FCA5A5;border-radius:99px;font-size:7.6px;font-weight:700;padding:1px 6px;">🩸 ' + esc(stu.bloodGroup) + '</span>' : '') +
            '</div>' +
            '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">' +
              '<div style="font-size:10.8px;font-weight:700;color:#0F172A;line-height:1.22;">' + esc(stu.name) + '</div>' +
              '<div style="font-size:8.4px;color:#475569;">ધોરણ: <strong>' + esc(stu.std + (stu.div ? ('-' + stu.div) : '')) + '</strong>' + (stu.grNo ? (' | GR: <strong>' + esc(stu.grNo) + '</strong>') : '') + '</div>' +
              '<div style="display:grid;grid-template-columns:1.25fr 0.75fr;gap:4px;margin-top:2px;">' +
                '<div style="background:' + softBg + ';border:1px solid ' + accent + ';border-radius:6px;padding:3px 5px;text-align:center;color:' + accent + ';">' +
                  '<div style="font-size:7px;font-weight:600;">બસ નં.</div>' +
                  '<div style="font-size:8.4px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc((bus && bus.regNo) || '—') + '</div>' +
                '</div>' +
                '<div style="background:' + accent + ';border-radius:6px;padding:3px 5px;text-align:center;color:#FFFFFF;">' +
                  '<div style="font-size:7px;font-weight:600;">સીટ નં.</div>' +
                  '<div style="font-size:10.5px;font-weight:700;">' + (sl.seatNo ? toGuDigits(sl.seatNo) : '—') + '</div>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div style="width:66px;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;">' +
              (qrUrl ? '<img src="' + qrUrl + '" style="width:62px;height:62px;object-fit:contain;border:1px solid #E2E8F0;border-radius:4px;" />' : '<div style="width:60px;height:60px;border:1px solid #CBD5E1;display:flex;align-items:center;justify-content:center;font-size:8px;">QR</div>') +
              '<div style="font-size:7px;color:#64748B;margin-top:2px;font-weight:600;">QR હાજરી</div>' +
            '</div>' +
          '</div>' +
          '<div style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:3px 8px;display:flex;justify-content:space-between;font-size:7.6px;font-weight:700;color:#334155;">' +
            '<span>શૈક્ષણિક પ્રવાસ ઓળખપત્ર</span><span>' + esc(stu.gender === 'Girl' ? 'કન્યા' : 'કુમાર') + '</span>' +
          '</div>' +
        '</div>';

      const back =
        '<div style="border:1.8px solid ' + accent + ';border-radius:10px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#FFFFFF;height:224px;">' +
          '<div style="background:#DC2626;color:#FFFFFF;padding:5px 8px;font-size:8.6px;font-weight:700;text-align:center;">🆘 જો આ બાળક છૂટું પડી ગયું હોય તો તરત સંપર્ક કરો</div>' +
          '<div style="padding:7px 9px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:5px;">' +
            '<div style="font-size:8px;line-height:1.4;color:#1E293B;background:#FEF2F2;border:1px solid #FECACA;border-radius:6px;padding:4px 6px;">' +
              '"હું <strong>' + esc(sName) + '</strong> ના શૈક્ષણિક પ્રવાસમાં છું. જો હું મારા શિક્ષક કે બસથી છૂટો/છૂટી પડી ગયો/ગઈ હોઉં, તો કૃપા કરી નીચેના નંબર પર તરત ફોન કરવા વિનંતી છે."' +
            '</div>' +
            '<div style="border:1px solid #CBD5E1;border-radius:6px;padding:5px 7px;background:#F8FAFC;display:flex;flex-direction:column;gap:3px;font-size:8px;">' +
              contacts.slice(0, 3).map(function (c) {
                return '<div style="display:flex;justify-content:space-between;gap:4px;"><span>' + esc(c.lbl + ': ' + c.nm.split(/\s+/).slice(0, 2).join(' ')) + '</span><strong style="color:#1E3A5F;">📞 ' + esc(c.mob || '—') + '</strong></div>';
              }).join('') +
              (!hideParentPhone && stu.parentMobile
                ? ('<div style="display:flex;justify-content:space-between;gap:4px;border-top:1px dashed #CBD5E1;padding-top:3px;margin-top:2px;"><span>વાલી સંપર્ક</span><strong style="color:#0F766E;">📞 ' + esc(stu.parentMobile) + '</strong></div>')
                : '') +
            '</div>' +
          '</div>' +
          '<div style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:3px 8px;display:flex;justify-content:space-between;align-items:center;font-size:7.6px;font-weight:700;color:#334155;">' +
            '<span>કટોકટી: ૧૧૨ / ૧૦૮</span><span>આચાર્યશ્રી સહી સિક્કો</span>' +
          '</div>' +
        '</div>';

      return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-bottom:8px;border-bottom:1px dashed #CBD5E1;">' + front + back + '</div>';
    };

    const perPage = 4; // 4 front+back fold-ready pairs per A4 page
    const pages = [];
    for (let i = 0; i < students.length; i += perPage) {
      const ch = students.slice(i, i + perPage);
      const pNum = pages.length + 1;
      const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:14px 16px;display:flex;flex-direction:column;gap:9px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:9px;font-weight:700;color:#1E3A5F;border-bottom:1.5px solid #1E3A5F;padding-bottom:4px;">' +
          '<span>🪪 વિદ્યાર્થી સુરક્ષા ઓળખપત્રો (Front + Back Fold Sheet) — ' + esc(tour.tour_title || '') + '</span>' +
          '<span>પેજ ' + toGuDigits(pNum) + ' / ' + toGuDigits(Math.ceil(students.length / perPage)) + '</span>' +
        '</div>' +
        ch.map(buildPairHtml).join('') +
      '</div></div>';
      pages.push({ label: 'વિદ્યાર્થી ID કાર્ડ (' + pNum + ')', html: html });
    }

    const fname = 'Tour_Student_IDCards_' + global.SS_PDF.cleanFilename(tour.tour_title || 'Tour') + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
  }

  /* ==================== SAFETY ID CARDS PDF — STAFF, DRIVERS & HELPERS ==================== */
  async function exportStaffDriverIdCardsPdf(tour, resolved, st) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) return;
    const school = (st && st.school) || {};
    const sName = school.school_name_gu || school.school_name_en || 'શાળા પ્રવાસ';
    const brand = await loadBranding(school);
    const staffPhotoById = {};
    const allStaff = (st && st.staff) || [];
    for (let i = 0; i < allStaff.length; i++) {
      if (allStaff[i].photo_path && global.SS_PHOTOS) {
        try {
          const u = await global.SS_PHOTOS.getAssetDataUrl(allStaff[i].photo_path);
          if (u) staffPhotoById[allStaff[i].id] = u;
        } catch (e) { /* ignore */ }
      }
    }

    const buses = (tour.tour_data && tour.tour_data.buses) || [];
    const busMap = {};
    buses.forEach(function (b) { busMap[b.id] = b; });

    const people = [];
    (resolved.staff || []).forEach(function (t) {
      const b = t.busId ? busMap[t.busId] : null;
      people.push({
        kind: 'staff',
        accent: '#1E3A5F',
        softBg: '#EEF4FA',
        badge: t.role || 'એસ્કોર્ટ શિક્ષક',
        name: t.name,
        sub: t.designation || 'શિક્ષક',
        mobile: t.mobile || '',
        extra: '',
        busReg: b ? (b.regNo || b.label) : 'તમામ બસ',
        photoUrl: t.staffId ? (staffPhotoById[t.staffId] || '') : ''
      });
    });
    buses.forEach(function (b) {
      if (b.driverName) {
        people.push({
          kind: 'driver',
          accent: '#B45309',
          softBg: '#FEF3C7',
          badge: 'વાહન ચાલક (ડ્રાઇવર)',
          name: b.driverName,
          sub: b.operator || getModeGu(b.mode),
          mobile: b.driverMobile || '',
          extra: b.licenceNo ? ('DL: ' + b.licenceNo) : '',
          busReg: b.regNo || b.label || '—',
          photoUrl: ''
        });
      }
      if (b.conductorName) {
        people.push({
          kind: 'helper',
          accent: '#0F766E',
          softBg: '#E6F4F1',
          badge: 'સહાયક / કંડક્ટર',
          name: b.conductorName,
          sub: b.operator || getModeGu(b.mode),
          mobile: b.conductorMobile || '',
          extra: '',
          busReg: b.regNo || b.label || '—',
          photoUrl: ''
        });
      }
    });

    if (!people.length) return;
    const pName = school.principal_name_gu || school.principal_name_en || '';
    const leadMob = (resolved.leadStaff && resolved.leadStaff.mobile) || '';

    const buildPair = function (p) {
      const iconLbl = p.kind === 'driver' ? '🛞<br/>ડ્રાઇવર' : p.kind === 'helper' ? '🚌<br/>સહાયક' : '👨‍🏫<br/>સ્ટાફ';
      const front =
        '<div style="border:1.8px solid ' + p.accent + ';border-radius:10px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#FFFFFF;height:224px;">' +
          '<div style="background:' + p.accent + ';color:#FFFFFF;padding:5px 8px;display:flex;align-items:center;gap:6px;">' +
            (brand.logoUrl ? '<img src="' + brand.logoUrl + '" style="width:24px;height:24px;border-radius:5px;background:#FFF;padding:1px;object-fit:contain;" />' : '') +
            '<div style="min-width:0;flex:1;">' +
              '<div style="font-size:9.2px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(sName) + '</div>' +
              '<div style="font-size:7.6px;opacity:0.9;">' + esc((tour.tour_title || '') + ' · ' + fmtDateIN(tour.from_date)) + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:10px;padding:10px;flex:1;">' +
            (p.photoUrl
              ? '<img src="' + p.photoUrl + '" style="width:62px;height:74px;object-fit:cover;border-radius:8px;border:1.5px solid ' + p.accent + ';flex-shrink:0;" />'
              : '<div style="width:62px;height:74px;border-radius:8px;border:1.5px solid ' + p.accent + ';background:' + p.softBg + ';color:' + p.accent + ';display:flex;align-items:center;justify-content:center;text-align:center;font-size:10px;font-weight:700;flex-shrink:0;">' + iconLbl + '</div>') +
            '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px;">' +
              '<span style="display:inline-flex;width:fit-content;background:' + p.softBg + ';color:' + p.accent + ';border:1px solid ' + p.accent + ';border-radius:99px;font-size:8.2px;font-weight:700;padding:1.5px 8px;">' + esc(p.badge) + '</span>' +
              '<div style="font-size:12px;font-weight:700;color:#0F172A;line-height:1.22;">' + esc(p.name) + '</div>' +
              '<div style="font-size:8.8px;color:#475569;">' + esc(p.sub) + '</div>' +
              (p.mobile ? '<div style="font-size:9.5px;font-weight:700;color:#1E3A5F;">📞 ' + esc(p.mobile) + '</div>' : '') +
              (p.extra ? '<div style="font-size:8.2px;color:#475569;font-weight:600;">' + esc(p.extra) + '</div>' : '') +
            '</div>' +
          '</div>' +
          '<div style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:3px 8px;display:flex;justify-content:space-between;font-size:7.8px;font-weight:700;color:#334155;">' +
            '<span>🚌 ' + esc(p.busReg) + '</span><span>અધિકૃત પ્રવાસ ઓળખપત્ર</span>' +
          '</div>' +
        '</div>';

      const back =
        '<div style="border:1.8px solid ' + p.accent + ';border-radius:10px;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;background:#FFFFFF;height:224px;">' +
          '<div style="background:' + p.accent + ';color:#FFFFFF;padding:5px 8px;font-size:8.4px;font-weight:700;text-align:center;">શૈક્ષણિક પ્રવાસ સત્તાવાર ઓળખપત્ર (GR ૨૪/૧૦/૨૦૨૪)</div>' +
          '<div style="padding:8px 10px;flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:6px;">' +
            '<div style="font-size:8.4px;line-height:1.48;color:#1E293B;">' +
              'આ કાર્ડધારક <strong>' + esc(sName) + '</strong> દ્વારા આયોજિત શૈક્ષણિક પ્રવાસ <strong>"' + esc(tour.tour_title || '') + '"</strong> (તા. ' + esc(fmtDateIN(tour.from_date)) + ') ના અધિકૃત <strong>' + esc(p.badge) + '</strong> છે.' +
            '</div>' +
            '<div style="border:1px solid #CBD5E1;border-radius:6px;padding:6px 8px;background:#F8FAFC;font-size:8.2px;display:flex;flex-direction:column;gap:3px;">' +
              '<div style="display:flex;justify-content:space-between;"><span>UDISE કોડ</span><strong>' + esc(school.udise_code || '—') + '</strong></div>' +
              '<div style="display:flex;justify-content:space-between;"><span>વાહન નંબર</span><strong>' + esc(p.busReg) + '</strong></div>' +
              '<div style="display:flex;justify-content:space-between;"><span>આચાર્ય / કન્વીનર</span><strong>' + esc(leadMob || pName || '—') + '</strong></div>' +
            '</div>' +
          '</div>' +
          '<div style="background:#F8FAFC;border-top:1px solid #E2E8F0;padding:3px 8px;display:flex;justify-content:space-between;font-size:7.6px;font-weight:700;color:#334155;">' +
            '<span>કટોકટી: ૧૧૨ / ૧૦૮</span><span>આચાર્યશ્રી સહી સિક્કો</span>' +
          '</div>' +
        '</div>';

      return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-bottom:8px;border-bottom:1px dashed #CBD5E1;">' + front + back + '</div>';
    };

    const perPage = 4;
    const pages = [];
    for (let i = 0; i < people.length; i += perPage) {
      const ch = people.slice(i, i + perPage);
      const pNum = pages.length + 1;
      const html = '<div class="pdf-page"><div class="pdf-sheet" style="padding:14px 16px;display:flex;flex-direction:column;gap:9px;">' +
        '<div style="display:flex;justify-content:space-between;font-size:9px;font-weight:700;color:#1E3A5F;border-bottom:1.5px solid #1E3A5F;padding-bottom:4px;">' +
          '<span>👨‍🏫 સ્ટાફ, ડ્રાઇવર & સહાયક ઓળખપત્રો — ' + esc(tour.tour_title || '') + '</span>' +
          '<span>પેજ ' + toGuDigits(pNum) + ' / ' + toGuDigits(Math.ceil(people.length / perPage)) + '</span>' +
        '</div>' +
        ch.map(buildPair).join('') +
      '</div></div>';
      pages.push({ label: 'સ્ટાફ/ડ્રાઇવર ID (' + pNum + ')', html: html });
    }

    const fname = 'Tour_Staff_Driver_IDCards_' + global.SS_PDF.cleanFilename(tour.tour_title || 'Tour') + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
  }

  /* ==================== POST-TRIP COMPLETION PACK PDF (REPORT + ACCOUNTS + PHOTOS) ==================== */
  async function exportCompletionPackPdf(tour, resolved, fin, st) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) return;
    const school = (st && st.school) || {};
    const td = (tour && tour.tour_data) || {};
    const pm = td.packetMeta || {};
    const brand = await loadBranding(school);
    const ctx = {
      tour: tour,
      td: td,
      pm: pm,
      school: school,
      district: tour.district || td.district || '',
      taluka: td.taluka || '',
      logoUrl: brand.logoUrl,
      signUrl: brand.signUrl,
      saraswatiUrl: brand.saraswatiUrl
    };

    const fmtRs = function (n) { return '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN'); };
    const sentCnt = (resolved.students || []).length;
    const retCnt = td.completionReturned !== undefined && td.completionReturned !== '' ? Number(td.completionReturned) : sentCnt;
    const compNotes = td.completionNotes || 'તમામ વિદ્યાર્થીઓ અને સ્ટાફ સભ્યોએ શૈક્ષણિક પ્રવાસ સફળતાપૂર્વક અને સુરક્ષિત રીતે પૂર્ણ કરેલ છે. પ્રવાસ દરમિયાન કોઈ અનિચ્છનીય બનાવ બનેલ નથી.';

    const photos = (td.photos || []).slice(0, 6);
    const photoUrls = [];
    for (let i = 0; i < photos.length; i++) {
      if (photos[i].path && global.SS_PHOTOS) {
        try {
          const u = await global.SS_PHOTOS.getAssetDataUrl(photos[i].path);
          if (u) photoUrls.push({ url: u, caption: photos[i].caption || '' });
        } catch (e) { /* ignore */ }
      }
    }
    const totalPages = photoUrls.length > 0 ? 3 : 2;

    // Page 1: Completion Report
    const p1Body =
      letterheadHtml(ctx, true) +
      docBannerHtml('શૈક્ષણિક પ્રવાસ પૂર્ણતા અહેવાલ (Tour Completion Report)') +
      '<table class="pdf-table" style="margin-bottom:12px;"><tbody>' +
        '<tr><td style="width:36%;background:#F8FAFC;">' + cell('<strong>પ્રવાસનું નામ અને સ્થળ</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell('<strong>' + esc(tour.tour_title || '—') + '</strong>' + ((td.venues || []).length ? (' (' + esc(td.venues.join(', ')) + ')') : ''), 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>પ્રવાસ તારીખ અને દિવસો</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell('તા. ' + esc(fmtDateIN(tour.from_date)) + ' થી ' + esc(fmtDateIN(tour.to_date || tour.from_date)) + ' (કુલ ' + toGuDigits(calcDays(tour.from_date, tour.to_date)) + ' દિવસ)', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>ગયેલ / સુરક્ષિત પરત વિદ્યાર્થી</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell('ગયેલ: <strong>' + toGuDigits(sentCnt) + '</strong> (કુમાર ' + toGuDigits(resolved.boysCount) + ', કન્યા ' + toGuDigits(resolved.girlsCount) + ') &nbsp;|&nbsp; સુરક્ષિત પરત: <strong style="color:#15803D;">' + toGuDigits(retCnt) + '</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>સાથે રહેલ શૈક્ષણિક સ્ટાફ</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell('કુલ ' + toGuDigits((resolved.staff || []).length) + ' સ્ટાફ (મહિલા એસ્કોર્ટ: ' + toGuDigits(resolved.femaleStaffCount) + ')', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
        '<tr><td style="background:#F8FAFC;">' + cell('<strong>કુલ આવક / ખર્ચ / સિલક</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td><td>' + cell('આવક: <strong>' + fmtRs(fin.totalIncome) + '</strong> &nbsp;|&nbsp; ખર્ચ: <strong>' + fmtRs(fin.totalExpense) + '</strong> &nbsp;|&nbsp; સિલક: <strong style="color:#0F766E;">' + fmtRs(fin.balance) + '</strong>', 'pdf-cell-left', 'font-size:9.3px;padding:5px 7px;') + '</td></tr>' +
      '</tbody></table>' +
      '<div style="border:1.5px solid #0F766E;border-radius:8px;padding:12px 14px;background:#F0FDFA;font-size:10.3px;line-height:1.75;color:#1E293B;">' +
        '<div style="font-weight:700;color:#0F766E;margin-bottom:5px;">પ્રવાસ સારાંશ અને શૈક્ષણિક ફલશ્રુતિ:</div>' +
        '<div style="white-space:pre-wrap;">' + esc(compNotes) + '</div>' +
      '</div>';

    // Page 2: Final Accounts Statement
    const incRows = [
      { head: 'વિદ્યાર્થી પ્રવાસ ફાળો (' + toGuDigits(fin.paidCount) + '/' + toGuDigits(sentCnt) + ' વિદ્યાર્થી)', date: fmtDateIN(tour.from_date), mode: 'ફાળો', amt: fin.collectedFees }
    ].concat((fin.extraIncomes || []).map(function (x) {
      return { head: x.head + (x.note ? (' — ' + x.note) : ''), date: fmtDateIN(x.date), mode: x.mode || 'રોકડ', amt: Number(x.amount) || 0 };
    }));

    const expRows = (fin.expenses || []).map(function (x) {
      return { head: x.head + (x.billNo ? (' (બિલ #' + x.billNo + ')') : '') + (x.note ? (' — ' + x.note) : ''), date: fmtDateIN(x.date), mode: x.mode || 'રોકડ', amt: Number(x.amount) || 0 };
    });

    const mkAccRows = function (arr) {
      return arr.length ? arr.map(function (r, idx) {
        return '<tr>' +
          '<td>' + cell(toGuDigits(idx + 1), '', 'font-size:8.4px;font-weight:700;padding:3px;') + '</td>' +
          '<td>' + cell(esc(r.date), '', 'font-size:8.3px;padding:3px;') + '</td>' +
          '<td>' + cell(esc(r.head), 'pdf-cell-left', 'font-size:8.5px;padding:3px 6px;') + '</td>' +
          '<td>' + cell(esc(r.mode), '', 'font-size:8.2px;padding:3px;') + '</td>' +
          '<td>' + cell('<strong>' + fmtRs(r.amt) + '</strong>', 'pdf-cell-right', 'font-size:8.6px;padding:3px 6px;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="5">' + cell('કોઈ નોંધ નથી.', '', 'color:#64748B;padding:8px;') + '</td></tr>';
    };

    const p2Body =
      letterheadHtml(ctx, false) +
      docBannerHtml('આખરી આવક–જાવક હિસાબ પત્રક — ' + (tour.tour_title || '')) +
      '<div style="font-size:10px;font-weight:700;color:#0F766E;margin-bottom:4px;">અ. કુલ આવક વિગત (Income)</div>' +
      '<table class="pdf-table" style="margin-bottom:10px;"><thead><tr style="background:#F0FDFA;">' +
        '<th style="width:7%;">' + cell('ક્રમ', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
        '<th style="width:14%;">' + cell('તારીખ', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
        '<th style="width:51%;">' + cell('આવક વિગત', 'pdf-cell-left', 'font-size:8.4px;font-weight:700;') + '</th>' +
        '<th style="width:12%;">' + cell('માધ્યમ', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
        '<th style="width:16%;">' + cell('રકમ (₹)', 'pdf-cell-right', 'font-size:8.4px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' + mkAccRows(incRows) +
        '<tr style="background:#F0FDFA;"><td colspan="4">' + cell('<strong>કુલ આવક સરવાળો</strong>', 'pdf-cell-right', 'font-size:8.8px;padding:4px 6px;color:#0F766E;') + '</td><td>' + cell('<strong>' + fmtRs(fin.totalIncome) + '</strong>', 'pdf-cell-right', 'font-size:9px;padding:4px 6px;color:#0F766E;') + '</td></tr>' +
      '</tbody></table>' +
      '<div style="font-size:10px;font-weight:700;color:#B91C1C;margin-bottom:4px;">બ. કુલ ખર્ચ વિગત (Expenses)</div>' +
      '<table class="pdf-table" style="margin-bottom:10px;"><thead><tr style="background:#FEF2F2;">' +
        '<th style="width:7%;">' + cell('ક્રમ', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
        '<th style="width:14%;">' + cell('તારીખ', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
        '<th style="width:51%;">' + cell('ખર્ચ વિગત / બિલ નં.', 'pdf-cell-left', 'font-size:8.4px;font-weight:700;') + '</th>' +
        '<th style="width:12%;">' + cell('માધ્યમ', '', 'font-size:8.4px;font-weight:700;') + '</th>' +
        '<th style="width:16%;">' + cell('રકમ (₹)', 'pdf-cell-right', 'font-size:8.4px;font-weight:700;') + '</th>' +
      '</tr></thead><tbody>' + mkAccRows(expRows) +
        '<tr style="background:#FEF2F2;"><td colspan="4">' + cell('<strong>કુલ ખર્ચ સરવાળો</strong>', 'pdf-cell-right', 'font-size:8.8px;padding:4px 6px;color:#B91C1C;') + '</td><td>' + cell('<strong>' + fmtRs(fin.totalExpense) + '</strong>', 'pdf-cell-right', 'font-size:9px;padding:4px 6px;color:#B91C1C;') + '</td></tr>' +
      '</tbody></table>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">' +
        '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;background:#F0FDFA;"><div style="font-size:8.2px;color:#0F766E;font-weight:700;">કુલ આવક</div><div style="font-size:13px;font-weight:700;color:#1E3A5F;">' + fmtRs(fin.totalIncome) + '</div></div>' +
        '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:7px;background:#FEF2F2;"><div style="font-size:8.2px;color:#B91C1C;font-weight:700;">કુલ ખર્ચ (પ્રતિ વિદ્યાર્થી ' + fmtRs(fin.perHead) + ')</div><div style="font-size:13px;font-weight:700;color:#1E3A5F;">' + fmtRs(fin.totalExpense) + '</div></div>' +
        '<div style="border:1.5px solid #1E3A5F;border-radius:8px;padding:7px;background:#EEF4FA;"><div style="font-size:8.2px;color:#1E3A5F;font-weight:700;">ચોખ્ખી સિલક (Net Balance)</div><div style="font-size:13px;font-weight:700;color:' + (fin.balance >= 0 ? '#15803D' : '#B91C1C') + ';">' + fmtRs(fin.balance) + '</div></div>' +
      '</div>';

    const pages = [
      { label: '૧. પૂર્ણતા અહેવાલ', html: wrapPortraitPage(p1Body, signFooterHtml(ctx, 'પ્રવાસ કન્વીનર સહી', 1, totalPages)) },
      { label: '૨. આખરી હિસાબ', html: wrapPortraitPage(p2Body, signFooterHtml(ctx, 'હિસાબ ઇન્ચાર્જ / કન્વીનર સહી', 2, totalPages)) }
    ];

    if (photoUrls.length > 0) {
      const gridRows = photoUrls.length > 4 ? 'repeat(3, 220px)' : 'repeat(2, 310px)';
      const p3Body =
        letterheadHtml(ctx, false) +
        docBannerHtml('શૈક્ષણિક પ્રવાસ ફોટો શીટ — ' + (tour.tour_title || '')) +
        '<div style="display:grid;grid-template-columns:repeat(2,1fr);grid-template-rows:' + gridRows + ';gap:10px;">' +
          photoUrls.map(function (ph, idx) {
            return '<div style="border:1.2px solid #CBD5E1;border-radius:10px;overflow:hidden;display:flex;flex-direction:column;background:#F8FAFC;">' +
              '<div style="flex:1;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#0F172A;"><img src="' + ph.url + '" style="width:100%;height:100%;object-fit:cover;" /></div>' +
              '<div style="padding:4px 8px;font-size:8.5px;font-weight:700;color:#1E3A5F;text-align:center;background:#FFFFFF;border-top:1px solid #E2E8F0;">' + esc(ph.caption || ('ફોટો ' + toGuDigits(idx + 1))) + '</div>' +
            '</div>';
          }).join('') +
        '</div>';
      pages.push({ label: '૩. પ્રવાસ ફોટો શીટ', html: wrapPortraitPage(p3Body, signFooterHtml(ctx, 'પ્રવાસ કન્વીનર સહી', 3, totalPages)) });
    }

    const fname = 'Shala_Pravas_Completion_' + global.SS_PDF.cleanFilename(tour.tour_title || 'Tour') + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
  }

  /* ==================== INDIVIDUAL STUDENT TRIP INFO CARD PNG ==================== */
  async function downloadStudentTripCardPng(stu, sl, buddy, tour, res, st) {
    if (typeof global.html2canvas !== 'function') {
      if (global.SS_UI) global.SS_UI.showToast('PNG એન્જિન લોડ થયું નથી.', 'error');
      return;
    }
    const sc = (st && st.school) || {};
    const td = (tour && tour.tour_data) || {};
    const sName = sc.school_name_gu || sc.school_name_en || 'શાળા પ્રવાસ';
    const brand = await loadBranding(sc);
    const stage = document.getElementById('pdf-render-stage');
    if (!stage) return;

    const cardEl = document.createElement('div');
    cardEl.style.cssText = 'width:460px;background:#FFFFFF;border:2.5px solid #1E3A5F;border-radius:16px;overflow:hidden;font-family:"Anek Gujarati","Plus Jakarta Sans",sans-serif;color:#0F172A;';
    cardEl.innerHTML =
      '<div style="background:linear-gradient(135deg,#1E3A5F 0%,#0F766E 100%);color:#FFFFFF;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;">' +
        (brand.logoUrl ? '<img src="' + brand.logoUrl + '" style="width:38px;height:38px;object-fit:contain;background:#FFF;border-radius:8px;padding:2px;" />' : '<span style="font-size:24px;">🚌</span>') +
        '<div style="flex:1;text-align:center;">' +
          '<div style="font-size:14.5px;font-weight:700;line-height:1.2;">' + esc(sName) + '</div>' +
          '<div style="font-size:11px;color:#CCFBF1;margin-top:2px;">શૈક્ષણિક પ્રવાસ માહિતી કાર્ડ</div>' +
        '</div>' +
        '<img src="' + (brand.saraswatiUrl || './assets/saraswati.png') + '" style="width:34px;height:38px;object-fit:contain;" />' +
      '</div>' +
      '<div style="padding:14px 16px;display:flex;flex-direction:column;gap:8px;font-size:12.5px;">' +
        '<div style="font-size:15px;font-weight:700;color:#1E3A5F;text-align:center;">' + esc(stu.name) + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:10px;">' +
          '<div><strong>ધોરણ:</strong> ' + esc(stu.std + (stu.div ? ('-' + stu.div) : '')) + '</div>' +
          '<div><strong>GR નં.:</strong> ' + esc(stu.grNo || '—') + '</div>' +
          '<div><strong>બસ નં.:</strong> ' + esc((sl && sl.busReg) || '—') + '</div>' +
          '<div><strong>સીટ નં.:</strong> <span style="color:#0F766E;font-weight:700;">' + (sl && sl.seatNo ? toGuDigits(sl.seatNo) : '—') + '</span></div>' +
          '<div style="grid-column:1 / -1;"><strong>જોડીદાર:</strong> ' + esc(buddy ? buddy.name : '—') + '</div>' +
        '</div>' +
        '<div style="background:#F0FDFA;border:1px solid #99F6E4;border-radius:10px;padding:9px 11px;font-size:11.8px;line-height:1.55;">' +
          '<div><strong>પ્રવાસ:</strong> ' + esc(tour.tour_title || '—') + '</div>' +
          '<div><strong>તારીખ:</strong> ' + esc(fmtDateIN(tour.from_date)) + ' &bull; <strong>સમય:</strong> ' + esc(td.departTime || '—') + ' → ' + esc(td.returnTime || '—') + '</div>' +
          '<div><strong>સ્થળ:</strong> ' + esc((td.venues || []).join(', ') || '—') + '</div>' +
        '</div>' +
        (res.leadStaff && res.leadStaff.mobile
          ? ('<div style="text-align:center;font-size:11.5px;font-weight:700;color:#1E3A5F;padding-top:4px;border-top:1px dashed #CBD5E1;">📞 કન્વીનર: ' + esc(res.leadStaff.name) + ' (' + esc(res.leadStaff.mobile) + ')</div>')
          : '') +
      '</div>';

    stage.innerHTML = '';
    stage.appendChild(cardEl);
    try {
      const canvas = await global.html2canvas(cardEl, { scale: 2, backgroundColor: '#FFFFFF', useCORS: true });
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'Tour_Card_' + (global.SS_PDF ? global.SS_PDF.cleanFilename(stu.name) : 'Student') + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      stage.innerHTML = '';
    }
  }

  global.SS_TOUR_PDF = {
    DOC_CATALOG: DOC_CATALOG,
    DEO_8PAGE_IDS: DEO_8PAGE_IDS,
    DEFAULT_DEO_REF: DEFAULT_DEO_REF,
    STATE_GR_REF: STATE_GR_REF,
    calcAgeYears: calcAgeYears,
    calcDays: calcDays,
    fmtDateIN: fmtDateIN,
    toGuDigits: toGuDigits,
    getScopeGu: getScopeGu,
    getModeGu: getModeGu,
    getDefaultAddressee: getDefaultAddressee,
    makeQrDataUrl: makeQrDataUrl,
    encodeStudentQrPayload: encodeStudentQrPayload,
    decodeStudentQrPayload: decodeStudentQrPayload,
    qrShortCode: qrShortCode,
    exportApprovalPackPdf: exportApprovalPackPdf,
    exportBusSeatingPdf: exportBusSeatingPdf,
    exportSeatStickersPdf: exportSeatStickersPdf,
    exportStudentIdCardsPdf: exportStudentIdCardsPdf,
    exportStaffDriverIdCardsPdf: exportStaffDriverIdCardsPdf,
    exportCompletionPackPdf: exportCompletionPackPdf,
    downloadStudentTripCardPng: downloadStudentTripCardPng
  };
})(window);
