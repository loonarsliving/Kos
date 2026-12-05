// =====================================================================
// Jalan-jalan di kota: Tugu & Malioboro dan jalan utama tiap distrik.
// Owner bisa menyapa pejalan kaki (turis, turis asing, mahasiswa, warga,
// pedagang, tukang becak, ojol) untuk bertanya soal penginapan, daerah
// favorit, keramaian, dan opini tentang Loonars. Jawaban mereka dibentuk
// dari data simulasi (harga pasar, musim, event, pesaing, brand, rating)
// lalu dicatat di 📓 Catatan survei.
// =====================================================================

function cityOfDistrict(did) { for (const c of CITY_ORDER) if (CITIES[c].districts.some(d => d.id === did)) return c; return S.city; }
function cityStartMap() { return S.city === 'jogja' ? 'tugu' : 'street:' + CITIES[S.city].districts[0].id; }

// ---------- tema jalan per distrik ----------
const STREET_THEME = {
  kaliurang:    { shops: ['villa', 'warung:JADAH TEMPE', 'house', 'cafe:KOPI MERAPI', 'guesthouse', 'warung:JAGUNG BAKAR', 'house', 'villa'], south: 'pine', fill: '#4E8A48', mix: { turis: 6, asing: 1, warga: 3, pedagang: 1 }, seg: { keluarga: 3, pasangan: 2, backpacker: 0.5, bisnis: 0.5 } },
  seturan:      { shops: ['kos:KOS PUTRI', 'warung:WARMINDO', 'cafe:KOPI SUSU', 'campus:KAMPUS', 'kos:KOS PUTRA', 'ruko:LAUNDRY', 'warung:AYAM GEPREK', 'ruko:FOTOKOPI'], south: 'stalls', fill: '#8A8F98', mix: { mahasiswa: 5, warga: 2, turis: 2, ojol: 2 }, seg: { keluarga: 1, pasangan: 1, backpacker: 1.5, bisnis: 2 } },
  prawirotaman: { shops: ['guesthouse', 'cafe:CAFE', 'ruko:ART SHOP', 'guesthouse', 'cafe:BAKERY', 'ruko:BATIK', 'cafe:BAR', 'guesthouse'], south: 'houses', fill: '#8A8F98', mix: { asing: 5, turis: 3, warga: 2, ojol: 1 }, seg: { keluarga: 0.6, pasangan: 1.5, backpacker: 2.5, bisnis: 0.5 } },
  parangtritis: { shops: ['warung:SEAFOOD', 'guesthouse', 'ruko:SEWA ATV', 'warung:ES KELAPA', 'house', 'warung:SEAFOOD', 'guesthouse', 'ruko:OLEH-OLEH'], south: 'beach', fill: '#E9D8A6', mix: { turis: 6, asing: 1.5, warga: 2, pedagang: 1 }, seg: { keluarga: 2.5, pasangan: 2, backpacker: 1, bisnis: 0.2 } },
  kulonprogo:   { shops: ['house', 'warung:GERAI KOPI', 'ruko:TOKO TANI', 'house', 'guesthouse', 'warung:BAKSO', 'house', 'ruko:TRAVEL YIA'], south: 'sawah', fill: '#9CCB5E', mix: { warga: 5, turis: 3, asing: 1, ojol: 1 }, seg: { keluarga: 2, pasangan: 1.5, backpacker: 1, bisnis: 1 } },
  mlati:        { shops: ['house', 'ruko:BENGKEL', 'warung:SOTO', 'house', 'kos:KOS', 'warung:GUDEG', 'house', 'ruko:TOKO BANGUNAN'], south: 'sawah', fill: '#9CCB5E', mix: { warga: 5, turis: 2, mahasiswa: 2, ojol: 1 }, seg: { keluarga: 2, pasangan: 1.5, backpacker: 0.8, bisnis: 1.5 } },
  malioboro:    { mix: { turis: 6, asing: 2.5, mahasiswa: 1, warga: 1.5, ojol: 1 }, seg: { keluarga: 2.5, pasangan: 2, backpacker: 1.5, bisnis: 1 } },
};
function themeFor(did) {
  if (STREET_THEME[did]) return STREET_THEME[did];
  const d = districtOf(cityOfDistrict(did), did);
  const beach = /pantai|sunset|laut|diving|surf/i.test(d.tags), cool = /sejuk|kebun|gunung|view/i.test(d.tags);
  return { shops: ['ruko:TOKO', 'warung:WARUNG', 'house', 'cafe:CAFE', 'guesthouse', 'warung:RUMAH MAKAN', 'house', 'ruko:OLEH-OLEH'], south: beach ? 'beach' : cool ? 'pine' : 'houses', fill: beach ? '#E9D8A6' : '#7FB069',
    mix: { turis: 5, asing: d.foreign * 10, warga: 2, ojol: 1 }, seg: { keluarga: 2, pasangan: 2, backpacker: 1, bisnis: 1 } };
}

// ---------- gambar: lingkungan kota ----------
function pave(g, x, y, w, h) {
  px(g, x, y, w, h, '#DCD3C2');
  for (let yy = y; yy < y + h; yy += 8) px(g, x, yy, w, 1, '#C9BFAC');
  for (let yy = y, i = 0; yy < y + h; yy += 8, i++) for (let xx = x + (i % 2) * 8; xx < x + w; xx += 16) px(g, xx, yy, 1, 8, '#C9BFAC');
}
function asphalt(g, x, y, w, h) {
  px(g, x, y, w, h, '#5B5F66');
  for (let i = 0; i < w * h / 90; i++) px(g, x + ((i * 37) % w), y + ((i * 53) % h), 1, 1, '#666B73');
}
function wBench(g, x, y) { px(g, x - 7, y - 7, 14, 6, PO); px(g, x - 6, y - 6, 12, 3, '#9AA0A6'); px(g, x - 6, y - 3, 2, 3, PO); px(g, x + 4, y - 3, 2, 3, PO); }
function wJogjaLamp(g, x, y, t) {
  px(g, x - 1, y - 28, 2, 28, '#2D2D2D'); px(g, x - 3, y - 3, 6, 3, PO);
  px(g, x - 7, y - 26, 14, 2, '#2D2D2D');
  for (const dx of [-7, 5]) { px(g, x + dx - 1, y - 33, 5, 7, PO); px(g, x + dx, y - 32, 3, 5, '#FFE9A6'); }
  px(g, x - 2, y - 36, 5, 7, PO); px(g, x - 1, y - 35, 3, 5, '#FFE9A6');
  const a = 0.15 + Math.sin(t / 600) * 0.04; g.fillStyle = `rgba(255,230,150,${a})`; g.beginPath(); g.arc(x, y - 30, 12, 0, 7); g.fill();
}
function wPine(g, x, y) {
  px(g, x - 1, y - 6, 3, 6, '#6D4C41');
  for (let i = 0; i < 4; i++) { const w = 14 - i * 3; px(g, x - w / 2 - 1, y - 9 - i * 6, w + 2, 7, PO); px(g, x - w / 2, y - 8 - i * 6, w, 5, i % 2 ? '#2E6B34' : '#3B7F3F'); }
  px(g, x - 1, y - 33, 3, 3, PO);
}
function wSignPost(g, x, y, text, bg, fg) {
  px(g, x - 1, y - 30, 2, 30, '#5A5A5A');
  g.font = 'bold 7px "Pixelify Sans", monospace';
  const w = Math.ceil(g.measureText(text).width) + 8;
  px(g, x - w / 2 - 1, y - 41, w + 2, 12, PO); px(g, x - w / 2, y - 40, w, 10, bg || '#2E7D32');
  px(g, x - w / 2 + 1, y - 39, w - 2, 1, 'rgba(255,255,255,.6)');
  g.fillStyle = fg || '#FFFFFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y - 34.5);
}
function wText(g, text, x, y, col, size) {
  g.font = `bold ${size || 7}px "Pixelify Sans", monospace`; g.fillStyle = col || '#FFF'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y);
}

