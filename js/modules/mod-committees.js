/* ==========================================================================
   MODULE 11: COMMITTEES & MEETINGS (v2.2 — સમિતિ અને સભા સંચાલન)
   Covers #7 SMC (Members, Notice/Agenda, Attendance, ઠરાવ બુક, Annual SDP),
          #8 Bal Samiti / Bal Sansad (linked to GR students & staff),
          #9 Parent-Teacher Meetings (PTA — linked to GR students & parents).
   Strictly SMC-only (SMDC discontinued). Zero prefilled demo data.
   ========================================================================== */
(function (global) {
  'use strict';

  let viewMode = 'hub'; // 'hub' | 'section'
  let activeTab = 'smc_members'; // smc_members | smc_tharav | smc_plan | bal_samiti | pta

  const BAL_TILE_COLORS = [
    '#1E3A5F', '#0F766E', '#2563EB', '#7C3AED',
    '#D97706', '#15803D', '#BE123C', '#0369A1',
    '#4F46E5', '#C2410C'
  ];

  function ensureCommHubStyles() {
    if (document.getElementById('cm2-hub-inline-css')) return;
    const style = document.createElement('style');
    style.id = 'cm2-hub-inline-css';
    style.textContent =
      '.cm2-ws-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 16px;border-radius:16px;background:linear-gradient(135deg,#1E3A5F 0%,#0F766E 100%);color:#FFFFFF;box-shadow:0 4px 14px rgba(30,58,95,0.14);}' +
      '.cm2-ws-title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:#FFFFFF;margin:0;line-height:1.25;}' +
      '.cm2-ws-controls{display:flex;align-items:center;gap:8px;flex-wrap:nowrap;}' +
      '.cm2-ws-select{height:36px;border-radius:10px;border:none;font-size:13px;font-weight:700;padding:0 10px;background:#FFFFFF;color:#1E3A5F;min-width:170px;max-width:250px;cursor:pointer;}' +
      '.cm2-hub-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:18px;}' +
      '.cm2-hub-tile{appearance:none;background:#FFFFFF;border:1.5px solid #E2E8F0;border-radius:18px;padding:24px 16px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;cursor:pointer;transition:transform 0.16s ease,box-shadow 0.16s ease,border-color 0.16s ease;font-family:inherit;min-height:186px;}' +
      '.cm2-hub-tile:hover{transform:translateY(-3px);border-color:#1E3A5F;box-shadow:0 10px 24px rgba(30,58,95,0.10);}' +
      '.cm2-hub-tile:active{transform:translateY(0);}' +
      '.cm2-hub-circle{width:64px;height:64px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:28px;line-height:1;box-shadow:0 6px 14px rgba(15,23,42,0.12);flex-shrink:0;}' +
      '.cm2-hub-name{font-size:14.5px;font-weight:700;color:#1E3A5F;line-height:1.35;}' +
      '.cm2-hub-count{font-size:12px;font-weight:600;color:#0F766E;background:#F0FDFA;border:1px solid #CCFBF1;padding:3px 11px;border-radius:999px;font-variant-numeric:tabular-nums;}' +
      '@media (max-width:640px){.cm2-ws-bar{padding:10px 12px;gap:8px;}.cm2-ws-title{display:none;}.cm2-ws-controls{width:100%;}.cm2-ws-select{flex:1;min-width:0;max-width:none;}}' +
      '@media (max-width:540px){.cm2-hub-grid{grid-template-columns:repeat(2,1fr);gap:12px;}.cm2-hub-tile{padding:18px 10px 16px;min-height:164px;gap:9px;}.cm2-hub-circle{width:56px;height:56px;font-size:24px;}.cm2-hub-name{font-size:13.2px;}}';
    document.head.appendChild(style);
  }
  let hostEl = null;
  let activeBalId = null;
  let activeBalSection = 'register'; // 'register' | 'meetings'
  let activeBalSubTab = 0;
  let balLibFilter = 'all'; // 'all' | 'overdue'

  const GUJ_DAYS = ['રવિવાર', 'સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર'];
  const BAL_KIND_META = {
    prayer:          { icon: '🙏', gu: 'પ્રાર્થના સમિતિ',             en: 'Prayer & Assembly' },
    cleanliness:     { icon: '🧹', gu: 'સ્વચ્છતા સમિતિ',              en: 'Cleanliness' },
    health:          { icon: '🩺', gu: 'પાણી અને આરોગ્ય સમિતિ',       en: 'Water & Health' },
    library:         { icon: '📚', gu: 'પુસ્તકાલય સમિતિ',             en: 'Library' },
    sports_cultural: { icon: '🏆', gu: 'રમતગમત અને સાંસ્કૃતિક સમિતિ', en: 'Sports & Cultural' },
    discipline:      { icon: '🛡️', gu: 'શિસ્ત અને સુરક્ષા સમિતિ',      en: 'Discipline & Safety' },
    general:         { icon: '🧒', gu: 'સામાન્ય / અન્ય સમિતિ',         en: 'General / Custom' }
  };

  function balUid(pref) {
    return (pref || 'bl') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  function gujDayFromIso(iso) {
    if (!iso) return '';
    const p = String(iso).slice(0, 10).split('-').map(Number);
    if (p.length !== 3) return '';
    const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return isNaN(d.getTime()) ? '' : GUJ_DAYS[d.getUTCDay()];
  }

  function detectBalKind(bs) {
    if (bs && bs.activity_logs && !Array.isArray(bs.activity_logs) && bs.activity_logs.kind && BAL_KIND_META[bs.activity_logs.kind]) {
      return bs.activity_logs.kind;
    }
    const nm = (String((bs && bs.committee_name_gu) || '') + ' ' + String((bs && bs.committee_name_en) || '')).toLowerCase();
    if (/પ્રાર્થના|prayer|assembly/.test(nm)) return 'prayer';
    if (/સ્વચ્છતા|સફાઈ|clean/.test(nm)) return 'cleanliness';
    if (/આરોગ્ય|સ્વાસ્થ્ય|પાણી|health|water/.test(nm)) return 'health';
    if (/પુસ્તકાલય|library/.test(nm)) return 'library';
    if (/રમત|સાંસ્કૃતિક|પ્રવૃતિ|sport|cultur|activit/.test(nm)) return 'sports_cultural';
    if (/શિસ્ત|સુરક્ષા|discipline|safety/.test(nm)) return 'discipline';
    return 'general';
  }

  function normalizeBalData(bs) {
    const raw = bs ? bs.activity_logs : null;
    const baseObj = {
      _v: 2,
      kind: detectBalKind(bs),
      prayerTurns: [],
      prayerSpecial: [],
      cleanTurns: [],
      cleanRatings: [],
      healthTreatments: [],
      healthStock: [],
      libraryIssues: [],
      activityEvents: [],
      sportsIssues: [],
      sportsStock: [],
      disciplineRules: [],
      disciplineCases: [],
      general: [],
      meetings: []
    };
    if (Array.isArray(raw)) {
      baseObj.general = raw.slice();
      return baseObj;
    }
    if (raw && typeof raw === 'object') {
      return Object.assign(baseObj, raw, { kind: raw.kind && BAL_KIND_META[raw.kind] ? raw.kind : baseObj.kind });
    }
    return baseObj;
  }

  function countBalLogs(bs) {
    const d = normalizeBalData(bs);
    const kind = d.kind;
    let regCnt = 0;
    if (kind === 'prayer') regCnt = d.prayerTurns.length + d.prayerSpecial.length;
    else if (kind === 'cleanliness') regCnt = d.cleanTurns.length + d.cleanRatings.length;
    else if (kind === 'health') regCnt = d.healthTreatments.length + d.healthStock.length;
    else if (kind === 'library') regCnt = d.libraryIssues.length;
    else if (kind === 'sports_cultural') regCnt = d.activityEvents.length + d.sportsIssues.length + d.sportsStock.length;
    else if (kind === 'discipline') regCnt = d.disciplineRules.length + d.disciplineCases.length;
    else regCnt = d.general.length;
    return { reg: regCnt, meetings: (d.meetings || []).length };
  }

  function saveBalData(bs, nextData) {
    global.SS_STORE.upsertRow('bal_samitis', Object.assign({}, bs, { activity_logs: nextData }));
  }

  function balStuName(s, gu) {
    if (!s) return '—';
    const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
    return nm + (s.standard ? (' (' + s.standard + (s.division ? '-' + s.division : '') + ')') : '');
  }

  function balClsName(classes, cid, gu) {
    const c = (classes || []).find(function (x) { return x.id === cid; });
    if (!c) return cid || '—';
    return (gu ? 'ધો. ' : 'Std ') + c.standard + (c.division ? '-' + c.division : '');
  }

  function getBalGenderCounts(bs, stuMap) {
    const allIds = Array.from(new Set((bs.president_student_id ? [bs.president_student_id] : []).concat(Array.isArray(bs.member_student_ids) ? bs.member_student_ids : [])));
    let boys = 0, girls = 0;
    allIds.forEach(function (sid) {
      const s = stuMap[sid];
      if (!s) return;
      if (s.gender === 'Boy' || s.gender === 'Male' || s.gender === 'કુમાર') boys++;
      else if (s.gender === 'Girl' || s.gender === 'Female' || s.gender === 'કન્યા') girls++;
    });
    return { total: allIds.length, boys: boys, girls: girls };
  }

  function isExpiringSoon(iso) {
    if (!iso) return false;
    const p = String(iso).slice(0, 10).split('-').map(Number);
    if (p.length !== 3) return false;
    const diff = (Date.UTC(p[0], p[1] - 1, p[2]) - Date.now()) / 86400000;
    return diff <= 30;
  }

  function getBestCleanClassLabel(cleanRatings, classes, gu) {
    if (!cleanRatings || !cleanRatings.length) return '';
    const map = {};
    cleanRatings.forEach(function (r) {
      if (!r.classId) return;
      if (!map[r.classId]) map[r.classId] = { sum: 0, cnt: 0 };
      map[r.classId].sum += Number(r.rating) || 0;
      map[r.classId].cnt += 1;
    });
    let bestId = '', bestAvg = -1;
    Object.keys(map).forEach(function (cid) {
      const avg = map[cid].sum / map[cid].cnt;
      if (avg > bestAvg) { bestAvg = avg; bestId = cid; }
    });
    return bestId ? (balClsName(classes, bestId, gu) + ' (' + bestAvg.toFixed(1) + ' ★)') : '';
  }

  async function copyToClipboard(txt, okMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(txt);
      } else {
        const ta = document.createElement('textarea');
        ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
      }
      global.SS_UI.showToast(okMsg, 'success');
    } catch (e) {
      global.SS_UI.showToast('Copy failed', 'error');
    }
  }

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }
  function todayIso() { return global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10); }
  function fmtDate(iso) { return global.SS_OPS_CALC ? global.SS_OPS_CALC.fmtDate(iso) : (iso || '—'); }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  const SMC_RES_STAGES = [
    { key: 'PROPOSED',    dbStatus: 'APPROVED',    gu: '૧. પ્રસ્તાવિત',   en: '1. Proposed',    cls: 'badge-muted' },
    { key: 'APPROVED',    dbStatus: 'APPROVED',    gu: '૨. મંજૂર',       en: '2. Approved',    cls: 'badge-navy' },
    { key: 'ASSIGNED',    dbStatus: 'IN_PROGRESS', gu: '૩. સોંપેલ',      en: '3. Assigned',    cls: 'badge-warn' },
    { key: 'IMPLEMENTED', dbStatus: 'IMPLEMENTED', gu: '૪. અમલીકૃત',    en: '4. Implemented', cls: 'badge-teal' },
    { key: 'VERIFIED',    dbStatus: 'IMPLEMENTED', gu: '૫. ચકાસાયેલ ✓', en: '5. Verified ✓',  cls: 'badge-success' }
  ];

  function parseSmcResMeta(r) {
    const raw = String((r && r.remarks) || '');
    const m = raw.match(/\[LC:([A-Z_]+)\|RESP:([^|\]]*)\|DUE:([^\]]*)\]/);
    let stage = 'APPROVED';
    let resp = '';
    let due = '';
    if (m) {
      stage = m[1]; resp = m[2].trim(); due = m[3].trim();
    } else if (r && r.status === 'IMPLEMENTED') {
      stage = 'IMPLEMENTED';
    } else if (r && r.status === 'IN_PROGRESS') {
      stage = 'ASSIGNED';
    }
    const meta = SMC_RES_STAGES.find(function (s) { return s.key === stage; }) || SMC_RES_STAGES[1];
    const cleanRem = raw.replace(/\s*\[LC:[^\]]*\]\s*/g, '').trim();
    return { stage: meta.key, meta: meta, resp: resp, due: due, cleanRem: cleanRem };
  }

  function encodeSmcResRemarks(stageKey, resp, due, cleanRem) {
    const tag = '[LC:' + stageKey + '|RESP:' + String(resp || '').replace(/[|\]]/g, '') + '|DUE:' + String(due || '').replace(/[|\]]/g, '') + ']';
    return (cleanRem ? (cleanRem + ' ') : '') + tag;
  }

  function openSmcResProgressModal(resObj) {
    const gu = isGu();
    const info = parseSmcResMeta(resObj);
    const body = '<form class="stack-md">' +
      '<div class="sub-box" style="font-size:12.5px;"><strong>' + (gu ? 'ઠરાવ નં. ' : 'Res. ') + esc(resObj.resolution_no || '—') + '</strong> — ' + esc(resObj.agenda_title) + '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'ઠરાવ અમલીકરણ તબક્કો (Lifecycle Stage)' : 'Resolution Lifecycle Stage') + '</label>' +
        '<select id="fsrp-stage" class="select-control">' +
          SMC_RES_STAGES.map(function (stObj) {
            return '<option value="' + stObj.key + '"' + (info.stage === stObj.key ? ' selected' : '') + '>' + esc(gu ? stObj.gu : stObj.en) + '</option>';
          }).join('') +
        '</select></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જવાબદાર વ્યક્તિ (Assigned To)' : 'Responsible Person') + '</label><input type="text" id="fsrp-resp" class="input-control" value="' + esc(info.resp) + '" placeholder="' + (gu ? 'દા.ત. આચાર્યશ્રી / SMC અધ્યક્ષ' : 'e.g., Principal / SMC Chair') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અંતિમ તારીખ (Deadline)' : 'Target Deadline') + '</label><input type="date" id="fsrp-due" class="input-control" value="' + esc(info.due) + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'અમલીકરણ / ચકાસણી નોંધ' : 'Implementation / Verification Note') + '</label><textarea id="fsrp-imp" rows="3" class="textarea-control">' + esc(resObj.implementation_note || '') + '</textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fsrp-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'પ્રગતિ અપડેટ કરો' : 'Update Progress') + '</button>';
    global.SS_UI.openModal(gu ? '📌 SMC ઠરાવ અમલીકરણ પ્રગતિ' : '📌 Update SMC Resolution Lifecycle', body, foot);
    document.getElementById('fsrp-save').addEventListener('click', function () {
      const stKey = document.getElementById('fsrp-stage').value;
      const stMeta = SMC_RES_STAGES.find(function (s) { return s.key === stKey; }) || SMC_RES_STAGES[1];
      const resp = (document.getElementById('fsrp-resp').value || '').trim();
      const due = document.getElementById('fsrp-due').value || '';
      const imp = (document.getElementById('fsrp-imp').value || '').trim();
      global.SS_STORE.upsertRow('smc_resolutions', Object.assign({}, resObj, {
        status: stMeta.dbStatus,
        implementation_note: imp,
        remarks: encodeSmcResRemarks(stKey, resp, due, info.cleanRem)
      }));
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'ઠરાવ પ્રગતિ અપડેટ થઈ!' : 'Resolution lifecycle updated!', 'success');
      refresh();
    });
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

  const SMC_ROLE_META = {
    CHAIRPERSON:      { rank: 1, gu: 'અધ્યક્ષ',                  en: 'Chairperson',           typeGu: 'વાલી સભ્ય',         typeEn: 'Parent Member',  isParent: true,  isStaff: false },
    VICE_CHAIR:       { rank: 2, gu: 'ઉપાધ્યક્ષ',                en: 'Vice-Chairperson',      typeGu: 'વાલી સભ્ય',         typeEn: 'Parent Member',  isParent: true,  isStaff: false },
    MEMBER_SECRETARY: { rank: 3, gu: 'સભ્ય સચિવ (આચાર્ય)',        en: 'Member Secretary',      typeGu: 'શાળા પ્રતિનિધિ',     typeEn: 'School Rep',     isParent: false, isStaff: true  },
    TEACHER:          { rank: 4, gu: 'શિક્ષક પ્રતિનિધિ',         en: 'Teacher Representative',typeGu: 'શાળા પ્રતિનિધિ',     typeEn: 'School Rep',     isParent: false, isStaff: true  },
    EDUCATIONIST:     { rank: 5, gu: 'શિક્ષણવિદ્',               en: 'Educationist',          typeGu: 'શિક્ષણવિદ્',        typeEn: 'Educationist',   isParent: false, isStaff: false },
    LOCAL_REP:        { rank: 6, gu: 'સ્થાનિક ચૂંટાયેલ પ્રતિનિધિ', en: 'Local Elected Rep',     typeGu: 'સ્થાનિક પ્રતિનિધિ',  typeEn: 'Local Elected',  isParent: false, isStaff: false },
    LOCAL_MASON:      { rank: 7, gu: 'કડિયો (સ્થાનિક કડિયો)',     en: 'Local Mason',           typeGu: 'સ્થાનિક કડિયો',      typeEn: 'Local Mason',    isParent: false, isStaff: false },
    WOMAN_REP:        { rank: 8, gu: 'સભ્ય (મહિલા પ્રતિનિધિ)',    en: 'Member (Women Rep)',    typeGu: 'મહિલા પ્રતિનિધિ',    typeEn: 'Women Rep',      isParent: true,  isStaff: false },
    PARENT:           { rank: 9, gu: 'વાલી સભ્ય',                en: 'Parent Member',         typeGu: 'વાલી સભ્ય',         typeEn: 'Parent Member',  isParent: true,  isStaff: false }
  };

  const SMC_ROLE_ORDER = [
    'CHAIRPERSON', 'VICE_CHAIR', 'MEMBER_SECRETARY', 'TEACHER',
    'EDUCATIONIST', 'LOCAL_REP', 'LOCAL_MASON', 'WOMAN_REP', 'PARENT'
  ];

  function smcLockStorageKey(st) {
    const udise = (st && st.school && st.school.udise_code) || (st && st.udiseCode) || 'LOCAL';
    const ay = (st && st.school && st.school.academic_year) || '2026-27';
    return 'ss_smc_lock_' + udise + '_' + ay;
  }

  function isSmcLocked(st) {
    try { return localStorage.getItem(smcLockStorageKey(st)) === '1'; } catch (e) { return false; }
  }

  function setSmcLocked(st, locked) {
    try {
      if (locked) localStorage.setItem(smcLockStorageKey(st), '1');
      else localStorage.removeItem(smcLockStorageKey(st));
    } catch (e) { /* ignore */ }
  }

  function getSmcRoleLabel(roleType, gu) {
    const meta = SMC_ROLE_META[roleType];
    if (meta) return gu ? meta.gu : meta.en;
    return roleType || '—';
  }

  function getSmcTypeLabel(roleType, gu) {
    const meta = SMC_ROLE_META[roleType];
    if (meta) return gu ? meta.typeGu : meta.typeEn;
    return '—';
  }

  function resolveMemberChild(m, stuMap, gu) {
    const stu = m.student_id && stuMap ? stuMap[m.student_id] : null;
    if (stu) {
      const stdTxt = (gu ? 'ધો. ' : 'Std ') + stu.standard + (stu.division ? '-' + stu.division : '');
      const nmTxt = gu ? (stu.full_name_gu || stu.full_name_en) : (stu.full_name_en || stu.full_name_gu);
      const uidTxt = stu.child_uid || m.child_uid || '';
      return { std: stdTxt, name: nmTxt, uid: uidTxt };
    }
    if (m.child_std || m.child_name || m.child_uid) {
      return { std: m.child_std || '', name: m.child_name || '', uid: m.child_uid || '' };
    }
    return { std: '', name: m.child_info || '', uid: '' };
  }

  function getSmcStats(st) {
    const active = (st.smc_members || []).filter(function (m) { return m.is_active !== false; }).slice().sort(function (a, b) {
      const ra = (SMC_ROLE_META[a.role_type] && SMC_ROLE_META[a.role_type].rank) || 99;
      const rb = (SMC_ROLE_META[b.role_type] && SMC_ROLE_META[b.role_type].rank) || 99;
      if (ra !== rb) return ra - rb;
      return (a.sort_order || 0) - (b.sort_order || 0);
    });
    const total = active.length;
    const women = active.filter(function (m) { return m.gender === 'Female'; }).length;
    const parents = active.filter(function (m) {
      return SMC_ROLE_META[m.role_type] ? SMC_ROLE_META[m.role_type].isParent : ['CHAIRPERSON', 'VICE_CHAIR', 'PARENT', 'WOMAN_REP'].includes(m.role_type);
    }).length;
    const teachers = active.filter(function (m) { return m.role_type === 'TEACHER'; }).length;
    const secretaries = active.filter(function (m) { return m.role_type === 'MEMBER_SECRETARY'; }).length;
    const womenPct = total > 0 ? Math.round((women / total) * 100) : 0;
    const parentPct = total > 0 ? Math.round((parents / total) * 100) : 0;

    // Live active GR enrolment -> Gujarat SSA SMC size slab
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; }).length;
    let minMembers = 12, maxMembers = 15, slabLabel = '0–100';
    if (activeStudents > 500) { minMembers = 20; maxMembers = 25; slabLabel = '501+'; }
    else if (activeStudents > 100) { minMembers = 15; maxMembers = 20; slabLabel = '101–500'; }
    const countOk = total >= minMembers && total <= maxMembers;
    const allOk = countOk && womenPct >= 50 && parentPct >= 75 && teachers >= 1 && secretaries >= 1;

    return {
      active: active,
      total: total,
      women: women,
      parents: parents,
      teachers: teachers,
      secretaries: secretaries,
      womenPct: womenPct,
      parentPct: parentPct,
      activeStudents: activeStudents,
      minMembers: minMembers,
      maxMembers: maxMembers,
      slabLabel: slabLabel,
      countOk: countOk,
      allOk: allOk
    };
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
    ensureCommHubStyles();
    const st = global.SS_STORE.getState();
    if (!st) return;

    const gu = isGu();
    const smc = getSmcStats(st);
    const locked = isSmcLocked(st);
    const resCnt = (st.smc_resolutions || []).length;
    const meetCnt = (st.smc_meetings || []).length;
    const planCnt = (st.smc_work_plan || []).length;
    const balCnt = (st.bal_samitis || []).length;
    const ptaCnt = (st.pta_meetings || []).length;

    const tabs = [
      {
        id: 'smc_members', icon: '🤝', color: '#1E3A5F',
        label: gu ? 'SMC સભ્યો' : 'SMC Members',
        pill: (locked ? '🔒 ' : '') + smc.total + ' ' + (gu ? 'સભ્યો' : 'Members')
      },
      {
        id: 'smc_tharav', icon: '📜', color: '#0F766E',
        label: gu ? 'SMC સભા & ઠરાવ બુક' : 'SMC & ઠરાવ બુક',
        pill: resCnt + ' ' + (gu ? 'ઠરાવ' : 'Res.') + (meetCnt ? (' • ' + meetCnt + ' ' + (gu ? 'સભા' : 'Mtg')) : '')
      },
      {
        id: 'smc_plan', icon: '📋', color: '#2563EB',
        label: gu ? 'વાર્ષિક આયોજન (SDP)' : 'Annual Plan (SDP)',
        pill: planCnt + ' ' + (gu ? 'કાર્યો' : 'Items')
      },
      {
        id: 'bal_samiti', icon: '🧒', color: '#7C3AED',
        label: gu ? 'બાળ સમિતિઓ' : 'Bal Samiti',
        pill: balCnt + ' ' + (gu ? 'સમિતિઓ' : 'Committees')
      },
      {
        id: 'pta', icon: '👨‍👩‍👧', color: '#D97706',
        label: gu ? 'વાલી સભા (PTA)' : 'Parent Meetings',
        pill: ptaCnt + ' ' + (gu ? 'સભા' : 'Meetings')
      }
    ];

    if (viewMode === 'hub') {
      const hubTilesHtml = tabs.map(function (tb) {
        return '<button type="button" class="cm2-hub-tile" data-cm2-act="open-sec" data-val="' + tb.id + '">' +
          '<div class="cm2-hub-circle" style="background:' + tb.color + ';">' + tb.icon + '</div>' +
          '<div class="cm2-hub-name">' + esc(tb.label) + '</div>' +
          '<div class="cm2-hub-count">' + esc(tb.pill) + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-lg">' +
          '<div class="cm2-ws-bar" style="padding:14px 16px;">' +
            '<div style="display:flex;align-items:center;gap:8px;min-width:0;">' +
              '<span style="font-size:20px;line-height:1;">🤝</span>' +
              '<h2 style="margin:0;font-size:16px;font-weight:700;color:#FFFFFF;line-height:1.25;">' + (gu ? 'સમિતિ અને સભા સંચાલન' : 'Committees & Meetings') + '</h2>' +
            '</div>' +
            '<button type="button" class="btn btn-white-hero btn-sm" data-cm2-act="xl-comm" style="white-space:nowrap;">📊 ' + (gu ? 'Excel' : 'Export Excel') + '</button>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📚</span><span>' + (gu ? 'સમિતિ વિભાગ પસંદ કરો (' + tabs.length + ' વિભાગ)' : 'Select Section (' + tabs.length + ' Sections)') + '</span></h3></div>' +
              '<span class="badge badge-teal">SMC &bull; ' + (gu ? 'બાળ સમિતિ' : 'Bal Samiti') + ' &bull; PTA</span>' +
            '</div>' +
            '<div class="card-pad">' +
              '<div class="cm2-hub-grid">' + hubTilesHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

      bindEvents(container);
      return;
    }

    const activeSec = tabs.find(function (tb) { return tb.id === activeTab; }) || tabs[0];
    let body = '';
    if (activeTab === 'smc_members') body = buildSmcMembersHtml(st, smc, gu);
    else if (activeTab === 'smc_tharav') body = buildSmcTharavHtml(st, smc, gu);
    else if (activeTab === 'smc_plan') body = buildSmcPlanHtml(st, gu);
    else if (activeTab === 'bal_samiti') body = buildBalSamitiHtml(st, gu);
    else body = buildPtaHtml(st, gu);

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="cm2-ws-bar">' +
          '<h2 class="cm2-ws-title"><span>' + activeSec.icon + '</span><span>' + esc(activeSec.label) + '</span></h2>' +
          '<div class="cm2-ws-controls">' +
            '<button type="button" class="btn btn-white-hero btn-sm" data-cm2-act="back-hub" style="white-space:nowrap;flex-shrink:0;">← ' + (gu ? 'બધી સમિતિઓ' : 'All Committees') + '</button>' +
            '<select id="cm2-sec-switch" class="cm2-ws-select">' +
              tabs.map(function (tb) {
                return '<option value="' + tb.id + '"' + (tb.id === activeTab ? ' selected' : '') + '>' + tb.icon + ' ' + esc(tb.label) + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        body +
      '</div>';

    bindEvents(container);
  }

  /* ---------- TAB 1: SMC MEMBER REGISTER (SSA STRUCTURE + COMPLIANCE + LOCK) ---------- */
  function buildSmcMembersHtml(st, smc, gu) {
    const locked = isSmcLocked(st);
    const stuMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });

    const chip = function (ok, txt) {
      return '<span class="badge ' + (ok ? 'badge-success' : 'badge-warn') + '" style="font-size:11.5px;">' + (ok ? '✓ ' : '● ') + esc(txt) + '</span>';
    };

    const complianceBanner =
      '<div class="card" style="border-left:4px solid ' + (smc.allOk ? 'var(--success-600)' : 'var(--navy-700)') + ';">' +
        '<div class="card-pad stack-sm">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
            '<div style="font-size:13px;font-weight:700;color:var(--navy-800);">' +
              '📊 ' + (gu
                ? ('SSA SMC પાત્રતા માળખું — ચાલુ GR વિદ્યાર્થીઓ: ' + smc.activeStudents + ' (સ્લેબ ' + smc.slabLabel + ' → ' + smc.minMembers + '–' + smc.maxMembers + ' સભ્યો)')
                : ('SSA SMC Enrolment Norm — Active GR Students: ' + smc.activeStudents + ' (Slab ' + smc.slabLabel + ' → ' + smc.minMembers + '–' + smc.maxMembers + ' Members)')) +
            '</div>' +
            (locked
              ? '<span class="badge badge-danger">🔒 ' + (gu ? 'SMC માળખું લોક છે' : 'SMC Structure Locked') + '</span>'
              : '<span class="badge ' + (smc.allOk ? 'badge-success' : 'badge-navy') + '">' + (smc.allOk ? (gu ? '✅ SSA નિયમ પૂર્ણ' : '✅ SSA Compliant') : (gu ? 'માળખું અપડેટ ચાલુ' : 'In Progress')) + '</span>') +
          '</div>' +
          '<div class="btn-row">' +
            chip(smc.countOk, (gu ? 'કુલ સભ્યો: ' : 'Members: ') + smc.total + ' / ' + smc.minMembers + '–' + smc.maxMembers) +
            chip(smc.parentPct >= 75, (gu ? 'વાલી સભ્યો: ' : 'Parents: ') + smc.parents + ' (' + smc.parentPct + '% / ≥75%)') +
            chip(smc.womenPct >= 50, (gu ? 'મહિલા: ' : 'Women: ') + smc.women + ' (' + smc.womenPct + '% / ≥50%)') +
            chip(smc.teachers >= 1, (gu ? 'શિક્ષક: ' : 'Teacher: ') + smc.teachers + '/1') +
            chip(smc.secretaries >= 1, (gu ? 'સભ્ય સચિવ: ' : 'Secretary: ') + smc.secretaries + '/1') +
          '</div>' +
        '</div>' +
      '</div>';

    const rows = smc.active.map(function (m, idx) {
      const roleTxt = getSmcRoleLabel(m.role_type, gu);
      const typeTxt = getSmcTypeLabel(m.role_type, gu);
      const ch = resolveMemberChild(m, stuMap, gu);
      const childDisplay = ch.name
        ? ('<div><strong>' + esc(ch.name) + '</strong></div>' + (ch.uid ? ('<div class="field-hint fin-num">UID: ' + esc(ch.uid) + '</div>') : ''))
        : '<span style="color:var(--text-faint);">—</span>';
      const termHint = (m.term_start || m.term_end)
        ? (' • ' + esc(m.term_start ? fmtDate(m.term_start) : '—') + ' → ' + esc(m.term_end ? fmtDate(m.term_end) : '—'))
        : '';

      return '<tr>' +
        '<td class="text-center"><strong>' + (idx + 1) + '</strong></td>' +
        '<td><span class="badge badge-navy">' + esc(roleTxt) + '</span></td>' +
        '<td style="font-size:12px;color:var(--text-muted);font-weight:600;">' + esc(typeTxt) + '</td>' +
        '<td><strong>' + esc(m.member_name) + '</strong><div class="field-hint">' + esc(m.category || 'GEN') + termHint + '</div></td>' +
        '<td class="text-center">' + (m.gender === 'Female' ? (gu ? 'મહિલા' : 'Female') : (gu ? 'પુરુષ' : 'Male')) + '</td>' +
        '<td class="fin-num">' + esc(m.mobile || '—') + '</td>' +
        '<td class="text-center">' + (ch.std ? ('<span class="badge badge-teal">' + esc(ch.std) + '</span>') : '—') + '</td>' +
        '<td>' + childDisplay + '</td>' +
        '<td class="text-right" style="white-space:nowrap;">' +
          (locked
            ? '<span style="font-size:11.5px;color:var(--text-faint);">🔒</span>'
            : ('<div class="btn-row" style="justify-content:flex-end;">' +
                '<button type="button" class="btn btn-outline btn-sm" data-cm2-act="edit-smc-mem" data-id="' + esc(m.id) + '" title="' + (gu ? 'સુધારો' : 'Edit') + '">✏️</button>' +
                '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="del-smc-mem" data-id="' + esc(m.id) + '" title="' + (gu ? 'દૂર કરો' : 'Delete') + '">🗑️</button>' +
              '</div>')) +
        '</td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="stack-md">' +
        complianceBanner +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div><h3 class="card-title"><span>🤝</span><span>' + (gu ? 'શાળા વ્યવસ્થાપન સમિતિ (SMC) નું માળખું' : 'SMC Committee Structure & Members') + '</span></h3>' +
            '<p class="card-subtitle">' + (gu ? 'વાલી સભ્યો માટે GR વિદ્યાર્થી અને શિક્ષક/સચિવ માટે સ્ટાફ સાથે સીધું લિંક — સભા હાજરી અને ઠરાવ બુકમાં આપમેળે આવશે.' : 'Link Parent members directly to GR students and Teacher/Secretary to Staff — auto-syncs with Attendance & ઠરાવ બુક.') + '</p></div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn ' + (locked ? 'btn-teal' : 'btn-outline') + ' btn-sm" data-cm2-act="toggle-smc-lock">' +
                (locked ? ('🔓 ' + (gu ? 'અનલોક કરો' : 'Unlock')) : ('🔒 ' + (gu ? 'લોક કરો' : 'Lock'))) +
              '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-smc-mem">📄 ' + (gu ? 'SMC માળખું PDF' : 'Structure PDF') + '</button>' +
              (!locked ? '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="open-smc-mem">➕ ' + (gu ? 'SMC સભ્ય ઉમેરો' : 'Add Member') + '</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="card-pad">' +
            (smc.active.length
              ? ('<div class="table-wrap"><table class="data-table"><thead><tr>' +
                  '<th class="text-center">' + (gu ? 'ક્રમ' : '#') + '</th>' +
                  '<th>' + (gu ? 'હોદ્દો' : 'Role') + '</th>' +
                  '<th>' + (gu ? 'S.M.C. પ્રકાર' : 'SMC Type') + '</th>' +
                  '<th>' + (gu ? 'સભ્યનું નામ' : 'Member Name') + '</th>' +
                  '<th class="text-center">' + (gu ? 'જાતિ' : 'Gender') + '</th>' +
                  '<th>' + (gu ? 'મોબાઈલ' : 'Mobile') + '</th>' +
                  '<th class="text-center">' + (gu ? 'બાળકનું ધોરણ' : 'Child Std') + '</th>' +
                  '<th>' + (gu ? 'બાળકનું નામ & UID' : 'Child Name & UID') + '</th>' +
                  '<th class="text-right">' + (gu ? 'ક્રિયા' : 'Action') + '</th>' +
                '</tr></thead><tbody>' + rows + '</tbody></table></div>')
              : '<div class="empty-inline-box"><div style="font-size:28px;">🤝</div><strong>' + (gu ? 'હજુ કોઈ SMC સભ્ય ઉમેરેલ નથી' : 'No SMC members added yet') + '</strong><span class="field-hint">' + (gu ? 'અધ્યક્ષ, ઉપાધ્યક્ષ, સભ્ય સચિવ (આચાર્ય), શિક્ષક, કડિયો, મહિલા પ્રતિનિધિ અને વાલી સભ્યો ઉમેરો.' : 'Add Chairperson, Vice-Chair, Member Secretary, Teacher, Local Mason, Women Rep & Parent members.') + '</span></div>') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SSA-FORMAT SMC STRUCTURE A4 LANDSCAPE PDF (NO QUALIFICATION COLUMN) ---------- */
  async function exportSmcStructurePdf(st, smc, lang) {
    const gu = lang === 'gu';
    const school = st.school || {};
    if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
      if (global.SS_COMM_PDF) await global.SS_COMM_PDF.exportSmcMembersPdf(st.smc_members || [], school, lang);
      return;
    }
    const stuMap = {};
    (st.students || []).forEach(function (s) { stuMap[s.id] = s; });

    const logoUrl = (school.logo_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.logo_path) : '';
    const signUrl = (school.principal_sign_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(school.principal_sign_path) : '';
    const sName = pickBi(school.school_name_en, school.school_name_gu, gu ? 'શાળાનું નામ' : 'School Name');
    const addr = pickBi(school.address_en, school.address_gu, pickBi(school.subtitle_en, school.subtitle_gu, ''));
    const ay = school.academic_year || '2026-27';
    const subtitle = gu ? 'શાળા વ્યવસ્થાપન સમિતિ (S.M.C.) નું માળખું' : 'SCHOOL MANAGEMENT COMMITTEE (S.M.C.) STRUCTURE';
    const pName = pickBi(school.principal_name_en, school.principal_name_gu, '');
    const pDesig = gu ? (school.principal_desig_gu || 'આચાર્યશ્રી (સભ્ય સચિવ)') : (school.principal_desig_en || 'Principal (Member Secretary)');

    const cell = function (inner, cls, sty) {
      return '<div class="pdf-cell ' + (cls || '') + '" style="' + (sty || '') + '">' + inner + '</div>';
    };

    const list = smc.active || [];
    const perPage = 16;
    const chunks = [];
    for (let i = 0; i < Math.max(1, list.length); i += perPage) chunks.push(list.slice(i, i + perPage));

    const pages = chunks.map(function (chunk, pIdx) {
      const rows = chunk.length ? chunk.map(function (m, idx) {
        const roleTxt = getSmcRoleLabel(m.role_type, gu);
        const typeTxt = getSmcTypeLabel(m.role_type, gu);
        const ch = resolveMemberChild(m, stuMap, gu);
        const childTxt = ch.name
          ? (esc(ch.name) + (ch.uid ? ('<div style="font-size:7.8px;color:#475569;">UID: ' + esc(ch.uid) + '</div>') : ''))
          : '—';
        return '<tr>' +
          '<td>' + cell(String(pIdx * perPage + idx + 1), '', 'font-size:8.8px;font-weight:700;') + '</td>' +
          '<td>' + cell('<strong>' + esc(roleTxt) + '</strong>', 'pdf-cell-left', 'font-size:8.8px;') + '</td>' +
          '<td>' + cell(esc(typeTxt), '', 'font-size:8.4px;') + '</td>' +
          '<td>' + cell('<strong>' + esc(m.member_name) + '</strong>', 'pdf-cell-left', 'font-size:9px;') + '</td>' +
          '<td>' + cell(m.gender === 'Female' ? (gu ? 'મહિલા' : 'Female') : (gu ? 'પુરુષ' : 'Male'), '', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(esc(m.mobile || '—'), '', 'font-size:8.6px;') + '</td>' +
          '<td>' + cell(esc(ch.std || '—'), '', 'font-size:8.6px;font-weight:600;') + '</td>' +
          '<td>' + cell(childTxt, 'pdf-cell-left', 'font-size:8.6px;line-height:1.3;') + '</td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8">' + cell(gu ? 'કોઈ SMC સભ્ય નોંધાયેલ નથી.' : 'No SMC members recorded.', '', 'color:#64748B;') + '</td></tr>';

      const normStrip =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:4px 10px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:6px;margin-bottom:7px;font-size:8.6px;font-weight:600;color:#1E3A5F;">' +
          '<span>' + (gu ? ('કુલ વિદ્યાર્થી (GR): ' + smc.activeStudents + ' (નિયમ: ' + smc.minMembers + '–' + smc.maxMembers + ' સભ્યો)') : ('Active GR Students: ' + smc.activeStudents + ' (Norm: ' + smc.minMembers + '–' + smc.maxMembers + ')')) + '</span>' +
          '<span>' + (gu ? ('કુલ SMC સભ્યો: ' + smc.total) : ('Total Members: ' + smc.total)) + '</span>' +
          '<span>' + (gu ? ('વાલી સભ્યો: ' + smc.parents + ' (' + smc.parentPct + '%)') : ('Parents: ' + smc.parents + ' (' + smc.parentPct + '%)')) + '</span>' +
          '<span>' + (gu ? ('મહિલા સભ્યો: ' + smc.women + ' (' + smc.womenPct + '%)') : ('Women: ' + smc.women + ' (' + smc.womenPct + '%)')) + '</span>' +
        '</div>';

      return {
        label: subtitle + ' (' + (pIdx + 1) + '/' + chunks.length + ')',
        html: '<div class="pdf-page landscape"><div class="pdf-sheet" style="padding:16px 18px;">' +
          '<div>' +
            '<div style="display:flex;align-items:center;justify-content:center;gap:12px;border-bottom:2px solid #1E3A5F;padding-bottom:6px;margin-bottom:7px;">' +
              (logoUrl ? '<img src="' + logoUrl + '" style="width:42px;height:42px;object-fit:contain;border:1px solid #CBD5E1;border-radius:8px;padding:2px;" />' : '') +
              '<div style="flex:1;text-align:center;">' +
                '<div style="font-size:14.5px;font-weight:700;color:#1E3A5F;">' + esc(sName) + '</div>' +
                (addr ? '<div style="font-size:9px;color:#475569;">' + esc(addr) + '</div>' : '') +
                '<div style="font-size:9px;font-weight:600;color:#334155;">UDISE: ' + esc(school.udise_code || '—') + ' &bull; ' + (gu ? 'શૈક્ષણિક વર્ષ: ' : 'Academic Year: ') + esc(ay) + '</div>' +
                '<div style="margin-top:4px;display:inline-flex;padding:3px 14px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:10px;font-weight:700;">' + esc(subtitle) + '</div>' +
              '</div>' +
            '</div>' +
            normStrip +
            '<table class="pdf-table"><thead><tr style="background:#EEF4FA;">' +
              '<th style="width:5%;">' + cell(gu ? 'ક્રમ' : '#', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:16%;">' + cell(gu ? 'હોદ્દો' : 'Role', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:13%;">' + cell(gu ? 'S.M.C. પ્રકાર' : 'SMC Type', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:20%;">' + cell(gu ? 'સભ્યનું નામ' : 'Member Name', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:8%;">' + cell(gu ? 'જાતિ' : 'Gender', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:11%;">' + cell(gu ? 'મોબાઈલ' : 'Mobile', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:9%;">' + cell(gu ? 'બાળકનું ધોરણ' : 'Child Std', '', 'font-size:8.8px;font-weight:700;') + '</th>' +
              '<th style="width:18%;">' + cell(gu ? 'બાળકનું નામ & UID' : 'Child Name & UID', 'pdf-cell-left', 'font-size:8.8px;font-weight:700;') + '</th>' +
            '</tr></thead><tbody>' + rows + '</tbody></table>' +
          '</div>' +
          '<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:16px;padding-top:8px;border-top:1px dashed #94A3B8;margin-top:8px;">' +
            '<div style="text-align:center;min-width:170px;">' +
              '<div style="height:28px;"></div>' +
              '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.6px;font-weight:700;color:#1E3A5F;">' + (gu ? 'SMC અધ્યક્ષશ્રી સહી' : 'SMC Chairperson Sign') + '</div>' +
            '</div>' +
            '<div style="font-size:9px;color:#64748B;font-weight:600;">' + (gu ? 'પેજ ' : 'Page ') + (pIdx + 1) + ' / ' + chunks.length + '</div>' +
            '<div style="text-align:center;min-width:185px;">' +
              '<div style="height:28px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:26px;max-width:110px;object-fit:contain;" />' : '') + '</div>' +
              '<div style="border-top:1px solid #334155;padding-top:3px;font-size:9.6px;font-weight:700;color:#1E3A5F;">' + esc(pDesig) + (pName ? (' (' + esc(pName) + ')') : '') + '</div>' +
            '</div>' +
          '</div>' +
        '</div></div>'
      };
    });

    await global.SS_PDF.renderPagesToPdf(pages, global.SS_PDF.cleanFilename('SMC_Structure_' + ay) + '.pdf', { orientation: 'landscape' });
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
      const lc = parseSmcResMeta(r);
      const curIdx = SMC_RES_STAGES.findIndex(function (s) { return s.key === lc.stage; });
      const stepStrip = '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px;">' +
        SMC_RES_STAGES.map(function (stObj, sIdx) {
          const reached = sIdx <= curIdx;
          const isCur = sIdx === curIdx;
          return '<span style="font-size:10.5px;padding:2px 7px;border-radius:999px;font-weight:' + (isCur ? '700' : '600') + ';background:' + (isCur ? '#1E3A5F' : reached ? '#DCFCE7' : '#F1F5F9') + ';color:' + (isCur ? '#FFFFFF' : reached ? '#166534' : '#94A3B8') + ';">' + esc(gu ? stObj.gu : stObj.en) + '</span>';
        }).join('') +
      '</div>';

      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<div class="btn-row">' +
              '<span class="badge badge-navy">' + (gu ? 'ઠરાવ નં. ' : 'Res. ') + esc(r.resolution_no || '—') + '</span>' +
              '<span class="badge ' + lc.meta.cls + '">' + esc(gu ? lc.meta.gu : lc.meta.en) + '</span>' +
              '<span class="field-hint">📅 ' + esc(fmtDate(r.resolution_date)) + ' • ' + (r.decision_mode === 'MAJORITY' ? (gu ? 'બહુમતીથી' : 'Majority') : (gu ? 'સર્વાનુમતે' : 'Unanimous')) + ' • 👥 ' + pCnt + '</span>' +
            '</div>' +
            '<div style="font-size:14px;font-weight:700;color:var(--navy-800);margin-top:4px;">' + esc(r.agenda_title) + '</div>' +
            '<div style="font-size:13px;color:var(--text-body);margin-top:3px;white-space:pre-wrap;">' + esc(r.resolution_text) + '</div>' +
            stepStrip +
            ((lc.resp || lc.due || r.implementation_note)
              ? ('<div class="field-hint" style="margin-top:5px;">' +
                  (lc.resp ? ('👤 ' + esc(lc.resp) + ' ') : '') +
                  (lc.due ? ('⏰ ' + esc(fmtDate(lc.due)) + ' ') : '') +
                  (r.implementation_note ? ('• 📝 ' + esc(r.implementation_note)) : '') +
                '</div>')
              : '') +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="pdf-smc-res-one" data-id="' + esc(r.id) + '">📄 ' + (gu ? 'ઠરાવ PDF' : 'Print') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="edit-smc-res-lc" data-id="' + esc(r.id) + '">📌 ' + (gu ? 'પ્રગતિ' : 'Track') + '</button>' +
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

  /* ---------- TAB 4: BAL SAMITI / BAL SANSAD (SPACIOUS CLICKABLE TILES) ---------- */
  function buildBalSamitiHtml(st, gu) {
    const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
    const list = (st.bal_samitis || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });

    if (activeBalId) {
      const activeBs = list.find(function (b) { return b.id === activeBalId; });
      if (activeBs) return buildBalSamitiWorkspaceHtml(st, activeBs, stuMap, staffMap, gu);
      activeBalId = null;
    }

    const tilesHtml = list.length
      ? '<div class="cm2-hub-grid">' + list.map(function (bs, idx) {
          const kind = detectBalKind(bs);
          const km = BAL_KIND_META[kind] || BAL_KIND_META.general;
          const gc = getBalGenderCounts(bs, stuMap);
          const counts = countBalLogs(bs);
          const col = BAL_TILE_COLORS[idx % BAL_TILE_COLORS.length];
          const totLogs = counts.reg + counts.meetings;
          const pillTxt = totLogs > 0
            ? (gc.total + ' ' + (gu ? 'સભ્યો' : 'Mems') + ' • ' + totLogs + ' ' + (gu ? 'નોંધ' : 'Logs'))
            : (gc.total + ' ' + (gu ? 'સભ્યો' : 'Members'));

          return '<button type="button" class="cm2-hub-tile" data-cm2-act="open-bal-detail" data-id="' + esc(bs.id) + '">' +
            '<div class="cm2-hub-circle" style="background:' + col + ';">' + km.icon + '</div>' +
            '<div class="cm2-hub-name">' + esc(pickBi(bs.committee_name_en, bs.committee_name_gu)) + '</div>' +
            '<div class="cm2-hub-count">' + esc(pillTxt) + '</div>' +
          '</button>';
        }).join('') + '</div>'
      : '<div class="empty-inline-box"><div style="font-size:28px;">🧒</div><strong>' + (gu ? 'હજુ કોઈ બાળ સમિતિ બનાવેલ નથી' : 'No Bal Samitis created yet') + '</strong><span class="field-hint">' + (gu ? 'નીચેના "8 તૈયાર બાળ સમિતિઓ ઉમેરો" બટનથી તરત શરૂ કરો અને કોઈપણ સમિતિ ટાઇલ પર ક્લિક કરીને તેનું રજીસ્ટર અને PDF મેનેજ કરો.' : 'Load 8 standard Gujarat school Bal Samitis in 1 click and tap any tile to manage its register, meetings & PDFs.') + '</span><button type="button" class="btn btn-teal btn-sm" data-cm2-act="preset-bal">✨ ' + (gu ? '8 તૈયાર બાળ સમિતિઓ ઉમેરો' : 'Load 8 Standard Bal Samitis') + '</button></div>';

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div>' +
            '<h3 class="card-title"><span>🧒</span><span>' + (gu ? 'શાળા બાળ સમિતિઓ (' + list.length + ')' : 'School Bal Samitis (' + list.length + ')') + '</span></h3>' +
          '</div>' +
          '<div class="btn-row">' +
            (list.length === 0 ? '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="preset-bal">✨ ' + (gu ? '8 તૈયાર સમિતિઓ' : 'Load 8 Presets') + '</button>' : '') +
            (list.length > 0 ? '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="open-bal-badges">🪪 ' + (gu ? 'બેજ PDF' : 'Badges') + '</button>' : '') +
            (list.length > 0 ? '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="open-bal-cert">🏆 ' + (gu ? 'પ્રશસ્તિ પત્ર' : 'Cert') + '</button>' : '') +
            '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-bal">📄 ' + (gu ? 'પત્રક PDF' : 'Roster PDF') + '</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="open-bal">➕ ' + (gu ? 'નવી સમિતિ' : 'Add') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad">' + tilesHtml + '</div>' +
      '</div>'
    );
  }

  /* ---------- BAL SAMITI DEDICATED SUB-WORKSPACE ---------- */
  function buildBalSamitiWorkspaceHtml(st, bs, stuMap, staffMap, gu) {
    const data = normalizeBalData(bs);
    const kind = data.kind;
    const km = BAL_KIND_META[kind] || BAL_KIND_META.general;
    const pres = bs.president_student_id ? stuMap[bs.president_student_id] : null;
    const guide = bs.guide_staff_id ? staffMap[bs.guide_staff_id] : null;
    const gc = getBalGenderCounts(bs, stuMap);
    const counts = countBalLogs(bs);
    const memIds = Array.isArray(bs.member_student_ids) ? bs.member_student_ids : [];
    const memChips = memIds.map(function (sid) {
      const s = stuMap[sid];
      return s ? ('<span class="badge badge-muted">' + esc(balStuName(s, gu)) + '</span>') : '';
    }).filter(Boolean).join(' ');

    const bodyHtml = activeBalSection === 'meetings'
      ? buildBalMeetingsSectionHtml(bs, data, stuMap, gu)
      : buildBalRegisterSectionHtml(st, bs, data, kind, stuMap, gu);

    return (
      '<div class="stack-md">' +
        '<div class="card">' +
          '<div class="card-head">' +
            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
              '<button type="button" class="btn btn-outline btn-sm" data-cm2-act="back-bal">← ' + (gu ? 'બધી બાળ સમિતિઓ' : 'All Bal Samitis') + '</button>' +
              '<div>' +
                '<h3 class="card-title"><span>' + km.icon + '</span><span>' + esc(pickBi(bs.committee_name_en, bs.committee_name_gu)) + '</span></h3>' +
                (bs.duties_desc ? ('<p class="card-subtitle">' + esc(bs.duties_desc) + '</p>') : '') +
              '</div>' +
            '</div>' +
            '<div class="btn-row">' +
              '<button type="button" class="btn btn-outline btn-sm" data-cm2-act="edit-bal" data-id="' + esc(bs.id) + '">✏️ ' + (gu ? 'સભ્યો / હોદ્દેદારો' : 'Members') + '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-bal-badges-one" data-id="' + esc(bs.id) + '">🪪 ' + (gu ? 'બેજ PDF' : 'Badges') + '</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="open-bal-cert" data-id="' + esc(bs.id) + '">🏆 ' + (gu ? 'પ્રશસ્તિ પત્ર' : 'Certificate') + '</button>' +
              '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="pdf-bal-reg" data-id="' + esc(bs.id) + '">📄 ' + (gu ? 'કાર્યવાહી PDF' : 'Register PDF') + '</button>' +
              '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="del-bal" data-id="' + esc(bs.id) + '" title="' + (gu ? 'સમિતિ દૂર કરો' : 'Delete Committee') + '">🗑️</button>' +
            '</div>' +
          '</div>' +
          '<div class="card-pad stack-sm">' +
            '<div class="sub-box">' +
              '<div class="btn-row">' +
                '<span class="badge badge-navy">👨‍🏫 ' + (gu ? 'માર્ગદર્શક શિક્ષક: ' : 'Guide: ') + esc(guide ? pickBi(guide.name_en, guide.name_gu) : '—') + '</span>' +
                '<span class="badge badge-teal">⭐ ' + (gu ? 'પ્રમુખ / મંત્રી: ' : 'President: ') + esc(pres ? balStuName(pres, gu) : (gu ? 'પસંદ બાકી' : 'Not set')) + '</span>' +
                '<span class="badge badge-muted">👥 ' + (gu ? ('કુલ સભ્યો: ' + gc.total + ' (કુમાર ' + gc.boys + ' • કન્યા ' + gc.girls + ')') : ('Members: ' + gc.total + ' (Boys ' + gc.boys + ' • Girls ' + gc.girls + ')')) + '</span>' +
              '</div>' +
              (memChips ? ('<div class="btn-row" style="margin-top:8px;">' + memChips + '</div>') : '') +
            '</div>' +
            '<div class="subtab-bar">' +
              '<button type="button" class="subtab-btn' + (activeBalSection === 'register' ? ' active' : '') + '" data-cm2-act="bal-sec" data-val="register">📋 ' + (gu ? 'કાર્યવાહી રજીસ્ટર' : 'Action Register') + '<span class="subtab-count">' + counts.reg + '</span></button>' +
              '<button type="button" class="subtab-btn' + (activeBalSection === 'meetings' ? ' active' : '') + '" data-cm2-act="bal-sec" data-val="meetings">🤝 ' + (gu ? 'મીટિંગ અને ઠરાવ' : 'Meetings & Resolutions') + '<span class="subtab-count">' + counts.meetings + '</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        bodyHtml +
      '</div>'
    );
  }

  function buildBalMeetingsSectionHtml(bs, data, stuMap, gu) {
    const list = (data.meetings || []).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    });
    const cards = list.length ? list.map(function (m) {
      const attNames = (Array.isArray(m.attendeeIds) ? m.attendeeIds : []).map(function (sid) {
        return stuMap[sid] ? balStuName(stuMap[sid], gu) : '';
      }).filter(Boolean).join(', ');
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<div class="btn-row">' +
              '<span class="badge badge-navy">' + (gu ? 'મીટિંગ નં. ' : 'Meeting #') + esc(m.meetingNo || '1') + '</span>' +
              '<span class="badge badge-teal">📅 ' + esc(fmtDate(m.date)) + '</span>' +
              '<span class="badge badge-muted">👥 ' + (gu ? 'હાજર: ' : 'Present: ') + (m.attendeeIds || []).length + '</span>' +
            '</div>' +
            '<div style="font-size:13px;font-weight:700;color:var(--navy-800);margin-top:6px;">' + (gu ? 'ચર્ચાના મુદ્દા: ' : 'Agenda: ') + esc(m.agenda || '—') + '</div>' +
            '<div style="font-size:12.5px;color:var(--slate-700);margin-top:4px;white-space:pre-wrap;"><strong>' + (gu ? 'ઠરાવ / નિર્ણય: ' : 'Resolution: ') + '</strong>' + esc(m.resolutions || '—') + '</div>' +
            (attNames ? ('<div class="field-hint" style="margin-top:4px;">' + (gu ? 'હાજર સભ્યો: ' : 'Present: ') + esc(attNames) + '</div>') : '') +
          '</div>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="meetings" data-id="' + esc(m.id) + '">🗑️</button>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:26px;">🤝</div><strong>' + (gu ? 'હજુ કોઈ મીટિંગ નોંધાયેલ નથી' : 'No meetings logged yet') + '</strong></div>';

    return '<div class="card">' +
      '<div class="card-head">' +
        '<div><h3 class="card-title"><span>🤝</span><span>' + (gu ? 'સમિતિ માસિક મીટિંગ અને ઠરાવ નોંધ' : 'Committee Meetings & Resolutions') + '</span></h3></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="pdf-bal-meet" data-id="' + esc(bs.id) + '">📄 ' + (gu ? 'મીટિંગ મિનિટ્સ PDF' : 'Minutes PDF') + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="meeting">➕ ' + (gu ? 'નવી મીટિંગ નોંધો' : 'Add Meeting') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-pad"><div class="stack-sm">' + cards + '</div></div>' +
    '</div>';
  }

  function buildBalRegisterSectionHtml(st, bs, data, kind, stuMap, gu) {
    const classes = st.classes || [];

    // 1. PRAYER COMMITTEE
    if (kind === 'prayer') {
      const subTabs = '<div class="btn-row">' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 0 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="0">🙏 ' + (gu ? 'સાપ્તાહિક વારા' : 'Weekly Turns') + ' (' + data.prayerTurns.length + ')</button>' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 1 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="1">🎉 ' + (gu ? 'વિશેષ દિવસ આયોજન' : 'Special Days') + ' (' + data.prayerSpecial.length + ')</button>' +
      '</div>';

      if (activeBalSubTab === 1) {
        const rows = data.prayerSpecial.map(function (r) {
          return '<tr><td><strong>' + esc(fmtDate(r.date)) + '</strong></td><td><strong>' + esc(r.occasion) + '</strong></td><td>' + esc(r.speaker || '—') + '</td>' +
            '<td><span class="badge badge-teal">' + esc(r.status || 'આયોજિત') + '</span></td>' +
            '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="prayerSpecial" data-id="' + esc(r.id) + '">🗑️</button></td></tr>';
        }).join('');
        return '<div class="card"><div class="card-head">' + subTabs +
          '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="prayerSpecial">➕ ' + (gu ? 'વિશેષ દિવસ ઉમેરો' : 'Add Special Day') + '</button></div>' +
          '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'ઉત્સવ / જયંતિ' : 'Occasion') + '</th><th>' + (gu ? 'મુખ્ય વક્તા / પ્રવૃતિ' : 'Speaker / Activity') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">🎉</div><strong>' + (gu ? 'કોઈ વિશેષ દિવસ આયોજન નથી' : 'No special days planned') + '</strong></div>') + '</div></div>';
      }

      const rows = data.prayerTurns.map(function (r) {
        const isDone = r.status === 'પૂર્ણ';
        return '<tr>' +
          '<td><strong>' + esc(fmtDate(r.date)) + '</strong><div class="field-hint">' + esc(r.day || '') + '</div></td>' +
          '<td><strong>' + esc(r.group || '—') + '</strong></td>' +
          '<td>' + esc(r.prayerStudent || '—') + '</td>' +
          '<td>' + esc(r.newsStudent || '—') + '</td>' +
          '<td>' + esc(r.thoughtStudent || '—') + '</td>' +
          '<td><button type="button" class="badge ' + (isDone ? 'badge-success' : 'badge-warn') + '" style="cursor:pointer;border:none;" data-cm2-act="bal-toggle-prayer" data-id="' + esc(r.id) + '">' + esc(r.status || 'બાકી') + '</button></td>' +
          '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="prayerTurns" data-id="' + esc(r.id) + '">🗑️</button></td>' +
        '</tr>';
      }).join('');
      return '<div class="card"><div class="card-head">' + subTabs +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-cm2-act="bal-auto-prayer">↻ ' + (gu ? '6 દિવસ ઓટો-રોટેટ' : 'Auto-Rotate 6 Days') + '</button>' +
          '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="bal-wa-prayer">📋 WhatsApp</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="prayerTurn">➕ ' + (gu ? 'વારો ઉમેરો' : 'Add Turn') + '</button>' +
        '</div></div>' +
        '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ / વાર' : 'Date / Day') + '</th><th>' + (gu ? 'ધોરણ / જૂથ' : 'Class / Group') + '</th><th>' + (gu ? 'પ્રાર્થના' : 'Prayer') + '</th><th>' + (gu ? 'સમાચાર' : 'News') + '</th><th>' + (gu ? 'સુવિચાર' : 'Thought') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">🙏</div><strong>' + (gu ? 'હજુ કોઈ પ્રાર્થના વારા નથી — "6 દિવસ ઓટો-રોટેટ" ક્લિક કરો' : 'No prayer turns yet — click Auto-Rotate') + '</strong></div>') + '</div></div>';
    }

    // 2. CLEANLINESS COMMITTEE
    if (kind === 'cleanliness') {
      const bestCls = getBestCleanClassLabel(data.cleanRatings, classes, gu);
      const bestBanner = bestCls ? ('<div class="tt-banner tt-banner-ok" style="margin-bottom:10px;">🏆 ' + (gu ? 'શ્રેષ્ઠ સ્વચ્છ વર્ગ: ' : 'Best Clean Class: ') + '<strong>' + esc(bestCls) + '</strong></div>') : '';
      const subTabs = '<div class="btn-row">' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 0 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="0">⭐ ' + (gu ? 'સ્વચ્છતા ગુણાંકન (1-5 ★)' : 'Star Ratings') + ' (' + data.cleanRatings.length + ')</button>' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 1 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="1">🧹 ' + (gu ? 'સફાઈ વારા' : 'Cleaning Turns') + ' (' + data.cleanTurns.length + ')</button>' +
      '</div>';

      if (activeBalSubTab === 1) {
        const rows = data.cleanTurns.map(function (r) {
          return '<tr><td><strong>' + esc(r.day) + '</strong></td><td><span class="badge badge-teal">' + esc(r.zone) + '</span></td><td><strong>' + esc(r.group) + '</strong></td>' +
            '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="cleanTurns" data-id="' + esc(r.id) + '">🗑️</button></td></tr>';
        }).join('');
        return '<div class="card"><div class="card-head">' + subTabs +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="bal-wa-clean">📋 WhatsApp</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="cleanTurn">➕ ' + (gu ? 'વારો ઉમેરો' : 'Add Turn') + '</button>' +
          '</div></div>' +
          '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'વાર / તારીખ' : 'Day / Date') + '</th><th>' + (gu ? 'વિસ્તાર' : 'Zone') + '</th><th>' + (gu ? 'જવાબદાર વર્ગ / જૂથ' : 'Assigned Class / Group') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">🧹</div><strong>' + (gu ? 'કોઈ સફાઈ વારા નોંધાયેલ નથી' : 'No cleaning turns yet') + '</strong></div>') + '</div></div>';
      }

      const rows = data.cleanRatings.map(function (r) {
        const stars = '★'.repeat(Number(r.rating) || 0) + '☆'.repeat(Math.max(0, 5 - (Number(r.rating) || 0)));
        return '<tr><td><strong>' + esc(fmtDate(r.date)) + '</strong></td><td><strong>' + esc(balClsName(classes, r.classId, gu)) + '</strong></td>' +
          '<td style="color:#D97706;font-size:14px;letter-spacing:1px;">' + stars + '</td><td>' + esc(r.note || '—') + '</td>' +
          '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="cleanRatings" data-id="' + esc(r.id) + '">🗑️</button></td></tr>';
      }).join('');
      return '<div class="card"><div class="card-head">' + subTabs +
        '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="cleanRating">➕ ' + (gu ? 'ગુણાંકન ઉમેરો' : 'Add Star Rating') + '</button></div>' +
        '<div class="card-pad">' + bestBanner + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'ધોરણ-વર્ગ' : 'Class') + '</th><th>' + (gu ? 'સ્ટાર રેટિંગ' : 'Rating') + '</th><th>' + (gu ? 'નિરીક્ષણ નોંધ' : 'Note') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">⭐</div><strong>' + (gu ? 'કોઈ સ્વચ્છતા ગુણાંકન નોંધાયેલ નથી' : 'No cleanliness ratings yet') + '</strong></div>') + '</div></div>';
    }

    // 3. WATER & HEALTH COMMITTEE
    if (kind === 'health') {
      const expCnt = data.healthStock.filter(function (x) { return isExpiringSoon(x.expiry); }).length;
      const expBanner = expCnt > 0 ? ('<div class="tt-banner tt-banner-err" style="margin-bottom:10px;">⚠️ ' + (gu ? (expCnt + ' ફર્સ્ટ-એઇડ દવા ૩૦ દિવસમાં એક્સપાયર થવાની છે અથવા થઈ ગઈ છે!') : (expCnt + ' First-Aid item(s) expiring within 30 days!')) + '</div>') : '';
      const subTabs = '<div class="btn-row">' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 0 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="0">🩺 ' + (gu ? 'પ્રાથમિક સારવાર રજીસ્ટર' : 'Primary Treatment') + ' (' + data.healthTreatments.length + ')</button>' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 1 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="1">💊 ' + (gu ? 'ફર્સ્ટ-એઇડ સ્ટોક' : 'First-Aid Stock') + ' (' + data.healthStock.length + ')</button>' +
      '</div>';

      if (activeBalSubTab === 1) {
        const rows = data.healthStock.map(function (r) {
          const warn = isExpiringSoon(r.expiry);
          return '<tr><td><strong>' + esc(r.item) + '</strong></td><td>' + esc(r.qty) + '</td>' +
            '<td><span class="badge ' + (warn ? 'badge-danger' : 'badge-success') + '">' + esc(fmtDate(r.expiry)) + (warn ? (gu ? ' ⚠️ એક્સપાયરી!' : ' ⚠️ Expiry!') : '') + '</span></td>' +
            '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="healthStock" data-id="' + esc(r.id) + '">🗑️</button></td></tr>';
        }).join('');
        return '<div class="card"><div class="card-head">' + subTabs +
          '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="healthStock">➕ ' + (gu ? 'સ્ટોક ઉમેરો' : 'Add Stock') + '</button></div>' +
          '<div class="card-pad">' + expBanner + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'દવા / વસ્તુ' : 'Item') + '</th><th>' + (gu ? 'જથ્થો' : 'Qty') + '</th><th>' + (gu ? 'એક્સપાયરી તા.' : 'Expiry Date') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">💊</div><strong>' + (gu ? 'ફર્સ્ટ-એઇડ સ્ટોક ખાલી છે' : 'First-Aid stock is empty') + '</strong></div>') + '</div></div>';
      }

      const rows = data.healthTreatments.map(function (r) {
        return '<tr><td><strong>' + esc(fmtDate(r.date)) + '</strong></td><td><strong>' + esc(balStuName(stuMap[r.studentId], gu)) + '</strong></td>' +
          '<td><span class="badge badge-danger">' + esc(r.symptom) + '</span></td><td>' + esc(r.treatment) + '</td>' +
          '<td>' + esc(r.parentInformed || '—') + ' • ' + esc(r.outcome || '—') + '</td>' +
          '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="healthTreatments" data-id="' + esc(r.id) + '">🗑️</button></td></tr>';
      }).join('');
      return '<div class="card"><div class="card-head">' + subTabs +
        '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="healthTreatment">➕ ' + (gu ? 'સારવાર નોંધો' : 'Log Treatment') + '</button></div>' +
        '<div class="card-pad">' + expBanner + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'વિદ્યાર્થી' : 'Student') + '</th><th>' + (gu ? 'લક્ષણ' : 'Symptom') + '</th><th>' + (gu ? 'સારવાર' : 'Treatment') + '</th><th>' + (gu ? 'વાલી જાણ / પગલું' : 'Parent / Outcome') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">🩺</div><strong>' + (gu ? 'કોઈ સારવાર નોંધાયેલ નથી' : 'No treatment entries yet') + '</strong></div>') + '</div></div>';
    }

    // 4. LIBRARY COMMITTEE
    if (kind === 'library') {
      const today = todayIso();
      const overdueCnt = data.libraryIssues.filter(function (r) { return !r.returnDate && r.dueDate && r.dueDate < today; }).length;
      const shown = balLibFilter === 'overdue'
        ? data.libraryIssues.filter(function (r) { return !r.returnDate && r.dueDate && r.dueDate < today; })
        : data.libraryIssues;
      const rows = shown.map(function (r) {
        const isOverdue = !r.returnDate && r.dueDate && r.dueDate < today;
        const badge = r.returnDate ? '<span class="badge badge-success">' + (gu ? 'પરત મળેલ' : 'Returned') + '</span>' : (isOverdue ? '<span class="badge badge-danger">' + (gu ? 'મુદત વીતી' : 'Overdue') + '</span>' : '<span class="badge badge-warn">' + (gu ? 'આપેલ' : 'Issued') + '</span>');
        return '<tr><td>' + esc(fmtDate(r.issueDate)) + '</td><td><strong>#' + esc(r.bookNo) + '</strong> ' + esc(r.bookName) + '</td>' +
          '<td><strong>' + esc(balStuName(stuMap[r.studentId], gu)) + '</strong></td><td>' + esc(fmtDate(r.dueDate)) + '</td><td>' + badge + '</td>' +
          '<td><div class="btn-row">' +
            (!r.returnDate ? '<button type="button" class="btn btn-teal btn-sm" data-cm2-act="bal-lib-return" data-id="' + esc(r.id) + '">✅ ' + (gu ? 'પરત' : 'Return') + '</button>' : '') +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="libraryIssues" data-id="' + esc(r.id) + '">🗑️</button>' +
          '</div></td></tr>';
      }).join('');
      return '<div class="card"><div class="card-head">' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-sm ' + (balLibFilter === 'all' ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-lib-flt" data-val="all">' + (gu ? 'તમામ' : 'All') + ' (' + data.libraryIssues.length + ')</button>' +
          '<button type="button" class="btn btn-sm ' + (balLibFilter === 'overdue' ? 'btn-danger-soft' : 'btn-outline') + '" data-cm2-act="bal-lib-flt" data-val="overdue">⚠️ ' + (gu ? 'મુદત વીતી' : 'Overdue') + ' (' + overdueCnt + ')</button>' +
        '</div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="libraryIssue">➕ ' + (gu ? 'પુસ્તક ઈશ્યુ કરો' : 'Issue Book') + '</button></div>' +
        '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'ઈશ્યુ તા.' : 'Issue Date') + '</th><th>' + (gu ? 'પુસ્તક નં. / નામ' : 'Book') + '</th><th>' + (gu ? 'વિદ્યાર્થી' : 'Student') + '</th><th>' + (gu ? 'મુદત તા.' : 'Due Date') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">📚</div><strong>' + (gu ? 'કોઈ પુસ્તક આપ-લે નોંધ નથી' : 'No library book records') + '</strong></div>') + '</div></div>';
    }

    // 5. SPORTS & CULTURAL COMMITTEE
    if (kind === 'sports_cultural') {
      const subTabs = '<div class="btn-row">' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 0 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="0">🎭 ' + (gu ? 'સ્પર્ધા & કાર્યક્રમો' : 'Events & Winners') + ' (' + data.activityEvents.length + ')</button>' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 1 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="1">⚽ ' + (gu ? 'સાધન આપ-લે' : 'Equipment Issue') + ' (' + data.sportsIssues.length + ')</button>' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 2 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="2">📦 ' + (gu ? 'રમત સ્ટોક' : 'Sports Stock') + ' (' + data.sportsStock.length + ')</button>' +
      '</div>';

      if (activeBalSubTab === 1) {
        const rows = data.sportsIssues.map(function (r) {
          return '<tr><td><strong>' + esc(fmtDate(r.date)) + '</strong><div class="field-hint">' + esc(r.timeSlot || '') + '</div></td>' +
            '<td><strong>' + esc(r.item) + ' (' + (r.qty || 1) + ')</strong></td><td>' + esc(balStuName(stuMap[r.studentId], gu)) + '</td>' +
            '<td><button type="button" class="badge ' + (r.returned ? 'badge-success' : 'badge-warn') + '" style="cursor:pointer;border:none;" data-cm2-act="bal-toggle-sport" data-id="' + esc(r.id) + '">' + (r.returned ? (gu ? 'પરત મળેલ' : 'Returned') : (gu ? 'બાકી' : 'Pending')) + '</button></td>' +
            '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="sportsIssues" data-id="' + esc(r.id) + '">🗑️</button></td></tr>';
        }).join('');
        return '<div class="card"><div class="card-head">' + subTabs +
          '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="sportsIssue">➕ ' + (gu ? 'સાધન આપો' : 'Issue Equipment') + '</button></div>' +
          '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ / સમય' : 'Date / Slot') + '</th><th>' + (gu ? 'સાધન' : 'Equipment') + '</th><th>' + (gu ? 'વિદ્યાર્થી' : 'Student') + '</th><th>' + (gu ? 'પરત સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">⚽</div><strong>' + (gu ? 'કોઈ સાધન આપ-લે નોંધ નથી' : 'No equipment issued yet') + '</strong></div>') + '</div></div>';
      }
      if (activeBalSubTab === 2) {
        const rows = data.sportsStock.map(function (r) {
          return '<tr><td><strong>' + esc(r.item) + '</strong></td><td class="text-center"><strong>' + (r.total || 0) + '</strong></td><td class="text-center"><span class="badge badge-success">' + (r.working || 0) + '</span></td><td class="text-center"><span class="badge badge-danger">' + (r.damaged || 0) + '</span></td>' +
            '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="sportsStock" data-id="' + esc(r.id) + '">🗑️</button></td></tr>';
        }).join('');
        return '<div class="card"><div class="card-head">' + subTabs +
          '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="sportsStock">➕ ' + (gu ? 'સ્ટોક ઉમેરો' : 'Add Stock') + '</button></div>' +
          '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'સાધનનું નામ' : 'Equipment') + '</th><th class="text-center">' + (gu ? 'કુલ' : 'Total') + '</th><th class="text-center">' + (gu ? 'ચાલુ' : 'Working') + '</th><th class="text-center">' + (gu ? 'તૂટેલ' : 'Damaged') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">📦</div><strong>' + (gu ? 'રમત સાધન સ્ટોક ખાલી છે' : 'Sports stock is empty') + '</strong></div>') + '</div></div>';
      }

      const rows = data.activityEvents.map(function (ev) {
        const wins = [ev.winner1Id, ev.winner2Id, ev.winner3Id].map(function (wid, wi) {
          return wid && stuMap[wid] ? ('<div>' + (wi === 0 ? '🥇' : wi === 1 ? '🥈' : '🥉') + ' ' + esc(balStuName(stuMap[wid], gu)) + '</div>') : '';
        }).filter(Boolean).join('');
        return '<tr><td><strong>' + esc(fmtDate(ev.date)) + '</strong></td>' +
          '<td><strong>' + esc(ev.name) + '</strong><div><span class="badge badge-navy">' + esc(ev.type || '') + '</span></div></td>' +
          '<td>' + (gu ? ('કુમાર: ' + (ev.boys || 0) + ' • કન્યા: ' + (ev.girls || 0)) : ('B:' + (ev.boys || 0) + ' • G:' + (ev.girls || 0))) + '</td>' +
          '<td>' + (wins || '—') + '</td><td>' + esc(ev.report || '—') + '</td>' +
          '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="activityEvents" data-id="' + esc(ev.id) + '">🗑️</button></td></tr>';
      }).join('');
      return '<div class="card"><div class="card-head">' + subTabs +
        '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="activityEvent">➕ ' + (gu ? 'કાર્યક્રમ / સ્પર્ધા ઉમેરો' : 'Add Event') + '</button></div>' +
        '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'કાર્યક્રમ' : 'Event') + '</th><th>' + (gu ? 'ભાગ લેનાર' : 'Participants') + '</th><th>' + (gu ? 'વિજેતા' : 'Winners') + '</th><th>' + (gu ? 'અહેવાલ' : 'Report') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">🏆</div><strong>' + (gu ? 'કોઈ કાર્યક્રમ કે સ્પર્ધા નોંધાયેલ નથી' : 'No events recorded yet') + '</strong></div>') + '</div></div>';
    }

    // 6. DISCIPLINE & SAFETY COMMITTEE
    if (kind === 'discipline') {
      const subTabs = '<div class="btn-row">' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 0 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="0">📜 ' + (gu ? 'શાળાકીય નિયમો' : 'School Rules') + ' (' + data.disciplineRules.length + ')</button>' +
        '<button type="button" class="btn btn-sm ' + (activeBalSubTab === 1 ? 'btn-primary' : 'btn-outline') + '" data-cm2-act="bal-sub" data-val="1">🛡️ ' + (gu ? 'શિસ્ત અને તપાસ નોંધ' : 'Discipline Log') + ' (' + data.disciplineCases.length + ')</button>' +
      '</div>';

      if (activeBalSubTab === 1) {
        const rows = data.disciplineCases.map(function (c) {
          const done = c.status === 'નિરાકરણ થયેલ';
          return '<tr><td><strong>' + esc(fmtDate(c.date)) + '</strong></td><td><strong>' + esc(balStuName(stuMap[c.studentId], gu)) + '</strong></td>' +
            '<td>' + esc(c.incident) + '</td><td>' + esc(c.action || '—') + '</td>' +
            '<td><button type="button" class="badge ' + (done ? 'badge-success' : 'badge-warn') + '" style="cursor:pointer;border:none;" data-cm2-act="bal-toggle-disc" data-id="' + esc(c.id) + '">' + esc(c.status || 'ચાલુ') + '</button></td>' +
            '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="disciplineCases" data-id="' + esc(c.id) + '">🗑️</button></td></tr>';
        }).join('');
        return '<div class="card"><div class="card-head">' + subTabs +
          '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="disciplineCase">➕ ' + (gu ? 'નવી નોંધ ઉમેરો' : 'Log Case') + '</button></div>' +
          '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'વિદ્યાર્થી' : 'Student') + '</th><th>' + (gu ? 'ઘટના વિગત' : 'Incident') + '</th><th>' + (gu ? 'પગલાં' : 'Action') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">🛡️</div><strong>' + (gu ? 'કોઈ શિસ્ત નોંધ નથી' : 'No discipline logs yet') + '</strong></div>') + '</div></div>';
      }

      const items = data.disciplineRules.map(function (r, idx) {
        return '<div class="ops-alert-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;">' +
          '<div><span class="badge badge-navy">' + (idx + 1) + '. ' + esc(r.category || '') + '</span> <strong style="margin-left:6px;">' + esc(r.rule) + '</strong></div>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="disciplineRules" data-id="' + esc(r.id) + '">🗑️</button>' +
        '</div></div>';
      }).join('');
      return '<div class="card"><div class="card-head">' + subTabs +
        '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="disciplineRule">➕ ' + (gu ? 'નિયમ ઉમેરો' : 'Add Rule') + '</button></div>' +
        '<div class="card-pad"><div class="stack-sm">' + (items || '<div class="empty-inline-box"><div style="font-size:24px;">📜</div><strong>' + (gu ? 'હજુ કોઈ શાળાકીય નિયમ ઉમેરેલ નથી' : 'No school rules added yet') + '</strong></div>') + '</div></div></div>';
    }

    // 7. GENERAL / ECO CLUB / BAL SANSAD / CUSTOM COMMITTEE
    const rows = data.general.map(function (g) {
      const cls = g.status === 'પૂર્ણ' ? 'badge-success' : g.status === 'ચાલુ' ? 'badge-warn' : 'badge-navy';
      return '<tr><td><strong>' + esc(fmtDate(g.date)) + '</strong></td><td><strong>' + esc(g.title) + '</strong></td>' +
        '<td>' + (g.studentId ? esc(balStuName(stuMap[g.studentId], gu)) : '—') + '</td>' +
        '<td><button type="button" class="badge ' + cls + '" style="cursor:pointer;border:none;" data-cm2-act="bal-cycle-gen" data-id="' + esc(g.id) + '">' + esc(g.status || 'આયોજિત') + '</button></td>' +
        '<td>' + esc(g.note || '—') + '</td>' +
        '<td><button type="button" class="btn btn-danger-soft btn-sm" data-cm2-act="bal-del-log" data-val="general" data-id="' + esc(g.id) + '">🗑️</button></td></tr>';
    }).join('');
    return '<div class="card"><div class="card-head">' +
      '<div><h3 class="card-title"><span>📋</span><span>' + (gu ? 'કાર્યવાહી અને પ્રવૃત્તિ રજીસ્ટર' : 'Committee Activity Register') + '</span></h3></div>' +
      '<button type="button" class="btn btn-primary btn-sm" data-cm2-act="bal-add-log" data-val="general">➕ ' + (gu ? 'નવી પ્રવૃત્તિ નોંધો' : 'Log Activity') + '</button></div>' +
      '<div class="card-pad">' + (rows ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'પ્રવૃત્તિ / કાર્યની વિગત' : 'Activity / Task') + '</th><th>' + (gu ? 'જવાબદાર વિદ્યાર્થી' : 'Student') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'નોંધ' : 'Note') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>') : '<div class="empty-inline-box"><div style="font-size:24px;">📋</div><strong>' + (gu ? 'હજુ કોઈ પ્રવૃત્તિ નોંધાયેલ નથી' : 'No activities logged yet') + '</strong></div>') + '</div></div>';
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
    if (isSmcLocked(st)) {
      global.SS_UI.showToast(gu ? '🔒 SMC માળખું લોક છે — ફેરફાર કરવા પહેલા "અનલોક કરો".' : '🔒 SMC structure is locked — click Unlock first.', 'info');
      return;
    }
    const ex = editId ? (st.smc_members || []).find(function (m) { return m.id === editId; }) : null;
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; }).slice().sort(function (a, b) {
      if (String(a.standard) !== String(b.standard)) return (parseInt(a.standard, 10) || 0) - (parseInt(b.standard, 10) || 0);
      return (parseInt(a.roll_no, 10) || 999) - (parseInt(b.roll_no, 10) || 999);
    });
    const activeStaff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const initRole = ex ? (ex.role_type || 'PARENT') : 'PARENT';
    const initStuId = ex ? (ex.student_id || '') : '';
    const initStaffId = ex ? (ex.staff_id || '') : '';

    const stuOpts = '<option value="">' + (gu ? '— GR વિદ્યાર્થી પસંદ કરો (વૈકલ્પિક ઓટો-ફિલ) —' : '— Link GR Student (Optional Auto-Fill) —') + '</option>' +
      activeStudents.map(function (s) {
        const sNm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
        const sStd = (gu ? 'ધો. ' : 'Std ') + s.standard + (s.division ? '-' + s.division : '');
        return '<option value="' + esc(s.id) + '"' + (initStuId === s.id ? ' selected' : '') + '>' +
          esc(sStd + ' • ' + sNm + (s.gr_no ? (' (GR ' + s.gr_no + ')') : '')) +
        '</option>';
      }).join('');

    const staffOpts = '<option value="">' + (gu ? '— સ્ટાફમાંથી પસંદ કરો (વૈકલ્પિક ઓટો-ફિલ) —' : '— Link School Staff (Optional Auto-Fill) —') + '</option>' +
      activeStaff.map(function (t) {
        return '<option value="' + esc(t.id) + '"' + (initStaffId === t.id ? ' selected' : '') + '>' +
          esc(pickBi(t.name_en, t.name_gu) + ' (' + pickBi(t.designation_en, t.designation_gu) + ')') +
        '</option>';
      }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'હોદ્દો / પ્રતિનિધિત્વ*' : 'SMC Role*') + '</label><select id="fsm-role" class="select-control">' +
          SMC_ROLE_ORDER.map(function (rk) {
            return '<option value="' + rk + '"' + (initRole === rk ? ' selected' : '') + '>' + esc(getSmcRoleLabel(rk, gu)) + ' — ' + esc(getSmcTypeLabel(rk, gu)) + '</option>';
          }).join('') +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સભ્યનું પૂરું નામ*' : 'Member Full Name*') + '</label><input type="text" id="fsm-name" class="input-control" value="' + esc(ex ? ex.member_name : '') + '" /></div>' +
      '</div>' +

      // Staff Link Box (shown for Member Secretary & Teacher)
      '<div id="fsm-staff-wrap" class="sub-box stack-sm" style="display:none;">' +
        '<div class="field-group"><label class="field-label">🔗 ' + (gu ? 'શાળા સ્ટાફ સાથે લિંક કરો (નામ, મોબાઈલ અને જાતિ ઓટો-ભરાશે)' : 'Link to School Staff (Auto-fills Name, Mobile & Gender)') + '</label>' +
          '<select id="fsm-staff-id" class="select-control">' + staffOpts + '</select></div>' +
      '</div>' +

      // GR Student Link Box (shown for Parent / Chairperson / Vice-Chair / Women Rep)
      '<div id="fsm-stu-wrap" class="sub-box stack-sm" style="display:none;">' +
        '<div class="field-group"><label class="field-label">🔗 ' + (gu ? 'વાલીના બાળકને GR માંથી પસંદ કરો (ધોરણ, નામ & UID ઓટો-ભરાશે)' : 'Link Child from GR (Auto-fills Std, Name & Child UID)') + '</label>' +
          '<select id="fsm-stu-id" class="select-control">' + stuOpts + '</select></div>' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'બાળકનું ધોરણ' : 'Child Std') + '</label><input type="text" id="fsm-cstd" class="input-control" value="' + esc(ex ? (ex.child_std || '') : '') + '" placeholder="દા.ત. ધો. 9-A" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'બાળકનું નામ' : 'Child Name') + '</label><input type="text" id="fsm-cname" class="input-control" value="' + esc(ex ? (ex.child_name || ex.child_info || '') : '') + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ચાઈલ્ડ UID' : 'Child UID') + '</label><input type="text" id="fsm-cuid" class="input-control fin-num" value="' + esc(ex ? (ex.child_uid || '') : '') + '" /></div>' +
        '</div>' +
      '</div>' +

      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જાતિ (Gender)' : 'Gender') + '</label><select id="fsm-gen" class="select-control">' +
          '<option value="Female"' + (ex && ex.gender === 'Female' ? ' selected' : '') + '>' + (gu ? 'મહિલા (Female)' : 'Female') + '</option>' +
          '<option value="Male"' + (!ex || ex.gender === 'Male' ? ' selected' : '') + '>' + (gu ? 'પુરુષ (Male)' : 'Male') + '</option>' +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કેટેગરી' : 'Category') + '</label><select id="fsm-cat" class="select-control">' +
          ['GEN', 'SC', 'ST', 'OBC'].map(function (c) { return '<option value="' + c + '"' + (ex && ex.category === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મોબાઇલ નં.' : 'Mobile No.') + '</label><input type="tel" id="fsm-mob" maxlength="10" inputmode="numeric" class="input-control fin-num" value="' + esc(ex ? ex.mobile : '') + '" /></div>' +
      '</div>' +

      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મુદત શરૂ તારીખ' : 'Term Start') + '</label><input type="date" id="fsm-ts" class="input-control" value="' + esc(ex && ex.term_start ? String(ex.term_start).slice(0, 10) : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મુદત પૂર્ણ તારીખ' : 'Term End') + '</label><input type="date" id="fsm-te" class="input-control" value="' + esc(ex && ex.term_end ? String(ex.term_end).slice(0, 10) : '') + '" /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fsm-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'સભ્ય સેવ કરો' : 'Save Member') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ SMC સભ્ય સુધારો' : '✏️ Edit SMC Member') : (gu ? '🤝 નવો SMC સભ્ય ઉમેરો' : '🤝 Add SMC Member'), body, foot);

    const roleEl = document.getElementById('fsm-role');
    const staffWrap = document.getElementById('fsm-staff-wrap');
    const stuWrap = document.getElementById('fsm-stu-wrap');
    const syncRoleBoxes = function (autoGender) {
      const rk = roleEl.value;
      const meta = SMC_ROLE_META[rk] || { isParent: false, isStaff: false };
      staffWrap.style.display = meta.isStaff ? '' : 'none';
      stuWrap.style.display = meta.isParent ? '' : 'none';
      if (autoGender && rk === 'WOMAN_REP') {
        document.getElementById('fsm-gen').value = 'Female';
      }
    };
    syncRoleBoxes(false);
    roleEl.addEventListener('change', function () { syncRoleBoxes(true); });

    // Auto-fill from Staff selection
    document.getElementById('fsm-staff-id').addEventListener('change', function () {
      const tr = activeStaff.find(function (t) { return t.id === this.value; }, this);
      if (!tr) return;
      document.getElementById('fsm-name').value = pickBi(tr.name_en, tr.name_gu);
      if (tr.mobile) document.getElementById('fsm-mob').value = String(tr.mobile).replace(/\D/g, '').slice(0, 10);
      if (tr.gender === 'Female' || tr.gender === 'Male') document.getElementById('fsm-gen').value = tr.gender;
      if (['GEN', 'SC', 'ST', 'OBC'].includes(tr.social_category)) document.getElementById('fsm-cat').value = tr.social_category;
    });

    // Auto-fill from GR Student selection
    document.getElementById('fsm-stu-id').addEventListener('change', function () {
      const s = activeStudents.find(function (x) { return x.id === this.value; }, this);
      if (!s) return;
      const sStd = (gu ? 'ધો. ' : 'Std ') + s.standard + (s.division ? '-' + s.division : '');
      const sNm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
      document.getElementById('fsm-cstd').value = sStd;
      document.getElementById('fsm-cname').value = sNm;
      document.getElementById('fsm-cuid').value = s.child_uid || '';
      const mobEl = document.getElementById('fsm-mob');
      if (!mobEl.value.trim()) {
        const ph = s.contact_no || s.mother_mobile || '';
        if (ph) mobEl.value = String(ph).replace(/\D/g, '').slice(0, 10);
      }
      if (['GEN', 'SC', 'ST', 'OBC'].includes(s.category)) {
        document.getElementById('fsm-cat').value = s.category;
      }
      const nmEl = document.getElementById('fsm-name');
      if (!nmEl.value.trim()) {
        const isWoman = roleEl.value === 'WOMAN_REP' || document.getElementById('fsm-gen').value === 'Female';
        const suggested = isWoman ? (s.mother_full_name || s.father_name || '') : (s.father_name || s.mother_full_name || '');
        if (suggested) nmEl.value = suggested;
      }
    });

    document.getElementById('fsm-save').addEventListener('click', function () {
      const nm = (document.getElementById('fsm-name').value || '').trim();
      if (!nm) { global.SS_UI.showToast(gu ? 'સભ્યનું નામ દાખલ કરો.' : 'Enter member name.', 'error'); return; }
      const roleVal = roleEl.value;
      const meta = SMC_ROLE_META[roleVal] || { isParent: false, isStaff: false };
      const stuId = meta.isParent ? (document.getElementById('fsm-stu-id').value || null) : null;
      const staffId = meta.isStaff ? (document.getElementById('fsm-staff-id').value || null) : null;
      const cStd = meta.isParent ? (document.getElementById('fsm-cstd').value || '').trim() : '';
      const cName = meta.isParent ? (document.getElementById('fsm-cname').value || '').trim() : '';
      const cUid = meta.isParent ? (document.getElementById('fsm-cuid').value || '').trim() : '';
      const combinedChild = [cStd, cName, cUid ? ('UID: ' + cUid) : ''].filter(Boolean).join(' — ');

      global.SS_STORE.upsertRow('smc_members', {
        id: ex ? ex.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        member_name: nm,
        role_type: roleVal,
        designation_gu: getSmcRoleLabel(roleVal, true),
        gender: document.getElementById('fsm-gen').value,
        category: document.getElementById('fsm-cat').value,
        mobile: (document.getElementById('fsm-mob').value || '').replace(/\D/g, '').slice(0, 10),
        student_id: stuId,
        staff_id: staffId,
        child_std: cStd,
        child_name: cName,
        child_uid: cUid,
        child_info: combinedChild,
        address: ex ? (ex.address || '') : '',
        term_start: document.getElementById('fsm-ts').value || null,
        term_end: document.getElementById('fsm-te').value || null,
        is_active: true,
        sort_order: ex ? ex.sort_order : (st.smc_members || []).length
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'SMC સભ્ય સેવ થયા!' : 'SMC member saved!', 'success');
      viewMode = 'section';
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
      viewMode = 'section';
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
      viewMode = 'section';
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
      viewMode = 'section';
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

    const curKind = ex ? detectBalKind(ex) : 'general';
    const kindOpts = Object.keys(BAL_KIND_META).map(function (k) {
      const m = BAL_KIND_META[k];
      return '<option value="' + k + '"' + (curKind === k ? ' selected' : '') + '>' + m.icon + ' ' + esc(gu ? m.gu : m.en) + '</option>';
    }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'બાળ સમિતિનું નામ (ગુજરાતી)*' : 'Committee Name (GU)*') + '</label><input type="text" id="fbs-gu" class="input-control" value="' + esc(ex ? ex.committee_name_gu : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નામ (English)' : 'Committee Name (EN)') + '</label><input type="text" id="fbs-en" class="input-control" value="' + esc(ex ? ex.committee_name_en : '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સમિતિ રજીસ્ટર પ્રકાર (Sub-Features)' : 'Register Type (Sub-Features)') + '</label><select id="fbs-kind" class="select-control">' + kindOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સમિતિની કામગીરી' : 'Duties / Scope') + '</label><input type="text" id="fbs-duties" class="input-control" value="' + esc(ex ? ex.duties_desc : '') + '" /></div>' +
      '</div>' +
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
      const prevData = normalizeBalData(ex);
      prevData.kind = document.getElementById('fbs-kind').value || prevData.kind;
      global.SS_STORE.upsertRow('bal_samitis', {
        id: ex ? ex.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        committee_name_gu: nGu || nEn,
        committee_name_en: nEn || nGu,
        duties_desc: (document.getElementById('fbs-duties').value || '').trim(),
        guide_staff_id: document.getElementById('fbs-guide').value || null,
        president_student_id: document.getElementById('fbs-pres').value || null,
        member_student_ids: mIds,
        activity_logs: prevData,
        sort_order: ex ? ex.sort_order : (st.bal_samitis || []).length
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'બાળ સમિતિ સેવ થઈ!' : 'Bal Samiti saved!', 'success');
      viewMode = 'section';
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
      viewMode = 'section';
      activeTab = 'pta';
      refresh();
    });
  }


  /* ---------- BAL SAMITI SUB-FEATURE MODALS (REGISTER LOGS, MEETINGS, BADGES, CERTIFICATES) ---------- */
  function openBalLogModal(logType) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
    if (!bs) return;
    const data = normalizeBalData(bs);
    const today = todayIso();
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; })
      .sort(function (a, b) { return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0); });
    const classes = (st.classes || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
    const stuOpts = '<option value="">' + (gu ? '— વિદ્યાર્થી પસંદ કરો —' : '— Select Student —') + '</option>' +
      activeStudents.map(function (s) { return '<option value="' + esc(s.id) + '">' + esc(balStuName(s, gu)) + '</option>'; }).join('');
    const clsOpts = classes.length
      ? classes.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(balClsName(classes, c.id, gu)) + '</option>'; }).join('')
      : '<option value="">' + (gu ? '— પહેલા વર્ગ ઉમેરો —' : '— Add Classes First —') + '</option>';

    let title = '';
    let body = '';

    if (logType === 'meeting') {
      title = gu ? '🤝 નવી સમિતિ મીટિંગ અને ઠરાવ નોંધ' : '🤝 Add Committee Meeting & Resolution';
      const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
      const commStuIds = Array.from(new Set((bs.president_student_id ? [bs.president_student_id] : []).concat(Array.isArray(bs.member_student_ids) ? bs.member_student_ids : [])));
      const attChks = commStuIds.length
        ? commStuIds.map(function (sid) {
            const s = stuMap[sid];
            return s ? ('<label class="check-pill"><input type="checkbox" class="fbl-att-chk" value="' + esc(sid) + '" checked /> ' + esc(balStuName(s, gu)) + '</label>') : '';
          }).filter(Boolean).join('')
        : '<span class="field-hint">' + (gu ? 'સમિતિમાં હજુ કોઈ વિદ્યાર્થી સભ્ય નથી.' : 'No student members assigned yet.') + '</span>';
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'મીટિંગ નં.' : 'Meeting No.') + '</label><input type="text" id="fbl-mno" class="input-control" value="' + ((data.meetings || []).length + 1) + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
        '</div>' +
        '<div class="sub-box stack-sm"><div class="sub-box-title">' + (gu ? 'હાજર સમિતિ સભ્યો:' : 'Present Members:') + '</div><div class="btn-row" style="max-height:130px;overflow-y:auto;">' + attChks + '</div></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ચર્ચાના મુદ્દા (Agenda)*' : 'Agenda*') + '</label><input type="text" id="fbl-agenda" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ઠરાવ / લીધેલ નિર્ણયો (Resolutions)*' : 'Resolutions / Decisions*') + '</label><textarea id="fbl-res" class="textarea-control" rows="3"></textarea></div>' +
      '</form>';
    } else if (logType === 'prayerTurn') {
      title = gu ? '🙏 પ્રાર્થના વારો ઉમેરો' : '🙏 Add Prayer Turn';
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ / જૂથ*' : 'Class / Group*') + '</label><input type="text" id="fbl-grp" class="input-control" placeholder="દા.ત. ધો. 9-A" /></div>' +
        '</div>' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રાર્થના / પ્રતિજ્ઞા' : 'Prayer / Pledge') + '</label><input type="text" id="fbl-p1" class="input-control" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'સમાચાર વાંચન' : 'News') + '</label><input type="text" id="fbl-p2" class="input-control" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'સુવિચાર' : 'Thought') + '</label><input type="text" id="fbl-p3" class="input-control" /></div>' +
        '</div>' +
      '</form>';
    } else if (logType === 'prayerSpecial') {
      title = gu ? '🎉 વિશેષ દિવસ આયોજન' : '🎉 Add Special Day';
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થિતિ' : 'Status') + '</label><select id="fbl-st" class="select-control"><option value="આયોજિત">આયોજિત</option><option value="તૈયારી ચાલુ">તૈયારી ચાલુ</option><option value="પૂર્ણ">પૂર્ણ</option></select></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ઉત્સવ / જયંતિનું નામ*' : 'Occasion*') + '</label><input type="text" id="fbl-occ" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મુખ્ય વક્તા / પ્રવૃતિ' : 'Speaker / Activity') + '</label><input type="text" id="fbl-spk" class="input-control" /></div>' +
      '</form>';
    } else if (logType === 'cleanTurn') {
      title = gu ? '🧹 સફાઈ વારો ઉમેરો' : '🧹 Add Cleaning Turn';
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'વાર / તારીખ*' : 'Day / Date*') + '</label><input type="text" id="fbl-day" class="input-control" placeholder="દા.ત. સોમવાર" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'વિસ્તાર' : 'Zone') + '</label><select id="fbl-zone" class="select-control"><option value="વર્ગખંડો">વર્ગખંડો</option><option value="લોબી">લોબી</option><option value="મેદાન">મેદાન</option><option value="પાણીની પરબ">પાણીની પરબ</option><option value="શૌચાલય પરિસર">શૌચાલય પરિસર</option></select></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જવાબદાર ધોરણ-વર્ગ / જૂથ*' : 'Assigned Class / Group*') + '</label><input type="text" id="fbl-grp" class="input-control" placeholder="દા.ત. ધો. 9-A" /></div>' +
      '</form>';
    } else if (logType === 'cleanRating') {
      title = gu ? '⭐ દૈનિક સ્વચ્છતા ગુણાંકન' : '⭐ Add Cleanliness Rating';
      body = '<form class="stack-md">' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ધોરણ-વર્ગ*' : 'Class*') + '</label><select id="fbl-cls" class="select-control">' + clsOpts + '</select></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'સ્ટાર રેટિંગ (1-5)' : 'Stars (1-5)') + '</label><select id="fbl-star" class="select-control"><option value="5">★★★★★ (5)</option><option value="4">★★★★☆ (4)</option><option value="3">★★★☆☆ (3)</option><option value="2">★★☆☆☆ (2)</option><option value="1">★☆☆☆☆ (1)</option></select></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નિરીક્ષણ નોંધ' : 'Inspection Note') + '</label><input type="text" id="fbl-note" class="input-control" /></div>' +
      '</form>';
    } else if (logType === 'healthTreatment') {
      title = gu ? '🩺 પ્રાથમિક સારવાર નોંધો' : '🩺 Log Primary Treatment';
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થી (GR)*' : 'Student (GR)*') + '</label><select id="fbl-stu" class="select-control">' + stuOpts + '</select></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તકલીફ / લક્ષણ' : 'Symptom') + '</label><select id="fbl-sym" class="select-control"><option value="માથાનો દુખાવો">માથાનો દુખાવો</option><option value="તાવ">તાવ</option><option value="ચક્કર">ચક્કર</option><option value="નાની ઈજા">નાની ઈજા</option><option value="પેટમાં દુખાવો">પેટમાં દુખાવો</option><option value="અન્ય">અન્ય</option></select></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રાથમિક સારવાર' : 'Treatment') + '</label><select id="fbl-trt" class="select-control"><option value="પાટો-મલમ">પાટો-મલમ</option><option value="ORS">ORS</option><option value="આરામ">આરામ</option><option value="અન્ય">અન્ય</option></select></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'વાલીને જાણ' : 'Parent Informed') + '</label><select id="fbl-pinf" class="select-control"><option value="હા">હા</option><option value="ના">ના</option></select></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પછીનું પગલું' : 'Outcome') + '</label><select id="fbl-out" class="select-control"><option value="વર્ગમાં પરત">વર્ગમાં પરત</option><option value="વાલી સાથે ઘરે મોકલ્યા">વાલી સાથે ઘરે મોકલ્યા</option><option value="દવાખાને રીફર">દવાખાને રીફર</option></select></div>' +
        '</div>' +
      '</form>';
    } else if (logType === 'healthStock') {
      title = gu ? '💊 ફર્સ્ટ-એઇડ સ્ટોક ઉમેરો' : '💊 Add First-Aid Stock';
      body = '<form class="stack-md">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'દવા / વસ્તુનું નામ*' : 'Item Name*') + '</label><input type="text" id="fbl-item" class="input-control" placeholder="દા.ત. Dettol / Band-Aid / ORS" /></div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'જથ્થો*' : 'Quantity*') + '</label><input type="text" id="fbl-qty" class="input-control" placeholder="દા.ત. 2 બોક્સ" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'એક્સપાયરી તારીખ*' : 'Expiry Date*') + '</label><input type="date" id="fbl-exp" class="input-control" value="' + today + '" /></div>' +
        '</div>' +
      '</form>';
    } else if (logType === 'libraryIssue') {
      title = gu ? '📚 પુસ્તક ઈશ્યુ કરો' : '📚 Issue Library Book';
      const due = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ઈશ્યુ તારીખ*' : 'Issue Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પરત મુદત તારીખ*' : 'Due Date*') + '</label><input type="date" id="fbl-due" class="input-control" value="' + due + '" /></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પુસ્તક નં.*' : 'Book No.*') + '</label><input type="text" id="fbl-bno" class="input-control" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પુસ્તકનું નામ*' : 'Book Name*') + '</label><input type="text" id="fbl-bnm" class="input-control" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થી (GR)*' : 'Student (GR)*') + '</label><select id="fbl-stu" class="select-control">' + stuOpts + '</select></div>' +
      '</form>';
    } else if (logType === 'activityEvent') {
      title = gu ? '🏆 સ્પર્ધા / સાંસ્કૃતિક કાર્યક્રમ ઉમેરો' : '🏆 Add Sports / Cultural Event';
      body = '<form class="stack-md">' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'કાર્યક્રમનું નામ*' : 'Event Name*') + '</label><input type="text" id="fbl-nm" class="input-control" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Type') + '</label><select id="fbl-tp" class="select-control"><option value="સ્પર્ધા">સ્પર્ધા</option><option value="રમતોત્સવ">રમતોત્સવ</option><option value="બાળસભા">બાળસભા</option><option value="ઉજવણી">ઉજવણી</option></select></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ભાગ લેનાર કુમાર' : 'Boys Count') + '</label><input type="number" id="fbl-b" min="0" class="input-control" value="0" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ભાગ લેનાર કન્યા' : 'Girls Count') + '</label><input type="number" id="fbl-g" min="0" class="input-control" value="0" /></div>' +
        '</div>' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">🥇 ' + (gu ? 'પ્રથમ વિજેતા' : '1st Winner') + '</label><select id="fbl-w1" class="select-control">' + stuOpts + '</select></div>' +
          '<div class="field-group"><label class="field-label">🥈 ' + (gu ? 'દ્વિતીય વિજેતા' : '2nd Winner') + '</label><select id="fbl-w2" class="select-control">' + stuOpts + '</select></div>' +
          '<div class="field-group"><label class="field-label">🥉 ' + (gu ? 'તૃતીય વિજેતા' : '3rd Winner') + '</label><select id="fbl-w3" class="select-control">' + stuOpts + '</select></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સંક્ષિપ્ત અહેવાલ' : 'Brief Report') + '</label><input type="text" id="fbl-rep" class="input-control" /></div>' +
      '</form>';
    } else if (logType === 'sportsIssue') {
      title = gu ? '⚽ રમત સાધન આપ-લે નોંધ' : '⚽ Issue Sports Equipment';
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'સમય' : 'Time Slot') + '</label><select id="fbl-slot" class="select-control"><option value="રિસેસ">રિસેસ</option><option value="PT તાસ">PT તાસ</option></select></div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'સાધનનું નામ*' : 'Equipment*') + '</label><input type="text" id="fbl-item" class="input-control" placeholder="દા.ત. વોલીબોલ / ક્રિકેટ બેટ" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'નંગ' : 'Qty') + '</label><input type="number" id="fbl-qty" min="1" class="input-control" value="1" /></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'લેનાર વિદ્યાર્થી (GR)*' : 'Student (GR)*') + '</label><select id="fbl-stu" class="select-control">' + stuOpts + '</select></div>' +
      '</form>';
    } else if (logType === 'sportsStock') {
      title = gu ? '📦 રમત સાધન સ્ટોક ઉમેરો' : '📦 Add Sports Stock';
      body = '<form class="stack-md">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સાધનનું નામ*' : 'Equipment*') + '</label><input type="text" id="fbl-item" class="input-control" /></div>' +
        '<div class="form-grid-3">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'કુલ નંગ' : 'Total') + '</label><input type="number" id="fbl-tot" min="0" class="input-control" value="1" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'ચાલુ સ્થિતિમાં' : 'Working') + '</label><input type="number" id="fbl-wrk" min="0" class="input-control" value="1" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તૂટેલા / મરામત' : 'Damaged') + '</label><input type="number" id="fbl-dmg" min="0" class="input-control" value="0" /></div>' +
        '</div>' +
      '</form>';
    } else if (logType === 'disciplineRule') {
      title = gu ? '📜 શાળાકીય નિયમ ઉમેરો' : '📜 Add School Rule';
      body = '<form class="stack-md">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'શ્રેણી' : 'Category') + '</label><select id="fbl-cat" class="select-control"><option value="સમયપાલન">સમયપાલન</option><option value="ગણવેશ">ગણવેશ</option><option value="શિસ્ત">શિસ્ત</option><option value="શાળા સંપત્તિ">શાળા સંપત્તિ</option><option value="સુરક્ષા">સુરક્ષા</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નિયમની વિગત*' : 'Rule Details*') + '</label><input type="text" id="fbl-rule" class="input-control" /></div>' +
      '</form>';
    } else if (logType === 'disciplineCase') {
      title = gu ? '🛡️ શિસ્ત / સુરક્ષા નોંધ ઉમેરો' : '🛡️ Log Discipline Entry';
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થી (GR)*' : 'Student (GR)*') + '</label><select id="fbl-stu" class="select-control">' + stuOpts + '</select></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ઘટના / ફરિયાદ વિગત*' : 'Incident*') + '</label><input type="text" id="fbl-inc" class="input-control" /></div>' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'પગલાં' : 'Action Taken') + '</label><select id="fbl-act" class="select-control"><option value="સમજાવટ">સમજાવટ</option><option value="વાલી મુલાકાત">વાલી મુલાકાત</option><option value="લેખિત બાંહેધરી">લેખિત બાંહેધરી</option><option value="અન્ય">અન્ય</option></select></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થિતિ' : 'Status') + '</label><select id="fbl-st" class="select-control"><option value="ચાલુ">ચાલુ</option><option value="નિરાકરણ થયેલ">નિરાકરણ થયેલ</option></select></div>' +
        '</div>' +
      '</form>';
    } else {
      title = gu ? '📋 નવી પ્રવૃત્તિ / કાર્ય નોંધો' : '📋 Log Committee Activity';
      body = '<form class="stack-md">' +
        '<div class="form-grid-2">' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fbl-date" class="input-control" value="' + today + '" /></div>' +
          '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થિતિ' : 'Status') + '</label><select id="fbl-st" class="select-control"><option value="પૂર્ણ">પૂર્ણ</option><option value="ચાલુ">ચાલુ</option><option value="આયોજિત">આયોજિત</option></select></div>' +
        '</div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રવૃત્તિ / કાર્યની વિગત*' : 'Activity / Task*') + '</label><input type="text" id="fbl-title" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જવાબદાર વિદ્યાર્થી (વૈકલ્પિક)' : 'Student Incharge (Optional)') + '</label><select id="fbl-stu" class="select-control">' + stuOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ' : 'Remarks') + '</label><input type="text" id="fbl-note" class="input-control" /></div>' +
      '</form>';
    }

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fbl-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'સેવ કરો' : 'Save') + '</button>';
    global.SS_UI.openModal(title, body, foot);

    document.getElementById('fbl-save').addEventListener('click', function () {
      const val = function (id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
      if (logType === 'meeting') {
        if (!val('fbl-agenda') || !val('fbl-res')) { global.SS_UI.showToast(gu ? 'ચર્ચાના મુદ્દા અને ઠરાવ લખો.' : 'Enter agenda & resolution.', 'error'); return; }
        const att = Array.from(document.querySelectorAll('.fbl-att-chk:checked')).map(function (c) { return c.value; });
        data.meetings.unshift({ id: balUid('mt'), meetingNo: val('fbl-mno') || '1', date: val('fbl-date') || today, attendeeIds: att, agenda: val('fbl-agenda'), resolutions: val('fbl-res') });
      } else if (logType === 'prayerTurn') {
        if (!val('fbl-grp')) { global.SS_UI.showToast(gu ? 'ધોરણ/જૂથ દાખલ કરો.' : 'Enter class/group.', 'error'); return; }
        const dt = val('fbl-date') || today;
        data.prayerTurns.unshift({ id: balUid('pt'), date: dt, day: gujDayFromIso(dt), group: val('fbl-grp'), prayerStudent: val('fbl-p1'), newsStudent: val('fbl-p2'), thoughtStudent: val('fbl-p3'), status: 'બાકી' });
      } else if (logType === 'prayerSpecial') {
        if (!val('fbl-occ')) { global.SS_UI.showToast(gu ? 'ઉત્સવનું નામ દાખલ કરો.' : 'Enter occasion.', 'error'); return; }
        data.prayerSpecial.unshift({ id: balUid('ps'), date: val('fbl-date') || today, occasion: val('fbl-occ'), speaker: val('fbl-spk'), status: val('fbl-st') || 'આયોજિત' });
      } else if (logType === 'cleanTurn') {
        if (!val('fbl-day') || !val('fbl-grp')) { global.SS_UI.showToast(gu ? 'વાર અને જૂથ દાખલ કરો.' : 'Enter day & group.', 'error'); return; }
        data.cleanTurns.unshift({ id: balUid('ct'), day: val('fbl-day'), zone: val('fbl-zone'), group: val('fbl-grp') });
      } else if (logType === 'cleanRating') {
        if (!val('fbl-cls')) { global.SS_UI.showToast(gu ? 'ધોરણ-વર્ગ પસંદ કરો.' : 'Select class.', 'error'); return; }
        data.cleanRatings.unshift({ id: balUid('cr'), date: val('fbl-date') || today, classId: val('fbl-cls'), rating: Number(val('fbl-star')) || 5, note: val('fbl-note') });
      } else if (logType === 'healthTreatment') {
        if (!val('fbl-stu')) { global.SS_UI.showToast(gu ? 'વિદ્યાર્થી પસંદ કરો.' : 'Select student.', 'error'); return; }
        data.healthTreatments.unshift({ id: balUid('ht'), date: val('fbl-date') || today, studentId: val('fbl-stu'), symptom: val('fbl-sym'), treatment: val('fbl-trt'), parentInformed: val('fbl-pinf'), outcome: val('fbl-out') });
      } else if (logType === 'healthStock') {
        if (!val('fbl-item')) { global.SS_UI.showToast(gu ? 'વસ્તુનું નામ દાખલ કરો.' : 'Enter item name.', 'error'); return; }
        data.healthStock.unshift({ id: balUid('hs'), item: val('fbl-item'), qty: val('fbl-qty') || '1', expiry: val('fbl-exp') || today });
      } else if (logType === 'libraryIssue') {
        if (!val('fbl-bno') || !val('fbl-bnm') || !val('fbl-stu')) { global.SS_UI.showToast(gu ? 'પુસ્તક અને વિદ્યાર્થી પસંદ કરો.' : 'Fill book & student.', 'error'); return; }
        data.libraryIssues.unshift({ id: balUid('li'), issueDate: val('fbl-date') || today, bookNo: val('fbl-bno'), bookName: val('fbl-bnm'), studentId: val('fbl-stu'), dueDate: val('fbl-due') || today, returnDate: '' });
      } else if (logType === 'activityEvent') {
        if (!val('fbl-nm')) { global.SS_UI.showToast(gu ? 'કાર્યક્રમનું નામ દાખલ કરો.' : 'Enter event name.', 'error'); return; }
        data.activityEvents.unshift({ id: balUid('ae'), date: val('fbl-date') || today, name: val('fbl-nm'), type: val('fbl-tp'), boys: Number(val('fbl-b')) || 0, girls: Number(val('fbl-g')) || 0, winner1Id: val('fbl-w1'), winner2Id: val('fbl-w2'), winner3Id: val('fbl-w3'), report: val('fbl-rep') });
      } else if (logType === 'sportsIssue') {
        if (!val('fbl-item') || !val('fbl-stu')) { global.SS_UI.showToast(gu ? 'સાધન અને વિદ્યાર્થી પસંદ કરો.' : 'Fill equipment & student.', 'error'); return; }
        data.sportsIssues.unshift({ id: balUid('si'), date: val('fbl-date') || today, timeSlot: val('fbl-slot'), item: val('fbl-item'), qty: Number(val('fbl-qty')) || 1, studentId: val('fbl-stu'), returned: false });
      } else if (logType === 'sportsStock') {
        if (!val('fbl-item')) { global.SS_UI.showToast(gu ? 'સાધનનું નામ દાખલ કરો.' : 'Enter equipment name.', 'error'); return; }
        data.sportsStock.unshift({ id: balUid('ss'), item: val('fbl-item'), total: Number(val('fbl-tot')) || 0, working: Number(val('fbl-wrk')) || 0, damaged: Number(val('fbl-dmg')) || 0 });
      } else if (logType === 'disciplineRule') {
        if (!val('fbl-rule')) { global.SS_UI.showToast(gu ? 'નિયમની વિગત દાખલ કરો.' : 'Enter rule.', 'error'); return; }
        data.disciplineRules.push({ id: balUid('dr'), category: val('fbl-cat'), rule: val('fbl-rule') });
      } else if (logType === 'disciplineCase') {
        if (!val('fbl-stu') || !val('fbl-inc')) { global.SS_UI.showToast(gu ? 'વિદ્યાર્થી અને ઘટના વિગત દાખલ કરો.' : 'Fill student & incident.', 'error'); return; }
        data.disciplineCases.unshift({ id: balUid('dc'), date: val('fbl-date') || today, studentId: val('fbl-stu'), incident: val('fbl-inc'), action: val('fbl-act'), status: val('fbl-st') || 'ચાલુ' });
      } else {
        if (!val('fbl-title')) { global.SS_UI.showToast(gu ? 'પ્રવૃત્તિની વિગત દાખલ કરો.' : 'Enter activity.', 'error'); return; }
        data.general.unshift({ id: balUid('gn'), date: val('fbl-date') || today, title: val('fbl-title'), studentId: val('fbl-stu'), status: val('fbl-st') || 'પૂર્ણ', note: val('fbl-note') });
      }

      saveBalData(bs, data);
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'નોંધ સેવ થઈ!' : 'Entry saved!', 'success');
      refresh();
    });
  }

  function openBalBadgesModal() {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const list = st.bal_samitis || [];
    const opts = '<option value="ALL_PRESIDENTS">' + (gu ? 'તમામ બાળ સમિતિ પ્રમુખ / મંત્રીઓના બેજ' : 'All Committee Presidents') + '</option>' +
      '<option value="ALL_MEMBERS">' + (gu ? 'તમામ સમિતિઓ (પ્રમુખ + બધા સભ્યો)' : 'All Committees (Presidents + Members)') + '</option>' +
      list.map(function (b) { return '<option value="' + esc(b.id) + '">' + esc(pickBi(b.committee_name_en, b.committee_name_gu)) + '</option>'; }).join('');
    const body = '<div class="stack-md"><p class="field-hint">' + (gu ? 'દરેક A4 પેજ પર 8 કટ-રેડી હોદ્દેદાર ID બેજ (ડૅશ્ડ કટ લાઇન સાથે) સીધા ડાઉનલોડ થશે.' : 'Generates 8 cut-ready student leader ID badges per A4 page.') + '</p>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'કઈ સમિતિના બેજ બનાવવા છે?' : 'Select Badge Scope') + '</label><select id="fbb-scope" class="select-control">' + opts + '</select></div></div>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fbb-go" class="btn btn-teal btn-sm">📄 ' + (gu ? 'બેજ PDF ડાઉનલોડ' : 'Download Badges PDF') + '</button>';
    global.SS_UI.openModal(gu ? '🪪 બાળ સમિતિ હોદ્દેદાર બેજ (A4 PDF)' : '🪪 Student Leader ID Badges (A4 PDF)', body, foot);
    document.getElementById('fbb-go').addEventListener('click', async function () {
      const scope = document.getElementById('fbb-scope').value;
      global.SS_UI.closeModal();
      const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
      const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
      await global.SS_COMM_PDF.exportBalSamitiBadgesPdf(list, scope, stuMap, staffMap, st.school, global.SS_I18N.getLang());
    });
  }

  function openBalCertificateModal(preCommId) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const list = st.bal_samitis || [];
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; })
      .sort(function (a, b) { return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0); });
    if (!list.length || !activeStudents.length) {
      global.SS_UI.showToast(gu ? 'પહેલા GR વિદ્યાર્થી અને બાળ સમિતિ ઉમેરો.' : 'Add GR students & Bal Samiti first.', 'error');
      return;
    }
    const commOpts = list.map(function (b) {
      return '<option value="' + esc(b.id) + '"' + (preCommId && b.id === preCommId ? ' selected' : '') + '>' + esc(pickBi(b.committee_name_en, b.committee_name_gu)) + '</option>';
    }).join('');
    const stuOpts = activeStudents.map(function (s) {
      return '<option value="' + esc(s.id) + '">' + esc(balStuName(s, gu)) + '</option>';
    }).join('');
    const roles = gu
      ? ['પ્રમુખ / મંત્રી', 'સમિતિ સભ્ય', 'ઉત્કૃષ્ટ સ્વયંસેવક', 'બાળ સંસદ મંત્રી']
      : ['President / Minister', 'Committee Member', 'Outstanding Volunteer', 'Bal Sansad Minister'];

    const body = '<form class="stack-md">' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'બાળ સમિતિ*' : 'Bal Samiti*') + '</label><select id="fbc-comm" class="select-control">' + commOpts + '</select></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિદ્યાર્થી પસંદ કરો (GR)*' : 'Student (GR)*') + '</label><select id="fbc-stu" class="select-control">' + stuOpts + '</select></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'હોદ્દો / ભૂમિકા' : 'Role') + '</label><select id="fbc-role" class="select-control">' + roles.map(function (r) { return '<option value="' + esc(r) + '">' + esc(r) + '</option>'; }).join('') + '</select></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fbc-go" class="btn btn-teal btn-sm">🏆 ' + (gu ? 'પ્રશસ્તિ પત્ર PDF ડાઉનલોડ' : 'Download Certificate PDF') + '</button>';
    global.SS_UI.openModal(gu ? '🏆 વિદ્યાર્થી પ્રશસ્તિ પત્ર (A4 PDF)' : '🏆 Student Appreciation Certificate (A4 PDF)', body, foot);

    const preSelectPres = function () {
      const cid = document.getElementById('fbc-comm').value;
      const bObj = list.find(function (x) { return x.id === cid; });
      if (bObj && bObj.president_student_id) document.getElementById('fbc-stu').value = bObj.president_student_id;
    };
    preSelectPres();
    document.getElementById('fbc-comm').addEventListener('change', preSelectPres);

    document.getElementById('fbc-go').addEventListener('click', async function () {
      const bs = list.find(function (x) { return x.id === document.getElementById('fbc-comm').value; });
      const stu = activeStudents.find(function (s) { return s.id === document.getElementById('fbc-stu').value; });
      const role = document.getElementById('fbc-role').value;
      if (!bs || !stu) return;
      global.SS_UI.closeModal();
      const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
      await global.SS_COMM_PDF.exportBalSamitiCertificatePdf(bs, stu, role, staffMap, st.school, global.SS_I18N.getLang());
    });
  }

  /* ---------- DELEGATED EVENTS ---------- */
  function bindEvents(container) {
    if (container.dataset.cm2Bound === '1') return;
    container.dataset.cm2Bound = '1';

    container.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'cm2-sec-switch') {
        activeTab = e.target.value;
        viewMode = 'section';
        activeBalId = null;
        refresh();
      }
    });

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-cm2-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-cm2-act');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';
      const st = global.SS_STORE.getState();
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';

      if (act === 'open-sec') {
        activeTab = val;
        viewMode = 'section';
        activeBalId = null;
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'back-hub') {
        viewMode = 'hub';
        activeBalId = null;
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'tab') { activeTab = val; viewMode = 'section'; activeBalId = null; refresh(); }
      else if (act === 'toggle-smc-lock') {
        const nextLock = !isSmcLocked(st);
        setSmcLocked(st, nextLock);
        global.SS_UI.showToast(nextLock ? (gu ? '🔒 SMC માળખું લોક થયું!' : '🔒 SMC structure locked!') : (gu ? '🔓 SMC માળખું અનલોક થયું — હવે ફેરફાર શક્ય છે.' : '🔓 SMC structure unlocked!'), 'info');
        refresh();
      }
      else if (act === 'open-smc-mem') { openSmcMemberModal(null); }
      else if (act === 'edit-smc-mem') { openSmcMemberModal(id); }
      else if (act === 'del-smc-mem') {
        if (isSmcLocked(st)) {
          global.SS_UI.showToast(gu ? '🔒 SMC માળખું લોક છે — પહેલા અનલોક કરો.' : '🔒 SMC structure is locked.', 'info');
          return;
        }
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
      else if (act === 'edit-smc-res-lc' || act === 'cycle-smc-res') {
        const r = (st.smc_resolutions || []).find(function (x) { return x.id === id; });
        if (r) openSmcResProgressModal(r);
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
      else if (act === 'open-bal-detail') {
        activeTab = 'bal_samiti';
        activeBalId = id;
        activeBalSection = 'register';
        activeBalSubTab = 0;
        balLibFilter = 'all';
        refresh();
      }
      else if (act === 'back-bal') { activeBalId = null; refresh(); }
      else if (act === 'bal-sec') { activeBalSection = val; activeBalSubTab = 0; refresh(); }
      else if (act === 'bal-sub') { activeBalSubTab = parseInt(val, 10) || 0; refresh(); }
      else if (act === 'bal-lib-flt') { balLibFilter = val || 'all'; refresh(); }
      else if (act === 'bal-add-log') { openBalLogModal(val); }
      else if (act === 'bal-del-log') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        if (bs) {
          global.SS_UI.openConfirm(gu ? 'આ નોંધ દૂર કરવી છે?' : 'Delete Entry?', gu ? 'આ નોંધ સમિતિ રજીસ્ટરમાંથી દૂર થશે.' : 'Remove this entry from the register?', function () {
            const d = normalizeBalData(bs);
            if (Array.isArray(d[val])) d[val] = d[val].filter(function (x) { return x.id !== id; });
            saveBalData(bs, d);
            refresh();
          });
        }
      }
      else if (act === 'bal-toggle-prayer') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        if (bs) {
          const d = normalizeBalData(bs);
          const r = d.prayerTurns.find(function (x) { return x.id === id; });
          if (r) { r.status = r.status === 'પૂર્ણ' ? 'બાકી' : 'પૂર્ણ'; saveBalData(bs, d); refresh(); }
        }
      }
      else if (act === 'bal-auto-prayer') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        const classes = st.classes || [];
        if (!classes.length) { global.SS_UI.showToast(gu ? 'ઓટો-રોટેટ માટે પહેલા વર્ગ ઉમેરો.' : 'Add classes first.', 'error'); return; }
        if (bs) {
          const d = normalizeBalData(bs);
          const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
          const mems = (Array.isArray(bs.member_student_ids) ? bs.member_student_ids : []).map(function (sid) { return stuMap[sid]; }).filter(Boolean);
          const start = new Date();
          let added = 0;
          for (let off = 0; added < 6; off++) {
            const dt = new Date(start.getTime() + off * 86400000);
            if (dt.getDay() === 0) continue;
            const iso = dt.toISOString().slice(0, 10);
            const cls = classes[added % classes.length];
            const pickM = function (idx) { return mems.length ? (gu ? (mems[idx % mems.length].full_name_gu || mems[idx % mems.length].full_name_en) : (mems[idx % mems.length].full_name_en || mems[idx % mems.length].full_name_gu)) : '—'; };
            d.prayerTurns.unshift({ id: balUid('pt'), date: iso, day: GUJ_DAYS[dt.getDay()], group: balClsName(classes, cls.id, gu), prayerStudent: pickM(added * 3), newsStudent: pickM(added * 3 + 1), thoughtStudent: pickM(added * 3 + 2), status: 'બાકી' });
            added++;
          }
          saveBalData(bs, d);
          global.SS_UI.showToast(gu ? 'આગામી 6 કાર્યદિવસના પ્રાર્થના વારા ઓટો-રોટેટ થયા!' : '6 working-day prayer turns generated!', 'success');
          refresh();
        }
      }
      else if (act === 'bal-wa-prayer') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        if (bs) {
          const d = normalizeBalData(bs);
          if (!d.prayerTurns.length) { global.SS_UI.showToast(gu ? 'કોપી કરવા કોઈ વારા નથી.' : 'No turns to copy.', 'error'); return; }
          const sNm = pickBi(st.school.school_name_en, st.school.school_name_gu, '');
          const lines = ['*' + sNm + '*', '🙏 *' + (gu ? 'સાપ્તાહિક પ્રાર્થના વારા' : 'Weekly Prayer Turns') + '*', ''];
          d.prayerTurns.slice(0, 10).forEach(function (r, i) {
            lines.push((i + 1) + '. *' + fmtDate(r.date) + (r.day ? ' (' + r.day + ')' : '') + '* — ' + r.group);
            lines.push('   • પ્રાર્થના: ' + (r.prayerStudent || '—') + ' | સમાચાર: ' + (r.newsStudent || '—') + ' | સુવિચાર: ' + (r.thoughtStudent || '—'));
          });
          await copyToClipboard(lines.join('\n'), gu ? '📋 પ્રાર્થના વારા WhatsApp માટે કોપી થયા!' : '📋 Prayer turns copied!');
        }
      }
      else if (act === 'bal-wa-clean') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        if (bs) {
          const d = normalizeBalData(bs);
          if (!d.cleanTurns.length) { global.SS_UI.showToast(gu ? 'કોપી કરવા કોઈ સફાઈ વારા નથી.' : 'No turns to copy.', 'error'); return; }
          const sNm = pickBi(st.school.school_name_en, st.school.school_name_gu, '');
          const lines = ['*' + sNm + '*', '🧹 *' + (gu ? 'શાળા સફાઈ વારા' : 'School Cleaning Turns') + '*', ''];
          d.cleanTurns.forEach(function (r, i) { lines.push((i + 1) + '. *' + r.day + '* — ' + r.zone + ' : *' + r.group + '*'); });
          await copyToClipboard(lines.join('\n'), gu ? '📋 સફાઈ વારા WhatsApp માટે કોપી થયા!' : '📋 Cleaning turns copied!');
        }
      }
      else if (act === 'bal-lib-return') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        if (bs) {
          const d = normalizeBalData(bs);
          const r = d.libraryIssues.find(function (x) { return x.id === id; });
          if (r) { r.returnDate = todayIso(); saveBalData(bs, d); global.SS_UI.showToast(gu ? 'પુસ્તક પરત મળ્યાની નોંધ થઈ!' : 'Book marked returned!', 'success'); refresh(); }
        }
      }
      else if (act === 'bal-toggle-sport') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        if (bs) {
          const d = normalizeBalData(bs);
          const r = d.sportsIssues.find(function (x) { return x.id === id; });
          if (r) { r.returned = !r.returned; saveBalData(bs, d); refresh(); }
        }
      }
      else if (act === 'bal-toggle-disc') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        if (bs) {
          const d = normalizeBalData(bs);
          const r = d.disciplineCases.find(function (x) { return x.id === id; });
          if (r) { r.status = r.status === 'ચાલુ' ? 'નિરાકરણ થયેલ' : 'ચાલુ'; saveBalData(bs, d); refresh(); }
        }
      }
      else if (act === 'bal-cycle-gen') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === activeBalId; });
        if (bs) {
          const d = normalizeBalData(bs);
          const r = d.general.find(function (x) { return x.id === id; });
          if (r) { r.status = r.status === 'આયોજિત' ? 'ચાલુ' : r.status === 'ચાલુ' ? 'પૂર્ણ' : 'આયોજિત'; saveBalData(bs, d); refresh(); }
        }
      }
      else if (act === 'open-bal-badges') { openBalBadgesModal(); }
      else if (act === 'open-bal-cert') { openBalCertificateModal(id || activeBalId || null); }
      else if (act === 'pdf-bal-badges-one') {
        const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
        const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
        await global.SS_COMM_PDF.exportBalSamitiBadgesPdf(st.bal_samitis || [], id, stuMap, staffMap, st.school, lang);
      }
      else if (act === 'pdf-bal-reg') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === (id || activeBalId); });
        if (bs) {
          const d = normalizeBalData(bs);
          const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
          const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
          await global.SS_COMM_PDF.exportBalSamitiRegisterPdf(bs, d, d.kind, stuMap, staffMap, st.classes || [], st.school, lang);
        }
      }
      else if (act === 'pdf-bal-meet') {
        const bs = (st.bal_samitis || []).find(function (b) { return b.id === (id || activeBalId); });
        if (bs) {
          const d = normalizeBalData(bs);
          const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
          const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
          await global.SS_COMM_PDF.exportBalSamitiMeetingsPdf(bs, d.meetings || [], stuMap, staffMap, st.school, lang);
        }
      }
      else if (act === 'del-bal') {
        global.SS_UI.openConfirm(gu ? 'બાળ સમિતિ દૂર કરવી છે?' : 'Delete Bal Samiti?', gu ? 'આ બાળ સમિતિ દૂર થશે.' : 'Remove this committee?', function () {
          global.SS_STORE.deleteRow('bal_samitis', id);
          if (activeBalId === id) activeBalId = null;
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
      else if (act === 'pdf-smc-mem') { await exportSmcStructurePdf(st, getSmcStats(st), lang); }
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
