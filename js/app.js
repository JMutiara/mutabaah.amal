/* ════════════════════════════════════════════════════════════════════
   MUTABAAH AMAL — js/app.js
   Aplikasi: log masuk/daftar, router SPA, Tanda Harian, Analisis Saya, Profil, pengendali tindakan, permulaan
   ════════════════════════════════════════════════════════════════════ */
'use strict';
// ════════ 4. BOOT, LOG MASUK, DAFTAR, LOG KELUAR ════════
function hydrate(b) {
  S.me = b.me; S.cfg = b.cfg || {}; S.amalan = b.amalan || []; S.kategori = b.kategori || KAT_DEFAULT; S.years = b.years || [];
  const lama = S.today;
  S.today = D.todayTz(); S.meVer++;
  if (lama && S.date === lama && S.today !== lama) S.date = S.today;   // zon masa berubah → kekal pada "hari ini"
  const y = String(b.year);
  [S.marks, S.tidak].forEach(st => Object.keys(st).forEach(d => { if (d.slice(0, 4) === y) delete st[d]; }));
  Object.assign(S.marks, b.marks || {});
  Object.assign(S.tidak, b.tidak || {});
  S.loadedYears[b.year] = true;
  applyQueue();
  resetAct(); marksChanged();
}
let bootTimer = null;
function saveBootSoon() {
  clearTimeout(bootTimer);
  bootTimer = setTimeout(() => {
    if (!S.me) return;
    const y = S.today.slice(0, 4), marks = {}, tidak = {};
    Object.keys(S.marks).forEach(d => { if (d.slice(0, 4) === y) marks[d] = S.marks[d]; });
    Object.keys(S.tidak).forEach(d => { if (d.slice(0, 4) === y) tidak[d] = S.tidak[d]; });
    LS.set('ma_boot', { me: S.me, cfg: S.cfg, amalan: S.amalan, kategori: S.kategori, years: S.years, year: +y, marks, tidak });
  }, 300);
}
function loadYear(y, fg) {
  if (S.loadedYears[y]) return Promise.resolve();
  // Tahun tanpa sheet Log_<tahun> = tiada rekod langsung → kosong serta-merta, tiada panggilan pelayan
  if (S.years.length && S.years.indexOf(+y) < 0 && +y < +S.today.slice(0, 4)) { S.loadedYears[y] = true; return Promise.resolve(); }
  if (S.yearLoading[y]) return S.yearLoading[y];
  if (fg) netStart();
  S.yearLoading[y] = api('marks.year', { year: y }).then(res => {
    if (res.success) { Object.assign(S.marks, res.data.marks || {}); Object.assign(S.tidak, res.data.tidak || {}); S.loadedYears[y] = true; applyQueue(); marksChanged(); }
    else toast(res.message, 'error');
  }).catch(e => toast(e.message, 'error')).finally(() => { delete S.yearLoading[y]; if (fg) netEnd(); });
  return S.yearLoading[y];
}

function showAuth(which) {
  $('#appView').hidden = true; $('#authView').hidden = false;
  $('#v-login').hidden = which !== 'login'; $('#v-daftar').hidden = which !== 'daftar';
  document.body.className = '';
  window.scrollTo(0, 0);
  setTimeout(() => { const f = which === 'login' ? $('#lgNick') : $('#dfNama'); if (f && !isMobile()) f.focus(); }, 50);
}
function authError(id, msg) { const el = $(id); if (!msg) { el.hidden = true; return; } el.querySelector('span').textContent = msg; el.hidden = false; }
function btnBusy(btn, busy, label) {
  if (busy) { btn.dataset.html = btn.innerHTML; btn.classList.add('is-loading'); btn.innerHTML = '<span class="spin"></span>' + (label || 'Memproses…'); }
  else { btn.classList.remove('is-loading'); if (btn.dataset.html) btn.innerHTML = btn.dataset.html; }
}

function doLogin(ev) {
  ev.preventDefault();
  const nick = $('#lgNick').value.trim(), pass = $('#lgPass').value;
  if (!nick || !pass) { authError('#loginAlert', 'Sila isi nama panggilan dan kata laluan.'); ($('#lgNick').value ? $('#lgPass') : $('#lgNick')).focus(); return; }
  authError('#loginAlert', '');
  const btn = $('#lgBtn'); btnBusy(btn, true, 'Mengesahkan…');
  api('auth.login', { nick, pass, ingat: $('#lgIngat').checked }).then(res => {
    btnBusy(btn, false);
    if (!res.success) { authError('#loginAlert', res.message); $('#lgPass').select(); return; }
    startSession(res.data.token, res.data.boot);
    $('#lgPass').value = '';
    toast(res.message, 'success');
  }).catch(e => { btnBusy(btn, false); authError('#loginAlert', e.message); });
}
function startSession(token, boot) {
  setToken(token);
  const q = LS.get('ma_q', { uid: '', ops: [] });
  S.queue = q && q.uid === boot.me.id ? (q.ops || []) : [];
  S.marks = {}; S.tidak = {}; S.loadedYears = {};
  hydrate(boot); saveBootSoon();
  if (boot.me.role === 'admin') { admLoad(); admIngest(boot.adm); } // dashboard & semua data admin sudah tiba bersama log masuk
  S.date = S.today;
  enterApp(boot.me.role === 'admin' ? 'dashboard' : 'tanda');
  if (S.queue.length) scheduleFlush(300);
}

function passScore(p) {
  let s = 0; if (!p) return 0;
  if (p.length >= 8) s++; if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(4, s);
}
function renderStrength(el, p) {
  const s = passScore(p), lbl = ['Belum diisi', 'Lemah', 'Sederhana', 'Kuat', 'Sangat kuat'][p ? Math.max(1, s) : 0];
  const col = ['var(--border-2)', 'var(--danger)', 'var(--amber)', 'var(--primary)', 'var(--success)'][p ? Math.max(1, s) : 0];
  const bar = el.querySelector('.strength-bar span'), l = el.querySelector('.strength-lbl');
  bar.style.width = (p ? Math.max(1, s) * 25 : 0) + '%'; bar.style.background = col; l.textContent = lbl; l.style.color = p ? col : '';
}
function doDaftar(ev) {
  ev.preventDefault();
  const f = { nama: $('#dfNama').value.trim(), nick: $('#dfNick').value.trim(), emel: $('#dfEmel').value.trim(), pass: $('#dfPass').value, pass2: $('#dfPass2').value };
  const j = $('input[name="dfJantina"]:checked'); f.jantina = j ? j.value : '';
  const errs = {};
  if (f.nama.length < 3) errs.nama = 'Sila isi nama penuh anda.';
  if (!/^[A-Za-z0-9_.]{3,30}$/.test(f.nick)) errs.nick = '3–30 aksara: huruf, nombor, garis bawah (_) atau titik.';
  if (!f.jantina) errs.jantina = 'Sila pilih jantina.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.emel)) errs.emel = 'Format emel tidak sah.';
  if (f.pass.length < 8) errs.pass = 'Kata laluan sekurang-kurangnya 8 aksara.';
  else if (f.pass !== f.pass2) errs.pass = 'Pengesahan kata laluan tidak sepadan.';
  showFieldErrors('#daftarForm', errs, { nama: '#dfNama', nick: '#dfNick', emel: '#dfEmel', pass: '#dfPass' });
  if (Object.keys(errs).length) return;
  authError('#daftarAlert', '');
  const btn = $('#dfBtn'); btnBusy(btn, true, 'Mendaftar…');
  api('auth.daftar', { nama: f.nama, nick: f.nick, jantina: f.jantina, emel: f.emel, pass: f.pass, optin: $('#dfOptin').checked }).then(res => {
    btnBusy(btn, false);
    if (!res.success) { if (res.field) showFieldErrors('#daftarForm', { [res.field]: res.message }, { nama: '#dfNama', nick: '#dfNick', emel: '#dfEmel', pass: '#dfPass' }); else authError('#daftarAlert', res.message); return; }
    $('#daftarForm').reset(); renderStrength($('#dfStrength'), '');
    startSession(res.data.token, res.data.boot);
    toast('Akaun anda telah dicipta. Mulakan dengan menanda amalan hari ini.', 'success', 'Selamat datang!');
  }).catch(e => { btnBusy(btn, false); authError('#daftarAlert', e.message); });
}
function showFieldErrors(form, errs, map) {
  $$(form + ' [data-err]').forEach(el => { el.textContent = errs[el.dataset.err] || ''; });
  Object.keys(map).forEach(k => { const i = $(map[k]); if (i) i.classList.toggle('is-invalid', !!errs[k]); });
  const first = Object.keys(errs)[0];
  if (first && map[first]) $(map[first]).focus();
}