// Fasad bangunan selebar w piksel, tinggi 4 petak, (x,y) pojok kiri atas
function facade(g, x, y, w, kind, label, seed) {
  const H = 4 * TILE, r = mulberry32(hashStr(kind + label + seed));
  const walls = ['#F3E5C8', '#E8D2B0', '#F6F0E4', '#E3EEF0', '#F5DCD2', '#E6E9D3'];
  const wall = walls[Math.floor(r() * walls.length)];
  const roofs = { villa: '#7B3F22', house: '#A8442E', guesthouse: '#B5532E', campus: '#5D6D7E', kos: '#8E5B3C', cafe: '#3E4A61', warung: '#2E86C1', ruko: '#7B7D7D', hotel: '#566573' };
  const roof = roofs[kind] || '#8E5B3C';
  px(g, x, y, w, H, PO);
  if (kind === 'house' || kind === 'villa' || kind === 'guesthouse') {
    // rumah/joglo: atap limasan
    px(g, x + 1, y + 1, w - 2, 18, roof); for (let i = 0; i < w - 2; i += 4) px(g, x + 1 + i, y + 3, 2, 14, 'rgba(0,0,0,.12)');
    px(g, x + 1, y + 19, w - 2, 2, PO);
    px(g, x + 2, y + 21, w - 4, H - 22, wall);
    px(g, x + 6, y + 28, 12, 10, PO); px(g, x + 7, y + 29, 10, 8, '#9FDBF7'); px(g, x + 12, y + 29, 1, 8, '#FFF');
    px(g, x + w - 18, y + 28, 12, 10, PO); px(g, x + w - 17, y + 29, 10, 8, kind === 'villa' ? '#FFE9A6' : '#9FDBF7');
    px(g, x + w / 2 - 6, y + 40, 12, H - 40, PO); px(g, x + w / 2 - 5, y + 41, 10, H - 41, '#8D5A3A'); px(g, x + w / 2 + 2, y + 52, 1, 2, '#FFC23D');
    if (kind === 'villa') {
      px(g, x + 6, y + 4, w - 12, 12, PO); px(g, x + 7, y + 5, w - 14, 10, '#3D5E3F');
      wText(g, label.length > 12 ? 'LOONARS' : label.toUpperCase(), x + w / 2, y + 10.5, '#F6E7B8', 7);
      wPlant(g, x + 5, y + H); wPlant(g, x + w - 5, y + H);
    } else if (kind === 'guesthouse') {
      px(g, x + 6, y + 21, w - 12, 8, '#3D5E3F'); wText(g, label || 'HOMESTAY', x + w / 2, y + 25, '#FFF3B0', 7);
    } else wPlant(g, x + w - 6, y + H);
    return;
  }
  // ruko / toko / cafe / kos / kampus
  px(g, x + 1, y + 1, w - 2, 8, roof); px(g, x + 1, y + 9, w - 2, 1, PO);
  px(g, x + 1, y + 10, w - 2, H - 11, wall);
  for (let i = 0; i < (kind === 'kos' ? 4 : 2); i++) {
    const n = kind === 'kos' ? 4 : 2, ww = Math.floor((w - 8) / n) - 4, wx = x + 5 + i * (ww + 4);
    px(g, wx, y + 13, ww, 9, PO); px(g, wx + 1, y + 14, ww - 2, 7, '#9FDBF7'); px(g, wx + 1, y + 14, ww - 2, 2, '#FFFFFF');
  }
  const signBg = { cafe: '#3E4A61', warung: '#C0392B', kos: '#1F618D', campus: '#1E8449', ruko: '#B9770E', hotel: '#566573' }[kind] || '#B9770E';
  px(g, x + 3, y + 25, w - 6, 10, PO); px(g, x + 4, y + 26, w - 8, 8, signBg);
  wText(g, label || kind.toUpperCase(), x + w / 2, y + 30.5, '#FFF9EC', label && label.length > 10 ? 6 : 7);
  // kanopi bergaris
  const aw = { cafe: ['#2E7D32', '#F6F0E4'], warung: ['#E74C3C', '#FFFFFF'], ruko: ['#F39C12', '#FFFFFF'], kos: ['#2980B9', '#FFFFFF'], campus: ['#1E8449', '#FFFFFF'] }[kind] || ['#7F8C8D', '#FFF'];
  for (let i = 0; i < w - 2; i += 6) px(g, x + 1 + i, y + 36, 6, 5, (i / 6) % 2 ? aw[1] : aw[0]);
  px(g, x + 1, y + 41, w - 2, 1, PO);
  if (kind === 'campus') {
    px(g, x + 8, y + 44, 4, 20, '#7F8C8D'); px(g, x + w - 12, y + 44, 4, 20, '#7F8C8D');
    for (let i = x + 14; i < x + w - 14; i += 3) px(g, i, y + 48, 1, 16, '#5D6D7E');
  } else {
    px(g, x + 4, y + 44, w - 8, H - 44, PO); px(g, x + 5, y + 45, w - 10, H - 45, kind === 'cafe' ? '#FFE9A6' : '#5D6D7E');
    if (kind !== 'cafe') for (let yy = y + 47; yy < y + H; yy += 3) px(g, x + 5, yy, w - 10, 1, '#4A5560');
    else { px(g, x + 8, y + 50, 6, 8, '#8D5A3A'); px(g, x + w - 14, y + 50, 6, 8, '#8D5A3A'); }
  }
}

function drawSouth(g, kind, w, y0, h) {
  const W = w * TILE, Y = y0 * TILE, H = h * TILE;
  if (kind === 'sawah') {
    px(g, 0, Y, W, H, '#9CCB5E');
    for (let yy = Y + 3; yy < Y + H; yy += 5) px(g, 0, yy, W, 1, '#7FB24A');
    for (let i = 0; i < W; i += 7) px(g, i, Y + ((i * 13) % 20) + 4, 2, 3, '#5E9B37');
    px(g, 0, Y, W, 2, '#8D6E63');
    const sx = Math.floor(W * 0.62); px(g, sx, Y + 8, 2, 20, '#6D4C41'); px(g, sx - 6, Y + 12, 14, 2, '#6D4C41'); px(g, sx - 3, Y + 4, 8, 4, '#E8C26A');
  } else if (kind === 'pine') {
    px(g, 0, Y, W, H, '#5DA24E');
  } else if (kind === 'beach') {
    px(g, 0, Y, W, 14, '#E9D8A6'); for (let i = 0; i < W; i += 9) px(g, i, Y + 5 + (i % 7), 2, 1, '#D4BF86');
    px(g, 0, Y + 14, W, H - 14, '#3D9BD6'); px(g, 0, Y + 14, W, 3, '#FFFFFF');
    for (let i = 0; i < W; i += 14) px(g, i, Y + 22 + (i % 3) * 2, 6, 1, 'rgba(255,255,255,.5)');
  } else if (kind === 'stalls' || kind === 'houses') {
    px(g, 0, Y, W, H, '#7FB069');
    for (let x = 0; x < W; x += 8) { px(g, x + 2, Y + 2, 4, 10, PO); px(g, x + 3, Y + 3, 2, 9, kind === 'houses' ? '#F6F0E4' : '#C98B55'); }
    px(g, 0, Y + 6, W, 2, kind === 'houses' ? '#D5D8DC' : '#A86E43');
    for (let x = 6; x < W; x += 48) { px(g, x, Y + 16, 28, 14, PO); px(g, x + 1, Y + 17, 26, 12, kind === 'houses' ? '#E8D2B0' : '#F5B041'); px(g, x - 1, Y + 13, 30, 4, kind === 'houses' ? '#A8442E' : '#E74C3C'); }
  }
}

