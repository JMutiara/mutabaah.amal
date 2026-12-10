# Mutabaah Amal v2.3 — Panduan Instalasi
### Backend: Google Apps Script (REST API) · Frontend: GitHub Pages

```
┌──────────────────────────────┐        fetch() POST text/plain        ┌──────────────────────────────┐
│  FRONTEND — GitHub Pages      │  ───────────────────────────────────▶ │  BACKEND — Google Apps Script │
│  https://NAMA.github.io/...   │   {"action","token","data"}  (JSON)   │  Kode.gs  doGet / doPost      │
│  index.html · css/ · js/      │ ◀───────────────────────────────────  │  Sheets · Drive · Gmail       │
└──────────────────────────────┘          {"success","data"}            └──────────────────────────────┘
```

Anda menerima **3 jenis fail**:

| Fail | Ke mana |
|---|---|
| `Kode.gs` (+ `appsscript.json` pilihan) | Ditampal ke **editor Apps Script** — JANGAN dimuat naik ke GitHub |
| `mutabaah-amal.zip` | Diekstrak → folder itu dimuat naik ke **GitHub Pages** |
| `PANDUAN-INSTALASI.md` | Panduan ini (salinan juga ada dalam ZIP) |

---

## ✅❌ Naik taraf v2.2 → v2.3 (tanda ✓ Dibuat / ✗ Tidak dibuat + analisis)

Ciri baharu: setiap amalan kini boleh ditanda **✓ Dibuat** atau **✗ Tidak dibuat**, dan semua halaman analisis memaparkan pecahan Dibuat / Tidak dibuat / Belum ditanda. Kelajuan, zon masa dan data sedia ada kekal sama.

1. **Backend:** buka projek Apps Script → `Kode` → Ctrl+A → tampal **`Kode.gs` v2.3** → Simpan → **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. URL `/exec` kekal sama.
   - **Tidak perlu** menjalankan apa-apa fungsi. Kali pertama aplikasi dibuka, backend menambah sendiri lajur **Status** pada sheet `Log_<tahun>`, **sekali sahaja**. Semua rekod lama dikira **✓ Dibuat** dan tiada data yang diubah.
2. **Frontend:** ekstrak ZIP baharu → salin **`GAS_URL` lama** anda ke `js/config.js` yang baharu → salin semua fail ke folder repo `mutabaah-amal` anda (timpa fail lama) → push:
   ```bash
   git add .
   git commit -m "v2.3 - tanda ✓ dibuat / ✗ tidak dibuat"
   git push
   ```
3. **Semak:** `URL_EXEC?action=ping` → `"versi":"2.3.0"`. Buka laman → tekan **Ctrl+Shift+R** sekali (atau klik **Muat semula** pada toast "Versi baharu tersedia").

**Cara menanda (Tanda Harian):**

| Tindakan | Hasil |
|---|---|
| Ketik baris amalan (atau kotak di kiri) | **✓ Dibuat** — kotak ungu ✓. Ketik lagi = kosong semula |
| Tekan butang **✗ Tidak** di hujung baris | **✗ Tidak dibuat** — kotak merah ✗. Tekan lagi = kosong semula |
| Ketik baris yang bertanda ✗ | Bertukar terus ke ✓ Dibuat |
| **Tanda baki … sebagai Tidak dibuat** (dalam ringkasan harian) | Semua amalan yang belum ditanda pada hari itu menjadi ✗ sekali gus. Toast **Batal** muncul selama 6 saat |

Semua tanda dipapar serta-merta dan disimpan di latar seperti sebelum ini. Jika rangkaian terputus, tanda kekal dalam peranti dan dihantar semula secara automatik.

**Analisis baharu:**

