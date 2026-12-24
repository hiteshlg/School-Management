/* ==========================================================================
   SCHOOL SUITE PWA SERVICE WORKER (v2.4.0)
   - STRICT BYPASS for Supabase Auth, REST, Storage & all non-GET requests
     so live online cloud sync behaves 100% identically to the live website.
   - Network-First for App Shell (index.html, css/*, js/*) so GitHub/Netlify
     updates load immediately when online, with seamless offline fallback.
   - Stale-While-Revalidate for static CDNs (Anek Gujarati fonts, jsPDF, XLSX).
   ========================================================================== */
const CACHE_NAME = 'ss-suite-shell-v2.4.0';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './assets/icon-192.png',
  './assets/icon-512.png',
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
  './js/modules/mod-home.js',
  './js/modules/mod-attendance.js',
  './js/modules/mod-class-mgmt.js',
  './js/modules/mod-staff-sub.js',
  './js/modules/mod-gr.js',
  './js/modules/mod-exam.js',
  './js/modules/mod-result.js',
  './js/modules/mod-finance.js',
  './js/modules/mod-committees.js',
  './js/modules/mod-activities.js',
  './js/modules/mod-omr.js',
  './js/modules/mod-principal.js',
  './js/modules/mod-reports.js',
  './js/modules/mod-setting.js',
  './js/ui-shell.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.allSettled(APP_SHELL.map(function (url) { return cache.add(url); }));
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE_NAME) return caches.delete(k);
        return Promise.resolve();
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  // STRICT BYPASS: Never intercept Supabase Auth, DB REST, Realtime, or Storage
  if (url.hostname.indexOf('supabase.co') !== -1 || url.hostname.indexOf('supabase.in') !== -1) {
    return;
  }

  // Same-origin App Shell -> Network-First (always fresh when online, cached offline)
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req).then(function (networkResp) {
        if (networkResp && networkResp.ok) {
          const clone = networkResp.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
        }
        return networkResp;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          if (cached) return cached;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 503, statusText: 'Offline' });
        });
      })
    );
    return;
  }

  // Static CDN libs & Google Fonts -> Stale-While-Revalidate
  const isCdn = (
    url.hostname.indexOf('fonts.googleapis.com') !== -1 ||
    url.hostname.indexOf('fonts.gstatic.com') !== -1 ||
    url.hostname.indexOf('cdnjs.cloudflare.com') !== -1 ||
    url.hostname.indexOf('cdn.jsdelivr.net') !== -1
  );
  if (isCdn) {
    event.respondWith(
      caches.match(req).then(function (cached) {
        const fetchPromise = fetch(req).then(function (netResp) {
          if (netResp && (netResp.ok || netResp.type === 'opaque')) {
            const clone = netResp.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(req, clone); });
          }
          return netResp;
        }).catch(function () { return cached; });
        return cached || fetchPromise;
      })
    );
  }
});
