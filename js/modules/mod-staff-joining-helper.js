/* ==========================================================================
   STANDALONE HELPER: STAFF JOINING ONBOARDING & 7-PATRAK GUJARATI PDF PACK
   ("શિક્ષકને હાજર કરો" — નવી નિમણૂક / બદલી / બઢતી / જ્ઞાન સહાયક)
   - Generates authentic Gujarat Govt / Granted Secondary & Higher Secondary
     School A4 Gujarati PDFs (પત્રક 1 થી 7):
       1. ફરજ પર હાજર થવા અંગેની અરજી (પત્રક-1)
       2. હાજર કર્યા અંગેનો અહેવાલ — DEO (પત્રક-2)
       3. DEO કચેરીને જાણ અરજી અને પગાર સમાવેશ દરખાસ્ત (પત્રક-3)
       4. સિવિલ સર્જન ફિટનેસ તપાસ માટેનો પત્ર (પત્રક-4)
       5. મૂળ દસ્તાવેજ ચકાસણી પત્ર — 20 મુદ્દા (પત્રક-5)
       6. બાંહેધરી અને ઘોષણાપત્ર (પત્રક-6)
       7. દસ્તાવેજ ખરાઈ / ચકાસણી લેટર — ઓપન મેન્યુઅલ સંસ્થા/કચેરી (પત્રક-7)
   - Zero SQL changes: saved cleanly in schools.remark_templates._staff_joining
   - Auto-creates/updates Staff Directory profile (zero double entry)
   - Strictly ZERO app credits inside exported PDFs
   ========================================================================== */
