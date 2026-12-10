# GARAPAN CUAN 2026 — Auto-Updating PWA (GitHub Pages + Google Apps Script)

Progressive Web App (PWA) untuk **GARAPAN CUAN 2026** yang di-host di GitHub Pages dan memuat langsung URL hasil deploy **Google Apps Script Web App**.

Dengan arsitektur ini, **setiap kali Anda mengubah `app.html` atau `Code.gs` di Google Apps Script lalu melakukan Deploy (Versi Baru pada deployment yang sama), tampilan dan fitur PWA di HP maupun PC akan otomatis ikut ter-update tanpa perlu mengubah file di GitHub lagi.**

---

## Struktur File

- `index.html` — Shell PWA full-screen (`<iframe>` langsung ke link deploy Google Apps Script), splash screen, banner install Android/iOS/Desktop, dan deteksi offline/online otomatis
- `pwa-config.js` — Konfigurasi terpusat untuk `GAS_WEBAPP_URL`
- `manifest.json` — Manifest PWA (nama aplikasi, warna tema, mode `standalone`, shortcuts, dan ikon)
- `sw.js` — Service Worker khusus shell GitHub Pages (tidak meng-cache domain `script.google.com` agar Web App selalu real-time & otomatis ter-update)
- `icons/` — Paket ikon PWA lengkap (`192x192`, `512x512`, `maskable`, `apple-touch-icon`, `favicon`)
- `.nojekyll` — Memastikan GitHub Pages menyajikan seluruh file apa adanya

---

## URL Web App yang Terhubung

```text
https://script.google.com/macros/s/AKfycbzTJh_jsrrSSl6Skc8Y3oK5zL8d2DrPkkgtSAiXDk6mWhWFhIJSYTYf2WyLtA-I3VuZ3w/exec
```

Pastikan pada `Code.gs` di Google Apps Script fungsi `doGet` tetap menggunakan:

```javascript
.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
```

*(Sudah aktif pada `Code.gs` Anda.)*

---

## Cara Update Web App agar PWA Otomatis Ter-update

1. Edit `app.html` atau `Code.gs` di Google Apps Script lalu **Simpan**.
2. Klik **Deploy** → **Kelola deployment (Manage deployments)**.
3. Klik ikon **Edit (Pensil)** pada deployment yang sudah aktif.
4. Pada kolom **Versi (Version)**, pilih **Versi baru (New version)** — *jangan buat deployment baru agar URL `/exec` tetap sama*.
5. Klik **Deploy**.
6. Buka ulang aplikasi PWA **Garapan Cuan** — perubahan langsung muncul otomatis!

> **Jika suatu saat Anda membuat URL Deployment baru:** cukup ganti URL pada `pwa-config.js` (dan atribut `src` / `DEFAULT_GAS_URL` di `index.html`), lalu commit & push ke GitHub.

---

## Cara Install PWA di Perangkat

- **Android (Chrome / Edge)**: Buka `https://safuanleo12.github.io/Garapan-Cuan/` → ketuk tombol **Install** pada banner bawah, atau menu titik tiga (`⋮`) → **Install app / Tambahkan ke layar utama**.
- **iPhone / iPad (Safari)**: Buka link GitHub Pages di **Safari** → ketuk tombol **Bagikan (Share)** → pilih **Tambah ke Layar Utama (Add to Home Screen)** → **Tambah**.
- **Laptop / PC (Chrome / Edge)**: Klik ikon **Install** di ujung kanan address bar browser.
