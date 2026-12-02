# Mutabaah Amal — Frontend (GitHub Pages) · v2.1

Sistem checklist amalan harian & analitik konsistensi untuk kumpulan (±100 ahli).
Frontend statik (HTML/CSS/JavaScript tulen) yang berkomunikasi dengan **Google Apps Script REST API** melalui `fetch()`.

```
index.html              ← halaman tunggal (SPA)
sw.js                   ← service worker: kulit aplikasi disimpan dalam peranti (buka serta-merta)
css/style.css           ← sistem reka bentuk (ungu, mod gelap, mobile-first)
js/config.js            ← ⚠️ ISI GAS_URL di sini sebelum deploy
js/core.js              ← utiliti, ikon, analitik, carta SVG, modal/toast, jalur kemajuan
js/api.js               ← fetch ke Apps Script + sync optimistic
js/admin.js             ← halaman admin (cache peranti + kemas kini latar)
js/app.js               ← log masuk, navigasi memo, halaman ahli, permulaan
favicon.svg · manifest.webmanifest · .nojekyll
```

**Backend** (`Kode.gs`) tidak disimpan dalam repository ini — ia ditampal terus ke editor Apps Script.

Panduan penuh: lihat `PANDUAN-INSTALASI.md`.

## Kemas kini selepas mengubah fail

```bash
git add .
git commit -m "Penerangan perubahan"
git push
```

Jika mengubah `css/` atau `js/`, naikkan nombor versi di **dua tempat** dengan nombor yang sama (contoh `2.1.0` → `2.1.1`):

1. `index.html` — semua `?v=2.1.0`
2. `sw.js` — `const VERSI = '2.1.0';`

Pengguna yang sedang membuka aplikasi akan nampak toast **"Versi baharu tersedia"** dengan butang **Muat semula**.
