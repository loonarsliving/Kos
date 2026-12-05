// =====================================================================
// Dunia: pembuatan peta kota (deterministik), state awal, simpan/muat
// =====================================================================

// Tipe petak: G rumput, S sawah, F hutan, R jalan, W sungai, O laut, B pasir,
// U kota, M gunung, A bandara, T kebun teh
const WORLD = { maps: {} };

function genCityMap(cityId) {
  if (WORLD.maps[cityId]) return WORLD.maps[cityId];
  const city = CITIES[cityId];
  const r = mulberry32(hashStr(cityId) + 7);
  const W = GRID_W, H = GRID_H;
  const t = [];
  for (let y = 0; y < H; y++) { t.push([]); for (let x = 0; x < W; x++) t[y].push('G'); }
  const used = []; for (let y = 0; y < H; y++) used.push(new Array(W).fill(false));
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const set = (x, y, v) => { if (inb(x, y)) t[y][x] = v; };

  // laut
  const sea = city.theme.sea || '';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wob = Math.floor(r() * 2);
    if (sea.includes('S') && y >= H - 2 - (wob && x % 7 === 0 ? 1 : 0)) t[y][x] = 'O';
    if (sea.includes('W') && x <= 1 + (y > H / 2 ? 1 : 0)) t[y][x] = 'O';
    if (sea.includes('N') && y <= 0) t[y][x] = 'O';
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (t[y][x] !== 'O') {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inb(x + dx, y + dy) && t[y + dy][x + dx] === 'O') { t[y][x] = 'B'; break; }
    }
  }

  // sawah & hutan
  for (let i = 0; i < 26; i++) {
    const cx = Math.floor(r() * W), cy = Math.floor(r() * H), w = 2 + Math.floor(r() * 6), h = 2 + Math.floor(r() * 4);
    const kind = r() < 0.72 ? (cityId === 'bandung' && r() < 0.5 ? 'T' : 'S') : 'F';
    for (let y = cy; y < cy + h; y++) for (let x = cx; x < cx + w; x++) if (inb(x, y) && t[y][x] === 'G') t[y][x] = kind;
  }

  // sungai berkelok
  if (cityId !== 'labuanbajo') {
    let x = 9 + Math.floor(r() * 6);
    for (let y = 0; y < H; y++) {
      if (t[y][x] === 'O') break;
      if (t[y][x] !== 'B') t[y][x] = 'W';
      if (r() < 0.3) x += r() < 0.5 ? -1 : 1;
      x = clamp(x, 3, W - 4);
    }
  }

  // kota (urban) di distrik area 'Kota'
  for (const d of city.districts) {
    if (d.area !== 'Kota') continue;
    const [x0, y0, w, h] = d.rect;
    for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) if (inb(x, y) && t[y][x] !== 'O' && t[y][x] !== 'W') t[y][x] = 'U';
  }

  // gunung & landmark
  for (const lm of city.landmarks) {
    if (lm.kind === 'volcano') {
      for (let dy = 0; dy < 3; dy++) for (let dx = -3 + dy; dx <= 3 - dy; dx++) {
        const yy = lm.y + 2 - dy;
        set(lm.x + dx, yy, 'M'); if (inb(lm.x + dx, yy)) used[yy][lm.x + dx] = true;
      }
    } else if (lm.kind === 'airport') {
      for (let dx = -2; dx <= 3; dx++) for (let dy = 0; dy < 2; dy++) { set(lm.x + dx, lm.y + dy, 'A'); if (inb(lm.x + dx, lm.y + dy)) used[lm.y + dy][lm.x + dx] = true; }
    } else if (lm.kind === 'tea') {
      for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) if (inb(lm.x + dx, lm.y + dy) && t[lm.y + dy][lm.x + dx] !== 'O') t[lm.y + dy][lm.x + dx] = 'T';
    } else {
      if (inb(lm.x, lm.y)) used[lm.y][lm.x] = true;
    }
  }

  // jalan utama: sumbu utara-selatan + jalan lingkar
  const mainX = 20;
  const roadable = (x, y) => inb(x, y) && t[y][x] !== 'O' && t[y][x] !== 'M' && t[y][x] !== 'A';
  for (let y = 3; y < H; y++) if (roadable(mainX, y)) { t[y][mainX] = 'R'; used[y][mainX] = true; }
  for (const ry of [8, 17]) for (let x = 2; x < W - 1; x++) if (roadable(x, ry)) { t[ry][x] = 'R'; used[ry][x] = true; }

  // distrik: jalan dalam + kavling
  const plots = [];
  for (const d of city.districts) {
    const [x0, y0, w, h] = d.rect;
    const roadY = y0 + Math.min(2, h - 1);
    for (let x = x0; x < x0 + w; x++) if (roadable(x, roadY)) { t[roadY][x] = 'R'; used[roadY][x] = true; }
    // sambungkan ke jalan utama
    const dir = mainX > x0 ? 1 : -1;
    let cx = dir > 0 ? x0 + w - 1 : x0;
    while (cx !== mainX && inb(cx, roadY)) { if (roadable(cx, roadY)) { t[roadY][cx] = 'R'; used[roadY][cx] = true; } cx += dir; }
    // sambungkan vertikal jika jalan tidak menyentuh apa-apa
    // jalan cabang vertikal di tengah distrik agar kavling punya akses jalan
    const vx = x0 + Math.floor(w / 2);
    for (let y = y0 - 1; y <= y0 + h; y++) if (roadable(vx, y) && !used[y][vx]) { t[y][vx] = 'R'; used[y][vx] = true; }
    if (roadable(vx, roadY)) { t[roadY][vx] = 'R'; used[roadY][vx] = true; }
    // kavling: cari posisi kosong di sekitar distrik yang menempel jalan
    const want = [];
    for (let i = 0; i < d.plotsL; i++) want.push('L');
    for (let i = 0; i < d.plotsS; i++) want.push('S');
    let idx = 0;
    const isRoad = (x, y) => inb(x, y) && t[y][x] === 'R';
    for (const size of want) {
      const n = size === 'L' ? 3 : 2;
      const cands = [];
      for (let py = y0 - 2; py <= y0 + h + 1 - n + 1; py++) for (let px = x0 - 2; px <= x0 + w + 1 - n + 1; px++) {
        let ok = true;
        for (let yy = py; yy < py + n && ok; yy++) for (let xx = px; xx < px + n; xx++) {
          if (!inb(xx, yy) || used[yy][xx] || ['O', 'W', 'M', 'A', 'R', 'B'].includes(t[yy][xx])) { ok = false; break; }
        }
        if (!ok) continue;
        for (let yy = py - 1; yy <= py + n && ok; yy++) for (let xx = px - 1; xx <= px + n; xx++)
          if (inb(xx, yy) && used[yy][xx] && t[yy][xx] !== 'R') { ok = false; break; }
        if (!ok) continue;
        let road = false;
        for (let k = 0; k < n; k++) if (isRoad(px + k, py - 1) || isRoad(px + k, py + n) || isRoad(px - 1, py + k) || isRoad(px + n, py + k)) road = true;
        if (!road) continue;
        const inside = px >= x0 && py >= y0 && px + n <= x0 + w && py + n <= y0 + h;
        cands.push([px, py, (inside ? 0 : 1) + r() * 0.9]);
      }
      if (!cands.length) { idx++; continue; }
      cands.sort((a, b) => a[2] - b[2]);
      const [px, py] = cands[0];
      for (let yy = py; yy < py + n; yy++) for (let xx = px; xx < px + n; xx++) { used[yy][xx] = true; if (t[yy][xx] === 'U') t[yy][xx] = 'G'; }
      plots.push({ id: cityId + '-' + d.id + '-' + (idx++), city: cityId, district: d.id, x: px, y: py, size, n });
    }
  }

  // pepohonan acak di rumput
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[y][x] === 'G' && !used[y][x] && r() < 0.12) t[y][x] = 'F';

  // seed variasi petak untuk render
  const v = []; for (let y = 0; y < H; y++) { v.push([]); for (let x = 0; x < W; x++) v[y].push(r()); }
  const map = { cityId, t, v, plots, used };
  WORLD.maps[cityId] = map;
  return map;
}

