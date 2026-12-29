/**
 * Service Worker PWA Garapan Cuan (Network-First + Bypass GAS Live URL)
 * - Aset shell PWA di-cache agar bisa di-install (A2HS) & tampil cepat.
 * - Request ke script.google.com / googleusercontent.com TIDAK PERNAH di-cache
 *   sehingga setiap perubahan pada Web App Google Apps Script langsung tampil otomatis!
 */
const CACHE_NAME = "garapan-cuan-shell-v3";
const SHELL_ASSETS = [
  "./",
  "./index.html",
  "./config.js",
  "./manifest.json",
  "./offline.html",
  "./icons/favicon.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/logo-splash.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // JANGAN cache Google Apps Script & Googleusercontent agar selalu live auto-update!
  if (
    url.hostname.includes("script.google.com") ||
    url.hostname.includes("googleusercontent.com") ||
    url.hostname.includes("googleapis.com")
  ) {
    return;
  }

  // Hanya tangani file dari origin GitHub Pages ini dengan strategi Network-First
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.status === 200) {
            const clone = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
          return networkRes;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          if (req.mode === "navigate") {
            return caches.match("./offline.html");
          }
          return new Response("Offline", { status: 503, statusText: "Offline" });
        })
    );
  }
});