async function logout() {
  if (S.queue.length) {
    const ok = await confirmBox({ title: 'Perubahan belum disimpan', msg: S.queue.length + ' perubahan masih belum disegerakkan ke pelayan. Log keluar sekarang akan membuang perubahan tersebut.', ok: 'Log keluar juga', danger: true });
    if (!ok) { flush(); return; }
  }
  api('auth.logout').catch(() => { });
  clearSession();
  showAuth('login');
  toast('Anda telah log keluar.', 'info');
}
function clearSession() {
  S.token = null; S.me = null; S.marks = {}; S.tidak = {}; S.loadedYears = {}; S.queue = [];
  S.adm.users = null; S.adm.db.cache = {}; S.adm.db.last = null; S.adm.ind.cache = {}; S.adm.lp.list = null; S.adm.tt = null;
  S.adm.grp = {}; S.adm.ring = {}; S.adm.ringAt = {}; S.rkey = {}; S.scroll = {}; prefetched = false;
  ['ma_tok', 'ma_boot', 'ma_q', 'ma_view', 'ma_adm'].forEach(k => LS.del(k));
  closeDrawer();
}
function forceLogout(msg) {
  if (!S.me) return;
  S.token = null; S.me = null;
  LS.del('ma_tok'); LS.del('ma_boot');
  showAuth('login');
  authError('#loginAlert', msg || 'Sesi anda telah tamat. Sila log masuk semula.');
}

// ════════ 5. RANGKA APLIKASI & NAVIGASI SPA ════════
function enterApp(defView) {
  const admin = S.me.role === 'admin';
  document.body.className = admin ? 'role-admin' : 'role-member';
  $('#authView').hidden = true; $('#appView').hidden = false;
  renderUserChrome();
  $('#bnAnalisis').dataset.go = admin ? 'dashboard' : 'analisis';
  $('#footYear').textContent = S.today.slice(0, 4);
  const last = LS.get('ma_view');
  let v = defView || last || (admin ? 'dashboard' : 'tanda');
  if (!defView && last) v = last;
  go(v, { first: true });
  setSync(S.queue.length ? 'pending' : 'saved');
  // Prefetch latar (selepas paparan pertama dilukis): ringkasan semua ahli untuk admin, rekod tahun lepas untuk semua
  setTimeout(() => idle(() => {
    if (!S.me) return;
    if (admin) prefetchAdmin();
    const y = +S.today.slice(0, 4);
    if (S.years.indexOf(y - 1) >= 0 && (S.me.dibuat || '') < y + '-01-01') loadYear(y - 1);
  }), 400);
}
function renderUserChrome() {
  const me = S.me;
  $('#tbName').textContent = me.role === 'admin' ? 'Pentadbir' : me.nama.split(' ').slice(0, 2).join(' ');
  $('#tbAvatar').innerHTML = me.role === 'admin' ? ic('user', 'ic--sm') : esc(initials(me.nama));
  $('#loginGroup').textContent = 'MODUL PENGESAHAN';
}
/** Kunci memo: jika data & tapisan sama seperti render terakhir, halaman dipapar semula serta-merta TANPA dibina semula
    (juga mengekalkan input yang belum disimpan dan kedudukan tatal). */
const MEMO = {
  tanda: () => [S.ver, S.date, S.tdFilter, S.today, isMobile(), !!S.loadedYears[+S.date.slice(0, 4)]].join('|'),
  analisis: () => [S.ver, S.today, S.an.mode, S.an.y, S.an.m, S.an.q, S.an.am, S.an.d, S.an.st, S.an.page, isMobile(), !!S.loadedYears[S.an.y]].join('|'),
  profil: () => [S.meVer, S.me && S.me.id].join('|')
};
function memoMark(v) { if (MEMO[v]) S.rkey[v] = MEMO[v](); }
function go(v, opts = {}) {
  if (!S.me) return;
  if (v === 'home') v = S.me.role === 'admin' ? 'dashboard' : 'tanda';
  if (ADMIN_VIEWS.indexOf(v) >= 0 && S.me.role !== 'admin') v = 'tanda';
  if (!$('#view-' + v)) v = 'tanda';
  const changed = S.view !== v;
  if (changed) S.scroll[S.view] = window.scrollY;
  S.view = v; LS.set('ma_view', v);
  $$('.view').forEach(s => s.classList.toggle('active', s.id === 'view-' + v));
  $$('[data-go]').forEach(b => b.classList.toggle('active', b.dataset.go === v || (v === 'individu' && b.dataset.go === 'dashboard' && b.closest('.bottomnav'))));
  $('#crumb').textContent = TITLES[v] === 'Konsol Pengurusan' ? 'Konsol Pengurusan' : 'Konsol Pengurusan › ' + TITLES[v];
  document.title = TITLES[v] + ' · Mutabaah Amal';
  closeDrawer(); hideTip(); closeMenu();
  const skip = !opts.first && !opts.force && !opts.date && !opts.uid && MEMO[v] && S.rkey[v] === MEMO[v]();
  if (!skip) { CHARTS[v] = []; const r = RENDER[v]; if (r) r(opts); }
  // Tatal: kembali ke kedudukan lama jika halaman tidak berubah; tekan menu yang sama = ke atas
  window.scrollTo(0, changed && skip ? (S.scroll[v] || 0) : 0);
}
const RENDER = {
  tanda: o => { if (o && o.date) S.date = o.date; renderTanda(); },
  analisis: () => renderAnalisis(),
  profil: () => renderProfil(),
  dashboard: () => renderDashboard(),
  individu: o => { if (o && o.uid) S.adm.ind.uid = o.uid; renderIndividu(); },
  amalan: () => renderAmalanAdmin(),
  ahli: () => renderAhli(),
  laporan: () => renderLaporan(),
  tetapan: () => renderTetapan()
};
function openDrawer() { document.body.classList.add('drawer-open'); }
function closeDrawer() { document.body.classList.remove('drawer-open'); }
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  LS.set('ma_theme', t);
  $$('.theme-ic').forEach(el => { el.outerHTML = ic(t === 'dark' ? 'sun' : 'moon', 'theme-ic'); });
  $$('.theme-lbl').forEach(el => { el.textContent = t === 'dark' ? 'Mod Cerah' : 'Mod Gelap'; });
  const sw = $('#pfTheme'); if (sw) sw.checked = t === 'dark';
}