function plotById(id) {
  const cityId = id.split('-')[0];
  const m = genCityMap(cityId);
  return m.plots.find(p => p.id === id);
}
function districtOf(cityId, did) { return CITIES[cityId].districts.find(d => d.id === did); }

// ---------------------------------------------------------------------
// State awal
// ---------------------------------------------------------------------
let S = null; // state global

function newState(opts) {
  const cashByDiff = { mudah: 3e9, normal: 1.5e9, sulit: 800e6 };
  S = {
    version: 1,
    player: { name: opts.name || 'Owner', gender: opts.gender || 'M', difficulty: opts.difficulty || 'normal' },
    day: 0,
    seq: 1,
    cash: cashByDiff[opts.difficulty] || 1.5e9,
    startCash: cashByDiff[opts.difficulty] || 1.5e9,
    brand: 40,
    ownership: 1,
    wageIndex: 1,
    priceIndex: 1,
    city: 'jogja',
    unlocked: { jogja: true },
    plots: {},             // id -> {status, leaseYearly, leaseUntil, propId}
    props: [],
    guestDB: [],
    loans: [],
    equity: [],
    proposals: [],
    acq: [],               // target akuisisi
    decisions: [],
    events: [],            // event aktif {id, scope, key, mult, from, to, label}
    log: [],
    reports: [],           // laporan perusahaan per bulan
    milestones: {},
    negDays: 0,
    gameOver: false,
    settings: { pauseOnDecision: true, pauseOnReport: true },
    stats: { guests: 0, reviews: 0 },
    lastLebaranPaid: -1,
  };
  initCityPlots('jogja');
  return S;
}