// ---------- kendaraan ----------
function vehSide(g, v, t) {
  const x = Math.round(v.x), y = Math.round(v.y), f = v.dir < 0;
  g.save(); if (f) { g.translate(2 * x, 0); g.scale(-1, 1); }
  const wheel = (cx, r) => { g.fillStyle = PO; g.beginPath(); g.arc(cx, y - r, r, 0, 7); g.fill(); g.fillStyle = '#9AA0A6'; g.beginPath(); g.arc(cx, y - r, r / 2.5, 0, 7); g.fill(); };
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y - 1, v.k === 'car' ? 16 : 11, 2.5, 0, 0, 7); g.fill();
  if (v.k === 'motor') {
    wheel(x - 7, 3); wheel(x + 7, 3);
    px(g, x - 7, y - 10, 15, 5, PO); px(g, x - 6, y - 9, 13, 3, v.col); px(g, x + 6, y - 13, 2, 5, PO);
    px(g, x - 4, y - 18, 7, 8, PO); px(g, x - 3, y - 17, 5, 6, v.shirt);
    px(g, x - 3, y - 24, 7, 7, PO); px(g, x - 2, y - 23, 5, 5, v.helm);
    if (v.ojol) { px(g, x - 9, y - 18, 5, 7, PO); px(g, x - 8, y - 17, 3, 5, '#2E7D32'); }
  } else if (v.k === 'car') {
    wheel(x - 9, 4); wheel(x + 9, 4);
    px(g, x - 16, y - 14, 32, 10, PO); px(g, x - 15, y - 13, 30, 8, v.col);
    px(g, x - 9, y - 21, 18, 8, PO); px(g, x - 8, y - 20, 16, 7, v.col); px(g, x - 7, y - 19, 6, 5, '#BDE5FF'); px(g, x + 1, y - 19, 6, 5, '#BDE5FF');
    px(g, x + 13, y - 11, 2, 2, '#FFE9A6');
  } else if (v.k === 'becak') {
    wheel(x + 9, 4); wheel(x - 9, 4);
    px(g, x - 9, y - 9, 18, 2, '#7F8C8D');
    px(g, x + 1, y - 18, 14, 11, PO); px(g, x + 2, y - 17, 12, 9, '#C0392B'); px(g, x + 3, y - 14, 10, 3, '#F5B041');
    px(g, x + 1, y - 23, 14, 6, PO); px(g, x + 2, y - 22, 12, 4, '#1F3A5F');
    if (v.pass) { px(g, x + 5, y - 22, 6, 6, PO); px(g, x + 6, y - 21, 4, 4, v.pass); }
    px(g, x - 11, y - 18, 6, 9, PO); px(g, x - 10, y - 17, 4, 7, v.shirt);
    px(g, x - 11, y - 24, 6, 6, PO); px(g, x - 10, y - 23, 4, 4, '#D9A07A'); px(g, x - 14, y - 26, 12, 2, '#E8C26A'); px(g, x - 10, y - 28, 4, 2, '#E8C26A');
  } else if (v.k === 'andong') {
    const st = Math.floor(t / 160) % 2;
    px(g, x + 6, y - 16, 16, 8, PO); px(g, x + 7, y - 15, 14, 6, '#8D5A3A');
    px(g, x + 19, y - 23, 6, 9, PO); px(g, x + 20, y - 22, 4, 7, '#8D5A3A'); px(g, x + 18, y - 22, 2, 5, '#3B2A20');
    px(g, x + 8 + st, y - 8, 2, 7, '#5D4037'); px(g, x + 18 - st, y - 8, 2, 7, '#5D4037');
    px(g, x - 16, y - 18, 20, 11, PO); px(g, x - 15, y - 17, 18, 9, '#1F3A5F'); px(g, x - 17, y - 22, 22, 4, '#7B241C');
    g.fillStyle = PO; g.beginPath(); g.arc(x - 6, y - 6, 6, 0, 7); g.fill(); g.fillStyle = '#C98B55'; g.beginPath(); g.arc(x - 6, y - 6, 4.5, 0, 7); g.fill(); g.fillStyle = PO; g.beginPath(); g.arc(x - 6, y - 6, 1.5, 0, 7); g.fill();
    px(g, x - 2, y - 26, 5, 6, '#D9A07A'); px(g, x - 4, y - 28, 9, 2, '#3B2A20');
  } else if (v.k === 'bus') {
    wheel(x - 16, 4); wheel(x + 14, 4);
    px(g, x - 24, y - 26, 48, 22, PO); px(g, x - 23, y - 25, 46, 20, '#1E8449'); px(g, x - 23, y - 12, 46, 3, '#F4D03F');
    for (let i = -20; i < 20; i += 9) px(g, x + i, y - 23, 7, 8, '#BDE5FF');

  }
  g.restore();
}
// kendaraan dilihat dari atas (jalur utara–selatan Malioboro)
function vehTop(g, v, t) {
  const x = Math.round(v.x), y = Math.round(v.y), up = v.dir < 0;
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x + 2, y - 2, 8, 4, 0, 0, 7); g.fill();
  if (v.k === 'motor') {
    px(g, x - 2, y - 16, 5, 16, PO); px(g, x - 1, y - 15, 3, 14, v.col);
    px(g, x - 4, y - (up ? 9 : 11), 9, 7, PO); px(g, x - 3, y - (up ? 8 : 10), 7, 5, v.shirt);
    px(g, x - 3, y - (up ? 13 : 9), 7, 6, PO); px(g, x - 2, y - (up ? 12 : 8), 5, 4, v.helm);
  } else if (v.k === 'car') {
    px(g, x - 9, y - 20, 2, 5, PO); px(g, x + 7, y - 20, 2, 5, PO); px(g, x - 9, y - 7, 2, 5, PO); px(g, x + 7, y - 7, 2, 5, PO);
    px(g, x - 8, y - 24, 16, 24, PO); px(g, x - 7, y - 23, 14, 22, v.col);
    px(g, x - 6, y - (up ? 21 : 7), 12, 5, '#BDE5FF'); px(g, x - 6, y - (up ? 9 : 19), 12, 3, '#9FC7E0');
  } else if (v.k === 'becak') {
    px(g, x - 9, y - (up ? 20 : 8), 2, 5, PO); px(g, x + 7, y - (up ? 20 : 8), 2, 5, PO); px(g, x - 1, y - (up ? 6 : 22), 2, 5, PO);
    px(g, x - 8, y - (up ? 22 : 12), 16, 12, PO); px(g, x - 7, y - (up ? 21 : 11), 14, 10, '#1F3A5F');
    px(g, x - 6, y - (up ? 19 : 9), 12, 6, '#C0392B');
    px(g, x - 3, y - (up ? 10 : 24), 7, 8, PO); px(g, x - 2, y - (up ? 9 : 23), 5, 6, v.shirt); px(g, x - 4, y - (up ? 11 : 25), 9, 3, '#E8C26A');
  } else if (v.k === 'andong') {
    const hy = up ? -30 : 0;
    px(g, x - 3, y + hy - 2, 7, 14, PO); px(g, x - 2, y + hy - 1, 5, 12, '#8D5A3A');
    px(g, x - 9, y - (up ? 16 : 30), 18, 16, PO); px(g, x - 8, y - (up ? 15 : 29), 16, 14, '#7B241C'); px(g, x - 6, y - (up ? 13 : 27), 12, 10, '#1F3A5F');
  } else if (v.k === 'bus') {
    px(g, x - 10, y - 44, 20, 44, PO); px(g, x - 9, y - 43, 18, 42, '#1E8449'); px(g, x - 9, y - 26, 18, 3, '#F4D03F');
    px(g, x - 7, y - (up ? 41 : 9), 14, 6, '#BDE5FF');
  }
}

function makeMovers(spec, seed) {
  const r = mulberry32(hashStr(seed)), list = [];
  const cols = ['#E74C3C', '#F4D03F', '#FFFFFF', '#3498DB', '#2C3E50', '#95A5A6', '#E67E22', '#8E44AD'];
  for (const lane of spec.lanes) for (let i = 0; i < lane.n; i++) {
    const k = lane.kinds[Math.floor(r() * lane.kinds.length)];
    const v = { k, dir: lane.dir, sp: (k === 'becak' ? 14 : k === 'andong' ? 18 : k === 'bus' ? 26 : k === 'car' ? 32 : 38) * (0.8 + r() * 0.4),
      col: cols[Math.floor(r() * cols.length)], shirt: SHIRT[Math.floor(r() * SHIRT.length)], helm: ['#2C3E50', '#E74C3C', '#27AE60', '#F1C40F'][Math.floor(r() * 4)],
      ojol: k === 'motor' && r() < 0.45, pass: k === 'becak' && r() < 0.6 ? SHIRT[Math.floor(r() * SHIRT.length)] : null };
    if (lane.axis === 'x') { v.x = lane.from + r() * (lane.to - lane.from); v.y = lane.at; v.draw = (g, t) => vehSide(g, v, t); }
    else { v.y = lane.from + r() * (lane.to - lane.from); v.x = lane.at; v.draw = (g, t) => vehTop(g, v, t); }
    v.lane = lane; list.push(v);
  }
  return list;
}
function tickMovers(list, dt) {
  for (const v of list) {
    const L = v.lane;
    if (L.axis === 'x') { v.x += v.dir * v.sp * dt; if (v.dir > 0 && v.x > L.to) v.x = L.from; if (v.dir < 0 && v.x < L.from) v.x = L.to; }
    else { v.y += v.dir * v.sp * dt; if (v.dir > 0 && v.y > L.to) v.y = L.from; if (v.dir < 0 && v.y < L.from) v.y = L.to; }
  }
}

