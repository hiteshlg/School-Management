/* ==========================================================================
   MODULE 7: SETTING — SCHOOL PROFILE, BRANDING, CUT-OFFS, REMARKS, PIN,
   CLOUD SYNC CHECK, FULL JSON BACKUP / RESTORE & UDISE LOGOUT
   ========================================================================== */
(function (global) {
  'use strict';

  let activeSubTab = 'profile'; // 'profile' | 'grading' | 'security'

  function render(container) {
    const { esc, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const st = global.SS_STORE.getState();
    if (!st) return;

    const s = st.school || {};
    const isOffline = global.SS_AUTH.isOfflineLocal();
    const udise = isOffline ? (isGu ? 'ઓફલાઈન લોકલ મોડ' : 'Offline Local Mode') : (s.udise_code || '—');
    const syncedAt = st.lastSyncedAt ? new Date(st.lastSyncedAt).toLocaleString() : '—';
    const pendingCnt = global.SS_STORE.getPendingCount();

    const tabs = [
      { id: 'profile',  icon: '🏫', label: isGu ? 'શાળા પ્રોફાઈલ અને લોગો' : 'School Profile & Logo' },
      { id: 'grading',  icon: '🎯', label: isGu ? 'ગ્રેડ, વિશ્લેષણ અને નોંધ' : 'Grades, Tiers & Remarks' },
      { id: 'security', icon: '🔐', label: isGu ? 'PIN લોક, સિંક અને બેકઅપ' : 'PIN Lock, Sync & Backup' }
    ];

    let bodyHtml = '';
    if (activeSubTab === 'profile') bodyHtml = buildProfileHtml(s, isGu, esc);
    else if (activeSubTab === 'grading') bodyHtml = buildGradingHtml(s, isGu, esc);
    else bodyHtml = buildSecurityHtml(s, udise, syncedAt, pendingCnt, isOffline, isGu, esc);

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="subtab-bar" role="tablist">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn ' + (activeSubTab === tb.id ? 'active' : '') + '" data-set-tab="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
            '</button>';
          }).join('') +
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

  function buildSecurityHtml(s, udise, syncedAt, pendingCnt, isOffline, isGu, esc) {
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
                '<button type="button" data-action="logout" class="btn btn-danger-soft btn-sm">🚪 ' + (isOffline ? (isGu ? 'શાળા UDISE લોગિન' : 'School UDISE Login') : (isGu ? 'UDISE લોગઆઉટ' : 'UDISE Logout')) + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        // Card 3: Full JSON Backup & Restore
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>💾</span><span>' + (isGu ? 'સંપૂર્ણ JSON બેકઅપ અને રિસ્ટોર' : 'Full JSON Backup & Restore') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'છેલ્લું બેકઅપ: ' : 'Last Backup: ') + esc(backupStr) + '</p></div>' +
          '</div>' +
          '<div class="card-pad">' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-download-backup" class="btn btn-primary">📥 ' + (isGu ? 'સંપૂર્ણ JSON બેકઅપ ડાઉનલોડ' : 'Download Full JSON Backup') + '</button>' +
              '<button type="button" id="btn-restore-backup" class="btn btn-outline">📤 ' + (isGu ? 'JSON બેકઅપ રિસ્ટોર કરો' : 'Restore JSON Backup') + '</button>' +
              '<input type="file" id="inp-restore-json" accept=".json,application/json" class="hidden" />' +
            '</div>' +
          '</div>' +
        '</div>' +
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
    container.querySelectorAll('[data-set-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeSubTab = btn.getAttribute('data-set-tab');
        render(container);
      });
    });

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
        global.SS_UI.showToast(ok && global.SS_STORE.getSyncStatus() === 'synced'
          ? (isGu ? 'ક્લાઉડ સિંક સફળતાપૂર્વક પૂર્ણ થયું!' : 'Cloud sync verified!')
          : (isGu ? 'ઓફલાઈન મોડ: ડેટા લોકલ કેશમાં સુરક્ષિત છે.' : 'Offline: data safely cached locally.'),
          ok ? 'success' : 'info');
        render(container);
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
            const stuCnt = Array.isArray(parsed.students) ? parsed.students.length : 0;
            const clsCnt = Array.isArray(parsed.classes) ? parsed.classes.length : 0;
            global.SS_UI.openConfirm(
              isGu ? 'JSON બેકઅપ રિસ્ટોર કરવો છે?' : 'Restore JSON Backup?',
              (isGu ? 'આ ફાઇલમાંથી ' + clsCnt + ' ધોરણ અને ' + stuCnt + ' વિદ્યાર્થીઓનો ડેટા રિસ્ટોર થશે. આગળ વધવું છે?'
                    : 'This will restore ' + clsCnt + ' class(es) and ' + stuCnt + ' student(s). Continue?'),
              async function () {
                try {
                  await global.SS_STORE.restoreFromBackupPayload(parsed);
                  global.SS_UI.showToast(isGu ? 'બેકઅપ સફળતાપૂર્વક રિસ્ટોર થયો!' : 'Backup restored successfully!', 'success');
                  render(container);
                } catch (err) {
                  global.SS_UI.showToast(isGu ? 'રિસ્ટોર કરવામાં ખામી આવી.' : 'Restore failed.', 'error');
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
  }

  global.SS_MOD_SETTING = { render };
})(window);
