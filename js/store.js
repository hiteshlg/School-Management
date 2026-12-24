/* ==========================================================================
   UDISE-SCOPED LOCAL STORAGE + DEBOUNCED SUPABASE CLOUD SYNC STORE (PHASE 2)
   Supports instant local mutations, debounced multi-table upserts/deletes,
   offline queue flush on reconnect, and full JSON Backup / Restore.
   ========================================================================== */
(function (global) {
  'use strict';

  const CFG = global.SS_CONFIG;
  let state = null;
  let activeUdise = '';
  let activeSchoolId = '';
  let syncStatus = 'local'; // 'synced' | 'syncing' | 'offline' | 'local'
  let flushTimer = null;
  let pendingOps = []; // [{ type: 'upsert'|'delete'|'school', table, row?, id? }]
  const listeners = new Set();

  const ARRAY_TABLES = [
    'staff', 'classes', 'subjects', 'class_subject_map', 'timetables',
    'students', 'tarij_overrides', 'res_exam_plans', 'res_marks', 'res_student_meta',
    'fin_grants', 'fin_bills', 'fin_donors', 'fin_transactions',
    'fin_assets', 'fin_consumables', 'fin_reconciliations',
    'att_student_daily', 'att_holidays', 'att_staff_daily',
    'cls_notes', 'cls_performance',
    'prn_circulars', 'prn_meetings', 'prn_logs',
    'prn_notices', 'prn_visitors', 'prn_movements',
    'gr_divyang', 'staff_leaves', 'staff_trainings', 'tt_proxies',
    'staff_comp_offs', 'smc_members', 'smc_meetings', 'smc_resolutions',
    'smc_work_plan', 'bal_samitis', 'pta_meetings',
    'act_events', 'act_awards', 'omr_tests', 'omr_results'
  ];

  const FIN_TABLES = [
    'fin_grants', 'fin_bills', 'fin_donors', 'fin_transactions',
    'fin_assets', 'fin_consumables', 'fin_reconciliations'
  ];

  const OPS_TABLES = [
    'att_student_daily', 'att_holidays', 'att_staff_daily',
    'cls_notes', 'prn_circulars', 'prn_meetings', 'prn_logs'
  ];

  const PATCH85_TABLES = [
    'cls_performance', 'prn_notices', 'prn_visitors', 'prn_movements'
  ];

  const V21_TABLES = [
    'gr_divyang', 'staff_leaves', 'staff_trainings', 'tt_proxies'
  ];

  const V22_TABLES = [
    'staff_comp_offs', 'smc_members', 'smc_meetings', 'smc_resolutions',
    'smc_work_plan', 'bal_samitis', 'pta_meetings'
  ];

  const V23_TABLES = [
    'act_events', 'act_awards', 'omr_tests', 'omr_results'
  ];

  function genUuid() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  function createEmptyState(udiseCode, schoolId) {
    return {
      version: 2,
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
        pin_protected_tabs: ['gr', 'lc', 'setting'],
        last_backup_at: null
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
      fin_grants: [],
      fin_bills: [],
      fin_donors: [],
      fin_transactions: [],
      fin_assets: [],
      fin_consumables: [],
      fin_reconciliations: [],
      att_student_daily: [],
      att_holidays: [],
      att_staff_daily: [],
      cls_notes: [],
      cls_performance: [],
      prn_circulars: [],
      prn_meetings: [],
      prn_logs: [],
      prn_notices: [],
      prn_visitors: [],
      prn_movements: [],
      gr_divyang: [],
      staff_leaves: [],
      staff_trainings: [],
      tt_proxies: [],
      staff_comp_offs: [],
      smc_members: [],
      smc_meetings: [],
      smc_resolutions: [],
      smc_work_plan: [],
      bal_samitis: [],
      pta_meetings: [],
      act_events: [],
      act_awards: [],
      omr_tests: [],
      omr_results: [],
      lastSyncedAt: null
    };
  }

  function storageKey(udise) { return CFG.STORAGE_PREFIX + udise + CFG.STORAGE_SUFFIX; }
  function queueKey(udise)   { return CFG.STORAGE_PREFIX + udise + '_syncq_v1'; }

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
      localStorage.setItem(queueKey(activeUdise), JSON.stringify(pendingOps));
    } catch (e) {
      console.warn('LocalStorage write warning:', e);
    }
  }

  function loadLocalCache(udise, schoolId) {
    activeUdise = udise;
    activeSchoolId = schoolId;
    const base = createEmptyState(udise, schoolId);
    pendingOps = [];
    try {
      const qRaw = localStorage.getItem(queueKey(udise));
      if (qRaw) pendingOps = JSON.parse(qRaw) || [];
    } catch (e) { pendingOps = []; }

    try {
      const raw = localStorage.getItem(storageKey(udise));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          state = Object.assign(base, parsed);
          const defSchool = createEmptyState(udise, schoolId).school;
          state.school = Object.assign(defSchool, parsed.school || {});
          state.school.school_id = schoolId;
          state.school.udise_code = udise;
          ARRAY_TABLES.forEach(function (tbl) {
            if (!Array.isArray(state[tbl])) state[tbl] = [];
          });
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

  function enqueueOp(op) {
    // Deduplicate consecutive ops on same table + id
    if (op.type === 'school') {
      pendingOps = pendingOps.filter(function (o) { return o.type !== 'school'; });
      pendingOps.push(op);
    } else {
      pendingOps = pendingOps.filter(function (o) {
        return !(o.table === op.table && o.id === op.id);
      });
      pendingOps.push(op);
    }
    persistLocal();
    scheduleFlush();
  }

  function scheduleFlush() {
    const isOffline = global.SS_AUTH && global.SS_AUTH.isOfflineLocal();
    if (isOffline || !activeSchoolId || activeSchoolId === 'offline-local') {
      setSyncStatus('local');
      return;
    }
    if (!navigator.onLine) {
      setSyncStatus('offline');
      return;
    }
    setSyncStatus('syncing');
    clearTimeout(flushTimer);
    flushTimer = setTimeout(function () {
      flushPendingOps();
    }, CFG.SYNC_DEBOUNCE_MS);
  }

  async function flushPendingOps() {
    const isOffline = global.SS_AUTH && global.SS_AUTH.isOfflineLocal();
    const client = global.SS_AUTH && global.SS_AUTH.getClient();
    if (isOffline || !client || !activeSchoolId || activeSchoolId === 'offline-local') {
      setSyncStatus('local');
      return true;
    }
    if (!pendingOps.length) {
      setSyncStatus('synced');
      return true;
    }

    setSyncStatus('syncing');
    const remaining = [];
    let hadError = false;

    for (let i = 0; i < pendingOps.length; i++) {
      const op = pendingOps[i];
      try {
        if (op.type === 'school') {
          const payload = sanitizeSchoolPayload(state.school);
          const res = await client.from('schools').upsert(payload, { onConflict: 'school_id' });
          if (res.error) throw res.error;
        } else if (op.type === 'upsert') {
          const row = Object.assign({}, op.row, { school_id: activeSchoolId });
          delete row._localOnly;
          const res = await client.from(op.table).upsert(row, { onConflict: 'id' });
          if (res.error) throw res.error;
        } else if (op.type === 'delete') {
          const res = await client.from(op.table).delete().eq('id', op.id).eq('school_id', activeSchoolId);
          if (res.error) throw res.error;
        }
      } catch (err) {
        console.warn('Sync op failed (' + op.type + ' ' + (op.table || 'schools') + '):', err.message || err);
        remaining.push(op);
        hadError = true;
      }
    }

    pendingOps = remaining;
    if (!hadError) {
      state.lastSyncedAt = new Date().toISOString();
      persistLocal();
      setSyncStatus('synced');
      return true;
    } else {
      persistLocal();
      setSyncStatus('offline');
      return false;
    }
  }

  function sanitizeSchoolPayload(s) {
    return {
      school_id: activeSchoolId,
      udise_code: activeUdise,
      gseb_index_no: String(s.gseb_index_no || ''),
      school_name_en: String(s.school_name_en || ''),
      school_name_gu: String(s.school_name_gu || ''),
      subtitle_en: String(s.subtitle_en || ''),
      subtitle_gu: String(s.subtitle_gu || ''),
      address_en: String(s.address_en || ''),
      address_gu: String(s.address_gu || ''),
      principal_name_en: String(s.principal_name_en || ''),
      principal_name_gu: String(s.principal_name_gu || ''),
      principal_desig_en: String(s.principal_desig_en || 'Principal'),
      principal_desig_gu: String(s.principal_desig_gu || 'આચાર્યશ્રી'),
      logo_path: String(s.logo_path || ''),
      principal_sign_path: String(s.principal_sign_path || ''),
      academic_year: String(s.academic_year || '2026-27'),
      default_issue_date: s.default_issue_date ? String(s.default_issue_date) : null,
      exam_titles: s.exam_titles || createEmptyState().school.exam_titles,
      vacation_note_en: String(s.vacation_note_en || ''),
      vacation_note_gu: String(s.vacation_note_gu || ''),
      show_part_b_marks: Boolean(s.show_part_b_marks),
      grade_cutoffs: s.grade_cutoffs || { A: 80, B: 60, C: 45, D: 33 },
      diagnostic_cutoffs: s.diagnostic_cutoffs || { excellent: 80, good: 60, average: 40 },
      remark_templates: s.remark_templates || createEmptyState().school.remark_templates,
      pin_enabled: Boolean(s.pin_enabled),
      pin_hash: String(s.pin_hash || ''),
      pin_protected_tabs: Array.isArray(s.pin_protected_tabs) ? s.pin_protected_tabs : ['gr', 'lc', 'setting'],
      last_backup_at: s.last_backup_at || null
    };
  }

  /* ---------- PUBLIC MUTATION HELPERS ---------- */
  function updateSchool(patch) {
    if (!state) return;
    Object.assign(state.school, patch);
    enqueueOp({ type: 'school' });
    emitChange();
  }

  function upsertRow(table, rowObj) {
    if (!state || !Array.isArray(state[table])) return null;
    const nowIso = new Date().toISOString();
    const cleanRow = Object.assign({}, rowObj, {
      id: rowObj.id || genUuid(),
      school_id: activeSchoolId,
      updated_at: nowIso
    });
    if (!cleanRow.created_at) cleanRow.created_at = nowIso;

    const idx = state[table].findIndex(function (r) { return r.id === cleanRow.id; });
    if (idx >= 0) state[table][idx] = cleanRow;
    else state[table].push(cleanRow);

    enqueueOp({ type: 'upsert', table: table, id: cleanRow.id, row: cleanRow });
    emitChange();
    return cleanRow;
  }

  function deleteRow(table, id) {
    if (!state || !Array.isArray(state[table])) return;
    state[table] = state[table].filter(function (r) { return r.id !== id; });
    enqueueOp({ type: 'delete', table: table, id: id });
    emitChange();
  }

  async function hydrateFromCloud(supabaseClient, schoolId, udise) {
    if (!supabaseClient || !schoolId) return state;
    if (!state || activeUdise !== udise) loadLocalCache(udise, schoolId);

    // Flush any pending offline changes first before pulling fresh state
    if (pendingOps.length > 0) {
      await flushPendingOps();
    }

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

      let schoolRow = queries[0].data;
      if (!schoolRow) {
        const upRes = await supabaseClient.from('schools').upsert(sanitizeSchoolPayload(state.school), { onConflict: 'school_id' }).select().single();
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

      // Phase 7 Finance tables — hydrated safely so Phase 0-6 still syncs cleanly even before SQL migration
      try {
        const finQueries = await Promise.all(FIN_TABLES.map(function (tbl) {
          return supabaseClient.from(tbl).select('*').eq('school_id', schoolId);
        }));
        finQueries.forEach(function (q, idx) {
          const tbl = FIN_TABLES[idx];
          if (!q.error && Array.isArray(q.data)) {
            state[tbl] = q.data;
          } else if (q.error) {
            console.warn('Finance table hydrate skipped (' + tbl + '):', q.error.message || q.error);
          }
        });
      } catch (finErr) {
        console.warn('Finance hydrate warning (run sql/phase7_finance.sql in Supabase):', finErr);
      }

      // Phase 8 Operations tables (Attendance, Class Mgmt, Principal) — hydrated safely
      try {
        const opsQueries = await Promise.all(OPS_TABLES.map(function (tbl) {
          return supabaseClient.from(tbl).select('*').eq('school_id', schoolId);
        }));
        opsQueries.forEach(function (q, idx) {
          const tbl = OPS_TABLES[idx];
          if (!q.error && Array.isArray(q.data)) {
            state[tbl] = q.data;
          } else if (q.error) {
            console.warn('Ops table hydrate skipped (' + tbl + '):', q.error.message || q.error);
          }
        });
      } catch (opsErr) {
        console.warn('Phase 8 hydrate warning (run sql/phase8_ops.sql in Supabase):', opsErr);
      }

      // Phase 8.5 Stabilisation Patch tables (Class Performance, Notices, Visitors, Movements) — hydrated safely
      try {
        const p85Queries = await Promise.all(PATCH85_TABLES.map(function (tbl) {
          return supabaseClient.from(tbl).select('*').eq('school_id', schoolId);
        }));
        p85Queries.forEach(function (q, idx) {
          const tbl = PATCH85_TABLES[idx];
          if (!q.error && Array.isArray(q.data)) {
            state[tbl] = q.data;
          } else if (q.error) {
            console.warn('Patch 8.5 table hydrate skipped (' + tbl + '):', q.error.message || q.error);
          }
        });
      } catch (p85Err) {
        console.warn('v1.2.1 hydrate warning (run sql/phase8_5_patch.sql in Supabase):', p85Err);
      }

      // v2.1 Academic & Staff Depth tables (Divyang, Staff Leaves, Trainings, Auto-Proxy) — hydrated safely
      try {
        const v21Queries = await Promise.all(V21_TABLES.map(function (tbl) {
          return supabaseClient.from(tbl).select('*').eq('school_id', schoolId);
        }));
        v21Queries.forEach(function (q, idx) {
          const tbl = V21_TABLES[idx];
          if (!q.error && Array.isArray(q.data)) {
            state[tbl] = q.data;
          } else if (q.error) {
            console.warn('v2.1 table hydrate skipped (' + tbl + '):', q.error.message || q.error);
          }
        });
      } catch (v21Err) {
        console.warn('v2.1 hydrate warning (run sql/phase9_v2_academic_staff.sql in Supabase):', v21Err);
      }

      // v2.2 Committees, Meetings & Comp-Off (વળતર રજા) tables — hydrated safely
      try {
        const v22Queries = await Promise.all(V22_TABLES.map(function (tbl) {
          return supabaseClient.from(tbl).select('*').eq('school_id', schoolId);
        }));
        v22Queries.forEach(function (q, idx) {
          const tbl = V22_TABLES[idx];
          if (!q.error && Array.isArray(q.data)) {
            state[tbl] = q.data;
          } else if (q.error) {
            console.warn('v2.2 table hydrate skipped (' + tbl + '):', q.error.message || q.error);
          }
        });
      } catch (v22Err) {
        console.warn('v2.2 hydrate warning (run sql/phase10_v2_committees_compoff.sql in Supabase):', v22Err);
      }

      // v2.3 Annual Activities (#12) & OMR SnapGrade (#16) tables — hydrated safely
      try {
        const v23Queries = await Promise.all(V23_TABLES.map(function (tbl) {
          return supabaseClient.from(tbl).select('*').eq('school_id', schoolId);
        }));
        v23Queries.forEach(function (q, idx) {
          const tbl = V23_TABLES[idx];
          if (!q.error && Array.isArray(q.data)) {
            state[tbl] = q.data;
          } else if (q.error) {
            console.warn('v2.3 table hydrate skipped (' + tbl + '):', q.error.message || q.error);
          }
        });
      } catch (v23Err) {
        console.warn('v2.3 hydrate warning (run sql/phase11_v23_activities_omr.sql in Supabase):', v23Err);
      }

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

  /* ---------- JSON BACKUP & RESTORE ---------- */
  function buildBackupPayload() {
    if (!state) return null;
    const nowIso = new Date().toISOString();
    state.school.last_backup_at = nowIso;
    enqueueOp({ type: 'school' });
    return {
      format: 'SS_SUITE_BACKUP_V2',
      exportedAt: nowIso,
      udiseCode: activeUdise,
      school: state.school,
      staff: state.staff,
      classes: state.classes,
      subjects: state.subjects,
      class_subject_map: state.class_subject_map,
      timetables: state.timetables,
      students: state.students,
      tarij_overrides: state.tarij_overrides,
      res_exam_plans: state.res_exam_plans,
      res_marks: state.res_marks,
      res_student_meta: state.res_student_meta,
      fin_grants: state.fin_grants,
      fin_bills: state.fin_bills,
      fin_donors: state.fin_donors,
      fin_transactions: state.fin_transactions,
      fin_assets: state.fin_assets,
      fin_consumables: state.fin_consumables,
      fin_reconciliations: state.fin_reconciliations,
      att_student_daily: state.att_student_daily,
      att_holidays: state.att_holidays,
      att_staff_daily: state.att_staff_daily,
      cls_notes: state.cls_notes,
      cls_performance: state.cls_performance,
      prn_circulars: state.prn_circulars,
      prn_meetings: state.prn_meetings,
      prn_logs: state.prn_logs,
      prn_notices: state.prn_notices,
      prn_visitors: state.prn_visitors,
      prn_movements: state.prn_movements,
      gr_divyang: state.gr_divyang,
      staff_leaves: state.staff_leaves,
      staff_trainings: state.staff_trainings,
      tt_proxies: state.tt_proxies,
      staff_comp_offs: state.staff_comp_offs,
      smc_members: state.smc_members,
      smc_meetings: state.smc_meetings,
      smc_resolutions: state.smc_resolutions,
      smc_work_plan: state.smc_work_plan,
      bal_samitis: state.bal_samitis,
      pta_meetings: state.pta_meetings,
      act_events: state.act_events,
      act_awards: state.act_awards,
      omr_tests: state.omr_tests,
      omr_results: state.omr_results
    };
  }

  async function restoreFromBackupPayload(parsed) {
    if (!parsed || typeof parsed !== 'object' || !parsed.school) {
      throw new Error('Invalid backup JSON format');
    }
    const base = createEmptyState(activeUdise, activeSchoolId);
    state.school = Object.assign(base.school, parsed.school, {
      school_id: activeSchoolId,
      udise_code: activeUdise
    });
    pendingOps = [{ type: 'school' }];

    ARRAY_TABLES.forEach(function (tbl) {
      const arr = Array.isArray(parsed[tbl]) ? parsed[tbl] : [];
      const cleanedRows = arr.map(function (row) {
        return Object.assign({}, row, {
          id: row.id || genUuid(),
          school_id: activeSchoolId
        });
      });
      // Ensure self-referencing REVERSAL transactions always sync AFTER their parent transaction
      if (tbl === 'fin_transactions') {
        cleanedRows.sort(function (a, b) {
          const aRev = a.tx_type === 'REVERSAL' ? 1 : 0;
          const bRev = b.tx_type === 'REVERSAL' ? 1 : 0;
          return aRev - bRev;
        });
      }
      state[tbl] = cleanedRows;
      cleanedRows.forEach(function (clean) {
        pendingOps.push({ type: 'upsert', table: tbl, id: clean.id, row: clean });
      });
    });

    persistLocal();
    emitChange();
    await flushPendingOps();
    return true;
  }

  function clearMemoryOnLogout() {
    clearTimeout(flushTimer);
    state = null;
    activeUdise = '';
    activeSchoolId = '';
    pendingOps = [];
    syncStatus = 'local';
    emitChange();
  }

  function getState()      { return state; }
  function getSyncStatus() { return syncStatus; }
  function getPendingCount() { return pendingOps.length; }
  function subscribe(fn) {
    listeners.add(fn);
    return function () { listeners.delete(fn); };
  }

  global.addEventListener('offline', function () {
    if (state) setSyncStatus('offline');
  });

  global.addEventListener('online', function () {
    if (state && global.SS_AUTH && !global.SS_AUTH.isOfflineLocal() && activeSchoolId) {
      flushPendingOps().then(function () {
        hydrateFromCloud(global.SS_AUTH.getClient(), activeSchoolId, activeUdise);
      });
    }
  });

  global.SS_STORE = {
    genUuid,
    createEmptyState,
    loadLocalCache,
    hydrateFromCloud,
    persistLocal,
    updateSchool,
    upsertRow,
    deleteRow,
    flushPendingOps,
    buildBackupPayload,
    restoreFromBackupPayload,
    clearMemoryOnLogout,
    getState,
    getSyncStatus,
    getPendingCount,
    subscribe
  };
})(window);
