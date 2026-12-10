/* ════════════════════════════════════════════════════════════════════
   MUTABAAH AMAL — js/api.js
   Pengangkutan REST (fetch → Google Apps Script) + enjin sync optimistic (baris gilir localStorage)
   ════════════════════════════════════════════════════════════════════ */
'use strict';
// ════════ 3. API (REST → Google Apps Script) & ENJIN SYNC ════════
const GAS_URL = (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) || '';
const TIMEOUT_MS = (window.APP_CONFIG && window.APP_CONFIG.TIMEOUT_MS) || 30000;
const gasReady = () => !/GANTI|XXXX/.test(GAS_URL) && (/^https:\/\/script\.google(usercontent)?\.com\/.+\/exec/.test(GAS_URL) || /^https?:\/\/localhost[:/]/.test(GAS_URL));

/**
 * Satu-satunya laluan ke pelayan: POST text/plain (permintaan "simple" → tiada CORS preflight).
 * Token sesi dihantar dalam BODY, tidak pernah dalam URL.
 * @param {string} action  contoh 'marks.sync'
 * @param {object} payload data permintaan
 * @param {{keepalive?:boolean, timeout?:number}} opt keepalive=true untuk sync semasa tab ditutup
 */
async function api(action, payload = {}, opt = {}) {
  if (!gasReady()) throw new Error('Konfigurasi belum lengkap: isi GAS_URL dalam js/config.js dengan URL /exec Apps Script.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opt.timeout || TIMEOUT_MS);
  let res;
  try {
    res = await fetch(GAS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB text/plain — JSON mencetuskan preflight yang disekat GAS
      body: JSON.stringify({ action, token: S.token, data: payload }),
      redirect: 'follow', cache: 'no-store', keepalive: !!opt.keepalive, signal: ctrl.signal
    });
  } catch (e) {
    throw new Error(e && e.name === 'AbortError' ? 'Pelayan lambat bertindak balas. Sila cuba lagi.' : 'Tiada sambungan ke pelayan. Semak internet anda.');
  } finally { clearTimeout(timer); }
  if (!res.ok) throw new Error('Ralat pelayan (' + res.status + '). Cuba sebentar lagi.');
  let json;
  try { json = await res.json(); }
  catch (e) { throw new Error('Respons pelayan tidak sah. Pastikan Web App di-deploy dengan akses "Anyone" dan URL dalam js/config.js betul.'); }
  if (json.token) setToken(json.token); // sesi gelongsor
  if (!json.success && json.code === 'AUTH') { forceLogout(json.message); const er = new Error(json.message); er.code = 'AUTH'; throw er; }
  return json;
}
/** GET awam (tiada token): ping & config. */
async function apiGet(action) {
  if (!gasReady()) throw new Error('GAS_URL belum diisi.');
  const res = await fetch(GAS_URL + (GAS_URL.indexOf('?') >= 0 ? '&' : '?') + 'action=' + encodeURIComponent(action), { redirect: 'follow', cache: 'no-store' });
  return res.json();
}
/** Panaskan pelayan Apps Script semasa skrin dibuka → log masuk pertama lebih pantas. */
function warmUp() { if (gasReady()) apiGet('ping').catch(() => { }); }
function setToken(t) { S.token = t; LS.set('ma_tok', t); }

