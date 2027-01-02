/* ==========================================================================
   SHALA SANCHALAN SUITE — NETWORK-FIRST OFFLINE-READY SERVICE WORKER (v2.7.1)
   - Never caches Supabase API calls (live cloud sync stays 100% direct)
   - Network-First with HTTP cache bypass ('no-cache') for HTML / JS / CSS
     so mobile PWAs ALWAYS pick up GitHub/Netlify pushes immediately online,
     falling back smoothly to local cache when offline.
   - Cache-First for Google Fonts & CDN vendor libraries (jsPDF, html2canvas, XLSX).
   - Resilient install (individual cache fetch so 1 missing icon never breaks SW).
   ========================================================================== */
'use strict';

const APP_CACHE    = 'ss-suite-app-v2.8.15';
const FONT_CACHE   = 'ss-suite-fonts-v1';
const VENDOR_CACHE = 'ss-suite-vendor-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/tokens.css',
  './css/layout.css',
  './css/components.css',
  './css/pdf-stage.css',
  './js/config.js',
  './js/i18n.js',
  './js/store.js',
  './js/auth.js',
  './js/db-photos.js',
  './js/pdf-engine.js',
  './js/calc-timetable.js',
  './js/calc-gr.js',
  './js/pdf-gr.js',
  './js/excel-engine.js',
  './js/calc-exam.js',
  './js/pdf-exam.js',
  './js/calc-result.js',
  './js/pdf-result.js',
  './js/calc-finance.js',
  './js/pdf-finance.js',
  './js/calc-ops.js',
  './js/pdf-ops.js',
  './js/pdf-v2.js',
  './js/pdf-committees.js',
  './js/pdf-phase11.js',
  './js/pdf-tour.js',
  './js/calc-selftest.js',
  './js/modules/mod-home.js',
  './js/modules/mod-attendance.js',
  './js/modules/mod-homework-snippet-helper.js',
  './js/modules/mod-class-mgmt.js',
  './js/modules/mod-leave-ledger-helper.js',
  './js/modules/mod-staff-joining-helper.js',
  './js/modules/mod-staff-sub.js',
  './js/modules/mod-gr.js',
  './js/modules/mod-exam.js',
  './js/modules/mod-result.js',
  './js/modules/mod-finance.js',
  './js/modules/mod-committees.js',
  './js/modules/mod-activities.js',
  './js/modules/mod-wish-honour.js',
  './js/modules/mod-tour.js',
  './js/modules/mod-omr.js',
  './js/modules/mod-letter-pad-helper.js',
  './js/modules/mod-principal.js',
  './js/modules/mod-analytics-helper.js',
  './js/modules/mod-reports.js',
  './js/modules/mod-setting.js',
  './js/modules/mod-manual.js',
  './js/ui-shell.js',
  './assets/icon-192.png',
  './assets/saraswati.png'
];

const VENDOR_ORIGINS = [
  'https://cdn.jsdelivr.net',
  'https://cdnjs.cloudflare.com',
  'https://cdn.sheetjs.com'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(APP_CACHE).then(function (cache) {
      return Promise.all(CORE_ASSETS.map(function (url) {
        return fetch(new Request(url, { cache: 'no-cache' }))
          .then(function (res) {
            if (res && res.ok) return cache.put(url, res);
          })
          .catch(function () { /* non-blocking if offline or optional icon missing */ });
      }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (k) { return k !== APP_CACHE && k !== FONT_CACHE && k !== VENDOR_CACHE; })
          .map(function (k) { return caches.delete(k); })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (!event.data) return;
  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'CLEAR_APP_CACHE') {
    event.waitUntil(
      caches.delete(APP_CACHE).then(function () {
        if (event.ports && event.ports[0]) event.ports[0].postMessage({ cleared: true });
      })
    );
  }
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 1. Never intercept Supabase cloud API, auth, or storage calls
  if (url.hostname.indexOf('supabase.co') !== -1 || url.hostname.indexOf('supabase.in') !== -1) {
    return;
  }

  // 2. Google Fonts: Cache-First with network warm-up
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(async function (cache) {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh && (fresh.ok || fresh.type === 'opaque')) cache.put(req, fresh.clone());
          return fresh;
        } catch (err) {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 3. Vendor CDN Libraries (Supabase JS, html2canvas, jsPDF, XLSX): Cache-First
  if (VENDOR_ORIGINS.indexOf(url.origin) !== -1) {
    event.respondWith(
      caches.open(VENDOR_CACHE).then(async function (cache) {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh && (fresh.ok || fresh.type === 'opaque')) cache.put(req, fresh.clone());
          return fresh;
        } catch (err) {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // 4. Same-Origin App Files (HTML, JS, CSS, JSON): Strict Network-First (bypass HTTP disk cache)
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(new Request(req, { cache: 'no-cache' }))
        .then(function (res) {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(APP_CACHE).then(function (cache) { cache.put(req, copy); });
          }
          return res;
        })
        .catch(async function () {
          const cached = await caches.match(req, { ignoreSearch: true });
          if (cached) return cached;
          if (req.mode === 'navigate') {
            const fallback = await caches.match('./index.html');
            if (fallback) return fallback;
          }
          return Response.error();
        })
    );
  }
});
