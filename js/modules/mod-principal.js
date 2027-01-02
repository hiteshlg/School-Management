// Phase 8.5 v1.2.1
/* ==========================================================================
   MODULE 10: PRINCIPAL DESK (#17 — આચાર્ય વિભાગ)
   6 Sub-Tabs:
     1. Executive Brief (Cross-module live pulse + Inspection Brief PDF + 8 Self-Tests)
     2. Official Notices (4 Types: Teacher / School / Class / Student-Parent + A4 Notice PDF + WhatsApp Copy)
     3. Inward / Outward Circulars (Letters register + PDF + Excel)
     4. Visitor & Movement Registers (મુલાકાતી રજીસ્ટર + સ્ટાફ મૂવમેન્ટ રજીસ્ટર + 1-Tap Out/Return + PDF)
     5. Staff & General Meetings (Minutes & Official Resolution PDF)
     6. Daily Logbook & Inspections (DEO/TPEO/CRC visits, observations, tasks)
   All delete actions guarded with SS_UI.openConfirm.
   ========================================================================== */
(function (global) {
  'use strict';

  let viewMode = 'hub'; // 'hub' | 'section'
  let activeTab = 'brief'; // brief | notices | circulars | registers | meetings | logs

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
  let noticeTypeFilter = 'ALL'; // ALL | TEACHER | SCHOOL | CLASS | PARENT
  let dirFilter = 'ALL'; // ALL | INWARD | OUTWARD
  let officeFilter = 'ALL'; // ALL | DEO | BRC | CRC | SVS | GSEB
  const OFFICE_PRESETS = [
    { key: 'DEO',  gu: 'DEO કચેરી',         en: 'DEO Office' },
    { key: 'BRC',  gu: 'BRC ભવન',           en: 'BRC Bhavan' },
    { key: 'CRC',  gu: 'CRC કો-ઓર્ડિનેટર',   en: 'CRC Coordinator' },
    { key: 'SVS',  gu: 'SVS કન્વીનર',       en: 'SVS Convener' },
    { key: 'GSEB', gu: 'GSEB ગાંધીનગર',      en: 'GSEB Board' }
  ];
  let regSubTab = 'visitors'; // visitors | movements
  let logFilter = 'ALL'; // ALL | DAILY | INSPECTION | OBSERVATION | TASK
  let lastOpsDiag = null;
  let hostEl = null;

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }

  function nextCircularRefNo(circulars, direction, ay) {
    if (direction === 'OUTWARD' && global.SS_OPS_CALC && typeof global.SS_OPS_CALC.nextOutwardNo === 'function') {
      return global.SS_OPS_CALC.nextOutwardNo(global.SS_STORE ? global.SS_STORE.getState() : circulars, ay);
    }
    const pref = 'IN/' + (ay || '2026-27') + '/';
    let maxN = 0;
    (circulars || []).forEach(function (c) {
      if (c.direction !== direction) return;
      const m = String(c.ref_no || '').match(/(\d+)\s*$/);
      if (m) {
        const n = parseInt(m[1], 10);
        if (Number.isFinite(n) && n > maxN) maxN = n;
      }
    });
    return pref + String(maxN + 1).padStart(3, '0');
  }

  function calcMoveDuration(outTime, inTime, isGuFlag) {
    if (!outTime) return '—';
    const parseMins = function (t) {
      const m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
      return m ? (parseInt(m[1], 10) * 60 + parseInt(m[2], 10)) : null;
    };
    const a = parseMins(outTime);
    if (a === null) return '—';
    let b = parseMins(inTime);
    let ongoing = false;
    if (b === null) {
      const now = new Date();
      b = now.getHours() * 60 + now.getMinutes();
      ongoing = true;
    }
    const diff = b - a;
    if (diff < 0) return '—';
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    const txt = (h > 0 ? (h + (isGuFlag ? ' ક. ' : 'h ')) : '') + m + (isGuFlag ? ' મિ.' : 'm');
    return ongoing ? (txt + (isGuFlag ? ' (ચાલુ)' : ' (live)')) : txt;
  }

  function openAtrModal(item, kind, st) {
    const gu = isGu();
    const calc = global.SS_OPS_CALC;
    const isCirc = kind === 'circular';
    const refNo = isCirc ? (item.ref_no || '—') : (item.log_type || 'INSPECTION');
    const refDate = isCirc ? calc.fmtDate(item.letter_date) : calc.fmtDate(item.log_date);
    const office = isCirc ? (item.party_office || 'DEO કચેરી') : (item.officer_or_staff || 'નિરીક્ષણ અધિકારી');
    const subj = isCirc ? (item.subject || '') : (item.title || '');
    const initAction = isCirc ? (item.action_summary || '') : (item.details || '');

    const body = '<form class="stack-md">' +
      '<div class="sub-box" style="font-size:12.5px;"><strong>' + esc(refNo) + '</strong> • ' + esc(refDate) + ' • ' + esc(office) + '<div style="margin-top:3px;color:var(--navy-800);font-weight:700;">' + esc(subj) + '</div></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અહેવાલ તારીખ' : 'ATR Date') + '</label><input type="date" id="atr-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જાવક નં. (વૈકલ્પિક)' : 'Outward No. (Optional)') + '</label><input type="text" id="atr-outno" class="input-control" value="' + esc(nextCircularRefNo(st.prn_circulars, 'OUTWARD', (st.school && st.school.academic_year) || '2026-27')) + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'કરેલ કાર્યવાહીની સંપૂર્ણ વિગત (Action Taken Report)*' : 'Action Taken / Compliance Summary*') + '</label>' +
        '<textarea id="atr-body" rows="4" class="textarea-control" placeholder="' + (gu ? 'ઉપરોક્ત પત્ર / નિરીક્ષણ સંદર્ભે શાળા કક્ષાએ કરવામાં આવેલ કાર્યવાહીની મુદ્દાસર વિગત લખો...' : 'Enter point-wise compliance / action taken details...') + '">' + esc(initAction) + '</textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="atr-go" class="btn btn-teal btn-sm">📄 ' + (gu ? 'ATR PDF ડાઉનલોડ કરો' : 'Download ATR PDF') + '</button>';
    global.SS_UI.openModal(gu ? '📄 કાર્યવાહી અહેવાલ (Action Taken Report — ATR)' : '📄 Action Taken Report (ATR) PDF', body, foot);

    document.getElementById('atr-go').addEventListener('click', async function () {
      const actionTxt = (document.getElementById('atr-body').value || '').trim();
      if (!actionTxt) { global.SS_UI.showToast(gu ? 'કરેલ કાર્યવાહીની વિગત લખો.' : 'Enter action taken summary.', 'error'); return; }
      const atrDate = document.getElementById('atr-date').value || calc.todayIso();
      const outNo = (document.getElementById('atr-outno').value || '').trim();

      if (isCirc) {
        global.SS_STORE.upsertRow('prn_circulars', Object.assign({}, item, { action_summary: actionTxt, status: 'REPLIED' }));
      }
      global.SS_UI.closeModal();

      if (!global.SS_PDF || !global.SS_PDF.renderPagesToPdf) {
        global.SS_UI.showToast(gu ? 'PDF એન્જિન ઉપલબ્ધ નથી.' : 'PDF engine unavailable.', 'error');
        return;
      }
      const sc = st.school || {};
      const logoUrl = (sc.logo_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(sc.logo_path) : '';
      const signUrl = (sc.principal_sign_path && global.SS_PHOTOS) ? await global.SS_PHOTOS.getAssetDataUrl(sc.principal_sign_path) : '';
      const saraswatiUrl = (global.SS_OPS_PDF && typeof global.SS_OPS_PDF.getSaraswatiDataUrl === 'function')
        ? await global.SS_OPS_PDF.getSaraswatiDataUrl() : './assets/saraswati.png';
      const sName = pickBi(sc.school_name_en, sc.school_name_gu, gu ? 'શાળાનું નામ' : 'School Name');
      const addr = pickBi(sc.address_en, sc.address_gu, pickBi(sc.subtitle_en, sc.subtitle_gu, ''));
      const pDesig = gu ? (sc.principal_desig_gu || 'આચાર્યશ્રી') : (sc.principal_desig_en || 'Principal');
      const title = gu ? 'કાર્યવાહી અહેવાલ (ACTION TAKEN REPORT — ATR)' : 'ACTION TAKEN REPORT (ATR)';

      const atrIconH = addr ? '66px' : '58px';
      const pageHtml = '<div class="pdf-page"><div class="pdf-sheet" style="padding:22px 26px;display:flex;flex-direction:column;justify-content:flex-start;">' +
        '<div>' +
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:24px;border-bottom:2px solid #1E3A5F;padding:0 22px 10px;margin-bottom:14px;">' +
            (logoUrl ? '<img src="' + logoUrl + '" style="height:' + atrIconH + ';width:' + atrIconH + ';object-fit:contain;flex-shrink:0;" />' : '<div style="width:' + atrIconH + ';flex-shrink:0;"></div>') +
            '<div style="flex:1;text-align:center;padding:0 10px;">' +
              '<div style="font-size:16px;font-weight:700;color:#1E3A5F;line-height:1.18;">' + esc(sName) + '</div>' +
              (addr ? '<div style="font-size:10px;color:#475569;">' + esc(addr) + '</div>' : '') +
              '<div style="font-size:10px;color:#334155;">UDISE: ' + esc(sc.udise_code || '—') + ' &bull; ' + (gu ? 'શૈક્ષણિક વર્ષ: ' : 'AY: ') + esc(sc.academic_year || '2026-27') + '</div>' +
              '<div style="margin-top:6px;display:inline-flex;align-items:center;justify-content:center;padding:4px 16px;border-radius:999px;background:#1E3A5F;color:#FFFFFF;font-size:11px;font-weight:700;line-height:1.2;">' + esc(title) + '</div>' +
            '</div>' +
            '<img src="' + saraswatiUrl + '" style="height:' + atrIconH + ';width:auto;max-width:' + atrIconH + ';object-fit:contain;flex-shrink:0;" />' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#334155;margin-bottom:14px;">' +
            '<span>' + (gu ? 'જાવક નં.: ' : 'Outward Ref: ') + esc(outNo || '—') + '</span>' +
            '<span>' + (gu ? 'તારીખ: ' : 'Date: ') + esc(calc.fmtDate(atrDate)) + '</span>' +
          '</div>' +
          '<div style="margin-bottom:14px;font-size:11.5px;line-height:1.6;">' +
            '<strong>' + (gu ? 'પ્રતિ,' : 'To,') + '</strong><br/>' + esc(office) +
          '</div>' +
          '<table class="pdf-table" style="margin-bottom:16px;"><tbody>' +
            '<tr><td style="width:28%;background:#F8FAFC;font-weight:700;"><div class="pdf-cell pdf-cell-left">' + (gu ? 'સંદર્ભ પત્ર / નોંધ નં.' : 'Reference Letter / Log') + '</div></td><td><div class="pdf-cell pdf-cell-left">' + esc(refNo) + ' (' + esc(refDate) + ')</div></td></tr>' +
            '<tr><td style="background:#F8FAFC;font-weight:700;"><div class="pdf-cell pdf-cell-left">' + (gu ? 'વિષય' : 'Subject') + '</div></td><td><div class="pdf-cell pdf-cell-left"><strong>' + esc(subj) + '</strong></div></td></tr>' +
          '</tbody></table>' +
          '<div style="font-size:11.5px;font-weight:700;color:#1E3A5F;margin-bottom:6px;">' + (gu ? 'કરેલ કાર્યવાહી અને પાલન અહેવાલ (Action Taken Summary):' : 'Action Taken & Compliance Details:') + '</div>' +
          '<div style="border:1px solid #CBD5E1;border-radius:8px;padding:14px;min-height:210px;font-size:11.5px;line-height:1.75;white-space:pre-wrap;color:#0F172A;background:#FFFFFF;">' + esc(actionTxt) + '</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:flex-end;margin-top:34px;">' +
          '<div style="text-align:center;min-width:190px;">' +
            '<div style="height:36px;display:flex;align-items:center;justify-content:center;">' + (signUrl ? '<img src="' + signUrl + '" style="max-height:34px;max-width:120px;object-fit:contain;" />' : '') + '</div>' +
            '<div style="border-top:1px solid #334155;padding-top:4px;font-size:10.5px;font-weight:700;color:#1E3A5F;">' + esc(pDesig) + '</div>' +
            '<div style="font-size:9.5px;color:#475569;">' + esc(sName) + '</div>' +
          '</div>' +
        '</div>' +
      '</div></div>';

      await global.SS_PDF.renderPagesToPdf([{ label: title, html: pageHtml }], global.SS_PDF.cleanFilename('ATR_' + refNo + '_' + atrDate) + '.pdf', { orientation: 'portrait' });
      refresh();
    });
  }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  function render(container) {
    hostEl = container;
    ensureUnifiedTileStyles();
    const st = global.SS_STORE.getState();
    if (!st) return;

    const calc = global.SS_OPS_CALC;
    const snap = calc.computePrincipalSnapshot(st, calc.todayIso());
    const gu = isGu();
    const pendCirc = snap.pendingInward.length + snap.pendingOutward.length;
    const attPill = snap.schoolAtt.pct !== null
      ? (snap.schoolAtt.pct + '% ' + (gu ? 'હાજરી' : 'Att.'))
      : ('GR ' + snap.activeTotal);

    const tabs = [
      { id: 'brief',     icon: '📊', color: '#1E3A5F', label: gu ? 'શાળા સારાંશ' : 'Executive Brief', pill: attPill },
      { id: 'notices',   icon: '📢', color: '#0F766E', label: gu ? 'નોટિસ (4 પ્રકાર)' : 'Official Notices', pill: snap.notices.length + (gu ? ' નોટિસ' : ' Notices') },
      { id: 'circulars', icon: '📨', color: '#2563EB', label: gu ? 'આવક–જાવક પત્રો' : 'Inward–Outward', pill: pendCirc > 0 ? ('⏳ ' + pendCirc + (gu ? ' બાકી' : ' Pending')) : (snap.totalCirculars + (gu ? ' પત્રો' : ' Letters')), warn: pendCirc > 0 },
      { id: 'registers', icon: '🧾', color: '#D97706', label: gu ? 'મુલાકાતી / મૂવમેન્ટ' : 'Visitor / Movement', pill: snap.currentlyOutStaff.length > 0 ? ('🚶 ' + snap.currentlyOutStaff.length + (gu ? ' બહાર' : ' Out')) : (snap.todayVisitors.length + (gu ? ' આજે' : ' Today')), warn: snap.currentlyOutStaff.length > 0 },
      { id: 'meetings',  icon: '🤝', color: '#7C3AED', label: gu ? 'સ્ટાફ સભા & ઠરાવ' : 'Staff Meetings', pill: snap.meetings.length + (gu ? ' સભા' : ' Meetings') },
      { id: 'logs',      icon: '📔', color: '#15803D', label: gu ? 'લોગબુક & નિરીક્ષણ' : 'Logbook & Visits', pill: snap.openLogs.length + (gu ? ' ચાલુ નોંધ' : ' Open Logs') }
    ];

    if (viewMode === 'hub') {
      const tilesHtml = tabs.map(function (tb) {
        return '<button type="button" class="ss-hub-tile" data-prn-act="open-sec" data-val="' + tb.id + '">' +
          '<div class="ss-hub-circle" style="background:' + tb.color + ';">' + tb.icon + '</div>' +
          '<div class="ss-hub-name">' + esc(tb.label) + '</div>' +
          '<div class="ss-hub-pill' + (tb.warn ? ' is-warn' : '') + '">' + esc(tb.pill) + '</div>' +
        '</button>';
      }).join('');

      container.innerHTML =
        '<div class="stack-md">' +
          '<div class="ss-ws-bar">' +
            '<h2 class="ss-ws-title"><span>🎖️</span><span>' + (gu ? 'આચાર્ય વિભાગ' : 'Principal Desk') + '</span></h2>' +
            '<button type="button" class="btn btn-white-hero btn-sm" data-prn-act="pdf-brief" style="white-space:nowrap;">📄 ' + (gu ? 'નિરીક્ષણ બ્રીફ PDF' : 'Brief PDF') + '</button>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head">' +
              '<div><h3 class="card-title"><span>📚</span><span>' + (gu ? 'આચાર્ય વહીવટી વિભાગો (' + tabs.length + ')' : 'Principal Office Sections (' + tabs.length + ')') + '</span></h3></div>' +
              '<div class="btn-row">' +
                '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-letter">✉️ ' + (gu ? '+ પત્ર વ્યવહાર કરો' : '+ Compose Letter') + '</button>' +
                '<button type="button" class="btn btn-teal btn-sm" data-prn-act="open-notice">📢 ' + (gu ? 'નોટિસ' : 'Notice') + '</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-prn-act="open-circ">📨 ' + (gu ? 'આવક-જાવક' : 'Register') + '</button>' +
                '<button type="button" class="btn btn-soft btn-sm" data-prn-act="open-visitor">🧾 ' + (gu ? 'મુલાકાતી' : 'Visitor') + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="card-pad"><div class="ss-hub-grid">' + tilesHtml + '</div></div>' +
          '</div>' +
        '</div>';

      bindEvents(container);
      return;
    }

    const activeSec = tabs.find(function (tb) { return tb.id === activeTab; }) || tabs[0];
    let body = '';
    if (activeTab === 'brief') body = buildBriefHtml(st, snap, gu);
    else if (activeTab === 'notices') body = buildNoticesHtml(st, snap, gu);
    else if (activeTab === 'circulars') body = buildCircularsHtml(st, gu);
    else if (activeTab === 'registers') body = buildRegistersHtml(st, snap, gu);
    else if (activeTab === 'meetings') body = buildMeetingsHtml(st, gu);
    else body = buildLogsHtml(st, gu);

    container.innerHTML =
      '<div class="stack-md">' +
        '<div class="ss-ws-bar">' +
          '<h2 class="ss-ws-title hide-mob"><span>' + activeSec.icon + '</span><span>' + esc(activeSec.label) + '</span></h2>' +
          '<div class="ss-ws-controls full-mob">' +
            '<button type="button" class="btn btn-white-hero btn-sm" data-prn-act="back-hub" style="white-space:nowrap;flex-shrink:0;">← ' + (gu ? 'આચાર્ય મેનુ' : 'Principal Menu') + '</button>' +
            '<select id="prn-sec-switch" class="ss-ws-select">' +
              tabs.map(function (tb) { return '<option value="' + tb.id + '"' + (tb.id === activeTab ? ' selected' : '') + '>' + tb.icon + ' ' + esc(tb.label) + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
        '</div>' +
        body +
      '</div>';

    bindEvents(container);
  }

  /* ---------- SUB-TAB 1: EXECUTIVE BRIEF & SELF-TESTS ---------- */
  function buildBriefHtml(st, snap, gu) {
    const classRows = snap.schoolAtt.byClass.map(function (c) {
      const nm = global.SS_EXAM_CALC ? global.SS_EXAM_CALC.classLabel(c.cls, gu) : ('Std ' + c.cls.standard);
      return '<tr><td><strong>' + esc(nm) + '</strong></td><td class="text-center fin-num">' + c.active + '</td><td class="text-center fin-num" style="color:var(--success-700);font-weight:700;">' + (c.marked ? c.P : '—') + '</td><td class="text-center fin-num" style="color:var(--danger-700);font-weight:700;">' + (c.marked ? c.A : '—') + '</td><td class="text-center fin-num" style="font-weight:700;">' + (c.pct !== null ? (c.pct + '%') : (gu ? 'બાકી' : 'Pending')) + '</td></tr>';
    }).join('');

    const diagHtml = lastOpsDiag ? (
      '<div class="stack-sm">' +
        '<div class="tt-banner ' + (lastOpsDiag.allPassed ? 'tt-banner-ok' : 'tt-banner-err') + '">' +
          '<span>' + (lastOpsDiag.allPassed ? '✅ ' : '❌ ') + (gu ? ('સિસ્ટમ ટેસ્ટ: ' + lastOpsDiag.passedCount + ' / ' + lastOpsDiag.totalCount + ' ટેસ્ટ પાસ!') : ('System Check: ' + lastOpsDiag.passedCount + ' / ' + lastOpsDiag.totalCount + ' Self-Tests Passed!')) + '</span>' +
          '<span class="badge badge-navy">RAM-Isolated</span>' +
        '</div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>' + (gu ? 'ટેસ્ટ' : 'Test') + '</th><th>' + (gu ? 'વિગત' : 'Detail') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th></tr></thead><tbody>' +
          lastOpsDiag.results.map(function (r, idx) {
            return '<tr><td>' + (idx + 1) + '</td><td><strong>' + esc(gu ? r.nameGu : r.nameEn) + '</strong></td><td class="fin-num" style="font-size:12px;">' + esc(r.detail) + '</td><td><span class="badge ' + (r.pass ? 'badge-success' : 'badge-danger') + '">' + (r.pass ? 'PASS' : 'FAIL') + '</span></td></tr>';
          }).join('') +
        '</tbody></table></div>' +
      '</div>'
    ) : '<div class="empty-inline-box"><div style="font-size:24px;">🧪</div><strong>' + (gu ? '8 સ્વચાલિત સિસ્ટમ ચોકસાઈ ટેસ્ટ ચલાવો' : 'Run Automated System Diagnostics') + '</strong><span class="field-hint">' + (gu ? 'હાજરી, રજા, રોલ નંબર, ગુણપત્રક સિંક અને આચાર્ય સારાંશ ચકાસો (તમારો અસલ ડેટા બદલાતો નથી).' : 'Verifies attendance, holidays, roll numbers, marksheet bridge & principal rollup in isolated RAM.') + '</span></div>';

    return (
      '<div class="stack-lg">' +
        '<div class="grid-2">' +
          '<div class="card">' +
            '<div class="card-head"><div><h3 class="card-title"><span>📋</span><span>' + (gu ? 'આજની ધોરણવાર હાજરી' : "Today's Class Attendance") + '</span></h3></div>' +
            '<button type="button" class="btn btn-soft btn-sm" data-nav="attendance">' + (gu ? 'હાજરી ખોલો' : 'Open') + '</button></div>' +
            '<div class="card-pad">' +
              (classRows
                ? ('<div class="table-wrap"><table class="data-table" style="min-width:340px;"><thead><tr><th>' + (gu ? 'ધોરણ' : 'Class') + '</th><th class="text-center">' + (gu ? 'કુલ' : 'Tot') + '</th><th class="text-center">P</th><th class="text-center">A</th><th class="text-center">%</th></tr></thead><tbody>' + classRows + '</tbody></table></div>')
                : '<div class="empty-inline-box"><strong>' + (gu ? 'હજુ ધોરણ ઉમેરેલ નથી' : 'No classes added') + '</strong></div>') +
            '</div>' +
          '</div>' +

          '<div class="card">' +
            '<div class="card-head"><div><h3 class="card-title"><span>📌</span><span>' + (gu ? 'વહીવટી સારાંશ અને નિકાસ' : 'Administrative Actions & Export') + '</span></h3></div></div>' +
            '<div class="card-pad stack-md">' +
              '<div class="sub-box" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;font-size:13px;">' +
                '<span>📢 ' + (gu ? 'નોટિસ: ' : 'Notices: ') + '<strong>' + snap.notices.length + '</strong></span>' +
                '<span>📨 ' + (gu ? 'પત્રો: ' : 'Letters: ') + '<strong>' + snap.totalCirculars + '</strong></span>' +
                '<span>🧾 ' + (gu ? 'મુલાકાતી: ' : 'Visitors: ') + '<strong>' + snap.visitors.length + '</strong></span>' +
                '<span>🚶 ' + (gu ? 'મૂવમેન્ટ: ' : 'Movements: ') + '<strong>' + snap.movements.length + '</strong></span>' +
              '</div>' +
              '<div class="quick-actions-wrap">' +
                '<button type="button" class="qa-btn qa-btn-navy" data-prn-act="pdf-brief">📄 ' + (gu ? 'નિરીક્ષણ બ્રીફ PDF' : 'Inspection Brief PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-teal" data-prn-act="xl-all">📊 ' + (gu ? 'સંપૂર્ણ Excel વર્કબુક' : 'Principal Excel (.xlsx)') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-prn-act="pdf-circ">📨 ' + (gu ? 'આવક-જાવક PDF' : 'Circulars PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-prn-act="pdf-visitors">🧾 ' + (gu ? 'મુલાકાતી PDF' : 'Visitors PDF') + '</button>' +
                '<button type="button" class="qa-btn qa-btn-soft" data-prn-act="pdf-moves">🚶 ' + (gu ? 'મૂવમેન્ટ PDF' : 'Movements PDF') + '</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>🧭</span><span>' + (gu ? 'સમિતિ, વાર્ષિક પ્રવૃત્તિ અને OMR સારાંશ (17-Module Pulse)' : 'Committees, Annual Activities & OMR Pulse') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'SMC ઠરાવ બુક, બાળ સમિતિ, વાલી સભા, સ્પર્ધા વિજેતા અને OMR એકમ કસોટીની જીવંત સ્થિતિ.' : 'Live rollup across SMC, Bal Samiti, PTA, Annual Activities, Awards & OMR SnapGrade.') + '</p></div></div>' +
          '<div class="card-pad">' +
            '<div class="grid-kpi">' +
              '<button type="button" class="kpi-card accent-navy" data-nav="committees"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'SMC સભ્યો / ઠરાવ' : 'SMC Members / Res.') + '</span><span class="kpi-emoji-badge kpi-bg-navy">🤝</span></div><div class="kpi-value fin-num">' + (snap.smcMembersCount || 0) + ' / ' + (snap.smcResolutionsCount || 0) + '</div><div class="kpi-sub">' + (gu ? ('બાળ સમિતિ: ' + (snap.balSamitisCount || 0) + ' • PTA: ' + (snap.ptaMeetingsCount || 0)) : ('Bal Samiti: ' + (snap.balSamitisCount || 0) + ' • PTA: ' + (snap.ptaMeetingsCount || 0))) + '</div></button>' +
              '<button type="button" class="kpi-card accent-amber" data-nav="activities"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'વાર્ષિક ઇવેન્ટ / વિજેતા' : 'Events / Winners') + '</span><span class="kpi-emoji-badge kpi-bg-amber">🎉</span></div><div class="kpi-value fin-num">' + (snap.eventsCount || 0) + ' / ' + (snap.awardsCount || 0) + '</div><div class="kpi-sub">' + (gu ? 'પ્રવૃત્તિ & પ્રશસ્તિ પત્રો' : 'Events & Merit Certs') + '</div></button>' +
              '<button type="button" class="kpi-card accent-blue" data-nav="omr"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'OMR ટેસ્ટ / શીટ્સ' : 'OMR Tests / Sheets') + '</span><span class="kpi-emoji-badge kpi-bg-blue">📷</span></div><div class="kpi-value fin-num">' + (snap.omrTestsCount || 0) + ' / ' + (snap.omrGradedCount || 0) + '</div><div class="kpi-sub">' + (gu ? 'એકમ કસોટી MCQ સ્કેનર' : 'Unit Test MCQ Scanner') + '</div></button>' +
              '<button type="button" class="kpi-card accent-teal" data-nav="reports"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'વળતર રજા જમા નોંધ' : 'Comp-Off Credits') + '</span><span class="kpi-emoji-badge kpi-bg-teal">🎁</span></div><div class="kpi-value fin-num">' + (snap.compOffCreditsCount || 0) + '</div><div class="kpi-sub">' + (gu ? 'તમામ PDF રિપોર્ટ્સ ખોલો →' : 'Open Central Reports →') + '</div></button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="card">' +
          '<div class="card-head"><div><h3 class="card-title"><span>🧪</span><span>' + (gu ? 'સ્વચાલિત સિસ્ટમ ચોકસાઈ ટેસ્ટ (Diagnostics)' : 'Automated System Diagnostics') + '</span></h3></div>' +
          '<button type="button" class="btn btn-teal btn-sm" data-prn-act="run-diag">▶ ' + (gu ? '8 ઓટો-ટેસ્ટ ચલાવો' : 'Run 8 Self-Tests') + '</button></div>' +
          '<div class="card-pad">' + diagHtml + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 2: 4-TYPE SAVED & PRINTABLE OFFICIAL NOTICES ---------- */
  function buildNoticesHtml(st, snap, gu) {
    const calc = global.SS_OPS_CALC;
    const typeLabel = {
      TEACHER: gu ? 'શિક્ષક નોટિસ' : 'Teacher',
      SCHOOL:  gu ? 'શાળા નોટિસ' : 'School',
      CLASS:   gu ? 'વર્ગ નોટિસ' : 'Class',
      PARENT:  gu ? 'વિદ્યાર્થી–વાલી' : 'Student–Parent'
    };
    const typeBadge = { TEACHER: 'badge-navy', SCHOOL: 'badge-teal', CLASS: 'badge-warn', PARENT: 'badge-success' };

    const list = snap.notices.filter(function (n) {
      return noticeTypeFilter === 'ALL' || n.notice_type === noticeTypeFilter;
    });

    const cards = list.length ? list.map(function (n) {
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<div class="btn-row">' +
              '<span class="badge ' + (typeBadge[n.notice_type] || 'badge-navy') + '">' + esc(typeLabel[n.notice_type] || n.notice_type) + '</span>' +
              '<strong>' + esc(n.notice_no || '—') + '</strong>' +
              '<span class="field-hint">📅 ' + esc(calc.fmtDate(n.notice_date)) + (n.target_label ? (' • 👤 ' + esc(n.target_label)) : '') + '</span>' +
            '</div>' +
            '<div style="font-size:14px;font-weight:700;color:var(--navy-800);margin-top:5px;">' + esc(n.subject) + '</div>' +
            '<div style="font-size:13px;color:var(--text-body);margin-top:4px;white-space:pre-wrap;">' + esc(n.body_text) + '</div>' +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-outline btn-sm" data-prn-act="copy-notice" data-id="' + esc(n.id) + '">📋 ' + (gu ? 'કોપી' : 'Copy') + '</button>' +
            '<button type="button" class="btn btn-teal btn-sm" data-prn-act="pdf-notice" data-id="' + esc(n.id) + '">📄 PDF</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-notice" data-id="' + esc(n.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">📢</div><strong>' + (gu ? 'હજુ કોઈ નોટિસ બનાવેલ નથી' : 'No official notices created yet') + '</strong><span class="field-hint">' + (gu ? 'શિક્ષક નોટિસ, શાળા નોટિસ, વર્ગ નોટિસ અથવા વિદ્યાર્થી–વાલી નોટિસ બનાવીને સીધી A4 PDF અથવા WhatsApp પર મોકલો.' : 'Create Teacher, School, Class or Student–Parent notices with 1-click A4 PDF & WhatsApp copy.') + '</span></div>';

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📢</span><span>' + (gu ? 'સત્તાવાર નોટિસ રજીસ્ટર (શિક્ષક / શાળા / વર્ગ / વાલી)' : 'Official Notice Register (Teacher / School / Class / Parent)') + '</span></h3></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-notice">➕ ' + (gu ? 'નવી નોટિસ બનાવો' : 'Create Notice') + '</button>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row">' +
            ['ALL', 'TEACHER', 'SCHOOL', 'CLASS', 'PARENT'].map(function (tp) {
              const lbl = tp === 'ALL' ? (gu ? 'બધી' : 'All') : typeLabel[tp];
              return '<button type="button" class="filter-chip' + (noticeTypeFilter === tp ? ' active' : '') + '" data-prn-act="filter-notice" data-val="' + tp + '">' + esc(lbl) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="stack-sm">' + cards + '</div>' +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 3: INWARD / OUTWARD CIRCULARS ---------- */
  function buildCircularsHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const list = (st.prn_circulars || []).filter(function (c) {
      if (dirFilter !== 'ALL' && c.direction !== dirFilter) return false;
      if (officeFilter !== 'ALL') {
        const hay = String(c.party_office || '').toUpperCase();
        if (hay.indexOf(officeFilter) === -1) return false;
      }
      return true;
    }).sort(function (a, b) { return String(b.letter_date || '').localeCompare(String(a.letter_date || '')); });

    const rows = list.map(function (c) {
      const stCls = c.status === 'FILED' ? 'badge-success' : c.status === 'REPLIED' ? 'badge-teal' : 'badge-warn';
      const savedLt = (c.direction === 'OUTWARD' && global.SS_LETTER_PAD) ? global.SS_LETTER_PAD.findLetterForCircular(st, c.id, c.ref_no) : null;
      return '<tr>' +
        '<td><span class="badge ' + (c.direction === 'INWARD' ? 'badge-navy' : 'badge-teal') + '">' + (c.direction === 'INWARD' ? (gu ? 'આવક' : 'IN') : (gu ? 'જાવક' : 'OUT')) + '</span></td>' +
        '<td><strong>' + esc(c.ref_no || '—') + '</strong><div class="field-hint">' + esc(calc.fmtDate(c.letter_date)) + '</div></td>' +
        '<td><strong>' + esc(c.subject) + '</strong><div class="field-hint">' + esc(c.party_office || '') + (c.due_date ? (' • ⏰ ' + esc(calc.fmtDate(c.due_date))) : '') + '</div></td>' +
        '<td><span class="badge ' + stCls + '">' + esc(c.status) + '</span></td>' +
        '<td><div class="btn-row">' +
          (savedLt ? '<button type="button" class="btn btn-primary btn-sm" data-prn-act="edit-letter" data-id="' + esc(savedLt.id) + '" title="' + (gu ? 'પત્ર સુધારો / PDF' : 'Edit / Print Letter') + '">✉️ ' + (gu ? 'પત્ર' : 'Letter') + '</button>' : '') +
          (savedLt ? '<button type="button" class="btn btn-outline btn-sm" data-prn-act="clone-letter" data-id="' + esc(savedLt.id) + '" title="' + (gu ? 'આ પત્ર પરથી નવો પત્ર' : 'Clone as New Letter') + '">📋</button>' : '') +
          (c.drive_url ? '<a href="' + esc(c.drive_url) + '" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">🔗</a>' : '') +
          '<button type="button" class="btn btn-teal btn-sm" data-prn-act="atr-circ" data-id="' + esc(c.id) + '" title="' + (gu ? 'કાર્યવાહી અહેવાલ PDF' : 'Action Taken Report PDF') + '">📄 ATR</button>' +
          '<button type="button" class="btn btn-soft btn-sm" data-prn-act="cycle-circ" data-id="' + esc(c.id) + '">' + (gu ? 'સ્થિતિ' : 'Status') + '</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-circ" data-id="' + esc(c.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📨</span><span>' + (gu ? 'આવક–જાવક પત્રવ્યવહાર રજીસ્ટર' : 'Inward / Outward Letter Register') + '</span></h3></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-prn-act="open-letter">✉️ ' + (gu ? '+ પત્ર વ્યવહાર કરો' : '+ Compose Letter') + '</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-prn-act="pdf-circ">📄 PDF</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-circ">➕ ' + (gu ? 'નવો પત્ર નોંધો' : 'Add Letter') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row">' +
            ['ALL', 'INWARD', 'OUTWARD'].map(function (d) {
              const lbl = d === 'ALL' ? (gu ? 'બધા' : 'All') : d === 'INWARD' ? (gu ? 'આવક' : 'Inward') : (gu ? 'જાવક' : 'Outward');
              return '<button type="button" class="filter-chip' + (dirFilter === d ? ' active' : '') + '" data-prn-act="filter-dir" data-val="' + d + '">' + lbl + '</button>';
            }).join('') +
            '<span style="width:1px;height:20px;background:#CBD5E1;margin:0 2px;"></span>' +
            '<button type="button" class="filter-chip' + (officeFilter === 'ALL' ? ' active' : '') + '" data-prn-act="filter-office" data-val="ALL">' + (gu ? 'બધી કચેરી' : 'All Offices') + '</button>' +
            OFFICE_PRESETS.map(function (o) {
              return '<button type="button" class="filter-chip' + (officeFilter === o.key ? ' active' : '') + '" data-prn-act="filter-office" data-val="' + o.key + '">' + o.key + '</button>';
            }).join('') +
          '</div>' +
          (list.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'પ્રકાર' : 'Dir') + '</th><th>' + (gu ? 'પત્ર નં. / તારીખ' : 'Ref / Date') + '</th><th>' + (gu ? 'વિષય / કચેરી' : 'Subject / Office') + '</th><th>' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">📨</div><strong>' + (gu ? 'કોઈ પત્ર નોંધાયેલ નથી' : 'No letters recorded yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 4: VISITOR REGISTER & STAFF MOVEMENT REGISTER ---------- */
  function buildRegistersHtml(st, snap, gu) {
    const calc = global.SS_OPS_CALC;
    const toggleRow = '<div class="btn-row" style="margin-bottom:10px;">' +
      '<button type="button" class="filter-chip' + (regSubTab === 'visitors' ? ' active' : '') + '" data-prn-act="reg-sub" data-val="visitors">🧾 ' + (gu ? 'મુલાકાતી રજીસ્ટર (' + snap.visitors.length + ')' : 'Visitor Register (' + snap.visitors.length + ')') + '</button>' +
      '<button type="button" class="filter-chip' + (regSubTab === 'movements' ? ' active' : '') + '" data-prn-act="reg-sub" data-val="movements">🚶 ' + (gu ? 'સ્ટાફ મૂવમેન્ટ રજીસ્ટર (' + snap.movements.length + ')' : 'Staff Movement (' + snap.movements.length + ')') + '</button>' +
    '</div>';

    if (regSubTab === 'movements') {
      const mRows = snap.movements.map(function (m) {
        const isOut = m.status !== 'RETURNED';
        return '<tr class="' + (isOut ? 'res-row-ab' : '') + '">' +
          '<td>' + esc(calc.fmtDate(m.move_date)) + '</td>' +
          '<td><strong>' + esc(m.staff_name || '—') + '</strong></td>' +
          '<td>' + esc(m.reason || '—') + (m.remarks ? ('<div class="field-hint">' + esc(m.remarks) + '</div>') : '') + '</td>' +
          '<td class="text-center fin-num" style="font-weight:700;color:var(--danger-700);">' + esc(m.out_time || '—') + '</td>' +
          '<td class="text-center fin-num" style="font-weight:700;color:var(--success-700);">' + esc(m.in_time || '—') + '</td>' +
          '<td class="text-center fin-num" style="font-size:12px;font-weight:700;color:' + (isOut ? 'var(--warn-800)' : 'var(--navy-800)') + ';">' + esc(calcMoveDuration(m.out_time, m.in_time, gu)) + '</td>' +
          '<td class="text-center"><span class="badge ' + (isOut ? 'badge-warn' : 'badge-success') + '">' + (isOut ? (gu ? 'બહાર છે' : 'OUT') : (gu ? 'પરત' : 'RETURNED')) + '</span></td>' +
          '<td><div class="btn-row">' +
            (isOut ? '<button type="button" class="btn btn-teal btn-sm" data-prn-act="mark-move-in" data-id="' + esc(m.id) + '">↩ ' + (gu ? 'પરત સમય' : 'Returned') + '</button>' : '') +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-move" data-id="' + esc(m.id) + '">🗑️</button>' +
          '</div></td>' +
        '</tr>';
      }).join('');

      return '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🚶</span><span>' + (gu ? 'સ્ટાફ મૂવમેન્ટ રજીસ્ટર (Staff Movement)' : 'Staff Movement Register') + '</span></h3>' +
          '<p class="card-subtitle">' + (gu ? 'શાળા સમય દરમિયાન સરકારી/ખાનગી કામ માટે બહાર જનાર સ્ટાફનો સમય અને પરત નોંધ.' : 'Track staff leaving school during working hours with out/return timestamps.') + '</p></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft btn-sm" data-prn-act="pdf-moves">📄 PDF</button>' +
            '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-move">➕ ' + (gu ? 'મૂવમેન્ટ નોંધો' : 'Log Movement') + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="card-pad">' + toggleRow +
          (snap.movements.length
            ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'શિક્ષક / કર્મચારી' : 'Staff') + '</th><th>' + (gu ? 'કારણ / સ્થળ' : 'Reason') + '</th><th class="text-center">' + (gu ? 'જવા સમય' : 'Out') + '</th><th class="text-center">' + (gu ? 'પરત સમય' : 'In') + '</th><th class="text-center">' + (gu ? 'સમયગાળો' : 'Duration') + '</th><th class="text-center">' + (gu ? 'સ્થિતિ' : 'Status') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + mRows + '</tbody></table></div>')
            : '<div class="empty-inline-box"><div style="font-size:28px;">🚶</div><strong>' + (gu ? 'હજુ કોઈ મૂવમેન્ટ નોંધાયેલ નથી' : 'No staff movements logged yet') + '</strong></div>') +
        '</div>' +
      '</div>';
    }

    const vRows = snap.visitors.map(function (v) {
      return '<tr>' +
        '<td>' + esc(calc.fmtDate(v.visit_date)) + '</td>' +
        '<td><strong>' + esc(v.visitor_name) + '</strong><div class="field-hint">' + esc([v.org_desig, v.mobile].filter(Boolean).join(' • ')) + '</div></td>' +
        '<td>' + esc(v.purpose || '—') + (v.remarks ? ('<div class="field-hint">' + esc(v.remarks) + '</div>') : '') + '</td>' +
        '<td class="text-center fin-num" style="font-weight:700;color:var(--success-700);">' + esc(v.in_time || '—') + '</td>' +
        '<td class="text-center fin-num" style="font-weight:700;color:var(--navy-800);">' + esc(v.out_time || '—') + '</td>' +
        '<td><div class="btn-row">' +
          (!v.out_time ? '<button type="button" class="btn btn-teal btn-sm" data-prn-act="mark-vis-out" data-id="' + esc(v.id) + '">✓ ' + (gu ? 'ગયા સમય' : 'Mark Out') + '</button>' : '') +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-visitor" data-id="' + esc(v.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return '<div class="card">' +
      '<div class="card-head">' +
        '<div><h3 class="card-title"><span>🧾</span><span>' + (gu ? 'શાળા મુલાકાતી રજીસ્ટર (Visitor Register)' : 'School Visitor Register') + '</span></h3>' +
        '<p class="card-subtitle">' + (gu ? 'શાળામાં આવનાર અધિકારીઓ, વાલીઓ અને મહેમાનોની આવવા–જવાના સમય સાથે નોંધ.' : 'Record visiting officers, parents & guests with in/out timestamps.') + '</p></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-prn-act="pdf-visitors">📄 PDF</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-visitor">➕ ' + (gu ? 'મુલાકાતી નોંધો' : 'Add Visitor') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-pad">' + toggleRow +
        (snap.visitors.length
          ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'મુલાકાતી / સંસ્થા' : 'Visitor / Org') + '</th><th>' + (gu ? 'મુલાકાતનું કારણ' : 'Purpose') + '</th><th class="text-center">' + (gu ? 'આવ્યા' : 'In') + '</th><th class="text-center">' + (gu ? 'ગયા' : 'Out') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + vRows + '</tbody></table></div>')
          : '<div class="empty-inline-box"><div style="font-size:28px;">🧾</div><strong>' + (gu ? 'હજુ કોઈ મુલાકાતી નોંધાયેલ નથી' : 'No visitors logged yet') + '</strong></div>') +
      '</div>' +
    '</div>';
  }

  /* ---------- SUB-TAB 5: STAFF & GENERAL MEETINGS ---------- */
  function buildMeetingsHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const list = (st.prn_meetings || []).slice().sort(function (a, b) {
      return String(b.meeting_date || '').localeCompare(String(a.meeting_date || ''));
    });

    const cards = list.map(function (m) {
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div><span class="badge badge-navy">' + esc(m.meeting_type) + '</span> ' +
          '<strong>' + esc(m.meeting_no || calc.fmtDate(m.meeting_date)) + '</strong>' +
          '<div class="field-hint">📅 ' + esc(calc.fmtDate(m.meeting_date)) + (m.chairperson ? (' • ' + esc(m.chairperson)) : '') + '</div>' +
          '<div style="font-size:13px;margin-top:4px;white-space:pre-wrap;color:var(--text-body);">' + esc(m.resolutions || m.agenda || '') + '</div></div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-prn-act="pdf-meet" data-id="' + esc(m.id) + '">📄 ' + (gu ? 'ઠરાવ PDF' : 'Minutes PDF') + '</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-meet" data-id="' + esc(m.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>🤝</span><span>' + (gu ? 'સ્ટાફ સભા અને ઠરાવ નોંધવહી' : 'Staff & General Meetings & Resolutions') + '</span></h3></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-meet">➕ ' + (gu ? 'નવી સભા નોંધો' : 'Add Meeting') + '</button>' +
        '</div>' +
        '<div class="card-pad">' +
          (list.length ? ('<div class="stack-sm">' + cards + '</div>') : '<div class="empty-inline-box"><div style="font-size:28px;">🤝</div><strong>' + (gu ? 'કોઈ સભા નોંધાયેલ નથી' : 'No meetings logged yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- SUB-TAB 6: DAILY LOGBOOK & INSPECTIONS ---------- */
  function buildLogsHtml(st, gu) {
    const calc = global.SS_OPS_CALC;
    const list = (st.prn_logs || []).filter(function (l) {
      return logFilter === 'ALL' || l.log_type === logFilter;
    }).sort(function (a, b) { return String(b.log_date || '').localeCompare(String(a.log_date || '')); });

    const cards = list.map(function (l) {
      const done = l.status === 'DONE';
      return '<div class="ops-alert-card" style="' + (done ? 'opacity:0.6;' : '') + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div><span class="badge badge-teal">' + esc(l.log_type) + '</span> ' +
          '<strong style="color:var(--navy-800);margin-left:6px;">' + esc(l.title) + '</strong>' +
          '<div class="field-hint">📅 ' + esc(calc.fmtDate(l.log_date)) + (l.officer_or_staff ? (' • 👤 ' + esc(l.officer_or_staff)) : '') + (l.followup_date ? (' • 🔔 ' + esc(calc.fmtDate(l.followup_date))) : '') + '</div>' +
          (l.details ? ('<div style="font-size:13px;color:var(--text-body);margin-top:4px;white-space:pre-wrap;">' + esc(l.details) + '</div>') : '') + '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-soft btn-sm" data-prn-act="atr-log" data-id="' + esc(l.id) + '" title="' + (gu ? 'કાર્યવાહી અહેવાલ PDF' : 'Action Taken Report PDF') + '">📄 ATR</button>' +
            '<button type="button" class="btn ' + (done ? 'btn-outline' : 'btn-teal') + ' btn-sm" data-prn-act="toggle-log" data-id="' + esc(l.id) + '">' + (done ? '↩' : '✓') + '</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-prn-act="del-log" data-id="' + esc(l.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');

    return (
      '<div class="card">' +
        '<div class="card-head">' +
          '<div><h3 class="card-title"><span>📔</span><span>' + (gu ? 'આચાર્ય લોગબુક, DEO/TPEO/CRC મુલાકાત અને નિરીક્ષણ' : 'Principal Logbook & Inspection Visits') + '</span></h3></div>' +
          '<button type="button" class="btn btn-primary btn-sm" data-prn-act="open-log">➕ ' + (gu ? 'નવી લોગ નોંધ' : 'Add Log Entry') + '</button>' +
        '</div>' +
        '<div class="card-pad stack-md">' +
          '<div class="btn-row">' +
            ['ALL', 'DAILY', 'INSPECTION', 'OBSERVATION', 'TASK'].map(function (tp) {
              return '<button type="button" class="filter-chip' + (logFilter === tp ? ' active' : '') + '" data-prn-act="filter-log" data-val="' + tp + '">' + tp + '</button>';
            }).join('') +
          '</div>' +
          (list.length ? ('<div class="stack-sm">' + cards + '</div>') : '<div class="empty-inline-box"><div style="font-size:28px;">📔</div><strong>' + (gu ? 'કોઈ લોગ નોંધાયેલ નથી' : 'No logbook entries yet') + '</strong></div>') +
        '</div>' +
      '</div>'
    );
  }

  /* ---------- MODALS ---------- */
  function openNoticeModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const nextNo = calc.nextNoticeNo(st.prn_notices, ay);

    const templates = {
      TEACHER: {
        target: gu ? 'સર્વે શિક્ષકશ્રીઓ' : 'All Teaching Staff',
        subj:   gu ? 'સ્ટાફ સભામાં હાજર રહેવા બાબત' : 'Staff Meeting Notice',
        body:   gu ? 'સર્વે શિક્ષક મિત્રોને જણાવવાનું કે આજે શાળા સમય બાદ મહત્વપૂર્ણ સ્ટાફ સભાનું આયોજન કરવામાં આવેલ છે. શૈક્ષણિક આયોજન તથા પરીક્ષા અંગે ચર્ચા કરવા સર્વેએ સમયસર હાજર રહેવા વિનંતી.' : 'All teaching staff members are requested to attend a brief staff meeting after school hours today to discuss academic planning and upcoming assessments.'
      },
      SCHOOL: {
        target: gu ? 'તમામ વિદ્યાર્થીઓ અને સ્ટાફ' : 'All Students & Staff',
        subj:   gu ? 'શાળાના સમય / રજા અંગે અગત્યની સૂચના' : 'General School Notice',
        body:   gu ? 'શાળાના તમામ વિદ્યાર્થીઓ તથા સ્ટાફ મિત્રોને જણાવવાનું કે શાળામાં આગામી કાર્યક્રમ / જાહેર રજા મુજબ સમયપત્રકનું પાલન કરવાનું રહેશે. સર્વેએ નિયમિત અને સમયસર હાજર રહેવું.' : 'All students and staff are informed to follow the updated school schedule and attend regularly on time.'
      },
      CLASS: {
        target: gu ? 'ધોરણ 9 / 10 ના વિદ્યાર્થીઓ' : 'Class 9 / 10 Students',
        subj:   gu ? 'વર્ગ અભ્યાસ અને એકમ કસોટી અંગે સૂચના' : 'Class Academic & Test Notice',
        body:   gu ? 'સંબંધિત ધોરણના તમામ વિદ્યાર્થીઓને જણાવવાનું કે આગામી એકમ કસોટી / પ્રોજેક્ટ કાર્ય સમયસર પૂર્ણ કરીને વર્ગ શિક્ષકશ્રી પાસે ચકાસાવવાનું રહેશે.' : 'All students of the class are instructed to complete their upcoming unit test preparation and notebooks on time.'
      },
      PARENT: {
        target: gu ? 'સર્વે વાલીશ્રીઓ' : 'All Parents / Guardians',
        subj:   gu ? 'વિદ્યાર્થીની નિયમિત હાજરી અને વાલી મિટિંગ બાબત' : 'Student Attendance & Parent Notice',
        body:   gu ? 'સવિનય જણાવવાનું કે આપના બાળકને દરરોજ સમયસર શાળાએ મોકલવા નમ્ર વિનંતી છે. નિયમિત હાજરીથી અભ્યાસ અને બોર્ડ/વાર્ષિક પરિણામમાં ઉત્તમ સુધારો થાય છે.' : 'Dear Parents, kindly ensure your ward attends school regularly and punctually to maintain strong academic performance.'
      }
    };

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નોટિસ પ્રકાર' : 'Notice Type') + '</label><select id="fpn-type" class="select-control">' +
          '<option value="TEACHER">' + (gu ? 'શિક્ષક નોટિસ' : 'Teacher Notice') + '</option>' +
          '<option value="SCHOOL">' + (gu ? 'શાળા નોટિસ' : 'School Notice') + '</option>' +
          '<option value="CLASS">' + (gu ? 'વર્ગ નોટિસ' : 'Class Notice') + '</option>' +
          '<option value="PARENT">' + (gu ? 'વિદ્યાર્થી–વાલી નોટિસ' : 'Student–Parent Notice') + '</option>' +
        '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'નોટિસ નં.' : 'Notice No.') + '</label><input type="text" id="fpn-no" class="input-control" value="' + esc(nextNo) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fpn-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
      '</div>' +
      '<div class="btn-row"><button type="button" id="fpn-fill-tpl" class="chip-preset">✨ ' + (gu ? 'પસંદ કરેલ પ્રકારનો નમૂનો ભરો' : 'Auto-Fill Template') + '</button></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રતિ (કોને સંબોધીને)' : 'To / Recipient') + '</label><input type="text" id="fpn-target" class="input-control" value="' + esc(templates.TEACHER.target) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિષય*' : 'Subject*') + '</label><input type="text" id="fpn-subj" class="input-control" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'નોટિસની સંપૂર્ણ વિગત*' : 'Notice Text*') + '</label><textarea id="fpn-body" rows="4" class="textarea-control"></textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpn-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'નોટિસ સેવ કરો' : 'Save Notice') + '</button>';
    global.SS_UI.openModal(gu ? '📢 નવી સત્તાવાર નોટિસ બનાવો' : '📢 Create Official Notice', body, foot);

    const fillTpl = function () {
      const tp = document.getElementById('fpn-type').value;
      const t = templates[tp] || templates.SCHOOL;
      document.getElementById('fpn-target').value = t.target;
      document.getElementById('fpn-subj').value = t.subj;
      document.getElementById('fpn-body').value = t.body;
    };
    document.getElementById('fpn-fill-tpl').addEventListener('click', fillTpl);
    document.getElementById('fpn-type').addEventListener('change', function () {
      const t = templates[this.value];
      if (t && !document.getElementById('fpn-subj').value.trim()) {
        document.getElementById('fpn-target').value = t.target;
      }
    });

    document.getElementById('fpn-save').addEventListener('click', function () {
      const subj = (document.getElementById('fpn-subj').value || '').trim();
      const bodyTxt = (document.getElementById('fpn-body').value || '').trim();
      if (!subj || !bodyTxt) { global.SS_UI.showToast(gu ? 'વિષય અને નોટિસ વિગત દાખલ કરો.' : 'Enter subject and body.', 'error'); return; }
      global.SS_STORE.upsertRow('prn_notices', {
        academic_year: ay,
        notice_no: (document.getElementById('fpn-no').value || '').trim() || nextNo,
        notice_date: document.getElementById('fpn-date').value || calc.todayIso(),
        notice_type: document.getElementById('fpn-type').value,
        target_label: (document.getElementById('fpn-target').value || '').trim(),
        subject: subj,
        body_text: bodyTxt,
        issued_by: pickBi(st.school.principal_name_en, st.school.principal_name_gu, '')
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'નોટિસ સેવ થઈ! હવે PDF ડાઉનલોડ કરી શકો છો.' : 'Notice saved!', 'success');
      viewMode = 'section';
      activeTab = 'notices';
      refresh();
    });
  }

  function openVisitorModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fpv-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'આવ્યા સમય' : 'In Time') + '</label><input type="time" id="fpv-in" class="input-control" value="' + calc.currentTimeHHMM() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ગયા સમય (વૈકલ્પિક)' : 'Out Time (Optional)') + '</label><input type="time" id="fpv-out" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મુલાકાતીનું નામ*' : 'Visitor Name*') + '</label><input type="text" id="fpv-name" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મોબાઇલ નં.' : 'Mobile No.') + '</label><input type="tel" id="fpv-mob" maxlength="10" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'હોદ્દો / સંસ્થા / ગામ' : 'Org / Designation') + '</label><input type="text" id="fpv-org" class="input-control" placeholder="દા.ત., CRC / વાલી / ગ્રામ આગેવાન" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મુલાકાતનું કારણ*' : 'Purpose*') + '</label><input type="text" id="fpv-purp" class="input-control" placeholder="દા.ત., પ્રવેશ તપાસ / શાળા મુલાકાત" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ' : 'Remarks') + '</label><input type="text" id="fpv-rem" class="input-control" /></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpv-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'મુલાકાતી નોંધો' : 'Save Visitor') + '</button>';
    global.SS_UI.openModal(gu ? '🧾 મુલાકાતી રજીસ્ટર નોંધ' : '🧾 Add Visitor Entry', body, foot);

    document.getElementById('fpv-save').addEventListener('click', function () {
      const nm = (document.getElementById('fpv-name').value || '').trim();
      const purp = (document.getElementById('fpv-purp').value || '').trim();
      if (!nm || !purp) { global.SS_UI.showToast(gu ? 'મુલાકાતીનું નામ અને કારણ લખો.' : 'Enter visitor name and purpose.', 'error'); return; }
      global.SS_STORE.upsertRow('prn_visitors', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        visit_date: document.getElementById('fpv-date').value || calc.todayIso(),
        visitor_name: nm,
        mobile: (document.getElementById('fpv-mob').value || '').trim(),
        org_desig: (document.getElementById('fpv-org').value || '').trim(),
        purpose: purp,
        in_time: document.getElementById('fpv-in').value || calc.currentTimeHHMM(),
        out_time: document.getElementById('fpv-out').value || '',
        remarks: (document.getElementById('fpv-rem').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'મુલાકાતી નોંધાયા!' : 'Visitor recorded!', 'success');
      viewMode = 'section';
      activeTab = 'registers';
      regSubTab = 'visitors';
      refresh();
    });
  }

  function openMovementModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const staffOpts = '<option value="">' + (gu ? '— સ્ટાફ પસંદ કરો —' : '— Select Staff —') + '</option>' +
      staff.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fpmv-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જવા સમય' : 'Out Time') + '</label><input type="time" id="fpmv-out" class="input-control" value="' + calc.currentTimeHHMM() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પરત સમય (વૈકલ્પિક)' : 'Return Time') + '</label><input type="time" id="fpmv-in" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સ્ટાફ સભ્ય' : 'Staff Member') + '</label><select id="fpmv-staff" class="select-control">' + staffOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અથવા નામ લખો*' : 'Or Staff Name*') + '</label><input type="text" id="fpmv-name" class="input-control" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'જવાનું કારણ / કચેરી*' : 'Reason / Destination*') + '</label><input type="text" id="fpmv-reason" class="input-control" placeholder="દા.ત., બેંક કામ / તાલુકા પંચાયત / DEO કચેરી" /></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ' : 'Remarks') + '</label><input type="text" id="fpmv-rem" class="input-control" /></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpmv-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'મૂવમેન્ટ નોંધો' : 'Save Movement') + '</button>';
    global.SS_UI.openModal(gu ? '🚶 સ્ટાફ મૂવમેન્ટ રજીસ્ટર' : '🚶 Log Staff Movement', body, foot);

    document.getElementById('fpmv-staff').addEventListener('change', function () {
      const tr = staff.find(function (t) { return t.id === document.getElementById('fpmv-staff').value; });
      if (tr) document.getElementById('fpmv-name').value = pickBi(tr.name_en, tr.name_gu);
    });

    document.getElementById('fpmv-save').addEventListener('click', function () {
      const sId = document.getElementById('fpmv-staff').value || null;
      const sName = (document.getElementById('fpmv-name').value || '').trim();
      const reason = (document.getElementById('fpmv-reason').value || '').trim();
      if (!sName || !reason) { global.SS_UI.showToast(gu ? 'સ્ટાફનું નામ અને કારણ દાખલ કરો.' : 'Enter staff name and reason.', 'error'); return; }
      const inT = document.getElementById('fpmv-in').value || '';
      global.SS_STORE.upsertRow('prn_movements', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        move_date: document.getElementById('fpmv-date').value || calc.todayIso(),
        staff_id: sId,
        staff_name: sName,
        reason: reason,
        out_time: document.getElementById('fpmv-out').value || calc.currentTimeHHMM(),
        in_time: inT,
        status: inT ? 'RETURNED' : 'OUT',
        remarks: (document.getElementById('fpmv-rem').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'મૂવમેન્ટ નોંધાઈ!' : 'Movement logged!', 'success');
      viewMode = 'section';
      activeTab = 'registers';
      regSubTab = 'movements';
      refresh();
    });
  }

  function openCircularModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const autoInRef = nextCircularRefNo(st.prn_circulars, 'INWARD', ay);
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Direction') + '</label><select id="fpc-dir" class="select-control"><option value="INWARD">' + (gu ? 'આવક (Inward)' : 'Inward') + '</option><option value="OUTWARD">' + (gu ? 'જાવક (Outward)' : 'Outward') + '</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પત્ર નં. (ઓટો)' : 'Ref No. (Auto)') + '</label><input type="text" id="fpc-ref" class="input-control fin-num" value="' + esc(autoInRef) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Letter Date') + '</label><input type="date" id="fpc-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કચેરી / મોકલનાર*' : 'Office / Party*') + '</label><input type="text" id="fpc-office" class="input-control" placeholder="દા.ત., DEO કચેરી" />' +
          '<div class="btn-row" style="margin-top:5px;">' +
            OFFICE_PRESETS.map(function (o) {
              return '<button type="button" class="chip-preset fpc-off-chip" data-off="' + esc(gu ? o.gu : o.en) + '">' + o.key + '</button>';
            }).join('') +
          '</div></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જવાબની અંતિમ તારીખ' : 'Due Date (Optional)') + '</label><input type="date" id="fpc-due" class="input-control" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિષય*' : 'Subject*') + '</label><input type="text" id="fpc-subj" class="input-control" /></div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કરેલ કાર્યવાહી' : 'Action Summary') + '</label><input type="text" id="fpc-act" class="input-control" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'Google Drive લિંક (વૈકલ્પિક)' : 'Drive Scan Link') + '</label><input type="url" id="fpc-url" class="input-control" placeholder="https://drive.google.com/..." /></div>' +
      '</div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpc-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'પત્ર સેવ કરો' : 'Save Letter') + '</button>';
    global.SS_UI.openModal(gu ? '📨 નવો આવક / જાવક પત્ર' : '📨 Add Inward / Outward Letter', body, foot);

    document.getElementById('fpc-dir').addEventListener('change', function () {
      document.getElementById('fpc-ref').value = nextCircularRefNo(st.prn_circulars, this.value, ay);
    });
    document.querySelectorAll('.fpc-off-chip').forEach(function (ch) {
      ch.addEventListener('click', function () {
        document.getElementById('fpc-office').value = ch.getAttribute('data-off');
      });
    });

    document.getElementById('fpc-save').addEventListener('click', function () {
      const subj = (document.getElementById('fpc-subj').value || '').trim();
      if (!subj) { global.SS_UI.showToast(gu ? 'વિષય દાખલ કરો.' : 'Enter subject.', 'error'); return; }
      global.SS_STORE.upsertRow('prn_circulars', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        direction: document.getElementById('fpc-dir').value,
        ref_no: (document.getElementById('fpc-ref').value || '').trim(),
        letter_date: document.getElementById('fpc-date').value || calc.todayIso(),
        party_office: (document.getElementById('fpc-office').value || '').trim(),
        subject: subj,
        action_summary: (document.getElementById('fpc-act').value || '').trim(),
        due_date: document.getElementById('fpc-due').value || null,
        status: 'PENDING',
        drive_url: (document.getElementById('fpc-url').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'પત્ર નોંધાયો!' : 'Letter saved!', 'success');
      refresh();
    });
  }

  function openMeetingModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સભા પ્રકાર' : 'Type') + '</label><select id="fpm-type" class="select-control"><option value="STAFF">' + (gu ? 'સ્ટાફ સભા (STAFF)' : 'STAFF') + '</option><option value="OTHER">' + (gu ? 'અન્ય સભા (OTHER)' : 'OTHER') + '</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સભા / ઠરાવ નં.' : 'Meeting No.') + '</label><input type="text" id="fpm-no" class="input-control" placeholder="ઠરાવ-01" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fpm-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અધ્યક્ષ' : 'Chairperson') + '</label><input type="text" id="fpm-chair" class="input-control" value="' + esc(pickBi(st.school.principal_name_en, st.school.principal_name_gu, '')) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'હાજર સભ્યો' : 'Attendees') + '</label><input type="text" id="fpm-att" class="input-control" placeholder="' + (gu ? 'નામ અલ્પવિરામથી અલગ લખો' : 'Comma-separated names') + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'એજન્ડા' : 'Agenda') + '</label><textarea id="fpm-ag" rows="2" class="textarea-control"></textarea></div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'ચર્ચા અને ઠરાવો*' : 'Resolutions Passed*') + '</label><textarea id="fpm-res" rows="3" class="textarea-control"></textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpm-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'સભા સેવ કરો' : 'Save Meeting') + '</button>';
    global.SS_UI.openModal(gu ? '🤝 નવી સ્ટાફ સભા અને ઠરાવ નોંધ' : '🤝 Add Staff Meeting & Resolutions', body, foot);

    document.getElementById('fpm-save').addEventListener('click', function () {
      const resTxt = (document.getElementById('fpm-res').value || '').trim();
      const agTxt = (document.getElementById('fpm-ag').value || '').trim();
      if (!resTxt && !agTxt) { global.SS_UI.showToast(gu ? 'એજન્ડા અથવા ઠરાવ દાખલ કરો.' : 'Enter agenda or resolutions.', 'error'); return; }
      global.SS_STORE.upsertRow('prn_meetings', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        meeting_type: document.getElementById('fpm-type').value,
        meeting_date: document.getElementById('fpm-date').value || calc.todayIso(),
        meeting_no: (document.getElementById('fpm-no').value || '').trim(),
        chairperson: (document.getElementById('fpm-chair').value || '').trim(),
        attendees_text: (document.getElementById('fpm-att').value || '').trim(),
        agenda: agTxt,
        resolutions: resTxt,
        status: 'COMPLETED'
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'સભા અને ઠરાવ સેવ થયા!' : 'Meeting saved!', 'success');
      refresh();
    });
  }

  function openLogModal() {
    const st = global.SS_STORE.getState();
    const calc = global.SS_OPS_CALC;
    const gu = isGu();
    const body = '<form class="stack-md">' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Type') + '</label><select id="fpl-type" class="select-control"><option value="DAILY">DAILY</option><option value="INSPECTION">INSPECTION</option><option value="OBSERVATION">OBSERVATION</option><option value="TASK">TASK</option></select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ' : 'Date') + '</label><input type="date" id="fpl-date" class="input-control" value="' + calc.todayIso() + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ફોલો-અપ તારીખ' : 'Follow-Up') + '</label><input type="date" id="fpl-due" class="input-control" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અધિકારી / શિક્ષક નામ' : 'Officer / Teacher') + '</label><input type="text" id="fpl-off" class="input-control" placeholder="દા.ત., DEO / CRC / શિક્ષક" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'શીર્ષક*' : 'Title*') + '</label><input type="text" id="fpl-title" class="input-control" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'વિગત / સૂચનો' : 'Details / Remarks') + '</label><textarea id="fpl-det" rows="3" class="textarea-control"></textarea></div>' +
    '</form>';
    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fpl-save" class="btn btn-primary btn-sm">💾 ' + (gu ? 'લોગ સેવ કરો' : 'Save Log') + '</button>';
    global.SS_UI.openModal(gu ? '📔 આચાર્ય લોગબુક / મુલાકાત નોંધ' : '📔 Add Principal Log Entry', body, foot);

    document.getElementById('fpl-save').addEventListener('click', function () {
      const title = (document.getElementById('fpl-title').value || '').trim();
      if (!title) { global.SS_UI.showToast(gu ? 'શીર્ષક લખો.' : 'Enter title.', 'error'); return; }
      global.SS_STORE.upsertRow('prn_logs', {
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        log_date: document.getElementById('fpl-date').value || calc.todayIso(),
        log_type: document.getElementById('fpl-type').value,
        officer_or_staff: (document.getElementById('fpl-off').value || '').trim(),
        title: title,
        details: (document.getElementById('fpl-det').value || '').trim(),
        rating: '',
        followup_date: document.getElementById('fpl-due').value || null,
        status: 'OPEN'
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'લોગબુક નોંધાઈ!' : 'Log entry saved!', 'success');
      refresh();
    });
  }

  /* ---------- DELEGATED EVENTS (WITH SAFE DELETE CONFIRMATIONS) ---------- */
  function bindEvents(container) {
    if (container.dataset.prnBound === '1') return;
    container.dataset.prnBound = '1';

    container.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'prn-sec-switch') {
        activeTab = e.target.value;
        viewMode = 'section';
        refresh();
      }
    });

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-prn-act]');
      if (!btn) return;
      const act = btn.getAttribute('data-prn-act');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';
      const st = global.SS_STORE.getState();
      const calc = global.SS_OPS_CALC;
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';

      if (act === 'open-sec' || act === 'tab') {
        activeTab = val;
        viewMode = 'section';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'back-hub') {
        viewMode = 'hub';
        refresh();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      else if (act === 'filter-notice') { noticeTypeFilter = val; refresh(); }
      else if (act === 'filter-dir') { dirFilter = val; refresh(); }
      else if (act === 'filter-office') { officeFilter = val; refresh(); }
      else if (act === 'atr-circ') {
        const c = (st.prn_circulars || []).find(function (x) { return x.id === id; });
        if (c) openAtrModal(c, 'circular', st);
      }
      else if (act === 'atr-log') {
        const l = (st.prn_logs || []).find(function (x) { return x.id === id; });
        if (l) openAtrModal(l, 'log', st);
      }
      else if (act === 'reg-sub') { regSubTab = val; refresh(); }
      else if (act === 'filter-log') { logFilter = val; refresh(); }
      else if (act === 'open-letter') {
        if (global.SS_LETTER_PAD) global.SS_LETTER_PAD.openLetterModal(st, { onSaved: refresh });
      }
      else if (act === 'edit-letter') {
        if (global.SS_LETTER_PAD) global.SS_LETTER_PAD.openLetterModal(st, { letterId: id, onSaved: refresh });
      }
      else if (act === 'clone-letter') {
        if (global.SS_LETTER_PAD) global.SS_LETTER_PAD.openLetterModal(st, { letterId: id, clone: true, onSaved: refresh });
      }
      else if (act === 'open-notice') { openNoticeModal(); }
      else if (act === 'open-visitor') { openVisitorModal(); }
      else if (act === 'open-move') { openMovementModal(); }
      else if (act === 'open-circ') { openCircularModal(); }
      else if (act === 'open-meet') { openMeetingModal(); }
      else if (act === 'open-log') { openLogModal(); }
      else if (act === 'cycle-circ') {
        const c = (st.prn_circulars || []).find(function (x) { return x.id === id; });
        if (c) {
          const next = c.status === 'PENDING' ? 'REPLIED' : c.status === 'REPLIED' ? 'FILED' : 'PENDING';
          global.SS_STORE.upsertRow('prn_circulars', Object.assign({}, c, { status: next }));
          refresh();
        }
      }
      else if (act === 'mark-vis-out') {
        const v = (st.prn_visitors || []).find(function (x) { return x.id === id; });
        if (v) {
          global.SS_STORE.upsertRow('prn_visitors', Object.assign({}, v, { out_time: calc.currentTimeHHMM() }));
          global.SS_UI.showToast(gu ? 'મુલાકાતી ગયા સમય નોંધાયો!' : 'Out time stamped!', 'success');
          refresh();
        }
      }
      else if (act === 'mark-move-in') {
        const m = (st.prn_movements || []).find(function (x) { return x.id === id; });
        if (m) {
          global.SS_STORE.upsertRow('prn_movements', Object.assign({}, m, { in_time: calc.currentTimeHHMM(), status: 'RETURNED' }));
          global.SS_UI.showToast(gu ? 'સ્ટાફ પરત સમય નોંધાયો!' : 'Return time stamped!', 'success');
          refresh();
        }
      }
      else if (act === 'del-notice') {
        global.SS_UI.openConfirm(gu ? 'નોટિસ દૂર કરવી છે?' : 'Delete Notice?', gu ? 'આ સત્તાવાર નોટિસ કાયમ માટે દૂર થશે.' : 'Permanently delete this notice?', function () {
          global.SS_STORE.deleteRow('prn_notices', id);
          global.SS_UI.showToast(gu ? 'નોટિસ દૂર થઈ.' : 'Notice deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'del-circ') {
        global.SS_UI.openConfirm(gu ? 'પત્ર નોંધ દૂર કરવી છે?' : 'Delete Letter?', gu ? 'આ આવક/જાવક પત્ર નોંધ કાયમ માટે દૂર થશે.' : 'Permanently delete this letter entry?', function () {
          global.SS_STORE.deleteRow('prn_circulars', id);
          global.SS_UI.showToast(gu ? 'પત્ર નોંધ દૂર થઈ.' : 'Letter deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'del-visitor') {
        global.SS_UI.openConfirm(gu ? 'મુલાકાતી નોંધ દૂર કરવી છે?' : 'Delete Visitor?', gu ? 'આ મુલાકાતી નોંધ દૂર થશે.' : 'Remove this visitor entry?', function () {
          global.SS_STORE.deleteRow('prn_visitors', id);
          global.SS_UI.showToast(gu ? 'મુલાકાતી નોંધ દૂર થઈ.' : 'Visitor deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'del-move') {
        global.SS_UI.openConfirm(gu ? 'મૂવમેન્ટ નોંધ દૂર કરવી છે?' : 'Delete Movement?', gu ? 'આ મૂવમેન્ટ નોંધ દૂર થશે.' : 'Remove this movement entry?', function () {
          global.SS_STORE.deleteRow('prn_movements', id);
          global.SS_UI.showToast(gu ? 'મૂવમેન્ટ નોંધ દૂર થઈ.' : 'Movement deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'del-meet') {
        global.SS_UI.openConfirm(gu ? 'સભા નોંધ દૂર કરવી છે?' : 'Delete Meeting?', gu ? 'આ સભા અને ઠરાવ નોંધ કાયમ માટે દૂર થશે.' : 'Permanently delete this meeting record?', function () {
          global.SS_STORE.deleteRow('prn_meetings', id);
          global.SS_UI.showToast(gu ? 'સભા નોંધ દૂર થઈ.' : 'Meeting deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'del-log') {
        global.SS_UI.openConfirm(gu ? 'લોગબુક નોંધ દૂર કરવી છે?' : 'Delete Log Entry?', gu ? 'આ લોગબુક નોંધ કાયમ માટે દૂર થશે.' : 'Permanently delete this log entry?', function () {
          global.SS_STORE.deleteRow('prn_logs', id);
          global.SS_UI.showToast(gu ? 'લોગબુક નોંધ દૂર થઈ.' : 'Log deleted.', 'info');
          refresh();
        });
      }
      else if (act === 'toggle-log') {
        const l = (st.prn_logs || []).find(function (x) { return x.id === id; });
        if (l) {
          global.SS_STORE.upsertRow('prn_logs', Object.assign({}, l, { status: l.status === 'DONE' ? 'OPEN' : 'DONE' }));
          refresh();
        }
      }
      else if (act === 'run-diag') {
        lastOpsDiag = calc.runOpsSelfDiagnostics();
        global.SS_UI.showToast(
          lastOpsDiag.allPassed ? (gu ? '✅ તમામ 8 સિસ્ટમ ટેસ્ટ પાસ!' : '✅ All 8 System Tests Passed!') : (gu ? '⚠️ ટેસ્ટમાં ખામી મળી' : '⚠️ Some tests failed'),
          lastOpsDiag.allPassed ? 'success' : 'error'
        );
        refresh();
      }
      else if (act === 'pdf-brief') {
        const snap = calc.computePrincipalSnapshot(st, calc.todayIso());
        await global.SS_OPS_PDF.exportPrincipalBriefPdf(snap, st.school, lang);
      }
      else if (act === 'pdf-notice') {
        const n = (st.prn_notices || []).find(function (x) { return x.id === id; });
        if (n) await global.SS_OPS_PDF.exportOfficialNoticePdf(n, st.school, lang);
      }
      else if (act === 'copy-notice') {
        const n = (st.prn_notices || []).find(function (x) { return x.id === id; });
        if (n && navigator.clipboard) {
          const schoolNm = pickBi(st.school.school_name_en, st.school.school_name_gu, '');
          const txt = schoolNm + '\n' + (n.notice_no ? (n.notice_no + ' | ') : '') + calc.fmtDate(n.notice_date) + '\n' + (gu ? 'વિષય: ' : 'Subject: ') + n.subject + '\n\n' + n.body_text;
          try {
            await navigator.clipboard.writeText(txt);
            global.SS_UI.showToast(gu ? '📋 નોટિસ કોપી થઈ (WhatsApp માટે તૈયાર)!' : '📋 Notice copied!', 'success');
          } catch (err) {
            global.SS_UI.showToast(gu ? 'કોપી કરવામાં મુશ્કેલી આવી.' : 'Copy failed.', 'error');
          }
        }
      }
      else if (act === 'pdf-circ') {
        await global.SS_OPS_PDF.exportCircularRegisterPdf(st.prn_circulars || [], dirFilter, st.school, lang);
      }
      else if (act === 'pdf-visitors') {
        await global.SS_OPS_PDF.exportVisitorRegisterPdf(st.prn_visitors || [], st.school, lang);
      }
      else if (act === 'pdf-moves') {
        await global.SS_OPS_PDF.exportMovementRegisterPdf(st.prn_movements || [], st.school, lang);
      }
      else if (act === 'pdf-meet') {
        const m = (st.prn_meetings || []).find(function (x) { return x.id === id; });
        if (m) await global.SS_OPS_PDF.exportMeetingMinutesPdf(m, st.school, lang);
      }
      else if (act === 'xl-all') {
        if (global.SS_EXCEL && global.SS_EXCEL.exportPrincipalWorkbook) {
          global.SS_EXCEL.exportPrincipalWorkbook(st, lang);
        }
      }
    });
  }

  global.SS_MOD_PRINCIPAL = { render: render };
})(window);
