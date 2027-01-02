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
  let activeFlushPromise = null;
  let flushAgain = false;
  let lastSyncError = '';
  const listeners = new Set();

  // Natural composite UNIQUE constraints in Postgres schema (used if id conflicts with an existing row)
  const NATURAL_CONFLICT_KEYS = {
    classes:           'school_id,academic_year,standard,division,stream',
    class_subject_map: 'school_id,class_id,subject_id',
    timetables:        'school_id,academic_year',
    students:          'school_id,gr_no',
    tarij_overrides:   'school_id,academic_year',
    res_exam_plans:    'school_id,academic_year,exam_type',
    res_marks:         'school_id,academic_year,exam_type,student_id,subject_id',
    res_student_meta:  'school_id,academic_year,exam_type,student_id',
    att_student_daily: 'school_id,class_id,att_date',
    att_holidays:      'school_id,holiday_date',
    att_staff_daily:   'school_id,att_date',
    gr_divyang:        'school_id,student_id',
    tt_proxies:        'school_id,proxy_date'
  };

  // Complete FK dependency order across all 44 tables (parents sync BEFORE children; deletes run in reverse)
  const TABLE_SYNC_PRIORITY = {
    // Level 1: Root entities
    staff: 1, classes: 2, subjects: 3, smc_members: 4, smc_meetings: 5, att_holidays: 6,
    // Level 2: Direct school/class/staff/subject tables
    class_subject_map: 10, timetables: 11, students: 12,
    fin_grants: 13, fin_donors: 14, act_events: 15, omr_tests: 16, school_tours: 17,
    prn_circulars: 18, prn_meetings: 19, prn_logs: 20, prn_notices: 21,
    prn_visitors: 22, prn_movements: 23, smc_work_plan: 24, pta_meetings: 25,
    tarij_overrides: 26, res_exam_plans: 27,
    // Level 3: Child tables referencing students / classes / staff / tests / grants
    fin_bills: 30, gr_divyang: 31, staff_leaves: 32, staff_trainings: 33,
    staff_comp_offs: 34, tt_proxies: 35, att_student_daily: 36, att_staff_daily: 37,
    cls_notes: 38, cls_performance: 39, bal_samitis: 40, smc_resolutions: 41,
    act_awards: 42, omr_results: 43, res_marks: 44, res_student_meta: 45,
    // Level 4: Leaf financial ledger & stock tables referencing bills/grants/donors
    fin_transactions: 50, fin_assets: 51, fin_consumables: 52, fin_reconciliations: 53
  };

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
    'act_events', 'act_awards', 'omr_tests', 'omr_results',
    'school_tours'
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

  const V26_TABLES = [
    'school_tours'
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
      school_tours: [],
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

  function isUniqueViolationErr(err) {
    if (!err) return false;
    const code = String(err.code || '');
    const msg = String(err.message || err.details || '').toLowerCase();
    return code === '23505' || msg.indexOf('duplicate key') !== -1 || msg.indexOf('unique constraint') !== -1;
  }

  function applyPendingOverlayToState() {
    if (!state || !pendingOps.length) return;
    pendingOps.forEach(function (op) {
      if (op.type === 'upsert' && op.table && Array.isArray(state[op.table]) && op.row) {
        const clean = Object.assign({}, op.row, { school_id: activeSchoolId });
        const idx = state[op.table].findIndex(function (r) { return r.id === clean.id; });
        if (idx >= 0) {
          state[op.table][idx] = clean;
        } else {
          // Also deduplicate by natural key for daily attendance so cloud row doesn't double up
          let natIdx = -1;
          if (op.table === 'att_student_daily') {
            natIdx = state[op.table].findIndex(function (r) {
              return r.class_id === clean.class_id && String(r.att_date || '').slice(0, 10) === String(clean.att_date || '').slice(0, 10);
            });
          } else if (op.table === 'att_staff_daily') {
            natIdx = state[op.table].findIndex(function (r) {
              return String(r.att_date || '').slice(0, 10) === String(clean.att_date || '').slice(0, 10);
            });
          } else if (op.table === 'att_holidays') {
            natIdx = state[op.table].findIndex(function (r) {
              return String(r.holiday_date || '').slice(0, 10) === String(clean.holiday_date || '').slice(0, 10);
            });
          }
          if (natIdx >= 0) state[op.table][natIdx] = clean;
          else state[op.table].push(clean);
        }
      } else if (op.type === 'delete' && op.table && Array.isArray(state[op.table])) {
        state[op.table] = state[op.table].filter(function (r) { return r.id !== op.id; });
      }
    });
  }

  async function flushPendingOps() {
    if (activeFlushPromise) {
      flushAgain = true;
      return activeFlushPromise;
    }

    activeFlushPromise = (async function () {
      const isOffline = global.SS_AUTH && global.SS_AUTH.isOfflineLocal();
      const client = global.SS_AUTH && global.SS_AUTH.getClient();
      if (isOffline || !client || !activeSchoolId || activeSchoolId === 'offline-local') {
        setSyncStatus('local');
        return true;
      }

      clearTimeout(flushTimer);

      if (!pendingOps.length) {
        setSyncStatus('synced');
        return true;
      }

      setSyncStatus('syncing');
      let overallOk = true;
      let loops = 0;

      while (pendingOps.length > 0 && loops < 4) {
        loops++;
        flushAgain = false;

        // Snapshot & clear live queue so edits made during network awaits are NEVER dropped
        const batch = pendingOps.slice();
        pendingOps = [];

        // Order safely: 1) Deletes (child -> parent, REVERSAL first), 2) School, 3) Upserts (parent -> child, REVERSAL last)
        batch.sort(function (a, b) {
          const rankType = function (t) { return t === 'delete' ? 0 : t === 'school' ? 1 : 2; };
          const ra = rankType(a.type), rb = rankType(b.type);
          if (ra !== rb) return ra - rb;
          const pa = TABLE_SYNC_PRIORITY[a.table] || 60;
          const pb = TABLE_SYNC_PRIORITY[b.table] || 60;
          if (a.type === 'delete') {
            if (pa !== pb) return pb - pa; // child tables deleted BEFORE parent tables
            if (a.table === 'fin_transactions' && b.table === 'fin_transactions') {
              const aRev = a.isReversal ? 0 : 1;
              const bRev = b.isReversal ? 0 : 1;
              return aRev - bRev; // delete REVERSAL rows before original transaction
            }
            return 0;
          }
          if (pa !== pb) return pa - pb; // parent tables upserted BEFORE child tables
          if (a.table === 'fin_transactions' && b.table === 'fin_transactions') {
            const aRev = (a.row && a.row.tx_type === 'REVERSAL') ? 1 : 0;
            const bRev = (b.row && b.row.tx_type === 'REVERSAL') ? 1 : 0;
            return aRev - bRev; // upsert parent transaction before REVERSAL row
          }
          return 0;
        });

        const failed = [];
        let batchHadError = false;

        for (let i = 0; i < batch.length; i++) {
          const op = batch[i];
          try {
            if (op.type === 'school') {
              const payload = sanitizeSchoolPayload(state.school);
              const res = await client.from('schools').upsert(payload, { onConflict: 'school_id' });
              if (res.error) throw res.error;
            } else if (op.type === 'upsert') {
              const row = sanitizeRowForCloud(op.table, Object.assign({}, op.row, { school_id: activeSchoolId }));
              if (op.table === 'staff' && state && Array.isArray(state.staff)) {
                const sIdx = state.staff.findIndex(function (r) { return r.id === row.id; });
                if (sIdx >= 0 && state.staff[sIdx].weekly_period_limit !== row.weekly_period_limit) {
                  state.staff[sIdx] = Object.assign({}, state.staff[sIdx], { weekly_period_limit: row.weekly_period_limit });
                }
              }
              let res = await client.from(op.table).upsert(row, { onConflict: 'id' });

              // Fallback if DB has a legacy CHECK constraint on staff.school_section
              if (res.error && op.table === 'staff' && String(res.error.message || '').toLowerCase().indexOf('school_section') !== -1 && row.school_section === 'Non-Teaching') {
                const fallbackRow = Object.assign({}, row, { school_section: 'Admin', eligibility_exam: 'NON_TEACHING' });
                const retrySec = await client.from('staff').upsert(fallbackRow, { onConflict: 'id' });
                if (!retrySec.error) {
                  if (state && Array.isArray(state.staff)) {
                    const sIdx2 = state.staff.findIndex(function (r) { return r.id === fallbackRow.id; });
                    if (sIdx2 >= 0) state.staff[sIdx2] = Object.assign({}, state.staff[sIdx2], { school_section: 'Admin', eligibility_exam: 'NON_TEACHING' });
                  }
                  res = retrySec;
                }
              }

              // Automatic fallback when a row already exists under a natural UNIQUE key with a different UUID
              if (res.error && isUniqueViolationErr(res.error) && NATURAL_CONFLICT_KEYS[op.table]) {
                const rowNoId = Object.assign({}, row);
                delete rowNoId.id;
                const retry = await client
                  .from(op.table)
                  .upsert(rowNoId, { onConflict: NATURAL_CONFLICT_KEYS[op.table] })
                  .select()
                  .maybeSingle();
                if (retry.error) throw retry.error;
                if (retry.data && retry.data.id && state && Array.isArray(state[op.table])) {
                  const localIdx = state[op.table].findIndex(function (r) { return r.id === op.id; });
                  if (localIdx >= 0) {
                    state[op.table][localIdx] = Object.assign({}, state[op.table][localIdx], retry.data);
                  }
                }
                res = retry;
              }

              if (res.error) throw res.error;
            } else if (op.type === 'delete') {
              const res = await client.from(op.table).delete().eq('id', op.id).eq('school_id', activeSchoolId);
              if (res.error) throw res.error;
            }
          } catch (err) {
            lastSyncError = (op.table || 'schools') + ': ' + (err.message || err);
            console.warn('Sync op failed (' + op.type + ' ' + (op.table || 'schools') + '):', err.message || err);
            failed.push(op);
            batchHadError = true;
          }
        }

        // Merge failed ops back ONLY if a newer op for the same key wasn't enqueued mid-flush
        if (failed.length) {
          const newer = pendingOps.slice();
          const merged = [];
          failed.forEach(function (fop) {
            const superseded = newer.some(function (nop) {
              if (fop.type === 'school') return nop.type === 'school';
              return nop.table === fop.table && nop.id === fop.id;
            });
            if (!superseded) merged.push(fop);
          });
          pendingOps = merged.concat(newer);
        }

        if (batchHadError) {
          overallOk = false;
          break; // Stop retrying immediately until next edit/online/manual sync
        }

        // If user clicked more items during await, loop immediately to flush those too
        if (!pendingOps.length && !flushAgain) break;
      }

      if (overallOk && pendingOps.length === 0) {
        lastSyncError = '';
        if (state) state.lastSyncedAt = new Date().toISOString();
        persistLocal();
        setSyncStatus('synced');
        return true;
      } else {
        persistLocal();
        setSyncStatus('offline');
        return false;
      }
    })();

    try {
      return await activeFlushPromise;
    } finally {
      activeFlushPromise = null;
    }
  }

  function sanitizeRowForCloud(table, rowObj) {
    const row = Object.assign({}, rowObj);
    delete row._localOnly;
    if (table === 'staff') {
      const wpl = parseInt(row.weekly_period_limit, 10);
      if (!Number.isFinite(wpl) || wpl < 1 || wpl > 48) {
        const isNT = row.school_section === 'Non-Teaching' || row.eligibility_exam === 'NON_TEACHING' || wpl === 0;
        row.weekly_period_limit = isNT ? 1 : 36;
      } else {
        row.weekly_period_limit = wpl;
      }
      if (row.cl_quota != null) {
        const cq = Number(row.cl_quota);
        if (!Number.isFinite(cq) || cq < 0) row.cl_quota = 0;
      }
    }
    return row;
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
    if (patch && patch.remark_templates && state.school && state.school.remark_templates) {
      const mergedRt = Object.assign({}, patch.remark_templates);
      ['_leave_ledger', '_staff_joining', '_sidebar_order'].forEach(function (k) {
        if (state.school.remark_templates[k] && !mergedRt[k]) {
          mergedRt[k] = state.school.remark_templates[k];
        }
      });
      patch = Object.assign({}, patch, { remark_templates: mergedRt });
    }
    Object.assign(state.school, patch);
    enqueueOp({ type: 'school' });
    emitChange();
  }

  function upsertRow(table, rowObj) {
    if (!state || !Array.isArray(state[table])) return null;
    const nowIso = new Date().toISOString();
    const cleanRow = sanitizeRowForCloud(table, Object.assign({}, rowObj, {
      id: rowObj.id || genUuid(),
      school_id: activeSchoolId,
      updated_at: nowIso
    }));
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

  async function fetchAllRowsPaginated(supabaseClient, table, schoolId, orderCol) {
    const PAGE_SIZE = 1000;
    const MAX_PAGES = 50; // Safety ceiling: 50,000 rows per table
    let allRows = [];

    for (let page = 0; page < MAX_PAGES; page++) {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      let query = supabaseClient.from(table).select('*').eq('school_id', schoolId);
      if (orderCol) query = query.order(orderCol, { ascending: true });
      query = query.order('id', { ascending: true }).range(from, to);

      const res = await query;
      if (res.error) return { data: null, error: res.error };
      const chunk = Array.isArray(res.data) ? res.data : [];
      allRows = allRows.concat(chunk);
      if (chunk.length < PAGE_SIZE) break;
    }
    return { data: allRows, error: null };
  }

  async function hydrateTableGroupSafe(supabaseClient, schoolId, tables, groupLabel) {
    try {
      const queries = await Promise.all(tables.map(function (tbl) {
        return fetchAllRowsPaginated(supabaseClient, tbl, schoolId, null);
      }));
      queries.forEach(function (q, idx) {
        const tbl = tables[idx];
        if (!q.error && Array.isArray(q.data)) {
          state[tbl] = q.data;
        } else if (q.error) {
          console.warn(groupLabel + ' table hydrate skipped (' + tbl + '):', q.error.message || q.error);
        }
      });
    } catch (grpErr) {
      console.warn(groupLabel + ' hydrate warning:', grpErr);
    }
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
        fetchAllRowsPaginated(supabaseClient, 'staff', schoolId, 'sort_order'),
        fetchAllRowsPaginated(supabaseClient, 'classes', schoolId, 'sort_order'),
        fetchAllRowsPaginated(supabaseClient, 'subjects', schoolId, 'sort_order'),
        fetchAllRowsPaginated(supabaseClient, 'class_subject_map', schoolId, null),
        fetchAllRowsPaginated(supabaseClient, 'timetables', schoolId, null),
        fetchAllRowsPaginated(supabaseClient, 'students', schoolId, null),
        fetchAllRowsPaginated(supabaseClient, 'tarij_overrides', schoolId, null),
        fetchAllRowsPaginated(supabaseClient, 'res_exam_plans', schoolId, null),
        fetchAllRowsPaginated(supabaseClient, 'res_marks', schoolId, null),
        fetchAllRowsPaginated(supabaseClient, 'res_student_meta', schoolId, null)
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

      // Hydrate all extended module table groups safely with full pagination
      await hydrateTableGroupSafe(supabaseClient, schoolId, FIN_TABLES, 'Finance');
      await hydrateTableGroupSafe(supabaseClient, schoolId, OPS_TABLES, 'Phase 8 Ops');
      await hydrateTableGroupSafe(supabaseClient, schoolId, PATCH85_TABLES, 'Patch 8.5');
      await hydrateTableGroupSafe(supabaseClient, schoolId, V21_TABLES, 'v2.1');
      await hydrateTableGroupSafe(supabaseClient, schoolId, V22_TABLES, 'v2.2');
      await hydrateTableGroupSafe(supabaseClient, schoolId, V23_TABLES, 'v2.3');
      await hydrateTableGroupSafe(supabaseClient, schoolId, V26_TABLES, 'v2.6');

      // CRITICAL: Never wipe unsynced local mutations (e.g. attendance marked offline or failed flush)
      if (pendingOps.length > 0) {
        applyPendingOverlayToState();
      } else {
        state.lastSyncedAt = new Date().toISOString();
      }

      persistLocal();
      setSyncStatus(pendingOps.length > 0 ? 'offline' : 'synced');
      return state;
    } catch (err) {
      lastSyncError = 'Hydrate: ' + (err && err.message ? err.message : String(err || 'Network error'));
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
      omr_results: state.omr_results,
      school_tours: state.school_tours
    };
  }

  function validateBackupPayload(parsed) {
    if (!parsed || typeof parsed !== 'object' || !parsed.school) {
      return { valid: false, reason: 'INVALID_FORMAT' };
    }
    const backupUdise = String(parsed.udiseCode || (parsed.school && parsed.school.udise_code) || '').trim();
    const currentUdise = String(activeUdise || '').trim();
    const udiseMismatch = Boolean(backupUdise && currentUdise && backupUdise !== currentUdise);

    let totalBackupRows = 0;
    let totalWillDeleteRows = 0;
    ARRAY_TABLES.forEach(function (tbl) {
      const incoming = Array.isArray(parsed[tbl]) ? parsed[tbl] : [];
      totalBackupRows += incoming.length;
      const incomingIds = new Set(incoming.map(function (r) { return r && r.id; }).filter(Boolean));
      const existing = (state && Array.isArray(state[tbl])) ? state[tbl] : [];
      existing.forEach(function (oldRow) {
        if (oldRow && oldRow.id && !incomingIds.has(oldRow.id)) {
          totalWillDeleteRows++;
        }
      });
    });

    return {
      valid: true,
      udiseMismatch: udiseMismatch,
      backupUdise: backupUdise,
      currentUdise: currentUdise,
      exportedAt: parsed.exportedAt || '',
      schoolName: (parsed.school.school_name_gu || parsed.school.school_name_en || ''),
      studentsCount: Array.isArray(parsed.students) ? parsed.students.length : 0,
      classesCount: Array.isArray(parsed.classes) ? parsed.classes.length : 0,
      staffCount: Array.isArray(parsed.staff) ? parsed.staff.length : 0,
      totalBackupRows: totalBackupRows,
      totalWillDeleteRows: totalWillDeleteRows
    };
  }

  async function restoreFromBackupPayload(parsed, opts) {
    const options = opts || {};
    const check = validateBackupPayload(parsed);
    if (!check.valid) {
      const err = new Error('Invalid backup JSON format');
      err.code = 'INVALID_FORMAT';
      throw err;
    }
    if (check.udiseMismatch && !options.allowCrossUdise) {
      const err = new Error('UDISE mismatch: backup belongs to ' + check.backupUdise + ', logged in as ' + check.currentUdise);
      err.code = 'UDISE_MISMATCH';
      err.backupUdise = check.backupUdise;
      err.currentUdise = check.currentUdise;
      throw err;
    }

    // Snapshot existing rows BEFORE overwriting so ghost rows absent from backup are explicitly deleted from cloud
    const previousStateByTable = {};
    ARRAY_TABLES.forEach(function (tbl) {
      previousStateByTable[tbl] = (state && Array.isArray(state[tbl])) ? state[tbl].slice() : [];
    });

    const base = createEmptyState(activeUdise, activeSchoolId);
    state.school = Object.assign(base.school, parsed.school, {
      school_id: activeSchoolId,
      udise_code: activeUdise
    });

    const deleteOps = [];
    const upsertOps = [];
    let restoredRows = 0;

    ARRAY_TABLES.forEach(function (tbl) {
      const arr = Array.isArray(parsed[tbl]) ? parsed[tbl] : [];
      const cleanedRows = arr.map(function (row) {
        return Object.assign({}, row, {
          id: row.id || genUuid(),
          school_id: activeSchoolId
        });
      });

      const restoredIds = new Set(cleanedRows.map(function (r) { return r.id; }));
      previousStateByTable[tbl].forEach(function (oldRow) {
        if (oldRow && oldRow.id && !restoredIds.has(oldRow.id)) {
          deleteOps.push({
            type: 'delete',
            table: tbl,
            id: oldRow.id,
            isReversal: Boolean(tbl === 'fin_transactions' && oldRow.tx_type === 'REVERSAL')
          });
        }
      });

      if (tbl === 'fin_transactions') {
        cleanedRows.sort(function (a, b) {
          const aRev = a.tx_type === 'REVERSAL' ? 1 : 0;
          const bRev = b.tx_type === 'REVERSAL' ? 1 : 0;
          return aRev - bRev;
        });
      }

      state[tbl] = cleanedRows;
      restoredRows += cleanedRows.length;
      cleanedRows.forEach(function (clean) {
        upsertOps.push({ type: 'upsert', table: tbl, id: clean.id, row: clean });
      });
    });

    // Queue order: deletes (child->parent) -> school -> upserts (parent->child)
    pendingOps = deleteOps.concat([{ type: 'school' }], upsertOps);

    persistLocal();
    emitChange();
    const synced = await flushPendingOps();
    let actualTotalRows = 0;
    ARRAY_TABLES.forEach(function (tbl) {
      if (state && Array.isArray(state[tbl])) actualTotalRows += state[tbl].length;
    });
    const pendingRemaining = pendingOps.length;
    const integrityOk = actualTotalRows === restoredRows;
    return {
      ok: true,
      synced: Boolean(synced && pendingRemaining === 0),
      integrityOk: integrityOk,
      restoredRows: restoredRows,
      actualTotalRows: actualTotalRows,
      deletedGhostRows: deleteOps.length,
      pendingRemaining: pendingRemaining
    };
  }

  function wipePhotoIndexedDb(udise) {
    return new Promise(function (resolve) {
      if (!udise || typeof indexedDB === 'undefined') { resolve(false); return; }
      const dbName = (CFG.PHOTO_DB_PREFIX || 'ss_suite_photos_') + udise;
      let settled = false;
      const done = function (ok) {
        if (settled) return;
        settled = true;
        resolve(ok);
      };
      try {
        const req = indexedDB.open(dbName);
        req.onsuccess = function () {
          const db = req.result;
          try {
            const stores = Array.from(db.objectStoreNames || []);
            if (stores.length > 0) {
              const tx = db.transaction(stores, 'readwrite');
              stores.forEach(function (sn) {
                try { tx.objectStore(sn).clear(); } catch (e) { /* ignore */ }
              });
              tx.oncomplete = function () {
                try { db.close(); } catch (e) { /* ignore */ }
                try { indexedDB.deleteDatabase(dbName); } catch (e) { /* ignore */ }
                done(true);
              };
              tx.onerror = function () {
                try { db.close(); } catch (e) { /* ignore */ }
                done(false);
              };
            } else {
              try { db.close(); } catch (e) { /* ignore */ }
              try { indexedDB.deleteDatabase(dbName); } catch (e) { /* ignore */ }
              done(true);
            }
          } catch (innerErr) {
            try { db.close(); } catch (e) { /* ignore */ }
            done(false);
          }
        };
        req.onerror = function () { done(false); };
        setTimeout(function () { done(false); }, 1500);
      } catch (err) {
        done(false);
      }
    });
  }

  async function wipeLocalDeviceCache(udiseOverride, opts) {
    const u = String(udiseOverride || activeUdise || '').trim();
    const options = opts || {};
    if (u) {
      try { localStorage.removeItem(storageKey(u)); } catch (e) { /* ignore */ }
      try { localStorage.removeItem(queueKey(u)); } catch (e) { /* ignore */ }
    }
    if (options.clearLastUdise && CFG.ACTIVE_UDISE_KEY) {
      try { localStorage.removeItem(CFG.ACTIVE_UDISE_KEY); } catch (e) { /* ignore */ }
    }
    if (u) {
      await wipePhotoIndexedDb(u);
    }
    return true;
  }

  function clearMemoryOnLogout(opts) {
    clearTimeout(flushTimer);
    const options = opts || {};
    const prevUdise = activeUdise;
    const prevSchoolId = activeSchoolId;
    const hadPending = pendingOps.length;
    const isOfflineMode = !prevSchoolId || prevSchoolId === 'offline-local' ||
      (global.SS_AUTH && typeof global.SS_AUTH.isOfflineLocal === 'function' && global.SS_AUTH.isOfflineLocal());

    state = null;
    activeUdise = '';
    activeSchoolId = '';
    pendingOps = [];
    syncStatus = 'local';

    // Shared-PC privacy: automatically wipe cached school data & photos when synced (or forced)
    if (prevUdise && !isOfflineMode && (hadPending === 0 || options.forceWipe)) {
      wipeLocalDeviceCache(prevUdise, { clearLastUdise: Boolean(options.clearLastUdise) });
    }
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

  // Flush debounced writes immediately before tab hide / close / refresh so edits never get cut off
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && state) {
        persistLocal();
        if (pendingOps.length > 0) flushPendingOps();
      }
    });
  }
  global.addEventListener('pagehide', function () {
    if (state) {
      persistLocal();
      if (pendingOps.length > 0) flushPendingOps();
    }
  });

  function getLastSyncError() { return lastSyncError; }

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
    validateBackupPayload,
    restoreFromBackupPayload,
    wipeLocalDeviceCache,
    clearMemoryOnLogout,
    getState,
    getSyncStatus,
    getPendingCount,
    getLastSyncError,
    subscribe
  };
})(window);
