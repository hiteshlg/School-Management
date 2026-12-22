/* ==========================================================================
   UDISE-SCOPED LOCAL STORAGE + DEBOUNCED SUPABASE CLOUD SYNC STORE
   Zero prefilled or sample data on fresh login.
   ========================================================================== */
(function (global) {
  'use strict';

  const CFG = global.SS_CONFIG;
  let state = null;
  let activeUdise = '';
  let activeSchoolId = '';
  let syncStatus = 'local'; // 'synced' | 'syncing' | 'offline' | 'local'
  let syncTimer = null;
  const listeners = new Set();

  function createEmptyState(udiseCode, schoolId) {
    return {
      version: 1,
      udiseCode: udiseCode || '',
      schoolId: schoolId || '',
      school: {
        school_id: schoolId || '',
        udise_code: udiseCode || '',
        gseb_index_no: '',
        school_name_en: '',
        school_name_gu: '',
        subtitle_en: '',
        subtitle_gu: '',
        address_en: '',
        address_gu: '',
        principal_name_en: '',
        principal_name_gu: '',
        principal_desig_en: 'Principal',
        principal_desig_gu: 'આચાર્યશ્રી',
        logo_path: '',
        principal_sign_path: '',
        academic_year: '2026-27',
        default_issue_date: '',
        exam_titles: {
          term1:  { en: 'FIRST TERM EXAMINATION',  gu: 'પ્રથમ સત્રાંત પરીક્ષા' },
          term2:  { en: 'SECOND TERM EXAMINATION', gu: 'દ્વિતીય સત્રાંત પરીક્ષા' },
          annual: { en: 'ANNUAL EXAMINATION',      gu: 'વાર્ષિક પરિણામ પત્રક' }
        },
        vacation_note_en: '',
        vacation_note_gu: '',
        show_part_b_marks: false,
        grade_cutoffs: { A: 80, B: 60, C: 45, D: 33 },
        diagnostic_cutoffs: { excellent: 80, good: 60, average: 40 },
        remark_templates: {
          en: {
            excellent: 'Outstanding work! Strong mastery in {strong}. Keep it up.',
            good: 'Good performance overall. Strong in {strong}; practice {weak} more.',
            average: 'Satisfactory effort. Focused revision in {weak} is recommended.',
            needs_improvement: 'Needs dedicated remedial support, especially in {weak}.'
          },
          gu: {
            excellent: 'ઉત્તમ દેખાવ! {strong} માં ખૂબ સારી પકડ છે. આમ જ આગળ વધો.',
            good: 'સારું પ્રદર્શન. {strong} માં સારું છે; {weak} માં વધુ મહાવરો કરો.',
            average: 'મધ્યમ પ્રયત્ન. સુધારા માટે {weak} માં ખાસ પુનરાવર્તન જરૂરી છે.',
            needs_improvement: 'ખાસ કરીને {weak} માં ઉપચારાત્મક માર્ગદર્શન અને નિયમિત મહાવરાની જરૂર છે.'
          }
        },
        pin_enabled: false,
        pin_hash: '',
        pin_protected_tabs: ['gr', 'lc', 'setting']
      },
      staff: [],
      classes: [],
      subjects: [],
      class_subject_map: [],
      timetables: [],
      students: [],
      tarij_overrides: [],
      res_exam_plans: [],
      res_marks: [],
      res_student_meta: [],
      lastSyncedAt: null
    };
  }

  function storageKey(udise) {
    return CFG.STORAGE_PREFIX + udise + CFG.STORAGE_SUFFIX;
  }

  function emitChange() {
    listeners.forEach(function (fn) {
      try { fn(state, syncStatus); } catch (err) { console.error('Store listener error:', err); }
    });
  }

  function setSyncStatus(next) {
    syncStatus = next;
    emitChange();
  }

  function persistLocal() {
    if (!state || !activeUdise) return;
    try {
      localStorage.setItem(storageKey(activeUdise), JSON.stringify(state));
    } catch (e) {
      console.warn('LocalStorage write warning:', e);
    }
  }

  function loadLocalCache(udise, schoolId) {
    activeUdise = udise;
    activeSchoolId = schoolId;
    const base = createEmptyState(udise, schoolId);
    try {
      const raw = localStorage.getItem(storageKey(udise));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          state = Object.assign(base, parsed);
          state.school = Object.assign(createEmptyState(udise, schoolId).school, parsed.school || {});
          state.school.school_id = schoolId;
          state.school.udise_code = udise;
          setSyncStatus('local');
          return state;
        }
      }
    } catch (e) {
      console.warn('Local cache reset for UDISE:', udise);
    }
    state = base;
    persistLocal();
    setSyncStatus('local');
    return state;
  }

  async function hydrateFromCloud(supabaseClient, schoolId, udise) {
    if (!supabaseClient || !schoolId) return state;
    if (!state || activeUdise !== udise) loadLocalCache(udise, schoolId);

    setSyncStatus('syncing');
    try {
      const queries = await Promise.all([
        supabaseClient.from('schools').select('*').eq('school_id', schoolId).maybeSingle(),
        supabaseClient.from('staff').select('*').eq('school_id', schoolId).order('sort_order'),
        supabaseClient.from('classes').select('*').eq('school_id', schoolId).order('sort_order'),
        supabaseClient.from('subjects').select('*').eq('school_id', schoolId).order('sort_order'),
        supabaseClient.from('class_subject_map').select('*').eq('school_id', schoolId),
        supabaseClient.from('timetables').select('*').eq('school_id', schoolId),
        supabaseClient.from('students').select('*').eq('school_id', schoolId),
        supabaseClient.from('tarij_overrides').select('*').eq('school_id', schoolId),
        supabaseClient.from('res_exam_plans').select('*').eq('school_id', schoolId),
        supabaseClient.from('res_marks').select('*').eq('school_id', schoolId),
        supabaseClient.from('res_student_meta').select('*').eq('school_id', schoolId)
      ]);

      const firstErr = queries.find(function (q) { return q.error; });
      if (firstErr) throw firstErr.error;

      // Ensure school row exists in Supabase for freshly registered accounts
      let schoolRow = queries[0].data;
      if (!schoolRow) {
        const insertPayload = {
          school_id: schoolId,
          udise_code: udise,
          school_name_en: state.school.school_name_en || '',
          school_name_gu: state.school.school_name_gu || '',
          academic_year: state.school.academic_year || '2026-27'
        };
        const upRes = await supabaseClient.from('schools').upsert(insertPayload, { onConflict: 'school_id' }).select().single();
        if (!upRes.error && upRes.data) schoolRow = upRes.data;
      }

      if (schoolRow) {
        state.school = Object.assign(createEmptyState(udise, schoolId).school, schoolRow);
      }
      state.staff = queries[1].data || [];
      state.classes = queries[2].data || [];
      state.subjects = queries[3].data || [];
      state.class_subject_map = queries[4].data || [];
      state.timetables = queries[5].data || [];
      state.students = queries[6].data || [];
      state.tarij_overrides = queries[7].data || [];
      state.res_exam_plans = queries[8].data || [];
      state.res_marks = queries[9].data || [];
      state.res_student_meta = queries[10].data || [];
      state.lastSyncedAt = new Date().toISOString();

      persistLocal();
      setSyncStatus('synced');
      return state;
    } catch (err) {
      console.warn('Cloud hydrate fallback to local cache:', err);
      setSyncStatus('offline');
      return state;
    }
  }

  function scheduleSync(syncFn) {
    persistLocal();
    if (typeof syncFn !== 'function') {
      emitChange();
      return;
    }
    setSyncStatus('syncing');
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async function () {
      try {
        await syncFn();
        state.lastSyncedAt = new Date().toISOString();
        persistLocal();
        setSyncStatus('synced');
      } catch (err) {
        console.warn('Debounced sync deferred (offline):', err);
        setSyncStatus('offline');
      }
    }, CFG.SYNC_DEBOUNCE_MS);
  }

  function clearMemoryOnLogout() {
    clearTimeout(syncTimer);
    state = null;
    activeUdise = '';
    activeSchoolId = '';
    syncStatus = 'local';
    emitChange();
  }

  function getState() {
    return state;
  }

  function getSyncStatus() {
    return syncStatus;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return function () { listeners.delete(fn); };
  }

  // Listen to browser online/offline transitions
  global.addEventListener('offline', function () {
    if (state) setSyncStatus('offline');
  });

  global.addEventListener('online', function () {
    if (state && global.SS_AUTH && global.SS_AUTH.getClient() && activeSchoolId) {
      hydrateFromCloud(global.SS_AUTH.getClient(), activeSchoolId, activeUdise);
    }
  });

  global.SS_STORE = {
    createEmptyState,
    loadLocalCache,
    hydrateFromCloud,
    persistLocal,
    scheduleSync,
    clearMemoryOnLogout,
    getState,
    getSyncStatus,
    subscribe
  };
})(window);
