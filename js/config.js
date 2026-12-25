/* ==========================================================================
   APP CONFIGURATION — INDEPENDENT SUPABASE PROJECT & IMMUTABLE CREDITS
   ========================================================================== */
(function (global) {
  'use strict';

  const APP_CONFIG = Object.freeze({
    APP_NAME_EN: 'Secondary School Suite',
    APP_NAME_GU: 'માધ્યમિક શાળા વ્યવસ્થાપન',
    VERSION: '2.8.0',

    // Brand-new Supabase Project (completely separate from Shala Pravas)
    SUPABASE_URL: 'https://qjnvqyjsewvbonqaobna.supabase.co',
    SUPABASE_ANON_KEY: 'sb_publishable_VeQ849Xh7lk6R1ypHzM6EA_5woXFvEw',

    // UDISE Auth synthetic email domain
    UDISE_EMAIL_PREFIX: 'udise_',
    UDISE_EMAIL_DOMAIN: '@schoolsuite.local',

    // UDISE-scoped LocalStorage & IndexedDB prefixes
    STORAGE_PREFIX: 'ss_suite_',
    STORAGE_SUFFIX: '_v1',
    LANG_STORAGE_KEY: 'ss_suite_lang_v1',
    ACTIVE_UDISE_KEY: 'ss_suite_last_udise_v1',
    PHOTO_DB_PREFIX: 'ss_suite_photos_',

    // Storage Bucket
    STORAGE_BUCKET: 'school-assets',

    // Debounce timing for Supabase sync (ms)
    SYNC_DEBOUNCE_MS: 1200,

    // Immutable UI Footer Credits (never printed inside any PDF)
    CREDITS: Object.freeze({
      TEXT: 'Created by Hitesh L. Goswami',
      WRAP_ID: 'ss-permanent-credit-bar',
      TEXT_ID: 'ss-permanent-credit-text'
    }),

    // Allowed navigation routes
    ROUTES: Object.freeze(['home', 'attendance', 'class_mgmt', 'staff', 'gr', 'exam', 'result', 'finance', 'committees', 'activities', 'tour', 'omr', 'principal', 'reports', 'setting', 'manual'])
  });

  global.SS_CONFIG = APP_CONFIG;
})(window);
