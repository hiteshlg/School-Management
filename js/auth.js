/* ==========================================================================
   INDEPENDENT 11-DIGIT SCHOOL UDISE AUTHENTICATION & PRINCIPAL PIN GUARD
   ========================================================================== */
(function (global) {
  'use strict';

  const CFG = global.SS_CONFIG;
  let supabaseClient = null;
  let currentSession = null;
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

  async function initSession() {
    const client = getClient();
    if (!client) return null;
    try {
      const res = await client.auth.getSession();
      if (res.data && res.data.session) {
        currentSession = res.data.session;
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
    return null;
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
      if (msg.includes('email not confirmed')) {
        throw new Error(global.SS_I18N.t('errEmailConfirmOn'));
      }
      throw new Error(global.SS_I18N.t('errLoginFailed'));
    }

    currentSession = res.data.session;
    pinUnlocked = false;
    try { localStorage.setItem(CFG.ACTIVE_UDISE_KEY, cleanUdise); } catch (e) { /* ignore */ }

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
      options: {
        data: { udise_code: cleanUdise }
      }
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
    pinUnlocked = false;
    try { localStorage.setItem(CFG.ACTIVE_UDISE_KEY, cleanUdise); } catch (e) { /* ignore */ }

    const nameTrim = String(optionalSchoolName || '').trim();
    const isGuj = /[\u0A80-\u0AFF]/.test(nameTrim);

    // Create initial clean school profile row (ZERO sample data)
    const schoolPayload = {
      school_id: currentSession.user.id,
      udise_code: cleanUdise,
      school_name_en: isGuj ? '' : nameTrim,
      school_name_gu: isGuj ? nameTrim : '',
      academic_year: '2026-27'
    };

    const upsertRes = await client.from('schools').upsert(schoolPayload, { onConflict: 'school_id' });
    if (upsertRes.error) {
      console.warn('Initial schools row insert warning:', upsertRes.error);
    }

    global.SS_STORE.loadLocalCache(cleanUdise, currentSession.user.id);
    await global.SS_STORE.hydrateFromCloud(client, currentSession.user.id, cleanUdise);
    return currentSession;
  }

  async function logout() {
    const client = getClient();
    try {
      if (client) await client.auth.signOut();
    } catch (err) {
      console.warn('Sign out warning:', err);
    }
    currentSession = null;
    pinUnlocked = false;
    global.SS_STORE.clearMemoryOnLogout();
  }

  function getSession() {
    return currentSession;
  }

  function getCurrentUdise() {
    return currentSession ? extractUdiseFromUser(currentSession.user) : '';
  }

  function isPinLockedFor(route) {
    const st = global.SS_STORE.getState();
    if (!st || !st.school || !st.school.pin_enabled || !st.school.pin_hash) return false;
    if (pinUnlocked) return false;
    const protectedTabs = Array.isArray(st.school.pin_protected_tabs) ? st.school.pin_protected_tabs : ['gr', 'lc', 'setting'];
    return protectedTabs.includes(route);
  }

  function unlockPin() {
    pinUnlocked = true;
  }

  function lockPin() {
    pinUnlocked = false;
  }

  global.SS_AUTH = {
    getClient,
    isValidUdise,
    initSession,
    loginWithUdise,
    registerWithUdise,
    logout,
    getSession,
    getCurrentUdise,
    isPinLockedFor,
    unlockPin,
    lockPin
  };
})(window);