(function (global) {
  'use strict';

  const SALUTATIONS = ['શ્રી', 'શ્રીમતી', 'કુ.'];

  const DESIG_OPTS = [
    { key: 'SHIKSHAN_SAHAYAK',   gu: 'શિક્ષણ સહાયક',   en: 'Shikshan Sahayak',   nature: 'Fixed Pay' },
    { key: 'ASST_TEACHER',       gu: 'મદદનીશ શિક્ષક',   en: 'Assistant Teacher',  nature: 'Regular' },
    { key: 'GYAN_SAHAYAK',       gu: 'જ્ઞાન સહાયક',      en: 'Gyan Sahayak',       nature: 'Gyan Sahayak' },
    { key: 'PRINCIPAL',          gu: 'આચાર્ય',           en: 'Principal',          nature: 'Regular' },
    { key: 'INCHARGE_PRINCIPAL', gu: 'ઇનચાર્જ આચાર્ય',   en: 'Incharge Principal', nature: 'Regular' }
  ];

  const JOIN_TYPES = [
    { key: 'NEW_FIXED',    label: 'નવી નિમણૂક (ફિક્સ-પે)',    nature: 'Fixed Pay',    isTransfer: false },
    { key: 'NEW_REGULAR',  label: 'નવી નિમણૂક (કાયમી)',       nature: 'Regular',      isTransfer: false },
    { key: 'TRANSFER',     label: 'બદલી (Transfer)',           nature: 'Regular',      isTransfer: true  },
    { key: 'PROMOTION',    label: 'બઢતી (Promotion)',          nature: 'Regular',      isTransfer: true  },
    { key: 'GYAN_SAHAYAK', label: 'જ્ઞાન સહાયક (કરાર આધારિત)', nature: 'Gyan Sahayak', isTransfer: false }
  ];

  const DOC_ITEMS_20 = [
    { id: 1,  label: 'નિમણૂક / બદલી હુકમ',                                    scope: 'ALL' },
    { id: 2,  label: 'મૂળ શાળાનો છૂટા કર્યાનો હુકમ (બદલી માટે)',                scope: 'TRANSFER' },
    { id: 3,  label: 'છેલ્લા પગારનું પ્રમાણપત્ર – LPC (બદલી માટે)',              scope: 'TRANSFER' },
    { id: 4,  label: 'શાળા છોડ્યાનું પ્રમાણપત્ર (LC) / જન્મ તારીખનો પુરાવો',       scope: 'ALL' },
    { id: 5,  label: 'SSC (ધો. 10) માર્કશીટ અને પ્રમાણપત્ર',                     scope: 'ALL' },
    { id: 6,  label: 'HSC (ધો. 12) માર્કશીટ અને પ્રમાણપત્ર',                     scope: 'ALL' },
    { id: 7,  label: 'સ્નાતક (B.A./B.Sc./B.Com. વગેરે) માર્કશીટ અને ડિગ્રી',     scope: 'ALL' },
    { id: 8,  label: 'અનુસ્નાતક (M.A./M.Sc./M.Com. વગેરે) માર્કશીટ અને ડિગ્રી',  scope: 'OPTIONAL' },
    { id: 9,  label: 'તાલીમી લાયકાત (B.Ed. / M.Ed. વગેરે) માર્કશીટ અને ડિગ્રી', scope: 'ALL' },
    { id: 10, label: 'TAT (માધ્યમિક / ઉ. માધ્યમિક) પાસ પ્રમાણપત્ર',               scope: 'ALL' },
    { id: 11, label: 'જાતિ પ્રમાણપત્ર (SC / ST / SEBC) – લાગુ હોય તો',           scope: 'OPTIONAL' },
    { id: 12, label: 'નોન-ક્રિમિલેયર / EWS પ્રમાણપત્ર – લાગુ હોય તો',             scope: 'OPTIONAL' },
    { id: 13, label: 'દિવ્યાંગતા / માજી સૈનિક પ્રમાણપત્ર – લાગુ હોય તો',          scope: 'OPTIONAL' },
    { id: 14, label: 'CCC / CCC+ પ્રમાણપત્ર (પાસ હોય તો)',                       scope: 'OPTIONAL' },
    { id: 15, label: 'ઓળખ પુરાવો (આધાર / PAN કાર્ડ નકલ)',                        scope: 'ALL' },
    { id: 16, label: 'બેંક પાસબુક / કેન્સલ ચેક (IFSC કોડ સાથે)',                 scope: 'ALL' },
    { id: 17, label: 'લગ્ન પ્રમાણપત્ર / ગેઝેટ (નામમાં ફેરફાર હોય તો)',             scope: 'OPTIONAL' },
    { id: 18, label: 'સિવિલ સર્જનનું ફિટનેસ સર્ટિફિકેટ (નવી નિમણૂક માટે)',       scope: 'NEW' },
    { id: 19, label: 'પોલીસ ચકાસણી / અટેસ્ટેશન ફોર્મ',                           scope: 'NEW' },
    { id: 20, label: 'સેવાપોથી (બદલીના કિસ્સામાં)',                              scope: 'TRANSFER' }
  ];

  const PATRAK3_ITEMS_10 = [
    { id: 1,  label: 'નિમણૂક / બદલી હુકમની પ્રમાણિત નકલ',                               mapIds: [1] },
    { id: 2,  label: 'શિક્ષકની હાજર થવાની અરજી (પત્રક-1)',                              always: 'હા' },
    { id: 3,  label: 'શાળાનો હાજર કર્યાનો અહેવાલ (પત્રક-2)',                              always: 'હા' },
    { id: 4,  label: 'મૂળ શાળાનો છૂટા કર્યાનો હુકમ અને LPC (બદલીના કિસ્સામાં)',          mapIds: [2, 3], transferOnly: true },
    { id: 5,  label: 'શૈક્ષણિક, તાલીમી (B.Ed. વગેરે), TAT, LC, જાતિ/EWS નકલો',          mapIds: [4, 5, 6, 7, 9, 10] },
    { id: 6,  label: 'આધાર કાર્ડ, PAN કાર્ડ અને બેંક પાસબુક (IFSC સાથે)',               mapIds: [15, 16] },
    { id: 7,  label: 'દસ્તાવેજ ચકાસણી પત્ર (પત્રક-5)',                                   always: 'હા' },
    { id: 8,  label: 'સિવિલ સર્જનશ્રીનું ફિટનેસ સર્ટિફિકેટ (નવી નિમણૂક માટે)',          mapIds: [18], newOnly: true },
    { id: 9,  label: 'પોલીસ વેરિફિકેશન / અટેસ્ટેશન ફોર્મ (લાગુ પડતું હોય તો)',         mapIds: [19], newOnly: true },
    { id: 10, label: 'બાયોડેટા તથા નિયત બાંહેધરી/ઘોષણાપત્ર (પત્રક-6)',                   always: 'હા' }
  ];

  const VERIFY_PRESETS = [
    {
      label: '🏛️ યુનિવર્સિટી (ડિગ્રી)',
      to_officer: 'માનનીય કુલસચિવશ્રી / પરીક્ષા નિયામકશ્રી,',
      to_office: 'યુનિવર્સિટીનું નામ, શહેર',
      doc_name: 'સ્નાતક / અનુસ્નાતક / B.Ed. માર્કશીટ અને ડિગ્રી પ્રમાણપત્ર'
    },
    {
      label: '📘 GSHSEB (ધો.10/12)',
      to_officer: 'માનનીય સચિવશ્રી,',
      to_office: 'ગુજરાત માધ્યમિક અને ઉચ્ચતર માધ્યમિક શિક્ષણ બોર્ડ (GSHSEB), ગાંધીનગર',
      doc_name: 'SSC (ધો. 10) / HSC (ધો. 12) માર્કશીટ અને પ્રમાણપત્ર'
    },
    {
      label: '🏅 રાજ્ય પરીક્ષા બોર્ડ (TAT)',
      to_officer: 'માનનીય સચિવશ્રી,',
      to_office: 'રાજ્ય પરીક્ષા બોર્ડ (SEB), સેક્ટર-21, ગાંધીનગર',
      doc_name: 'TAT (માધ્યમિક / ઉચ્ચતર માધ્યમિક) પાસ પ્રમાણપત્ર / ગુણપત્રક'
    },
    {
      label: '🏢 મામલતદાર / સમાજ કલ્યાણ',
      to_officer: 'માનનીય મામલતદારશ્રી / જિલ્લા સમાજ કલ્યાણ અધિકારીશ્રી,',
      to_office: 'કચેરીનું નામ, તાલુકો / જિલ્લો',
      doc_name: 'જાતિ પ્રમાણપત્ર / નોન-ક્રિમિલેયર / EWS પ્રમાણપત્ર'
    },
    {
      label: '🛡️ પોલીસ અધિક્ષક (ચારીત્ર્ય)',
      to_officer: 'માનનીય પોલીસ અધિક્ષકશ્રી,',
      to_office: 'પોલીસ અધિક્ષકશ્રીની કચેરી, જિલ્લો',
      doc_name: 'નવનિયુક્ત કર્મચારીની પોલીસ ચારીત્ર્ય ચકાસણી (Police Verification)'
    },
    {
      label: '💻 CCC / અન્ય સંસ્થા',
      to_officer: 'માનનીય નિયામકશ્રી / અધિકારીશ્રી,',
      to_office: 'સંસ્થા / કચેરીનું પૂરું નામ અને સરનામું',
      doc_name: 'CCC / CCC+ અથવા અન્ય પ્રમાણપત્ર'
    }
  ];

  function todayIso() {
    if (global.SS_OPS_CALC && typeof global.SS_OPS_CALC.todayIso === 'function') {
      return global.SS_OPS_CALC.todayIso();
    }
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function fmtGuDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return '______ / ______ / 20____';
    const p = String(iso).slice(0, 10).split('-');
    return p[2] + ' / ' + p[1] + ' / ' + p[0];
  }

  function fmtDateOrBlank(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(String(iso))) return '____ / ____ / 20____';
    const p = String(iso).slice(0, 10).split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function calcAgeYears(dobIso, refIso) {
    if (!dobIso || !/^\d{4}-\d{2}-\d{2}/.test(String(dobIso))) return '';
    const b = String(dobIso).slice(0, 10).split('-').map(Number);
    const r = (refIso && /^\d{4}-\d{2}-\d{2}/.test(String(refIso)))
      ? String(refIso).slice(0, 10).split('-').map(Number)
      : todayIso().split('-').map(Number);
    let age = r[0] - b[0];
    if (r[1] < b[1] || (r[1] === b[1] && r[2] < b[2])) age--;
    return age >= 18 && age <= 70 ? String(age) : '';
  }

  function calcRetirement58(dobIso) {
    if (!dobIso || !/^\d{4}-\d{2}-\d{2}$/.test(String(dobIso))) return '';
    const p = String(dobIso).split('-').map(Number);
    const y = p[0] + 58;
    const m = p[1];
    const lastDay = new Date(y, m, 0).getDate();
    return y + '-' + String(m).padStart(2, '0') + '-' + String(lastDay).padStart(2, '0');
  }

  function escHtml(v) {
    return (global.SS_I18N && global.SS_I18N.esc) ? global.SS_I18N.esc(v) : String(v == null ? '' : v);
  }

  function blankLine(val, widthPx) {
    const s = String(val || '').trim();
    if (s) return '<strong>' + escHtml(s) + '</strong>';
    return '<span style="display:inline-block;min-width:' + (widthPx || 90) + 'px;border-bottom:1px dotted #475569;">&nbsp;</span>';
  }

  /* ---------- PERSISTENCE IN schools.remark_templates._staff_joining (ZERO SQL) ---------- */
  function getJoiningStore(st) {
    const raw = st && st.school && st.school.remark_templates && st.school.remark_templates._staff_joining;
    if (!raw || typeof raw !== 'object') {
      return {
        version: 1,
        school_meta: {
          school_type: 'GOVT', // 'GOVT' | 'GRANTED'
          trust_name: '',
          village: '',
          taluka: '',
          district: '',
          phone: '',
          email: ''
        },
        records: {},
        letters: []
      };
    }
    return {
      version: 1,
      school_meta: Object.assign({
        school_type: 'GOVT',
        trust_name: '',
        village: '',
        taluka: '',
        district: '',
        phone: '',
        email: ''
      }, raw.school_meta || {}),
      records: (raw.records && typeof raw.records === 'object') ? raw.records : {},
      letters: Array.isArray(raw.letters) ? raw.letters : []
    };
  }

  function saveJoiningStore(st, nextObj) {
    if (!st || !st.school || !global.SS_STORE) return;
    const curRt = (st.school.remark_templates && typeof st.school.remark_templates === 'object')
      ? st.school.remark_templates
      : { en: {}, gu: {} };
    const existingLetters = (curRt._staff_joining && Array.isArray(curRt._staff_joining.letters)) ? curRt._staff_joining.letters : [];
    const nextRt = Object.assign({}, curRt, {
      _staff_joining: {
        version: 1,
        school_meta: nextObj.school_meta || {},
        records: nextObj.records || {},
        letters: Array.isArray(nextObj.letters) ? nextObj.letters : existingLetters
      }
    });
    global.SS_STORE.updateSchool({ remark_templates: nextRt });
  }

  function getAutoOutwardNo(st) {
    const ay = (st && st.school && st.school.academic_year) || '2026-27';
    if (global.SS_OPS_CALC && typeof global.SS_OPS_CALC.nextOutwardNo === 'function') {
      return global.SS_OPS_CALC.nextOutwardNo(st, ay);
    }
    return ay + '/01';
  }

  function logOutwardIfPresent(st, refNo, dateIso, office, subject) {
    const cleanRef = String(refNo || '').trim();
    if (!cleanRef || !st || !global.SS_STORE) return;
    const exists = (st.prn_circulars || []).some(function (c) {
      return c && c.direction === 'OUTWARD' && String(c.ref_no || '').trim() === cleanRef;
    });
    if (exists) return;
    global.SS_STORE.upsertRow('prn_circulars', {
      academic_year: (st.school && st.school.academic_year) || '2026-27',
      direction: 'OUTWARD',
      ref_no: cleanRef,
      letter_date: dateIso || todayIso(),
      party_office: office || 'DEO કચેરી',
      subject: subject || 'શિક્ષક હાજર પત્રક',
      action_summary: 'શિક્ષક હાજર પત્રક PDF દ્વારા જારી',
      due_date: null,
      status: 'FILED',
      drive_url: ''
    });
  }

  function hasJoiningRecord(st, staffId) {
    const store = getJoiningStore(st);
    return Boolean(staffId && store.records && store.records[staffId]);
  }

  function buildDefaultChecklist(joinTypeKey) {
    const jt = JOIN_TYPES.find(function (x) { return x.key === joinTypeKey; }) || JOIN_TYPES[0];
    const isTr = jt.isTransfer;
    const map = {};
    DOC_ITEMS_20.forEach(function (item) {
      let orig = 'હા';
      let copy = 'હા';
      if (item.scope === 'TRANSFER') {
        orig = isTr ? 'હા' : 'લાગુ નથી';
        copy = isTr ? 'હા' : 'લાગુ નથી';
      } else if (item.scope === 'NEW') {
        orig = isTr ? 'લાગુ નથી' : 'બાકી';
        copy = isTr ? 'લાગુ નથી' : 'બાકી';
      } else if (item.scope === 'OPTIONAL') {
        orig = 'લાગુ નથી';
        copy = 'લાગુ નથી';
      }
      map[String(item.id)] = { orig: orig, copy: copy, note: '' };
    });
    return map;
  }

  function derivePatrak3Status(item3, checklist, joinTypeKey) {
    const jt = JOIN_TYPES.find(function (x) { return x.key === joinTypeKey; }) || JOIN_TYPES[0];
    if (item3.always) return item3.always;
    if (item3.transferOnly && !jt.isTransfer) return 'લાગુ નથી';
    if (item3.newOnly && jt.isTransfer) return 'લાગુ નથી';
    const ids = item3.mapIds || [];
    const statuses = ids.map(function (id) {
      const r = checklist[String(id)] || {};
      return r.copy || 'બાકી';
    });
    if (statuses.every(function (s) { return s === 'લાગુ નથી'; })) return 'લાગુ નથી';
    if (statuses.some(function (s) { return s === 'બાકી'; })) return 'બાકી';
    return 'હા';
  }

  function createDraftFromStaff(st, staffId) {
    const jStore = getJoiningStore(st);
    const meta = jStore.school_meta;
    const tr = staffId ? (st.staff || []).find(function (x) { return x.id === staffId; }) : null;
    const saved = (staffId && jStore.records[staffId]) ? jStore.records[staffId] : null;
    const today = todayIso();

    const defaultJoinType = tr
      ? (tr.appointment_nature === 'Gyan Sahayak' ? 'GYAN_SAHAYAK' : tr.appointment_nature === 'Regular' ? 'TRANSFER' : 'NEW_FIXED')
      : 'NEW_FIXED';
    const joinType = (saved && saved.join_type) || defaultJoinType;

    return {
      staff_id: tr ? tr.id : '',
      is_new_staff: !tr,
      // School header meta (reusable)
      school_type: meta.school_type || 'GOVT',
      trust_name: meta.trust_name || '',
      village: meta.village || '',
      taluka: meta.taluka || '',
      district: meta.district || '',
      school_phone: meta.phone || '',
      school_email: meta.email || '',
      // Teacher identity
      salutation: (saved && saved.salutation) || (tr && tr.gender === 'Female' ? 'શ્રીમતી' : 'શ્રી'),
      name_gu: (saved && saved.name_gu) || (tr && tr.name_gu) || '',
      name_en: (saved && saved.name_en) || (tr && tr.name_en) || '',
      designation_gu: (saved && saved.designation_gu) || (tr && tr.designation_gu) || 'શિક્ષણ સહાયક',
      designation_en: (saved && saved.designation_en) || (tr && tr.designation_en) || 'Shikshan Sahayak',
      section_gu: (saved && saved.section_gu) || (tr && tr.school_section === '11-12' ? 'ઉચ્ચતર માધ્યમિક' : 'માધ્યમિક'),
      subject_gu: (saved && saved.subject_gu) || (tr && (tr.main_subject || tr.subject_specialty)) || '',
      medium_gu: (saved && saved.medium_gu) || 'ગુજરાતી માધ્યમ',
      dob: (saved && saved.dob) || (tr && tr.dob ? String(tr.dob).slice(0, 10) : ''),
      gender: (saved && saved.gender) || (tr && tr.gender) || '',
      mobile: (saved && saved.mobile) || (tr && tr.mobile) || '',
      email: (saved && saved.email) || (tr && tr.email) || '',
      address: (saved && saved.address) || (tr && tr.address) || '',
      id_mark: (saved && saved.id_mark) || '',
      // Order & joining details
      join_type: joinType,
      order_office: (saved && saved.order_office) || 'જિલ્લા શિક્ષણાધિકારીશ્રીની કચેરી',
      order_no: (saved && saved.order_no) || '',
      order_date: (saved && saved.order_date) || '',
      joining_date: (saved && saved.joining_date) || (tr && (tr.current_joining_date || tr.joining_date) ? String(tr.current_joining_date || tr.joining_date).slice(0, 10) : today),
      joining_session: (saved && saved.joining_session) || 'FN', // 'FN' | 'AN'
      joining_time: (saved && saved.joining_time) || '10:30',
      // Transfer details
      prev_school: (saved && saved.prev_school) || '',
      relieving_date: (saved && saved.relieving_date) || '',
      relieving_session: (saved && saved.relieving_session) || 'AN',
      lpc_note: (saved && saved.lpc_note) || '',
      // Register / Outward numbers
      inward_no: (saved && saved.inward_no) || '',
      inward_date: (saved && saved.inward_date) || '',
      p2_outward_no: (saved && saved.p2_outward_no) || '',
      p2_date: (saved && saved.p2_date) || today,
      p3_outward_no: (saved && saved.p3_outward_no) || '',
      p3_date: (saved && saved.p3_date) || today,
      p4_outward_no: (saved && saved.p4_outward_no) || '',
      p4_date: (saved && saved.p4_date) || today,
      // Checklist (20 items)
      checklist: (saved && saved.checklist && typeof saved.checklist === 'object')
        ? JSON.parse(JSON.stringify(saved.checklist))
        : buildDefaultChecklist(joinType),
      // Patrak 7 verification letters (manual office/institution list)
      verify_letters: (saved && Array.isArray(saved.verify_letters))
        ? JSON.parse(JSON.stringify(saved.verify_letters))
        : [],
      // Active editor draft for Patrak 7
      v_edit_id: '',
      v_outward_no: '',
      v_date: today,
      v_to_officer: 'માનનીય કુલસચિવશ્રી / અધિકારીશ્રી,',
      v_to_office: '',
      v_doc_name: '',
      v_seat_cert_no: '',
      v_pass_year: '',
      v_extra_note: ''
    };
  }

  /* ========================================================================
     INTERACTIVE 4-TAB MODAL ("શિક્ષકને હાજર કરો" & 7-પત્રક જનરેટર)
     ======================================================================== */
  function openJoiningModal(st, preStaffId, rootContainer, onSaved) {
    const esc = escHtml;
    let activeTab = 'basic'; // 'basic' | 'order' | 'docs' | 'letters'
    let draft = createDraftFromStaff(st, preStaffId || '');

    // Temporarily widen app-modal box for comfortable 4-tab form editing
    const modalBox = document.querySelector('#app-modal .modal-box');
    const prevMaxW = modalBox ? modalBox.style.maxWidth : '';
    if (modalBox) modalBox.style.maxWidth = '780px';

    function restoreModalWidth() {
      if (modalBox) modalBox.style.maxWidth = prevMaxW || '600px';
    }

    function valOf(id, fallback) {
      const el = document.getElementById(id);
      return el ? el.value : fallback;
    }

    function syncDraftFromDom() {
      if (activeTab === 'basic') {
        draft.salutation = valOf('sj-sal', draft.salutation);
        draft.name_gu = valOf('sj-name-gu', draft.name_gu).trim();
        draft.name_en = valOf('sj-name-en', draft.name_en).trim();
        draft.designation_gu = valOf('sj-desig-gu', draft.designation_gu).trim() || 'શિક્ષણ સહાયક';
        const matchD = DESIG_OPTS.find(function (d) { return d.gu === draft.designation_gu; });
        if (matchD) draft.designation_en = matchD.en;
        draft.section_gu = valOf('sj-sec-gu', draft.section_gu);
        draft.subject_gu = valOf('sj-sub-gu', draft.subject_gu).trim();
        draft.medium_gu = valOf('sj-med-gu', draft.medium_gu).trim() || 'ગુજરાતી માધ્યમ';
        draft.dob = valOf('sj-dob', draft.dob);
        draft.gender = valOf('sj-gender', draft.gender);
        draft.mobile = valOf('sj-mobile', draft.mobile).replace(/\D/g, '').slice(0, 10);
        draft.email = valOf('sj-email', draft.email).trim();
        draft.address = valOf('sj-addr', draft.address).trim();
        draft.id_mark = valOf('sj-idmark', draft.id_mark).trim();
        draft.school_type = valOf('sj-stype', draft.school_type);
        draft.trust_name = valOf('sj-trust', draft.trust_name).trim();
        draft.village = valOf('sj-vil', draft.village).trim();
        draft.taluka = valOf('sj-tal', draft.taluka).trim();
        draft.district = valOf('sj-dist', draft.district).trim();
        draft.school_phone = valOf('sj-sphone', draft.school_phone).trim();
        draft.school_email = valOf('sj-semail', draft.school_email).trim();
      } else if (activeTab === 'order') {
        draft.join_type = valOf('sj-jtype', draft.join_type);
        draft.order_office = valOf('sj-ooffice', draft.order_office).trim();
        draft.order_no = valOf('sj-ono', draft.order_no).trim();
        draft.order_date = valOf('sj-odate', draft.order_date);
        draft.joining_date = valOf('sj-jdate', draft.joining_date);
        draft.joining_session = valOf('sj-jsess', draft.joining_session);
        draft.joining_time = valOf('sj-jtime', draft.joining_time).trim();
        draft.prev_school = valOf('sj-psch', draft.prev_school).trim();
        draft.relieving_date = valOf('sj-rdate', draft.relieving_date);
        draft.relieving_session = valOf('sj-rsess', draft.relieving_session);
        draft.lpc_note = valOf('sj-lpc', draft.lpc_note).trim();
        draft.inward_no = valOf('sj-inno', draft.inward_no).trim();
        draft.inward_date = valOf('sj-indate', draft.inward_date);
        draft.p2_outward_no = valOf('sj-p2no', draft.p2_outward_no).trim();
        draft.p2_date = valOf('sj-p2dt', draft.p2_date);
        draft.p3_outward_no = valOf('sj-p3no', draft.p3_outward_no).trim();
        draft.p3_date = valOf('sj-p3dt', draft.p3_date);
        draft.p4_outward_no = valOf('sj-p4no', draft.p4_outward_no).trim();
        draft.p4_date = valOf('sj-p4dt', draft.p4_date);
      } else if (activeTab === 'docs') {
        document.querySelectorAll('[data-sj-doc-id]').forEach(function (trEl) {
          const did = trEl.getAttribute('data-sj-doc-id');
          draft.checklist[did] = {
            orig: trEl.querySelector('.sj-doc-orig').value,
            copy: trEl.querySelector('.sj-doc-copy').value,
            note: (trEl.querySelector('.sj-doc-note').value || '').trim()
          };
        });
      } else if (activeTab === 'letters') {
        draft.v_outward_no = valOf('sj-v-out', draft.v_outward_no).trim();
        draft.v_date = valOf('sj-v-dt', draft.v_date);
        draft.v_to_officer = valOf('sj-v-off', draft.v_to_officer).trim();
        draft.v_to_office = valOf('sj-v-inst', draft.v_to_office).trim();
        draft.v_doc_name = valOf('sj-v-doc', draft.v_doc_name).trim();
        draft.v_seat_cert_no = valOf('sj-v-seat', draft.v_seat_cert_no).trim();
        draft.v_pass_year = valOf('sj-v-yr', draft.v_pass_year).trim();
        draft.v_extra_note = valOf('sj-v-note', draft.v_extra_note).trim();
      }
    }

    function persistDraft(silent) {
      syncDraftFromDom();
      if (!draft.name_gu && !draft.name_en) {
        activeTab = 'basic';
        renderModal();
        global.SS_UI.showToast('શિક્ષકનું નામ દાખલ કરો.', 'error');
        return null;
      }

      const curState = global.SS_STORE.getState();
      const existingTr = draft.staff_id
        ? (curState.staff || []).find(function (x) { return x.id === draft.staff_id; })
        : null;
      const staffId = existingTr ? existingTr.id : global.SS_STORE.genUuid();
      draft.staff_id = staffId;
      draft.is_new_staff = false;

      const jt = JOIN_TYPES.find(function (x) { return x.key === draft.join_type; }) || JOIN_TYPES[0];
      const secCode = draft.section_gu.indexOf('ઉચ્ચતર') !== -1 ? '11-12' : '9-10';
      const retDt = (existingTr && existingTr.retirement_date) || (draft.dob ? calcRetirement58(draft.dob) : '');

      // 1. Upsert into Staff Directory (zero double data entry!)
      global.SS_STORE.upsertRow('staff', Object.assign({}, existingTr || {}, {
        id: staffId,
        name_gu: draft.name_gu || draft.name_en,
        name_en: draft.name_en || draft.name_gu,
        designation_gu: draft.designation_gu || 'શિક્ષણ સહાયક',
        designation_en: draft.designation_en || 'Shikshan Sahayak',
        mobile: draft.mobile,
        email: draft.email,
        address: draft.address,
        dob: draft.dob || (existingTr ? existingTr.dob : null),
        gender: draft.gender || (existingTr ? existingTr.gender : ''),
        appointment_nature: (existingTr && existingTr.appointment_nature) || jt.nature,
        school_section: secCode,
        main_subject: draft.subject_gu || (existingTr ? existingTr.main_subject : ''),
        subject_specialty: draft.subject_gu || (existingTr ? existingTr.subject_specialty : ''),
        first_joining_date: (existingTr && existingTr.first_joining_date) || (jt.isTransfer ? null : (draft.joining_date || null)),
        current_joining_date: draft.joining_date || null,
        joining_date: draft.joining_date || null,
        retirement_date: retDt || null,
        duty_status: (existingTr && existingTr.duty_status) || 'IN_SCHOOL',
        weekly_period_limit: (existingTr && existingTr.weekly_period_limit) || 36,
        cl_quota: (existingTr && existingTr.cl_quota != null) ? existingTr.cl_quota : 12,
        is_active: true,
        sort_order: existingTr ? (existingTr.sort_order || 0) : (curState.staff || []).length
      }));

      // 2. Save reusable school header meta + per-teacher joining record (zero SQL!)
      const freshState = global.SS_STORE.getState();
      const jStore = getJoiningStore(freshState);
      jStore.school_meta = {
        school_type: draft.school_type || 'GOVT',
        trust_name: draft.trust_name || '',
        village: draft.village || '',
        taluka: draft.taluka || '',
        district: draft.district || '',
        phone: draft.school_phone || '',
        email: draft.school_email || ''
      };
      jStore.records[staffId] = {
        staff_id: staffId,
        salutation: draft.salutation,
        name_gu: draft.name_gu,
        name_en: draft.name_en,
        designation_gu: draft.designation_gu,
        designation_en: draft.designation_en,
        section_gu: draft.section_gu,
        subject_gu: draft.subject_gu,
        medium_gu: draft.medium_gu,
        dob: draft.dob,
        gender: draft.gender,
        mobile: draft.mobile,
        email: draft.email,
        address: draft.address,
        id_mark: draft.id_mark,
        join_type: draft.join_type,
        order_office: draft.order_office,
        order_no: draft.order_no,
        order_date: draft.order_date,
        joining_date: draft.joining_date,
        joining_session: draft.joining_session,
        joining_time: draft.joining_time,
        prev_school: draft.prev_school,
        relieving_date: draft.relieving_date,
        relieving_session: draft.relieving_session,
        lpc_note: draft.lpc_note,
        inward_no: draft.inward_no,
        inward_date: draft.inward_date,
        p2_outward_no: draft.p2_outward_no,
        p2_date: draft.p2_date,
        p3_outward_no: draft.p3_outward_no,
        p3_date: draft.p3_date,
        p4_outward_no: draft.p4_outward_no,
        p4_date: draft.p4_date,
        checklist: draft.checklist,
        verify_letters: draft.verify_letters,
        updated_at: new Date().toISOString()
      };
      saveJoiningStore(freshState, jStore);

      if (!silent) {
        global.SS_UI.showToast('શિક્ષકની હાજર વિગત અને સ્ટાફ પ્રોફાઈલ સેવ થઈ!', 'success');
      }
      if (typeof onSaved === 'function') onSaved();
      return staffId;
    }

    function renderModal() {
      const curState = global.SS_STORE.getState();
      const allStaff = curState.staff || [];
      const jt = JOIN_TYPES.find(function (x) { return x.key === draft.join_type; }) || JOIN_TYPES[0];
      const agePreview = calcAgeYears(draft.dob, draft.joining_date);

      const tabBar =
        '<div class="auth-mode-tabs" style="grid-template-columns:repeat(4,1fr);">' +
          '<button type="button" class="auth-mode-btn ' + (activeTab === 'basic' ? 'active' : '') + '" data-sj-tab="basic" style="min-height:38px;font-size:12px;">👤 ૧. શિક્ષક & શાળા</button>' +
          '<button type="button" class="auth-mode-btn ' + (activeTab === 'order' ? 'active' : '') + '" data-sj-tab="order" style="min-height:38px;font-size:12px;">📜 ૨. હુકમ & તારીખ</button>' +
          '<button type="button" class="auth-mode-btn ' + (activeTab === 'docs' ? 'active' : '') + '" data-sj-tab="docs" style="min-height:38px;font-size:12px;">☑️ ૩. દસ્તાવેજ (20)</button>' +
          '<button type="button" class="auth-mode-btn ' + (activeTab === 'letters' ? 'active' : '') + '" data-sj-tab="letters" style="min-height:38px;font-size:12px;">📄 ૪. ખરાઈ & PDF</button>' +
        '</div>';

      let bodyHtml = '';

      if (activeTab === 'basic') {
        const staffPicker =
          '<div class="sub-box" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#F0FDFA;border:1px solid #CCFBF1;">' +
            '<div style="font-size:12.5px;font-weight:700;color:var(--navy-800);">📋 શિક્ષક પસંદગી:</div>' +
            '<select id="sj-pick-staff" class="select-control" style="height:36px;flex:1;min-width:210px;font-size:12.5px;">' +
              '<option value="__NEW__"' + (!draft.staff_id ? ' selected' : '') + '>➕ નવા હાજર થનાર શિક્ષક ઉમેરો (સ્ટાફ રજિસ્ટરમાં ઓટો ઉમેરાશે)</option>' +
              allStaff.map(function (t) {
                const hasPack = hasJoiningRecord(curState, t.id);
                return '<option value="' + esc(t.id) + '"' + (draft.staff_id === t.id ? ' selected' : '') + '>' +
                  (hasPack ? '📄 ' : '👤 ') + esc(t.name_gu || t.name_en) + ' (' + esc(t.designation_gu || t.designation_en || '') + ')' +
                '</option>';
              }).join('') +
            '</select>' +
          '</div>';

        const desigDatalist = DESIG_OPTS.map(function (d) { return '<option value="' + esc(d.gu) + '"></option>'; }).join('');

        bodyHtml =
          '<div class="stack-md">' +
            staffPicker +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">સંબોધન</label>' +
                '<select id="sj-sal" class="select-control">' +
                  SALUTATIONS.map(function (s) { return '<option value="' + s + '"' + (draft.salutation === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">શિક્ષકનું પૂરું નામ (ગુજરાતી)*</label><input type="text" id="sj-name-gu" class="input-control" value="' + esc(draft.name_gu) + '" placeholder="દા.ત., રમેશભાઈ મગનભાઈ પટેલ" /></div>' +
              '<div class="field-group"><label class="field-label">નામ (English — વૈકલ્પિક)</label><input type="text" id="sj-name-en" class="input-control" value="' + esc(draft.name_en) + '" placeholder="Rameshbhai M. Patel" /></div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">હોદ્દો*</label>' +
                '<input type="text" id="sj-desig-gu" list="sj-desig-dl" class="input-control" value="' + esc(draft.designation_gu) + '" placeholder="શિક્ષણ સહાયક / મદદનીશ શિક્ષક" />' +
                '<datalist id="sj-desig-dl">' + desigDatalist + '</datalist></div>' +
              '<div class="field-group"><label class="field-label">વિભાગ</label>' +
                '<select id="sj-sec-gu" class="select-control">' +
                  '<option value="માધ્યમિક"' + (draft.section_gu === 'માધ્યમિક' ? ' selected' : '') + '>માધ્યમિક (ધો. 9–10)</option>' +
                  '<option value="ઉચ્ચતર માધ્યમિક"' + (draft.section_gu === 'ઉચ્ચતર માધ્યમિક' ? ' selected' : '') + '>ઉચ્ચતર માધ્યમિક (ધો. 11–12)</option>' +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">માધ્યમ</label><input type="text" id="sj-med-gu" class="input-control" value="' + esc(draft.medium_gu) + '" placeholder="ગુજરાતી માધ્યમ" /></div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">વિષય*</label><input type="text" id="sj-sub-gu" class="input-control" value="' + esc(draft.subject_gu) + '" placeholder="દા.ત., અંગ્રેજી / ગણિત-વિજ્ઞાન" /></div>' +
              '<div class="field-group"><label class="field-label">જન્મ તારીખ (DOB)' + (agePreview ? (' • ઉંમર: ' + agePreview + ' વર્ષ') : '') + '</label><input type="date" id="sj-dob" class="input-control" value="' + esc(draft.dob) + '" /></div>' +
              '<div class="field-group"><label class="field-label">જાતિ (Gender)</label>' +
                '<select id="sj-gender" class="select-control">' +
                  '<option value="">—</option>' +
                  '<option value="Male"' + (draft.gender === 'Male' ? ' selected' : '') + '>પુરુષ</option>' +
                  '<option value="Female"' + (draft.gender === 'Female' ? ' selected' : '') + '>સ્ત્રી</option>' +
                '</select></div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">મોબાઇલ નંબર</label><input type="tel" id="sj-mobile" maxlength="10" inputmode="numeric" class="input-control fin-num" value="' + esc(draft.mobile) + '" /></div>' +
              '<div class="field-group"><label class="field-label">ઈમેલ આઈડી</label><input type="email" id="sj-email" class="input-control" value="' + esc(draft.email) + '" /></div>' +
              '<div class="field-group"><label class="field-label">ઓળખનું નિશાન (પત્રક-4 માટે)</label><input type="text" id="sj-idmark" class="input-control" value="' + esc(draft.id_mark) + '" placeholder="દા.ત., જમણા ગાલ પર તલ" /></div>' +
            '</div>' +
            '<div class="field-group"><label class="field-label">રહેઠાણનું પૂરું સરનામું</label><input type="text" id="sj-addr" class="input-control" value="' + esc(draft.address) + '" placeholder="ગામ/શહેર, તાલુકો, જિલ્લો, પિનકોડ" /></div>' +

            '<div class="sub-box stack-sm" style="background:#F8FAFC;">' +
              '<div class="sub-box-title" style="margin:0;">🏫 શાળાના પત્ર હેડરની વિગતો (એકવાર ભરો — ભવિષ્યમાં ઓટો વપરાશે)</div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label">શાળાનો પ્રકાર</label>' +
                  '<select id="sj-stype" class="select-control">' +
                    '<option value="GOVT"' + (draft.school_type === 'GOVT' ? ' selected' : '') + '>સરકારી શાળા</option>' +
                    '<option value="GRANTED"' + (draft.school_type === 'GRANTED' ? ' selected' : '') + '>ગ્રાન્ટેડ શાળા</option>' +
                  '</select></div>' +
                '<div class="field-group"><label class="field-label">ગામ / શહેર</label><input type="text" id="sj-vil" class="input-control" value="' + esc(draft.village) + '" placeholder="દા.ત., હીરાપુરા (જલોયા)" /></div>' +
                '<div class="field-group"><label class="field-label">તાલુકો</label><input type="text" id="sj-tal" class="input-control" value="' + esc(draft.taluka) + '" placeholder="દા.ત., સુઈગામ" /></div>' +
              '</div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label">જિલ્લો</label><input type="text" id="sj-dist" class="input-control" value="' + esc(draft.district) + '" placeholder="દા.ત., વાવ-થરાદ / બનાસકાંઠા" /></div>' +
                '<div class="field-group"><label class="field-label">શાળાનો ફોન નં.</label><input type="text" id="sj-sphone" class="input-control fin-num" value="' + esc(draft.school_phone) + '" /></div>' +
                '<div class="field-group"><label class="field-label">શાળાનો ઈમેલ</label><input type="email" id="sj-semail" class="input-control" value="' + esc(draft.school_email) + '" /></div>' +
              '</div>' +
              (draft.school_type === 'GRANTED'
                ? '<div class="field-group"><label class="field-label">ટ્રસ્ટ / મંડળનું નામ (ગ્રાન્ટેડ શાળા — પત્રક-2 નકલ રવાના માટે)</label><input type="text" id="sj-trust" class="input-control" value="' + esc(draft.trust_name) + '" placeholder="દા.ત., શ્રી _____ કેળવણી મંડળ" /></div>'
                : '<input type="hidden" id="sj-trust" value="' + esc(draft.trust_name) + '" />') +
            '</div>' +
          '</div>';
      } else if (activeTab === 'order') {
        bodyHtml =
          '<div class="stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">નિમણૂક / હાજરીનો પ્રકાર*</label>' +
                '<select id="sj-jtype" class="select-control">' +
                  JOIN_TYPES.map(function (t) {
                    return '<option value="' + t.key + '"' + (draft.join_type === t.key ? ' selected' : '') + '>' + esc(t.label) + '</option>';
                  }).join('') +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">હુકમ કરનાર કચેરીનું નામ</label><input type="text" id="sj-ooffice" class="input-control" value="' + esc(draft.order_office) + '" placeholder="દા.ત., જિલ્લા શિક્ષણાધિકારીશ્રીની કચેરી" /></div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">નિમણૂક / બદલી હુકમ ક્રમાંક*</label><input type="text" id="sj-ono" class="input-control" value="' + esc(draft.order_no) + '" placeholder="દા.ત., જિશિઅ/માધ્ય/નિમણૂક/2026/..." /></div>' +
              '<div class="field-group"><label class="field-label">હુકમ તારીખ*</label><input type="date" id="sj-odate" class="input-control" value="' + esc(draft.order_date) + '" /></div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">શાળામાં હાજર તારીખ*</label><input type="date" id="sj-jdate" class="input-control" value="' + esc(draft.joining_date) + '" /></div>' +
              '<div class="field-group"><label class="field-label">હાજર સત્ર (FN / AN)</label>' +
                '<select id="sj-jsess" class="select-control">' +
                  '<option value="FN"' + (draft.joining_session === 'FN' ? ' selected' : '') + '>પૂર્વમધ્યાહ્ન (FN)</option>' +
                  '<option value="AN"' + (draft.joining_session === 'AN' ? ' selected' : '') + '>ઉત્તરમધ્યાહ્ન (AN)</option>' +
                '</select></div>' +
              '<div class="field-group"><label class="field-label">હાજર સમય (કલાક)</label><input type="text" id="sj-jtime" class="input-control text-center" value="' + esc(draft.joining_time) + '" placeholder="10:30" /></div>' +
            '</div>' +

            (jt.isTransfer
              ? ('<div class="sub-box stack-sm" style="background:#FFFBEB;border:1px solid #FDE68A;">' +
                  '<div class="sub-box-title" style="margin:0;color:#92400E;">🔄 મૂળ શાળાની વિગત (બદલી / બઢતીના કિસ્સામાં)</div>' +
                  '<div class="field-group"><label class="field-label">મૂળ શાળાનું પૂરું નામ અને સરનામું</label><input type="text" id="sj-psch" class="input-control" value="' + esc(draft.prev_school) + '" placeholder="દા.ત., સરકારી માધ્યમિક શાળા, ______" /></div>' +
                  '<div class="form-grid-3">' +
                    '<div class="field-group"><label class="field-label">છૂટા થયા તારીખ</label><input type="date" id="sj-rdate" class="input-control" value="' + esc(draft.relieving_date) + '" /></div>' +
                    '<div class="field-group"><label class="field-label">છૂટા સમય (FN/AN)</label>' +
                      '<select id="sj-rsess" class="select-control">' +
                        '<option value="FN"' + (draft.relieving_session === 'FN' ? ' selected' : '') + '>પૂર્વમધ્યાહ્ન (FN)</option>' +
                        '<option value="AN"' + (draft.relieving_session === 'AN' ? ' selected' : '') + '>ઉત્તરમધ્યાહ્ન (AN)</option>' +
                      '</select></div>' +
                    '<div class="field-group"><label class="field-label">LPC વિગત / નં. (વૈકલ્પિક)</label><input type="text" id="sj-lpc" class="input-control" value="' + esc(draft.lpc_note) + '" /></div>' +
                  '</div>' +
                '</div>')
              : '<input type="hidden" id="sj-psch" value="' + esc(draft.prev_school) + '" /><input type="hidden" id="sj-rdate" value="' + esc(draft.relieving_date) + '" /><input type="hidden" id="sj-rsess" value="' + esc(draft.relieving_session) + '" /><input type="hidden" id="sj-lpc" value="' + esc(draft.lpc_note) + '" />') +

            '<div class="sub-box stack-sm">' +
              '<div class="sub-box-title" style="margin:0;">🗂️ આવક / જાવક રજિસ્ટર નંબર (ખાલી રાખશો તો PDF માં હાથે લખવા માટે ખાલી લીટી પ્રિન્ટ થશે)</div>' +
              '<div class="form-grid-2">' +
                '<div class="field-group"><label class="field-label">પત્રક-1: શાળા આવક નં.</label><input type="text" id="sj-inno" class="input-control" value="' + esc(draft.inward_no) + '" placeholder="વૈકલ્પિક" /></div>' +
                '<div class="field-group"><label class="field-label">પત્રક-1: આવક તારીખ</label><input type="date" id="sj-indate" class="input-control" value="' + esc(draft.inward_date) + '" /></div>' +
                '<div class="field-group"><label class="field-label">પત્રક-2 (હાજર અહેવાલ): જાવક નં.</label><div style="display:flex;gap:4px;"><input type="text" id="sj-p2no" class="input-control fin-num" value="' + esc(draft.p2_outward_no) + '" placeholder="2026-27/01" /><button type="button" class="btn btn-soft btn-sm" data-sj-auto-out="sj-p2no" title="ઓટો જાવક નં.">⚡</button></div></div>' +
                '<div class="field-group"><label class="field-label">પત્રક-2: તારીખ</label><input type="date" id="sj-p2dt" class="input-control" value="' + esc(draft.p2_date) + '" /></div>' +
                '<div class="field-group"><label class="field-label">પત્રક-3 (DEO પગાર ફાઈલ): જાવક નં.</label><div style="display:flex;gap:4px;"><input type="text" id="sj-p3no" class="input-control fin-num" value="' + esc(draft.p3_outward_no) + '" placeholder="2026-27/02" /><button type="button" class="btn btn-soft btn-sm" data-sj-auto-out="sj-p3no" title="ઓટો જાવક નં.">⚡</button></div></div>' +
                '<div class="field-group"><label class="field-label">પત્રક-3: તારીખ</label><input type="date" id="sj-p3dt" class="input-control" value="' + esc(draft.p3_date) + '" /></div>' +
                '<div class="field-group"><label class="field-label">પત્રક-4 (સિવિલ સર્જન પત્ર): જાવક નં.</label><div style="display:flex;gap:4px;"><input type="text" id="sj-p4no" class="input-control fin-num" value="' + esc(draft.p4_outward_no) + '" placeholder="2026-27/03" /><button type="button" class="btn btn-soft btn-sm" data-sj-auto-out="sj-p4no" title="ઓટો જાવક નં.">⚡</button></div></div>' +
                '<div class="field-group"><label class="field-label">પત્રક-4: તારીખ</label><input type="date" id="sj-p4dt" class="input-control" value="' + esc(draft.p4_date) + '" /></div>' +
              '</div>' +
            '</div>' +
          '</div>';
      } else if (activeTab === 'docs') {
        const docRows = DOC_ITEMS_20.map(function (item) {
          const r = draft.checklist[String(item.id)] || { orig: 'લાગુ નથી', copy: 'લાગુ નથી', note: '' };
          return '<tr data-sj-doc-id="' + item.id + '">' +
            '<td class="text-center" style="font-weight:700;font-size:12px;">' + item.id + '</td>' +
            '<td style="font-size:12px;font-weight:600;">' + esc(item.label) + '</td>' +
            '<td><select class="select-control sj-doc-orig" style="height:32px;font-size:11.5px;min-width:86px;">' +
              ['હા', 'બાકી', 'લાગુ નથી'].map(function (v) { return '<option value="' + v + '"' + (r.orig === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
            '</select></td>' +
            '<td><select class="select-control sj-doc-copy" style="height:32px;font-size:11.5px;min-width:86px;">' +
              ['હા', 'બાકી', 'લાગુ નથી'].map(function (v) { return '<option value="' + v + '"' + (r.copy === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
            '</select></td>' +
            '<td><input type="text" class="input-control sj-doc-note" style="height:32px;font-size:11.5px;min-width:90px;" value="' + esc(r.note || '') + '" placeholder="નોંધ" /></td>' +
          '</tr>';
        }).join('');

        bodyHtml =
          '<div class="stack-sm">' +
            '<div class="btn-row" style="justify-content:space-between;">' +
              '<div class="btn-row">' +
                '<button type="button" id="btn-sj-doc-new" class="chip-preset">✨ નવી નિમણૂક ડિફોલ્ટ</button>' +
                '<button type="button" id="btn-sj-doc-tr" class="chip-preset">🔄 બદલી ડિફોલ્ટ</button>' +
                '<button type="button" id="btn-sj-doc-all-yes" class="chip-preset">✅ બધા હા કરો</button>' +
              '</div>' +
              '<span class="field-hint">પત્રક-3 અને પત્રક-5 બંનેમાં આપમેળે વપરાશે</span>' +
            '</div>' +
            '<div class="table-wrap" style="max-height:48vh;overflow:auto;"><table class="data-table"><thead><tr>' +
              '<th class="text-center" style="width:36px;">ક્રમ</th>' +
              '<th>દસ્તાવેજ / પ્રમાણપત્રની વિગત (20 મુદ્દા)</th>' +
              '<th>મૂળ ચકાસ્યા</th>' +
              '<th>નકલ લીધી</th>' +
              '<th>નોંધ</th>' +
            '</tr></thead><tbody>' + docRows + '</tbody></table></div>' +
          '</div>';
      } else {
        // Tab 4: Patrak 7 Open-Field Verification Letters + All 7 PDFs Print Hub
        const savedLettersHtml = draft.verify_letters.length
          ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
              '<th>કચેરી / સંસ્થાનું નામ</th><th>ચકાસણી દસ્તાવેજ</th><th class="text-right">ક્રિયા</th>' +
            '</tr></thead><tbody>' +
            draft.verify_letters.map(function (vl) {
              return '<tr>' +
                '<td style="font-size:12px;"><strong>' + esc(vl.to_office || '—') + '</strong><div class="field-hint">' + esc(vl.to_officer || '') + '</div></td>' +
                '<td style="font-size:12px;">' + esc(vl.doc_name || '—') + (vl.seat_cert_no ? ('<div class="field-hint">ક્રમાંક: ' + esc(vl.seat_cert_no) + (vl.pass_year ? (' (' + esc(vl.pass_year) + ')') : '') + '</div>') : '') + '</td>' +
                '<td class="text-right" style="white-space:nowrap;">' +
                  '<button type="button" class="btn btn-teal btn-sm" data-sj-print-v="' + esc(vl.id) + '" title="પત્રક-7 PDF">📄 PDF</button> ' +
                  '<button type="button" class="btn btn-outline btn-sm" data-sj-edit-v="' + esc(vl.id) + '">✏️</button> ' +
                  '<button type="button" class="btn btn-danger-soft btn-sm" data-sj-del-v="' + esc(vl.id) + '">🗑️</button>' +
                '</td>' +
              '</tr>';
            }).join('') +
            '</tbody></table></div>'
          : '<div class="field-hint">હજુ કોઈ અલગ ખરાઈ લેટર ઉમેરેલ નથી. ઉપર સંસ્થા/કચેરીનું નામ લખી "➕ લેટર ઉમેરો" અથવા સીધો "📄 પત્રક-7 PDF" ક્લિક કરો.</div>';

        bodyHtml =
          '<div class="stack-md">' +
            // Print Pack Card (Patraks 1 to 6 + Complete Pack)
            '<div class="sub-box stack-sm" style="background:#F0FDFA;border:1.5px solid #99F6E4;">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
                '<strong style="font-size:13px;color:var(--navy-800);">🖨️ ગુજરાતી A4 પત્રકો ડાઉનલોડ કરો (સેવ અને પ્રિન્ટ)</strong>' +
                '<button type="button" id="btn-sj-pdf-all" class="btn btn-primary btn-sm">📦 સંપૂર્ણ હાજર ફાઈલ PDF (તમામ પત્રકો)</button>' +
              '</div>' +
              '<div class="btn-row" style="gap:6px;">' +
                '<button type="button" class="btn btn-outline btn-sm" data-sj-pdf="1">📄 પત્રક-1: હાજર અરજી</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-sj-pdf="2">📄 પત્રક-2: હાજર અહેવાલ (DEO)</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-sj-pdf="3">📄 પત્રક-3: DEO જાણ / પગાર</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-sj-pdf="4">📄 પત્રક-4: ફિટનેસ પત્ર (Civil)</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-sj-pdf="5">📄 પત્રક-5: દસ્તાવેજ ચકાસણી</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-sj-pdf="6">📄 પત્રક-6: બાંહેધરીપત્ર</button>' +
              '</div>' +
            '</div>' +

            // Patrak 7 Open Manual Verification Letter Builder
            '<div class="sub-box stack-sm">' +
              '<div class="sub-box-title" style="margin:0;">✉️ પત્રક-7: દસ્તાવેજ ચકાસણી / ખરાઈ લેટર (સંસ્થા / કચેરીનું નામ મેન્યુઅલ લખો)</div>' +
              '<div class="btn-row">' +
                VERIFY_PRESETS.map(function (p, idx) {
                  return '<button type="button" class="chip-preset sj-v-preset" data-idx="' + idx + '">' + esc(p.label) + '</button>';
                }).join('') +
              '</div>' +
              '<div class="form-grid-2">' +
                '<div class="field-group"><label class="field-label">પ્રતિ (અધિકારીનો હોદ્દો — મેન્યુઅલ)</label><input type="text" id="sj-v-off" class="input-control" value="' + esc(draft.v_to_officer) + '" placeholder="દા.ત., માનનીય કુલસચિવશ્રી / મામલતદારશ્રી," /></div>' +
                '<div class="field-group"><label class="field-label">સંસ્થા / કચેરીનું પૂરું નામ અને સરનામું (મેન્યુઅલ)*</label><input type="text" id="sj-v-inst" class="input-control" value="' + esc(draft.v_to_office) + '" placeholder="દા.ત., હેમચંદ્રાચાર્ય ઉત્તર ગુજરાત યુનિવર્સિટી, પાટણ" /></div>' +
              '</div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label">ચકાસણી દસ્તાવેજનું નામ*</label><input type="text" id="sj-v-doc" class="input-control" value="' + esc(draft.v_doc_name) + '" placeholder="દા.ત., B.A. / B.Ed. / TAT / જાતિ પ્રમાણપત્ર" /></div>' +
                '<div class="field-group"><label class="field-label">સીટ નં. / પ્રમાણપત્ર નં.</label><input type="text" id="sj-v-seat" class="input-control" value="' + esc(draft.v_seat_cert_no) + '" placeholder="દા.ત., Seat No. / Cert No." /></div>' +
                '<div class="field-group"><label class="field-label">પાસ વર્ષ / માસ</label><input type="text" id="sj-v-yr" class="input-control" value="' + esc(draft.v_pass_year) + '" placeholder="દા.ત., માર્ચ-2022" /></div>' +
              '</div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label">પત્રક-7: જાવક નં.</label><div style="display:flex;gap:4px;"><input type="text" id="sj-v-out" class="input-control fin-num" value="' + esc(draft.v_outward_no) + '" placeholder="2026-27/04" /><button type="button" class="btn btn-soft btn-sm" data-sj-auto-out="sj-v-out" title="ઓટો જાવક નં.">⚡</button></div></div>' +
                '<div class="field-group"><label class="field-label">પત્ર તારીખ</label><input type="date" id="sj-v-dt" class="input-control" value="' + esc(draft.v_date) + '" /></div>' +
                '<div class="field-group"><label class="field-label">વધારાની નોંધ / બિડાણ</label><input type="text" id="sj-v-note" class="input-control" value="' + esc(draft.v_extra_note) + '" placeholder="વૈકલ્પિક" /></div>' +
              '</div>' +
              '<div class="btn-row">' +
                '<button type="button" id="btn-sj-v-save" class="btn btn-teal btn-sm">➕ ' + (draft.v_edit_id ? 'લેટર અપડેટ કરો' : 'આ ખરાઈ લેટર યાદીમાં ઉમેરો') + '</button>' +
                '<button type="button" id="btn-sj-v-print-cur" class="btn btn-soft btn-sm">📄 હાલનો પત્રક-7 PDF</button>' +
              '</div>' +
              savedLettersHtml +
            '</div>' +
          '</div>';
      }

      const footHtml =
        '<button type="button" id="btn-sj-close" class="btn btn-outline btn-sm">બંધ કરો</button>' +
        '<button type="button" id="btn-sj-save-only" class="btn btn-teal btn-sm">💾 હાજર વિગત & સ્ટાફ સેવ કરો</button>';

      global.SS_UI.openModal('📋 શિક્ષકને હાજર કરો — હાજર પત્રકો (પત્રક 1 થી 7)', '<div class="stack-md">' + tabBar + bodyHtml + '</div>', footHtml);

      // Modal close & width restoration
      const closeBtn = document.getElementById('btn-sj-close');
      if (closeBtn) closeBtn.addEventListener('click', function () { restoreModalWidth(); global.SS_UI.closeModal(); });
      document.querySelectorAll('#app-modal [data-close-modal]').forEach(function (el) {
        el.addEventListener('click', restoreModalWidth, { once: true });
      });
      const appModalEl = document.getElementById('app-modal');
      if (appModalEl && !appModalEl._sjBackdropBound) {
        appModalEl._sjBackdropBound = true;
        appModalEl.addEventListener('click', function (ev) {
          if (ev.target === appModalEl) restoreModalWidth();
        });
      }

      // Tab switcher
      document.querySelectorAll('[data-sj-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          syncDraftFromDom();
          activeTab = btn.getAttribute('data-sj-tab');
          renderModal();
        });
      });

      // Tab 1 hooks
      const pickSel = document.getElementById('sj-pick-staff');
      if (pickSel) {
        pickSel.addEventListener('change', function () {
          const val = pickSel.value;
          draft = createDraftFromStaff(global.SS_STORE.getState(), val === '__NEW__' ? '' : val);
          renderModal();
        });
      }
      const stypeSel = document.getElementById('sj-stype');
      if (stypeSel) {
        stypeSel.addEventListener('change', function () {
          syncDraftFromDom();
          renderModal();
        });
      }
      const dobEl = document.getElementById('sj-dob');
      if (dobEl) {
        dobEl.addEventListener('change', function () {
          syncDraftFromDom();
          renderModal();
        });
      }

      // Auto Outward Number (YYYY-YY/01) buttons for Patrak 2, 3, 4 & 7
      document.querySelectorAll('[data-sj-auto-out]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const targetId = btn.getAttribute('data-sj-auto-out');
          const inp = document.getElementById(targetId);
          if (!inp) return;
          syncDraftFromDom();
          // Also inspect unsaved sibling inputs so clicking ⚡ on P2, P3, P4 sequentially increments cleanly
          const curSt = global.SS_STORE.getState();
          const ay = (curSt && curSt.school && curSt.school.academic_year) || '2026-27';
          const baseNext = getAutoOutwardNo(curSt);
          let maxN = Math.max(0, (parseInt(String(baseNext).split('/').pop(), 10) || 1) - 1);
          [draft.p2_outward_no, draft.p3_outward_no, draft.p4_outward_no, draft.v_outward_no].forEach(function (v) {
            const s = String(v || '').trim();
            if (s.indexOf(ay + '/') === 0) {
              const num = parseInt(s.slice((ay + '/').length), 10);
              if (Number.isFinite(num) && num > maxN) maxN = num;
            }
          });
          (draft.verify_letters || []).forEach(function (vl) {
            const s = String((vl && vl.outward_no) || '').trim();
            if (s.indexOf(ay + '/') === 0) {
              const num = parseInt(s.slice((ay + '/').length), 10);
              if (Number.isFinite(num) && num > maxN) maxN = num;
            }
          });
          const nextRef = ay + '/' + String(maxN + 1).padStart(2, '0');
          inp.value = nextRef;
          syncDraftFromDom();
        });
      });

      // Tab 2 hooks
      const jtypeSel = document.getElementById('sj-jtype');
      if (jtypeSel) {
        jtypeSel.addEventListener('change', function () {
          syncDraftFromDom();
          renderModal();
        });
      }

      // Tab 3 hooks
      const bNew = document.getElementById('btn-sj-doc-new');
      if (bNew) bNew.addEventListener('click', function () { draft.checklist = buildDefaultChecklist('NEW_FIXED'); renderModal(); });
      const bTr = document.getElementById('btn-sj-doc-tr');
      if (bTr) bTr.addEventListener('click', function () { draft.checklist = buildDefaultChecklist('TRANSFER'); renderModal(); });
      const bAllYes = document.getElementById('btn-sj-doc-all-yes');
      if (bAllYes) {
        bAllYes.addEventListener('click', function () {
          DOC_ITEMS_20.forEach(function (it) {
            draft.checklist[String(it.id)] = { orig: 'હા', copy: 'હા', note: (draft.checklist[String(it.id)] && draft.checklist[String(it.id)].note) || '' };
          });
          renderModal();
        });
      }

      // Tab 4 hooks
      document.querySelectorAll('.sj-v-preset').forEach(function (b) {
        b.addEventListener('click', function () {
          syncDraftFromDom();
          const p = VERIFY_PRESETS[Number(b.getAttribute('data-idx'))];
          if (!p) return;
          draft.v_to_officer = p.to_officer;
          draft.v_to_office = p.to_office;
          draft.v_doc_name = p.doc_name;
          renderModal();
        });
      });

      const btnVSave = document.getElementById('btn-sj-v-save');
      if (btnVSave) {
        btnVSave.addEventListener('click', function () {
          syncDraftFromDom();
          if (!draft.v_to_office) { global.SS_UI.showToast('સંસ્થા / કચેરીનું નામ દાખલ કરો.', 'error'); return; }
          if (!draft.v_doc_name) { global.SS_UI.showToast('ચકાસણી દસ્તાવેજનું નામ દાખલ કરો.', 'error'); return; }
          const item = {
            id: draft.v_edit_id || global.SS_STORE.genUuid(),
            outward_no: draft.v_outward_no,
            letter_date: draft.v_date || todayIso(),
            to_officer: draft.v_to_officer || 'માનનીય અધિકારીશ્રી,',
            to_office: draft.v_to_office,
            doc_name: draft.v_doc_name,
            seat_cert_no: draft.v_seat_cert_no,
            pass_year: draft.v_pass_year,
            extra_note: draft.v_extra_note
          };
          const idx = draft.verify_letters.findIndex(function (x) { return x.id === item.id; });
          if (idx >= 0) draft.verify_letters[idx] = item;
          else draft.verify_letters.push(item);
          draft.v_edit_id = '';
          draft.v_outward_no = '';
          draft.v_to_office = '';
          draft.v_doc_name = '';
          draft.v_seat_cert_no = '';
          draft.v_pass_year = '';
          draft.v_extra_note = '';
          if (draft.name_gu || draft.name_en) persistDraft(true);
          global.SS_UI.showToast('ખરાઈ લેટર યાદીમાં સેવ થયો!', 'success');
          renderModal();
        });
      }

      const btnVPrintCur = document.getElementById('btn-sj-v-print-cur');
      if (btnVPrintCur) {
        btnVPrintCur.addEventListener('click', function () {
          syncDraftFromDom();
          if (!draft.v_to_office && !draft.v_doc_name) {
            global.SS_UI.showToast('પહેલા સંસ્થા/કચેરી અને દસ્તાવેજની વિગત લખો.', 'error');
            return;
          }
          const sid = persistDraft(true);
          if (!sid) return;
          const tempLetter = {
            outward_no: draft.v_outward_no,
            letter_date: draft.v_date || todayIso(),
            to_officer: draft.v_to_officer || 'માનનીય અધિકારીશ્રી,',
            to_office: draft.v_to_office,
            doc_name: draft.v_doc_name,
            seat_cert_no: draft.v_seat_cert_no,
            pass_year: draft.v_pass_year,
            extra_note: draft.v_extra_note
          };
          exportSinglePatrakPdf(global.SS_STORE.getState(), draft, '7', tempLetter);
        });
      }

      document.querySelectorAll('[data-sj-edit-v]').forEach(function (b) {
        b.addEventListener('click', function () {
          const vl = draft.verify_letters.find(function (x) { return x.id === b.getAttribute('data-sj-edit-v'); });
          if (!vl) return;
          draft.v_edit_id = vl.id;
          draft.v_outward_no = vl.outward_no || '';
          draft.v_date = vl.letter_date || todayIso();
          draft.v_to_officer = vl.to_officer || '';
          draft.v_to_office = vl.to_office || '';
          draft.v_doc_name = vl.doc_name || '';
          draft.v_seat_cert_no = vl.seat_cert_no || '';
          draft.v_pass_year = vl.pass_year || '';
          draft.v_extra_note = vl.extra_note || '';
          renderModal();
        });
      });

      document.querySelectorAll('[data-sj-del-v]').forEach(function (b) {
        b.addEventListener('click', function () {
          const vid = b.getAttribute('data-sj-del-v');
          draft.verify_letters = draft.verify_letters.filter(function (x) { return x.id !== vid; });
          if (draft.name_gu || draft.name_en) persistDraft(true);
          renderModal();
        });
      });

      document.querySelectorAll('[data-sj-print-v]').forEach(function (b) {
        b.addEventListener('click', function () {
          const sid = persistDraft(true);
          if (!sid) return;
          const vl = draft.verify_letters.find(function (x) { return x.id === b.getAttribute('data-sj-print-v'); });
          if (vl) exportSinglePatrakPdf(global.SS_STORE.getState(), draft, '7', vl);
        });
      });

      document.querySelectorAll('[data-sj-pdf]').forEach(function (b) {
        b.addEventListener('click', function () {
          const sid = persistDraft(true);
          if (!sid) return;
          exportSinglePatrakPdf(global.SS_STORE.getState(), draft, b.getAttribute('data-sj-pdf'), null);
        });
      });

      const btnAllPdf = document.getElementById('btn-sj-pdf-all');
      if (btnAllPdf) {
        btnAllPdf.addEventListener('click', function () {
          const sid = persistDraft(true);
          if (!sid) return;
          exportCompleteJoiningPackPdf(global.SS_STORE.getState(), draft);
        });
      }

      document.getElementById('btn-sj-save-only').addEventListener('click', function () {
        const sid = persistDraft(false);
        if (!sid) return;
        renderModal();
      });
    }

    renderModal();
  }

  /* ========================================================================
     GUJARATI A4 PDF BUILDERS (પત્રક 1 થી 7 — ZERO APP CREDITS)
     ======================================================================== */
  let cachedSaraswatiUrl = './assets/saraswati.png';
  function buildLetterheadHtml(school, d, logoUrl, outwardNo, dateIso) {
    const sName = school.school_name_gu || school.school_name_en || 'શાળાનું નામ';
    const addrParts = [
      school.address_gu || school.address_en || d.village,
      d.taluka ? ('તા. ' + d.taluka) : '',
      d.district ? ('જિ. ' + d.district) : ''
    ].filter(Boolean);
    const addrLine = addrParts.join(', ');
    const contactParts = [
      'UDISE કોડ : ' + (school.udise_code || '___________'),
      d.school_phone ? ('ફોન નં. : ' + d.school_phone) : 'ફોન નં. : _____________',
      d.school_email ? ('ઈમેલ : ' + d.school_email) : ''
    ].filter(Boolean).join(' &nbsp;|&nbsp; ');
    const iconH = addrLine ? '56px' : '46px';
    const leftLogoSlot = logoUrl
      ? '<img src="' + logoUrl + '" style="height:' + iconH + ';width:' + iconH + ';object-fit:contain;flex-shrink:0;" />'
      : '<div style="width:' + iconH + ';flex-shrink:0;"></div>';
    const rightIconSlot = '<img src="' + cachedSaraswatiUrl + '" style="height:' + iconH + ';width:auto;max-width:' + iconH + ';object-fit:contain;flex-shrink:0;" />';

    return (
      '<div style="border-bottom:2px solid #1E3A5F;padding-bottom:7px;margin-bottom:10px;">' +
        '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:22px;padding:0 22px;">' +
          leftLogoSlot +
          '<div style="flex:1;text-align:center;padding:0 10px;">' +
            '<div style="font-size:15.5px;font-weight:700;color:#1E3A5F;line-height:1.18;">' + escHtml(sName) + '</div>' +
            (addrLine ? '<div style="font-size:10px;color:#334155;margin-top:2px;">સરનામું : ' + escHtml(addrLine) + '</div>' : '') +
            '<div style="font-size:9.3px;color:#475569;margin-top:2px;">' + escHtml(contactParts) + '</div>' +
          '</div>' +
          rightIconSlot +
        '</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:7px;padding-top:5px;border-top:1px dashed #CBD5E1;font-size:10.5px;color:#1E293B;">' +
          '<div>જાવક નં. : ' + blankLine(outwardNo, 115) + '</div>' +
          '<div>તારીખ : ' + blankLine(dateIso ? fmtGuDate(dateIso) : '', 105) + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function buildPatrakBanner(numText, titleText, subText) {
    return (
      '<div style="text-align:center;margin-bottom:10px;">' +
        '<div style="display:inline-flex;align-items:center;justify-content:center;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10.5px;font-weight:700;line-height:1.2;margin-bottom:4px;">' + escHtml(numText) + '</div>' +
        '<div style="font-size:14px;font-weight:700;color:#1E3A5F;line-height:1.3;">' + escHtml(titleText) + '</div>' +
        (subText ? '<div style="font-size:9.8px;color:#475569;margin-top:1px;">' + escHtml(subText) + '</div>' : '') +
      '</div>'
    );
  }

  function buildPrincipalSignBlock(school, signUrl) {
    const desig = school.principal_desig_gu || 'આચાર્યશ્રી';
    return (
      '<div style="text-align:center;min-width:190px;">' +
        '<div style="font-size:10.5px;color:#1E293B;margin-bottom:4px;">આપનો / આપની વિશ્વાસુ,</div>' +
        '<div style="height:34px;display:flex;align-items:center;justify-content:center;">' +
          (signUrl ? '<img src="' + signUrl + '" style="max-height:32px;max-width:120px;object-fit:contain;" />' : '') +
        '</div>' +
        '<div style="border-top:1px solid #334155;padding-top:3px;font-size:10px;font-weight:700;color:#1E3A5F;">' + escHtml(desig) + 'ની સહી અને શાળાનો ગોળ સિક્કો</div>' +
      '</div>'
    );
  }

  function schoolTypeGu(d) {
    return d.school_type === 'GRANTED' ? 'ગ્રાન્ટેડ' : 'સરકારી';
  }

  function sessionGu(s) {
    return s === 'AN' ? 'ઉત્તરમધ્યાહ્ન (AN)' : 'પૂર્વમધ્યાહ્ન (FN)';
  }

  function fullTeacherName(d) {
    const nm = d.name_gu || d.name_en || '';
    if (!nm) return '__________________________';
    if (/^(શ્રી|શ્રીમતી|કુ\.)/.test(nm)) return nm;
    return (d.salutation || 'શ્રી') + ' ' + nm;
  }

  function joinActionWord(d) {
    const jt = JOIN_TYPES.find(function (x) { return x.key === d.join_type; }) || JOIN_TYPES[0];
    return jt.isTransfer ? 'બદલી' : 'નિમણૂક';
  }

  /* ---------- પત્રક - 1 : ફરજ પર હાજર થવા અંગેની અરજી ---------- */
  function buildPatrak1Html(school, d, signUrl) {
    const sName = school.school_name_gu || school.school_name_en || '_______________________';
    const actWord = joinActionWord(d);
    const jt = JOIN_TYPES.find(function (x) { return x.key === d.join_type; }) || JOIN_TYPES[0];
    const subMed = [d.subject_gu, d.medium_gu].filter(Boolean).join(' / ') || '________________';

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:20px 24px;font-size:11px;line-height:1.52;color:#0F172A;">' +
      '<div>' +
        buildPatrakBanner('પત્રક - 1', 'ફરજ પર હાજર થવા અંગેની અરજી', '(' + schoolTypeGu(d) + ' ' + escHtml(d.section_gu || 'માધ્યમિક') + ' શાળા — ' + escHtml(jt.label) + ')') +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:10px;">' +
          '<div>' +
            '<div><strong>પ્રતિ,</strong></div>' +
            '<div>માનનીય આચાર્યશ્રી,</div>' +
            '<div><strong>' + escHtml(sName) + '</strong></div>' +
            '<div>ગામ / શહેર : ' + blankLine(d.village, 110) + ', તાલુકો : ' + blankLine(d.taluka, 90) + '</div>' +
            '<div>જિલ્લો : ' + blankLine(d.district, 110) + '</div>' +
          '</div>' +
          '<div style="text-align:right;">' +
            '<div>સ્થળ : ' + blankLine(d.village, 95) + '</div>' +
            '<div>તારીખ : ' + blankLine(d.joining_date ? fmtGuDate(d.joining_date) : '', 95) + '</div>' +
          '</div>' +
        '</div>' +

        '<div style="margin:8px 0;padding:7px 10px;background:#F8FAFC;border-left:3px solid #1E3A5F;border-radius:4px;">' +
          '<div><strong>વિષય :</strong> ' + blankLine(d.designation_gu, 120) + ' તરીકે ફરજ પર હાજર થવા બાબત.</div>' +
          '<div style="margin-top:3px;"><strong>સંદર્ભ :</strong> ' + blankLine(d.order_office, 160) + ' નો ' + actWord + ' હુકમ ક્રમાંક : ' + blankLine(d.order_no, 110) + ', તારીખ : ' + blankLine(d.order_date ? fmtGuDate(d.order_date) : '', 85) + '</div>' +
        '</div>' +

        '<div style="margin-top:8px;">માનનીય સાહેબશ્રી,</div>' +
        '<p style="margin:6px 0;text-align:justify;text-indent:28px;">' +
          'ઉપરોક્ત વિષય અને સંદર્ભ અન્વયે સવિનય જણાવવાનું કે, મને સંદર્ભદર્શિત હુકમ અન્વયે આપની શાળા ખાતે ' +
          '<strong>' + escHtml(subMed) + '</strong> ના <strong>' + escHtml(d.section_gu || 'માધ્યમિક') + '</strong> વિભાગમાં ' +
          '<strong>' + escHtml(d.designation_gu || 'શિક્ષણ સહાયક') + '</strong> તરીકે ' + actWord + ' આપવામાં આવેલ છે.' +
        '</p>' +
        '<p style="margin:6px 0;text-align:justify;text-indent:28px;">' +
          'જે અન્વયે હું આજે તારીખ ' + blankLine(d.joining_date ? fmtGuDate(d.joining_date) : '', 95) + ' ના રોજ ' +
          '<strong>' + escHtml(sessionGu(d.joining_session)) + '</strong> કલાકે ' + blankLine(d.joining_time, 45) + ' વાગ્યે આપની શાળા ખાતે મારી ફરજ પર સ્વેચ્છાએ અને ' + actWord + ' હુકમની તમામ શરતોને આધીન હાજર થાઉં છું.' +
        '</p>' +
        '<p style="margin:6px 0;text-align:justify;text-indent:28px;">' +
          'હું બાંહેધરી આપું છું કે હું મારી ફરજો નિષ્ઠાપૂર્વક, પ્રમાણિકપણે અને સમયસર બજાવીશ તથા ગુજરાત સરકારશ્રીના શિક્ષણ વિભાગ અને શાળાના સમય-સમયે લાગુ પડતા તમામ નિયમો અને આદેશોનું પાલન કરીશ. મારા તમામ મૂળ પ્રમાણપત્રો ચકાસણી અર્થે રજૂ કરેલ છે અને તેની સ્વપ્રમાણિત નકલો આ સાથે બિડાણમાં સામેલ છે. તો મારી આ હાજર થવાની અરજી સ્વીકારી મને ફરજ પર હાજર કરી આગળની યોગ્ય કાર્યવાહી કરવા સવિનય વિનંતી છે.' +
        '</p>' +

        '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:14px;margin-top:10px;">' +
          '<div style="flex:1;font-size:10px;line-height:1.48;">' +
            '<strong>બિડાણ :</strong>' +
            '<div>૧. નિમણૂક / બદલી હુકમની સ્વપ્રમાણિત નકલ</div>' +
            (jt.isTransfer ? '<div>૨. મૂળ શાળાનો છૂટા કર્યાનો હુકમ અને LPC</div>' : '') +
            '<div>' + (jt.isTransfer ? '૩' : '૨') + '. શૈક્ષણિક, તાલીમી, TAT, LC, જાતિ/EWS તથા અન્ય દસ્તાવેજોનો સ્વપ્રમાણિત સેટ</div>' +
            '<div>' + (jt.isTransfer ? '૪' : '૩') + '. ઓળખ પુરાવો (આધાર/PAN) અને બેંક પાસબુકની નકલ</div>' +
            '<div style="margin-top:6px;">મોબાઈલ નં. : ' + blankLine(d.mobile, 95) + '</div>' +
            '<div>ઈમેલ આઈડી : ' + blankLine(d.email, 120) + '</div>' +
            '<div>સરનામું : ' + blankLine(d.address, 150) + '</div>' +
          '</div>' +
          '<div style="min-width:190px;text-align:center;font-size:10.5px;">' +
            '<div>આપનો / આપની વિશ્વાસુ,</div>' +
            '<div style="height:38px;"></div>' +
            '<div style="border-top:1px solid #334155;padding-top:3px;"><strong>સહી</strong></div>' +
            '<div style="margin-top:3px;">પૂરું નામ : <strong>' + escHtml(fullTeacherName(d)) + '</strong></div>' +
            '<div>હોદ્દો : ' + escHtml(d.designation_gu || '—') + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // School office inward & endorsement box
      '<div style="margin-top:12px;border:1.2px solid #1E3A5F;border-radius:8px;padding:10px 12px;background:#F8FAFC;">' +
        '<div style="text-align:center;font-weight:700;font-size:10.8px;color:#1E3A5F;border-bottom:1px solid #CBD5E1;padding-bottom:4px;margin-bottom:7px;">શાળાની કચેરીના ઉપયોગ માટે</div>' +
        '<div style="display:flex;justify-content:space-between;font-size:10.3px;margin-bottom:6px;">' +
          '<div>આવક રજિસ્ટર નં. : ' + blankLine(d.inward_no, 100) + '</div>' +
          '<div>તારીખ : ' + blankLine(d.inward_date ? fmtGuDate(d.inward_date) : '', 95) + '</div>' +
        '</div>' +
        '<div style="font-size:10.3px;margin-bottom:8px;">' +
          '<strong>આચાર્યશ્રીની નોંધ :</strong> તારીખ ' + blankLine(d.joining_date ? fmtGuDate(d.joining_date) : '', 90) + ' ના રોજ <strong>' + escHtml(sessionGu(d.joining_session)) + '</strong> કલાકે હાજર સ્વીકારવામાં આવ્યા.' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;">' +
          '<div style="text-align:center;min-width:185px;">' +
            '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') + '</div>' +
            '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.8px;font-weight:700;color:#1E3A5F;">' + escHtml(school.principal_desig_gu || 'આચાર્યશ્રી') + 'ની સહી અને શાળાનો ગોળ સિક્કો</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- પત્રક - 2 : હાજર રિપોર્ટ / હાજર કર્યા અંગેનો અહેવાલ (DEO) ---------- */
  function buildPatrak2Html(school, d, logoUrl, signUrl) {
    const actWord = joinActionWord(d);
    const jt = JOIN_TYPES.find(function (x) { return x.key === d.join_type; }) || JOIN_TYPES[0];
    const subMed = [d.subject_gu, d.medium_gu].filter(Boolean).join(' — ') || '—';
    const chk = function (cond) { return cond ? '☑' : '☐'; };
    const isNew = !jt.isTransfer;
    const isPromo = d.join_type === 'PROMOTION';
    const isTrans = d.join_type === 'TRANSFER';

    const copyLines = [
      '૧. માનનીય જિલ્લા શિક્ષણાધિકારીશ્રી (DEO) કચેરી, ' + (d.district || '________') + ' (પગાર અને વહીવટી શાખા).'
    ];
    if (d.school_type === 'GRANTED') {
      copyLines.push((copyLines.length + 1) + '. મેનેજિંગ ટ્રસ્ટીશ્રી / મંત્રીશ્રી, ' + (d.trust_name || '__________________') + ' (ગ્રાન્ટેડ શાળા માટે).');
    }
    if (jt.isTransfer) {
      copyLines.push((copyLines.length + 1) + '. મૂળ શાળાના આચાર્યશ્રી, ' + (d.prev_school || '__________________') + ' (LPC તથા સેવાપોથી મોકલવા અર્થે).');
    }
    copyLines.push((copyLines.length + 1) + '. ' + fullTeacherName(d) + ' (સંબંધિત શિક્ષકશ્રીને).');
    copyLines.push((copyLines.length + 1) + '. શાળાની વ્યક્તિગત સેવા ફાઈલ અને ઓફિસ કોપી.');

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 24px;font-size:10.8px;line-height:1.48;color:#0F172A;">' +
      '<div>' +
        buildLetterheadHtml(school, d, logoUrl, d.p2_outward_no, d.p2_date) +
        buildPatrakBanner('પત્રક - 2', 'હાજર રિપોર્ટ / હાજર કર્યા અંગેનો અહેવાલ', '(' + schoolTypeGu(d) + ' ' + escHtml(d.section_gu || 'માધ્યમિક') + ' શાળા)') +
        '<div style="margin-bottom:8px;">' +
          '<div><strong>પ્રતિ,</strong></div>' +
          '<div>માનનીય જિલ્લા શિક્ષણાધિકારીશ્રી (DEO),</div>' +
          '<div>જિલ્લો : ' + blankLine(d.district, 120) + '</div>' +
        '</div>' +

        '<div style="margin:7px 0;padding:7px 10px;background:#F8FAFC;border-left:3px solid #1E3A5F;border-radius:4px;">' +
          '<div><strong>વિષય :</strong> <strong>' + escHtml(fullTeacherName(d)) + '</strong> ને ફરજ પર હાજર કર્યા અંગેનો અહેવાલ મોકલવા બાબત.</div>' +
          '<div style="margin-top:3px;"><strong>સંદર્ભ :</strong> (૧) ' + blankLine(d.order_office, 150) + ' નો ' + actWord + ' હુકમ ક્રમાંક : ' + blankLine(d.order_no, 100) + ', તારીખ : ' + blankLine(d.order_date ? fmtGuDate(d.order_date) : '', 80) + '</div>' +
          '<div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;(૨) સંબંધિત શિક્ષકશ્રીની હાજર થવાની અરજી, તારીખ : ' + blankLine(d.joining_date ? fmtGuDate(d.joining_date) : '', 85) + '</div>' +
        '</div>' +

        '<div style="margin-top:6px;">માનનીય સાહેબશ્રી,</div>' +
        '<p style="margin:4px 0 8px;text-indent:26px;">ઉપરોક્ત વિષય અને સંદર્ભ અન્વયે જણાવવાનું કે, સંદર્ભ-(૧) થી થયેલા ' + actWord + ' હુકમ અન્વયે <strong>' + escHtml(fullTeacherName(d)) + '</strong> ની અત્રેની શાળા ખાતે નીચે દર્શાવેલ વિગતે ' + actWord + ' થયેલ છે :</p>' +

        '<table class="pdf-table" style="margin-bottom:9px;"><tbody>' +
          '<tr><td style="width:36%;background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">શિક્ષકનું પૂરું નામ</div></td><td><div class="pdf-cell pdf-cell-left"><strong>' + escHtml(fullTeacherName(d)) + '</strong></div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">હોદ્દો</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(d.designation_gu || '—') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">વિભાગ</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(d.section_gu || 'માધ્યમિક') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">વિષય અને માધ્યમ</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(subMed) + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">નિમણૂકનો પ્રકાર</div></td><td><div class="pdf-cell pdf-cell-left">' + chk(isNew) + ' નવી નિમણૂક (' + escHtml(jt.label) + ') &nbsp;&nbsp; ' + chk(isTrans) + ' બદલી &nbsp;&nbsp; ' + chk(isPromo) + ' બઢતી</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">હાજર તારીખ અને સમય</div></td><td><div class="pdf-cell pdf-cell-left">તારીખ : <strong>' + escHtml(fmtDateOrBlank(d.joining_date)) + '</strong> &nbsp;|&nbsp; ' + escHtml(sessionGu(d.joining_session)) + (d.joining_time ? (' (' + escHtml(d.joining_time) + ' કલાકે)') : '') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">મૂળ શાળાની વિગત (બદલી માટે)</div></td><td><div class="pdf-cell pdf-cell-left">' +
            (jt.isTransfer
              ? ('શાળા : <strong>' + escHtml(d.prev_school || '—') + '</strong><br/>છૂટા થયા તારીખ : ' + escHtml(fmtDateOrBlank(d.relieving_date)) + ' (' + escHtml(sessionGu(d.relieving_session)) + ')' + (d.lpc_note ? (' • LPC: ' + escHtml(d.lpc_note)) : ''))
              : 'લાગુ પડતું નથી (નવી નિમણૂક)') +
          '</div></td></tr>' +
        '</tbody></table>' +

        '<p style="margin:6px 0;text-align:justify;text-indent:26px;">' +
          'સદર શિક્ષકશ્રીએ આજ રોજ તારીખ ' + blankLine(d.joining_date ? fmtGuDate(d.joining_date) : '', 90) + ' ના રોજ ' + escHtml(sessionGu(d.joining_session)) + ' કલાકે ' + blankLine(d.joining_time, 40) + ' વાગ્યે હાજર થવાની અરજી રજૂ કરેલ છે. તેમના મૂળ દસ્તાવેજોની ચકાસણી કરી, શાળાના શિક્ષક હાજરી પત્રક તથા આવક-જાવક રજિસ્ટરમાં નોંધ કરીને તેમને સરકારશ્રીના નિયમો અને હુકમની શરતોને આધીન આજ રોજથી ફરજ પર હાજર કરવામાં આવેલ છે.' +
        '</p>' +

        '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px;">' +
          '<div style="text-align:center;min-width:170px;">' +
            '<div style="height:36px;"></div>' +
            '<div style="border-top:1px solid #334155;padding-top:3px;font-size:10px;font-weight:700;color:#1E3A5F;">હાજર થનાર શિક્ષકની સહી</div>' +
          '</div>' +
          buildPrincipalSignBlock(school, signUrl) +
        '</div>' +
      '</div>' +

      '<div style="margin-top:12px;border-top:1px dashed #94A3B8;padding-top:7px;font-size:9.8px;line-height:1.45;">' +
        '<strong>નકલ રવાના (જાણ તથા આગળની કાર્યવાહી અર્થે) :</strong>' +
        copyLines.map(function (ln) { return '<div>' + escHtml(ln) + '</div>'; }).join('') +
      '</div>' +
    '</div></div>';
  }

  /* ---------- પત્રક - 3 : DEO કચેરીને જાણ અરજી (ફાઈલ અને પગાર સમાવેશ દરખાસ્ત) ---------- */
  function buildPatrak3Html(school, d, logoUrl, signUrl) {
    const jt = JOIN_TYPES.find(function (x) { return x.key === d.join_type; }) || JOIN_TYPES[0];
    const rows = PATRAK3_ITEMS_10.map(function (it) {
      const stTxt = derivePatrak3Status(it, d.checklist, d.join_type);
      const copyCnt = stTxt === 'હા' ? '૧' : stTxt === 'લાગુ નથી' ? '—' : 'બાકી';
      return '<tr>' +
        '<td><div class="pdf-cell" style="font-size:9.5px;font-weight:700;">' + it.id + '</div></td>' +
        '<td><div class="pdf-cell pdf-cell-left" style="font-size:9.5px;">' + escHtml(it.label) + '</div></td>' +
        '<td><div class="pdf-cell" style="font-size:9.5px;">' + escHtml(copyCnt) + '</div></td>' +
        '<td><div class="pdf-cell" style="font-size:9.5px;font-weight:700;color:' + (stTxt === 'હા' ? '#15803D' : stTxt === 'બાકી' ? '#B91C1C' : '#64748B') + ';">' + escHtml(stTxt) + '</div></td>' +
      '</tr>';
    }).join('');

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 24px;font-size:10.6px;line-height:1.46;color:#0F172A;">' +
      '<div>' +
        buildLetterheadHtml(school, d, logoUrl, d.p3_outward_no, d.p3_date) +
        buildPatrakBanner('પત્રક - 3', 'જિલ્લા શિક્ષણાધિકારીશ્રીની કચેરીને જાણ અરજી', '(નવનિયુક્ત / બદલી પામેલ શિક્ષકની ફાઈલ અને પગાર સમાવેશ દરખાસ્ત)') +
        '<div style="margin-bottom:7px;">' +
          '<div><strong>પ્રતિ,</strong></div>' +
          '<div>માનનીય જિલ્લા શિક્ષણાધિકારીશ્રી (DEO), જિલ્લા શિક્ષણાધિકારીશ્રીની કચેરી, જિલ્લો : ' + blankLine(d.district, 110) + '</div>' +
        '</div>' +

        '<div style="margin:6px 0;padding:6px 10px;background:#F8FAFC;border-left:3px solid #1E3A5F;border-radius:4px;">' +
          '<div><strong>વિષય :</strong> અત્રેની શાળા ખાતે હાજર થયેલ શિક્ષકશ્રીની જાણ કરવા, દસ્તાવેજ ફાઈલ રજૂ કરવા તથા પગાર બિલમાં નામ સમાવવા બાબત.</div>' +
          '<div style="margin-top:2px;"><strong>સંદર્ભ :</strong> હુકમ ક્રમાંક : ' + blankLine(d.order_no, 120) + ', તારીખ : ' + blankLine(d.order_date ? fmtGuDate(d.order_date) : '', 85) + '</div>' +
        '</div>' +

        '<p style="margin:6px 0;text-align:justify;text-indent:24px;">' +
          'માનનીય સાહેબશ્રી, સવિનય જણાવવાનું કે, સંદર્ભદર્શિત હુકમ અન્વયે અત્રેની શાળા ખાતે <strong>' + escHtml(fullTeacherName(d)) + '</strong> ' +
          '(હોદ્દો : <strong>' + escHtml(d.designation_gu || '—') + '</strong>, વિષય : <strong>' + escHtml(d.subject_gu || '—') + '</strong>, ' + escHtml(jt.label) + ') ' +
          'તારીખ <strong>' + escHtml(fmtDateOrBlank(d.joining_date)) + '</strong> ના રોજ <strong>' + escHtml(sessionGu(d.joining_session)) + '</strong> માં ફરજ પર હાજર થયેલ છે. તેમની જરૂરી પ્રમાણિત ફાઈલ નીચેના બિડાણો સહિત આપની કચેરી ખાતે સાદર રજૂ કરવામાં આવે છે.' +
        '</p>' +

        '<table class="pdf-table" style="margin:8px 0;"><thead><tr style="background:#EEF4FA;">' +
          '<th style="width:7%;"><div class="pdf-cell" style="font-size:9.5px;font-weight:700;">ક્રમ</div></th>' +
          '<th style="width:65%;"><div class="pdf-cell pdf-cell-left" style="font-size:9.5px;font-weight:700;">બિડાણ / દસ્તાવેજની વિગત</div></th>' +
          '<th style="width:12%;"><div class="pdf-cell" style="font-size:9.5px;font-weight:700;">નકલ</div></th>' +
          '<th style="width:16%;"><div class="pdf-cell" style="font-size:9.5px;font-weight:700;">સ્થિતિ</div></th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table>' +

        '<p style="margin:7px 0;text-align:justify;text-indent:24px;">' +
          'સદર ફાઈલની યોગ્ય ચકાસણી કરી, સંબંધિત શિક્ષકશ્રીનો કર્મચારી કોડ (IFMS/HRMS ID) જનરેટ કરવા / ટ્રાન્સફર કરવા અને તેમના માસિક પગાર બિલમાં નામ સમાવવા માટે જરૂરી આગળની કાર્યવાહી કરવા સવિનય વિનંતી છે.' +
        '</p>' +
      '</div>' +

      '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:14px;margin-top:12px;">' +
        '<div style="border:1px solid #94A3B8;border-radius:6px;padding:8px 12px;min-width:220px;font-size:9.8px;background:#F8FAFC;">' +
          '<div style="font-weight:700;color:#1E3A5F;margin-bottom:5px;">પહોંચ / કચેરી આવક નોંધ :</div>' +
          '<div>આવક નં. : _______________________</div>' +
          '<div style="margin-top:4px;">તારીખ : ______ / ______ / 20____</div>' +
        '</div>' +
        buildPrincipalSignBlock(school, signUrl) +
      '</div>' +
    '</div></div>';
  }

  /* ---------- પત્રક - 4 : શારીરિક યોગ્યતા (ફિટનેસ) તપાસ માટેનો પત્ર ---------- */
  function buildPatrak4Html(school, d, logoUrl, signUrl) {
    const age = calcAgeYears(d.dob, d.joining_date);
    const dobDisplay = d.dob ? (fmtGuDate(d.dob) + (age ? (' &nbsp;(ઉંમર : <strong>' + escHtml(age) + '</strong> વર્ષ)') : '')) : '____/____/______ (ઉંમર : _____ વર્ષ)';

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:20px 24px;font-size:11px;line-height:1.52;color:#0F172A;">' +
      '<div>' +
        buildLetterheadHtml(school, d, logoUrl, d.p4_outward_no, d.p4_date) +
        buildPatrakBanner('પત્રક - 4', 'શારીરિક યોગ્યતા (ફિટનેસ) તપાસ માટેનો પત્ર', '(નવનિયુક્ત શિક્ષકશ્રી માટે સિવિલ સર્જનશ્રીને મોકલવાનો પત્ર)') +
        '<div style="margin-bottom:9px;">' +
          '<div><strong>પ્રતિ,</strong></div>' +
          '<div>માનનીય સિવિલ સર્જનશ્રી / મુખ્ય જિલ્લા તબીબી અધિકારીશ્રી,</div>' +
          '<div>જનરલ હોસ્પિટલ (સિવિલ હોસ્પિટલ), જિલ્લો : ' + blankLine(d.district, 120) + '</div>' +
        '</div>' +

        '<div style="margin:7px 0;padding:7px 10px;background:#F8FAFC;border-left:3px solid #1E3A5F;border-radius:4px;">' +
          '<div><strong>વિષય :</strong> નવનિયુક્ત શિક્ષકશ્રીની શારીરિક યોગ્યતાની તબીબી તપાસ કરી ફિટનેસ સર્ટિફિકેટ આપવા બાબત.</div>' +
          '<div style="margin-top:3px;"><strong>સંદર્ભ :</strong> નિમણૂક હુકમ ક્રમાંક : ' + blankLine(d.order_no, 120) + ', તારીખ : ' + blankLine(d.order_date ? fmtGuDate(d.order_date) : '', 85) + '</div>' +
        '</div>' +

        '<div style="margin-top:7px;">માનનીય સાહેબશ્રી,</div>' +
        '<p style="margin:5px 0 9px;text-align:justify;text-indent:26px;">' +
          'ઉપરોક્ત વિષય અને સંદર્ભ અન્વયે જણાવવાનું કે, અત્રેની ' + schoolTypeGu(d) + ' ' + escHtml(d.section_gu || 'માધ્યમિક') + ' શાળા ખાતે નીચે દર્શાવેલ શિક્ષકશ્રીની નવી નિમણૂક થયેલ છે અને તેઓ તારીખ <strong>' + escHtml(fmtDateOrBlank(d.joining_date)) + '</strong> ના રોજ ફરજ પર હાજર થયેલ છે.' +
        '</p>' +

        '<table class="pdf-table" style="margin-bottom:10px;"><tbody>' +
          '<tr><td style="width:36%;background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">શિક્ષકનું પૂરું નામ</div></td><td><div class="pdf-cell pdf-cell-left"><strong>' + escHtml(fullTeacherName(d)) + '</strong></div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">હોદ્દો અને વિભાગ</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml((d.designation_gu || 'શિક્ષણ સહાયક') + ' — ' + (d.section_gu || 'માધ્યમિક') + ' (' + (d.subject_gu || '—') + ')') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">જન્મ તારીખ અને ઉંમર</div></td><td><div class="pdf-cell pdf-cell-left">' + dobDisplay + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">ઓળખનું નિશાન (સેવાપોથી મુજબ)</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(d.id_mark || '____________________________________') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">હાલનું સરનામું</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(d.address || '—') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">મોબાઈલ નંબર</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(d.mobile || '—') + '</div></td></tr>' +
        '</tbody></table>' +

        '<p style="margin:6px 0;text-align:justify;text-indent:26px;">' +
          'ગુજરાત સરકારશ્રીના નિયમો મુજબ નવનિયુક્ત કર્મચારીએ સક્ષમ સરકારી તબીબી અધિકારીશ્રી / સિવિલ સર્જનશ્રીનું શારીરિક યોગ્યતા પ્રમાણપત્ર (Medical Fitness Certificate) રજૂ કરવાનું ફરજિયાત છે. સદર શિક્ષકશ્રીની સહી નીચે મુજબ પ્રમાણિત કરીને આપની સમક્ષ મોકલવામાં આવે છે. તો તેઓની પાસેથી નિયત સરકારી ફી વસૂલી, જરૂરી તબીબી તપાસ કરીને શારીરિક યોગ્યતા પ્રમાણપત્ર આપવા સવિનય વિનંતી છે.' +
        '</p>' +

        '<div style="margin:12px 0;border:1.2px solid #1E3A5F;border-radius:8px;padding:10px 14px;background:#F8FAFC;">' +
          '<div style="font-weight:700;color:#1E3A5F;font-size:10.5px;margin-bottom:8px;">શિક્ષકની સહીની ખરાઈ (Attestation of Signature)</div>' +
          '<div style="margin-bottom:8px;">શિક્ષકની સહી : __________________________________________</div>' +
          '<div style="font-size:9.8px;color:#334155;">(ઉપરોક્ત સહી મારી રૂબરૂમાં કરવામાં આવેલ છે અને તે પ્રમાણિત કરવામાં આવે છે.)</div>' +
        '</div>' +
      '</div>' +

      '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:16px;">' +
        '<div style="font-size:10.5px;">' +
          '<div>સ્થળ : ' + blankLine(d.village, 100) + '</div>' +
          '<div style="margin-top:5px;">તારીખ : ' + blankLine(d.p4_date ? fmtGuDate(d.p4_date) : '', 100) + '</div>' +
        '</div>' +
        buildPrincipalSignBlock(school, signUrl) +
      '</div>' +
    '</div></div>';
  }

  /* ---------- પત્રક - 5 : મૂળ દસ્તાવેજ ચકાસણી પત્ર (20 મુદ્દા — 1 A4 પૃષ્ઠ) ---------- */
  function buildPatrak5Html(school, d, signUrl) {
    const sName = school.school_name_gu || school.school_name_en || '—';
    const rows = DOC_ITEMS_20.map(function (it) {
      const r = (d.checklist && d.checklist[String(it.id)]) || { orig: 'લાગુ નથી', copy: 'લાગુ નથી', note: '' };
      return '<tr>' +
        '<td><div class="pdf-cell" style="padding:2.5px 4px;font-size:8.6px;font-weight:700;">' + it.id + '</div></td>' +
        '<td><div class="pdf-cell pdf-cell-left" style="padding:2.5px 5px;font-size:8.6px;">' + escHtml(it.label) + '</div></td>' +
        '<td><div class="pdf-cell" style="padding:2.5px 4px;font-size:8.5px;font-weight:700;color:' + (r.orig === 'હા' ? '#15803D' : r.orig === 'બાકી' ? '#B91C1C' : '#64748B') + ';">' + escHtml(r.orig) + '</div></td>' +
        '<td><div class="pdf-cell" style="padding:2.5px 4px;font-size:8.5px;font-weight:700;color:' + (r.copy === 'હા' ? '#15803D' : r.copy === 'બાકી' ? '#B91C1C' : '#64748B') + ';">' + escHtml(r.copy) + '</div></td>' +
        '<td><div class="pdf-cell pdf-cell-left" style="padding:2.5px 4px;font-size:8.2px;">' + escHtml(r.note || '') + '</div></td>' +
      '</tr>';
    }).join('');

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:14px 20px;font-size:9.8px;line-height:1.35;color:#0F172A;">' +
      '<div>' +
        buildPatrakBanner('પત્રક - 5', 'મૂળ દસ્તાવેજ ચકાસણી પત્ર', '(' + schoolTypeGu(d) + ' ' + escHtml(d.section_gu || 'માધ્યમિક') + ' શાળા — નવી નિમણૂક / બદલી)') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;padding:6px 10px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;margin-bottom:7px;font-size:9.3px;">' +
          '<div><strong>શિક્ષકનું નામ :</strong> ' + escHtml(fullTeacherName(d)) + '</div>' +
          '<div><strong>શાળાનું નામ :</strong> ' + escHtml(sName) + '</div>' +
          '<div><strong>હોદ્દો / વિષય :</strong> ' + escHtml((d.designation_gu || '—') + ' (' + (d.subject_gu || '—') + ')') + '</div>' +
          '<div><strong>હાજર તારીખ :</strong> ' + escHtml(fmtDateOrBlank(d.joining_date) + ' (' + d.joining_session + ')') + '</div>' +
          '<div style="grid-column:1 / -1;"><strong>હુકમ ક્રમાંક અને તારીખ :</strong> ' + escHtml((d.order_no || '—') + (d.order_date ? (' | તા. ' + fmtDateOrBlank(d.order_date)) : '')) + '</div>' +
        '</div>' +

        '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
          '<th style="width:6%;"><div class="pdf-cell" style="padding:3px 4px;font-size:8.6px;font-weight:700;">ક્રમ</div></th>' +
          '<th style="width:48%;"><div class="pdf-cell pdf-cell-left" style="padding:3px 5px;font-size:8.6px;font-weight:700;">દસ્તાવેજ / પ્રમાણપત્રની વિગત</div></th>' +
          '<th style="width:15%;"><div class="pdf-cell" style="padding:3px 4px;font-size:8.3px;font-weight:700;">મૂળ ચકાસ્યા</div></th>' +
          '<th style="width:14%;"><div class="pdf-cell" style="padding:3px 4px;font-size:8.3px;font-weight:700;">નકલ લીધી</div></th>' +
          '<th style="width:17%;"><div class="pdf-cell pdf-cell-left" style="padding:3px 4px;font-size:8.3px;font-weight:700;">નોંધ</div></th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '</div>' +

      '<div style="margin-top:8px;padding:7px 10px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;font-size:9.3px;text-align:justify;">' +
        '<strong>ચકાસણી પ્રમાણપત્ર :</strong> આથી પ્રમાણિત કરવામાં આવે છે કે, ઉપરોક્ત દર્શાવેલ તમામ મૂળ દસ્તાવેજો મેં રૂબરૂ ચકાસી, સ્વપ્રમાણિત નકલો સાથે સરખાવી લીધેલા છે અને તે યોગ્ય જણાયા છે. મૂળ દસ્તાવેજો ચકાસણી બાદ સંબંધિત શિક્ષકશ્રીને પરત સોંપવામાં આવેલ છે.' +
      '</div>' +

      '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:12px;">' +
        '<div style="text-align:center;min-width:190px;font-size:9.5px;">' +
          '<div style="color:#475569;">મૂળ દસ્તાવેજો પરત મેળવનાર :</div>' +
          '<div style="height:28px;"></div>' +
          '<div style="border-top:1px solid #334155;padding-top:3px;font-weight:700;color:#1E3A5F;">શિક્ષકની સહી (તા. ' + escHtml(fmtDateOrBlank(d.joining_date)) + ')</div>' +
        '</div>' +
        '<div style="text-align:center;min-width:205px;font-size:9.5px;">' +
          '<div style="color:#475569;">ચકાસણી કરનાર :</div>' +
          '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') + '</div>' +
          '<div style="border-top:1px solid #334155;padding-top:3px;font-weight:700;color:#1E3A5F;">' + escHtml(school.principal_desig_gu || 'આચાર્યશ્રી') + 'ની સહી અને ગોળ સિક્કો</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- પત્રક - 6 : બાંહેધરી અને ઘોષણાપત્ર ---------- */
  function buildPatrak6Html(school, d, signUrl) {
    const sName = school.school_name_gu || school.school_name_en || '_______________________';
    const actWord = joinActionWord(d);

    const clauses = [
      'મેં મારી નિમણૂક / હાજરી સમયે રજૂ કરેલ તમામ શૈક્ષણિક, તાલીમી, TAT, જન્મ તારીખ, જાતિ/EWS/નોન-ક્રિમિલેયર તથા અન્ય પ્રમાણપત્રો અને માહિતી સંપૂર્ણપણે સાચી અને ખરી છે. ભવિષ્યમાં કોઈપણ દસ્તાવેજ કે માહિતી ખોટી કે અયોગ્ય સાબિત થશે તો મારી નિમણૂક રદ કરવા સહિતની સરકારશ્રીની નિયમાનુસારની તમામ કાયદેસરની કાર્યવાહી મને બંધનકર્તા રહેશે.',
      'મારા ' + actWord + ' હુકમમાં દર્શાવેલ તમામ શરતો, પગાર/ફિક્સ-પેના નિયમો, સેવા નિયમો (BCSR) અને ગુજરાત સરકારશ્રીના શિક્ષણ વિભાગ દ્વારા સમય-સમયે બહાર પાડવામાં આવતા ઠરાવો તથા પરિપત્રોનું હું સંપૂર્ણપણે પાલન કરીશ.',
      'હાલમાં મારી સામે કોઈપણ પોલીસ સ્ટેશન કે અદાલતમાં કોઈ ફોજદારી ગુનો નોંધાયેલ નથી કે કોઈ ખાતાકીય તપાસ પડતર નથી તથા કોઈ સરકારી કે અર્ધ-સરકારી સેવામાંથી મને બરતરફ (Dismiss) કરવામાં આવેલ નથી.',
      'હું શાળાના સમયપત્રક મુજબ નિયમિત હાજર રહી વિદ્યાર્થીઓના સર્વાંગી વિકાસ, શિક્ષણ કાર્ય, મૂલ્યાંકન તથા શાળાકીય અને સરકારી કામગીરી સંપૂર્ણ નિષ્ઠા અને પ્રમાણિકતાથી બજાવીશ.',
      'સરકારશ્રીના નિયમો મુજબ નિયત સમયમર્યાદામાં જરૂરી તબીબી યોગ્યતા પ્રમાણપત્ર (Medical Fitness), પોલીસ ચકાસણી, CCC/CCC+ તથા અન્ય ફરજિયાત પ્રમાણપત્રો રજૂ કરવાની સંપૂર્ણ જવાબદારી મારી રહેશે.',
      'હું કોઈપણ પ્રકારના ખાનગી ટ્યુશન કે નિયમ વિરુદ્ધની અન્ય નફાકારક પ્રવૃત્તિમાં સંકળાઈશ નહીં અને શાળાની આચારસંહિતા જાળવીશ.'
    ];

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:20px 26px;font-size:11px;line-height:1.58;color:#0F172A;">' +
      '<div>' +
        buildPatrakBanner('પત્રક - 6', 'બાંહેધરી અને ઘોષણાપત્ર', '(' + schoolTypeGu(d) + ' ' + escHtml(d.section_gu || 'માધ્યમિક') + ' શાળા — ફરજ પર હાજર થતા શિક્ષક માટે)') +

        '<div style="padding:8px 12px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;margin:8px 0 12px;font-size:10.3px;">' +
          '<div><strong>શાળાનું નામ :</strong> ' + escHtml(sName) + (d.taluka || d.district ? (' (' + escHtml([d.taluka ? ('તા. ' + d.taluka) : '', d.district ? ('જિ. ' + d.district) : ''].filter(Boolean).join(', ')) + ')') : '') + '</div>' +
          '<div style="margin-top:3px;"><strong>હુકમ ક્રમાંક :</strong> ' + escHtml(d.order_no || '__________________') + ' &nbsp;|&nbsp; <strong>તારીખ :</strong> ' + escHtml(fmtDateOrBlank(d.order_date)) + ' &nbsp;|&nbsp; <strong>હાજર તારીખ :</strong> ' + escHtml(fmtDateOrBlank(d.joining_date)) + '</div>' +
        '</div>' +

        '<p style="margin:6px 0 10px;text-align:justify;text-indent:26px;">' +
          'હું નીચે સહી કરનાર <strong>' + escHtml(fullTeacherName(d)) + '</strong>, હોદ્દો : <strong>' + escHtml(d.designation_gu || 'શિક્ષણ સહાયક') + '</strong> (વિષય : <strong>' + escHtml(d.subject_gu || '—') + '</strong>, વિભાગ : <strong>' + escHtml(d.section_gu || 'માધ્યમિક') + '</strong>), રહેઠાણ : ' + escHtml(d.address || '__________________________') + ', આથી સંપૂર્ણ સમજપૂર્વક અને સ્વેચ્છાએ નીચે મુજબની બાંહેધરી અને ઘોષણા આપું છું કે :' +
        '</p>' +

        '<ol style="margin:6px 0 12px;padding-left:20px;text-align:justify;">' +
          clauses.map(function (c) { return '<li style="margin-bottom:7px;">' + escHtml(c) + '</li>'; }).join('') +
        '</ol>' +

        '<p style="margin:8px 0;text-align:justify;font-weight:600;">' +
          'ઉપરોક્ત તમામ બાબતો મેં વાંચી, સમજીને સ્વીકારેલ છે અને તેનું પાલન કરવા હું બંધાયેલ છું, જે બદલ નીચે મારી સહી કરી આપું છું.' +
        '</p>' +
      '</div>' +

      '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:20px;">' +
        '<div style="font-size:10.3px;">' +
          '<div>સ્થળ : ' + blankLine(d.village, 100) + '</div>' +
          '<div style="margin-top:5px;">તારીખ : ' + blankLine(d.joining_date ? fmtGuDate(d.joining_date) : '', 100) + '</div>' +
          '<div style="margin-top:16px;min-width:200px;text-align:center;">' +
            '<div style="height:30px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:28px;max-width:110px;object-fit:contain;" />' : '') + '</div>' +
            '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.5px;font-weight:700;color:#1E3A5F;">રૂબરૂ ખરાઈ : ' + escHtml(school.principal_desig_gu || 'આચાર્યશ્રી') + 'ની સહી અને સિક્કો</div>' +
          '</div>' +
        '</div>' +
        '<div style="text-align:center;min-width:210px;font-size:10.5px;">' +
          '<div style="color:#475569;">બાંહેધરી આપનાર શિક્ષકની સહી</div>' +
          '<div style="height:44px;"></div>' +
          '<div style="border-top:1px solid #334155;padding-top:4px;"><strong>' + escHtml(fullTeacherName(d)) + '</strong></div>' +
          '<div style="font-size:9.8px;color:#475569;">' + escHtml(d.designation_gu || '') + (d.mobile ? (' • મો. ' + escHtml(d.mobile)) : '') + '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  /* ---------- પત્રક - 7 : દસ્તાવેજ ખરાઈ / ચકાસણી લેટર (ઓપન મેન્યુઅલ સંસ્થા/કચેરી) ---------- */
  function buildPatrak7Html(school, d, logoUrl, signUrl, letter) {
    const L = letter || {};
    const sName = school.school_name_gu || school.school_name_en || 'શાળાનું નામ';
    const actWord = joinActionWord(d);

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:20px 26px;font-size:11px;line-height:1.55;color:#0F172A;">' +
      '<div>' +
        buildLetterheadHtml(school, d, logoUrl, L.outward_no, L.letter_date || todayIso()) +
        buildPatrakBanner('પત્રક - 7', 'દસ્તાવેજ / પ્રમાણપત્ર ખરાઈ (ચકાસણી) માટેનો પત્ર', '(સંબંધિત સંસ્થા / યુનિવર્સિટી / બોર્ડ / કચેરીને મોકલવા અર્થે)') +

        '<div style="margin:10px 0;">' +
          '<div><strong>પ્રતિ,</strong></div>' +
          '<div>' + escHtml(L.to_officer || 'માનનીય અધિકારીશ્રી,') + '</div>' +
          '<div><strong>' + escHtml(L.to_office || '___________________________________________________') + '</strong></div>' +
        '</div>' +

        '<div style="margin:8px 0;padding:7px 10px;background:#F8FAFC;border-left:3px solid #1E3A5F;border-radius:4px;">' +
          '<div><strong>વિષય :</strong> અત્રેની શાળામાં હાજર થયેલ શિક્ષકશ્રીના <strong>' + escHtml(L.doc_name || 'પ્રમાણપત્ર / દસ્તાવેજ') + '</strong> ની ખરાઈ (Verification) કરી અહેવાલ મોકલી આપવા બાબત.</div>' +
          '<div style="margin-top:3px;"><strong>સંદર્ભ :</strong> ' + blankLine(d.order_office, 150) + ' નો ' + actWord + ' હુકમ ક્રમાંક : ' + blankLine(d.order_no, 105) + ', તારીખ : ' + blankLine(d.order_date ? fmtGuDate(d.order_date) : '', 85) + '</div>' +
        '</div>' +

        '<div style="margin-top:8px;">માનનીય સાહેબશ્રી,</div>' +
        '<p style="margin:6px 0 10px;text-align:justify;text-indent:26px;">' +
          'ઉપરોક્ત વિષય અને સંદર્ભ અન્વયે સવિનય જણાવવાનું કે, સંદર્ભદર્શિત હુકમ અન્વયે અત્રેની ' + escHtml(sName) + ' ખાતે નીચે દર્શાવેલ શિક્ષકશ્રી તારીખ <strong>' + escHtml(fmtDateOrBlank(d.joining_date)) + '</strong> ના રોજ ફરજ પર હાજર થયેલ છે. ગુજરાત સરકારશ્રીના શિક્ષણ વિભાગની સૂચના મુજબ તેમના રજૂ કરેલ પ્રમાણપત્ર / દસ્તાવેજની સત્તાવાર ખરાઈ (Verification) કરાવવાની થાય છે.' +
        '</p>' +

        '<table class="pdf-table" style="margin-bottom:11px;"><tbody>' +
          '<tr><td style="width:36%;background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">શિક્ષકનું પૂરું નામ</div></td><td><div class="pdf-cell pdf-cell-left"><strong>' + escHtml(fullTeacherName(d)) + '</strong></div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">હોદ્દો અને વિષય</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml((d.designation_gu || '—') + ' — ' + (d.subject_gu || '—') + ' (' + (d.section_gu || 'માધ્યમિક') + ')') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">ચકાસણી માટેનો દસ્તાવેજ</div></td><td><div class="pdf-cell pdf-cell-left"><strong>' + escHtml(L.doc_name || '—') + '</strong></div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">સીટ નં. / પ્રમાણપત્ર ક્રમાંક</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(L.seat_cert_no || '—') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">પાસ કર્યાનું વર્ષ / માસ</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(L.pass_year || '—') + '</div></td></tr>' +
          '<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">જન્મ તારીખ / મોબાઇલ</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(fmtDateOrBlank(d.dob)) + (d.mobile ? (' &nbsp;|&nbsp; મો. ' + escHtml(d.mobile)) : '') + '</div></td></tr>' +
          (L.extra_note ? ('<tr><td style="background:#EEF4FA;font-weight:700;"><div class="pdf-cell pdf-cell-left">વિશેષ વિગત</div></td><td><div class="pdf-cell pdf-cell-left">' + escHtml(L.extra_note) + '</div></td></tr>') : '') +
        '</tbody></table>' +

        '<p style="margin:6px 0;text-align:justify;text-indent:26px;">' +
          'આ સાથે સંબંધિત દસ્તાવેજ / પ્રમાણપત્રની સ્વપ્રમાણિત નકલ બિડાણમાં સામેલ કરી મોકલી આપવામાં આવે છે. તો આપની કચેરી / સંસ્થાના મૂળ રેકર્ડ સાથે તેની ખરાઈ કરી, સદર દસ્તાવેજ સાચો અને ખરો હોવા અંગેનો સત્તાવાર ખરાઈ અહેવાલ શાળાના સરનામે બંધ કવરમાં અથવા શાળાના અધિકૃત ઈમેલ ' +
          (d.school_email ? ('(<strong>' + escHtml(d.school_email) + '</strong>) ') : '') +
          'પર વહેલી તકે મોકલી આપવા સવિનય વિનંતી છે.' +
        '</p>' +

        '<div style="margin-top:8px;font-size:10.3px;"><strong>બિડાણ :</strong> ઉપરોક્ત દસ્તાવેજ / પ્રમાણપત્રની સ્વપ્રમાણિત નકલ (નકલ-૧).</div>' +
      '</div>' +

      '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:20px;">' +
        '<div style="font-size:10.3px;">' +
          '<div>સ્થળ : ' + blankLine(d.village, 100) + '</div>' +
          '<div style="margin-top:5px;">તારીખ : ' + blankLine(L.letter_date ? fmtGuDate(L.letter_date) : fmtGuDate(todayIso()), 100) + '</div>' +
        '</div>' +
        buildPrincipalSignBlock(school, signUrl) +
      '</div>' +
    '</div></div>';
  }

  /* ---------- PDF EXPORT TRIGGERS ---------- */
  async function loadSchoolImages(school) {
    const logoUrl = (school && school.logo_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school && school.principal_sign_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    if (global.SS_OPS_PDF && typeof global.SS_OPS_PDF.getSaraswatiDataUrl === 'function') {
      cachedSaraswatiUrl = await global.SS_OPS_PDF.getSaraswatiDataUrl();
    }
    return { logoUrl: logoUrl, signUrl: signUrl };
  }

  async function exportSinglePatrakPdf(st, d, patrakNo, letterObj) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
      global.SS_UI.showToast('PDF એન્જિન ઉપલબ્ધ નથી.', 'error');
      return;
    }
    const school = st.school || {};
    const imgs = await loadSchoolImages(school);
    const tName = d.name_en || d.name_gu || 'Teacher';
    let html = '';
    let label = 'પત્રક-' + patrakNo;

    if (patrakNo === '1') html = buildPatrak1Html(school, d, imgs.signUrl);
    else if (patrakNo === '2') {
      logOutwardIfPresent(st, d.p2_outward_no, d.p2_date, 'DEO કચેરી' + (d.district ? (', ' + d.district) : ''), fullTeacherName(d) + ' — હાજર અહેવાલ (પત્રક-2)');
      html = buildPatrak2Html(school, d, imgs.logoUrl, imgs.signUrl);
    } else if (patrakNo === '3') {
      logOutwardIfPresent(st, d.p3_outward_no, d.p3_date, 'DEO કચેરી' + (d.district ? (', ' + d.district) : ''), fullTeacherName(d) + ' — DEO જાણ & પગાર સમાવેશ (પત્રક-3)');
      html = buildPatrak3Html(school, d, imgs.logoUrl, imgs.signUrl);
    } else if (patrakNo === '4') {
      logOutwardIfPresent(st, d.p4_outward_no, d.p4_date, 'સિવિલ સર્જનશ્રી' + (d.district ? (', ' + d.district) : ''), fullTeacherName(d) + ' — ફિટનેસ તપાસ પત્ર (પત્રક-4)');
      html = buildPatrak4Html(school, d, imgs.logoUrl, imgs.signUrl);
    } else if (patrakNo === '5') html = buildPatrak5Html(school, d, imgs.signUrl);
    else if (patrakNo === '6') html = buildPatrak6Html(school, d, imgs.signUrl);
    else {
      if (letterObj) logOutwardIfPresent(st, letterObj.outward_no, letterObj.letter_date, letterObj.to_office || 'ચકાસણી કચેરી', fullTeacherName(d) + ' — ' + (letterObj.doc_name || 'દસ્તાવેજ ખરાઈ') + ' (પત્રક-7)');
      html = buildPatrak7Html(school, d, imgs.logoUrl, imgs.signUrl, letterObj);
    }

    const fname = global.SS_PDF.cleanFilename('Patrak_' + patrakNo + '_' + tName) + '.pdf';
    await global.SS_PDF.renderPagesToPdf([{ label: label, html: html }], fname, { orientation: 'portrait' });
  }

  async function exportCompleteJoiningPackPdf(st, d) {
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
      global.SS_UI.showToast('PDF એન્જિન ઉપલબ્ધ નથી.', 'error');
      return;
    }
    const school = st.school || {};
    const imgs = await loadSchoolImages(school);
    const jt = JOIN_TYPES.find(function (x) { return x.key === d.join_type; }) || JOIN_TYPES[0];
    const tName = d.name_en || d.name_gu || 'Teacher';

    const pages = [
      { label: 'પત્રક-1: હાજર થવાની અરજી', html: buildPatrak1Html(school, d, imgs.signUrl) },
      { label: 'પત્રક-2: હાજર અહેવાલ (DEO)', html: buildPatrak2Html(school, d, imgs.logoUrl, imgs.signUrl) },
      { label: 'પત્રક-3: DEO જાણ & પગાર ફાઈલ', html: buildPatrak3Html(school, d, imgs.logoUrl, imgs.signUrl) }
    ];
    if (!jt.isTransfer) {
      pages.push({ label: 'પત્રક-4: સિવિલ સર્જન ફિટનેસ પત્ર', html: buildPatrak4Html(school, d, imgs.logoUrl, imgs.signUrl) });
    }
    pages.push({ label: 'પત્રક-5: મૂળ દસ્તાવેજ ચકાસણી પત્ર', html: buildPatrak5Html(school, d, imgs.signUrl) });
    pages.push({ label: 'પત્રક-6: બાંહેધરી અને ઘોષણાપત્ર', html: buildPatrak6Html(school, d, imgs.signUrl) });

    if (Array.isArray(d.verify_letters) && d.verify_letters.length > 0) {
      d.verify_letters.forEach(function (vl, idx) {
        pages.push({
          label: 'પત્રક-7 (' + (idx + 1) + '): ખરાઈ લેટર',
          html: buildPatrak7Html(school, d, imgs.logoUrl, imgs.signUrl, vl)
        });
      });
    } else if (d.v_to_office || d.v_doc_name) {
      pages.push({
        label: 'પત્રક-7: દસ્તાવેજ ખરાઈ લેટર',
        html: buildPatrak7Html(school, d, imgs.logoUrl, imgs.signUrl, {
          outward_no: d.v_outward_no,
          letter_date: d.v_date || todayIso(),
          to_officer: d.v_to_officer,
          to_office: d.v_to_office,
          doc_name: d.v_doc_name,
          seat_cert_no: d.v_seat_cert_no,
          pass_year: d.v_pass_year,
          extra_note: d.v_extra_note
        })
      });
    }

    const fname = global.SS_PDF.cleanFilename('Teacher_Joining_Pack_' + tName) + '.pdf';
    await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
  }

  global.SS_STAFF_JOINING = {
    openJoiningModal: openJoiningModal,
    hasJoiningRecord: hasJoiningRecord,
    getJoiningStore: getJoiningStore
  };
})(window);
