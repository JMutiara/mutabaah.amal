/* ════════════════════════════════════════════════════════════════════
   MUTABAAH AMAL — js/core.js
   Teras: utiliti, tarikh, ikon, keadaan aplikasi, enjin analitik, carta SVG, modal/toast/tooltip
   ════════════════════════════════════════════════════════════════════ */
'use strict';
// ════════ 0. UTILITI ════════
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const isMobile = () => matchMedia('(max-width: 767.98px)').matches;
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* kuota penuh / mod peribadi */ } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { } }
};

const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
const BLN = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
const DOW_MON = ['ISN', 'SEL', 'RAB', 'KHA', 'JUM', 'SAB', 'AHD'];
const KAT_DEFAULT = ['Fardhu', 'Sunat', 'Qiam', 'Tilawah', 'Zikir', 'Infaq', 'Ilmu', 'Lain-lain'];
const ADMIN_VIEWS = ['dashboard', 'individu', 'amalan', 'ahli', 'laporan', 'tetapan'];
const TITLES = { tanda: 'Tanda Harian', analisis: 'Analisis Saya', profil: 'Profil', dashboard: 'Konsol Pengurusan', individu: 'Analisis Individu', amalan: 'Urus Amalan', ahli: 'Urus Ahli', laporan: 'Laporan', tetapan: 'Tetapan' };

/** Tarikh sebagai rentetan 'yyyy-MM-dd' — semua kiraan dalam UTC supaya tiada anjakan zon masa. */
const D = {
  add(ds, n) { const d = new Date(ds + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
  diff(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5); },
  dow(ds) { return new Date(ds + 'T00:00:00Z').getUTCDay(); },
  last(ym) { const [y, m] = ym.split('-').map(Number); return ym + '-' + pad(new Date(Date.UTC(y, m, 0)).getUTCDate()); },
  ym(y, m) { return y + '-' + pad(m); },
  range(a, b) { const o = []; for (let d = a; d <= b; d = D.add(d, 1)) o.push(d); return o; },
  long(ds) { return HARI[D.dow(ds)] + ', ' + (+ds.slice(8)) + ' ' + BULAN[+ds.slice(5, 7) - 1] + ' ' + ds.slice(0, 4); },
  mid(ds) { return HARI[D.dow(ds)] + ', ' + (+ds.slice(8)) + ' ' + BLN[+ds.slice(5, 7) - 1] + ' ' + ds.slice(0, 4); },
  short(ds) { return ds ? (+ds.slice(8)) + ' ' + BLN[+ds.slice(5, 7) - 1] + ' ' + ds.slice(0, 4) : '—'; },
  dm(ds) { return (+ds.slice(8)) + ' ' + BLN[+ds.slice(5, 7) - 1]; },
  time(hm) { if (!hm || hm.length < 4) return ''; const h = +hm.slice(0, 2), m = hm.slice(2, 4); const h12 = h % 12 === 0 ? 12 : h % 12; return pad(h12) + ':' + m + ' ' + (h < 12 ? 'PG' : 'PTG'); },
  dt(s) { if (!s) return '—'; const d = s.slice(0, 10), t = s.slice(11, 16); return (d === S.today ? 'Hari ini' : D.short(d)) + (t ? ', ' + D.time(t.replace(':', '')) : ''); },
  /** Tarikh "hari ini" (yyyy-MM-dd) pada zon masa kumpulan (Tetapan › Zon Masa, lalai Africa/Cairo). */
  todayTz() {
    try { const p = tzParts(); if (p.year) return p.year + '-' + p.month + '-' + p.day; } catch (e) { }
    const n = new Date(); return n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate());
  },
  /** Masa sekarang (HHmm) pada zon masa kumpulan — dicap pada setiap amalan yang ditanda. */
  nowHM() {
    try { const p = tzParts(); if (p.hour) return pad(+p.hour % 24) + p.minute; } catch (e) { }
    const n = new Date(); return pad(n.getHours()) + pad(n.getMinutes());
  }
};
/* Zon masa: formatter Intl dibina SEKALI bagi setiap zon dan diguna semula (membina formatter
   baharu setiap kali menanda adalah operasi paling mahal di sini). formatToParts → tidak
   bergantung pada susunan tarikh locale pelayar. Waktu musim panas Mesir diurus oleh pelayar. */