function setSync(state) {
  S.syncState = state;
  const map = {
    saved: [ic('cloudCheck', 'ic--xs'), 'Tersimpan'], pending: ['<span class="spin"></span>', 'Menyimpan…'], saving: ['<span class="spin"></span>', 'Menyimpan…'],
    error: [ic('alert', 'ic--xs'), 'Gagal disimpan · Cuba semula'], offline: [ic('cloudOff', 'ic--xs'), 'Luar talian · disimpan setempat']
  };
  const [i, t] = map[state] || map.saved;
  $$('.js-sync').forEach(el => {
    el.dataset.state = state;
    const auto = el.classList.contains('sync-chip') && state === 'saved' ? 'Tersimpan automatik' : t;
    el.innerHTML = i + '<span>' + auto + '</span>';
  });
}
function persistQueue() { LS.set('ma_q', { uid: S.me ? S.me.id : '', ops: S.queue }); }
/** Masukkan perubahan ke baris gilir (yang terkini menang untuk tarikh+amalan yang sama). */
function enqueue(op) {
  S.queue = S.queue.filter(o => !(o.d === op.d && o.a === op.a));
  S.queue.push(Object.assign({ t: D.nowHM() }, op));
  persistQueue();
  setSync('pending');
  scheduleFlush(500);
}
let flushTimer = null;
function scheduleFlush(ms) { clearTimeout(flushTimer); flushTimer = setTimeout(flush, ms); }
function flush() {
  if (!S.token || S.syncing) return;
  if (!S.queue.length) { setSync('saved'); return; }
  if (navigator.onLine === false) { setSync('offline'); return; }
  S.syncing = true; setSync('saving');
  const batch = S.queue.slice(0, 300);
  const hidden = document.visibilityState === 'hidden'; // tab ditutup/diminimumkan → keepalive supaya permintaan tidak terputus
  api('marks.sync', { ops: batch.map(o => o.x ? { d: o.d, a: o.a, c: false, x: true } : { d: o.d, a: o.a, c: o.c, v: o.v || '' }) }, { keepalive: hidden }).then(res => {
    S.syncing = false;
    if (!res.success) throw Object.assign(new Error(res.message), { code: res.code });
    S.queue = S.queue.filter(o => batch.indexOf(o) < 0);
    persistQueue();
    // Selaraskan masa "Ditanda" (✓ dan ✗) dengan pelayan, kekalkan perubahan yang masih menunggu
    const dd = (res.data && res.data.days) || {}, dx = (res.data && res.data.daysX) || {};
    Object.keys(Object.assign({}, dd, dx)).forEach(d => {
      const pend = new Set(S.queue.filter(o => o.d === d).map(o => o.a));
      [[S.marks, dd[d]], [S.tidak, dx[d]]].forEach(([store, srv0]) => {
        const srv = srv0 || {}, cur = store[d] || {}, merged = {};
        Object.keys(srv).forEach(a => { if (!pend.has(a)) merged[a] = srv[a]; });
        pend.forEach(a => { if (cur[a] !== undefined) merged[a] = cur[a]; });
        if (Object.keys(merged).length) store[d] = merged; else delete store[d];
      });
    });
    S.retry = 0; saveBootSoon(); marksChanged();
    if (S.view === 'tanda') $$('#tdList .amal').forEach(r => patchRow(r.dataset.a));
    if (S.queue.length) scheduleFlush(150); else setSync('saved');
  }).catch(err => {
    S.syncing = false;
    if (err.code === 'AUTH') return;
    S.retry++;
    setSync(navigator.onLine === false ? 'offline' : 'error');
    scheduleFlush(Math.min(30000, 1500 * Math.pow(2, S.retry)));
  });
}
/** Tetapkan keadaan satu amalan pada satu hari: 'y' (✓ dibuat, nilai v) · 'x' (✗ tidak dibuat) · '' (belum). */
function setMark(d, aid, st, hm, v) {
  const day = S.marks[d] || (S.marks[d] = {}), dx = S.tidak[d] || (S.tidak[d] = {});
  if (st === 'y') { day[aid] = [hm || (day[aid] && day[aid][0]) || D.nowHM(), v || '']; delete dx[aid]; }
  else if (st === 'x') { dx[aid] = hm || D.nowHM(); delete day[aid]; }
  else { delete day[aid]; delete dx[aid]; }
  if (!Object.keys(day).length) delete S.marks[d];
  if (!Object.keys(dx).length) delete S.tidak[d];
}
function applyQueue() {
  S.queue.forEach(o => {
    const prev = (S.marks[o.d] || {})[o.a];
    setMark(o.d, o.a, o.c ? 'y' : o.x ? 'x' : '', o.c ? ((prev && prev[0]) || o.t || '') : ((S.tidak[o.d] || {})[o.a] || o.t || ''), o.v || '');
  });
}