function initCityPlots(cityId) {
  const m = genCityMap(cityId);
  const r = mulberry32(hashStr(cityId + 'acq'));
  for (const p of m.plots) {
    if (!S.plots[p.id]) S.plots[p.id] = { status: 'available' };
  }
  // tempatkan properti pihak ketiga (target akuisisi) — 1 per distrik di kavling S
  const byD = {};
  for (const p of m.plots) { if (p.size === 'S') (byD[p.district] = byD[p.district] || []).push(p); }
  for (const did in byD) {
    const list = byD[did];
    if (list.length < 2) continue;
    const p = list[Math.floor(r() * list.length)];
    S.plots[p.id] = { status: 'thirdparty' };
    makeAcqTarget(p, r);
  }
}

function makeAcqTarget(plot, r = Math.random) {
  const d = districtOf(plot.city, plot.district);
  const kinds = ['Hotel Melati', 'Guesthouse', 'Villa', 'Homestay'];
  const kind = kinds[Math.floor(r() * kinds.length)];
  const rooms = kind === 'Villa' ? 6 + Math.floor(r() * 5) : 8 + Math.floor(r() * 14);
  const cond = 0.45 + r() * 0.4;
  const rating = 3.3 + r() * 1.0;
  const name = ACQ_NAMES[Math.floor(r() * ACQ_NAMES.length)];
  const perRoom = refADR(d) * 300 * (0.55 + cond * 0.55);
  const target = {
    id: 'T' + plot.id,
    plotId: plot.id, city: plot.city, district: plot.district,
    name, kind, rooms, cond, rating,
    occ: clamp(d.baseOcc * (0.55 + (rating - 3.3) * 0.4), 0.2, 0.7),
    price: Math.round(rooms * perRoom / 1e6) * 1e6,
    guarantee: Math.round(rooms * refADR(d) * 30 * 0.07 / 1e5) * 1e5,
    years: 5,
    status: 'open',
  };
  S.acq = S.acq.filter(a => a.id !== target.id);
  S.acq.push(target);
  return target;
}

// ---------------------------------------------------------------------
// Simpan / muat
// ---------------------------------------------------------------------
const SAVE_KEY = 'loonars_tycoon_save_v1';
function saveGame(silent) {
  if (typeof MP !== 'undefined' && MP.on) { MP.saveLocal(); if (!silent) { UI.toast('💾 Tersimpan (cloud setiap ±1 menit)'); MP.sync(true).catch(() => {}); } return true; }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(S));
    if (!silent) UI.toast('💾 Permainan disimpan');
    return true;
  } catch (e) { UI.toast('Gagal menyimpan: ' + e.message); return false; }
}
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    S = JSON.parse(raw);
    for (const c in S.unlocked) genCityMap(c);
    return true;
  } catch (e) { console.error(e); return false; }
}
function exportSave() {
  const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'loonars-tycoon-' + monthKey(S.day) + '.json';
  a.click();
}
function importSave(file, cb) {
  const fr = new FileReader();
  fr.onload = () => {
    try { const s = JSON.parse(fr.result); if (!s.version || !s.props) throw new Error('format salah'); S = s; for (const c in S.unlocked) genCityMap(c); cb(true); }
    catch (e) { UI.toast('File simpanan tidak valid'); cb(false); }
  };
  fr.readAsText(file);
}