const ZON_LALAI = 'Africa/Cairo';
const TZF = {};
function tzParts() {
  const z = (S.cfg && S.cfg.ZonMasa) || ZON_LALAI;
  let f = TZF[z];
  if (!f) {
    const opt = zon => new Intl.DateTimeFormat('en-GB', { timeZone: zon, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    try { f = opt(z); } catch (e) { f = TZF[ZON_LALAI] || opt(ZON_LALAI); }   // nama zon tidak sah → guna lalai
    TZF[z] = f;
  }
  const o = {}; f.formatToParts(new Date()).forEach(x => { o[x.type] = x.value; });
  return o;
}
const initials = nama => String(nama || '?').split(/\s+/).filter(w => w && !/^(bin|binti|bt|b\.|a\/l|a\/p)$/i.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
const fmtPct = (v, dec = 0) => v === null || v === undefined || isNaN(v) ? '–' : (dec ? Number(v).toFixed(dec) : Math.round(v)) + '%';

// ════════ 1. IKON (gaya Lucide, garisan 1.75) ════════
const IC = {
  check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', xCircle: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>', chevL: '<path d="m15 18-6-6 6-6"/>', chevR: '<path d="m9 18 6-6-6-6"/>', chevD: '<path d="m6 9 6 6 6-6"/>', chevU: '<path d="m18 15-6-6-6 6"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  calCheck: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M9 16l2 2 4-4"/>',
  calGrid: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  hourglass: '<path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2"/>',
  circle: '<circle cx="12" cy="12" r="9"/>', clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  userCircle: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M7 20.66V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.66"/>',
  userPlus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  userSearch: '<circle cx="10" cy="7" r="4"/><path d="M10.3 15H7a4 4 0 0 0-4 4v2"/><circle cx="17" cy="17" r="3"/><path d="m21 21-1.9-1.9"/>',
  userX: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m17 8 5 5M22 8l-5 5"/>',
  userCheck: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  listChecks: '<path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"/>',
  barChart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
  barChart2: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><rect x="15" y="5" width="4" height="12" rx="1"/><rect x="7" y="8" width="4" height="9" rx="1"/>',
  lineChart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  trendUp: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>', trendDown: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
  fileText: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>',
  fileSheet: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h8M8 17h8M12 11v8"/>',
  fileCsv: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M8 13h2M8 17h2M14 13h2M14 17h2"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', plus: '<path d="M5 12h14M12 5v14"/>', minus: '<path d="M5 12h14"/>',
  grip: '<circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/>',
  more: '<circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  bellRing: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0M4 2C2.8 3.7 2 5.7 2 8M22 8c0-2.3-.8-4.3-2-6"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  shieldMinus: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M9 12h6"/>',
  shieldPlus: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M9 12h6M12 9v6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', arrowR: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  settings: '<path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  pencil: '<path d="M21.17 6.81a1 1 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>',
  archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"/>',
  undo: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
  key: '<path d="M2.59 17.41A2 2 0 0 0 2 18.83V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.17a2 2 0 0 0 1.41-.59l.82-.82a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  idCard: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M15 8h2M15 12h2M7 16h6"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  cloudCheck: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/><path d="m9.5 14 2 2 3.5-3.5"/>',
  cloudOff: '<path d="m2 2 20 20M5.78 5.78A7 7 0 0 0 9 19h8.5a4.5 4.5 0 0 0 1.31-.2M21.53 16.82A4.5 4.5 0 0 0 17.5 10h-1.79A7 7 0 0 0 10 5.07"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  external: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  sort: '<path d="m7 15 5 5 5-5M7 9l5-5 5 5"/>',
  male: '<circle cx="12" cy="5" r="2"/><path d="M10 22v-6H8.5l1-7h5l1 7H14v6"/>', female: '<circle cx="12" cy="5" r="2"/><path d="M10 22v-5H7.5l2.5-8h4l2.5 8H14v5"/>'
};
/** Jalankan kerja tidak penting apabila pelayar lapang (tidak mengganggu interaksi pengguna). */
const idle = fn => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200));
/** Bar kemajuan nipis di atas skrin — hanya untuk permintaan yang pengguna sedang tunggu, dan hanya jika >120 ms. */
let netN = 0, netT = null;
function netStart() { netN++; if (netN === 1) { clearTimeout(netT); netT = setTimeout(() => { const b = $('#netbar'); if (b && netN) { b.className = 'netbar'; void b.offsetWidth; b.className = 'netbar on'; } }, 120); } }
function netEnd() { netN = Math.max(0, netN - 1); if (!netN) { clearTimeout(netT); const b = $('#netbar'); if (b && b.classList.contains('on')) { b.className = 'netbar done'; setTimeout(() => { if (!netN) b.className = 'netbar'; }, 500); } } }
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;
function hydrateIcons(root = document) { $$('i[data-ic]', root).forEach(el => { el.outerHTML = ic(el.dataset.ic, el.className); }); }

// ════════ 2. KEADAAN APLIKASI ════════
const S = {
  token: null, me: null, cfg: {}, amalan: [], kategori: KAT_DEFAULT, today: '', years: [],
  marks: {}, tidak: {}, loadedYears: {}, yearLoading: {},   // marks = ✓ dibuat · tidak = ✗ tidak dibuat { d: { aid: 'HHmm' } }
  view: 'tanda', date: '', tdFilter: 'semua',
  an: { mode: 'bulanan', y: 0, m: 0, q: '', am: '', d: '', st: '', page: 1 },
  queue: [], syncing: false, retry: 0, syncState: 'saved',
  ver: 0, meVer: 0, rkey: {}, scroll: {}, // versi data (memo render) & kedudukan tatal setiap halaman
  adm: {
    users: null, usersAt: 0, grp: {}, ring: {}, ringAt: {}, ringInflight: {},
    db: { g: '', y: 0, m: 0, from: '', to: '', custom: false, cache: {}, tbl: { q: '', sort: 'pct', dir: -1, page: 1 } },
    ind: { uid: '', mode: 'bulanan', y: 0, m: 0, cache: {} },
    am: { f: 'semua', q: '' },
    ah: { q: '', g: '', s: '', r: '', page: 1 },
    lp: { skop: 'semua', uid: '', mod: 'bulanan', y: 0, m: 0, fmt: { sheets: true, pdf: true, csv: false }, list: null, page: 1, busy: false, quota: null },
    tt: null
  }
};
const CHARTS = {}; // { view: [fungsi lukis] } — dilukis semula apabila saiz skrin berubah
const chartsOf = v => (CHARTS[v] || (CHARTS[v] = []));

// ════════ 6. ENJIN ANALITIK (klien) ════════
function aktifPada(a, d) { const t = a.tempoh || [[a.mula, a.arkib || null]]; for (let i = 0; i < t.length; i++) { const p = t[i]; if (p[0] <= d && (!p[1] || d <= p[1])) return true; } return false; }
const actMemo = new Map();
function actOn(d) { let v = actMemo.get(d); if (!v) { v = S.amalan.filter(a => aktifPada(a, d)); actMemo.set(d, v); } return v; }
function resetAct() { actMemo.clear(); S.ver++; }
let _myStart = null;
function marksChanged() { _myStart = null; S.ver++; }
function startOf(user, marks, tidak) {
  let s = user.dibuat || '9999-12-31';
  for (const d in marks) if (d < s && Object.keys(marks[d]).length) s = d;
  for (const d in (tidak || {})) if (d < s && Object.keys(tidak[d]).length) s = d;
  return s;
}
function myStart() { if (!_myStart) _myStart = startOf(S.me, S.marks, S.tidak); return _myStart; }
/**
 * Kalkulator statistik untuk satu set rekod (peribadi atau ahli lain).
 * marks = ✓ dibuat, tidak = ✗ tidak dibuat. n = ✓, x = ✗, den − n − x = belum ditanda. pct = ✓ ÷ den (tidak berubah).
 */
function makeStats(marks, start, today, tidak) {
  tidak = tidak || {};
  return {
    start,
    day(d) {
      const A = actOn(d), day = marks[d] || {}, dx = tidak[d] || {}; let n = 0, x = 0;
      A.forEach(a => { if (day[a.id]) n++; else if (dx[a.id] !== undefined) x++; });
      return { n, x, t: A.length, pct: A.length ? Math.round(n / A.length * 100) : null };
    },
    range(from, to) {
      const end = to < today ? to : today;
      const r = { n: 0, x: 0, den: 0, hari: 0, hariTanda: 0, hariLengkap: 0, am: {}, per: {}, dow: [0, 0, 0, 0, 0, 0, 0], pct: null };
      for (let d = from < start ? start : from; d <= end; d = D.add(d, 1)) {
        const A = actOn(d); if (!A.length) continue;
        const day = marks[d] || {}, dx = tidak[d] || {}; let k = 0, kx = 0;
        A.forEach(a => {
          const s = r.am[a.id] || (r.am[a.id] = { n: 0, x: 0, den: 0 }); s.den++;
          if (day[a.id]) { s.n++; k++; } else if (dx[a.id] !== undefined) { s.x++; kx++; }
        });
        r.n += k; r.x += kx; r.den += A.length; r.hari++; if (k) r.hariTanda++; if (k + kx === A.length) r.hariLengkap++;
        r.dow[D.dow(d)] += kx;
        r.per[d] = { n: k, x: kx, t: A.length, pct: Math.round(k / A.length * 100) };
      }
      r.pct = r.den ? Math.round(r.n / r.den * 100) : null;
      return r;
    },
    streak() {
      let d = today, n = 0;
      const has = x => marks[x] && Object.keys(marks[x]).length;
      if (!has(d)) d = D.add(d, -1);
      while (has(d)) { n++; d = D.add(d, -1); }
      return n;
    }
  };
}
const PS = () => makeStats(S.marks, myStart(), S.today, S.tidak);
function lastNilai(aid, before) {
  let best = '', bd = '';
  for (const d in S.marks) { const m = S.marks[d][aid]; if (m && m[1] && d > bd && (!before || d < before)) { bd = d; best = m[1]; } }
  return best;
}
function heatClass(p) { return p === null ? '' : p === 0 ? 'zero' : p <= 40 ? 'h1' : p <= 70 ? 'h2' : 'h3'; }

// ════════ 7. CARTA (SVG tulen — tiada library, ikut tema melalui CSS) ════════
let chartSeq = 0;
/** Carta garis: pts=[{lbl, v|null, tip:[...]}], opts={target, h, ticks:[idx], name} */
function lineChart(el, pts, opts = {}) {
  const draw = () => {
    if (!el.isConnected) return;
    const W = Math.max(260, el.clientWidth || 600), H = opts.h || 230;
    const m = { l: 42, r: 16, t: 18, b: 30 }, iw = W - m.l - m.r, ih = H - m.t - m.b, n = pts.length;
    const X = i => m.l + (n <= 1 ? iw / 2 : i * iw / (n - 1)), Y = v => m.t + ih - clamp(v, 0, 100) / 100 * ih;
    const id = 'lg' + (++chartSeq);
    let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc(opts.name || 'Carta trend')}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--primary)" stop-opacity=".26"/><stop offset="1" stop-color="var(--primary)" stop-opacity="0"/></linearGradient></defs>`;
    s += '<g class="grid axis">' + [0, 25, 50, 75, 100].map(v => `<line x1="${m.l}" x2="${W - m.r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${m.l - 8}" y="${Y(v) + 4}" text-anchor="end">${v}%</text>`).join('') + '</g>';
    if (opts.target) s += `<line class="target" x1="${m.l}" x2="${W - m.r}" y1="${Y(opts.target)}" y2="${Y(opts.target)}"/><text class="target-lbl" x="${W - m.r}" y="${Y(opts.target) - 6}" text-anchor="end">Sasaran ${opts.target}%</text>`;
    // Segmen garis (putus pada nilai null)
    const segs = []; let cur = [];
    pts.forEach((p, i) => { if (p.v === null || p.v === undefined) { if (cur.length) segs.push(cur); cur = []; } else cur.push(i); });
    if (cur.length) segs.push(cur);
    segs.forEach(sg => {
      const line = sg.map((i, k) => (k ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(pts[i].v).toFixed(1)).join(' ');
      if (sg.length > 1) s += `<path class="area" fill="url(#${id})" d="${line} L${X(sg[sg.length - 1]).toFixed(1)} ${m.t + ih} L${X(sg[0]).toFixed(1)} ${m.t + ih} Z"/>`;
      s += `<path class="line" d="${line}"/>`;
    });
    if (n <= 45) pts.forEach((p, i) => { if (p.v !== null && p.v !== undefined) s += `<circle class="pt" cx="${X(i)}" cy="${Y(p.v)}" r="4"/>`; });
    const ticks = opts.ticks || pts.map((_, i) => i);
    s += '<g class="axis">' + ticks.map(i => `<text x="${X(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}">${esc(pts[i].lbl)}</text>`).join('') + '</g>';
    s += `<line class="xh" x1="0" x2="0" y1="${m.t}" y2="${m.t + ih}"/><circle class="pt-hi" r="6" cx="-10" cy="-10"/>`;
    s += `<rect class="hit" x="${m.l - 10}" y="0" width="${iw + 20}" height="${H}"/></svg>`;
    el.innerHTML = s;
    const svg = el.querySelector('svg'), hit = svg.querySelector('.hit'), xh = svg.querySelector('.xh'), hi = svg.querySelector('.pt-hi');
    const at = ev => {
      const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) * (W / r.width);
      const i = clamp(Math.round((px - m.l) / (n <= 1 ? 1 : iw / (n - 1))), 0, n - 1);
      const p = pts[i]; el.classList.add('hovering');
      xh.setAttribute('x1', X(i)); xh.setAttribute('x2', X(i));
      if (p.v !== null && p.v !== undefined) { hi.setAttribute('cx', X(i)); hi.setAttribute('cy', Y(p.v)); hi.style.display = ''; } else hi.style.display = 'none';
      showTip(ev.clientX, ev.clientY, p.tip || [p.lbl, p.v === null ? 'Tiada data' : p.v + '%']);
    };
    hit.addEventListener('pointermove', at);
    hit.addEventListener('pointerdown', at);
    hit.addEventListener('pointerleave', () => { el.classList.remove('hovering'); hideTip(); });
  };
  draw();
  chartsOf(S.view).push(draw);
}
function donutHtml(parts, centerBig, centerSmall) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1, nz = parts.filter(p => p.v > 0).length;
  let off = 0, segs = '';
  parts.forEach(p => {
    const len = p.v / total * 100, gap = nz > 1 ? 1.4 : 0;
    if (len > 0) segs += `<circle class="${p.cls}" cx="21" cy="21" r="15.915" fill="none" stroke-width="5" stroke-linecap="butt" stroke-dasharray="${Math.max(0, len - gap)} ${100 - Math.max(0, len - gap)}" stroke-dashoffset="${-off}" data-tip="${esc(p.tip)}"/>`;
    off += len;
  });
  return `<div class="donut"><svg viewBox="0 0 42 42" role="img" aria-label="Pecahan"><circle class="track" cx="21" cy="21" r="15.915" fill="none" stroke-width="5"/>${segs}</svg><div class="donut-c"><b>${esc(centerBig)}</b><span>${esc(centerSmall)}</span></div></div>`;
}
function hbarsHtml(rows) {
  return '<div class="hbars">' + rows.map(r => {
    const lv = r.pct === null ? 1 : r.pct >= 90 ? 4 : r.pct >= 75 ? 3 : r.pct >= 60 ? 2 : 1;
    return `<div class="hbar lv${lv}" data-tip="${esc(r.nm)}|${fmtPct(r.pct)}${r.sub ? ' · ' + esc(r.sub) : ''}"><span class="nm">${esc(r.nm)}</span><div class="bar"><span style="width:${r.pct || 0}%"></span></div><span class="v">${fmtPct(r.pct)}</span></div>`;
  }).join('') + '</div>';
}
function mbarsHtml(vals, curIdx, tipFn) {
  return '<div class="mbars">' + vals.map((v, i) => `<div class="mbar ${i === curIdx ? 'cur' : ''} ${v === null ? 'none' : ''}" data-tip="${esc(tipFn ? tipFn(i, v) : BULAN[i] + '|' + fmtPct(v))}">${i === curIdx && v !== null ? `<span class="top">${fmtPct(v)}</span>` : ''}<div class="col" style="height:${v === null ? 3 : Math.max(3, v * 0.86)}%"></div><span class="lbl">${BLN[i]}</span></div>`).join('') + '</div>';
}
/** Kalendar bulanan (Isnin pertama). mini=true untuk paparan padat. */
function calendarHtml(ym, P, opts = {}) {
  const first = ym + '-01', last = D.last(ym), lead = (D.dow(first) + 6) % 7, start = opts.start || '0000';
  let s = `<div class="cal ${opts.mini ? 'cal--mini' : ''}">` + DOW_MON.map(d => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = lead; i > 0; i--) { const d = D.add(first, -i); s += opts.mini ? '<div></div>' : `<div class="cal-cell out"><span class="d">${+d.slice(8)}</span></div>`; }
  for (let d = first; d <= last; d = D.add(d, 1)) {
    const dn = +d.slice(8), isT = d === S.today;
    if (d > S.today) { s += `<div class="cal-cell future"><span class="d">${dn}</span>${opts.mini ? '' : '<span class="n fx">Masa Hadapan</span>'}</div>`; continue; }
    if (d < start) { s += `<div class="cal-cell pre" data-tip="${esc(D.long(d))}|Sebelum mula">${opts.mini ? dn : `<span class="d">${dn}</span>`}</div>`; continue; }
    const st = P.day(d), cls = heatClass(st.pct);
    const tip = `${D.long(d)}|${st.pct === null ? 'Tiada amalan aktif' : st.pct + '% · ✓ ' + st.n + '/' + st.t + ' dibuat' + (st.x ? ' · ✗ ' + st.x + ' tidak' : '')}`;
    const tag = opts.clickable ? 'button' : 'div', attr = opts.clickable ? ` type="button" data-act="cal-go" data-d="${d}"` : '';
    if (opts.mini) s += `<${tag}${attr} class="cal-cell ${cls} ${isT ? 'today' : ''}" data-tip="${esc(tip)}">${dn}</${tag}>`;
    else s += `<${tag}${attr} class="cal-cell ${cls} ${isT ? 'today' : ''}" data-tip="${esc(tip)}"><span class="d">${dn}</span>${isT ? '<span class="tag">HARI INI</span>' : ''}<span class="p">${st.pct === null ? '–' : st.pct + '%'}</span><span class="n">${st.n}/${st.t} ditanda</span></${tag}>`;
  }
  return s + '</div>';
}
/* ── Analisis ✓ / ✗ (dikongsi: Analisis Saya, Dashboard, Analisis Individu) ──
   T  = { n: ✓, x: ✗, den: peluang, hari?, hariLengkap?, dow?: [Ahd..Sab] ✗ }
   AM = [{ nm, n, x, den }] — satu baris setiap amalan. Warna = identiti; nilai dalam warna teks. */
