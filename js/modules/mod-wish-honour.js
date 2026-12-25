/* ==========================================================================
   MODULE 17: WISH & HONOUR STUDIO (v2.8.4 — શુભેચ્છા અને સન્માન)
   Standalone lightweight module (zero SQL changes):
     Tab 1: Birthday Radar (Students & Staff — Today / 7 Days / Month / All)
     Tab 2: Month Hero & Appreciation HD PNG Card Studio (1080x1350 Canvas)
   Exposes helper APIs for Home Dashboard conditional Birthday Strip & Tile.
   ========================================================================== */
(function (global) {
  'use strict';

  let activeTab = 'birthdays'; // 'birthdays' | 'studio'
  let bdayFilter = 'today';    // 'today' | 'week' | 'month' | 'all'
  let bdayRoleFilter = 'all';  // 'all' | 'student' | 'staff'
  let hostEl = null;

  const THEMES = [
    { id: 'royal_navy',       gu: 'શાહી નેવી & સુવર્ણ', en: 'Royal Navy & Gold',  bg1: '#0F2544', bg2: '#1E3A5F', accent: '#F59E0B', accent2: '#FDE68A', cardBg: '#FFFFFF', textDark: '#0F172A', pillBg: '#FEF3C7', pillFg: '#92400E' },
    { id: 'festive_marigold', gu: 'મંગલ કેસરી & મરૂન', en: 'Festive Marigold',   bg1: '#7C1D2E', bg2: '#B45309', accent: '#FBBF24', accent2: '#FEF3C7', cardBg: '#FFFDF7', textDark: '#3B0F18', pillBg: '#FEF3C7', pillFg: '#7C2D12' },
    { id: 'emerald_glow',     gu: 'હરિયાળું તેજ',        en: 'Emerald Academic',   bg1: '#064E3B', bg2: '#0F766E', accent: '#34D399', accent2: '#CCFBF1', cardBg: '#FFFFFF', textDark: '#064E3B', pillBg: '#ECFDF5', pillFg: '#065F46' },
    { id: 'peacock_saffron',  gu: 'મોરપીંછ & કેસર',      en: 'Peacock & Saffron',  bg1: '#115E59', bg2: '#1D4ED8', accent: '#FB923C', accent2: '#FFEDD5', cardBg: '#FFFFFF', textDark: '#0F172A', pillBg: '#FFF7ED', pillFg: '#9A3412' },
    { id: 'rose_blossom',     gu: 'ગુલાબી ઉત્સવ',        en: 'Rose Blossom',       bg1: '#881337', bg2: '#BE185D', accent: '#F472B6', accent2: '#FCE7F3', cardBg: '#FFFBFD', textDark: '#4C0519', pillBg: '#FDF2F8', pillFg: '#9D174D' }
  ];

  const PRESETS = [
    {
      id: 'birthday',
      icon: '🎂',
      labelGu: 'જન્મદિવસ શુભેચ્છા',
      labelEn: 'Happy Birthday',
      badgeGu: 'જન્મદિવસની હાર્દિક શુભેચ્છાઓ',
      badgeEn: 'HAPPY BIRTHDAY WISHES',
      titleGu: 'જન્મદિવસની ખૂબ ખૂબ શુભેચ્છાઓ!',
      titleEn: 'Wishing You a Very Happy Birthday!',
      msgGu: 'તમારું જીવન આરોગ્ય, આનંદ, વિદ્યા અને સફળતાથી સદાય ઉજ્જ્વળ રહે તેવી સમગ્ર શાળા પરિવાર તરફથી હાર્દિક શુભકામનાઓ.',
      msgEn: 'May your life always shine with good health, joy, wisdom, and bright success. Warmest wishes from the entire school family.',
      theme: 'festive_marigold'
    },
    {
      id: 'month_hero',
      icon: '🌟',
      labelGu: 'માસનો સિતારો',
      labelEn: 'Student of the Month',
      badgeGu: 'માસનો સિતારો • STUDENT OF THE MONTH',
      badgeEn: 'STUDENT OF THE MONTH',
      titleGu: 'માસના શ્રેષ્ઠ વિદ્યાર્થી તરીકે સન્માન',
      titleEn: 'Star Performer of the Month',
      msgGu: 'નિયમિત હાજરી, ઉત્તમ અભ્યાસ, શિસ્ત અને પ્રેરણાદાયી વર્તન બદલ શાળા પરિવાર તરફથી હાર્દિક અભિનંદન અને ગૌરવ.',
      msgEn: 'Heartiest congratulations for exemplary regularity, academic dedication, discipline, and inspiring conduct this month.',
      theme: 'royal_navy'
    },
    {
      id: 'attendance_100',
      icon: '✅',
      labelGu: '100% હાજરી સન્માન',
      labelEn: '100% Attendance Star',
      badgeGu: 'નિયમિત હાજરી સન્માન • 100% ATTENDANCE',
      badgeEn: '100% ATTENDANCE HONOUR',
      titleGu: 'સંપૂર્ણ નિયમિત હાજરી બદલ અભિનંદન!',
      titleEn: 'Honoured for 100% Regular Attendance!',
      msgGu: 'નિયમિતતા એ સફળતાનું પ્રથમ પગથિયું છે. સમગ્ર મહિના દરમિયાન 100% હાજરી નોંધાવવા બદલ ખૂબ ખૂબ અભિનંદન.',
      msgEn: 'Consistency is the first step to excellence. Proudly celebrating 100% attendance and commitment throughout the month.',
      theme: 'emerald_glow'
    },
    {
      id: 'academic_topper',
      icon: '🏆',
      labelGu: 'પરીક્ષા / કસોટી ટોપર',
      labelEn: 'Academic Topper',
      badgeGu: 'શ્રેષ્ઠ શૈક્ષણિક સિદ્ધિ • TOP PERFORMER',
      badgeEn: 'ACADEMIC EXCELLENCE AWARD',
      titleGu: 'ઉત્કૃષ્ટ શૈક્ષણિક પ્રદર્શન બદલ સન્માન!',
      titleEn: 'Honoured for Outstanding Academic Achievement!',
      msgGu: 'તમારી મહેનત, એકાગ્રતા અને શ્રેષ્ઠ પરિણામે શાળાનું ગૌરવ વધાર્યું છે. ઉત્તરોત્તર પ્રગતિની હાર્દિક શુભેચ્છાઓ.',
      msgEn: 'Your dedication, focus, and brilliant performance have brought pride to the school. Wishing you continued brilliance ahead.',
      theme: 'peacock_saffron'
    },
    {
      id: 'discipline_clean',
      icon: '🧹',
      labelGu: 'સ્વચ્છતા & શિસ્ત સન્માન',
      labelEn: 'Cleanliness & Discipline',
      badgeGu: 'સ્વચ્છતા અને સંસ્કાર સન્માન',
      badgeEn: 'CLEANLINESS & DISCIPLINE HONOUR',
      titleGu: 'આદર્શ શિસ્ત અને સ્વચ્છતા પ્રેરક!',
      titleEn: 'Role Model for Discipline & Cleanliness!',
      msgGu: 'શાળાની સ્વચ્છતા, સહકાર અને ઉત્તમ સંસ્કારો દ્વારા સૌ માટે પ્રેરણા બનવા બદલ હાર્દિક પ્રશંસા અને અભિનંદન.',
      msgEn: 'Warm appreciation for setting an inspiring example in school cleanliness, teamwork, and exemplary conduct.',
      theme: 'emerald_glow'
    },
    {
      id: 'staff_appreciation',
      icon: '🙏',
      labelGu: 'શિક્ષક / સ્ટાફ અભિનંદન',
      labelEn: 'Staff Appreciation',
      badgeGu: 'શ્રેષ્ઠ સેવા અને સમર્પણ સન્માન',
      badgeEn: 'STAFF APPRECIATION & HONOUR',
      titleGu: 'નિષ્ઠાવાન શૈક્ષણિક સેવા બદલ હાર્દિક અભિનંદન!',
      titleEn: 'Heartfelt Appreciation for Dedicated Service!',
      msgGu: 'વિદ્યાર્થીઓના ઘડતર અને શાળાના વિકાસમાં આપના પ્રેરણાદાયી યોગદાન અને સમર્પણ બદલ સમગ્ર શાળા પરિવાર આભારી છે.',
      msgEn: 'The entire school family deeply appreciates your inspiring mentorship, dedication, and valuable contribution to student growth.',
      theme: 'rose_blossom'
    }
  ];

  let draft = {
    presetId: 'month_hero',
    themeId: 'royal_navy',
    personKind: 'student',
    personId: '',
    recipientName: '',
    recipientSub: '',
    recipientMobile: '',
    photoPath: '',
    customPhotoUrl: '',
    badgeText: '',
    headlineText: '',
    messageText: '',
    monthTag: '',
    cardLang: ''
  };

  let cachedLogoImg = null;
  let cachedLogoPath = '';
  let cachedPhotoImg = null;
  let cachedPhotoKey = '';

  function isGu() { return !global.SS_I18N || global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N ? global.SS_I18N.esc(v) : String(v == null ? '' : v); }
  function pickBi(en, gu, fb) { return global.SS_I18N ? global.SS_I18N.pickBi(en, gu, fb) : (gu || en || fb || ''); }

  function todayIsoLocal() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function currentMonthLabel(gu) {
    const d = new Date();
    const mGu = ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર'];
    const mEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return (gu ? mGu[d.getMonth()] : mEn[d.getMonth()]) + ' ' + d.getFullYear();
  }

  function cleanWaPhone(raw) {
    const d = String(raw || '').replace(/\D/g, '');
    if (d.length === 10) return '91' + d;
    if (d.length === 12 && d.indexOf('91') === 0) return d;
    return '';
  }

  function parseIsoParts(raw) {
    const s = String(raw || '').trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const p = s.split('-');
    const y = parseInt(p[0], 10), m = parseInt(p[1], 10), d = parseInt(p[2], 10);
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
    return { y: y, m: m, d: d, iso: s };
  }

  function fmtDdMm(m, d) {
    return String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0');
  }

  function fmtIsoDisplay(iso) {
    const p = parseIsoParts(iso);
    if (!p) return '—';
    return String(p.d).padStart(2, '0') + '/' + String(p.m).padStart(2, '0') + '/' + p.y;
  }

  function isLeapYear(y) {
    return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
  }

  function daysUntilBirthday(dobParts, refParts) {
    const refDate = new Date(refParts.y, refParts.m - 1, refParts.d);
    let targetYear = refParts.y;
    let bMonth = dobParts.m;
    let bDay = dobParts.d;
    if (bMonth === 2 && bDay === 29 && !isLeapYear(targetYear)) bDay = 28;
    let nextBday = new Date(targetYear, bMonth - 1, bDay);
    if (nextBday < refDate) {
      targetYear += 1;
      bDay = dobParts.d;
      if (bMonth === 2 && bDay === 29 && !isLeapYear(targetYear)) bDay = 28;
      nextBday = new Date(targetYear, bMonth - 1, bDay);
    }
    const diffDays = Math.round((nextBday - refDate) / 86400000);
    const turningAge = Math.max(0, targetYear - dobParts.y);
    return { diffDays: diffDays, turningAge: turningAge, nextMonth: bMonth, nextDay: bDay };
  }

  function getBirthdaySummary(st, refIso) {
    const ref = parseIsoParts(refIso || todayIsoLocal()) || parseIsoParts(todayIsoLocal());
    const gu = isGu();
    const list = [];

    (st && Array.isArray(st.students) ? st.students : []).forEach(function (s) {
      if (s.status !== 'active') return;
      const p = parseIsoParts(s.dob);
      if (!p) return;
      const info = daysUntilBirthday(p, ref);
      const nameGu = s.full_name_gu || s.full_name_en || '';
      const nameEn = s.full_name_en || s.full_name_gu || '';
      const subGu = 'ધોરણ ' + (s.standard || '—') + (s.division ? ('-' + s.division) : '') + (s.gr_no ? (' • GR ' + s.gr_no) : '');
      const subEn = 'Std ' + (s.standard || '—') + (s.division ? ('-' + s.division) : '') + (s.gr_no ? (' • GR ' + s.gr_no) : '');
      list.push({
        kind: 'student',
        id: s.id,
        name: gu ? nameGu : nameEn,
        nameGu: nameGu,
        nameEn: nameEn,
        sub: gu ? subGu : subEn,
        subGu: subGu,
        subEn: subEn,
        dob: p.iso,
        dobMonth: p.m,
        dobDay: p.d,
        diffDays: info.diffDays,
        turningAge: info.turningAge,
        mobile: s.contact_no || s.mother_mobile || '',
        photoPath: s.photo_path || ''
      });
    });

    (st && Array.isArray(st.staff) ? st.staff : []).forEach(function (t) {
      if (t.is_active === false) return;
      const p = parseIsoParts(t.dob || t.birth_date || '');
      if (!p) return;
      const info = daysUntilBirthday(p, ref);
      const nameGu = t.name_gu || t.name_en || '';
      const nameEn = t.name_en || t.name_gu || '';
      const desigGu = t.designation_gu || t.designation_en || 'શિક્ષકશ્રી';
      const desigEn = t.designation_en || t.designation_gu || 'Teacher';
      list.push({
        kind: 'staff',
        id: t.id,
        name: gu ? nameGu : nameEn,
        nameGu: nameGu,
        nameEn: nameEn,
        sub: gu ? desigGu : desigEn,
        subGu: desigGu,
        subEn: desigEn,
        dob: p.iso,
        dobMonth: p.m,
        dobDay: p.d,
        diffDays: info.diffDays,
        turningAge: info.turningAge,
        mobile: t.mobile || '',
        photoPath: t.photo_path || ''
      });
    });

    list.sort(function (a, b) {
      if (a.diffDays !== b.diffDays) return a.diffDays - b.diffDays;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });

    const todayList = list.filter(function (x) { return x.diffDays === 0; });
    const upcoming7 = list.filter(function (x) { return x.diffDays > 0 && x.diffDays <= 7; });
    const monthList = list.filter(function (x) { return x.dobMonth === ref.m; }).sort(function (a, b) { return a.dobDay - b.dobDay; });

    return {
      today: todayList,
      upcoming7: upcoming7,
      monthList: monthList,
      all: list,
      counts: {
        today: todayList.length,
        upcoming7: upcoming7.length,
        month: monthList.length,
        totalWithDob: list.length
      }
    };
  }

  function buildWhatsAppMessage(personOrDraft, st, isBirthday) {
    const gu = (draft.cardLang || (isGu() ? 'gu' : 'en')) === 'gu';
    const school = (st && st.school) || {};
    const schoolNm = gu
      ? (school.school_name_gu || school.school_name_en || 'શાળા પરિવાર')
      : (school.school_name_en || school.school_name_gu || 'School Family');
    const princNm = gu
      ? (school.principal_name_gu || school.principal_name_en || '')
      : (school.principal_name_en || school.principal_name_gu || '');

    if (isBirthday) {
      const p = personOrDraft;
      const nm = gu ? (p.nameGu || p.name || p.recipientName || '') : (p.nameEn || p.name || p.recipientName || '');
      const sub = gu ? (p.subGu || p.sub || p.recipientSub || '') : (p.subEn || p.sub || p.recipientSub || '');
      if (gu) {
        return [
          '🎂✨ *જન્મદિવસની હાર્દિક શુભેચ્છાઓ!* ✨🎂',
          '',
          'પ્રિય *' + nm + '*' + (sub ? (' (' + sub + ')') : '') + ',',
          'આજના આપના શુભ જન્મદિવસ નિમિત્તે *' + schoolNm + '* પરિવાર તરફથી ખૂબ ખૂબ શુભેચ્છાઓ!',
          'આપનું જીવન ઉત્તમ આરોગ્ય, આનંદ, વિદ્યા અને ઉજ્જ્વળ સફળતાથી સદા મહેકતું રહે તેવી પ્રાર્થના. 🌟🎉',
          '',
          '— *' + schoolNm + '*' + (princNm ? ('\n(' + princNm + ')') : '')
        ].join('\n');
      }
      return [
        '🎂✨ *Happy Birthday Wishes!* ✨🎂',
        '',
        'Dear *' + nm + '*' + (sub ? (' (' + sub + ')') : '') + ',',
        'Warmest birthday wishes from the entire *' + schoolNm + '* family!',
        'May your year ahead be filled with good health, joy, learning, and bright success. 🌟🎉',
        '',
        '— *' + schoolNm + '*' + (princNm ? ('\n(' + princNm + ')') : '')
      ].join('\n');
    }

    const nm = draft.recipientName || (gu ? 'વિદ્યાર્થી / શિક્ષક' : 'Honouree');
    const sub = draft.recipientSub || '';
    const head = draft.headlineText || '';
    const msg = draft.messageText || '';
    return [
      '🌟🏆 *' + (draft.badgeText || (gu ? 'શાળા સન્માન' : 'SCHOOL HONOUR')) + '* 🏆🌟',
      '',
      '*' + nm + '*' + (sub ? (' (' + sub + ')') : ''),
      head ? ('✨ ' + head) : '',
      msg,
      '',
      '— *' + schoolNm + '*' + (princNm ? ('\n(' + princNm + ')') : '')
    ].filter(Boolean).join('\n');
  }

  function applyPresetToDraft(presetId, forceLang) {
    const p = PRESETS.find(function (x) { return x.id === presetId; }) || PRESETS[0];
    const gu = (forceLang || draft.cardLang || (isGu() ? 'gu' : 'en')) === 'gu';
    draft.presetId = p.id;
    draft.themeId = p.theme;
    draft.badgeText = gu ? p.badgeGu : p.badgeEn;
    draft.headlineText = gu ? p.titleGu : p.titleEn;
    draft.messageText = gu ? p.msgGu : p.msgEn;
    if (!draft.monthTag) draft.monthTag = currentMonthLabel(gu);
  }

  function openStudioForPerson(personObj, presetId) {
    const gu = isGu();
    draft.cardLang = gu ? 'gu' : 'en';
    applyPresetToDraft(presetId || 'birthday', draft.cardLang);
    draft.personKind = personObj.kind === 'staff' ? 'staff' : 'student';
    draft.personId = personObj.id || '';
    draft.recipientName = gu ? (personObj.nameGu || personObj.name || '') : (personObj.nameEn || personObj.name || '');
    draft.recipientSub = gu ? (personObj.subGu || personObj.sub || '') : (personObj.subEn || personObj.sub || '');
    draft.recipientMobile = personObj.mobile || '';
    draft.photoPath = personObj.photoPath || '';
    draft.customPhotoUrl = '';
    draft.monthTag = currentMonthLabel(gu);
    activeTab = 'studio';
    if (global.SS_UI && typeof global.SS_UI.navigateTo === 'function') {
      global.SS_UI.navigateTo('wish', true);
    } else if (hostEl) {
      render(hostEl);
    }
  }

  function loadImageFromUrl(url) {
    return new Promise(function (resolve) {
      if (!url) { resolve(null); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = url;
    });
  }

  async function resolveCardImages(st) {
    const logoPath = (st && st.school && st.school.logo_path) || '';
    if (logoPath !== cachedLogoPath) {
      cachedLogoPath = logoPath;
      cachedLogoImg = null;
      if (logoPath && global.SS_PHOTOS && typeof global.SS_PHOTOS.getAssetDataUrl === 'function') {
        try {
          const url = await global.SS_PHOTOS.getAssetDataUrl(logoPath);
          cachedLogoImg = await loadImageFromUrl(url);
        } catch (e) { cachedLogoImg = null; }
      }
    }

    const pKey = draft.customPhotoUrl ? ('custom:' + draft.customPhotoUrl.slice(0, 48)) : ('path:' + (draft.photoPath || ''));
    if (pKey !== cachedPhotoKey) {
      cachedPhotoKey = pKey;
      cachedPhotoImg = null;
      if (draft.customPhotoUrl) {
        cachedPhotoImg = await loadImageFromUrl(draft.customPhotoUrl);
      } else if (draft.photoPath && global.SS_PHOTOS && typeof global.SS_PHOTOS.getAssetDataUrl === 'function') {
        try {
          const url = await global.SS_PHOTOS.getAssetDataUrl(draft.photoPath);
          cachedPhotoImg = await loadImageFromUrl(url);
        } catch (e) { cachedPhotoImg = null; }
      }
    }
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, cx, y, maxW, lineH, maxLines) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return y;
    const lines = [];
    let cur = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = cur + ' ' + words[i];
      if (ctx.measureText(test).width <= maxW) cur = test;
      else {
        lines.push(cur);
        cur = words[i];
        if (maxLines && lines.length >= maxLines - 1) {
          cur = words.slice(i).join(' ');
          break;
        }
      }
    }
    lines.push(cur);
    const useLines = maxLines ? lines.slice(0, maxLines) : lines;
    useLines.forEach(function (ln, idx) {
      ctx.fillText(ln, cx, y + idx * lineH);
    });
    return y + useLines.length * lineH;
  }

  async function renderHonourCanvas(st) {
    const cvs = document.getElementById('wish-card-canvas');
    if (!cvs) return;
    await resolveCardImages(st);

    const W = 1080, H = 1350;
    cvs.width = W;
    cvs.height = H;
    const ctx = cvs.getContext('2d');
    const theme = THEMES.find(function (t) { return t.id === draft.themeId; }) || THEMES[0];
    const preset = PRESETS.find(function (p) { return p.id === draft.presetId; }) || PRESETS[0];
    const gu = (draft.cardLang || (isGu() ? 'gu' : 'en')) === 'gu';
    const fontStack = gu ? '"Anek Gujarati", "Plus Jakarta Sans", sans-serif' : '"Plus Jakarta Sans", "Anek Gujarati", sans-serif';
    const school = (st && st.school) || {};

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, theme.bg1);
    grad.addColorStop(1, theme.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.arc(140, 140, 220, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(W - 120, H - 150, 260, 0, Math.PI * 2); ctx.fill();
    const sparklePts = [
      [115, 290, 6], [965, 270, 7], [150, 990, 5], [935, 960, 6],
      [215, 195, 4], [875, 200, 5], [920, 480, 4], [140, 520, 4]
    ];
    ctx.fillStyle = theme.accent2;
    ctx.globalAlpha = 0.55;
    sparklePts.forEach(function (pt) {
      ctx.beginPath(); ctx.arc(pt[0], pt[1], pt[2], 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 5;
    drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 34);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 50, 50, W - 100, H - 100, 26);
    ctx.stroke();
    ctx.restore();

    const schoolName = gu
      ? (school.school_name_gu || school.school_name_en || 'સરકારી માધ્યમિક શાળા')
      : (school.school_name_en || school.school_name_gu || 'Secondary School');
    const schoolSub = gu
      ? (school.address_gu || school.subtitle_gu || school.address_en || '')
      : (school.address_en || school.subtitle_en || school.address_gu || '');

    let curY = 104;
    if (cachedLogoImg) {
      ctx.save();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(W / 2, curY + 34, 46, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(W / 2, curY + 34, 42, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(cachedLogoImg, W / 2 - 42, curY - 8, 84, 84);
      ctx.restore();
      curY += 108;
    } else {
      curY += 20;
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 36px ' + fontStack;
    curY = wrapCanvasText(ctx, schoolName, W / 2, curY, W - 160, 44, 2);
    if (schoolSub) {
      ctx.fillStyle = theme.accent2;
      ctx.font = '500 22px ' + fontStack;
      ctx.fillText(schoolSub.slice(0, 68), W / 2, curY + 6);
      curY += 36;
    } else {
      curY += 10;
    }

    const cardX = 82, cardY = curY + 18, cardW = W - 164, cardH = H - cardY - 110;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = theme.cardBg;
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.fill();
    ctx.restore();

    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.clip();
    ctx.fillStyle = theme.accent;
    ctx.fillRect(cardX, cardY, cardW, 12);
    ctx.restore();

    let iy = cardY + 62;
    const badgeStr = (preset.icon + '  ' + (draft.badgeText || (gu ? preset.badgeGu : preset.badgeEn))).trim();
    ctx.font = '700 24px ' + fontStack;
    const bw = Math.min(cardW - 80, Math.max(360, ctx.measureText(badgeStr).width + 64));
    ctx.fillStyle = theme.pillBg;
    drawRoundedRect(ctx, (W - bw) / 2, iy - 28, bw, 56, 28);
    ctx.fill();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = theme.pillFg;
    ctx.fillText(badgeStr, W / 2, iy + 1);

    const avatarY = iy + 160;
    const avatarR = 112;
    ctx.save();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(W / 2, avatarY, avatarR + 8, 0, Math.PI * 2); ctx.stroke();

    ctx.beginPath(); ctx.arc(W / 2, avatarY, avatarR, 0, Math.PI * 2); ctx.clip();
    if (cachedPhotoImg) {
      const sw = cachedPhotoImg.naturalWidth || cachedPhotoImg.width;
      const sh = cachedPhotoImg.naturalHeight || cachedPhotoImg.height;
      const side = Math.min(sw, sh);
      const sx = (sw - side) / 2;
      const sy = (sh - side) / 2;
      ctx.drawImage(cachedPhotoImg, sx, sy, side, side, W / 2 - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
    } else {
      const avGrad = ctx.createLinearGradient(W / 2 - avatarR, avatarY - avatarR, W / 2 + avatarR, avatarY + avatarR);
      avGrad.addColorStop(0, theme.bg1);
      avGrad.addColorStop(1, theme.bg2);
      ctx.fillStyle = avGrad;
      ctx.fillRect(W / 2 - avatarR, avatarY - avatarR, avatarR * 2, avatarR * 2);
      const nmTrim = (draft.recipientName || '').trim();
      const initials = nmTrim ? nmTrim.split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase() : preset.icon;
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 80px ' + fontStack;
      ctx.fillText(initials, W / 2, avatarY + 4);
    }
    ctx.restore();

    let ty = avatarY + avatarR + 58;
    const recName = (draft.recipientName || '').trim() || (gu ? 'વિદ્યાર્થી / શિક્ષકનું નામ' : 'Recipient Name');
    ctx.fillStyle = theme.textDark;
    ctx.font = '700 46px ' + fontStack;
    ty = wrapCanvasText(ctx, recName, W / 2, ty, cardW - 100, 54, 2);

    const subLine = [draft.recipientSub, draft.monthTag].filter(Boolean).join('  •  ');
    if (subLine) {
      ctx.fillStyle = '#475569';
      ctx.font = '600 26px ' + fontStack;
      ctx.fillText(subLine.slice(0, 62), W / 2, ty + 6);
      ty += 44;
    } else {
      ty += 16;
    }

    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 120, ty);
    ctx.lineTo(W / 2 + 120, ty);
    ctx.stroke();
    ty += 44;

    if (draft.headlineText) {
      ctx.fillStyle = theme.bg1;
      ctx.font = '700 32px ' + fontStack;
      ty = wrapCanvasText(ctx, draft.headlineText, W / 2, ty, cardW - 110, 42, 2);
      ty += 12;
    }

    if (draft.messageText) {
      ctx.fillStyle = '#334155';
      ctx.font = '500 25px ' + fontStack;
      wrapCanvasText(ctx, draft.messageText, W / 2, ty, cardW - 120, 38, 4);
    }

    const footY = H - 64;
    const princNm = gu
      ? (school.principal_name_gu || school.principal_name_en || '')
      : (school.principal_name_en || school.principal_name_gu || '');
    const princDesig = gu
      ? (school.principal_desig_gu || 'આચાર્યશ્રી')
      : (school.principal_desig_en || 'Principal');
    const ay = school.academic_year || '2026-27';
    const footLeft = (gu ? 'શૈક્ષણિક વર્ષ: ' : 'Academic Year: ') + ay;
    const footRight = princNm ? (princNm + ' (' + princDesig + ')') : princDesig;

    ctx.fillStyle = theme.accent2;
    ctx.font = '600 22px ' + fontStack;
    ctx.textAlign = 'left';
    ctx.fillText(footLeft, 88, footY);
    ctx.textAlign = 'right';
    ctx.fillText(footRight, W - 88, footY);
    ctx.textAlign = 'center';
  }

  function getSmartHonourSuggestions(st, gu) {
    const out = [];
    const bSum = getBirthdaySummary(st);
    bSum.today.slice(0, 3).forEach(function (p) {
      out.push({ tag: '🎂 ' + (gu ? 'આજનો જન્મદિવસ' : 'Today Bday'), preset: 'birthday', person: p });
    });

    const ym = todayIsoLocal().slice(0, 7);
    const activeStus = (st.students || []).filter(function (s) { return s.status === 'active'; });
    const stuMap = {};
    activeStus.forEach(function (s) { stuMap[s.id] = s; });
    const monthAtt = (st.att_student_daily || []).filter(function (r) { return String(r.att_date || '').slice(0, 7) === ym; });
    if (monthAtt.length >= 3) {
      const stats = {};
      monthAtt.forEach(function (row) {
        const entries = row.entries || {};
        Object.keys(entries).forEach(function (sid) {
          if (!stuMap[sid]) return;
          if (!stats[sid]) stats[sid] = { p: 0, t: 0 };
          const v = String(entries[sid] || '').toUpperCase();
          if (v === 'P' || v === 'L') stats[sid].p++;
          if (v === 'P' || v === 'L' || v === 'A') stats[sid].t++;
        });
      });
      const stars = Object.keys(stats)
        .filter(function (sid) { return stats[sid].t >= 3 && stats[sid].p === stats[sid].t; })
        .sort(function (a, b) { return stats[b].p - stats[a].p; })
        .slice(0, 3);
      stars.forEach(function (sid) {
        const s = stuMap[sid];
        out.push({
          tag: '✅ 100% ' + (gu ? 'હાજરી' : 'Attendance'),
          preset: 'attendance_100',
          person: {
            kind: 'student', id: s.id,
            nameGu: s.full_name_gu || s.full_name_en, nameEn: s.full_name_en || s.full_name_gu,
            name: gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu),
            subGu: 'ધોરણ ' + (s.standard || '—') + (s.division ? ('-' + s.division) : ''),
            subEn: 'Std ' + (s.standard || '—') + (s.division ? ('-' + s.division) : ''),
            mobile: s.contact_no || s.mother_mobile || '', photoPath: s.photo_path || ''
          }
        });
      });
    }

    (st.act_awards || []).slice(-3).reverse().forEach(function (aw) {
      const s = aw.student_id ? stuMap[aw.student_id] : null;
      const nm = s ? (gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) : (aw.student_name || '');
      if (!nm) return;
      out.push({
        tag: '🏆 ' + (aw.position || (gu ? 'વિજેતા' : 'Winner')),
        preset: 'academic_topper',
        person: {
          kind: 'student', id: s ? s.id : '',
          nameGu: s ? (s.full_name_gu || s.full_name_en) : nm,
          nameEn: s ? (s.full_name_en || s.full_name_gu) : nm,
          name: nm,
          subGu: s ? ('ધોરણ ' + (s.standard || '—') + (s.division ? ('-' + s.division) : '')) : (aw.competition_name || ''),
          subEn: s ? ('Std ' + (s.standard || '—') + (s.division ? ('-' + s.division) : '')) : (aw.competition_name || ''),
          mobile: s ? (s.contact_no || s.mother_mobile || '') : '',
          photoPath: s ? (s.photo_path || '') : ''
        }
      });
    });

    return out.slice(0, 8);
  }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  function render(container) {
    hostEl = container;
    const st = global.SS_STORE.getState();
    if (!st) return;

    const gu = isGu();
    if (!draft.badgeText) {
      draft.cardLang = gu ? 'gu' : 'en';
      applyPresetToDraft(draft.presetId, draft.cardLang);
    }

    const bSum = getBirthdaySummary(st);

    const tabs = [
      { id: 'birthdays', icon: '🎂', label: gu ? 'જન્મદિવસ રડાર (વિદ્યાર્થી & સ્ટાફ)' : 'Birthday Radar (Students & Staff)', count: bSum.counts.today },
      { id: 'studio',    icon: '🌟', label: gu ? 'માસનો સિતારો & શુભેચ્છા કાર્ડ સ્ટુડિયો' : 'Month Hero & Card Studio', count: PRESETS.length }
    ];

    const bodyHtml = activeTab === 'birthdays'
      ? buildBirthdaysTabHtml(st, bSum, gu)
      : buildStudioTabHtml(st, gu);

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="hero-banner">' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>✨</span><span>' + (gu ? 'શુભેચ્છા અને સન્માન (Wish & Honour Studio)' : 'Wish & Honour Studio') + '</span></h2>' +
                '<p class="hero-banner-sub">' + (gu ? 'વિદ્યાર્થીઓ અને સ્ટાફના જન્મદિવસની 1-ક્લિક WhatsApp શુભેચ્છાઓ અને "માસનો સિતારો", 100% હાજરી કે શ્રેષ્ઠ પ્રદર્શનના આકર્ષક HD PNG કાર્ડ બનાવો.' : 'Celebrate Student & Staff birthdays with 1-tap WhatsApp wishes and create vibrant HD PNG cards for Month Hero, 100% Attendance & Academic Honours.') + '</p>' +
              '</div>' +
              '<button type="button" class="btn btn-white-hero" data-wish-cmd="tab" data-val="studio">🎨 ' + (gu ? 'નવું કાર્ડ બનાવો' : 'Create Card') + '</button>' +
            '</div>' +
            '<div class="hero-pills-row">' +
              '<span class="hero-chip">🎂 ' + (gu ? 'આજે જન્મદિવસ: ' : 'Today Birthdays: ') + bSum.counts.today + '</span>' +
              '<span class="hero-chip">📅 ' + (gu ? 'આગામી 7 દિવસ: ' : 'Next 7 Days: ') + bSum.counts.upcoming7 + '</span>' +
              '<span class="hero-chip">🗓️ ' + (gu ? 'આ મહિને: ' : 'This Month: ') + bSum.counts.month + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="subtab-bar">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn' + (activeTab === tb.id ? ' active' : '') + '" data-wish-cmd="tab" data-val="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
              '<span class="subtab-count">' + tb.count + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +

        bodyHtml +
      '</div>';

    bindEvents(container, st);
    if (activeTab === 'studio') {
      renderHonourCanvas(st);
    }
  }

  function buildBirthdaysTabHtml(st, bSum, gu) {
    let rawList = bdayFilter === 'today' ? bSum.today
      : bdayFilter === 'week' ? bSum.today.concat(bSum.upcoming7)
      : bdayFilter === 'month' ? bSum.monthList
      : bSum.all;

    if (bdayRoleFilter !== 'all') {
      rawList = rawList.filter(function (x) { return x.kind === bdayRoleFilter; });
    }

    const filterChips = [
      { id: 'today', label: '🎂 ' + (gu ? 'આજે' : 'Today') + ' (' + bSum.counts.today + ')' },
      { id: 'week',  label: '📅 ' + (gu ? 'આગામી 7 દિવસ' : 'Next 7 Days') + ' (' + (bSum.counts.today + bSum.counts.upcoming7) + ')' },
      { id: 'month', label: '🗓️ ' + (gu ? 'આ મહિને' : 'This Month') + ' (' + bSum.counts.month + ')' },
      { id: 'all',   label: '📋 ' + (gu ? 'તમામ DOB' : 'All with DOB') + ' (' + bSum.counts.totalWithDob + ')' }
    ];

    const roleChips = [
      { id: 'all',     label: gu ? 'બધા' : 'All' },
      { id: 'student', label: '👨‍🎓 ' + (gu ? 'વિદ્યાર્થી' : 'Students') },
      { id: 'staff',   label: '👨‍🏫 ' + (gu ? 'સ્ટાફ' : 'Staff') }
    ];

    const listHtml = rawList.length
      ? ('<div class="stack-sm">' +
          rawList.map(function (p) {
            const isToday = p.diffDays === 0;
            const waPh = cleanWaPhone(p.mobile);
            const waText = encodeURIComponent(buildWhatsAppMessage(p, st, true));
            const waUrl = waPh ? ('https://wa.me/' + waPh + '?text=' + waText) : ('https://wa.me/?text=' + waText);
            const dayBadge = isToday
              ? '<span class="badge badge-warn" style="background:#FEF3C7;color:#92400E;">🎂 ' + (gu ? 'આજે જન્મદિવસ!' : 'Birthday Today!') + '</span>'
              : '<span class="badge badge-muted">' + fmtDdMm(p.dobMonth, p.dobDay) + ' • ' + (gu ? (p.diffDays + ' દિવસ બાકી') : ('in ' + p.diffDays + 'd')) + '</span>';
            const roleBadge = p.kind === 'staff'
              ? '<span class="badge badge-teal">' + (gu ? 'સ્ટાફ' : 'Staff') + '</span>'
              : '<span class="badge badge-navy">' + (gu ? 'વિદ્યાર્થી' : 'Student') + '</span>';

            return '<div class="gs-item" style="' + (isToday ? 'background:linear-gradient(135deg,#FFFBEB 0%,#FFF7ED 100%);border-color:#FCD34D;' : '') + '">' +
              '<div class="gs-item-main">' +
                '<div class="gs-item-title">' + (p.kind === 'staff' ? '👨‍🏫 ' : '👨‍🎓 ') + esc(p.name) + ' ' + roleBadge + ' ' + dayBadge + '</div>' +
                '<div class="gs-item-meta">' + esc(p.sub) + ' • DOB: ' + esc(fmtIsoDisplay(p.dob)) + (p.turningAge ? (' • ' + (gu ? (p.turningAge + ' વર્ષ') : ('Turns ' + p.turningAge))) : '') + (p.mobile ? (' • 📞 ' + esc(p.mobile)) : '') + '</div>' +
              '</div>' +
              '<div class="gs-item-actions">' +
                '<button type="button" class="btn btn-primary btn-sm" data-wish-card-kind="' + p.kind + '" data-wish-card-id="' + esc(p.id) + '">🎨 ' + (gu ? 'શુભેચ્છા કાર્ડ' : 'Card PNG') + '</button>' +
                '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-teal btn-sm">💬 WhatsApp</a>' +
                '<button type="button" class="btn btn-outline btn-sm" data-wish-copy-kind="' + p.kind + '" data-wish-copy-id="' + esc(p.id) + '" title="Copy">📋</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>')
      : ('<div class="empty-inline-box">' +
          '<div style="font-size:32px;">🎂</div>' +
          '<strong>' + (bdayFilter === 'today'
            ? (gu ? 'આજે કોઈ વિદ્યાર્થી કે સ્ટાફનો જન્મદિવસ નથી' : 'No Student or Staff Birthdays Today')
            : (gu ? 'આ ફિલ્ટરમાં કોઈ જન્મદિવસ મળ્યા નથી' : 'No Birthdays Found in This Filter')) + '</strong>' +
          '<span class="field-hint">' + (gu ? 'GR રજિસ્ટર અને સ્ટાફ પ્રોફાઇલમાં જન્મ તારીખ (DOB) ભરેલી હોય તેવા તમામ નામો અહીં આપમેળે દેખાય છે.' : 'Students and Staff with a Date of Birth saved in GR or Staff Profile appear here automatically.') + '</span>' +
          '<div class="btn-row">' +
            (bdayFilter !== 'month' ? '<button type="button" class="btn btn-soft btn-sm" data-wish-bfilt="month">🗓️ ' + (gu ? 'આ મહિનાના જન્મદિવસ જુઓ' : 'View This Month') + '</button>' : '') +
            '<button type="button" class="btn btn-teal btn-sm" data-wish-cmd="tab" data-val="studio">🌟 ' + (gu ? 'માસનો સિતારો કાર્ડ બનાવો' : 'Create Month Hero Card') + '</button>' +
          '</div>' +
        '</div>');

    return '<div class="card">' +
      '<div class="card-head">' +
        '<div><h3 class="card-title"><span>🎂</span><span>' + (gu ? 'જન્મદિવસ રડાર' : 'Birthday Radar') + '</span></h3></div>' +
        '<div class="btn-row">' +
          roleChips.map(function (rc) {
            return '<button type="button" class="filter-chip' + (bdayRoleFilter === rc.id ? ' active' : '') + '" data-wish-rfilt="' + rc.id + '">' + esc(rc.label) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="card-pad stack-md">' +
        '<div class="btn-row">' +
          filterChips.map(function (fc) {
            return '<button type="button" class="filter-chip' + (bdayFilter === fc.id ? ' active' : '') + '" data-wish-bfilt="' + fc.id + '">' + esc(fc.label) + '</button>';
          }).join('') +
        '</div>' +
        listHtml +
      '</div>' +
    '</div>';
  }

  function buildStudioTabHtml(st, gu) {
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; })
      .sort(function (a, b) { return (parseInt(a.gr_no, 10) || 99999) - (parseInt(b.gr_no, 10) || 99999); });
    const activeStaff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const suggestions = getSmartHonourSuggestions(st, gu);

    const stuOpts = '<option value="">' + (gu ? '— GR વિદ્યાર્થી પસંદ કરો —' : '— Select GR Student —') + '</option>' +
      activeStudents.map(function (s) {
        const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        return '<option value="' + esc(s.id) + '"' + (draft.personKind === 'student' && draft.personId === s.id ? ' selected' : '') + '>' +
          esc('GR ' + (s.gr_no || '—') + ' • ' + nm + ' (ધો. ' + (s.standard || '—') + (s.division ? ('-' + s.division) : '') + ')') +
        '</option>';
      }).join('');

    const stfOpts = '<option value="">' + (gu ? '— સ્ટાફ સભ્ય પસંદ કરો —' : '— Select Staff Member —') + '</option>' +
      activeStaff.map(function (t) {
        const nm = pickBi(t.name_en, t.name_gu);
        return '<option value="' + esc(t.id) + '"' + (draft.personKind === 'staff' && draft.personId === t.id ? ' selected' : '') + '>' + esc(nm) + '</option>';
      }).join('');

    const waPh = cleanWaPhone(draft.recipientMobile);
    const waText = encodeURIComponent(buildWhatsAppMessage(draft, st, draft.presetId === 'birthday'));
    const waUrl = waPh ? ('https://wa.me/' + waPh + '?text=' + waText) : ('https://wa.me/?text=' + waText);

    return '<div class="grid-2">' +
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🎨</span><span>' + (gu ? 'કાર્ડ ડિઝાઇન અને વિગતો' : 'Card Design & Details') + '</span></h3></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="filter-chip' + ((draft.cardLang || (gu ? 'gu' : 'en')) === 'gu' ? ' active' : '') + '" data-wish-clang="gu">ગુજરાતી</button>' +
            '<button type="button" class="filter-chip' + ((draft.cardLang || (gu ? 'gu' : 'en')) === 'en' ? ' active' : '') + '" data-wish-clang="en">English</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          (suggestions.length
            ? ('<div><div class="field-label" style="margin-bottom:6px;">⚡ ' + (gu ? 'ઝડપી પસંદગી (આજનો જન્મદિવસ / 100% હાજરી / વિજેતા)' : 'Smart Suggestions (Birthdays / 100% Attendance / Winners)') + '</div>' +
                '<div class="btn-row">' +
                  suggestions.map(function (sg, idx) {
                    return '<button type="button" class="chip-preset" data-wish-sug="' + idx + '">' + esc(sg.tag + ': ' + sg.person.name) + '</button>';
                  }).join('') +
                '</div></div>')
            : '') +

          '<div>' +
            '<div class="field-label" style="margin-bottom:6px;">🏅 ' + (gu ? 'સન્માન / શુભેચ્છા પ્રકાર' : 'Honour / Wish Occasion') + '</div>' +
            '<div class="btn-row">' +
              PRESETS.map(function (p) {
                return '<button type="button" class="filter-chip' + (draft.presetId === p.id ? ' active' : '') + '" data-wish-preset="' + p.id + '">' + p.icon + ' ' + esc(gu ? p.labelGu : p.labelEn) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +

          '<div>' +
            '<div class="field-label" style="margin-bottom:6px;">🎨 ' + (gu ? 'રંગ થીમ પસંદ કરો' : 'Colour Theme') + '</div>' +
            '<div class="btn-row">' +
              THEMES.map(function (th) {
                const isAct = draft.themeId === th.id;
                return '<button type="button" class="filter-chip' + (isAct ? ' active' : '') + '" data-wish-theme="' + th.id + '" style="' + (isAct ? '' : ('border-color:' + th.bg2 + ';')) + '">' +
                  '<span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:' + th.bg2 + ';border:1.5px solid ' + th.accent + ';vertical-align:middle;margin-right:4px;"></span>' +
                  esc(gu ? th.gu : th.en) +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +

          '<div class="form-grid-2">' +
            '<div class="field-group">' +
              '<label class="field-label">' + (gu ? 'વ્યક્તિ પ્રકાર' : 'Recipient Source') + '</label>' +
              '<select id="wish-pkind" class="select-control">' +
                '<option value="student"' + (draft.personKind === 'student' ? ' selected' : '') + '>👨‍🎓 ' + (gu ? 'GR વિદ્યાર્થી' : 'GR Student') + '</option>' +
                '<option value="staff"' + (draft.personKind === 'staff' ? ' selected' : '') + '>👨‍🏫 ' + (gu ? 'શાળા સ્ટાફ' : 'School Staff') + '</option>' +
                '<option value="custom"' + (draft.personKind === 'custom' ? ' selected' : '') + '>✍️ ' + (gu ? 'મેન્યુઅલ નામ' : 'Manual Entry') + '</option>' +
              '</select>' +
            '</div>' +
            (draft.personKind !== 'custom'
              ? ('<div class="field-group">' +
                  '<label class="field-label">' + (draft.personKind === 'student' ? (gu ? 'વિદ્યાર્થી પસંદ કરો' : 'Pick Student') : (gu ? 'શિક્ષક પસંદ કરો' : 'Pick Staff')) + '</label>' +
                  '<select id="wish-pid" class="select-control">' + (draft.personKind === 'student' ? stuOpts : stfOpts) + '</select>' +
                '</div>')
              : '<div class="field-group"><label class="field-label">' + (gu ? 'મહિનો / તારીખ ટેગ' : 'Month / Date Tag') + '</label><input type="text" id="wish-month-tag" class="input-control" value="' + esc(draft.monthTag) + '" /></div>') +
          '</div>' +

          '<div class="form-grid-2">' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'નામ (કાર્ડ પર દેખાશે)*' : 'Display Name*') + '</label><input type="text" id="wish-rname" class="input-control" value="' + esc(draft.recipientName) + '" placeholder="' + (gu ? 'દા.ત. પટેલ આરવભાઈ' : 'e.g., Aarav Patel') + '" /></div>' +
            '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ / હોદ્દો' : 'Class / Designation') + '</label><input type="text" id="wish-rsub" class="input-control" value="' + esc(draft.recipientSub) + '" placeholder="' + (gu ? 'ધોરણ 9-A • GR 102' : 'Std 9-A • GR 102') + '" /></div>' +
          '</div>' +

          (draft.personKind !== 'custom'
            ? ('<div class="form-grid-2">' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'મહિનો / તારીખ ટેગ' : 'Month / Date Tag') + '</label><input type="text" id="wish-month-tag" class="input-control" value="' + esc(draft.monthTag) + '" /></div>' +
                '<div class="field-group"><label class="field-label">' + (gu ? 'ફોટો બદલો (વૈકલ્પિક)' : 'Override Photo (Optional)') + '</label><label class="btn btn-outline btn-sm" style="cursor:pointer;width:100%;justify-content:center;">🖼️ ' + (gu ? 'ફોટો અપલોડ કરો' : 'Upload Photo') + '<input type="file" id="wish-photo-file" accept="image/*" style="display:none;" /></label></div>' +
              '</div>')
            : ('<div class="field-group"><label class="field-label">' + (gu ? 'ફોટો અપલોડ કરો (વૈકલ્પિક)' : 'Upload Photo (Optional)') + '</label><label class="btn btn-outline btn-sm" style="cursor:pointer;">🖼️ ' + (gu ? 'ફોટો પસંદ કરો' : 'Choose Photo') + '<input type="file" id="wish-photo-file" accept="image/*" style="display:none;" /></label></div>')) +

          '<div class="field-group"><label class="field-label">' + (gu ? 'બેજ હેડિંગ' : 'Ribbon Badge Text') + '</label><input type="text" id="wish-badge" class="input-control" value="' + esc(draft.badgeText) + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'મુખ્ય શીર્ષક' : 'Main Headline') + '</label><input type="text" id="wish-head" class="input-control" value="' + esc(draft.headlineText) + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'શુભેચ્છા / પ્રશંસા સંદેશ' : 'Wish / Appreciation Message') + '</label><textarea id="wish-msg" class="textarea-control" rows="3">' + esc(draft.messageText) + '</textarea></div>' +
        '</div>' +
      '</div>' +

      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🖼️</span><span>' + (gu ? 'લાઇવ HD કાર્ડ પ્રિવ્યુ (1080×1350)' : 'Live HD Card Preview (1080×1350)') + '</span></h3></div>' +
          '<button type="button" class="btn btn-teal btn-sm" data-wish-cmd="download-png">📥 ' + (gu ? 'PNG ડાઉનલોડ' : 'Download PNG') + '</button>' +
        '</div>' +
        '<div class="card-pad stack-md" style="align-items:center;">' +
          '<canvas id="wish-card-canvas" style="width:100%;max-width:410px;height:auto;border-radius:16px;box-shadow:0 12px 30px rgba(15,23,42,0.18);border:1px solid #CBD5E1;display:block;margin:0 auto;"></canvas>' +
          '<div class="btn-row" style="justify-content:center;width:100%;">' +
            '<button type="button" class="btn btn-primary" data-wish-cmd="download-png">📥 ' + (gu ? 'HD PNG કાર્ડ ડાઉનલોડ કરો' : 'Download HD PNG Card') + '</button>' +
            '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-teal">💬 WhatsApp</a>' +
            '<button type="button" class="btn btn-outline" data-wish-cmd="copy-studio-msg">📋 ' + (gu ? 'સંદેશ કોપી' : 'Copy Text') + '</button>' +
          '</div>' +
          '<div class="field-hint" style="text-align:center;">💡 ' + (gu ? 'WhatsApp સ્ટેટસ, વાલી ગ્રુપ કે નોટિસ બોર્ડ પર શેર કરવા માટે સંપૂર્ણ ફિટ સાઈઝ.' : 'Perfectly sized for WhatsApp Status, Parent Groups, and School Notice Boards.') + '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function bindEvents(container, st) {
    const gu = isGu();

    const pKind = document.getElementById('wish-pkind');
    if (pKind) {
      pKind.addEventListener('change', function () {
        draft.personKind = pKind.value;
        draft.personId = '';
        draft.photoPath = '';
        draft.customPhotoUrl = '';
        refresh();
      });
    }

    const pId = document.getElementById('wish-pid');
    if (pId) {
      pId.addEventListener('change', function () {
        draft.personId = pId.value;
        draft.customPhotoUrl = '';
        if (draft.personKind === 'student') {
          const s = (st.students || []).find(function (x) { return x.id === draft.personId; });
          if (s) {
            const cGu = (draft.cardLang || (gu ? 'gu' : 'en')) === 'gu';
            draft.recipientName = cGu ? (s.full_name_gu || s.full_name_en || '') : (s.full_name_en || s.full_name_gu || '');
            draft.recipientSub = (cGu ? 'ધોરણ ' : 'Std ') + (s.standard || '—') + (s.division ? ('-' + s.division) : '') + (s.gr_no ? (' • GR ' + s.gr_no) : '');
            draft.recipientMobile = s.contact_no || s.mother_mobile || '';
            draft.photoPath = s.photo_path || '';
          }
        } else if (draft.personKind === 'staff') {
          const t = (st.staff || []).find(function (x) { return x.id === draft.personId; });
          if (t) {
            const cGu = (draft.cardLang || (gu ? 'gu' : 'en')) === 'gu';
            draft.recipientName = cGu ? (t.name_gu || t.name_en || '') : (t.name_en || t.name_gu || '');
            draft.recipientSub = cGu ? (t.designation_gu || t.designation_en || 'શિક્ષકશ્રી') : (t.designation_en || t.designation_gu || 'Teacher');
            draft.recipientMobile = t.mobile || '';
            draft.photoPath = t.photo_path || '';
          }
        }
        refresh();
      });
    }

    const liveBind = function (elId, key) {
      const el = document.getElementById(elId);
      if (el) {
        el.addEventListener('input', function () {
          draft[key] = el.value;
          renderHonourCanvas(global.SS_STORE.getState());
        });
      }
    };
    liveBind('wish-rname', 'recipientName');
    liveBind('wish-rsub', 'recipientSub');
    liveBind('wish-month-tag', 'monthTag');
    liveBind('wish-badge', 'badgeText');
    liveBind('wish-head', 'headlineText');
    liveBind('wish-msg', 'messageText');

    const pFile = document.getElementById('wish-photo-file');
    if (pFile) {
      pFile.addEventListener('change', function () {
        const file = pFile.files && pFile.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
          draft.customPhotoUrl = ev.target.result;
          renderHonourCanvas(global.SS_STORE.getState());
        };
        reader.readAsDataURL(file);
      });
    }

    if (container.dataset.wishBound === '1') return;
    container.dataset.wishBound = '1';

    container.addEventListener('click', function (e) {
      const curSt = global.SS_STORE.getState();
      const curGu = isGu();

      const bf = e.target.closest('[data-wish-bfilt]');
      if (bf) { bdayFilter = bf.getAttribute('data-wish-bfilt'); refresh(); return; }

      const rf = e.target.closest('[data-wish-rfilt]');
      if (rf) { bdayRoleFilter = rf.getAttribute('data-wish-rfilt'); refresh(); return; }

      const cardBtn = e.target.closest('[data-wish-card-id]');
      if (cardBtn) {
        const cid = cardBtn.getAttribute('data-wish-card-id');
        const ckind = cardBtn.getAttribute('data-wish-card-kind');
        const bSum = getBirthdaySummary(curSt);
        const found = bSum.all.find(function (x) { return x.id === cid && x.kind === ckind; });
        if (found) openStudioForPerson(found, 'birthday');
        return;
      }

      const copyBday = e.target.closest('[data-wish-copy-id]');
      if (copyBday) {
        const cid = copyBday.getAttribute('data-wish-copy-id');
        const ckind = copyBday.getAttribute('data-wish-copy-kind');
        const bSum = getBirthdaySummary(curSt);
        const found = bSum.all.find(function (x) { return x.id === cid && x.kind === ckind; });
        if (found && navigator.clipboard) {
          navigator.clipboard.writeText(buildWhatsAppMessage(found, curSt, true)).then(function () {
            global.SS_UI.showToast(curGu ? '📋 શુભેચ્છા સંદેશ કોપી થયો!' : '📋 Birthday wish copied!', 'success');
          }).catch(function () {});
        }
        return;
      }

      const sugBtn = e.target.closest('[data-wish-sug]');
      if (sugBtn) {
        const idx = parseInt(sugBtn.getAttribute('data-wish-sug'), 10);
        const list = getSmartHonourSuggestions(curSt, curGu);
        const item = list[idx];
        if (item) openStudioForPerson(item.person, item.preset);
        return;
      }

      const preBtn = e.target.closest('[data-wish-preset]');
      if (preBtn) {
        applyPresetToDraft(preBtn.getAttribute('data-wish-preset'));
        refresh();
        return;
      }

      const thBtn = e.target.closest('[data-wish-theme]');
      if (thBtn) {
        draft.themeId = thBtn.getAttribute('data-wish-theme');
        refresh();
        return;
      }

      const clBtn = e.target.closest('[data-wish-clang]');
      if (clBtn) {
        draft.cardLang = clBtn.getAttribute('data-wish-clang');
        draft.monthTag = currentMonthLabel(draft.cardLang === 'gu');
        applyPresetToDraft(draft.presetId, draft.cardLang);
        refresh();
        return;
      }

      const cmdBtn = e.target.closest('[data-wish-cmd]');
      if (!cmdBtn) return;
      const cmd = cmdBtn.getAttribute('data-wish-cmd');
      const val = cmdBtn.getAttribute('data-val') || '';

      if (cmd === 'tab') {
        activeTab = val || 'birthdays';
        refresh();
      } else if (cmd === 'download-png') {
        const cvs = document.getElementById('wish-card-canvas');
        if (!cvs) return;
        const safeName = (draft.recipientName || draft.presetId || 'SchoolCard').replace(/[^a-zA-Z0-9\u0A80-\u0AFF_-]+/g, '_').slice(0, 36);
        const a = document.createElement('a');
        a.href = cvs.toDataURL('image/png');
        a.download = 'WishHonour_' + safeName + '_' + todayIsoLocal() + '.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        global.SS_UI.showToast(curGu ? '📥 HD શુભેચ્છા/સન્માન કાર્ડ ડાઉનલોડ થયું!' : '📥 HD PNG card downloaded!', 'success');
      } else if (cmd === 'copy-studio-msg') {
        const txt = buildWhatsAppMessage(draft, curSt, draft.presetId === 'birthday');
        if (navigator.clipboard) {
          navigator.clipboard.writeText(txt).then(function () {
            global.SS_UI.showToast(curGu ? '📋 સંદેશ કોપી થયો!' : '📋 Message copied!', 'success');
          }).catch(function () {});
        }
      }
    });
  }

  global.SS_MOD_WISH = {
    render: render,
    getBirthdaySummary: getBirthdaySummary,
    buildWhatsAppMessage: buildWhatsAppMessage,
    openStudioForPerson: openStudioForPerson
  };
})(window);
