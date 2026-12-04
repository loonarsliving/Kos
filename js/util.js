// =====================================================================
// Utilitas: format uang, tanggal, acak
// =====================================================================

const DAY_MS = 864e5;
const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

function fmt(n) { return (n < 0 ? '−Rp ' : 'Rp ') + Math.round(Math.abs(n)).toLocaleString('id-ID'); }
function fmtS(n) {
  const a = Math.abs(n), s = n < 0 ? '−' : '';
  const f = (v, d) => v.toFixed(d).replace('.', ',');
  if (a >= 1e12) return s + 'Rp ' + f(a / 1e12, 2) + ' T';
  if (a >= 1e9) return s + 'Rp ' + f(a / 1e9, 2) + ' M';
  if (a >= 1e6) return s + 'Rp ' + f(a / 1e6, a >= 1e8 ? 0 : 1) + ' jt';
  if (a >= 1e3) return s + 'Rp ' + Math.round(a / 1e3) + ' rb';
  return s + 'Rp ' + Math.round(a);
}
function pct(x, d = 0) { return (x * 100).toFixed(d).replace('.', ',') + '%'; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function dateOf(day) { return new Date(START_DATE + day * DAY_MS); }
function dow(day) { return dateOf(day).getUTCDay(); }
function fmtDate(day, withDow = true) {
  const d = dateOf(day);
  return (withDow ? HARI[d.getUTCDay()] + ', ' : '') + d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
}
function monthKey(day) { const d = dateOf(day); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); }
function monthLabel(key) { const [y, m] = key.split('-').map(Number); return BULAN_PANJANG[m - 1] + ' ' + y; }
function isWeekendNight(day) { const w = dow(day); return w === 5 || w === 6; }
function daysInMonthOf(day) { const d = dateOf(day); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); }

// Perkiraan Idul Fitri (bergeser ±11 hari per tahun). 2027 ≈ 10 Maret.
function lebaranDay(year) {
  const t = Date.UTC(2027, 2, 10) - (year - 2027) * 10.875 * DAY_MS;
  return Math.round((t - START_DATE) / DAY_MS);
}

// ---------- acak ----------
const rnd = Math.random;
function ri(a, b) { return a + Math.floor(rnd() * (b - a + 1)); }
function pick(arr) { return arr[Math.floor(rnd() * arr.length)]; }
function chance(p) { return rnd() < p; }
function gauss() { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function poisson(l) {
  if (l <= 0) return 0;
  if (l > 30) return Math.max(0, Math.round(l + Math.sqrt(l) * gauss()));
  const L = Math.exp(-l); let k = 0, p = 1;
  do { k++; p *= rnd(); } while (p > L);
  return k - 1;
}
function wpick(entries) { // [[key, weight], ...]
  let t = 0; for (const e of entries) t += Math.max(0, e[1]);
  if (t <= 0) return entries[0] ? entries[0][0] : null;
  let r = rnd() * t;
  for (const e of entries) { r -= Math.max(0, e[1]); if (r <= 0) return e[0]; }
  return entries[entries.length - 1][0];
}
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

function refADR(d) { return d.refADR * ((typeof S !== 'undefined' && S && S.priceIndex) || 1); }

function personName(gender) {
  return (gender === 'F' ? pick(NAMES.idF) : pick(NAMES.idM)) + ' ' + pick(NAMES.idL);
}