const pctOf = (v, den, dec = 0) => den ? (dec ? Math.round(v / den * 1000) / 10 : Math.round(v / den * 100)) : null;
function stackBar(n, x, den, cls = '') {
  const b = Math.max(0, den - n - x), w = v => den ? (v / den * 100).toFixed(2) : 0;
  const seg = (v, c, l) => v > 0 ? `<span class="${c}" style="width:${w(v)}%" data-tip="${l}|${v} · ${fmtPct(pctOf(v, den, 1), 1)}"></span>` : '';
  return `<div class="stack ${cls}" role="img" aria-label="Dibuat ${fmtPct(pctOf(n, den))}, tidak dibuat ${fmtPct(pctOf(x, den))}, belum ditanda ${fmtPct(pctOf(b, den))}">${den ? seg(n, 's-y', '✓ Dibuat') + seg(x, 's-x', '✗ Tidak dibuat') + seg(b, 's-b', 'Belum ditanda') : ''}</div>`;
}
const triLegend = () => `<div class="legend"><span><i class="lg-y"></i>Dibuat</span><span><i class="lg-x"></i>Tidak dibuat</span><span><i class="lg-b"></i>Belum ditanda</span></div>`;
function pecahanHtml(T) {
  if (!T || !T.den) return '<div class="chart-empty">Tiada data untuk tempoh ini.</div>';
  const b = Math.max(0, T.den - T.n - T.x), row = (c, i, l, v, sub) => `<div class="pc-row"><span class="pc-ic ${c}">${ic(i, 'ic--sm')}</span><span class="pc-l">${l}<small>${sub}</small></span><b>${v}</b><span class="pc-p">${fmtPct(pctOf(v, T.den, 1), 1)}</span></div>`;
  let h = stackBar(T.n, T.x, T.den, 'stack--lg') + `<div class="pc-rows">
    ${row('y', 'check', 'Dibuat', T.n, 'Ditanda ✓')}${row('x', 'x', 'Tidak dibuat', T.x, 'Ditanda ✗')}${row('b', 'hourglass', 'Belum ditanda', b, 'Tiada ✓ atau ✗')}</div>
    <div class="pc-foot"><span>Kelengkapan penandaan <b>${fmtPct(pctOf(T.n + T.x, T.den))}</b></span>${T.hari ? `<span>Hari lengkap ditanda <b>${T.hariLengkap}/${T.hari}</b></span>` : ''}</div>`;
  return h;
}
const HARI3 = ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
/** Taburan ✗ mengikut hari dalam minggu (Isnin dahulu) — corak hari yang paling kerap ditinggalkan. */
function wkHtml(dow) {
  if (!dow || !dow.some(Boolean)) return '';
  const order = [1, 2, 3, 4, 5, 6, 0], mx = Math.max(...dow), top = dow.indexOf(mx);
  return `<div class="wk"><div class="wk-h"><span>✗ mengikut hari dalam minggu</span><span class="muted">Paling kerap: <b>${HARI[top]}</b></span></div><div class="wk-bars">${order.map(i => `<div class="wk-b ${i === top ? 'top' : ''}" data-tip="${HARI[i]}|✗ ${dow[i]} tanda tidak dibuat"><div class="wk-c"><span style="height:${mx ? Math.max(4, dow[i] / mx * 100) : 4}%"></span></div><small>${HARI3[i]}</small></div>`).join('')}</div></div>`;
}
function ditinggalHtml(AM, max = 5) {
  const rows = AM.filter(r => r.x > 0).sort((a, b) => b.x - a.x || b.x / b.den - a.x / a.den).slice(0, max);
  if (!rows.length) return `<div class="empty"><span class="tile tile--success tile--sm">${ic('checkCircle')}</span>Tiada amalan ditanda ✗ dalam tempoh ini.</div>`;
  const mx = rows[0].x;
  return '<div class="xlist">' + rows.map((r, i) => `<div class="xrow" data-tip="${esc(r.nm)}|✗ ${r.x} daripada ${r.den} hari (${fmtPct(pctOf(r.x, r.den))}) · ✓ ${r.n}"><span class="no">${i + 1}</span><span class="nm">${esc(r.nm)}</span><div class="bar bar--x"><span style="width:${r.x / mx * 100}%"></span></div><span class="v"><b>✗ ${r.x}</b><small>${fmtPct(pctOf(r.x, r.den))}</small></span></div>`).join('') + '</div>';
}
function amStackHtml(AM) {
  if (!AM.length) return '<div class="chart-empty">Tiada data untuk tempoh ini.</div>';
  return '<div class="srows">' + AM.map(r => `<div class="srow" data-tip="${esc(r.nm)}|✓ ${r.n} dibuat · ✗ ${r.x} tidak · ${Math.max(0, r.den - r.n - r.x)} belum (daripada ${r.den} hari)"><span class="nm">${esc(r.nm)}</span>${stackBar(r.n, r.x, r.den)}<span class="v">${fmtPct(pctOf(r.n, r.den))}</span></div>`).join('') + '</div>';
}
/** Dua kad analisis ✓/✗ sebaris: pecahan penandaan + amalan paling kerap ditinggalkan. */
function xCardsHtml(T, AM, lbl) {
  return `<div class="grid-cards g-5-7 mt-24">
    <div class="card"><div class="card-head"><div><div class="h-card">Dibuat vs Tidak Dibuat</div><div class="sub">Pecahan penandaan · ${esc(lbl)}</div></div><span class="chip chip--plain ${T && T.x ? 'chip--danger' : 'chip--success'}">${ic(T && T.x ? 'xCircle' : 'checkCircle')}${T ? T.x : 0} tidak dibuat</span></div>${pecahanHtml(T)}</div>
    <div class="card"><div class="card-head"><div><div class="h-card">Amalan Paling Kerap Ditinggalkan</div><div class="sub">Paling banyak ditanda ✗ Tidak dibuat · ${esc(lbl)}</div></div></div>${ditinggalHtml(AM)}${wkHtml(T && T.dow)}</div></div>`;
}
const calLegend = () => `<div class="legend"><span><i style="background:var(--surface-2)"></i>0%</span><span><i style="background:var(--heat-1)"></i>1–40%</span><span><i style="background:var(--heat-2)"></i>41–70%</span><span><i style="background:var(--heat-3)"></i>71–100%</span></div>`;
function pagerHtml(page, pages, act) {
  if (pages <= 1) return '';
  const nums = []; const add = p => nums.push(`<button class="${p === page ? 'on' : ''}" data-act="${act}" data-p="${p}" aria-label="Halaman ${p}">${p}</button>`);
  const win = [1, page - 1, page, page + 1, pages].filter((p, i, a) => p >= 1 && p <= pages && a.indexOf(p) === i).sort((a, b) => a - b);
  win.forEach((p, i) => { if (i && p - win[i - 1] > 1) nums.push('<button disabled>…</button>'); add(p); });
  return `<div class="pager"><button data-act="${act}" data-p="${page - 1}" ${page <= 1 ? 'disabled' : ''} aria-label="Sebelum">${ic('chevL', 'ic--sm')}</button>${nums.join('')}<button data-act="${act}" data-p="${page + 1}" ${page >= pages ? 'disabled' : ''} aria-label="Seterusnya">${ic('chevR', 'ic--sm')}</button></div>`;
}
const skel = (n = 3, h = 14) => Array.from({ length: n }, () => `<div class="sk sk-line" style="height:${h}px"></div>`).join('');
const skelCards = n => `<div class="grid-cards g${n}">` + Array.from({ length: n }, () => '<div class="card"><div class="sk sk-line" style="width:40%"></div><div class="sk" style="height:34px;width:55%;margin:18px 0 12px"></div><div class="sk sk-line"></div></div>').join('') + '</div>';

