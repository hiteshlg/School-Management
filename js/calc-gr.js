/* ==========================================================================
   GR CALCULATIONS, BILINGUAL LC TRANSLITERATOR, TARIJ, INWARD-OUTWARD & UTILS
   Pure vanilla JS, zero sample data, aligned 100% with sql/schema.sql columns.
   ========================================================================== */
(function (global) {
  'use strict';

  const STANDARDS = ['9', '10', '11', '12'];
  const STREAMS = ['Arts', 'Commerce', 'Science'];
  const CATEGORIES = ['SC', 'ST', 'OBC', 'GEN'];
  const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];
  const ACADEMIC_YEARS = ['2024-25', '2025-26', '2026-27', '2027-28'];

  const MANDATORY_FIELDS = [
    'full_name_gu', 'full_name_en', 'standard', 'division', 'gender',
    'father_name', 'gr_no', 'dob', 'admission_date', 'admitted_std',
    'contact_no', 'category', 'caste', 'religion', 'address'
  ];

  const FORM_SECTIONS = [
    { id: 1, gu: '1. મૂળભૂત વિગત',       en: '1. Basic Details',     mandatory: ['full_name_gu', 'full_name_en', 'standard', 'division', 'gender', 'father_name'], optional: [] },
    { id: 2, gu: '2. GR અને જન્મ વિગત',    en: '2. GR & Birth',        mandatory: ['gr_no', 'dob', 'admission_date', 'admitted_std'], optional: [] },
    { id: 3, gu: '3. ઓળખ નંબર',           en: '3. Official IDs',      mandatory: [], optional: ['aadhaar_no', 'child_uid', 'apaar_id', 'pen_id', 'id_card_name', 'id_card_dob'] },
    { id: 4, gu: '4. પરિવાર',             en: '4. Family',            mandatory: [], optional: ['father_first_name', 'grandfather_name', 'father_occupation', 'mother_full_name', 'mother_occupation'] },
    { id: 5, gu: '5. સંપર્ક અને સરનામું',  en: '5. Contact & Address', mandatory: ['contact_no', 'address'], optional: [] },
    { id: 6, gu: '6. જાતિ અને આરોગ્ય',     en: '6. Caste & Health',    mandatory: ['category', 'caste', 'religion'], optional: [] },
    { id: 7, gu: '7. બેંક અને રેશન',       en: '7. Bank & Ration',     mandatory: [], optional: ['bank_name', 'bank_branch', 'ifsc_code', 'account_holder_name', 'account_no', 'ration_card_no', 'bpl_status'] },
    { id: 8, gu: '8. બોર્ડ વિગત',         en: '8. Board Details',     mandatory: [], optional: ['board_seat_no', 'board_reg_no', 'prev_year_attendance', 'prev_year_pct', 'ncc_nss', 'free_bicycle'] }
  ];

  const ACADEMIC_MONTHS = [
    { num: 6,  en: 'Jun', gu: 'જૂન' },  { num: 7,  en: 'Jul', gu: 'જુલા' },
    { num: 8,  en: 'Aug', gu: 'ઓગ' },   { num: 9,  en: 'Sep', gu: 'સપ્ટે' },
    { num: 10, en: 'Oct', gu: 'ઓક્ટો' }, { num: 11, en: 'Nov', gu: 'નવે' },
    { num: 12, en: 'Dec', gu: 'ડિસે' }, { num: 1,  en: 'Jan', gu: 'જાન્યુ' },
    { num: 2,  en: 'Feb', gu: 'ફેબ્રુ' }, { num: 3,  en: 'Mar', gu: 'માર્ચ' },
    { num: 4,  en: 'Apr', gu: 'એપ્રિ' }, { num: 5,  en: 'May', gu: 'મે' }
  ];

  function createEmptyStudent(academicYear, nextGrNo) {
    const today = new Date().toISOString().slice(0, 10);
    return {
      id: '',
      gr_no: String(nextGrNo || ''),
      status: 'active',
      academic_year: academicYear || '2026-27',
      class_id: null,
      standard: '9',
      stream: '',
      division: 'A',
      roll_no: '',
      photo_path: '',
      full_name_gu: '',
      full_name_en: '',
      gender: '',
      father_name: '',
      dob: '',
      birth_place: '',
      admission_date: today,
      admission_source: 'parent_application',
      admitted_std: '9',
      admitted_div: 'A',
      previous_school: '',
      native_place: '',
      mother_tongue: 'ગુજરાતી',
      birthmark: '',
      fee_exemption: 'No',
      aadhaar_no: '',
      child_uid: '',
      apaar_id: '',
      pen_id: '',
      father_first_name: '',
      grandfather_name: '',
      father_occupation: '',
      mother_full_name: '',
      mother_occupation: '',
      contact_no: '',
      mother_mobile: '',
      email: '',
      address: '',
      village_city: '',
      pincode: '',
      category: '',
      caste: '',
      sub_caste: '',
      religion: 'હિન્દુ',
      minority_status: 'No',
      blood_group: '',
      height_cm: '',
      weight_kg: '',
      bank_name: '',
      bank_branch: '',
      ifsc_code: '',
      account_holder_name: '',
      account_no: '',
      ration_card_no: '',
      board_seat_no: '',
      board_reg_no: '',
      lc_no: '',
      leaving_date: '',
      leaving_reason: '',
      leaving_category: ''
    };
  }

  function sanitizeStudentForDb(stu, classes) {
    const clean = Object.assign({}, stu);
    // Convert empty DATE strings and empty UUIDs to null for strict Postgres typing
    clean.dob = clean.dob && /^\d{4}-\d{2}-\d{2}$/.test(String(clean.dob)) ? String(clean.dob) : null;
    clean.admission_date = clean.admission_date && /^\d{4}-\d{2}-\d{2}$/.test(String(clean.admission_date)) ? String(clean.admission_date) : null;
    clean.leaving_date = clean.leaving_date && /^\d{4}-\d{2}-\d{2}$/.test(String(clean.leaving_date)) ? String(clean.leaving_date) : null;
    clean.standard = STANDARDS.includes(String(clean.standard)) ? String(clean.standard) : '9';
    clean.division = String(clean.division || 'A').trim().toUpperCase();
    clean.stream = (clean.standard === '11' || clean.standard === '12') ? (clean.stream || '') : '';
    clean.class_id = resolveClassId(classes || [], clean.standard, clean.division, clean.stream, clean.academic_year) || null;
    clean.gr_no = String(clean.gr_no || '').trim();
    if (!clean.id) delete clean.id;
    return clean;
  }

  function resolveClassId(classes, standard, division, stream, academicYear) {
    if (!Array.isArray(classes) || !classes.length) return null;
    const std = String(standard || '');
    const div = String(division || '').trim().toUpperCase();
    const strm = (std === '11' || std === '12') ? String(stream || '') : '';
    const exact = classes.find(function (c) {
      return String(c.standard) === std && String(c.division || '').toUpperCase() === div &&
             String(c.stream || '') === strm && (!academicYear || c.academic_year === academicYear);
    });
    if (exact) return exact.id;
    const fallback = classes.find(function (c) {
      return String(c.standard) === std && String(c.division || '').toUpperCase() === div;
    });
    return fallback ? fallback.id : null;
  }

  function isOptionalFieldFilled(key, val) {
    const s = val == null ? '' : String(val).trim();
    if (!s) return false;
    if ((key === 'bpl_status' || key === 'ncc_nss') && s === 'None') return false;
    if (key === 'free_bicycle' && s === 'No') return false;
    return true;
  }

  function getMandatoryCompletion(stu) {
    const missingFields = [];
    MANDATORY_FIELDS.forEach(function (k) {
      const v = stu && stu[k];
      if (!v || String(v).trim() === '') missingFields.push(k);
    });
    const sectionStatus = FORM_SECTIONS.map(function (sec) {
      const pending = sec.mandatory.filter(function (k) {
        const v = stu && stu[k];
        return !v || String(v).trim() === '';
      }).length;
      let complete = false;
      let filledOptional = 0;
      if (sec.mandatory.length > 0) {
        complete = pending === 0;
      } else if (Array.isArray(sec.optional) && sec.optional.length > 0) {
        filledOptional = sec.optional.filter(function (k) {
          return isOptionalFieldFilled(k, stu && stu[k]);
        }).length;
        complete = filledOptional > 0;
      }
      return { id: sec.id, pending: pending, filledOptional: filledOptional, complete: complete };
    });
    return {
      completedCount: MANDATORY_FIELDS.length - missingFields.length,
      totalCount: MANDATORY_FIELDS.length,
      missingFields: missingFields,
      isComplete: missingFields.length === 0,
      sectionStatus: sectionStatus
    };
  }

  function getAcademicYearBounds(ay) {
    const startYear = parseInt(String(ay || '2026-27').split('-')[0], 10) || 2026;
    const endYear = startYear + 1;
    return {
      startYear: startYear,
      endYear: endYear,
      startDate: startYear + '-06-01',
      endDate: endYear + '-05-31',
      july31Date: startYear + '-07-31'
    };
  }

  function calculateAgeAsOfJuly31(dob, ay) {
    if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(String(dob))) return null;
    const parts = String(dob).split('-').map(Number);
    const by = parts[0], bm = parts[1], bd = parts[2];
    const refYear = getAcademicYearBounds(ay).startYear;
    const refMonth = 7, refDay = 31;
    const bDate = new Date(by, bm - 1, bd);
    const rDate = new Date(refYear, refMonth - 1, refDay);
    if (isNaN(bDate.getTime()) || bDate > rDate) return null;

    let years = refYear - by;
    let months = refMonth - bm;
    let days = refDay - bd;
    if (days < 0) {
      months -= 1;
      days += new Date(refYear, refMonth - 1, 0).getDate();
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }
    return {
      years: years, months: months, days: days,
      en: years + ' Yrs, ' + months + ' Mos, ' + days + ' Days',
      gu: years + ' વર્ષ, ' + months + ' માસ, ' + days + ' દિવસ'
    };
  }

  function formatDisplayDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(String(iso))) return iso || '—';
    const p = String(iso).split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  /* ---------- DOB IN WORDS (EN + GU) ---------- */
  const EN_ORD = [
    '', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth',
    'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth',
    'Twenty-First', 'Twenty-Second', 'Twenty-Third', 'Twenty-Fourth', 'Twenty-Fifth', 'Twenty-Sixth', 'Twenty-Seventh', 'Twenty-Eighth', 'Twenty-Ninth', 'Thirtieth', 'Thirty-First'
  ];
  const EN_MON = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const GU_DAY = [
    '', 'એક', 'બે', 'ત્રણ', 'ચાર', 'પાંચ', 'છ', 'સાત', 'આઠ', 'નવ', 'દસ',
    'અગિયાર', 'બાર', 'તેર', 'ચૌદ', 'પંદર', 'સોળ', 'સત્તર', 'અઢાર', 'ઓગણીસ', 'વીસ',
    'એકવીસ', 'બાવીસ', 'ત્રેવીસ', 'ચોવીસ', 'પચ્ચીસ', 'છવ્વીસ', 'સત્તાવીસ', 'અઠ્ઠાવીસ', 'ઓગણત્રીસ', 'ત્રીસ', 'એકત્રીસ'
  ];
  const GU_MON = ['', 'જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઓગસ્ટ', 'સપ્ટેમ્બર', 'ઓક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર'];
  const GU_NUM = [
    'શૂન્ય', 'એક', 'બે', 'ત્રણ', 'ચાર', 'પાંચ', 'છ', 'સાત', 'આઠ', 'નવ',
    'દસ', 'અગિયાર', 'બાર', 'તેર', 'ચૌદ', 'પંદર', 'સોળ', 'સત્તર', 'અઢાર', 'ઓગણીસ',
    'વીસ', 'એકવીસ', 'બાવીસ', 'ત્રેવીસ', 'ચોવીસ', 'પચ્ચીસ', 'છવ્વીસ', 'સત્તાવીસ', 'અઠ્ઠાવીસ', 'ઓગણત્રીસ',
    'ત્રીસ', 'એકત્રીસ', 'બત્રીસ', 'તેત્રીસ', 'ચોત્રીસ', 'પાંત્રીસ', 'છત્રીસ', 'સાડત્રીસ', 'આડત્રીસ', 'ઓગણચાલીસ',
    'ચાલીસ', 'એકતાલીસ', 'બેતાલીસ', 'તેતાલીસ', 'ચુંમાલીસ', 'પિસ્તાલીસ', 'છેતાલીસ', 'સુડતાલીસ', 'અડતાલીસ', 'ઓગણપચાસ',
    'પચાસ', 'એકાવન', 'બાવન', 'ત્રેપન', 'ચોપન', 'પંચાવન', 'છપ્પન', 'સત્તાવન', 'અઠ્ઠાવન', 'ઓગણસાઠ',
    'સાઠ', 'એકસઠ', 'બાસઠ', 'ત્રેસઠ', 'ચોસઠ', 'પાંસઠ', 'છાસઠ', 'સડસઠ', 'અડસઠ', 'અગણોસિત્તેર',
    'સિત્તેર', 'એકોતેર', 'બોતેર', 'તોતેર', 'ચુમોતેર', 'પંચોતેર', 'છોતેર', 'સિત્યોતેર', 'ઇઠ્યોતેર', 'ઓગણ્યાએંસી',
    'એંસી', 'એક્યાસી', 'બ્યાસી', 'ત્યાસી', 'ચોર્યાસી', 'પંચાસી', 'છ્યાસી', 'સિત્યાસી', 'ઇઠ્યાસી', 'નેવ્યાસી',
    'નેવું', 'એકાણું', 'બાણું', 'ત્રાણું', 'ચોરાણું', 'પંચાણું', 'છન્નું', 'સત્તાણું', 'અઠ્ઠાણું', 'નવ્વાણું'
  ];

  function numberToEnglishWords(n) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    if (n === 0) return 'Zero';
    const out = [];
    if (n >= 1000) { out.push(ones[Math.floor(n / 1000)] + ' Thousand'); n %= 1000; }
    if (n >= 100) { out.push(ones[Math.floor(n / 100)] + ' Hundred'); n %= 100; }
    if (n >= 20) {
      const tP = tens[Math.floor(n / 10)];
      const oP = ones[n % 10];
      out.push(oP ? (tP + '-' + oP) : tP);
    } else if (n > 0) {
      out.push(ones[n]);
    }
    return out.join(' ');
  }

  function dobToWords(dob, lang) {
    if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(String(dob))) return '';
    const p = String(dob).split('-').map(Number);
    const y = p[0], m = p[1], d = p[2];
    if (m < 1 || m > 12 || d < 1 || d > 31) return '';
    if (lang === 'gu') {
      let yW = String(y);
      if (y >= 2000 && y < 2100) yW = y === 2000 ? 'બે હજાર' : ('બે હજાર ' + GU_NUM[y - 2000]);
      else if (y >= 1900 && y < 2000) yW = y === 1900 ? 'ઓગણીસ સો' : ('ઓગણીસ સો ' + GU_NUM[y - 1900]);
      return GU_DAY[d] + ' ' + GU_MON[m] + ' ' + yW;
    }
    return EN_ORD[d] + ' ' + EN_MON[m] + ' ' + numberToEnglishWords(y);
  }

  /* ---------- BILINGUAL LC TRANSLITERATOR (EN TOP + GU BELOW) ---------- */
  const GU_TO_EN = {
    'વધુ અભ્યાસ માટે / વાલીની અરજી મુજબ': 'For further studies / As per parent application',
    'અન્ય શાળામાં પ્રવેશ માટે': 'For admission to another school',
    'સ્થળાંતરના કારણે': 'Due to relocation',
    'ધોરણ 10 પાસ થવાથી': 'Passed Standard 10',
    'ધોરણ 12 પાસ થવાથી': 'Passed Standard 12',
    'હિન્દુ': 'Hindu', 'જૈન': 'Jain', 'ઇસ્લામ': 'Islam', 'મુસ્લિમ': 'Muslim',
    'ખ્રિસ્તી': 'Christian', 'શીખ': 'Sikh', 'બૌદ્ધ': 'Buddhist',
    'ગુજરાતી': 'Gujarati', 'હિન્દી': 'Hindi', 'અંગ્રેજી': 'English',
    'પ્રાથમિક શાળા': 'Primary School', 'માધ્યમિક શાળા': 'Secondary School',
    'સરકારી': 'Government', 'શાળા': 'School', 'વિદ્યાલય': 'Vidyalaya', 'શ્રી': 'Shree'
  };
  const EN_TO_GU = {
    'for further studies / as per parent application': 'વધુ અભ્યાસ માટે / વાલીની અરજી મુજબ',
    'for further studies': 'વધુ અભ્યાસ માટે',
    'hindu': 'હિન્દુ', 'jain': 'જૈન', 'islam': 'ઇસ્લામ', 'muslim': 'મુસ્લિમ',
    'christian': 'ખ્રિસ્તી', 'sikh': 'શીખ', 'arts': 'આર્ટ્સ', 'commerce': 'કોમર્સ', 'science': 'સાયન્સ'
  };
  const GU_CONS = {
    'ક':'k','ખ':'kh','ગ':'g','ઘ':'gh','ઙ':'ng','ચ':'ch','છ':'chh','જ':'j','ઝ':'jh','ઞ':'ny',
    'ટ':'t','ઠ':'th','ડ':'d','ઢ':'dh','ણ':'n','ત':'t','થ':'th','દ':'d','ધ':'dh','ન':'n',
    'પ':'p','ફ':'f','બ':'b','ભ':'bh','મ':'m','ય':'y','ર':'r','લ':'l','ળ':'l','વ':'v',
    'શ':'sh','ષ':'sh','સ':'s','હ':'h'
  };
  const GU_VOW = { 'અ':'a','આ':'aa','ઇ':'i','ઈ':'i','ઉ':'u','ઊ':'u','ઋ':'ru','એ':'e','ઐ':'ai','ઓ':'o','ઔ':'au','ઍ':'e','ઑ':'o' };
  const GU_MAT = { 'ા':'a','િ':'i','ી':'i','ુ':'u','ૂ':'u','ૃ':'ru','ે':'e','ૈ':'ai','ો':'o','ૌ':'au','ૅ':'e','ૉ':'o' };
  const CAT_GU = { SC: 'અનુ. જાતિ (SC)', ST: 'અનુ. જનજાતિ (ST)', OBC: 'સા.શૈ.પ.વર્ગ (OBC)', GEN: 'બિન-અનામત (GEN)' };
  const STR_GU = { '': '', Arts: 'આર્ટ્સ', Commerce: 'કોમર્સ', Science: 'સાયન્સ' };

  function hasGuj(s) { return /[\u0A80-\u0AFF]/.test(String(s || '')); }

  function translitWord(word) {
    if (!word || !hasGuj(word)) return word;
    if (GU_TO_EN[word]) return GU_TO_EN[word];
    const chars = Array.from(word);
    let out = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i], nxt = chars[i + 1];
      if (GU_CONS[ch]) {
        out += GU_CONS[ch];
        if (nxt === '્') i++;
        else if (nxt && GU_MAT[nxt]) { out += GU_MAT[nxt]; i++; }
        else if (i < chars.length - 1 && !(nxt === 'ં' && i === chars.length - 2)) out += 'a';
      } else if (GU_VOW[ch]) out += GU_VOW[ch];
      else if (ch === 'ં' || ch === 'ઁ') out += 'n';
      else if (ch === 'ઃ') out += 'h';
      else out += ch;
    }
    return out ? (out.charAt(0).toUpperCase() + out.slice(1)) : word;
  }

  function transliterateGuToEn(text) {
    const t = String(text || '').trim();
    if (!t) return '—';
    if (GU_TO_EN[t]) return GU_TO_EN[t];
    let w = t;
    Object.keys(GU_TO_EN).filter(function (k) { return k.indexOf(' ') >= 0; }).sort(function (a, b) { return b.length - a.length; }).forEach(function (ph) {
      if (w.indexOf(ph) >= 0) w = w.split(ph).join(GU_TO_EN[ph]);
    });
    return w.split(/(\s+|-|\/|,)/).map(function (tok) { return /^(\s+|-|\/|,)$/.test(tok) ? tok : translitWord(tok); }).join('');
  }

  function resolveBiText(raw) {
    const t = String(raw || '').trim();
    if (!t) return { en: '—', gu: '—' };
    if (hasGuj(t)) return { en: transliterateGuToEn(t), gu: t };
    const low = t.toLowerCase();
    if (EN_TO_GU[low]) return { en: t, gu: EN_TO_GU[low] };
    return { en: t, gu: t };
  }

  function buildBilingualLcRows(stu) {
    const nameEn = (stu.full_name_en || '').trim() || (stu.full_name_gu ? transliterateGuToEn(stu.full_name_gu).toUpperCase() : '—');
    const nameGu = (stu.full_name_gu || '').trim() || (stu.full_name_en || '').trim() || '—';
    const mother = resolveBiText(stu.mother_full_name);
    const rel = resolveBiText(stu.religion);
    const caste = resolveBiText(stu.caste);
    const catEn = stu.category || '—';
    const catGu = stu.category ? (CAT_GU[stu.category] || stu.category) : '—';
    const bp = resolveBiText(stu.birth_place);
    const np = resolveBiText(stu.native_place);
    const dobFmt = formatDisplayDate(stu.dob);
    const prev = resolveBiText(stu.previous_school);
    const admFmt = formatDisplayDate(stu.admission_date);
    const admStd = stu.admitted_std || stu.standard || '—';
    const lvFmt = formatDisplayDate(stu.leaving_date);
    const sEn = stu.stream ? (' (' + stu.stream + ')') : '';
    const sGu = stu.stream ? (' (' + (STR_GU[stu.stream] || stu.stream) + ')') : '';
    const rsn = resolveBiText(stu.leaving_reason);
    const ids = (stu.child_uid || '—') + ' / ' + (stu.pen_id || '—') + ' / ' + (stu.apaar_id || '—');

    return [
      { no: '1.',  lEn: 'General Register (GR) No.',     lGu: 'જનરલ રજીસ્ટર (GR) નં.',         vEn: stu.gr_no || '—', vGu: stu.gr_no || '—' },
      { no: '2.',  lEn: 'Student Full Name',             lGu: 'વિદ્યાર્થીનું પૂરું નામ',       vEn: nameEn, vGu: nameGu },
      { no: '3.',  lEn: "Mother's Name",                 lGu: 'માતાનું નામ',                  vEn: mother.en, vGu: mother.gu },
      { no: '4.',  lEn: 'Religion & Caste (Category)',   lGu: 'ધર્મ અને જાતિ (કેટેગરી)',      vEn: rel.en + ' / ' + caste.en + ' (' + catEn + ')', vGu: rel.gu + ' / ' + caste.gu + ' (' + catGu + ')' },
      { no: '5.',  lEn: 'Birthplace & Native Place',     lGu: 'જન્મ સ્થળ અને મૂળ વતન',        vEn: bp.en + ' / ' + np.en, vGu: bp.gu + ' / ' + np.gu },
      { no: '6.',  lEn: 'Date of Birth (in Figures)',    lGu: 'જન્મ તારીખ (અંકમાં)',          vEn: dobFmt, vGu: dobFmt },
      { no: '7.',  lEn: 'Date of Birth (in Words)',      lGu: 'જન્મ તારીખ (શબ્દોમાં)',        vEn: dobToWords(stu.dob, 'en') || '—', vGu: dobToWords(stu.dob, 'gu') || '—' },
      { no: '8.',  lEn: 'Last School Attended',          lGu: 'અગાઉની શાળાનું નામ',           vEn: prev.en, vGu: prev.gu },
      { no: '9.',  lEn: 'Date of Admission & Std',       lGu: 'પ્રવેશ તારીખ અને ધોરણ',         vEn: admFmt + ' — Std ' + admStd, vGu: admFmt + ' — ધોરણ ' + admStd },
      { no: '10.', lEn: 'Date of Leaving School',        lGu: 'શાળા છોડ્યાની તારીખ',           vEn: lvFmt, vGu: lvFmt },
      { no: '11.', lEn: 'Standard & Stream at Leaving',  lGu: 'છોડતી વખતે ધોરણ અને પ્રવાહ',    vEn: 'Std ' + (stu.standard || '—') + sEn + ' — Div ' + (stu.division || '—'), vGu: 'ધોરણ ' + (stu.standard || '—') + sGu + ' — વર્ગ ' + (stu.division || '—') },
      { no: '12.', lEn: 'Reason for Leaving',            lGu: 'શાળા છોડવાનું કારણ',           vEn: rsn.en, vGu: rsn.gu },
      { no: '13.', lEn: 'Child UID / PEN / APAAR',       lGu: 'ચાઈલ્ડ UID / PEN / APAAR',      vEn: ids, vGu: ids }
    ];
  }

  /* ---------- DUPLICATES & SKIPPED GR GAP DETECTOR ---------- */
  function analyzeGrAndDuplicates(students, curGr, curGovId, excludeId) {
    const others = (students || []).filter(function (s) { return s.id !== excludeId; });
    const nums = others.map(function (s) { return parseInt(String(s.gr_no || '').trim(), 10); })
      .filter(function (n) { return !isNaN(n) && n > 0; })
      .sort(function (a, b) { return a - b; });
    const uniq = Array.from(new Set(nums));
    const maxGr = uniq.length ? uniq[uniq.length - 1] : 0;
    const minGr = uniq.length ? uniq[0] : 1;
    const gaps = [];
    if (uniq.length > 1) {
      const set = new Set(uniq);
      for (let n = minGr; n < maxGr && gaps.length < 8; n++) {
        if (!set.has(n)) gaps.push(n);
      }
    }
    const gTrim = String(curGr || '').trim();
    const dupGr = gTrim !== '' && others.some(function (s) { return String(s.gr_no || '').trim() === gTrim; });
    const idClean = String(curGovId || '').replace(/\s+/g, '');
    const dupGovId = idClean.length === 12 && others.some(function (s) { return String(s.aadhaar_no || '').replace(/\s+/g, '') === idClean; });
    return { nextGrNo: String(maxGr + 1), skippedGaps: gaps, duplicateGr: dupGr, duplicateGovId: dupGovId };
  }

  function isNewAdmissionInYear(stu, ay) {
    if (!stu || !stu.admission_date) return false;
    const b = getAcademicYearBounds(ay);
    return stu.admission_date >= b.startDate && stu.admission_date <= b.endDate;
  }

  /* ---------- INWARD - OUTWARD ---------- */
  function computeInwardOutward(students, ay) {
    const b = getAcademicYearBounds(ay);
    const reg = (students || []).filter(function (s) { return s.status !== 'draft' && s.status !== 'passed_out'; });
    const opening = reg.filter(function (s) {
      return (!s.admission_date || s.admission_date < b.startDate) && (!s.leaving_date || s.leaving_date >= b.startDate);
    });
    const inward = reg.filter(function (s) {
      return s.admission_date && s.admission_date >= b.startDate && s.admission_date <= b.endDate;
    });
    const outward = reg.filter(function (s) {
      return s.status === 'lc_issued' && s.leaving_date && s.leaving_date >= b.startDate && s.leaving_date <= b.endDate;
    });
    const monthlySeries = ACADEMIC_MONTHS.map(function (m) {
      return {
        num: m.num, en: m.en, gu: m.gu,
        inward: inward.filter(function (s) { return parseInt(String(s.admission_date).split('-')[1], 10) === m.num; }).length,
        outward: outward.filter(function (s) { return parseInt(String(s.leaving_date).split('-')[1], 10) === m.num; }).length
      };
    });
    return {
      academicYear: ay,
      openingStrength: opening.length,
      inwardCount: inward.length,
      outwardCount: outward.length,
      currentStrength: opening.length + inward.length - outward.length,
      inwardStudents: inward,
      outwardStudents: outward,
      monthlySeries: monthlySeries
    };
  }

  /* ---------- GR TARIJ & ANALYTICS ---------- */
  function countGender(list) {
    const b = list.filter(function (s) { return s.gender === 'Boy'; }).length;
    const g = list.filter(function (s) { return s.gender === 'Girl'; }).length;
    return { boys: b, girls: g, total: b + g };
  }

  function sumGender() {
    let b = 0, g = 0;
    for (let i = 0; i < arguments.length; i++) {
      b += arguments[i].boys;
      g += arguments[i].girls;
    }
    return { boys: b, girls: g, total: b + g };
  }

  function computeTarij(students, ay, overrideRow, cutoffModeArg) {
    const active = (students || []).filter(function (s) { return s.status === 'active'; });
    const activeB = active.filter(function (s) { return s.gender === 'Boy'; }).length;
    const activeG = active.filter(function (s) { return s.gender === 'Girl'; }).length;

    const specs = [
      { key: '9',           std: '9',  strm: '',         en: 'Std 9',           gu: 'ધોરણ 9' },
      { key: '10',          std: '10', strm: '',         en: 'Std 10',          gu: 'ધોરણ 10' },
      { key: '11-Arts',     std: '11', strm: 'Arts',     en: 'Std 11 — Arts',   gu: 'ધોરણ 11 — આર્ટ્સ' },
      { key: '11-Commerce', std: '11', strm: 'Commerce', en: 'Std 11 — Commerce', gu: 'ધોરણ 11 — કોમર્સ' },
      { key: '11-Science',  std: '11', strm: 'Science',  en: 'Std 11 — Science',gu: 'ધોરણ 11 — સાયન્સ' },
      { key: '12-Arts',     std: '12', strm: 'Arts',     en: 'Std 12 — Arts',   gu: 'ધોરણ 12 — આર્ટ્સ' },
      { key: '12-Commerce', std: '12', strm: 'Commerce', en: 'Std 12 — Commerce', gu: 'ધોરણ 12 — કોમર્સ' },
      { key: '12-Science',  std: '12', strm: 'Science',  en: 'Std 12 — Science',gu: 'ધોરણ 12 — સાયન્સ' }
    ];

    const classStreamRows = specs.map(function (sp) {
      const m = active.filter(function (s) {
        if (String(s.standard) !== sp.std) return false;
        if (sp.std === '11' || sp.std === '12') return (s.stream || 'Arts') === sp.strm;
        return true;
      });
      return Object.assign({}, sp, {
        boys: m.filter(function (s) { return s.gender === 'Boy'; }).length,
        girls: m.filter(function (s) { return s.gender === 'Girl'; }).length,
        total: m.length
      });
    });

    const categoryCounts = { SC: { boys: 0, girls: 0, total: 0 }, ST: { boys: 0, girls: 0, total: 0 }, OBC: { boys: 0, girls: 0, total: 0 }, GEN: { boys: 0, girls: 0, total: 0 } };
    active.forEach(function (s) {
      const c = categoryCounts[s.category] ? s.category : 'GEN';
      if (s.gender === 'Boy') categoryCounts[c].boys++;
      else if (s.gender === 'Girl') categoryCounts[c].girls++;
      categoryCounts[c].total++;
    });

    const categoryMatrix = STANDARDS.map(function (std) {
      const list = active.filter(function (s) { return String(s.standard) === std; });
      const cnt = function (cat, g) { return list.filter(function (s) { return (s.category || 'GEN') === cat && s.gender === g; }).length; };
      const scB = cnt('SC','Boy'), scG = cnt('SC','Girl');
      const stB = cnt('ST','Boy'), stG = cnt('ST','Girl');
      const obcB = cnt('OBC','Boy'), obcG = cnt('OBC','Girl');
      const genB = cnt('GEN','Boy'), genG = cnt('GEN','Girl');
      return {
        standard: std, scB: scB, scG: scG, stB: stB, stG: stG, obcB: obcB, obcG: obcG, genB: genB, genG: genG,
        totalBoys: scB + stB + obcB + genB, totalGirls: scG + stG + obcG + genG, total: list.length
      };
    });

    const b = getAcademicYearBounds(ay);
    const cutoffMode = cutoffModeArg || (overrideRow && overrideRow.cutoff_mode) || 'july31';
    const todayIso = new Date().toISOString().slice(0, 10);
    const cutoffDateIso = cutoffMode === 'july31' ? b.july31Date : todayIso;
    const upperBound = cutoffMode === 'july31' ? b.july31Date : (b.endDate > todayIso ? todayIso : b.endDate);

    const reg = (students || []).filter(function (s) { return s.status !== 'draft' && s.status !== 'passed_out'; });
    const openingList = reg.filter(function (s) { return (!s.admission_date || s.admission_date < b.startDate) && (!s.leaving_date || s.leaving_date >= b.startDate); });
    const admList = reg.filter(function (s) { return s.admission_date && s.admission_date >= b.startDate && s.admission_date <= upperBound; });
    const redList = reg.filter(function (s) { return s.status === 'lc_issued' && (!s.leaving_date || (s.leaving_date >= b.startDate && s.leaving_date <= upperBound)); });

    const auto = {
      opening: countGender(openingList),
      parentApplication: countGender(admList.filter(function (s) { return s.admission_source === 'parent_application' || s.admission_source === 'opening'; })),
      otherSchoolLc: countGender(admList.filter(function (s) { return s.admission_source === 'other_school_lc'; })),
      rteAgeLimit: countGender(admList.filter(function (s) { return s.admission_source === 'rte_age'; })),
      lcIssued: countGender(redList.filter(function (s) { return !s.leaving_category || s.leaving_category === 'lc_issued'; })),
      continuousAbsence: countGender(redList.filter(function (s) { return s.leaving_category === 'continuous_absence'; })),
      deathAccidental: countGender(redList.filter(function (s) { return s.leaving_category === 'death_accidental'; })),
      dropout: countGender(redList.filter(function (s) { return s.leaving_category === 'dropout'; }))
    };
    auto.admittedInYearTotal = sumGender(auto.parentApplication, auto.otherSchoolLc, auto.rteAgeLimit);
    auto.grossTotal = sumGender(auto.opening, auto.admittedInYearTotal);
    auto.totalReductions = sumGender(auto.lcIssued, auto.continuousAbsence, auto.deathAccidental, auto.dropout);
    auto.netInspectionStrength = {
      boys: auto.grossTotal.boys - auto.totalReductions.boys,
      girls: auto.grossTotal.girls - auto.totalReductions.girls,
      total: auto.grossTotal.total - auto.totalReductions.total
    };

    const rowOv = (overrideRow && overrideRow.row_overrides) || {};
    const applyOv = function (k) {
      const ov = rowOv[k];
      const boys = ov && typeof ov.boys === 'number' ? ov.boys : auto[k].boys;
      const girls = ov && typeof ov.girls === 'number' ? ov.girls : auto[k].girls;
      return { boys: boys, girls: girls, total: boys + girls };
    };

    const byGender = {
      opening: applyOv('opening'),
      parentApplication: applyOv('parentApplication'),
      otherSchoolLc: applyOv('otherSchoolLc'),
      rteAgeLimit: applyOv('rteAgeLimit'),
      lcIssued: applyOv('lcIssued'),
      continuousAbsence: applyOv('continuousAbsence'),
      deathAccidental: applyOv('deathAccidental'),
      dropout: applyOv('dropout')
    };
    byGender.admittedInYearTotal = sumGender(byGender.parentApplication, byGender.otherSchoolLc, byGender.rteAgeLimit);
    byGender.grossTotal = sumGender(byGender.opening, byGender.admittedInYearTotal);
    byGender.totalReductions = sumGender(byGender.lcIssued, byGender.continuousAbsence, byGender.deathAccidental, byGender.dropout);
    byGender.netInspectionStrength = {
      boys: byGender.grossTotal.boys - byGender.totalReductions.boys,
      girls: byGender.grossTotal.girls - byGender.totalReductions.girls,
      total: byGender.grossTotal.total - byGender.totalReductions.total
    };

    return {
      activeBoys: activeB, activeGirls: activeG, activeTotal: active.length,
      classStreamRows: classStreamRows, categoryCounts: categoryCounts, categoryMatrix: categoryMatrix,
      grTarij: {
        cutoffMode: cutoffMode,
        cutoffDateIso: cutoffDateIso,
        dateCalculatedNetStrength: auto.netInspectionStrength.total,
        netInspectionStrength: byGender.netInspectionStrength.total,
        byGender: byGender,
        autoByGender: auto
      },
      isReconciled: active.length === byGender.netInspectionStrength.total
    };
  }

  /* ---------- SCHOLARSHIP READINESS & WHATSAPP MISSING DOCS ---------- */
  function matchesScholarshipFilter(stu, filter) {
    if (!filter || filter === 'all') return true;
    const missBank = !String(stu.account_no || '').trim();
    const missIfsc = String(stu.ifsc_code || '').trim().length !== 11;
    const missId   = String(stu.aadhaar_no || '').replace(/\s+/g, '').length !== 12;
    const missRat  = !String(stu.ration_card_no || '').trim();
    const missAny  = missBank || missIfsc || missId || missRat;
    const isAct = stu.status !== 'lc_issued' && stu.status !== 'passed_out';

    if (filter === 'missing_bank') return missBank;
    if (filter === 'missing_ifsc') return missIfsc;
    if (filter === 'missing_id') return missId;
    if (filter === 'missing_ration') return missRat;
    if (filter === 'digital_gujarat') return isAct && missAny;
    if (filter === 'namo_lakshmi') return isAct && stu.gender === 'Girl' && STANDARDS.includes(String(stu.standard)) && missAny;
    if (filter === 'namo_saraswati') return isAct && stu.gender === 'Girl' && (stu.standard === '11' || stu.standard === '12') && stu.stream === 'Science' && missAny;
    return true;
  }

  function getMissingDocumentsList(stu, lang) {
    const isGu = lang === 'gu';
    const comp = getMandatoryCompletion(stu);
    const lbls = {
      full_name_gu: ['ગુજરાતી પૂરું નામ', 'Full Name (GU)'],
      full_name_en: ['અંગ્રેજી પૂરું નામ', 'Full Name (EN)'],
      standard: ['ધોરણ', 'Standard'],
      division: ['વર્ગ', 'Division'],
      gender: ['જાતિ (કુમાર/કન્યા)', 'Gender'],
      father_name: ['પિતાનું નામ', "Father's Name"],
      gr_no: ['GR નંબર', 'GR No.'],
      dob: ['જન્મ તારીખ પ્રમાણપત્ર', 'Birth Certificate (DOB)'],
      admission_date: ['પ્રવેશ તારીખ', 'Admission Date'],
      admitted_std: ['પ્રવેશ ધોરણ', 'Admitted Std'],
      contact_no: ['મોબાઇલ નંબર', 'Mobile No.'],
      category: ['કેટેગરી પ્રમાણપત્ર', 'Category Certificate'],
      caste: ['જ્ઞાતિ', 'Caste'],
      religion: ['ધર્મ', 'Religion'],
      address: ['રહેઠાણનું સરનામું', 'Address']
    };
    const out = [];
    comp.missingFields.forEach(function (f) { if (lbls[f]) out.push(lbls[f][isGu ? 0 : 1]); });
    if (String(stu.aadhaar_no || '').replace(/\s+/g, '').length !== 12) out.push(isGu ? '12-અંકનું ઓળખ કાર્ડ (આધાર)' : '12-Digit Govt ID Copy');
    if (!String(stu.account_no || '').trim() || String(stu.ifsc_code || '').trim().length !== 11) out.push(isGu ? 'બેંક પાસબુક (ખાતા નં. અને IFSC)' : 'Bank Passbook (A/C & IFSC)');
    if (!String(stu.ration_card_no || '').trim()) out.push(isGu ? 'રેશન કાર્ડ નંબર' : 'Ration Card No.');
    if (!stu.photo_path) out.push(isGu ? 'પાસપોર્ટ સાઇઝ ફોટો' : 'Passport Photo');
    return out;
  }

  function buildWhatsAppMissingDocsUrl(stu, schoolName, lang) {
    const raw = String(stu.contact_no || stu.mother_mobile || '').replace(/\D/g, '');
    if (raw.length < 10) return null;
    const mob = raw.slice(-10);
    const miss = getMissingDocumentsList(stu, lang);
    const name = lang === 'gu' ? (stu.full_name_gu || stu.full_name_en || 'વિદ્યાર્થી') : (stu.full_name_en || stu.full_name_gu || 'Student');
    const bullets = miss.map(function (m, i) { return (i + 1) + '. ' + m; }).join('\n');
    const msg = lang === 'gu'
      ? 'નમસ્તે વાલીશ્રી,\n' + schoolName + ' તરફથી જણાવવાનું કે વિદ્યાર્થી *' + name + '* (ધોરણ ' + (stu.standard || '-') + ', GR નં. ' + (stu.gr_no || '-') + ') ના GR અને શિષ્યવૃત્તિ માટે નીચેના દસ્તાવેજો બાકી છે:\n\n' + bullets + '\n\nકૃપા કરીને વહેલી તકે શાળા ઓફિસમાં જમા કરાવવા વિનંતી.'
      : 'Dear Parent,\nFrom ' + schoolName + ': For GR & Scholarship verification of *' + name + '* (Std ' + (stu.standard || '-') + ', GR No. ' + (stu.gr_no || '-') + '), the following items are pending:\n\n' + bullets + '\n\nKindly submit them at the school office at the earliest.';
    return 'https://wa.me/91' + mob + '?text=' + encodeURIComponent(msg);
  }

  function maskSensitive(val, locked) {
    if (!val) return '—';
    if (!locked) return String(val);
    const s = String(val).trim();
    if (s.length <= 4) return '••••';
    return '•••• •••• ' + s.slice(-4);
  }

  /* ---------- AUTO ROLL ASSIGNER & YEAR-END PROMOTION ---------- */
  function computeRollAssignments(students, std, div, stream, mode) {
    const targets = (students || []).filter(function (s) {
      if (s.status !== 'active' || String(s.standard) !== String(std)) return false;
      if (div && div !== 'all' && String(s.division || '').toUpperCase() !== div.toUpperCase()) return false;
      if ((std === '11' || std === '12') && stream && stream !== 'all' && s.stream !== stream) return false;
      return true;
    });
    const sorted = targets.slice().sort(function (a, b) {
      if (mode === 'boys_first' && a.gender !== b.gender) return a.gender === 'Boy' ? -1 : 1;
      if (mode === 'girls_first' && a.gender !== b.gender) return a.gender === 'Girl' ? -1 : 1;
      return String(a.full_name_en || a.full_name_gu || '').toUpperCase()
        .localeCompare(String(b.full_name_en || b.full_name_gu || '').toUpperCase());
    });
    return sorted.map(function (s, idx) {
      return Object.assign({}, s, { roll_no: String(idx + 1) });
    });
  }

  function computePromotionChanges(students, classes, nextAy) {
    let s9 = 0, s11 = 0, passOut = 0;
    const changed = [];
    (students || []).forEach(function (s) {
      if (s.status !== 'active') return;
      if (s.standard === '9') {
        s9++;
        const nextClsId = resolveClassId(classes, '10', s.division, '', nextAy);
        changed.push(Object.assign({}, s, { standard: '10', academic_year: nextAy, class_id: nextClsId, roll_no: '' }));
      } else if (s.standard === '11') {
        s11++;
        const nextClsId = resolveClassId(classes, '12', s.division, s.stream, nextAy);
        changed.push(Object.assign({}, s, { standard: '12', academic_year: nextAy, class_id: nextClsId, roll_no: '' }));
      } else if (s.standard === '10' || s.standard === '12') {
        passOut++;
        changed.push(Object.assign({}, s, { status: 'passed_out' }));
      }
    });
    return { changed: changed, s9: s9, s11: s11, passOut: passOut };
  }

  global.SS_GR_CALC = {
    STANDARDS, STREAMS, CATEGORIES, BLOOD_GROUPS, ACADEMIC_YEARS, FORM_SECTIONS,
    createEmptyStudent,
    sanitizeStudentForDb,
    resolveClassId,
    getMandatoryCompletion,
    getAcademicYearBounds,
    calculateAgeAsOfJuly31,
    formatDisplayDate,
    dobToWords,
    buildBilingualLcRows,
    analyzeGrAndDuplicates,
    isNewAdmissionInYear,
    computeInwardOutward,
    computeTarij,
    matchesScholarshipFilter,
    getMissingDocumentsList,
    buildWhatsAppMissingDocsUrl,
    maskSensitive,
    computeRollAssignments,
    computePromotionChanges
  };
})(window);
