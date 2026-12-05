/**
 * Service Worker PWA - GARAPAN CUAN 2026
 * Menggunakan path relatif agar kompatibel penuh di GitHub Pages (baik root maupun subpath repo).
 */
const SW_VERSION = "gc-pwa-v1.0.3";
const APP_SHELL_CACHE = SW_VERSION + "-shell";
const CDN_CACHE = SW_VERSION + "-cdn";

const APP_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.json",
  "./pwa-config.js",
  "./gas-bridge.js",
  "./pwa-install.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png",
  "./icons/favicon-16.png"
];

const CDN_ASSETS = [
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css",
  "https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
  "https://cdn.jsdelivr.net/npm/chart.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js"
];

const BYPASS_HOSTS = [
  "script.google.com",
  "script.googleusercontent.com",
  "api.fonnte.com",
  "drive.google.com",
  "lh3.googleusercontent.com"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    Promise.all([
      caches.open(APP_SHELL_CACHE).then(function (cache) {
        return Promise.allSettled(
          APP_SHELL_ASSETS.map(function (url) {
            return cache.add(url).catch(function () {});
          })
        );
      }),
      caches.open(CDN_CACHE).then(function (cache) {
        return Promise.allSettled(
          CDN_ASSETS.map(function (url) {
            return cache.add(url).catch(function () {});
          })
        );
      })
    ]).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  const validCaches = new Set([APP_SHELL_CACHE, CDN_CACHE, "gc-appdata-snapshot-v1"]);
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          if (!validCaches.has(key)) {
            return caches.delete(key);
          }
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", function (event) {
  const req = event.request;

  // Jangan pernah intercept POST/PUT/DELETE atau API Google Apps Script / Fonnte
  if (req.method !== "GET") return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  if (BYPASS_HOSTS.some(function (host) { return url.hostname === host || url.hostname.endsWith("." + host); })) {
    return;
  }

  // Navigasi halaman (HTML): Network-First agar update GitHub Pages selalu cepat masuk
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(function (networkResp) {
          if (networkResp && networkResp.ok) {
            const copy = networkResp.clone();
            caches.open(APP_SHELL_CACHE).then(function (cache) {
              cache.put("./index.html", copy);
            });
          }
          return networkResp;
        })
        .catch(function () {
          return caches.match("./index.html").then(function (cached) {
            return cached || caches.match("./offline.html");
          });
        })
    );
    return;
  }

  // File internal PWA (same-origin): Network-First dengan fallback cache
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then(function (networkResp) {
          if (networkResp && networkResp.ok) {
            const copy = networkResp.clone();
            caches.open(APP_SHELL_CACHE).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return networkResp;
        })
        .catch(function () {
          return caches.match(req);
        })
    );
    return;
  }

  // Aset CDN (Bootstrap, FontAwesome, Chart.js, jsPDF, Webfonts): Cache-First + refresh latar belakang
  event.respondWith(
    caches.match(req).then(function (cached) {
      const fetchPromise = fetch(req)
        .then(function (networkResp) {
          if (networkResp && (networkResp.ok || networkResp.type === "opaque")) {
            const copy = networkResp.clone();
            caches.open(CDN_CACHE).then(function (cache) {
              cache.put(req, copy);
            });
          }
          return networkResp;
        })
        .catch(function () {
          return cached;
        });

      return cached || fetchPromise;
    })
  );
});