// ════════ 17. UI: MODAL, CONFIRM, TOAST, TOOLTIP, MENU, MUAT TURUN ════════
function modal({ title, body, foot, size }) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  const tid = 'm' + Date.now();
  bg.innerHTML = `<div class="modal ${size === 'lg' ? 'modal--lg' : ''}" role="dialog" aria-modal="true" aria-labelledby="${tid}"><div class="modal-h"><h3 id="${tid}">${esc(title)}</h3><button class="icon-btn" data-close aria-label="Tutup">${ic('x')}</button></div><div class="modal-b">${body}</div>${foot ? `<div class="modal-f">${foot}</div>` : ''}</div>`;
  $('#modalRoot').appendChild(bg);
  const prevFocus = document.activeElement;
  const api_ = { el: bg, body: bg.querySelector('.modal-b'), onClose: null, close() { if (!bg.isConnected) return; bg.remove(); document.removeEventListener('keydown', key); if (api_.onClose) api_.onClose(); if (prevFocus && prevFocus.focus) prevFocus.focus(); } };
  const key = e => { if (e.key === 'Escape') api_.close(); };
  document.addEventListener('keydown', key);
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) api_.close(); });
  setTimeout(() => { const f = bg.querySelector('.modal-b input:not([disabled]), .modal-f .btn-primary, .modal-f .btn'); if (f && !isMobile()) f.focus(); }, 30);
  return api_;
}
function confirmBox({ title, msg, ok = 'Ya', danger = false }) {
  return new Promise(resolve => {
    let done = false;
    const m = modal({ title, body: `<p>${esc(msg)}</p>`, foot: `<button class="btn btn-ghost" data-close>Batal</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="cfOk">${esc(ok)}</button>` });
    m.onClose = () => { if (!done) resolve(false); };
    m.el.querySelector('#cfOk').addEventListener('click', () => { done = true; m.close(); resolve(true); });
  });
}
function toast(msg, type = 'success', title) {
  const icons = { success: ['checkCircle', 'tile--success'], error: ['alert', 'tile--danger'], info: ['info', 'tile--info'] };
  const [i, cls] = icons[type] || icons.info;
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `<span class="tile ${cls}">${ic(i)}</span><div>${title ? `<b>${esc(title)}</b>` : ''}<span>${esc(msg)}</span></div>`;
  $('#toastRoot').appendChild(el);
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 220); };
  setTimeout(kill, type === 'error' ? 6000 : 3500);
  el.addEventListener('click', kill);
  const all = $$('#toastRoot .toast'); if (all.length > 3) all[0].remove();
}
/** Toast dengan satu butang tindakan (cth. "Batal") — 6 saat. */
function toastAction(msg, label, fn) {
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status');
  el.innerHTML = `<span class="tile tile--danger">${ic('xCircle')}</span><div><span>${esc(msg)}</span><div><button class="btn btn-ghost btn-sm" type="button">${ic('undo', 'ic--sm')}${esc(label)}</button></div></div>`;
  $('#toastRoot').appendChild(el);
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 220); };
  const t = setTimeout(kill, 6000);
  el.querySelector('button').addEventListener('click', e => { e.stopPropagation(); clearTimeout(t); kill(); fn(); });
  const all = $$('#toastRoot .toast'); if (all.length > 3) all[0].remove();
}
function showTip(x, y, rows) {
  const t = $('#tip');
  t.textContent = '';
  (Array.isArray(rows) ? rows : String(rows).split('|')).forEach((r, i) => { const d = document.createElement(i === 1 ? 'b' : 'div'); d.textContent = r; t.appendChild(d); });
  t.hidden = false;
  const w = t.offsetWidth, h = t.offsetHeight;
  let lx = x + 14, ly = y - h - 12;
  if (lx + w > innerWidth - 8) lx = x - w - 14;
  if (ly < 8) ly = y + 16;
  t.style.left = Math.max(8, lx) + 'px'; t.style.top = ly + 'px';
}
function hideTip() { const t = $('#tip'); if (t) t.hidden = true; }
let menuEl = null;
function openMenu(anchor, html) {
  closeMenu();
  menuEl = document.createElement('div'); menuEl.className = 'menu'; menuEl.setAttribute('role', 'menu'); menuEl.innerHTML = html;
  document.body.appendChild(menuEl);
  const r = anchor.getBoundingClientRect(), w = menuEl.offsetWidth, h = menuEl.offsetHeight;
  let left = r.right - w, top = r.bottom + 6;
  if (left < 8) left = 8; if (top + h > innerHeight - 8) top = r.top - h - 6;
  menuEl.style.left = left + 'px'; menuEl.style.top = Math.max(8, top) + 'px';
  const f = menuEl.querySelector('button:not([disabled])'); if (f) f.focus();
}
function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
function csvCell(v) { const s = String(v === null || v === undefined ? '' : v); const t = /^[=+\-@]/.test(s) ? "'" + s : s; return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; }
function downloadCsv(name, rows) { downloadBlob(new Blob(['﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }), name); }
function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 2000);
}
function copyText(t) {
  const done = () => toast('Disalin ke papan klip.', 'success');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done).catch(fallback); else fallback();
  function fallback() { const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Gagal menyalin.', 'error'); } ta.remove(); }
}
