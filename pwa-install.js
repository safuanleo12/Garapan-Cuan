/**
 * PWA Lifecycle, Install Prompt (Android/Desktop/iOS), Update Toast & Offline Indicator
 */
(function () {
  "use strict";

  let deferredInstallPrompt = null;
  let swRegistration = null;

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true ||
      document.referrer.includes("android-app://")
    );
  }

  function isIosDevice() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  }

  function isSafariBrowser() {
    const ua = window.navigator.userAgent;
    return /safari/i.test(ua) && !/chrome|crios|fxios|edgios|android/i.test(ua);
  }

  function ensurePwaUiElements() {
    if (document.getElementById("pwaOfflineBanner")) return;

    // 1. Banner Status Offline / Data Cache
    const offlineBanner = document.createElement("div");
    offlineBanner.id = "pwaOfflineBanner";
    offlineBanner.className = "pwa-offline-banner";
    offlineBanner.style.display = "none";
    offlineBanner.innerHTML =
      '<i class="fa-solid fa-wifi-slash me-2"></i>' +
      '<span id="pwaOfflineText">Mode Offline — Menampilkan data tersimpan terakhir</span>';
    document.body.appendChild(offlineBanner);

    // 2. Banner Install Aplikasi (Android / Desktop / iOS)
    const installBanner = document.createElement("div");
    installBanner.id = "pwaInstallBanner";
    installBanner.className = "pwa-install-banner";
    installBanner.style.display = "none";
    installBanner.innerHTML =
      '<div class="d-flex align-items-center gap-2 flex-grow-1 min-w-0">' +
      '  <img src="./icons/icon-192.png" alt="Logo" class="pwa-install-icon">' +
      '  <div class="min-w-0">' +
      '    <div class="fw-bold text-dark" style="font-size:13px;line-height:1.2;">Install Garapan Cuan</div>' +
      '    <div id="pwaInstallSubtext" class="text-muted text-truncate" style="font-size:11px;">Akses lebih cepat seperti aplikasi native</div>' +
      '  </div>' +
      '</div>' +
      '<div class="d-flex align-items-center gap-1 flex-shrink-0">' +
      '  <button type="button" id="btnPwaInstallAction" class="btn btn-success btn-sm fw-bold px-3 rounded-pill" style="font-size:12px;">Install</button>' +
      '  <button type="button" id="btnPwaInstallDismiss" class="btn btn-light btn-sm rounded-circle p-1" title="Tutup" style="width:28px;height:28px;"><i class="fa-solid fa-xmark"></i></button>' +
      '</div>';
    document.body.appendChild(installBanner);

    // 3. Toast Update Versi Baru
    const updateToast = document.createElement("div");
    updateToast.id = "pwaUpdateToast";
    updateToast.className = "pwa-update-toast";
    updateToast.style.display = "none";
    updateToast.innerHTML =
      '<span style="font-size:12.5px;"><i class="fa-solid fa-sparkles text-warning me-1"></i> Versi terbaru PWA siap digunakan</span>' +
      '<button type="button" id="btnPwaReloadNow" class="btn btn-warning btn-sm fw-bold ms-2 py-0 px-2 rounded-pill" style="font-size:11.5px;">Muat Ulang</button>';
    document.body.appendChild(updateToast);

    // Event handlers
    const btnInstall = document.getElementById("btnPwaInstallAction");
    const btnDismiss = document.getElementById("btnPwaInstallDismiss");
    const btnReload = document.getElementById("btnPwaReloadNow");

    if (btnInstall) {
      btnInstall.addEventListener("click", triggerPwaInstall);
    }
    if (btnDismiss) {
      btnDismiss.addEventListener("click", function () {
        installBanner.style.display = "none";
        try {
          sessionStorage.setItem("gc_pwa_install_dismissed", "1");
        } catch (e) {}
      });
    }
    if (btnReload) {
      btnReload.addEventListener("click", function () {
        if (swRegistration && swRegistration.waiting) {
          swRegistration.waiting.postMessage({ type: "SKIP_WAITING" });
        } else {
          window.location.reload();
        }
      });
    }
  }

  function updateSidebarInstallButton(visible) {
    const sidebarBtn = document.getElementById("sidebarBtnInstallPwa");
    if (sidebarBtn) {
      sidebarBtn.style.display = visible ? "flex" : "none";
    }
  }

  function showInstallBanner(isIosGuide) {
    if (isStandaloneMode()) return;
    try {
      if (sessionStorage.getItem("gc_pwa_install_dismissed") === "1") return;
    } catch (e) {}

    ensurePwaUiElements();
    const banner = document.getElementById("pwaInstallBanner");
    const subtext = document.getElementById("pwaInstallSubtext");
    const btnAction = document.getElementById("btnPwaInstallAction");
    if (!banner) return;

    if (isIosGuide) {
      if (subtext) subtext.textContent = "Tap Share (⬆️) lalu pilih 'Add to Home Screen'";
      if (btnAction) btnAction.textContent = "Cara Install";
    } else {
      if (subtext) subtext.textContent = "Pasang di layar utama untuk akses cepat";
      if (btnAction) btnAction.textContent = "Install";
    }
    banner.style.display = "flex";
  }

  async function triggerPwaInstall() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try {
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === "accepted") {
          const banner = document.getElementById("pwaInstallBanner");
          if (banner) banner.style.display = "none";
          updateSidebarInstallButton(false);
        }
      } catch (e) {}
      deferredInstallPrompt = null;
      return;
    }

    if (isIosDevice()) {
      alert(
        "📱 Cara Install GARAPAN CUAN di iPhone / iPad:\n\n" +
        "1. Buka aplikasi ini di browser Safari\n" +
        "2. Ketuk tombol Share (ikon kotak dengan panah ke atas ⬆️) di bagian bawah\n" +
        "3. Gulir ke bawah lalu pilih 'Add to Home Screen' / 'Tambah ke Layar Utama'\n" +
        "4. Ketuk 'Add' / 'Tambah'"
      );
    }
  }

  window.triggerPwaInstall = triggerPwaInstall;

  function updateNetworkIndicator(fromCache, cachedAt) {
    ensurePwaUiElements();
    const banner = document.getElementById("pwaOfflineBanner");
    const textEl = document.getElementById("pwaOfflineText");
    if (!banner || !textEl) return;

    if (!navigator.onLine) {
      textEl.textContent = "Anda sedang offline — Mode lihat data tersimpan";
      banner.style.display = "flex";
    } else if (fromCache) {
      let timeInfo = "";
      if (cachedAt) {
        try {
          const d = new Date(cachedAt);
          timeInfo = " (" + d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) + ")";
        } catch (e) {}
      }
      textEl.textContent = "Menampilkan data cache terakhir" + timeInfo + " — Tap Segarkan saat koneksi stabil";
      banner.style.display = "flex";
    } else {
      banner.style.display = "none";
    }
  }

  // Registrasi Service Worker
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    // Hanya aktifkan di HTTPS atau localhost
    const isSecure = window.location.protocol === "https:" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (!isSecure) return;

    navigator.serviceWorker.register("./sw.js", { scope: "./" })
      .then(function (reg) {
        swRegistration = reg;

        if (reg.waiting) {
          ensurePwaUiElements();
          const toast = document.getElementById("pwaUpdateToast");
          if (toast) toast.style.display = "flex";
        }

        reg.addEventListener("updatefound", function () {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener("statechange", function () {
            if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
              ensurePwaUiElements();
              const toast = document.getElementById("pwaUpdateToast");
              if (toast) toast.style.display = "flex";
            }
          });
        });
      })
      .catch(function (err) {
        console.warn("[PWA] Gagal mendaftarkan Service Worker:", err);
      });

    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    updateSidebarInstallButton(true);
    setTimeout(function () {
      showInstallBanner(false);
    }, 1800);
  });

  window.addEventListener("appinstalled", function () {
    deferredInstallPrompt = null;
    const banner = document.getElementById("pwaInstallBanner");
    if (banner) banner.style.display = "none";
    updateSidebarInstallButton(false);
  });

  window.addEventListener("online", function () {
    updateNetworkIndicator(false);
  });

  window.addEventListener("offline", function () {
    updateNetworkIndicator(true);
  });

  window.addEventListener("gc-pwa-data-source", function (e) {
    const detail = (e && e.detail) || {};
    updateNetworkIndicator(Boolean(detail.fromCache), detail.cachedAt);
  });

  document.addEventListener("DOMContentLoaded", function () {
    ensurePwaUiElements();
    registerServiceWorker();
    updateNetworkIndicator(!navigator.onLine);

    if (isIosDevice() && isSafariBrowser() && !isStandaloneMode()) {
      updateSidebarInstallButton(true);
      setTimeout(function () {
        showInstallBanner(true);
      }, 2500);
    }
  });
})();
