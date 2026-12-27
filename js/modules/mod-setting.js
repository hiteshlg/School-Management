/* ==========================================================================
   MODULE 7: SETTING — SCHOOL PROFILE, BRANDING, CUT-OFFS, REMARKS, PIN,
   CLOUD SYNC CHECK, FULL JSON BACKUP / RESTORE & UDISE LOGOUT
   ========================================================================== */
(function (global) {
  'use strict';

  let viewMode = 'hub'; // 'hub' | 'section'
  let activeSubTab = 'profile'; // 'profile' | 'grading' | 'security'

  function ensureUnifiedTileStyles() {
    if (document.getElementById('ss-unified-tiles-css')) return;
    const style = document.createElement('style');
    style.id = 'ss-unified-tiles-css';
    style.textContent =
      '.ss-ws-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 15px;border-radius:16px;background:linear-gradient(135deg,#1E3A5F 0%,#0F766E 100%);color:#FFFFFF;box-shadow:0 4px 14px rgba(30,58,95,0.14);}' +
      '.ss-ws-title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#FFFFFF;margin:0;line-height:1.25;min-width:0;}' +
      '.ss-ws-controls{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;}' +
      '.ss-ws-select{height:36px;border-radius:10px;border:none;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;min-width:140px;max-width:250px;cursor:pointer;}' +
      '.ss-sec-bar{display:flex;align-items:center;gap:10px;padding:9px 13px;border-radius:14px;background:#FFFFFF;border:1.5px solid #CBD5E1;box-shadow:0 2px 8px rgba(15,23,42,0.05);}' +
      '.ss-sec-select{height:38px;border-radius:10px;border:1.5px solid #0F766E;font-size:13.5px;font-weight:700;padding:0 12px;background:#F0FDFA;color:#1E3A5F;flex:1;min-width:0;cursor:pointer;}' +
      '.ss-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:16px;}' +
      '.ss-hub-tile{appearance:none;background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:18px;padding:22px 14px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:11px;cursor:pointer;transition:transform 0.16s ease,box-shadow 0.16s ease,border-color 0.16s ease;font-family:inherit;min-height:178px;width:100%;}' +
      '.ss-hub-tile:hover{transform:translateY(-3px);border-color:#1E3A5F;box-shadow:0 10px 24px rgba(30,58,95,0.10);}' +
      '.ss-hub-tile:active{transform:translateY(0);}' +
      '.ss-hub-circle{width:62px;height:62px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:27px;line-height:1;box-shadow:0 6px 14px rgba(15,23,42,0.12);flex-shrink:0;}' +
      '.ss-hub-name{font-size:14.2px;font-weight:700;color:#1E3A5F;line-height:1.32;}' +
      '.ss-hub-pill{font-size:11.8px;font-weight:600;color:#0F766E;background:#F0FDFA;border:1px solid #CCFBF1;padding:3px 11px;border-radius:999px;font-variant-numeric:tabular-nums;}' +
      '.ss-hub-pill.is-warn{color:#92400E;background:#FFFBEB;border-color:#FDE68A;}' +
      '.ss-hub-pill.is-danger{color:#B91C1C;background:#FEF2F2;border-color:#FECACA;}' +
      '@media (max-width:640px){.ss-ws-bar{padding:10px 12px;gap:8px;}.ss-ws-title.hide-mob{display:none;}.ss-ws-controls.full-mob{width:100%;}.ss-ws-controls.full-mob .ss-ws-select{flex:1;min-width:0;max-width:none;}.ss-sec-bar{padding:8px 10px;gap:8px;}}' +
      '@media (max-width:540px){.ss-hub-grid{grid-template-columns:repeat(2,1fr);gap:12px;}.ss-hub-tile{padding:16px 10px 14px;min-height:158px;gap:8px;}.ss-hub-circle{width:54px;height:54px;font-size:23px;}.ss-hub-name{font-size:13px;}.ss-hub-pill{font-size:11px;padding:2.5px 9px;}}';
    document.head.appendChild(style);
  }
  let rolloverBackedUp = false;
  let lastSelfTestResult = null;
  let lastRestoreResult = null;
  let settingHostEl = null;
  let pwaListenerAdded = false;

  function render(container) {
    settingHostEl = container;
    if (!pwaListenerAdded) {
      pwaListenerAdded = true;
      window.addEventListener('ss-pwa-changed', function () {
        if (settingHostEl && activeSubTab === 'security' && document.body.contains(settingHostEl)) render(settingHostEl);
      });
    }
    const { esc, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const st = global.SS_STORE.getState();
    if (!st) return;

    const s = st.school || {};
    const isOffline = global.SS_AUTH.isOfflineLocal();
    const udise = isOffline ? (isGu ? 'ઓફલાઈન લોકલ મોડ' : 'Offline Local Mode') : (s.udise_code || '—');
    const syncedAt = st.lastSyncedAt ? new Date(st.lastSyncedAt).toLocaleString() : '—';
    const pendingCnt = global.SS_STORE.getPendingCount();

    ensureUnifiedTileStyles();
    const gc = s.grade_cutoffs || { A: 80, B: 60, C: 45, D: 33 };
    const tabs = [
      { id: 'profile',  icon: '🏫', color: '#1E3A5F', label: isGu ? 'શાળા પ્રોફાઈલ અને લોગો' : 'School Profile & Logo', pill: (s.academic_year || '2026-27') },
      { id: 'grading',  icon: '🎯', color: '#0F766E', label: isGu ? 'ગ્રેડ, વિશ્લેષણ અને નોંધ' : 'Grades, Tiers & Remarks', pill: gc.A + '/' + gc.B + '/' + gc.C + '/' + gc.D },
      { id: 'security', icon: '🔐', color: '#D97706', label: isGu ? 'PIN લોક, સિંક, બેકઅપ & વર્ષ' : 'PIN, Sync, Backup & Year', pill: s.pin_enabled ? (isGu ? '🔒 PIN ચાલુ' : '🔒 PIN On') : (isGu ? 'બેકઅપ & PWA' : 'Backup & PWA') }
    ];

    if (viewMode === 'hub') {
      const tilesHtml = tabs.map(function (tb) {
        return '<button type="button" class="ss-hub-tile" data-set-open="' + tb.id + '">' +
          '<div class="ss-hub-circle" style="background:' + tb.color + ';">' + tb.icon + '</div>' +
          '<div class="ss-hub-name">' + esc(tb.label) + '</div>' +
          '<div class="ss-hub-pill">' + esc(tb.pill) + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-md">' +
          '<div class="ss-ws-bar">' +
            '<h2 class="ss-ws-title"><span>⚙️</span><span>' + (isGu ? 'શાળા સેટિંગ્સ' : 'School Settings') + '</span></h2>' +
            '<span class="hero-chip" style="margin:0;">UDISE: ' + esc(udise) + '</span>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>⚙️</span><span>' + (isGu ? 'સેટિંગ વિભાગ પસંદ કરો' : 'Select Settings Section') + '</span></h3></div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-soft btn-sm" data-action="reorder-menu">↕️ ' + (isGu ? 'સાઇડ મેનુ ક્રમ ગોઠવો' : 'Arrange Side Menu') + '</button>' +
                '<span class="badge badge-teal">' + esc(s.academic_year || '2026-27') + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="card-pad"><div class="ss-hub-grid">' + tilesHtml + '</div></div>' +
          '</div>' +
        '</div>';

      bindSettingEvents(container, isGu);
      return;
    }

    const activeSec = tabs.find(function (tb) { return tb.id === activeSubTab; }) || tabs[0];
    let bodyHtml = '';
    if (activeSubTab === 'profile') bodyHtml = buildProfileHtml(s, isGu, esc);
    else if (activeSubTab === 'grading') bodyHtml = buildGradingHtml(s, isGu, esc);
    else bodyHtml = buildSecurityHtml(st, s, udise, syncedAt, pendingCnt, isOffline, isGu, esc);

    container.innerHTML =
      '<div class="stack-md">' +
        '<div class="ss-ws-bar">' +
          '<h2 class="ss-ws-title hide-mob"><span>' + activeSec.icon + '</span><span>' + esc(activeSec.label) + '</span></h2>' +
          '<div class="ss-ws-controls full-mob">' +
            '<button type="button" id="btn-set-back-hub" class="btn btn-white-hero btn-sm" style="white-space:nowrap;flex-shrink:0;">← ' + (isGu ? 'સેટિંગ મેનુ' : 'Settings Menu') + '</button>' +
            '<select id="set-sec-switch" class="ss-ws-select">' +
              tabs.map(function (tb) { return '<option value="' + tb.id + '"' + (tb.id === activeSubTab ? ' selected' : '') + '>' + tb.icon + ' ' + esc(tb.label) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        bodyHtml +
      '</div>';

    bindSettingEvents(container, isGu);
    if (activeSubTab === 'profile') loadBrandingPreviews(s, isGu);
  }

  function buildProfileHtml(s, isGu, esc) {
    const et = s.exam_titles || {
      term1: { en: 'FIRST TERM EXAMINATION', gu: 'પ્રથમ સત્રાંત પરીક્ષા' },
      term2: { en: 'SECOND TERM EXAMINATION', gu: 'દ્વિતીય સત્રાંત પરીક્ષા' },
      annual: { en: 'ANNUAL EXAMINATION', gu: 'વાર્ષિક પરિણામ પત્રક' }
    };
    return (
      '<form id="form-school-profile" class="stack-lg">' +
        // Card 1: School Identity
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🏫</span><span>' + (isGu ? 'શાળાની મૂળભૂત વિગતો (ગુજરાતી અને અંગ્રેજી)' : 'School Profile (Bilingual EN / GU)') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'આ વિગતો ગુણપત્રક, GR, ID કાર્ડ, LC અને ટાઇમટેબલ PDF પર પ્રિન્ટ થશે.' : 'Printed on all Marksheets, GR Forms, ID Cards, LC & Timetables.') + '</p></div>' +
            '<button type="submit" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'પ્રોફાઈલ સેવ કરો' : 'Save Profile') + '</button>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શાળાનું નામ (ગુજરાતી)' : 'School Name (Gujarati)') + '</label><input type="text" id="set-name-gu" class="input-control" value="' + esc(s.school_name_gu || '') + '" placeholder="દા.ત. સરકારી માધ્યમિક શાળા, હિરપુરા (જલોયા)" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શાળાનું નામ (અંગ્રેજી)' : 'School Name (English)') + '</label><input type="text" id="set-name-en" class="input-control" value="' + esc(s.school_name_en || '') + '" placeholder="e.g. GOVERNMENT SECONDARY SCHOOL" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પેટા-શીર્ષક / બોર્ડ (ગુજરાતી)' : 'Subtitle / Board (Gujarati)') + '</label><input type="text" id="set-sub-gu" class="input-control" value="' + esc(s.subtitle_gu || '') + '" placeholder="ગુજરાત માધ્યમિક અને ઉચ્ચતર માધ્યમિક શિક્ષણ બોર્ડ (GSEB)" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પેટા-શીર્ષક / બોર્ડ (અંગ્રેજી)' : 'Subtitle / Board (English)') + '</label><input type="text" id="set-sub-en" class="input-control" value="' + esc(s.subtitle_en || '') + '" placeholder="Affiliated to GSEB, Gandhinagar" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'સરનામું (ગુજરાતી)' : 'Address (Gujarati)') + '</label><input type="text" id="set-addr-gu" class="input-control" value="' + esc(s.address_gu || '') + '" placeholder="ગામ, તાલુકો, જિલ્લો, પિનકોડ" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'સરનામું (અંગ્રેજી)' : 'Address (English)') + '</label><input type="text" id="set-addr-en" class="input-control" value="' + esc(s.address_en || '') + '" placeholder="Village, Taluka, District, Pin" /></div>' +
            '</div>' +

            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'GSEB ઇન્ડેક્સ નં.' : 'GSEB Index No.') + '</label><input type="text" id="set-index" class="input-control" value="' + esc(s.gseb_index_no || '') + '" placeholder="e.g. 54.0123" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'શૈક્ષણિક વર્ષ' : 'Academic Year') + '</label><input type="text" id="set-ay" class="input-control" value="' + esc(s.academic_year || '2026-27') + '" placeholder="2026-27" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પરિણામ તારીખ (ડિફોલ્ટ)' : 'Default Issue Date') + '</label><input type="date" id="set-issue-date" class="input-control" value="' + esc(s.default_issue_date || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'આચાર્યશ્રીનું નામ (ગુજ)' : 'Principal Name (GU)') + '</label><input type="text" id="set-princ-gu" class="input-control" value="' + esc(s.principal_name_gu || '') + '" /></div>' +
            '</div>' +

            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'આચાર્યશ્રીનું નામ (અંગ્રેજી)' : 'Principal Name (EN)') + '</label><input type="text" id="set-princ-en" class="input-control" value="' + esc(s.principal_name_en || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'આચાર્ય હોદ્દો (ગુજરાતી)' : 'Principal Designation (GU)') + '</label><input type="text" id="set-desig-gu" class="input-control" value="' + esc(s.principal_desig_gu || 'આચાર્યશ્રી') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'આચાર્ય હોદ્દો (અંગ્રેજી)' : 'Principal Designation (EN)') + '</label><input type="text" id="set-desig-en" class="input-control" value="' + esc(s.principal_desig_en || 'Principal') + '" /></div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Card 2: Branding (Logo & Principal Signature -> Private Supabase Storage + IndexedDB)
        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>🖼️</span><span>' + (isGu ? 'શાળાનો લોગો અને આચાર્યની સહી' : 'School Logo & Principal Signature') + '</span></h3><p class="card-subtitle">' + (isGu ? 'ઓફલાઇન કેશ + પ્રાઇવેટ ક્લાઉડ સ્ટોરેજમાં સુરક્ષિત રહેશે.' : 'Stored in IndexedDB offline cache + private per-school cloud storage.') + '</p></div></div>' +
          '<div class="card-pad form-grid-2">' +
            '<div class="upload-asset-box">' +
              '<div id="preview-school-logo" class="asset-thumb-box">' + (isGu ? 'લોગો નથી' : 'No Logo') + '</div>' +
              '<div class="stack-sm" style="flex:1;">' +
                '<div class="field-label">' + (isGu ? 'શાળાનો લોગો (PNG / JPG)' : 'School Logo (PNG / JPG)') + '</div>' +
                '<div class="btn-row">' +
                  '<button type="button" id="btn-upload-logo" class="btn btn-primary btn-sm">📤 ' + (isGu ? 'અપલોડ કરો' : 'Upload') + '</button>' +
                  '<button type="button" id="btn-remove-logo" class="btn btn-outline btn-sm">' + (isGu ? 'દૂર કરો' : 'Remove') + '</button>' +
                  '<input type="file" id="inp-logo-file" accept="image/png,image/jpeg,image/webp,image/svg+xml" class="hidden" />' +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="upload-asset-box">' +
              '<div id="preview-princ-sign" class="asset-thumb-box asset-thumb-wide">' + (isGu ? 'સહી નથી' : 'No Sign') + '</div>' +
              '<div class="stack-sm" style="flex:1;">' +
                '<div class="field-label">' + (isGu ? 'આચાર્યશ્રીની ડિજિટલ સહી (વૈકલ્પિક)' : 'Principal Signature (Optional)') + '</div>' +
                '<div class="btn-row">' +
                  '<button type="button" id="btn-upload-sign" class="btn btn-teal btn-sm">✍️ ' + (isGu ? 'સહી અપલોડ' : 'Upload Sign') + '</button>' +
                  '<button type="button" id="btn-remove-sign" class="btn btn-outline btn-sm">' + (isGu ? 'દૂર કરો' : 'Remove') + '</button>' +
                  '<input type="file" id="inp-sign-file" accept="image/png,image/jpeg,image/webp" class="hidden" />' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Card 3: Exam Titles & Vacation Note
        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>📋</span><span>' + (isGu ? 'પરીક્ષા શીર્ષકો અને વેકેશન નોંધ' : 'Exam Titles & Vacation Notice') + '</span></h3></div></div>' +
          '<div class="card-pad stack-md">' +
            '<div class="form-grid-3">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રથમ સત્ર (ગુજ)' : 'First Term (GU)') + '</label><input type="text" id="set-et-t1-gu" class="input-control" value="' + esc((et.term1 && et.term1.gu) || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'દ્વિતીય સત્ર (ગુજ)' : 'Second Term (GU)') + '</label><input type="text" id="set-et-t2-gu" class="input-control" value="' + esc((et.term2 && et.term2.gu) || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વાર્ષિક પરીક્ષા (ગુજ)' : 'Annual Exam (GU)') + '</label><input type="text" id="set-et-an-gu" class="input-control" value="' + esc((et.annual && et.annual.gu) || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રથમ સત્ર (EN)' : 'First Term (EN)') + '</label><input type="text" id="set-et-t1-en" class="input-control" value="' + esc((et.term1 && et.term1.en) || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'દ્વિતીય સત્ર (EN)' : 'Second Term (EN)') + '</label><input type="text" id="set-et-t2-en" class="input-control" value="' + esc((et.term2 && et.term2.en) || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વાર્ષિક પરીક્ષા (EN)' : 'Annual Exam (EN)') + '</label><input type="text" id="set-et-an-en" class="input-control" value="' + esc((et.annual && et.annual.en) || '') + '" /></div>' +
            '</div>' +

            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વેકેશન સૂચના (ગુજરાતી — ખાલી રાખવાથી PDF માં નહીં દેખાય)' : 'Vacation Note (GU — leave blank to hide)') + '</label><textarea id="set-vac-gu" rows="2" class="textarea-control">' + esc(s.vacation_note_gu || '') + '</textarea></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વેકેશન સૂચના (અંગ્રેજી)' : 'Vacation Note (EN)') + '</label><textarea id="set-vac-en" rows="2" class="textarea-control">' + esc(s.vacation_note_en || '') + '</textarea></div>' +
            '</div>' +

            '<label class="check-row"><input type="checkbox" id="set-show-partb"' + (s.show_part_b_marks ? ' checked' : '') + ' />' +
              '<span><strong>' + (isGu ? 'ભાગ-બ (સહ-અભ્યાસિક) વિષયોના ગુણ ગુણપત્રક PDF માં બતાવો' : 'Show numeric marks for Part B subjects on Marksheet PDF') + '</strong></span>' +
            '</label>' +

            '<div style="display:flex;justify-content:flex-end;">' +
              '<button type="submit" class="btn btn-teal">💾 ' + (isGu ? 'તમામ શાળા વિગતો સેવ કરો' : 'Save School Profile') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</form>'
    );
  }

  function buildGradingHtml(s, isGu, esc) {
    const gc = s.grade_cutoffs || { A: 80, B: 60, C: 45, D: 33 };
    const dc = s.diagnostic_cutoffs || { excellent: 80, good: 60, average: 40 };
    const rt = s.remark_templates || { en: {}, gu: {} };
    const rtEn = rt.en || {};
    const rtGu = rt.gu || {};

    return (
      '<form id="form-grading-rules" class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🎯</span><span>' + (isGu ? 'ગુણપત્રક ગ્રેડ કટ-ઓફ (A–E) અને વિશ્લેષણ સ્તર (%)' : 'Marksheet Grade Cut-offs (A–E) & Diagnostic Tiers (%)') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'ગ્રેડ D થી ઓછા ટકાને ગ્રેડ E મળશે. વિશ્લેષણમાં Average થી ઓછાને ઉપચાર યાદીમાં ગણાશે.' : 'Below D gets Grade E. Below Average goes to Remedial Lists.') + '</p></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="chip-preset" data-grade-preset="80,60,45,33">80 / 60 / 45 / 33</button>' +
              '<button type="button" class="chip-preset" data-grade-preset="80,65,50,33">80 / 65 / 50 / 33</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="form-grid-4">' +
              '<div class="field-group"><label class="field-label" style="color:var(--success-700);">' + (isGu ? 'ગ્રેડ A (≥ %)' : 'Grade A (≥ %)') + '</label><input type="number" min="1" max="100" id="set-gr-a" class="input-control text-center" value="' + esc(gc.A) + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--info-700);">' + (isGu ? 'ગ્રેડ B (≥ %)' : 'Grade B (≥ %)') + '</label><input type="number" min="1" max="99" id="set-gr-b" class="input-control text-center" value="' + esc(gc.B) + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--navy-800);">' + (isGu ? 'ગ્રેડ C (≥ %)' : 'Grade C (≥ %)') + '</label><input type="number" min="1" max="98" id="set-gr-c" class="input-control text-center" value="' + esc(gc.C) + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--warn-800);">' + (isGu ? 'ગ્રેડ D (≥ %)' : 'Grade D (≥ %)') + '</label><input type="number" min="1" max="97" id="set-gr-d" class="input-control text-center" value="' + esc(gc.D) + '" /></div>' +
            '</div>' +
            '<div class="sub-box">' +
              '<div class="sub-box-title">' + (isGu ? 'નિદાનાત્મક વિશ્લેષણ (Diagnostics & Remedial) સ્તર %' : 'Section-Wise Diagnostic & Remedial Cut-offs (%)') + '</div>' +
              '<div class="form-grid-3">' +
                '<div class="field-group"><label class="field-label" style="color:var(--success-700);">★ ' + (isGu ? 'ઉત્તમ (Excellent ≥ %)' : 'Excellent (≥ %)') + '</label><input type="number" min="1" max="100" id="set-dg-exc" class="input-control text-center" value="' + esc(dc.excellent) + '" /></div>' +
                '<div class="field-group"><label class="field-label" style="color:var(--info-700);">▲ ' + (isGu ? 'સારું (Good ≥ %)' : 'Good (≥ %)') + '</label><input type="number" min="1" max="99" id="set-dg-good" class="input-control text-center" value="' + esc(dc.good) + '" /></div>' +
                '<div class="field-group"><label class="field-label" style="color:var(--warn-800);">● ' + (isGu ? 'મધ્યમ (Average ≥ %)' : 'Average (≥ %)') + '</label><input type="number" min="1" max="98" id="set-dg-avg" class="input-control text-center" value="' + esc(dc.average) + '" /></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // EN / GU Remark Templates
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>✨</span><span>' + (isGu ? 'શિક્ષક નોંધ (Remark) ટેમ્પ્લેટ્સ — ગુજરાતી અને અંગ્રેજી' : 'EN / GU Auto-Fill Remark Templates') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'મજબૂત અને નબળા વિભાગ આપમેળે ભરવા {strong} અને {weak} વાપરો.' : 'Use {strong} and {weak} placeholders for auto-inserted section names.') + '</p></div>' +
            '<button type="submit" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'નિયમો સેવ કરો' : 'Save Rules') + '</button>' +
          '</div>' +
          '<div class="card-pad form-grid-2">' +
            '<div class="stack-sm">' +
              '<div class="sub-box-title">ગુજરાતી ટેમ્પ્લેટ્સ</div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--success-700);">★ ઉત્તમ (Excellent)</label><input type="text" id="set-rt-gu-exc" class="input-control" value="' + esc(rtGu.excellent || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--info-700);">▲ સારું (Good)</label><input type="text" id="set-rt-gu-good" class="input-control" value="' + esc(rtGu.good || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--warn-800);">● મધ્યમ (Average)</label><input type="text" id="set-rt-gu-avg" class="input-control" value="' + esc(rtGu.average || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--danger-700);">⚠ સુધારાની જરૂર</label><input type="text" id="set-rt-gu-imp" class="input-control" value="' + esc(rtGu.needs_improvement || '') + '" /></div>' +
            '</div>' +
            '<div class="stack-sm">' +
              '<div class="sub-box-title">English Templates</div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--success-700);">★ Excellent</label><input type="text" id="set-rt-en-exc" class="input-control" value="' + esc(rtEn.excellent || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--info-700);">▲ Good</label><input type="text" id="set-rt-en-good" class="input-control" value="' + esc(rtEn.good || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--warn-800);">● Average</label><input type="text" id="set-rt-en-avg" class="input-control" value="' + esc(rtEn.average || '') + '" /></div>' +
              '<div class="field-group"><label class="field-label" style="color:var(--danger-700);">⚠ Needs Improvement</label><input type="text" id="set-rt-en-imp" class="input-control" value="' + esc(rtEn.needs_improvement || '') + '" /></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</form>'
    );
  }

  function suggestNextAcademicYear(curAy) {
    const m = String(curAy || '2026-27').match(/^(\d{4})[-–](\d{2,4})$/);
    if (!m) return '2027-28';
    const y1 = parseInt(m[1], 10) + 1;
    const y2 = String(y1 + 1).slice(-2);
    return y1 + '-' + y2;
  }

  function buildSecurityHtml(st, s, udise, syncedAt, pendingCnt, isOffline, isGu, esc) {
    const prot = Array.isArray(s.pin_protected_tabs) ? s.pin_protected_tabs : ['gr', 'lc', 'setting'];
    const backupStr = s.last_backup_at ? new Date(s.last_backup_at).toLocaleString() : (isGu ? 'હજુ બેકઅપ લીધેલ નથી' : 'No backup yet');

    return (
      '<div class="stack-lg">' +
        // Card 1: 4-Digit Principal PIN Lock
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🔐</span><span>' + (isGu ? '4-અંકનો આચાર્ય PIN લોક (વૈકલ્પિક)' : 'Optional 4-Digit Principal PIN Lock') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'GR રજિસ્ટર, LC અને સેટિંગ્સને અનધિકૃત ફેરફારથી સુરક્ષિત રાખો.' : 'Protect GR Register, LC issuance, and Setting on shared school computers.') + '</p></div>' +
            '<span class="badge ' + (s.pin_enabled ? 'badge-success' : 'badge-muted') + '">' + (s.pin_enabled ? (isGu ? '🔒 PIN ચાલુ' : '🔒 PIN Active') : (isGu ? 'PIN બંધ' : 'PIN Off')) + '</span>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="field-group">' +
                '<label class="field-label">' + (isGu ? '4-અંકનો નવો PIN દાખલ કરો (0–9)' : 'Set / Change 4-Digit PIN (0–9)') + '</label>' +
                '<input type="password" id="set-pin-code" inputmode="numeric" maxlength="4" class="input-control text-center" style="letter-spacing:0.4em;font-size:18px;" placeholder="••••" />' +
              '</div>' +
              '<div class="field-group">' +
                '<label class="field-label">' + (isGu ? 'PIN થી સુરક્ષિત વિભાગો' : 'PIN Protected Sections') + '</label>' +
                '<div class="btn-row" style="padding-top:8px;">' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="gr"' + (prot.includes('gr') ? ' checked' : '') + ' /> GR</label>' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="lc"' + (prot.includes('lc') ? ' checked' : '') + ' /> LC</label>' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="finance"' + (prot.includes('finance') ? ' checked' : '') + ' /> ' + (isGu ? 'હિસાબ' : 'Accounts') + '</label>' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="committees"' + (prot.includes('committees') ? ' checked' : '') + ' /> ' + (isGu ? 'સમિતિ' : 'Committees') + '</label>' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="activities"' + (prot.includes('activities') ? ' checked' : '') + ' /> ' + (isGu ? 'પ્રવૃત્તિ' : 'Activities') + '</label>' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="omr"' + (prot.includes('omr') ? ' checked' : '') + ' /> OMR</label>' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="principal"' + (prot.includes('principal') ? ' checked' : '') + ' /> ' + (isGu ? 'આચાર્ય' : 'Principal') + '</label>' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="attendance"' + (prot.includes('attendance') ? ' checked' : '') + ' /> ' + (isGu ? 'હાજરી' : 'Attendance') + '</label>' +
                  '<label class="check-pill"><input type="checkbox" class="pin-tab-chk" value="setting"' + (prot.includes('setting') ? ' checked' : '') + ' /> ' + (isGu ? 'સેટિંગ' : 'Setting') + '</label>' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-enable-pin" class="btn btn-primary btn-sm">🔐 ' + (s.pin_enabled ? (isGu ? 'PIN અપડેટ કરો' : 'Update PIN') : (isGu ? 'PIN લોક ચાલુ કરો' : 'Enable PIN Lock')) + '</button>' +
              (s.pin_enabled ? '<button type="button" id="btn-lock-now" class="btn btn-outline btn-sm">🔒 ' + (isGu ? 'અત્યારે લોક કરો' : 'Lock Now') + '</button>' : '') +
              (s.pin_enabled ? '<button type="button" id="btn-disable-pin" class="btn btn-danger-soft btn-sm">' + (isGu ? 'PIN લોક બંધ કરો' : 'Disable PIN') + '</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>' +

        // Card 2: Cloud Sync & UDISE Session
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>☁️</span><span>' + (isGu ? 'ક્લાઉડ સિંક અને UDISE એકાઉન્ટ' : 'Cloud Sync & UDISE Account') + '</span></h3></div>' +
          '</div>' +
          '<div class="card-pad">' +
            '<div class="sub-box" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">' +
              '<div>' +
                '<div style="font-size:12px;color:var(--text-muted);font-weight:600;">UDISE</div>' +
                '<div style="font-size:19px;font-weight:700;color:var(--navy-800);letter-spacing:0.04em;">' + esc(udise) + '</div>' +
                '<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">' + (isGu ? 'છેલ્લું સિંક: ' : 'Last Sync: ') + esc(syncedAt) + ' &bull; ' + (isGu ? 'બાકી સિંક: ' : 'Pending queue: ') + pendingCnt + '</div>' +
              '</div>' +
              '<div class="btn-row">' +
                (!isOffline ? '<button type="button" id="btn-setting-sync" class="btn btn-teal btn-sm">🔄 ' + (isGu ? 'ક્લાઉડ સિંક તપાસો' : 'Sync Cloud Now') + '</button>' : '') +
                (!isOffline ? '<button type="button" id="btn-shared-pc-logout" class="btn btn-outline btn-sm">🧹 ' + (isGu ? 'કેશ સાફ & લોગઆઉટ (Shared PC)' : 'Wipe Cache & Logout (Shared PC)') + '</button>' : '') +
                '<button type="button" data-action="logout" class="btn btn-danger-soft btn-sm">🚪 ' + (isOffline ? (isGu ? 'શાળા UDISE લોગિન' : 'School UDISE Login') : (isGu ? 'UDISE લોગઆઉટ' : 'UDISE Logout')) + '</button>' +
              '</div>' +
            '</div>' +
            (!isOffline
              ? '<div class="field-hint" style="margin-top:8px;">🛡️ ' +
                  (isGu
                    ? 'શેર્ડ PC સુરક્ષા: તમામ ડેટા ક્લાઉડમાં સિંક હોય ત્યારે લોગઆઉટ કરતાં જ આ ડિવાઇસનો લોકલ ડેટા અને ફોટો કેશ આપમેળે સાફ થઈ જાય છે.'
                    : 'Shared-PC Privacy: Logging out when all edits are synced automatically clears cached school records and photos from this browser.') +
                '</div>'
              : '') +
          '</div>' +
        '</div>' +

        // Card 3: Full JSON Backup & Restore
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>💾</span><span>' + (isGu ? 'સંપૂર્ણ JSON બેકઅપ અને રિસ્ટોર' : 'Full JSON Backup & Restore') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'છેલ્લું બેકઅપ: ' : 'Last Backup: ') + esc(backupStr) + '</p></div>' +
          '</div>' +
          '<div class="card-pad stack-sm">' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-download-backup" class="btn btn-primary">📥 ' + (isGu ? 'સંપૂર્ણ JSON બેકઅપ ડાઉનલોડ' : 'Download Full JSON Backup') + '</button>' +
              '<button type="button" id="btn-restore-backup" class="btn btn-outline">📤 ' + (isGu ? 'JSON બેકઅપ રિસ્ટોર કરો' : 'Restore JSON Backup') + '</button>' +
              '<input type="file" id="inp-restore-json" accept=".json,application/json" class="hidden" />' +
            '</div>' +
            (function () {
              if (!lastRestoreResult) return '';
              const r = lastRestoreResult;
              const livePending = global.SS_STORE.getPendingCount();
              const fullySynced = Boolean(r.synced && livePending === 0 && r.integrityOk);
              if (fullySynced) {
                return '<div class="tt-banner tt-banner-ok" style="font-size:12.5px;"><span>✅ ' +
                  (isGu
                    ? ('રિસ્ટોર અને ક્લાઉડ સિંક 100% ચકાસાયેલ! (' + r.actualTotalRows + '/' + r.restoredRows + ' રેકોર્ડ મેળ ખાધા • ' + r.deletedGhostRows + ' વધારાના રેકોર્ડ સાફ • બાકી સિંક: 0)')
                    : ('Restore & Cloud Sync 100% Verified! (' + r.actualTotalRows + '/' + r.restoredRows + ' rows matched • ' + r.deletedGhostRows + ' ghost rows cleaned • Pending: 0)')) +
                  '</span></div>';
              }
              return '<div class="tt-banner tt-banner-err" style="font-size:12.5px;background:#FFFBEB;border-color:#F59E0B;color:#92400E;"><span>⚠️ ' +
                (isGu
                  ? ('લોકલ રિસ્ટોર થયું (' + r.actualTotalRows + ' રેકોર્ડ), પરંતુ ક્લાઉડ સિંક બાકી છે (બાકી સિંક: ' + livePending + '). ઇન્ટરનેટ ચાલુ રાખી ઉપરનું "🔄 ક્લાઉડ સિંક તપાસો" બટન દબાવો.')
                  : ('Restored locally (' + r.actualTotalRows + ' rows), but cloud sync is incomplete (Pending: ' + livePending + '). Reconnect and tap "Sync Cloud Now" above.')) +
                '</span></div>';
            })() +
          '</div>' +
        '</div>' +

        // Card 4: Installable Offline-Ready PWA (Live Supabase Cloud Sync Intact)
        (function () {
          const pwa = global.SS_PWA || {};
          const appVer = (global.SS_CONFIG && global.SS_CONFIG.VERSION) || '2.7.1';
          const installed = typeof pwa.isInstalled === 'function' && pwa.isInstalled();
          const canInstall = Boolean(pwa.deferredPrompt);
          const updReady = typeof pwa.isUpdateReady === 'function' && pwa.isUpdateReady();
          return '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📲</span><span>' + (isGu ? 'મોબાઇલ / PC એપ (PWA + ઓટો અપડેટ)' : 'Mobile / PC App (PWA + Auto-Update)') + '</span></h3>' +
              '<p class="card-subtitle">' + (isGu ? 'નેટવર્ક ચાલુ હોય ત્યારે નવા અપડેટ્સ આપમેળે લોડ થાય છે અને નેટવર્ક ન હોય ત્યારે એપ ઓફલાઇન પણ ચાલે છે.' : 'Network-First auto-updates load fresh code immediately online while keeping full offline access.') + '</p></div>' +
              '<span class="badge ' + (updReady ? 'badge-warn' : installed ? 'badge-success' : (canInstall ? 'badge-teal' : 'badge-navy')) + '">' + (updReady ? (isGu ? '✨ અપડેટ તૈયાર' : '✨ Update Ready') : installed ? ('✅ v' + appVer) : ('PWA v' + appVer)) + '</span>' +
            '</div>' +
            '<div class="card-pad stack-sm">' +
              '<div class="btn-row">' +
                (canInstall
                  ? '<button type="button" id="btn-pwa-install" class="btn btn-teal">📲 ' + (isGu ? 'હમણાં એપ ઇન્સ્ટોલ કરો' : 'Install App Now') + '</button>'
                  : ('<span class="field-hint">' + (installed
                      ? (isGu ? ('ઇન્સ્ટોલ કરેલ એપ વર્ઝન v' + appVer + ' ચાલી રહ્યું છે.') : ('Running installed PWA v' + appVer + '.'))
                      : (isGu ? 'Chrome / Edge ના મેનુ (⋮) માંથી "Install App" અથવા "Add to Home Screen" પસંદ કરો.' : 'Open browser menu (⋮) → "Install App" / "Add to Home Screen".')) + '</span>')) +
                '<button type="button" id="btn-pwa-refresh" class="btn btn-teal btn-sm">🔄 ' + (isGu ? 'તાજું અપડેટ લોડ કરો (Force Refresh)' : 'Force Refresh Latest Update') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        })() +

        // Card 5: Safe 2-Step New Academic Year Rollover
        (function () {
          const curAy = s.academic_year || '2026-27';
          const nextAy = suggestNextAcademicYear(curAy);
          const act9 = (st.students || []).filter(function (x) { return x.status === 'active' && String(x.standard) === '9'; }).length;
          const act10 = (st.students || []).filter(function (x) { return x.status === 'active' && String(x.standard) === '10'; }).length;
          const act11 = (st.students || []).filter(function (x) { return x.status === 'active' && String(x.standard) === '11'; }).length;
          const act12 = (st.students || []).filter(function (x) { return x.status === 'active' && String(x.standard) === '12'; }).length;
          return '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🗓️</span><span>' + (isGu ? 'નવું શૈક્ષણિક વર્ષ શરૂ કરો (Safe Academic Year Rollover)' : 'Start New Academic Year (Safe Rollover)') + '</span></h3>' +
              '<p class="card-subtitle">' + (isGu ? 'જૂના વર્ષનો કોઈપણ રેકોર્ડ (GR, રજા, પરિણામ, હિસાબ, ઠરાવ) ડિલીટ થતો નથી — નવા વર્ષ માટે CL/હાજરી/પરીક્ષા આપમેળે ફ્રેશ શરૂ થશે.' : 'Preserves all historical records (GR, leaves, results, accounts, resolutions) while starting fresh ledgers for the new academic year.') + '</p></div>' +
              '<span class="badge badge-navy">' + (isGu ? 'ચાલુ વર્ષ: ' : 'Current: ') + esc(curAy) + '</span>' +
            '</div>' +
            '<div class="card-pad stack-md">' +
              '<div class="sub-box stack-sm">' +
                '<div style="font-weight:700;font-size:13px;color:var(--navy-800);">' + (isGu ? 'સ્ટેપ ૧: ફરજિયાત આર્કાઇવ બેકઅપ ડાઉનલોડ કરો' : 'Step 1: Mandatory Archive Backup') + ' ' + (rolloverBackedUp ? '<span class="badge badge-success">✅ પૂર્ણ</span>' : '<span class="badge badge-warn">બાકી</span>') + '</div>' +
                '<div class="field-hint">' + (isGu ? ('ચાલુ વર્ષ ' + curAy + ' નો સંપૂર્ણ JSON બેકઅપ સાચવ્યા બાદ જ સ્ટેપ ૨ અનલોક થશે.') : ('Download full JSON backup of ' + curAy + ' to unlock Step 2.')) + '</div>' +
                '<div><button type="button" id="btn-rollover-backup" class="btn btn-primary btn-sm">📥 ' + (isGu ? ('વર્ષ ' + curAy + ' નો આર્કાઇવ બેકઅપ ડાઉનલોડ') : ('Download ' + curAy + ' Archive Backup')) + '</button></div>' +
              '</div>' +
              '<div class="sub-box stack-sm" style="' + (rolloverBackedUp ? '' : 'opacity:0.55;pointer-events:none;') + '">' +
                '<div style="font-weight:700;font-size:13px;color:var(--navy-800);">' + (isGu ? 'સ્ટેપ ૨: નવા વર્ષની સેટિંગ્સ અને ઓટો બઢતી' : 'Step 2: New Year Settings & Safe Promotion') + '</div>' +
                '<div class="form-grid-2">' +
                  '<div class="field-group"><label class="field-label">' + (isGu ? 'નવું શૈક્ષણિક વર્ષ*' : 'New Academic Year*') + '</label><input type="text" id="inp-rollover-ay" class="input-control fin-num" value="' + esc(nextAy) + '" placeholder="2027-28" /></div>' +
                  '<div class="field-group"><label class="field-label">' + (isGu ? 'હાલના ચાલુ વિદ્યાર્થીઓ (GR)' : 'Current Active Students') + '</label><div class="field-hint" style="padding-top:8px;"><strong>Std 9:</strong> ' + act9 + ' • <strong>Std 10:</strong> ' + act10 + ' • <strong>Std 11:</strong> ' + act11 + ' • <strong>Std 12:</strong> ' + act12 + '</div></div>' +
                '</div>' +
                '<div class="stack-sm">' +
                  '<label class="check-pill"><input type="checkbox" id="chk-ro-passout" checked /> ' + (isGu ? 'ધોરણ 10 (' + act10 + ') અને ધોરણ 12 (' + act12 + ') ના વિદ્યાર્થીઓને "પાસ-આઉટ (passed_out)" માર્ક કરો (GR રેકોર્ડ સલામત રહેશે)' : 'Mark Std 10 (' + act10 + ') & Std 12 (' + act12 + ') students as Passed Out (GR preserved)') + '</label>' +
                  '<label class="check-pill"><input type="checkbox" id="chk-ro-promote" checked /> ' + (isGu ? 'ધોરણ 9 (' + act9 + ') → ધોરણ 10 અને ધોરણ 11 (' + act11 + ') → ધોરણ 12 માં ઓટો બઢતી કરો (મેચિંગ વર્ગમાં)' : 'Auto-promote Std 9 (' + act9 + ') → 10 and Std 11 (' + act11 + ') → 12 into matching classes') + '</label>' +
                  '<label class="check-pill"><input type="checkbox" id="chk-ro-bal" /> ' + (isGu ? 'બાળ સમિતિના વિદ્યાર્થી પ્રમુખ/સભ્યો ખાલી કરો (નવા વર્ષની સમિતિ રચના માટે)' : 'Clear Bal Samiti student leaders/members for new academic council') + '</label>' +
                '</div>' +
                '<div><button type="button" id="btn-rollover-run" class="btn btn-teal">🚀 ' + (isGu ? 'નવું શૈક્ષણિક વર્ષ શરૂ કરો અને ક્લાઉડ સિંક કરો' : 'Start New Academic Year & Sync') + '</button></div>' +
              '</div>' +
            '</div>' +
          '</div>';
        })() +

        // Card 6: Automated Core System Self-Tests (Result, GR Tarij, Timetable, Proxy, Finance, Ops)
        (function () {
          const d = lastSelfTestResult;
          const diagBody = d
            ? ('<div class="stack-sm">' +
                '<div class="tt-banner ' + (d.allPassed ? 'tt-banner-ok' : 'tt-banner-err') + '">' +
                  '<span>' + (d.allPassed ? '✅ ' : '❌ ') + (isGu ? ('કુલ ' + d.passedCount + ' / ' + d.totalCount + ' કોર સિસ્ટમ ટેસ્ટ પાસ!') : (d.passedCount + ' / ' + d.totalCount + ' Core System Tests Passed!')) + '</span>' +
                  '<span class="badge badge-navy">RAM-Isolated</span>' +
                '</div>' +
                '<div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>' + (isGu ? 'ટેસ્ટ' : 'Test') + '</th><th>' + (isGu ? 'વિગત' : 'Detail') + '</th><th class="text-center">' + (isGu ? 'સ્થિતિ' : 'Status') + '</th></tr></thead><tbody>' +
                  d.results.map(function (r, idx) {
                    return '<tr><td>' + (idx + 1) + '</td><td><strong>' + esc(isGu ? r.nameGu : r.nameEn) + '</strong></td><td class="fin-num" style="font-size:12px;">' + esc(r.detail) + '</td><td class="text-center"><span class="badge ' + (r.pass ? 'badge-success' : 'badge-danger') + '">' + (r.pass ? 'PASS' : 'FAIL') + '</span></td></tr>';
                  }).join('') +
                '</tbody></table></div>' +
              '</div>')
            : '<div class="field-hint">' + (isGu ? 'પરિણામ (Blank/0/AB/0.5/ગ્રેડ/રેન્ક), GR તારીજ, ટાઇમટેબલ, ઓટો-પ્રોક્સી, હિસાબ (8), હાજરી (8) અને નવા વર્ષ રોલઓવર ના તમામ 11 કોર ગણતરી ટેસ્ટ અલગ મેમરીમાં ચકાસો — તમારા અસલ ડેટામાં કોઈ ફેરફાર થતો નથી.' : 'Run 11 RAM-isolated checks across Result, GR Tarij, Timetable, Auto-Proxy, Finance (8), Ops (8) & Year-End Rollover without touching live school data.') + '</div>';

          return '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>🧪</span><span>' + (isGu ? 'કોર સિસ્ટમ ચોકસાઈ ટેસ્ટ (11 ઓટો-ટેસ્ટ)' : 'Core System Accuracy Self-Tests (11 Automated Checks)') + '</span></h3></div>' +
              '<button type="button" id="btn-run-core-selftest" class="btn btn-teal btn-sm">▶ ' + (isGu ? 'ઓટો-ટેસ્ટ ચલાવો' : 'Run All Tests') + '</button>' +
            '</div>' +
            '<div class="card-pad">' + diagBody + '</div>' +
          '</div>';
        })() +
      '</div>'
    );
  }

  async function loadBrandingPreviews(s, isGu) {
    const logoBox = document.getElementById('preview-school-logo');
    const signBox = document.getElementById('preview-princ-sign');
    if (logoBox && s.logo_path) {
      const url = await global.SS_PHOTOS.getAssetDataUrl(s.logo_path);
      if (url) logoBox.innerHTML = '<img src="' + url + '" alt="Logo" />';
    }
    if (signBox && s.principal_sign_path) {
      const url = await global.SS_PHOTOS.getAssetDataUrl(s.principal_sign_path);
      if (url) signBox.innerHTML = '<img src="' + url + '" alt="Sign" />';
    }
  }

  function bindSettingEvents(container, isGu) {
    container.querySelectorAll('[data-set-open]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeSubTab = btn.getAttribute('data-set-open');
        viewMode = 'section';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    const backSetBtn = document.getElementById('btn-set-back-hub');
    if (backSetBtn) {
      backSetBtn.addEventListener('click', function () {
        viewMode = 'hub';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    const setSecSel = document.getElementById('set-sec-switch');
    if (setSecSel) {
      setSecSel.addEventListener('change', function () {
        activeSubTab = setSecSel.value;
        viewMode = 'section';
        render(container);
      });
    }

    // Save Profile Form
    const profileForm = document.getElementById('form-school-profile');
    if (profileForm) {
      profileForm.addEventListener('submit', function (e) {
        e.preventDefault();
        global.SS_STORE.updateSchool({
          school_name_gu: document.getElementById('set-name-gu').value.trim(),
          school_name_en: document.getElementById('set-name-en').value.trim(),
          subtitle_gu: document.getElementById('set-sub-gu').value.trim(),
          subtitle_en: document.getElementById('set-sub-en').value.trim(),
          address_gu: document.getElementById('set-addr-gu').value.trim(),
          address_en: document.getElementById('set-addr-en').value.trim(),
          gseb_index_no: document.getElementById('set-index').value.trim(),
          academic_year: document.getElementById('set-ay').value.trim() || '2026-27',
          default_issue_date: document.getElementById('set-issue-date').value || null,
          principal_name_gu: document.getElementById('set-princ-gu').value.trim(),
          principal_name_en: document.getElementById('set-princ-en').value.trim(),
          principal_desig_gu: document.getElementById('set-desig-gu').value.trim() || 'આચાર્યશ્રી',
          principal_desig_en: document.getElementById('set-desig-en').value.trim() || 'Principal',
          exam_titles: {
            term1:  { gu: document.getElementById('set-et-t1-gu').value.trim() || 'પ્રથમ સત્રાંત પરીક્ષા', en: document.getElementById('set-et-t1-en').value.trim() || 'FIRST TERM EXAMINATION' },
            term2:  { gu: document.getElementById('set-et-t2-gu').value.trim() || 'દ્વિતીય સત્રાંત પરીક્ષા', en: document.getElementById('set-et-t2-en').value.trim() || 'SECOND TERM EXAMINATION' },
            annual: { gu: document.getElementById('set-et-an-gu').value.trim() || 'વાર્ષિક પરિણામ પત્રક', en: document.getElementById('set-et-an-en').value.trim() || 'ANNUAL EXAMINATION' }
          },
          vacation_note_gu: document.getElementById('set-vac-gu').value.trim(),
          vacation_note_en: document.getElementById('set-vac-en').value.trim(),
          show_part_b_marks: document.getElementById('set-show-partb').checked
        });
        global.SS_UI.showToast(isGu ? 'શાળાની વિગતો સફળતાપૂર્વક સેવ થઈ!' : 'School profile saved!', 'success');
      });
    }

    // Logo & Principal Signature Uploads
    const logoBtn = document.getElementById('btn-upload-logo');
    const logoInp = document.getElementById('inp-logo-file');
    const logoRem = document.getElementById('btn-remove-logo');
    if (logoBtn && logoInp) {
      logoBtn.addEventListener('click', function () { logoInp.click(); });
      logoInp.addEventListener('change', async function (e) {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const dataUrl = await global.SS_PHOTOS.compressImageFile(f, { maxW: 320, maxH: 320, preservePng: true });
          const path = await global.SS_PHOTOS.saveAsset('branding/logo.png', dataUrl);
          global.SS_STORE.updateSchool({ logo_path: path });
          document.getElementById('preview-school-logo').innerHTML = '<img src="' + dataUrl + '" alt="Logo" />';
          global.SS_UI.showToast(isGu ? 'શાળાનો લોગો અપલોડ થયો!' : 'School logo uploaded!', 'success');
        } catch (err) {
          global.SS_UI.showToast(isGu ? 'લોગો અપલોડમાં ખામી આવી.' : 'Logo upload failed.', 'error');
        }
        e.target.value = '';
      });
    }
    if (logoRem) {
      logoRem.addEventListener('click', async function () {
        const st = global.SS_STORE.getState();
        if (st.school.logo_path) await global.SS_PHOTOS.deleteAsset(st.school.logo_path);
        global.SS_STORE.updateSchool({ logo_path: '' });
        document.getElementById('preview-school-logo').textContent = isGu ? 'લોગો નથી' : 'No Logo';
        global.SS_UI.showToast(isGu ? 'લોગો દૂર કર્યો.' : 'Logo removed.', 'info');
      });
    }

    const signBtn = document.getElementById('btn-upload-sign');
    const signInp = document.getElementById('inp-sign-file');
    const signRem = document.getElementById('btn-remove-sign');
    if (signBtn && signInp) {
      signBtn.addEventListener('click', function () { signInp.click(); });
      signInp.addEventListener('change', async function (e) {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const dataUrl = await global.SS_PHOTOS.compressImageFile(f, { maxW: 420, maxH: 160, preservePng: true });
          const path = await global.SS_PHOTOS.saveAsset('branding/principal-sign.png', dataUrl);
          global.SS_STORE.updateSchool({ principal_sign_path: path });
          document.getElementById('preview-princ-sign').innerHTML = '<img src="' + dataUrl + '" alt="Sign" />';
          global.SS_UI.showToast(isGu ? 'આચાર્યની સહી સેવ થઈ!' : 'Principal signature saved!', 'success');
        } catch (err) {
          global.SS_UI.showToast(isGu ? 'સહી અપલોડમાં ખામી આવી.' : 'Signature upload failed.', 'error');
        }
        e.target.value = '';
      });
    }
    if (signRem) {
      signRem.addEventListener('click', async function () {
        const st = global.SS_STORE.getState();
        if (st.school.principal_sign_path) await global.SS_PHOTOS.deleteAsset(st.school.principal_sign_path);
        global.SS_STORE.updateSchool({ principal_sign_path: '' });
        document.getElementById('preview-princ-sign').textContent = isGu ? 'સહી નથી' : 'No Sign';
        global.SS_UI.showToast(isGu ? 'સહી દૂર કરી.' : 'Signature removed.', 'info');
      });
    }

    // Grading Presets & Save
    container.querySelectorAll('[data-grade-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const parts = btn.getAttribute('data-grade-preset').split(',').map(Number);
        document.getElementById('set-gr-a').value = parts[0];
        document.getElementById('set-gr-b').value = parts[1];
        document.getElementById('set-gr-c').value = parts[2];
        document.getElementById('set-gr-d').value = parts[3];
      });
    });

    const gradingForm = document.getElementById('form-grading-rules');
    if (gradingForm) {
      gradingForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const A = Number(document.getElementById('set-gr-a').value);
        const B = Number(document.getElementById('set-gr-b').value);
        const C = Number(document.getElementById('set-gr-c').value);
        const D = Number(document.getElementById('set-gr-d').value);
        if (!(A > B && B > C && C > D && D > 0)) {
          global.SS_UI.showToast(isGu ? 'ગ્રેડ કટ-ઓફ ક્રમમાં હોવા જોઈએ: A > B > C > D > 0' : 'Grade cut-offs must satisfy A > B > C > D > 0.', 'error');
          return;
        }
        const exc = Number(document.getElementById('set-dg-exc').value);
        const good = Number(document.getElementById('set-dg-good').value);
        const avg = Number(document.getElementById('set-dg-avg').value);
        if (!(exc > good && good > avg && avg > 0)) {
          global.SS_UI.showToast(isGu ? 'વિશ્લેષણ સ્તર ક્રમમાં હોવા જોઈએ: ઉત્તમ > સારું > મધ્યમ > 0' : 'Diagnostic tiers must satisfy Excellent > Good > Average > 0.', 'error');
          return;
        }
        global.SS_STORE.updateSchool({
          grade_cutoffs: { A: A, B: B, C: C, D: D },
          diagnostic_cutoffs: { excellent: exc, good: good, average: avg },
          remark_templates: {
            gu: {
              excellent: document.getElementById('set-rt-gu-exc').value.trim(),
              good: document.getElementById('set-rt-gu-good').value.trim(),
              average: document.getElementById('set-rt-gu-avg').value.trim(),
              needs_improvement: document.getElementById('set-rt-gu-imp').value.trim()
            },
            en: {
              excellent: document.getElementById('set-rt-en-exc').value.trim(),
              good: document.getElementById('set-rt-en-good').value.trim(),
              average: document.getElementById('set-rt-en-avg').value.trim(),
              needs_improvement: document.getElementById('set-rt-en-imp').value.trim()
            }
          }
        });
        global.SS_UI.showToast(isGu ? 'ગ્રેડ અને નોંધના નિયમો સેવ થયા!' : 'Grading rules & remark templates saved!', 'success');
      });
    }

    // 4-Digit PIN Controls
    const pinInp = document.getElementById('set-pin-code');
    if (pinInp) {
      pinInp.addEventListener('input', function () {
        this.value = this.value.replace(/[^0-9]/g, '').slice(0, 4);
      });
    }

    const enablePinBtn = document.getElementById('btn-enable-pin');
    if (enablePinBtn) {
      enablePinBtn.addEventListener('click', async function () {
        const pinVal = document.getElementById('set-pin-code').value.trim();
        const st = global.SS_STORE.getState();
        const checkedTabs = Array.from(container.querySelectorAll('.pin-tab-chk:checked')).map(function (c) { return c.value; });

        let nextHash = st.school.pin_hash || '';
        if (pinVal.length > 0) {
          if (!/^[0-9]{4}$/.test(pinVal)) {
            global.SS_UI.showToast(isGu ? 'PIN બરાબર 4 અંકનો (0-9) હોવો જોઈએ.' : 'PIN must be exactly 4 digits.', 'error');
            return;
          }
          nextHash = await global.SS_AUTH.hashPin(pinVal);
        } else if (!nextHash) {
          global.SS_UI.showToast(isGu ? 'કૃપા કરીને 4-અંકનો PIN દાખલ કરો.' : 'Please enter a 4-digit PIN.', 'error');
          return;
        }

        global.SS_AUTH.unlockPin();
        global.SS_STORE.updateSchool({
          pin_enabled: true,
          pin_hash: nextHash,
          pin_protected_tabs: checkedTabs.length ? checkedTabs : ['gr', 'lc', 'setting']
        });
        global.SS_UI.showToast(isGu ? '4-અંકનો PIN લોક સક્રિય થયો!' : '4-Digit Principal PIN enabled!', 'success');
        render(container);
      });
    }

    const lockNowBtn = document.getElementById('btn-lock-now');
    if (lockNowBtn) {
      lockNowBtn.addEventListener('click', function () {
        global.SS_AUTH.lockPin();
        global.SS_UI.showToast(isGu ? 'PIN લોક સક્રિય કર્યો છે.' : 'PIN locked.', 'info');
        global.SS_UI.navigateTo('home', true);
      });
    }

    const disablePinBtn = document.getElementById('btn-disable-pin');
    if (disablePinBtn) {
      disablePinBtn.addEventListener('click', function () {
        global.SS_STORE.updateSchool({ pin_enabled: false, pin_hash: '' });
        global.SS_AUTH.unlockPin();
        global.SS_UI.showToast(isGu ? 'PIN લોક બંધ થયો.' : 'PIN lock disabled.', 'info');
        render(container);
      });
    }

    // Cloud Sync Check
    const syncBtn = document.getElementById('btn-setting-sync');
    if (syncBtn) {
      syncBtn.addEventListener('click', async function () {
        syncBtn.disabled = true;
        const ok = await global.SS_STORE.flushPendingOps();
        const sess = global.SS_AUTH.getSession();
        if (sess && !global.SS_AUTH.isOfflineLocal()) {
          await global.SS_STORE.hydrateFromCloud(global.SS_AUTH.getClient(), sess.user.id, global.SS_AUTH.getCurrentUdise());
        }
        if (lastRestoreResult && ok && global.SS_STORE.getPendingCount() === 0) {
          lastRestoreResult = Object.assign({}, lastRestoreResult, { synced: true, pendingRemaining: 0 });
        }
        global.SS_UI.showToast(ok && global.SS_STORE.getSyncStatus() === 'synced'
          ? (isGu ? 'ક્લાઉડ સિંક સફળતાપૂર્વક પૂર્ણ થયું!' : 'Cloud sync verified!')
          : (isGu ? 'ઓફલાઈન મોડ: ડેટા લોકલ કેશમાં સુરક્ષિત છે.' : 'Offline: data safely cached locally.'),
          ok ? 'success' : 'info');
        render(container);
      });
    }

    // Shared-PC Safe Cache Wipe & Logout
    const wipeLogoutBtn = document.getElementById('btn-shared-pc-logout');
    if (wipeLogoutBtn) {
      wipeLogoutBtn.addEventListener('click', async function () {
        wipeLogoutBtn.disabled = true;
        const curUdise = (global.SS_AUTH && typeof global.SS_AUTH.getCurrentUdise === 'function')
          ? global.SS_AUTH.getCurrentUdise()
          : (global.SS_STORE.getState() && global.SS_STORE.getState().udiseCode) || '';

        if (navigator.onLine && global.SS_STORE.getPendingCount() > 0) {
          await global.SS_STORE.flushPendingOps();
        }
        const remPending = global.SS_STORE.getPendingCount();

        async function executeSharedPcLogout() {
          try {
            if (typeof global.SS_STORE.wipeLocalDeviceCache === 'function') {
              await global.SS_STORE.wipeLocalDeviceCache(curUdise, { clearLastUdise: true });
            }
            if (global.SS_AUTH && typeof global.SS_AUTH.signOut === 'function') {
              await global.SS_AUTH.signOut();
            }
            global.SS_STORE.clearMemoryOnLogout({ forceWipe: true, clearLastUdise: true });
            global.SS_UI.showToast(
              isGu ? '🧹 આ ડિવાઇસનો તમામ કેશ અને ફોટા સાફ કરીને લોગઆઉટ પૂર્ણ થયું!' : '🧹 Device cache & cached photos wiped. Logged out safely!',
              'success'
            );
            setTimeout(function () { window.location.reload(); }, 450);
          } catch (err) {
            wipeLogoutBtn.disabled = false;
            global.SS_UI.showToast(isGu ? 'લોગઆઉટ કરવામાં ખામી આવી.' : 'Logout error.', 'error');
          }
        }

        if (remPending > 0) {
          wipeLogoutBtn.disabled = false;
          global.SS_UI.openConfirm(
            isGu ? '⚠️ અન-સિંક ડેટા બાકી છે!' : '⚠️ Unsynced Offline Edits Pending!',
            isGu
              ? ('હજુ ' + remPending + ' ફેરફાર ક્લાઉડમાં અપલોડ થયા નથી. હમણાં કેશ સાફ કરશો તો તે ફેરફાર ભૂંસાઈ જશે. પહેલા ઇન્ટરનેટ ચાલુ કરી "ક્લાઉડ સિંક તપાસો" કરવું સારું રહેશે — છતાં કેશ સાફ કરીને લોગઆઉટ કરવું છે?')
              : (remPending + ' change(s) have not uploaded to the cloud yet. Wiping cache now will discard them. Reconnect & Sync first, or confirm to force wipe and logout?'),
            executeSharedPcLogout
          );
        } else {
          await executeSharedPcLogout();
        }
      });
    }

    // JSON Backup & Restore
    const bkBtn = document.getElementById('btn-download-backup');
    if (bkBtn) {
      bkBtn.addEventListener('click', function () {
        const payload = global.SS_STORE.buildBackupPayload();
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'SchoolSuite_Backup_' + (payload.udiseCode || 'Local') + '_' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        global.SS_UI.showToast(isGu ? 'સંપૂર્ણ JSON બેકઅપ ડાઉનલોડ થયું!' : 'Full JSON backup downloaded!', 'success');
        render(container);
      });
    }

    const resBtn = document.getElementById('btn-restore-backup');
    const resInp = document.getElementById('inp-restore-json');
    if (resBtn && resInp) {
      resBtn.addEventListener('click', function () { resInp.click(); });
      resInp.addEventListener('change', function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
          try {
            const parsed = JSON.parse(ev.target.result);
            const v = typeof global.SS_STORE.validateBackupPayload === 'function'
              ? global.SS_STORE.validateBackupPayload(parsed)
              : { valid: Boolean(parsed && parsed.school), udiseMismatch: false, studentsCount: (parsed.students || []).length, classesCount: (parsed.classes || []).length, totalBackupRows: 0, totalWillDeleteRows: 0 };

            if (!v.valid) {
              global.SS_UI.showToast(isGu ? 'અમાન્ય બેકઅપ ફાઇલ છે.' : 'Invalid backup file format.', 'error');
              return;
            }
            if (v.udiseMismatch) {
              global.SS_UI.showToast(
                isGu
                  ? ('❌ UDISE મેળ ખાતો નથી! આ બેકઅપ ' + v.backupUdise + ' નો છે, જ્યારે હાલનું લોગિન ' + v.currentUdise + ' છે. રિસ્ટોર રોકવામાં આવ્યું છે.')
                  : ('❌ UDISE Mismatch! Backup belongs to ' + v.backupUdise + ', but current school is ' + v.currentUdise + '. Restore blocked.'),
                'error'
              );
              return;
            }

            const msg = isGu
              ? ('UDISE ' + (v.backupUdise || v.currentUdise) + ': ' + v.classesCount + ' ધોરણ, ' + v.studentsCount + ' વિદ્યાર્થીઓ (કુલ ' + v.totalBackupRows + ' રેકોર્ડ) રિસ્ટોર થશે' +
                  (v.totalWillDeleteRows > 0 ? (' અને બેકઅપ પછી ઉમેરેલા ' + v.totalWillDeleteRows + ' વધારાના રેકોર્ડ ક્લાઉડમાંથી પણ દૂર થશે') : '') +
                  '. સુરક્ષા માટે હાલના ડેટાનો ઓટો-બેકઅપ પહેલા ડાઉનલોડ થશે. આગળ વધવું છે?')
              : ('UDISE ' + (v.backupUdise || v.currentUdise) + ': Restores ' + v.classesCount + ' class(es), ' + v.studentsCount + ' student(s) (' + v.totalBackupRows + ' total rows)' +
                  (v.totalWillDeleteRows > 0 ? (' and cleanly removes ' + v.totalWillDeleteRows + ' newer ghost row(s) from device & cloud') : '') +
                  '. A safety snapshot of your current data will auto-download first. Continue?');

            global.SS_UI.openConfirm(
              isGu ? 'સુરક્ષિત બેકઅપ રિસ્ટોર કરવો છે?' : 'Confirm Safe Backup Restore?',
              msg,
              async function () {
                try {
                  // Auto-download pre-restore safety snapshot first
                  const snap = global.SS_STORE.buildBackupPayload();
                  if (snap) {
                    const sBlob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
                    const sUrl = URL.createObjectURL(sBlob);
                    const sa = document.createElement('a');
                    sa.href = sUrl;
                    sa.download = 'PreRestore_Safety_' + (snap.udiseCode || 'School') + '_' + new Date().toISOString().slice(0, 10) + '.json';
                    document.body.appendChild(sa);
                    sa.click();
                    document.body.removeChild(sa);
                    setTimeout(function () { URL.revokeObjectURL(sUrl); }, 1000);
                  }

                  const out = await global.SS_STORE.restoreFromBackupPayload(parsed);
                  lastRestoreResult = out;
                  if (out.synced && out.integrityOk && out.pendingRemaining === 0) {
                    global.SS_UI.showToast(
                      isGu
                        ? ('✅ બેકઅપ રિસ્ટોર અને ક્લાઉડ સિંક 100% ચકાસાયેલ! (' + (out.actualTotalRows || 0) + ' રેકોર્ડ, ' + (out.deletedGhostRows || 0) + ' વધારાના રેકોર્ડ સાફ)')
                        : ('✅ Backup restored & cloud-verified! (' + (out.actualTotalRows || 0) + ' rows verified, ' + (out.deletedGhostRows || 0) + ' ghost rows cleaned)'),
                      'success'
                    );
                  } else {
                    global.SS_UI.showToast(
                      isGu
                        ? ('⚠️ લોકલ રિસ્ટોર પૂર્ણ, પણ ' + (out.pendingRemaining || 0) + ' રેકોર્ડ ક્લાઉડમાં સિંક થવા બાકી છે — ઇન્ટરનેટ ચાલુ કરી "ક્લાઉડ સિંક તપાસો" દબાવો.')
                        : ('⚠️ Restored locally, but ' + (out.pendingRemaining || 0) + ' cloud write(s) still pending — reconnect and tap "Sync Cloud Now".'),
                      'error'
                    );
                  }
                  render(container);
                } catch (err) {
                  global.SS_UI.showToast(isGu ? ('રિસ્ટોર કરવામાં ખામી આવી: ' + (err.message || '')) : ('Restore failed: ' + (err.message || '')), 'error');
                }
              }
            );
          } catch (err) {
            global.SS_UI.showToast(isGu ? 'અમાન્ય JSON ફાઇલ છે.' : 'Invalid JSON backup file.', 'error');
          }
        };
        reader.readAsText(file);
        e.target.value = '';
      });
    }

    // Core System Self-Test Runner Button
    const coreTestBtn = document.getElementById('btn-run-core-selftest');
    if (coreTestBtn) {
      coreTestBtn.addEventListener('click', function () {
        if (!global.SS_SELFTEST || typeof global.SS_SELFTEST.runAll !== 'function') {
          global.SS_UI.showToast(isGu ? 'સેલ્ફ-ટેસ્ટ મોડ્યુલ લોડ થયું નથી.' : 'Self-test module not loaded.', 'error');
          return;
        }
        lastSelfTestResult = global.SS_SELFTEST.runAll();
        global.SS_UI.showToast(
          lastSelfTestResult.allPassed
            ? (isGu ? ('✅ તમામ ' + lastSelfTestResult.totalCount + ' કોર સિસ્ટમ ટેસ્ટ 100% પાસ!') : ('✅ All ' + lastSelfTestResult.totalCount + ' Core System Tests Passed!'))
            : (isGu ? ('⚠️ ' + lastSelfTestResult.passedCount + '/' + lastSelfTestResult.totalCount + ' ટેસ્ટ પાસ થયા') : ('⚠️ ' + lastSelfTestResult.passedCount + '/' + lastSelfTestResult.totalCount + ' tests passed')),
          lastSelfTestResult.allPassed ? 'success' : 'error'
        );
        render(container);
      });
    }

    // PWA Install & Cache Update Buttons
    const pwaInstBtn = document.getElementById('btn-pwa-install');
    if (pwaInstBtn && global.SS_PWA) {
      pwaInstBtn.addEventListener('click', async function () {
        const accepted = await global.SS_PWA.triggerInstall();
        if (accepted) {
          global.SS_UI.showToast(isGu ? '📲 એપ સફળતાપૂર્વક ઇન્સ્ટોલ થઈ!' : '📲 App installed successfully!', 'success');
        }
        render(container);
      });
    }
    const pwaRefBtn = document.getElementById('btn-pwa-refresh');
    if (pwaRefBtn) {
      pwaRefBtn.addEventListener('click', async function () {
        if (!navigator.onLine) {
          global.SS_UI.showToast(isGu ? 'ઓફલાઇન સ્થિતિમાં અપડેટ ડાઉનલોડ થઈ શકતું નથી.' : 'Cannot download updates while offline.', 'info');
          return;
        }
        pwaRefBtn.disabled = true;
        global.SS_UI.showToast(isGu ? '🔄 નવું વર્ઝન લોડ થઈ રહ્યું છે (તમારો ડેટા સંપૂર્ણ સુરક્ષિત છે)...' : '🔄 Refreshing app cache (your data stays safe)...', 'info');
        if (global.SS_PWA && typeof global.SS_PWA.forceRefresh === 'function') {
          await global.SS_PWA.forceRefresh();
        } else {
          window.location.reload();
        }
      });
    }

    // Safe 2-Step New Academic Year Rollover
    const roBkBtn = document.getElementById('btn-rollover-backup');
    if (roBkBtn) {
      roBkBtn.addEventListener('click', function () {
        const payload = global.SS_STORE.buildBackupPayload();
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'SchoolSuite_YearArchive_' + ((payload.school && payload.school.academic_year) || 'AY') + '_' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        rolloverBackedUp = true;
        global.SS_UI.showToast(isGu ? 'આર્કાઇવ બેકઅપ સેવ થયો! હવે સ્ટેપ ૨ અનલોક થયું છે.' : 'Archive backup saved! Step 2 unlocked.', 'success');
        render(container);
      });
    }

    const roRunBtn = document.getElementById('btn-rollover-run');
    if (roRunBtn) {
      roRunBtn.addEventListener('click', function () {
        const newAy = (document.getElementById('inp-rollover-ay').value || '').trim();
        if (!newAy) { global.SS_UI.showToast(isGu ? 'નવું શૈક્ષણિક વર્ષ દાખલ કરો.' : 'Enter new academic year.', 'error'); return; }
        const doPassout = Boolean(document.getElementById('chk-ro-passout') && document.getElementById('chk-ro-passout').checked);
        const doPromote = Boolean(document.getElementById('chk-ro-promote') && document.getElementById('chk-ro-promote').checked);
        const doClearBal = Boolean(document.getElementById('chk-ro-bal') && document.getElementById('chk-ro-bal').checked);

        global.SS_UI.openConfirm(
          isGu ? ('નવું શૈક્ષણિક વર્ષ ' + newAy + ' શરૂ કરવું છે?') : ('Start Academic Year ' + newAy + '?'),
          isGu
            ? ('શાળાનું સક્રિય વર્ષ ' + newAy + ' સેટ થશે. જૂના વર્ષનો કોઈ રેકોર્ડ ડિલીટ થશે નહીં. શું તમે આગળ વધવા માંગો છો?')
            : ('Active academic year will switch to ' + newAy + '. All historical records stay intact. Proceed?'),
          async function () {
            const curSt = global.SS_STORE.getState();
            const classes = curSt.classes || [];
            const activeStus = (curSt.students || []).filter(function (x) { return x.status === 'active'; });
            let passedOutCnt = 0;
            let promotedCnt = 0;

            if (doPassout) {
              activeStus.forEach(function (stu) {
                const sd = String(stu.standard || '');
                if (sd === '10' || sd === '12') {
                  global.SS_STORE.upsertRow('students', Object.assign({}, stu, { status: 'passed_out' }));
                  passedOutCnt++;
                }
              });
            }

            if (doPromote) {
              activeStus.forEach(function (stu) {
                const sd = String(stu.standard || '');
                if (sd === '9' || sd === '11') {
                  const nextStd = sd === '9' ? '10' : '12';
                  const div = stu.division || 'A';
                  const str = stu.stream || '';
                  const targetCls = classes.find(function (c) {
                    return String(c.standard) === nextStd && String(c.division || 'A') === div && String(c.stream || '') === str;
                  }) || classes.find(function (c) { return String(c.standard) === nextStd; }) || null;
                  const oldAy = (curSt.school && curSt.school.academic_year) || stu.academic_year || '2026-27';
                  const roPatch = {
                    academic_year: newAy,
                    standard: nextStd,
                    class_id: targetCls ? targetCls.id : stu.class_id,
                    division: targetCls ? (targetCls.division || div) : div
                  };
                  if (global.SS_OPS_CALC && typeof global.SS_OPS_CALC.computeStudentPrevYearSnapshot === 'function') {
                    const py = global.SS_OPS_CALC.computeStudentPrevYearSnapshot(curSt, stu, oldAy);
                    if (py.attendanceText) roPatch.prev_year_attendance = py.attendanceText;
                    if (py.pctText) roPatch.prev_year_pct = py.pctText;
                  }
                  global.SS_STORE.upsertRow('students', Object.assign({}, stu, roPatch));
                  promotedCnt++;
                }
              });
            }

            if (doClearBal) {
              (curSt.bal_samitis || []).forEach(function (bs) {
                global.SS_STORE.upsertRow('bal_samitis', Object.assign({}, bs, {
                  academic_year: newAy,
                  president_student_id: null,
                  member_student_ids: []
                }));
              });
            }

            global.SS_STORE.updateSchool({ academic_year: newAy });
            rolloverBackedUp = false;
            if (typeof global.SS_STORE.flushPendingOps === 'function') {
              await global.SS_STORE.flushPendingOps();
            }
            global.SS_UI.showToast(
              isGu
                ? ('🎉 નવું વર્ષ ' + newAy + ' શરૂ થયું! બઢતી: ' + promotedCnt + ' • પાસ-આઉટ: ' + passedOutCnt)
                : ('🎉 Academic Year ' + newAy + ' started! Promoted: ' + promotedCnt + ', Passed Out: ' + passedOutCnt),
              'success'
            );
            render(container);
          }
        );
      });
    }
  }

  global.SS_MOD_SETTING = { render };
})(window);
