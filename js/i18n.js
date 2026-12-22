/* ==========================================================================
   BILINGUAL DICTIONARY (GUJARATI DEFAULT + ENGLISH) — UNIFORM 0-9 NUMERALS
   ========================================================================== */
(function (global) {
  'use strict';

  const DICT = {
    gu: {
      appTitle: 'શાળા સંચાલન',
      appSubTitle: 'શાળા લોગિન અને ક્લાઉડ એકાઉન્ટ',
      sidebarSub: 'ઓફલાઇન શાળા અને પરિણામ પ્રણાલી',
      udiseLabel: 'UDISE',
      academicYear: 'શૈક્ષણિક વર્ષ',
      loadingWorkspace: 'શાળા વર્કસ્પેસ લોડ થઈ રહ્યું છે...',

      // Navigation (7 Modules)
      navHome: 'ડેશબોર્ડ',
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

      // Sidebar & Topbar Status
      syncSynced: 'ઓનલાઈન',
      syncSyncing: 'સિંક ચાલુ...',
      syncOffline: 'ઓફલાઈન',
      syncLocalOnly: 'લોકલ મોડ',
      btnSyncShort: 'હમણાં સિંક કરો',
      btnLogoutShort: 'લોગઆઉટ કરો',
      btnLogout: 'UDISE લોગઆઉટ',
      btnSwitchToCloud: 'શાળા લોગિન કરો',

      // Auth Screen
      authIntro: 'તમારી શાળાનો 11-અંકનો UDISE કોડ અને પાસવર્ડથી લોગિન કરો — દરેક શાળાનો ડેટા સંપૂર્ણ અલગ અને સુરક્ષિત રહેશે.',
      authLoginTab: 'શાળા લોગિન',
      authRegisterTab: 'નવું એકાઉન્ટ (Sign Up)',
      udiseInputLabel: 'શાળાનો UDISE કોડ (11 અંક)',
      udisePlaceholder: 'દા.ત., 24020100101',
      passwordLabel: 'પાસવર્ડ (ઓછામાં ઓછા 6 અક્ષર)',
      passwordPlaceholder: 'પાસવર્ડ દાખલ કરો',
      confirmPasswordLabel: 'પાસવર્ડ ફરી લખો',
      confirmPasswordPlaceholder: 'પાસવર્ડની ખાતરી કરો',
      schoolNameOptLabel: 'શાળાનું નામ (વૈકલ્પિક)',
      schoolNameOptPlaceholder: 'દા.ત., સરકારી માધ્યમિક શાળા',
      btnLogin: 'લોગિન કરો',
      btnRegister: 'નવું એકાઉન્ટ બનાવો',
      btnOfflineMode: 'લોગિન વિના ઓફલાઇન લોકલ મોડમાં વાપરો',
      offlineCaption: 'લોકલ મોડમાં ડેટા માત્ર આ જ ફોન/કોમ્પ્યુટરમાં રહેશે. ગમે ત્યાંથી ડેટા મેળવવા શાળા લોગિન વાપરો.',
      authOrDivider: 'OR',
      authSecurityBanner: '🔒 દરેક શાળાનો ડેટા Row-Level Security થી સુરક્ષિત છે — અન્ય કોઈ શાળા તમારો ડેટા જોઈ શકતી નથી.',
      errUdiseInvalid: 'કૃપા કરીને 11 અંકનો માન્ય UDISE કોડ દાખલ કરો.',
      errPassShort: 'પાસવર્ડ ઓછામાં ઓછા 6 અક્ષરોનો હોવો જોઈએ.',
      errPassMismatch: 'બંને પાસવર્ડ સરખા નથી.',
      errLoginFailed: 'UDISE કોડ અથવા પાસવર્ડ ખોટો છે. ફરી પ્રયાસ કરો.',
      errEmailConfirmOn: 'Supabase માં "Confirm email" ચાલુ છે. Authentication > Providers > Email માં તેને OFF કરો.',
      errAlreadyRegistered: 'આ UDISE કોડ પહેલેથી રજિસ્ટર છે. "શાળા લોગિન" ટૅબ વાપરો.',
      msgRegisterSuccess: 'શાળા રજિસ્ટ્રેશન સફળ થયું! તમારા વર્કસ્પેસમાં સ્વાગત છે.',
      msgLoginSuccess: 'સફળતાપૂર્વક લોગિન થયું.',
      msgOfflineEntered: 'ઓફલાઇન લોકલ મોડ શરૂ થયો.',
      msgLoggedOut: 'સુરક્ષિત રીતે લોગઆઉટ થયું.',
      logoutConfirmTitle: 'શાળા એકાઉન્ટ લોગઆઉટ કરવું છે?',
      logoutConfirmMsg: 'તમારો ડેટા સુરક્ષિત છે. તમે ગમે ત્યારે ફરી લોગિન કરી શકશો.',

      // Home Hero & Status Pills (Shala Pravas Style)
      heroSubtitle: 'શાળાની વિગત, સ્ટાફ, GR વિદ્યાર્થી યાદી, પરીક્ષા આયોજન અને પરિણામ સરળતાથી સંચાલિત કરો.',
      heroCtaSetup: 'માસ્ટર સેટઅપ ખોલો',
      chipOfflineReady: 'ઓફલાઈન કેશ તૈયાર',
      chipPinOff: 'PIN લોક બંધ',
      chipPinOn: 'PIN લોક ચાલુ',

      // Home KPIs
      kpiStudents: 'નોંધાયેલ વિદ્યાર્થીઓ',
      kpiStudentsEmpty: 'હજુ કોઈ વિદ્યાર્થી ઉમેરાયો નથી',
      kpiStudentsSub: 'ડ્રાફ્ટ: {draft} • LC: {lc}',
      kpiClassesStaff: 'ધોરણ અને સ્ટાફ',
      kpiClassesEmpty: 'હજુ ધોરણ કે શિક્ષક ઉમેરાયા નથી',
      kpiClassesStaffSub: 'શિક્ષકો: {staff} • વિષયો: {subjects}',
      kpiMarksProgress: 'ગુણ એન્ટ્રી પ્રગતિ',
      kpiMarksProgressSub: '{entered} / {expected} એન્ટ્રી નોંધાયેલ',
      kpiExamReadiness: 'પરીક્ષા તૈયારી',
      kpiExamReadinessSub: '{plans} / 3 પરીક્ષા પ્લાન તૈયાર',

      // Quick Actions (ઝડપી કાર્યો)
      quickActionsTitle: 'ઝડપી કાર્યો',
      qaAddStudent: 'વિદ્યાર્થી ઉમેરો (GR)',
      qaEnterMarks: 'વિભાગવાર ગુણ એન્ટ્રી',
      qaExamPlan: 'પરીક્ષા આયોજન',
      qaStaffSubject: 'સ્ટાફ અને વિષય',
      qaTimetable: 'ટાઇમટેબલ',
      qaReports: 'રિપોર્ટ્સ અને PDF',
      qaSettings: 'શાળા વિગત ભરો',

      // Setup Checklist
      setupChecklistTitle: 'પ્રારંભિક સેટઅપ ચેકલિસ્ટ',
      setupProgressLabel: 'પૂર્ણ',
      step1Title: '1. શાળાની પ્રોફાઇલ અને લોગો સેટ કરો',
      step1Desc: 'શાળાનું નામ, સરનામું, લોગો, આચાર્યની સહી અને શૈક્ષણિક વર્ષ દાખલ કરો.',
      step2Title: '2. સ્ટાફ, ધોરણ અને વિષયો ઉમેરો',
      step2Desc: 'શિક્ષકો, ધોરણ 9–12, પરીક્ષા કુલ ગુણ અને વિભાગ A–E નિયમો ગોઠવો.',
      step3Title: '3. GR રજિસ્ટરમાં વિદ્યાર્થીઓ ઉમેરો',
      step3Desc: 'એકવાર GR માં નામ નોંધવાથી પરીક્ષા બેઠક, પરિણામ અને રિપોર્ટ્સ આપમેળે તૈયાર થશે.',
      step4Title: '4. પરીક્ષા આયોજન કરો (વૈકલ્પિક)',
      step4Desc: 'પરીક્ષા ટાઇમટેબલ, બેન્ચ બેઠક વ્યવસ્થા, હોલ ટિકિટ અને નિરીક્ષણ ફરજ બનાવો.',
      step5Title: '5. વિભાગવાર ગુણ એન્ટ્રી શરૂ કરો',
      step5Desc: 'પ્રથમ સત્ર, દ્વિતીય સત્ર કે વાર્ષિક ગુણ દાખલ કરીને ગુણપત્રક અને વિશ્લેષણ મેળવો.',
      stepDone: 'પૂર્ણ',
      stepStart: 'ખોલો',

      // Main Sections Grid (એપના મુખ્ય વિભાગો)
      mainSectionsTitle: 'એપના મુખ્ય વિભાગો',
      mainSectionsSub: 'શાળા સંચાલન અને પરિણામના તમામ 7 વિભાગો ઓફલાઈન અને ક્લાઉડ સિંક સાથે ઉપલબ્ધ છે.',
      modStaffDesc: 'શિક્ષક યાદી, સહી, ધોરણ 9–12 પરીક્ષા ગુણ, વિભાગ A–E અને ટાઇમટેબલ.',
      modGrDesc: 'માસ્ટર GR રજિસ્ટર, ફોટો, ID કાર્ડ, બોનાફાઈડ, LC અને તારીજ.',
      modExamDesc: 'પરીક્ષા ટાઇમટેબલ, બેન્ચ બેઠક વ્યવસ્થા, સ્ટીકર, હોલ ટિકિટ અને નિરીક્ષણ.',
      modResultDesc: 'વિભાગવાર ગુણ એન્ટ્રી, ગુણપત્રક, પરીક્ષા સરખામણી, ઉપચાર અને જાતિવાર પરિણામ.',
      modReportsDesc: 'તમામ A4 PDF ગુણપત્રકો, માર્ક સ્લિપ, ID, LC અને Excel ડાઉનલોડ હબ.',
      modSettingDesc: 'શાળા પ્રોફાઈલ, લોગો, સહી, ગ્રેડ કટ-ઓફ, PIN લોક અને JSON બેકઅપ.',

      // Category Card
      catCardTitle: 'જાતિ અને જાતિવાર સંખ્યા (GR)',
      catCardSub: 'ચાલુ વિદ્યાર્થીઓની કેટેગરી મુજબ વિગત (જાતિવાર પરિણામ માટે)',
      boysShort: 'કુમાર',
      girlsShort: 'કન્યા',

      // Common
      cancel: 'રદ કરો',
      confirm: 'હા, આગળ વધો',
      close: 'બંધ કરો',
      backToHome: 'ડેશબોર્ડ પર પાછા જાઓ',
      phase2Label: 'ફેઝ 2 માં ઉમેરાશે',
      phase3Label: 'ફેઝ 3 માં ઉમેરાશે',
      phase4Label: 'ફેઝ 4 માં ઉમેરાશે',
      phase5Label: 'ફેઝ 5 માં ઉમેરાશે',
      phase6Label: 'ફેઝ 6 માં ઉમેરાશે',
      reportsDesc: 'સ્ટાફ, ટાઇમટેબલ, GR/ID/બોનાફાઇડ/LC, પરીક્ષા ફાઇલ અને પરિણામ માટે કેન્દ્રીય A4 PDF અને Excel ડાઉનલોડ હબ.',
      settingQuickAccount: 'ચાલુ શાળા સેશન (ફેઝ 1 ટેસ્ટ પેનલ)',
      settingQuickAccountDesc: 'સંપૂર્ણ શાળા પ્રોફાઇલ, લોગો, સહી, ગ્રેડ કટ-ઓફ, રિમાર્ક ટેમ્પ્લેટ્સ, PIN લોક અને JSON બેકઅપ ફેઝ 2 માં સક્રિય થશે.',
      btnSyncNow: 'ક્લાઉડ સિંક તપાસો',
      syncSuccessMsg: 'ક્લાઉડ કનેક્શન અને સિંક સફળતાપૂર્વક તપાસાયા.',
      syncFailMsg: 'ક્લાઉડ તપાસ નિષ્ફળ (લોકલ સ્ટોરેજ પર ઓફલાઇન કાર્ય ચાલુ છે).'
    },

    en: {
      appTitle: 'School Suite',
      appSubTitle: 'School Login & Cloud Account',
      sidebarSub: 'Offline School & Result System',
      udiseLabel: 'UDISE',
      academicYear: 'Academic Year',
      loadingWorkspace: 'Loading School Workspace...',

      // Navigation (7 Modules)
      navHome: 'Dashboard',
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

      // Sidebar & Topbar Status
      syncSynced: 'Online',
      syncSyncing: 'Syncing...',
      syncOffline: 'Offline',
      syncLocalOnly: 'Local Mode',
      btnSyncShort: 'Sync Now',
      btnLogoutShort: 'Logout',
      btnLogout: 'UDISE Logout',
      btnSwitchToCloud: 'School Login',

      // Auth Screen
      authIntro: 'Log in with your school 11-digit UDISE code and password — every school database stays completely private and isolated.',
      authLoginTab: 'School Login',
      authRegisterTab: 'New Account (Sign Up)',
      udiseInputLabel: 'School UDISE Code (11 Digits)',
      udisePlaceholder: 'e.g., 24020100101',
      passwordLabel: 'Password (Minimum 6 characters)',
      passwordPlaceholder: 'Enter password',
      confirmPasswordLabel: 'Confirm Password',
      confirmPasswordPlaceholder: 'Re-enter password',
      schoolNameOptLabel: 'School Name (Optional)',
      schoolNameOptPlaceholder: 'e.g., Government Secondary School',
      btnLogin: 'Login',
      btnRegister: 'Create Account',
      btnOfflineMode: 'Use Offline Local Mode without Login',
      offlineCaption: 'In local mode, data stays only on this phone/PC. Use School Login to access your data from anywhere.',
      authOrDivider: 'OR',
      authSecurityBanner: '🔒 Every school database is protected with Row-Level Security — no other school can view your data.',
      errUdiseInvalid: 'Please enter a valid 11-digit numeric UDISE code.',
      errPassShort: 'Password must be at least 6 characters long.',
      errPassMismatch: 'Passwords do not match.',
      errLoginFailed: 'Invalid UDISE code or password. Please try again.',
      errEmailConfirmOn: 'Supabase "Confirm email" is still ON. Turn it OFF under Authentication > Providers > Email.',
      errAlreadyRegistered: 'This UDISE code is already registered. Switch to School Login.',
      msgRegisterSuccess: 'School registered! Welcome to your clean workspace.',
      msgLoginSuccess: 'Logged in successfully.',
      msgOfflineEntered: 'Started Offline Local Mode.',
      msgLoggedOut: 'Logged out safely.',
      logoutConfirmTitle: 'Logout School Account?',
      logoutConfirmMsg: 'Your data is safely stored. You can log back in anytime.',

      // Home Hero & Status Pills
      heroSubtitle: 'Manage school profile, staff, GR student register, exam planning, and results effortlessly.',
      heroCtaSetup: 'Open Master Setup',
      chipOfflineReady: 'Offline Cache Ready',
      chipPinOff: 'PIN Lock Off',
      chipPinOn: 'PIN Lock Active',

      // Home KPIs
      kpiStudents: 'Registered Students',
      kpiStudentsEmpty: 'No students added yet',
      kpiStudentsSub: 'Drafts: {draft} • LC: {lc}',
      kpiClassesStaff: 'Classes & Staff',
      kpiClassesEmpty: 'No classes or teachers added yet',
      kpiClassesStaffSub: 'Teachers: {staff} • Subjects: {subjects}',
      kpiMarksProgress: 'Marks Progress',
      kpiMarksProgressSub: '{entered} / {expected} entries recorded',
      kpiExamReadiness: 'Exam Readiness',
      kpiExamReadinessSub: '{plans} / 3 exam plans ready',

      // Quick Actions
      quickActionsTitle: 'Quick Actions',
      qaAddStudent: 'Add Student (GR)',
      qaEnterMarks: 'Section-First Marks',
      qaExamPlan: 'Exam Planning',
      qaStaffSubject: 'Staff & Subject',
      qaTimetable: 'Time Table',
      qaReports: 'Reports & PDF',
      qaSettings: 'School Profile',

      // Setup Checklist
      setupChecklistTitle: 'Initial Setup Checklist',
      setupProgressLabel: 'completed',
      step1Title: '1. Complete School Profile & Branding',
      step1Desc: 'Set bilingual school name, address, logo, principal signature & academic year.',
      step2Title: '2. Add Staff, Classes & Subjects',
      step2Desc: 'Configure teachers, Classes 9–12, per-class exam totals, and inline Section A–E rules.',
      step3Title: '3. Add Students in GR Register',
      step3Desc: 'Enter active students once in GR to power Exam Seating, Result Entry, and Reports.',
      step4Title: '4. Plan an Exam (Optional)',
      step4Desc: 'Create exam timetable, visual bench seating, hall tickets, and invigilation duties.',
      step5Title: '5. Enter Section-First Marks',
      step5Desc: 'Record First Term, Second Term, or Annual marks to unlock marksheets & diagnostics.',
      stepDone: 'Done',
      stepStart: 'Open',

      // Main Sections Grid
      mainSectionsTitle: 'Main App Modules',
      mainSectionsSub: 'All 7 school management & result modules work offline-first with automatic cloud sync.',
      modStaffDesc: 'Staff directory, signatures, Classes 9–12 exam totals, inline Section A–E & Timetable.',
      modGrDesc: 'Master GR Register, photos, horizontal ID cards, Bonafide, LC & Tarij.',
      modExamDesc: 'Exam timetable, visual bench seating, desk stickers, hall tickets & invigilation.',
      modResultDesc: 'Section-first marks, marksheets, cross-exam comparison, diagnostics & category result.',
      modReportsDesc: 'Central A4 PDF & Excel download hub for marksheets, slips, IDs, LC & analytics.',
      modSettingDesc: 'School profile, logo, signatures, grade cut-offs, PIN lock & JSON backup.',

      // Category Card
      catCardTitle: 'Category & Gender Snapshot (GR)',
      catCardSub: 'Active students grouped by category (powers જાતિવાર પરિણામ)',
      boysShort: 'Boys',
      girlsShort: 'Girls',

      // Common
      cancel: 'Cancel',
      confirm: 'Confirm',
      close: 'Close',
      backToHome: 'Back to Dashboard',
      phase2Label: 'Scheduled for Phase 2',
      phase3Label: 'Scheduled for Phase 3',
      phase4Label: 'Scheduled for Phase 4',
      phase5Label: 'Scheduled for Phase 5',
      phase6Label: 'Scheduled for Phase 6',
      reportsDesc: 'Central A4 PDF & Excel (.xlsx/CSV) Download Hub across Staff, GR, Exam, and Result.',
      settingQuickAccount: 'Active School Session (Phase 1 Test Panel)',
      settingQuickAccountDesc: 'Full School Profile, Logo, Signatures, Grade Cut-offs, Remarks, PIN Lock & JSON Backup will be activated in Phase 2.',
      btnSyncNow: 'Test Cloud Sync Now',
      syncSuccessMsg: 'Cloud connection verified and synced.',
      syncFailMsg: 'Cloud check failed (working offline on localStorage).'
    }
  };

  let currentLang = 'gu';
  try {
    const saved = localStorage.getItem(global.SS_CONFIG.LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'gu') currentLang = saved;
  } catch (e) { /* ignore */ }

  function getLang() { return currentLang; }

  function setLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'gu';
    document.documentElement.lang = currentLang;
    try { localStorage.setItem(global.SS_CONFIG.LANG_STORAGE_KEY, currentLang); } catch (e) { /* ignore */ }
  }

  function t(key, vars) {
    let str = (DICT[currentLang] && DICT[currentLang][key]) || DICT.gu[key] || DICT.en[key] || key;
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
