/* ==========================================================================
   MODULE 3: GR MASTER STUDENT REGISTER (CLASSES 9-12)
   Master Register, 8-Section Admission Form (Complete/Draft), 300x300 Photo
   Storage (Supabase + IndexedDB), Active/LC Lifecycle + Revert LC, Horizontal
   ID Card & 8-Up Sheet, Bonafide, Bilingual LC, Vaypatrak, Inward-Outward,
   GR Tarij, Scholarship Readiness, Roll Assigner & Year-End Promotion.
   ========================================================================== */
(function (global) {
  'use strict';

  let activeSubTab = 'register'; // 'register' | 'form' | 'divyang' | 'io' | 'tarij'
  let divyangFilter = 'active'; // 'active' | 'left' | 'all'
  let statusFilter = 'active';
  let searchQuery = '';
  let stdFilter = 'all';
  let divFilter = 'all';
  let streamFilter = 'all';
  let schFilter = 'all';

  // Form state (full-page 8-section admission form)
  let formDraft = null;
  let formIsEdit = false;
  let formPendingPhotoUrl = '';
  let formOpenSecs = { 1: true, 2: true, 3: false, 4: false, 5: false, 6: false, 7: false, 8: false };

  // Inward-Outward & Tarij view state
  let selectedYear = '';
  let tarijView = 'gr_tarij'; // 'gr_tarij' | 'class_stream' | 'category'
  let tarijCutoff = 'july31';
  let tarijDraftOverrides = {};

  function getCalc() { return global.SS_GR_CALC; }

  function render(container) {
    const { esc, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const st = global.SS_STORE.getState();
    if (!st) return;

    const ay = (st.school && st.school.academic_year) || '2026-27';
    if (!selectedYear) selectedYear = ay;

    // If Admission Form view is active, render full-page 8-section form
    if (activeSubTab === 'form' && formDraft) {
      container.innerHTML = renderAdmissionFormView(st, isGu, esc);
      bindFormEvents(container, st, isGu);
      loadFormPhotoPreview();
      return;
    }

    const students = st.students || [];
    const activeCnt = students.filter(function (s) { return s.status === 'active'; }).length;
    const ovRow = (st.tarij_overrides || []).find(function (o) { return o.academic_year === ay; });
    const liveTj = getCalc().computeTarij(students, ay, ovRow);

    const divCnt = (st.gr_divyang || []).length;
    const tabs = [
      { id: 'register', icon: '🗂️', label: isGu ? 'વિદ્યાર્થી રજિસ્ટર' : 'Student Register', count: activeCnt },
      { id: 'divyang',  icon: '♿', label: isGu ? 'દિવ્યાંગ (CWSN)' : 'Divyang (CWSN)', count: divCnt },
      { id: 'io',       icon: '🔄', label: isGu ? 'આવક-જાવક' : 'Inward–Outward', count: null },
      { id: 'tarij',    icon: '📋', label: isGu ? 'તારીજ અને વિશ્લેષણ' : 'GR Tarij & Analytics', count: null }
    ];

    let bodyHtml = '';
    if (activeSubTab === 'register') bodyHtml = renderRegisterView(st, ay, isGu, esc);
    else if (activeSubTab === 'divyang') bodyHtml = renderDivyangView(st, isGu, esc);
    else if (activeSubTab === 'io') bodyHtml = renderInwardOutwardView(st, isGu, esc);
    else bodyHtml = renderTarijView(st, isGu, esc);

    const recBanner =
      '<div class="tt-banner ' + (liveTj.isReconciled ? 'tt-banner-ok' : 'tt-banner-err') + '">' +
        '<span>' + (liveTj.isReconciled ? '✅ ' : '⚠️ ') +
          (isGu
            ? (liveTj.isReconciled ? 'તારીજ મેળ ખાઈ ગયો: ચાલુ વિદ્યાર્થીઓ (' + liveTj.activeTotal + ') = તારીજ કુલ (' + liveTj.grTarij.netInspectionStrength + ')'
                                   : 'તારીજ તફાવત: ચાલુ વિદ્યાર્થીઓ (' + liveTj.activeTotal + ') ≠ તારીજ કુલ (' + liveTj.grTarij.netInspectionStrength + ')')
            : (liveTj.isReconciled ? 'Reconciled: Active Students (' + liveTj.activeTotal + ') = Tarij Net Total (' + liveTj.grTarij.netInspectionStrength + ')'
                                   : 'Mismatch: Active Students (' + liveTj.activeTotal + ') ≠ Tarij Net Total (' + liveTj.grTarij.netInspectionStrength + ')')) +
        '</span>' +
        '<button type="button" id="btn-gr-new-student-top" class="btn btn-teal btn-sm">➕ ' + (isGu ? 'નવો વિદ્યાર્થી' : 'New Student') + '</button>' +
      '</div>';

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="subtab-bar" role="tablist">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn ' + (activeSubTab === tb.id ? 'active' : '') + '" data-gr-tab="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
              (tb.count !== null ? '<span class="subtab-count">' + tb.count + '</span>' : '') +
            '</button>';
          }).join('') +
        '</div>' +
        recBanner +
        bodyHtml +
      '</div>';

    bindMainEvents(container, st, isGu);
    if (activeSubTab === 'register') hydrateRegisterPhotos(st);
  }

  /* ========================================================================
     SUB-TAB 1: MASTER STUDENT REGISTER + FILTERS + UTILITIES
     ======================================================================== */
  function renderRegisterView(st, ay, isGu, esc) {
    const calc = getCalc();
    const students = st.students || [];
    const school = st.school || {};
    const schoolName = global.SS_I18N.pickBi(school.school_name_en, school.school_name_gu, 'School');
    const pinLocked = Boolean(school.pin_enabled && school.pin_hash && !global.SS_AUTH.isPinUnlocked());

    const counts = {
      active: students.filter(function (s) { return s.status === 'active'; }).length,
      'new': students.filter(function (s) { return s.status !== 'draft' && calc.isNewAdmissionInYear(s, ay); }).length,
      draft: students.filter(function (s) { return s.status === 'draft'; }).length,
      lc_issued: students.filter(function (s) { return s.status === 'lc_issued'; }).length,
      passed_out: students.filter(function (s) { return s.status === 'passed_out'; }).length,
      all: students.length
    };

    const divSet = new Set(['A', 'B', 'C']);
    students.forEach(function (s) { if (s.division) divSet.add(String(s.division).toUpperCase()); });
    const divisions = Array.from(divSet).sort();

    const q = searchQuery.trim().toLowerCase();
    const filtered = students.filter(function (s) {
      if (statusFilter === 'active' && s.status !== 'active') return false;
      if (statusFilter === 'new' && !(s.status !== 'draft' && calc.isNewAdmissionInYear(s, ay))) return false;
      if (statusFilter === 'draft' && s.status !== 'draft') return false;
      if (statusFilter === 'lc_issued' && s.status !== 'lc_issued') return false;
      if (statusFilter === 'passed_out' && s.status !== 'passed_out') return false;
      if (stdFilter !== 'all' && String(s.standard) !== stdFilter) return false;
      if (divFilter !== 'all' && String(s.division || '').toUpperCase() !== divFilter) return false;
      if (streamFilter !== 'all' && String(s.stream || '') !== streamFilter) return false;
      if (!calc.matchesScholarshipFilter(s, schFilter)) return false;
      if (q) {
        const hay = [s.full_name_gu, s.full_name_en, s.gr_no, s.contact_no, s.mother_mobile, s.pen_id, s.child_uid, s.father_name].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      return (parseInt(b.gr_no, 10) || 0) - (parseInt(a.gr_no, 10) || 0);
    });

    const statusTabs = [
      { id: 'active',     label: isGu ? 'ચાલુ' : 'Active',           cnt: counts.active },
      { id: 'new',        label: isGu ? 'નવા પ્રવેશ' : 'New Adm.',   cnt: counts['new'] },
      { id: 'draft',      label: isGu ? 'ડ્રાફ્ટ' : 'Draft',         cnt: counts.draft },
      { id: 'lc_issued',  label: isGu ? 'LC આપેલ' : 'LC Issued',     cnt: counts.lc_issued },
      { id: 'passed_out', label: isGu ? 'પાસ આઉટ' : 'Passed Out',    cnt: counts.passed_out },
      { id: 'all',        label: isGu ? 'બધા' : 'All',               cnt: counts.all }
    ];

    const statusBadge = function (stVal) {
      if (stVal === 'active') return '<span class="badge badge-success">' + (isGu ? 'ચાલુ' : 'Active') + '</span>';
      if (stVal === 'draft') return '<span class="badge badge-warn">' + (isGu ? 'ડ્રાફ્ટ' : 'Draft') + '</span>';
      if (stVal === 'lc_issued') return '<span class="badge badge-danger">' + (isGu ? 'LC આપેલ' : 'LC Issued') + '</span>';
      return '<span class="badge badge-muted">' + (isGu ? 'પાસ આઉટ' : 'Passed Out') + '</span>';
    };

    const cardsHtml = filtered.length
      ? '<div class="grid-2">' + filtered.map(function (s) {
          const comp = calc.getMandatoryCompletion(s);
          const missDocs = calc.getMissingDocumentsList(s, isGu ? 'gu' : 'en');
          const waUrl = calc.buildWhatsAppMissingDocsUrl(s, schoolName, isGu ? 'gu' : 'en');
          const initials = (s.full_name_en || s.full_name_gu || '?').slice(0, 2).toUpperCase();

          return '<article class="gr-stu-card ' + (s.status === 'draft' ? 'is-draft' : '') + '">' +
            '<div class="gr-stu-head">' +
              '<div class="gr-avatar" id="gr-av-' + esc(s.id) + '">' + esc(initials) + '</div>' +
              '<div style="min-width:0;flex:1;">' +
                '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">' +
                  '<div class="gr-stu-name">' + esc(s.full_name_gu || s.full_name_en || (isGu ? 'નામ બાકી' : 'Unnamed Draft')) + '</div>' +
                  statusBadge(s.status) +
                '</div>' +
                (s.full_name_en && s.full_name_gu ? '<div style="font-size:12px;color:var(--text-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(s.full_name_en) + '</div>' : '') +
                '<div style="font-size:12px;color:var(--text-body);margin-top:3px;">' +
                  '<strong style="color:var(--navy-800);">GR ' + esc(s.gr_no || '—') + '</strong> &bull; ' +
                  (isGu ? 'ધો. ' : 'Std ') + esc(s.standard + (s.division ? '-' + s.division : '') + (s.stream ? ' (' + s.stream + ')' : '')) +
                  ' &bull; ' + (isGu ? 'રોલ ' : 'Roll ') + esc(s.roll_no || '—') +
                  ' &bull; ' + esc(s.category || '—') +
                '</div>' +
              '</div>' +
            '</div>' +

            '<div class="gr-chip-grid">' +
              copyChip('GR No', s.gr_no, s.gr_no || '—', false, esc) +
              copyChip(isGu ? 'ઓળખ નં.' : 'Govt ID', s.aadhaar_no, calc.maskSensitive(s.aadhaar_no, pinLocked), pinLocked && !!s.aadhaar_no, esc) +
              copyChip('Child UID', s.child_uid, s.child_uid || '—', false, esc) +
              copyChip('PEN ID', s.pen_id, s.pen_id || '—', false, esc) +
              copyChip('APAAR', s.apaar_id, s.apaar_id || '—', false, esc) +
              copyChip('Bank/IFSC', s.account_no ? (s.account_no + ' | ' + (s.ifsc_code || '')) : '', s.account_no ? (calc.maskSensitive(s.account_no, pinLocked) + (s.ifsc_code ? ' · ' + s.ifsc_code : '')) : '—', pinLocked && !!s.account_no, esc) +
            '</div>' +

            ((s.status === 'draft' || missDocs.length > 0)
              ? '<div class="gr-missing-bar">' +
                  '<div style="font-size:11.5px;color:#92400E;"><strong>' + (isGu ? 'બાકી વિગત (' : 'Pending (') + comp.completedCount + '/15):</strong> ' + esc(missDocs.slice(0, 3).join(', ')) + (missDocs.length > 3 ? (' +' + (missDocs.length - 3)) : '') + '</div>' +
                  (waUrl ? '<a href="' + waUrl + '" target="_blank" rel="noopener noreferrer" class="btn btn-sm" style="background:#16A34A;color:#FFF;padding:4px 9px;font-size:11px;">💬 WhatsApp</a>' : '') +
                '</div>'
              : '') +

            '<div class="gr-action-row">' +
              '<button type="button" class="btn btn-primary btn-sm" data-gr-edit="' + esc(s.id) + '">✏️ ' + (isGu ? 'સુધારો' : 'Edit') + '</button>' +
              '<button type="button" class="btn btn-outline btn-sm" data-gr-open-reports="' + esc(s.id) + '" title="' + (isGu ? 'ફોર્મ, ID, બોનાફાઈડ અને LC PDF માટે રિપોર્ટ્સ ખોલો' : 'Open Reports for Form, ID, Bonafide & LC') + '">📄 ' + (isGu ? 'રિપોર્ટ્સ' : 'Reports') + '</button>' +
              (s.status === 'lc_issued'
                ? '<button type="button" class="btn btn-soft btn-sm" style="color:var(--success-700);" data-gr-revert-lc="' + esc(s.id) + '">↩️ ' + (isGu ? 'પરત ચાલુ' : 'Revert LC') + '</button>'
                : '<button type="button" class="btn btn-danger-soft btn-sm" data-gr-issue-lc="' + esc(s.id) + '">📤 ' + (isGu ? 'LC આપો' : 'Issue LC') + '</button>') +
              '<button type="button" class="btn btn-outline btn-sm" style="margin-left:auto;color:var(--danger-700);" data-gr-delete="' + esc(s.id) + '" title="Delete">🗑️</button>' +
            '</div>' +
          '</article>';
        }).join('') + '</div>'
      : '<div class="empty-inline-box"><div style="font-size:32px;">🗂️</div><div style="font-weight:700;color:var(--navy-800);">' +
          (students.length === 0 ? (isGu ? 'હજુ કોઈ વિદ્યાર્થી GR માં નોંધાયેલ નથી' : 'No students registered in GR yet') : (isGu ? 'આ ફિલ્ટર મુજબ કોઈ વિદ્યાર્થી મળ્યો નથી.' : 'No students match your filters.')) +
        '</div><button type="button" class="btn btn-teal btn-sm" style="margin-top:8px;" id="btn-gr-add-empty">➕ ' + (isGu ? 'પ્રથમ વિદ્યાર્થી ઉમેરો' : 'Add First Student') + '</button></div>';

    return (
      '<div class="stack-lg">' +
        // Quick Tools & Filters Card
        '<div class="card">' +
          '<div class="card-pad stack-md">' +
            '<div class="btn-row" style="justify-content:space-between;">' +
              '<div class="btn-row">' +
                '<button type="button" id="btn-gr-roll-util" class="chip-preset">🔢 ' + (isGu ? 'રોલ નંબર ગોઠવણી' : 'Roll Assigner') + '</button>' +
                '<button type="button" id="btn-gr-promo-util" class="chip-preset">🎓 ' + (isGu ? 'વર્ગ બઢતી' : 'Year Promotion') + '</button>' +
              '</div>' +
              '<span style="font-size:12px;color:var(--text-muted);">' + (isGu ? 'તમામ GR PDF અને Excel રિપોર્ટ્સ વિભાગમાં ઉપલબ્ધ છે.' : 'All GR PDFs & Excel available in Reports.') + '</span>' +
            '</div>' +

            '<input type="search" id="gr-search-inp" class="input-control" style="height:42px;" value="' + esc(searchQuery) + '" placeholder="' + (isGu ? 'નામ (ગુજરાતી/અંગ્રેજી), GR નં., મોબાઇલ અથવા PEN થી શોધો...' : 'Search by Name (GU/EN), GR No., Mobile, or PEN...') + '" />' +

            '<div class="btn-row">' +
              statusTabs.map(function (stTab) {
                const act = statusFilter === stTab.id;
                return '<button type="button" class="filter-chip ' + (act ? 'active' : '') + '" data-gr-status="' + stTab.id + '">' + esc(stTab.label) + ' <span>(' + stTab.cnt + ')</span></button>';
              }).join('') +
            '</div>' +

            '<div class="form-grid-4">' +
              '<select id="gr-flt-std" class="select-control" style="height:38px;font-size:13px;"><option value="all">' + (isGu ? 'બધા ધોરણ' : 'All Standards') + '</option>' + calc.STANDARDS.map(function (sd) { return '<option value="' + sd + '"' + (stdFilter === sd ? ' selected' : '') + '>' + (isGu ? 'ધોરણ ' : 'Std ') + sd + '</option>'; }).join('') + '</select>' +
              '<select id="gr-flt-div" class="select-control" style="height:38px;font-size:13px;"><option value="all">' + (isGu ? 'બધા વર્ગ' : 'All Divisions') + '</option>' + divisions.map(function (d) { return '<option value="' + d + '"' + (divFilter === d ? ' selected' : '') + '>' + (isGu ? 'વર્ગ ' : 'Div ') + d + '</option>'; }).join('') + '</select>' +
              '<select id="gr-flt-stream" class="select-control" style="height:38px;font-size:13px;"><option value="all">' + (isGu ? 'બધા પ્રવાહ' : 'All Streams') + '</option>' + calc.STREAMS.map(function (sr) { return '<option value="' + sr + '"' + (streamFilter === sr ? ' selected' : '') + '>' + sr + '</option>'; }).join('') + '</select>' +
              '<select id="gr-flt-sch" class="select-control" style="height:38px;font-size:13px;">' +
                '<option value="all"' + (schFilter === 'all' ? ' selected' : '') + '>' + (isGu ? 'શિષ્યવૃત્તિ: બધા વિદ્યાર્થીઓ' : 'Scholarship: All Students') + '</option>' +
                '<option value="digital_gujarat"' + (schFilter === 'digital_gujarat' ? ' selected' : '') + '>' + (isGu ? 'ડિજિટલ ગુજરાત (અધૂરી વિગત)' : 'Digital Gujarat (Missing)') + '</option>' +
                '<option value="namo_lakshmi"' + (schFilter === 'namo_lakshmi' ? ' selected' : '') + '>' + (isGu ? 'નમો લક્ષ્મી (ધો. 9–12 કન્યા)' : 'Namo Lakshmi (9–12 Girls)') + '</option>' +
                '<option value="namo_saraswati"' + (schFilter === 'namo_saraswati' ? ' selected' : '') + '>' + (isGu ? 'નમો સરસ્વતી (11–12 વિજ્ઞાન કન્યા)' : 'Namo Saraswati (Sci Girls)') + '</option>' +
                '<option value="missing_bank"' + (schFilter === 'missing_bank' ? ' selected' : '') + '>' + (isGu ? 'બેંક ખાતું બાકી' : 'Missing Bank A/C') + '</option>' +
                '<option value="missing_ifsc"' + (schFilter === 'missing_ifsc' ? ' selected' : '') + '>' + (isGu ? 'IFSC કોડ બાકી' : 'Missing IFSC') + '</option>' +
                '<option value="missing_id"' + (schFilter === 'missing_id' ? ' selected' : '') + '>' + (isGu ? '12-અંક ઓળખ નં. બાકી' : 'Missing 12-Digit ID') + '</option>' +
                '<option value="missing_ration"' + (schFilter === 'missing_ration' ? ' selected' : '') + '>' + (isGu ? 'રેશન કાર્ડ બાકી' : 'Missing Ration Card') + '</option>' +
              '</select>' +
            '</div>' +
          '</div>' +
        '</div>' +
        cardsHtml +
      '</div>'
    );
  }

  function copyChip(label, rawVal, dispVal, isMasked, esc) {
    return '<div class="gr-id-chip">' +
      '<div style="min-width:0;flex:1;"><div style="font-size:10px;color:var(--text-muted);font-weight:600;">' + esc(label) + '</div><div style="font-size:11.5px;font-weight:700;color:var(--text-main);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(dispVal) + '</div></div>' +
      (rawVal ? '<button type="button" class="gr-copy-btn" data-copy-lbl="' + esc(label) + '" data-copy-val="' + esc(isMasked ? '__LOCKED__' : rawVal) + '" title="Copy">📋</button>' : '') +
    '</div>';
  }

  async function hydrateRegisterPhotos(st) {
    const list = st.students || [];
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s.photo_path) continue;
      const box = document.getElementById('gr-av-' + s.id);
      if (!box) continue;
      const url = await global.SS_PHOTOS.getAssetDataUrl(s.photo_path);
      if (url) box.innerHTML = '<img src="' + url + '" alt="Photo" style="width:100%;height:100%;object-fit:cover;" />';
    }
  }

  /* ========================================================================
     FULL-PAGE 8-SECTION ADMISSION FORM (COMPLETE / PARTIAL DRAFT SAVE)
     ======================================================================== */
  function openAdmissionForm(existingStu, st) {
    const calc = getCalc();
    const ay = (st.school && st.school.academic_year) || '2026-27';
    if (existingStu) {
      formDraft = JSON.parse(JSON.stringify(existingStu));
      formIsEdit = true;
    } else {
      const an = calc.analyzeGrAndDuplicates(st.students || [], '', '', '');
      formDraft = calc.createEmptyStudent(ay, an.nextGrNo);
      formIsEdit = false;
    }
    formPendingPhotoUrl = '';
    formOpenSecs = { 1: true, 2: true, 3: false, 4: false, 5: false, 6: false, 7: false, 8: false };
    activeSubTab = 'form';
  }

  function renderAdmissionFormView(st, isGu, esc) {
    const calc = getCalc();
    const f = formDraft;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const comp = calc.getMandatoryCompletion(f);
    const pct = Math.round((comp.completedCount / comp.totalCount) * 100);
    const an = calc.analyzeGrAndDuplicates(st.students || [], f.gr_no, f.aadhaar_no, formIsEdit ? f.id : '');
    const age = calc.calculateAgeAsOfJuly31(f.dob, ay);
    const dobW = calc.dobToWords(f.dob, isGu ? 'gu' : 'en');
    const isHs = f.standard === '11' || f.standard === '12';

    const secWrap = function (id, title, contentHtml) {
      const stObj = comp.sectionStatus.find(function (x) { return x.id === id; });
      const open = Boolean(formOpenSecs[id]);
      const pill = stObj && stObj.pending > 0
        ? '<span class="badge badge-warn">' + stObj.pending + ' ' + (isGu ? 'બાકી' : 'Pending') + '</span>'
        : (stObj && stObj.complete ? '<span class="badge badge-success">✓ ' + (isGu ? 'પૂર્ણ' : 'Done') + '</span>' : '');
      return '<div class="card" id="gr-sec-' + id + '">' +
        '<button type="button" class="gr-acc-btn" data-toggle-sec="' + id + '">' +
          '<span style="display:flex;align-items:center;gap:8px;"><strong>' + esc(title) + '</strong>' + pill + '</span>' +
          '<span>' + (open ? '▲' : '▼') + '</span>' +
        '</button>' +
        (open ? '<div class="card-pad" style="border-top:1px solid var(--border-soft);">' + contentHtml + '</div>' : '') +
      '</div>';
    };

    const fInp = function (key, label, type, extra) {
      const ex = extra || {};
      const req = ex.req ? '<span style="color:var(--danger-600);"> *</span>' : '';
      return '<div class="field-group"><label class="field-label">' + esc(label) + req + '</label>' +
        '<input type="' + (type || 'text') + '" class="input-control gr-f-inp" data-fkey="' + key + '" value="' + esc(f[key] || '') + '"' +
        (ex.placeholder ? ' placeholder="' + esc(ex.placeholder) + '"' : '') +
        (ex.maxlength ? ' maxlength="' + ex.maxlength + '"' : '') +
        (ex.inputmode ? ' inputmode="' + ex.inputmode + '"' : '') + ' /></div>';
    };

    const fSel = function (key, label, options, req) {
      return '<div class="field-group"><label class="field-label">' + esc(label) + (req ? '<span style="color:var(--danger-600);"> *</span>' : '') + '</label>' +
        '<select class="select-control gr-f-inp" data-fkey="' + key + '">' +
          options.map(function (o) {
            return '<option value="' + esc(o.v) + '"' + (String(f[key] || '') === String(o.v) ? ' selected' : '') + '>' + esc(o.l) + '</option>';
          }).join('') +
        '</select></div>';
    };

    return (
      '<div class="stack-lg">' +
        // Sticky Form Top Banner
        '<div class="card">' +
          '<div class="card-head" style="background:var(--navy-800);color:#FFF;">' +
            '<div><h3 style="margin:0;font-size:16.5px;">' + (formIsEdit ? (isGu ? '✏️ વિદ્યાર્થી વિગત સુધારો' : '✏️ Edit Student Record') : (isGu ? '➕ નવો વિદ્યાર્થી પ્રવેશ ફોર્મ' : '➕ New Student Admission Form')) + '</h3>' +
              '<div style="font-size:12px;color:#CCFBF1;margin-top:2px;">GR: ' + esc(f.gr_no || '—') + ' &bull; ' + (isGu ? 'મુખ્ય વિગત: ' : 'Core Fields: ') + comp.completedCount + ' / ' + comp.totalCount + ' (' + pct + '%)</div></div>' +
            '<button type="button" id="btn-gr-form-back" class="btn btn-sm" style="background:rgba(255,255,255,0.16);color:#FFF;">&larr; ' + (isGu ? 'રજિસ્ટર પર પાછા' : 'Back to Register') + '</button>' +
          '</div>' +
          '<div class="card-pad stack-sm">' +
            '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
            '<div class="btn-row">' +
              calc.FORM_SECTIONS.map(function (sec) {
                const stO = comp.sectionStatus.find(function (x) { return x.id === sec.id; });
                return '<button type="button" class="filter-chip ' + (stO && stO.pending > 0 ? 'warn' : (stO && stO.complete ? 'done' : '')) + '" data-jump-sec="' + sec.id + '">' + esc(isGu ? sec.gu : sec.en) + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +

        // Section 1: Basic + Passport Photo Cropper
        secWrap(1, isGu ? '1. મૂળભૂત વિગત અને પાસપોર્ટ ફોટો' : '1. Basic Details & Passport Photo',
          '<div class="stack-md">' +
            '<div class="upload-asset-box">' +
              '<div id="gr-form-photo-preview" class="asset-thumb-box" style="width:76px;height:90px;">📷</div>' +
              '<div class="stack-sm" style="flex:1;">' +
                '<div class="field-label">' + (isGu ? 'વિદ્યાર્થીનો પાસપોર્ટ ફોટો (300×300 ક્રોપ, ક્લાઉડ + ઓફલાઈન)' : 'Passport Photo (300×300 Crop, Cloud + Offline Cache)') + '</div>' +
                '<div class="btn-row">' +
                  '<button type="button" id="btn-gr-upload-photo" class="btn btn-primary btn-sm">📷 ' + (isGu ? 'ફોટો અપલોડ / ક્રોપ' : 'Upload & Crop Photo') + '</button>' +
                  '<button type="button" id="btn-gr-remove-photo" class="btn btn-outline btn-sm">' + (isGu ? 'દૂર કરો' : 'Remove') + '</button>' +
                  '<input type="file" id="inp-gr-photo-file" accept="image/*" class="hidden" />' +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              fInp('full_name_gu', isGu ? 'પૂરું નામ (ગુજરાતીમાં)' : 'Full Name (Gujarati)', 'text', { req: true, placeholder: 'દા.ત. પટેલ આરવ રાજેશભાઈ' }) +
              fInp('full_name_en', isGu ? 'પૂરું નામ (અંગ્રેજીમાં)' : 'Full Name (English)', 'text', { req: true, placeholder: 'e.g. PATEL AARAV RAJESHBHAI' }) +
            '</div>' +
            '<div class="form-grid-4">' +
              fSel('standard', isGu ? 'ધોરણ' : 'Standard', calc.STANDARDS.map(function (s) { return { v: s, l: (isGu ? 'ધોરણ ' : 'Std ') + s }; }), true) +
              fInp('division', isGu ? 'વર્ગ (Div)' : 'Division', 'text', { req: true, maxlength: 3, placeholder: 'A' }) +
              (isHs ? fSel('stream', isGu ? 'પ્રવાહ' : 'Stream', [{ v: '', l: '—' }, { v: 'Arts', l: 'Arts' }, { v: 'Commerce', l: 'Commerce' }, { v: 'Science', l: 'Science' }], false) : fInp('roll_no', isGu ? 'રોલ નં.' : 'Roll No.', 'text', { placeholder: '1, 2...' })) +
              fSel('gender', isGu ? 'જાતિ' : 'Gender', [{ v: '', l: isGu ? 'પસંદ કરો' : 'Select' }, { v: 'Boy', l: isGu ? 'કુમાર (Boy)' : 'Boy' }, { v: 'Girl', l: isGu ? 'કન્યા (Girl)' : 'Girl' }], true) +
            '</div>' +
            '<div class="form-grid-2">' +
              fInp('father_name', isGu ? 'પિતાનું પૂરું નામ' : "Father's Full Name", 'text', { req: true }) +
              (isHs ? fInp('roll_no', isGu ? 'રોલ નં.' : 'Roll No.', 'text', { placeholder: '1, 2...' }) : '<div></div>') +
            '</div>' +
          '</div>'
        ) +

        // Section 2: GR & Birth Details
        secWrap(2, isGu ? '2. GR નંબર, જન્મ તારીખ અને પ્રવેશ વિગત' : '2. GR Number, Birth & Admission Details',
          '<div class="stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="stack-sm">' +
                fInp('gr_no', isGu ? 'જનરલ રજીસ્ટર (GR) નં.' : 'General Register (GR) No.', 'text', { req: true }) +
                '<div style="font-size:11.5px;color:var(--text-muted);">' + (isGu ? 'સૂચવેલ આગળનો GR નં.: ' : 'Suggested next GR: ') + '<strong>' + esc(an.nextGrNo) + '</strong></div>' +
                (an.duplicateGr ? '<div class="field-error">⚠️ ' + (isGu ? 'આ GR નંબર પહેલેથી નોંધાયેલ છે!' : 'Duplicate GR Number detected!') + '</div>' : '') +
                (an.skippedGaps.length ? '<div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:11.5px;color:#92400E;background:#FFFBEB;padding:6px 10px;border-radius:9px;border:1px solid #FDE68A;"><span>' + (isGu ? 'ખાલી GR નં.:' : 'Skipped GR:') + '</span>' + an.skippedGaps.slice(0, 4).map(function (g) { return '<button type="button" class="chip-preset" style="padding:2px 8px;font-size:11px;" data-use-gr="' + g + '">' + g + '</button>'; }).join('') + '</div>' : '') +
              '</div>' +
              '<div class="stack-sm">' +
                fInp('dob', isGu ? 'જન્મ તારીખ' : 'Date of Birth', 'date', { req: true }) +
                (age ? '<div style="font-size:12px;color:#15803D;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:9px;padding:7px 10px;"><strong>' + (isGu ? '31 જુલાઈ ઉંમર: ' : 'Age on 31 July: ') + '</strong>' + esc(isGu ? age.gu : age.en) + '<div style="margin-top:2px;">' + esc(dobW) + '</div></div>' : '') +
              '</div>' +
            '</div>' +
            '<div class="form-grid-3">' +
              fInp('admission_date', isGu ? 'પ્રવેશ તારીખ' : 'Admission Date', 'date', { req: true }) +
              fSel('admission_source', isGu ? 'પ્રવેશનો પ્રકાર' : 'Admission Source', [
                { v: 'parent_application', l: isGu ? 'વાલીની અરજીથી પ્રવેશ' : 'Parental Application' },
                { v: 'other_school_lc',    l: isGu ? 'અન્ય શાળાના LC થી' : 'Other School LC' },
                { v: 'rte_age',            l: isGu ? 'RTE / વય મર્યાદા' : 'RTE / Age Limit' },
                { v: 'opening',            l: isGu ? 'અગાઉથી ચાલુ (Opening)' : 'Opening / Continuing' }
              ], false) +
              fSel('admitted_std', isGu ? 'પ્રવેશ મેળવેલ ધોરણ' : 'Admitted Standard', calc.STANDARDS.map(function (s) { return { v: s, l: s }; }), true) +
              fInp('birth_place', isGu ? 'જન્મ સ્થળ' : 'Birthplace', 'text') +
              fInp('native_place', isGu ? 'મૂળ વતન (LC માટે)' : 'Native Place (for LC)', 'text') +
              fInp('mother_tongue', isGu ? 'માતૃભાષા' : 'Mother Tongue', 'text') +
            '</div>' +
            '<div class="form-grid-3">' +
              fInp('previous_school', isGu ? 'અગાઉની શાળાનું નામ' : 'Previous School', 'text') +
              fInp('birthmark', isGu ? 'ઓળખનું ચિહ્ન' : 'Birthmark', 'text') +
              fInp('fee_exemption', isGu ? 'ફી માફી વિગત' : 'Fee Exemption', 'text') +
            '</div>' +
          '</div>'
        ) +

        // Section 3: Official IDs
        secWrap(3, isGu ? '3. ઓળખ નંબરો (UDISE+ / APAAR / PEN)' : '3. Official ID Numbers',
          '<div class="form-grid-2">' +
            '<div class="stack-sm">' +
              fInp('aadhaar_no', isGu ? '12-અંક ઓળખ નંબર (આધાર)' : '12-Digit Govt ID', 'text', { maxlength: 12, inputmode: 'numeric', placeholder: isGu ? '12 અંકનો નંબર' : '12-digit number' }) +
              (an.duplicateGovId ? '<div class="field-error">⚠️ ' + (isGu ? 'આ 12-અંકનો નંબર અન્ય વિદ્યાર્થીમાં પહેલેથી નોંધાયેલ છે!' : 'Duplicate 12-digit ID detected!') + '</div>' : '') +
            '</div>' +
            fInp('child_uid', isGu ? 'ચાઈલ્ડ UID (આધાર ડાયસ)' : 'Child UID (DISE)', 'text', { inputmode: 'numeric' }) +
            fInp('apaar_id', 'APAAR / ABC ID (12 digits)', 'text', { maxlength: 12, inputmode: 'numeric' }) +
            fInp('pen_id', 'PEN ID (UDISE+ 11 digits)', 'text', { maxlength: 11, inputmode: 'numeric' }) +
          '</div>'
        ) +

        // Section 4: Family
        secWrap(4, isGu ? '4. પરિવારની વિગત' : '4. Family Details',
          '<div class="form-grid-3">' +
            fInp('father_first_name', isGu ? 'પિતાનું પ્રથમ નામ' : "Father's First Name", 'text') +
            fInp('grandfather_name', isGu ? 'દાદાનું નામ' : "Grandfather's Name", 'text') +
            fInp('father_occupation', isGu ? 'પિતાનો વ્યવસાય' : "Father's Occupation", 'text') +
            fInp('mother_full_name', isGu ? 'માતાનું પૂરું નામ' : "Mother's Full Name", 'text') +
            fInp('mother_occupation', isGu ? 'માતાનો વ્યવસાય' : "Mother's Occupation", 'text') +
          '</div>'
        ) +

        // Section 5: Contact & Address
        secWrap(5, isGu ? '5. સંપર્ક અને સરનામું' : '5. Contact & Address',
          '<div class="form-grid-3">' +
            fInp('contact_no', isGu ? 'સંપર્ક મોબાઇલ નં.' : 'Contact Mobile No.', 'tel', { req: true, maxlength: 10, inputmode: 'numeric' }) +
            fInp('mother_mobile', isGu ? 'માતાનો મોબાઇલ નં.' : "Mother's Mobile", 'tel', { maxlength: 10, inputmode: 'numeric' }) +
            fInp('email', isGu ? 'ઈમેલ (શિષ્યવૃત્તિ માટે)' : 'Email', 'email') +
            fInp('address', isGu ? 'હાલનું સરનામું' : 'Residential Address', 'text', { req: true }) +
            fInp('village_city', isGu ? 'ગામ / શહેર' : 'Village / City', 'text') +
            fInp('pincode', isGu ? 'પિનકોડ' : 'Pincode', 'text', { maxlength: 6, inputmode: 'numeric' }) +
          '</div>'
        ) +

        // Section 6: Caste & Health
        secWrap(6, isGu ? '6. જાતિ અને આરોગ્ય (જાતિવાર પરિણામ માટે)' : '6. Caste & Health',
          '<div class="form-grid-4">' +
            fSel('category', isGu ? 'કેટેગરી' : 'Category', [{ v: '', l: isGu ? 'પસંદ કરો' : 'Select' }, { v: 'GEN', l: 'GEN' }, { v: 'SC', l: 'SC' }, { v: 'ST', l: 'ST' }, { v: 'OBC', l: 'OBC (SEBC)' }], true) +
            fInp('caste', isGu ? 'જ્ઞાતિ' : 'Caste', 'text', { req: true }) +
            fInp('sub_caste', isGu ? 'પેટા જ્ઞાતિ' : 'Sub-Caste', 'text') +
            fInp('religion', isGu ? 'ધર્મ' : 'Religion', 'text', { req: true }) +
            fSel('minority_status', isGu ? 'લઘુમતી' : 'Minority', [{ v: 'No', l: isGu ? 'ના' : 'No' }, { v: 'Yes', l: isGu ? 'હા' : 'Yes' }], false) +
            fSel('blood_group', isGu ? 'બ્લડ ગ્રુપ (ID માટે વૈકલ્પિક)' : 'Blood Group (Optional)', [{ v: '', l: '—' }].concat(calc.BLOOD_GROUPS.map(function (b) { return { v: b, l: b }; })), false) +
            fInp('height_cm', isGu ? 'ઊંચાઈ (સેમી)' : 'Height (cm)', 'number') +
            fInp('weight_kg', isGu ? 'વજન (કિગ્રા)' : 'Weight (kg)', 'number') +
          '</div>'
        ) +

        // Section 7: Bank & Ration
        secWrap(7, isGu ? '7. બેંક અને રેશન કાર્ડ વિગત (શિષ્યવૃત્તિ માટે)' : '7. Bank & Ration Card Details',
          '<div class="form-grid-3">' +
            fInp('bank_name', isGu ? 'બેંકનું નામ' : 'Bank Name', 'text') +
            fInp('bank_branch', isGu ? 'શાખા (Branch)' : 'Branch', 'text') +
            fInp('ifsc_code', 'IFSC Code (11 chars)', 'text', { maxlength: 11 }) +
            fInp('account_holder_name', isGu ? 'ખાતેદારનું નામ' : 'Account Holder Name', 'text') +
            fInp('account_no', isGu ? 'બેંક ખાતા નંબર' : 'Account No.', 'text') +
            fInp('ration_card_no', isGu ? 'રેશન કાર્ડ નંબર' : 'Ration Card No.', 'text') +
          '</div>'
        ) +

        // Section 8: Board Details
        secWrap(8, isGu ? '8. માધ્યમિક / ઉ.મા. બોર્ડ વિગત' : '8. Secondary / Board Details',
          '<div class="form-grid-2">' +
            fInp('board_seat_no', isGu ? 'બોર્ડ બેઠક નંબર' : 'Board Seat No.', 'text') +
            fInp('board_reg_no', isGu ? 'બોર્ડ રજીસ્ટ્રેશન નં.' : 'Board Registration No.', 'text') +
          '</div>'
        ) +

        // Bottom Save Action Bar
        '<div class="card"><div class="card-pad btn-row" style="justify-content:space-between;">' +
          '<button type="button" id="btn-gr-save-draft" class="btn btn-outline" style="border-color:#F59E0B;color:#92400E;background:#FFFBEB;">📝 ' + (isGu ? 'ડ્રાફ્ટ સાચવો (અધૂરી વિગત)' : 'Save Partial Draft') + '</button>' +
          '<div class="btn-row">' +
            (!formIsEdit ? '<button type="button" id="btn-gr-save-next" class="btn btn-primary">💾 ' + (isGu ? 'સાચવો + આગળનો' : 'Save + Next') + '</button>' : '') +
            '<button type="button" id="btn-gr-save-complete" class="btn btn-teal">✅ ' + (isGu ? 'પૂર્ણ સાચવો' : 'Save Complete') + '</button>' +
          '</div>' +
        '</div></div>' +
      '</div>'
    );
  }

  async function loadFormPhotoPreview() {
    const box = document.getElementById('gr-form-photo-preview');
    if (!box) return;
    if (formPendingPhotoUrl) {
      box.innerHTML = '<img src="' + formPendingPhotoUrl + '" style="width:100%;height:100%;object-fit:cover;" />';
      return;
    }
    if (formDraft && formDraft.photo_path) {
      const url = await global.SS_PHOTOS.getAssetDataUrl(formDraft.photo_path);
      if (url) box.innerHTML = '<img src="' + url + '" style="width:100%;height:100%;object-fit:cover;" />';
    }
  }

  /* ========================================================================
     SUB-TAB 2: DIVYANG (CWSN) STUDENT REGISTRY (#3 — LINKED TO GR)
     ======================================================================== */
  const DISABILITY_TYPES = [
    { v: 'Locomotor Disability',   gu: 'અસ્થિવિષયક દિવ્યાંગતા (Locomotor)' },
    { v: 'Visual Impairment',      gu: 'દ્રષ્ટિ ક્ષતિ / અલ્પ દ્રષ્ટિ (Visual)' },
    { v: 'Hearing Impairment',     gu: 'શ્રવણ ક્ષતિ (Hearing Impairment)' },
    { v: 'Speech & Language',      gu: 'વાણી અને ભાષા ક્ષતિ (Speech)' },
    { v: 'Intellectual Disability',gu: 'બૌદ્ધિક દિવ્યાંગતા (Intellectual)' },
    { v: 'Specific Learning',      gu: 'અધ્યયન અક્ષમતા (Learning Disability)' },
    { v: 'Autism Spectrum',        gu: 'ઓટિઝમ (Autism Spectrum)' },
    { v: 'Cerebral Palsy',         gu: 'સેરેબ્રલ પાલ્સી (Cerebral Palsy)' },
    { v: 'Multiple Disabilities',  gu: 'બહુવિધ દિવ્યાંગતા (Multiple)' },
    { v: 'Other (RPwD 2016)',      gu: 'અન્ય (RPwD Act 2016)' }
  ];

  function getDivyangJoinedRows(st, filterMode) {
    const stuMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    return (st.gr_divyang || []).map(function (d) {
      return { divyang: d, student: stuMap[d.student_id] || null };
    }).filter(function (x) {
      if (!x.student) return false;
      if (filterMode === 'active') return x.student.status === 'active';
      if (filterMode === 'left') return x.student.status !== 'active';
      return true;
    }).sort(function (a, b) {
      return (parseInt(a.student.gr_no, 10) || 0) - (parseInt(b.student.gr_no, 10) || 0);
    });
  }

  function renderDivyangView(st, isGu, esc) {
    const allJoined = getDivyangJoinedRows(st, 'all');
    const actCount = allJoined.filter(function (x) { return x.student.status === 'active'; }).length;
    const leftCount = allJoined.length - actCount;
    const writerCount = allJoined.filter(function (x) { return x.student.status === 'active' && x.divyang.reader_writer_needed; }).length;
    const schApproved = allJoined.filter(function (x) { return x.divyang.scholarship_status === 'APPROVED'; }).length;

    const rows = getDivyangJoinedRows(st, divyangFilter);

    const trHtml = rows.map(function (item) {
      const s = item.student;
      const d = item.divyang;
      const nm = isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
      const schCls = d.scholarship_status === 'APPROVED' ? 'badge-success' : d.scholarship_status === 'APPLIED' ? 'badge-teal' : d.scholarship_status === 'PENDING' ? 'badge-warn' : 'badge-muted';
      return '<tr>' +
        '<td><strong>GR ' + esc(s.gr_no) + '</strong><div class="field-hint">' + (isGu ? 'ધો. ' : 'Std ') + esc(s.standard + '-' + (s.division || 'A')) + '</div></td>' +
        '<td><strong>' + esc(nm) + '</strong><div class="field-hint">' + (s.status === 'active' ? (isGu ? '🟢 ચાલુ' : '🟢 Active') : (isGu ? '🔴 LC / ગયેલ' : '🔴 Left')) + (s.contact_no ? (' • 📞 ' + esc(s.contact_no)) : '') + '</div></td>' +
        '<td><strong>' + esc(d.disability_type) + '</strong><div class="field-hint">' + (isGu ? 'ટકાવારી: ' : 'Pct: ') + '<strong>' + (d.disability_pct || 0) + '%</strong>' + (d.udid_no ? (' • UDID: ' + esc(d.udid_no)) : '') + '</div></td>' +
        '<td>' +
          (d.assistive_aids ? ('<div style="font-size:12.5px;">🩼 ' + esc(d.assistive_aids) + '</div>') : '') +
          '<div class="btn-row" style="margin-top:3px;">' +
            (d.reader_writer_needed ? '<span class="badge badge-navy" style="font-size:10.5px;">✍️ ' + (isGu ? 'લહિયા / વધુ સમય' : 'Writer/Extra Time') + '</span>' : '') +
            (d.escort_allowance ? '<span class="badge badge-teal" style="font-size:10.5px;">🚌 ' + (isGu ? 'એસ્કોર્ટ ભથ્થું' : 'Escort') + '</span>' : '') +
          '</div>' +
        '</td>' +
        '<td class="text-center"><span class="badge ' + schCls + '">' + esc(d.scholarship_status) + '</span></td>' +
        '<td><div class="btn-row">' +
          '<button type="button" class="btn btn-outline btn-sm" data-div-edit="' + esc(d.id) + '">✏️</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-div-del="' + esc(d.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-lg">' +
        '<div class="grid-kpi">' +
          '<div class="kpi-card accent-navy"><div class="kpi-top"><span class="kpi-label">' + (isGu ? 'ચાલુ દિવ્યાંગ વિદ્યાર્થી' : 'Active CWSN') + '</span><span class="kpi-emoji-badge kpi-bg-navy">♿</span></div><div class="kpi-value fin-num">' + actCount + '</div><div class="kpi-sub">' + (isGu ? 'LC/ગયેલ: ' : 'Left: ') + leftCount + '</div></div>' +
          '<div class="kpi-card accent-teal"><div class="kpi-top"><span class="kpi-label">' + (isGu ? 'બોર્ડ/પરીક્ષા લહિયા સહાય' : 'Exam Writer / Extra Time') + '</span><span class="kpi-emoji-badge kpi-bg-teal">✍️</span></div><div class="kpi-value fin-num">' + writerCount + '</div><div class="kpi-sub">' + (isGu ? 'GSEB વિશેષ સહાય' : 'GSEB Exam Support') + '</div></div>' +
          '<div class="kpi-card accent-blue"><div class="kpi-top"><span class="kpi-label">' + (isGu ? 'શિષ્યવૃત્તિ મંજૂર' : 'Scholarship Approved') + '</span><span class="kpi-emoji-badge kpi-bg-blue">🎓</span></div><div class="kpi-value fin-num">' + schApproved + '</div><div class="kpi-sub">' + (isGu ? 'કુલ નોંધાયેલ: ' : 'Total: ') + allJoined.length + '</div></div>' +
          '<div class="kpi-card accent-amber"><div class="kpi-top"><span class="kpi-label">' + (isGu ? 'ઝડપી નિકાસ' : 'Quick Export') + '</span><span class="kpi-emoji-badge kpi-bg-amber">📄</span></div><div class="btn-row" style="margin-top:6px;"><button type="button" id="btn-div-pdf" class="btn btn-primary btn-sm">📄 PDF</button><button type="button" id="btn-div-xl" class="btn btn-teal btn-sm">📊 Excel</button></div></div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>♿</span><span>' + (isGu ? 'દિવ્યાંગ (CWSN) વિદ્યાર્થી રજીસ્ટર (GR સાથે જોડાયેલ)' : 'Divyang (CWSN) Student Registry (Linked to GR)') + '</span></h3>' +
            '<p class="card-subtitle">' + (isGu ? 'વિદ્યાર્થીનો GR રેકોર્ડ સીધો જોડાય છે — UDID, દિવ્યાંગતા %, સાધન સહાય, પરીક્ષા લહિયા અને શિષ્યવૃત્તિ ટ્રેક કરો.' : 'Linked directly to GR — track UDID, disability %, assistive aids, exam writer support & scholarships.') + '</p></div>' +
            '<button type="button" id="btn-div-add" class="btn btn-teal btn-sm">➕ ' + (isGu ? 'દિવ્યાંગ વિદ્યાર્થી ઉમેરો' : 'Add Divyang Record') + '</button>' +
          '</div>' +
          '<div class="card-pad stack-md">' +
            '<div class="btn-row">' +
              '<button type="button" class="filter-chip' + (divyangFilter === 'active' ? ' active' : '') + '" data-div-flt="active">' + (isGu ? 'ચાલુ (' + actCount + ')' : 'Active (' + actCount + ')') + '</button>' +
              '<button type="button" class="filter-chip' + (divyangFilter === 'left' ? ' active' : '') + '" data-div-flt="left">' + (isGu ? 'LC / ગયેલ (' + leftCount + ')' : 'Left / LC (' + leftCount + ')') + '</button>' +
              '<button type="button" class="filter-chip' + (divyangFilter === 'all' ? ' active' : '') + '" data-div-flt="all">' + (isGu ? 'બધા (' + allJoined.length + ')' : 'All (' + allJoined.length + ')') + '</button>' +
            '</div>' +
            (rows.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>GR / ' + (isGu ? 'ધો.' : 'Std') + '</th><th>' + (isGu ? 'વિદ્યાર્થીનું નામ' : 'Student') + '</th><th>' + (isGu ? 'દિવ્યાંગતા / UDID' : 'Disability / UDID') + '</th><th>' + (isGu ? 'સાધન & પરીક્ષા સહાય' : 'Aids & Support') + '</th><th class="text-center">' + (isGu ? 'શિષ્યવૃત્તિ' : 'Scholarship') + '</th><th>' + (isGu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + trHtml + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:28px;">♿</div><strong>' + (isGu ? 'આ વિભાગમાં કોઈ દિવ્યાંગ વિદ્યાર્થી નોંધાયેલ નથી' : 'No Divyang (CWSN) records in this view') + '</strong></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function openDivyangModal(editId, st, isGu, rootContainer) {
    const { esc } = global.SS_I18N;
    const existing = editId ? (st.gr_divyang || []).find(function (d) { return d.id === editId; }) : null;
    const usedIds = new Set((st.gr_divyang || []).filter(function (d) { return !existing || d.id !== existing.id; }).map(function (d) { return d.student_id; }));
    const availStudents = (st.students || []).filter(function (s) {
      return (existing && s.id === existing.student_id) || !usedIds.has(s.id);
    }).sort(function (a, b) { return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0); });

    if (!availStudents.length) {
      global.SS_UI.showToast(isGu ? 'પહેલા GR રજિસ્ટરમાં વિદ્યાર્થી ઉમેરો.' : 'Add students in GR Register first.', 'error');
      return;
    }

    const stuOpts = availStudents.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (existing && existing.student_id === s.id ? ' selected' : '') + '>' +
        esc('GR ' + s.gr_no + ' — ' + (isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + ' (Std ' + s.standard + ')') +
      '</option>';
    }).join('');

    const typeOpts = DISABILITY_TYPES.map(function (tp) {
      return '<option value="' + esc(tp.v) + '"' + (existing && existing.disability_type === tp.v ? ' selected' : '') + '>' + esc(isGu ? tp.gu : tp.v) + '</option>';
    }).join('');

    const body = '<form class="stack-md">' +
      '<div class="field-group"><label class="field-label">' + (isGu ? 'GR માંથી વિદ્યાર્થી પસંદ કરો*' : 'Select Student from GR*') + '</label>' +
        '<select id="fdiv-stu" class="select-control"' + (existing ? ' disabled' : '') + '>' + stuOpts + '</select></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'દિવ્યાંગતાનો પ્રકાર (RPwD Act)*' : 'Disability Type*') + '</label><select id="fdiv-type" class="select-control">' + typeOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'દિવ્યાંગતા ટકાવારી (%)' : 'Disability Percentage (%)') + '</label><input type="number" id="fdiv-pct" min="0" max="100" class="input-control text-center fin-num" value="' + (existing ? existing.disability_pct : 40) + '" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">UDID Card No.</label><input type="text" id="fdiv-udid" class="input-control" value="' + esc(existing ? existing.udid_no : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રમાણપત્ર નં.' : 'Certificate No.') + '</label><input type="text" id="fdiv-cert" class="input-control" value="' + esc(existing ? existing.cert_no : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'પ્રમાણપત્ર તારીખ' : 'Cert Date') + '</label><input type="date" id="fdiv-cdate" class="input-control" value="' + esc(existing && existing.cert_date ? String(existing.cert_date).slice(0, 10) : '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'સાધન સહાય (Assistive Aids)' : 'Assistive Aids / Appliances') + '</label><input type="text" id="fdiv-aids" class="input-control" value="' + esc(existing ? existing.assistive_aids : '') + '" placeholder="' + (isGu ? 'દા.ત., હિયરિંગ એઇડ, વ્હીલચેર, ચશ્મા' : 'e.g., Hearing Aid, Wheelchair') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'દિવ્યાંગ શિષ્યવૃત્તિ સ્થિતિ' : 'Scholarship Status') + '</label><select id="fdiv-sch" class="select-control">' +
          ['PENDING', 'APPLIED', 'APPROVED', 'NOT_APPLICABLE'].map(function (sv) {
            return '<option value="' + sv + '"' + (existing && existing.scholarship_status === sv ? ' selected' : '') + '>' + sv + '</option>';
          }).join('') +
        '</select></div>' +
      '</div>' +
      '<div class="btn-row">' +
        '<label class="check-pill"><input type="checkbox" id="fdiv-writer"' + (existing && existing.reader_writer_needed ? ' checked' : '') + ' /> ✍️ ' + (isGu ? 'પરીક્ષામાં લહિયા / વધારાનો સમય જરૂરી' : 'Needs Exam Writer / Extra Time') + '</label>' +
        '<label class="check-pill"><input type="checkbox" id="fdiv-escort"' + (existing && existing.escort_allowance ? ' checked' : '') + ' /> 🚌 ' + (isGu ? 'એસ્કોર્ટ ભથ્થું પાત્ર' : 'Eligible for Escort Allowance') + '</label>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (isGu ? 'શૈક્ષણિક સહાય / IEP નોંધ' : 'Classroom Support / IEP Notes') + '</label><textarea id="fdiv-iep" rows="2" class="textarea-control">' + esc(existing ? existing.iep_notes : '') + '</textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fdiv-save" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'સેવ કરો' : 'Save Record') + '</button>';
    global.SS_UI.openModal(existing ? (isGu ? '✏️ દિવ્યાંગ વિગત સુધારો' : '✏️ Edit Divyang Record') : (isGu ? '♿ નવો દિવ્યાંગ વિદ્યાર્થી ઉમેરો' : '♿ Add Divyang (CWSN) Student'), body, foot);

    document.getElementById('fdiv-save').addEventListener('click', function () {
      const sid = existing ? existing.student_id : document.getElementById('fdiv-stu').value;
      if (!sid) return;
      global.SS_STORE.upsertRow('gr_divyang', {
        id: existing ? existing.id : undefined,
        student_id: sid,
        disability_type: document.getElementById('fdiv-type').value,
        disability_pct: Math.max(0, Math.min(100, parseInt(document.getElementById('fdiv-pct').value, 10) || 0)),
        udid_no: (document.getElementById('fdiv-udid').value || '').trim(),
        cert_no: (document.getElementById('fdiv-cert').value || '').trim(),
        cert_date: document.getElementById('fdiv-cdate').value || null,
        assistive_aids: (document.getElementById('fdiv-aids').value || '').trim(),
        escort_allowance: document.getElementById('fdiv-escort').checked,
        reader_writer_needed: document.getElementById('fdiv-writer').checked,
        scholarship_status: document.getElementById('fdiv-sch').value,
        iep_notes: (document.getElementById('fdiv-iep').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(isGu ? 'દિવ્યાંગ વિદ્યાર્થી વિગત સેવ થઈ!' : 'Divyang record saved!', 'success');
      render(rootContainer);
    });
  }

  /* ========================================================================
     SUB-TAB 2: INWARD - OUTWARD REGISTER
     ======================================================================== */
  function renderInwardOutwardView(st, isGu, esc) {
    const calc = getCalc();
    const io = calc.computeInwardOutward(st.students || [], selectedYear);
    const maxV = Math.max.apply(null, [1].concat(io.monthlySeries.map(function (m) { return Math.max(m.inward, m.outward); })));

    return (
      '<div class="stack-lg">' +
        '<div class="card"><div class="card-pad btn-row" style="justify-content:space-between;">' +
          '<div class="btn-row">' +
            '<strong style="color:var(--navy-800);">' + (isGu ? 'આવક-જાવક વર્ષ:' : 'Academic Year:') + '</strong>' +
            '<select id="io-year-sel" class="select-control" style="width:auto;height:38px;">' +
              calc.ACADEMIC_YEARS.map(function (y) { return '<option value="' + y + '"' + (y === selectedYear ? ' selected' : '') + '>' + y + '</option>'; }).join('') +
            '</select>' +
          '</div>' +

        '</div></div>' +

        // Equation Cards
        '<div class="grid-kpi">' +
          '<div class="kpi-card accent-navy"><div class="kpi-label">' + (isGu ? '1લી જૂનના રોજ સંખ્યા' : '1st June Opening') + '</div><div class="kpi-value">' + io.openingStrength + '</div></div>' +
          '<div class="kpi-card accent-teal"><div class="kpi-label">' + (isGu ? 'કુલ આવક (+ પ્રવેશ)' : 'Total Inward (+)') + '</div><div class="kpi-value" style="color:var(--success-700);">+' + io.inwardCount + '</div></div>' +
          '<div class="kpi-card accent-amber"><div class="kpi-label">' + (isGu ? 'કુલ જાવક (- LC / કમી)' : 'Total Outward (-)') + '</div><div class="kpi-value" style="color:var(--danger-700);">-' + io.outwardCount + '</div></div>' +
          '<div class="kpi-card accent-blue"><div class="kpi-label">' + (isGu ? 'હાલની સંખ્યા (=)' : 'Current Strength (=)') + '</div><div class="kpi-value">' + io.currentStrength + '</div></div>' +
        '</div>' +

        // 12-Month Pure CSS Bar Chart
        '<div class="card">' +
          '<div class="card-head"><h3 class="card-title"><span>📊</span><span>' + (isGu ? 'જૂન થી મે માસિક આવક-જાવક ગ્રાફ' : 'June to May Monthly Admissions vs Departures') + '</span></h3></div>' +
          '<div class="card-pad" style="overflow-x:auto;">' +
            '<div class="io-chart-grid">' +
              io.monthlySeries.map(function (m) {
                const ih = m.inward > 0 ? Math.max(12, Math.round((m.inward / maxV) * 100)) : 3;
                const oh = m.outward > 0 ? Math.max(12, Math.round((m.outward / maxV) * 100)) : 3;
                return '<div class="io-bar-col">' +
                  '<div class="io-bar-pair">' +
                    '<div class="io-bar-in" style="height:' + ih + '%;opacity:' + (m.inward ? 1 : 0.16) + ';" title="' + m.en + ' Inward: ' + m.inward + '">' + (m.inward ? '<span>' + m.inward + '</span>' : '') + '</div>' +
                    '<div class="io-bar-out" style="height:' + oh + '%;opacity:' + (m.outward ? 1 : 0.16) + ';" title="' + m.en + ' Outward: ' + m.outward + '">' + (m.outward ? '<span>' + m.outward + '</span>' : '') + '</div>' +
                  '</div>' +
                  '<div class="io-bar-lbl">' + esc(isGu ? m.gu : m.en) + '</div>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +

        // Inward & Outward Side-by-Side Lists
        '<div class="grid-2">' +
          '<div class="card"><div class="card-head"><h3 class="card-title" style="color:var(--success-700);">➕ ' + (isGu ? 'આવક (પ્રવેશ) યાદી' : 'Inward Admissions') + ' (' + io.inwardStudents.length + ')</h3></div><div class="card-pad">' +
            (io.inwardStudents.length ? io.inwardStudents.map(function (s) {
              return '<div class="io-list-row"><div><strong>' + esc(isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">GR ' + esc(s.gr_no) + ' &bull; Std ' + esc(s.standard) + '</div></div><span class="badge badge-success">' + esc(calc.formatDisplayDate(s.admission_date)) + '</span></div>';
            }).join('') : '<div style="font-size:12.5px;color:var(--text-muted);text-align:center;padding:12px;">' + (isGu ? 'કોઈ નવો પ્રવેશ નથી.' : 'No inward admissions.') + '</div>') +
          '</div></div>' +

          '<div class="card"><div class="card-head"><h3 class="card-title" style="color:var(--danger-700);">➖ ' + (isGu ? 'જાવક (LC / કમી) યાદી' : 'Outward Departures') + ' (' + io.outwardStudents.length + ')</h3></div><div class="card-pad">' +
            (io.outwardStudents.length ? io.outwardStudents.map(function (s) {
              return '<div class="io-list-row"><div><strong>' + esc(isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu)) + '</strong><div style="font-size:11.5px;color:var(--text-muted);">GR ' + esc(s.gr_no) + ' &bull; LC ' + esc(s.lc_no || '—') + '</div></div><span class="badge badge-danger">' + esc(calc.formatDisplayDate(s.leaving_date)) + '</span></div>';
            }).join('') : '<div style="font-size:12.5px;color:var(--text-muted);text-align:center;padding:12px;">' + (isGu ? 'કોઈ LC / જાવક નથી.' : 'No outward departures.') + '</div>') +
          '</div></div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ========================================================================
     SUB-TAB 3: GR TARIJ & ANALYTICS (31 JULY / TODAY + MANUAL OVERRIDES)
     ======================================================================== */
  function renderTarijView(st, isGu, esc) {
    const calc = getCalc();
    const savedOv = (st.tarij_overrides || []).find(function (o) { return o.academic_year === selectedYear; });
    const effectiveOv = {
      cutoff_mode: tarijCutoff,
      row_overrides: Object.assign({}, (savedOv && savedOv.row_overrides) || {}, tarijDraftOverrides)
    };
    const tj = calc.computeTarij(st.students || [], selectedYear, effectiveOv, tarijCutoff);
    const g = tj.grTarij.byGender;

    const admRows = [
      { k: 'opening',           no: '1', gu: 'ગત વર્ષની વાર્ષિક નિરીક્ષણ સંખ્યા (1લી જૂન)', en: 'Opening Strength (1st June)' },
      { k: 'parentApplication', no: '2', gu: 'વર્ષ દરમિયાન વાલી સર્ટી/અરજીથી દાખલ',          en: 'Admitted via Parental Application' },
      { k: 'otherSchoolLc',     no: '3', gu: 'અન્ય શાળાના LC થી દાખલ સંખ્યા',                 en: 'Admitted via Other School LC' },
      { k: 'rteAgeLimit',       no: '4', gu: 'RTE / વય મર્યાદાથી સીધા દાખલ',                  en: 'RTE / Age-Limit Direct Admission' }
    ];
    const redRows = [
      { k: 'lcIssued',          no: '1', gu: 'LC (શાળા છોડ્યાનું પ્રમાણપત્ર) થી કમી',          en: 'Reduced via Leaving Certificate (LC)' },
      { k: 'continuousAbsence', no: '2', gu: 'સતત ગેરહાજરીથી નામ કમી',                         en: 'Continuous Absence Removal' },
      { k: 'deathAccidental',   no: '3', gu: 'અવસાન / આકસ્મિક કારણથી કમી',                    en: 'Death / Accidental Cause' },
      { k: 'dropout',           no: '4', gu: 'અભ્યાસ છોડી જનાર (Dropout)',                     en: 'Other / Dropout' }
    ];

    const ovInp = function (rk, gender) {
      return '<input type="number" min="0" class="input-control text-center tj-ov-inp" data-rk="' + rk + '" data-g="' + gender + '" style="width:68px;height:34px;font-size:13px;margin:0 auto;" value="' + g[rk][gender] + '" />';
    };

    let contentHtml = '';
    if (tarijView === 'gr_tarij') {
      contentHtml =
        '<div class="card">' +
          '<div class="card-head">' +
            '<div class="btn-row">' +
              '<select id="tj-year-sel" class="select-control" style="width:auto;height:36px;">' + calc.ACADEMIC_YEARS.map(function (y) { return '<option value="' + y + '"' + (y === selectedYear ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select>' +
              '<button type="button" class="filter-chip ' + (tarijCutoff === 'july31' ? 'active' : '') + '" data-tj-cutoff="july31">' + (isGu ? '31 જુલાઈ કટઓફ' : '31 July Cutoff') + '</button>' +
              '<button type="button" class="filter-chip ' + (tarijCutoff === 'today' ? 'active' : '') + '" data-tj-cutoff="today">' + (isGu ? 'આજ સુધી' : 'Up to Today') + '</button>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" id="btn-tj-save" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'તારીજ સેવ કરો' : 'Save Tarij') + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad"><div class="table-wrap"><table class="data-table"><thead><tr>' +
            '<th class="text-center" style="width:52px;">' + (isGu ? 'ક્રમ' : 'Sr') + '</th>' +
            '<th>' + (isGu ? 'વિગત' : 'Particulars') + '</th>' +
            '<th class="text-center">' + (isGu ? 'કુમાર' : 'Boys') + '</th>' +
            '<th class="text-center">' + (isGu ? 'કન્યા' : 'Girls') + '</th>' +
            '<th class="text-center">' + (isGu ? 'કુલ' : 'Total') + '</th>' +
          '</tr></thead><tbody>' +
            '<tr style="background:#EEF4FA;"><td colspan="5"><strong style="color:var(--navy-800);">' + (isGu ? '1. દાખલ (પ્રવેશ) ની વિગત' : '1. Admissions (Additions)') + '</strong></td></tr>' +
            admRows.map(function (r) {
              return '<tr><td class="text-center">' + r.no + '</td><td>' + esc(isGu ? r.gu : r.en) + '</td><td class="text-center">' + ovInp(r.k, 'boys') + '</td><td class="text-center">' + ovInp(r.k, 'girls') + '</td><td class="text-center"><strong>' + g[r.k].total + '</strong></td></tr>';
            }).join('') +
            '<tr style="background:#F1F5F9;font-weight:700;"><td class="text-center">A</td><td>' + (isGu ? 'કુલ જમા સંખ્યા (1+2+3+4)' : 'Gross Total (A)') + '</td><td class="text-center">' + g.grossTotal.boys + '</td><td class="text-center">' + g.grossTotal.girls + '</td><td class="text-center">' + g.grossTotal.total + '</td></tr>' +
            '<tr style="background:#FFF1F2;"><td colspan="5"><strong style="color:var(--danger-700);">' + (isGu ? '2. કમી (બાદબાકી) ની વિગત' : '2. Reductions (Subtractions)') + '</strong></td></tr>' +
            redRows.map(function (r) {
              return '<tr><td class="text-center">' + r.no + '</td><td>' + esc(isGu ? r.gu : r.en) + '</td><td class="text-center">' + ovInp(r.k, 'boys') + '</td><td class="text-center">' + ovInp(r.k, 'girls') + '</td><td class="text-center"><strong>' + g[r.k].total + '</strong></td></tr>';
            }).join('') +
            '<tr style="background:#F1F5F9;font-weight:700;"><td class="text-center">B</td><td>' + (isGu ? 'કુલ કમી સંખ્યા (1+2+3+4)' : 'Total Reductions (B)') + '</td><td class="text-center">' + g.totalReductions.boys + '</td><td class="text-center">' + g.totalReductions.girls + '</td><td class="text-center">' + g.totalReductions.total + '</td></tr>' +
            '<tr style="background:#ECFDF5;font-weight:700;color:var(--success-700);"><td class="text-center">=</td><td>' + (isGu ? 'ચોખ્ખી નિરીક્ષણ સંખ્યા (A - B)' : 'Net Inspection Strength (A - B)') + '</td><td class="text-center">' + g.netInspectionStrength.boys + '</td><td class="text-center">' + g.netInspectionStrength.girls + '</td><td class="text-center">' + g.netInspectionStrength.total + '</td></tr>' +
          '</tbody></table></div></div>' +
        '</div>';
    } else if (tarijView === 'class_stream') {
      contentHtml =
        '<div class="card"><div class="card-head"><h3 class="card-title">🏫 ' + (isGu ? 'ધોરણ અને પ્રવાહ મુજબ સંખ્યા' : 'Class & Stream Breakdown') + '</h3>' +
          '</div><div class="card-pad"><div class="table-wrap"><table class="data-table"><thead><tr><th>' + (isGu ? 'ધોરણ / પ્રવાહ' : 'Class / Stream') + '</th><th class="text-center">' + (isGu ? 'કુમાર' : 'Boys') + '</th><th class="text-center">' + (isGu ? 'કન્યા' : 'Girls') + '</th><th class="text-center">' + (isGu ? 'કુલ' : 'Total') + '</th></tr></thead><tbody>' +
          tj.classStreamRows.map(function (r) {
            return '<tr><td><strong>' + esc(isGu ? r.gu : r.en) + '</strong></td><td class="text-center">' + r.boys + '</td><td class="text-center">' + r.girls + '</td><td class="text-center"><strong>' + r.total + '</strong></td></tr>';
          }).join('') +
          '<tr style="background:#EEF4FA;font-weight:700;"><td>' + (isGu ? 'કુલ સરવાળો' : 'Grand Total') + '</td><td class="text-center">' + tj.activeBoys + '</td><td class="text-center">' + tj.activeGirls + '</td><td class="text-center">' + tj.activeTotal + '</td></tr>' +
        '</tbody></table></div></div></div>';
    } else {
      contentHtml =
        '<div class="card"><div class="card-head"><h3 class="card-title">📊 ' + (isGu ? 'જાતિવાર સંખ્યા મેટ્રિક્સ' : 'Category-Wise Matrix') + '</h3>' +
          '</div><div class="card-pad"><div class="table-wrap"><table class="data-table"><thead><tr><th>' + (isGu ? 'ધોરણ' : 'Std') + '</th><th class="text-center">SC B</th><th class="text-center">SC G</th><th class="text-center">ST B</th><th class="text-center">ST G</th><th class="text-center">OBC B</th><th class="text-center">OBC G</th><th class="text-center">GEN B</th><th class="text-center">GEN G</th><th class="text-center">' + (isGu ? 'કુલ' : 'Total') + '</th></tr></thead><tbody>' +
          tj.categoryMatrix.map(function (r) {
            return '<tr><td><strong>' + (isGu ? 'ધો. ' : 'Std ') + r.standard + '</strong></td><td class="text-center">' + r.scB + '</td><td class="text-center">' + r.scG + '</td><td class="text-center">' + r.stB + '</td><td class="text-center">' + r.stG + '</td><td class="text-center">' + r.obcB + '</td><td class="text-center">' + r.obcG + '</td><td class="text-center">' + r.genB + '</td><td class="text-center">' + r.genG + '</td><td class="text-center"><strong>' + r.total + '</strong></td></tr>';
          }).join('') +
        '</tbody></table></div></div></div>';
    }

    return (
      '<div class="stack-md">' +
        '<div class="btn-row">' +
          '<button type="button" class="filter-chip ' + (tarijView === 'gr_tarij' ? 'active' : '') + '" data-tj-view="gr_tarij">📋 ' + (isGu ? 'GR તારીજ' : 'GR Tarij') + '</button>' +
          '<button type="button" class="filter-chip ' + (tarijView === 'class_stream' ? 'active' : '') + '" data-tj-view="class_stream">🏫 ' + (isGu ? 'ધોરણવાર' : 'Class-wise') + '</button>' +
          '<button type="button" class="filter-chip ' + (tarijView === 'category' ? 'active' : '') + '" data-tj-view="category">📊 ' + (isGu ? 'જાતિવાર' : 'Category-wise') + '</button>' +
        '</div>' +
        contentHtml +
      '</div>'
    );
  }

  /* ========================================================================
     MODALS: ISSUE LC, REVERT LC, ROLL ASSIGNER, YEAR-END PROMOTION
     ======================================================================== */
  function openIssueLcModal(stu, st, isGu, rootContainer) {
    const { esc } = global.SS_I18N;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const nextNum = (st.students || []).filter(function (s) { return s.status === 'lc_issued'; }).length + 1;
    const defLcNo = stu.lc_no || ('LC/' + ay + '/' + String(nextNum).padStart(3, '0'));
    const today = new Date().toISOString().slice(0, 10);

    const body =
      '<div class="stack-md">' +
        '<div class="sub-box"><strong>' + esc(stu.full_name_gu || stu.full_name_en) + '</strong><div style="font-size:12px;color:var(--text-muted);">GR ' + esc(stu.gr_no) + ' &bull; Std ' + esc(stu.standard + (stu.division ? '-' + stu.division : '')) + '</div></div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">LC Number *</label><input type="text" id="m-lc-no" class="input-control" value="' + esc(defLcNo) + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'શાળા છોડ્યાની તારીખ *' : 'Leaving Date *') + '</label><input type="date" id="m-lc-date" class="input-control" value="' + esc(stu.leaving_date || today) + '" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'કમી પ્રકાર (તારીજ માટે)' : 'Reduction Category (for Tarij)') + '</label>' +
          '<select id="m-lc-cat" class="select-control">' +
            '<option value="lc_issued">' + (isGu ? 'LC (શાળા છોડ્યાનું પ્રમાણપત્ર)' : 'LC Issued') + '</option>' +
            '<option value="continuous_absence">' + (isGu ? 'સતત ગેરહાજરીથી કમી' : 'Continuous Absence') + '</option>' +
            '<option value="death_accidental">' + (isGu ? 'અવસાન / આકસ્મિક કારણ' : 'Death / Accidental') + '</option>' +
            '<option value="dropout">' + (isGu ? 'અન્ય / ડ્રોપઆઉટ' : 'Other / Dropout') + '</option>' +
          '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'શાળા છોડવાનું કારણ' : 'Reason for Leaving') + '</label>' +
          '<textarea id="m-lc-reason" rows="2" class="textarea-control">' + esc(stu.leaving_reason || (isGu ? 'વધુ અભ્યાસ માટે / વાલીની અરજી મુજબ' : 'For further studies / As per parent application')) + '</textarea></div>' +
      '</div>';

    const footer =
      '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="btn-confirm-lc" class="btn btn-danger-soft btn-sm">📤 ' + (isGu ? 'LC નોંધો અને PDF ડાઉનલોડ' : 'Issue LC & Download PDF') + '</button>';

    global.SS_UI.openModal(isGu ? 'શાળા છોડ્યાનું પ્રમાણપત્ર (LC) આપો' : 'Issue Leaving Certificate (LC)', body, footer);

    document.getElementById('btn-confirm-lc').addEventListener('click', async function () {
      const lcNo = document.getElementById('m-lc-no').value.trim();
      const lvDate = document.getElementById('m-lc-date').value;
      if (!lcNo || !lvDate) {
        global.SS_UI.showToast(isGu ? 'LC નંબર અને તારીખ દાખલ કરો.' : 'Enter LC Number and Leaving Date.', 'error');
        return;
      }
      const updated = getCalc().sanitizeStudentForDb(Object.assign({}, stu, {
        status: 'lc_issued',
        lc_no: lcNo,
        leaving_date: lvDate,
        leaving_category: document.getElementById('m-lc-cat').value,
        leaving_reason: document.getElementById('m-lc-reason').value.trim()
      }), st.classes || []);
      global.SS_STORE.upsertRow('students', updated);
      global.SS_UI.closeModal();
      global.SS_UI.showToast(isGu ? 'LC નોંધાઈ ગયું અને તારીજ અપડેટ થઈ!' : 'LC issued & Tarij updated!', 'success');
      render(rootContainer);
      await downloadLcPdf(updated, global.SS_STORE.getState());
    });
  }

  /* ---------- DIRECT PDF HELPERS ---------- */
  async function downloadLcPdf(stu, st) {
    const logo = st.school && st.school.logo_path ? await global.SS_PHOTOS.getAssetDataUrl(st.school.logo_path) : '';
    const sign = st.school && st.school.principal_sign_path ? await global.SS_PHOTOS.getAssetDataUrl(st.school.principal_sign_path) : '';
    const html = global.SS_PDF_GR.buildBilingualLcPage(stu, st.school || {}, logo, sign);
    await global.SS_PDF.renderPagesToPdf([{ html: html, label: 'LC GR ' + stu.gr_no }], 'LC_GR_' + global.SS_PDF.cleanFilename(stu.gr_no) + '.pdf', { orientation: 'portrait' });
  }


  /* ---------- BIND MAIN REGISTER / IO / TARIJ EVENTS ---------- */
  function bindMainEvents(container, st, isGu) {
    const calc = getCalc();
    const lang = isGu ? 'gu' : 'en';

    container.querySelectorAll('[data-gr-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        activeSubTab = b.getAttribute('data-gr-tab');
        render(container);
      });
    });

    ['btn-gr-new-student-top', 'btn-gr-add-empty'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', function () { openAdmissionForm(null, st); render(container); });
    });

    // Register Search & Filters
    const srch = document.getElementById('gr-search-inp');
    if (srch) {
      srch.addEventListener('input', function () { searchQuery = srch.value; render(container); });
    }
    container.querySelectorAll('[data-gr-status]').forEach(function (b) {
      b.addEventListener('click', function () { statusFilter = b.getAttribute('data-gr-status'); render(container); });
    });
    const fltStd = document.getElementById('gr-flt-std');
    const fltDiv = document.getElementById('gr-flt-div');
    const fltStr = document.getElementById('gr-flt-stream');
    const fltSch = document.getElementById('gr-flt-sch');
    if (fltStd) fltStd.addEventListener('change', function () { stdFilter = fltStd.value; render(container); });
    if (fltDiv) fltDiv.addEventListener('change', function () { divFilter = fltDiv.value; render(container); });
    if (fltStr) fltStr.addEventListener('change', function () { streamFilter = fltStr.value; render(container); });
    if (fltSch) fltSch.addEventListener('change', function () { schFilter = fltSch.value; render(container); });


    // Auto Roll Assigner Modal
    const rollBtn = document.getElementById('btn-gr-roll-util');
    if (rollBtn) {
      rollBtn.addEventListener('click', function () {
        const body =
          '<div class="stack-md">' +
            '<div class="form-grid-2">' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણ' : 'Standard') + '</label><select id="rl-std" class="select-control">' + calc.STANDARDS.map(function (s) { return '<option value="' + s + '">' + s + '</option>'; }).join('') + '</select></div>' +
              '<div class="field-group"><label class="field-label">' + (isGu ? 'વર્ગ' : 'Division') + '</label><input type="text" id="rl-div" class="input-control" value="A" /></div>' +
            '</div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'ક્રમ પદ્ધતિ' : 'Sorting Order') + '</label>' +
              '<select id="rl-mode" class="select-control">' +
                '<option value="alphabetical">' + (isGu ? 'મૂળાક્ષર મુજબ (A–Z)' : 'Alphabetical (A–Z)') + '</option>' +
                '<option value="boys_first">' + (isGu ? 'પહેલા કુમાર, પછી કન્યા' : 'Boys First, then Girls') + '</option>' +
                '<option value="girls_first">' + (isGu ? 'પહેલા કન્યા, પછી કુમાર' : 'Girls First, then Boys') + '</option>' +
              '</select></div>' +
          '</div>';
        const footer = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button><button type="button" id="btn-run-roll" class="btn btn-teal btn-sm">🔢 ' + (isGu ? 'રોલ નંબર ગોઠવો' : 'Assign Roll Numbers') + '</button>';
        global.SS_UI.openModal(isGu ? 'ઓટો રોલ નંબર ગોઠવણી' : 'Auto Roll-Number Assigner', body, footer);
        document.getElementById('btn-run-roll').addEventListener('click', function () {
          const updated = calc.computeRollAssignments(st.students || [], document.getElementById('rl-std').value, document.getElementById('rl-div').value.trim() || 'all', 'all', document.getElementById('rl-mode').value);
          updated.forEach(function (u) { global.SS_STORE.upsertRow('students', u); });
          global.SS_UI.closeModal();
          global.SS_UI.showToast(isGu ? updated.length + ' વિદ્યાર્થીઓના રોલ નંબર ગોઠવાયા!' : 'Assigned roll numbers for ' + updated.length + ' student(s)!', 'success');
          render(container);
        });
      });
    }

    // Year-End Class Promotion Modal
    const promoBtn = document.getElementById('btn-gr-promo-util');
    if (promoBtn) {
      promoBtn.addEventListener('click', function () {
        const curAy = (st.school && st.school.academic_year) || '2026-27';
        const preview = calc.computePromotionChanges(st.students || [], st.classes || [], curAy);
        const body =
          '<div class="stack-md">' +
            '<p style="margin:0;font-size:13px;">' + (isGu ? 'ચાલુ ધો. 9 → 10 અને ધો. 11 → 12 માં મૂળ GR નંબર જાળવીને બઢતી અપાશે. ધો. 10 અને 12 પાસ આઉટ થશે.' : 'Promotes active Std 9 → 10 and Std 11 → 12 keeping GR Numbers intact. Std 10 & 12 are marked Passed Out.') + '</p>' +
            '<div class="sub-box"><strong>Std 9→10:</strong> ' + preview.s9 + ' &bull; <strong>Std 11→12:</strong> ' + preview.s11 + ' &bull; <strong>Passed Out (10 & 12):</strong> ' + preview.passOut + '</div>' +
            '<div class="field-group"><label class="field-label">' + (isGu ? 'નવું શૈક્ષણિક વર્ષ' : 'Target Academic Year') + '</label><select id="pr-ay" class="select-control">' + calc.ACADEMIC_YEARS.map(function (y) { return '<option value="' + y + '">' + y + '</option>'; }).join('') + '</select></div>' +
          '</div>';
        const footer = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button><button type="button" id="btn-run-promo" class="btn btn-primary btn-sm">🎓 ' + (isGu ? 'વર્ગ બઢતી કરો' : 'Run Promotion') + '</button>';
        global.SS_UI.openModal(isGu ? 'વર્ષાંતે વર્ગ બઢતી' : 'Year-End Class Promotion', body, footer);
        document.getElementById('btn-run-promo').addEventListener('click', function () {
          const nextAy = document.getElementById('pr-ay').value;
          const res = calc.computePromotionChanges(st.students || [], st.classes || [], nextAy);
          res.changed.forEach(function (u) { global.SS_STORE.upsertRow('students', u); });
          global.SS_STORE.updateSchool({ academic_year: nextAy });
          selectedYear = nextAy;
          global.SS_UI.closeModal();
          global.SS_UI.showToast(isGu ? 'વર્ગ બઢતી પૂર્ણ થઈ!' : 'Year-end promotion completed!', 'success');
          render(container);
        });
      });
    }

    // Per-Student Card Actions
    container.querySelectorAll('[data-copy-val]').forEach(function (b) {
      b.addEventListener('click', async function () {
        const val = b.getAttribute('data-copy-val');
        const lbl = b.getAttribute('data-copy-lbl');
        if (val === '__LOCKED__') {
          global.SS_UI.requestPinUnlock(function () { render(container); });
          return;
        }
        try { await navigator.clipboard.writeText(val); global.SS_UI.showToast(lbl + ': ' + (isGu ? 'કોપી થયું!' : 'Copied!'), 'info'); } catch (e) { /* ignore */ }
      });
    });

    const findStu = function (id) { return (global.SS_STORE.getState().students || []).find(function (s) { return s.id === id; }); };

    container.querySelectorAll('[data-gr-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        const s = findStu(b.getAttribute('data-gr-edit'));
        if (s) { openAdmissionForm(s, st); render(container); }
      });
    });

    container.querySelectorAll('[data-gr-open-reports]').forEach(function (b) {
      b.addEventListener('click', function () {
        const sid = b.getAttribute('data-gr-open-reports');
        if (global.SS_MOD_REPORTS && global.SS_MOD_REPORTS.openForStudent) {
          global.SS_MOD_REPORTS.openForStudent(sid);
        } else {
          global.SS_UI.navigateTo('reports', true);
        }
      });
    });

    container.querySelectorAll('[data-gr-issue-lc]').forEach(function (b) {
      b.addEventListener('click', function () {
        const s = findStu(b.getAttribute('data-gr-issue-lc'));
        if (!s) return;
        const proceed = function () { openIssueLcModal(s, global.SS_STORE.getState(), isGu, container); };
        if (global.SS_AUTH.isPinLockedFor('lc')) global.SS_UI.requestPinUnlock(proceed);
        else proceed();
      });
    });

    container.querySelectorAll('[data-gr-revert-lc]').forEach(function (b) {
      b.addEventListener('click', function () {
        const s = findStu(b.getAttribute('data-gr-revert-lc'));
        if (!s) return;
        const proceed = function () {
          global.SS_UI.openConfirm(
            isGu ? 'LC રદ કરીને પરત ચાલુ કરવું છે?' : 'Revert LC to Active?',
            isGu ? 'LC નં. ' + (s.lc_no || '—') + ' રદ થશે અને વિદ્યાર્થી ફરી ચાલુ યાદીમાં આવી જશે.' : 'Cancel LC ' + (s.lc_no || '—') + ' and restore student to Active list?',
            function () {
              const reverted = calc.sanitizeStudentForDb(Object.assign({}, s, {
                status: 'active', lc_no: '', leaving_date: null, leaving_reason: '', leaving_category: ''
              }), st.classes || []);
              global.SS_STORE.upsertRow('students', reverted);
              global.SS_UI.showToast(isGu ? 'વિદ્યાર્થી ફરી ચાલુ યાદીમાં પરત આવી ગયા!' : 'Student restored to Active!', 'success');
              render(container);
            }
          );
        };
        if (global.SS_AUTH.isPinLockedFor('lc')) global.SS_UI.requestPinUnlock(proceed);
        else proceed();
      });
    });

    container.querySelectorAll('[data-gr-delete]').forEach(function (b) {
      b.addEventListener('click', function () {
        const s = findStu(b.getAttribute('data-gr-delete'));
        if (!s) return;
        global.SS_UI.openConfirm(
          isGu ? 'વિદ્યાર્થી રેકોર્ડ ડિલીટ કરવો છે?' : 'Delete Student Record?',
          (isGu ? 'GR ' + s.gr_no + ' (' + (s.full_name_gu || s.full_name_en) + ') કાયમ માટે ડિલીટ થશે.' : 'Permanently delete GR ' + s.gr_no + '?'),
          async function () {
            if (s.photo_path) await global.SS_PHOTOS.deleteAsset(s.photo_path);
            global.SS_STORE.deleteRow('students', s.id);
            global.SS_UI.showToast(isGu ? 'વિદ્યાર્થી રેકોર્ડ ડિલીટ થયો.' : 'Student deleted.', 'info');
            render(container);
          }
        );
      });
    });

    // Divyang (CWSN) Events
    const btnDivAdd = document.getElementById('btn-div-add');
    if (btnDivAdd) btnDivAdd.addEventListener('click', function () { openDivyangModal(null, st, isGu, container); });
    container.querySelectorAll('[data-div-flt]').forEach(function (b) {
      b.addEventListener('click', function () { divyangFilter = b.getAttribute('data-div-flt'); render(container); });
    });
    container.querySelectorAll('[data-div-edit]').forEach(function (b) {
      b.addEventListener('click', function () { openDivyangModal(b.getAttribute('data-div-edit'), st, isGu, container); });
    });
    container.querySelectorAll('[data-div-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        const did = b.getAttribute('data-div-del');
        global.SS_UI.openConfirm(isGu ? 'દિવ્યાંગ નોંધ દૂર કરવી છે?' : 'Remove Divyang Record?', isGu ? 'માત્ર દિવ્યાંગ રજીસ્ટરમાંથી દૂર થશે (વિદ્યાર્થીનો GR રેકોર્ડ સુરક્ષિત રહેશે).' : 'Removes from Divyang registry only (GR student record remains safe).', function () {
          global.SS_STORE.deleteRow('gr_divyang', did);
          global.SS_UI.showToast(isGu ? 'દિવ્યાંગ નોંધ દૂર થઈ.' : 'Removed.', 'info');
          render(container);
        });
      });
    });
    const btnDivPdf = document.getElementById('btn-div-pdf');
    if (btnDivPdf) btnDivPdf.addEventListener('click', function () {
      const rows = getDivyangJoinedRows(st, divyangFilter);
      const lbl = divyangFilter === 'active' ? (isGu ? 'ચાલુ' : 'Active') : divyangFilter === 'left' ? (isGu ? 'LC/ગયેલ' : 'Left') : (isGu ? 'બધા' : 'All');
      if (global.SS_V2_PDF) global.SS_V2_PDF.exportDivyangRegisterPdf(rows, lbl, st.school, lang);
    });
    const btnDivXl = document.getElementById('btn-div-xl');
    if (btnDivXl) btnDivXl.addEventListener('click', function () {
      if (global.SS_EXCEL && global.SS_EXCEL.exportDivyangWorkbook) global.SS_EXCEL.exportDivyangWorkbook(st, lang);
    });

    // Inward-Outward Events
    const ioYr = document.getElementById('io-year-sel');
    if (ioYr) ioYr.addEventListener('change', function () { selectedYear = ioYr.value; render(container); });



    // Tarij Events
    container.querySelectorAll('[data-tj-view]').forEach(function (b) {
      b.addEventListener('click', function () { tarijView = b.getAttribute('data-tj-view'); render(container); });
    });
    const tjYr = document.getElementById('tj-year-sel');
    if (tjYr) tjYr.addEventListener('change', function () { selectedYear = tjYr.value; tarijDraftOverrides = {}; render(container); });

    container.querySelectorAll('[data-tj-cutoff]').forEach(function (b) {
      b.addEventListener('click', function () { tarijCutoff = b.getAttribute('data-tj-cutoff'); render(container); });
    });

    container.querySelectorAll('.tj-ov-inp').forEach(function (inp) {
      inp.addEventListener('change', function () {
        const rk = inp.getAttribute('data-rk'), gKey = inp.getAttribute('data-g');
        if (!tarijDraftOverrides[rk]) tarijDraftOverrides[rk] = {};
        tarijDraftOverrides[rk][gKey] = Math.max(0, parseInt(inp.value, 10) || 0);
        render(container);
      });
    });

    const saveTjBtn = document.getElementById('btn-tj-save');
    if (saveTjBtn) {
      saveTjBtn.addEventListener('click', function () {
        const existing = (st.tarij_overrides || []).find(function (o) { return o.academic_year === selectedYear; });
        const merged = Object.assign({}, (existing && existing.row_overrides) || {}, tarijDraftOverrides);
        global.SS_STORE.upsertRow('tarij_overrides', {
          id: existing ? existing.id : undefined,
          academic_year: selectedYear,
          cutoff_mode: tarijCutoff,
          row_overrides: merged,
          remarks: (existing && existing.remarks) || ''
        });
        tarijDraftOverrides = {};
        global.SS_UI.showToast(isGu ? 'GR તારીજ સફળતાપૂર્વક સેવ થઈ!' : 'GR Tarij saved!', 'success');
        render(container);
      });
    }


  }

  /* ---------- BIND 8-SECTION ADMISSION FORM EVENTS ---------- */
  function bindFormEvents(container, st, isGu) {
    const calc = getCalc();

    document.getElementById('btn-gr-form-back').addEventListener('click', function () {
      activeSubTab = 'register';
      render(container);
    });

    // Live sync form fields into formDraft
    container.querySelectorAll('.gr-f-inp').forEach(function (el) {
      const evType = el.tagName === 'SELECT' || el.type === 'date' ? 'change' : 'input';
      el.addEventListener(evType, function () {
        const key = el.getAttribute('data-fkey');
        let val = el.value;
        if (key === 'full_name_en' || key === 'division' || key === 'ifsc_code' || key === 'board_seat_no' || key === 'board_reg_no') {
          val = val.toUpperCase();
          el.value = val;
        } else if (key === 'aadhaar_no' || key === 'apaar_id' || key === 'pen_id' || key === 'contact_no' || key === 'mother_mobile' || key === 'pincode') {
          val = val.replace(/\D/g, '');
          el.value = val;
        }
        formDraft[key] = val;
        if (key === 'standard') {
          if (val === '9' || val === '10') formDraft.stream = '';
          if (!formIsEdit) formDraft.admitted_std = val;
          render(container);
        } else if (key === 'dob' || key === 'gr_no') {
          // Re-render on date/GR change so Age, DOB in words & Duplicate warnings refresh live
          if (evType === 'change') render(container);
        }
      });
    });

    container.querySelectorAll('[data-toggle-sec]').forEach(function (b) {
      b.addEventListener('click', function () {
        const id = Number(b.getAttribute('data-toggle-sec'));
        formOpenSecs[id] = !formOpenSecs[id];
        render(container);
      });
    });

    container.querySelectorAll('[data-jump-sec]').forEach(function (b) {
      b.addEventListener('click', function () {
        const id = Number(b.getAttribute('data-jump-sec'));
        formOpenSecs[id] = true;
        render(container);
        setTimeout(function () {
          const target = document.getElementById('gr-sec-' + id);
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 40);
      });
    });

    container.querySelectorAll('[data-use-gr]').forEach(function (b) {
      b.addEventListener('click', function () {
        formDraft.gr_no = b.getAttribute('data-use-gr');
        render(container);
      });
    });

    // Passport Photo Upload + 300x300 Cropper
    const upBtn = document.getElementById('btn-gr-upload-photo');
    const upInp = document.getElementById('inp-gr-photo-file');
    const remBtn = document.getElementById('btn-gr-remove-photo');
    if (upBtn && upInp) {
      upBtn.addEventListener('click', function () { upInp.click(); });
      upInp.addEventListener('change', function (e) {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = function (ev) {
          global.SS_PHOTOS.openPhotoCropper(ev.target.result, function (croppedUrl) {
            formPendingPhotoUrl = croppedUrl;
            loadFormPhotoPreview();
            global.SS_UI.showToast(isGu ? 'ફોટો ક્રોપ થયો! ફોર્મ સેવ કરવાથી ક્લાઉડમાં સેવ થશે.' : 'Photo cropped! Save form to store.', 'info');
          });
        };
        reader.readAsDataURL(f);
        e.target.value = '';
      });
    }
    if (remBtn) {
      remBtn.addEventListener('click', async function () {
        if (formDraft.photo_path) await global.SS_PHOTOS.deleteAsset(formDraft.photo_path);
        formDraft.photo_path = '';
        formPendingPhotoUrl = '';
        document.getElementById('gr-form-photo-preview').textContent = '📷';
      });
    }

    // Save Handler (mode: 'draft' | 'complete' | 'save_next')
    async function saveForm(mode) {
      const curState = global.SS_STORE.getState();
      const comp = calc.getMandatoryCompletion(formDraft);
      const grVal = String(formDraft.gr_no || '').trim();
      if (!grVal) {
        global.SS_UI.showToast(isGu ? 'ઓછામાં ઓછો GR નંબર દાખલ કરો.' : 'Please enter at least GR No.', 'error');
        return;
      }
      const an = calc.analyzeGrAndDuplicates(curState.students || [], grVal, formDraft.aadhaar_no, formIsEdit ? formDraft.id : '');
      if (an.duplicateGr) {
        global.SS_UI.showToast(isGu ? 'GR નંબર ' + grVal + ' પહેલેથી નોંધાયેલ છે!' : 'GR No. ' + grVal + ' already exists!', 'error');
        return;
      }

      if (mode !== 'draft' && !comp.isComplete) {
        comp.sectionStatus.forEach(function (s) { if (s.pending > 0) formOpenSecs[s.id] = true; });
        render(container);
        global.SS_UI.showToast(isGu ? comp.missingFields.length + ' મુખ્ય વિગતો બાકી છે — પૂર્ણ ભરો અથવા "ડ્રાફ્ટ સાચવો" વાપરો.' : comp.missingFields.length + ' core field(s) pending — complete them or click Save Partial Draft.', 'error');
        return;
      }

      const studentId = formDraft.id || global.SS_STORE.genUuid();
      formDraft.id = studentId;

      if (formPendingPhotoUrl) {
        formDraft.photo_path = await global.SS_PHOTOS.saveAsset('students/' + studentId + '.jpg', formPendingPhotoUrl);
        formPendingPhotoUrl = '';
      }

      if (mode === 'draft') {
        formDraft.status = (comp.isComplete && formDraft.status === 'active') ? 'active' : 'draft';
      } else {
        formDraft.status = (formDraft.status === 'lc_issued' || formDraft.status === 'passed_out') ? formDraft.status : 'active';
      }

      const payload = calc.sanitizeStudentForDb(formDraft, curState.classes || []);
      global.SS_STORE.upsertRow('students', payload);

      if (mode === 'save_next') {
        global.SS_UI.showToast(isGu ? 'GR ' + payload.gr_no + ' સેવ થયું! આગળનો વિદ્યાર્થી દાખલ કરો.' : 'Saved GR ' + payload.gr_no + '! Ready for next.', 'success');
        const nextNum = parseInt(payload.gr_no, 10);
        const nextGr = !isNaN(nextNum) ? String(nextNum + 1) : '';
        formDraft = calc.createEmptyStudent((curState.school && curState.school.academic_year) || '2026-27', nextGr);
        formDraft.standard = payload.standard;
        formDraft.division = payload.division;
        formDraft.admitted_std = payload.standard;
        formIsEdit = false;
        formPendingPhotoUrl = '';
        render(container);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        global.SS_UI.showToast(mode === 'draft' ? (isGu ? 'ડ્રાફ્ટ તરીકે સેવ થયું!' : 'Saved as Draft!') : (isGu ? 'વિદ્યાર્થી રેકોર્ડ સેવ થયો!' : 'Student saved!'), 'success');
        activeSubTab = 'register';
        render(container);
      }
    }

    document.getElementById('btn-gr-save-draft').addEventListener('click', function () { saveForm('draft'); });
    document.getElementById('btn-gr-save-complete').addEventListener('click', function () { saveForm('complete'); });
    const nextBtn = document.getElementById('btn-gr-save-next');
    if (nextBtn) nextBtn.addEventListener('click', function () { saveForm('save_next'); });
  }

  global.SS_MOD_GR = { render };
})(window);
