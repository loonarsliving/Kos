// =====================================================================
// Dunia: pembuatan peta kota (deterministik), state awal, simpan/muat
// =====================================================================

// Tipe petak: G rumput, S sawah, F hutan, R jalan, W sungai, O laut, B pasir,
// U kota, M gunung, A bandara, T kebun teh
const WORLD = { maps: {} };

// Peta Jogja mengikuti geografi asli (dipadatkan): Merapi di utara, sumbu
// filosofi Merapi–Tugu–Malioboro–Kraton–Laut Selatan, Ring Road, Kali Progo
// (batas Kulon Progo), Kali Code & Opak, Jl. Magelang, Jl. Solo ke Prambanan,
// Jl. Wates ke YIA, Jl. Parangtritis ke pantai.
function buildRealJogja(t, used, set, inb, r) {
  const W = GRID_W, H = GRID_H;
  const fill = (x0, y0, x1, y1, v, p = 1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y) && r() < p) t[y][x] = v; };
  // sawah Sleman, Bantul & Kulon Progo, hutan lereng Merapi, Menoreh & Gunungkidul
  fill(11, 2, 33, 7, 'S', 0.55);
  fill(11, 17, 34, 22, 'S', 0.7);
  fill(1, 9, 9, 20, 'S', 0.45);
  fill(12, 0, 27, 3, 'F', 0.6);
  fill(0, 0, 8, 7, 'F', 0.75);
  fill(34, 13, 39, 23, 'F', 0.7);
  // laut selatan & pantai
  for (let x = 0; x < W; x++) { const c = x < 12 ? 23 : x > 33 ? 23 : 24; for (let y = c; y < H; y++) t[y][x] = 'O'; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[y][x] !== 'O')
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0]]) if (inb(x + dx, y + dy) && t[y + dy][x + dx] === 'O') { t[y][x] = 'B'; break; }
  fill(23, 22, 29, 22, 'B');                                  // gumuk pasir Parangtritis
  // sungai
  const river = pts => { for (let i = 0; i < pts.length - 1; i++) { let [x, y] = pts[i]; const [x1, y1] = pts[i + 1];
    while (x !== x1 || y !== y1) { if (t[y][x] !== 'O' && t[y][x] !== 'B') t[y][x] = 'W'; if (y !== y1) y += Math.sign(y1 - y); else x += Math.sign(x1 - x); }
    if (t[y][x] !== 'O' && t[y][x] !== 'B') t[y][x] = 'W'; } };
  river([[11, 0], [11, 5], [10, 6], [10, 15], [9, 16], [9, 23]]);           // Kali Progo
  river([[25, 4], [25, 17], [26, 17]]);                          // Kali Code
  river([[34, 1], [34, 17], [26, 17], [26, 23]]); // Kali Opak
  // kota di dalam Ring Road
  for (let y = 8; y <= 18; y++) for (let x = 14; x <= 27; x++) if (t[y][x] !== 'W' && r() < 0.85) t[y][x] = 'U';
  fill(29, 10, 33, 14, 'U', 0.45);                              // koridor Jl. Solo (Maguwo)
  // gunung & bandara
  const lmk = CITIES.jogja.landmarks;
  for (const lm of lmk) {
    if (lm.kind === 'volcano') for (let dy = 0; dy < 3; dy++) for (let dx = -3 + dy; dx <= 3 - dy; dx++) { const yy = lm.y + 2 - dy; set(lm.x + dx, yy, 'M'); if (inb(lm.x + dx, yy)) used[yy][lm.x + dx] = true; }
    else if (lm.kind === 'airport') { for (let dx = -2; dx <= 3; dx++) for (let dy = 0; dy < 2; dy++) { set(lm.x + dx, lm.y + dy, 'A'); if (inb(lm.x + dx, lm.y + dy)) used[lm.y + dy][lm.x + dx] = true; } }
    else if (lm.kind !== 'label' && inb(lm.x, lm.y)) used[lm.y][lm.x] = true;
  }
  // jalan
  const road = (x, y) => { if (inb(x, y) && !['O', 'M', 'A'].includes(t[y][x])) { t[y][x] = 'R'; used[y][x] = true; } };
  const line = pts => { for (let i = 0; i < pts.length - 1; i++) { let [x, y] = pts[i]; const [x1, y1] = pts[i + 1];
    road(x, y);
    while (x !== x1 || y !== y1) {
      const ex = Math.abs(x1 - x), ey = Math.abs(y1 - y);
      if (ex >= ey && x !== x1) x += Math.sign(x1 - x); else y += Math.sign(y1 - y);
      road(x, y);
    } } };
  line([[13, 7], [28, 7], [28, 19], [13, 19], [13, 7]]);                  // Ring Road
  line([[20, 7], [20, 13]]);                                               // Jl. Mangkubumi – Malioboro
  line([[21, 2], [21, 7]]);                                                // Jl. Kaliurang
  line([[19, 3], [31, 3]]);                                                // jalan wisata Kaliurang
  line([[13, 9], [39, 9]]);                                                // Jl. Godean – Sudirman – Jl. Solo
  line([[18, 7], [18, 5], [16, 5], [16, 3], [14, 3], [14, 1], [12, 1], [12, 0]]);                                                // Jl. Magelang
  line([[20, 13], [22, 13], [22, 23]]);                                    // Jl. Parangtritis
  line([[19, 16], [24, 16]]);                                              // Jl. Prawirotaman
  line([[28, 12], [33, 12]]);                                              // Jl. Babarsari
  line([[13, 13], [4, 13], [4, 20]]);                                      // Jl. Wates → YIA
  line([[28, 15], [33, 15], [37, 17]]);                                    // Jl. Wonosari
  line([[22, 21], [37, 21]]);                                              // jalan pantai selatan
  for (const [x, y] of [[19, 14], [21, 14]]) if (inb(x, y)) used[y][x] = true; // alun-alun & kraton
  // kavling (posisi tetap; urutan: lahan besar dulu, lalu kecil — id stabil)
  return {
    kaliurang: [[22, 4], [26, 4], [19, 4], [22, 1], [25, 1], [28, 1], [30, 4]],
    mlati: [[12, 5], [14, 5], [11, 8], [11, 11]],
    malioboro: [[18, 10], [21, 10], [18, 12]],
    prawirotaman: [[23, 14], [20, 17], [23, 17]],
    seturan: [[29, 10], [32, 10], [29, 13], [32, 13]],
    kulonprogo: [[6, 10], [6, 14], [1, 11], [2, 14], [2, 17], [5, 18]],
    parangtritis: [[29, 18], [32, 18], [23, 22], [27, 22], [30, 22], [35, 19]],
  };
}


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

  const real = city.layout === 'real';
  let fixed = null;
  if (real) fixed = buildRealJogja(t, used, set, inb, r);
  else {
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

  }
  const mainX = real ? 20 : 20;
  const roadable = (x, y) => inb(x, y) && t[y][x] !== 'O' && t[y][x] !== 'M' && t[y][x] !== 'A';

  // distrik: jalan dalam + kavling
  const plots = [];
  for (const d of fixed ? [] : city.districts) {
    const [x0, y0, w, h] = d.rect;
    const roadY = y0 + Math.min(2, h - 1);
    for (let x = x0; x < x0 + w; x++) if (roadable(x, roadY)) { t[roadY][x] = 'R'; used[roadY][x] = true; }
    // sambungkan ke jalan utama
    const dir = mainX > x0 ? 1 : -1;
    let cx = dir > 0 ? x0 + w - 1 : x0;
    while (cx !== mainX && inb(cx, roadY)) { if (real && t[roadY][cx] === 'R' && (cx < x0 || cx >= x0 + w)) break; if (roadable(cx, roadY)) { t[roadY][cx] = 'R'; used[roadY][cx] = true; } cx += dir; }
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

  if (fixed) for (const d of city.districts) {
    const sizes = [...Array(d.plotsL).fill('L'), ...Array(d.plotsS).fill('S')];
    sizes.forEach((size, i) => {
      const [px, py] = fixed[d.id][i], n = size === 'L' ? 3 : 2;
      for (let yy = py; yy < py + n; yy++) for (let xx = px; xx < px + n; xx++) { used[yy][xx] = true; t[yy][xx] = 'G'; }
      plots.push({ id: cityId + '-' + d.id + '-' + i, city: cityId, district: d.id, x: px, y: py, size, n });
    });
  }

  // lahan tambahan untuk dunia bersama: ditempatkan setelah lahan asli (ID lama tidak bergeser),
  // memakai RNG terpisah agar tata letak lama tetap sama. Bila perlu, dibuat gang baru.
  addExtraPlots(cityId, city, t, used, plots, inb);

  // pepohonan acak di rumput
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[y][x] === 'G' && !used[y][x] && r() < 0.12) t[y][x] = 'F';

  // seed variasi petak untuk render
  const v = []; for (let y = 0; y < H; y++) { v.push([]); for (let x = 0; x < W; x++) v[y].push(r()); }
  const map = { cityId, t, v, plots, used };
  WORLD.maps[cityId] = map;
  return map;
}