| Halaman | Yang ditambah |
|---|---|
| **Analisis Saya** | Kad *Dibuat vs Tidak Dibuat* (bar bertindan, bilangan & %, kelengkapan penandaan, hari lengkap ditanda). Kad *Amalan Paling Kerap Ditinggalkan* (5 teratas) bersama corak ✗ mengikut hari dalam minggu. *Prestasi Mengikut Amalan* kini dipapar sebagai bar ✓/✗/belum. *Sejarah* ada tapisan status dan lajur Status 3 keadaan. Eksport CSV turut menyertakan status |
| **Dashboard (admin)** | Kad pecahan kumpulan dan amalan paling kerap ditinggalkan (ikut tapisan Semua/Lelaki/Perempuan & tempoh). Bilangan ✗ pada setiap amalan. Lajur **✓ / ✗** dalam Jadual Prestasi Ahli (boleh disusun). CSV turut menyertakan Tidak dibuat, Belum ditanda dan Kelengkapan |
| **Analisis Individu** | Kad yang sama untuk ahli yang dipilih, serta bilangan ✗ bagi setiap amalan |
| **Laporan (Sheets/PDF/CSV)** | Lajur ✓ Dibuat, ✗ Tidak dibuat, Belum ditanda dan Kelengkapan. Matriks harian individu menggunakan ✓ / ✗. Data mentah ada lajur Status |
| **Emel mingguan** | Ringkasan "✓ dibuat · ✗ tidak dibuat" |

> **Peratus prestasi tidak berubah:** peratus = ✓ dibuat ÷ peluang (hari × amalan aktif). ✗ dan "belum ditanda" sama-sama tidak menambah peratus. Beza kedua-duanya ditunjukkan sebagai **kelengkapan penandaan** = (✓ + ✗) ÷ peluang, iaitu sejauh mana ahli mengisi rekod dengan lengkap.

---

## 🕒 Naik taraf v2.1 → v2.2 (zon masa Africa/Cairo)

Hanya zon masa yang diubah: tarikh "hari ini" dan semua masa yang direkod kini ikut **waktu Kaherah** (termasuk waktu musim panas Mesir, secara automatik). Kelajuan, rupa, menu dan data kekal sama.

1. **Backend:** buka projek Apps Script → `Kode` → Ctrl+A → tampal **`Kode.gs` v2.2** → Simpan.
   - *(Disyorkan)* ⚙️ **Project Settings** → **Time zone** → pilih **Cairo** (GMT+02:00). Atau buka `appsscript.json` dan tukar `"timeZone"` kepada `"Africa/Cairo"`.
   - **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. URL `/exec` kekal sama.
   - **Tidak perlu** menjalankan apa-apa fungsi. Kali pertama aplikasi dibuka, backend menukar sendiri **sekali sahaja**: Tetapan › Zon Masa, zon masa Google Sheets, dan jadual emel mingguan & sandaran (kini ikut jam Kaherah).
2. **Frontend:** ekstrak ZIP baharu → salin **`GAS_URL` lama** anda ke `js/config.js` yang baharu → salin semua fail ke folder repo `mutabaah-amal` anda (timpa fail lama) → push:
   ```bash
   git add .
   git commit -m "v2.2 - zon masa Africa/Cairo"
   git push
   ```
3. **Semak:** `URL_EXEC?action=ping` → `"versi":"2.2.0"`. Dalam aplikasi: **Tetapan › Zon Masa** = `Africa/Cairo`, dan **Tanda Harian** menunjukkan tarikh hari ini di Mesir.

> **Rekod lama:** cap masa yang direkod sebelum naik taraf kekal dalam waktu Malaysia seperti asalnya. Tarikh setiap amalan tidak terjejas.
> Zon masa boleh ditukar bila-bila masa di **Tetapan › Zon Masa** (nama zon IANA, contohnya `Africa/Cairo`). Pilihan anda tidak akan ditimpa.

---

## ⚡ Naik taraf v2.0 → v2.1 (kelajuan sahaja)

Hanya kelajuan antara muka yang diubah. Data, rupa, menu dan URL kekal sama. Jika anda **belum** memasang v2.0, abaikan bahagian ini dan mulakan di Bahagian A.