// ════════ 8. PANDANGAN: TANDA HARIAN ════════
function renderTanda() {
  if (!S.date || S.date > S.today) S.date = S.today;
  const d = S.date, y = +d.slice(0, 4);
  $('#dnLabel').textContent = isMobile() ? D.mid(d) : D.long(d);
  $('#dnToday').hidden = d !== S.today;
  const inp = $('#dnInput'); inp.value = d; inp.max = S.today;
  $('[data-act="day-next"]').disabled = d >= S.today;
  const back = d !== S.today;
  $('#tdBanner').className = 'banner' + (back ? ' banner--warn' : '');
  $('#tdBanner').innerHTML = back
    ? `${ic('info')}<span>Anda sedang mengedit rekod <b>${esc(D.long(d))}</b>. Perubahan disimpan secara automatik.</span><button class="link" data-act="day-today">Kembali ke hari ini</button>`
    : `${ic('info')}<span>Anda sedang melihat/mengedit rekod amalan hari ini. Perubahan disimpan secara automatik.</span>`;
  if (!S.loadedYears[y]) {
    $('#tdSummary').innerHTML = skel(3, 18); $('#tdList').innerHTML = '<div class="card">' + skel(6, 22) + '</div>'; $('#tdMonth').innerHTML = skel(2);
    loadYear(y, true).then(() => { if (S.view === 'tanda' && S.date.slice(0, 4) === String(y)) renderTanda(); });
    return;
  }
  renderTdSummary(); renderTdFilter(); renderTdList(); renderTdMonth();
  setSync(S.syncState); memoMark('tanda');
}
function renderTdSummary() {
  const st = PS().day(S.date), p = st.pct === null ? 0 : st.pct, belum = Math.max(0, st.t - st.n - st.x);
  const mn = +S.cfg.SasaranMinima || 50, sg = +S.cfg.Sasaran || 80, mob = isMobile();
  $('#tdSummary').innerHTML = `<div class="sum-deco"></div>
    <div class="sum-top">
      <div><div class="sum-count">${st.n}<small>${mob ? '/' : ' / '}${st.t}</small>${mob ? '<small class="inline">amalan selesai</small>' : ''}</div>${mob ? '' : '<div class="eyebrow" style="margin-top:10px">AMALAN SELESAI DITANDA</div>'}</div>
      <div class="sum-pct"><b>${p}%</b>${mob ? '' : '<span class="chip chip--success chip--plain js-sync" data-state="saved"></span>'}</div>
    </div>
    <div class="bar bar--lg" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100" aria-label="Peratus hari ini"><span style="width:${p}%"></span><i class="mark mark--soft" style="left:${mn}%"></i>${mob ? `<i class="mark mark--soft" style="left:${sg}%"></i>` : ''}</div>
    <div class="bar-scale">${mob ? `<span></span><span class="hl" style="left:${mn}%">${mn}%</span><span class="hl" style="left:${sg}%">${sg}%</span><span></span>` : `<span>0%</span><span class="hl" style="left:${mn}%">Sasaran minima ${mn}%</span><span>100% lengkap</span>`}</div>
    <div class="tri"><span class="tri-i y">${ic('check', 'ic--xs')}<b>${st.n}</b> Dibuat</span><span class="tri-i x">${ic('x', 'ic--xs')}<b>${st.x}</b> Tidak dibuat</span><span class="tri-i b">${ic('hourglass', 'ic--xs')}<b>${belum}</b> Belum</span>
      ${belum && st.t ? `<button type="button" class="tri-act" data-act="td-baki-x">${ic('x', 'ic--xs')}Tanda baki ${belum} sebagai Tidak dibuat</button>` : ''}</div>`;
  setSync(S.syncState);
}
const belumPada = (a, day, dx) => !day[a.id] && dx[a.id] === undefined;
function renderTdFilter() {
  const A = actOn(S.date), day = S.marks[S.date] || {}, dx = S.tidak[S.date] || {}, belum = A.filter(a => belumPada(a, day, dx)).length;
  $('#tdFilter').innerHTML = `<button class="${S.tdFilter === 'semua' ? 'on' : ''}" data-act="td-filter" data-v="semua">Semua (${A.length})</button><button class="${S.tdFilter === 'belum' ? 'on' : ''}" data-act="td-filter" data-v="belum">Belum (${belum})</button>`;
  $('#tdFilter').className = 'seg seg--full seg--light mobile-only';
}
/**
 * Satu baris amalan: ketik baris/kotak = ✓ Dibuat (ketik lagi = kosong); butang ✗ = Tidak dibuat (ketik lagi = kosong).
 * Kotak kiri memaparkan tanda semasa: ✓ (ungu) · ✗ (merah) · kosong (belum).
 */
function amalRow(a, day, dx) {
  const m = day[a.id], done = !!m, xh = dx[a.id], tidak = !done && xh !== undefined;
  const nilai = m && m[1] ? m[1] : lastNilai(a.id, S.date);
  const step = a.unit ? `<span class="stepper" data-step="${a.id}"><button type="button" data-act="step" data-a="${a.id}" data-dv="-1" aria-label="Kurang">${ic('minus')}</button><span>${esc(a.unit)} ${esc(nilai || '–')}</span><button type="button" data-act="step" data-a="${a.id}" data-dv="1" aria-label="Tambah">${ic('plus')}</button></span>` : '';
  const status = done ? `<span>Dibuat ${esc(D.time(m[0]) || '')}</span>${ic('checkCircle', 'ok ic--sm')}`
    : tidak ? `<span>Tidak dibuat${xh ? ' ' + esc(D.time(xh)) : ''}</span>${ic('xCircle', 'no ic--sm')}`
    : `<span class="belum">${ic('hourglass', 'ic--xs')}Belum</span>`;
  return `<div class="amal ${done ? 'done' : tidak ? 'tidak' : ''}" role="listitem" data-a="${a.id}" data-act="toggle">
    <button type="button" class="chk" role="checkbox" aria-checked="${done}" aria-label="${esc(a.nama)}: dibuat">${'<svg class="ck" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><svg class="cx" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg>'}</button>
    <div class="amal-body"><div class="amal-top"><span class="amal-name">${esc(a.nama)}</span><span class="cat cat--${esc(a.kategori)}">${esc(a.kategori)}</span></div>${step}<div class="amal-status">${status}</div></div>
    <button type="button" class="xbtn" data-act="tidak" data-a="${a.id}" aria-pressed="${tidak}" aria-label="${esc(a.nama)}: tidak dibuat" title="Tanda ✗ Tidak dibuat">${ic('x', 'ic--sm')}<span>Tidak</span></button></div>`;
}
function renderTdList() {
  const A = actOn(S.date), day = S.marks[S.date] || {}, dx = S.tidak[S.date] || {};
  const list = isMobile() && S.tdFilter === 'belum' ? A.filter(a => belumPada(a, day, dx)) : A;
  $('#tdList').innerHTML = list.length ? list.map(a => amalRow(a, day, dx)).join('')
    : `<div class="card amal-empty">${A.length ? 'Masya-Allah! Semua amalan hari ini telah ditanda.' : 'Tiada amalan aktif pada tarikh ini.'}</div>`;
}
function patchRow(aid) {
  const row = $(`#tdList .amal[data-a="${aid}"]`); if (!row) return;
  const a = S.amalan.find(x => x.id === aid); if (!a) return;
  const tmp = document.createElement('div'); tmp.innerHTML = amalRow(a, S.marks[S.date] || {}, S.tidak[S.date] || {});
  const nr = tmp.firstElementChild;
  row.className = nr.className;
  row.querySelector('.chk').setAttribute('aria-checked', nr.querySelector('.chk').getAttribute('aria-checked'));
  row.querySelector('.xbtn').setAttribute('aria-pressed', nr.querySelector('.xbtn').getAttribute('aria-pressed'));
  row.querySelector('.amal-status').innerHTML = nr.querySelector('.amal-status').innerHTML;
  const st = row.querySelector('.stepper span'), nst = nr.querySelector('.stepper span');
  if (st && nst) st.textContent = nst.textContent;
}
function renderTdMonth() {
  const ym = S.date.slice(0, 7), P = PS(), st = P.range(ym + '-01', D.last(ym)), isCur = ym === S.today.slice(0, 7);
  const p = st.pct === null ? 0 : st.pct, streak = P.streak();
  const lbl = BULAN[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4);
  $('#tdMonth').innerHTML = `<div><div class="h-card">${isCur ? 'Ringkasan Bulan Ini' : 'Ringkasan Bulan'} (${lbl})</div><div class="sub">Purata Penandaan: <b style="color:var(--primary-ink)">${p}%</b> · ${st.hariTanda}/${st.hari} hari ditanda · <span class="x-ink">✗ ${st.x} tidak dibuat</span></div></div>
    <div class="ms-right">${isCur && streak ? `<span class="streak">${ic('flame', 'ic--sm')}${streak} Hari Berturut-turut</span>` : ''}
    <div class="ms-bar"><div class="bar"><span style="width:${p}%"></span></div><div class="ms-row"><span>Konsistensi Bulanan</span><span>${p}%</span></div></div></div>`;
}
/** Ketik baris: belum/✗ → ✓ Dibuat; ✓ → kosong. Serta-merta (optimistik), disegerakkan di latar. */
function toggleMark(aid) {
  const d = S.date; if (d > S.today) return;
  const c = !(S.marks[d] || {})[aid];
  const a = S.amalan.find(x => x.id === aid);
  setMark(d, aid, c ? 'y' : '', D.nowHM(), c && a && a.unit ? lastNilai(aid, d) : '');
  enqueue({ d, a: aid, c, v: c ? (S.marks[d][aid][1] || '') : '' });
  marksChanged(); afterMarkChange(aid, c);
}
/** Butang ✗: belum/✓ → ✗ Tidak dibuat; ✗ → kosong. */
function markTidak(aid) {
  const d = S.date; if (d > S.today) return;
  const x = (S.tidak[d] || {})[aid] === undefined;
  setMark(d, aid, x ? 'x' : '', D.nowHM());
  enqueue(x ? { d, a: aid, c: false, x: true } : { d, a: aid, c: false });
  marksChanged(); afterMarkChange(aid, x, false, true);
}
/** Tanda semua amalan yang belum ditanda pada tarikh ini sebagai ✗ — dengan butang Batal. */
function bakiTidak() {
  const d = S.date; if (d > S.today) return;
  const day = S.marks[d] || {}, dx = S.tidak[d] || {}, list = actOn(d).filter(a => belumPada(a, day, dx)).map(a => a.id);
  if (!list.length) return;
  const hm = D.nowHM();
  list.forEach(aid => { setMark(d, aid, 'x', hm); enqueue({ d, a: aid, c: false, x: true }); });
  marksChanged(); list.forEach(aid => patchRow(aid)); afterMarkChange(list[0], false, true);
  toastAction(list.length + ' amalan ditanda ✗ Tidak dibuat.', 'Batal', () => {
    list.forEach(aid => { if ((S.tidak[d] || {})[aid] !== undefined) { setMark(d, aid, ''); enqueue({ d, a: aid, c: false }); } });
    marksChanged(); if (S.view === 'tanda' && S.date === d) renderTanda();
  });
}
function stepNilai(aid, dv) {
  const d = S.date; if (d > S.today) return;
  const day = S.marks[d] || {};
  const base = day[aid] ? (+day[aid][1] || 0) : (+lastNilai(aid, d) || 0);
  const nv = String(Math.max(0, base + dv));
  const was = !!day[aid];
  setMark(d, aid, 'y', was ? day[aid][0] : D.nowHM(), nv);
  enqueue({ d, a: aid, c: true, v: nv });
  marksChanged(); afterMarkChange(aid, true, was);
}
function afterMarkChange(aid, checked, silent, cross) {
  patchRow(aid);
  const row = $(`#tdList .amal[data-a="${aid}"]`);
  if (row && checked && !silent) { row.classList.add(cross ? 'bumpx' : 'bump'); setTimeout(() => row.classList.remove('bump', 'bumpx'), 180); }
  if (checked && !silent && navigator.vibrate) { try { navigator.vibrate(8); } catch (e) { } }
  renderTdSummary(); renderTdMonth(); renderTdFilter();
  saveBootSoon();
}
function setDate(d) {
  if (!d || d > S.today) d = S.today;
  S.date = d; renderTanda();
}