const EXTRA_PLOT_MULT = 4;   // target: ±4× jumlah lahan asli per distrik (dunia bersama)
function addExtraPlots(cityId, city, t, used, plots, inb) {
  const r = mulberry32(hashStr(cityId + ':extra') + 11);
  const bad = ['O', 'W', 'M', 'A', 'R', 'B'];
  const isRoad = (x, y) => inb(x, y) && t[y][x] === 'R';
  const fits = (px, py, n) => {
    for (let yy = py; yy < py + n; yy++) for (let xx = px; xx < px + n; xx++) if (!inb(xx, yy) || used[yy][xx] || bad.includes(t[yy][xx])) return false;
    return true;
  };
  const touchesRoad = (px, py, n) => { for (let k = 0; k < n; k++) if (isRoad(px + k, py - 1) || isRoad(px + k, py + n) || isRoad(px - 1, py + k) || isRoad(px + n, py + k)) return true; return false; };
  const place = (d, size, idx, allowSpur) => {
    const n = size === 'L' ? 3 : 2, [x0, y0, w, h] = d.rect, cands = [];
    for (let py = y0 - 4; py <= y0 + h + 3 - n; py++) for (let px = x0 - 4; px <= x0 + w + 3 - n; px++) {
      if (!fits(px, py, n)) continue;
      const inside = px >= x0 && py >= y0 && px + n <= x0 + w && py + n <= y0 + h;
      if (touchesRoad(px, py, n)) { cands.push([px, py, (inside ? 0 : 1) + r() * 0.9, null]); continue; }
      if (!allowSpur) continue;
      // gang (maks. 6 petak) dari sisi bawah kavling ke jalan terdekat
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const sx = dx === 1 ? px + n : dx === -1 ? px - 1 : px + Math.floor(n / 2), sy = dy === 1 ? py + n : dy === -1 ? py - 1 : py + Math.floor(n / 2);
        const path = [];
        let x = sx, y = sy, ok = false;
        for (let k = 0; k < 6; k++) {
          if (!inb(x, y) || (used[y][x] && t[y][x] !== 'R') || ['O', 'M', 'A', 'B'].includes(t[y][x])) break;
          if (t[y][x] === 'R') { ok = true; break; }
          path.push([x, y]); x += dx; y += dy;
        }
        if (ok && path.length) { cands.push([px, py, 2 + path.length * 0.3 + (inside ? 0 : 1) + r() * 0.5, path]); break; }
      }
    }
    if (!cands.length) return false;
    cands.sort((a, b) => a[2] - b[2]);
    const [px, py, , path] = cands[0];
    if (path) for (const [x, y] of path) { t[y][x] = 'R'; used[y][x] = true; }
    for (let yy = py; yy < py + n; yy++) for (let xx = px; xx < px + n; xx++) { used[yy][xx] = true; if (t[yy][xx] === 'U' || t[yy][xx] === 'F') t[yy][xx] = 'G'; }
    plots.push({ id: cityId + '-' + d.id + '-' + idx, city: cityId, district: d.id, x: px, y: py, size, n, extra: true });
    return true;
  };
  for (const pass of [false, true]) for (const d of city.districts) {
    const base = d.plotsS + d.plotsL;
    let have = plots.filter(p => p.district === d.id).length;
    const target = Math.max(10, base * EXTRA_PLOT_MULT);
    let idx = plots.filter(p => p.district === d.id).reduce((a, p) => Math.max(a, +p.id.split('-').pop() + 1), base);
    let guard = 0;
    while (have < target && guard++ < 40) {
      const size = (have % 4 === 3 && d.plotsL) ? 'L' : 'S';
      if (place(d, size, idx, pass) || (size === 'L' && place(d, 'S', idx, pass))) { idx++; have++; } else break;
    }
  }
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
  S.founded = 0;
  if (typeof normalizeCorp === 'function') normalizeCorp();
  S.tax.compliance = 100; S.credit.score = 650;
  return S;
}