1. **Backend:** buka projek Apps Script → `Kode` → Ctrl+A → tampal **`Kode.gs` v2.1** → Simpan → **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. URL `/exec` kekal. *(Tidak perlu jalankan `setupAppEnvironment` semula.)*
2. **Frontend:** ekstrak ZIP baharu → salin **`GAS_URL` lama** anda ke `js/config.js` yang baharu → salin semua fail ke folder repo `mutabaah-amal` anda (timpa fail lama; fail baharu `sw.js` mesti ikut) → push:
   ```bash
   git add .
   git commit -m "v2.1 - antara muka lebih pantas"
   git push
   ```
3. Buka laman → tekan **Ctrl+Shift+R** sekali. Uji backend: `URL_EXEC?action=ping` → `"versi":"2.1.0"`.

**Apa yang lebih pantas (diuji dengan kelewatan pelayan 1.2 saat):**

| Tindakan | v2.0 | v2.1 |
|---|---|---|
| Buka Laporan / Tetapan / Analisis Individu kali pertama | 1.2–1.6 s (spinner) | serta-merta |
| Tukar ahli dalam Analisis Individu | ±1.3 s | serta-merta |
| Tapis dashboard Lelaki/Perempuan, tukar bulan | ±1.3 s | serta-merta |
| Tambah/ubah amalan, ubah ahli, simpan profil & tetapan | menunggu pelayan | serta-merta (disahkan di latar) |
| Jana laporan | butang terkunci | serta-merta; fail muncul apabila siap |
| Buka semula aplikasi | ±1.3 s | ±0.3 s (kulit aplikasi disimpan dalam peranti) |
| Bilangan panggilan pelayan (satu sesi admin biasa) | 16 | 9 |

---

## BAHAGIAN A — Backend (Google Apps Script)

### A1. Jika anda SUDAH memasang versi 1 (aplikasi lama dengan Index.html)

Data kekal — tiada migrasi data diperlukan. Gunakan **projek Apps Script yang sama**:

1. Buka projek Mutabaah Amal di https://script.google.com
2. **Padam** fail `Index`, `Stylesheet` dan `JavaScript` (klik ⋮ di sebelah nama fail → Delete).
3. Buka `Kode` → pilih semua (Ctrl+A) → tampal kandungan **`Kode.gs` v2** → Simpan (Ctrl+S).
4. Pilih fungsi **`setupAppEnvironment`** → **▶ Run**. (Selamat dijalankan semula: data, admin dan rahsia TIDAK ditimpa; hanya menambah sheet `AppConfig`.)
5. **Deploy → Manage deployments** → klik ✏️ (Edit) → **Version: New version** → pastikan **Who has access: Anyone** → **Deploy**. URL `/exec` kekal sama.
6. Lompat ke **Bahagian B**.

> Ahli perlu log masuk semula **sekali** di alamat GitHub Pages yang baharu (sesi lama tersimpan di domain lama).

### A2. Pemasangan baharu

1. Buka **https://script.google.com** → **Projek Baharu** → namakan "Mutabaah Amal".
2. Namakan semula `Code.gs` → **`Kode`**, tampal seluruh kandungan **`Kode.gs`**, Simpan.
3. *(Disyorkan, untuk zon masa Mesir — Africa/Cairo)* ⚙️ **Project Settings** → tandakan **Show "appsscript.json"** → buka `appsscript.json` → tampal kandungan fail `appsscript.json`.
4. Pilih **`setupAppEnvironment`** → **▶ Run** → **Review permissions** → benarkan Drive, Sheets, Gmail.
5. Buka **Execution log** dan **catat kata laluan admin** (dipapar sekali sahaja):
   ```
   Nama panggilan : admin
   Kata laluan    : XXXXXXXXXXXX
   ```
6. **Deploy → New deployment** → ⚙️ **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone** ← wajib (bukan "Anyone with Google account"), jika tidak, frontend akan menerima halaman log masuk Google dan bukan JSON
   - **Deploy** → **salin URL Web app** (berakhir dengan `/exec`)
7. *(Pilihan)* Jalankan **`janaDataDemo()`** untuk 24 ahli demo (kata laluan `demo12345`) dan **`buangDataDemo()`** selepas mencuba.

