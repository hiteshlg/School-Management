/* ==========================================================================
   UI SHELL CONTROLLER — HASH ROUTING, AUTH GATE, EN/GU, EMBLEM, FOOTER GUARD
   ========================================================================== */
(function (global) {
  'use strict';

  const CFG = global.SS_CONFIG;
  let currentRoute = 'home';
  let authMode = 'login'; // 'login' | 'register'
  let confirmCallback = null;
  let creditObserver = null;
  let isRestoringCredit = false;

  /* ---------- UNCROPPED ANIMATED SVG EMBLEM ---------- */
  function getEmblemSVG(size) {
    const px = size || 40;
    return [
      '<svg class="emblem-svg" width="' + px + '" height="' + px + '" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">',
      '  <rect x="2" y="2" width="60" height="60" rx="16" fill="#162D4C" stroke="rgba(153,246,228,0.35)" stroke-width="1.5"/>',
      '  <g class="emblem-orbit">',
      '    <circle cx="32" cy="32" r="22" stroke="rgba(153,246,228,0.32)" stroke-width="1.4" stroke-dasharray="5 5"/>',
      '    <circle cx="32" cy="10" r="2.6" fill="#2DD4BF"/>',
      '  </g>',
      '  <g class="emblem-core">',
      '    <path d="M32 16L48 24L32 32L16 24L32 16Z" fill="#0F766E" stroke="#CCFBF1" stroke-width="1.5" stroke-linejoin="round"/>',
      '    <path d="M21 28.5V39.5C21 43.2 26 46 32 46C38 46 43 43.2 43 39.5V28.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
      '    <circle cx="32" cy="37" r="2.3" fill="#99F6E4"/>',
      '  </g>',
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
    }, 3400);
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

  /* ---------- LANGUAGE SYNC ACROSS AUTH & SHELL ---------- */
  function syncLanguageUI() {
    const { getLang, t } = global.SS_I18N;
    const lang = getLang();

    document.querySelectorAll('[data-lang-btn]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-lang-btn') === lang);
    });

    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });

    updateHeaderMeta();
  }

  function updateHeaderMeta() {
    const { t, pickBi } = global.SS_I18N;
    const st = global.SS_STORE.getState();
    const status = global.SS_STORE.getSyncStatus();

    const nameEl = document.getElementById('topbar-school-name');
    const metaEl = document.getElementById('topbar-meta-line');
    const sbUdise = document.getElementById('sidebar-udise-value');
    const drUdise = document.getElementById('drawer-udise-value');

    if (st && st.school) {
      const s = st.school;
      const dispName = pickBi(s.school_name_en, s.school_name_gu, t('appTitle'));
      if (nameEl) nameEl.textContent = dispName;
      if (metaEl) {
        metaEl.textContent = t('udiseLabel') + ': ' + (s.udise_code || '—') + ' • ' + t('academicYear') + ': ' + (s.academic_year || '2026-27');
      }
      if (sbUdise) sbUdise.textContent = s.udise_code || '—';
      if (drUdise) drUdise.textContent = s.udise_code || '—';
    }

    const syncPill = document.getElementById('sync-status-pill');
    const syncText = document.getElementById('sync-status-text');
    if (syncPill && syncText) {
      syncPill.className = 'sync-pill ' + (status === 'syncing' ? 'syncing' : status === 'offline' ? 'offline' : '');
      syncText.textContent = status === 'synced' ? t('syncSynced')
        : status === 'syncing' ? t('syncSyncing')
        : status === 'offline' ? t('syncOffline')
        : t('syncLocalOnly');
    }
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
    currentRoute = safeRoute;

    if (updateHash !== false) {
      const targetHash = '#' + safeRoute;
      if (global.location.hash !== targetHash) global.location.hash = targetHash;
    }

    // Highlight Desktop Sidebar, Mobile Drawer & Mobile 5-Tab Bottom Bar
    document.querySelectorAll('[data-nav]').forEach(function (el) {
      if (el.classList.contains('nav-item') || el.classList.contains('bottom-tab-btn')) {
        el.classList.toggle('active', el.getAttribute('data-nav') === safeRoute);
      }
    });

    closeMobileDrawer();
    renderCurrentModule();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderCurrentModule() {
    const host = document.getElementById('module-viewport');
    if (!host || !global.SS_AUTH.getSession()) return;

    const moduleMap = {
      home:    global.SS_MOD_HOME,
      staff:   global.SS_MOD_STAFF,
      gr:      global.SS_MOD_GR,
      exam:    global.SS_MOD_EXAM,
      result:  global.SS_MOD_RESULT,
      reports: global.SS_MOD_REPORTS,
      setting: global.SS_MOD_SETTING
    };

    const mod = moduleMap[currentRoute] || global.SS_MOD_HOME;
    if (mod && typeof mod.render === 'function') {
      mod.render(host);
    }
  }

  /* ---------- MOBILE DRAWER ---------- */
  function openMobileDrawer() {
    document.getElementById('mobile-drawer').classList.remove('hidden');
  }

  function closeMobileDrawer() {
    const el = document.getElementById('mobile-drawer');
    if (el) el.classList.add('hidden');
  }

  /* ---------- PERMANENT LOCKED UI FOOTER INTEGRITY GUARD (UI ONLY) ---------- */
  function buildCreditBarNode() {
    const bar = document.createElement('div');
    bar.id = CFG.CREDITS.WRAP_ID;
    bar.className = 'credit-pill-bar';
    bar.setAttribute('role', 'contentinfo');
    bar.setAttribute('aria-label', CFG.CREDITS.TEXT);

    const dot = document.createElement('span');
    dot.className = 'credit-pill-dot';
    dot.setAttribute('aria-hidden', 'true');

    const text = document.createElement('span');
    text.id = CFG.CREDITS.TEXT_ID;
    text.textContent = CFG.CREDITS.TEXT;

    bar.appendChild(dot);
    bar.appendChild(text);
    return bar;
  }

  function ensurePermanentCreditVisible() {
    if (isRestoringCredit || !document.body) return;
    isRestoringCredit = true;
    try {
      const targetFooters = document.querySelectorAll('footer.app-footer');
      targetFooters.forEach(function (footer) {
        const fStyle = global.getComputedStyle(footer);
        if (fStyle.display === 'none' || fStyle.visibility === 'hidden' || parseFloat(fStyle.opacity) < 0.9) {
          footer.style.setProperty('display', 'block', 'important');
          footer.style.setProperty('visibility', 'visible', 'important');
          footer.style.setProperty('opacity', '1', 'important');
        }
        const existing = footer.querySelector('.credit-pill-bar');
        const ok = existing && existing.textContent.trim() === CFG.CREDITS.TEXT;
        if (!ok) {
          if (existing) existing.remove();
          footer.appendChild(buildCreditBarNode());
        }
      });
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
    // Inject Animated SVG Emblems
    document.querySelectorAll('[data-emblem-slot]').forEach(function (slot) {
      const sz = Number(slot.getAttribute('data-emblem-slot')) || 40;
      slot.innerHTML = getEmblemSVG(sz);
    });

    // Global delegated clicks
    document.addEventListener('click', function (e) {
      const langBtn = e.target.closest('[data-lang-btn]');
      if (langBtn) {
        global.SS_I18N.setLang(langBtn.getAttribute('data-lang-btn'));
        syncLanguageUI();
        if (global.SS_AUTH.getSession()) renderCurrentModule();
        else setAuthMode(authMode);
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

      const actBtn = e.target.closest('[data-action]');
      if (actBtn) {
        const action = actBtn.getAttribute('data-action');
        if (action === 'open-drawer') openMobileDrawer();
        else if (action === 'close-drawer') closeMobileDrawer();
        else if (action === 'logout') {
          const t = global.SS_I18N.t;
          openConfirm(t('logoutConfirmTitle'), t('logoutConfirmMsg'), async function () {
            await global.SS_AUTH.logout();
            showToast(t('msgLoggedOut'), 'info');
            showAuthScreen();
          });
        }
      }
    });

    // Mobile drawer backdrop click
    const drawer = document.getElementById('mobile-drawer');
    if (drawer) {
      drawer.addEventListener('click', function (e) {
        if (e.target === drawer) closeMobileDrawer();
      });
    }

    // Confirm Modal buttons
    document.getElementById('confirm-cancel-btn').addEventListener('click', closeConfirm);
    document.getElementById('confirm-ok-btn').addEventListener('click', function () {
      const fn = confirmCallback;
      closeConfirm();
      if (typeof fn === 'function') fn();
    });

    // Strict 11-digit numeric input for UDISE
    const udiseInput = document.getElementById('auth-udise');
    if (udiseInput) {
      udiseInput.addEventListener('input', function () {
        this.value = this.value.replace(/[^0-9]/g, '').slice(0, 11);
      });
    }

    // Auth Form Submit (Login / Register)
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

        if (!global.SS_AUTH.isValidUdise(udise)) {
          setAuthError(global.SS_I18N.t('errUdiseInvalid'));
          return;
        }
        if (pass.length < 6) {
          setAuthError(global.SS_I18N.t('errPassShort'));
          return;
        }
        if (authMode === 'register' && pass !== confirmPass) {
          setAuthError(global.SS_I18N.t('errPassMismatch'));
          return;
        }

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

    // Hash routing listener
    global.addEventListener('hashchange', function () {
      if (global.SS_AUTH.getSession()) {
        navigateTo(parseHashRoute(), false);
      }
    });

    // Store updates
    global.SS_STORE.subscribe(function () {
      updateHeaderMeta();
    });
  }

  /* ---------- BOOTSTRAP ---------- */
  async function boot() {
    bindEvents();
    syncLanguageUI();
    initCreditGuard();

    const session = await global.SS_AUTH.initSession();
    document.getElementById('boot-loader').classList.add('hidden');
    if (session) {
      showAppShell();
    } else {
      showAuthScreen();
    }
  }

  document.addEventListener('DOMContentLoaded', boot);

  global.SS_UI = {
    navigateTo,
    renderCurrentModule,
    showToast,
    openConfirm,
    getEmblemSVG
  };
})(window);
