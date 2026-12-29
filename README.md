# Garapan Cuan — GitHub Pages PWA (Auto-Update Live)

Paket PWA ini dirancang agar **otomatis mengikuti setiap perubahan** pada Web App Google Apps Script Anda tanpa perlu mengunggah ulang kode ke GitHub.

## Cara Kerja Auto-Update
- `index.html` memuat langsung URL Deployment Google Apps Script yang diatur di `config.js` secara *live* dengan parameter anti-cache (`?_v=<timestamp>`).
- `sw.js` (Service Worker) menerapkan strategi *Network-First* dan **tidak pernah meng-cache** domain `script.google.com` / `googleusercontent.com`.
- Saat Anda mengubah `app.html` atau `Code.gs` di Google Apps Script lalu klik **Deploy → Manage deployments → Edit (ikon pensil) → New version → Deploy**, maka PWA di semua HP langsung menampilkan versi terbaru secara otomatis!

## Cara Deploy ke GitHub Pages
1. Ekstrak seluruh isi file ZIP ini.
2. Buat repository baru di GitHub (misalnya `garapan-cuan-pwa`), pilih **Public**.
3. Upload seluruh file hasil ekstrak (`index.html`, `config.js`, `manifest.json`, `sw.js`, `offline.html`, `.nojekyll`, `README.md`, dan folder `icons/`) ke root repository (branch `main`).
4. Buka **Settings → Pages → Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **`main`** / **`/ (root)`** → klik **Save**.
5. Tunggu 1–2 menit hingga muncul link `https://<username>.github.io/garapan-cuan-pwa/`.
6. Buka link tersebut di Chrome (Android) atau Safari (iPhone), lalu klik **Install / Tambah ke Layar Utama**.

## Mengubah Link Deployment (Opsional)
Jika suatu saat Anda membuat **Deployment ID baru**, cukup buka file `config.js` dan ganti nilai `GAS_DEPLOYMENT_URL`.
