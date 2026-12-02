/* ════════════════════════════════════════════════════════════════════
   MUTABAAH AMAL — sw.js (Service Worker)
   Kulit aplikasi (HTML/CSS/JS/fon) disimpan dalam peranti → aplikasi dibuka SERTA-MERTA,
   malah ketika talian lemah. Data API (Apps Script) TIDAK PERNAH dicache di sini.
   Strategi: stale-while-revalidate — papar salinan peranti dahulu, semak versi baharu di latar,
   dan beritahu pengguna "Versi baharu tersedia" apabila fail di GitHub berubah.
   Apabila mengemas kini laman: naikkan VERSI di bawah DAN ?v= dalam index.html.
   ════════════════════════════════════════════════════════════════════ */
const VERSI = '2.1.0';
const CACHE = 'mutabaah-' + VERSI;
const SHELL = ['./', 'index.html', 'favicon.svg', 'manifest.webmanifest',
  'css/style.css?v=' + VERSI, 'js/config.js?v=' + VERSI, 'js/core.js?v=' + VERSI,
  'js/api.js?v=' + VERSI, 'js/admin.js?v=' + VERSI, 'js/app.js?v=' + VERSI];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mutabaah-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isApi = u => /(^|\.)script\.google(usercontent)?\.com$/.test(u.hostname) || /\/exec$/.test(u.pathname);
const isFont = u => u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || isApi(url)) return;              // API & POST: terus ke rangkaian
  if (req.mode === 'navigate') { e.respondWith(navigasi(e)); return; }
  if (url.origin === location.origin) { e.respondWith(swr(e, req)); return; }
  if (isFont(url)) { e.respondWith(cacheDulu(req)); return; }
});

/** HTML: papar salinan peranti serta-merta; semak versi baharu di latar dan beritahu halaman jika berubah. */
async function navigasi(e) {
  const cache = await caches.open(CACHE);
  const lama = await cache.match('index.html') || await cache.match('./');
  const baru = fetch(e.request, { cache: 'no-cache' }).then(async res => {
    if (res && res.ok) {
      const teks = await res.clone().text();
      if (lama && (await lama.clone().text()) !== teks) maklum({ type: 'update' });
      await cache.put('index.html', res.clone());
    }
    return res;
  }).catch(() => null);
  if (lama) { e.waitUntil(baru); return lama; }
  return (await baru) || new Response('<h1>Tiada sambungan</h1><p>Sila sambung ke internet dan cuba lagi.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
/** CSS/JS/ikon: salinan peranti dahulu, kemas kini senyap di latar (untuk pemuatan seterusnya). */
async function swr(e, req) {
  const cache = await caches.open(CACHE);
  const ada = await cache.match(req);
  const segar = fetch(req, { cache: 'no-cache' }).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  if (ada) { e.waitUntil(segar); return ada; }
  return (await segar) || Response.error();
}
/** Fon Google: tidak berubah → cache dahulu. */
async function cacheDulu(req) {
  const cache = await caches.open(CACHE);
  const ada = await cache.match(req);
  if (ada) return ada;
  try { const res = await fetch(req); if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()); return res; }
  catch (x) { return Response.error(); }
}
async function maklum(msg) { (await self.clients.matchAll({ type: 'window' })).forEach(c => c.postMessage(msg)); }