### A3. Uji backend terus dari pelayar

Buka di tab baharu: `URL_EXEC_ANDA?action=ping` → mesti nampak
```json
{"success":true,"data":{"app":"Mutabaah Amal","versi":"2.3.0",...},"message":"pong"}
```
Jika nampak halaman log masuk Google → akses deployment bukan "Anyone". Ulang A2 langkah 6.

---

## BAHAGIAN B — Isi URL backend dalam frontend

1. **Ekstrak** `mutabaah-amal.zip`. Hasilnya satu folder bernama **`mutabaah-amal`** yang terus mengandungi:
   ```
   mutabaah-amal\
   ├── index.html          ← mesti berada di sini (akar)
   ├── README.md
   ├── PANDUAN-INSTALASI.md
   ├── favicon.svg
   ├── manifest.webmanifest
   ├── sw.js               ← service worker (aplikasi dibuka serta-merta)
   ├── css\style.css
   └── js\config.js, core.js, api.js, admin.js, app.js
   ```
   > ⚠️ Jika selepas ekstrak anda nampak `mutabaah-amal\mutabaah-amal\index.html` (dua lapis), gunakan folder **dalam** — iaitu folder yang **terus** mengandungi `index.html`.
2. Buka **`js\config.js`** dengan Notepad / VS Code. Ganti baris:
   ```js
   GAS_URL: 'https://script.google.com/macros/s/GANTI_DENGAN_ID_DEPLOYMENT/exec',
   ```
   dengan URL `/exec` anda (kekalkan tanda petik `'...'`). Simpan.

> Selagi `GAS_URL` belum diisi, skrin log masuk akan memaparkan amaran biru "Konfigurasi belum lengkap".
> URL `/exec` **bukan rahsia** — keselamatan dijaga oleh kata laluan, token sesi dan semakan peranan di pelayan.

---

## BAHAGIAN C — Deploy ke GitHub Pages (melalui terminal)

> Jangan guna butang "Upload files" di laman GitHub — ia meratakan folder `css/` dan `js/` dan menyebabkan laman tanpa gaya (404).

### C1. Pasang Git
- **Windows:** muat turun https://git-scm.com/download/win → pasang dengan tetapan lalai → buka **PowerShell**.
- **Mac:** buka **Terminal** → taip `git --version` (macOS akan menawarkan pemasangan jika belum ada).

Semak: `git --version` → mesti keluar `git version 2.x.x`.

### C2. Akaun GitHub & identiti Git (sekali sahaja)
Daftar di https://github.com (username akan menjadi sebahagian URL: `username.github.io`). Kemudian:
```bash
git config --global user.name "Nama Anda"
git config --global user.email "emel-akaun-github@contoh.com"
```

### C3. Cipta repository
github.com → **+** → **New repository** → nama: `mutabaah-amal` → **Public** → **JANGAN** tandakan README / .gitignore / license → **Create repository**.

### C4. Masuk ke folder yang BETUL & semak
Folder kerja ialah folder **`mutabaah-amal`** hasil ekstrak (yang terus mengandungi `index.html`).
Cara pantas Windows: buka folder itu dalam File Explorer → klik bar alamat → taip `powershell` → Enter.
```powershell
dir
```
Mesti nampak `index.html`, `css`, `js` **di baris atas**. Jika nampak folder lain (contohnya `mutabaah-amal` sekali lagi), masuk dulu: `cd mutabaah-amal`, kemudian `dir` semula. **Jangan teruskan** selagi `index.html` belum kelihatan.

### C5. Push pertama (satu perintah demi satu)
```bash
git init
git add .
git commit -m "Upload pertama Mutabaah Amal v2"
git branch -M main
git remote add origin https://github.com/USERNAME/mutabaah-amal.git
git push -u origin main
```
- `git add .` — ada **titik** di hujung.
- Ganti `USERNAME` dengan username GitHub anda.
- Semasa `git push`: **Username** = username GitHub; **Password** = **Personal Access Token** (bukan kata laluan akaun). Semasa menampal token, skrin kelihatan kosong — itu normal, tekan Enter.

