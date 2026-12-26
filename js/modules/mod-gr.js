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
  let genderFilter = 'all';
  let categoryFilter = 'all';
  let schFilter = 'all';

  // Form state (full-page 8-section admission form)
  let formDraft = null;
  let formIsEdit = false;
  let formPendingPhotoUrl = '';
  let formOpenSecs = { 1: true, 2: true, 3: false, 4: false, 5: false, 6: false, 7: false, 8: false };
  let pendingEditStudentId = '';
  let formReturnRoute = '';

  function queueEditStudent(studentId, returnRoute) {
    pendingEditStudentId = studentId || '';
    formReturnRoute = returnRoute || '';
  }

  // Inward-Outward & Tarij view state
  let selectedYear = '';
  let tarijView = 'gr_tarij'; // 'gr_tarij' | 'class_stream' | 'category'
  let tarijCutoff = 'july31';
  let tarijDraftOverrides = {};

  function getCalc() { return global.SS_GR_CALC; }

  function fmtShortIsoDate(iso) {
    const s = String(iso || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || '—';
    const p = s.split('-');
    return p[2] + '-' + p[1] + '-' + p[0];
  }

  function normCmpName(v) {
    return String(v || '').trim().replace(/\s+/g, ' ').toUpperCase();
  }

  function getIdMismatchInfo(s) {
    if (!s) return { nameMismatch: false, dobMismatch: false, hasAny: false, grName: '', idName: '', grDob: '', idDob: '' };
    const grName = normCmpName(s.full_name_en);
    const idName = normCmpName(s.id_card_name);
    const nameMismatch = Boolean(idName && grName && idName !== grName);

    const grDobRaw = String(s.dob || '').slice(0, 10);
    const idDobRaw = String(s.id_card_dob || '').slice(0, 10);
    const grDob = /^\d{4}-\d{2}-\d{2}$/.test(grDobRaw) ? grDobRaw : '';
    const idDob = /^\d{4}-\d{2}-\d{2}$/.test(idDobRaw) ? idDobRaw : '';
    const dobMismatch = Boolean(idDob && grDob && idDob !== grDob);

    return {
      nameMismatch: nameMismatch,
      dobMismatch: dobMismatch,
      hasAny: nameMismatch || dobMismatch,
      grName: grName,
      idName: idName,
      grDob: grDob,
      idDob: idDob
    };
  }

  function sanitizeStudentWithExtras(raw, classes, calc) {
    const base = calc.sanitizeStudentForDb(raw, classes || []);
    const dobClean = raw && raw.id_card_dob ? String(raw.id_card_dob).slice(0, 10) : '';
    const bplRaw = String((raw && raw.bpl_status) || 'None').trim().toUpperCase();
    const nccRaw = String((raw && raw.ncc_nss) || 'None').trim();
    const bikeRaw = String((raw && raw.free_bicycle) || 'No').trim();
    return Object.assign({}, base, {
      id_card_name: String((raw && raw.id_card_name) || '').trim().toUpperCase(),
      id_card_dob: /^\d{4}-\d{2}-\d{2}$/.test(dobClean) ? dobClean : null,
      bpl_status: (bplRaw === 'BPL' || bplRaw === 'AAY') ? bplRaw : 'None',
      ncc_nss: ['None', 'NCC', 'NSS', 'Scouts'].indexOf(nccRaw) !== -1 ? nccRaw : 'None',
      free_bicycle: bikeRaw === 'Yes' ? 'Yes' : 'No',
      prev_year_attendance: String((raw && raw.prev_year_attendance) || '').trim(),
      prev_year_pct: String((raw && raw.prev_year_pct) || '').replace(/%/g, '').trim()
    });
  }

  function render(container) {
    const { esc, getLang } = global.SS_I18N;
    const isGu = getLang() === 'gu';
    const st = global.SS_STORE.getState();
    if (!st) return;

    const ay = (st.school && st.school.academic_year) || '2026-27';
    if (!selectedYear) selectedYear = ay;

    // Support 1-click edit jump from Class Management Roster
    if (pendingEditStudentId) {
      const targetStu = (st.students || []).find(function (s) { return s.id === pendingEditStudentId; });
      pendingEditStudentId = '';
      if (targetStu) {
        openAdmissionForm(targetStu, st);
      }
    }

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
  function matchesExtendedSchemeFilter(s, filterKey, calc) {
    if (!filterKey || filterKey === 'all') return true;
    if (filterKey === 'bpl_aay') return s.bpl_status === 'BPL' || s.bpl_status === 'AAY';
    if (filterKey === 'ncc_nss_scouts') return s.ncc_nss === 'NCC' || s.ncc_nss === 'NSS' || s.ncc_nss === 'Scouts';
    if (filterKey === 'free_bicycle') return s.free_bicycle === 'Yes';
    if (filterKey === 'id_mismatch') return getIdMismatchInfo(s).hasAny;
    if (filterKey === 'missing_apaar') return !String(s.apaar_id || '').trim();
    if (filterKey === 'missing_pen') return !String(s.pen_id || '').trim();
    return calc.matchesScholarshipFilter(s, filterKey);
  }

  function getFilteredRegisterStudents(st, ay) {
    const calc = getCalc();
    const students = (st && st.students) || [];
    const q = searchQuery.trim().toLowerCase();
    return students.filter(function (s) {
      if (statusFilter === 'active' && s.status !== 'active') return false;
      if (statusFilter === 'new' && !(s.status !== 'draft' && calc.isNewAdmissionInYear(s, ay))) return false;
      if (statusFilter === 'draft' && s.status !== 'draft') return false;
      if (statusFilter === 'lc_issued' && s.status !== 'lc_issued') return false;
      if (statusFilter === 'passed_out' && s.status !== 'passed_out') return false;
      if (statusFilter === 'id_mismatch' && !(s.status !== 'lc_issued' && s.status !== 'passed_out' && getIdMismatchInfo(s).hasAny)) return false;
      if (stdFilter !== 'all' && String(s.standard) !== stdFilter) return false;
      if (divFilter !== 'all' && String(s.division || '').toUpperCase() !== divFilter) return false;
      if (streamFilter !== 'all' && String(s.stream || '') !== streamFilter) return false;
      if (genderFilter !== 'all' && String(s.gender || '') !== genderFilter) return false;
      if (categoryFilter !== 'all' && String(s.category || '') !== categoryFilter) return false;
      if (!matchesExtendedSchemeFilter(s, schFilter, calc)) return false;
      if (q) {
        const hay = [s.full_name_gu, s.full_name_en, s.id_card_name, s.gr_no, s.contact_no, s.mother_mobile, s.pen_id, s.apaar_id, s.child_uid, s.father_name].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      return (parseInt(b.gr_no, 10) || 0) - (parseInt(a.gr_no, 10) || 0);
    });
  }

  function buildFilterExportMeta(isGu) {
    const tags = [];
    const labels = [];
    if (statusFilter !== 'all') { tags.push(statusFilter); labels.push('Status: ' + statusFilter); }
    if (stdFilter !== 'all') { tags.push('Std' + stdFilter); labels.push((isGu ? 'ધો.' : 'Std ') + stdFilter); }
    if (divFilter !== 'all') { tags.push('Div' + divFilter); labels.push((isGu ? 'વર્ગ ' : 'Div ') + divFilter); }
    if (streamFilter !== 'all') { tags.push(streamFilter); labels.push(streamFilter); }
    if (genderFilter !== 'all') { tags.push(genderFilter); labels.push(genderFilter); }
    if (categoryFilter !== 'all') { tags.push(categoryFilter); labels.push(categoryFilter); }
    if (schFilter !== 'all') { tags.push(schFilter); labels.push('Scheme: ' + schFilter); }
    if (searchQuery.trim()) { labels.push('Search: ' + searchQuery.trim()); }
    return {
      fileTag: tags.slice(0, 4).join('_') || 'All',
      summaryLabel: labels.length ? labels.join(' | ') : 'All Students'
    };
  }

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
      all: students.length,
      id_mismatch: students.filter(function (s) { return s.status !== 'lc_issued' && s.status !== 'passed_out' && getIdMismatchInfo(s).hasAny; }).length
    };

    const divSet = new Set(['A', 'B', 'C']);
    students.forEach(function (s) { if (s.division) divSet.add(String(s.division).toUpperCase()); });
    const divisions = Array.from(divSet).sort();

    const filtered = getFilteredRegisterStudents(st, ay);

    const statusTabs = [
      { id: 'active',     label: isGu ? 'ચાલુ' : 'Active',           cnt: counts.active },
      { id: 'new',        label: isGu ? 'નવા પ્રવેશ' : 'New Adm.',   cnt: counts['new'] },
      { id: 'draft',      label: isGu ? 'ડ્રાફ્ટ' : 'Draft',         cnt: counts.draft },
      { id: 'lc_issued',  label: isGu ? 'LC આપેલ' : 'LC Issued',     cnt: counts.lc_issued },
      { id: 'passed_out',  label: isGu ? 'પાસ આઉટ' : 'Passed Out',        cnt: counts.passed_out },
      { id: 'all',         label: isGu ? 'બધા' : 'All',                   cnt: counts.all },
      { id: 'id_mismatch', label: isGu ? '⚠️ ID તફાવત' : '⚠️ ID Mismatch', cnt: counts.id_mismatch, warn: counts.id_mismatch > 0 }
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
          const mm = getIdMismatchInfo(s);
          const mmParts = [];
          if (mm.nameMismatch) mmParts.push((isGu ? 'નામ: ' : 'Name: ') + mm.idName);
          if (mm.dobMismatch) mmParts.push((isGu ? 'જન્મ તા.: ' : 'DOB: ') + fmtShortIsoDate(mm.grDob) + ' → ' + fmtShortIsoDate(mm.idDob));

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
                (mm.hasAny
                  ? ('<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;">' +
                      (mm.nameMismatch ? ('<span class="badge badge-warn" style="font-size:10.5px;">⚠️ ' + (isGu ? 'ID નામ અલગ' : 'ID Name Mismatch') + '</span>') : '') +
                      (mm.dobMismatch ? ('<span class="badge badge-danger" style="font-size:10.5px;">⚠️ ' + (isGu ? 'ID જન્મ તા. અલગ' : 'ID DOB Mismatch') + '</span>') : '') +
                    '</div>')
                  : '') +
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

            (mm.hasAny
              ? '<div class="gr-missing-bar" style="background:#FEF3C7;border-color:#F59E0B;">' +
                  '<div style="font-size:11.5px;color:#92400E;"><strong>⚠️ ' + (isGu ? 'ઓળખ કાર્ડ તફાવત: ' : 'Official ID Diff: ') + '</strong>' + esc(mmParts.join(' • ')) + '</div>' +
                '</div>'
              : '') +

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
        '</div><div class="btn-row" style="justify-content:center;margin-top:10px;">' +
          '<button type="button" class="btn btn-teal btn-sm" id="btn-gr-add-empty">➕ ' + (isGu ? 'પ્રથમ વિદ્યાર્થી ઉમેરો' : 'Add First Student') + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" id="btn-gr-bulk-empty">📥 ' + (isGu ? 'બલ્ક Excel ઉમેરો' : 'Bulk Excel Add') + '</button>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-gr-restore-empty">📤 ' + (isGu ? 'GR રિસ્ટોર / Offline GR' : 'Restore GR JSON') + '</button>' +
        '</div></div>';

    return (
      '<div class="stack-lg">' +
        // Quick Tools & Filters Card
        '<div class="card">' +
          '<div class="card-pad stack-md">' +
            '<div class="btn-row" style="justify-content:space-between;align-items:center;gap:8px;">' +
              '<div class="btn-row">' +
                '<button type="button" id="btn-gr-bulk-excel" class="btn btn-primary btn-sm">📥 ' + (isGu ? 'બલ્ક Excel ઉમેરો' : 'Bulk Excel Add') + '</button>' +
                '<button type="button" id="btn-gr-backup" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'GR બેકઅપ' : 'GR Backup') + '</button>' +
                '<button type="button" id="btn-gr-restore" class="btn btn-outline btn-sm">📤 ' + (isGu ? 'GR રિસ્ટોર / Offline GR' : 'GR Restore / Import') + '</button>' +
                '<button type="button" id="btn-gr-roll-util" class="chip-preset">🔢 ' + (isGu ? 'રોલ નંબર ગોઠવણી' : 'Roll Assigner') + '</button>' +
                '<button type="button" id="btn-gr-promo-util" class="chip-preset">🎓 ' + (isGu ? 'વર્ગ બઢતી' : 'Year Promotion') + '</button>' +
                '<button type="button" id="btn-gr-export-filtered-xl" class="btn btn-teal btn-sm">📊 ' + (isGu ? ('આ યાદી Excel (' + filtered.length + ')') : ('Export List Excel (' + filtered.length + ')')) + '</button>' +
                '<button type="button" id="btn-gr-apaar-pdf" class="chip-preset">🪪 ' + (isGu ? 'APAAR સંમતિ PDF' : 'APAAR Consent PDF') + '</button>' +
              '</div>' +
            '</div>' +

            '<input type="search" id="gr-search-inp" class="input-control" style="height:42px;" value="' + esc(searchQuery) + '" placeholder="' + (isGu ? 'નામ (ગુજરાતી/અંગ્રેજી), GR નં., મોબાઇલ અથવા PEN થી શોધો...' : 'Search by Name (GU/EN), GR No., Mobile, or PEN...') + '" />' +

            '<div class="btn-row">' +
              statusTabs.map(function (stTab) {
                const act = statusFilter === stTab.id;
                const warnSty = (!act && stTab.warn) ? ' style="border-color:#F59E0B;background:#FFFBEB;color:#92400E;"' : '';
                return '<button type="button" class="filter-chip ' + (act ? 'active' : '') + '" data-gr-status="' + stTab.id + '"' + warnSty + '>' + esc(stTab.label) + ' <span>(' + stTab.cnt + ')</span></button>';
              }).join('') +
            '</div>' +

            '<div class="form-grid-3">' +
              '<select id="gr-flt-std" class="select-control" style="height:38px;font-size:13px;"><option value="all">' + (isGu ? 'બધા ધોરણ' : 'All Standards') + '</option>' + calc.STANDARDS.map(function (sd) { return '<option value="' + sd + '"' + (stdFilter === sd ? ' selected' : '') + '>' + (isGu ? 'ધોરણ ' : 'Std ') + sd + '</option>'; }).join('') + '</select>' +
              '<select id="gr-flt-div" class="select-control" style="height:38px;font-size:13px;"><option value="all">' + (isGu ? 'બધા વર્ગ' : 'All Divisions') + '</option>' + divisions.map(function (d) { return '<option value="' + d + '"' + (divFilter === d ? ' selected' : '') + '>' + (isGu ? 'વર્ગ ' : 'Div ') + d + '</option>'; }).join('') + '</select>' +
              '<select id="gr-flt-stream" class="select-control" style="height:38px;font-size:13px;"><option value="all">' + (isGu ? 'બધા પ્રવાહ' : 'All Streams') + '</option>' + calc.STREAMS.map(function (sr) { return '<option value="' + sr + '"' + (streamFilter === sr ? ' selected' : '') + '>' + sr + '</option>'; }).join('') + '</select>' +
              '<select id="gr-flt-gen" class="select-control" style="height:38px;font-size:13px;">' +
                '<option value="all"' + (genderFilter === 'all' ? ' selected' : '') + '>' + (isGu ? 'જાતિ: બધા (કુમાર/કન્યા)' : 'Gender: All') + '</option>' +
                '<option value="Boy"' + (genderFilter === 'Boy' ? ' selected' : '') + '>' + (isGu ? 'કુમાર (Boys)' : 'Boys') + '</option>' +
                '<option value="Girl"' + (genderFilter === 'Girl' ? ' selected' : '') + '>' + (isGu ? 'કન્યા (Girls)' : 'Girls') + '</option>' +
              '</select>' +
              '<select id="gr-flt-cat" class="select-control" style="height:38px;font-size:13px;">' +
                '<option value="all"' + (categoryFilter === 'all' ? ' selected' : '') + '>' + (isGu ? 'કેટેગરી: બધી' : 'Category: All') + '</option>' +
                ['GEN', 'SC', 'ST', 'OBC'].map(function (ct) { return '<option value="' + ct + '"' + (categoryFilter === ct ? ' selected' : '') + '>' + ct + '</option>'; }).join('') +
              '</select>' +
              '<select id="gr-flt-sch" class="select-control" style="height:38px;font-size:13px;">' +
                '<option value="all"' + (schFilter === 'all' ? ' selected' : '') + '>' + (isGu ? 'યોજના / ઓડિટ: બધા' : 'Scheme / Audit: All') + '</option>' +
                '<option value="bpl_aay"' + (schFilter === 'bpl_aay' ? ' selected' : '') + '>' + (isGu ? '🏷️ BPL / અંત્યોદય (AAY)' : '🏷️ BPL / AAY') + '</option>' +
                '<option value="ncc_nss_scouts"' + (schFilter === 'ncc_nss_scouts' ? ' selected' : '') + '>' + (isGu ? '🎖️ NCC / NSS / સ્કાઉટ-ગાઈડ' : '🎖️ NCC / NSS / Scouts') + '</option>' +
                '<option value="free_bicycle"' + (schFilter === 'free_bicycle' ? ' selected' : '') + '>' + (isGu ? '🚲 મફત સાયકલ (સરસ્વતી સાધના)' : '🚲 Free Bicycle') + '</option>' +
                '<option value="id_mismatch"' + (schFilter === 'id_mismatch' ? ' selected' : '') + '>' + (isGu ? '⚠️ ID નામ / જન્મ તા. તફાવત' : '⚠️ ID Name / DOB Mismatch') + '</option>' +
                '<option value="missing_apaar"' + (schFilter === 'missing_apaar' ? ' selected' : '') + '>' + (isGu ? '🪪 APAAR ID બાકી' : '🪪 Missing APAAR ID') + '</option>' +
                '<option value="missing_pen"' + (schFilter === 'missing_pen' ? ' selected' : '') + '>' + (isGu ? '🆔 PEN ID બાકી' : '🆔 Missing PEN ID') + '</option>' +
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
    if (formDraft) {
      if (formDraft.id_card_name === undefined) formDraft.id_card_name = '';
      formDraft.id_card_dob = formDraft.id_card_dob ? String(formDraft.id_card_dob).slice(0, 10) : '';
      if (!formDraft.bpl_status) formDraft.bpl_status = 'None';
      if (!formDraft.ncc_nss) formDraft.ncc_nss = 'None';
      if (!formDraft.free_bicycle) formDraft.free_bicycle = 'No';
      if (formDraft.prev_year_attendance === undefined) formDraft.prev_year_attendance = '';
      if (formDraft.prev_year_pct === undefined) formDraft.prev_year_pct = '';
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
          '<span style="display:flex;align-items:center;gap:8px;"><strong>' + esc(title) + '</strong><span data-sec-badge="' + id + '">' + pill + '</span></span>' +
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
              '<div id="gr-form-core-meta" style="font-size:12px;color:#CCFBF1;margin-top:2px;">GR: ' + esc(f.gr_no || '—') + ' &bull; ' + (isGu ? 'મુખ્ય વિગત: ' : 'Core Fields: ') + comp.completedCount + ' / ' + comp.totalCount + ' (' + pct + '%)</div></div>' +
            '<button type="button" id="btn-gr-form-back" class="btn btn-sm" style="background:rgba(255,255,255,0.16);color:#FFF;">&larr; ' + (formReturnRoute === 'class_mgmt' ? (isGu ? 'ક્લાસ પર પાછા' : 'Back to Class') : (isGu ? 'રજિસ્ટર પર પાછા' : 'Back to Register')) + '</button>' +
          '</div>' +
          '<div class="card-pad stack-sm">' +
            '<div class="progress-track"><div id="gr-form-prog-fill" class="progress-fill" style="width:' + pct + '%;"></div></div>' +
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
            fInp('id_card_name', isGu ? 'ઓળખ કાર્ડ મુજબ નામ (Name as per Official ID)' : 'Name as per Official ID (Leave blank if same)', 'text', { placeholder: isGu ? 'જો GR થી અલગ સ્પેલિંગ હોય તો જ લખો' : 'Only if spelling differs from GR name' }) +
            fInp('id_card_dob', isGu ? 'ઓળખ કાર્ડ મુજબ જન્મ તારીખ (DOB as per Official ID)' : 'DOB as per Official ID (Leave blank if same)', 'date') +
          '</div>' +
          (function () {
            const fm = getIdMismatchInfo(f);
            if (!fm.hasAny) return '';
            const msgs = [];
            if (fm.nameMismatch) msgs.push(isGu ? ('નામ અલગ (GR: ' + fm.grName + ' ≠ ID: ' + fm.idName + ')') : ('Name differs (GR: ' + fm.grName + ' ≠ ID: ' + fm.idName + ')'));
            if (fm.dobMismatch) msgs.push(isGu ? ('જન્મ તા. અલગ (GR: ' + fmtShortIsoDate(fm.grDob) + ' ≠ ID: ' + fmtShortIsoDate(fm.idDob) + ')') : ('DOB differs (GR: ' + fmtShortIsoDate(fm.grDob) + ' ≠ ID: ' + fmtShortIsoDate(fm.idDob) + ')'));
            return '<div id="gr-sec3-mm-warn" class="tt-banner tt-banner-err" style="margin-top:10px;background:#FFFBEB;border-color:#F59E0B;color:#92400E;"><span>⚠️ ' +
              esc((isGu ? 'તફાવત નોંધાયો — GR ટાઇલ પર એલર્ટ દેખાશે: ' : 'Mismatch detected — alert will show on GR tile: ') + msgs.join(' • ')) +
            '</span></div>';
          })()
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
            fSel('bpl_status', isGu ? 'BPL / અંત્યોદય (AAY) સ્થિતિ' : 'BPL / AAY Status', [
              { v: 'None', l: isGu ? 'નથી (None / APL)' : 'None (APL)' },
              { v: 'BPL',  l: 'BPL' },
              { v: 'AAY',  l: isGu ? 'અંત્યોદય (AAY)' : 'Antyodaya (AAY)' }
            ], false) +
          '</div>'
        ) +

        // Section 8: Board, Previous Year Record & Secondary Tags
        secWrap(8, isGu ? '8. બોર્ડ, ગત વર્ષનો રેકોર્ડ અને માધ્યમિક વિગત' : '8. Board, Previous Year Record & Secondary Tags',
          '<div class="stack-md">' +
            '<div class="form-grid-2">' +
              fInp('board_seat_no', isGu ? 'બોર્ડ બેઠક નંબર' : 'Board Seat No.', 'text') +
              fInp('board_reg_no', isGu ? 'બોર્ડ રજીસ્ટ્રેશન નં.' : 'Board Registration No.', 'text') +
            '</div>' +
            '<div class="sub-box stack-sm">' +
              '<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">' +
                '<div><strong style="font-size:12.5px;color:var(--navy-800);">' + (isGu ? '📊 ગત વર્ષની હાજરી અને પરિણામ (CTS / UDISE+)' : '📊 Previous Year Attendance & Result % (CTS / UDISE+)') + '</strong>' +
                '<div class="field-hint">' + (isGu ? 'ધો. 9 માટે ધો. 8 ની વિગત લખો; ધો. 10/11/12 માટે સિસ્ટમમાંથી આપોઆપ પણ ખેંચી શકાય.' : 'Enter Std 8 details for Std 9; Std 10/11/12 can auto-pull from prior school records.') + '</div></div>' +
                (formIsEdit
                  ? '<button type="button" id="btn-gr-pull-prev" class="btn btn-soft btn-sm">🔄 ' + (isGu ? 'ગત વર્ષનો રેકોર્ડ લો' : 'Auto-Pull Last Year') + '</button>'
                  : '') +
              '</div>' +
              '<div class="form-grid-2">' +
                fInp('prev_year_attendance', isGu ? 'ગત વર્ષની હાજરી (દિવસ / કુલ)' : 'Previous Year Attendance (Days)', 'text', { placeholder: isGu ? 'દા.ત. 192/220 અથવા 192' : 'e.g. 192/220 or 192' }) +
                fInp('prev_year_pct', isGu ? 'ગત વર્ષનું પરિણામ (%)' : 'Previous Year Result (%)', 'text', { placeholder: isGu ? 'દા.ત. 74.5' : 'e.g. 74.5' }) +
              '</div>' +
            '</div>' +
            '<div class="form-grid-2">' +
              fSel('ncc_nss', isGu ? 'NCC / NSS / સ્કાઉટ-ગાઈડ' : 'NCC / NSS / Scouts & Guides', [
                { v: 'None',   l: isGu ? 'નથી (None)' : 'None' },
                { v: 'NCC',    l: 'NCC' },
                { v: 'NSS',    l: 'NSS' },
                { v: 'Scouts', l: isGu ? 'સ્કાઉટ અને ગાઈડ' : 'Scouts & Guides' }
              ], false) +
              fSel('free_bicycle', isGu ? 'મફત સાયકલ (સરસ્વતી સાધના)' : 'Free Bicycle (Saraswati Sadhna)', [
                { v: 'No',  l: isGu ? 'ના (No)' : 'No' },
                { v: 'Yes', l: isGu ? 'હા (Yes)' : 'Yes' }
              ], false) +
            '</div>' +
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
      const updated = sanitizeStudentWithExtras(Object.assign({}, stu, {
        status: 'lc_issued',
        lc_no: lcNo,
        leaving_date: lvDate,
        leaving_category: document.getElementById('m-lc-cat').value,
        leaving_reason: document.getElementById('m-lc-reason').value.trim()
      }), st.classes || [], getCalc());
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

  /* ========================================================================
     v2.5.2 APAAR ID PARENTAL CONSENT / OPT-OUT FORM (SINGLE-PAGE A4 PDF)
     Zero DB/localStorage footprint — generated on-demand from live GR data.
     ======================================================================== */
  function buildApaarConsentPageHtml(stu, school, lang, formDateIso, logoUrl, signUrl) {
    const { esc, pickBi } = global.SS_I18N;
    const gu = lang === 'gu';
    const isBlank = !stu;
    const s = stu || {};
    const sName = pickBi(school.school_name_en, school.school_name_gu, gu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    const ay = (school && school.academic_year) || '2026-27';
    const pName = pickBi(school.principal_name_en, school.principal_name_gu, '');
    const pDesig = gu ? (school.principal_desig_gu || 'આચાર્યશ્રી') : (school.principal_desig_en || 'Principal');
    const dtFmt = formDateIso ? fmtShortIsoDate(formDateIso) : '____ / ____ / 20____';

    const stuNameDisp = isBlank
      ? ''
      : (gu ? (s.full_name_gu || s.full_name_en || '') : (s.full_name_en || s.full_name_gu || ''));
    const stuNameAlt = isBlank
      ? ''
      : (gu ? (s.full_name_en || '') : (s.full_name_gu || ''));
    const idNameDisp = (!isBlank && s.id_card_name) ? s.id_card_name : '';
    const clsDisp = isBlank
      ? ''
      : ((gu ? 'ધોરણ ' : 'Std ') + (s.standard || '') + (s.division ? (' - ' + s.division) : '') + (s.stream ? (' (' + s.stream + ')') : ''));
    const dobDisp = (!isBlank && s.dob) ? fmtShortIsoDate(s.dob) : '';
    const genDisp = isBlank
      ? ''
      : (s.gender === 'Boy' ? (gu ? 'કુમાર (Boy)' : 'Boy') : s.gender === 'Girl' ? (gu ? 'કન્યા (Girl)' : 'Girl') : (s.gender || ''));
    const fatherDisp = (!isBlank && (s.father_name || s.father_first_name)) ? (s.father_name || s.father_first_name) : '';
    const motherDisp = (!isBlank && s.mother_full_name) ? s.mother_full_name : '';
    const guardianDisp = fatherDisp || motherDisp || '';
    const mobileDisp = (!isBlank && (s.contact_no || s.mother_mobile)) ? (s.contact_no || s.mother_mobile) : '';
    const grRollDisp = isBlank ? '' : ((s.gr_no ? ('GR: ' + s.gr_no) : '') + (s.roll_no ? ('  |  ' + (gu ? 'રોલ: ' : 'Roll: ') + s.roll_no) : ''));
    const penUidDisp = isBlank ? '' : [s.pen_id ? ('PEN: ' + s.pen_id) : '', s.child_uid ? ('UID: ' + s.child_uid) : ''].filter(Boolean).join('  |  ');

    const cell = function (inner, cls, sty) {
      return '<div class="pdf-cell ' + (cls || '') + '" style="' + (sty || '') + '">' + inner + '</div>';
    };
    const rowPair = function (l1, v1, l2, v2) {
      return '<tr>' +
        '<td style="width:21%;background:#F8FAFC;">' + cell('<strong>' + esc(l1) + '</strong>', 'pdf-cell-left', 'font-size:9.3px;color:#1E3A5F;padding:5px 7px;') + '</td>' +
        '<td style="width:29%;">' + cell(v1 ? ('<strong>' + esc(v1) + '</strong>') : '<span style="color:#94A3B8;">&nbsp;</span>', 'pdf-cell-left', 'font-size:9.5px;color:#0F172A;padding:5px 7px;') + '</td>' +
        '<td style="width:21%;background:#F8FAFC;">' + cell('<strong>' + esc(l2) + '</strong>', 'pdf-cell-left', 'font-size:9.3px;color:#1E3A5F;padding:5px 7px;') + '</td>' +
        '<td style="width:29%;">' + cell(v2 ? ('<strong>' + esc(v2) + '</strong>') : '<span style="color:#94A3B8;">&nbsp;</span>', 'pdf-cell-left', 'font-size:9.5px;color:#0F172A;padding:5px 7px;') + '</td>' +
      '</tr>';
    };

    const titlePill = gu
      ? 'APAAR ID (વન નેશન, વન સ્ટુડન્ટ ID) માટે વાલી સંમતિ / અસંમતિ પત્રક'
      : 'PARENTAL CONSENT / OPT-OUT FORM FOR APAAR ID GENERATION';

    const infoHeading = gu
      ? 'APAAR ID અને DigiLocker વિશે વાલી માટે સંક્ષિપ્ત માહિતી:'
      : 'About APAAR ID & DigiLocker (For Parents / Guardians):';

    const infoBullets = gu
      ? [
          '<strong>APAAR ID</strong> (Automated Permanent Academic Account Registry) એ રાષ્ટ્રીય શિક્ષણ નીતિ (NEP-2020) અંતર્ગત ભારત સરકારના શિક્ષણ મંત્રાલય દ્વારા દરેક વિદ્યાર્થીને અપાતો 12-અંકનો કાયમી શૈક્ષણિક ઓળખ નંબર છે.',
          'વિદ્યાર્થીના ગુણપત્રકો, બોનાફાઈડ, ટ્રાન્સફર સર્ટિફિકેટ (LC), શિષ્યવૃત્તિ અને સહ-અભ્યાસિક પ્રમાણપત્રો <strong>DigiLocker / Academic Bank of Credits (ABC)</strong> માં સુરક્ષિત રીતે ડિજિટલ સ્વરૂપે સંગ્રહિત થાય છે.',
          'APAAR ID બનાવવા માટે વિદ્યાર્થીની સામાન્ય વિગતો (નામ, જન્મ તારીખ, જાતિ) ની UDISE+ પોર્ટલ દ્વારા ચકાસણી કરવામાં આવે છે. આ સંમતિ સંપૂર્ણપણે <strong>સ્વૈચ્છિક (Voluntary)</strong> છે અને વાલી ઇચ્છે ત્યારે તેને પાછી ખેંચી શકે છે.'
        ]
      : [
          '<strong>APAAR ID</strong> (Automated Permanent Academic Account Registry) is a 12-digit lifelong academic identity issued under NEP 2020 by the Ministry of Education, Government of India.',
          'It securely links academic records—marksheets, transfer certificates, scholarships, and achievements—in the student\'s <strong>DigiLocker / Academic Bank of Credits (ABC)</strong> account.',
          'Basic demographic details (Name, Date of Birth, Gender) are verified on the UDISE+ portal strictly for APAAR generation. Consent is <strong>voluntary</strong> and may be withdrawn at any time.'
        ];

    const proofLine = gu
      ? 'ઓળખ ચકાસણી દસ્તાવેજ (વાલી ટીક કરો): &nbsp;&nbsp; ☐ જન્મ પ્રમાણપત્ર &nbsp;&nbsp;&nbsp; ☐ સરકારી ઓળખ કાર્ડ (આધાર) &nbsp;&nbsp;&nbsp; ☐ શાળા જી.આર. રેકોર્ડ'
      : 'Identity Verification Document (Tick one): &nbsp;&nbsp; ☐ Birth Certificate &nbsp;&nbsp;&nbsp; ☐ Official Govt ID (Aadhaar) &nbsp;&nbsp;&nbsp; ☐ School GR Record';

    const consentBoxTitle = gu
      ? '☐ &nbsp; હું સંમતિ આપું છું (I GIVE MY CONSENT)'
      : '☐ &nbsp; I GIVE MY CONSENT FOR APAAR ID GENERATION';

    const consentBoxText = gu
      ? ('હું, નીચે સહી કરનાર માતા/પિતા/કાયદેસરના વાલી, સ્વેચ્છાએ <strong>' + esc(sName) + '</strong> (UDISE: ' + esc(school.udise_code || '—') + ') ને મારા બાળકનું <strong>APAAR ID</strong> જનરેટ કરવા, UDISE+ પોર્ટલ પર ડેમોગ્રાફિક ચકાસણી કરવા તથા શૈક્ષણિક રેકોર્ડ DigiLocker સાથે જોડવાની સંમતિ આપું છું.')
      : ('I, the undersigned parent/legal guardian, voluntarily give consent to <strong>' + esc(sName) + '</strong> (UDISE: ' + esc(school.udise_code || '—') + ') to verify demographic details on UDISE+ and generate the <strong>APAAR ID</strong> for my ward, linking academic records with DigiLocker.');

    const optOutBoxTitle = gu
      ? '☐ &nbsp; હું સંમતિ આપતો / આપતી નથી (I DO NOT GIVE CONSENT — OPT-OUT)'
      : '☐ &nbsp; I DO NOT GIVE CONSENT (OPT-OUT)';

    const optOutBoxText = gu
      ? 'હું હાલ મારા બાળકનું APAAR ID બનાવવા માટે સંમતિ આપતો/આપતી નથી. મને જાણ છે કે આ અસંમતિથી મારા બાળકના શાળા પ્રવેશ કે નિયમિત અભ્યાસ પર કોઈ અસર થશે નહીં.'
      : 'I choose to opt out and do not consent to generating an APAAR ID for my ward at this time. I understand this will not affect my ward\'s school enrolment or regular studies.';

    return '<div class="pdf-page"><div class="pdf-sheet" style="padding:18px 22px;display:flex;flex-direction:column;justify-content:space-between;">' +
      '<div>' +
        // Official School Header
        '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:8px;margin-bottom:10px;">' +
          (logoUrl ? '<img src="' + logoUrl + '" style="width:48px;height:48px;object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
          '<div style="flex:1;text-align:center;">' +
            '<div style="font-size:15.5px;font-weight:700;color:#1E3A5F;line-height:1.22;">' + esc(sName) + '</div>' +
            (addr ? '<div style="font-size:9.3px;color:#475569;margin-top:2px;">' + esc(addr) + '</div>' : '') +
            '<div style="font-size:9.2px;font-weight:600;color:#334155;margin-top:2px;">UDISE: ' + esc(school.udise_code || '—') + ' &bull; ' + (gu ? 'શૈક્ષણિક વર્ષ: ' : 'Academic Year: ') + esc(ay) + ' &bull; ' + (gu ? 'તારીખ: ' : 'Date: ') + esc(dtFmt) + '</div>' +
            '<div style="margin-top:5px;display:inline-flex;align-items:center;justify-content:center;padding:3.5px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(titlePill) + '</div>' +
          '</div>' +
        '</div>' +

        // Section 1: Student Details Table
        '<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin-bottom:5px;">1. ' + (gu ? 'વિદ્યાર્થીની વિગતો (શાળા જી.આર. મુજબ)' : 'Student Details (As per School General Register)') + '</div>' +
        '<table class="pdf-table" style="margin-bottom:8px;"><tbody>' +
          '<tr>' +
            '<td style="width:21%;background:#F8FAFC;">' + cell('<strong>' + (gu ? 'વિદ્યાર્થીનું પૂરું નામ' : 'Student Full Name') + '</strong>', 'pdf-cell-left', 'font-size:9.3px;color:#1E3A5F;padding:5px 7px;') + '</td>' +
            '<td colspan="3">' + cell(stuNameDisp ? ('<strong>' + esc(stuNameDisp) + '</strong>' + (stuNameAlt && stuNameAlt !== stuNameDisp ? (' <span style="font-size:8.6px;color:#475569;">(' + esc(stuNameAlt) + ')</span>') : '')) : '&nbsp;', 'pdf-cell-left', 'font-size:10px;color:#0F172A;padding:5px 7px;') + '</td>' +
          '</tr>' +
          (idNameDisp
            ? ('<tr>' +
                '<td style="background:#F8FAFC;">' + cell('<strong>' + (gu ? 'ઓળખ કાર્ડ મુજબ નામ' : 'Name on Official ID') + '</strong>', 'pdf-cell-left', 'font-size:9.3px;color:#1E3A5F;padding:5px 7px;') + '</td>' +
                '<td colspan="3">' + cell('<strong>' + esc(idNameDisp) + '</strong>', 'pdf-cell-left', 'font-size:9.5px;color:#0F172A;padding:5px 7px;') + '</td>' +
              '</tr>')
            : '') +
          rowPair(gu ? 'ધોરણ / વર્ગ' : 'Class / Division', clsDisp, gu ? 'જી.આર. / રોલ નં.' : 'GR / Roll No.', grRollDisp) +
          rowPair(gu ? 'જન્મ તારીખ' : 'Date of Birth', dobDisp, gu ? 'જાતિ (Gender)' : 'Gender', genDisp) +
          rowPair(gu ? 'પિતાનું નામ' : "Father's Name", fatherDisp, gu ? 'માતાનું નામ' : "Mother's Name", motherDisp) +
          rowPair(gu ? 'વાલી મોબાઈલ નં.' : 'Parent Mobile', mobileDisp, gu ? 'PEN / ચાઈલ્ડ UID' : 'PEN / Child UID', penUidDisp) +
        '</tbody></table>' +

        // Identity proof verification line (no sensitive digits printed)
        '<div style="padding:6px 10px;border:1px solid #CBD5E1;border-radius:7px;background:#F8FAFC;font-size:9.2px;color:#1E293B;font-weight:600;margin-bottom:10px;">' +
          proofLine +
        '</div>' +

        // Section 2: Brief Explanation Box
        '<div style="padding:9px 12px;border:1px solid #CBD5E1;border-radius:8px;background:#FFFFFF;margin-bottom:10px;">' +
          '<div style="font-size:10px;font-weight:700;color:#1E3A5F;margin-bottom:4px;">2. ' + esc(infoHeading) + '</div>' +
          '<ul style="margin:0;padding-left:16px;font-size:9.1px;line-height:1.48;color:#334155;">' +
            infoBullets.map(function (b) { return '<li style="margin-bottom:3px;">' + b + '</li>'; }).join('') +
          '</ul>' +
        '</div>' +

        // Section 3: Explicit Consent & Opt-Out Boxes
        '<div style="font-size:10.5px;font-weight:700;color:#1E3A5F;margin-bottom:6px;">3. ' + (gu ? 'વાલીની સ્પષ્ટ પસંદગી (કોઈપણ એક બોક્સમાં ✓ નિશાની કરો):' : 'Parent / Guardian Choice (Tick ✓ any ONE box below):') + '</div>' +
        '<div style="border:1.5px solid #0F766E;background:#F0FDFA;border-radius:8px;padding:9px 12px;margin-bottom:8px;">' +
          '<div style="font-size:10.3px;font-weight:700;color:#0F766E;margin-bottom:3px;">' + consentBoxTitle + '</div>' +
          '<div style="font-size:9.2px;line-height:1.48;color:#1E293B;">' + consentBoxText + '</div>' +
        '</div>' +
        '<div style="border:1.5px solid #94A3B8;background:#F8FAFC;border-radius:8px;padding:9px 12px;margin-bottom:10px;">' +
          '<div style="font-size:10.3px;font-weight:700;color:#334155;margin-bottom:3px;">' + optOutBoxTitle + '</div>' +
          '<div style="font-size:9.2px;line-height:1.48;color:#334155;">' + optOutBoxText + '</div>' +
        '</div>' +

        // Section 4: Parent / Guardian Declaration & Signature Block
        '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:10px 12px;background:#FFFFFF;">' +
          '<div style="font-size:10px;font-weight:700;color:#1E3A5F;margin-bottom:8px;">4. ' + (gu ? 'માતા / પિતા / વાલીની સહી અને વિગત' : 'Parent / Legal Guardian Declaration & Signature') + '</div>' +
          '<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:10px 18px;font-size:9.4px;color:#1E293B;">' +
            '<div>' + (gu ? 'વાલીનું પૂરું નામ: ' : 'Guardian Name: ') + '<strong>' + (guardianDisp ? esc(guardianDisp) : '___________________________') + '</strong></div>' +
            '<div>' + (gu ? 'વિદ્યાર્થી સાથે સંબંધ: ' : 'Relation: ') + (gu ? '☐ પિતા  ☐ માતા  ☐ વાલી' : '☐ Father  ☐ Mother  ☐ Guardian') + '</div>' +
            '<div>' + (gu ? 'મોબાઈલ નંબર: ' : 'Mobile No.: ') + '<strong>' + (mobileDisp ? esc(mobileDisp) : '____________________') + '</strong></div>' +
            '<div>' + (gu ? 'તારીખ અને સ્થળ: ' : 'Date & Place: ') + esc(dtFmt) + ' &nbsp; / &nbsp; ____________</div>' +
          '</div>' +
          '<div style="display:flex;justify-content:flex-end;margin-top:24px;">' +
            '<div style="text-align:center;min-width:210px;">' +
              '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.4px;font-weight:700;color:#1E3A5F;">' + (gu ? 'માતા / પિતા / વાલીની સહી અથવા અંગૂઠાનું નિશાન' : 'Signature / Thumb Impression of Parent / Guardian') + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      // Bottom School Office Verification Footer
      '<div style="border-top:1.5px dashed #94A3B8;padding-top:8px;margin-top:10px;">' +
        '<div style="font-size:8.6px;font-weight:700;color:#475569;margin-bottom:4px;">' + (gu ? 'માત્ર શાળા કચેરીના ઉપયોગ માટે (For School Office Verification Only):' : 'For School Office Verification Only:') + '</div>' +
        '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;">' +
          '<div style="text-align:center;min-width:170px;">' +
            '<div style="height:28px;"></div>' +
            '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.3px;font-weight:700;color:#1E3A5F;">' + (gu ? 'વર્ગ શિક્ષક સહી (ચકાસણી)' : 'Class Teacher Sign (Verified)') + '</div>' +
          '</div>' +
          '<div style="font-size:8.5px;color:#64748B;text-align:center;">' + (gu ? 'UDISE+ એન્ટ્રી તારીખ: ____/____/20____' : 'UDISE+ Updated On: ____/____/20____') + '</div>' +
          '<div style="text-align:center;min-width:185px;">' +
            '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' +
              (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') +
            '</div>' +
            '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.3px;font-weight:700;color:#1E3A5F;">' + esc(pDesig) + (pName ? (' (' + esc(pName) + ')') : '') + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div></div>';
  }

  function openApaarConsentModal(st, isGu) {
    const { esc } = global.SS_I18N;
    const classes = st.classes || [];
    const activeStudents = (st.students || []).filter(function (s) {
      return s.status === 'active' || s.status === 'draft';
    }).slice().sort(function (a, b) {
      if (String(a.standard) !== String(b.standard)) return (parseInt(a.standard, 10) || 0) - (parseInt(b.standard, 10) || 0);
      return (parseInt(a.roll_no, 10) || 999) - (parseInt(b.roll_no, 10) || 999);
    });

    const today = global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10);
    const defaultCls = (stdFilter !== 'all')
      ? (classes.find(function (c) { return String(c.standard) === String(stdFilter) && (divFilter === 'all' || String(c.division || '').toUpperCase() === divFilter); }) || classes[0])
      : classes[0];

    const clsOpts = classes.length
      ? classes.map(function (c) {
          const lbl = global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(c, isGu) : ('Std ' + c.standard + '-' + (c.division || 'A'));
          return '<option value="' + esc(c.id) + '"' + (defaultCls && c.id === defaultCls.id ? ' selected' : '') + '>' + esc(lbl) + '</option>';
        }).join('')
      : '<option value="">' + (isGu ? 'બધા ચાલુ વિદ્યાર્થીઓ' : 'All Active Students') + '</option>';

    const stuOpts = activeStudents.length
      ? activeStudents.map(function (s) {
          const nm = isGu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
          const tag = s.apaar_id ? '' : (isGu ? ' [APAAR બાકી]' : ' [No APAAR]');
          return '<option value="' + esc(s.id) + '">' + esc('Std ' + s.standard + '-' + (s.division || 'A') + ' • GR ' + (s.gr_no || '—') + ' • ' + nm + tag) + '</option>';
        }).join('')
      : '<option value="">' + (isGu ? 'કોઈ વિદ્યાર્થી નથી' : 'No students') + '</option>';

    const body =
      '<div class="stack-md">' +
        '<p class="field-hint" style="margin:0;">' +
          (isGu
            ? 'દરેક વિદ્યાર્થી માટે 1 પેજનું સંમતિ / અસંમતિ (Consent & Opt-Out) A4 PDF સીધું GR ડેટા પરથી જનરેટ થશે — ડેટાબેઝમાં કોઈ વધારાની જગ્યા રોકાશે નહીં.'
            : 'Generates clean 1-page-per-student A4 Consent & Opt-Out PDFs on the fly from GR — uses 0 KB database storage.') +
        '</p>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'પત્રક પ્રકાર (Scope)' : 'Print Scope') + '</label>' +
            '<select id="ap-scope" class="select-control">' +
              '<option value="class">' + (isGu ? 'આખું ધોરણ / વર્ગ (Class Batch)' : 'Whole Class (Batch PDF)') + '</option>' +
              '<option value="single">' + (isGu ? 'એક વિદ્યાર્થી (Single Student)' : 'Single Student') + '</option>' +
              '<option value="blank">' + (isGu ? 'ખાલી કોરું ફોર્મ (Blank Form)' : 'Blank Form (1 Page)') + '</option>' +
            '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'પત્રકની ભાષા' : 'Form Language') + '</label>' +
            '<select id="ap-lang" class="select-control">' +
              '<option value="gu"' + (isGu ? ' selected' : '') + '>ગુજરાતી (Gujarati)</option>' +
              '<option value="en"' + (!isGu ? ' selected' : '') + '>English</option>' +
            '</select></div>' +
        '</div>' +
        '<div id="ap-class-box" class="sub-box stack-sm">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'ધોરણ / વર્ગ પસંદ કરો' : 'Select Class') + '</label><select id="ap-cls-id" class="select-control">' + clsOpts + '</select></div>' +
          '<label class="check-pill"><input type="checkbox" id="ap-only-missing" checked /> ' + (isGu ? 'માત્ર APAAR ID બાકી હોય તેવા વિદ્યાર્થીઓ જ પ્રિન્ટ કરો' : 'Only students missing APAAR ID') + '</label>' +
          '<div id="ap-count-hint" class="field-hint" style="font-weight:700;color:var(--navy-800);"></div>' +
        '</div>' +
        '<div id="ap-single-box" class="sub-box" style="display:none;">' +
          '<div class="field-group"><label class="field-label">' + (isGu ? 'વિદ્યાર્થી પસંદ કરો (GR)' : 'Select Student (GR)') + '</label><select id="ap-stu-id" class="select-control">' + stuOpts + '</select></div>' +
        '</div>' +
        '<div class="field-group" style="max-width:220px;"><label class="field-label">' + (isGu ? 'ફોર્મ તારીખ' : 'Form Date') + '</label><input type="date" id="ap-date" class="input-control" value="' + today + '" /></div>' +
      '</div>';

    const foot =
      '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="btn-ap-download" class="btn btn-teal btn-sm">📄 ' + (isGu ? 'APAAR સંમતિ PDF ડાઉનલોડ' : 'Download APAAR PDF') + '</button>';

    global.SS_UI.openModal(isGu ? '🪪 APAAR ID વાલી સંમતિ / અસંમતિ પત્રક PDF' : '🪪 APAAR ID Parental Consent / Opt-Out PDF', body, foot);

    const getBatchStudents = function () {
      const cid = document.getElementById('ap-cls-id') ? document.getElementById('ap-cls-id').value : '';
      const onlyMiss = document.getElementById('ap-only-missing') && document.getElementById('ap-only-missing').checked;
      let list = activeStudents;
      if (cid) {
        const cls = classes.find(function (c) { return c.id === cid; });
        if (cls) {
          list = activeStudents.filter(function (s) {
            if (s.class_id && s.class_id === cls.id) return true;
            return String(s.standard) === String(cls.standard) &&
              String(s.division || 'A').toUpperCase() === String(cls.division || 'A').toUpperCase() &&
              String(s.stream || '') === String(cls.stream || '');
          });
        }
      }
      if (onlyMiss) list = list.filter(function (s) { return !String(s.apaar_id || '').trim(); });
      return list;
    };

    const syncUi = function () {
      const sc = document.getElementById('ap-scope').value;
      document.getElementById('ap-class-box').style.display = sc === 'class' ? '' : 'none';
      document.getElementById('ap-single-box').style.display = sc === 'single' ? '' : 'none';
      if (sc === 'class') {
        const list = getBatchStudents();
        const hint = document.getElementById('ap-count-hint');
        if (hint) {
          hint.textContent = isGu
            ? ('📄 કુલ ' + list.length + ' પેજ (1 પેજ / વિદ્યાર્થી) જનરેટ થશે.')
            : ('📄 Will generate ' + list.length + ' page(s) (1 page per student).');
        }
      }
    };
    syncUi();
    document.getElementById('ap-scope').addEventListener('change', syncUi);
    if (document.getElementById('ap-cls-id')) document.getElementById('ap-cls-id').addEventListener('change', syncUi);
    if (document.getElementById('ap-only-missing')) document.getElementById('ap-only-missing').addEventListener('change', syncUi);

    document.getElementById('btn-ap-download').addEventListener('click', async function () {
      const sc = document.getElementById('ap-scope').value;
      const pdfLang = document.getElementById('ap-lang').value || 'gu';
      const dtIso = document.getElementById('ap-date').value || '';
      const school = st.school || {};

      let targets = [];
      let fname = 'APAAR_Consent_Form.pdf';
      if (sc === 'blank') {
        targets = [null];
        fname = 'APAAR_Consent_Form_Blank.pdf';
      } else if (sc === 'single') {
        const sid = document.getElementById('ap-stu-id').value;
        const stu = activeStudents.find(function (s) { return s.id === sid; });
        if (!stu) {
          global.SS_UI.showToast(isGu ? 'પહેલા વિદ્યાર્થી પસંદ કરો.' : 'Select a student first.', 'error');
          return;
        }
        targets = [stu];
        fname = 'APAAR_Consent_GR_' + global.SS_PDF.cleanFilename(stu.gr_no || stu.full_name_en || 'Student') + '.pdf';
      } else {
        targets = getBatchStudents();
        if (!targets.length) {
          global.SS_UI.showToast(
            isGu ? 'પસંદ કરેલ વર્ગમાં કોઈ બાકી વિદ્યાર્થી મળ્યો નથી (ચેકબોક્સ અનટીક કરીને બધા પ્રિન્ટ કરી શકાય).' : 'No matching students in this class (uncheck filter to print all).',
            'info'
          );
          return;
        }
        const cid = document.getElementById('ap-cls-id').value;
        const cls = classes.find(function (c) { return c.id === cid; });
        const clsTag = cls ? ('Std' + cls.standard + (cls.division || '')) : 'All';
        fname = 'APAAR_Consent_' + global.SS_PDF.cleanFilename(clsTag) + '_' + targets.length + 'p.pdf';
      }

      global.SS_UI.closeModal();
      const logo = school.logo_path && global.SS_PHOTOS ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
      const sign = school.principal_sign_path && global.SS_PHOTOS ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';

      const pages = targets.map(function (stuObj, idx) {
        return {
          label: stuObj ? ('APAAR ' + (idx + 1) + '/' + targets.length + ' (GR ' + (stuObj.gr_no || '—') + ')') : 'APAAR Blank Form',
          html: buildApaarConsentPageHtml(stuObj, school, pdfLang, dtIso, logo, sign)
        };
      });

      await global.SS_PDF.renderPagesToPdf(pages, fname, { orientation: 'portrait' });
    });
  }


  /* ---------- BIND MAIN REGISTER / IO / TARIJ EVENTS ---------- */

  /* ========================================================================
     v2.4.2 GR BACKUP, GR RESTORE (SUITE + OFFLINE-GR) & BULK EXCEL ADD
     ======================================================================== */
  function grGujDigitsToEn(v) {
    const guj = ['૦', '૧', '૨', '૩', '૪', '૫', '૬', '૭', '૮', '૯'];
    return String(v === null || v === undefined ? '' : v).replace(/[૦-૯]/g, function (ch) {
      const idx = guj.indexOf(ch);
      return idx >= 0 ? String(idx) : ch;
    });
  }

  function grNormDateIso(raw) {
    if (raw === null || raw === undefined || raw === '') return null;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw > 10000 && raw < 80000) {
      const dt = new Date(Math.round((raw - 25569) * 86400 * 1000));
      if (!isNaN(dt.getTime())) return dt.toISOString().slice(0, 10);
    }
    const s = grGujDigitsToEn(raw).trim();
    if (!s) return null;
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    const dmy = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
    if (dmy) {
      const dd = dmy[1].padStart(2, '0');
      const mm = dmy[2].padStart(2, '0');
      const yyyy = dmy[3];
      if (parseInt(mm, 10) >= 1 && parseInt(mm, 10) <= 12 && parseInt(dd, 10) >= 1 && parseInt(dd, 10) <= 31) {
        return yyyy + '-' + mm + '-' + dd;
      }
    }
    const num = Number(s);
    if (Number.isFinite(num) && num > 10000 && num < 80000) {
      const dt2 = new Date(Math.round((num - 25569) * 86400 * 1000));
      if (!isNaN(dt2.getTime())) return dt2.toISOString().slice(0, 10);
    }
    return null;
  }

  function grNormStd(raw) {
    const s = grGujDigitsToEn(raw).trim();
    const m = s.match(/(12|11|10|9)/);
    return m ? m[1] : '9';
  }

  function grNormGender(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return '';
    if (/^(b|boy|male|m|કુમાર|છોકરો|પુરુષ)/.test(s) || s.indexOf('boy') !== -1 || s.indexOf('કુમાર') !== -1) return 'Boy';
    if (/^(g|girl|female|f|કન્યા|છોકરી|સ્ત્રી)/.test(s) || s.indexOf('girl') !== -1 || s.indexOf('કન્યા') !== -1) return 'Girl';
    return '';
  }

  function grNormCategory(raw) {
    const s = String(raw || '').trim().toUpperCase();
    if (!s) return '';
    if (s.indexOf('OBC') !== -1 || s.indexOf('SEBC') !== -1 || s.indexOf('બક્ષી') !== -1 || s.indexOf('સા.શૈ') !== -1) return 'OBC';
    if (s === 'ST' || s.indexOf('અનુ. જન') !== -1 || s.indexOf('જનજાતિ') !== -1 || s.indexOf('S.T') !== -1) return 'ST';
    if (s === 'SC' || s.indexOf('અનુ. જાતિ') !== -1 || s.indexOf('S.C') !== -1) return 'SC';
    if (s.indexOf('GEN') !== -1 || s.indexOf('OPEN') !== -1 || s.indexOf('બિન') !== -1 || s.indexOf('સામાન્ય') !== -1) return 'GEN';
    return '';
  }

  function grNormStream(raw, std) {
    if (std !== '11' && std !== '12') return '';
    const s = String(raw || '').trim().toLowerCase();
    if (/sci|વિજ્ઞાન|સાયન્સ/.test(s)) return 'Science';
    if (/com|વાણિજ્ય|કોમર્સ/.test(s)) return 'Commerce';
    if (/art|વિનયન|આર્ટ્સ/.test(s)) return 'Arts';
    return '';
  }

  function grNormStatus(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'active' || s === 'draft' || s === 'lc_issued' || s === 'passed_out') return s;
    if (s.indexOf('lc') !== -1) return 'lc_issued';
    if (s.indexOf('pass') !== -1) return 'passed_out';
    if (s.indexOf('draft') !== -1 || s.indexOf('ડ્રાફ્ટ') !== -1) return 'draft';
    return 'active';
  }

  function grNormAdmSource(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'opening' || s === 'parent_application' || s === 'other_school_lc' || s === 'rte_age') return s;
    if (s.indexOf('lc') !== -1) return 'other_school_lc';
    if (s.indexOf('rte') !== -1) return 'rte_age';
    if (s.indexOf('open') !== -1) return 'opening';
    return 'parent_application';
  }

  function grNormLeavingCat(raw) {
    const s = String(raw || '').trim().toLowerCase();
    if (s === 'lc_issued' || s === 'continuous_absence' || s === 'death_accidental' || s === 'dropout') return s;
    return '';
  }

  function grNormMinority(raw) {
    const s = String(raw || '').trim().toLowerCase();
    return (s === 'yes' || s === 'true' || s === '1' || s === 'હા') ? 'Yes' : 'No';
  }

  function grIsUuid(v) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || '').trim());
  }

  // Maps EITHER Offline-GR camelCase student OR Suite snake_case student into strict 52-column Postgres students row
  function mapAnyStudentToDbRow(raw, fallbackAy, classes, calc) {
    const g = function (snake, camel, fb) {
      if (raw && raw[snake] !== undefined && raw[snake] !== null && String(raw[snake]).trim() !== '') return String(raw[snake]).trim();
      if (raw && camel && raw[camel] !== undefined && raw[camel] !== null && String(raw[camel]).trim() !== '') return String(raw[camel]).trim();
      return fb !== undefined ? fb : '';
    };
    const std = grNormStd(g('standard', 'standard', '9'));
    const stream = grNormStream(g('stream', 'stream', ''), std);
    const div = grGujDigitsToEn(g('division', 'division', 'A')).toUpperCase().slice(0, 4) || 'A';
    const grNo = grGujDigitsToEn(g('gr_no', 'grNo', '')).trim();
    const ay = g('academic_year', 'academicYear', fallbackAy || '2026-27');

    const row = {
      id: grIsUuid(raw && raw.id) ? raw.id : undefined,
      gr_no: grNo,
      status: grNormStatus(g('status', 'status', 'active')),
      academic_year: ay,
      class_id: null,
      standard: std,
      stream: stream,
      division: div,
      roll_no: grGujDigitsToEn(g('roll_no', 'rollNo', '')),
      photo_path: g('photo_path', '', ''),
      full_name_gu: g('full_name_gu', 'fullNameGuj', ''),
      full_name_en: g('full_name_en', 'fullNameEng', '').toUpperCase(),
      gender: grNormGender(g('gender', 'gender', '')),
      father_name: g('father_name', 'fatherName', ''),
      dob: grNormDateIso(raw ? (raw.dob !== undefined ? raw.dob : '') : ''),
      birth_place: g('birth_place', 'birthPlace', ''),
      admission_date: grNormDateIso(raw ? (raw.admission_date !== undefined ? raw.admission_date : raw.admissionDate) : ''),
      admission_source: grNormAdmSource(g('admission_source', 'admissionSource', 'parent_application')),
      admitted_std: grGujDigitsToEn(g('admitted_std', 'admittedStd', std)).slice(0, 4) || std,
      admitted_div: grGujDigitsToEn(g('admitted_div', 'admittedDiv', div)).toUpperCase().slice(0, 4) || div,
      previous_school: g('previous_school', 'previousSchool', ''),
      native_place: g('native_place', 'nativePlace', ''),
      mother_tongue: g('mother_tongue', 'motherTongue', 'ગુજરાતી'),
      birthmark: g('birthmark', 'birthmark', ''),
      fee_exemption: g('fee_exemption', 'feeExemption', 'No'),
      aadhaar_no: grGujDigitsToEn(g('aadhaar_no', 'aadhaarNo', '')).replace(/\D/g, '').slice(0, 12),
      child_uid: grGujDigitsToEn(g('child_uid', 'childUid', '')),
      apaar_id: grGujDigitsToEn(g('apaar_id', 'apaarId', '')).replace(/\D/g, '').slice(0, 12),
      pen_id: grGujDigitsToEn(g('pen_id', 'penId', '')).replace(/\D/g, '').slice(0, 11),
      father_first_name: g('father_first_name', 'fatherFirstName', ''),
      grandfather_name: g('grandfather_name', 'grandfatherName', ''),
      father_occupation: g('father_occupation', 'fatherOccupation', ''),
      mother_full_name: g('mother_full_name', 'motherFullName', ''),
      mother_occupation: g('mother_occupation', 'motherOccupation', ''),
      contact_no: grGujDigitsToEn(g('contact_no', 'contactNo', '')).replace(/\D/g, '').slice(0, 10),
      mother_mobile: grGujDigitsToEn(g('mother_mobile', 'motherMobile', '')).replace(/\D/g, '').slice(0, 10),
      email: g('email', 'email', ''),
      address: g('address', 'address', ''),
      village_city: g('village_city', 'villageCity', ''),
      pincode: grGujDigitsToEn(g('pincode', 'pincode', '')).replace(/\D/g, '').slice(0, 6),
      category: grNormCategory(g('category', 'category', '')),
      caste: g('caste', 'caste', ''),
      sub_caste: g('sub_caste', 'subCaste', ''),
      religion: g('religion', 'religion', 'હિન્દુ'),
      minority_status: grNormMinority(g('minority_status', 'minorityStatus', 'No')),
      blood_group: g('blood_group', 'bloodGroup', '').slice(0, 6),
      height_cm: grGujDigitsToEn(g('height_cm', 'heightCm', '')),
      weight_kg: grGujDigitsToEn(g('weight_kg', 'weightKg', '')),
      bank_name: g('bank_name', 'bankName', ''),
      bank_branch: g('bank_branch', 'bankBranch', ''),
      ifsc_code: g('ifsc_code', 'ifscCode', '').toUpperCase().slice(0, 11),
      account_holder_name: g('account_holder_name', 'accountHolderName', ''),
      account_no: grGujDigitsToEn(g('account_no', 'accountNo', '')),
      ration_card_no: g('ration_card_no', 'rationCardNo', ''),
      board_seat_no: g('board_seat_no', 'boardSeatNo', '').toUpperCase(),
      board_reg_no: g('board_reg_no', 'boardRegNo', '').toUpperCase(),
      lc_no: g('lc_no', 'lcNo', ''),
      leaving_date: grNormDateIso(raw ? (raw.leaving_date !== undefined ? raw.leaving_date : raw.leavingDate) : ''),
      leaving_reason: g('leaving_reason', 'leavingReason', ''),
      leaving_category: grNormLeavingCat(g('leaving_category', 'leavingCategory', '')),
      id_card_name: g('id_card_name', 'idCardName', '').toUpperCase(),
      id_card_dob: grNormDateIso(raw ? (raw.id_card_dob !== undefined ? raw.id_card_dob : raw.idCardDob) : ''),
      bpl_status: (function (v) {
        const u = String(v || '').trim().toUpperCase();
        return (u === 'BPL' || u === 'AAY') ? u : 'None';
      })(g('bpl_status', 'bplStatus', 'None')),
      ncc_nss: (function (v) {
        const u = String(v || '').trim().toLowerCase();
        if (u === 'ncc') return 'NCC';
        if (u === 'nss') return 'NSS';
        if (u.indexOf('scout') !== -1 || u.indexOf('ગાઈડ') !== -1) return 'Scouts';
        return 'None';
      })(g('ncc_nss', 'nccNss', 'None')),
      free_bicycle: grNormMinority(g('free_bicycle', 'freeBicycle', 'No')),
      prev_year_attendance: grGujDigitsToEn(g('prev_year_attendance', 'prevYearAttendance', '')),
      prev_year_pct: grGujDigitsToEn(g('prev_year_pct', 'prevYearPct', '')).replace(/%/g, '').trim()
    };
    return sanitizeStudentWithExtras(row, classes || [], calc);
  }

  /* ---------- 1. DEDICATED GR-ONLY JSON BACKUP (WITH STUDENT PHOTOS) ---------- */
  async function runGrOnlyBackup(st, isGu) {
    const students = st.students || [];
    if (!students.length) {
      global.SS_UI.showToast(isGu ? 'બેકઅપ લેવા માટે GR માં હજુ કોઈ વિદ્યાર્થી નથી.' : 'No GR students to back up yet.', 'error');
      return;
    }
    const photosMap = {};
    if (global.SS_PHOTOS) {
      for (let i = 0; i < students.length; i++) {
        const s = students[i];
        if (s.photo_path) {
          try {
            const url = await global.SS_PHOTOS.getAssetDataUrl(s.photo_path);
            if (url && url.indexOf('data:image/') === 0) photosMap[s.photo_path] = url;
          } catch (e) { /* skip unreachable photo */ }
        }
      }
    }
    const exportedAt = new Date().toISOString();
    const payload = {
      format: 'ss_suite_gr_backup_v1',
      version: 1,
      exportedAt: exportedAt,
      udiseCode: (st.school && st.school.udise_code) || 'Local',
      academicYear: (st.school && st.school.academic_year) || '2026-27',
      students: students,
      tarij_overrides: st.tarij_overrides || [],
      gr_divyang: st.gr_divyang || [],
      photos: photosMap
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'GR_Backup_' + payload.udiseCode + '_' + exportedAt.slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    global.SS_UI.showToast(
      isGu
        ? ('💾 GR બેકઅપ ડાઉનલોડ થયો! (' + students.length + ' વિદ્યાર્થીઓ, ' + Object.keys(photosMap).length + ' ફોટા)')
        : ('💾 GR Backup downloaded! (' + students.length + ' students, ' + Object.keys(photosMap).length + ' photos)'),
      'success'
    );
  }

  /* ---------- 2. GR RESTORE / IMPORT MODAL (SUPPORTS SUITE GR JSON + OFFLINE GR JSON) ---------- */
  function openGrRestoreModal(st, isGu, rootContainer) {
    const calc = getCalc();
    const { esc } = global.SS_I18N;
    let parsedBundle = null;

    const body = '<div class="stack-md">' +
      '<div class="sub-box stack-sm">' +
        '<div style="font-weight:700;font-size:13px;color:var(--navy-800);">' + (isGu ? '📂 GR બેકઅપ JSON ફાઇલ પસંદ કરો' : '📂 Select GR Backup JSON File') + '</div>' +
        '<div class="field-hint">' + (isGu ? 'આ ટૂલ બંને ફોર્મેટ ઓળખે છે: (૧) આ એપનો "GR બેકઅપ JSON" અને (૨) અગાઉના "Offline GR Webapp" નો JSON બેકઅપ. સ્ટાફ, હિસાબ, SMC કે OMR ડેટા બિલકુલ બદલાશે નહીં.' : 'Auto-detects both: (1) Suite GR Backup JSON and (2) Standalone Offline GR Webapp JSON backup. Never alters Staff, Finance, SMC, or OMR modules.') + '</div>' +
        '<input type="file" id="gr-res-file" accept=".json,application/json" class="input-control" />' +
      '</div>' +
      '<div id="gr-res-preview" class="sub-box" style="display:none;"></div>' +
      '<div id="gr-res-opts" class="stack-sm" style="display:none;">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'ડુપ્લિકેટ GR નંબર માટે નિયમ' : 'Duplicate GR No. Handling') + '</label>' +
          '<select id="gr-res-dup" class="select-control">' +
            '<option value="skip">' + (isGu ? 'પહેલેથી રહેલા GR નંબર છોડી દો (Safe Merge — ભલામણ)' : 'Skip existing GR Numbers (Safe Merge — Recommended)') + '</option>' +
            '<option value="overwrite">' + (isGu ? 'મેચ થતા GR નંબર અપડેટ કરો (Overwrite Matching GR)' : 'Update / Overwrite matching GR Numbers') + '</option>' +
          '</select>' +
        '</div>' +
        '<label class="check-pill"><input type="checkbox" id="gr-res-skipsamp" checked /> ' + (isGu ? 'નમૂના વિદ્યાર્થીઓ (isSample) છોડી દો' : 'Skip demo sample students (isSample)') + '</label>' +
        '<label class="check-pill"><input type="checkbox" id="gr-res-photos" checked /> ' + (isGu ? 'બેકઅપમાં રહેલા વિદ્યાર્થી ફોટા પણ રિસ્ટોર કરો' : 'Restore embedded student photos (JPEG/PNG)') + '</label>' +
        '<label class="check-pill"><input type="checkbox" id="gr-res-tarij" checked /> ' + (isGu ? 'GR તારીજ ઓવરરાઈડ પણ રિસ્ટોર કરો' : 'Import GR Tarij overrides as well') + '</label>' +
      '</div>' +
    '</div>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="gr-res-run" class="btn btn-teal btn-sm" disabled>📤 ' + (isGu ? 'GR રિસ્ટોર & સિંક કરો' : 'Restore GR & Sync') + '</button>';
    global.SS_UI.openModal(isGu ? '📤 GR રિસ્ટોર અને Offline GR JSON આયાત' : '📤 GR Restore & Offline GR JSON Import', body, foot);

    document.getElementById('gr-res-file').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function (ev) {
        try {
          const json = JSON.parse(ev.target.result);
          const rawStudents = Array.isArray(json) ? json : (Array.isArray(json.students) ? json.students : null);
          if (!rawStudents) {
            throw new Error('No students array found');
          }
          const isOfflineGr = Boolean(
            (json && json.settings && json.settings.schoolNameGuj !== undefined) ||
            rawStudents.some(function (s) { return s && (s.fullNameGuj !== undefined || s.grNo !== undefined); })
          );
          const sampleCnt = rawStudents.filter(function (s) { return s && s.isSample === true; }).length;
          const realPhotoCnt = rawStudents.filter(function (s) {
            const p = s && s.photo;
            return typeof p === 'string' && /^data:image\/(jpeg|jpg|png|webp)/i.test(p);
          }).length + (json && json.photos ? Object.keys(json.photos).length : 0);

          parsedBundle = { json: json, students: rawStudents, isOfflineGr: isOfflineGr };
          const prev = document.getElementById('gr-res-preview');
          const opts = document.getElementById('gr-res-opts');
          const runBtn = document.getElementById('gr-res-run');

          prev.style.display = 'block';
          opts.style.display = 'flex';
          runBtn.disabled = false;

          const fmtLabel = isOfflineGr
            ? (isGu ? 'Offline GR Webapp JSON બેકઅપ (ઓટો-મેપિંગ તૈયાર)' : 'Offline GR Webapp JSON Backup (Auto-Mapping Ready)')
            : (isGu ? 'School Suite GR JSON બેકઅપ' : 'School Suite GR JSON Backup');

          prev.innerHTML =
            '<div style="font-weight:700;color:var(--success-700);margin-bottom:4px;">✅ ' + esc(fmtLabel) + '</div>' +
            '<div style="font-size:12.5px;color:var(--navy-800);">' +
              (isGu ? 'કુલ વિદ્યાર્થીઓ: ' : 'Total Students: ') + '<strong>' + rawStudents.length + '</strong>' +
              (sampleCnt ? (' • ' + (isGu ? 'નમૂના ડેટા: ' : 'Samples: ') + '<strong>' + sampleCnt + '</strong>') : '') +
              ' • ' + (isGu ? 'ફોટા મળ્યા: ' : 'Photos found: ') + '<strong>' + realPhotoCnt + '</strong>' +
            '</div>';
        } catch (err) {
          parsedBundle = null;
          document.getElementById('gr-res-preview').style.display = 'block';
          document.getElementById('gr-res-preview').innerHTML = '<span style="color:var(--danger-700);font-weight:600;">❌ ' + (isGu ? 'અમાન્ય JSON ફાઇલ છે — students યાદી મળી નથી.' : 'Invalid JSON file — no students array found.') + '</span>';
          document.getElementById('gr-res-opts').style.display = 'none';
          document.getElementById('gr-res-run').disabled = true;
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('gr-res-run').addEventListener('click', async function () {
      if (!parsedBundle) return;
      const runBtn = document.getElementById('gr-res-run');
      runBtn.disabled = true;
      runBtn.textContent = isGu ? '⏳ રિસ્ટોર થઈ રહ્યું છે...' : '⏳ Restoring...';

      try {
        const curState = global.SS_STORE.getState();
        const ay = (curState.school && curState.school.academic_year) || '2026-27';
        const classes = curState.classes || [];
        const dupMode = document.getElementById('gr-res-dup').value;
        const skipSamples = Boolean(document.getElementById('gr-res-skipsamp').checked);
        const doPhotos = Boolean(document.getElementById('gr-res-photos').checked);
        const doTarij = Boolean(document.getElementById('gr-res-tarij').checked);

        const existingByGr = {};
        let maxGrNum = 0;
        (curState.students || []).forEach(function (s) {
          const g = String(s.gr_no || '').trim();
          if (g) existingByGr[g] = s;
          const n = parseInt(g, 10);
          if (Number.isFinite(n) && n > maxGrNum) maxGrNum = n;
        });

        const photosDict = (parsedBundle.json && parsedBundle.json.photos && typeof parsedBundle.json.photos === 'object') ? parsedBundle.json.photos : {};
        const seenInBatch = new Set();
        let added = 0, updated = 0, skipped = 0, photoSaved = 0;

        for (let i = 0; i < parsedBundle.students.length; i++) {
          const raw = parsedBundle.students[i];
          if (!raw || typeof raw !== 'object') { skipped++; continue; }
          if (skipSamples && raw.isSample === true) { skipped++; continue; }

          const mapped = mapAnyStudentToDbRow(raw, ay, classes, calc);
          if (!mapped.gr_no) {
            maxGrNum++;
            mapped.gr_no = String(maxGrNum);
          }
          if (seenInBatch.has(mapped.gr_no)) { skipped++; continue; }
          seenInBatch.add(mapped.gr_no);

          const ex = existingByGr[mapped.gr_no];
          if (ex && dupMode === 'skip') { skipped++; continue; }

          const targetId = ex ? ex.id : (mapped.id || global.SS_STORE.genUuid());
          mapped.id = targetId;

          // Restore real student photo (JPEG/PNG/WEBP — skip SVG placeholder avatars)
          if (doPhotos && global.SS_PHOTOS) {
            let photoDataUrl = '';
            if (typeof raw.photo === 'string' && /^data:image\/(jpeg|jpg|png|webp)/i.test(raw.photo)) {
              photoDataUrl = raw.photo;
            } else if (raw.photo_path && typeof photosDict[raw.photo_path] === 'string' && /^data:image\/(jpeg|jpg|png|webp)/i.test(photosDict[raw.photo_path])) {
              photoDataUrl = photosDict[raw.photo_path];
            }
            if (photoDataUrl) {
              try {
                mapped.photo_path = await global.SS_PHOTOS.saveAsset('students/' + targetId + '.jpg', photoDataUrl);
                photoSaved++;
              } catch (pe) { mapped.photo_path = ex ? (ex.photo_path || '') : ''; }
            } else if (ex) {
              mapped.photo_path = ex.photo_path || '';
            } else {
              mapped.photo_path = '';
            }
          } else {
            mapped.photo_path = ex ? (ex.photo_path || '') : '';
          }

          global.SS_STORE.upsertRow('students', mapped);
          existingByGr[mapped.gr_no] = mapped;
          if (ex) updated++; else added++;
        }

        // Restore Tarij Overrides (supports Offline GR object map & Suite array)
        if (doTarij && parsedBundle.json) {
          const exTarijByYr = {};
          (curState.tarij_overrides || []).forEach(function (o) { exTarijByYr[o.academic_year] = o; });

          if (Array.isArray(parsedBundle.json.tarij_overrides)) {
            parsedBundle.json.tarij_overrides.forEach(function (o) {
              if (!o || !o.academic_year) return;
              const exO = exTarijByYr[o.academic_year];
              global.SS_STORE.upsertRow('tarij_overrides', {
                id: exO ? exO.id : undefined,
                academic_year: String(o.academic_year),
                cutoff_mode: o.cutoff_mode === 'today' ? 'today' : 'july31',
                row_overrides: (o.row_overrides && typeof o.row_overrides === 'object') ? o.row_overrides : {},
                remarks: String(o.remarks || '')
              });
            });
          } else if (parsedBundle.json.tarijOverrides && typeof parsedBundle.json.tarijOverrides === 'object') {
            Object.keys(parsedBundle.json.tarijOverrides).forEach(function (yrKey) {
              const o = parsedBundle.json.tarijOverrides[yrKey];
              if (!o || typeof o !== 'object') return;
              const exO = exTarijByYr[yrKey];
              global.SS_STORE.upsertRow('tarij_overrides', {
                id: exO ? exO.id : undefined,
                academic_year: String(yrKey),
                cutoff_mode: o.cutoffMode === 'today' ? 'today' : 'july31',
                row_overrides: (o.rowOverrides && typeof o.rowOverrides === 'object') ? o.rowOverrides : {},
                remarks: String(o.remarks || '')
              });
            });
          }
        }

        // Restore gr_divyang if present in Suite GR backup
        if (parsedBundle.json && Array.isArray(parsedBundle.json.gr_divyang)) {
          const freshStus = global.SS_STORE.getState().students || [];
          const validIds = new Set(freshStus.map(function (s) { return s.id; }));
          parsedBundle.json.gr_divyang.forEach(function (d) {
            if (d && d.student_id && validIds.has(d.student_id)) {
              global.SS_STORE.upsertRow('gr_divyang', d);
            }
          });
        }

        if (typeof global.SS_STORE.flushPendingOps === 'function') {
          await global.SS_STORE.flushPendingOps();
        }
        global.SS_UI.closeModal();
        global.SS_UI.showToast(
          isGu
            ? ('✅ GR રિસ્ટોર પૂર્ણ! નવા ઉમેરાયા: ' + added + ' • અપડેટ: ' + updated + ' • છોડેલ: ' + skipped + (photoSaved ? (' • ફોટા: ' + photoSaved) : ''))
            : ('✅ GR Restored! Added: ' + added + ', Updated: ' + updated + ', Skipped: ' + skipped + (photoSaved ? (', Photos: ' + photoSaved) : '')),
          'success'
        );
        render(rootContainer);
      } catch (err) {
        runBtn.disabled = false;
        runBtn.textContent = isGu ? '📤 GR રિસ્ટોર & સિંક કરો' : '📤 Restore GR & Sync';
        global.SS_UI.showToast(isGu ? 'રિસ્ટોર કરવામાં ભૂલ આવી.' : 'GR restore failed.', 'error');
      }
    });
  }

  /* ---------- 3. BULK STUDENT ADD VIA FILLED SAMPLE EXCEL (.XLSX) ---------- */
  function openGrBulkExcelModal(st, isGu, rootContainer) {
    const calc = getCalc();
    const { esc } = global.SS_I18N;
    const ay = (st.school && st.school.academic_year) || '2026-27';
    let parsedRows = [];

    const body = '<div class="stack-md">' +
      '<div class="sub-box stack-sm">' +
        '<div style="font-weight:700;font-size:13px;color:var(--navy-800);">' + (isGu ? 'સ્ટેપ ૧: ભરેલો નમૂના Excel (.xlsx) ડાઉનલોડ કરો' : 'Step 1: Download Filled Sample Excel (.xlsx)') + '</div>' +
        '<div class="field-hint">' + (isGu ? 'આ Excel માં 3 ભરેલા ઉદાહરણ વિદ્યાર્થીઓ (ધો. 9, 10, 11) અને બીજી શીટમાં ગુજરાતી સૂચનાઓ આપેલ છે. ઉદાહરણ હટાવી તમારા વિદ્યાર્થીઓની યાદી ભરો.' : 'Includes 3 pre-filled sample rows (Std 9, 10, 11) + bilingual guide sheet. Replace sample rows with your school students and upload below.') + '</div>' +
        '<div><button type="button" id="gr-xl-tpl" class="btn btn-soft btn-sm">📥 ' + (isGu ? 'ભરેલો નમૂના Excel ડાઉનલોડ (.xlsx)' : 'Download Filled Sample Excel (.xlsx)') + '</button></div>' +
      '</div>' +
      '<div class="sub-box stack-sm">' +
        '<div style="font-weight:700;font-size:13px;color:var(--navy-800);">' + (isGu ? 'સ્ટેપ ૨: ભરેલી Excel (.xlsx / .csv) ફાઇલ અપલોડ કરો' : 'Step 2: Upload Filled Excel / CSV File') + '</div>' +
        '<input type="file" id="gr-xl-file" accept=".xlsx,.xls,.csv" class="input-control" />' +
        '<div id="gr-xl-preview" class="field-hint">' + (isGu ? 'ફાઇલ પસંદ કરતા જ અહીં વિદ્યાર્થીઓની યાદી અને ચકાસણી દેખાશે...' : 'Upload file to preview students & validate columns...') + '</div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'ડુપ્લિકેટ GR નંબર નિયમ' : 'Duplicate GR No. Handling') + '</label>' +
          '<select id="gr-xl-dup" class="select-control">' +
            '<option value="skip">' + (isGu ? 'પહેલેથી રહેલ GR છોડી દો (Safe Merge)' : 'Skip existing GR Numbers (Safe Merge)') + '</option>' +
            '<option value="overwrite">' + (isGu ? 'મેચ થતા GR અપડેટ કરો' : 'Update existing GR Numbers') + '</option>' +
          '</select>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (isGu ? 'ખાલી GR નંબર હોય તો?' : 'If GR No. is Blank') + '</label>' +
          '<select id="gr-xl-autogr" class="select-control">' +
            '<option value="auto">' + (isGu ? 'આપમેળે આગળનો GR નંબર આપો' : 'Auto-assign next sequential GR No.') + '</option>' +
            '<option value="skip">' + (isGu ? 'GR વગરની હરોળ છોડી દો' : 'Skip rows without GR No.') + '</option>' +
          '</select>' +
        '</div>' +
      '</div>' +
    '</div>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="gr-xl-import" class="btn btn-teal btn-sm" disabled>📥 ' + (isGu ? 'તમામ વિદ્યાર્થીઓ GR માં ઉમેરો' : 'Import All Students to GR') + '</button>';
    global.SS_UI.openModal(isGu ? '📥 બલ્ક વિદ્યાર્થી ઉમેરો (Filled Sample Excel)' : '📥 Bulk Student Add via Filled Sample Excel', body, foot);

    // Step 1: Download Filled Sample Excel (.xlsx)
    document.getElementById('gr-xl-tpl').addEventListener('click', function () {
      if (!global.XLSX) {
        global.SS_UI.showToast(isGu ? 'Excel લાઇબ્રેરી લોડ થઈ નથી.' : 'XLSX library not loaded.', 'error');
        return;
      }
      const nextGr = parseInt(calc.analyzeGrAndDuplicates(st.students || [], '', '', '').nextGrNo, 10) || 1001;
      const sampleRows = [
        {
          'GR No': String(nextGr),
          'Full Name (Gujarati)': 'પટેલ આરવ રાજેશભાઈ',
          'Full Name (English)': 'PATEL AARAV RAJESHBHAI',
          'Standard': '9',
          'Division': 'A',
          'Stream': '',
          'Roll No': '1',
          'Gender': 'Boy',
          "Father's Name": 'રાજેશભાઈ મગનભાઈ પટેલ',
          'DOB (YYYY-MM-DD)': '2012-08-15',
          'Admission Date (YYYY-MM-DD)': '2026-06-15',
          'Admission Source': 'other_school_lc',
          'Admitted Std': '9',
          'Previous School': 'સરકારી પ્રાથમિક શાળા, પાલનપુર',
          'Birthplace': 'પાલનપુર',
          'Native Place': 'પાલનપુર',
          'Mother Tongue': 'ગુજરાતી',
          'Category': 'GEN',
          'Caste': 'પાટીદાર',
          'Sub-caste': 'પટેલ',
          'Religion': 'હિન્દુ',
          'Minority': 'No',
          'Blood Group': 'B+',
          'Contact Mobile': '9800000001',
          "Mother's Mobile": '',
          "Mother's Full Name": 'હેતલબેન રાજેશભાઈ પટેલ',
          "Father's Occupation": 'ખેતી',
          'Address': 'મેઈન બજાર, મુ.પો. પાલનપુર',
          'Village / City': 'પાલનપુર',
          'Pincode': '385001',
          'Child UID': '',
          'APAAR ID': '',
          'PEN ID': '',
          '12-Digit ID': '',
          'Bank Name': 'State Bank of India',
          'Bank Branch': 'Palanpur Main',
          'IFSC Code': 'SBIN0000443',
          'Account Holder': 'PATEL AARAV RAJESHBHAI',
          'Account No': '',
          'Ration Card No': '',
          'Board Seat No': '',
          'Board Reg No': '',
          'Name as per Official ID': 'PATEL AARAV RAJESHBHAI',
          'DOB as per Official ID (YYYY-MM-DD)': '',
          'BPL / AAY': 'None',
          'NCC / NSS / Scouts': 'None',
          'Free Bicycle': 'No',
          'Prev Year Attendance': '198/220',
          'Prev Year Result %': '78.5',
          'Status': 'active'
        },
        {
          'GR No': String(nextGr + 1),
          'Full Name (Gujarati)': 'પરમાર કાવ્યા મહેશભાઈ',
          'Full Name (English)': 'PARMAR KAVYA MAHESHBHAI',
          'Standard': '10',
          'Division': 'A',
          'Stream': '',
          'Roll No': '1',
          'Gender': 'Girl',
          "Father's Name": 'મહેશભાઈ કાનજીભાઈ પરમાર',
          'DOB (YYYY-MM-DD)': '2011-03-22',
          'Admission Date (YYYY-MM-DD)': '2025-06-18',
          'Admission Source': 'opening',
          'Admitted Std': '9',
          'Previous School': 'તાલુકા શાળા નં. ૧',
          'Birthplace': 'થરાદ',
          'Native Place': 'થરાદ',
          'Mother Tongue': 'ગુજરાતી',
          'Category': 'SC',
          'Caste': 'રોહિત',
          'Sub-caste': 'પરમાર',
          'Religion': 'હિન્દુ',
          'Minority': 'No',
          'Blood Group': 'O+',
          'Contact Mobile': '9800000002',
          "Mother's Mobile": '',
          "Mother's Full Name": 'ગીતાબેન મહેશભાઈ પરમાર',
          "Father's Occupation": 'નોકરી',
          'Address': 'અંબિકા નગર, થરાદ',
          'Village / City': 'થરાદ',
          'Pincode': '385565',
          'Child UID': '',
          'APAAR ID': '',
          'PEN ID': '',
          '12-Digit ID': '',
          'Bank Name': 'Bank of Baroda',
          'Bank Branch': 'Tharad',
          'IFSC Code': 'BARB0THARAD',
          'Account Holder': 'PARMAR KAVYA MAHESHBHAI',
          'Account No': '',
          'Ration Card No': '',
          'Board Seat No': '',
          'Board Reg No': '',
          'Name as per Official ID': 'PARMAR KAVYA MAHESHBHAI',
          'DOB as per Official ID (YYYY-MM-DD)': '',
          'BPL / AAY': 'BPL',
          'NCC / NSS / Scouts': 'Scouts',
          'Free Bicycle': 'Yes',
          'Prev Year Attendance': '205/220',
          'Prev Year Result %': '82.0',
          'Status': 'active'
        },
        {
          'GR No': String(nextGr + 2),
          'Full Name (Gujarati)': 'ઠાકોર દિયા નરેશજી',
          'Full Name (English)': 'THAKOR DIYA NARESHJI',
          'Standard': '11',
          'Division': 'A',
          'Stream': 'Science',
          'Roll No': '1',
          'Gender': 'Girl',
          "Father's Name": 'નરેશજી બળવંતજી ઠાકોર',
          'DOB (YYYY-MM-DD)': '2010-11-05',
          'Admission Date (YYYY-MM-DD)': '2026-06-20',
          'Admission Source': 'parent_application',
          'Admitted Std': '11',
          'Previous School': 'સરકારી માધ્યમિક શાળા',
          'Birthplace': 'ડીસા',
          'Native Place': 'ડીસા',
          'Mother Tongue': 'ગુજરાતી',
          'Category': 'OBC',
          'Caste': 'ઠાકોર',
          'Sub-caste': 'ઠાકોર',
          'Religion': 'હિન્દુ',
          'Minority': 'No',
          'Blood Group': 'A+',
          'Contact Mobile': '9800000003',
          "Mother's Mobile": '',
          "Mother's Full Name": 'સીતાબેન નરેશજી ઠાકોર',
          "Father's Occupation": 'વેપાર',
          'Address': 'ગાયત્રી સોસાયટી, ડીસા',
          'Village / City': 'ડીસા',
          'Pincode': '385535',
          'Child UID': '',
          'APAAR ID': '',
          'PEN ID': '',
          '12-Digit ID': '',
          'Bank Name': 'State Bank of India',
          'Bank Branch': 'Deesa',
          'IFSC Code': '',
          'Account Holder': 'THAKOR DIYA NARESHJI',
          'Account No': '',
          'Ration Card No': '',
          'Board Seat No': '',
          'Board Reg No': '',
          'Name as per Official ID': 'THAKOR DIYA NARESHJI',
          'DOB as per Official ID (YYYY-MM-DD)': '',
          'BPL / AAY': 'None',
          'NCC / NSS / Scouts': 'NSS',
          'Free Bicycle': 'No',
          'Prev Year Attendance': '210/225',
          'Prev Year Result %': '86.4',
          'Status': 'active'
        }
      ];

      const guideRows = [
        { Column: 'GR No', Required: 'Recommended', Allowed_Format: 'Numeric or text (e.g., 2401). Blank rows can auto-number.' },
        { Column: 'Full Name (Gujarati) & (English)', Required: 'Yes', Allowed_Format: 'Student full name in Gujarati and CAPITAL English' },
        { Column: 'Standard', Required: 'Yes', Allowed_Format: '9, 10, 11, or 12' },
        { Column: 'Division', Required: 'Yes', Allowed_Format: 'A, B, C...' },
        { Column: 'Stream', Required: 'Std 11–12 only', Allowed_Format: 'Arts, Commerce, or Science (leave blank for Std 9–10)' },
        { Column: 'Gender', Required: 'Yes', Allowed_Format: 'Boy / Girl (or કુમાર / કન્યા)' },
        { Column: 'DOB & Admission Date', Required: 'Yes', Allowed_Format: 'YYYY-MM-DD or DD/MM/YYYY (e.g., 15/08/2012)' },
        { Column: 'Category', Required: 'Yes', Allowed_Format: 'SC, ST, OBC, or GEN' },
        { Column: 'Status', Required: 'Optional', Allowed_Format: 'active (default), draft, lc_issued, passed_out. Incomplete rows auto-save as draft.' }
      ];

      const wb = global.XLSX.utils.book_new();
      const ws1 = global.XLSX.utils.json_to_sheet(sampleRows);
      const ws2 = global.XLSX.utils.json_to_sheet(guideRows);
      global.XLSX.utils.book_append_sheet(wb, ws1, 'Students_Import');
      global.XLSX.utils.book_append_sheet(wb, ws2, 'Instructions');
      global.XLSX.writeFile(wb, 'GR_Bulk_Student_Import_Sample.xlsx');
      global.SS_UI.showToast(isGu ? '📥 ભરેલો નમૂના Excel ડાઉનલોડ થયો!' : '📥 Filled Sample Excel downloaded!', 'success');
    });

    function pickXl(row, aliases) {
      const keys = Object.keys(row || {});
      for (let i = 0; i < aliases.length; i++) {
        const want = aliases[i].toLowerCase();
        const exact = keys.find(function (k) { return k.trim().toLowerCase() === want; });
        if (exact && row[exact] !== undefined && row[exact] !== null && String(row[exact]).trim() !== '') return row[exact];
      }
      for (let i = 0; i < aliases.length; i++) {
        const want = aliases[i].toLowerCase();
        const part = keys.find(function (k) { return k.trim().toLowerCase().indexOf(want) !== -1; });
        if (part && row[part] !== undefined && row[part] !== null && String(row[part]).trim() !== '') return row[part];
      }
      return '';
    }

    // Step 2: Upload & Preview Excel
    document.getElementById('gr-xl-file').addEventListener('change', function (e) {
      const file = e.target.files && e.target.files[0];
      if (!file || !global.XLSX) return;
      const reader = new FileReader();
      reader.onload = function (ev) {
        try {
          const wb = global.XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
          const sheetName = wb.SheetNames.find(function (n) { return /student|master|register|gr/i.test(n); }) || wb.SheetNames[0];
          const ws = wb.Sheets[sheetName];
          const rawRows = global.XLSX.utils.sheet_to_json(ws, { defval: '' });

          parsedRows = rawRows.map(function (r) {
            const nameGu = String(pickXl(r, ['full name (gujarati)', 'full_name_gu', 'નામ (ગુજરાતી)', 'વિદ્યાર્થીનું નામ', 'student name']) || '').trim();
            const nameEn = String(pickXl(r, ['full name (english)', 'full_name_en', 'નામ (અંગ્રેજી)', 'english name']) || '').trim();
            const grVal = String(pickXl(r, ['gr no', 'gr_no', 'gr', 'જી.આર', 'જનરલ રજીસ્ટર']) || '').trim();
            if (!nameGu && !nameEn && !grVal) return null;

            const candidate = {
              gr_no: grVal,
              status: pickXl(r, ['status', 'સ્થિતિ']) || 'active',
              academic_year: ay,
              standard: pickXl(r, ['standard', 'std', 'ધોરણ']) || '9',
              division: pickXl(r, ['division', 'div', 'વર્ગ']) || 'A',
              stream: pickXl(r, ['stream', 'પ્રવાહ']),
              roll_no: pickXl(r, ['roll no', 'roll_no', 'રોલ']),
              gender: pickXl(r, ['gender', 'જાતિ', 'કુમાર/કન્યા']),
              full_name_gu: nameGu || nameEn,
              full_name_en: (nameEn || nameGu).toUpperCase(),
              father_name: pickXl(r, ["father's name", 'father name', 'father_name', 'પિતાનું નામ']),
              dob: pickXl(r, ['dob (yyyy-mm-dd)', 'dob', 'date of birth', 'જન્મ તારીખ']),
              birth_place: pickXl(r, ['birthplace', 'birth place', 'birth_place', 'જન્મ સ્થળ']),
              admission_date: pickXl(r, ['admission date (yyyy-mm-dd)', 'admission date', 'admission_date', 'પ્રવેશ તારીખ']),
              admission_source: pickXl(r, ['admission source', 'admission_source', 'પ્રવેશ પ્રકાર']),
              admitted_std: pickXl(r, ['admitted std', 'admitted_std', 'પ્રવેશ ધોરણ']),
              admitted_div: pickXl(r, ['admitted div', 'admitted_div']),
              previous_school: pickXl(r, ['previous school', 'previous_school', 'અગાઉની શાળા']),
              native_place: pickXl(r, ['native place', 'native_place', 'મૂળ વતન']),
              mother_tongue: pickXl(r, ['mother tongue', 'mother_tongue', 'માતૃભાષા']) || 'ગુજરાતી',
              birthmark: pickXl(r, ['birthmark', 'ઓળખ']),
              fee_exemption: pickXl(r, ['fee exemption', 'fee_exemption']) || 'No',
              aadhaar_no: pickXl(r, ['aadhaar no', 'aadhaar', 'aadhaar_no', '12-digit id', 'આધાર']),
              child_uid: pickXl(r, ['child uid', 'child_uid', 'ચાઈલ્ડ']),
              apaar_id: pickXl(r, ['apaar / abc id', 'apaar id', 'apaar_id', 'apaar']),
              pen_id: pickXl(r, ['pen id', 'pen_id', 'pen']),
              father_first_name: pickXl(r, ["father's first name", 'father_first_name']),
              grandfather_name: pickXl(r, ["grandfather's name", 'grandfather_name', 'દાદાનું નામ']),
              father_occupation: pickXl(r, ["father's occupation", 'father_occupation', 'પિતાનો વ્યવસાય']),
              mother_full_name: pickXl(r, ["mother's full name", 'mother full name', 'mother_full_name', 'માતાનું નામ']),
              mother_occupation: pickXl(r, ["mother's occupation", 'mother_occupation']),
              contact_no: pickXl(r, ['contact mobile', 'contact no', 'contact_no', 'mobile', 'મોબાઇલ']),
              mother_mobile: pickXl(r, ["mother's mobile", 'mother_mobile']),
              email: pickXl(r, ['email', 'ઈમેલ']),
              address: pickXl(r, ['address', 'સરનામું']),
              village_city: pickXl(r, ['village / city', 'village', 'village_city', 'ગામ']),
              pincode: pickXl(r, ['pincode', 'પિનકોડ']),
              category: pickXl(r, ['category', 'કેટેગરી']),
              caste: pickXl(r, ['caste', 'જ્ઞાતિ']),
              sub_caste: pickXl(r, ['sub-caste', 'sub_caste', 'પેટા જ્ઞાતિ']),
              religion: pickXl(r, ['religion', 'ધર્મ']) || 'હિન્દુ',
              minority_status: pickXl(r, ['minority', 'minority_status', 'લઘુમતી']) || 'No',
              blood_group: pickXl(r, ['blood group', 'blood_group', 'બ્લડ']),
              height_cm: pickXl(r, ['height (cm)', 'height_cm']),
              weight_kg: pickXl(r, ['weight (kg)', 'weight_kg']),
              bank_name: pickXl(r, ['bank name', 'bank_name', 'બેંક']),
              bank_branch: pickXl(r, ['bank branch', 'bank_branch', 'શાખા']),
              ifsc_code: pickXl(r, ['ifsc code', 'ifsc', 'ifsc_code']),
              account_holder_name: pickXl(r, ['account holder', 'account_holder_name']),
              account_no: pickXl(r, ['account no', 'account_no', 'ખાતા નંબર']),
              ration_card_no: pickXl(r, ['ration card no', 'ration_card_no', 'રેશન']),
              board_seat_no: pickXl(r, ['board seat no', 'board_seat_no']),
              board_reg_no: pickXl(r, ['board reg no', 'board_reg_no']),
              lc_no: pickXl(r, ['lc no', 'lc_no']),
              leaving_date: pickXl(r, ['leaving date', 'leaving_date']),
              leaving_reason: pickXl(r, ['leaving reason', 'leaving_reason']),
              id_card_name: pickXl(r, ['name as per official id', 'id_card_name', 'aadhaar name', 'આધાર મુજબ નામ', 'ઓળખ કાર્ડ મુજબ નામ']),
              id_card_dob: pickXl(r, ['dob as per official id', 'id_card_dob', 'aadhaar dob', 'id dob', 'આધાર મુજબ જન્મ તારીખ', 'ઓળખ કાર્ડ મુજબ જન્મ તારીખ']),
              bpl_status: pickXl(r, ['bpl / aay', 'bpl_status', 'bpl']),
              ncc_nss: pickXl(r, ['ncc / nss / scouts', 'ncc_nss', 'ncc', 'nss']),
              free_bicycle: pickXl(r, ['free bicycle', 'free_bicycle', 'સાયકલ']),
              prev_year_attendance: pickXl(r, ['prev year attendance', 'prev_year_attendance', 'ગત વર્ષ હાજરી']),
              prev_year_pct: pickXl(r, ['prev year result %', 'prev_year_pct', 'ગત વર્ષ પરિણામ'])
            };

            const mapped = mapAnyStudentToDbRow(candidate, ay, st.classes || [], calc);
            const comp = calc.getMandatoryCompletion(mapped);
            if (mapped.status === 'active' && !comp.isComplete) {
              mapped.status = 'draft';
            }
            return mapped;
          }).filter(Boolean);

          const prevEl = document.getElementById('gr-xl-preview');
          const impBtn = document.getElementById('gr-xl-import');
          if (!parsedRows.length) {
            prevEl.innerHTML = '<span style="color:var(--danger-700);font-weight:600;">❌ ' + (isGu ? 'કોઈ માન્ય વિદ્યાર્થી મળ્યો નથી. કૃપા કરીને નમૂના Excel કોલમ તપાસો.' : 'No valid student rows found. Check sample Excel headers.') + '</span>';
            impBtn.disabled = true;
            return;
          }
          const activeReady = parsedRows.filter(function (r) { return r.status === 'active'; }).length;
          const draftReady = parsedRows.filter(function (r) { return r.status === 'draft'; }).length;
          prevEl.innerHTML =
            '<div style="font-weight:700;color:var(--success-700);margin-bottom:4px;">✅ ' + parsedRows.length + (isGu ? ' વિદ્યાર્થીઓ મળ્યા (' + activeReady + ' ચાલુ • ' + draftReady + ' ડ્રાફ્ટ):' : ' students parsed (' + activeReady + ' Active • ' + draftReady + ' Draft):') + '</div>' +
            '<div style="max-height:140px;overflow-y:auto;font-size:12px;">' +
              parsedRows.slice(0, 10).map(function (r, idx) {
                return '<div>' + (idx + 1) + '. <strong>GR ' + esc(r.gr_no || 'AUTO') + '</strong> — ' + esc(r.full_name_gu || r.full_name_en) + ' (' + esc(r.standard + '-' + r.division) + ', ' + esc(r.gender || '—') + ', ' + esc(r.category || '—') + ') [' + esc(r.status) + ']</div>';
              }).join('') +
              (parsedRows.length > 10 ? ('<div>... +' + (parsedRows.length - 10) + ' more</div>') : '') +
            '</div>';
          impBtn.disabled = false;
        } catch (err) {
          global.SS_UI.showToast(isGu ? 'Excel ફાઇલ વાંચવામાં ભૂલ આવી.' : 'Failed to parse Excel file.', 'error');
        }
      };
      reader.readAsArrayBuffer(file);
    });

    // Execute Bulk Excel Import
    document.getElementById('gr-xl-import').addEventListener('click', async function () {
      if (!parsedRows.length) return;
      const curState = global.SS_STORE.getState();
      const dupMode = document.getElementById('gr-xl-dup').value;
      const autoGrMode = document.getElementById('gr-xl-autogr').value;

      const existingByGr = {};
      let maxGrNum = 0;
      (curState.students || []).forEach(function (s) {
        const g = String(s.gr_no || '').trim();
        if (g) existingByGr[g] = s;
        const n = parseInt(g, 10);
        if (Number.isFinite(n) && n > maxGrNum) maxGrNum = n;
      });

      const seenInBatch = new Set();
      let added = 0, updated = 0, skipped = 0;

      parsedRows.forEach(function (row) {
        const clone = Object.assign({}, row);
        if (!clone.gr_no) {
          if (autoGrMode === 'skip') { skipped++; return; }
          maxGrNum++;
          clone.gr_no = String(maxGrNum);
        }
        if (seenInBatch.has(clone.gr_no)) { skipped++; return; }
        seenInBatch.add(clone.gr_no);

        const ex = existingByGr[clone.gr_no];
        if (ex && dupMode === 'skip') { skipped++; return; }
        clone.id = ex ? ex.id : global.SS_STORE.genUuid();
        if (ex && ex.photo_path) clone.photo_path = ex.photo_path;

        global.SS_STORE.upsertRow('students', clone);
        existingByGr[clone.gr_no] = clone;
        if (ex) updated++; else added++;
      });

      if (typeof global.SS_STORE.flushPendingOps === 'function') {
        await global.SS_STORE.flushPendingOps();
      }
      global.SS_UI.closeModal();
      global.SS_UI.showToast(
        isGu
          ? ('✅ બલ્ક Excel આયાત પૂર્ણ! નવા ઉમેરાયા: ' + added + ' • અપડેટ: ' + updated + ' • છોડેલ: ' + skipped)
          : ('✅ Bulk Import Complete! Added: ' + added + ', Updated: ' + updated + ', Skipped: ' + skipped),
        'success'
      );
      render(rootContainer);
    });
  }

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

    ['btn-gr-bulk-excel', 'btn-gr-bulk-empty'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', function () { openGrBulkExcelModal(st, isGu, container); });
    });
    const grBkBtn = document.getElementById('btn-gr-backup');
    if (grBkBtn) grBkBtn.addEventListener('click', function () { runGrOnlyBackup(st, isGu); });
    ['btn-gr-restore', 'btn-gr-restore-empty'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', function () { openGrRestoreModal(st, isGu, container); });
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
    const fltGen = document.getElementById('gr-flt-gen');
    const fltCat = document.getElementById('gr-flt-cat');
    const fltSch = document.getElementById('gr-flt-sch');
    if (fltStd) fltStd.addEventListener('change', function () { stdFilter = fltStd.value; render(container); });
    if (fltDiv) fltDiv.addEventListener('change', function () { divFilter = fltDiv.value; render(container); });
    if (fltStr) fltStr.addEventListener('change', function () { streamFilter = fltStr.value; render(container); });
    if (fltGen) fltGen.addEventListener('change', function () { genderFilter = fltGen.value; render(container); });
    if (fltCat) fltCat.addEventListener('change', function () { categoryFilter = fltCat.value; render(container); });
    if (fltSch) fltSch.addEventListener('change', function () { schFilter = fltSch.value; render(container); });

    const expFltXlBtn = document.getElementById('btn-gr-export-filtered-xl');
    if (expFltXlBtn) {
      expFltXlBtn.addEventListener('click', function () {
        const ay = (st.school && st.school.academic_year) || '2026-27';
        const list = getFilteredRegisterStudents(st, ay);
        if (global.SS_EXCEL && typeof global.SS_EXCEL.exportFilteredGrList === 'function') {
          global.SS_EXCEL.exportFilteredGrList(st, list, buildFilterExportMeta(isGu));
        } else {
          global.SS_UI.showToast(isGu ? 'Excel એન્જિન લોડ થયું નથી.' : 'Excel engine not loaded.', 'error');
        }
      });
    }


    // APAAR Consent / Opt-Out Form PDF Modal
    const apaarBtn = document.getElementById('btn-gr-apaar-pdf');
    if (apaarBtn) apaarBtn.addEventListener('click', function () { openApaarConsentModal(st, isGu); });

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
          const origById = {};
          (st.students || []).forEach(function (s) { origById[s.id] = s; });
          res.changed.forEach(function (u) {
            const orig = origById[u.id];
            if (orig && u.status === 'active' && String(u.standard) !== String(orig.standard) && global.SS_OPS_CALC && global.SS_OPS_CALC.computeStudentPrevYearSnapshot) {
              const pySnap = global.SS_OPS_CALC.computeStudentPrevYearSnapshot(st, orig, curAy);
              if (pySnap.attendanceText) u.prev_year_attendance = pySnap.attendanceText;
              if (pySnap.pctText) u.prev_year_pct = pySnap.pctText;
            }
            global.SS_STORE.upsertRow('students', u);
          });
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
              const reverted = sanitizeStudentWithExtras(Object.assign({}, s, {
                status: 'active', lc_no: '', leaving_date: null, leaving_reason: '', leaving_category: ''
              }), st.classes || [], calc);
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
      const ret = formReturnRoute;
      formReturnRoute = '';
      activeSubTab = 'register';
      if (ret && global.SS_UI && typeof global.SS_UI.navigateTo === 'function') {
        global.SS_UI.navigateTo(ret, true);
      } else {
        render(container);
      }
    });

    const pullPrevBtn = document.getElementById('btn-gr-pull-prev');
    if (pullPrevBtn) {
      pullPrevBtn.addEventListener('click', function () {
        if (!global.SS_OPS_CALC || typeof global.SS_OPS_CALC.computeStudentPrevYearSnapshot !== 'function') return;
        const curAy = (st.school && st.school.academic_year) || '2026-27';
        const prevAy = global.SS_OPS_CALC.getPrevAcademicYear(curAy);
        let snap = global.SS_OPS_CALC.computeStudentPrevYearSnapshot(st, formDraft, prevAy);
        if (!snap.found) {
          // Also check current year if results/attendance are entered before rollover
          snap = global.SS_OPS_CALC.computeStudentPrevYearSnapshot(st, formDraft, curAy);
        }
        if (!snap.found) {
          global.SS_UI.showToast(
            isGu
              ? ('સિસ્ટમમાં ' + prevAy + ' નો હાજરી કે પરિણામ રેકોર્ડ મળ્યો નથી — મેન્યુઅલી દાખલ કરો.')
              : ('No prior attendance/result record found for ' + prevAy + ' — enter manually.'),
            'info'
          );
          return;
        }
        if (snap.attendanceText) formDraft.prev_year_attendance = snap.attendanceText;
        if (snap.pctText) formDraft.prev_year_pct = snap.pctText;
        formOpenSecs[8] = true;
        global.SS_UI.showToast(
          isGu
            ? ('✅ ' + snap.sourceAy + ' નો રેકોર્ડ ખેંચાયો! હાજરી: ' + (snap.attendanceText || '—') + ' • પરિણામ: ' + (snap.pctText ? (snap.pctText + '%') : '—'))
            : ('✅ Pulled ' + snap.sourceAy + ' record! Att: ' + (snap.attendanceText || '—') + ' • Result: ' + (snap.pctText ? (snap.pctText + '%') : '—')),
          'success'
        );
        render(container);
      });
    }

    function syncFormCompletionUi() {
      const comp = calc.getMandatoryCompletion(formDraft);
      const pct = Math.round((comp.completedCount / comp.totalCount) * 100);
      const metaEl = document.getElementById('gr-form-core-meta');
      if (metaEl) {
        metaEl.textContent = 'GR: ' + (formDraft.gr_no || '—') + ' • ' + (isGu ? 'મુખ્ય વિગત: ' : 'Core Fields: ') + comp.completedCount + ' / ' + comp.totalCount + ' (' + pct + '%)';
      }
      const fillEl = document.getElementById('gr-form-prog-fill');
      if (fillEl) fillEl.style.width = pct + '%';

      comp.sectionStatus.forEach(function (stO) {
        const chip = container.querySelector('[data-jump-sec="' + stO.id + '"]');
        if (chip) {
          chip.classList.remove('warn', 'done');
          if (stO.pending > 0) chip.classList.add('warn');
          else if (stO.complete) chip.classList.add('done');
        }
        const bHost = container.querySelector('[data-sec-badge="' + stO.id + '"]');
        if (bHost) {
          bHost.innerHTML = stO.pending > 0
            ? '<span class="badge badge-warn">' + stO.pending + ' ' + (isGu ? 'બાકી' : 'Pending') + '</span>'
            : (stO.complete ? '<span class="badge badge-success">✓ ' + (isGu ? 'પૂર્ણ' : 'Done') + '</span>' : '');
        }
      });
    }

    // Live sync form fields into formDraft
    container.querySelectorAll('.gr-f-inp').forEach(function (el) {
      const evType = el.tagName === 'SELECT' || el.type === 'date' ? 'change' : 'input';
      el.addEventListener(evType, function () {
        const key = el.getAttribute('data-fkey');
        let val = el.value;
        if (key === 'full_name_en' || key === 'id_card_name' || key === 'division' || key === 'ifsc_code' || key === 'board_seat_no' || key === 'board_reg_no') {
          val = val.toUpperCase();
          el.value = val;
        } else if (key === 'aadhaar_no' || key === 'apaar_id' || key === 'pen_id' || key === 'contact_no' || key === 'mother_mobile' || key === 'pincode') {
          val = val.replace(/\D/g, '');
          el.value = val;
        }
        formDraft[key] = val;
        syncFormCompletionUi();
        if (key === 'standard') {
          if (val === '9' || val === '10') formDraft.stream = '';
          if (!formIsEdit) formDraft.admitted_std = val;
          render(container);
        } else if (key === 'dob' || key === 'id_card_dob' || key === 'gr_no') {
          // Re-render on date/GR change so Age, DOB in words, Mismatch & Duplicate warnings refresh live
          if (evType === 'change') render(container);
        }
      });
      const bKey = el.getAttribute('data-fkey');
      if (bKey === 'id_card_name' || bKey === 'full_name_en') {
        el.addEventListener('change', function () { render(container); });
      }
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

      const payload = sanitizeStudentWithExtras(formDraft, curState.classes || [], calc);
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
        const ret = formReturnRoute;
        formReturnRoute = '';
        activeSubTab = 'register';
        if (ret && global.SS_UI && typeof global.SS_UI.navigateTo === 'function') {
          global.SS_UI.navigateTo(ret, true);
        } else {
          render(container);
        }
      }
    }

    document.getElementById('btn-gr-save-draft').addEventListener('click', function () { saveForm('draft'); });
    document.getElementById('btn-gr-save-complete').addEventListener('click', function () { saveForm('complete'); });
    const nextBtn = document.getElementById('btn-gr-save-next');
    if (nextBtn) nextBtn.addEventListener('click', function () { saveForm('save_next'); });
  }

  global.SS_MOD_GR = { render, queueEditStudent };
})(window);