// ---------- peta: Tugu & Malioboro ----------
function makeTugu(entry) {
  const w = 20, h = 44, solid = new Uint8Array(w * h);
  const S_ = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) solid[y * w + x] = 1; };
  for (let x = 0; x < w; x++) { S_(x, 0); S_(x, 1); S_(x, 42); S_(x, 43); }
  for (let y = 10; y < 42; y++) for (const x of [0, 1, 2, 17, 18, 19]) S_(x, y);
  S_(9, 5); S_(10, 5); S_(9, 6); S_(10, 6);                     // Tugu
  const furn = [], objs = [];
  furn.push({ y: 7 * TILE - 1, draw: g => drawTuguMonument(g, 10 * TILE, 7 * TILE - 2) });
  // bangku & lampu khas Malioboro
  for (let y = 15; y < 38; y += 6) {
    S_(5, y); S_(14, y); furn.push({ y: y * TILE + 14, draw: g => wBench(g, 5 * TILE + 8, y * TILE + 14) }, { y: y * TILE + 14, draw: g => wBench(g, 14 * TILE + 8, y * TILE + 14) });
    S_(5, y + 3); S_(14, y + 3);
    furn.push({ y: (y + 3) * TILE + 14, draw: (g, t) => wJogjaLamp(g, 5 * TILE + 8, (y + 3) * TILE + 14, t) }, { y: (y + 3) * TILE + 14, draw: (g, t) => wJogjaLamp(g, 14 * TILE + 8, (y + 3) * TILE + 14, t) });
  }
  S_(15, 13); furn.push({ y: 13 * TILE + 14, draw: g => wSignPost(g, 15 * TILE + 8, 13 * TILE + 14, 'Jl. Malioboro') });
  S_(4, 9); furn.push({ y: 9 * TILE + 14, draw: g => wSignPost(g, 4 * TILE + 8, 9 * TILE + 14, 'Stasiun Tugu', '#1F618D') });
  // angkringan & becak parkir
  S_(15, 30); S_(16, 30); furn.push({ y: 30 * TILE + 14, draw: (g, t) => drawAngkringan(g, 15 * TILE, 30 * TILE + 14, t) });
  S_(3, 21); furn.push({ y: 21 * TILE + 13, draw: g => vehSide(g, { k: 'becak', x: 3 * TILE + 12, y: 21 * TILE + 13, dir: 1, shirt: '#7F8C8D' }, 0) });
  // halte Trans Jogja
  S_(3, 26); S_(4, 26); furn.push({ y: 26 * TILE + 15, draw: g => drawHalte(g, 3 * TILE, 26 * TILE + 15) });
  objs.push({ x: 4 * TILE + 8, y: 27 * TILE + 10, r: 20, icon: '🚏', label: 'Halte Trans Jogja', talk: () => Walk.travelMenu() });
  objs.push({ x: 10 * TILE, y: 41 * TILE + 8, r: 22, icon: '🏯', label: 'Arah Kraton', talk: () => Walk.talkKraton() });
  objs.push({ x: 10 * TILE, y: 7 * TILE + 10, r: 22, icon: '🗼', label: 'Tugu Pal Putih', talk: () => Walk.talkTugu() });
  const movers = makeMovers({ lanes: [
    { axis: 'x', at: 5 * TILE + 4, dir: -1, from: -40, to: w * TILE + 40, n: 3, kinds: ['motor', 'motor', 'car', 'bus'] },
    { axis: 'x', at: 7 * TILE + 12, dir: 1, from: -40, to: w * TILE + 40, n: 3, kinds: ['motor', 'car', 'motor', 'becak'] },
    { axis: 'y', at: 8 * TILE, dir: 1, from: 8 * TILE, to: 44 * TILE, n: 5, kinds: ['becak', 'andong', 'motor', 'becak', 'car'] },
    { axis: 'y', at: 12 * TILE, dir: -1, from: 8 * TILE, to: 44 * TILE, n: 4, kinds: ['motor', 'andong', 'becak', 'motor', 'bus'] },
  ] }, 'tugu' + S.day);
  return {
    id: 'tugu', city: 'jogja', did: 'malioboro', key: 'tugu', name: 'Tugu & Malioboro', icon: '🗼 ', w, h, solid, furn, objs, movers, fill: '#4A4E55',
    entries: { start: { x: 10 * TILE, y: 9 * TILE + 8, face: 'd' }, halte: { x: 5 * TILE + 8, y: 28 * TILE + 4, face: 'd' } },
    tick: dt => tickMovers(movers, dt),
    bg: g => drawTuguBg(g, w, h),
    zones: [[0, 2, 19, 3], [0, 8, 19, 9], [3, 10, 5, 41], [14, 10, 16, 41], [3, 38, 16, 41]],
    fixed: [
      { kind: 'pedagang', x: 16 * TILE + 8, y: 31 * TILE + 10, face: 'u', title: 'Pak angkringan', icon: '🍢' },
      { kind: 'becak', x: 3 * TILE + 6, y: 22 * TILE + 10, face: 'r', title: 'Tukang becak', icon: '🛺' },
      { kind: 'warga', x: 7 * TILE + 8, y: 9 * TILE + 12, face: 'u', title: 'Fotografer Tugu', icon: '📷', photo: true },
      { kind: 'ojol', x: 13 * TILE + 8, y: 9 * TILE + 12, face: 'l', title: 'Driver ojol', icon: '🛵' },
    ],
    count: 14,
  };
}
function drawTuguMonument(g, x, y) {
  px(g, x - 15, y - 6, 30, 8, PO); px(g, x - 14, y - 5, 28, 6, '#BDC3C7');
  px(g, x - 9, y - 14, 18, 9, PO); px(g, x - 8, y - 13, 16, 8, '#ECF0F1'); px(g, x - 8, y - 11, 16, 1, '#D4AC0D');
  px(g, x - 6, y - 38, 12, 25, PO); px(g, x - 5, y - 37, 10, 24, '#FDFEFE'); px(g, x - 5, y - 30, 10, 2, '#D4AC0D'); px(g, x - 5, y - 22, 10, 1, '#D4AC0D');
  px(g, x - 3, y - 37, 2, 24, '#E5E8E8');
  px(g, x - 4, y - 46, 8, 9, PO); px(g, x - 3, y - 45, 6, 8, '#F1C40F');
  px(g, x - 2, y - 53, 4, 8, PO); px(g, x - 1, y - 52, 2, 7, '#F1C40F'); px(g, x - 1, y - 55, 2, 3, PO);
}
function drawAngkringan(g, x, y, t) {
  px(g, x, y - 18, 30, 13, PO); px(g, x + 1, y - 17, 28, 11, '#8D5A3A'); px(g, x + 1, y - 17, 28, 2, '#A86E43');
  px(g, x - 2, y - 30, 34, 4, PO); px(g, x - 1, y - 29, 32, 2, '#2980B9'); px(g, x + 1, y - 26, 1, 9, PO); px(g, x + 28, y - 26, 1, 9, PO);
  for (let i = 0; i < 4; i++) px(g, x + 4 + i * 6, y - 21, 4, 4, ['#FFF3B0', '#F5B041', '#FFFFFF', '#E67E22'][i]);
  g.fillStyle = PO; g.beginPath(); g.arc(x + 6, y - 4, 3.5, 0, 7); g.arc(x + 24, y - 4, 3.5, 0, 7); g.fill();
  const s = Math.floor(t / 400) % 3; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x + 25, y - 32 - s * 3, 2 + s, 0, 7); g.fill();
  px(g, x + 22, y - 25, 6, 5, '#7F8C8D');
}
function drawHalte(g, x, y) {
  px(g, x - 2, y - 30, 36, 5, PO); px(g, x - 1, y - 29, 34, 3, '#1E8449');
  px(g, x, y - 25, 2, 25, '#5D6D7E'); px(g, x + 30, y - 25, 2, 25, '#5D6D7E');
  px(g, x + 3, y - 24, 26, 12, 'rgba(189,229,255,.7)'); px(g, x + 3, y - 10, 26, 4, '#7F8C8D');
  px(g, x + 6, y - 38, 20, 9, PO); px(g, x + 7, y - 37, 18, 7, '#F4D03F'); wText(g, 'BUS', x + 16, y - 33.5, '#1E8449', 7);
}
function drawTuguBg(g, w, h) {
  const W = w * TILE;
  // jalan
  asphalt(g, 0, 2 * TILE, W, 8 * TILE); asphalt(g, 6 * TILE, 10 * TILE, 8 * TILE, 32 * TILE);
  // trotoar
  pave(g, 0, 2 * TILE, W, 2 * TILE - 4); pave(g, 0, 8 * TILE + 4, 6 * TILE, 2 * TILE - 4); pave(g, 14 * TILE, 8 * TILE + 4, 6 * TILE, 2 * TILE - 4);
  pave(g, 3 * TILE, 10 * TILE, 3 * TILE, 28 * TILE); pave(g, 14 * TILE, 10 * TILE, 3 * TILE, 28 * TILE);
  pave(g, 3 * TILE, 38 * TILE, 14 * TILE, 4 * TILE);
  px(g, 0, 4 * TILE - 4, W, 3, '#9AA0A6'); px(g, 0, 8 * TILE + 3, 6 * TILE, 2, '#9AA0A6'); px(g, 14 * TILE, 8 * TILE + 3, 6 * TILE, 2, '#9AA0A6');
  px(g, 6 * TILE - 3, 10 * TILE, 3, 28 * TILE, '#9AA0A6'); px(g, 14 * TILE, 10 * TILE, 3, 28 * TILE, '#9AA0A6');
  // marka
  for (let x = 4; x < W; x += 20) { if (x > 8 * TILE && x < 12 * TILE) continue; px(g, x, 6 * TILE - 1, 10, 2, '#EDE6C8'); }
  for (let y = 10 * TILE + 6; y < 38 * TILE; y += 22) px(g, 10 * TILE - 1, y, 2, 12, '#EDE6C8');
  for (let i = 0; i < 6; i++) { px(g, 6 * TILE + 4 + i * 20, 8 * TILE + 6, 12, 22, '#F2F3F4'); }
  // bundaran Tugu
  g.fillStyle = PO; g.beginPath(); g.ellipse(10 * TILE, 6 * TILE, 30, 22, 0, 0, 7); g.fill();
  g.fillStyle = '#7FB069'; g.beginPath(); g.ellipse(10 * TILE, 6 * TILE, 28, 20, 0, 0, 7); g.fill();
  for (let i = 0; i < 10; i++) wFlower(g, 10 * TILE - 22 + (i * 47) % 44, 6 * TILE - 10 + (i * 29) % 20, ['#FF8A80', '#FFC23D', '#FFFFFF', '#F06292'][i % 4]);
  // rel kereta (perlintasan dekat Stasiun Tugu)
  for (const ry of [11 * TILE + 4, 12 * TILE + 4]) { px(g, 3 * TILE, ry, 14 * TILE, 2, '#7F8C8D'); px(g, 3 * TILE, ry + 6, 14 * TILE, 2, '#7F8C8D'); for (let x = 3 * TILE; x < 17 * TILE; x += 5) px(g, x, ry - 1, 2, 10, '#6D4C41'); }
  // deretan atap toko (kiri & kanan) dengan kanopi
  const shopsL = ['BATIK', 'BAKPIA', 'KAOS', 'GUDEG', 'BATIK', 'BUKU', 'BAKPIA', 'SANDAL', 'BATIK', 'PERAK'], shopsR = ['KAOS', 'BATIK', 'BAKPIA', 'GUDEG', 'BATIK', 'BLANGKON', 'BATIK', 'TAS', 'KOPI', 'BATIK'];
  for (const [x0, list, inner] of [[0, shopsL, 3 * TILE], [17 * TILE, shopsR, 17 * TILE]]) {
    for (let i = 0, y = 10 * TILE; y < 38 * TILE; i++, y += 3 * TILE) {
      const roof = ['#B5532E', '#A8442E', '#C0703F', '#7B7D7D'][i % 4];
      px(g, x0, y, 3 * TILE, 3 * TILE, PO); px(g, x0 + 1, y + 1, 3 * TILE - 2, 3 * TILE - 2, roof);
      for (let yy = y + 4; yy < y + 3 * TILE - 2; yy += 4) px(g, x0 + 1, yy, 3 * TILE - 2, 1, 'rgba(0,0,0,.15)');
      const ax = inner === 3 * TILE ? 3 * TILE - 6 : 17 * TILE;
      for (let yy = y + 2; yy < y + 3 * TILE - 2; yy += 6) px(g, ax, yy, 6, 6, (yy / 6) % 2 ? '#FFFFFF' : ['#E74C3C', '#2E7D32', '#F39C12', '#2980B9'][i % 4]);
      if (inner !== 3 * TILE && i === 6) continue;                      // tempat angkringan
      const lab = list[i % list.length]; g.font = 'bold 7px "Pixelify Sans", monospace';
      const bw = Math.ceil(g.measureText(lab).width) + 6, sx = inner === 3 * TILE ? 3 * TILE + 1 : 17 * TILE - bw - 1;
      px(g, sx, y + 13, bw, 11, PO); px(g, sx + 1, y + 14, bw - 2, 9, '#FFF3B0'); wText(g, lab, sx + bw / 2, y + 18.5, '#7B241C', 7);
    }
  }
  // Stasiun Tugu (kiri atas) & gedung di sisi utara
  px(g, 0, 0, W, 2 * TILE, '#3E6B4A'); for (let x = 4; x < W; x += 22) { g.fillStyle = PO; g.beginPath(); g.arc(x, 18, 11, 0, 7); g.fill(); g.fillStyle = '#4E8A48'; g.beginPath(); g.arc(x, 17, 10, 0, 7); g.fill(); }
  // Titik Nol: Gedung Agung (kiri) & Benteng Vredeburg (kanan)
  px(g, 0, 38 * TILE, 3 * TILE, 4 * TILE, PO); px(g, 1, 38 * TILE + 1, 3 * TILE - 2, 4 * TILE - 2, '#F6F0E4'); for (let y = 38 * TILE + 6; y < 42 * TILE; y += 8) px(g, 3 * TILE - 8, y, 4, 6, '#D5D8DC');
  px(g, 17 * TILE, 38 * TILE, 3 * TILE, 4 * TILE, PO); px(g, 17 * TILE + 1, 38 * TILE + 1, 3 * TILE - 2, 4 * TILE - 2, '#ECE5D3'); for (let y = 38 * TILE; y < 42 * TILE; y += 6) px(g, 17 * TILE + 1, y, 4, 3, '#C9BFAC');

  pave(g, 0, 42 * TILE, W, 2 * TILE); px(g, 3 * TILE, 42 * TILE, 14 * TILE, 2 * TILE, '#E5D9B6');
  // gapura Kraton di kejauhan
  px(g, 6 * TILE, 42 * TILE + 2, 8 * TILE, 3, PO); px(g, 7 * TILE, 42 * TILE + 5, 6 * TILE, 26, PO); px(g, 7 * TILE + 1, 42 * TILE + 6, 6 * TILE - 2, 24, '#F5EEDC');
  px(g, 6 * TILE - 2, 42 * TILE - 4, 8 * TILE + 4, 8, '#7B241C'); px(g, 9 * TILE + 4, 42 * TILE + 14, 2 * TILE - 8, 16, '#8D5A3A');
  wText(g, 'TITIK NOL KM', 10 * TILE, 40 * TILE + 8, '#7B241C', 6);
}