// Geser seluruh penanda waktu simpanan ke hari dunia (dipakai saat progres lama dibawa ke Dunia Loonars)
const DAY_KEYS = new Set(['day', 'd', 'from', 'to', 'made', 'due', 'hired', 'exp', 'until', 'leaseUntil', 'last', 'created', 'cheer', 'manualDay', 'offerExp', 'oooUntil', 'openNext', 'openUntil', 'openedDay', 'arr', 'listedDay', 'nextAudit', 'expires', 'since']);
function monthIdx(key) { const [y, m] = key.split('-').map(Number); return y * 12 + m - 1; }
function shiftMonthKey(key, dm) { const i = monthIdx(key) + dm; return Math.floor(i / 12) + '-' + String(i % 12 + 1).padStart(2, '0'); }
function rebaseState(target) {
  const delta = target - S.day;
  if (!delta) return 0;
  const dm = monthIdx(monthKey(target)) - monthIdx(monthKey(S.day));
  const seen = new Set();
  const walk = o => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (Array.isArray(o)) { o.forEach(walk); return; }
    for (const k in o) {
      const v = o[k];
      if (typeof v === 'number' && DAY_KEYS.has(k)) o[k] = v + delta;
      else if ((k === 'month' || k === 'mk') && typeof v === 'string' && /^\d{4}-\d{2}$/.test(v)) o[k] = shiftMonthKey(v, dm);
      else if (v && typeof v === 'object') walk(v);
    }
  };
  const ms = S.milestones; S.milestones = {};
  walk(S);
  for (const k in ms) S.milestones[k] = typeof ms[k] === 'number' ? ms[k] + delta : ms[k];
  S.day = target;
  S.lastLebaranPaid = -1;
  return delta;
}

// lengkapi simpanan lama: lahan tambahan baru, field baru
function normalizeState() {
  for (const c in S.unlocked) { const m = genCityMap(c); for (const p of m.plots) if (!S.plots[p.id]) S.plots[p.id] = { status: 'available' }; }
  if (typeof normalizeCorp === 'function') normalizeCorp();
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
    normalizeState();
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
