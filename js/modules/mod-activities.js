/* ==========================================================================
   MODULE 12: ANNUAL ACTIVITIES & COMPETITIONS (v2.3 — વાર્ષિક પ્રવૃત્તિ)
   3 Focused Sub-Tabs:
     1. Annual Events & Celebrations (વાર્ષિક ઇવેન્ટ્સ & ઉજવણી)
     2. Competitions & Winners (સ્પર્ધાઓ & વિજેતાઓ — GR Linked)
     3. Student Achievement Profiles (વિદ્યાર્થી સિદ્ધિ પ્રોફાઇલ)
   Direct A4 PDFs (Activity Register, Winners List, Merit Certificates) + Excel.
   Zero prefilled demo data. Strict offline-first + Supabase sync.
   ========================================================================== */
(function (global) {
  'use strict';

  let activeTab = 'events'; // 'events' | 'awards' | 'profiles'
  let catFilter = 'ALL';
  let lvlFilter = 'ALL';
  let searchTerm = '';
  let hostEl = null;

  const EVENT_PRESETS = [
    { gu: '૧૫ ઓગસ્ટ — સ્વાતંત્ર્ય દિન ઉજવણી', en: '15 August — Independence Day', cat: 'NATIONAL' },
    { gu: '૨૬ જાન્યુઆરી — પ્રજાસત્તાક દિન', en: '26 January — Republic Day', cat: 'NATIONAL' },
    { gu: 'શિક્ષક દિન ઉજવણી (૫ સપ્ટેમ્બર)', en: 'Teachers Day Celebration', cat: 'ACADEMIC' },
    { gu: 'શાળા વિજ્ઞાન-ગણિત મેળો', en: 'Science & Math Fair', cat: 'SCIENCE' },
    { gu: 'વાર્ષિક રમતોત્સવ (ખેલ મહાકુંભ)', en: 'Annual Sports Day', cat: 'SPORTS' },
    { gu: 'વાર્ષિકોત્સવ અને ઈનામ વિતરણ', en: 'Annual Function & Prize Distribution', cat: 'CULTURAL' },
    { gu: 'વિશ્વ યોગ દિવસ (૨૧ જૂન)', en: 'International Yoga Day', cat: 'SPORTS' },
    { gu: 'વૃક્ષારોપણ અને પર્યાવરણ દિવસ', en: 'Tree Plantation & Eco Day', cat: 'SOCIAL' },
    { gu: 'માતૃભાષા ગૌરવ દિવસ', en: 'Mother Tongue Day', cat: 'CULTURAL' }
  ];

  function isGu() { return global.SS_I18N.getLang() === 'gu'; }
  function esc(v) { return global.SS_I18N.esc(v); }
  function pickBi(en, gu, fb) { return global.SS_I18N.pickBi(en, gu, fb); }
  function todayIso() { return global.SS_OPS_CALC ? global.SS_OPS_CALC.todayIso() : new Date().toISOString().slice(0, 10); }
  function fmtDate(iso) { return global.SS_OPS_CALC ? global.SS_OPS_CALC.fmtDate(iso) : (iso || '—'); }

  function refresh() {
    if (hostEl) render(hostEl);
  }

  function stuLabel(s, gu) {
    if (!s) return '—';
    const nm = gu ? (s.full_name_gu || s.full_name_en) : (s.full_name_en || s.full_name_gu);
    return nm + (s.standard ? (' (' + s.standard + (s.division ? '-' + s.division : '') + ')') : '');
  }

  async function copyText(txt, okMsg) {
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

  /* ---------- MAIN RENDER ---------- */
  function render(container) {
    hostEl = container;
    const st = global.SS_STORE.getState();
    if (!st) return;

    const gu = isGu();
    const events = st.act_events || [];
    const awards = st.act_awards || [];
    const doneEvents = events.filter(function (e) { return e.status === 'COMPLETED'; }).length;
    const topMedals = awards.filter(function (a) { return ['1ST', '2ND', '3RD'].includes(a.rank_position); }).length;
    const uniqueWinners = new Set(awards.map(function (a) { return a.student_id; }).filter(Boolean)).size;

    const tabs = [
      { id: 'events',   icon: '🎉', label: gu ? 'ઇવેન્ટ્સ & ઉજવણી' : 'Events & Celebrations', count: events.length },
      { id: 'awards',   icon: '🏆', label: gu ? 'સ્પર્ધાઓ & વિજેતાઓ' : 'Competitions & Awards', count: awards.length },
      { id: 'profiles', icon: '🌟', label: gu ? 'વિદ્યાર્થી સિદ્ધિ પ્રોફાઇલ' : 'Student Achievements', count: uniqueWinners }
    ];

    let body = '';
    if (activeTab === 'events') body = buildEventsTab(st, gu);
    else if (activeTab === 'awards') body = buildAwardsTab(st, gu);
    else body = buildProfilesTab(st, gu);

    container.innerHTML =
      '<div class="stack-lg">' +
        '<div class="hero-banner">' +
          '<div class="hero-inner">' +
            '<div class="hero-top-row">' +
              '<div style="min-width:0;flex:1;">' +
                '<h2 class="hero-banner-title"><span>🎉</span><span>' + (gu ? 'વાર્ષિક પ્રવૃત્તિ અને સ્પર્ધા સંચાલન' : 'Annual Activities & Competitions') + '</span></h2>' +
                '<p class="hero-banner-sub">' + (gu ? 'શાળાના વાર્ષિક ઉત્સવો, રમતોત્સવ, વિજ્ઞાન મેળો, સ્પર્ધા વિજેતાઓની GR આધારિત નોંધ અને પ્રશસ્તિ પત્ર PDF.' : 'Annual school events, celebrations, GR-linked competition winners, student achievement profiles & A4 merit certificates.') + '</p>' +
              '</div>' +
              '<button type="button" class="btn btn-white-hero" data-act-cmd="xl-act">📊 ' + (gu ? 'સંપૂર્ણ Excel' : 'Export Excel') + '</button>' +
            '</div>' +
            '<div class="hero-pills-row">' +
              '<button type="button" class="hero-chip" data-act-cmd="open-ev" style="cursor:pointer;">➕ ' + (gu ? 'નવી ઇવેન્ટ ઉમેરો' : 'Add Event') + '</button>' +
              '<button type="button" class="hero-chip" data-act-cmd="open-aw" style="cursor:pointer;background:rgba(20,145,135,0.42);">🏆 ' + (gu ? 'વિજેતા નોંધો' : 'Record Winner') + '</button>' +
              '<button type="button" class="hero-chip" data-act-cmd="pdf-events" style="cursor:pointer;">📄 ' + (gu ? 'પ્રવૃત્તિ રજીસ્ટર PDF' : 'Activity Register PDF') + '</button>' +
              '<button type="button" class="hero-chip" data-act-cmd="pdf-awards" style="cursor:pointer;">📄 ' + (gu ? 'વિજેતા યાદી PDF' : 'Winners List PDF') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="grid-kpi">' +
          '<button type="button" class="kpi-card accent-navy" data-act-cmd="tab" data-val="events"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'કુલ વાર્ષિક ઇવેન્ટ્સ' : 'Total Events') + '</span><span class="kpi-emoji-badge kpi-bg-navy">🎉</span></div><div class="kpi-value fin-num">' + events.length + '</div><div class="kpi-sub">' + (gu ? ('પૂર્ણ: ' + doneEvents + ' • આયોજિત: ' + (events.length - doneEvents)) : ('Completed: ' + doneEvents)) + '</div></button>' +
          '<button type="button" class="kpi-card accent-amber" data-act-cmd="tab" data-val="awards"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'કુલ સ્પર્ધા વિજેતા' : 'Total Awards') + '</span><span class="kpi-emoji-badge kpi-bg-amber">🏆</span></div><div class="kpi-value fin-num">' + awards.length + '</div><div class="kpi-sub">' + (gu ? ('ટોપ-3 મેડલ: ' + topMedals) : ('Top-3 Medals: ' + topMedals)) + '</div></button>' +
          '<button type="button" class="kpi-card accent-teal" data-act-cmd="tab" data-val="profiles"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'સિદ્ધિ પ્રાપ્ત વિદ્યાર્થી' : 'Achieving Students') + '</span><span class="kpi-emoji-badge kpi-bg-teal">🌟</span></div><div class="kpi-value fin-num">' + uniqueWinners + '</div><div class="kpi-sub">' + (gu ? 'GR સાથે જોડાયેલ' : 'Linked with GR') + '</div></button>' +
          '<button type="button" class="kpi-card accent-blue" data-act-cmd="open-aw"><div class="kpi-top"><span class="kpi-label">' + (gu ? 'જિલ્લા / રાજ્ય કક્ષા' : 'District / State') + '</span><span class="kpi-emoji-badge kpi-bg-blue">🏅</span></div><div class="kpi-value fin-num">' + awards.filter(function (a) { return a.level === 'DISTRICT' || a.level === 'STATE'; }).length + '</div><div class="kpi-sub">' + (gu ? 'ઉચ્ચ કક્ષાની સિદ્ધિઓ' : 'Higher-level honours') + '</div></button>' +
        '</div>' +

        '<div class="subtab-bar">' +
          tabs.map(function (tb) {
            return '<button type="button" class="subtab-btn' + (activeTab === tb.id ? ' active' : '') + '" data-act-cmd="tab" data-val="' + tb.id + '">' +
              '<span>' + tb.icon + '</span><span>' + esc(tb.label) + '</span>' +
              '<span class="subtab-count">' + tb.count + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +

        body +
      '</div>';

    bindEvents(container);
  }

  /* ---------- TAB 1: ANNUAL EVENTS & CELEBRATIONS ---------- */
  function buildEventsTab(st, gu) {
    const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
    const catMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.CAT_GU : global.SS_P11_PDF.CAT_EN) : {};
    const lvlMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.LVL_GU : global.SS_P11_PDF.LVL_EN) : {};
    const q = searchTerm.trim().toLowerCase();

    const list = (st.act_events || []).filter(function (ev) {
      if (catFilter !== 'ALL' && ev.category !== catFilter) return false;
      if (lvlFilter !== 'ALL' && ev.level !== lvlFilter) return false;
      if (q && !(String(ev.title_gu || '') + ' ' + String(ev.title_en || '') + ' ' + String(ev.report_text || '')).toLowerCase().includes(q)) return false;
      return true;
    }).sort(function (a, b) {
      return String(b.event_date || '').localeCompare(String(a.event_date || ''));
    });

    const cards = list.length ? list.map(function (ev) {
      const coord = ev.coordinator_staff_id ? staffMap[ev.coordinator_staff_id] : null;
      const totP = (Number(ev.boys_count) || 0) + (Number(ev.girls_count) || 0);
      const isDone = ev.status === 'COMPLETED';
      const awCnt = (st.act_awards || []).filter(function (a) { return a.event_id === ev.id; }).length;
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:230px;">' +
            '<div class="btn-row">' +
              '<span class="badge badge-navy">📅 ' + esc(fmtDate(ev.event_date)) + '</span>' +
              '<span class="badge badge-teal">' + esc(catMap[ev.category] || ev.category) + '</span>' +
              '<span class="badge badge-muted">' + esc(lvlMap[ev.level] || ev.level) + '</span>' +
              '<button type="button" class="badge ' + (isDone ? 'badge-success' : 'badge-warn') + '" style="cursor:pointer;border:none;" data-act-cmd="toggle-ev-st" data-id="' + esc(ev.id) + '">' + (isDone ? (gu ? '✅ પૂર્ણ' : '✅ Completed') : (gu ? '🗓️ આયોજિત' : '🗓️ Planned')) + '</button>' +
            '</div>' +
            '<div style="font-size:15px;font-weight:700;color:var(--navy-800);margin-top:6px;">' + esc(pickBi(ev.title_en, ev.title_gu)) + '</div>' +
            '<div class="field-hint" style="margin-top:3px;">' +
              '👥 ' + (gu ? ('કુલ સહભાગી: ' + totP + ' (કુમાર ' + (ev.boys_count || 0) + ' • કન્યા ' + (ev.girls_count || 0) + ')') : ('Participants: ' + totP + ' (B:' + (ev.boys_count || 0) + ' • G:' + (ev.girls_count || 0) + ')')) +
              (coord ? (' • 👨‍🏫 ' + esc(pickBi(coord.name_en, coord.name_gu))) : '') +
              (ev.venue ? (' • 📍 ' + esc(ev.venue)) : '') +
              (awCnt ? (' • 🏆 ' + awCnt + (gu ? ' વિજેતા' : ' winners')) : '') +
            '</div>' +
            (ev.report_text ? ('<div style="font-size:12.5px;color:var(--slate-700);margin-top:5px;white-space:pre-wrap;">' + esc(ev.report_text) + '</div>') : '') +
          '</div>' +
          '<div class="btn-row">' +
            '<button type="button" class="btn btn-teal btn-sm" data-act-cmd="wa-ev" data-id="' + esc(ev.id) + '">📋 WhatsApp</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-act-cmd="open-aw-for-ev" data-id="' + esc(ev.id) + '">🏆 ' + (gu ? '+ વિજેતા' : '+ Winner') + '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-act-cmd="edit-ev" data-id="' + esc(ev.id) + '">✏️</button>' +
            '<button type="button" class="btn btn-danger-soft btn-sm" data-act-cmd="del-ev" data-id="' + esc(ev.id) + '">🗑️</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">🎉</div><strong>' + (gu ? 'હજુ કોઈ વાર્ષિક પ્રવૃત્તિ નોંધાયેલ નથી' : 'No annual events logged yet') + '</strong><span class="field-hint">' + (gu ? 'ઉપરના "+ નવી ઇવેન્ટ ઉમેરો" બટનથી શાળાના ઉત્સવો, વિજ્ઞાન મેળો અને રમતોત્સવની નોંધ રાખો.' : 'Click "+ Add Event" to record school celebrations, sports days, science fairs & reports.') + '</span></div>';

    return '<div class="card">' +
      '<div class="card-head">' +
        '<div><h3 class="card-title"><span>🎉</span><span>' + (gu ? 'વાર્ષિક ઇવેન્ટ્સ અને ઉજવણી રજીસ્ટર' : 'Annual Events & Celebrations Register') + '</span></h3></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-act-cmd="pdf-events">📄 ' + (gu ? 'રજીસ્ટર PDF' : 'Register PDF') + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act-cmd="open-ev">➕ ' + (gu ? 'નવી ઇવેન્ટ' : 'Add Event') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-pad stack-md">' +
        '<div class="btn-row">' +
          '<input type="text" id="act-search" class="input-control" style="max-width:240px;height:36px;font-size:12.5px;" value="' + esc(searchTerm) + '" placeholder="' + (gu ? '🔍 ઇવેન્ટ શોધો...' : '🔍 Search events...') + '" />' +
          '<select id="act-cat-flt" class="select-control" style="width:auto;height:36px;font-size:12.5px;">' +
            '<option value="ALL">' + (gu ? 'બધા પ્રકાર' : 'All Categories') + '</option>' +
            Object.keys(catMap).map(function (k) { return '<option value="' + k + '"' + (catFilter === k ? ' selected' : '') + '>' + esc(catMap[k]) + '</option>'; }).join('') +
          '</select>' +
          '<select id="act-lvl-flt" class="select-control" style="width:auto;height:36px;font-size:12.5px;">' +
            '<option value="ALL">' + (gu ? 'બધી કક્ષા' : 'All Levels') + '</option>' +
            Object.keys(lvlMap).map(function (k) { return '<option value="' + k + '"' + (lvlFilter === k ? ' selected' : '') + '>' + esc(lvlMap[k]) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        '<div class="stack-sm">' + cards + '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------- TAB 2: COMPETITIONS & WINNERS ---------- */
  function buildAwardsTab(st, gu) {
    const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
    const lvlMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.LVL_GU : global.SS_P11_PDF.LVL_EN) : {};
    const rankMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.RANK_GU : global.SS_P11_PDF.RANK_EN) : {};
    const q = searchTerm.trim().toLowerCase();

    const list = (st.act_awards || []).filter(function (aw) {
      if (lvlFilter !== 'ALL' && aw.level !== lvlFilter) return false;
      const stNm = aw.student_id && stuMap[aw.student_id] ? stuLabel(stuMap[aw.student_id], gu) : (aw.student_label || '');
      if (q && !(String(aw.competition_name || '') + ' ' + stNm).toLowerCase().includes(q)) return false;
      return true;
    }).sort(function (a, b) {
      return String(b.award_date || '').localeCompare(String(a.award_date || ''));
    });

    const rows = list.map(function (aw) {
      const s = aw.student_id ? stuMap[aw.student_id] : null;
      const g = aw.guide_staff_id ? staffMap[aw.guide_staff_id] : null;
      const medal = aw.rank_position === '1ST' ? '🥇 ' : aw.rank_position === '2ND' ? '🥈 ' : aw.rank_position === '3RD' ? '🥉 ' : '🎖️ ';
      const rCls = aw.rank_position === '1ST' ? 'badge-success' : (aw.rank_position === '2ND' || aw.rank_position === '3RD' ? 'badge-teal' : 'badge-navy');
      return '<tr>' +
        '<td><strong>' + esc(fmtDate(aw.award_date)) + '</strong></td>' +
        '<td><strong>' + esc(s ? stuLabel(s, gu) : (aw.student_label || '—')) + '</strong>' + (aw.cert_no ? ('<div class="field-hint">Cert: ' + esc(aw.cert_no) + '</div>') : '') + '</td>' +
        '<td><strong>' + esc(aw.competition_name || '—') + '</strong><div class="field-hint">' + esc(lvlMap[aw.level] || aw.level) + '</div></td>' +
        '<td><span class="badge ' + rCls + '">' + medal + esc(rankMap[aw.rank_position] || aw.rank_position) + '</span></td>' +
        '<td>' + esc(g ? pickBi(g.name_en, g.name_gu) : '—') + '</td>' +
        '<td><div class="btn-row">' +
          '<button type="button" class="btn btn-teal btn-sm" data-act-cmd="pdf-cert" data-id="' + esc(aw.id) + '">🏆 ' + (gu ? 'પ્રશસ્તિ પત્ર' : 'Certificate') + '</button>' +
          '<button type="button" class="btn btn-outline btn-sm" data-act-cmd="edit-aw" data-id="' + esc(aw.id) + '">✏️</button>' +
          '<button type="button" class="btn btn-danger-soft btn-sm" data-act-cmd="del-aw" data-id="' + esc(aw.id) + '">🗑️</button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    return '<div class="card">' +
      '<div class="card-head">' +
        '<div><h3 class="card-title"><span>🏆</span><span>' + (gu ? 'સ્પર્ધા વિજેતા અને ઈનામ રજીસ્ટર' : 'Competition Winners & Awards Register') + '</span></h3></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-soft btn-sm" data-act-cmd="pdf-awards">📄 ' + (gu ? 'વિજેતા યાદી PDF' : 'Winners PDF') + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-act-cmd="open-aw">➕ ' + (gu ? 'વિજેતા નોંધો' : 'Add Winner') + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="card-pad stack-md">' +
        '<div class="btn-row">' +
          '<input type="text" id="act-search" class="input-control" style="max-width:250px;height:36px;font-size:12.5px;" value="' + esc(searchTerm) + '" placeholder="' + (gu ? '🔍 વિદ્યાર્થી કે સ્પર્ધા શોધો...' : '🔍 Search student / competition...') + '" />' +
          '<select id="act-lvl-flt" class="select-control" style="width:auto;height:36px;font-size:12.5px;">' +
            '<option value="ALL">' + (gu ? 'બધી કક્ષા' : 'All Levels') + '</option>' +
            Object.keys(lvlMap).map(function (k) { return '<option value="' + k + '"' + (lvlFilter === k ? ' selected' : '') + '>' + esc(lvlMap[k]) + '</option>'; }).join('') +
          '</select>' +
        '</div>' +
        (rows
          ? ('<div class="table-wrap"><table class="data-table"><thead><tr><th>' + (gu ? 'તારીખ' : 'Date') + '</th><th>' + (gu ? 'વિદ્યાર્થી (GR)' : 'Student (GR)') + '</th><th>' + (gu ? 'સ્પર્ધા / કક્ષા' : 'Competition / Level') + '</th><th>' + (gu ? 'ક્રમ / સિદ્ધિ' : 'Rank') + '</th><th>' + (gu ? 'માર્ગદર્શક' : 'Guide') + '</th><th>' + (gu ? 'ક્રિયા' : 'Action') + '</th></tr></thead><tbody>' + rows + '</tbody></table></div>')
          : '<div class="empty-inline-box"><div style="font-size:28px;">🏆</div><strong>' + (gu ? 'હજુ કોઈ સ્પર્ધા વિજેતા નોંધાયેલ નથી' : 'No competition winners recorded yet') + '</strong></div>') +
      '</div>' +
    '</div>';
  }

  /* ---------- TAB 3: STUDENT ACHIEVEMENT PROFILES ---------- */
  function buildProfilesTab(st, gu) {
    const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
    const rankMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.RANK_GU : global.SS_P11_PDF.RANK_EN) : {};
    const byStu = {};
    (st.act_awards || []).forEach(function (aw) {
      if (!aw.student_id || !stuMap[aw.student_id]) return;
      if (!byStu[aw.student_id]) byStu[aw.student_id] = [];
      byStu[aw.student_id].push(aw);
    });
    const stuIds = Object.keys(byStu).sort(function (a, b) { return byStu[b].length - byStu[a].length; });

    const cards = stuIds.length ? stuIds.map(function (sid) {
      const s = stuMap[sid];
      const list = byStu[sid];
      const gold = list.filter(function (x) { return x.rank_position === '1ST'; }).length;
      const silver = list.filter(function (x) { return x.rank_position === '2ND'; }).length;
      const bronze = list.filter(function (x) { return x.rank_position === '3RD'; }).length;
      return '<div class="ops-alert-card">' +
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
          '<div style="flex:1;min-width:220px;">' +
            '<div style="font-size:14.5px;font-weight:700;color:var(--navy-800);">🌟 ' + esc(stuLabel(s, gu)) + ' <span class="badge badge-muted">GR: ' + esc(s.gr_no || '—') + '</span></div>' +
            '<div class="btn-row" style="margin-top:6px;">' +
              (gold ? '<span class="badge badge-success">🥇 ×' + gold + '</span>' : '') +
              (silver ? '<span class="badge badge-teal">🥈 ×' + silver + '</span>' : '') +
              (bronze ? '<span class="badge badge-warn">🥉 ×' + bronze + '</span>' : '') +
              '<span class="badge badge-navy">' + (gu ? ('કુલ સિદ્ધિ: ' + list.length) : ('Total: ' + list.length)) + '</span>' +
            '</div>' +
            '<div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;">' +
              list.map(function (aw) {
                return '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.2px;padding:4px 8px;background:var(--slate-50);border-radius:8px;">' +
                  '<span><strong>' + esc(aw.competition_name) + '</strong> (' + esc(fmtDate(aw.award_date)) + ') — ' + esc(rankMap[aw.rank_position] || aw.rank_position) + '</span>' +
                  '<button type="button" class="btn btn-soft btn-sm" data-act-cmd="pdf-cert" data-id="' + esc(aw.id) + '">📄 PDF</button>' +
                '</div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') : '<div class="empty-inline-box"><div style="font-size:28px;">🌟</div><strong>' + (gu ? 'વિજેતા નોંધ ઉમેર્યા બાદ વિદ્યાર્થીની સિદ્ધિ પ્રોફાઇલ અહીં દેખાશે' : 'Student achievement profiles appear here once awards are logged') + '</strong></div>';

    return '<div class="card">' +
      '<div class="card-head"><div><h3 class="card-title"><span>🌟</span><span>' + (gu ? 'વિદ્યાર્થીવાર સિદ્ધિ અને મેડલ પ્રોફાઇલ' : 'Student Achievement & Medal Profiles') + '</span></h3></div></div>' +
      '<div class="card-pad"><div class="stack-sm">' + cards + '</div></div>' +
    '</div>';
  }

  /* ---------- MODALS ---------- */
  function openEventModal(editId) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const ex = editId ? (st.act_events || []).find(function (e) { return e.id === editId; }) : null;
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const catMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.CAT_GU : global.SS_P11_PDF.CAT_EN) : {};
    const lvlMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.LVL_GU : global.SS_P11_PDF.LVL_EN) : {};

    const staffOpts = '<option value="">' + (gu ? '— સંયોજક શિક્ષક —' : '— Coordinator —') + '</option>' +
      staff.map(function (t) { return '<option value="' + esc(t.id) + '"' + (ex && ex.coordinator_staff_id === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('');
    const presetChips = EVENT_PRESETS.map(function (p, i) {
      return '<button type="button" class="chip-preset fae-preset" data-pi="' + i + '">' + esc(gu ? p.gu : p.en) + '</button>';
    }).join('');

    const body = '<form class="stack-md">' +
      (!ex ? ('<div class="sub-box stack-sm"><div class="sub-box-title">' + (gu ? '⚡ ઝડપી ઉજવણી પસંદ કરો:' : '⚡ Quick Event Presets:') + '</div><div class="btn-row">' + presetChips + '</div></div>') : '') +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ઇવેન્ટનું નામ (ગુજરાતી)*' : 'Event Title (GU)*') + '</label><input type="text" id="fae-gu" class="input-control" value="' + esc(ex ? ex.title_gu : '') + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ઇવેન્ટનું નામ (English)' : 'Event Title (EN)') + '</label><input type="text" id="fae-en" class="input-control" value="' + esc(ex ? ex.title_en : '') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="fae-dt" class="input-control" value="' + esc(ex ? ex.event_date : todayIso()) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Category') + '</label><select id="fae-cat" class="select-control">' + Object.keys(catMap).map(function (k) { return '<option value="' + k + '"' + (ex && ex.category === k ? ' selected' : '') + '>' + esc(catMap[k]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કક્ષા' : 'Level') + '</label><select id="fae-lvl" class="select-control">' + Object.keys(lvlMap).map(function (k) { return '<option value="' + k + '"' + (ex && ex.level === k ? ' selected' : '') + '>' + esc(lvlMap[k]) + '</option>'; }).join('') + '</select></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ભાગ લેનાર કુમાર' : 'Boys Count') + '</label><input type="number" min="0" id="fae-boys" class="input-control" value="' + (ex ? (ex.boys_count || 0) : 0) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ભાગ લેનાર કન્યા' : 'Girls Count') + '</label><input type="number" min="0" id="fae-girls" class="input-control" value="' + (ex ? (ex.girls_count || 0) : 0) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થિતિ' : 'Status') + '</label><select id="fae-st" class="select-control"><option value="COMPLETED"' + (!ex || ex.status === 'COMPLETED' ? ' selected' : '') + '>' + (gu ? 'પૂર્ણ' : 'Completed') + '</option><option value="PLANNED"' + (ex && ex.status === 'PLANNED' ? ' selected' : '') + '>' + (gu ? 'આયોજિત' : 'Planned') + '</option></select></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સંયોજક શિક્ષક' : 'Coordinator') + '</label><select id="fae-coord" class="select-control">' + staffOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સ્થળ' : 'Venue') + '</label><input type="text" id="fae-ven" class="input-control" value="' + esc(ex ? ex.venue : (gu ? 'શાળા પ્રાંગણ' : 'School Campus')) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'મુખ્ય મહેમાન' : 'Chief Guest') + '</label><input type="text" id="fae-guest" class="input-control" value="' + esc(ex ? ex.chief_guest : '') + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'સંક્ષિપ્ત અહેવાલ / નોંધ' : 'Event Report / Notes') + '</label><textarea id="fae-rep" class="textarea-control" rows="3">' + esc(ex ? ex.report_text : '') + '</textarea></div>' +
    '</form>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="fae-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'ઇવેન્ટ સેવ કરો' : 'Save Event') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ ઇવેન્ટ સુધારો' : '✏️ Edit Event') : (gu ? '🎉 નવી વાર્ષિક પ્રવૃત્તિ / ઇવેન્ટ' : '🎉 Add Annual Event'), body, foot);

    document.querySelectorAll('.fae-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const p = EVENT_PRESETS[parseInt(btn.getAttribute('data-pi'), 10)];
        if (!p) return;
        document.getElementById('fae-gu').value = p.gu;
        document.getElementById('fae-en').value = p.en;
        document.getElementById('fae-cat').value = p.cat;
      });
    });

    document.getElementById('fae-save').addEventListener('click', function () {
      const tGu = (document.getElementById('fae-gu').value || '').trim();
      const tEn = (document.getElementById('fae-en').value || '').trim();
      if (!tGu && !tEn) { global.SS_UI.showToast(gu ? 'ઇવેન્ટનું નામ દાખલ કરો.' : 'Enter event title.', 'error'); return; }
      global.SS_STORE.upsertRow('act_events', {
        id: ex ? ex.id : undefined,
        academic_year: (st.school && st.school.academic_year) || '2026-27',
        event_date: document.getElementById('fae-dt').value || todayIso(),
        title_gu: tGu || tEn,
        title_en: tEn || tGu,
        category: document.getElementById('fae-cat').value,
        level: document.getElementById('fae-lvl').value,
        coordinator_staff_id: document.getElementById('fae-coord').value || null,
        boys_count: Math.max(0, parseInt(document.getElementById('fae-boys').value, 10) || 0),
        girls_count: Math.max(0, parseInt(document.getElementById('fae-girls').value, 10) || 0),
        participant_student_ids: ex && Array.isArray(ex.participant_student_ids) ? ex.participant_student_ids : [],
        venue: (document.getElementById('fae-ven').value || '').trim(),
        chief_guest: (document.getElementById('fae-guest').value || '').trim(),
        report_text: (document.getElementById('fae-rep').value || '').trim(),
        status: document.getElementById('fae-st').value
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'વાર્ષિક પ્રવૃત્તિ સેવ થઈ!' : 'Event saved!', 'success');
      activeTab = 'events';
      refresh();
    });
  }

  function openAwardModal(editId, preEventId) {
    const st = global.SS_STORE.getState();
    const gu = isGu();
    const ex = editId ? (st.act_awards || []).find(function (a) { return a.id === editId; }) : null;
    const preEv = preEventId ? (st.act_events || []).find(function (e) { return e.id === preEventId; }) : null;
    const activeStudents = (st.students || []).filter(function (s) { return s.status === 'active'; })
      .sort(function (a, b) { return (parseInt(a.gr_no, 10) || 0) - (parseInt(b.gr_no, 10) || 0); });
    const staff = (st.staff || []).filter(function (t) { return t.is_active !== false; });
    const events = st.act_events || [];
    const catMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.CAT_GU : global.SS_P11_PDF.CAT_EN) : {};
    const lvlMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.LVL_GU : global.SS_P11_PDF.LVL_EN) : {};
    const rankMap = global.SS_P11_PDF ? (gu ? global.SS_P11_PDF.RANK_GU : global.SS_P11_PDF.RANK_EN) : {};

    const stuOpts = '<option value="">' + (gu ? '— GR વિદ્યાર્થી પસંદ કરો —' : '— Select GR Student —') + '</option>' +
      activeStudents.map(function (s) {
        return '<option value="' + esc(s.id) + '"' + (ex && ex.student_id === s.id ? ' selected' : '') + '>' + esc(stuLabel(s, gu) + ' [GR ' + (s.gr_no || '—') + ']') + '</option>';
      }).join('');
    const staffOpts = '<option value="">' + (gu ? '— માર્ગદર્શક શિક્ષક —' : '— Guide Teacher —') + '</option>' +
      staff.map(function (t) { return '<option value="' + esc(t.id) + '"' + (ex && ex.guide_staff_id === t.id ? ' selected' : '') + '>' + esc(pickBi(t.name_en, t.name_gu)) + '</option>'; }).join('');
    const evOpts = '<option value="">' + (gu ? '— ઇવેન્ટ સાથે જોડો (વૈકલ્પિક) —' : '— Link Event (Optional) —') + '</option>' +
      events.map(function (e) {
        const sel = (ex && ex.event_id === e.id) || (preEv && preEv.id === e.id);
        return '<option value="' + esc(e.id) + '"' + (sel ? ' selected' : '') + '>' + esc(pickBi(e.title_en, e.title_gu) + ' (' + fmtDate(e.event_date) + ')') + '</option>';
      }).join('');
    const ay = (st.school && st.school.academic_year) || '2026-27';
    const nextCert = 'CERT/' + ay + '/' + String((st.act_awards || []).length + 1).padStart(3, '0');

    const body = '<form class="stack-md">' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'વિજેતા વિદ્યાર્થી (GR)*' : 'Winning Student (GR)*') + '</label><select id="faw-stu" class="select-control">' + stuOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'અથવા ટીમ / અન્ય નામ' : 'Or Team / Fallback Name') + '</label><input type="text" id="faw-lbl" class="input-control" value="' + esc(ex ? ex.student_label : '') + '" placeholder="' + (gu ? 'GR માં ન હોય તો લખો' : 'If team / non-GR') + '" /></div>' +
      '</div>' +
      '<div class="form-grid-2">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'સ્પર્ધાનું નામ*' : 'Competition Name*') + '</label><input type="text" id="faw-comp" class="input-control" value="' + esc(ex ? ex.competition_name : (preEv ? pickBi(preEv.title_en, preEv.title_gu) : '')) + '" placeholder="દા.ત. વક્તૃત્વ સ્પર્ધા / દોડ / ચિત્રકળા" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'જોડાયેલ ઇવેન્ટ (વૈકલ્પિક)' : 'Linked Event') + '</label><select id="faw-ev" class="select-control">' + evOpts + '</select></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'તારીખ*' : 'Date*') + '</label><input type="date" id="faw-dt" class="input-control" value="' + esc(ex ? ex.award_date : (preEv ? preEv.event_date : todayIso())) + '" /></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'ક્રમ / સિદ્ધિ*' : 'Rank / Position*') + '</label><select id="faw-rank" class="select-control">' + Object.keys(rankMap).map(function (k) { return '<option value="' + k + '"' + (ex && ex.rank_position === k ? ' selected' : '') + '>' + esc(rankMap[k]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'કક્ષા' : 'Level') + '</label><select id="faw-lvl" class="select-control">' + Object.keys(lvlMap).map(function (k) { return '<option value="' + k + '"' + ((ex ? ex.level : (preEv ? preEv.level : 'SCHOOL')) === k ? ' selected' : '') + '>' + esc(lvlMap[k]) + '</option>'; }).join('') + '</select></div>' +
      '</div>' +
      '<div class="form-grid-3">' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રકાર' : 'Category') + '</label><select id="faw-cat" class="select-control">' + Object.keys(catMap).map(function (k) { return '<option value="' + k + '"' + ((ex ? ex.category : (preEv ? preEv.category : 'CULTURAL')) === k ? ' selected' : '') + '>' + esc(catMap[k]) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'માર્ગદર્શક શિક્ષક' : 'Guide Teacher') + '</label><select id="faw-guide" class="select-control">' + staffOpts + '</select></div>' +
        '<div class="field-group"><label class="field-label">' + (gu ? 'પ્રમાણપત્ર નં.' : 'Cert No.') + '</label><input type="text" id="faw-cert" class="input-control" value="' + esc(ex ? ex.cert_no : nextCert) + '" /></div>' +
      '</div>' +
      '<div class="field-group"><label class="field-label">' + (gu ? 'નોંધ' : 'Remarks') + '</label><input type="text" id="faw-rem" class="input-control" value="' + esc(ex ? ex.remarks : '') + '" /></div>' +
    '</form>';

    const foot = '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (gu ? 'રદ કરો' : 'Cancel') + '</button>' +
      '<button type="button" id="faw-save" class="btn btn-teal btn-sm">💾 ' + (gu ? 'વિજેતા સેવ કરો' : 'Save Award') + '</button>';
    global.SS_UI.openModal(ex ? (gu ? '✏️ વિજેતા નોંધ સુધારો' : '✏️ Edit Award') : (gu ? '🏆 નવા સ્પર્ધા વિજેતા નોંધો' : '🏆 Record Competition Winner'), body, foot);

    document.getElementById('faw-save').addEventListener('click', function () {
      const stuId = document.getElementById('faw-stu').value || null;
      const lbl = (document.getElementById('faw-lbl').value || '').trim();
      const comp = (document.getElementById('faw-comp').value || '').trim();
      if (!stuId && !lbl) { global.SS_UI.showToast(gu ? 'GR વિદ્યાર્થી પસંદ કરો અથવા નામ લખો.' : 'Select a student or enter name.', 'error'); return; }
      if (!comp) { global.SS_UI.showToast(gu ? 'સ્પર્ધાનું નામ દાખલ કરો.' : 'Enter competition name.', 'error'); return; }
      global.SS_STORE.upsertRow('act_awards', {
        id: ex ? ex.id : undefined,
        academic_year: ay,
        event_id: document.getElementById('faw-ev').value || null,
        award_date: document.getElementById('faw-dt').value || todayIso(),
        competition_name: comp,
        category: document.getElementById('faw-cat').value,
        level: document.getElementById('faw-lvl').value,
        student_id: stuId,
        student_label: lbl,
        rank_position: document.getElementById('faw-rank').value,
        guide_staff_id: document.getElementById('faw-guide').value || null,
        cert_no: (document.getElementById('faw-cert').value || '').trim(),
        remarks: (document.getElementById('faw-rem').value || '').trim()
      });
      global.SS_UI.closeModal();
      global.SS_UI.showToast(gu ? 'વિજેતા નોંધ સેવ થઈ!' : 'Award saved!', 'success');
      activeTab = 'awards';
      refresh();
    });
  }

  /* ---------- DELEGATED EVENTS ---------- */
  function bindEvents(container) {
    const srch = document.getElementById('act-search');
    if (srch) srch.addEventListener('input', function () { searchTerm = srch.value; refresh(); });
    const cFlt = document.getElementById('act-cat-flt');
    if (cFlt) cFlt.addEventListener('change', function () { catFilter = cFlt.value; refresh(); });
    const lFlt = document.getElementById('act-lvl-flt');
    if (lFlt) lFlt.addEventListener('change', function () { lvlFilter = lFlt.value; refresh(); });

    if (container.dataset.actBound === '1') return;
    container.dataset.actBound = '1';

    container.addEventListener('click', async function (e) {
      const btn = e.target.closest('[data-act-cmd]');
      if (!btn) return;
      const cmd = btn.getAttribute('data-act-cmd');
      const val = btn.getAttribute('data-val') || '';
      const id = btn.getAttribute('data-id') || '';
      const st = global.SS_STORE.getState();
      const lang = global.SS_I18N.getLang();
      const gu = lang === 'gu';

      if (cmd === 'tab') { activeTab = val; refresh(); }
      else if (cmd === 'open-ev') { openEventModal(null); }
      else if (cmd === 'edit-ev') { openEventModal(id); }
      else if (cmd === 'toggle-ev-st') {
        const ev = (st.act_events || []).find(function (x) { return x.id === id; });
        if (ev) {
          global.SS_STORE.upsertRow('act_events', Object.assign({}, ev, { status: ev.status === 'COMPLETED' ? 'PLANNED' : 'COMPLETED' }));
          refresh();
        }
      }
      else if (cmd === 'del-ev') {
        global.SS_UI.openConfirm(gu ? 'ઇવેન્ટ દૂર કરવી છે?' : 'Delete Event?', gu ? 'આ વાર્ષિક પ્રવૃત્તિ નોંધ દૂર થશે.' : 'Remove this event record?', function () {
          global.SS_STORE.deleteRow('act_events', id);
          refresh();
        });
      }
      else if (cmd === 'wa-ev') {
        const ev = (st.act_events || []).find(function (x) { return x.id === id; });
        if (ev) {
          const sNm = pickBi(st.school.school_name_en, st.school.school_name_gu, '');
          const tot = (Number(ev.boys_count) || 0) + (Number(ev.girls_count) || 0);
          const msg = '*' + sNm + '*\n🎉 *' + pickBi(ev.title_en, ev.title_gu) + '*\n📅 ' + fmtDate(ev.event_date) + (ev.venue ? (' | 📍 ' + ev.venue) : '') + '\n👥 ' + (gu ? ('સહભાગી: ' + tot + ' (કુમાર ' + (ev.boys_count || 0) + ', કન્યા ' + (ev.girls_count || 0) + ')') : ('Participants: ' + tot)) + (ev.report_text ? ('\n\n' + ev.report_text) : '');
          await copyText(msg, gu ? '📋 ઇવેન્ટ અહેવાલ WhatsApp માટે કોપી થયો!' : '📋 Event report copied!');
        }
      }
      else if (cmd === 'open-aw') { openAwardModal(null, null); }
      else if (cmd === 'open-aw-for-ev') { openAwardModal(null, id); }
      else if (cmd === 'edit-aw') { openAwardModal(id, null); }
      else if (cmd === 'del-aw') {
        global.SS_UI.openConfirm(gu ? 'વિજેતા નોંધ દૂર કરવી છે?' : 'Delete Award?', gu ? 'આ વિજેતા નોંધ દૂર થશે.' : 'Remove this award record?', function () {
          global.SS_STORE.deleteRow('act_awards', id);
          refresh();
        });
      }
      else if (cmd === 'pdf-events') {
        const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
        await global.SS_P11_PDF.exportActivitiesRegisterPdf(st.act_events || [], staffMap, st.school, lang);
      }
      else if (cmd === 'pdf-awards') {
        const stuMap = {}; (st.students || []).forEach(function (s) { stuMap[s.id] = s; });
        const staffMap = {}; (st.staff || []).forEach(function (t) { staffMap[t.id] = t; });
        await global.SS_P11_PDF.exportAwardsRegisterPdf(st.act_awards || [], stuMap, staffMap, st.school, lang);
      }
      else if (cmd === 'pdf-cert') {
        const aw = (st.act_awards || []).find(function (x) { return x.id === id; });
        if (aw) {
          const stu = aw.student_id ? (st.students || []).find(function (s) { return s.id === aw.student_id; }) : null;
          const guide = aw.guide_staff_id ? (st.staff || []).find(function (t) { return t.id === aw.guide_staff_id; }) : null;
          await global.SS_P11_PDF.exportAwardCertificatePdf(aw, stu, guide, st.school, lang);
        }
      }
      else if (cmd === 'xl-act') {
        if (global.SS_EXCEL && global.SS_EXCEL.exportActivitiesWorkbook) {
          global.SS_EXCEL.exportActivitiesWorkbook(st, lang);
        }
      }
    });
  }

  global.SS_MOD_ACTIVITIES = { render: render };
})(window);
