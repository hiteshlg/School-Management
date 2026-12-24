/* ==========================================================================
   INDEPENDENT 11-DIGIT SCHOOL UDISE AUTH + OFFLINE LOCAL MODE + 4-DIGIT PIN
   ========================================================================== */
(function (global) {
  'use strict';

  const CFG = global.SS_CONFIG;
  const OFFLINE_FLAG_KEY = 'ss_suite_offline_mode_v1';
  const OFFLINE_UDISE = 'LOCAL_OFFLINE';

  let supabaseClient = null;
  let currentSession = null;
  let isOfflineMode = false;
  let pinUnlocked = false;

  function getClient() {
    if (supabaseClient) return supabaseClient;
    if (global.supabase && typeof global.supabase.createClient === 'function') {
      supabaseClient = global.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false
        }
      });
    }
    return supabaseClient;
  }

  function isValidUdise(code) {
    return /^[0-9]{11}$/.test(String(code || '').trim());
  }

  function udiseToEmail(udiseCode) {
    return CFG.UDISE_EMAIL_PREFIX + String(udiseCode).trim() + CFG.UDISE_EMAIL_DOMAIN;
  }

  function extractUdiseFromUser(user) {
    if (!user) return '';
    if (user.user_metadata && isValidUdise(user.user_metadata.udise_code)) {
      return user.user_metadata.udise_code;
    }
    const email = String(user.email || '');
    const m = email.match(/^udise_([0-9]{11})@/);
    return m ? m[1] : '';
  }

  async function hashPin(pin4) {
    const clean = String(pin4 || '').trim();
    const salted = 'SS_SUITE_PIN_SALT_V1::' + clean;
    if (global.crypto && global.crypto.subtle) {
      const buf = new TextEncoder().encode(salted);
      const digest = await global.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest)).map(function (b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
    }
    // Fallback deterministic hash for non-HTTPS file preview
    let h = 2166136261;
    for (let i = 0; i < salted.length; i++) {
      h ^= salted.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'fnv_' + (h >>> 0).toString(16);
  }

  async function verifyPin(pin4) {
    const st = global.SS_STORE.getState();
    if (!st || !st.school || !st.school.pin_hash) return true;
    const h = await hashPin(pin4);
    if (h === st.school.pin_hash || String(pin4).trim() === st.school.pin_hash) {
      pinUnlocked = true;
      return true;
    }
    return false;
  }

  async function initSession() {
    const client = getClient();
    if (client) {
      try {
        const res = await client.auth.getSession();
        if (res.data && res.data.session) {
          currentSession = res.data.session;
          isOfflineMode = false;
          const user = currentSession.user;
          const udise = extractUdiseFromUser(user);
          if (udise) {
            global.SS_STORE.loadLocalCache(udise, user.id);
            await global.SS_STORE.hydrateFromCloud(client, user.id, udise);
            return currentSession;
          }
        }
      } catch (err) {
        console.warn('Session check warning:', err);
      }
    }

    try {
      if (localStorage.getItem(OFFLINE_FLAG_KEY) === '1') {
        enterOfflineLocalMode();
        return currentSession;
      }
    } catch (e) { /* ignore */ }

    return null;
  }

  function enterOfflineLocalMode() {
    isOfflineMode = true;
    pinUnlocked = false;
    currentSession = { offline: true, user: { id: 'offline-local' } };
    try { localStorage.setItem(OFFLINE_FLAG_KEY, '1'); } catch (e) { /* ignore */ }
    global.SS_STORE.loadLocalCache(OFFLINE_UDISE, 'offline-local');
    return currentSession;
  }

  async function loginWithUdise(udiseCode, password) {
    const client = getClient();
    if (!client) throw new Error('Supabase client failed to load. Check internet connection.');
    const cleanUdise = String(udiseCode || '').trim();
    if (!isValidUdise(cleanUdise)) throw new Error(global.SS_I18N.t('errUdiseInvalid'));
    if (String(password || '').length < 6) throw new Error(global.SS_I18N.t('errPassShort'));

    const res = await client.auth.signInWithPassword({
      email: udiseToEmail(cleanUdise),
      password: password
    });

    if (res.error) {
      const msg = String(res.error.message || '').toLowerCase();
      if (msg.includes('email not confirmed')) throw new Error(global.SS_I18N.t('errEmailConfirmOn'));
      throw new Error(global.SS_I18N.t('errLoginFailed'));
    }

    currentSession = res.data.session;
    isOfflineMode = false;
    pinUnlocked = false;
    try {
      localStorage.removeItem(OFFLINE_FLAG_KEY);
      localStorage.setItem(CFG.ACTIVE_UDISE_KEY, cleanUdise);
    } catch (e) { /* ignore */ }

    global.SS_STORE.loadLocalCache(cleanUdise, currentSession.user.id);
    await global.SS_STORE.hydrateFromCloud(client, currentSession.user.id, cleanUdise);
    return currentSession;
  }

  async function registerWithUdise(udiseCode, password, optionalSchoolName) {
    const client = getClient();
    if (!client) throw new Error('Supabase client failed to load. Check internet connection.');
    const cleanUdise = String(udiseCode || '').trim();
    if (!isValidUdise(cleanUdise)) throw new Error(global.SS_I18N.t('errUdiseInvalid'));
    if (String(password || '').length < 6) throw new Error(global.SS_I18N.t('errPassShort'));

    const res = await client.auth.signUp({
      email: udiseToEmail(cleanUdise),
      password: password,
      options: { data: { udise_code: cleanUdise } }
    });

    if (res.error) {
      const msg = String(res.error.message || '').toLowerCase();
      if (msg.includes('already registered') || msg.includes('already exists')) {
        throw new Error(global.SS_I18N.t('errAlreadyRegistered'));
      }
      throw new Error(res.error.message || 'Registration failed.');
    }

    if (!res.data.session || !res.data.user) {
      throw new Error(global.SS_I18N.t('errEmailConfirmOn'));
    }

    currentSession = res.data.session;
    isOfflineMode = false;
    pinUnlocked = false;
    try {
      localStorage.removeItem(OFFLINE_FLAG_KEY);
      localStorage.setItem(CFG.ACTIVE_UDISE_KEY, cleanUdise);
    } catch (e) { /* ignore */ }

    const nameTrim = String(optionalSchoolName || '').trim();
    const isGuj = /[\u0A80-\u0AFF]/.test(nameTrim);

    const schoolPayload = {
      school_id: currentSession.user.id,
      udise_code: cleanUdise,
      school_name_en: isGuj ? '' : nameTrim,
      school_name_gu: isGuj ? nameTrim : '',
      academic_year: '2026-27'
    };

    await client.from('schools').upsert(schoolPayload, { onConflict: 'school_id' });
    global.SS_STORE.loadLocalCache(cleanUdise, currentSession.user.id);
    await global.SS_STORE.hydrateFromCloud(client, currentSession.user.id, cleanUdise);
    return currentSession;
  }

  async function logout() {
    const client = getClient();
    try {
      if (client && !isOfflineMode && global.SS_STORE && typeof global.SS_STORE.flushPendingOps === 'function') {
        await global.SS_STORE.flushPendingOps();
      }
    } catch (flushErr) {
      console.warn('Pre-logout flush warning:', flushErr);
    }
    try {
      if (client && !isOfflineMode) await client.auth.signOut();
    } catch (err) {
      console.warn('Sign out warning:', err);
    }
    try { localStorage.removeItem(OFFLINE_FLAG_KEY); } catch (e) { /* ignore */ }
    currentSession = null;
    isOfflineMode = false;
    pinUnlocked = false;
    global.SS_STORE.clearMemoryOnLogout();
  }

  function getSession()      { return currentSession; }
  function isOfflineLocal()  { return isOfflineMode; }
  function isPinUnlocked()   { return pinUnlocked; }
  function getCurrentUdise() {
    if (isOfflineMode) return 'LOCAL';
    return currentSession ? extractUdiseFromUser(currentSession.user) : '';
  }

  function isPinLockedFor(route) {
    const st = global.SS_STORE.getState();
    if (!st || !st.school || !st.school.pin_enabled || !st.school.pin_hash) return false;
    if (pinUnlocked) return false;
    const protectedTabs = Array.isArray(st.school.pin_protected_tabs) ? st.school.pin_protected_tabs : ['gr', 'lc', 'setting'];
    return protectedTabs.includes(route);
  }

  function unlockPin() { pinUnlocked = true; }
  function lockPin()   { pinUnlocked = false; }

  global.SS_AUTH = {
    getClient,
    isValidUdise,
    hashPin,
    verifyPin,
    initSession,
    enterOfflineLocalMode,
    loginWithUdise,
    registerWithUdise,
    logout,
    getSession,
    isOfflineLocal,
    isPinUnlocked,
    getCurrentUdise,
    isPinLockedFor,
    unlockPin,
    lockPin
  };
})(window);
