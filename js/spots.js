// =====================================================================
// Tempat wisata yang bisa dikunjungi saat jalan-jalan (tahap 1: Jogja).
// Tiap tempat punya pemandangan sendiri, pengunjung, pedagang/pemandu,
// papan info, dan papan "lahan disewakan" di distrik terdekat. Pejalan
// kaki bisa ditanya "kalau dibangun usaha X di sini, laku?", jawabannya
// mengikuti kecocokan lokasi (LOCATION_FIT) dan tercatat di survei.
// =====================================================================

const SPOTS = {
  merapi:    { city: 'jogja', did: 'kaliurang',    name: 'Lereng Merapi · Lava Tour', icon: '🌋 ', fill: '#5E8F4A', pull: 0.22, lm: 'Gunung Merapi',
               mix: { turis: 7, asing: 1.2, warga: 2, pedagang: 1 } },
  pantai:    { city: 'jogja', did: 'parangtritis', name: 'Pantai Parangtritis',       icon: '🏖️ ', fill: '#E9D8A6', pull: 0.35, lm: null,
               mix: { turis: 7, asing: 1.2, warga: 2, pedagang: 1.5 } },
  menoreh:   { city: 'jogja', did: 'kulonprogo',   name: 'Bukit Menoreh · Kalibiru',  icon: '⛰️ ', fill: '#7FB069', pull: 0.1, lm: 'Bukit Menoreh',
               mix: { turis: 5, asing: 1, warga: 3, pedagang: 1 } },
  alkid:     { city: 'jogja', did: 'prawirotaman', name: 'Kraton & Alun-alun Kidul',  icon: '🏯 ', fill: '#D9C9A0', pull: 0.3, lm: 'Kraton',
               mix: { turis: 5, asing: 2.5, warga: 3, mahasiswa: 1.5, pedagang: 1 } },
  prambanan: { city: 'jogja', did: 'seturan',      name: 'Candi Prambanan',           icon: '🛕 ', fill: '#7FB069', pull: 0.4, lm: 'Candi Prambanan',
               mix: { turis: 6, asing: 3, warga: 1, mahasiswa: 1 } },
};
function spotsOfCity(cityId) { return Object.keys(SPOTS).filter(k => SPOTS[k].city === cityId); }
function spotOfDistrict(did) { return Object.keys(SPOTS).find(k => SPOTS[k].did === did) || null; }
function spotOfLandmark(name) { return Object.keys(SPOTS).find(k => SPOTS[k].lm === name) || null; }
function spotVisitors(id) {
  const s = SPOTS[id], C = CITIES[s.city];
  return Math.round(C.tourism * s.pull * seasonInfo(s.city, S.day).s * (isWeekendNight(S.day) ? 1.6 : 1) / 10) * 10;
}

// ---------- gambar bantu ----------
function wTree(g, x, y, r, col) {
  px(g, x - 2, y - 8, 4, 8, '#6D4C41');
  g.fillStyle = PO; g.beginPath(); g.arc(x, y - 8 - r, r + 1, 0, 7); g.fill();
  g.fillStyle = col || '#3B7F3F'; g.beginPath(); g.arc(x, y - 8 - r, r, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(x - r / 3, y - 8 - r - r / 3, r / 2.5, 0, 7); g.fill();
}
function grassTex(g, x, y, w, h, base, dark) {
  px(g, x, y, w, h, base);
  for (let i = 0; i < w * h / 70; i++) px(g, x + ((i * 37) % w), y + ((i * 53) % h), 2, 1, dark);
}
function skyBand(g, W, H, top, bot) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function hillLayer(g, W, y, amp, col, seed) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, y + 40);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, y - amp * (0.5 + 0.5 * Math.sin(x / 47 + seed) * Math.cos(x / 83 + seed * 2)));
  g.lineTo(W, y + 40); g.closePath(); g.fill();
}
function jeepSide(g, x, y, col) {
  const wheel = cx => { g.fillStyle = PO; g.beginPath(); g.arc(cx, y - 4, 4.5, 0, 7); g.fill(); g.fillStyle = '#9AA0A6'; g.beginPath(); g.arc(cx, y - 4, 1.8, 0, 7); g.fill(); };
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y - 1, 15, 2.5, 0, 0, 7); g.fill();
  wheel(x - 9); wheel(x + 9);
  px(g, x - 15, y - 15, 30, 10, PO); px(g, x - 14, y - 14, 28, 8, col);
  px(g, x - 12, y - 23, 2, 8, PO); px(g, x + 9, y - 23, 2, 8, PO); px(g, x - 13, y - 24, 25, 2, PO);
  px(g, x - 15, y - 12, 3, 3, '#FFE9A6'); px(g, x + 15, y - 13, 3, 6, '#5D4037');
}

// ---------- pembangun peta tempat wisata ----------
function makeSpot(id, entry) {
  const sp = SPOTS[id], w = 32, h = 22, solid = new Uint8Array(w * h);
  const S_ = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) solid[y * w + x] = 1; };
  const box = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) S_(x, y); };
  for (let y = 0; y < h; y++) { S_(0, y); S_(w - 1, y); }
  for (let x = 0; x < w; x++) S_(x, h - 1);
  const furn = [], objs = [], movers = [], fixed = [];
  const d = districtOf(sp.city, sp.did);
  const ctx = { w, h, S_, box, furn, objs, movers, fixed, d, sp };
  const cfg = SPOT_BUILD[id](ctx);
  // halte & papan lahan (posisi dari cfg)
  const [hx, hy] = cfg.halte;
  S_(hx, hy); S_(hx + 1, hy); furn.push({ y: hy * TILE + 15, draw: g => drawHalte(g, hx * TILE, hy * TILE + 15) });
  objs.push({ x: (hx + 1) * TILE + 8, y: (hy + 1) * TILE + 10, r: 20, icon: '🚏', label: 'Halte', talk: () => Walk.travelMenu() });
  const [lx, ly] = cfg.lahan;
  S_(lx, ly); furn.push({ y: ly * TILE + 14, draw: g => wLeaseSign(g, lx * TILE + 8, ly * TILE + 14) });
  objs.push({ x: lx * TILE + 8, y: (ly + 1) * TILE + 6, r: 20, icon: '📋', label: 'Lahan disewakan', talk: () => Walk.talkLahan(sp.did) });
  const th = { ...themeFor(sp.did), mix: sp.mix };
  return {
    id: 'spot:' + id, spot: id, city: sp.city, did: sp.did, theme: th, key: 'spot:' + id, name: sp.name, icon: sp.icon, w, h, solid, furn, objs, movers, fill: sp.fill,
    entries: { start: cfg.start, halte: cfg.start, fromStreet: cfg.start },
    tick: dt => tickMovers(movers, dt),
    bg: g => cfg.bg(g),
    zones: cfg.zones, fixed,
    count: Math.round(6 + Math.min(6, spotVisitors(id) / 150)),
  };
}
function wLeaseSign(g, x, y) {
  px(g, x - 1, y - 20, 2, 20, '#6E4B2A');
  px(g, x - 12, y - 30, 24, 13, PO); px(g, x - 11, y - 29, 22, 11, '#FDFEFE'); px(g, x - 11, y - 29, 22, 3, '#C0392B');
  wText(g, 'DISEWA', x, y - 22, '#C0392B', 6);
}