**Cipta token** (jika diminta): https://github.com/settings/tokens → **Generate new token (classic)** → Note: `git-push` → Expiration: 90 days → tandakan **repo** → **Generate** → salin `ghp_...` (dipapar sekali sahaja).

Berjaya apabila nampak: `Writing objects: 100%` dan `* [new branch] main -> main`.

### C6. Aktifkan GitHub Pages
Repository → **Settings** → **Pages** → Source: **Deploy from a branch** → Branch: **main** / **(root)** → **Save** → tandakan **Enforce HTTPS**.
Tunggu 1–2 minit → muncul *"Your site is live at https://USERNAME.github.io/mutabaah-amal/"*.

---

## BAHAGIAN D — Selepas laman online

1. Buka `https://USERNAME.github.io/mutabaah-amal/` → log masuk sebagai **admin**.
2. **Profil** → tukar kata laluan admin.
3. **Tetapan** → medan **URL Frontend (GitHub Pages)** sudah dicadangkan secara automatik → semak → **Simpan Tetapan** (supaya pautan dalam emel mingguan menuju ke laman ini).
4. Kongsi URL GitHub Pages kepada ahli untuk mendaftar.
5. Uji: tanda beberapa amalan → status **Tersimpan** → semak sheet `Log_2026` dalam Google Sheets.
6. Tekan **F12 → Console**: tiada ralat merah "CORS".

---

## BAHAGIAN E — Mengemas kini

**Frontend** (dari folder `mutabaah-amal`):
```bash
git add .
git commit -m "Penerangan perubahan"
git push
```
Jika mengubah fail dalam `css/` atau `js/`, naikkan nombor versi di **dua tempat** dengan nombor yang sama, contohnya `2.3.0` → `2.3.1`:
1. `index.html` — semua `?v=2.3.0`
2. `sw.js` — baris `const VERSI = '2.3.0';`

Pengguna yang sedang membuka aplikasi akan nampak toast **"Versi baharu tersedia — Muat semula"**. Laman masih versi lama? Tekan **Ctrl+Shift+R**.

**Backend:** ubah `Kode.gs` → **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. URL kekal — tiada perubahan pada frontend.

---

## BAHAGIAN F — Masalah lazim

| Gejala | Punca | Penyelesaian |
|---|---|---|
| Amaran biru "Konfigurasi belum lengkap" | `GAS_URL` belum diisi | Edit `js/config.js` → push semula |
| "Respons pelayan tidak sah…" | Deployment bukan akses **Anyone**, atau URL salah | Ulang A2 langkah 6; uji `?action=ping` |
| "Tiada sambungan ke pelayan" | Internet / URL salah ejaan | Semak `GAS_URL` (mesti berakhir `/exec`, bukan `/dev`) |
| Ralat CORS dalam Console | URL `/dev` atau deployment lama | Guna URL `/exec` daripada deployment terkini |
| Perubahan Kode.gs tidak berkesan | Belum cipta versi baharu | Manage deployments → New version |
| Laman 404 di GitHub Pages | `index.html` tidak di akar repo | Buka repo di github.com: jika nampak folder `mutabaah-amal/` dan bukan `index.html`, push semula dari folder dalam dengan `git push -u origin main --force` |
| Laman tanpa gaya (teks biasa) | Folder `css/` `js/` rata (dimuat naik melalui web) | Push melalui terminal dengan struktur folder utuh |
| `Password authentication is not supported` | GitHub perlukan token | Cipta Personal Access Token (C5) |
| `remote origin already exists` | Remote sudah ditambah | Teruskan `git push`; atau `git remote set-url origin <url>` |
| `LF will be replaced by CRLF` | Amaran format baris Windows | Abaikan — bukan ralat |
| Tanda menunjukkan "Gagal disimpan" | Rangkaian / pelayan sibuk | Data selamat dalam peranti; cuba semula automatik, atau klik status itu |
| Perubahan dipulihkan semula + toast merah | Pelayan menolak (cth. nama amalan sama, emel sudah digunakan) | Baca mesej toast, betulkan, simpan semula |
| Selepas push, laman masih versi lama | Salinan peranti (service worker) | Klik **Muat semula** pada toast "Versi baharu tersedia", atau Ctrl+Shift+R. Pastikan `VERSI` dalam `sw.js` dinaikkan |