// ---------- peta: jalan utama distrik ----------
function makeStreet(did, entry) {
  const cityId = cityOfDistrict(did), d = districtOf(cityId, did), th = themeFor(did);
  const w = 34, h = 14, solid = new Uint8Array(w * h);
  const S_ = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) solid[y * w + x] = 1; };
  for (let x = 0; x < w; x++) { for (let y = 0; y < 4; y++) S_(x, y); S_(x, 12); S_(x, 13); }
  for (let y = 0; y < h; y++) { S_(0, y); S_(w - 1, y); }
  const furn = [], objs = [], entries = {};
  // slot bangunan: villa milik pemain di distrik ini mengisi slot dulu
  const mine = S.props.filter(p => p.city === cityId && p.district === did);
  const slots = th.shops.slice();
  const order = [1, 6, 3, 4, 0, 7, 2, 5];
  mine.slice(0, 8).forEach((p, i) => { slots[order[i]] = 'mine:' + p.id; });
  const rv = (typeof MP !== 'undefined' && MP.on) ? MP.rivalsIn(cityId, did) : [];
  rv.slice(0, 2).forEach((r, i) => { const k = order[7 - i]; if (!String(slots[k]).startsWith('mine:')) slots[k] = 'rival:' + (MP.players.get(r.owner) || { name: 'Pesaing' }).name; });
  const builds = [];
  slots.forEach((sp, i) => {
    const x0 = 1 + i * 4;
    if (String(sp).startsWith('mine:')) {
      const p = P(sp.slice(5));
      if (isAttr(p)) {
        const T = PROP_TYPES[p.type];
        builds.push([p.type === 'cafe' ? 'cafe' : 'ruko', p.name, x0]);
        objs.push({ x: (x0 + 2) * TILE, y: 4 * TILE + 6, r: 18, icon: T.icon, label: p.name, talk: () => {
          const W_ = p.wahana || {}, [fl] = fitLabel(fitOf(p)), op = staffCount(p, 'operator');
          const txt = p.coreDaysLeft > 0 ? `${p.name} masih dibangun, ${p.coreDaysLeft} hari lagi.`
            : `${T.name} “${p.name}”: hari ini ${W_.visitors || 0} pengunjung dari potensi ±${W_.potential || 0}. Kecocokan lokasi: ${fl}. ${T.attraction.crew}: ${op}.${!op ? ' Belum ada kru — usaha ini tidak beroperasi!' : ''}${(W_.potential || 0) > (W_.visitors || 0) * 1.2 && op ? ' Antrean panjang — tambah kru!' : ''}${fitOf(p) < 0.6 ? ' Sepi... tempat ini kurang cocok untuk usaha ini.' : ''}`;
          Walk.say([{ who: { name: 'Papan info', emoji: T.icon }, text: txt }]);
        } });
        return;
      }
      builds.push(['villa', p.name, x0]);
      objs.push({ x: (x0 + 2) * TILE, y: 4 * TILE + 6, r: 18, icon: '🏡', label: p.name, talk: () => { Walk.pid = p.id; Walk.go('lobby', 'fromStreet'); } });
      entries['villa:' + p.id] = { x: (x0 + 2) * TILE, y: 5 * TILE + 8, face: 'd' };
    } else if (String(sp).startsWith('rival:')) builds.push(['hotel', 'VILLA ' + sp.slice(6).split(' ')[0].toUpperCase(), x0]);
    else { const [kind, label] = String(sp).split(':'); builds.push([kind, label || '', x0]); }
  });
  // dekorasi sisi selatan
  if (th.south === 'pine') for (let x = 2; x < w - 1; x += 3) furn.push({ y: 13 * TILE + 8, draw: g => wPine(g, x * TILE + 8, 13 * TILE + 8) });
  for (let x = 3; x < w - 2; x += 8) { S_(x, 11); furn.push({ y: 11 * TILE + 14, lamp: [x * TILE + 8, 11 * TILE - 10], draw: (g, t) => wLamp(g, x * TILE + 8, 11 * TILE + 14, t) }); }
  S_(26, 11); furn.push({ y: 11 * TILE + 14, draw: g => wSignPost(g, 26 * TILE + 8, 11 * TILE + 14, d.name) });
  // halte
  S_(5, 10); S_(6, 10); furn.push({ y: 10 * TILE + 15, draw: g => drawHalte(g, 5 * TILE, 10 * TILE + 15) });
  objs.push({ x: 6 * TILE + 8, y: 11 * TILE + 10, r: 20, icon: '🚏', label: 'Halte', talk: () => Walk.travelMenu() });
  const kinds = cityId === 'jogja' ? (did === 'parangtritis' ? ['motor', 'andong', 'car', 'motor'] : ['motor', 'motor', 'car', 'becak']) : ['motor', 'motor', 'car', 'car'];
  const movers = makeMovers({ lanes: [
    { axis: 'x', at: 7 * TILE + 10, dir: -1, from: -40, to: w * TILE + 40, n: 3, kinds },
    { axis: 'x', at: 9 * TILE + 12, dir: 1, from: -40, to: w * TILE + 40, n: 3, kinds },
  ] }, did + S.day);
  const fixed = [];
  const shopIdx = builds.findIndex(b => b[0] === 'warung');
  if (shopIdx >= 0) fixed.push({ kind: 'pedagang', x: (builds[shopIdx][2] + 1) * TILE + 8, y: 4 * TILE + 12, face: 'd', title: 'Pemilik warung', icon: '🍲' });
  fixed.push({ kind: 'ojol', x: 22 * TILE + 8, y: 11 * TILE + 8, face: 'u', title: 'Driver ojol', icon: '🛵' });
  return {
    id: 'street:' + did, city: cityId, did, key: did + ':' + mine.length + ':' + rv.length, name: 'Jalan ' + d.name, icon: '📍 ', w, h, solid, furn, objs, movers, fill: th.fill,
    entries: { start: { x: 6 * TILE + 8, y: 11 * TILE + 4, face: 'u' }, halte: { x: 7 * TILE + 8, y: 11 * TILE + 4, face: 'u' }, ...entries },
    tick: dt => tickMovers(movers, dt),
    bg: g => drawStreetBg(g, w, h, builds, th, did),
    zones: [[1, 4, 32, 5], [1, 10, 32, 11]], fixed,
    count: Math.round(7 + d.baseOcc * 6),
  };
}
function drawStreetBg(g, w, h, builds, th, did) {
  const W = w * TILE;
  px(g, 0, 0, W, 4 * TILE, th.fill);
  for (const [kind, label, x0] of builds) facade(g, x0 * TILE, 0, 4 * TILE, kind, label, did + x0);
  pave(g, 0, 4 * TILE, W, 2 * TILE); pave(g, 0, 10 * TILE, W, 2 * TILE);
  asphalt(g, 0, 6 * TILE, W, 4 * TILE);
  px(g, 0, 6 * TILE - 3, W, 3, '#9AA0A6'); px(g, 0, 10 * TILE, W, 3, '#9AA0A6');
  for (let x = 4; x < W; x += 22) px(g, x, 8 * TILE - 1, 12, 2, '#EDE6C8');
  for (let i = 0; i < 5; i++) px(g, 16 * TILE + 2, 6 * TILE + 4 + i * 12, 2 * TILE - 4, 6, '#F2F3F4');
  drawSouth(g, th.south, w, 12, 2);
  px(g, 0, 0, TILE, h * TILE, th.fill); px(g, (w - 1) * TILE, 0, TILE, h * TILE, th.fill);
}