const SPOT_BUILD = {
  // Lereng Merapi: jalur jeep lava tour, Bunker Kaliadem, batu alien, hutan pinus
  merapi({ w, h, S_, box, furn, objs, movers, fixed }) {
    box(0, 0, w - 1, 4);
    box(13, 10, 18, 12);                                     // bunker
    box(7, 11, 8, 12);                                       // batu alien
    for (const [x, y] of [[2, 6], [2, 9], [2, 12], [29, 6], [29, 9], [29, 12], [29, 15], [11, 15], [21, 15], [24, 10]]) { S_(x, y); furn.push({ y: y * TILE + 12, draw: g => wPine(g, x * TILE + 8, y * TILE + 12) }); }
    for (let i = 0; i < 3; i++) { const x = 5 + i * 3; S_(x, 19); S_(x + 1, 19); furn.push({ y: 19 * TILE + 14, draw: g => jeepSide(g, x * TILE + 16, 19 * TILE + 14, ['#4E6B3A', '#C0392B', '#F4D03F'][i]) }); }
    const ml = makeMovers({ lanes: [
      { axis: 'x', at: 7 * TILE + 10, dir: 1, from: 3 * TILE, to: 29 * TILE, n: 2, kinds: ['car'] },
      { axis: 'x', at: 17 * TILE + 10, dir: -1, from: 3 * TILE, to: 29 * TILE, n: 2, kinds: ['car'] },
    ] }, 'merapi' + S.day);
    ml.forEach((v, i) => { v.col = ['#4E6B3A', '#C0392B', '#F4D03F', '#2C3E50'][i % 4]; v.draw = g => jeepSide(g, v.x, v.y, v.col); });
    movers.push(...ml);
    objs.push({ x: 16 * TILE, y: 13 * TILE + 8, r: 24, icon: '🌋', label: 'Bunker Kaliadem', talk: () => Walk.talkSpotInfo('merapi') });
    objs.push({ x: 8 * TILE + 8, y: 18 * TILE + 8, r: 22, icon: '🚙', label: 'Basecamp jeep', talk: () => Walk.talkBiz('jeep') });
    fixed.push({ kind: 'warga', x: 14 * TILE + 8, y: 19 * TILE + 8, face: 'l', title: 'Driver jeep', icon: '🚙' });
    fixed.push({ kind: 'pedagang', x: 24 * TILE + 8, y: 19 * TILE + 8, face: 'd', title: 'Penjual jadah tempe', icon: '🍘' });
    return {
      start: { x: 5 * TILE + 8, y: 10 * TILE + 8, face: 'r' }, halte: [9, 14], lahan: [27, 18],
      zones: [[3, 5, 28, 6], [3, 8, 28, 16], [12, 18, 26, 20]],
      bg: g => {
        const W = w * TILE;
        skyBand(g, W, 5 * TILE, '#9ED3F0', '#D9EEF7');
        // gunung
        g.fillStyle = PO; g.beginPath(); g.moveTo(90, 5 * TILE); g.lineTo(240, 6); g.lineTo(272, 6); g.lineTo(430, 5 * TILE); g.fill();
        g.fillStyle = '#7A6E64'; g.beginPath(); g.moveTo(93, 5 * TILE); g.lineTo(241, 8); g.lineTo(271, 8); g.lineTo(427, 5 * TILE); g.fill();
        g.fillStyle = '#968A7E'; g.beginPath(); g.moveTo(241, 8); g.lineTo(271, 8); g.lineTo(300, 5 * TILE); g.lineTo(256, 5 * TILE); g.fill();
        for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(240,240,240,${0.8 - i * 0.12})`; g.beginPath(); g.arc(256 + i * 9, 4 - i * 2, 7 + i * 2, 0, 7); g.fill(); }
        hillLayer(g, W, 4 * TILE + 8, 10, '#3E6B3A', 1);
        // tanah
        grassTex(g, 0, 5 * TILE, W, (h - 5) * TILE, '#6FA055', '#5E8F4A');
        // jalur pasir vulkanik (lingkar)
        const sand = '#8B7B65';
        px(g, 3 * TILE, 7 * TILE, 26 * TILE, 2 * TILE, sand); px(g, 3 * TILE, 16 * TILE, 26 * TILE, 2 * TILE, sand);
        px(g, 3 * TILE, 7 * TILE, 2 * TILE, 11 * TILE, sand); px(g, 27 * TILE, 7 * TILE, 2 * TILE, 11 * TILE, sand);
        for (let i = 0; i < 160; i++) px(g, 3 * TILE + ((i * 61) % (26 * TILE)), (i % 2 ? 7 : 16) * TILE + ((i * 17) % 28), 2, 1, '#6E6152');
        px(g, 0, 18 * TILE, W, 3 * TILE, '#9C8C74'); for (let i = 0; i < 90; i++) px(g, (i * 53) % W, 18 * TILE + ((i * 29) % 46), 2, 1, '#85765F');
        // bunker
        g.fillStyle = PO; g.beginPath(); g.ellipse(16 * TILE, 12 * TILE + 6, 50, 26, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#A8A39A'; g.beginPath(); g.ellipse(16 * TILE, 12 * TILE + 6, 48, 24, 0, Math.PI, 0); g.fill();
        px(g, 16 * TILE - 9, 12 * TILE - 8, 18, 14, PO); px(g, 16 * TILE - 8, 12 * TILE - 7, 16, 13, '#3A3530');
        wText(g, 'BUNKER KALIADEM', 16 * TILE, 10 * TILE - 8, '#2C2C2C', 7);
        // batu alien
        g.fillStyle = PO; g.beginPath(); g.ellipse(8 * TILE, 12 * TILE + 6, 18, 14, 0, 0, 7); g.fill();
        g.fillStyle = '#5D5A55'; g.beginPath(); g.ellipse(8 * TILE, 12 * TILE + 5, 16, 12, 0, 0, 7); g.fill();
        px(g, 8 * TILE - 6, 12 * TILE, 3, 3, '#3A3835'); px(g, 8 * TILE + 3, 12 * TILE, 3, 3, '#3A3835'); px(g, 8 * TILE - 3, 12 * TILE + 8, 6, 2, '#3A3835');
        wText(g, 'BATU ALIEN', 8 * TILE, 10 * TILE + 4, '#2C2C2C', 6);
      },
    };
  },

  // Pantai Parangtritis: bukit paralayang, warung seafood, gumuk pasir, laut selatan
  pantai({ w, h, S_, box, furn, objs, movers, fixed }) {
    box(0, 0, w - 1, 4); box(0, 15, w - 1, h - 1);
    for (const [x, y] of [[9, 6], [10, 6], [5, 8], [6, 8]]) S_(x, y);
    const shops = ['warung:SEAFOOD', 'ruko:SEWA ATV', 'warung:ES KELAPA', 'guesthouse'];
    movers.push(...makeMovers({ lanes: [
      { axis: 'x', at: 13 * TILE + 8, dir: 1, from: -40, to: w * TILE + 40, n: 3, kinds: ['andong', 'andong', 'motor'] },
      { axis: 'x', at: 10 * TILE + 4, dir: -1, from: -40, to: w * TILE + 40, n: 2, kinds: ['motor', 'andong'] },
    ] }, 'pantai' + S.day));
    for (const [x, y] of [[13, 7], [20, 7], [26, 11]]) { S_(x, y); furn.push({ y: y * TILE + 14, draw: g => drawUmbrella(g, x * TILE + 8, y * TILE + 14) }); }
    objs.push({ x: 16 * TILE, y: 14 * TILE + 6, r: 26, icon: '🌊', label: 'Bibir pantai', talk: () => Walk.talkSpotInfo('pantai') });
    objs.push({ x: 7 * TILE, y: 9 * TILE + 8, r: 22, icon: '🏜️', label: 'Gumuk Pasir', talk: () => Walk.say({ who: { name: 'Gumuk Pasir Parangkusumo', emoji: '🏜️' }, text: 'Bukit pasir langka di Asia Tenggara, terbentuk dari pasir Merapi yang terbawa sungai lalu diterbangkan angin laut. Wisatawan main sandboarding & foto prewedding di sini.' }) });
    objs.push({ x: 24 * TILE, y: 5 * TILE + 10, r: 22, icon: '🍹', label: 'Beach club?', talk: () => Walk.talkBiz('beachclub') });
    fixed.push({ kind: 'becak', x: 3 * TILE + 8, y: 12 * TILE + 8, face: 'r', title: 'Kusir andong', icon: '🐴' });
    fixed.push({ kind: 'pedagang', x: 18 * TILE + 8, y: 5 * TILE + 12, face: 'd', title: 'Penjual es kelapa', icon: '🥥' });
    fixed.push({ kind: 'warga', x: 22 * TILE + 8, y: 14 * TILE, face: 'd', title: 'Tim SAR pantai', icon: '🛟' });
    return {
      start: { x: 4 * TILE + 8, y: 6 * TILE + 8, face: 'd' }, halte: [1, 5], lahan: [29, 6],
      zones: [[2, 5, 29, 14]],
      bg: g => {
        const W = w * TILE;
        skyBand(g, W, 5 * TILE, '#8FCBEF', '#CFEAF7');
        hillLayer(g, 16 * TILE, 4 * TILE, 30, '#4E7F45', 3); hillLayer(g, 16 * TILE, 5 * TILE, 14, '#3E6B3A', 5);
        // paralayang
        g.fillStyle = PO; g.beginPath(); g.ellipse(100, 22, 17, 6, 0, Math.PI, 0); g.fill(); g.fillStyle = '#E74C3C'; g.beginPath(); g.ellipse(100, 22, 15, 4.5, 0, Math.PI, 0); g.fill();
        g.strokeStyle = PO; g.lineWidth = 0.6; g.beginPath(); g.moveTo(86, 22); g.lineTo(100, 36); g.lineTo(114, 22); g.stroke(); px(g, 98, 35, 4, 5, '#2C3E50');
        shops.forEach((s, i) => { const [k, l] = s.split(':'); facade(g, (16 + i * 4) * TILE, TILE, 4 * TILE, k, l || '', 'pantai' + i); });
        // pasir
        px(g, 0, 5 * TILE, W, 10 * TILE, '#E9D8A6'); for (let i = 0; i < 220; i++) px(g, (i * 47) % W, 5 * TILE + ((i * 31) % (10 * TILE)), 2, 1, '#D4BF86');
        // gumuk pasir
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#E0C98E' : '#EFDDA8'; g.beginPath(); g.ellipse(5 * TILE + i * 22, 8 * TILE + (i % 2) * 14, 34, 12, 0, Math.PI, 0); g.fill(); }
        // jejak andong
        px(g, 0, 13 * TILE + 10, W, 1, '#C9B27A'); px(g, 0, 10 * TILE + 6, W, 1, '#C9B27A');
        // laut
        px(g, 0, 14 * TILE + 8, W, 8, '#D8C48E');
        px(g, 0, 15 * TILE, W, 7 * TILE, '#3D9BD6'); px(g, 0, 15 * TILE, W, 3, '#FFFFFF');
        for (let y = 16; y < 22; y++) for (let x = (y % 2) * 9; x < W; x += 26) px(g, x, y * TILE + 4, 12, 1, 'rgba(255,255,255,.55)');
        px(g, 0, 19 * TILE, W, 3 * TILE, '#2E86C1');
      },
    };
  },

  // Bukit Menoreh: kebun bertingkat, gardu pandang Kalibiru, Waduk Sermo
  menoreh({ w, h, S_, box, furn, objs, movers, fixed }) {
    box(0, 0, w - 1, 4); box(18, 14, 30, 20);
    box(21, 7, 23, 8);                                       // gardu pandang
    for (const [x, y] of [[2, 6], [15, 6], [16, 10], [12, 12], [26, 11], [29, 8], [3, 16], [9, 19], [15, 17]]) {
      S_(x, y); const c = (x * 7 + y) % 3; furn.push({ y: y * TILE + 12, draw: g => wTree(g, x * TILE + 8, y * TILE + 12, 7, ['#3B7F3F', '#2E6B34', '#4E8A48'][c]) });
    }
    objs.push({ x: 22 * TILE + 8, y: 9 * TILE + 10, r: 24, icon: '🌄', label: 'Gardu Pandang', talk: () => Walk.talkSpotInfo('menoreh') });
    objs.push({ x: 24 * TILE, y: 13 * TILE + 8, r: 22, icon: '⛺', label: 'Lahan glamping?', talk: () => Walk.talkBiz('glamping') });
    objs.push({ x: 7 * TILE, y: 12 * TILE + 8, r: 22, icon: '🍊', label: 'Kebun', talk: () => Walk.talkBiz('agro') });
    fixed.push({ kind: 'pedagang', x: 10 * TILE + 8, y: 6 * TILE + 8, face: 'd', title: 'Penjual kopi Menoreh', icon: '☕' });
    fixed.push({ kind: 'warga', x: 20 * TILE + 8, y: 10 * TILE + 8, face: 'r', title: 'Pengelola wisata desa', icon: '🧑‍🌾' });
    return {
      start: { x: 3 * TILE + 8, y: 7 * TILE + 8, face: 'd' }, halte: [1, 5], lahan: [13, 6],
      zones: [[2, 6, 16, 19], [17, 6, 29, 12]],
      bg: g => {
        const W = w * TILE;
        skyBand(g, W, 5 * TILE, '#A9D8F2', '#E3F2F9');
        hillLayer(g, W, 3 * TILE, 26, '#6E9C7A', 0); hillLayer(g, W, 4 * TILE, 20, '#4F8A55', 2); hillLayer(g, W, 5 * TILE, 10, '#3B7044', 4);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 3 * TILE + 6, W, 6);
        grassTex(g, 0, 5 * TILE, W, (h - 5) * TILE, '#7FB069', '#6E9F5A');
        // kebun bertingkat
        for (let y = 11 * TILE; y < 20 * TILE; y += 9) { px(g, 2 * TILE, y, 14 * TILE, 5, '#5E9B37'); for (let x = 2 * TILE; x < 16 * TILE; x += 7) px(g, x, y + 1, 4, 3, (x / 7 + y) % 3 ? '#4E8A2E' : '#F39C12'); px(g, 2 * TILE, y + 5, 14 * TILE, 2, '#8D6E63'); }
        // jalan setapak
        px(g, 3 * TILE, 6 * TILE, 2 * TILE, 4 * TILE, '#C8A87A'); px(g, 3 * TILE, 9 * TILE, 18 * TILE, 2 * TILE - 4, '#C8A87A');
        // waduk
        px(g, 18 * TILE, 14 * TILE - 4, 13 * TILE, 4, '#8D6E63');
        px(g, 18 * TILE, 14 * TILE, 13 * TILE, 7 * TILE, '#4FA3C7');
        for (let i = 0; i < 18; i++) px(g, 18 * TILE + 8 + ((i * 41) % (12 * TILE)), 15 * TILE + ((i * 23) % (5 * TILE)), 10, 1, 'rgba(255,255,255,.5)');
        wText(g, 'WADUK SERMO', 24 * TILE, 17 * TILE, '#FFFFFF', 7);
        // gardu pandang di atas pohon
        const gx = 22 * TILE + 8, gy = 9 * TILE;
        g.fillStyle = PO; g.beginPath(); g.arc(gx, gy - 22, 22, 0, 7); g.fill(); g.fillStyle = '#2E6B34'; g.beginPath(); g.arc(gx, gy - 22, 21, 0, 7); g.fill();
        px(g, gx - 3, gy - 10, 6, 12, '#6D4C41');
        px(g, gx - 22, gy - 40, 44, 5, PO); px(g, gx - 21, gy - 39, 42, 3, '#A86E43');
        for (let i = -20; i <= 20; i += 5) px(g, gx + i, gy - 46, 1, 6, '#6D4C41'); px(g, gx - 21, gy - 46, 42, 1, '#6D4C41');
        px(g, gx + 10, gy - 52, 6, 7, '#E74C3C');
      },
    };
  },

  // Alun-alun Kidul: tembok Kraton & Plengkung Gading, beringin kembar, odong-odong
  alkid({ w, h, S_, box, furn, objs, movers, fixed }) {
    box(0, 0, w - 1, 4);
    box(12, 11, 13, 12); box(18, 11, 19, 12);               // beringin kembar
    S_(6, 17); S_(7, 17); furn.push({ y: 17 * TILE + 14, draw: (g, t) => drawAngkringan(g, 6 * TILE, 17 * TILE + 14, t) });
    const ml = makeMovers({ lanes: [
      { axis: 'x', at: 6 * TILE + 12, dir: 1, from: -40, to: w * TILE + 40, n: 3, kinds: ['car', 'becak', 'motor'] },
      { axis: 'x', at: 20 * TILE + 4, dir: -1, from: -40, to: w * TILE + 40, n: 3, kinds: ['car', 'car', 'becak'] },
    ] }, 'alkid' + S.day);
    ml.forEach((v, i) => { if (v.k === 'car') { v.odong = true; v.draw = (g, t) => drawOdong(g, v, t); } });
    movers.push(...ml);
    objs.push({ x: 16 * TILE, y: 13 * TILE + 8, r: 24, icon: '🌳', label: 'Beringin kembar', talk: () => Walk.talkMasangin() });
    objs.push({ x: 16 * TILE, y: 5 * TILE + 10, r: 24, icon: '🏯', label: 'Plengkung Gading', talk: () => Walk.talkSpotInfo('alkid') });
    fixed.push({ kind: 'pedagang', x: 8 * TILE + 8, y: 17 * TILE + 10, face: 'l', title: 'Penjual wedang ronde', icon: '🥣' });
    fixed.push({ kind: 'warga', x: 15 * TILE + 8, y: 15 * TILE + 8, face: 'u', title: 'Penyewa penutup mata', icon: '🙈' });
    fixed.push({ kind: 'becak', x: 27 * TILE, y: 9 * TILE + 8, face: 'l', title: 'Tukang becak', icon: '🛺' });
    return {
      start: { x: 4 * TILE + 8, y: 9 * TILE + 8, face: 'r' }, halte: [1, 8], lahan: [28, 16],
      zones: [[3, 9, 28, 18]],
      bg: g => {
        const W = w * TILE;
        // tembok Kraton & Plengkung Gading
        px(g, 0, 0, W, 5 * TILE, '#F3EEDF');
        for (let x = 0; x < W; x += 10) px(g, x, 0, 6, 5, '#E3DCC6');
        px(g, 0, 5 * TILE - 8, W, 8, '#D8CFB5'); px(g, 0, 5 * TILE - 9, W, 1, PO);
        const gx = 16 * TILE;
        px(g, gx - 40, 4, 80, 5 * TILE - 4, PO); px(g, gx - 39, 5, 78, 5 * TILE - 6, '#FBF8EE');
        g.fillStyle = PO; g.beginPath(); g.ellipse(gx, 5 * TILE, 22, 40, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#4A4E55'; g.beginPath(); g.ellipse(gx, 5 * TILE, 20, 38, 0, Math.PI, 0); g.fill();
        for (const dx of [-34, 26]) px(g, gx + dx, 12, 8, 30, '#E9E1C9');
        wText(g, 'PLENGKUNG GADING', gx, 8, '#7B241C', 6);
        // jalan keliling
        asphalt(g, 0, 5 * TILE, W, 3 * TILE); asphalt(g, 0, 19 * TILE, W, 2 * TILE);
        for (let x = 4; x < W; x += 22) { px(g, x, 6 * TILE + 7, 12, 2, '#EDE6C8'); }
        pave(g, 0, 8 * TILE, W, TILE); pave(g, 0, 18 * TILE, W, TILE);
        // alun-alun (pasir & rumput)
        px(g, 0, 9 * TILE, W, 9 * TILE, '#DCCB9D'); for (let i = 0; i < 200; i++) px(g, (i * 43) % W, 9 * TILE + ((i * 37) % (9 * TILE)), 2, 1, '#C9B585');
        for (let i = 0; i < 60; i++) px(g, 3 * TILE + ((i * 71) % (26 * TILE)), 9 * TILE + 4 + ((i * 13) % (8 * TILE)), 3, 2, '#9CBF6A');
        // beringin kembar dengan pagar
        for (const bx of [13, 19]) {
          const cx = bx * TILE, cy = 12 * TILE;
          px(g, cx - 20, cy - 4, 40, 22, PO); px(g, cx - 19, cy - 3, 38, 20, '#E8E1CC'); for (let i = -18; i < 18; i += 4) px(g, cx + i, cy - 3, 1, 20, '#B8AE92');
          px(g, cx - 4, cy - 8, 8, 18, '#5D4037');
          g.fillStyle = PO; g.beginPath(); g.arc(cx, cy - 22, 27, 0, 7); g.fill(); g.fillStyle = '#2E6B34'; g.beginPath(); g.arc(cx, cy - 22, 26, 0, 7); g.fill();
          g.fillStyle = '#3B7F3F'; g.beginPath(); g.arc(cx - 8, cy - 28, 14, 0, 7); g.arc(cx + 10, cy - 18, 12, 0, 7); g.fill();
          for (let i = -16; i <= 16; i += 4) px(g, cx + i, cy - 8, 1, 10, '#6D4C41');
        }
      },
    };
  },

  // Candi Prambanan: kompleks candi, jalur batu, panggung Ramayana
  prambanan({ w, h, S_, box, furn, objs, movers, fixed }) {
    box(0, 0, w - 1, 6);
    box(25, 9, 29, 11);                                      // panggung
    S_(21, 18); S_(22, 18);                                  // loket
    for (const [x, y] of [[3, 9], [3, 13], [9, 16], [10, 9], [22, 14], [28, 15], [6, 19], [27, 19]]) {
      S_(x, y); furn.push({ y: y * TILE + 12, draw: g => wTree(g, x * TILE + 8, y * TILE + 12, 8, '#3B7F3F') });
    }
    furn.push({ y: 18 * TILE + 14, draw: g => { const x = 21 * TILE; px(g, x, 18 * TILE - 10, 32, 24, PO); px(g, x + 1, 18 * TILE - 9, 30, 22, '#E8D2B0'); px(g, x - 2, 18 * TILE - 14, 36, 6, '#7B241C'); px(g, x + 6, 18 * TILE - 4, 20, 8, '#9FDBF7'); wText(g, 'TIKET', x + 16, 18 * TILE + 10, '#7B241C', 6); } });
    objs.push({ x: 16 * TILE, y: 7 * TILE + 10, r: 26, icon: '🛕', label: 'Candi Siwa', talk: () => Walk.talkSpotInfo('prambanan') });
    objs.push({ x: 27 * TILE, y: 12 * TILE + 10, r: 24, icon: '🎭', label: 'Sendratari Ramayana', talk: () => Walk.say({ who: { name: 'Panggung Ramayana', emoji: '🎭' }, text: 'Sendratari Ramayana Prambanan dipentaskan di panggung terbuka dengan latar candi saat malam bulan purnama musim kemarau. Penonton menginap semalam dulu — peluang untuk penginapan dekat Prambanan & Jl. Solo.' }) });
    objs.push({ x: 12 * TILE, y: 17 * TILE + 8, r: 22, icon: '☕', label: 'Kafe dekat candi?', talk: () => Walk.talkBiz('cafe') });
    fixed.push({ kind: 'warga', x: 18 * TILE + 8, y: 9 * TILE + 8, face: 'l', title: 'Pemandu candi', icon: '🧭' });
    fixed.push({ kind: 'pedagang', x: 19 * TILE + 8, y: 18 * TILE + 8, face: 'u', title: 'Penjual topi & suvenir', icon: '🧢' });
    return {
      start: { x: 15 * TILE + 8, y: 9 * TILE + 8, face: 'u' }, halte: [11, 13], lahan: [4, 17],
      zones: [[2, 7, 29, 20]],
      bg: g => {
        const W = w * TILE;
        skyBand(g, W, 7 * TILE, '#9ED3F0', '#E0F1F8');
        hillLayer(g, W, 6 * TILE, 8, '#5E8F4A', 6);
        // candi
        const temple = (cx, base, hh, ww) => {
          for (let i = 0; i < 6; i++) { const tw = ww * (1 - i * 0.14), th = hh / 7; px(g, cx - tw / 2 - 1, base - (i + 1) * th - 1, tw + 2, th + 2, PO); px(g, cx - tw / 2, base - (i + 1) * th, tw, th, i % 2 ? '#8E8174' : '#A3968A'); for (let x = cx - tw / 2 + 3; x < cx + tw / 2 - 3; x += 6) px(g, x, base - (i + 1) * th + 2, 2, 2, '#6E6358'); }
          px(g, cx - 2, base - hh - 8, 4, 10, PO); px(g, cx - 1, base - hh - 7, 2, 8, '#A3968A');
          px(g, cx - 5, base - hh / 7 + 2, 10, hh / 7 - 2, '#3A332C');
        };
        temple(16 * TILE, 7 * TILE, 98, 66);
        temple(9 * TILE, 7 * TILE, 70, 46); temple(23 * TILE, 7 * TILE, 70, 46);
        for (let i = 0; i < 8; i++) temple((2 + i * 4 + (i > 3 ? 1 : 0)) * TILE, 7 * TILE, 24, 16);
        grassTex(g, 0, 7 * TILE, W, (h - 7) * TILE, '#7FB069', '#6E9F5A');
        // jalur batu
        const stone = (x, y, ww, hh) => { px(g, x, y, ww, hh, '#BFB5A4'); for (let yy = y; yy < y + hh; yy += 6) for (let xx = x + ((yy / 6) % 2) * 5; xx < x + ww; xx += 10) px(g, xx, yy, 1, 6, '#A39886'), px(g, x, yy, ww, 1, '#A39886'); };
        stone(14 * TILE, 7 * TILE, 4 * TILE, 14 * TILE); stone(3 * TILE, 11 * TILE, 26 * TILE, 2 * TILE);
        // panggung
        px(g, 25 * TILE - 1, 9 * TILE - 1, 5 * TILE + 2, 3 * TILE + 2, PO); px(g, 25 * TILE, 9 * TILE, 5 * TILE, 3 * TILE, '#8D5A3A');
        px(g, 25 * TILE, 9 * TILE, 5 * TILE, 4, '#C0392B'); wText(g, 'RAMAYANA', 27 * TILE + 8, 10 * TILE + 8, '#FFE9A6', 7);
      },
    };
  },
};

function drawUmbrella(g, x, y) {
  px(g, x, y - 20, 1, 20, '#6D4C41');
  g.fillStyle = PO; g.beginPath(); g.arc(x, y - 18, 13, Math.PI, 0); g.fill();
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#E74C3C'; g.beginPath(); g.moveTo(x, y - 18); g.arc(x, y - 18, 12, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); g.fill(); }
  px(g, x - 9, y - 4, 18, 3, '#FDFEFE'); px(g, x - 9, y - 1, 2, 3, PO); px(g, x + 7, y - 1, 2, 3, PO);
}
function drawOdong(g, v, t) {
  const x = Math.round(v.x), y = Math.round(v.y), f = v.dir < 0;
  g.save(); if (f) { g.translate(2 * x, 0); g.scale(-1, 1); }
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y - 1, 18, 2.5, 0, 0, 7); g.fill();
  for (const cx of [x - 12, x, x + 12]) { g.fillStyle = PO; g.beginPath(); g.arc(cx, y - 3, 3, 0, 7); g.fill(); }
  px(g, x - 19, y - 16, 38, 12, PO); px(g, x - 18, y - 15, 36, 10, '#8E44AD');
  px(g, x - 19, y - 22, 38, 3, PO);
  const on = Math.floor(t / 250) % 2;
  for (let i = 0; i < 9; i++) px(g, x - 17 + i * 4, y - 15 + (i % 2) * 7, 2, 2, (i + on) % 3 === 0 ? '#F1C40F' : (i + on) % 3 === 1 ? '#2ECC71' : '#E74C3C');
  px(g, x - 18, y - 19, 1, 3, PO); px(g, x + 17, y - 19, 1, 3, PO);
  g.restore();
}

// ---------- dialog khusus tempat wisata ----------
Object.assign(Walk, {
  talkSpotInfo(id) {
    const sp = SPOTS[id], d = districtOf(sp.city, sp.did), v = spotVisitors(id), s = seasonInfo(sp.city, S.day).s;
    const text = {
      merapi: 'Kaliadem, 5 km dari puncak Merapi. Bunker ini dibangun sebagai tempat berlindung dari awan panas. Sejak erupsi 2010, lereng Merapi jadi rute jeep lava tour: Bunker Kaliadem, Batu Alien, museum Sisa Hartaku.',
      pantai: 'Pantai Parangtritis, 27 km di selatan kota. Ombaknya besar, dilarang berenang. Wisatawan datang untuk sunset, naik andong & ATV, paralayang di bukit, dan kuliner seafood.',
      menoreh: 'Kalibiru di perbukitan Menoreh, Kulon Progo: gardu pandang di atas pohon dengan view Waduk Sermo. Dikelola warga desa (ekowisata). Dekat Bandara YIA, makin ramai sejak bandara dibuka.',
      alkid: 'Plengkung Gading, gerbang selatan benteng Kraton Ngayogyakarta. Di dalamnya Alun-alun Kidul: malam hari ramai odong-odong lampu warna-warni, wedang ronde, dan tradisi masangin.',
      prambanan: 'Candi Prambanan, candi Hindu abad ke-9 dan Warisan Dunia UNESCO. Candi Siwa tingginya 47 m. Salah satu objek wisata tersibuk di Jogja, ramai turis asing & rombongan sekolah.',
    }[id];
    const top = BUILD_TYPES.filter(t => t !== 'wahana').map(t => [t, locationFit(t, d)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    this.say([
      { who: { name: sp.name, emoji: sp.icon.trim() }, text },
      { who: { name: sp.name, emoji: sp.icon.trim() }, text: `📊 Pengunjung hari ini ±${v} orang (${s >= 1.3 ? 'musim ramai' : s < 0.9 ? 'musim sepi' : 'normal'}${isWeekendNight(S.day) ? ', akhir pekan' : ''}). Distrik terdekat: ${d.name}, sewa lahan kecil ±${fmtS(d.leaseS)}/tahun.` },
      { who: { name: sp.name, emoji: sp.icon.trim() }, text: `💡 Usaha yang paling cocok di sekitar sini: ${top.map(([t, f]) => `${PROP_TYPES[t].icon} ${PROP_TYPES[t].name} (${fitLabel(f)[0].toLowerCase()})`).join(', ')}. Tanya pejalan kaki "kalau dibangun usaha di sini, laku?" untuk dengar pendapat mereka.` },
    ]);
  },
  // papan usaha: siapa yang sudah buka di sini + studi kasar
  talkBiz(type) {
    const m = this.map, d = districtOf(m.city, m.did), T = PROP_TYPES[type], f = locationFit(type, d), [fl] = fitLabel(f);
    const mine = S.props.filter(p => p.city === m.city && p.district === d.id && p.type === type);
    const pl = genCityMap(m.city).plots.find(p => p.district === d.id && plotFits(type, p.size) && (S.plots[p.id] || {}).status === 'available');
    const F = pl ? feasibility(type, pl, type === 'villa' ? 'private' : null) : null;
    const who = { name: `${T.icon} Peluang ${T.name}`, emoji: T.icon };
    const pages = [{ who, text: `${fitReason(type, d, f)} Kecocokan lokasi: ${fl}.${mine.length ? ` Kamu sudah punya ${mine.length} ${T.name.toLowerCase()} di ${d.name}.` : ''}` }];
    if (F) pages.push({ who, text: `📊 Studi kasar: ${F.attr ? `±${Math.round(F.vis)} pengunjung/hari` : `okupansi ±${pct(F.occ)}`}, ${F.net < 0 ? `rugi ±${fmtS(-F.net)}/bln` : `laba ±${fmtS(F.net)}/bln, balik modal ±${F.payback > 120 ? '>10 thn' : Math.round(F.payback) + ' bln'}`}. Modal ±${fmtS(F.capex)}.`,
      choices: [{ t: '📋 Lihat lahannya di peta', fn: () => { this.showPlot(pl.id); } }, { t: 'Nanti saja', ghost: true }] });
    else pages.push({ who, text: `Saat ini tidak ada lahan ${T.plot === 'L' ? 'besar ' : ''}kosong di ${d.name} yang cocok untuk ${T.name.toLowerCase()}.` });
    this.say(pages);
  },
  talkLahan(did) {
    const m = this.map, d = districtOf(m.city, did);
    const free = genCityMap(m.city).plots.filter(p => p.district === did && (S.plots[p.id] || {}).status === 'available');
    const who = { name: 'Papan: tanah disewakan', emoji: '📋' };
    if (!free.length) { this.say({ who, text: `Semua lahan di ${d.name} sudah tersewa. Coba cek peluang akuisisi atau distrik lain.` }); return; }
    const S1 = free.filter(p => p.size === 'S').length, L1 = free.length - S1;
    this.say({ who, text: `Tanah disewakan di ${d.name}: ${S1 ? `${S1} lahan kecil (±${fmtS(d.leaseS)}/thn)` : ''}${S1 && L1 ? ' dan ' : ''}${L1 ? `${L1} lahan besar (±${fmtS(d.leaseL)}/thn)` : ''}. Hubungi pemilik: 08xx-xxxx.`,
      choices: [{ t: '📋 Lihat di peta & pilih usaha', fn: () => { this.showPlot(free[0].id); } }, { t: 'Nanti saja', ghost: true }] });
  },
  showPlot(plotId) {
    const pl = plotById(plotId); if (!pl) return;
    this.close(); S.city = pl.city; MapView.focusPlot(plotId); UI.selectPlot(plotId);
  },
  talkMasangin() {
    const who = { name: 'Beringin kembar', emoji: '🌳' };
    const tried = this.chatted['masangin:' + S.day];
    this.say({ who, text: 'Tradisi masangin: berjalan dengan mata tertutup dari depan Pagelaran, lurus melewati celah dua beringin. Konon yang berhasil, keinginannya terkabul.',
      choices: tried ? [{ t: 'Sudah coba hari ini', ghost: true }] : [{ t: '🙈 Coba masangin (sewa penutup mata Rp 5 rb)', fn: () => {
        this.chatted['masangin:' + S.day] = true; addCash(-5000);
        const ok = Math.random() < 0.3;
        if (ok) { S.brand = clamp(S.brand + 1, 0, 100); }
        this.say({ who, text: ok ? '🎉 Berhasil lewat di tengah dua beringin! Warga bersorak. (Brand +1 — kabarnya menyebar di media sosial.)' : 'Waduh, malah melenceng ke arah penjual wedang ronde 😅 Warga tertawa. Coba lagi besok!' });
        return true;
      } }, { t: 'Nanti saja', ghost: true }] });
  },

  // pertanyaan baru untuk semua pejalan kaki: "kalau dibangun usaha X di sini, laku?"
  askBuild(n, who) {
    const types = ['villa', 'glamping', 'homestay', 'hostel', 'cafe', 'jeep', 'beachclub', 'agro'];
    const opts = types.map(t => ({ t: PROP_TYPES[t].icon + ' ' + PROP_TYPES[t].name, fn: () => this.answerBuild(n, who, t) }));
    opts.push({ t: 'Tidak jadi', ghost: true, fn: () => { this.say(this.walkerMenu(n, who)); return true; } });
    this.say({ who: this.me(), text: `Kalau saya bangun usaha di sekitar ${districtOf(this.map.city, this.map.did).name}, kira-kira apa yang laku?`, choices: opts });
    return true;
  },
  answerBuild(n, who, type) {
    const per = n.per; n.asked.build = true;
    const d = districtOf(this.map.city, this.map.did), T = PROP_TYPES[type];
    const f = locationFit(type, d), op = f * (0.85 + per.r2 * 0.3);
    const local = !['turis', 'asing'].includes(per.kind);
    const sir = this.sir(), name = T.name.toLowerCase();
    let t;
    if (op >= 1.3) t = per.foreign ? `Oh yes! ${T.name} here would be great. Saya pasti datang!` : `Wah, cocok banget, ${sir}! ${name.charAt(0).toUpperCase() + name.slice(1)} di sini pasti ramai.`;
    else if (op >= 0.9) t = per.foreign ? `Hmm, maybe good. Tergantung harga dan kualitasnya.` : `Lumayan, ${sir}. Bisa laku asal harganya pas dan promosinya jalan.`;
    else if (op >= 0.55) t = per.foreign ? `Not sure… saya kira orang ke sini bukan untuk itu.` : `Hmm, ragu saya, ${sir}. Yang datang ke sini jarang cari ${name}.`;
    else t = per.foreign ? `No, no. Nobody will come for that here!` : `Jangan, ${sir}! ${name.charAt(0).toUpperCase() + name.slice(1)} di sini bisa sepi, rugi nanti.`;
    let t2 = fitReason(type, d, f);
    if (op >= 0.9 && !local) {
      if (T.attraction) t2 += ` Saya mau bayar sekitar ${fmtS(Math.round(T.attraction.ref * (0.75 + per.r2 * 0.5) / 5000) * 5000)} per orang.`;
      else t2 += ` Kalau menginap, budget saya ±${fmtS(Math.round(per.budget * T.adrMult / 25000) * 25000)} per malam.`;
    } else if (local && op >= 0.9) t2 += ' Turis yang lewat sini sering tanya soal itu.';
    this.rec(n, { bt: type, bf: Math.round(op * 100) / 100 });
    this.say([{ who, text: t }, { who, text: t2 }, this.walkerMenu(n, who)]);
    return true;
  },
});

// ---------- akses dari jalan distrik & halte ----------
(function () {
  const baseCity = makeCityMap;
  makeCityMap = function (mapId, entry) {
    if (mapId.startsWith('spot:')) return makeSpot(mapId.slice(5), entry);
    const m = baseCity(mapId, entry);
    // jalan distrik: papan arah ke tempat wisata terdekat
    const sid = m.did && spotOfDistrict(m.did);
    if (sid && m.id.startsWith('street:')) {
      const sp = SPOTS[sid];
      m.furn.push({ y: 11 * TILE + 14, draw: g => wSignPost(g, 30 * TILE + 8, 11 * TILE + 14, '➜ ' + sp.name.split(' · ')[0], '#7B241C') });
      m.solid[11 * m.w + 30] = 1;
      m.objs.push({ x: 30 * TILE + 8, y: 10 * TILE + 8, r: 22, icon: sp.icon.trim(), label: 'Ke ' + sp.name, talk: () => Walk.go('spot:' + sid, 'fromStreet') });
    }
    if (m.id === 'tugu') m.objs.push({ x: 10 * TILE, y: 39 * TILE + 8, r: 20, icon: '🏯', label: 'Ke Alun-alun Kidul', talk: () => Walk.go('spot:alkid', 'start') });
    return m;
  };
  const baseTravel = Walk.travelMenu;
  Walk.travelMenu = function () {
    const cityId = this.map.city, ids = spotsOfCity(cityId).filter(k => this.map.id !== 'spot:' + k);
    if (!ids.length) return baseTravel.call(this);
    this.say({ who: { name: cityId === 'jogja' ? 'Halte Trans Jogja' : 'Halte bus', emoji: '🚏' }, text: 'Mau ke mana? Ke tempat wisata atau ke jalan di distrik?', choices: [
      ...ids.map(k => ({ t: SPOTS[k].icon + SPOTS[k].name, fn: () => { this.go('spot:' + k, 'halte'); } })),
      { t: '🏙️ Jalan kota & distrik…', fn: () => { baseTravel.call(this); return true; } },
      { t: 'Batal', ghost: true },
    ] });
  };
  const baseMenu = Walk.walkerMenu;
  Walk.walkerMenu = function (n, who, first) {
    const pg = baseMenu.call(this, n, who, first);
    if (!(n.asked || {}).build && pg.choices) pg.choices.splice(Math.max(0, pg.choices.length - 1), 0, { t: '🏗️ Kalau dibangun usaha di sini?', fn: () => this.askBuild(n, who) });
    if (pg.choices && pg.choices.length > 1 && pg.text.startsWith('Terima kasih banyak')) pg.text = 'Satu lagi ya…';
    return pg;
  };
  const baseSurvey = Walk.showSurvey;
  Walk.showSurvey = function () {
    baseSurvey.call(this);
    const cityId = this.map.city || S.city;
    const rows = (S.survey || []).filter(e => e.c === cityId && S.day - e.d <= 60 && e.bt);
    if (!rows.length || !this.dlg) return;
    const by = {};
    for (const e of rows) { const k = e.at + ':' + e.bt; (by[k] = by[k] || []).push(e.bf); }
    const list = Object.entries(by).map(([k, a]) => { const [did, t] = k.split(':'); return { did, t, n: a.length, v: a.reduce((s, x) => s + x, 0) / a.length }; }).sort((a, b) => b.v - a.v);
    const fmt = x => `${PROP_TYPES[x.t].icon} ${PROP_TYPES[x.t].name} di ${districtOf(cityId, x.did).name} (${x.n} orang)`;
    const good = list.filter(x => x.v >= 1.1).slice(0, 3), bad = list.filter(x => x.v < 0.7).slice(-3);
    this.dlg.pages.push({ who: this.dlg.pages[0].who, text: `🏗️ Pendapat soal usaha baru: ${good.length ? 'didukung → ' + good.map(fmt).join(', ') : 'belum ada yang didukung kuat'}${bad.length ? '. Ditolak → ' + bad.map(fmt).join(', ') : ''}.` });
  };
})();
