/* ==========================================================================
   MODULE 11: COMMITTEES & MEETINGS (v2.2 — સમિતિ અને સભા સંચાલન)
   Covers #7 SMC (Members, Notice/Agenda, Attendance, ઠરાવ બુક, Annual SDP),
          #8 Bal Samiti / Bal Sansad (linked to GR students & staff),
          #9 Parent-Teacher Meetings (PTA — linked to GR students & parents).
   Strictly SMC-only (SMDC discontinued). Zero prefilled demo data.
   ========================================================================== */
(function (global) {
  'use strict';

  let activeTab = 'smc_members'; // smc_members | smc_tharav | smc_plan | bal_samiti | pta
  let hostEl = null;

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }
  function todayIso() { return global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10); }
  function fmtDate(iso) { return global.SS_OPS_CALC ? global.SS_OPS_CALC.fmtDate(iso) : (iso || '—'); }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  const SMC_TEMPLATES = [
    {
      id: 'reconst',
      labelGu: 'SMC પુનઃરચના ઠરાવ',
      labelEn: 'SMC Reconstitution',
      agenda: 'નવી શાળા વ્યવસ્થાપન સમિતિ (SMC) ની પુનઃરચના અને હોદ્દેદારોની વરણી કરવા બાબત',
      body: 'આજની વાલી અને ગ્રામસભામાં RTE-2009 ના નિયમો અનુસાર શાળા વ્યવસ્થાપન સમિતિ (SMC) ની નવી રચના કરવામાં આવેલ છે. સમિતિમાં 75% વાલી સભ્યો તથા 50% મહિલા સભ્યોનું પ્રતિનિધિત્વ સુનિશ્ચિત કરી સર્વાનુમતે અધ્યક્ષશ્રી અને ઉપાધ્યક્ષશ્રીની વરણી કરવામાં આવે છે. આ નવી સમિતિની મુદત બે વર્ષની રહેશે.'
    },
    {
      id: 'bank',
      labelGu: 'બેંક ખાતું / સહી ફેરફાર',
      labelEn: 'Bank Signatory Change',
      agenda: 'SMC બેંક ખાતામાં સંયુક્ત સહી અધિકાર ફેરફાર / ખાતું ચલાવવા બાબત',
      body: 'શાળા વ્યવસ્થાપન સમિતિ (SMC) ના સરકારી બેંક ખાતાનું સંચાલન નિયમિત રીતે કરવા માટે નવા નિયુક્ત અધ્યક્ષશ્રી તથા આચાર્યશ્રી (સભ્ય સચિવ) ની સંયુક્ત સહીથી ખાતું ઓપરેટ કરવાનું સર્વાનુમતે ઠરાવવામાં આવે છે. સંબંધિત બેંક શાખામાં KYC અને નમૂનાની સહી જમા કરાવવાની સત્તા આચાર્યશ્રીને આપવામાં આવે છે.'
    },
    {
      id: 'grant',
      labelGu: 'ગ્રાન્ટ વપરાશ / ખરીદી મંજૂરી',
      labelEn: 'Grant & Purchase Approval',
      agenda: 'શાળા કમ્પોઝિટ / શૈક્ષણિક ગ્રાન્ટમાંથી જરૂરી ખરીદી અને સમારકામ મંજૂર કરવા બાબત',
      body: 'શાળાની શૈક્ષણિક ગુણવત્તા, સ્વચ્છતા અને વિદ્યાર્થી સુવિધા માટે ચાલુ નાણાકીય વર્ષમાં પ્રાપ્ત થયેલ ગ્રાન્ટમાંથી નિયમાનુસાર બજાર ભાવ/ભાવપત્રક મેળવી જરૂરી સાધન-સામગ્રી ખરીદવા તથા પાકા બિલ વાઉચરથી ચૂકવણી (PFMS/ચેક) કરવાની મંજૂરી સર્વાનુમતે આપવામાં આવે છે.'
    },
    {
      id: 'sdp',
      labelGu: 'શાળા વિકાસ યોજના (SDP)',
      labelEn: 'School Development Plan',
      agenda: 'ચાલુ શૈક્ષણિક વર્ષની શાળા વિકાસ યોજના (SDP) અને વાર્ષિક કાર્ય આયોજન મંજૂર કરવા બાબત',
      body: 'વિદ્યાર્થીઓની નિયમિત હાજરી, શૈક્ષણિક પરિણામ સુધારણા, પીવાના પાણી, સ્વચ્છતા અને ભૌતિક સુવિધાઓના વિકાસ માટે તૈયાર કરાયેલ વાર્ષિક શાળા વિકાસ યોજના (SDP) ને સભામાં વંચાણે લઈ સર્વાનુમતે મંજૂર કરવામાં આવે છે.'
    },
    {
      id: 'audit',
      labelGu: 'વાર્ષિક હિસાબ ઓડિટ મંજૂરી',
      labelEn: 'Annual Audit Approval',
      agenda: 'નાણાકીય વર્ષના શાળા હિસાબ, રોજમેળ અને બિલ વાઉચર ચકાસી મંજૂરી આપવા બાબત',
      body: 'ચાલુ નાણાકીય વર્ષ દરમિયાન શાળાને મળેલ તમામ ગ્રાન્ટ, દાનની આવક તથા થયેલ ખર્ચના રોજમેળ, પાસબુક અને બિલ ફાઈલની સભા સમક્ષ ચકાસણી કરવામાં આવી. તમામ હિસાબો નિયમાનુસાર અને બરાબર જણાતા વાર્ષિક હિસાબને સર્વાનુમતે બહાલી આપવામાં આવે છે.'
    }
  ];

  const BAL_SAMITI_PRESETS = [
    { gu: 'પ્રાર્થના સમિતિ',             en: 'Prayer & Assembly Committee',     duties: 'દૈનિક પ્રાર્થના સભા, સુવિચાર, સમાચાર વાંચન અને માઈક વ્યવસ્થા.' },
    { gu: 'સ્વચ્છતા સમિતિ',              en: 'Cleanliness Committee',           duties: 'વર્ગખંડ, શાળા પ્રાંગણ અને કચરાપેટી સ્વચ્છતાનું નિરીક્ષણ.' },
    { gu: 'પાણી અને આરોગ્ય સમિતિ',       en: 'Water & Health Committee',        duties: 'પીવાના પાણીની ટાંકી સ્વચ્છતા, હેન્ડવોશ અને પ્રાથમિક સારવાર.' },
    { gu: 'પુસ્તકાલય સમિતિ',             en: 'Library Committee',               duties: 'પુસ્તકોની જાળવણી, વાંચન ખૂણો અને પુસ્તક આપ-લે નોંધ.' },
    { gu: 'રમતગમત અને સાંસ્કૃતિક સમિતિ', en: 'Sports & Cultural Committee',     duties: 'રમતના સાધનોની જાળવણી, ઉત્સવો અને સ્પર્ધા આયોજન.' },
    { gu: 'પર્યાવરણ / ઇકો ક્લબ',          en: 'Environment & Eco Club',          duties: 'વૃક્ષારોપણ, છોડને પાણી પીવડાવવું અને પ્લાસ્ટિક મુક્ત શાળા.' },
    { gu: 'શિસ્ત અને સુરક્ષા સમિતિ',      en: 'Discipline & Safety Committee',   duties: 'શાળામાં શાંતિપૂર્ણ શિસ્ત, લાઈન વ્યવસ્થા અને વિદ્યાર્થી સુરક્ષા.' },
    { gu: 'બાળ સંસદ (મંત્રીમંડળ)',        en: 'Bal Sansad (Student Parliament)', duties: 'શાળાના વિદ્યાર્થી પ્રશ્નોની રજૂઆત અને નેતૃત્વ વિકાસ.' }
  ];

  function getSmcStats(st) {
    const active = (st.smc_members || []).filter(function (m) { return m.is_active !== false; });
    const total = active.length;
    const women = active.filter(function (m) { return m.gender === 'Female'; }).length;
    const parents = active.filter(function (m) { return ['CHAIRPERSON', 'VICE_CHAIR', 'PARENT'].includes(m.role_type); }).length;
    const womenPct = total > 0 ? Math.round((women / total) * 100) : 0;
    const parentPct = total > 0 ? Math.round((parents / total) * 100) : 0;
    return { active: active, total: total, women: women, parents: parents, womenPct: womenPct, parentPct: parentPct };
  }

  function getTargetStudentsForPta(st, classId) {
    if (classId) {
      const cls = (st.classes || []).find(function (c) { return c.id === classId; });
      return cls && global.SS_OPS_CALC ? global.SS_OPS_CALC.getClassStudents(st, cls) : [];
    }
    return (st.students || []).filter(function (s) { return s.status === 'active'; })
      .sort(function (a, b) {
        if (String(a.standard) !== String(b.standard)) return (parseInt(a.standard, 10) || 0) - (parseInt(b.standard, 10) || 0);
        return (parseInt(a.roll_no, 10) || 999) - (parseInt(b.roll_no, 10) || 999);
      });
  }

  /* ---------- MAIN RENDER ---------- */
  function render(container) {
    hostEl = container;
    const st = global.SS_STORE.getState();
    if (!st) return;

    const gu = isGu();
    const smc = getSmcStats(st);
    const resCnt = (st.smc_resolutions || []).length;
    const planCnt = (st.smc_work_plan || []).length;
    const balCnt = (st.bal_samitis || []).length;
    const ptaCnt = (st.pta_meetings || []).length;

    const tabs = [
      { id: 'smc_members', icon: '🤝', label: gu ? 'SMC સભ્યો' : 'SMC Members', count: smc.total },
      { id: 'smc_tharav',  icon: '📜', label: gu ? 'SMC સભા & ઠરાવ બુક' : 'SMC & ઠરાવ બુક', count: resCnt },
      { id: 'smc_plan',    icon: '📋', label: gu ? 'વાર્ષિક આયોજન (SDP)' : 'Annual Plan (SDP)', count: planCnt },
      { id: 'bal_samiti',  icon: '🧒', label: gu ? 'બાળ સમિતિઓ' : 'Bal Samiti', count: balCnt },
      { id: 'pta',         icon: '👨‍👩‍👧', label: gu ? 'વાલી સભા (PTA)' : 'Parent Meetings', count: ptaCnt }
    ];

    let body = '';
    if (activeTab === 'smc_members') body = buildSmcMembersHtml(st, smc, gu);
    else if (activeTab === 'smc_tharav') body = buildSmcTharavHtml(st, smc, gu);
    else if (activeTab === 'smc_plan') body = buildSmcPlanHtml(st, gu);
    else if (activeTab === 'bal_samiti') body = buildBalSamitiHtml(st, gu);
    else body = buildPtaHtml(st, gu);

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="hero-banner">' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>🤝</span><span>' + (gu ? 'સમિતિ અને સભા સંચાલન (SMC, બાળ સમિતિ & વાલી સભા)' : 'Committees & Meetings (SMC, Bal Samiti & PTA)') + '</span></h2>' +
                '<p class="hero-banner-sub">' + (gu ? 'SMC સભ્ય રજીસ્ટર, સત્તાવાર ઠરાવ બુક, વાર્ષિક આયોજન, GR આધારિત બાળ સમિતિઓ અને વાલી સભા હાજરી પત્રકો.' : 'SMC member register, official ઠરાવ બુક (Resolution Book), annual SDP, GR-linked Bal Samitis & Parent meetings.') + '</p>' +
              '</div>' +
              '<button type="button" class="btn btn-white-hero" data-cm2-act="xl-comm">📊 ' + (gu ? 'સંપૂર્ણ Excel' : 'Export Excel') + '</button>' +
            '</div>' +
            '<div class="hero-pills-row">' +
              '<button type="button" class="hero-chip" data-cm2-act="open-smc-mem" style="cursor:pointer;">➕ ' + (gu ? 'SMC સભ્ય' : 'SMC Member') + '</button>' +
              '<button type="button" class="hero-chip" data-cm2-act="open-smc-res" style="cursor:pointer;background:rgba(20,145,135,0.4);">📜 ' + (gu ? 'નવો ઠરાવ' : 'New Resolution') + '</button>' +
              '<button type="button" class="hero-chip" data-cm2-act="open-bal" style="cursor:pointer;">🧒 ' + (gu ? 'બાળ સમિતિ' : 'Bal Samiti') + '</button>' +
              '<button type="button" class="hero-chip" data-cm2-act="open-pta" style="cursor:pointer;">👨‍👩‍👧 ' + (gu ? 'વાલી સભા' : 'Parent Meeting') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card accent-navy" data-cm2-act="tab" data-val="smc_members"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'SMC સભ્યો' : 'SMC Members') + '</span><span class="kpi-emoji-badge kpi-bg-navy">🤝</span></div><div class="kpi-value fin-num">' + smc.total + '</div><div class="kpi-sub">' + (gu ? ('મહિલા: ' + smc.womenPct + '% • વાલી: ' + smc.parentPct + '%') : ('Women: ' + smc.womenPct + '% • Parents: ' + smc.parentPct + '%')) + '</div></button>' +
          '<button type="button" class="kpi-card accent-teal" data-cm2-act="tab" data-val="smc_tharav"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'SMC સભા / ઠરાવ' : 'SMC Meetings / Res.') + '</span><span class="kpi-emoji-badge kpi-bg-teal">📜</span></div><div class="kpi-value fin-num">' + (st.smc_meetings || []).length + ' / ' + resCnt + '</div><div class="kpi-sub">' + (gu ? 'સત્તાવાર ઠરાવ બુક તૈયાર' : 'Official Resolution Book') + '</div></button>' +
          '<button type="button" class="kpi-card accent-blue" data-cm2-act="tab" data-val="bal_samiti"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'બાળ સમિતિઓ' : 'Bal Samitis') + '</span><span class="kpi-emoji-badge kpi-bg-blue">🧒</span></div><div class="kpi-value fin-num">' + balCnt + '</div><div class="kpi-sub">' + (gu ? 'GR વિદ્યાર્થીઓ સાથે જોડાયેલ' : 'Linked to GR Students') + '</div></button>' +
          '<button type="button" class="kpi-card accent-amber" data-cm2-act="tab" data-val="pta"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'વાલી સભા (PTA)' : 'Parent Meetings') + '</span><span class="kpi-emoji-badge kpi-bg-amber">👨‍👩‍👧</span></div><div class="kpi-value fin-num">' + ptaCnt + '</div><div class="kpi-sub">' + (gu ? 'વાલી હાજરી & સહી પત્રક' : 'Attendance & Invite PDFs') + '</div></button>' +
        '</div>' +

        '<div class="subtab-bar">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn' + (activeTab === tb.id ? ' active' : '') + '" data-cm2-act="tab" data-val="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
              '<span class="subtab-count">' + tb.count + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +

        body +
      '</div>';

    bindEvents(container);
  }

  /* ---------- TAB 1: SMC MEMBER REGISTER ---------- */
  function buildSmcMembersHtml(st, smc, gu) {
    const roleMap = global.SS_COMM_PDF ? (gu ? global.SS_COMM_PDF.ROLE_GU : global.SS_COMM_PDF.ROLE_EN) : {};
    const rteOk = smc.total >= 4 && smc.womenPct >= 50 && smc.parentPct >= 75;
    const rteBanner = smc.total > 0
      ? '<div class="tt-banner ' + (rteOk ? 'tt-banner-ok' : 'tt-banner-err') + '">' +
          '<span>' + (rteOk ? '✅ ' : 'ℹ️ ') +
          (gu ? ('RTE SMC રચના: કુલ ' + smc.total + ' સભ્યો • મહિલા ' + smc.women + ' (' + smc.womenPct + '% — લક્ષ્ય ≥50%) • વાલી ' + smc.parents + ' (' + smc.parentPct + '% — લક્ષ્ય ≥75%)')
              : ('RTE SMC Check: ' + smc.total + ' Members • Women ' + smc.women + ' (' + smc.womenPct + '% / ≥50%) • Parents ' + smc.parents + ' (' + smc.parentPct + '% / ≥75%)')) + '</span>' +
        '</div>'
      : '';

    const rows = smc.active.map(function (m, idx) {
      const rTxt = m.designation_gu || roleMap[m.role_type] || m.role_type;
      return '<tr>' +
        '<td class="text-center"><strong>' + (idx + 1) + '</strong></td>' +
        '<td><strong>' + esc(m.member_name) + '</strong><div class="field-hint">' + (m.gender === 'Female' ? (gu ? 'મહિલા' : 'Female') : (gu ? 'પુરુષ' : 'Male')) + ' • ' + esc(m.category || 'GEN') + (m.mobile ? (' • 📞 ' + esc(m.mobile)) : '') + '</div></td>' +
        '<td><span class="badge badge-navy">' + esc(rTxt) + '</span>' + (m.child_info ? ('<div class="field-hint">👨‍🎓 ' + esc(m.child_info) + '</div>') : '') + '</td>' +
        '<td>' + esc((m.term_start ? fmtDate(m.term_start) : '—') + ' → ' + (m.term_end ? fmtDate(m.term_end) : '—')) + '</td>' +
        '<td><div class="btn-row">' +
          '<button type="button" class="btn btn-outline btn-sm" data-cm2-act="edit-smc-mem" data-id="' + esc(m.id) + '">✏️</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="del-smc-mem" data-id="' + esc(m.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-md">' +
        rteBanner +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🤝</span><span>' + (gu ? 'શાળા વ્યવસ્થાપન સમિતિ (SMC) સભ્ય રજીસ્ટર' : 'SMC Member Register') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-smc-mem">📄 ' + (gu ? 'સભ્ય યાદી PDF' : 'Members PDF') + '</button>' +
              '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="open-smc-mem">➕ ' + (gu ? 'SMC સભ્ય ઉમેરો' : 'Add Member') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (smc.active.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th class="text-center">#</th><th>' + (gu ? 'સભ્યનું નામ / મોબાઇલ' : 'Member / Mobile') + '</th><th>' + (gu ? 'હોદ્દો / બાળક' : 'Role / Child') + '</th><th>' + (gu ? 'મુદત (Term)' : 'Term') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:28px;">🤝</div><strong>' + (gu ? 'હજુ કોઈ SMC સભ્ય ઉમેરેલ નથી' : 'No SMC members added yet') + '</strong><span class="field-hint">' + (gu ? 'અધ્યક્ષ, ઉપાધ્યક્ષ, સભ્ય સચિવ (આચાર્ય) અને વાલી સભ્યો ઉમેરો — તેઓ સભા હાજરી અને ઠરાવ બુકમાં આપમેળે આવશે.' : 'Add Chairperson, Vice-Chair, Member Secretary & Parent members — they auto-populate in Attendance & ઠરાવ બુક.') + '</span></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- TAB 2: SMC MEETINGS, NOTICE, ATTENDANCE & OFFICIAL ઠરાવ બુક ---------- */
  function buildSmcTharavHtml(st, smc, gu) {
    const meetings = (st.smc_meetings || []).slice().sort(function (a, b) {
      return String(b.meeting_date || '').localeCompare(String(a.meeting_date || ''));
    });
    const resolutions = (st.smc_resolutions || []).slice().sort(function (a, b) {
      return String(b.resolution_date || '').localeCompare(String(a.resolution_date || ''));
    });

    const meetCards = meetings.length ? meetings.map(function (mt) {
      const pCnt = Array.isArray(mt.present_member_ids) ? mt.present_member_ids.length : 0;
      const agCnt = Array.isArray(mt.agenda_items) ? mt.agenda_items.length : 0;
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div>' +
            '<span class="badge badge-navy">' + esc(mt.meeting_no || 'SMC') + '</span> ' +
            '<strong>📅 ' + esc(fmtDate(mt.meeting_date)) + ' (' + esc(mt.meeting_time || '11:00') + ')</strong>' +
            '<div class="field-hint">📍 ' + esc(mt.venue || (gu ? 'શાળા કાર્યાલય' : 'School Office')) + ' • ' + (gu ? 'એજન્ડા: ' : 'Agenda: ') + agCnt + ' • ' + (gu ? 'હાજર સભ્યો: ' : 'Present: ') + '<strong>' + pCnt + '/' + smc.total + '</strong></div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-outline btn-sm" data-cm2-act="pdf-smc-notice" data-id="' + esc(mt.id) + '">📢 ' + (gu ? 'નોટિસ PDF' : 'Notice') + '</button>' +
            '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="pdf-smc-att" data-id="' + esc(mt.id) + '">✅ ' + (gu ? 'હાજરી PDF' : 'Attendance') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="edit-smc-meet" data-id="' + esc(mt.id) + '">✏️</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="del-smc-meet" data-id="' + esc(mt.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:24px;">📢</div><strong>' + (gu ? 'હજુ કોઈ SMC સભા નોટિસ બનાવેલ નથી' : 'No SMC meetings logged yet') + '</strong></div>';

    const resCards = resolutions.length ? resolutions.map(function (r) {
      const pCnt = Array.isArray(r.present_member_ids) ? r.present_member_ids.length : 0;
      const stCls = r.status === 'IMPLEMENTED' ? 'badge-success' : r.status === 'IN_PROGRESS' ? 'badge-warn' : 'badge-teal';
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<div class="btn-row">' +
              '<span class="badge badge-navy">' + (gu ? 'ઠરાવ નં. ' : 'Res. ') + esc(r.resolution_no || '—') + '</span>' +
              '<span class="badge ' + stCls + '">' + esc(r.status || 'APPROVED') + '</span>' +
              '<span class="field-hint">📅 ' + esc(fmtDate(r.resolution_date)) + ' • ' + (r.decision_mode === 'MAJORITY' ? (gu ? 'બહુમતીથી' : 'Majority') : (gu ? 'સર્વાનુમતે' : 'Unanimous')) + ' • 👥 ' + pCnt + '</span>' +
            '</div>' +
            '<div style="font-size:14px;font-weight:700;color:var(--navy-800);margin-top:4px;">' + esc(r.agenda_title) + '</div>' +
            '<div style="font-size:13px;color:var(--text-body);margin-top:3px;white-space:pre-wrap;">' + esc(r.resolution_text) + '</div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="pdf-smc-res-one" data-id="' + esc(r.id) + '">📄 ' + (gu ? 'ઠરાવ PDF' : 'Print') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="cycle-smc-res" data-id="' + esc(r.id) + '">✓</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="del-smc-res" data-id="' + esc(r.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:26px;">📜</div><strong>' + (gu ? 'હજુ કોઈ SMC ઠરાવ નોંધાયેલ નથી' : 'No SMC resolutions yet') + '</strong><span class="field-hint">' + (gu ? 'તૈયાર ગુજરાતી ઠરાવ નમૂનાઓ (પુનઃરચના, બેંક સહી, ગ્રાન્ટ ખરીદી, SDP, ઓડિટ) સાથે 1-ક્લિકમાં ઠરાવ બુક બનાવો.' : 'Use built-in Gujarati templates to create resolutions & print full ઠરાવ બુક PDF with member signature slots.') + '</span></div>';

    return (
      '<div class="stack-lg">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📜</span><span>' + (gu ? 'સત્તાવાર SMC ઠરાવ બુક (Resolution Register)' : 'Official SMC ઠરાવ બુક (Resolution Register)') + '</span></h3></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-smc-res-all">📖 ' + (gu ? 'સંપૂર્ણ ઠરાવ બુક PDF' : 'Full Resolution Book PDF') + '</button>' +
              '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="open-smc-res">➕ ' + (gu ? 'નવો ઠરાવ ઉમેરો' : 'Add Resolution') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad"><div class="stack-sm">' + resCards + '</div></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>📢</span><span>' + (gu ? 'SMC સભા નોટિસ, એજન્ડા અને હાજરી પત્રકો' : 'SMC Meeting Notices, Agenda & Attendance') + '</span></h3></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="open-smc-meet">➕ ' + (gu ? 'નવી SMC સભા' : 'New SMC Meeting') + '</button>' +
          '</div>' +
          '<div class="card-pad"><div class="stack-sm">' + meetCards + '</div></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- TAB 3: SMC ANNUAL WORK PLAN / SDP ---------- */
  function buildSmcPlanHtml(st, gu) {
    const list = (st.smc_work_plan || []).slice();
    const totalCost = list.reduce(function (s, p) { return s + (Number(p.est_cost_rupees) || 0); }, 0);
    const doneCnt = list.filter(function (p) { return p.status === 'COMPLETED'; }).length;

    const rows = list.map(function (p) {
      const stCls = p.status === 'COMPLETED' ? 'badge-success' : p.status === 'IN_PROGRESS' ? 'badge-warn' : 'badge-navy';
      return '<tr>' +
        '<td><span class="badge badge-muted">' + esc(p.category) + '</span><div class="field-hint">' + esc(p.target_quarter) + '</div></td>' +
        '<td><strong>' + esc(p.work_title) + '</strong>' + (p.remarks ? ('<div class="field-hint">' + esc(p.remarks) + '</div>') : '') + '</td>' +
        '<td class="text-right fin-num"><strong>₹' + (Number(p.est_cost_rupees) || 0).toLocaleString('en-IN') + '</strong></td>' +
        '<td>' + esc(p.responsible || '—') + '</td>' +
        '<td class="text-center"><span class="badge ' + stCls + '">' + esc(p.status) + '</span></td>' +
        '<td><div class="btn-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="cycle-plan" data-id="' + esc(p.id) + '">✓</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="del-plan" data-id="' + esc(p.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📋</span><span>' + (gu ? 'SMC વાર્ષિક કાર્ય આયોજન / શાળા વિકાસ યોજના (SDP)' : 'SMC Annual Work Plan / SDP') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'અંદાજિત બજેટ: ₹' : 'Estimated Budget: ₹') + totalCost.toLocaleString('en-IN') + ' • ' + (gu ? 'પૂર્ણ કાર્યો: ' : 'Completed: ') + doneCnt + '/' + list.length + '</p></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-smc-plan">📄 PDF</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="open-smc-plan">➕ ' + (gu ? 'નવું આયોજન ઉમેરો' : 'Add Work Item') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad">' +
          (list.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'વિભાગ / ત્રિમાસિક' : 'Cat / Qtr') + '</th><th>' + (gu ? 'આયોજિત કાર્ય વિગત' : 'Work Description') + '</th><th class="text-right">' + (gu ? 'અંદાજિત ખર્ચ' : 'Est. Cost') + '</th><th>' + (gu ? 'જવાબદારી' : 'Responsible') + '</th><th class="text-center">' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">📋</div><strong>' + (gu ? 'હજુ કોઈ વાર્ષિક કાર્ય આયોજન ઉમેરેલ નથી' : 'No SDP items added yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- TAB 4: BAL SAMITI / BAL SANSAD (LINKED TO GR STUDENTS) ---------- */
  function buildBalSamitiHtml(st, gu) {
    const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
    const list = (st.bal_samitis || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });

    const cards = list.length ? list.map(function (bs) {
      const pres = bs.president_student_id ? stuMap[bs.president_student_id] : null;
      const guide = bs.guide_staff_id ? staffMap[bs.guide_staff_id] : null;
      const memIds = Array.isArray(bs.member_student_ids) ? bs.member_student_ids : [];
      const memChips = memIds.map(function (sid) {
        const s = stuMap[sid];
        if (!s) return '';
        return '<span class="badge badge-muted">' + esc((gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + ' (' + s.standard + ')') + '</span>';
      }).filter(Boolean).join(' ');

      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<div style="font-size:14.5px;font-weight:700;color:var(--navy-800);">🧒 ' + esc(pickBi(bs.committee_name_en, bs.committee_name_gu)) + '</div>' +
            (bs.duties_desc ? ('<div class="field-hint" style="margin-top:2px;">' + esc(bs.duties_desc) + '</div>') : '') +
            '<div class="btn-row" style="margin-top:7px;">' +
              '<span class="badge badge-teal">⭐ ' + (gu ? 'પ્રમુખ/મંત્રી: ' : 'President: ') + esc(pres ? ((gu ? (pres.full_name_gu || pres.full_name_en) : (pres.full_name_en || pres.full_name_gu)) + ' (' + pres.standard + ')') : (gu ? 'પસંદ બાકી' : 'Not set')) + '</span>' +
              '<span class="badge badge-navy">👨‍🏫 ' + (gu ? 'માર્ગદર્શક: ' : 'Guide: ') + esc(guide ? pickBi(guide.name_en, guide.name_gu) : '—') + '</span>' +
            '</div>' +
            (memChips ? ('<div class="btn-row" style="margin-top:6px;">' + memChips + '</div>') : '') +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-outline btn-sm" data-cm2-act="edit-bal" data-id="' + esc(bs.id) + '">✏️ ' + (gu ? 'સભ્યો પસંદ કરો' : 'Assign Students') + '</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="del-bal" data-id="' + esc(bs.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">🧒</div><strong>' + (gu ? 'હજુ કોઈ બાળ સમિતિ બનાવેલ નથી' : 'No Bal Samitis created yet') + '</strong><span class="field-hint">' + (gu ? 'નીચેના "8 તૈયાર ગુજરાત બાળ સમિતિઓ લોડ કરો" બટનથી તરત શરૂ કરો અને GR માંથી વિદ્યાર્થીઓને જોડો.' : 'Load 8 standard Gujarat school Bal Samitis in 1 click and assign students directly from GR.') + '</span><button type="button" class="btn btn-teal btn-sm" data-cm2-act="preset-bal">✨ ' + (gu ? '8 તૈયાર બાળ સમિતિઓ ઉમેરો' : 'Load 8 Standard Bal Samitis') + '</button></div>';

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🧒</span><span>' + (gu ? 'શાળા બાળ સમિતિઓ / બાળ સંસદ (GR વિદ્યાર્થીઓ સાથે જોડાયેલ)' : 'Bal Samiti / Bal Sansad (Linked to GR Students)') + '</span></h3></div>' +
          '<div class="btn-row">' +
            (list.length === 0 ? '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="preset-bal">✨ ' + (gu ? '8 તૈયાર સમિતિઓ' : 'Load 8 Presets') + '</button>' : '') +
            '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-bal">📄 ' + (gu ? 'સમિતિ પત્રક PDF' : 'Roster PDF') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="open-bal">➕ ' + (gu ? 'નવી બાળ સમિતિ' : 'Add Committee') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad"><div class="stack-sm">' + cards + '</div></div>' +
      '</div>'
    );
  }

  /* ---------- TAB 5: PARENT-TEACHER MEETINGS (PTA — LINKED TO GR PARENTS) ---------- */
  function buildPtaHtml(st, gu) {
    const list = (st.pta_meetings || []).slice().sort(function (a, b) {
      return String(b.meeting_date || '').localeCompare(String(a.meeting_date || ''));
    });

    const cards = list.length ? list.map(function (pt) {
      const targetStu = getTargetStudentsForPta(st, pt.class_id);
      const pCnt = Array.isArray(pt.present_student_ids) ? pt.present_student_ids.length : 0;
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<div class="btn-row">' +
              '<span class="badge badge-navy">' + esc(pt.target_label || (gu ? 'સમગ્ર શાળા' : 'Whole School')) + '</span>' +
              '<strong>📅 ' + esc(fmtDate(pt.meeting_date)) + ' (' + esc(pt.meeting_time || '10:30') + ')</strong>' +
              '<span class="badge badge-success">👨‍👩‍👧 ' + (gu ? 'હાજર વાલી: ' : 'Present: ') + pCnt + '/' + targetStu.length + '</span>' +
            '</div>' +
            '<div style="font-size:13px;color:var(--text-body);margin-top:5px;white-space:pre-wrap;">' + esc(pt.agenda_text || pt.minutes_text || '') + '</div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-outline btn-sm" data-cm2-act="wa-pta" data-id="' + esc(pt.id) + '">📋 WA</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-pta" data-val="invite" data-id="' + esc(pt.id) + '">📢 ' + (gu ? 'આમંત્રણ' : 'Invite') + '</button>' +
            '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="pdf-pta" data-val="attendance" data-id="' + esc(pt.id) + '">✍️ ' + (gu ? 'હાજરી PDF' : 'Sign Sheet') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="pdf-pta" data-val="minutes" data-id="' + esc(pt.id) + '">📄 ' + (gu ? 'મિનિટ્સ' : 'Minutes') + '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-cm2-act="edit-pta" data-id="' + esc(pt.id) + '">✏️</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="del-pta" data-id="' + esc(pt.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">👨‍👩‍👧</div><strong>' + (gu ? 'હજુ કોઈ વાલી સભા (PTA) નોંધાયેલ નથી' : 'No Parent Meetings created yet') + '</strong><span class="field-hint">' + (gu ? 'ધોરણવાર કે સમગ્ર શાળાની વાલી સભા બનાવી સીધી GR વિદ્યાર્થી-વાલી સહી શીટ PDF અને WhatsApp આમંત્રણ મેળવો.' : 'Create class or whole-school Parent Meetings with auto-populated GR Parent Signature Sheets & WhatsApp invites.') + '</span></div>';

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>👨‍👩‍👧</span><span>' + (gu ? 'વાલી સભા (PTA Meetings) — આમંત્રણ, હાજરી & મિનિટ્સ' : 'Parent-Teacher Meetings (PTA)') + '</span></h3></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="open-pta">➕ ' + (gu ? 'નવી વાલી સભા' : 'New Parent Meeting') + '</button>' +
        '</div>' +
        '<div class="card-pad"><div class="stack-sm">' + cards + '</div></div>' +
      '</div>'
    );
  }

  /* ==========================================================================
     MODALS FOR ALL 5 GOVERNANCE FLOWS
     ========================================================================== */
  function openSmcMemberModal(editId) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const ex = editId ? (st.smc_members || []).find(function (m) { return m.id === editId; }) : null;
    const roleMap = global.SS_COMM_PDF ? (gu ? global.SS_COMM_PDF.ROLE_GU : global.SS_COMM_PDF.ROLE_EN) : {};
    const roles = ['CHAIRPERSON', 'VICE_CHAIR', 'MEMBER_SECRETARY', 'PARENT', 'TEACHER', 'LOCAL_REP', 'EDUCATIONIST'];

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સભ્યનું પૂરું નામ*' : 'Member Full Name*') + '</label><input type="text" id="fsm-name" class="input-control" value="' + esc(ex ? ex.member_name : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'હોદ્દો / પ્રતિનિધિત્વ*' : 'Role*') + '</label><select id="fsm-role" class="select-control">' +
          roles.map(function (rk) { return '<option value="' + rk + '"' + (ex && ex.role_type === rk ? ' selected' : '') + '>' + esc(roleMap[rk] || rk) + '</option>'; }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જાતિ' : 'Gender') + '</label><select id="fsm-gen" class="select-control"><option value="Female"' + (ex && ex.gender === 'Female' ? ' selected' : '') + '>' + (gu ? 'મહિલા (Female)' : 'Female') + '</option><option value="Male"' + (!ex || ex.gender === 'Male' ? ' selected' : '') + '>' + (gu ? 'પુરુષ (Male)' : 'Male') + '</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કેટેગરી' : 'Category') + '</label><select id="fsm-cat" class="select-control">' + ['GEN', 'SC', 'ST', 'OBC'].map(function (c) { return '<option value="' + c + '"' + (ex && ex.category === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મોબાઇલ નં.' : 'Mobile No.') + '</label><input type="tel" id="fsm-mob" maxlength="10" class="input-control" value="' + esc(ex ? ex.mobile : '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અભ્યાસ કરતા બાળકની વિગત' : 'Child / Std Info') + '</label><input type="text" id="fsm-child" class="input-control" value="' + esc(ex ? ex.child_info : '') + '" placeholder="દા.ત., ધો. 9-A" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મુદત શરૂ તારીખ' : 'Term Start') + '</label><input type="date" id="fsm-ts" class="input-control" value="' + esc(ex && ex.term_start ? String(ex.term_start).slice(0, 10) : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મુદત પૂર્ણ તારીખ' : 'Term End') + '</label><input type="date" id="fsm-te" class="input-control" value="' + esc(ex && ex.term_end ? String(ex.term_end).slice(0, 10) : '') + '" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fsm-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'સભ્ય સેવ કરો' : 'Save Member') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ SMC સભ્ય સુધારો' : '✏️ Edit SMC Member') : (gu ? '🤝 નવો SMC સભ્ય ઉમેરો' : '🤝 Add SMC Member'), body, foot);

    document.getElementById('fsm-save').addEventListener('click', function () {
      const nm = (document.getElementById('fsm-name').value || '').trim();
      if (!nm) { global.SS_UI.showToast(gu ? 'સભ્યનું નામ દાખલ કરો.' : 'Enter member name.', 'error'); return; }
      const roleVal = document.getElementById('fsm-role').value;
      global.SS_STORE.upsertRow('smc_members', {
        id: ex ? ex.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        member_name: nm,
        role_type: roleVal,
        designation_gu: (global.SS_COMM_PDF && global.SS_COMM_PDF.ROLE_GU[roleVal]) || '',
        gender: document.getElementById('fsm-gen').value,
        category: document.getElementById('fsm-cat').value,
        mobile: (document.getElementById('fsm-mob').value || '').trim(),
        child_info: (document.getElementById('fsm-child').value || '').trim(),
        address: '',
        term_start: document.getElementById('fsm-ts').value || null,
        term_end: document.getElementById('fsm-te').value || null,
        is_active: true,
        sort_order: ex ? ex.sort_order : (st.smc_members || []).length
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'SMC સભ્ય સેવ થયા!' : 'SMC member saved!', 'success');
      activeTab = 'smc_members';
      refresh();
    });
  }

  function openSmcMeetingModal(editId) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const ex = editId ? (st.smc_meetings || []).find(function (m) { return m.id === editId; }) : null;
    const members = getSmcStats(st).active;
    const presSet = new Set(ex && Array.isArray(ex.present_member_ids) ? ex.present_member_ids : members.map(function (m) { return m.id; }));
    const nextNo = 'SMC-' + String((st.smc_meetings || []).length + 1).padStart(2, '0');

    const memChecks = members.length
      ? members.map(function (m) {
          return '<label class="check-pill"><input type="checkbox" class="fsmm-mem-chk" value="' + esc(m.id) + '"' + (presSet.has(m.id) ? ' checked' : '') + ' /> ' + esc(m.member_name) + '</label>';
        }).join('')
      : '<span class="field-hint">' + (gu ? 'પહેલા SMC સભ્યો ઉમેરો.' : 'Add SMC members first.') + '</span>';

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સભા નં.' : 'Meeting No.') + '</label><input type="text" id="fsmm-no" class="input-control" value="' + esc(ex ? ex.meeting_no : nextNo) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સભા તારીખ*' : 'Meeting Date*') + '</label><input type="date" id="fsmm-date" class="input-control" value="' + esc(ex ? String(ex.meeting_date).slice(0, 10) : todayIso()) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સમય' : 'Time') + '</label><input type="time" id="fsmm-time" class="input-control" value="' + esc(ex ? (ex.meeting_time || '11:00') : '11:00') + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થળ' : 'Venue') + '</label><input type="text" id="fsmm-venue" class="input-control" value="' + esc(ex ? ex.venue : (gu ? 'શાળા કાર્યાલય' : 'School Office')) + '" /></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'કાર્યસૂચિ / એજન્ડા મુદ્દા (દરેક મુદ્દો નવી લીટીમાં)' : 'Agenda Items (one per line)') + '</label><textarea id="fsmm-ag" rows="3" class="textarea-control">' + esc(ex && Array.isArray(ex.agenda_items) ? ex.agenda_items.join('\n') : '') + '</textarea></div>' +
      '<div class="sub-box stack-sm"><div class="sub-box-title">' + (gu ? 'હાજર રહેલ SMC સભ્યો પસંદ કરો:' : 'Select Present SMC Members:') + '</div><div class="btn-row">' + memChecks + '</div></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fsmm-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'સભા સેવ કરો' : 'Save Meeting') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ SMC સભા સુધારો' : '✏️ Edit SMC Meeting') : (gu ? '📢 નવી SMC સભા નોટિસ & હાજરી' : '📢 New SMC Meeting'), body, foot);

    document.getElementById('fsmm-save').addEventListener('click', function () {
      const agLines = (document.getElementById('fsmm-ag').value || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      const checked = Array.from(document.querySelectorAll('.fsmm-mem-chk:checked')).map(function (c) { return c.value; });
      global.SS_STORE.upsertRow('smc_meetings', {
        id: ex ? ex.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        meeting_no: (document.getElementById('fsmm-no').value || '').trim() || nextNo,
        meeting_date: document.getElementById('fsmm-date').value || todayIso(),
        meeting_time: document.getElementById('fsmm-time').value || '11:00',
        venue: (document.getElementById('fsmm-venue').value || '').trim(),
        notice_date: todayIso(),
        agenda_items: agLines,
        present_member_ids: checked,
        quorum_met: checked.length >= Math.ceil(members.length / 3),
        status: 'COMPLETED',
        remarks: ''
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'SMC સભા સેવ થઈ!' : 'SMC meeting saved!', 'success');
      activeTab = 'smc_tharav';
      refresh();
    });
  }

  function openSmcResolutionModal() {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const members = getSmcStats(st).active;
    const nextNo = String((st.smc_resolutions || []).length + 1);

    const tplBtns = SMC_TEMPLATES.map(function (tp) {
      return '<button type="button" class="chip-preset fsr-tpl-btn" data-tid="' + tp.id + '">✨ ' + esc(gu ? tp.labelGu : tp.labelEn) + '</button>';
    }).join('');

    const memChecks = members.map(function (m) {
      return '<label class="check-pill"><input type="checkbox" class="fsr-mem-chk" value="' + esc(m.id) + '" checked /> ' + esc(m.member_name) + '</label>';
    }).join('');

    const body = '<form class="stack-md">' +
      '<div class="sub-box stack-sm"><div class="sub-box-title">' + (gu ? '1-ક્લિક તૈયાર ગુજરાતી ઠરાવ નમૂનાઓ:' : '1-Click Gujarati Resolution Templates:') + '</div><div class="btn-row">' + tplBtns + '</div></div>' +
      '<div class="form-grid-4">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ઠરાવ નં.*' : 'Res. No.*') + '</label><input type="text" id="fsres-no" class="input-control text-center" value="' + esc(nextNo) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fsres-date" class="input-control" value="' + todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સમય' : 'Time') + '</label><input type="time" id="fsres-time" class="input-control" value="11:00" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નિર્ણય પ્રકાર' : 'Decision') + '</label><select id="fsres-mode" class="select-control"><option value="UNANIMOUS">' + (gu ? 'સર્વાનુમતે' : 'Unanimous') + '</option><option value="MAJORITY">' + (gu ? 'બહુમતીથી' : 'Majority') + '</option></select></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'એજન્ડા / ઠરાવ વિષય*' : 'Agenda Title*') + '</label><input type="text" id="fsres-ag" class="input-control" /></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'ઠરાવની સંપૂર્ણ વિગત*' : 'Full Resolution Text*') + '</label><textarea id="fsres-txt" rows="4" class="textarea-control"></textarea></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'અમલીકરણ / ખાસ નોંધ (વૈકલ્પિક)' : 'Implementation / Remarks') + '</label><input type="text" id="fsres-imp" class="input-control" /></div>' +
      (members.length ? ('<div class="sub-box stack-sm"><div class="sub-box-title">' + (gu ? 'ઠરાવ પર સહી કરનાર હાજર સભ્યો:' : 'Attending Members for Signature Block:') + '</div><div class="btn-row">' + memChecks + '</div></div>') : '') +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fsres-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'ઠરાવ બુકમાં સેવ કરો' : 'Save to ઠરાવ બુક') + '</button>';
    global.SS_UI.openModal(gu ? '📜 નવો SMC ઠરાવ ઉમેરો (ઠરાવ બુક)' : '📜 New SMC Resolution (ઠરાવ બુક)', body, foot);

    document.querySelectorAll('.fsr-tpl-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        const tp = SMC_TEMPLATES.find(function (x) { return x.id === b.getAttribute('data-tid'); });
        if (tp) {
          document.getElementById('fsres-ag').value = tp.agenda;
          document.getElementById('fsres-txt').value = tp.body;
        }
      });
    });

    document.getElementById('fsres-save').addEventListener('click', function () {
      const ag = (document.getElementById('fsres-ag').value || '').trim();
      const txt = (document.getElementById('fsres-txt').value || '').trim();
      if (!ag || !txt) { global.SS_UI.showToast(gu ? 'ઠરાવ વિષય અને વિગત દાખલ કરો.' : 'Enter agenda & resolution text.', 'error'); return; }
      const pIds = Array.from(document.querySelectorAll('.fsr-mem-chk:checked')).map(function (c) { return c.value; });
      global.SS_STORE.upsertRow('smc_resolutions', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        meeting_id: null,
        resolution_no: (document.getElementById('fsres-no').value || '').trim() || nextNo,
        resolution_date: document.getElementById('fsres-date').value || todayIso(),
        resolution_time: document.getElementById('fsres-time').value || '11:00',
        agenda_title: ag,
        decision_mode: document.getElementById('fsres-mode').value,
        resolution_text: txt,
        implementation_note: (document.getElementById('fsres-imp').value || '').trim(),
        status: 'APPROVED',
        present_member_ids: pIds,
        remarks: ''
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'ઠરાવ સત્તાવાર ઠરાવ બુકમાં નોંધાયો!' : 'Resolution saved!', 'success');
      activeTab = 'smc_tharav';
      refresh();
    });
  }

  function openSmcPlanModal() {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિભાગ' : 'Category') + '</label><select id="fsp2-cat" class="select-control"><option value="INFRASTRUCTURE">Infrastructure / ભૌતિક સુવિધા</option><option value="ACADEMIC">Academic / શૈક્ષણિક</option><option value="SANITATION">Sanitation / સ્વચ્છતા & પાણી</option><option value="DIGITAL">Digital / સ્માર્ટ ક્લાસ</option><option value="SPORTS">Sports / રમતગમત</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સમયગાળો' : 'Quarter') + '</label><select id="fsp2-qtr" class="select-control"><option value="Q1 (Jun-Aug)">Q1 (Jun-Aug)</option><option value="Q2 (Sep-Nov)">Q2 (Sep-Nov)</option><option value="Q3 (Dec-Feb)">Q3 (Dec-Feb)</option><option value="Q4 (Mar-May)">Q4 (Mar-May)</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અંદાજિત ખર્ચ (₹)' : 'Est. Cost (₹)') + '</label><input type="number" min="0" id="fsp2-cost" class="input-control fin-num" value="0" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'આયોજિત કાર્ય વિગત*' : 'Work Description*') + '</label><input type="text" id="fsp2-title" class="input-control" placeholder="દા.ત., પીવાના પાણીની ટાંકી સફાઈ / બેન્ચ સમારકામ" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જવાબદાર વ્યક્તિ' : 'Responsible') + '</label><input type="text" id="fsp2-resp" class="input-control" value="SMC / આચાર્યશ્રી" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ' : 'Remarks') + '</label><input type="text" id="fsp2-rem" class="input-control" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fsp2-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'સેવ કરો' : 'Save Item') + '</button>';
    global.SS_UI.openModal(gu ? '📋 નવું SMC વાર્ષિક કાર્ય આયોજન' : '📋 Add SDP Work Plan Item', body, foot);

    document.getElementById('fsp2-save').addEventListener('click', function () {
      const title = (document.getElementById('fsp2-title').value || '').trim();
      if (!title) { global.SS_UI.showToast(gu ? 'કાર્ય વિગત લખો.' : 'Enter work description.', 'error'); return; }
      global.SS_STORE.upsertRow('smc_work_plan', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        category: document.getElementById('fsp2-cat').value,
        work_title: title,
        target_quarter: document.getElementById('fsp2-qtr').value,
        est_cost_rupees: Math.max(0, Number(document.getElementById('fsp2-cost').value) || 0),
        responsible: (document.getElementById('fsp2-resp').value || '').trim(),
        status: 'PLANNED',
        remarks: (document.getElementById('fsp2-rem').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'આયોજન ઉમેરાયું!' : 'Work item saved!', 'success');
      activeTab = 'smc_plan';
      refresh();
    });
  }

  function openBalSamitiModal(editId) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const ex = editId ? (st.bal_samitis || []).find(function (b) { return b.id === editId; }) : null;
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; })
      .sort(function (a, b) { return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0); });
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const selSet = new Set(ex && Array.isArray(ex.member_student_ids) ? ex.member_student_ids : []);

    const stuOpts = '<option value="">' + (gu ? '— વિદ્યાર્થી પસંદ કરો —' : '— Select Student —') + '</option>' +
      activeStudents.map(function (s) {
        return '<option value="' + esc(s.id) + '"' + (ex && ex.president_student_id === s.id ? ' selected' : '') + '>' +
          esc((gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + ' (Std ' + s.standard + '-' + (s.division || 'A') + ', GR ' + s.gr_no + ')') +
        '</option>';
      }).join('');
    const staffOpts = '<option value="">' + (gu ? '— માર્ગદર્શક શિક્ષક —' : '— Guide Teacher —') + '</option>' +
      staff.map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (ex && ex.guide_staff_id === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>';
      }).join('');

    const stuCheckboxes = activeStudents.length
      ? activeStudents.map(function (s) {
          return '<label class="check-pill"><input type="checkbox" class="fbs-mem-chk" value="' + esc(s.id) + '"' + (selSet.has(s.id) ? ' checked' : '') + ' /> ' +
            esc((gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + ' (' + s.standard + ')') +
          '</label>';
        }).join('')
      : '<span class="field-hint">' + (gu ? 'પહેલા GR માં ચાલુ વિદ્યાર્થીઓ ઉમેરો.' : 'Add active students in GR first.') + '</span>';

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બાળ સમિતિનું નામ (ગુજરાતી)*' : 'Committee Name (GU)*') + '</label><input type="text" id="fbs-gu" class="input-control" value="' + esc(ex ? ex.committee_name_gu : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નામ (English)' : 'Committee Name (EN)') + '</label><input type="text" id="fbs-en" class="input-control" value="' + esc(ex ? ex.committee_name_en : '') + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'સમિતિની કામગીરી' : 'Duties / Scope') + '</label><input type="text" id="fbs-duties" class="input-control" value="' + esc(ex ? ex.duties_desc : '') + '" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રમુખ / મંત્રી (GR વિદ્યાર્થી)' : 'President / Minister (GR)') + '</label><select id="fbs-pres" class="select-control">' + stuOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'માર્ગદર્શક શિક્ષક' : 'Guide Teacher') + '</label><select id="fbs-guide" class="select-control">' + staffOpts + '</select></div>' +
      '</div>' +
      '<div class="sub-box stack-sm"><div class="sub-box-title">' + (gu ? 'સમિતિના વિદ્યાર્થી સભ્યો (GR માંથી પસંદ કરો):' : 'Student Members (from GR):') + '</div><div class="btn-row" style="max-height:170px;overflow-y:auto;">' + stuCheckboxes + '</div></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fbs-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'બાળ સમિતિ સેવ કરો' : 'Save Bal Samiti') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ બાળ સમિતિ અને સભ્યો સુધારો' : '✏️ Edit Bal Samiti') : (gu ? '🧒 નવી બાળ સમિતિ બનાવો' : '🧒 Add Bal Samiti'), body, foot);

    document.getElementById('fbs-save').addEventListener('click', function () {
      const nGu = (document.getElementById('fbs-gu').value || '').trim();
      const nEn = (document.getElementById('fbs-en').value || '').trim();
      if (!nGu && !nEn) { global.SS_UI.showToast(gu ? 'સમિતિનું નામ દાખલ કરો.' : 'Enter committee name.', 'error'); return; }
      const mIds = Array.from(document.querySelectorAll('.fbs-mem-chk:checked')).map(function (c) { return c.value; });
      global.SS_STORE.upsertRow('bal_samitis', {
        id: ex ? ex.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        committee_name_gu: nGu || nEn,
        committee_name_en: nEn || nGu,
        duties_desc: (document.getElementById('fbs-duties').value || '').trim(),
        guide_staff_id: document.getElementById('fbs-guide').value || null,
        president_student_id: document.getElementById('fbs-pres').value || null,
        member_student_ids: mIds,
        activity_logs: ex && Array.isArray(ex.activity_logs) ? ex.activity_logs : [],
        sort_order: ex ? ex.sort_order : (st.bal_samitis || []).length
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'બાળ સમિતિ સેવ થઈ!' : 'Bal Samiti saved!', 'success');
      activeTab = 'bal_samiti';
      refresh();
    });
  }

  function openPtaModal(editId) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const ex = editId ? (st.pta_meetings || []).find(function (p) { return p.id === editId; }) : null;
    const classes = st.classes || [];
    const initClsId = ex ? (ex.class_id || '') : '';
    const presSet = new Set(ex && Array.isArray(ex.present_student_ids) ? ex.present_student_ids : []);

    const clsOpts = '<option value="">' + (gu ? 'સમગ્ર શાળા (બધા ધોરણ)' : 'Whole School (All Classes)') + '</option>' +
      classes.map(function (c) {
        const lbl = global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(c, gu) : ('Std ' + c.standard + '-' + c.division);
        return '<option value="' + esc(c.id) + '"' + (initClsId === c.id ? ' selected' : '') + '>' + esc(lbl) + '</option>';
      }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ / વિભાગ' : 'Class / Scope') + '</label><select id="fpta-cls" class="select-control">' + clsOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fpta-date" class="input-control" value="' + esc(ex ? String(ex.meeting_date).slice(0, 10) : todayIso()) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સમય' : 'Time') + '</label><input type="time" id="fpta-time" class="input-control" value="' + esc(ex ? (ex.meeting_time || '10:30') : '10:30') + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થળ' : 'Venue') + '</label><input type="text" id="fpta-venue" class="input-control" value="' + esc(ex ? ex.venue : (gu ? 'શાળા પ્રાર્થના ખંડ / વર્ગખંડ' : 'School Hall')) + '" /></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'એજન્ડા / ચર્ચાના મુદ્દા*' : 'Agenda*') + '</label><textarea id="fpta-ag" rows="2" class="textarea-control">' + esc(ex ? ex.agenda_text : (gu ? '1. વિદ્યાર્થીઓની નિયમિત હાજરી\n2. આગામી પરીક્ષા અને ઘરકામ અંગે ચર્ચા' : '1. Regular student attendance\n2. Upcoming exam preparation')) + '</textarea></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'સભામાં થયેલ નિર્ણયો / મિનિટ્સ' : 'Minutes & Decisions') + '</label><textarea id="fpta-min" rows="2" class="textarea-control">' + esc(ex ? ex.minutes_text : '') + '</textarea></div>' +
      '<div class="sub-box stack-sm"><div style="display:flex;justify-content:space-between;align-items:center;"><span class="sub-box-title" style="margin:0;">' + (gu ? 'હાજર રહેલ વાલી (વિદ્યાર્થી મુજબ ટીક કરો):' : 'Mark Present Parents:') + '</span><button type="button" id="fpta-all-p" class="chip-preset">✓ ' + (gu ? 'બધા' : 'All') + '</button></div><div id="fpta-stu-list" class="btn-row" style="max-height:150px;overflow-y:auto;"></div></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpta-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'વાલી સભા સેવ કરો' : 'Save Parent Meeting') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ વાલી સભા સુધારો & હાજરી' : '✏️ Edit Parent Meeting') : (gu ? '👨‍👩‍👧 નવી વાલી સભા (PTA)' : '👨‍👩‍👧 New Parent Meeting'), body, foot);

    const renderStuChecks = function () {
      const cid = document.getElementById('fpta-cls').value;
      const list = getTargetStudentsForPta(st, cid);
      const wrap = document.getElementById('fpta-stu-list');
      wrap.innerHTML = list.length
        ? list.map(function (s) {
            return '<label class="check-pill"><input type="checkbox" class="fpta-stu-chk" value="' + esc(s.id) + '"' + (presSet.has(s.id) ? ' checked' : '') + ' /> ' +
              esc((gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + (s.father_name ? (' (' + s.father_name.split(' ')[0] + ')') : '')) +
            '</label>';
          }).join('')
        : '<span class="field-hint">' + (gu ? 'કોઈ ચાલુ GR વિદ્યાર્થી નથી.' : 'No active GR students.') + '</span>';
    };
    renderStuChecks();
    document.getElementById('fpta-cls').addEventListener('change', renderStuChecks);
    document.getElementById('fpta-all-p').addEventListener('click', function () {
      document.querySelectorAll('.fpta-stu-chk').forEach(function (c) { c.checked = true; });
    });

    document.getElementById('fpta-save').addEventListener('click', function () {
      const cid = document.getElementById('fpta-cls').value || null;
      const clsObj = cid ? classes.find(function (c) { return c.id === cid; }) : null;
      const tLbl = clsObj && global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(clsObj, gu) : (gu ? 'સમગ્ર શાળા' : 'Whole School');
      const pIds = Array.from(document.querySelectorAll('.fpta-stu-chk:checked')).map(function (c) { return c.value; });
      global.SS_STORE.upsertRow('pta_meetings', {
        id: ex ? ex.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        meeting_no: ex ? ex.meeting_no : ('PTA-' + String((st.pta_meetings || []).length + 1).padStart(2, '0')),
        meeting_date: document.getElementById('fpta-date').value || todayIso(),
        meeting_time: document.getElementById('fpta-time').value || '10:30',
        venue: (document.getElementById('fpta-venue').value || '').trim(),
        class_id: cid,
        target_label: tLbl,
        agenda_text: (document.getElementById('fpta-ag').value || '').trim(),
        minutes_text: (document.getElementById('fpta-min').value || '').trim(),
        present_student_ids: pIds,
        status: 'COMPLETED'
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'વાલી સભા સેવ થઈ!' : 'Parent meeting saved!', 'success');
      activeTab = 'pta';
      refresh();
    });
  }

  /* ---------- DELEGATED EVENTS ---------- */
  function bindEvents(container) {
    if (container.dataset.cm2Bound === '1') return;
    container.dataset.cm2Bound = '1';

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-cm2-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-cm2-act');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';
      const st = global.SS_STORE.getState();
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';

      if (act === 'tab') { activeTab = val; refresh(); }
      else if (act === 'open-smc-mem') { openSmcMemberModal(null); }
      else if (act === 'edit-smc-mem') { openSmcMemberModal(id); }
      else if (act === 'del-smc-mem') {
        global.SS_UI.openConfirm(gu ? 'SMC સભ્ય દૂર કરવા છે?' : 'Delete SMC Member?', gu ? 'આ સભ્ય SMC યાદીમાંથી દૂર થશે.' : 'Remove this member from SMC?', function () {
          global.SS_STORE.deleteRow('smc_members', id);
          refresh();
        });
      }
      else if (act === 'open-smc-meet') { openSmcMeetingModal(null); }
      else if (act === 'edit-smc-meet') { openSmcMeetingModal(id); }
      else if (act === 'del-smc-meet') {
        global.SS_UI.openConfirm(gu ? 'SMC સભા નોંધ દૂર કરવી છે?' : 'Delete SMC Meeting?', gu ? 'આ સભા નોંધ કાયમ માટે દૂર થશે.' : 'Delete this meeting record?', function () {
          global.SS_STORE.deleteRow('smc_meetings', id);
          refresh();
        });
      }
      else if (act === 'open-smc-res') { openSmcResolutionModal(); }
      else if (act === 'cycle-smc-res') {
        const r = (st.smc_resolutions || []).find(function (x) { return x.id === id; });
        if (r) {
          const nxt = r.status === 'APPROVED' ? 'IN_PROGRESS' : r.status === 'IN_PROGRESS' ? 'IMPLEMENTED' : 'APPROVED';
          global.SS_STORE.upsertRow('smc_resolutions', Object.assign({}, r, { status: nxt }));
          refresh();
        }
      }
      else if (act === 'del-smc-res') {
        global.SS_UI.openConfirm(gu ? 'ઠરાવ દૂર કરવો છે?' : 'Delete Resolution?', gu ? 'આ ઠરાવ ઠરાવ બુકમાંથી દૂર થશે.' : 'Remove this resolution?', function () {
          global.SS_STORE.deleteRow('smc_resolutions', id);
          refresh();
        });
      }
      else if (act === 'open-smc-plan') { openSmcPlanModal(); }
      else if (act === 'cycle-plan') {
        const p = (st.smc_work_plan || []).find(function (x) { return x.id === id; });
        if (p) {
          const nxt = p.status === 'PLANNED' ? 'IN_PROGRESS' : p.status === 'IN_PROGRESS' ? 'COMPLETED' : 'PLANNED';
          global.SS_STORE.upsertRow('smc_work_plan', Object.assign({}, p, { status: nxt }));
          refresh();
        }
      }
      else if (act === 'del-plan') {
        global.SS_UI.openConfirm(gu ? 'આયોજન દૂર કરવું છે?' : 'Delete Plan Item?', gu ? 'આ કાર્ય આયોજન દૂર થશે.' : 'Remove this work plan item?', function () {
          global.SS_STORE.deleteRow('smc_work_plan', id);
          refresh();
        });
      }
      else if (act === 'preset-bal') {
        const ay = (st.school && st.school.academic_year) || '2026-27';
        BAL_SAMITI_PRESETS.forEach(function (pr, i) {
          global.SS_STORE.upsertRow('bal_samitis', {
            academic_year: ay,
            committee_name_gu: pr.gu,
            committee_name_en: pr.en,
            duties_desc: pr.duties,
            guide_staff_id: null,
            president_student_id: null,
            member_student_ids: [],
            activity_logs: [],
            sort_order: i
          });
        });
        global.SS_UI.showToast(gu ? '8 તૈયાર બાળ સમિતિઓ ઉમેરાઈ! હવે દરેકમાં GR વિદ્યાર્થીઓ પસંદ કરો.' : '8 Standard Bal Samitis created!', 'success');
        refresh();
      }
      else if (act === 'open-bal') { openBalSamitiModal(null); }
      else if (act === 'edit-bal') { openBalSamitiModal(id); }
      else if (act === 'del-bal') {
        global.SS_UI.openConfirm(gu ? 'બાળ સમિતિ દૂર કરવી છે?' : 'Delete Bal Samiti?', gu ? 'આ બાળ સમિતિ દૂર થશે.' : 'Remove this committee?', function () {
          global.SS_STORE.deleteRow('bal_samitis', id);
          refresh();
        });
      }
      else if (act === 'open-pta') { openPtaModal(null); }
      else if (act === 'edit-pta') { openPtaModal(id); }
      else if (act === 'del-pta') {
        global.SS_UI.openConfirm(gu ? 'વાલી સભા દૂર કરવી છે?' : 'Delete Parent Meeting?', gu ? 'આ વાલી સભા નોંધ દૂર થશે.' : 'Delete this parent meeting?', function () {
          global.SS_STORE.deleteRow('pta_meetings', id);
          refresh();
        });
      }
      else if (act === 'wa-pta') {
        const pt = (st.pta_meetings || []).find(function (x) { return x.id === id; });
        if (pt && navigator.clipboard) {
          const sNm = pickBi(st.school.school_name_en, st.school.school_name_gu, '');
          const msg = '🙏 ' + sNm + '\n📢 ' + (gu ? 'વાલી સભા (PTA) આમંત્રણ' : 'Parent-Teacher Meeting Invite') + '\n📅 ' + fmtDate(pt.meeting_date) + ' | ⏰ ' + (pt.meeting_time || '10:30') + '\n📍 ' + (pt.venue || '') + '\n🏫 ' + (pt.target_label || '') + '\n\n' + (pt.agenda_text || '');
          try {
            await navigator.clipboard.writeText(msg);
            global.SS_UI.showToast(gu ? '📋 વાલી સભા આમંત્રણ WhatsApp માટે કોપી થયું!' : '📋 PTA invite copied!', 'success');
          } catch (err) { /* ignore */ }
        }
      }
      // PDF & Excel exports
      else if (act === 'pdf-smc-mem') { await global.SS_COMM_PDF.exportSmcMembersPdf(st.smc_members || [], st.school, lang); }
      else if (act === 'pdf-smc-notice') {
        const mt = (st.smc_meetings || []).find(function (x) { return x.id === id; });
        if (mt) await global.SS_COMM_PDF.exportSmcNoticePdf(mt, st.smc_members || [], st.school, lang);
      }
      else if (act === 'pdf-smc-att') {
        const mt = (st.smc_meetings || []).find(function (x) { return x.id === id; });
        if (mt) await global.SS_COMM_PDF.exportSmcAttendancePdf(mt, st.smc_members || [], st.school, lang);
      }
      else if (act === 'pdf-smc-res-one') {
        const r = (st.smc_resolutions || []).find(function (x) { return x.id === id; });
        if (r) await global.SS_COMM_PDF.exportSmcResolutionBookPdf([r], st.smc_members || [], st.school, lang);
      }
      else if (act === 'pdf-smc-res-all') {
        const sorted = (st.smc_resolutions || []).slice().sort(function (a, b) {
          return String(a.resolution_date || '').localeCompare(String(b.resolution_date || ''));
        });
        await global.SS_COMM_PDF.exportSmcResolutionBookPdf(sorted, st.smc_members || [], st.school, lang);
      }
      else if (act === 'pdf-smc-plan') { await global.SS_COMM_PDF.exportSmcWorkPlanPdf(st.smc_work_plan || [], st.school, lang); }
      else if (act === 'pdf-bal') {
        const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
        const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
        await global.SS_COMM_PDF.exportBalSamitiPdf(st.bal_samitis || [], stuMap, staffMap, st.school, lang);
      }
      else if (act === 'pdf-pta') {
        const pt = (st.pta_meetings || []).find(function (x) { return x.id === id; });
        if (pt) {
          const stus = getTargetStudentsForPta(st, pt.class_id);
          await global.SS_COMM_PDF.exportPtaMeetingPdf(pt, stus, st.school, lang, val || 'attendance');
        }
      }
      else if (act === 'xl-comm') {
        if (global.SS_EXCEL && global.SS_EXCEL.exportCommitteesWorkbook) {
          global.SS_EXCEL.exportCommitteesWorkbook(st, lang);
        }
      }
    });
  }

  global.SS_MOD_COMMITTEES = { render: render };
})(window);