function makeCityMap(mapId, entry) {
  if (mapId === 'tugu') return makeTugu(entry);
  return makeStreet(mapId.slice(7), entry);
}

// ---------- persona pejalan kaki ----------
const LIKES = {
  keluarga: ['kolam renang', 'kamar luas buat rombongan', 'parkir mobil', 'sarapan', 'dekat tempat wisata anak'],
  pasangan: ['kolam renang pribadi', 'suasana tenang & romantis', 'view Merapi atau sawah', 'kamar estetik buat foto', 'sarapan di kamar'],
  backpacker: ['harga murah', 'dekat Malioboro', 'WiFi kencang', 'banyak teman traveler', 'dapur bersama'],
  bisnis: ['WiFi kencang', 'meja kerja', 'dekat pusat kota', 'check-in cepat', 'laundry'],
};
const PLACES = ['hotel', 'homestay', 'guesthouse', 'villa', 'rumah saudara', 'apartemen'];
function marketInfo(cityId, d) {
  const season = seasonInfo(cityId, S.day);
  let ev = 1, evName = null;
  for (const e of S.events) if (S.day >= e.from && S.day <= e.to && ((e.scope === 'city' && e.key === cityId) || (e.scope === 'district' && e.key === cityId + ':' + d.id))) { ev *= e.mult; if (e.label) evName = e.label; }
  const mineRooms = S.props.filter(p => p.city === cityId && p.district === d.id && !isAttr(p)).reduce((a, p) => a + sellableRooms(p).length, 0);
  const rivals = (typeof MP !== 'undefined' && MP.on) ? MP.rivalsIn(cityId, d.id) : [];
  const rivalRooms = rivals.reduce((a, r) => a + r.rooms, 0);
  const third = genCityMap(cityId).plots.filter(p => p.district === d.id && (S.plots[p.id] || {}).status === 'thirdparty').length * 10;
  const supply = mineRooms + rivalRooms + third;
  const demand = d.baseOcc * season.s * ev * (isWeekendNight(S.day) ? (d.weekend || 1.2) : 1);
  const score = demand * refADR(d) / 1e5 / (1 + supply / 40);
  return { season, ev, evName, supply, mineRooms, rivalRooms, rivals: rivals.length, demand, score };
}
function segPick(r, wts) { let s = 0; for (const k in wts) s += wts[k]; let x = r() * s; for (const k in wts) { x -= wts[k]; if (x <= 0) return k; } return Object.keys(wts)[0]; }
function makePersona(seed, map, fixedKind) {
  const r = mulberry32(hashStr(seed));
  const cityId = map.city, th = map.theme || themeFor(map.did), C = CITIES[cityId];
  const kind = fixedKind || segPick(r, th.mix);
  const foreign = kind === 'asing';
  let origin, name, fem, look;
  if (foreign) {
    origin = Object.keys(NAMES.fr)[Math.floor(r() * Object.keys(NAMES.fr).length)];
    const list = NAMES.fr[origin]; name = list[Math.floor(r() * list.length)];
    look = lookFor(seed, { foreign: true }); fem = look.style !== 0;
  } else {
    look = lookFor(seed, { foreign: false }); fem = look.style !== 0;
    name = (fem ? NAMES.idF : NAMES.idM)[Math.floor(r() * 20)] + ' ' + NAMES.idL[Math.floor(r() * NAMES.idL.length)];
    origin = kind === 'turis' ? NAMES.origins[Math.floor(r() * NAMES.origins.length)] : kind === 'mahasiswa' ? ['Jakarta', 'Medan', 'Makassar', 'Pontianak', 'Lampung', 'Kupang', 'Ambon', 'Jambi'][Math.floor(r() * 8)] : C.short;
  }
  if (kind === 'pedagang' || kind === 'becak' || kind === 'ojol') { look = { ...look, style: kind === 'pedagang' && fem ? look.style : 0 }; fem = look.style !== 0; if (kind !== 'pedagang') name = NAMES.idM[Math.floor(r() * 20)]; }
  if (kind === 'ojol') look = { ...look, shirt: '#2E7D32', cap: '#1B5E20' };
  if (kind === 'becak') look = { ...look, shirt: '#7F8C8D', cap: '#E8C26A' };
  const seg = kind === 'mahasiswa' ? 'backpacker' : kind === 'turis' || kind === 'asing' ? segPick(r, th.seg) : null;
  const pi = S.priceIndex || 1;
  const band = { keluarga: [450, 1300], pasangan: [350, 950], backpacker: [120, 380], bisnis: [400, 850] }[seg || 'pasangan'];
  const avgADR = c => CITIES[c].districts.reduce((a, d) => a + d.refADR, 0) / CITIES[c].districts.length;
  const cf = clamp(avgADR(cityId) / avgADR('jogja'), 0.8, 3);
  const budget = Math.round((band[0] + r() * (band[1] - band[0])) * (foreign ? 1.15 : 1) * pi * cf / 25) * 25000;
  // daerah incaran: preferensi segmen × daya tarik pasar
  const pref = {
    keluarga: { kaliurang: 3, parangtritis: 2, mlati: 1.3, kulonprogo: 1.3, malioboro: 1.2 },
    pasangan: { kaliurang: 2, kulonprogo: 1.8, parangtritis: 1.6, mlati: 1.5, prawirotaman: 1.2 },
    backpacker: { prawirotaman: 3, malioboro: 2.5, seturan: 1.5 },
    bisnis: { malioboro: 2.5, seturan: 2.5, mlati: 1.3 },
  }[seg || 'pasangan'];
  const wts = {};
  for (const d of C.districts) { const mi = marketInfo(cityId, d); wts[d.id] = (pref[d.id] || 0.6) * (foreign ? 0.5 + d.foreign * 3 : 1) * (0.6 + mi.demand) * (0.7 + r() * 0.6); }
  const want = segPick(r, wts);
  const chs = Object.keys(CHANNELS).map(k => [k, CHANNELS[k].w * (foreign ? CHANNELS[k].frg : CHANNELS[k].dom)]);
  const ch = (() => { let s = chs.reduce((a, c) => a + c[1], 0), x = r() * s; for (const [k, v] of chs) { x -= v; if (x <= 0) return k; } return 'traveloka'; })();
  const likes = LIKES[seg || 'pasangan'], like = likes[Math.floor(r() * likes.length)];
  const ownCity = S.props.filter(p => p.city === cityId && !isAttr(p) && isOperating(p));
  const ownRooms = ownCity.reduce((a, p) => a + sellableRooms(p).length, 0);
  const aware = r() < clamp(0.06 + S.brand / 170 + ownRooms / 150 + (kind === 'warga' || kind === 'ojol' || kind === 'becak' ? 0.15 : 0), 0.04, 0.92);
  const stayLoonars = (kind === 'turis' || kind === 'asing') && ownCity.length && r() < clamp(ownRooms / 260 * (S.brand / 50), 0, 0.35) ? ownCity[Math.floor(r() * ownCity.length)].id : null;
  const nights = seg === 'bisnis' ? 1 + Math.floor(r() * 2) : seg === 'backpacker' ? 2 + Math.floor(r() * 4) : 2 + Math.floor(r() * 3);
  const place = PLACES[Math.floor(r() * PLACES.length)];
  const short = name.split(' ')[0];
  const title = { turis: 'Wisatawan', asing: 'Turis ' + origin, mahasiswa: 'Mahasiswa', warga: 'Warga ' + C.short, pedagang: 'Pedagang', becak: 'Tukang becak', ojol: 'Driver ojol' }[kind];
  const icon = { turis: '🧳', asing: '🌏', mahasiswa: '🎒', warga: null, pedagang: '🍢', becak: '🛺', ojol: '🛵' }[kind];
  return { kind, foreign, origin, name, short, fem, look, seg, budget, want, ch, like, aware, stayLoonars, nights, place, title, icon, r2: r() };
}