// ════════ 9. PANDANGAN: ANALISIS SAYA ════════
function initAn() { const a = S.an; if (!a.y) { a.y = +S.today.slice(0, 4); a.m = +S.today.slice(5, 7); } }
function fillMonthYear(selM, selY, y, m, opts = {}) {
  const ty = +S.today.slice(0, 4), tm = +S.today.slice(5, 7);
  const years = Array.from(new Set((S.years || []).concat([ty, y]))).filter(Boolean).sort();
  selY.innerHTML = years.map(v => `<option value="${v}" ${v === y ? 'selected' : ''}>${v}</option>`).join('');
  selM.innerHTML = BULAN.map((b, i) => `<option value="${i + 1}" ${i + 1 === m ? 'selected' : ''} ${y === ty && i + 1 > tm ? 'disabled' : ''}>${b}</option>`).join('');
  selM.disabled = !!opts.disableMonth;
}
function renderAnalisis() {
  initAn();
  const a = S.an;
  fillMonthYear($('#anMonth'), $('#anYear'), a.y, a.m, { disableMonth: a.mode === 'tahunan' });
  $$('#anMode button').forEach(b => b.classList.toggle('on', b.dataset.v === a.mode));
  if (!S.loadedYears[a.y] || !S.loadedYears[+S.today.slice(0, 4)]) {
    $('#anBody').innerHTML = skelCards(3) + '<div class="card mt-24"><div class="sk sk-block"></div></div>';
    Promise.all([loadYear(a.y, true), loadYear(+S.today.slice(0, 4), true)]).then(() => { if (S.view === 'analisis') renderAnalisis(); });
    return;
  }
  const P = PS(), sg = +S.cfg.Sasaran || 80, t = P.day(S.today), tp = t.pct === null ? 0 : t.pct;
  const bul = a.mode === 'bulanan';
  const from = bul ? D.ym(a.y, a.m) + '-01' : a.y + '-01-01', to = bul ? D.last(D.ym(a.y, a.m)) : a.y + '-12-31';
  const R = P.range(from, to), rp = R.pct === null ? 0 : R.pct, gap = rp - sg;
  const lbl = bul ? BULAN[a.m - 1] + ' ' + a.y : 'Tahun ' + a.y;
  const isCur = bul ? D.ym(a.y, a.m) === S.today.slice(0, 7) : a.y === +S.today.slice(0, 4);
  const konsisten = R.hari ? Math.round(R.hariTanda / R.hari * 100) : 0, streak = P.streak();
  let h = `<div class="grid-cards g3 mt-24">
    <div class="card stat"><div class="stat-top"><span class="stat-lbl">Peratus Hari Ini</span><span class="kpi-ico tile--soft">${ic('calendar')}</span></div>
      <div class="stat-row"><span class="stat-num">${tp}%</span><span class="stat-meta">${t.n} / ${t.t} amalan</span></div><div class="bar"><span style="width:${tp}%"></span></div></div>
    <div class="card stat"><div class="stat-top"><span class="stat-lbl">${bul ? (isCur ? 'Purata Bulan Ini' : 'Purata ' + BULAN[a.m - 1]) : 'Purata Tahun ' + a.y}</span><span class="chip chip--plain ${gap >= 0 ? 'chip--success' : 'chip--danger'}">${gap >= 0 ? '+' : ''}${gap}% ${gap >= 0 ? 'atas sasaran' : 'jurang'}</span></div>
      <div class="stat-row"><span class="stat-num">${R.pct === null ? '–' : rp + '%'}</span><span class="stat-meta">Sasaran: ${sg}%</span></div><div class="bar"><span style="width:${rp}%"></span><i class="mark" style="left:${sg}%"></i></div></div>
    <div class="card stat"><div class="stat-top"><span class="stat-lbl">Hari Ditanda</span>${streak && isCur ? `<span class="chip chip--amber chip--plain">${ic('flame')}Streak: ${streak} hari</span>` : ''}</div>
      <div class="stat-row"><span class="stat-num">${R.hariTanda}/${R.hari}</span><span class="stat-meta ok">${konsisten}% konsisten</span></div><div class="bar bar--success"><span style="width:${konsisten}%"></span></div></div>
  </div>`;
  const AM = S.amalan.filter(x => R.am[x.id]).map(x => ({ nm: x.nama, n: R.am[x.id].n, x: R.am[x.id].x, den: R.am[x.id].den }));
  h += xCardsHtml({ n: R.n, x: R.x, den: R.den, hari: R.hari, hariLengkap: R.hariLengkap, dow: R.dow }, AM, lbl);
  if (bul) {
    const ym = D.ym(a.y, a.m), prevYm = a.m === 1 ? D.ym(a.y - 1, 12) : D.ym(a.y, a.m - 1), nextYm = a.m === 12 ? D.ym(a.y + 1, 1) : D.ym(a.y, a.m + 1);
    h += `<div class="card mt-24"><div class="cal-head"><div><div class="h-card">Kalendar Konsistensi</div><div class="sub">${lbl} · Paparan harian amalan</div></div>
      <div class="mnav"><button class="icon-btn icon-btn--round" data-act="an-month" data-ym="${prevYm}" aria-label="Bulan sebelum">${ic('chevL', 'ic--sm')}</button><span>${BLN[a.m - 1]} ${a.y}</span><button class="icon-btn icon-btn--round" data-act="an-month" data-ym="${nextYm}" ${nextYm > S.today.slice(0, 7) ? 'disabled' : ''} aria-label="Bulan selepas">${ic('chevR', 'ic--sm')}</button></div></div>
      ${calendarHtml(ym, P, { start: myStart(), clickable: true })}
      <div class="cal-foot">${calLegend()}<span>Klik mana-mana tarikh untuk lihat & edit</span></div></div>`;
    h += `<div class="grid-cards g-7-5 mt-24"><div class="card"><div class="card-head"><div><div class="h-card">Trend Peratus Harian</div><div class="sub">Prestasi berbanding sasaran ${sg}%</div></div><span class="chip chip--primary chip--plain">${BLN[a.m - 1]} ${a.y}</span></div><div class="chart" id="anTrend"></div></div>
      <div class="card"><div class="card-head" style="flex-wrap:wrap"><div><div class="h-card">Prestasi Mengikut Amalan</div><div class="sub">${Object.keys(R.am).length} amalan sepanjang ${BULAN[a.m - 1]} · % = dibuat</div></div>${triLegend()}</div><div id="anAm"></div></div></div>`;
  } else {
    const ty = +S.today.slice(0, 4);
    const mv = BULAN.map((_, i) => { const ym = D.ym(a.y, i + 1); if (ym > S.today.slice(0, 7)) return null; const r = P.range(ym + '-01', D.last(ym)); return r.pct; });
    h += `<div class="card mt-24"><div class="card-head"><div><div class="h-card">Peratus Mengikut Bulan</div><div class="sub">Prestasi bulanan sepanjang tahun ${a.y}</div></div><span class="chip chip--primary chip--plain">Purata tahun: ${fmtPct(R.pct)}</span></div>${mbarsHtml(mv, a.y === ty ? +S.today.slice(5, 7) - 1 : -1)}</div>`;
    h += `<div class="grid-cards g-7-5 mt-24"><div class="card"><div class="card-head"><div><div class="h-card">Trend Bulanan</div><div class="sub">Purata bulanan berbanding sasaran ${sg}%</div></div><span class="chip chip--primary chip--plain">${a.y}</span></div><div class="chart" id="anTrend"></div></div>
      <div class="card"><div class="card-head" style="flex-wrap:wrap"><div><div class="h-card">Prestasi Mengikut Amalan</div><div class="sub">Sepanjang tahun ${a.y} · % = dibuat</div></div>${triLegend()}</div><div id="anAm"></div></div></div>`;
    a._mv = mv;
  }
  h += `<div class="card mt-24" id="anHist"></div>`;
  $('#anBody').innerHTML = h;
  // Carta trend
  if (bul) {
    const ym = D.ym(a.y, a.m), days = D.range(ym + '-01', D.last(ym));
    const pts = days.map(d => { const x = R.per[d]; return { lbl: D.dm(d), v: x ? x.pct : null, tip: [D.long(d), x ? x.pct + '% · ✓ ' + x.n + '/' + x.t + ' dibuat' + (x.x ? ' · ✗ ' + x.x + ' tidak' : '') : (d > S.today ? 'Masa hadapan' : 'Tiada rekod')] }; });
    const n = days.length, ticks = [0, 7, 14, 21, n - 1].filter(i => i < n);
    lineChart($('#anTrend'), pts, { target: sg, ticks, name: 'Trend peratus harian' });
  } else {
    lineChart($('#anTrend'), a._mv.map((v, i) => ({ lbl: BLN[i], v, tip: [BULAN[i] + ' ' + a.y, v === null ? 'Tiada data' : v + '%'] })), { target: sg, name: 'Trend bulanan' });
  }
  $('#anAm').innerHTML = amStackHtml(AM.slice().sort((p, q) => q.n / q.den - p.n / p.den || q.x - p.x));
  a.page = 1;
  renderHist(); memoMark('analisis');
}
function histRows() {
  const a = S.an, bul = a.mode === 'bulanan';
  const from0 = bul ? D.ym(a.y, a.m) + '-01' : a.y + '-01-01', to0 = bul ? D.last(D.ym(a.y, a.m)) : a.y + '-12-31';
  const from = from0 < myStart() ? myStart() : from0, to = to0 < S.today ? to0 : S.today;
  const rows = [];
  for (let d = to; d >= from; d = D.add(d, -1)) {
    if (a.d && d !== a.d) continue;
    actOn(d).forEach(x => {
      if (a.am && x.id !== a.am) return;
      if (a.q && x.nama.toLowerCase().indexOf(a.q.toLowerCase()) < 0) return;
      const m = (S.marks[d] || {})[x.id], xh = m ? undefined : (S.tidak[d] || {})[x.id];
      const st = m ? 'y' : xh !== undefined ? 'x' : 'b';
      if (a.st && a.st !== st) return;
      rows.push({ d, a: x, m, xh, st });
    });
  }
  return rows;
}
function renderHist() {
  const a = S.an, rows = histRows(), per = 8, pages = Math.max(1, Math.ceil(rows.length / per));
  a.page = clamp(a.page, 1, pages);
  const view = rows.slice((a.page - 1) * per, a.page * per);
  const el = $('#anHist'); if (!el) return;
  const keep = el.querySelector('#anQ') === document.activeElement;
  el.innerHTML = `<div class="card-head" style="flex-wrap:wrap"><div><div class="h-card">Sejarah Rekod Amalan</div><div class="sub">Senarai terperinci penandaan harian anda</div></div>
    <div class="head-tools"><div class="search"><svg class="ic" viewBox="0 0 24 24">${IC.search}</svg><input class="input" id="anQ" placeholder="Cari amalan…" value="${esc(a.q)}" aria-label="Cari amalan"></div>
    <select class="select select--sm" id="anAmSel" aria-label="Tapis amalan"><option value="">Semua Amalan</option>${S.amalan.map(x => `<option value="${x.id}" ${a.am === x.id ? 'selected' : ''}>${esc(x.nama)}</option>`).join('')}</select>
    <select class="select select--sm" id="anStSel" aria-label="Tapis status"><option value="">Semua Status</option><option value="y" ${a.st === 'y' ? 'selected' : ''}>✓ Dibuat</option><option value="x" ${a.st === 'x' ? 'selected' : ''}>✗ Tidak dibuat</option><option value="b" ${a.st === 'b' ? 'selected' : ''}>Belum ditanda</option></select>
    <input type="date" class="input select--sm" id="anDate" value="${esc(a.d)}" max="${S.today}" aria-label="Tapis tarikh" style="width:auto"></div></div>
    <div class="tbl-wrap inset"><table class="tbl"><thead><tr><th>Tarikh</th><th>Amalan</th><th>Status</th><th>Ditandakan Pada</th><th class="r">Tindakan</th></tr></thead><tbody>
    ${view.length ? view.map(r => `<tr><td class="num">${D.short(r.d)}</td><td>${esc(r.a.nama)}${r.m && r.m[1] && r.a.unit ? ` <span class="muted small">(${esc(r.a.unit)} ${esc(r.m[1])})</span>` : ''}</td><td>${r.st === 'y' ? `<span class="chip chip--success chip--sm chip--plain">${ic('check')}Dibuat</span>` : r.st === 'x' ? `<span class="chip chip--danger chip--sm chip--plain">${ic('x')}Tidak dibuat</span>` : '<span class="chip chip--slate chip--sm chip--plain">Belum ditanda</span>'}</td><td class="num muted">${r.m ? esc(D.time(r.m[0]) || '✓') : r.xh ? esc(D.time(r.xh)) : '—'}</td><td class="r"><button class="act-link" data-act="cal-go" data-d="${r.d}">Edit</button></td></tr>`).join('')
      : '<tr><td colspan="5" class="empty">Tiada rekod sepadan dengan tapisan.</td></tr>'}
    </tbody></table></div>
    <div class="tbl-foot"><span>Menunjukkan ${rows.length ? (a.page - 1) * per + 1 : 0}–${Math.min(rows.length, a.page * per)} daripada ${rows.length} rekod</span>${pagerHtml(a.page, pages, 'an-page')}</div>`;
  if (keep) { const q = $('#anQ'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
function anCsv() {
  const a = S.an, saved = { q: a.q, am: a.am, d: a.d, st: a.st }; a.q = ''; a.am = ''; a.d = ''; a.st = '';
  const rows = histRows(); Object.assign(a, saved);
  const lbl = a.mode === 'bulanan' ? BLN[a.m - 1] + '_' + a.y : 'Tahun_' + a.y;
  downloadCsv(`Mutabaah_${S.me.nick}_${lbl}.csv`, [['Tarikh', 'Hari', 'Amalan', 'Kategori', 'Status', 'Masa Ditanda', 'Nilai']].concat(rows.map(r => [r.d, HARI[D.dow(r.d)], r.a.nama, r.a.kategori, r.st === 'y' ? 'Dibuat' : r.st === 'x' ? 'Tidak dibuat' : 'Belum ditanda', r.m && r.m[0] ? r.m[0].slice(0, 2) + ':' + r.m[0].slice(2) : r.xh ? r.xh.slice(0, 2) + ':' + r.xh.slice(2) : '', r.m ? r.m[1] || '' : ''])));
  toast(rows.length + ' rekod dieksport ke CSV.', 'success');
}

// ════════ 10. PANDANGAN: PROFIL ════════
function renderProfil() {
  const me = S.me, hariEmel = HARI[+S.cfg.HariEmel] || 'Jumaat', jam = +S.cfg.JamEmel || 17;
  $('#pfBody').innerHTML = `<div class="pf-head">
    <div class="pf-id"><div><span class="avatar avatar--lg">${esc(initials(me.nama))}</span><div><h1>Profil Saya</h1><p class="muted">Urus maklumat akaun dan tetapan keselamatan anda</p></div></div>
      <span class="chip chip--success"><span class="dot dot--ok"></span>AKAUN AKTIF</span></div>
    <div class="pf-strip">${ic('idCard')}<span><span class="k">ID PENGGUNA:</span><b class="num">${esc(me.id)}</b></span><span class="dot dot--muted"></span>${ic('shield')}<span><span class="k">PERANAN:</span><b>${me.role === 'admin' ? 'Admin' : 'Ahli'}</b></span><span class="dot dot--muted"></span><span><span class="k">KUMPULAN:</span><b>${esc(S.cfg.NamaKumpulan || '—')}</b></span></div>
  </div>
  <div class="pf-body">
    <section class="pf-sec"><div class="pf-sec-h"><h3>Maklumat Tetap</h3><span class="muted small">Hubungi admin untuk sebarang perubahan</span></div>
      <div class="grid-cards g2"><div class="locked"><span>NAMA PANGGILAN</span><span class="chip chip--white chip--sm">${ic('lock')}TERKUNCI</span><b>@${esc(me.nick)}</b></div><div class="locked"><span>JANTINA</span><span class="chip chip--white chip--sm">${ic('lock')}TERKUNCI</span><b>${me.jantina === 'P' ? 'Perempuan' : 'Lelaki'}</b></div></div></section>
    <section class="pf-sec"><div class="pf-sec-h"><h3>Maklumat Peribadi</h3></div>
      <div class="grid-2">
        <div class="field"><label for="pfNama">Nama Penuh</label><div class="input-wrap"><span class="lead">${ic('pencil', 'ic--sm')}</span><input class="input has-lead" id="pfNama" value="${esc(me.nama)}" maxlength="80" autocomplete="name"></div><div class="err" data-err="nama"></div></div>
        <div class="field"><label for="pfEmel">Emel</label><div class="input-wrap"><span class="lead">${ic('mail', 'ic--sm')}</span><input class="input has-lead" id="pfEmel" type="email" value="${esc(me.emel)}" autocomplete="email"></div><div class="err" data-err="emel"></div></div>
      </div>
      <div class="toggle-card"><span class="tile">${ic('bellRing')}</span><div><b>Terima emel peringatan mingguan</b><small>Dihantar setiap ${hariEmel} ${jam >= 12 ? 'petang' : 'pagi'}</small></div><label class="switch"><input type="checkbox" id="pfOptin" ${me.optin ? 'checked' : ''} aria-label="Terima emel peringatan mingguan"><span></span></label></div>
      <div class="toggle-card mt-16"><span class="tile">${ic('moon')}</span><div><b>Mod gelap</b><small>Paparan selesa untuk waktu malam</small></div><label class="switch"><input type="checkbox" id="pfTheme" ${document.documentElement.getAttribute('data-theme') === 'dark' ? 'checked' : ''} aria-label="Mod gelap"><span></span></label></div>
    </section>
    <section class="pf-sec"><div class="pf-sec-h"><h3>Tukar Kata Laluan</h3><span class="eyebrow">KESELAMATAN</span></div>
      <div class="field"><label for="pfOld">Kata Laluan Semasa</label><div class="input-wrap"><input class="input" id="pfOld" type="password" placeholder="Masukkan kata laluan semasa" autocomplete="current-password"><button type="button" class="reveal" data-reveal="pfOld">Papar</button></div><div class="err" data-err="passLama"></div></div>
      <div class="grid-2">
        <div class="field"><label for="pfNew">Kata Laluan Baharu</label><div class="input-wrap"><input class="input" id="pfNew" type="password" placeholder="Minimum 8 aksara" autocomplete="new-password"><button type="button" class="reveal" data-reveal="pfNew">Papar</button></div><div class="err" data-err="passBaru"></div></div>
        <div class="field"><label for="pfNew2">Sahkan Kata Laluan Baharu</label><div class="input-wrap"><input class="input" id="pfNew2" type="password" placeholder="Ulang kata laluan baharu" autocomplete="new-password"><button type="button" class="reveal" data-reveal="pfNew2">Papar</button></div></div>
      </div>
      <div class="row-between small strong muted" style="margin-bottom:8px"><span>Tahap Kekuatan Kata Laluan</span></div>
      <div class="strength" id="pfStrength"><div class="strength-bar"><span></span></div><span class="strength-lbl">Belum diisi</span></div>
      <p class="small muted">Menukar kata laluan akan melog keluar sesi anda di peranti lain. <button class="link" data-act="logout-all">Log keluar dari semua peranti</button></p>
    </section>
    <div class="pf-actions"><button class="btn btn-ghost" data-act="pf-reset">Batal</button><button class="btn btn-primary" data-act="pf-save" id="pfSave">Simpan Perubahan</button></div>
  </div>`;
  memoMark('profil');
}
function saveProfil() {
  const nama = $('#pfNama').value.trim(), emel = $('#pfEmel').value.trim(), optin = $('#pfOptin').checked;
  const old = $('#pfOld').value, nw = $('#pfNew').value, nw2 = $('#pfNew2').value, errs = {};
  if (nama.length < 3) errs.nama = 'Nama penuh terlalu pendek.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emel)) errs.emel = 'Format emel tidak sah.';
  if (nw || old) {
    if (!old) errs.passLama = 'Masukkan kata laluan semasa.';
    if (nw.length < 8) errs.passBaru = 'Kata laluan baharu sekurang-kurangnya 8 aksara.';
    else if (nw !== nw2) errs.passBaru = 'Pengesahan kata laluan tidak sepadan.';
  }
  const map = { nama: '#pfNama', emel: '#pfEmel', passLama: '#pfOld', passBaru: '#pfNew' };
  showFieldErrors('#pfBody', errs, map);
  if (Object.keys(errs).length) return;
  if (!nw) {
    // Tanpa tukar kata laluan → OPTIMISTIC: paparan dikemas kini serta-merta, disegerakkan di latar
    const before = S.me;
    S.me = Object.assign({}, S.me, { nama, emel: emel.toLowerCase(), optin }); S.meVer++;
    saveBootSoon(); renderUserChrome(); renderProfil(); toast('Profil dikemas kini.', 'success');
    api('profil.simpan', { nama, emel, optin }).then(res => {
      if (!res.success) throw Object.assign(new Error(res.message), { field: res.field });
      S.me = res.data.me; saveBootSoon();
    }).catch(e => { S.me = before; S.meVer++; saveBootSoon(); renderUserChrome(); if (S.view === 'profil') renderProfil(); toast('Gagal disimpan: ' + e.message, 'error'); });
    return;
  }
  // Tukar kata laluan perlu pengesahan pelayan (kata laluan semasa) — satu-satunya simpanan yang menunggu
  const btn = $('#pfSave'); btnBusy(btn, true, 'Mengesahkan…');
  api('profil.simpan', { nama, emel, optin, passLama: old, passBaru: nw }).then(res => {
    btnBusy(btn, false);
    if (!res.success) { if (res.field) showFieldErrors('#pfBody', { [res.field]: res.message }, map); else toast(res.message, 'error'); return; }
    S.me = res.data.me; S.meVer++; saveBootSoon(); renderUserChrome(); renderProfil();
    toast(res.message, 'success');
  }).catch(e => { btnBusy(btn, false); toast(e.message, 'error'); });
}

// ════════ 18. PENGENDALI TINDAKAN (delegasi peristiwa tunggal) ════════
const ACT = {
  drawer: () => openDrawer(), 'drawer-close': () => closeDrawer(),
  theme: () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'),
  logout: () => logout(),
  'logout-all': async () => { const ok = await confirmBox({ title: 'Log keluar semua peranti?', msg: 'Semua sesi aktif anda (termasuk peranti ini) akan ditamatkan.', ok: 'Log Keluar Semua', danger: true }); if (!ok) return; api('auth.logout', { semua: true }).finally(() => { clearSession(); showAuth('login'); }); },
  'day-prev': () => setDate(D.add(S.date, -1)),
  'day-next': () => { if (S.date < S.today) setDate(D.add(S.date, 1)); },
  'day-today': () => setDate(S.today),
  toggle: (el, ev) => { if (ev.target.closest('.stepper')) return; toggleMark(el.dataset.a); },
  tidak: el => markTidak(el.dataset.a),
  'td-baki-x': () => bakiTidak(),
  step: el => stepNilai(el.dataset.a, +el.dataset.dv),
  'td-filter': el => { S.tdFilter = el.dataset.v; renderTdFilter(); renderTdList(); },
  'cal-go': el => go('tanda', { date: el.dataset.d }),
  'an-month': el => { const [y, m] = el.dataset.ym.split('-').map(Number); S.an.y = y; S.an.m = m; renderAnalisis(); },
  'an-page': el => { S.an.page = +el.dataset.p; renderHist(); },
  'an-csv': () => anCsv(),
  'pf-save': () => saveProfil(), 'pf-reset': () => renderProfil(),
  'db-g': el => { S.adm.db.g = el.dataset.v; $$('#dbG button').forEach(b => b.classList.toggle('on', b === el)); S.adm.db.tbl.page = 1; fetchDash(false); },
  'db-adv': () => $('#dbAdv').classList.toggle('open'),
  'db-preset': el => { const n = +el.dataset.n; $('#dbTo').value = S.today; $('#dbFrom').value = D.add(S.today, -(n - 1)); },
  'db-adv-apply': () => { const a = $('#dbFrom').value, b = $('#dbTo').value; if (!a || !b || a > b) return toast('Julat tarikh tidak sah.', 'error'); if (D.diff(a, b) > 366) return toast('Julat maksimum 366 hari.', 'error'); Object.assign(S.adm.db, { custom: true, from: a, to: b }); renderDashboard(); },
  'db-adv-clear': () => { S.adm.db.custom = false; renderDashboard(); },
  'db-csv': () => dbCsv(), 'db-refresh': () => fetchDash(true), 'db-remind': () => dbRemind(),
  'db-sort': el => { const t = S.adm.db.tbl, k = el.dataset.k; if (t.sort === k) t.dir *= -1; else { t.sort = k; t.dir = k === 'nama' ? 1 : -1; } renderDbTable(); },
  'db-page': el => { S.adm.db.tbl.page = +el.dataset.p; renderDbTable(); },
  'go-ind': el => { closeMenu(); go('individu', { uid: el.dataset.uid }); },
  'ind-mode': el => { S.adm.ind.mode = el.dataset.v; renderIndividu(); },
  'ind-pdf': () => indDownload('pdf'), 'ind-sheet': () => indDownload('sheets'),
  'am-add': () => amalanModal(''), 'am-edit': el => amalanModal(el.dataset.id), 'am-status': el => amalanStatus(el.dataset.id, el.dataset.v),
  'am-f': el => { S.adm.am.f = el.dataset.v; renderAmalanAdmin(); },
  'am-mv': el => { const ids = activeOrder().filter(id => S.amalan.find(a => a.id === id).status === 'aktif'), i = ids.indexOf(el.dataset.id), j = i + (+el.dataset.dv); if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; saveOrder(ids.concat(activeOrder().filter(id => ids.indexOf(id) < 0))); },
  'ah-menu': el => ahliMenu(el), 'ah-edit': el => ahliEdit(el.dataset.id),
  'ah-reset': el => { closeMenu(); ahliReset(el.dataset.id); }, 'ah-status': el => { closeMenu(); ahliStatus(el.dataset.id, el.dataset.v); }, 'ah-role': el => { closeMenu(); ahliRole(el.dataset.id, el.dataset.v); },
  'ah-page': el => { S.adm.ah.page = +el.dataset.p; paintAhli(); },
  'ah-refresh': () => { $('#ahTable').classList.add('dim'); loadUsers(true).then(() => { $('#ahTable').classList.remove('dim'); paintAhli(); toast('Senarai ahli dikemas kini.', 'success'); }).catch(e => { $('#ahTable').classList.remove('dim'); toast(e.message, 'error'); }); },
  'ah-csv': () => ahliCsv(),
  'lp-skop': el => { S.adm.lp.skop = el.dataset.v; paintLapSteps(); if (el.dataset.v === 'individu') setTimeout(() => { const i = $('#lpCombo input'); if (i) i.focus(); }, 30); },
  'lp-fmt': el => { const L = S.adm.lp; L.fmt[el.dataset.v] = !L.fmt[el.dataset.v]; paintLapSteps(); },
  'lp-mod': el => { S.adm.lp.mod = el.dataset.v; paintLapSteps(); },
  'lp-reset': () => { Object.assign(S.adm.lp, { skop: 'semua', uid: '', mod: 'bulanan', y: +S.today.slice(0, 4), m: +S.today.slice(5, 7), fmt: { sheets: true, pdf: true, csv: false } }); paintLapSteps(); },
  'lp-gen': () => lapGenerate(),
  'lp-page': el => { S.adm.lp.page = +el.dataset.p; paintLapArchive(); },
  'lp-open': el => { const r = (S.adm.lp.list || []).find(x => x.id === el.dataset.id); if (r) openReport(r); },
  'tt-save': () => saveTetapan(), 'tt-reset': () => { S.adm.tt = null; renderTetapan(); },
  copy: el => copyText(el.dataset.v),
  reload: () => { flush(); setTimeout(() => location.reload(), 150); }
};
function bindGlobal() {
  document.addEventListener('click', ev => {
    if (menuEl && !ev.target.closest('.menu') && !ev.target.closest('[data-act="ah-menu"]')) closeMenu();
    const rv = ev.target.closest('[data-reveal]');
    if (rv) { const i = $('#' + rv.dataset.reveal); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; rv.textContent = show ? 'Sorok' : 'Papar'; return; }
    const au = ev.target.closest('[data-auth]'); if (au) { showAuth(au.dataset.auth); return; }
    const g = ev.target.closest('[data-go]'); if (g && !g.disabled) { ev.preventDefault(); go(g.dataset.go); return; }
    const a = ev.target.closest('[data-act]');
    if (a && !a.disabled && ACT[a.dataset.act]) { ev.preventDefault(); ACT[a.dataset.act](a, ev); return; }
    const sync = ev.target.closest('.js-sync[data-state="error"], .js-sync[data-state="offline"]'); if (sync) { S.retry = 0; flush(); }
  });
  document.addEventListener('change', ev => {
    const t = ev.target, id = t.id;
    if (id === 'dnInput' && t.value) setDate(t.value > S.today ? S.today : t.value);
    else if (id === 'anMonth') { S.an.m = +t.value; renderAnalisis(); }
    else if (id === 'anYear') { S.an.y = +t.value; if (S.an.y === +S.today.slice(0, 4) && S.an.m > +S.today.slice(5, 7)) S.an.m = +S.today.slice(5, 7); renderAnalisis(); }
    else if (id === 'anAmSel') { S.an.am = t.value; S.an.page = 1; renderHist(); }
    else if (id === 'anDate') { S.an.d = t.value; S.an.page = 1; renderHist(); }
    else if (id === 'anStSel') { S.an.st = t.value; S.an.page = 1; renderHist(); }
    else if (id === 'pfOptin') { /* disimpan apabila klik Simpan */ }
    else if (id === 'pfTheme') applyTheme(t.checked ? 'dark' : 'light');
    else if (id === 'dbMonth' || id === 'dbYear') { const f = S.adm.db; f.m = +$('#dbMonth').value; f.y = +$('#dbYear').value; if (f.y === +S.today.slice(0, 4) && f.m > +S.today.slice(5, 7)) f.m = +S.today.slice(5, 7); f.custom = false; renderDashboard(); }
    else if (id === 'indMonth') { S.adm.ind.m = +t.value; renderIndividu(); }
    else if (id === 'indYear') { const s = S.adm.ind; s.y = +t.value; if (s.y === +S.today.slice(0, 4) && s.m > +S.today.slice(5, 7)) s.m = +S.today.slice(5, 7); renderIndividu(); }
    else if (id === 'ahG' || id === 'ahS' || id === 'ahR') { const f = S.adm.ah; f.g = $('#ahG').value; f.s = $('#ahS').value; f.r = $('#ahR').value; f.page = 1; paintAhli(); }
    else if (id === 'lpMonth') { S.adm.lp.m = +t.value; paintLapSteps(); }
    else if (id === 'lpYear') { const L = S.adm.lp; L.y = +t.value; if (L.y === +S.today.slice(0, 4) && L.m > +S.today.slice(5, 7)) L.m = +S.today.slice(5, 7); paintLapSteps(); }
  });
  const onSearch = debounce(id => {
    if (id === 'anQ') { S.an.q = $('#anQ').value; S.an.page = 1; renderHist(); }
    else if (id === 'dbQ') { S.adm.db.tbl.q = $('#dbQ').value; S.adm.db.tbl.page = 1; renderDbTable(); }
    else if (id === 'amQ') { S.adm.am.q = $('#amQ').value; renderAmalanAdmin(); }
    else if (id === 'ahQ') { S.adm.ah.q = $('#ahQ').value; S.adm.ah.page = 1; paintAhli(); }
  }, 200);
  document.addEventListener('input', ev => {
    const id = ev.target.id;
    if (['anQ', 'dbQ', 'amQ', 'ahQ'].indexOf(id) >= 0) onSearch(id);
    else if (id === 'dfPass') renderStrength($('#dfStrength'), ev.target.value);
    else if (id === 'pfNew') renderStrength($('#pfStrength'), ev.target.value);
    if (ev.target.classList.contains('is-invalid')) { ev.target.classList.remove('is-invalid'); const e = ev.target.closest('.field'); if (e) { const er = e.querySelector('.err'); if (er) er.textContent = ''; } }
  });
  // Tooltip untuk elemen data-tip
  document.addEventListener('pointerover', ev => { const t = ev.target.closest('[data-tip]'); if (t && !t.closest('.chart')) showTip(ev.clientX, ev.clientY, t.dataset.tip); });
  document.addEventListener('pointermove', ev => { const t = ev.target.closest('[data-tip]'); if (t && !t.closest('.chart') && !$('#tip').hidden) showTip(ev.clientX, ev.clientY, t.dataset.tip); });
  document.addEventListener('pointerout', ev => { const t = ev.target.closest('[data-tip]'); if (t && !t.contains(ev.relatedTarget)) hideTip(); });
  document.addEventListener('scroll', () => { hideTip(); closeMenu(); }, { passive: true });
  // Papan kekunci: ← / → tukar hari dalam Tanda Harian
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') { closeDrawer(); closeMenu(); }
    if (S.view !== 'tanda' || !S.me || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    const tag = (ev.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'select' || tag === 'textarea' || $('.modal-bg')) return;
    if (ev.key === 'ArrowLeft') { ev.preventDefault(); ACT['day-prev'](); } else if (ev.key === 'ArrowRight') { ev.preventDefault(); ACT['day-next'](); }
  });
  $('#loginForm').addEventListener('submit', doLogin);
  $('#daftarForm').addEventListener('submit', doDaftar);
  // Sync: cuba semula apabila kembali dalam talian / sebelum tab disembunyikan
  window.addEventListener('online', () => { S.retry = 0; flush(); });
  window.addEventListener('offline', () => { if (S.queue.length) setSync('offline'); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
    else if (S.me) { const t = D.todayTz(); if (t !== S.today) { const wasToday = S.date === S.today; S.today = t; if (wasToday) S.date = t; resetAct(); if (RENDER[S.view]) RENDER[S.view](); } }
  });
  window.addEventListener('resize', debounce(() => {
    (CHARTS[S.view] || []).forEach(fn => fn());
    if (S.view === 'tanda' && S.me) { $('#dnLabel').textContent = isMobile() ? D.mid(S.date) : D.long(S.date); renderTdSummary(); }
  }, 150));
}

// ════════ 19. PERMULAAN ════════
/** Papar status awam pada skrin log masuk (setup / pendaftaran dibuka). */
function applyPub(p) {
  if (!p) return;
  $('#setupAlert').hidden = p.setup !== false;
  if (p.daftar === false) $('#toDaftarRow').innerHTML = '<span class="muted">Pendaftaran ditutup buat masa ini. Hubungi admin kumpulan.</span>';
}
/** Notis versi baharu (dari service worker) — pengguna pilih bila mahu muat semula. */
function toastUpdate() {
  if ($('#toastUpdate')) return;
  const el = document.createElement('div');
  el.className = 'toast'; el.id = 'toastUpdate'; el.setAttribute('role', 'status');
  el.innerHTML = `<span class="tile tile--info">${ic('refresh')}</span><div><b>Versi baharu tersedia</b><span>Muat semula untuk menggunakan versi terkini.</span><div><button class="btn btn-primary btn-sm" data-act="reload">Muat semula</button></div></div>`;
  $('#toastRoot').appendChild(el);
}
function init() {
  hydrateIcons();
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
  bindGlobal();
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'update') toastUpdate(); });
  applyPub(LS.get('ma_pub', {}));
  if (!gasReady()) { const a = $('#setupAlert'); a.querySelector('span').innerHTML = 'Konfigurasi belum lengkap: isi <b>GAS_URL</b> dalam fail <b>js/config.js</b> dengan URL <b>/exec</b> Apps Script.'; a.hidden = false; }
  else {
    // Maklumat awam (nama kumpulan, status pendaftaran) — tidak menyekat paparan; juga "memanaskan" pelayan
    apiGet('config').then(r => { if (r && r.success) { LS.set('ma_pub', r.data); applyPub(r.data); } }).catch(() => { });
  }
  const tok = LS.get('ma_tok'), boot = LS.get('ma_boot');
  if (tok && boot && boot.me) {
    // Buka serta-merta daripada cache tempatan, kemudian sahkan dengan pelayan
    S.token = tok;
    const q = LS.get('ma_q', { uid: '', ops: [] });
    S.queue = q && q.uid === boot.me.id ? (q.ops || []) : [];
    // v2.2: zon masa kini Africa/Cairo. Salinan peranti dari v2.1 masih menyimpan Kuala Lumpur —
    // betulkan SEKALI supaya paparan pertama terus tepat (pelayan mengesahkan sejurus kemudian).
    if (!LS.get('ma_zon') && boot.cfg && boot.cfg.ZonMasa === 'Asia/Kuala_Lumpur') boot.cfg.ZonMasa = 'Africa/Cairo';
    LS.set('ma_zon', 1);
    hydrate(boot); S.date = S.today;
    if (boot.me.role === 'admin') admLoad(); // data admin terakhir dari peranti → semua menu serta-merta
    enterApp();
    // SATU panggilan: sahkan sesi + data ahli terkini (+ bundle admin)
    api('boot', { bundle: boot.me.role === 'admin' }).then(res => {
      if (!res.success) return;
      const v = S.view;
      hydrate(res.data); saveBootSoon(); renderUserChrome();
      if (res.data.adm) admIngest(res.data.adm);
      if (S.view === v && RENDER[v] && !document.activeElement.matches('input,select,textarea')) RENDER[v]();
      if (S.queue.length) flush();
    }).catch(() => { if (S.queue.length) setSync('offline'); });
  } else showAuth('login');
  document.body.classList.remove('booting');
  const sp = $('#splash'); sp.classList.add('is-out'); setTimeout(() => sp.remove(), 300);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
