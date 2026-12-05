/**
 * Google Apps Script Bridge (Drop-in Polyfill for google.script.run)
 * Menghubungkan PWA (GitHub Pages) ke Web App Deployment Google Apps Script
 * tanpa mengubah atau menghilangkan fitur aplikasi yang sudah ada.
 */
(function () {
  "use strict";

  // Jika sudah berjalan di dalam iframe resmi Google Apps Script, gunakan google.script.run bawaan.
  if (typeof window.google !== "undefined" && window.google.script && window.google.script.run) {
    return;
  }

  const CACHE_KEY_APPDATA = "gc_pwa_cached_appdata_v1";
  const CACHE_KEY_APPDATA_TS = "gc_pwa_cached_appdata_ts_v1";
  const UPLOAD_FUNCTIONS = new Set(["simpanInputBarang", "simpanInputBarcode"]);

  function getConfig() {
    return window.GARAPAN_CUAN_CONFIG || {};
  }

  function getEndpointUrl() {
    const cfg = getConfig();
    return (cfg.GAS_WEBAPP_URL || "").trim();
  }

  function saveOfflineSnapshot(data) {
    try {
      const jsonStr = JSON.stringify(data);
      // Simpan ke Cache API agar tidak terhapus oleh localStorage.clear() atau limit 5MB localStorage
      if ("caches" in window) {
        caches.open("gc-appdata-snapshot-v1").then(function (cache) {
          const resp = new Response(jsonStr, {
            headers: {
              "Content-Type": "application/json",
              "X-Cached-At": new Date().toISOString()
            }
          });
          cache.put("./__appdata_snapshot__", resp);
        }).catch(function () {});
      }
      sessionStorage.setItem(CACHE_KEY_APPDATA_TS, new Date().toISOString());
    } catch (e) {
      // Abaikan jika storage penuh
    }
  }

  async function loadOfflineSnapshot() {
    try {
      if ("caches" in window) {
        const cache = await caches.open("gc-appdata-snapshot-v1");
        const match = await cache.match("./__appdata_snapshot__");
        if (match) {
          const cachedAt = match.headers.get("X-Cached-At") || "";
          const data = await match.json();
          return { data: data, cachedAt: cachedAt };
        }
      }
    } catch (e) {
      // Abaikan error cache
    }
    return null;
  }

  function clearOfflineSnapshot() {
    try {
      if ("caches" in window) {
        caches.delete("gc-appdata-snapshot-v1").catch(function () {});
      }
      localStorage.removeItem(CACHE_KEY_APPDATA);
      sessionStorage.removeItem(CACHE_KEY_APPDATA_TS);
    } catch (e) {}
  }

  // Ekspos helper agar logout bisa membersihkan snapshot offline dengan aman
  window.GC_PWA_BRIDGE = {
    isExternalPwa: true,
    getEndpointUrl: getEndpointUrl,
    clearOfflineSnapshot: clearOfflineSnapshot,
    loadOfflineSnapshot: loadOfflineSnapshot
  };

  function dispatchOfflineBanner(isFromCache, cachedAt) {
    window.dispatchEvent(new CustomEvent("gc-pwa-data-source", {
      detail: { fromCache: isFromCache, cachedAt: cachedAt || "" }
    }));
  }

  async function invokeGasFunction(fnName, args) {
    const url = getEndpointUrl();
    if (!url) {
      throw new Error("URL Deployment Google Apps Script belum diatur di pwa-config.js.");
    }

    if (!navigator.onLine) {
      if (fnName === "getAppData") {
        const snap = await loadOfflineSnapshot();
        if (snap && snap.data) {
          dispatchOfflineBanner(true, snap.cachedAt);
          return snap.data;
        }
      }
      if (fnName === "checkFonnteStatusServer") {
        return { connected: false, offline: true };
      }
      throw new Error("Anda sedang offline. Sambungkan ke internet untuk menghubungi server Google Sheets.");
    }

    const cfg = getConfig();
    const timeoutMs = UPLOAD_FUNCTIONS.has(fnName)
      ? (cfg.UPLOAD_TIMEOUT_MS || 60000)
      : (cfg.REQUEST_TIMEOUT_MS || 35000);

    const controller = new AbortController();
    const timer = setTimeout(function () {
      controller.abort();
    }, timeoutMs);

    try {
      // Menggunakan text/plain;charset=utf-8 agar menjadi CORS simple request
      // sehingga tidak memicu OPTIONS preflight yang ditolak Google Apps Script.
      const response = await fetch(url, {
        method: "POST",
        redirect: "follow",
        headers: {
          "Content-Type": "text/plain;charset=utf-8"
        },
        body: JSON.stringify({
          _pwaApi: true,
          fn: fnName,
          args: args || []
        }),
        signal: controller.signal
      });

      clearTimeout(timer);

      const rawText = await response.text();
      let parsed = null;

      try {
        parsed = JSON.parse(rawText);
      } catch (parseErr) {
        if (rawText && (rawText.includes("accounts.google.com") || rawText.includes("ServiceLogin"))) {
          throw new Error(
            "Akses Web App Google Apps Script belum publik. Pastikan di Apps Script -> Deploy -> Kelola deployment, " +
            "'Yang memiliki akses' diatur ke 'Siapa saja (Anyone)'."
          );
        }
        throw new Error(
          "Respon server bukan JSON valid (HTTP " + response.status + "). " +
          "Pastikan Code.gs sudah diperbarui dengan versi PWA API dan di-deploy ulang."
        );
      }

      // Deteksi otomatis jika pengguna belum memperbarui Code.gs di deployment /exec lama
      if (parsed && parsed.status === false && parsed.message === "No payload") {
        throw new Error(
          "Deployment Google Apps Script Anda masih menggunakan Code.gs versi lama (belum mendukung PWA API). " +
          "Silakan salin isi file Code_PWA.gs ke Apps Script lalu pilih Deploy -> Kelola deployment -> Edit -> Versi baru."
        );
      }

      if (parsed && parsed.ok === true) {
        if (fnName === "getAppData" && parsed.data) {
          saveOfflineSnapshot(parsed.data);
          dispatchOfflineBanner(false, new Date().toISOString());
        }
        return parsed.data;
      }

      if (parsed && parsed.ok === false) {
        throw new Error(parsed.error || "Terjadi kesalahan di server Google Apps Script.");
      }

      throw new Error("Format respon server tidak dikenali.");
    } catch (err) {
      clearTimeout(timer);

      if (err && err.name === "AbortError") {
        throw new Error("Waktu koneksi ke server Google Apps Script habis. Periksa koneksi internet dan coba lagi.");
      }

      // Fallback ke data offline jika getAppData gagal karena gangguan jaringan
      if (fnName === "getAppData") {
        const snap = await loadOfflineSnapshot();
        if (snap && snap.data) {
          dispatchOfflineBanner(true, snap.cachedAt);
          return snap.data;
        }
      }

      throw err;
    }
  }

  function createRunner(successHandler, failureHandler, userObject) {
    return new Proxy({}, {
      get: function (_target, prop) {
        if (prop === "withSuccessHandler") {
          return function (fn) {
            return createRunner(fn, failureHandler, userObject);
          };
        }
        if (prop === "withFailureHandler") {
          return function (fn) {
            return createRunner(successHandler, fn, userObject);
          };
        }
        if (prop === "withUserObject") {
          return function (obj) {
            return createRunner(successHandler, failureHandler, obj);
          };
        }
        if (typeof prop === "symbol" || prop === "then") {
          return undefined;
        }

        // Pemanggilan fungsi server Google Apps Script
        return function () {
          const args = Array.prototype.slice.call(arguments);
          invokeGasFunction(String(prop), args)
            .then(function (result) {
              if (typeof successHandler === "function") {
                successHandler(result, userObject);
              }
            })
            .catch(function (error) {
              if (typeof failureHandler === "function") {
                failureHandler(error, userObject);
              } else {
                console.error("[GAS PWA Bridge] Error pada " + String(prop) + ":", error);
                alert("❌ Gagal menghubungi server (" + String(prop) + "): " + (error && error.message ? error.message : error));
              }
            });
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = createRunner(null, null, null);
})();
