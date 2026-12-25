/* ==========================================================================
   MODULE 15: BILINGUAL USER MANUAL (ગુજરાતી & ENGLISH SYSTEM GUIDE) — v2.8.0
   Works both on the Login/Sign-Up screen (pre-login modal) and inside the
   authenticated app (#manual) with Spacious Tiles, live search & GU/EN switch.
   Zero database footprint — 100% offline-ready.
   ========================================================================== */
(function (global) {
  'use strict';

  let viewMode = 'hub'; // 'hub' | 'chapter'
  let activeChapterId = 'start';
  let manualQuery = '';
  let hostEl = null;

  function ensureManualStyles() {
    if (document.getElementById('ss-unified-tiles-css')) {
      // Unified tile styles already present
    } else {
      const st = document.createElement('style');
      st.id = 'ss-unified-tiles-css';
      st.textContent =
        '.ss-ws-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 15px;border-radius:16px;background:linear-gradient(135deg,#1E3A5F 0%,#0F766E 100%);color:#FFFFFF;box-shadow:0 4px 14px rgba(30,58,95,0.14);}' +
        '.ss-ws-title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#FFFFFF;margin:0;line-height:1.25;min-width:0;}' +
        '.ss-ws-controls{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;}' +
        '.ss-ws-select{height:36px;border-radius:10px;border:none;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;min-width:140px;max-width:250px;cursor:pointer;}' +
        '.ss-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px;}' +
        '.ss-hub-tile{appearance:none;background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:18px;padding:22px 14px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:11px;cursor:pointer;transition:transform 0.16s ease,box-shadow 0.16s ease,border-color 0.16s ease;font-family:inherit;min-height:178px;width:100%;}' +
        '.ss-hub-tile:hover{transform:translateY(-3px);border-color:#1E3A5F;box-shadow:0 10px 24px rgba(30,58,95,0.10);}' +
        '.ss-hub-circle{width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:27px;line-height:1;box-shadow:0 6px 14px rgba(15,23,42,0.12);flex-shrink:0;}' +
        '.ss-hub-name{font-size:14.2px;font-weight:700;color:#1E3A5F;line-height:1.32;}' +
        '.ss-hub-pill{font-size:11.8px;font-weight:600;color:#0F766E;background:#F0FDFA;border:1px solid #CCFBF1;padding:3px 11px;border-radius:999px;}' +
        '@media (max-width:640px){.ss-ws-bar{padding:10px 12px;gap:8px;}.ss-ws-title.hide-mob{display:none;}.ss-ws-controls.full-mob{width:100%;}.ss-ws-controls.full-mob .ss-ws-select{flex:1;min-width:0;max-width:none;}}' +
        '@media (max-width:540px){.ss-hub-grid{grid-template-columns:repeat(2,1fr);gap:12px;}.ss-hub-tile{padding:16px 10px 14px;min-height:158px;gap:8px;}.ss-hub-circle{width:54px;height:54px;font-size:23px;}.ss-hub-name{font-size:13px;}.ss-hub-pill{font-size:11px;padding:2.5px 9px;}}';
      document.head.appendChild(st);
    }

    if (document.getElementById('ss-manual-inline-css')) return;
    const style = document.createElement('style');
    style.id = 'ss-manual-inline-css';
    style.textContent =
      '.mn-section{border:1px solid #E2E8F0;border-radius:14px;background:#FFFFFF;padding:14px 16px;}' +
      '.mn-sec-head{display:flex;align-items:center;gap:8px;font-size:14.5px;font-weight:700;color:#1E3A5F;margin:0 0 8px 0;}' +
      '.mn-list{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:13.3px;line-height:1.58;color:#334155;}' +
      '.mn-tip{margin-top:10px;padding:9px 12px;border-radius:10px;background:#F0FDFA;border-left:3.5px solid #0F766E;font-size:12.6px;color:#134E4A;line-height:1.5;}' +
      '.mn-search-box{display:flex;align-items:center;gap:8px;background:#FFFFFF;border:1.5px solid #CBD5E1;border-radius:14px;padding:6px 12px;}' +
      '.mn-search-box:focus-within{border-color:#0F766E;}' +
      '.mn-search-inp{flex:1;border:none;outline:none;background:transparent;font-family:inherit;font-size:13.8px;font-weight:600;color:#0F172A;height:32px;min-width:0;}' +
      '.mn-modal-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;}' +
      '.mn-step-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px;}' +
      '.mn-step-card{background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;}' +
      '.mn-step-num{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#1E3A5F;color:#FFFFFF;font-size:12px;font-weight:700;margin-bottom:5px;}';
    document.head.appendChild(style);
  }

  /* ==========================================================================
     COMPLETE BILINGUAL CHAPTER CATALOG (GUJARATI + ENGLISH)
     ========================================================================== */
  const CHAPTERS = [
    {
      id: 'start',
      icon: '🚀',
      color: '#1E3A5F',
      route: 'setting',
      titleGu: 'શરૂઆત અને લોગિન',
      titleEn: 'Getting Started & Login',
      pillGu: 'UDISE • સેટઅપ • PWA',
      pillEn: 'UDISE • Setup • PWA',
      sections: [
        {
          icon: '🔐',
          hGu: '1. 11-અંકના UDISE કોડથી એકાઉન્ટ અને લોગિન',
          hEn: '1. Sign Up & Login with 11-Digit UDISE Code',
          pointsGu: [
            'આ સિસ્ટમનો ઉપયોગ કરવા માટે શાળાનું UDISE લોગિન ફરજિયાત છે જેથી દરેક શાળાનો ડેટા ક્લાઉડમાં સુરક્ષિત અને અલગ (Row-Level Security) રહે.',
            'પ્રથમ વખત વાપરતી વખતે "નવું એકાઉન્ટ (Sign Up)" ટેબ પર ક્લિક કરો → શાળાનો 11-અંકનો UDISE કોડ, શાળાનું નામ અને ઓછામાં ઓછા 6 અક્ષરનો પાસવર્ડ નાખી એકાઉન્ટ બનાવો.',
            'એકવાર લોગિન કર્યા પછી એપ તમારા ફોન કે કોમ્પ્યુટરમાં ઓફલાઇન પણ ખુલશે; ઇન્ટરનેટ મળતાં જ બધા ફેરફારો આપમેળે ક્લાઉડ (Supabase) માં સિંક થઈ જશે.',
            'જો તમે ફોન અને સ્કૂલ કોમ્પ્યુટર બંને પર એક જ UDISE થી લોગિન કરો, તો ટોચ પરનું "🔄 હમણાં સિંક કરો" બટન દબાવી તરત તાજો ડેટા મેળવી શકાય.'
          ],
          pointsEn: [
            'A school UDISE login is required to use the suite so every school\'s records stay isolated and protected under Row-Level Security.',
            'First time: tap "Sign Up", enter your 11-digit UDISE code, optional school name, and a password (min 6 characters).',
            'Once logged in, the app works offline-first — entries save immediately on your device and auto-sync to Supabase cloud as soon as signal returns.',
            'Using the same UDISE on phone and school PC keeps both devices in sync; tap the top sync pill anytime to refresh immediately.'
          ],
          tipGu: '💡 પ્રથમ 5 મિનિટનો શ્રેષ્ઠ ક્રમ: ① સેટિંગ (શાળા નામ, લોગો, સહી) → ② સ્ટાફ અને વિષય (સ્ટાફ, ધોરણ, વિષયો) → ③ GR રજિસ્ટર (વિદ્યાર્થી ઉમેરો) → ④ દૈનિક હાજરી શરૂ કરો.',
          tipEn: '💡 Best 5-minute first-time setup order: ① Settings (School Profile, Logo & Signature) → ② Staff & Subject (Staff, Classes, Subjects) → ③ GR Register (Add Students) → ④ Start Daily Attendance.'
        },
        {
          icon: '📲',
          hGu: '2. મોબાઇલ / PC પર એપ ઇન્સ્ટોલ (PWA) અને ઓટો-અપડેટ',
          hEn: '2. Install as Mobile / PC App (PWA) & Auto-Update',
          pointsGu: [
            'Chrome અથવા Edge બ્રાઉઝરમાં મેનુ (⋮) ખોલી "Install App" અથવા "Add to Home Screen" પસંદ કરો — એપ હોમ સ્ક્રીન પર સીધી ખુલશે.',
            'નવું અપડેટ આવે ત્યારે સ્ક્રીનની નીચે "✨ નવું અપડેટ તૈયાર છે! [🔄 અપડેટ કરો]" બાર દેખાશે — ક્લિક કરતા જ ડેટા ગુમાવ્યા વિના નવું વર્ઝન લોડ થઈ જશે.',
            'સેટિંગ → PIN લોક, સિંક અને બેકઅપમાં પણ "🔄 તાજું અપડેટ લોડ કરો (Force Refresh)" બટન ઉપલબ્ધ છે.'
          ],
          pointsEn: [
            'Open browser menu (⋮) → "Install App" / "Add to Home Screen" to run it like a native app on phone or desktop.',
            'When a new version ships, a floating "✨ New app update ready!" pill appears at the bottom — tap Reload to update without losing any data.',
            'You can also trigger a clean refresh anytime from Settings → PIN, Sync, Backup & Year → Force Refresh.'
          ]
        }
      ]
    },
    {
      id: 'gr',
      icon: '🗂️',
      color: '#0F766E',
      route: 'gr',
      titleGu: 'GR રજિસ્ટર અને APAAR',
      titleEn: 'GR Register, APAAR & Divyang',
      pillGu: 'બલ્ક Excel • LC • તારીજ',
      pillEn: 'Bulk Excel • LC • Tarij',
      sections: [
        {
          icon: '👨‍🎓',
          hGu: '1. વિદ્યાર્થી ઉમેરવા, ડ્રાફ્ટ અને બલ્ક Excel આયાત',
          hEn: '1. Adding Students, Drafts & Bulk Excel Import',
          pointsGu: [
            '"➕ નવો વિદ્યાર્થી" દ્વારા 8-વિભાગના ફોર્મમાં વિગતો ભરો. જો અમુક કાગળો બાકી હોય તો "📝 ડ્રાફ્ટ સાચવો" વાપરો — બાકી વિગતો માટે 1-ટેપ WhatsApp રિમાઇન્ડર બટન મળી જશે.',
            'એકસાથે ઘણા વિદ્યાર્થીઓ ઉમેરવા "📥 બલ્ક Excel ઉમેરો" પર ક્લિક કરી ભરેલો નમૂના Excel ડાઉનલોડ કરો, વિગતો ભરો અને અપલોડ કરો.',
            'અગાઉના Offline GR Webapp નો JSON બેકઅપ સીધો "📤 GR રિસ્ટોર / Offline GR" દ્વારા ફોટા સાથે આયાત કરી શકાય છે.'
          ],
          pointsEn: [
            'Use "+ New Student" for the 8-section admission form. Incomplete entries can be saved as Drafts with 1-tap WhatsApp missing-document reminders.',
            'To onboard a full class fast, tap "Bulk Excel Add", download the pre-filled sample Excel, fill student rows, and upload.',
            'Legacy Offline GR JSON backups (including student photos) import directly via "GR Restore / Import" without touching other modules.'
          ]
        },
        {
          icon: '🪪',
          hGu: '2. ID તફાવત એલર્ટ, APAAR સંમતિ PDF અને ફિલ્ટર Excel',
          hEn: '2. ID Mismatch Alerts, APAAR Consent PDF & Filtered Excel',
          pointsGu: [
            'વિભાગ 3 માં જો વિદ્યાર્થીનું નામ કે જન્મ તારીખ GR કરતા ઓળખ કાર્ડમાં અલગ હોય, તો "⚠️ ID તફાવત" ચિપ તરત જ એવા બધા વિદ્યાર્થીઓ અલગ તારવી આપે છે.',
            '"🪪 APAAR સંમતિ PDF" બટનથી આખા વર્ગના (અથવા માત્ર APAAR બાકી હોય તેવા) વિદ્યાર્થીઓના 1-પેજ વાલી સંમતિ / અસંમતિ ફોર્મ સીધા ડાઉનલોડ કરો.',
            'ધોરણ, વર્ગ, જાતિ, કેટેગરી અને યોજના (BPL/AAY, NCC/NSS, મફત સાયકલ, APAAR/PEN બાકી, ID તફાવત) ફિલ્ટર લગાવી "📊 આ યાદી Excel" થી માત્ર પસંદ કરેલા વિદ્યાર્થીઓનું જ Excel મેળવો.'
          ],
          pointsEn: [
            'If Official ID Name or DOB differs from GR records, the "⚠️ ID Mismatch" filter highlights all students needing correction for APAAR/UDISE+.',
            'Tap "APAAR Consent PDF" to download 1-page-per-student Parental Consent / Opt-Out forms for a whole class, single student, or blank print.',
            'Combine Standard, Gender, Category, and Scheme/Audit filters (BPL/AAY, NCC/NSS, Free Bicycle, Missing APAAR/PEN) and tap "Export List Excel" to export only the filtered rows.'
          ]
        },
        {
          icon: '📤',
          hGu: '3. LC, દિવ્યાંગ (CWSN), આવક-જાવક અને GR તારીજ',
          hEn: '3. LC Lifecycle, Divyang (CWSN), Inward-Outward & Tarij',
          pointsGu: [
            'કોઈપણ વિદ્યાર્થીના કાર્ડ પર "📤 LC આપો" દબાવી તારીખ અને કારણ નોંધતા જ દ્વિભાષી A4 LC PDF તૈયાર થાય છે અને તારીજ આપમેળે અપડેટ થાય છે. ભૂલથી LC અપાઈ જાય તો "↩️ પરત ચાલુ" થી રદ કરી શકાય.',
            '"♿ દિવ્યાંગ (CWSN)" ટેબમાં UDID, દિવ્યાંગતા %, સાધન સહાય અને બોર્ડ પરીક્ષા લહિયા સહાયની નોંધ રાખી PDF/Excel મેળવી શકાય.',
            '"📋 તારીજ" માં 31 જુલાઈ અથવા આજ સુધીની તારીજ, ધોરણવાર અને જાતિવાર સંખ્યા આપમેળે ગણાય છે.'
          ],
          pointsEn: [
            'Tapping "Issue LC" on any student records leaving details, generates a bilingual A4 LC PDF, and updates Tarij automatically; "Revert LC" restores the student if needed.',
            'Track UDID, disability %, assistive aids, and exam writer requirements under the "Divyang (CWSN)" tab with PDF/Excel exports.',
            'Inward–Outward and GR Tarij auto-reconcile active student strength against opening + admissions − reductions.'
          ]
        }
      ]
    },
    {
      id: 'att_cls',
      icon: '✅',
      color: '#15803D',
      route: 'attendance',
      titleGu: 'દૈનિક હાજરી અને ક્લાસ હબ',
      titleEn: 'Attendance & Class Hub',
      pillGu: '1-ટેપ P/A/L • પ્રોક્સી લિંક',
      pillEn: '1-Tap P/A/L • Proxy Link',
      sections: [
        {
          icon: '✅',
          hGu: '1. વિદ્યાર્થી દૈનિક હાજરી, માસિક રજીસ્ટર અને એલર્ટ',
          hEn: '1. Daily Roll Call, Monthly Matrix & Parent Alerts',
          pointsGu: [
            'સવારે "દૈનિક હાજરી" ખોલતા જ સીધી આજની હાજરી ખુલે છે — "બધા હાજર (All P)" દબાવી માત્ર ગેરહાજર વિદ્યાર્થીને A અથવા L કરો.',
            'સુરક્ષા નિયમ: પાછલી તારીખો માત્ર જોવા માટે (Look-Only) હોય છે અને શાળા સમય પૂર્ણ થયા બાદ આજની હાજરી આપમેળે લોક થાય છે. રવિવારે ખાસ શાળા ચાલુ હોય તો "રજા કેલેન્ડર" માં SPECIAL_WORKING ઉમેરો.',
            '"ગેરહાજર / સિંક" ટેબમાં < 75% અથવા સતત 3+ દિવસ ગેરહાજર વિદ્યાર્થીઓ માટે 1-ટેપ WhatsApp વાલી સૂચના અને ગુણપત્રકમાં હાજરી સિંક કરવાનું બટન છે.'
          ],
          pointsEn: [
            'Daily Attendance opens straight into roll call — tap "Mark All P" and toggle only absent/on-leave students (A / L).',
            'Data integrity lock: past dates are look-only and today locks after school bell end time. For special working Sundays, add SPECIAL_WORKING under Holidays.',
            'Use "Alerts & Sync" for <75% / 3+ day absence WhatsApp parent alerts and 1-click attendance sync to Result Marksheets.'
          ]
        },
        {
          icon: '🔄',
          hGu: '2. સ્ટાફ હાજરી → 1-ટેપ ઓટો-પ્રોક્સી (અવેજી) બ્રિજ',
          hEn: '2. Staff Muster → 1-Tap Auto-Proxy Bridge',
          pointsGu: [
            '"સ્ટાફ હાજરી" ટેબમાં કોઈપણ શિક્ષકને CL / ML / EL / OD / AB નોંધતા જ ઉપર "🔄 આજની અવેજી (Proxy) ગોઠવો" બેનર દેખાશે.',
            'તેના પર ક્લિક કરતા જ સીધું આજની તારીખ અને ગેરહાજર શિક્ષકો સાથે ઓટો-પ્રોક્સી ટેબલ તૈયાર થઈ જશે — જેને 1 ક્લિકમાં સેવ, PDF અથવા સ્ટાફ WhatsApp ગ્રુપમાં શેર કરી શકાય.'
          ],
          pointsEn: [
            'Marking any teacher as CL / ML / EL / OD / AB in Staff Muster immediately shows the "Arrange Auto-Proxy" banner.',
            'One tap jumps directly to Timetable → Auto-Proxy with today\'s date and those absent teachers pre-selected and proxy periods auto-generated for Save, PDF, or WhatsApp share.'
          ]
        },
        {
          icon: '🏫',
          hGu: '3. ક્લાસ મેનેજમેન્ટ હબ (Context-Aware Jumps)',
          hEn: '3. Class Management Hub (Context-Aware Jumps)',
          pointsGu: [
            'કોઈપણ વર્ગની ટાઇલ ખોલીને ત્યાંથી જ રોલ નંબર ગોઠવણી, વર્ગ નોંધ, વર્ગ ગ્રેડિંગ અને વર્ગ સમયપત્રક જોઈ શકાય.',
            'વર્ગની અંદરથી "દૈનિક હાજરી લો", "ચાલુ માસ હાજરી %", "પરિણામ ખોલો" અથવા "સમયપત્રક સુધારો" દબાવતા સીધું એ જ વર્ગ સાથે સંબંધિત વિભાગ ખુલે છે.'
          ],
          pointsEn: [
            'Tap any class tile to inspect its roster, assign roll numbers, log class notes, rate class performance, and preview the class timetable.',
            'Every jump button inside a class workspace opens Attendance, Result Ledger, Timetable, or Reports pre-selected to that exact class.'
          ]
        }
      ]
    },
    {
      id: 'staff_tt',
      icon: '👨‍🏫',
      color: '#0369A1',
      route: 'staff',
      titleGu: 'સ્ટાફ, વિષય અને ટાઇમટેબલ',
      titleEn: 'Staff, Subjects & Timetable',
      pillGu: 'પ્રોફાઈલ • રજા • ટાઇમટેબલ',
      pillEn: 'Profiles • Leaves • Proxy',
      sections: [
        {
          icon: '👨‍🏫',
          hGu: '1. સ્ટાફ પ્રોફાઈલ, રજા, વળતર રજા અને તાલીમ',
          hEn: '1. Staff Profiles, Leaves, Comp-Off & Trainings',
          pointsGu: [
            'સ્ટાફ પ્રોફાઈલમાં શિક્ષકની સંપૂર્ણ સેવા વિગતો, ફોટો અને ડિજિટલ સહી સેવ કરો.',
            '"રજા & વળતર રજા" માં CL/ML/EL/CO અરજીઓ નોંધી A4 અરજી PDF બનાવો અને "🔄" બટનથી સીધી સ્ટાફ હાજરીમાં સિંક કરો અથવા "⚡ પ્રોક્સી" થી અવેજી ગોઠવો.',
            'રજાના દિવસે કરેલી સરકારી કામગીરી માટે "વળતર રજા (Comp-Off)" જમા કરી શકાય.'
          ],
          pointsEn: [
            'Store full service details, passport photo, and digital signature for every staff member.',
            'Log CL/ML/EL/CO leaves, generate A4 Leave Application PDFs, sync to Staff Muster, or jump straight to Auto-Proxy for that leave date.',
            'Track holiday-duty Comp-Off (વળતર રજા) credits and staff training records with certificates.'
          ]
        },
        {
          icon: '📅',
          hGu: '2. ધોરણ–વિષય મેપિંગ (A–E) અને ઓટો ટાઇમટેબલ',
          hEn: '2. Class–Subject Mapping (A–E) & Timetable Generator',
          pointsGu: [
            '"ધોરણ અને ગુણ" માં ધોરણ 9–12 ના વર્ગો અને પરીક્ષાના કુલ ગુણ ગોઠવો; "વિષયો & A–E" માં દરેક વર્ગના વિષયો, શિક્ષક અને વિભાગ A–E ના ગુણ મેપ કરો.',
            '"ટાઇમટેબલ & પ્રોક્સી" માં શાળાનો સમય (સોમ–શુક્ર 8 તાસ, શનિવાર 5 તાસ) સેટ કરી 1-ક્લિક ઓટો ટાઇમટેબલ જનરેટ કરો — સિસ્ટમ શિક્ષક ક્લેશ આપમેળે ચકાસે છે.'
          ],
          pointsEn: [
            'Configure classes & default exam totals under "Classes & Marks", then map subjects, teachers, and Section A–E blueprints under "Subjects & A–E".',
            'Set bell timings (Mon–Fri 8 periods, Sat 5 periods) and generate clash-free weekly timetables automatically.'
          ]
        }
      ]
    },
    {
      id: 'exam_res',
      icon: '🏆',
      color: '#2563EB',
      route: 'result',
      titleGu: 'પરીક્ષા, પરિણામ અને OMR',
      titleEn: 'Exam, Result & OMR',
      pillGu: 'બેઠક • ગુણ • નિદાન • OMR',
      pillEn: 'Seating • Marks • OMR',
      sections: [
        {
          icon: '📝',
          hGu: '1. પરીક્ષા આયોજન (સંપૂર્ણપણે સ્વતંત્ર)',
          hEn: '1. Exam Planning (Independent Module)',
          pointsGu: [
            'ઉપરથી પરીક્ષા સત્ર (પ્રથમ સત્ર / દ્વિતીય સત્ર / વાર્ષિક) પસંદ કરો.',
            '5 ટાઇલ્સ: ① સમયપત્રક (રવિવાર આપમેળે છોડીને), ② વિઝ્યુઅલ બેન્ચ બેઠક વ્યવસ્થા (મિશ્ર ધોરણ + ક્લિક-ટુ-સ્વેપ), ③ સ્માર્ટ નિરીક્ષણ ફરજ (વિષય શિક્ષકને તે રૂમમાં ટાળીને), ④ પેપર ચકાસણી સમયપત્રક (રવિવાર બાદ), ⑤ રૂમવાર હાજરી અને ઉત્તરવહી બંડલ.'
          ],
          pointsEn: [
            'Select First Term, Second Term, or Annual at the top.',
            '5 Tiles cover: ① Sunday-skipping Timetable, ② Mixed-class Bench Seating with click-to-swap, ③ Smart Invigilation avoiding subject teachers, ④ Paper Checking schedule, and ⑤ Room Attendance & Answer Bundles.'
          ]
        },
        {
          icon: '🏆',
          hGu: '2. પરિણામ એન્ટ્રી, નિદાન અને OMR SnapGrade',
          hEn: '2. Section-First Marks, Diagnostics & OMR SnapGrade',
          pointsGu: [
            'ગુણ એન્ટ્રીમાં 0.5 ગુણ માન્ય છે; ખાલી બોક્સ = બાકી, 0 = શૂન્ય, AB = ગેરહાજર. Enter દબાવી ઝડપથી નીચેની હરોળમાં જઈ શકાય.',
            '"✨ ઓટો-નોંધ ભરો" બટન વિદ્યાર્થીના મજબૂત અને નબળા વિભાગ મુજબ આપમેળે ગુજરાતી/અંગ્રેજી નોંધ ભરી આપે છે.',
            '"નિદાન અને ઉપચાર" માં વિભાગ A–E મુજબ નબળા વિદ્યાર્થીઓની ઉપચાર (Remedial) યાદી અને "જાતિવાર પરિણામ" માં GR આધારિત પત્રક તૈયાર મળે છે.',
            '"📷 OMR SnapGrade" માં એકમ કસોટીની MCQ OMR શીટ બનાવી કેમેરાથી સ્કેન અથવા ઝડપી મેન્યુઅલ ગ્રેડિંગ કરી શકાય.'
          ],
          pointsEn: [
            'Marks entry supports 0.5 steps, Blank vs 0 vs AB distinction, and Enter/ArrowDown rapid navigation.',
            '"Auto-Fill Remarks" inserts personalized Gujarati/English feedback using each student\'s strongest and weakest sections.',
            'Diagnostics builds Section A–E mastery bars & remedial priority lists; Category Result auto-generates official caste/gender result tables.',
            'OMR SnapGrade prints blank/pre-filled MCQ sheets and grades unit tests via camera scan or quick entry.'
          ]
        }
      ]
    },
    {
      id: 'finance',
      icon: '💰',
      color: '#D97706',
      route: 'finance',
      titleGu: 'હિસાબ, બિલ અને ડેડસ્ટોક',
      titleEn: 'Finance, Bills & Dead Stock',
      pillGu: '૩ ખાતા • ગ્રાન્ટ • DSR/SSA',
      pillEn: '3 Accounts • Grants • DSR',
      sections: [
        {
          icon: '📒',
          hGu: '1. ત્રણ ખાતા (Zero-Overlap) અને અવિનાશી રોજમેળ',
          hEn: '1. Three Separate Accounts & Immutable Cashbook',
          pointsGu: [
            'રોકડ (Cash), આચાર્ય ખાતું (Principal) અને SMC ખાતું — ત્રણેયના બેલેન્સ એક જ સચોટ લેજરમાંથી પૈસા-લેવલ ગણતરીથી ગણાય છે.',
            'શરૂઆતમાં "સારાંશ & PDF" → "🏁 1 એપ્રિલ ઉઘડતી સિલક" સેટ કરો. બેંકમાંથી રોકડ ઉપાડવા હંમેશા "⇄ કોન્ટ્રા" વાપરો જેથી આવક-ખર્ચ ડબલ ન ગણાય.',
            'નોંધાયેલ વાઉચર ડિલીટ થતા નથી — ભૂલ સુધારવા "↩ રિવર્સ" વાપરો જેથી ઓડિટ વાઉચર ક્રમ સળંગ રહે.'
          ],
          pointsEn: [
            'Cash, Principal Account, and SMC Account share one integer-paise ledger with zero double counting or overlap.',
            'Set 1 April opening balances first. Always use "Contra Transfer" for bank-to-cash withdrawals so total income/expense never inflates.',
            'Posted vouchers are audit-immutable — use "Reverse" to correct any mistake while keeping voucher numbering intact.'
          ]
        },
        {
          icon: '🧾',
          hGu: '2. ગ્રાન્ટ, બિલ વોલ્ટ, દાતા અને DSR/SSA ડેડસ્ટોક',
          hEn: '2. Grants, Bill Vault, Donors & DSR/SSA Dead Stock',
          pointsGu: [
            'બિલ વોલ્ટમાં વેપારી બિલ ઉમેરીને એક અથવા એકથી વધુ ગ્રાન્ટમાંથી (Split-Grant) ચૂકવી શકાય; ઓવરપેમેન્ટ અને ડુપ્લિકેટ બિલ આપમેળે અટકે છે.',
            'દાતા રજીસ્ટરમાં રોકડ દાન સીધું રોજમેળમાં અને વસ્તુ દાન રોજમેળને અસર કર્યા વિના સીધું ડેડસ્ટોકમાં નોંધાય છે.',
            'ડેડસ્ટોકમાં શાળા DSR અને સમગ્ર શિક્ષા SSA રજીસ્ટર, શરૂઆતની સિલક ગ્રિડ, Excel આયાત, ભૌતિક ખરાઈ પ્રમાણપત્ર, રૂમ કાર્ડ અને SMC ઠરાવ સાથે રાઇટ-ઓફ પેક PDF તૈયાર થાય છે.'
          ],
          pointsEn: [
            'Record bills in Bill Vault and pay from one or multiple grants (Split-Grant); duplicates and overpayments are blocked automatically.',
            'Cash donations auto-post to the Cashbook; In-Kind gifts add straight to Dead Stock with zero cash impact.',
            'Manage both School DSR and SSA registers with Opening Grid, Excel Import, Physical Verification Certificate, Room Cards, 31-March Tarij & Write-Off DEO Pack PDFs.'
          ]
        }
      ]
    },
    {
      id: 'comm_tour',
      icon: '🚌',
      color: '#7C3AED',
      route: 'tour',
      titleGu: 'સમિતિ, પ્રવાસ અને આચાર્ય',
      titleEn: 'Committees, Tours & Principal',
      pillGu: 'SMC • ૧૯-મુદ્દા પ્રવાસ • નોટિસ',
      pillEn: 'SMC • 19-Pt Tour • Desk',
      sections: [
        {
          icon: '🚌',
          hGu: '1. શાળા પ્રવાસ (7-ટાઇલ સંપૂર્ણ પ્રવાસ મેનેજમેન્ટ)',
          hEn: '1. Shala Pravas (7-Tile Complete Tour Suite)',
          pointsGu: [
            'નવો પ્રવાસ બનાવી 7 ટાઇલ્સ દ્વારા સંચાલન કરો: ① વિગત અને પ્રતિદિન રૂટ (જૂના પ્રવાસની "📋 કોપી" પણ થઈ શકે), ② GR માંથી વિદ્યાર્થી પસંદગી + મેન્યુઅલ ઉમેરો (ઓટો ઉંમર, 15:1 શિક્ષક પ્રમાણ અને મહિલા એસ્કોર્ટ ચકાસણી), ③ બસ અને ઓટો-સીટ (ટચ-ટુ-સ્વેપ + 18-Up સીટ સ્ટીકર્સ PDF).',
            '④ ૧૯-મુદ્દા સત્તાવાર DEO મંજૂરી ફાઈલ PDF (તા.૨૪/૧૦/૨૦૨૪ પરિપત્ર મુજબ ફોરવર્ડીંગ લેટર, પરિશિષ્ટ-૧, અલગ પેજ પ્રમાણપત્રો, SMC ઠરાવ, પોલીસ અને RTO પત્રો, 2-Up વાલી સંમતિ, ટિકિટ ઉંમર યાદી).',
            '⑤ ઓફલાઇન QR સાથે વિદ્યાર્થી/સ્ટાફ/ડ્રાઇવર સુરક્ષા ID કાર્ડ PDF (વાલી નંબર પ્રાઇવસી ટોગલ) અને કેમેરા/GR હેડકાઉન્ટ, ⑥ 6 WhatsApp બ્રોડકાસ્ટ સંદેશા + ડાઉનલોડેબલ PNG વાલી કાર્ડ, ⑦ પ્રવાસ હિસાબ, 6 ફોટા અને પૂર્ણતા અહેવાલ PDF.'
          ],
          pointsEn: [
            'Create or duplicate a tour and manage all 7 tiles: ① Details & Day-to-Day Route, ② GR-linked + Manual Student/Staff Roster (auto age, 15:1 ratio & mandatory Lady Escort alert), ③ Buses, Auto-Seating (tap-to-swap) & 18-Up Seat Stickers PDF.',
            '④ Official 19-Point DEO Approval Pack PDF (GR 24/10/2024: Forwarding Letter, Parishisht-1 with auto page numbers, 4 separate certificates, SMC Tharaav, Police & RTO letters, 2-Up Consents, Budget & Age List).',
            '⑤ Offline-QR Student/Staff/Driver Safety ID Cards PDF (with parent mobile privacy toggle) & Headcount, ⑥ 6 WhatsApp Broadcasts + PNG Student Trip Cards, ⑦ Post-Trip Accounts, Excel, 6 Compressed Photos & Completion Pack PDF.'
          ]
        },
        {
          icon: '🤝',
          hGu: '2. સમિતિ અને સભા (SMC, બાળ સમિતિ, PTA) & આચાર્ય વિભાગ',
          hEn: '2. Committees (SMC, Bal Samiti, PTA) & Principal Desk',
          pointsGu: [
            'સમિતિઓમાં SSA મુજબ SMC રચના, લોક/અનલોક, સત્તાવાર ઠરાવ બુક PDF, 8 તૈયાર બાળ સમિતિઓ (બેજ અને પ્રશસ્તિ પત્ર PDF સહિત) અને વાલી સભા (PTA) મેનેજ થાય છે.',
            'આચાર્ય વિભાગની 6 ટાઇલ્સમાં નિરીક્ષણ બ્રીફ PDF, 4 પ્રકારની સત્તાવાર નોટિસ (શિક્ષક/શાળા/વર્ગ/વાલી), આવક–જાવક પત્રો, મુલાકાતી રજીસ્ટર, સ્ટાફ મૂવમેન્ટ રજીસ્ટર, સ્ટાફ સભા અને લોગબુક છે.'
          ],
          pointsEn: [
            'Committees covers SSA-compliant SMC structure & lock, official Resolution Book PDFs, 8 Bal Samitis (with registers, badges & certificates), and Parent Meetings (PTA).',
            'Principal Desk organizes 6 tiles: Executive Inspection Brief PDF, 4-type Official Notices, Inward/Outward Letters, Visitor & Staff Movement Registers, Staff Meetings, and Daily Logbook.'
          ]
        }
      ]
    },
    {
      id: 'rep_sec',
      icon: '📄',
      color: '#BE123C',
      route: 'reports',
      titleGu: 'રિપોર્ટ્સ, શોધ અને સુરક્ષા',
      titleEn: 'Reports, Search & Security',
      pillGu: '9 રિપોર્ટ્સ • PIN • બેકઅપ',
      pillEn: '9 Reports • PIN • Backup',
      sections: [
        {
          icon: '📄',
          hGu: '1. રિપોર્ટ્સ હબ (9 વિભાગ) અને હોમ ગ્લોબલ શોધ',
          hEn: '1. Central Reports Hub (9 Categories) & Home Global Search',
          pointsGu: [
            'તમામ A4 PDF અને Excel ડાઉનલોડ "📄 રિપોર્ટ્સ" માં 9 ટાઇલ્સ (પરિણામ, પરીક્ષા, GR, ટાઇમટેબલ, હિસાબ, હાજરી/આચાર્ય, સમિતિ, પ્રવૃત્તિ/OMR અને શાળા પ્રવાસ) હેઠળ એક જ જગ્યાએ મળે છે.',
            'હોમ સ્ક્રીન પરના "🔍 ઝડપી શોધ" બોક્સમાં GR નં. (ગુજરાતી કે અંગ્રેજી અંકમાં), નામ, મોબાઈલ, PEN, APAAR, બિલ કે પત્ર લખતા જ તરત કોલ, WhatsApp, એડિટ અને રિપોર્ટ બટનો મળી જાય છે.'
          ],
          pointsEn: [
            'All A4 PDFs and Excel workbooks live centrally in the 9-tile Reports Hub (Result, Exam, GR, Timetable, Finance, Attendance/Principal, Committees, Activities/OMR, and School Tours).',
            'Type any GR No. (Gujarati or English digits), name, mobile, PEN, APAAR, bill, or letter in Home Global Search for instant Quick View, Call, WhatsApp, Edit, and Reports.'
          ]
        },
        {
          icon: '🔐',
          hGu: '2. 4-અંકનો આચાર્ય PIN લોક, બેકઅપ અને નવું શૈક્ષણિક વર્ષ',
          hEn: '2. 4-Digit Principal PIN, JSON Backup & New Academic Year',
          pointsGu: [
            'સેટિંગ → "PIN લોક, સિંક અને બેકઅપ" માં 4-અંકનો આચાર્ય PIN ચાલુ કરી GR, LC, હિસાબ કે સેટિંગ્સને સુરક્ષિત રાખો.',
            'મહિને એકવાર "📥 સંપૂર્ણ JSON બેકઅપ ડાઉનલોડ" કરી સુરક્ષિત ફોલ્ડર કે Google Drive માં રાખવું શ્રેષ્ઠ આદત છે.',
            'નવા શૈક્ષણિક વર્ષની શરૂઆતમાં "🗓️ Safe Academic Year Rollover" વાપરો — સ્ટેપ 1 માં આર્કાઇવ બેકઅપ સેવ થયા બાદ જ સ્ટેપ 2 અનલોક થાય છે અને જૂના વર્ષનો કોઈ રેકોર્ડ ડિલીટ થતો નથી.'
          ],
          pointsEn: [
            'Enable the optional 4-Digit Principal PIN in Settings to protect sensitive tabs (GR, LC, Finance, Settings) on shared school PCs.',
            'Download a Full JSON Backup monthly as an extra offline safety copy alongside automatic Supabase cloud sync.',
            'At year end, use the 2-Step Safe Academic Year Rollover — it requires an archive backup first and safely promotes Std 9→10 / 11→12 without deleting historical data.'
          ],
          tipGu: '❓ સામાન્ય પ્રશ્ન: ડેટા દેખાતો ન હોય કે બીજા ડિવાઇસ પર ફેરફાર કર્યો હોય તો ટોચ પરનું "🔄 સિંક" બટન દબાવો. પ્રિન્ટ ડાયલોગ વગર બધી PDF સીધી ડાઉનલોડ થાય છે.',
          tipEn: '❓ Quick Troubleshooting: If you updated records on another device, tap the top Sync pill to pull the latest cloud state. All A4 PDFs download directly with zero browser print dialogs.'
        }
      ]
    }
  ];

  function esc(v) { return global.SS_I18N ? global.SS_I18N.esc(v) : String(v == null ? '' : v); }
  function isGu() { return !global.SS_I18N || global.SS_I18N.getLang() === 'gu'; }

  function buildChapterContentHtml(ch, gu, showJump) {
    const sectionsHtml = ch.sections.map(function (sec) {
      const pts = gu ? sec.pointsGu : sec.pointsEn;
      const tip = gu ? sec.tipGu : sec.tipEn;
      return '<div class="mn-section">' +
        '<h4 class="mn-sec-head"><span>' + sec.icon + '</span><span>' + esc(gu ? sec.hGu : sec.hEn) + '</span></h4>' +
        '<ul class="mn-list">' +
          pts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
        '</ul>' +
        (tip ? '<div class="mn-tip">' + esc(tip) + '</div>' : '') +
      '</div>';
    }).join('');

    const jumpBtn = (showJump && ch.route)
      ? '<div style="display:flex;justify-content:flex-end;margin-top:4px;">' +
          '<button type="button" class="btn btn-teal btn-sm" data-nav="' + esc(ch.route) + '">' + ch.icon + ' ' +
            (gu ? 'આ વિભાગ ખોલો →' : 'Open This Module →') +
          '</button>' +
        '</div>'
      : '';

    return '<div class="stack-md">' + sectionsHtml + jumpBtn + '</div>';
  }

  function searchManualChapters(query, gu) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    const hits = [];
    CHAPTERS.forEach(function (ch) {
      ch.sections.forEach(function (sec) {
        const hay = [
          ch.titleGu, ch.titleEn, ch.pillGu, ch.pillEn,
          sec.hGu, sec.hEn,
          (sec.pointsGu || []).join(' '), (sec.pointsEn || []).join(' '),
          sec.tipGu || '', sec.tipEn || ''
        ].join(' ').toLowerCase();
        if (hay.indexOf(q) !== -1) {
          hits.push({ ch: ch, sec: sec });
        }
      });
    });
    return hits;
  }

  /* ==========================================================================
     1. FULL IN-APP MODULE RENDER (#manual)
     ========================================================================== */
  function render(container) {
    hostEl = container;
    ensureManualStyles();
    const gu = isGu();
    const ver = (global.SS_CONFIG && global.SS_CONFIG.VERSION) || '2.8.0';

    if (viewMode === 'chapter') {
      const ch = CHAPTERS.find(function (c) { return c.id === activeChapterId; }) || CHAPTERS[0];
      container.innerHTML =
        '<div class="stack-md">' +
          '<div class="ss-ws-bar">' +
            '<h2 class="ss-ws-title hide-mob"><span>' + ch.icon + '</span><span>' + esc(gu ? ch.titleGu : ch.titleEn) + '</span></h2>' +
            '<div class="ss-ws-controls full-mob">' +
              '<button type="button" id="btn-mn-back-hub" class="btn btn-white-hero btn-sm" style="white-space:nowrap;flex-shrink:0;">← ' + (gu ? 'બધા પ્રકરણો' : 'All Chapters') + '</button>' +
              '<select id="mn-ch-switch" class="ss-ws-select">' +
                CHAPTERS.map(function (c) {
                  return '<option value="' + c.id + '"' + (c.id === ch.id ? ' selected' : '') + '>' + c.icon + ' ' + esc(gu ? c.titleGu : c.titleEn) + '</option>';
                }).join('') +
              '</select>' +
            '</div>' +
          '</div>' +
          buildChapterContentHtml(ch, gu, true) +
        '</div>';

      bindInAppEvents(container);
      return;
    }

    // HUB VIEW (Quick Search + 8 Chapter Tiles + 4-Step Quick Start Strip)
    const searchHits = searchManualChapters(manualQuery, gu);
    const searchResHtml = manualQuery.trim()
      ? (searchHits.length
          ? '<div class="stack-sm" style="margin-top:10px;">' + searchHits.map(function (h) {
              return '<button type="button" class="mn-section" data-mn-open="' + esc(h.ch.id) + '" style="text-align:left;cursor:pointer;width:100%;font-family:inherit;">' +
                '<div style="font-size:11.5px;font-weight:700;color:#0F766E;">' + h.ch.icon + ' ' + esc(gu ? h.ch.titleGu : h.ch.titleEn) + '</div>' +
                '<div style="font-size:13.8px;font-weight:700;color:#1E3A5F;margin-top:2px;">' + esc(gu ? h.sec.hGu : h.sec.hEn) + '</div>' +
              '</button>';
            }).join('') + '</div>'
          : '<div style="text-align:center;padding:12px;font-size:12.5px;color:var(--text-muted);">' + (gu ? 'કોઈ વિષય મળ્યો નથી.' : 'No matching guide topic found.') + '</div>')
      : '';

    const tilesHtml = CHAPTERS.map(function (ch) {
      return '<button type="button" class="ss-hub-tile" data-mn-open="' + esc(ch.id) + '">' +
        '<div class="ss-hub-circle" style="background:' + ch.color + ';">' + ch.icon + '</div>' +
        '<div class="ss-hub-name">' + esc(gu ? ch.titleGu : ch.titleEn) + '</div>' +
        '<div class="ss-hub-pill">' + esc(gu ? ch.pillGu : ch.pillEn) + '</div>' +
      '</button>';
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
        '<div class="ss-ws-bar">' +
          '<h2 class="ss-ws-title"><span>📖</span><span>' + (gu ? 'સિસ્ટમ ઉપયોગ માર્ગદર્શિકા' : 'System User Manual') + '</span></h2>' +
          '<span class="hero-chip" style="margin:0;">GU / EN • v' + esc(ver) + '</span>' +
        '</div>' +

        '<div class="mn-search-box">' +
          '<span style="font-size:17px;">🔍</span>' +
          '<input type="search" id="mn-search-inp" class="mn-search-inp" value="' + esc(manualQuery) + '" placeholder="' + (gu ? 'માર્ગદર્શિકામાં શોધો: APAAR, LC, પ્રોક્સી, પ્રવાસ, PIN, બેકઅપ...' : 'Search manual: APAAR, LC, Proxy, Tour, PIN, Backup...') + '" />' +
          (manualQuery.trim() ? '<button type="button" id="mn-search-clr" class="btn btn-outline btn-sm" style="padding:2px 8px;">&times;</button>' : '') +
        '</div>' +
        searchResHtml +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📚</span><span>' + (gu ? 'પ્રકરણ પસંદ કરો (' + CHAPTERS.length + ' વિભાગ)' : 'Select Guide Chapter (' + CHAPTERS.length + ' Chapters)') + '</span></h3></div>' +
            '<span class="badge badge-teal">' + (gu ? 'ગુજરાતી / English' : 'Bilingual GU / EN') + '</span>' +
          '</div>' +
          '<div class="card-pad"><div class="ss-hub-grid">' + tilesHtml + '</div></div>' +
        '</div>' +
      '</div>';

    bindInAppEvents(container);
  }

  function bindInAppEvents(container) {
    container.querySelectorAll('[data-mn-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeChapterId = btn.getAttribute('data-mn-open') || 'start';
        viewMode = 'chapter';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    const backBtn = document.getElementById('btn-mn-back-hub');
    if (backBtn) {
      backBtn.addEventListener('click', function () {
        viewMode = 'hub';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const chSel = document.getElementById('mn-ch-switch');
    if (chSel) {
      chSel.addEventListener('change', function () {
        activeChapterId = chSel.value;
        render(container);
      });
    }

    const inp = document.getElementById('mn-search-inp');
    if (inp) {
      inp.addEventListener('input', function () {
        const pos = inp.selectionStart || inp.value.length;
        manualQuery = inp.value;
        render(container);
        const nxt = document.getElementById('mn-search-inp');
        if (nxt) {
          nxt.focus();
          try { nxt.setSelectionRange(pos, pos); } catch (e) { /* ignore */ }
        }
      });
    }

    const clr = document.getElementById('mn-search-clr');
    if (clr) {
      clr.addEventListener('click', function () {
        manualQuery = '';
        render(container);
      });
    }
  }

  /* ==========================================================================
     2. PRE-LOGIN / ANYWHERE BILINGUAL USER MANUAL MODAL (FOR AUTH SCREEN)
     ========================================================================== */
  function openModalManual(initialChapterId) {
    ensureManualStyles();
    let modalLang = isGu() ? 'gu' : 'en';
    let modalChId = initialChapterId || 'start';

    const drawModal = function () {
      const gu = modalLang === 'gu';
      const ch = CHAPTERS.find(function (c) { return c.id === modalChId; }) || CHAPTERS[0];

      const body =
        '<div class="stack-md">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
            '<div class="lang-toggle" role="group">' +
              '<button type="button" class="lang-toggle-btn ' + (gu ? 'active' : '') + '" data-mnm-lang="gu">ગુજરાતી</button>' +
              '<button type="button" class="lang-toggle-btn ' + (!gu ? 'active' : '') + '" data-mnm-lang="en">English</button>' +
            '</div>' +
            '<select id="mnm-ch-sel" class="select-control" style="height:36px;width:auto;flex:1;min-width:190px;font-size:13px;font-weight:700;">' +
              CHAPTERS.map(function (c) {
                return '<option value="' + c.id + '"' + (c.id === ch.id ? ' selected' : '') + '>' + c.icon + ' ' + esc(gu ? c.titleGu : c.titleEn) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div class="mn-modal-tabs">' +
            CHAPTERS.map(function (c) {
              return '<button type="button" class="filter-chip ' + (c.id === ch.id ? 'active' : '') + '" data-mnm-ch="' + c.id + '" style="font-size:11.5px;padding:4px 9px;">' + c.icon + ' ' + esc(gu ? c.titleGu : c.titleEn) + '</button>';
            }).join('') +
          '</div>' +
          buildChapterContentHtml(ch, gu, false) +
        '</div>';

      const foot =
        '<button type="button" class="btn btn-teal btn-sm" data-close-modal="1">' +
          (gu ? '✓ સમજાઈ ગયું — લોગિન પર જાઓ' : '✓ Got It — Back to Login') +
        '</button>';

      global.SS_UI.openModal(
        gu ? '📖 શાળા સંચાલન — ઉપયોગ માર્ગદર્શિકા (User Manual)' : '📖 School Suite — Bilingual User Manual',
        body,
        foot
      );

      document.querySelectorAll('[data-mnm-lang]').forEach(function (b) {
        b.addEventListener('click', function () {
          modalLang = b.getAttribute('data-mnm-lang');
          drawModal();
        });
      });
      document.querySelectorAll('[data-mnm-ch]').forEach(function (b) {
        b.addEventListener('click', function () {
          modalChId = b.getAttribute('data-mnm-ch');
          drawModal();
        });
      });
      const sel = document.getElementById('mnm-ch-sel');
      if (sel) {
        sel.addEventListener('change', function () {
          modalChId = sel.value;
          drawModal();
        });
      }
    };

    drawModal();
  }

  global.SS_MOD_MANUAL = {
    render: render,
    openModalManual: openModalManual
  };
})(window);