Object.assign(Walk, {
  spawnCity() {
    const m = this.map, list = [];
    this.day = S.day;
    const r = mulberry32(hashStr(m.id + ':' + S.day));
    const season = seasonInfo(m.city, S.day).s;
    const n = Math.round(m.count * clamp(0.75 + season * 0.3 + (isWeekendNight(S.day) ? 0.2 : 0), 0.8, 1.6));
    const tile = (x, y) => ({ x: x * TILE + 8, y: y * TILE + 12 });
    for (const f of m.fixed || []) {
      const pid = m.id + ':' + S.day + ':' + f.kind + f.x;
      const per = makePersona(pid, m, f.kind); per.title = (f.title || per.title).replace(/^Pak /, per.fem ? 'Bu ' : 'Pak '); if (f.icon) per.icon = f.icon; per.photo = f.photo;
      list.push({ kind: 'walker', pid, per, look: per.look, x: f.x, y: f.y, face: f.face, home: true, icon: per.icon, wait: 0 });
    }
    for (let i = 0; i < n; i++) {
      const z = m.zones[Math.floor(r() * m.zones.length)];
      let p = tile(z[0] + Math.floor(r() * (z[2] - z[0] + 1)), z[1] + Math.floor(r() * (z[3] - z[1] + 1)));
      for (let k = 0; k < 8 && !this.freeSpot(p.x, p.y, list); k++) p = tile(z[0] + Math.floor(r() * (z[2] - z[0] + 1)), z[1] + Math.floor(r() * (z[3] - z[1] + 1)));
      if (!this.freeSpot(p.x, p.y, list)) continue;
      const pid = m.id + ':' + S.day + ':' + i;
      const per = makePersona(pid, m);
      list.push({ kind: 'walker', pid, per, look: per.look, ...p, face: 'd', wander: m.zones, wait: r() * 3, icon: per.icon, bag: per.kind === 'turis' && r() < 0.4, bagCol: SHIRT[i % SHIRT.length] });
    }
    for (const n0 of list) { n0.walking = false; }
    this.npcs = list;
  },
  freeSpot(x, y, list) {
    if (!(this.free(x - 5, y) && this.free(x + 5, y) && this.free(x - 5, y - 4) && this.free(x + 5, y - 4))) return false;
    for (const e of list) if (Math.abs(e.x - x) < 12 && Math.abs(e.y - y) < 8) return false;
    return true;
  },

  // ---------- percakapan dengan pejalan kaki ----------
  talkWalker(n) {
    const per = n.per, who = { name: `${per.name} · ${per.title}`, look: n.look };
    const first = !this.chatted['w:' + n.pid];
    this.chatted['w:' + n.pid] = true;
    const sir = this.sir();
    let greet;
    if (per.foreign) greet = `Hello! Saya ${per.short}, dari ${per.origin}. Bahasa Indonesia saya sedikit-sedikit 😅 ${per.seg === 'keluarga' ? 'Liburan dengan keluarga.' : per.seg === 'pasangan' ? 'Honeymoon!' : per.seg === 'bisnis' ? 'Ada kerjaan di sini.' : 'Backpacking keliling Jawa.'}`;
    else if (per.kind === 'turis') greet = `Halo, ${sir}! Saya ${per.short} dari ${per.origin}. ${per.seg === 'keluarga' ? 'Lagi liburan bawa anak-anak.' : per.seg === 'pasangan' ? 'Lagi jalan-jalan berdua sama pasangan.' : per.seg === 'bisnis' ? 'Ada urusan kantor, sekalian jalan-jalan.' : 'Lagi backpacker-an murah meriah.'}`;
    else if (per.kind === 'mahasiswa') greet = `Halo, ${sir}! Saya ${per.short}, mahasiswa rantau dari ${per.origin}.`;
    else if (per.kind === 'pedagang') greet = `Monggo, ${sir}, mampir! Wedang jahe, sego kucing, sate usus… 😄`;
    else if (per.kind === 'becak') greet = `Becak, ${sir}? Keliling Malioboro–Kraton murah, monggo!`;
    else if (per.kind === 'ojol') greet = `Siang, ${sir}. Lagi nunggu orderan nih.`;
    else if (per.photo) greet = `Foto di Tugu, ${sir}? Saya fotokan, sudah langganan turis dari pagi! 📸`;
    else greet = `Monggo, ${sir}. Saya ${per.short}, asli sini.`;
    this.say([{ who, text: greet }, this.walkerMenu(n, who, first)]);
  },
  walkerMenu(n, who, first) {
    const per = n.per, asked = n.asked = n.asked || {};
    const tourist = per.kind === 'turis' || per.kind === 'asing' || per.kind === 'mahasiswa';
    const opts = [];
    if (tourist) {
      if (!asked.stay) opts.push({ t: '🏨 Nginap di mana? Budgetnya?', fn: () => this.askStay(n, who) });
      if (!asked.area) opts.push({ t: '📍 Daerah paling menarik?', fn: () => this.askArea(n, who) });
    } else {
      if (!asked.crowd) opts.push({ t: '📈 Lagi ramai turis?', fn: () => this.askCrowd(n, who) });
      if (!asked.where) opts.push({ t: '🗺️ Turis biasanya nginap di mana?', fn: () => this.askWhere(n, who) });
    }
    if (!asked.brand) opts.push({ t: '💬 Pendapat soal Loonars?', fn: () => this.askBrand(n, who) });
    if (!asked.promo && asked.brand && !per.aware) opts.push({ t: '📣 Kenalkan Loonars', fn: () => this.promo(n, who) });
    opts.push({ t: '👋 Terima kasih', ghost: true, fn: () => { this.say({ who, text: per.foreign ? 'Terima kasih! See you! 👋' : 'Sami-sami, monggo! 🙏' }); return true; } });
    return { who: this.me(), text: opts.length > 1 ? (first ? 'Boleh tanya-tanya sebentar?' : 'Satu lagi ya…') : 'Terima kasih banyak atas waktunya!', choices: opts };
  },
  rec(n, fields) {
    S.survey = S.survey || [];
    let e = S.survey.find(x => x.id === n.pid);
    if (!e) { const per = n.per; e = { id: n.pid, d: S.day, c: this.map.city, at: this.map.did, k: per.kind, s: per.seg, f: per.foreign ? 1 : 0 }; S.survey.push(e); if (S.survey.length > 150) S.survey.splice(0, S.survey.length - 150); }
    Object.assign(e, fields);
  },
  askStay(n, who) {
    const per = n.per; n.asked.stay = true;
    const C = CITIES[this.map.city], dWant = districtOf(this.map.city, per.want);
    const p = per.stayLoonars ? P(per.stayLoonars) : null;
    const pages = [];
    if (per.kind === 'mahasiswa') {
      pages.push({ who, text: `Saya ngekos, ${fmtS(Math.round(per.budget * 2.2 / 50000) * 50000)} sebulan. Tapi kalau keluarga datang dari ${per.origin}, mereka cari penginapan budget ±${fmtS(per.budget * 2)}/malam, biasanya cek di ${chName(per.ch)}.` });
      this.rec(n, { b: per.budget * 2, ch: per.ch, l: per.like });
    } else if (p) {
      pages.push({ who, text: `Saya nginap di ${p.name}! ${per.nights} malam. ${p.concept === 'private' ? 'Private pool-nya bikin betah 🏊' : 'Tempatnya nyaman.'} Pesan lewat ${chName(per.ch)}.` });
      pages.push({ who, text: `Budget saya sebenarnya ±${fmtS(per.budget)}/malam. ${p.prices.standard > per.budget ? 'Sedikit di atas budget sih, tapi worth it.' : 'Masih masuk budget.'}` });
      this.rec(n, { b: per.budget, ch: per.ch, l: per.like, lo: 1 });
    } else {
      pages.push({ who, text: `Saya nginap di ${per.place} daerah ${dWant.name}, ${per.nights} malam. Budget ±${fmtS(per.budget)} per malam, pesan lewat ${chName(per.ch)}.` });
      pages.push({ who, text: `Yang paling penting buat saya: ${per.like}. ${per.budget >= refADR(dWant) ? `Kalau ada yang begitu di ${dWant.name}, saya mau bayar lebih.` : `Harga di ${dWant.name} (±${fmtS(refADR(dWant))}) agak di atas budget saya.`}` });
      this.rec(n, { b: per.budget, ch: per.ch, l: per.like, w: per.want });
    }
    pages.push(this.walkerMenu(n, who));
    this.say(pages); return true;
  },
  askArea(n, who) {
    const per = n.per; n.asked.area = true;
    const cityId = this.map.city, d = districtOf(cityId, per.want), mi = marketInfo(cityId, d);
    const why = { kaliurang: 'udaranya sejuk, view Merapi, anak-anak senang', parangtritis: 'pantainya, sunset sama gumuk pasir', mlati: 'tenang, banyak sawah, tapi dekat ke kota lewat Jl. Magelang', kulonprogo: 'alamnya bagus dan dekat bandara YIA', prawirotaman: 'banyak cafe dan teman traveler', malioboro: 'semua dekat, tinggal jalan kaki', seturan: 'kuliner murah, dekat kampus' }[d.id] || d.tags;
    const comp = mi.supply > 60 ? `Tapi di sana sudah banyak sekali penginapan, saingannya ketat.` : mi.supply > 25 ? `Penginapannya lumayan banyak.` : `Anehnya penginapan bagus di sana masih jarang.`;
    this.rec(n, { w: per.want });
    this.say([{ who, text: `Menurut saya ${d.name}: ${why}. ${comp}` }, this.walkerMenu(n, who)]);
    return true;
  },
  askCrowd(n, who) {
    const per = n.per; n.asked.crowd = true;
    const cityId = this.map.city, d = districtOf(cityId, this.map.did), mi = marketInfo(cityId, d);
    const s = mi.season;
    let t = s.s >= 1.3 ? `Wah, lagi ${s.label.toLowerCase()}, ramai banget ${this.sir()}! Hotel-hotel penuh.` : s.s < 0.9 ? `Lagi sepi, ${this.sir()}. ${s.label}. Turis paling rame pas libur sekolah sama akhir tahun.` : `Biasa saja, ${this.sir()}. ${isWeekendNight(S.day) ? 'Tapi ini malam minggu, pasti rame.' : 'Ramainya pas Jumat–Sabtu.'}`;
    if (mi.evName) t += ` Apalagi ada ${mi.evName}!`;
    t += ` Turis asing di ${d.name} kira-kira ${Math.round(d.foreign * 10)} dari 10${d.foreign > 0.3 ? ', banyak bule' : ''}.`;
    this.rec(n, {});
    this.say([{ who, text: t }, this.walkerMenu(n, who)]);
    return true;
  },
  askWhere(n, who) {
    const per = n.per; n.asked.where = true;
    const cityId = this.map.city, C = CITIES[cityId];
    const ranked = C.districts.map(d => ({ d, mi: marketInfo(cityId, d) })).sort((a, b) => b.mi.score - a.mi.score);
    const top = ranked[0], second = ranked[1];
    const crowded = ranked.slice().sort((a, b) => b.mi.supply - a.mi.supply)[0];
    let t = `Yang lagi dicari penumpang saya ke ${top.d.name} sama ${second.d.name}.`;
    if (per.kind === 'becak' || per.kind === 'pedagang') t = `Turis yang belanja di sini kebanyakan nginap di ${top.d.name} sama ${second.d.name}.`;
    t += crowded.mi.supply > 30 ? ` Di ${crowded.d.name} sudah padat penginapan${crowded.mi.rivals ? `, ada ${crowded.mi.rivals} villa pemain lain juga` : ''}.` : ` Penginapan bagus di ${top.d.name} masih jarang, peluang tuh, ${this.sir()}!`;
    const lease = top.d.leaseS;
    this.rec(n, { w: top.d.id });
    this.say([{ who, text: t }, { who, text: `Katanya sewa lahan di ${top.d.name} sekitar ${fmtS(lease)} setahun. Harga kamar standar di sana ±${fmtS(refADR(top.d))} semalam.` }, this.walkerMenu(n, who)]);
    return true;
  },
  askBrand(n, who) {
    const per = n.per; n.asked.brand = true;
    const cityId = this.map.city;
    const own = S.props.filter(p => p.city === cityId && !isAttr(p) && isOperating(p));
    let t, sad = false;
    if (!per.aware) t = per.foreign ? `Loonars? Hmm… belum pernah dengar. Apa itu?` : `Loonars? Belum pernah dengar, ${this.sir()}. Hotel baru ya?`;
    else if (!own.length) t = `Pernah lihat Loonars di Instagram. Tapi di ${CITIES[cityId].short} belum ada villanya, kan?`;
    else {
      const p = per.stayLoonars ? P(per.stayLoonars) : own[Math.floor(per.r2 * own.length)];
      const rating = propRating(p), fair = fairPrice(p, 'standard'), ratio = p.prices.standard / fair;
      const parts = [`Tahu! ${p.name} kan?`];
      if (p.ratingCount < 3) parts.push('Masih baru, ulasannya belum banyak.');
      else if (rating >= 4.5) parts.push(`Review-nya bagus banget, ⭐ ${rating.toFixed(1)}.`);
      else if (rating >= 4.0) parts.push(`Review-nya lumayan, ⭐ ${rating.toFixed(1)}.`);
      else { parts.push(`Tapi katanya ada beberapa review jelek, ⭐ ${rating.toFixed(1)}. Soal kebersihan atau pelayanan gitu.`); sad = true; }
      if (ratio > 1.18) parts.push(`Harganya agak mahal buat ${per.kind === 'warga' || per.kind === 'ojol' || per.kind === 'becak' || per.kind === 'pedagang' ? 'orang sini' : 'saya'}.`);
      else if (ratio < 0.88) parts.push('Harganya murah untuk fasilitasnya!');
      else parts.push('Harganya wajar.');
      if (per.budget && (per.kind === 'turis' || per.kind === 'asing')) parts.push(p.prices.standard > per.budget ? `Sayang di atas budget saya (${fmtS(per.budget)}).` : 'Masuk budget saya.');
      if (p.concept === 'private') parts.push('Konsep kolam pribadi di tiap kamar itu unik.');
      t = parts.join(' ');
    }
    this.rec(n, { a: per.aware ? 1 : 0 });
    this.say([{ who: { ...who, sad }, text: t }, this.walkerMenu(n, who)]);
    return true;
  },
  promo(n, who) {
    const per = n.per; n.asked.promo = true;
    S.promoDay = S.promoDay || {};
    const k = 'd' + S.day; S.promoDay[k] = (S.promoDay[k] || 0) + 1;
    for (const x in S.promoDay) if (x !== k) delete S.promoDay[x];
    const ok = S.promoDay[k] <= 6;
    if (ok) S.brand = clamp(S.brand + 0.15, 0, 100);
    per.aware = true; this.rec(n, { a: 1, pr: 1 });
    const own = S.props.find(p => p.city === this.map.city && !isAttr(p));
    const interest = per.budget && own ? (own.prices.standard <= per.budget ? `Wah, menarik! Nanti saya cek di ${chName(per.ch)}. 👍` : 'Bagus ya, tapi kayaknya di atas budget saya. Nanti saya kabari teman.') : 'Oh begitu, menarik! Nanti saya cerita ke teman-teman.';
    this.say([{ who, text: interest + (ok ? ' (brand +0,15)' : ' (sudah terlalu banyak promosi hari ini)') }, this.walkerMenu(n, who)]);
    return true;
  },

  // ---------- catatan survei ----------
  showSurvey() {
    const cityId = this.map.city || S.city, C = CITIES[cityId];
    const rows = (S.survey || []).filter(e => e.c === cityId && S.day - e.d <= 60);
    const who = { name: '📓 Catatan survei · ' + C.short, emoji: '📓' };
    if (!rows.length) { this.say({ who, text: 'Belum ada catatan. Sapa pejalan kaki dan tanyakan soal penginapan, daerah favorit, dan pendapat mereka tentang Loonars. Jawabannya otomatis dicatat di sini.' }); return; }
    const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
    const dom = rows.filter(e => e.b && !e.f).map(e => e.b), frg = rows.filter(e => e.b && e.f).map(e => e.b);
    const cnt = key => { const m = {}; for (const e of rows) if (e[key]) m[e[key]] = (m[e[key]] || 0) + 1; return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const wants = cnt('w'), chs = cnt('ch'), likes = cnt('l');
    const aw = rows.filter(e => e.a != null), awPct = aw.length ? aw.filter(e => e.a).length / aw.length : null;
    const own = S.props.filter(p => p.city === cityId && !isAttr(p));
    const myPrice = own.length ? avg(own.map(p => p.prices.standard)) : null;
    const budgets = rows.filter(e => e.b).map(e => e.b);
    const fit = myPrice && budgets.length ? budgets.filter(b => b >= myPrice).length / budgets.length : null;
    const pages = [
      { who, text: `${rows.length} responden dalam 60 hari terakhir: ${rows.filter(e => e.f).length} turis asing, ${rows.filter(e => e.k === 'turis').length} wisatawan domestik, ${rows.filter(e => !['turis', 'asing'].includes(e.k)).length} warga, mahasiswa & pelaku usaha lokal.` },
      { who, text: budgets.length ? `💰 Budget menginap per malam: domestik rata-rata ${dom.length ? fmtS(avg(dom)) : '-'}, asing ${frg.length ? fmtS(avg(frg)) : '-'}.${myPrice ? ` Harga Standard villa Anda rata-rata ${fmtS(myPrice)}, masuk budget ${pct(fit)} responden.` : ''}` : '💰 Belum ada yang ditanya soal budget. Tanyakan "Nginap di mana? Budgetnya?" ke wisatawan.' },
      { who, text: wants.length ? `📍 Daerah paling diincar: ${wants.slice(0, 3).map(([k, v], i) => `${i + 1}. ${districtOf(cityId, k).name} (${v})`).join(', ')}.` : '📍 Belum ada data daerah incaran.' },
      { who, text: `📱 Cara booking: ${chs.length ? chs.slice(0, 3).map(([k, v]) => `${chName(k)} ${pct(v / chs.reduce((a, c) => a + c[1], 0))}`).join(', ') : '-'}. ✨ Paling dicari: ${likes.length ? likes.slice(0, 3).map(x => x[0]).join(', ') : '-'}.` },
      { who, text: awPct == null ? '📣 Belum ada yang ditanya soal Loonars.' : `📣 Yang kenal Loonars: ${pct(awPct)} (${aw.length} ditanya). ${awPct < 0.3 ? 'Brand masih kurang dikenal: perbanyak marketing & ulasan bagus.' : awPct > 0.6 ? 'Loonars sudah cukup dikenal di kota ini!' : 'Mulai dikenal, terus jaga rating.'}` },
    ];
    this.say(pages);
  },

  // ---------- halte & tempat ----------
  travelMenu() {
    const cityId = this.map.city, C = CITIES[cityId];
    const opts = [];
    if (cityId === 'jogja' && this.map.id !== 'tugu') opts.push({ t: '🗼 Tugu & Malioboro', fn: () => { this.go('tugu', 'halte'); } });
    for (const d of C.districts) if (d.id !== this.map.did && !(cityId === 'jogja' && d.id === 'malioboro')) opts.push({ t: '📍 ' + d.name, fn: () => { this.go('street:' + d.id, 'halte'); } });
    for (const p of S.props.filter(p => p.city === cityId && !isAttr(p))) opts.push({ t: '🏡 ' + p.name, fn: () => { this.pid = p.id; this.go('lobby', 'start'); } });
    opts.push({ t: 'Batal', ghost: true });
    this.say({ who: { name: cityId === 'jogja' ? 'Halte Trans Jogja' : 'Halte bus', emoji: '🚏' }, text: 'Mau ke mana? Bus datang tiap 10 menit.', choices: opts });
  },
  talkTugu() {
    this.say([{ who: { name: 'Tugu Pal Putih', emoji: '🗼' }, text: 'Tugu Yogyakarta, dibangun 1755 oleh Sultan Hamengku Buwono I. Berada di satu garis lurus "sumbu filosofi" Merapi – Tugu – Kraton – Panggung Krapyak – Laut Selatan.' },
      { who: { name: 'Tugu Pal Putih', emoji: '🗼' }, text: 'Tiap malam ramai turis berfoto. Ikon kota = magnet wisatawan: properti dekat Malioboro punya okupansi pasar tertinggi di Jogja.' }]);
  },
  talkKraton() {
    const d = districtOf('jogja', 'prawirotaman');
    this.say({ who: { name: 'Arah Kraton', emoji: '🏯' }, text: `Lurus ke selatan: Alun-alun Utara dan Kraton Ngayogyakarta. Di tenggaranya ada ${d.name}, kampung turis asing (±${pct(d.foreign)} tamu asing).`, choices: [{ t: '🚶 Jalan ke ' + d.name, fn: () => { this.go('street:prawirotaman', 'halte'); } }, { t: 'Nanti saja', ghost: true }] });
  },
});
