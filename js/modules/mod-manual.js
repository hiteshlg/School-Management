/* ==========================================================================
   PRE-LOGIN BILINGUAL USER MANUAL MODAL (ગુજરાતી & ENGLISH) — v2.8.1
   Accessible strictly on the Login / Sign-Up screen before entering the app.
   Plain, principal-friendly language — zero backend or internal tool names.
   ========================================================================== */
(function (global) {
  'use strict';

  function ensureManualStyles() {
    if (document.getElementById('ss-manual-inline-css')) return;
    const style = document.createElement('style');
    style.id = 'ss-manual-inline-css';
    style.textContent =
      '.mn-section{border:1px solid #E2E8F0;border-radius:14px;background:#FFFFFF;padding:14px 16px;}' +
      '.mn-sec-head{display:flex;align-items:center;gap:8px;font-size:14.2px;font-weight:700;color:#1E3A5F;margin:0 0 8px 0;}' +
      '.mn-list{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:13px;line-height:1.58;color:#334155;}' +
      '.mn-tip{margin-top:10px;padding:9px 12px;border-radius:10px;background:#F0FDFA;border-left:3.5px solid #0F766E;font-size:12.4px;color:#134E4A;line-height:1.5;}' +
      '.mn-modal-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:4px;}';
    document.head.appendChild(style);
  }

  const CHAPTERS = [
    {
      id: 'start',
      icon: '🚀',
      titleGu: 'શરૂઆત અને લોગિન',
      titleEn: 'Getting Started & Login',
      sections: [
        {
          icon: '🔐',
          hGu: '1. 11-અંકના UDISE કોડથી એકાઉન્ટ અને લોગિન',
          hEn: '1. Sign Up & Login with 11-Digit UDISE Code',
          pointsGu: [
            'આ સિસ્ટમનો ઉપયોગ કરવા માટે શાળાનું UDISE લોગિન ફરજિયાત છે જેથી દરેક શાળાનો ડેટા સંપૂર્ણપણે અલગ, ખાનગી અને સુરક્ષિત રહે.',
            'પ્રથમ વખત વાપરતી વખતે "નવું એકાઉન્ટ (Sign Up)" ટેબ પર ક્લિક કરો → શાળાનો 11-અંકનો UDISE કોડ, શાળાનું નામ અને ઓછામાં ઓછા 6 અક્ષરનો પાસવર્ડ નાખી એકાઉન્ટ બનાવો.',
            'એકવાર લોગિન કર્યા પછી એપ તમારા ફોન કે કોમ્પ્યુટરમાં ઓફલાઇન પણ ખુલશે; ઇન્ટરનેટ મળતાં જ બધા ફેરફારો આપમેળે ક્લાઉડમાં સુરક્ષિત સિંક થઈ જશે.',
            'ફોન અને શાળાના કોમ્પ્યુટર બંને પર એક જ UDISE થી લોગિન કરી શકાય છે. તાજો ડેટા મેળવવા ટોચ પરનું "🔄 સિંક" બટન વાપરો.'
          ],
          pointsEn: [
            'A school UDISE login is required to access the system so every school\'s records remain completely private, separate, and secure.',
            'First time: open the "Sign Up" tab, enter your 11-digit UDISE code, optional school name, and a password (minimum 6 characters).',
            'After signing in, the system also works smoothly offline — your entries save on the device and sync automatically to your school cloud account whenever internet is available.',
            'You can sign in with the same UDISE on both your phone and school PC; tap the top Sync pill anytime to fetch the latest updates.'
          ],
          tipGu: '💡 પ્રથમ 5 મિનિટનો શ્રેષ્ઠ ક્રમ: ① સેટિંગ (શાળા નામ, લોગો, સહી) → ② સ્ટાફ અને વિષય (સ્ટાફ, ધોરણ, વિષયો) → ③ GR રજિસ્ટર (વિદ્યાર્થી ઉમેરો) → ④ દૈનિક હાજરી શરૂ કરો.',
          tipEn: '💡 Recommended 5-minute setup order: ① Settings (School Profile, Logo & Signature) → ② Staff & Subject (Staff, Classes, Subjects) → ③ GR Register (Add Students) → ④ Start Daily Attendance.'
        },
        {
          icon: '📲',
          hGu: '2. મોબાઇલ / PC પર એપ ઇન્સ્ટોલ અને ઓટો-અપડેટ',
          hEn: '2. Install on Phone / PC & Auto-Update',
          pointsGu: [
            'બ્રાઉઝરના મેનુ (⋮) માંથી "Install App" અથવા "Add to Home Screen" પસંદ કરો — એપ હોમ સ્ક્રીન પર સીધી ખુલશે.',
            'જ્યારે નવું અપડેટ ઉપલબ્ધ થાય ત્યારે સ્ક્રીનની નીચે "✨ નવું અપડેટ તૈયાર છે! [🔄 અપડેટ કરો]" દેખાશે — ક્લિક કરતા જ ડેટા ગુમાવ્યા વિના નવું વર્ઝન લોડ થઈ જશે.'
          ],
          pointsEn: [
            'Open your browser menu (⋮) → "Install App" or "Add to Home Screen" to launch it directly like an installed app on phone or computer.',
            'Whenever a new update is ready, a floating "✨ New app update ready!" banner appears at the bottom — tap Reload to update safely without losing any records.'
          ]
        }
      ]
    },
    {
      id: 'gr',
      icon: '🗂️',
      titleGu: 'GR રજિસ્ટર અને APAAR',
      titleEn: 'GR Register, APAAR & Divyang',
      sections: [
        {
          icon: '👨‍🎓',
          hGu: '1. વિદ્યાર્થી પ્રવેશ, ડ્રાફ્ટ અને બલ્ક Excel આયાત',
          hEn: '1. Adding Students, Drafts & Bulk Excel Import',
          pointsGu: [
            '"➕ નવો વિદ્યાર્થી" દ્વારા 8-વિભાગના ફોર્મમાં વિગતો ભરો. અમુક કાગળો બાકી હોય તો "📝 ડ્રાફ્ટ સાચવો" વાપરો — બાકી વિગતો માટે 1-ટેપ WhatsApp રિમાઇન્ડર મળી જશે.',
            'એકસાથે આખા વર્ગના વિદ્યાર્થીઓ ઉમેરવા "📥 બલ્ક Excel ઉમેરો" પર ક્લિક કરી નમૂના Excel ડાઉનલોડ કરો, વિગતો ભરો અને અપલોડ કરો.',
            'જૂના GR બેકઅપની ફાઇલ "📤 GR રિસ્ટોર" દ્વારા વિદ્યાર્થીઓના ફોટા સહિત સીધી આયાત કરી શકાય છે.'
          ],
          pointsEn: [
            'Use "+ New Student" for the 8-section admission form. Incomplete profiles can be saved as Drafts with 1-tap WhatsApp reminders for pending details.',
            'To add an entire class quickly, tap "Bulk Excel Add", download the pre-filled sample Excel sheet, fill student rows, and upload.',
            'Existing GR backup files (including student photos) can be imported directly via "GR Restore" without affecting other school modules.'
          ]
        },
        {
          icon: '🪪',
          hGu: '2. ID તફાવત એલર્ટ, APAAR સંમતિ PDF અને ફિલ્ટર Excel',
          hEn: '2. ID Mismatch Alerts, APAAR Consent PDF & Filtered Excel',
          pointsGu: [
            'જો વિદ્યાર્થીનું નામ કે જન્મ તારીખ GR કરતા સરકારી ઓળખ કાર્ડમાં અલગ હોય, તો "⚠️ ID તફાવત" ફિલ્ટર તરત જ એવા બધા વિદ્યાર્થીઓ અલગ તારવી આપે છે.',
            '"🪪 APAAR સંમતિ PDF" દ્વારા આખા વર્ગના (અથવા માત્ર APAAR બાકી હોય તેવા) વિદ્યાર્થીઓના 1-પેજ વાલી સંમતિ / અસંમતિ ફોર્મ સીધા ડાઉનલોડ કરો.',
            'ધોરણ, વર્ગ, જાતિ, કેટેગરી અને યોજના (BPL/AAY, NCC/NSS, મફત સાયકલ, APAAR/PEN બાકી, ID તફાવત) ફિલ્ટર લગાવી "📊 આ યાદી Excel" થી માત્ર પસંદ કરેલા વિદ્યાર્થીઓનું Excel મેળવો.'
          ],
          pointsEn: [
            'If Official ID Name or Date of Birth differs from GR records, the "⚠️ ID Mismatch" filter flags all students needing correction.',
            'Tap "APAAR Consent PDF" to generate 1-page-per-student Parental Consent / Opt-Out forms for a whole class, single student, or blank print.',
            'Combine Standard, Gender, Category, and Scheme/Audit filters (BPL/AAY, NCC/NSS, Free Bicycle, Missing APAAR/PEN) and tap "Export List Excel" to download only the filtered list.'
          ]
        },
        {
          icon: '📤',
          hGu: '3. LC, દિવ્યાંગ (CWSN), આવક-જાવક અને GR તારીજ',
          hEn: '3. LC Lifecycle, Divyang (CWSN), Inward-Outward & Tarij',
          pointsGu: [
            'કોઈપણ વિદ્યાર્થીના કાર્ડ પર "📤 LC આપો" દબાવી વિગત નોંધતા જ દ્વિભાષી A4 LC PDF ડાઉનલોડ થાય છે અને તારીજ આપમેળે અપડેટ થાય છે; ભૂલથી LC અપાઈ જાય તો "↩️ પરત ચાલુ" થી રદ કરી શકાય.',
            '"♿ દિવ્યાંગ (CWSN)" ટેબમાં UDID, દિવ્યાંગતા %, સાધન સહાય અને પરીક્ષા લહિયા સહાયની નોંધ રાખી PDF/Excel મેળવી શકાય.',
            '"📋 તારીજ" માં 31 જુલાઈ અથવા આજ સુધીની તારીજ, ધોરણવાર અને જાતિવાર સંખ્યા આપમેળે ગણાય છે.'
          ],
          pointsEn: [
            'Tap "Issue LC" on any student to record leaving details, download a bilingual A4 LC PDF, and auto-update Tarij; "Revert LC" restores the student if issued by mistake.',
            'Maintain UDID, disability %, assistive aids, and exam writer details under the "Divyang (CWSN)" tab with PDF and Excel downloads.',
            'Inward–Outward and GR Tarij automatically reconcile active strength against opening + admissions − reductions.'
          ]
        }
      ]
    },
    {
      id: 'att_cls',
      icon: '✅',
      titleGu: 'દૈનિક હાજરી અને ક્લાસ હબ',
      titleEn: 'Attendance & Class Hub',
      sections: [
        {
          icon: '✅',
          hGu: '1. વિદ્યાર્થી દૈનિક હાજરી, માસિક રજીસ્ટર અને એલર્ટ',
          hEn: '1. Daily Roll Call, Monthly Matrix & Parent Alerts',
          pointsGu: [
            'સવારે "દૈનિક હાજરી" ખોલતા જ સીધી આજની હાજરી ખુલે છે — "બધા હાજર (All P)" દબાવી માત્ર ગેરહાજર વિદ્યાર્થીને A અથવા L નોંધો.',
            'પાછલી તારીખો માત્ર જોવા માટે (Look-Only) રહે છે અને શાળા સમય પૂર્ણ થયા બાદ આજની હાજરી સુરક્ષા માટે લોક થાય છે. રવિવારે ખાસ શાળા ચાલુ હોય તો "રજા કેલેન્ડર" માં SPECIAL_WORKING ઉમેરો.',
            '"ગેરહાજર / સિંક" ટેબમાં < 75% અથવા સતત 3+ દિવસ ગેરહાજર વિદ્યાર્થીઓ માટે 1-ટેપ WhatsApp વાલી સૂચના અને ગુણપત્રકમાં હાજરી સિંક કરવાનું બટન છે.'
          ],
          pointsEn: [
            'Daily Attendance opens directly into today\'s roll call — tap "Mark All P" and mark only absent or on-leave students (A / L).',
            'Past dates remain look-only and today locks after school hours to keep records authentic. For special working Sundays, add SPECIAL_WORKING in Holidays.',
            'Use "Alerts & Sync" for <75% / 3+ day absence WhatsApp parent alerts and 1-click attendance sync to Result Marksheets.'
          ]
        },
        {
          icon: '🔄',
          hGu: '2. સ્ટાફ હાજરી → 1-ટેપ ઓટો-પ્રોક્સી (અવેજી) વ્યવસ્થા',
          hEn: '2. Staff Muster → 1-Tap Auto-Proxy Arrangement',
          pointsGu: [
            '"સ્ટાફ હાજરી" ટેબમાં કોઈપણ શિક્ષકને CL / ML / EL / OD / AB નોંધતા જ ઉપર "🔄 આજની અવેજી (Proxy) ગોઠવો" બેનર દેખાશે.',
            'ક્લિક કરતા જ આજની તારીખ અને ગેરહાજર શિક્ષકો સાથે ઓટો-પ્રોક્સી ટેબલ તૈયાર થઈ જશે — જેને 1 ક્લિકમાં સેવ, PDF અથવા સ્ટાફ WhatsApp ગ્રુપમાં શેર કરી શકાય.'
          ],
          pointsEn: [
            'Marking any teacher as CL / ML / EL / OD / AB in Staff Muster immediately displays the "Arrange Auto-Proxy" banner.',
            'One tap opens Auto-Proxy pre-filled with today\'s date and absent staff, ready to save, print as PDF, or share on WhatsApp.'
          ]
        },
        {
          icon: '🏫',
          hGu: '3. ક્લાસ મેનેજમેન્ટ હબ',
          hEn: '3. Class Management Hub',
          pointsGu: [
            'કોઈપણ વર્ગની ટાઇલ ખોલીને ત્યાંથી જ રોલ નંબર ગોઠવણી, વર્ગ નોંધ, વર્ગ ગ્રેડિંગ અને વર્ગ સમયપત્રક જોઈ શકાય.',
            'વર્ગની અંદરથી દૈનિક હાજરી, માસિક હાજરી, પરિણામ કે ટાઇમટેબલ ખોલતા સીધું એ જ વર્ગ સાથે સંબંધિત વિભાગ ખુલે છે.'
          ],
          pointsEn: [
            'Tap any class tile to view its roster, assign roll numbers, log class notes, rate class performance, and view the class timetable.',
            'Every quick button inside a class workspace jumps straight to Attendance, Results, Timetable, or Reports pre-selected to that exact class.'
          ]
        }
      ]
    },
    {
      id: 'staff_tt',
      icon: '👨‍🏫',
      titleGu: 'સ્ટાફ, વિષય અને ટાઇમટેબલ',
      titleEn: 'Staff, Subjects & Timetable',
      sections: [
        {
          icon: '👨‍🏫',
          hGu: '1. સ્ટાફ પ્રોફાઈલ, રજા, વળતર રજા અને તાલીમ',
          hEn: '1. Staff Profiles, Leaves, Comp-Off & Trainings',
          pointsGu: [
            'સ્ટાફ પ્રોફાઈલમાં શિક્ષકની સંપૂર્ણ સેવા વિગતો, ફોટો અને ડિજિટલ સહી સાચવો.',
            '"રજા & વળતર રજા" માં CL/ML/EL/CO અરજીઓ નોંધી A4 અરજી PDF બનાવો, સ્ટાફ હાજરીમાં સિંક કરો અથવા "⚡ પ્રોક્સી" થી અવેજી ગોઠવો.',
            'રજાના દિવસે કરેલી સરકારી કામગીરી માટે "વળતર રજા (Comp-Off)" જમા કરી શકાય અને તાલીમ રજીસ્ટર પણ મેનેજ કરી શકાય.'
          ],
          pointsEn: [
            'Maintain complete service profiles, passport photos, and digital signatures for all school staff.',
            'Log CL/ML/EL/CO leave records, print A4 Leave Application PDFs, sync to Staff Muster, or arrange proxies directly from any leave row.',
            'Track holiday-duty Comp-Off credits and maintain a complete Staff Training Register.'
          ]
        },
        {
          icon: '📅',
          hGu: '2. ધોરણ–વિષય મેપિંગ (A–E) અને ઓટો ટાઇમટેબલ',
          hEn: '2. Class–Subject Mapping (A–E) & Timetable Generator',
          pointsGu: [
            '"ધોરણ અને ગુણ" માં ધોરણ 9–12 ના વર્ગો અને પરીક્ષાના કુલ ગુણ ગોઠવો; "વિષયો & A–E" માં દરેક વર્ગના વિષયો, શિક્ષક અને વિભાગ A–E ના ગુણ મેપ કરો.',
            '"ટાઇમટેબલ & પ્રોક્સી" માં શાળાનો સમય (સોમ–શુક્ર 8 તાસ, શનિવાર 5 તાસ) સેટ કરી 1-ક્લિક ક્લેશ-ફ્રી ઓટો ટાઇમટેબલ જનરેટ કરો.'
          ],
          pointsEn: [
            'Configure classes & default exam marks under "Classes & Marks", then map subjects, teachers, and Section A–E rules under "Subjects & A–E".',
            'Configure Mon–Fri (8 periods) and Saturday (5 periods) bell timings and generate clash-free weekly timetables in one click.'
          ]
        }
      ]
    },
    {
      id: 'exam_res',
      icon: '🏆',
      titleGu: 'પરીક્ષા, પરિણામ અને OMR',
      titleEn: 'Exam, Result & OMR',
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
            '5 Tiles cover: ① Sunday-skipping Timetable, ② Mixed-class Bench Seating with tap-to-swap, ③ Smart Invigilation avoiding subject teachers, ④ Paper Checking schedule, and ⑤ Room Attendance & Answer Bundles.'
          ]
        },
        {
          icon: '🏆',
          hGu: '2. પરિણામ એન્ટ્રી, નિદાન અને OMR SnapGrade',
          hEn: '2. Section-First Marks, Diagnostics & OMR SnapGrade',
          pointsGu: [
            'ગુણ એન્ટ્રીમાં 0.5 ગુણ માન્ય છે; ખાલી બોક્સ = બાકી, 0 = શૂન્ય, AB = ગેરહાજર. Enter દબાવી ઝડપથી નીચેની હરોળમાં જઈ શકાય.',
            '"✨ ઓટો-નોંધ ભરો" બટન વિદ્યાર્થીના મજબૂત અને નબળા વિભાગ મુજબ આપમેળે ગુજરાતી/અંગ્રેજી નોંધ ભરી આપે છે.',
            '"નિદાન અને ઉપચાર" માં વિભાગ A–E મુજબ ઉપચાર (Remedial) યાદી અને "જાતિવાર પરિણામ" માં GR આધારિત પત્રક તૈયાર મળે છે.',
            '"📷 OMR SnapGrade" માં એકમ કસોટીની MCQ OMR શીટ પ્રિન્ટ કરી કેમેરા સ્કેન અથવા ઝડપી મેન્યુઅલ ગ્રેડિંગ કરી શકાય.'
          ],
          pointsEn: [
            'Marks entry supports 0.5 marks, clear Blank vs 0 vs AB handling, and Enter/ArrowDown quick navigation.',
            '"Auto-Fill Remarks" inserts smart Gujarati/English remarks based on each student\'s strongest and weakest sections.',
            'Diagnostics generates Section A–E mastery bars & remedial lists; Category Result auto-builds official caste/gender tables.',
            'OMR SnapGrade prints blank or student-labelled MCQ sheets and grades unit tests via camera scan or quick entry.'
          ]
        }
      ]
    },
    {
      id: 'finance',
      icon: '💰',
      titleGu: 'હિસાબ, બિલ અને ડેડસ્ટોક',
      titleEn: 'Finance, Bills & Dead Stock',
      sections: [
        {
          icon: '📒',
          hGu: '1. ત્રણ ખાતા (Zero-Overlap) અને સચોટ રોજમેળ',
          hEn: '1. Three Separate Accounts & Immutable Cashbook',
          pointsGu: [
            'રોકડ (Cash), આચાર્ય ખાતું (Principal) અને SMC ખાતું — ત્રણેયના બેલેન્સ એક જ સચોટ ખાતાવહીમાંથી કોઈપણ ઓવરલેપ વિના ગણાય છે.',
            'શરૂઆતમાં "સારાંશ & PDF" → "🏁 1 એપ્રિલ ઉઘડતી સિલક" સેટ કરો. બેંકમાંથી રોકડ ઉપાડવા હંમેશા "⇄ કોન્ટ્રા" વાપરો જેથી આવક-ખર્ચ ડબલ ન ગણાય.',
            'નોંધાયેલ વાઉચર ભૂંસી શકાતા નથી — ભૂલ સુધારવા "↩ રિવર્સ" વાપરો જેથી ઓડિટ વાઉચર ક્રમ સળંગ રહે.'
          ],
          pointsEn: [
            'Cash, Principal Account, and SMC Account are calculated from one exact ledger with zero double counting or overlap.',
            'Set 1 April opening balances first. Always use "Contra Transfer" for bank-to-cash withdrawals so total income/expense stays accurate.',
            'Posted vouchers are audit-immutable — use "Reverse" to correct entries while preserving sequential voucher numbers.'
          ]
        },
        {
          icon: '🧾',
          hGu: '2. ગ્રાન્ટ, બિલ વોલ્ટ, દાતા અને DSR/SSA ડેડસ્ટોક',
          hEn: '2. Grants, Bill Vault, Donors & DSR/SSA Dead Stock',
          pointsGu: [
            'બિલ વોલ્ટમાં વેપારી બિલ ઉમેરીને એક અથવા બહુવિધ ગ્રાન્ટમાંથી (Split-Grant) ચૂકવી શકાય; ઓવરપેમેન્ટ અને ડુપ્લિકેટ બિલ આપમેળે અટકે છે.',
            'દાતા રજીસ્ટરમાં રોકડ દાન સીધું રોજમેળમાં અને વસ્તુ દાન રોજમેળને અસર કર્યા વિના સીધું ડેડસ્ટોકમાં નોંધાય છે.',
            'ડેડસ્ટોકમાં શાળા DSR અને સમગ્ર શિક્ષા SSA રજીસ્ટર, શરૂઆતની સિલક ગ્રિડ, Excel આયાત, ભૌતિક ખરાઈ પ્રમાણપત્ર, રૂમ કાર્ડ અને SMC ઠરાવ સાથે રાઇટ-ઓફ પેક PDF તૈયાર થાય છે.'
          ],
          pointsEn: [
            'Store vendor bills in Bill Vault and pay from one or multiple grants (Split-Grant); duplicate bills and overpayments are blocked automatically.',
            'Cash donations post directly to the Cashbook; In-Kind gifts add straight to Dead Stock without affecting cash/bank balances.',
            'Manage both School DSR and SSA registers with Opening Grid, Excel Import, Physical Verification Certificate, Room Cards, 31-March Tarij & Write-Off DEO Pack PDFs.'
          ]
        }
      ]
    },
    {
      id: 'comm_tour',
      icon: '🚌',
      titleGu: 'સમિતિ, પ્રવાસ અને આચાર્ય',
      titleEn: 'Committees, Tours & Principal',
      sections: [
        {
          icon: '🚌',
          hGu: '1. શાળા પ્રવાસ (7-ટાઇલ સંપૂર્ણ પ્રવાસ સંચાલન)',
          hEn: '1. Shala Pravas (7-Tile Complete Tour Suite)',
          pointsGu: [
            'નવો પ્રવાસ બનાવી 7 ટાઇલ્સ દ્વારા સંચાલન કરો: ① વિગત અને પ્રતિદિન રૂટ (જૂના પ્રવાસની "📋 કોપી" પણ થઈ શકે), ② GR માંથી વિદ્યાર્થી પસંદગી + મેન્યુઅલ ઉમેરો (ઓટો ઉંમર, 15:1 શિક્ષક પ્રમાણ અને મહિલા એસ્કોર્ટ ચકાસણી), ③ બસ અને ઓટો-સીટ (ટચ-ટુ-સ્વેપ + 18-Up સીટ સ્ટીકર્સ PDF).',
            '④ ૧૯-મુદ્દા સત્તાવાર DEO મંજૂરી ફાઈલ PDF (તા.૨૪/૧૦/૨૦૨૪ પરિપત્ર મુજબ ફોરવર્ડીંગ લેટર, પરિશિષ્ટ-૧, અલગ પેજ પ્રમાણપત્રો, SMC ઠરાવ, પોલીસ અને RTO પત્રો, 2-Up વાલી સંમતિ, ટિકિટ ઉંમર યાદી).',
            '⑤ ઓફલાઇન QR સાથે વિદ્યાર્થી/સ્ટાફ/ડ્રાઇવર સુરક્ષા ID કાર્ડ PDF (વાલી નંબર પ્રાઇવસી ટોગલ) અને કેમેરા/GR હેડકાઉન્ટ, ⑥ 6 WhatsApp બ્રોડકાસ્ટ સંદેશા + ડાઉનલોડેબલ PNG વાલી કાર્ડ, ⑦ પ્રવાસ હિસાબ, 6 ફોટા અને પૂર્ણતા અહેવાલ PDF.'
          ],
          pointsEn: [
            'Create or duplicate a tour and manage all 7 tiles: ① Details & Day-to-Day Route, ② GR-linked + Manual Student/Staff Roster (auto age, 15:1 ratio & mandatory Lady Escort alert), ③ Buses, Auto-Seating (tap-to-swap) & 18-Up Seat Stickers PDF.',
            '④ Official 19-Point DEO Approval Pack PDF (GR 24/10/2024: Forwarding Letter, Parishisht-1 with auto page numbers, 4 separate certificates, SMC Tharaav, Police & RTO letters, 2-Up Consents, Budget & Age List).',
            '⑤ Offline-QR Student/Staff/Driver Safety ID Cards PDF (with parent mobile privacy toggle) & Headcount, ⑥ 6 WhatsApp Broadcasts + PNG Student Trip Cards, ⑦ Post-Trip Accounts, Excel, 6 Photos & Completion Pack PDF.'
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
      titleGu: 'રિપોર્ટ્સ, શોધ અને સુરક્ષા',
      titleEn: 'Reports, Search & Security',
      sections: [
        {
          icon: '📄',
          hGu: '1. રિપોર્ટ્સ હબ (9 વિભાગ) અને હોમ ઝડપી શોધ',
          hEn: '1. Central Reports Hub (9 Categories) & Home Quick Search',
          pointsGu: [
            'તમામ A4 PDF અને Excel ડાઉનલોડ "📄 રિપોર્ટ્સ" માં 9 ટાઇલ્સ (પરિણામ, પરીક્ષા, GR, ટાઇમટેબલ, હિસાબ, હાજરી/આચાર્ય, સમિતિ, પ્રવૃત્તિ/OMR અને શાળા પ્રવાસ) હેઠળ એક જ જગ્યાએ મળે છે.',
            'હોમ સ્ક્રીન પરના "🔍 ઝડપી શોધ" બોક્સમાં GR નં. (ગુજરાતી કે અંગ્રેજી અંકમાં), નામ, મોબાઈલ, PEN, APAAR, બિલ કે પત્ર લખતા જ તરત કોલ, WhatsApp, એડિટ અને રિપોર્ટ બટનો મળી જાય છે.'
          ],
          pointsEn: [
            'All A4 PDFs and Excel workbooks live centrally in the 9-tile Reports Hub (Result, Exam, GR, Timetable, Finance, Attendance/Principal, Committees, Activities/OMR, and School Tours).',
            'Type any GR No. (Gujarati or English digits), name, mobile, PEN, APAAR, bill, or letter in Home Quick Search for instant Quick View, Call, WhatsApp, Edit, and Reports.'
          ]
        },
        {
          icon: '🔐',
          hGu: '2. 4-અંકનો આચાર્ય PIN લોક, બેકઅપ અને નવું શૈક્ષણિક વર્ષ',
          hEn: '2. 4-Digit Principal PIN, Backup & New Academic Year',
          pointsGu: [
            'સેટિંગ → "PIN લોક, સિંક અને બેકઅપ" માં 4-અંકનો આચાર્ય PIN ચાલુ કરી GR, LC, હિસાબ કે સેટિંગ્સને સુરક્ષિત રાખો.',
            'મહિને એકવાર "📥 સંપૂર્ણ બેકઅપ ડાઉનલોડ" કરી સુરક્ષિત ફોલ્ડરમાં સાચવવું શ્રેષ્ઠ આદત છે.',
            'નવા શૈક્ષણિક વર્ષની શરૂઆતમાં 2-સ્ટેપ "નવું શૈક્ષણિક વર્ષ શરૂ કરો" વાપરો — આર્કાઇવ બેકઅપ સેવ થયા બાદ જ બઢતી થાય છે અને જૂના વર્ષનો કોઈ રેકોર્ડ ડિલીટ થતો નથી.'
          ],
          pointsEn: [
            'Enable the optional 4-Digit Principal PIN in Settings to protect sensitive sections (GR, LC, Finance, Settings) on shared school computers.',
            'Download a Full School Backup file monthly as an extra offline safety copy alongside automatic cloud sync.',
            'At year end, use the 2-Step New Academic Year Rollover — it requires saving an archive backup first and promotes Std 9→10 / 11→12 safely without deleting historical records.'
          ],
          tipGu: '❓ સામાન્ય પ્રશ્ન: બીજા ડિવાઇસ પર ફેરફાર કર્યો હોય તો ટોચ પરનું "🔄 સિંક" બટન દબાવો. તમામ A4 PDF સીધી ડાઉનલોડ થાય છે.',
          tipEn: '❓ Quick Tip: After editing records on another device, tap the top Sync pill to pull the latest state. All A4 PDFs download directly in one click.'
        }
      ]
    }
  ];

  function esc(v) { return global.SS_I18N ? global.SS_I18N.esc(v) : String(v == null ? '' : v); }
  function isGu() { return !global.SS_I18N || global.SS_I18N.getLang() === 'gu'; }

  function buildChapterContentHtml(ch, gu) {
    return '<div class="stack-md">' + ch.sections.map(function (sec) {
      const pts = gu ? sec.pointsGu : sec.pointsEn;
      const tip = gu ? sec.tipGu : sec.tipEn;
      return '<div class="mn-section">' +
        '<h4 class="mn-sec-head"><span>' + sec.icon + '</span><span>' + esc(gu ? sec.hGu : sec.hEn) + '</span></h4>' +
        '<ul class="mn-list">' +
          pts.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
        '</ul>' +
        (tip ? '<div class="mn-tip">' + esc(tip) + '</div>' : '') +
      '</div>';
    }).join('') + '</div>';
  }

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
          buildChapterContentHtml(ch, gu) +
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
    openModalManual: openModalManual
  };
})(window);
