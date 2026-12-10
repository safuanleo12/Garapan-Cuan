/**
 * Service Worker PWA - GARAPAN CUAN 2026 (Live Deploy Shell)
 * Hanya meng-cache shell lokal GitHub Pages.
 * Semua request ke Google Apps Script (script.google.com) TIDAK di-intercept
 * agar perubahan pada Web App langsung tampil otomatis secara real-time di PWA.
 */
const CACHE_NAME = 'garapan-cuan-pwa-shell-v2.0.0';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './pwa-config.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/favicon-16.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        SHELL_ASSETS.map(function (assetUrl) {
          return cache.add(assetUrl).catch(function () {});
        })
      );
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
          .filter(function (key) {
            return key !== CACHE_NAME;
          })
          .map(function (oldKey) {
            return caches.delete(oldKey);
          })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // Jangan intercept request ke Google Apps Script / domain eksternal agar Web App selalu live & auto-update
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-First untuk file shell GitHub Pages
  event.respondWith(
    fetch(req)
      .then(function (networkRes) {
        if (networkRes && networkRes.status === 200) {
          const cloned = networkRes.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(req, cloned).catch(function () {});
          });
        }
        return networkRes;
      })
      .catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
  );
});
