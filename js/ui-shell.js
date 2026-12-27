/* ==========================================================================
   UI SHELL CONTROLLER — SHALA PRAVAS GRADE SHELL, ROUTING, SYNC & FOOTER GUARD
   ========================================================================== */
(function (global) {
  'use strict';

  const CFG = global.SS_CONFIG;
  let currentRoute = 'home';
  let authMode = 'login';
  let confirmCallback = null;
  let creditObserver = null;
  let isRestoringCredit = false;

  const ROUTE_META = {
    home:       { icon: '📊', key: 'navHome' },
    attendance: { icon: '✅', key: 'navAttendance' },
    class_mgmt: { icon: '🏫', key: 'navClassMgmt' },
    staff:      { icon: '👨‍🏫', key: 'navStaff' },
    gr:      { icon: '🗂️',  key: 'navGr' },
    exam:    { icon: '📝',  key: 'navExam' },
    result:  { icon: '🏆',  key: 'navResult' },
    finance:    { icon: '💰',  key: 'navFinance' },
    committees: { icon: '🤝',  key: 'navCommittees' },
    activities: { icon: '🎉',  key: 'navActivities' },
    wish:       { icon: '✨',  key: 'navWish' },
    tour:       { icon: '🚌',  key: 'navTour' },
    omr:        { icon: '📷',  key: 'navOmr' },
    principal:  { icon: '🎖️',  key: 'navPrincipal' },
    reports:    { icon: '📄',  key: 'navReports' },
    setting: { icon: '⚙️',  key: 'navSetting' }
  };

  const DEFAULT_MENU_ORDER = [
    'home', 'attendance', 'class_mgmt', 'staff', 'gr', 'exam', 'result',
    'finance', 'committees', 'activities', 'wish', 'tour', 'omr',
    'principal', 'reports', 'setting'
  ];

  const EXTRA_I18N = {
    gu: {
      navTour: 'શાળા પ્રવાસ',
      navWish: 'શુભેચ્છા અને સન્માન',
      btnReorderMenu: 'મેનુ ક્રમ ગોઠવો',
      authGuideDivider: 'માર્ગદર્શિકા',
      btnOpenManual: 'સિસ્ટમ ઉપયોગ માર્ગદર્શિકા (User Manual — GU / EN)',
      manualCaption: 'લોગિન, પ્રથમ સેટઅપ અને તમામ વિભાગોની સ્ટેપ-બાય-સ્ટેપ ગુજરાતી અને અંગ્રેજી માર્ગદર્શિકા અહીં વાંચો.'
    },
    en: {
      navTour: 'School Tours',
      navWish: 'Wish & Honour',
      btnReorderMenu: 'Arrange Menu',
      authGuideDivider: 'USER GUIDE',
      btnOpenManual: 'System User Manual (Bilingual GU / EN)',
      manualCaption: 'Read the step-by-step Gujarati & English guide for UDISE sign-up, initial setup, and all modules.'
    }
  };

  function trKey(key) {
    const lang = global.SS_I18N.getLang() === 'en' ? 'en' : 'gu';
    if (EXTRA_I18N[lang] && EXTRA_I18N[lang][key]) return EXTRA_I18N[lang][key];
    return global.SS_I18N.t(key);
  }

  const EYE_OPEN_SVG = '<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>';
  const EYE_OFF_SVG  = '<svg width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"/></svg>';

  /* ---------- UNCROPPED ANIMATED SVG EMBLEM (LEDGER + RISING RESULT BARS) ---------- */
  function getEmblemSVG(size) {
    const px = size || 42;
    return [
      '<svg class="emblem-svg" width="' + px + '" height="' + px + '" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">',
      '  <rect x="2" y="2" width="60" height="60" rx="16" fill="#1E3A5F" stroke="#0F766E" stroke-width="2"/>',
      '  <g class="emblem-orbit">',
      '    <circle cx="32" cy="32" r="24" stroke="rgba(153,246,228,0.28)" stroke-width="1.2" stroke-dasharray="4 6"/>',
      '    <circle cx="32" cy="8" r="2.2" fill="#2DD4BF"/>',
      '  </g>',
      '  <rect class="emblem-bar-1" x="18" y="29" width="7" height="13" rx="2.5" fill="#5EEAD4"/>',
      '  <rect class="emblem-bar-2" x="28.5" y="21" width="7" height="21" rx="2.5" fill="#FFFFFF"/>',
      '  <rect class="emblem-bar-3" x="39" y="15" width="7" height="27" rx="2.5" fill="#FBBF24"/>',
      '  <path d="M14 45.5C14 45.5 22 43 32 45.5C42 43 50 45.5 50 45.5" stroke="#99F6E4" stroke-width="2.4" stroke-linecap="round"/>',
      '</svg>'
    ].join('');
  }

  /* ---------- TOASTS & CONFIRM MODAL ---------- */
  function showToast(message, type) {
    const host = document.getElementById('toast-container');
    if (!host) return;
    const item = document.createElement('div');
    item.className = 'toast-item toast-' + (type || 'info');
    item.textContent = String(message || '');
    host.appendChild(item);
    requestAnimationFrame(function () { item.classList.add('show'); });
    setTimeout(function () {
      item.classList.remove('show');
      setTimeout(function () { item.remove(); }, 220);
    }, type === 'error' ? 6500 : 3400);
  }

  function openConfirm(title, message, onConfirm) {
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-message').textContent = message;
    confirmCallback = onConfirm;
    document.getElementById('confirm-modal').classList.remove('hidden');
  }

  function closeConfirm() {
    document.getElementById('confirm-modal').classList.add('hidden');
    confirmCallback = null;
  }

  function openModal(title, bodyHtml, footerHtml) {
    const m = document.getElementById('app-modal');
    if (!m) return;
    document.getElementById('app-modal-title').textContent = title || '';
    document.getElementById('app-modal-body').innerHTML = bodyHtml || '';
    document.getElementById('app-modal-footer').innerHTML = footerHtml || '';
    m.classList.remove('hidden');
  }

  function closeModal() {
    const m = document.getElementById('app-modal');
    if (m) m.classList.add('hidden');
  }

  let pendingPinCallback = null;
  function requestPinUnlock(onUnlocked) {
    const isGu = global.SS_I18N.getLang() === 'gu';
    pendingPinCallback = onUnlocked;
    const m = document.getElementById('pin-modal');
    const inp = document.getElementById('pin-unlock-input');
    const err = document.getElementById('pin-unlock-error');
    document.getElementById('pin-modal-title').textContent = isGu ? '🔒 4-અંકનો આચાર્ય PIN દાખલ કરો' : '🔒 Enter 4-Digit Principal PIN';
    if (inp) { inp.value = ''; setTimeout(function () { inp.focus(); }, 50); }
    if (err) err.classList.add('hidden');
    if (m) m.classList.remove('hidden');
  }

  function closePinModal() {
    const m = document.getElementById('pin-modal');
    if (m) m.classList.add('hidden');
    pendingPinCallback = null;
  }

  /* ---------- LANGUAGE & HEADER / DRAWER META SYNC ---------- */
  function syncLanguageUI() {
    const { getLang, t } = global.SS_I18N;
    const lang = getLang();

    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-lang-btn') === lang);
    });

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = trKey(el.getAttribute('data-i18n'));
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });

    const submitSpan = document.getElementById('auth-submit-text');
    if (submitSpan) {
      submitSpan.textContent = t(authMode === 'register' ? 'btnRegister' : 'btnLogin');
    }

    updateHeaderMeta();
  }

  function updateHeaderMeta() {
    const { t, pickBi } = global.SS_I18N;
    const st = global.SS_STORE.getState();
    const isOffline = global.SS_AUTH.isOfflineLocal();
    const status = isOffline ? 'offline' : global.SS_STORE.getSyncStatus();

    const meta = ROUTE_META[currentRoute] || ROUTE_META.home;
    const pageIcon = document.getElementById('topbar-page-icon');
    const pageTitle = document.getElementById('topbar-page-title-text');
    if (pageIcon) pageIcon.textContent = meta.icon;
    if (pageTitle) pageTitle.textContent = trKey(meta.key);

    const schoolObj = (st && st.school) || {};
    const schoolDispName = pickBi(schoolObj.school_name_en, schoolObj.school_name_gu, t('appTitle'));
    const udiseVal = isOffline ? t('syncLocalOnly') : (schoolObj.udise_code || '—');

    const topUdise = document.getElementById('topbar-udise-value');
    const sbUdise = document.getElementById('sidebar-udise-value');
    const drUdise = document.getElementById('drawer-udise-value');
    const drSchoolName = document.getElementById('drawer-school-name');
    const drSchoolSub = document.getElementById('drawer-school-sub');

    if (topUdise) topUdise.textContent = udiseVal;
    if (sbUdise) sbUdise.textContent = isOffline ? 'LOCAL' : udiseVal;
    if (drUdise) drUdise.textContent = isOffline ? 'LOCAL' : udiseVal;
    if (drSchoolName) drSchoolName.textContent = schoolDispName;
    if (drSchoolSub) drSchoolSub.textContent = isOffline ? t('syncLocalOnly') : (t('udiseLabel') + ': ' + udiseVal);

    const syncPill = document.getElementById('sync-status-pill');
    const syncText = document.getElementById('sync-status-text');
    if (syncPill && syncText) {
      syncPill.className = 'status-pill-online ' + (status === 'syncing' ? 'syncing' : status === 'offline' ? 'offline' : '');
      syncText.textContent = status === 'synced' ? t('syncSynced')
        : status === 'syncing' ? t('syncSyncing')
        : status === 'offline' ? t('syncOffline')
        : t('syncLocalOnly');
    }

    document.querySelectorAll('.sidebar-online-dot').forEach(function (dot) {
      dot.className = 'sidebar-online-dot ' + (status === 'syncing' ? 'syncing' : status === 'offline' ? 'offline' : '');
    });
  }

  /* ---------- SAFE REARRANGEABLE SIDE MENU (DESKTOP SIDEBAR + MOBILE DRAWER) ---------- */
  function menuOrderStorageKey() {
    const u = (global.SS_AUTH && typeof global.SS_AUTH.getCurrentUdise === 'function' && global.SS_AUTH.getCurrentUdise())
      || (global.SS_STORE && global.SS_STORE.getState() && global.SS_STORE.getState().udiseCode)
      || 'local';
    return (CFG.STORAGE_PREFIX || 'ss_suite_') + u + '_nav_order_v1';
  }

  function normalizeMenuOrder(rawList) {
    const seen = new Set();
    const out = [];
    if (Array.isArray(rawList)) {
      rawList.forEach(function (r) {
        const k = String(r || '').trim();
        if (DEFAULT_MENU_ORDER.indexOf(k) !== -1 && !seen.has(k)) {
          seen.add(k);
          out.push(k);
        }
      });
    }
    DEFAULT_MENU_ORDER.forEach(function (k) {
      if (!seen.has(k)) {
        seen.add(k);
        out.push(k);
      }
    });
    return out;
  }

  function getSavedMenuOrder() {
    const st = global.SS_STORE && global.SS_STORE.getState();
    const cloudOrder = st && st.school && st.school.remark_templates && st.school.remark_templates._sidebar_order;
    if (Array.isArray(cloudOrder) && cloudOrder.length > 0) {
      return normalizeMenuOrder(cloudOrder);
    }
    try {
      const localRaw = localStorage.getItem(menuOrderStorageKey());
      if (localRaw) {
        const parsed = JSON.parse(localRaw);
        if (Array.isArray(parsed) && parsed.length > 0) return normalizeMenuOrder(parsed);
      }
    } catch (e) { /* ignore */ }
    return DEFAULT_MENU_ORDER.slice();
  }

  function saveMenuOrder(orderArr) {
    const clean = normalizeMenuOrder(orderArr);
    try { localStorage.setItem(menuOrderStorageKey(), JSON.stringify(clean)); } catch (e) { /* ignore */ }
    const st = global.SS_STORE && global.SS_STORE.getState();
    if (st && st.school && global.SS_STORE && typeof global.SS_STORE.updateSchool === 'function') {
      const curRt = (st.school.remark_templates && typeof st.school.remark_templates === 'object')
        ? st.school.remark_templates
        : { en: {}, gu: {} };
      global.SS_STORE.updateSchool({
        remark_templates: Object.assign({}, curRt, { _sidebar_order: clean })
      });
    }
    applyMenuOrder(clean);
  }

  function applyMenuOrder(orderOverride) {
    const order = normalizeMenuOrder(orderOverride || getSavedMenuOrder());
    const navs = document.querySelectorAll('.desktop-sidebar .sidebar-nav, #mobile-drawer .sidebar-nav');
    navs.forEach(function (navEl) {
      const btnMap = {};
      navEl.querySelectorAll(':scope > button.nav-item[data-nav]').forEach(function (b) {
        btnMap[b.getAttribute('data-nav')] = b;
      });
      navEl.querySelectorAll(':scope > div').forEach(function (d) { d.style.display = 'none'; });
      order.forEach(function (routeKey) {
        if (btnMap[routeKey]) navEl.appendChild(btnMap[routeKey]);
      });
    });
  }

  function openMenuReorderModal() {
    closeMobileDrawer();
    const isGu = global.SS_I18N.getLang() === 'gu';
    const esc = global.SS_I18N.esc;
    let draftOrder = getSavedMenuOrder();

    function renderList() {
      const rowsHtml = draftOrder.map(function (routeKey, idx) {
        const meta = ROUTE_META[routeKey] || { icon: '•', key: routeKey };
        const isFirst = idx === 0;
        const isLast = idx === draftOrder.length - 1;
        return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid #E2E8F0;border-radius:10px;background:#FFFFFF;">' +
          '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
            '<span style="width:24px;height:24px;border-radius:999px;background:#EEF4FA;color:#1E3A5F;font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">' + (idx + 1) + '</span>' +
            '<span style="font-size:16px;flex-shrink:0;">' + meta.icon + '</span>' +
            '<strong style="font-size:13.5px;color:#1E3A5F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(trKey(meta.key)) + '</strong>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">' +
            '<button type="button" class="btn btn-outline btn-sm" data-mr-move="up" data-idx="' + idx + '" style="min-width:34px;padding:4px 8px;"' + (isFirst ? ' disabled' : '') + '>▲</button>' +
            '<button type="button" class="btn btn-outline btn-sm" data-mr-move="down" data-idx="' + idx + '" style="min-width:34px;padding:4px 8px;"' + (isLast ? ' disabled' : '') + '>▼</button>' +
          '</div>' +
        '</div>';
      }).join('');

      const bodyHtml =
        '<div class="stack-sm">' +
          '<p class="field-hint" style="margin:0;">' +
            (isGu
              ? '▲ / ▼ બટનથી તમારા રોજિંદા ઉપયોગ મુજબ સાઇડ મેનુ (PC અને મોબાઇલ ડ્રોઅર) નો ક્રમ ગોઠવો. નીચેનો 5-ટેબ મોબાઇલ બાર યથાવત રહેશે.'
              : 'Use ▲ / ▼ to arrange the Desktop Sidebar & Mobile Drawer menu order. The fixed 5-tab mobile bottom bar stays unchanged.') +
          '</p>' +
          '<div style="display:flex;flex-direction:column;gap:6px;max-height:54vh;overflow:auto;padding-right:2px;">' + rowsHtml + '</div>' +
        '</div>';

      const footHtml =
        '<button type="button" id="btn-mr-reset" class="btn btn-soft btn-sm" style="margin-right:auto;">↺ ' + (isGu ? 'ડિફોલ્ટ ક્રમ' : 'Reset Default') + '</button>' +
        '<button type="button" class="btn btn-outline btn-sm" data-close-modal="1">' + (isGu ? 'રદ કરો' : 'Cancel') + '</button>' +
        '<button type="button" id="btn-mr-save" class="btn btn-teal btn-sm">💾 ' + (isGu ? 'ક્રમ સેવ કરો' : 'Save Order') + '</button>';

      openModal(isGu ? '↕️ સાઇડ મેનુ ક્રમ ગોઠવો' : '↕️ Arrange Side Menu Order', bodyHtml, footHtml);

      document.querySelectorAll('[data-mr-move]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const i = Number(btn.getAttribute('data-idx'));
          const dir = btn.getAttribute('data-mr-move');
          if (dir === 'up' && i > 0) {
            const tmp = draftOrder[i - 1];
            draftOrder[i - 1] = draftOrder[i];
            draftOrder[i] = tmp;
            renderList();
          } else if (dir === 'down' && i < draftOrder.length - 1) {
            const tmp = draftOrder[i + 1];
            draftOrder[i + 1] = draftOrder[i];
            draftOrder[i] = tmp;
            renderList();
          }
        });
      });

      const resetBtn = document.getElementById('btn-mr-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          draftOrder = DEFAULT_MENU_ORDER.slice();
          renderList();
        });
      }

      const saveBtn = document.getElementById('btn-mr-save');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          saveMenuOrder(draftOrder);
          closeModal();
          showToast(isGu ? '✅ સાઇડ મેનુ ક્રમ સેવ અને સિંક થયો!' : '✅ Side menu order saved & synced!', 'success');
        });
      }
    }

    renderList();
  }

  /* ---------- AUTH GATE SCREEN ---------- */
  function showAuthScreen() {
    document.getElementById('auth-screen').classList.remove('hidden');
    document.getElementById('app-shell').classList.add('hidden');
    closeMobileDrawer();

    try {
      const lastUdise = localStorage.getItem(CFG.ACTIVE_UDISE_KEY) || '';
      const inp = document.getElementById('auth-udise');
      if (inp && !inp.value && lastUdise) inp.value = lastUdise;
    } catch (e) { /* ignore */ }

    setAuthMode(authMode);
    syncLanguageUI();
  }

  function showAppShell() {
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    syncLanguageUI();
    applyMenuOrder();
    navigateTo(parseHashRoute(), false);
  }

  function setAuthMode(mode) {
    authMode = mode === 'register' ? 'register' : 'login';
    document.querySelectorAll('[data-auth-mode]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-auth-mode') === authMode);
    });
    document.getElementById('auth-confirm-wrap').classList.toggle('hidden', authMode !== 'register');
    document.getElementById('auth-school-wrap').classList.toggle('hidden', authMode !== 'register');
    document.getElementById('auth-submit-text').textContent = global.SS_I18N.t(authMode === 'register' ? 'btnRegister' : 'btnLogin');
    setAuthError('');
  }

  function setAuthError(msg) {
    const el = document.getElementById('auth-error-box');
    if (!el) return;
    if (!msg) {
      el.classList.add('hidden');
      el.textContent = '';
    } else {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
  }

  /* ---------- HASH ROUTING ACROSS 7 MODULES ---------- */
  function parseHashRoute() {
    const raw = String(global.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    return CFG.ROUTES.includes(raw) ? raw : 'home';
  }

  function navigateTo(route, updateHash) {
    const safeRoute = CFG.ROUTES.includes(route) ? route : 'home';
    if (global.SS_AUTH.isPinLockedFor(safeRoute)) {
      requestPinUnlock(function () { navigateTo(safeRoute, updateHash); });
      return;
    }
    currentRoute = safeRoute;

    // Track most-used modules locally for Smart Quick Actions on Home
    if (safeRoute !== 'home') {
      try {
        const u = (global.SS_AUTH && typeof global.SS_AUTH.getCurrentUdise === 'function' && global.SS_AUTH.getCurrentUdise())
          || (global.SS_STORE && global.SS_STORE.getState() && global.SS_STORE.getState().udiseCode)
          || 'local';
        const uKey = (CFG.STORAGE_PREFIX || 'ss_suite_') + u + '_qa_usage_v1';
        const counts = JSON.parse(localStorage.getItem(uKey) || '{}') || {};
        counts[safeRoute] = (Number(counts[safeRoute]) || 0) + 1;
        localStorage.setItem(uKey, JSON.stringify(counts));
      } catch (e) { /* non-blocking */ }
    }

    if (updateHash !== false) {
      const targetHash = '#' + safeRoute;
      if (global.location.hash !== targetHash) global.location.hash = targetHash;
    }

    document.querySelectorAll('[data-nav]').forEach(function (el) {
      if (el.classList.contains('nav-item') || el.classList.contains('bottom-tab-btn')) {
        el.classList.toggle('active', el.getAttribute('data-nav') === safeRoute);
      }
    });

    updateHeaderMeta();
    closeMobileDrawer();
    renderCurrentModule();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderCurrentModule() {
    const host = document.getElementById('module-viewport');
    if (!host || !global.SS_AUTH.getSession()) return;

    const moduleMap = {
      home:       global.SS_MOD_HOME,
      attendance: global.SS_MOD_ATTENDANCE,
      class_mgmt: global.SS_MOD_CLASS_MGMT,
      staff:      global.SS_MOD_STAFF,
      gr:      global.SS_MOD_GR,
      exam:    global.SS_MOD_EXAM,
      result:  global.SS_MOD_RESULT,
      finance:    global.SS_MOD_FINANCE,
      committees: global.SS_MOD_COMMITTEES,
      activities: global.SS_MOD_ACTIVITIES,
      wish:       global.SS_MOD_WISH,
      tour:       global.SS_MOD_TOUR,
      omr:        global.SS_MOD_OMR,
      principal:  global.SS_MOD_PRINCIPAL,
      reports:    global.SS_MOD_REPORTS,
      setting: global.SS_MOD_SETTING
    };

    const mod = moduleMap[currentRoute] || global.SS_MOD_HOME;
    if (mod && typeof mod.render === 'function') {
      mod.render(host);
    }
  }

  async function triggerManualCloudSync() {
    const { t } = global.SS_I18N;
    if (global.SS_AUTH.isOfflineLocal()) {
      showToast(t('syncLocalOnly'), 'info');
      return;
    }
    const sess = global.SS_AUTH.getSession();
    const udise = global.SS_AUTH.getCurrentUdise();
    if (!sess || !udise) return;
    await global.SS_STORE.hydrateFromCloud(global.SS_AUTH.getClient(), sess.user.id, udise);
    if (global.SS_STORE.getSyncStatus() === 'synced') {
      showToast(t('syncSuccessMsg'), 'success');
      renderCurrentModule();
    } else {
      const errDetail = (global.SS_STORE.getLastSyncError && global.SS_STORE.getLastSyncError()) || '';
      showToast(errDetail ? (t('syncFailMsg') + ' [' + errDetail + ']') : t('syncFailMsg'), 'error');
    }
  }

  function openMobileDrawer() {
    updateHeaderMeta();
    document.getElementById('mobile-drawer').classList.remove('hidden');
  }

  function closeMobileDrawer() {
    const el = document.getElementById('mobile-drawer');
    if (el) el.classList.add('hidden');
  }

  /* ---------- PERMANENT LOCKED UI FOOTER INTEGRITY GUARD (UI ONLY) ---------- */
  function buildCreditBarNode() {
    const bar = document.createElement('div');
    bar.className = 'credit-pill-bar';
    bar.setAttribute('role', 'contentinfo');
    bar.setAttribute('aria-label', CFG.CREDITS.TEXT);

    const dot = document.createElement('span');
    dot.className = 'credit-pill-dot';
    dot.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.textContent = CFG.CREDITS.TEXT;

    bar.appendChild(dot);
    bar.appendChild(text);
    return bar;
  }

  function ensurePermanentCreditVisible() {
    if (isRestoringCredit || !document.body) return;
    isRestoringCredit = true;
    try {
      document.querySelectorAll('footer.app-footer').forEach(function (footer) {
        const fStyle = global.getComputedStyle(footer);
        if (fStyle.display === 'none' || fStyle.visibility === 'hidden' || parseFloat(fStyle.opacity) < 0.9) {
          footer.style.setProperty('display', 'block', 'important');
          footer.style.setProperty('visibility', 'visible', 'important');
          footer.style.setProperty('opacity', '1', 'important');
        }
        const existing = footer.querySelector('.credit-pill-bar');
        if (!existing || existing.textContent.trim() !== CFG.CREDITS.TEXT) {
          if (existing) existing.remove();
          footer.appendChild(buildCreditBarNode());
        }
      });
      const sbCredit = document.getElementById('sidebar-credit-line');
      if (sbCredit && sbCredit.textContent.trim() !== CFG.CREDITS.TEXT) {
        sbCredit.textContent = CFG.CREDITS.TEXT;
      }
    } catch (err) {
      /* non-blocking */
    } finally {
      if (creditObserver) creditObserver.takeRecords();
      isRestoringCredit = false;
    }
  }

  function initCreditGuard() {
    ensurePermanentCreditVisible();
    if (typeof MutationObserver === 'function') {
      let scheduled = false;
      creditObserver = new MutationObserver(function () {
        if (isRestoringCredit || scheduled) return;
        scheduled = true;
        requestAnimationFrame(function () {
          scheduled = false;
          ensurePermanentCreditVisible();
        });
      });
      creditObserver.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
        attributeFilter: ['style', 'class', 'hidden']
      });
    }
    setInterval(ensurePermanentCreditVisible, 2500);
  }

  /* ---------- BIND ALL GLOBAL SHELL EVENTS ---------- */
  function bindEvents() {
    document.querySelectorAll('[data-emblem-slot]').forEach(function (slot) {
      const sz = Number(slot.getAttribute('data-emblem-slot')) || 42;
      slot.innerHTML = getEmblemSVG(sz);
    });

    document.addEventListener('click', function (e) {
      const langBtn = e.target.closest('[data-lang-btn]');
      if (langBtn) {
        global.SS_I18N.setLang(langBtn.getAttribute('data-lang-btn'));
        syncLanguageUI();
        if (global.SS_AUTH.getSession()) renderCurrentModule();
        else setAuthMode(authMode);
        return;
      }

      const eyeBtn = e.target.closest('[data-toggle-pass]');
      if (eyeBtn) {
        const inp = document.getElementById(eyeBtn.getAttribute('data-toggle-pass'));
        if (inp) {
          const showing = inp.type === 'text';
          inp.type = showing ? 'password' : 'text';
          eyeBtn.innerHTML = showing ? EYE_OPEN_SVG : EYE_OFF_SVG;
        }
        return;
      }

      const authTab = e.target.closest('[data-auth-mode]');
      if (authTab) {
        setAuthMode(authTab.getAttribute('data-auth-mode'));
        return;
      }

      const navBtn = e.target.closest('[data-nav]');
      if (navBtn) {
        navigateTo(navBtn.getAttribute('data-nav'), true);
        return;
      }

      if (e.target.closest('[data-close-modal]')) {
        closeModal();
        return;
      }

      const actBtn = e.target.closest('[data-action]');
      if (actBtn) {
        const action = actBtn.getAttribute('data-action');
        if (action === 'open-drawer') openMobileDrawer();
        else if (action === 'close-drawer') closeMobileDrawer();
        else if (action === 'reorder-menu') openMenuReorderModal();
        else if (action === 'sync-now') triggerManualCloudSync();
        else if (action === 'open-manual') {
          if (global.SS_MOD_MANUAL && typeof global.SS_MOD_MANUAL.openModalManual === 'function') {
            global.SS_MOD_MANUAL.openModalManual('start');
          }
        } else if (action === 'logout') {
          const t = global.SS_I18N.t;
          if (global.SS_AUTH.isOfflineLocal()) {
            global.SS_AUTH.logout().then(function () { showAuthScreen(); });
          } else {
            openConfirm(t('logoutConfirmTitle'), t('logoutConfirmMsg'), async function () {
              await global.SS_AUTH.logout();
              showToast(t('msgLoggedOut'), 'info');
              showAuthScreen();
            });
          }
        }
      }
    });

    const drawer = document.getElementById('mobile-drawer');
    if (drawer) {
      drawer.addEventListener('click', function (e) {
        if (e.target === drawer) closeMobileDrawer();
      });
    }

    document.getElementById('confirm-cancel-btn').addEventListener('click', closeConfirm);

    // Generic App Modal backdrop & close
    const appModal = document.getElementById('app-modal');
    if (appModal) {
      appModal.addEventListener('click', function (e) { if (e.target === appModal) closeModal(); });
    }

    // 4-Digit PIN Modal form
    const pinForm = document.getElementById('pin-unlock-form');
    const pinInp = document.getElementById('pin-unlock-input');
    const pinCancel = document.getElementById('pin-cancel-btn');
    if (pinCancel) pinCancel.addEventListener('click', closePinModal);
    if (pinInp) {
      pinInp.addEventListener('input', function () { this.value = this.value.replace(/[^0-9]/g, '').slice(0, 4); });
    }
    if (pinForm) {
      pinForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const code = (pinInp && pinInp.value.trim()) || '';
        const ok = await global.SS_AUTH.verifyPin(code);
        if (ok) {
          const cb = pendingPinCallback;
          closePinModal();
          showToast(global.SS_I18N.getLang() === 'gu' ? '🔓 PIN અનલોક થયો!' : '🔓 PIN unlocked!', 'success');
          if (typeof cb === 'function') cb();
        } else {
          const err = document.getElementById('pin-unlock-error');
          if (err) {
            err.textContent = global.SS_I18N.getLang() === 'gu' ? 'ખોટો PIN. ફરી પ્રયાસ કરો.' : 'Incorrect PIN. Please try again.';
            err.classList.remove('hidden');
          }
        }
      });
    }
    document.getElementById('confirm-ok-btn').addEventListener('click', function () {
      const fn = confirmCallback;
      closeConfirm();
      if (typeof fn === 'function') fn();
    });

    const udiseInput = document.getElementById('auth-udise');
    if (udiseInput) {
      udiseInput.addEventListener('input', function () {
        this.value = this.value.replace(/[^0-9]/g, '').slice(0, 11);
      });
    }

    const authForm = document.getElementById('auth-form');
    if (authForm) {
      authForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        setAuthError('');

        const udise = document.getElementById('auth-udise').value.trim();
        const pass = document.getElementById('auth-password').value;
        const confirmPass = document.getElementById('auth-password-confirm').value;
        const schoolOpt = document.getElementById('auth-school-name').value.trim();
        const submitBtn = document.getElementById('auth-submit-btn');

        if (!global.SS_AUTH.isValidUdise(udise)) { setAuthError(global.SS_I18N.t('errUdiseInvalid')); return; }
        if (pass.length < 6) { setAuthError(global.SS_I18N.t('errPassShort')); return; }
        if (authMode === 'register' && pass !== confirmPass) { setAuthError(global.SS_I18N.t('errPassMismatch')); return; }

        submitBtn.disabled = true;
        try {
          if (authMode === 'register') {
            await global.SS_AUTH.registerWithUdise(udise, pass, schoolOpt);
            showToast(global.SS_I18N.t('msgRegisterSuccess'), 'success');
          } else {
            await global.SS_AUTH.loginWithUdise(udise, pass);
            showToast(global.SS_I18N.t('msgLoginSuccess'), 'success');
          }
          document.getElementById('auth-password').value = '';
          document.getElementById('auth-password-confirm').value = '';
          showAppShell();
        } catch (err) {
          setAuthError(err.message || 'Authentication error.');
        } finally {
          submitBtn.disabled = false;
        }
      });
    }

    global.addEventListener('hashchange', function () {
      if (global.SS_AUTH.getSession()) navigateTo(parseHashRoute(), false);
    });

    global.SS_STORE.subscribe(function () { updateHeaderMeta(); applyMenuOrder(); });
  }

  async function boot() {
    bindEvents();
    syncLanguageUI();
    initCreditGuard();

    const session = await global.SS_AUTH.initSession();
    document.getElementById('boot-loader').classList.add('hidden');
    if (session && !global.SS_AUTH.isOfflineLocal()) {
      showAppShell();
    } else {
      if (global.SS_AUTH.isOfflineLocal() && typeof global.SS_AUTH.logout === 'function') {
        await global.SS_AUTH.logout();
      }
      showAuthScreen();
    }
  }

  document.addEventListener('DOMContentLoaded', boot);

  global.SS_UI = {
    navigateTo,
    renderCurrentModule,
    showToast,
    openConfirm,
    openModal,
    closeModal,
    requestPinUnlock,
    getEmblemSVG,
    openMenuReorderModal,
    applyMenuOrder
  };
})(window);
