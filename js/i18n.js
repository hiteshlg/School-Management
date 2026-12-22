/* ==========================================================================
   BILINGUAL DICTIONARY (ENGLISH / GUJARATI) — UNIFORM ENGLISH NUMERALS (0-9)
   ========================================================================== */
(function (global) {
  'use strict';

  const DICT = {
    en: {
      appTitle: 'Secondary School Suite',
      appTagline: '7-Module School Management & Result System',
      udiseLabel: 'UDISE',
      academicYear: 'Academic Year',

      // Navigation (7 Modules)
      navHome: 'Home',
      navStaff: 'Staff & Subject',
      navGr: 'GR Register',
      navExam: 'Exam',
      navResult: 'Result',
      navReports: 'Reports',
      navSetting: 'Setting',
      mobHome: 'Home',
      mobGr: 'GR',
      mobExam: 'Exam',
      mobResult: 'Result',
      mobReports: 'Reports',
      moreMenuTitle: 'School Menu',

      // Sync Status
      syncSynced: 'Cloud Synced',
      syncSyncing: 'Syncing...',
      syncOffline: 'Offline (Local Saved)',
      syncLocalOnly: 'Local Cache Ready',

      // Auth Screen
      authTitle: 'School UDISE Portal',
      authSubtitle: 'Independent per-school cloud workspace with strict privacy isolation.',
      authLoginTab: 'School Login',
      authRegisterTab: 'New School Registration',
      udiseInputLabel: '11-Digit School UDISE Code',
      udisePlaceholder: 'e.g. 24020501201',
      udiseHint: 'Enter exact 11 numeric digits (0-9).',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Minimum 6 characters',
      confirmPasswordLabel: 'Confirm Password',
      confirmPasswordPlaceholder: 'Re-enter password',
      schoolNameOptLabel: 'School Name (Optional — editable later in Setting)',
      schoolNameOptPlaceholder: 'e.g. Government Secondary School',
      btnLogin: 'Login to School Workspace',
      btnRegister: 'Register School & Start',
      btnLogout: 'UDISE Logout',
      authInfoNote: 'Each 11-digit UDISE code gets a completely private database with zero sample data. Login from any PC or mobile to sync automatically.',
      errUdiseInvalid: 'Please enter a valid 11-digit numeric UDISE code.',
      errPassShort: 'Password must be at least 6 characters long.',
      errPassMismatch: 'Passwords do not match.',
      errLoginFailed: 'Invalid UDISE code or password. Please check and try again.',
      errEmailConfirmOn: 'Supabase "Confirm email" is still ON. Turn it OFF under Authentication > Providers > Email.',
      errAlreadyRegistered: 'This UDISE code is already registered. Switch to School Login.',
      msgRegisterSuccess: 'School registered! Welcome to your clean workspace.',
      msgLoginSuccess: 'Logged in successfully.',
      msgLoggedOut: 'Logged out safely.',
      logoutConfirmTitle: 'Logout School Account?',
      logoutConfirmMsg: 'Your data is safely stored under your UDISE code. You can log back in anytime.',

      // Home Dashboard & Empty State Setup Checklist
      homeWelcomeEmpty: 'Welcome! Your School Workspace is Clean & Ready',
      homeWelcomeEmptySub: 'Zero sample data is prefilled. Follow the 5 quick steps below to configure your school, classes, subjects, and students.',
      homeWelcomeActive: 'School Overview Dashboard',
      homeWelcomeActiveSub: 'Live status across GR students, exams, marks entry, and readiness checks.',
      setupChecklistTitle: 'Initial Setup Checklist',
      setupProgressLabel: 'completed',
      step1Title: '1. Complete School Profile & Branding',
      step1Desc: 'Set bilingual school name, address, logo, principal signature & academic year.',
      step2Title: '2. Add Staff, Classes & Subjects',
      step2Desc: 'Configure teachers, Classes 9-12, per-class exam totals, and inline Section A-E rules.',
      step3Title: '3. Add Students in GR Register',
      step3Desc: 'Enter active students once in GR to power Exam Seating, Result Entry, and Reports.',
      step4Title: '4. Plan an Exam (Optional)',
      step4Desc: 'Create exam timetable, visual bench seating, hall tickets, and invigilation duties.',
      step5Title: '5. Enter Section-First Marks',
      step5Desc: 'Record First Term, Second Term, or Annual marks to unlock marksheets & diagnostics.',
      stepDone: 'Done',
      stepStart: 'Open',

      // Home KPIs
      kpiStudents: 'Active Students',
      kpiStudentsSub: 'Drafts: {draft} | LC: {lc}',
      kpiClassesStaff: 'Classes & Staff',
      kpiClassesStaffSub: '{staff} Staff | {subjects} Subjects',
      kpiMarksProgress: 'Marks Completion',
      kpiMarksProgressSub: '{entered} / {expected} entries recorded',
      kpiExamReadiness: 'Exam Readiness',
      kpiExamReadinessSub: '{plans} / 3 exam plans configured',

      // Home Cards
      catCardTitle: 'Category & Gender Snapshot (GR)',
      catCardSub: 'Active students grouped by category (powers જાતિવાર પરિણામ)',
      boysShort: 'Boys',
      girlsShort: 'Girls',
      readinessCardTitle: 'Module Readiness & Quick Links',
      readinessCardSub: 'Click any item to jump straight to that workspace.',
      readinessProfile: 'School Profile & Academic Year',
      readinessSubjects: 'Class x Subject x Exam Rules',
      readinessGr: 'Active Student Register (GR)',
      readinessExam: 'Exam Timetable & Seating Plans',
      readinessPin: '4-Digit Principal PIN Lock',
      statusReady: 'Ready',
      statusPending: 'Pending',
      statusOff: 'Off',
      statusOn: 'Active',

      // Common
      cancel: 'Cancel',
      confirm: 'Confirm',
      close: 'Close',
      backToHome: 'Back to Home',
      phaseBadge: 'Upcoming Build Phase',
      phase2Label: 'Scheduled for Phase 2',
      phase3Label: 'Scheduled for Phase 3',
      phase4Label: 'Scheduled for Phase 4',
      phase5Label: 'Scheduled for Phase 5',
      phase6Label: 'Scheduled for Phase 6',
      settingQuickAccount: 'Active School Session (Phase 1 Test Panel)',
      settingQuickAccountDesc: 'Full School Profile, Logo, Signatures, Grade Cut-offs, Remarks, PIN Lock & JSON Backup will be activated in Phase 2.',
      btnSyncNow: 'Test Cloud Sync Now',
      syncSuccessMsg: 'Cloud connection verified and synced.',
      syncFailMsg: 'Cloud check failed (working offline on localStorage).'
    },

    gu: {
      appTitle: 'માધ્યમિક શાળા વ્યવસ્થાપન',
      appTagline: '7-મોડ્યુલ શાળા સંચાલન અને પરિણામ સિસ્ટમ',
      udiseLabel: 'UDISE',
      academicYear: 'શૈક્ષણિક વર્ષ',

      // Navigation (7 Modules)
      navHome: 'હોમ',
      navStaff: 'સ્ટાફ અને વિષય',
      navGr: 'GR રજિસ્ટર',
      navExam: 'પરીક્ષા',
      navResult: 'પરિણામ',
      navReports: 'રિપોર્ટ્સ',
      navSetting: 'સેટિંગ',
      mobHome: 'હોમ',
      mobGr: 'GR',
      mobExam: 'પરીક્ષા',
      mobResult: 'પરિણામ',
      mobReports: 'રિપોર્ટ્સ',
      moreMenuTitle: 'શાળા મેનુ',

      // Sync Status
      syncSynced: 'ક્લાઉડ સિંક',
      syncSyncing: 'સિંક થઈ રહ્યું છે...',
      syncOffline: 'ઓફલાઇન (લોકલ સેવ)',
      syncLocalOnly: 'લોકલ કેશ તૈયાર',

      // Auth Screen
      authTitle: 'શાળા UDISE લોગિન પોર્ટલ',
      authSubtitle: 'દરેક શાળા માટે સ્વતંત્ર અને સુરક્ષિત ક્લાઉડ વર્કસ્પેસ.',
      authLoginTab: 'શાળા લોગિન',
      authRegisterTab: 'નવી શાળા રજિસ્ટ્રેશન',
      udiseInputLabel: '11-અંકનો શાળા UDISE કોડ',
      udisePlaceholder: 'દા.ત. 24020501201',
      udiseHint: 'ચોક્કસ 11 અંગ્રેજી અંકો (0-9) દાખલ કરો.',
      passwordLabel: 'પાસવર્ડ',
      passwordPlaceholder: 'ઓછામાં ઓછા 6 અક્ષરો',
      confirmPasswordLabel: 'પાસવર્ડ ફરી લખો',
      confirmPasswordPlaceholder: 'પાસવર્ડની ખાતરી કરો',
      schoolNameOptLabel: 'શાળાનું નામ (વૈકલ્પિક — પછી સેટિંગમાં બદલી શકાશે)',
      schoolNameOptPlaceholder: 'દા.ત. સરકારી માધ્યમિક શાળા',
      btnLogin: 'શાળા પોર્ટલમાં લોગિન કરો',
      btnRegister: 'શાળા રજિસ્ટર કરો અને શરૂ કરો',
      btnLogout: 'UDISE લોગઆઉટ',
      authInfoNote: 'દરેક 11-અંકના UDISE કોડ માટે અલગ સુરક્ષિત ડેટાબેઝ રહેશે અને કોઈ નમૂના ડેટા પહેલેથી ભરેલો નહીં હોય. કોઈપણ PC કે મોબાઇલમાંથી લોગિન કરી શકશો.',
      errUdiseInvalid: 'કૃપા કરીને 11 અંકનો માન્ય UDISE કોડ દાખલ કરો.',
      errPassShort: 'પાસવર્ડ ઓછામાં ઓછા 6 અક્ષરોનો હોવો જોઈએ.',
      errPassMismatch: 'બંને પાસવર્ડ સરખા નથી.',
      errLoginFailed: 'UDISE કોડ અથવા પાસવર્ડ ખોટો છે. ફરી પ્રયાસ કરો.',
      errEmailConfirmOn: 'Supabase માં "Confirm email" ચાલુ છે. Authentication > Providers > Email માં જઈને તેને OFF કરો.',
      errAlreadyRegistered: 'આ UDISE કોડ પહેલેથી રજિસ્ટર છે. "શાળા લોગિન" ટૅબ વાપરો.',
      msgRegisterSuccess: 'શાળા રજિસ્ટ્રેશન સફળ થયું! તમારા વર્કસ્પેસમાં સ્વાગત છે.',
      msgLoginSuccess: 'સફળતાપૂર્વક લોગિન થયું.',
      msgLoggedOut: 'સુરક્ષિત રીતે લોગઆઉટ થયું.',
      logoutConfirmTitle: 'શાળા એકાઉન્ટ લોગઆઉટ કરવું છે?',
      logoutConfirmMsg: 'તમારો ડેટા તમારા UDISE કોડ હેઠળ સુરક્ષિત છે. તમે ગમે ત્યારે ફરી લોગિન કરી શકશો.',

      // Home Dashboard & Empty State Setup Checklist
      homeWelcomeEmpty: 'સ્વાગત છે! તમારી શાળાનું વર્કસ્પેસ તૈયાર છે',
      homeWelcomeEmptySub: 'કોઈ નમૂના ડેટા પહેલેથી ભરેલો નથી. નીચેના 5 સરળ પગલાં મુજબ શાળાની વિગત, ધોરણ, વિષય અને વિદ્યાર્થીઓ ઉમેરો.',
      homeWelcomeActive: 'શાળા ઓવરવ્યુ ડેશબોર્ડ',
      homeWelcomeActiveSub: 'GR વિદ્યાર્થીઓ, પરીક્ષા આયોજન, ગુણ એન્ટ્રી અને તૈયારીની લાઇવ સ્થિતિ.',
      setupChecklistTitle: 'પ્રારંભિક સેટઅપ ચેકલિસ્ટ',
      setupProgressLabel: 'પૂર્ણ',
      step1Title: '1. શાળાની પ્રોફાઇલ અને લોગો સેટ કરો',
      step1Desc: 'શાળાનું નામ, સરનામું, લોગો, આચાર્યની સહી અને શૈક્ષણિક વર્ષ દાખલ કરો.',
      step2Title: '2. સ્ટાફ, ધોરણ અને વિષયો ઉમેરો',
      step2Desc: 'શિક્ષકો, ધોરણ 9-12, પરીક્ષા કુલ ગુણ અને વિભાગ A-E નિયમો ગોઠવો.',
      step3Title: '3. GR રજિસ્ટરમાં વિદ્યાર્થીઓ ઉમેરો',
      step3Desc: 'એકવાર GR માં નામ નોંધવાથી પરીક્ષા બેઠક, પરિણામ અને રિપોર્ટ્સ આપમેળે તૈયાર થશે.',
      step4Title: '4. પરીક્ષા આયોજન કરો (વૈકલ્પિક)',
      step4Desc: 'પરીક્ષા ટાઇમટેબલ, બેન્ચ બેઠક વ્યવસ્થા, હોલ ટિકિટ અને નિરીક્ષણ ફરજ બનાવો.',
      step5Title: '5. વિભાગવાર ગુણ એન્ટ્રી શરૂ કરો',
      step5Desc: 'પ્રથમ સત્ર, દ્વિતીય સત્ર કે વાર્ષિક ગુણ દાખલ કરીને ગુણપત્રક અને વિશ્લેષણ મેળવો.',
      stepDone: 'પૂર્ણ',
      stepStart: 'ખોલો',

      // Home KPIs
      kpiStudents: 'ચાલુ વિદ્યાર્થીઓ',
      kpiStudentsSub: 'ડ્રાફ્ટ: {draft} | LC: {lc}',
      kpiClassesStaff: 'ધોરણ અને સ્ટાફ',
      kpiClassesStaffSub: '{staff} સ્ટાફ | {subjects} વિષયો',
      kpiMarksProgress: 'ગુણ એન્ટ્રી પ્રગતિ',
      kpiMarksProgressSub: '{entered} / {expected} એન્ટ્રી નોંધાયેલ',
      kpiExamReadiness: 'પરીક્ષા તૈયારી',
      kpiExamReadinessSub: '{plans} / 3 પરીક્ષા પ્લાન તૈયાર',

      // Home Cards
      catCardTitle: 'જાતિ અને જાતિવાર સંખ્યા (GR)',
      catCardSub: 'ચાલુ વિદ્યાર્થીઓની કેટેગરી મુજબ વિગત (જાતિવાર પરિણામ માટે)',
      boysShort: 'કુમાર',
      girlsShort: 'કન્યા',
      readinessCardTitle: 'મોડ્યુલ તૈયારી અને ઝડપી લિંક્સ',
      readinessCardSub: 'સીધા તે વિભાગમાં જવા માટે કોઈપણ કાર્ડ પર ક્લિક કરો.',
      readinessProfile: 'શાળાની પ્રોફાઇલ અને શૈક્ષણિક વર્ષ',
      readinessSubjects: 'ધોરણ x વિષય x પરીક્ષા નિયમો',
      readinessGr: 'ચાલુ વિદ્યાર્થી રજિસ્ટર (GR)',
      readinessExam: 'પરીક્ષા ટાઇમટેબલ અને બેઠક વ્યવસ્થા',
      readinessPin: '4-અંકનો આચાર્ય PIN લોક',
      statusReady: 'તૈયાર',
      statusPending: 'બાકી',
      statusOff: 'બંધ',
      statusOn: 'ચાલુ',

      // Common
      cancel: 'રદ કરો',
      confirm: 'હા, આગળ વધો',
      close: 'બંધ કરો',
      backToHome: 'હોમ પર પાછા જાઓ',
      phaseBadge: 'આગામી ફેઝ',
      phase2Label: 'ફેઝ 2 માં ઉમેરાશે',
      phase3Label: 'ફેઝ 3 માં ઉમેરાશે',
      phase4Label: 'ફેઝ 4 માં ઉમેરાશે',
      phase5Label: 'ફેઝ 5 માં ઉમેરાશે',
      phase6Label: 'ફેઝ 6 માં ઉમેરાશે',
      settingQuickAccount: 'ચાલુ શાળા સેશન (ફેઝ 1 ટેસ્ટ પેનલ)',
      settingQuickAccountDesc: 'સંપૂર્ણ શાળા પ્રોફાઇલ, લોગો, સહી, ગ્રેડ કટ-ઓફ, રિમાર્ક ટેમ્પ્લેટ્સ, PIN લોક અને JSON બેકઅપ ફેઝ 2 માં સક્રિય થશે.',
      btnSyncNow: 'ક્લાઉડ સિંક તપાસો',
      syncSuccessMsg: 'ક્લાઉડ કનેક્શન અને સિંક સફળતાપૂર્વક તપાસાયા.',
      syncFailMsg: 'ક્લાઉડ તપાસ નિષ્ફળ (લોકલ સ્ટોરેજ પર ઓફલાઇન કાર્ય ચાલુ છે).'
    }
  };

  let currentLang = 'en';
  try {
    const saved = localStorage.getItem(global.SS_CONFIG.LANG_STORAGE_KEY);
    if (saved === 'gu' || saved === 'en') currentLang = saved;
  } catch (e) { /* ignore */ }

  function getLang() {
    return currentLang;
  }

  function setLang(lang) {
    currentLang = lang === 'gu' ? 'gu' : 'en';
    document.documentElement.lang = currentLang;
    try {
      localStorage.setItem(global.SS_CONFIG.LANG_STORAGE_KEY, currentLang);
    } catch (e) { /* ignore */ }
  }

  function t(key, vars) {
    let str = (DICT[currentLang] && DICT[currentLang][key]) || DICT.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        str = str.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
      });
    }
    return str;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pickBi(enVal, guVal, fallback) {
    if (currentLang === 'gu') return (guVal && String(guVal).trim()) || (enVal && String(enVal).trim()) || fallback || '';
    return (enVal && String(enVal).trim()) || (guVal && String(guVal).trim()) || fallback || '';
  }

  document.documentElement.lang = currentLang;

  global.SS_I18N = { getLang, setLang, t, esc, pickBi };
})(window);