---

## Nota seni bina & keselamatan

- **Tiada `google.script.run`, tiada iframe, tiada HtmlService.** Semua komunikasi melalui `fetch()` dengan `Content-Type: text/plain` (permintaan "simple" → tiada CORS preflight).
- **Token sesi** (HMAC-SHA256, gelongsor) dihantar dalam **body POST**, tidak pernah dalam URL. Disimpan dalam `localStorage` peranti; dibatalkan apabila kata laluan ditukar/diset semula atau akaun dinyahaktif.
- **Rahsia** (`SESSION_SECRET`, ID fail) hanya dalam **Script Properties**. Sheet `AppConfig` hanyalah catatan ID (tanpa rahsia). Repository GitHub awam hanya mengandungi kod paparan + URL `/exec`.
- **Tanda ✓ / ✗ (v2.3):** setiap (tarikh, ahli, amalan) mempunyai **satu baris sahaja** dalam `Log_<tahun>` dengan lajur **Status** = `DIBUAT` atau `TIDAK`. Tiada baris = belum ditanda. Menukar ✓ ⇄ ✗ hanya mengemas kini baris yang sama. Cache pelayan menyimpan ✓ (`mk_`) dan ✗ (`mx_`) secara berasingan, jadi semua kiraan peratus sedia ada tidak berubah dan analisis ✗ tidak menambah panggilan pelayan.
- **Zon masa (v2.2):** satu sumber sahaja — **Tetapan › Zon Masa** (lalai `Africa/Cairo`). Pelayan menggunakannya untuk "hari ini", cap masa rekod, laporan dan jadual emel. Pelayar menggunakan zon yang sama untuk tarikh Tanda Harian dan masa setiap amalan ditanda, jadi tarikh tidak bergantung pada jam atau zon telefon pengguna. Waktu musim panas Mesir diurus secara automatik.
- **Kelajuan (v2.1):**
  - **Tanpa spinner menunggu.** Setiap halaman dipapar daripada data dalam peranti dahulu (*stale-while-revalidate*), kemudian dikemas kini senyap di latar. Hanya jalur nipis di atas skrin muncul apabila sesuatu benar-benar perlu ditunggu lebih 0.12 s.
  - **Sekali muat, semua sedia.** Log masuk admin membawa sekali dashboard, senarai ahli, laporan dan tetapan. Dashboard dikira untuk Semua/Lelaki/Perempuan serentak. Selepas aplikasi dibuka, ringkasan setahun semua ahli (format padat) dimuat di latar, jadi Analisis Individu dipapar tanpa panggilan pelayan.
  - **Optimistik dengan pemulihan.** Tanda, amalan, ahli, profil (tanpa tukar kata laluan) dan tetapan dikemas kini serta-merta. Jika pelayan menolak, perubahan dipulihkan dan toast menerangkan sebabnya.
  - **Navigasi memo.** Menu yang datanya tidak berubah tidak dilukis semula, dan kedudukan skrol setiap halaman diingati.
  - **Service worker** (`sw.js`) menyimpan kulit aplikasi (HTML/CSS/JS/fon) dalam peranti. Data API **tidak pernah** disimpan olehnya.
  - **Pelayan:** CacheService untuk dashboard (2 min) dan ringkasan tahunan (5 min, dipecah 90 KB). Pelayan "dipanaskan" (`?action=ping`) sebaik halaman dibuka.
- **Had Apps Script:** "Execute as Me" bermakna semua permintaan dikira atas akaun pemilik (±30 pelaksanaan serentak). Sync berkelompok mengurangkan bilangan permintaan; untuk >300 ahli aktif serentak, pertimbangkan akaun Google Workspace.
