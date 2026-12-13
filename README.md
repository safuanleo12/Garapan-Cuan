# GARAPAN CUAN 2026 — Progressive Web App (PWA) via GitHub Pages

Versi **PWA (Progressive Web App)** lengkap dari Web App **GARAPAN CUAN 2026** tanpa menghilangkan satu pun fitur bawaan:
- ✅ Login & Hak Akses (`Owner`, `Admin`, `Viewer`) + Auto-Logout 5 menit
- ✅ Dashboard Analisis Transaksi, KPI Detail Modal, Filter Bulan & Partner, Grafik Tren & Brand, serta **Export PDF**
- ✅ Stok & Buyback (Ready / Hold / Sold), Input Barang + Upload Foto Invoice ke Google Drive, Input Barcode + Upload Foto Barcode ke Google Drive, Kalkulator Cuan & Saran Harga Buyback, Edit Transaksi, Batal, Toggle Hold/Stok
- ✅ Finance / Salary (Grafik Bulanan, Filter Tahun, Input, Edit, Hapus)
- ✅ Tips & Lain-Lain (Filter Bulan, Input, Hapus)
- ✅ Readme Guide & Indikator Status WhatsApp Fonnte
- ✅ **Fitur Baru PWA**: Installable ke Home Screen (Android, iOS, Desktop), Ikon Custom (termasuk Maskable & Apple Touch Icon), App Shortcuts, Cache Shell Offline + Snapshot Data Terakhir saat Offline, Notifikasi Update Otomatis.

---

## Struktur File

### 1. Folder GitHub Pages (`garapan-cuan-pwa/`)
Upload seluruh isi folder ini ke repository GitHub Anda:
- `index.html` — Aplikasi utama Garapan Cuan lengkap + integrasi PWA
- `manifest.json` — Manifest PWA (ikon, warna tema, mode standalone, shortcuts)
- `sw.js` — Service Worker untuk caching aplikasi & dukungan offline
- `pwa-config.js` — Konfigurasi URL Deployment Google Apps Script
- `gas-bridge.js` — Jembatan pengganti `google.script.run` agar berjalan mulus di GitHub Pages (anti-CORS)
- `pwa-install.js` — Banner install Android/iOS/Desktop, indikator offline, dan toast update versi baru
- `offline.html` — Halaman fallback saat dibuka pertama kali tanpa internet
- `icons/` — Paket ikon PWA lengkap (`192x192`, `512x512`, `maskable`, `apple-touch-icon`, `favicon`)
- `.nojekyll` & `.github/workflows/deploy-pages.yml` — Konfigurasi siap pakai untuk GitHub Pages

### 2. Backend Google Apps Script (`Code_PWA.gs`)
File `Code_PWA.gs` diletakkan **di luar folder repo GitHub Pages** agar token Fonnte & Gemini API Key Anda tidak ikut terpublikasi ke GitHub publik.

---

## Langkah 1 — Update Backend Google Apps Script (Wajib 1x)

Karena PWA berjalan di domain GitHub Pages (bukan di iframe `script.google.com`), `Code.gs` perlu penambahan router PWA API di `doPost` agar menerima panggilan data dari GitHub Pages **tanpa mengganggu Webhook WhatsApp Fonnte & tab `LOG_WA`**.

1. Buka Google Spreadsheet Anda → menu **Ekstensi (Extensions)** → **Apps Script**.
2. Buka file `Code.gs`, ganti isinya dengan seluruh kode dari file **`Code_PWA.gs`**, lalu klik **Simpan (Ctrl+S)**.
3. Klik **Deploy** → **Kelola deployment (Manage deployments)**.
4. Klik ikon **Pensil (Edit)** pada deployment aktif Anda (`AKfycbzTJh_jsrrSSl6Skc8Y3oK5zL8d2DrPkkgtSAiXDk6mWhWFhIJSYTYf2WyLtA-I3VuZ3w`).
5. Pada kolom **Versi (Version)**, pilih **Versi baru (New version)** *(penting: JANGAN buat deployment baru agar URL `/exec` tetap sama!)*.
6. Pastikan pengaturan akses:
   - **Jalankan sebagai (Execute as)**: `Saya (Me)`
   - **Yang memiliki akses (Who has access)**: `Siapa saja (Anyone)`
7. Klik **Deploy**.

> **Tes cepat backend**: Buka link di browser:
> `https://script.google.com/macros/s/AKfycbzTJh_jsrrSSl6Skc8Y3oK5zL8d2DrPkkgtSAiXDk6mWhWFhIJSYTYf2WyLtA-I3VuZ3w/exec?action=ping`
> Jika muncul `{"ok":true,"pwaApi":true,"app":"GARAPAN CUAN",...}`, berarti backend PWA sudah siap!

---

## Langkah 2 — Publish ke GitHub Pages

### Cara A: Via Website GitHub (Tanpa Terminal)
1. Buat repository baru di GitHub (misalnya `garapan-cuan-pwa`) dengan visibility **Public** *(atau Private jika memakai GitHub Pro)*.
2. Upload seluruh isi folder `garapan-cuan-pwa/` (termasuk folder `icons/` dan file `.nojekyll`).
3. Masuk ke menu **Settings** → **Pages**.
4. Pada **Build and deployment → Source**:
   - Pilih **Deploy from a branch** → Branch `main` → Folder `/ (root)` → klik **Save**, **ATAU**
   - Pilih **GitHub Actions** (workflow `.github/workflows/deploy-pages.yml` sudah tersedia otomatis).
5. Tunggu 1–2 menit, lalu buka URL GitHub Pages Anda: `https://<username-github>.github.io/<nama-repo>/`.

### Cara B: Via Git CLI
```bash
cd garapan-cuan-pwa
git init
git branch -M main
git add .
git commit -m "Deploy Garapan Cuan 2026 PWA"
git remote add origin https://github.com/<USERNAME>/<NAMA-REPO>.git
git push -u origin main
```

---

## Langkah 3 — Cara Install PWA di Perangkat

- **Android (Chrome / Edge)**: Buka link GitHub Pages → ketuk tombol **Install** pada banner yang muncul di bawah layar, atau ketuk menu titik tiga (`⋮`) → **Tambahkan ke layar utama / Install app**.
- **iPhone / iPad (Safari)**: Buka link GitHub Pages di **Safari** → ketuk tombol **Share** (`⬆️`) → pilih **Add to Home Screen / Tambah ke Layar Utama** → **Add**.
- **Laptop / PC (Chrome / Edge)**: Klik tombol **Install Aplikasi** di sidebar kiri atau ikon install di sebelah kanan address bar browser.

---

## Mengganti URL Deployment di Masa Depan

Jika suatu saat Anda membuat URL deployment Google Apps Script baru, cukup edit 1 baris pada file `pwa-config.js`:
```js
GAS_WEBAPP_URL: "https://script.google.com/macros/s/URL_BARU_ANDA/exec",
```
Lalu commit & push ke GitHub — PWA akan otomatis memperbarui dirinya.
