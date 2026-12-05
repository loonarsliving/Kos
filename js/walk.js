// =====================================================================
// Mode jalan-jalan: owner berjalan di lobby & halaman villa (piksel 3/4,
// gaya game farming retro), bertemu staf, tamu & mentor, dan berbicara.
// Percakapan terhubung ke simulasi: laporan harian, moral staf, komplain
// tamu, check-in manual, membersihkan kamar.
// =====================================================================

const TILE = 16;
const WALK_SPEED = 46; // piksel dunia per detik

// ---------- karakter chibi 16×24 (kepala besar). (x,y) = titik kaki ----------
function chibi(g, x, y, L, t, face, walking, o = {}) {
  const f = walking ? Math.floor(t / 130) % 4 : 0;
  const bob = walking && (f === 1 || f === 3) ? 1 : 0;
  const X = Math.round(x) - 8, Y = Math.round(y) - 24 - bob;
  face = face || 'd';
  // bayangan
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(Math.round(x), Math.round(y) - 1, 6, 2, 0, 0, 7); g.fill();
  if (o.sit) {
    px(g, X + 3, Y + 19, 10, 3, L.pants); px(g, X + 3, Y + 22, 3, 1, PO); px(g, X + 10, Y + 22, 3, 1, PO);
  } else {
    // kaki
    const la = walking && (face === 'd' || face === 'u') ? (f === 1 ? -1 : f === 3 ? 1 : 0) : 0;
    const lx = walking && (face === 'l' || face === 'r') ? (f === 1 ? 2 : f === 3 ? -2 : 0) : 0;
    px(g, X + 4 + lx, Y + 19, 3, 4 + la, L.pants); px(g, X + 9 - lx, Y + 19, 3, 4 - la, L.pants);
    px(g, X + 4 + lx, Y + 22 + la, 3, 2, L.shoes || PO); px(g, X + 9 - lx, Y + 22 - la, 3, 2, L.shoes || PO);
  }
  // badan
  px(g, X + 3, Y + 13, 10, 7, PO); px(g, X + 4, Y + 13, 8, 6, L.shirt);
  if (L.collar) { px(g, X + 6, Y + 13, 4, 1, L.collar); px(g, X + 7, Y + 14, 2, 1, L.collar); }
  if (L.apron) px(g, X + 5, Y + 15, 6, 4, '#FFFFFF');
  if (L.pin) px(g, X + 9, Y + 15, 1, 1, '#C4A05C');
  // lengan
  const sw = walking ? (f === 1 ? 1 : f === 3 ? -1 : 0) : 0;
  if (face !== 'l') { px(g, X + 12, Y + 14 + sw, 2, 5, PO); px(g, X + 12, Y + 14 + sw, 1, 4, L.shirt); px(g, X + 12, Y + 18 + sw, 2, 1, L.skin); }
  if (face !== 'r') { px(g, X + 2, Y + 14 - sw, 2, 5, PO); px(g, X + 3, Y + 14 - sw, 1, 4, L.shirt); px(g, X + 2, Y + 18 - sw, 2, 1, L.skin); }
  if (o.wave) { const wv = Math.floor(t / 200) % 2; px(g, X + 13, Y + 9 + wv, 2, 4, L.skin); }
  // kepala
  px(g, X + 2, Y + 1, 12, 1, PO); px(g, X + 1, Y + 2, 1, 10, PO); px(g, X + 14, Y + 2, 1, 10, PO); px(g, X + 2, Y + 12, 12, 1, PO);
  px(g, X + 2, Y + 2, 12, 10, L.skin);
  if (L.style === 2) { // hijab
    px(g, X + 1, Y + 1, 14, 13, L.hijab); px(g, X + 2, Y, 12, 1, PO); px(g, X, Y + 2, 1, 11, PO); px(g, X + 15, Y + 2, 1, 11, PO);
    if (face !== 'u') px(g, X + (face === 'l' ? 2 : face === 'r' ? 5 : 3), Y + 4, 9, 8, L.skin);
  } else {
    px(g, X + 2, Y + 1, 12, 3, L.hair); px(g, X + 1, Y + 2, 2, L.style === 1 ? 11 : 5, L.hair); px(g, X + 13, Y + 2, 2, L.style === 1 ? 11 : 5, L.hair);
    if (face === 'd') { px(g, X + 3, Y + 4, 3, 1, L.hair); px(g, X + 9, Y + 4, 2, 1, L.hair); }
    if (face === 'l') px(g, X + 9, Y + 2, 5, 6, L.hair);
    if (face === 'r') px(g, X + 2, Y + 2, 5, 6, L.hair);
    if (face === 'u') px(g, X + 2, Y + 2, 12, 10, L.hair);
    if (L.style === 1) { px(g, X + 1, Y + 12, 3, 3, L.hair); px(g, X + 12, Y + 12, 3, 3, L.hair); }
  }
  if (L.cap) { px(g, X + 1, Y, 14, 4, L.cap); px(g, X + 1, Y + 4, 14, 1, PO); if (face !== 'u') px(g, face === 'l' ? X - 2 : face === 'r' ? X + 10 : X + 3, Y + 4, face === 'd' ? 10 : 8, 2, L.cap); }
  // wajah
  if (face !== 'u') {
    const ex = face === 'l' ? -2 : face === 'r' ? 2 : 0;
    if (o.sleep) { px(g, X + 4 + ex, Y + 8, 2, 1, PO); px(g, X + 10 + ex, Y + 8, 2, 1, PO); }
    else {
      if (face !== 'r') px(g, X + 4 + ex, Y + 7, 2, 3, PO);
      if (face !== 'l') px(g, X + 10 + ex, Y + 7, 2, 3, PO);
      px(g, X + 4 + ex, Y + 7, 1, 1, '#FFFFFF'); px(g, X + 10 + ex, Y + 7, 1, 1, '#FFFFFF');
    }
    if (face === 'd') { px(g, X + 3, Y + 10, 2, 1, '#F7A1A1'); px(g, X + 11, Y + 10, 2, 1, '#F7A1A1'); px(g, X + 7, Y + 10, 2, 1, o.sad ? PO : '#C0504D'); }
  }
  if (o.bag) { const bx = face === 'l' ? X - 4 : X + 14; px(g, bx, Y + 15, 5, 7, PO); px(g, bx + 1, Y + 16, 3, 5, o.bagCol || '#FF8A80'); px(g, bx + 1, Y + 13, 3, 2, PO); }
  if (o.broom) { const bx = X + 15 + (walking ? 0 : Math.floor(t / 160) % 2); px(g, bx, Y + 9, 1, 13, '#8D6E63'); px(g, bx - 2, Y + 21, 5, 3, '#E8B84A'); }
}

function ownerLook() {
  const f = S.player.gender === 'F';
  return { skin: f ? '#F6D1B1' : '#EDBB94', hair: f ? '#3B2A20' : '#2B1D14', style: f ? 1 : 0, shirt: '#FFC23D', collar: '#FFFFFF', pants: '#2F3B52', shoes: '#5A3A22', pin: true };
}
const STAFF_LOOK = {
  resepsionis: { shirt: '#3C8C2E', pants: '#2F3B52', collar: '#FFFFFF' },
  hk: { shirt: '#A77BE0', pants: '#5E4B8B', apron: true },
  security: { shirt: '#2C3E73', pants: '#1F2A4D', cap: '#1F2A4D' },
  teknisi: { shirt: '#FF9F43', pants: '#37474F', cap: '#E67E22' },
  cook: { shirt: '#FFFFFF', pants: '#37474F', cap: '#FFFFFF' },
  manager: { shirt: '#37474F', pants: '#263238', collar: '#FFFFFF' },
  marketing: { shirt: '#FF7EB6', pants: '#3E4A61' },
  revenue: { shirt: '#26C6DA', pants: '#2F3B52', collar: '#FFFFFF' },
  operator: { shirt: '#F1C40F', pants: '#37474F', cap: '#C0392B' },
};
function staffLook(s) {
  const base = lookFor(s.id + s.name, null);
  const fem = /^(Siti|Dewi|Rina|Sri|Putri|Ayu|Nur|Wulan|Indah|Fitri|Lestari|Ratna|Yuni|Dian|Maya|Rara|Tari|Ani|Eka|Nia)/.test(s.name);
  return { ...base, style: fem ? (base.style === 0 ? 1 : base.style) : 0, ...STAFF_LOOK[s.role] };
}

// ---------- perabot & lingkungan piksel ----------
function wPlank(g, x, y, w, h) {
  px(g, x, y, w, h, '#C98B55');
  for (let yy = y; yy < y + h; yy += 4) { px(g, x, yy, w, 1, '#B5784A'); }
  for (let yy = y, i = 0; yy < y + h; yy += 4, i++) for (let xx = x + ((i * 7) % 16); xx < x + w; xx += 16) px(g, xx, yy, 1, 4, '#A86E43');
}
function wPlant(g, x, y) {
  px(g, x - 4, y - 7, 9, 7, PO); px(g, x - 3, y - 6, 7, 6, '#C0703F'); px(g, x - 3, y - 6, 7, 1, '#D9874F');
  g.fillStyle = PO; g.beginPath(); g.arc(x, y - 13, 7, 0, 7); g.fill();
  g.fillStyle = '#3E8E3A'; g.beginPath(); g.arc(x, y - 13, 6, 0, 7); g.fill();
  g.fillStyle = '#58AE45'; g.beginPath(); g.arc(x - 1, y - 14, 4, 0, 7); g.fill();
  px(g, x - 3, y - 18, 2, 2, '#86D16A');
}
function wLamp(g, x, y, t) {
  px(g, x - 1, y - 22, 2, 22, '#4A4A4A'); px(g, x - 3, y - 2, 6, 2, PO);
  px(g, x - 4, y - 27, 8, 6, PO); px(g, x - 3, y - 26, 6, 4, '#FFE9A6');
  const a = 0.18 + Math.sin(t / 500) * 0.04;
  g.fillStyle = `rgba(255,230,150,${a})`; g.beginPath(); g.arc(x, y - 24, 10, 0, 7); g.fill();
}
function wFlower(g, x, y, c) { px(g, x, y + 2, 1, 2, '#3E8E3A'); px(g, x - 1, y, 3, 1, c); px(g, x, y - 1, 1, 3, c); px(g, x, y, 1, 1, '#FFF3B0'); }

// ---------- peta ----------
function makeLobby(p) {
  const w = 14, h = 11, solid = new Uint8Array(w * h);
  const S_ = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) solid[y * w + x] = 1; };
  for (let x = 0; x < w; x++) { for (let y = 0; y < 3; y++) S_(x, y); S_(x, 10); }
  for (let y = 0; y < h; y++) { S_(0, y); S_(13, y); }
  solid[10 * w + 6] = 0; solid[10 * w + 7] = 0;               // pintu ke halaman
  solid[5 * w] = 0; solid[6 * w] = 0;                         // pintu depan ke jalan
  for (let x = 8; x <= 11; x++) S_(x, 4);                     // meja resepsionis
  S_(1, 7); S_(2, 7); S_(3, 7);                               // sofa
  S_(2, 8);                                                   // meja kopi
  S_(4, 3); S_(5, 3);                                         // rak brosur
  S_(1, 3); S_(12, 3); S_(12, 9); S_(1, 9);                   // tanaman
  const furn = [
    { y: 4 * TILE + 15, draw: (g, t) => drawDesk(g, 8 * TILE, 4 * TILE, p) },
    { y: 7 * TILE + 14, draw: g => drawSofa(g, TILE, 7 * TILE) },
    { y: 8 * TILE + 12, draw: g => drawCoffeeTable(g, 2 * TILE, 8 * TILE) },
    { y: 3 * TILE + 15, draw: g => drawShelf(g, 4 * TILE, 3 * TILE) },
    { y: 3 * TILE + 15, draw: g => wPlant(g, 1 * TILE + 8, 3 * TILE + 15) },
    { y: 3 * TILE + 15, draw: g => wPlant(g, 12 * TILE + 8, 3 * TILE + 15) },
    { y: 9 * TILE + 15, draw: g => wPlant(g, 12 * TILE + 8, 9 * TILE + 15) },
    { y: 9 * TILE + 15, draw: g => wPlant(g, 1 * TILE + 8, 9 * TILE + 15) },
  ];
  const objs = [
    { x: 2.5 * TILE, y: 3 * TILE + 2, r: 18, icon: '📋', label: 'Papan laporan', talk: () => Walk.talkBoard(p) },
    { x: 4.9 * TILE, y: 3 * TILE + 10, r: 16, icon: '📚', label: 'Rak brosur', talk: () => Walk.talkBrochure(p) },
    { x: 7 * TILE, y: 10 * TILE + 4, r: 18, icon: '🚪', label: 'Ke halaman villa', door: 'garden', entry: 'fromLobby' },
    { x: TILE, y: 6 * TILE + 10, r: 18, icon: '🚶', label: 'Keluar ke jalan', door: 'street:' + p.district, entry: 'villa:' + p.id },
  ];
  return {
    id: 'lobby', name: 'Lobby ' + p.name, w, h, solid, furn, objs,
    entries: { start: { x: 7 * TILE, y: 8 * TILE + 8, face: 'u' }, fromGarden: { x: 7 * TILE, y: 9 * TILE + 8, face: 'u' }, fromStreet: { x: 2 * TILE, y: 6 * TILE + 8, face: 'r' } },
    bg: g => drawLobbyBg(g, w, h, p),
    walkArea: [[1, 5, 12, 9]],
  };
}
function drawLobbyBg(g, w, h, p) {
  // lantai kayu
  wPlank(g, TILE, 3 * TILE, (w - 2) * TILE, 7 * TILE);
  // karpet
  px(g, 4 * TILE + 4, 5 * TILE + 8, 6 * TILE - 8, 4 * TILE - 4, '#8C3B3B');
  px(g, 4 * TILE + 6, 5 * TILE + 10, 6 * TILE - 12, 4 * TILE - 8, '#C2544F');
  for (let x = 4 * TILE + 10; x < 10 * TILE - 8; x += 8) for (let y = 5 * TILE + 14; y < 9 * TILE; y += 8) px(g, x, y, 2, 2, '#E9A36B');
  // dinding belakang
  px(g, 0, 0, w * TILE, 3 * TILE, '#F3D9C4');
  for (let x = 0; x < w * TILE; x += 6) px(g, x, 0, 3, 30, '#EFCDB4');
  px(g, 0, 30, w * TILE, 18, '#6FA287'); for (let x = 0; x < w * TILE; x += 5) px(g, x, 31, 1, 16, '#5D8F75');
  px(g, 0, 29, w * TILE, 2, '#FFFFFF'); px(g, 0, 47, w * TILE, 1, PO);
  px(g, 0, 0, w * TILE, 3, '#7A4E2D');
  // jendela
  for (const wx of [8 * TILE + 4, 10 * TILE + 8]) {
    px(g, wx - 1, 5, 22, 20, PO); px(g, wx, 6, 20, 18, '#9FDBF7'); px(g, wx, 18, 20, 6, '#9ED97F');
    px(g, wx + 9, 6, 2, 18, '#FFFFFF'); px(g, wx, 14, 20, 2, '#FFFFFF');
    px(g, wx + 2, 8, 5, 2, '#FFFFFF');
  }
  // papan nama Loonars
  px(g, 5 * TILE - 2, 7, 3 * TILE + 4, 15, PO); px(g, 5 * TILE - 1, 8, 3 * TILE + 2, 13, '#3D5E3F');
  g.fillStyle = '#F6E7B8'; g.font = 'bold 8px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('LOONARS', 6.5 * TILE, 15);
  // papan laporan
  px(g, 2 * TILE - 2, 8, 22, 18, PO); px(g, 2 * TILE - 1, 9, 20, 16, '#C98B55');
  px(g, 2 * TILE + 1, 11, 7, 6, '#FFFFFF'); px(g, 2 * TILE + 10, 12, 6, 8, '#FFF3B0'); px(g, 2 * TILE + 3, 19, 6, 4, '#BDE5FF');
  px(g, 2 * TILE + 4, 10, 1, 2, '#E74C3C'); px(g, 2 * TILE + 13, 11, 1, 2, '#2980B9');
  // jam dinding
  g.fillStyle = PO; g.beginPath(); g.arc(12 * TILE - 4, 12, 6, 0, 7); g.fill();
  g.fillStyle = '#FFF9EC'; g.beginPath(); g.arc(12 * TILE - 4, 12, 5, 0, 7); g.fill();
  px(g, 12 * TILE - 4, 8, 1, 4, PO); px(g, 12 * TILE - 4, 12, 3, 1, PO);
  // dinding samping & depan
  px(g, 0, 0, TILE, h * TILE, '#D9B79C'); px(g, TILE - 3, 3 * TILE, 3, 7 * TILE, '#BF9A7E');
  px(g, (w - 1) * TILE, 0, TILE, h * TILE, '#D9B79C'); px(g, (w - 1) * TILE, 3 * TILE, 3, 7 * TILE, '#BF9A7E');
  px(g, 0, 10 * TILE, w * TILE, TILE, '#D9B79C'); px(g, 0, 10 * TILE, w * TILE, 3, '#BF9A7E');
  // pintu depan (keset)
  px(g, 6 * TILE, 10 * TILE, 2 * TILE, TILE, '#C98B55'); px(g, 6 * TILE + 3, 10 * TILE + 3, 2 * TILE - 6, 8, '#6E8B3D');
  px(g, 0, 0, 1, h * TILE, PO); px(g, w * TILE - 1, 0, 1, h * TILE, PO);
  // pintu depan (kiri) ke jalan
  px(g, 0, 5 * TILE - 4, TILE, 2 * TILE + 4, PO); px(g, 1, 5 * TILE - 3, TILE - 2, 2 * TILE + 2, '#9FDBF7'); px(g, 1, 5 * TILE + 12, TILE - 2, 2, '#FFFFFF'); px(g, 0, 7 * TILE - 2, TILE, 2, '#6E8B3D');
}
function drawDesk(g, x, y, p) {
  const W = 4 * TILE;
  px(g, x, y - 2, W, 18, PO); px(g, x + 1, y - 1, W - 2, 5, '#E8C79A'); px(g, x + 1, y + 4, W - 2, 11, '#A86E43');
  for (let xx = x + 6; xx < x + W - 2; xx += 10) px(g, xx, y + 6, 6, 7, '#95603A');
  px(g, x + W / 2 - 8, y + 7, 16, 5, '#3D5E3F'); px(g, x + W / 2 - 6, y + 8, 12, 3, '#C4A05C');
  // komputer & bel
  px(g, x + 6, y - 9, 12, 8, PO); px(g, x + 7, y - 8, 10, 6, '#7FD1F5'); px(g, x + 11, y - 1, 2, 1, PO);
  px(g, x + W - 12, y - 4, 6, 3, '#F1C40F'); px(g, x + W - 10, y - 5, 2, 1, PO);
}
function drawSofa(g, x, y) {
  px(g, x, y - 6, 3 * TILE, 20, PO); px(g, x + 1, y - 5, 3 * TILE - 2, 8, '#E57373'); px(g, x + 1, y + 3, 3 * TILE - 2, 10, '#EF9A9A');
  px(g, x + 1, y - 5, 5, 18, '#D35D5D'); px(g, x + 3 * TILE - 6, y - 5, 5, 18, '#D35D5D');
  px(g, x + 16, y + 3, 1, 10, '#E57373'); px(g, x + 32, y + 3, 1, 10, '#E57373');
}
function drawCoffeeTable(g, x, y) {
  px(g, x - 2, y + 2, 20, 10, PO); px(g, x - 1, y + 3, 18, 6, '#C98B55'); px(g, x, y + 9, 2, 3, PO); px(g, x + 14, y + 9, 2, 3, PO);
  px(g, x + 3, y + 1, 4, 3, '#FFFFFF'); px(g, x + 10, y + 2, 4, 2, '#4DB2F0');
}
function drawShelf(g, x, y) {
  px(g, x, y - 18, 2 * TILE, 34, PO); px(g, x + 1, y - 17, 2 * TILE - 2, 32, '#A86E43');
  for (const yy of [y - 9, y + 1, y + 11]) px(g, x + 1, yy, 2 * TILE - 2, 2, '#7A4E2D');
  const cols = ['#E74C3C', '#3498DB', '#F1C40F', '#2ECC71', '#9B59B6', '#E67E22'];
  for (let i = 0; i < 6; i++) { px(g, x + 3 + i * 4, y - 16 + (i % 2), 3, 7, cols[i]); px(g, x + 4 + i * 4, y - 6, 3, 7, cols[(i + 2) % 6]); }
}

function makeGarden(p) {
  const n = Math.max(1, p.rooms.length), perRow = 5;
  const w = 22, h = 16, solid = new Uint8Array(w * h);
  const S_ = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) solid[y * w + x] = 1; };
  for (let x = 0; x < w; x++) { S_(x, 0); S_(x, h - 1); }
  for (let y = 0; y < h; y++) { S_(0, y); S_(w - 1, y); }
  solid[(h - 1) * w + 10] = 0; solid[(h - 1) * w + 11] = 0;      // gerbang ke lobby
  const furn = [], objs = [], slots = [];
  p.rooms.forEach((r, i) => {
    const row = Math.floor(i / perRow), col = i % perRow;
    const x0 = 1 + col * 4, y0 = row === 0 ? 1 : 7;
    for (let xx = x0; xx < x0 + 3; xx++) for (let yy = y0; yy < y0 + 3; yy++) S_(xx, yy);
    if (r.pool || p.concept === 'private') { S_(x0, y0 + 3); S_(x0 + 1, y0 + 3); }
    slots.push({ r, x0, y0 });
    furn.push({ y: (y0 + 3) * TILE - 1, lamp: [x0 * TILE + TILE * 1.5, y0 * TILE + TILE * 2, 34], draw: (g, t) => drawCottage(g, x0 * TILE, y0 * TILE, r, p, t) });
    objs.push({ x: (x0 + 2) * TILE + 8, y: (y0 + 3) * TILE + 3, r: 16, icon: '🚪', label: 'Kamar ' + r.no, talk: () => Walk.talkRoom(p, r) });
  });
  // pepohonan & lampu
  const trees = [[21 * TILE - 6, 4 * TILE], [21 * TILE - 6, 11 * TILE], [TILE + 4, 13 * TILE + 8], [20 * TILE, 14 * TILE]];
  for (const [tx, ty] of trees) { S_(Math.floor(tx / TILE), Math.floor((ty - 2) / TILE)); furn.push({ y: ty, draw: g => pixTree(g, tx, ty, 1.4) }); }
  for (const lx of [8 * TILE + 8, 14 * TILE + 8]) furn.push({ y: 14 * TILE + 6, lamp: [lx, 14 * TILE - 18], draw: (g, t) => wLamp(g, lx, 14 * TILE + 6, t) });
  objs.push({ x: 11 * TILE, y: (h - 1) * TILE + 6, r: 20, icon: '🏠', label: 'Ke lobby', door: 'lobby', entry: 'fromGarden' });
  return {
    id: 'garden', name: 'Halaman ' + p.name, w, h, solid, furn, objs, slots, n,
    entries: { start: { x: 11 * TILE, y: 13 * TILE + 8, face: 'u' }, fromLobby: { x: 11 * TILE, y: 14 * TILE, face: 'u' } },
    bg: g => drawGardenBg(g, w, h, p),
    walkArea: [[1, 5, 20, 6], [1, 11, 20, 14]],
  };
}
function drawGardenBg(g, w, h, p) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    px(g, x * TILE, y * TILE, TILE, TILE, (x + y) % 2 ? '#7CC36B' : '#74BB62');
    const r = (x * 31 + y * 17) % 7;
    if (r === 0) { px(g, x * TILE + 4, y * TILE + 6, 1, 2, '#5DA24E'); px(g, x * TILE + 10, y * TILE + 11, 1, 2, '#5DA24E'); }
  }
  // jalan setapak
  const path = (x, y, ww, hh) => { px(g, x * TILE, y * TILE + 2, ww * TILE, hh * TILE - 4, '#D9B98A'); px(g, x * TILE, y * TILE + 2, ww * TILE, 1, '#C9A673'); px(g, x * TILE, (y + hh) * TILE - 3, ww * TILE, 1, '#C9A673'); };
  path(1, 5, 20, 2); path(1, 12, 20, 2); path(10, 6, 2, 7);
  for (let i = 0; i < 40; i++) px(g, TILE + ((i * 53) % (19 * TILE)), 5 * TILE + 4 + ((i * 29) % 24), 2, 1, '#C9A673');
  // pagar kayu
  for (let x = 0; x < w * TILE; x += 8) { px(g, x + 2, 2, 4, 12, PO); px(g, x + 3, 3, 2, 11, '#C98B55'); }
  px(g, 0, 6, w * TILE, 2, '#A86E43');
  for (let y = 0; y < h * TILE; y += 8) { px(g, 2, y + 2, 10, 4, PO); px(g, 3, y + 3, 8, 2, '#C98B55'); px(g, (w - 1) * TILE + 4, y + 2, 10, 4, PO); px(g, (w - 1) * TILE + 5, y + 3, 8, 2, '#C98B55'); }
  // pagar bawah + gerbang
  for (let x = 0; x < w * TILE; x += 8) if (x < 10 * TILE - 4 || x > 12 * TILE) { px(g, x + 2, (h - 1) * TILE + 2, 4, 12, PO); px(g, x + 3, (h - 1) * TILE + 3, 2, 11, '#C98B55'); }
  px(g, 10 * TILE - 6, (h - 1) * TILE - 6, 5, 22, PO); px(g, 12 * TILE + 1, (h - 1) * TILE - 6, 5, 22, PO);
  px(g, 10 * TILE - 6, (h - 1) * TILE - 8, 2 * TILE + 12, 5, '#3D5E3F');
  // bunga
  const fc = ['#FF8A80', '#FFC23D', '#F06292', '#FFFFFF', '#A77BE0'];
  for (let i = 0; i < 26; i++) wFlower(g, TILE + 6 + ((i * 97) % (19 * TILE)), (i % 2 ? 11 : 4) * TILE + 4 + ((i * 13) % 8), fc[i % 5]);
}
function drawCottage(g, x, y, r, p, t) {
  const W = 3 * TILE;
  // kolam pribadi
  if (r.pool || p.concept === 'private') {
    px(g, x - 1, y + 3 * TILE - 1, 2 * TILE + 2, TILE + 2, PO); px(g, x, y + 3 * TILE, 2 * TILE, TILE, '#E9E2CF');
    px(g, x + 2, y + 3 * TILE + 2, 2 * TILE - 4, TILE - 4, '#3FA7D6');
    const sh = Math.floor(t / 400) % 4;
    px(g, x + 4 + sh * 3, y + 3 * TILE + 5, 4, 1, '#9EE3FF'); px(g, x + 14 + (3 - sh) * 2, y + 3 * TILE + 9, 3, 1, '#9EE3FF');
  }
  if (r.st === 'BUILD') {
    px(g, x, y + 10, W, 2 * TILE + 6, '#A98B5D');
    for (let i = 0; i < 4; i++) px(g, x + 2 + i * 12, y + 8, 2, 2 * TILE + 8, '#F39C12');
    px(g, x, y + 16, W, 2, '#F39C12'); px(g, x, y + 30, W, 2, '#F39C12');
    return;
  }
  const roof = { standard: '#C0504D', deluxe: '#3D7EA6', suite: '#7B5EA7', family: '#E08A2E' }[r.type] || '#C0504D';
  // dinding
  px(g, x + 2, y + 18, W - 4, 2 * TILE - 4, PO); px(g, x + 3, y + 19, W - 6, 2 * TILE - 6, '#F4ECD8');
  for (let xx = x + 3; xx < x + W - 3; xx += 4) px(g, xx, y + 19, 1, 2 * TILE - 6, '#E6D9BC');
  // atap joglo
  g.fillStyle = PO; g.beginPath(); g.moveTo(x - 1, y + 21); g.lineTo(x + 10, y + 2); g.lineTo(x + W - 10, y + 2); g.lineTo(x + W + 1, y + 21); g.closePath(); g.fill();
  g.fillStyle = roof; g.beginPath(); g.moveTo(x + 1, y + 20); g.lineTo(x + 11, y + 3); g.lineTo(x + W - 11, y + 3); g.lineTo(x + W - 1, y + 20); g.closePath(); g.fill();
  for (let yy = y + 7; yy < y + 20; yy += 4) px(g, x + 4, yy, W - 8, 1, 'rgba(0,0,0,.15)');
  // jendela (menyala bila terisi)
  const lit = r.st === 'OC';
  px(g, x + 5, y + 25, 9, 8, PO); px(g, x + 6, y + 26, 7, 6, lit ? '#FFE08A' : '#8FB8CC');
  // pintu
  px(g, x + W - 17, y + 24, 11, 21, PO); px(g, x + W - 16, y + 25, 9, 20, '#8D5A35'); px(g, x + W - 9, y + 34, 1, 2, '#F1C40F');
  // nomor
  px(g, x + 15, y + 22, 13, 7, '#3D5E3F');
  g.fillStyle = '#F6E7B8'; g.font = 'bold 6px "Pixelify Sans", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r.no, x + 21.5, y + 25.5);
  if (r.st === 'OOO') { px(g, x + 3, y + 30, W - 6, 2, '#F1C40F'); px(g, x + 3, y + 36, W - 6, 2, '#F1C40F'); }
}

// ---------- Walk ----------
const Walk = {
  on: false, pid: null, map: null, maps: {}, player: null, npcs: [], keys: {}, dir: null, target: null, dlg: null,
  cam: { x: 0, y: 0 }, k: 3, last: 0, near: null, day: -1, bgCache: {}, chatted: {},

  open(pid, mapId, entry) {
    const p = P(pid) || (!mapId && S.props.find(x => !isAttr(x) && x.city === S.city));
    if (!mapId && p && isAttr(p)) { S.city = p.city; mapId = 'street:' + p.district; entry = 'start'; }
    if (mapId === 'city' || (!mapId && (!p || isAttr(p)))) { mapId = cityStartMap(); entry = 'start'; }
    if (p && !isAttr(p)) this.pid = p.id;
    this.on = true; this.chatted = this.chatted || {};
    UI.closeModal(); UI.sheet(null);
    $('#walk').classList.add('show'); document.body.classList.add('walking');
    this.cv = $('#walkcv'); this.g = this.cv.getContext('2d');
    this.resize();
    this.go(mapId || 'lobby', entry || 'start');
    this.dlg = null; this.renderDlg();
    if (!this.bound) this.bind();
    const sir = S.player.gender === 'F' ? 'Bu' : 'Pak';
    this.hello = { text: this.map.city ? `Selamat jalan-jalan, ${sir} ${S.player.name.split(' ')[0]}! Sapa pejalan kaki untuk tanya potensi pasar & opini mereka. Hasil survei tercatat di 📓.` : `Selamat datang, ${sir} ${S.player.name.split(' ')[0]}! Jalan dengan tombol arah (atau ketuk tujuan), dekati orang lalu tekan 💬 untuk bicara.`, until: performance.now() + 6500 };
  },
  close() {
    this.on = false; this.dlg = null;
    $('#walk').classList.remove('show'); document.body.classList.remove('walking');
    UI.refreshAll();
  },
  prop() { return P(this.pid); },

  go(mapId, entry) {
    entry = entry || 'start';
    if (entry.startsWith('villa:')) this.pid = entry.slice(6);
    if (mapId.startsWith('street:') && mapId.slice(7) === 'malioboro') mapId = 'tugu';
    const p = this.prop();
    if ((mapId === 'lobby' || mapId === 'garden') && !p) { this.close(); return; }
    this.map = mapId === 'lobby' ? makeLobby(p) : mapId === 'garden' ? makeGarden(p) : makeCityMap(mapId, entry);
    this.bgKey = null;
    const e = this.map.entries[entry] || this.map.entries.start;
    this.keys = {}; this.dir = null;
    this.player = { x: e.x, y: e.y, face: e.face, walking: false, look: ownerLook() };
    this.target = null;
    this.spawn();
    this.toastMap = { text: (this.map.icon || (mapId === 'lobby' ? '🛎️ ' : '🌿 ')) + this.map.name, until: performance.now() + 2400 };
    $('#w-note').style.display = this.map.city ? '' : 'none';
  },

  // ---------- NPC ----------
  spawn() {
    if (this.map.city) return this.spawnCity();
    const p = this.prop(), m = this.map, list = [];
    this.day = S.day;
    const rnd = mulberry32(hashStr(p.id + ':' + S.day + ':' + m.id));
    const tile = (x, y) => ({ x: x * TILE + 8, y: y * TILE + 12 });
    const add = (o) => { o.face = o.face || 'd'; o.walking = false; o.wait = rnd() * 2; list.push(o); };
    const pendingBids = new Set(S.decisions.filter(d => d.kind === 'complaint' && d.propId === p.id).map(d => d.bid));
    if (m.id === 'lobby') {
      const res = staffOf(p, 'resepsionis');
      res.slice(0, 2).forEach((s, i) => add({ kind: 'staff', s, ...tile(9 + i * 2, 3), home: true, face: 'd', r: 46 })); // bisa diajak bicara dari depan meja
      const mgr = staffOf(p, 'manager')[0]; if (mgr) add({ kind: 'staff', s: mgr, ...tile(11, 6), wander: [[5, 5, 11, 9]] });
      for (const role of ['marketing', 'revenue', 'cook', 'teknisi']) { const s = staffOf(p, role)[0]; if (s) add({ kind: 'staff', s, ...tile(3 + list.length % 6, 6), wander: [[1, 5, 12, 9]] }); }
      add({ kind: 'mentor', x: 4 * TILE + 8, y: 7 * TILE + 12, face: 'd', look: { skin: '#D9A07A', hair: '#BDBDBD', style: S.player.gender === 'F' ? 0 : 1, shirt: '#8D6E63', pants: '#4E342E', collar: '#FFFFFF' } });
      // tamu yang datang hari ini menunggu di depan meja
      const arr = p.bookings.filter(b => b.st === 'R' && b.arr === S.day && !b.cxl).slice(0, 4);
      arr.forEach((b, i) => add({ kind: 'arrival', b, x: (8 + i) * TILE + 8, y: 5 * TILE + 12 + (i % 2) * 6, face: 'u', bag: true }));
      // 1–2 tamu menginap bersantai di lobby
      const inh = p.bookings.filter(b => b.st === 'I');
      inh.filter((b, i) => i % 3 === 0).slice(0, 2).forEach(b => add({ kind: 'guest', b, ...tile(5 + Math.floor(rnd() * 5), 6 + Math.floor(rnd() * 3)), wander: [[4, 5, 10, 9]], alert: pendingBids.has(b.id) }));
    } else {
      staffOf(p, 'hk').slice(0, 3).forEach((s, i) => add({ kind: 'staff', s, ...tile(3 + i * 6, 6), wander: m.walkArea, broom: true }));
      const sec = staffOf(p, 'security')[0]; if (sec) add({ kind: 'staff', s: sec, ...tile(13, 14), home: true, face: 'd' });
      const tek = staffOf(p, 'teknisi')[0]; if (tek) add({ kind: 'staff', s: tek, ...tile(16, 12), wander: m.walkArea });
      const inh = p.bookings.filter(b => b.st === 'I');
      inh.slice(0, 9).forEach((b, i) => {
        const sl = m.slots.find(z => z.r.no === b.room);
        const pos = sl ? tile(sl.x0 + 2, sl.y0 + (sl.y0 === 1 ? 4 : 4)) : tile(3 + i * 2, 12);
        if (sl && sl.y0 === 7) pos.y = 12 * TILE + 12;
        add({ kind: 'guest', b, ...pos, wander: m.walkArea, alert: pendingBids.has(b.id) });
      });
      // tamu dengan komplain yang belum menginap di daftar (mis. baru check-in) tetap tampil
      for (const bid of pendingBids) if (!list.some(n => n.b && n.b.id === bid)) { const b = p.bookings.find(x => x.id === bid); if (b) add({ kind: 'guest', b, ...tile(11, 12), wander: m.walkArea, alert: true }); }
    }
    for (const n of list) {
      if (n.kind === 'staff') n.look = staffLook(n.s);
      if (n.kind === 'guest' || n.kind === 'arrival') n.look = lookFor(n.b.g.name + n.b.id, n.b.g);
    }
    this.npcs = list;
  },
  free(x, y) {
    const m = this.map, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return false;
    return !m.solid[ty * m.w + tx];
  },
  canStand(x, y, self) {
    if (!(this.free(x - 5, y) && this.free(x + 5, y) && this.free(x - 5, y - 4) && this.free(x + 5, y - 4))) return false;
    const ents = [this.player, ...this.npcs];
    for (const e of ents) if (e !== self && e && Math.abs(e.x - x) < 9 && Math.abs(e.y - y) < 6) return false;
    return true;
  },
  moveEnt(e, dx, dy) {
    let moved = false;
    if (dx && this.canStand(e.x + dx, e.y, e)) { e.x += dx; moved = true; }
    if (dy && this.canStand(e.x, e.y + dy, e)) { e.y += dy; moved = true; }
    return moved;
  },

  // ---------- loop ----------
  update(dt, t) {
    if (S.day !== this.day) { const px0 = this.player; this.spawn(); this.player = px0; }
    if (this.map.tick) this.map.tick(dt, t);
    const pl = this.player;
    let dx = 0, dy = 0;
    if (!this.dlg) {
      const k = this.keys, d = this.dir;
      if (k.ArrowLeft || k.a || d === 'l') dx -= 1;
      if (k.ArrowRight || k.d || d === 'r') dx += 1;
      if (k.ArrowUp || k.w || d === 'u') dy -= 1;
      if (k.ArrowDown || k.s || d === 'd') dy += 1;
      if (dx || dy) this.target = null;
      else if (this.target) {
        const tx = this.target.x - pl.x, ty = this.target.y - pl.y, dist = Math.hypot(tx, ty);
        if (dist < 3) { const ent = this.target.ent; this.target = null; if (ent) this.talkTo(ent); }
        else { dx = tx / dist; dy = ty / dist; if (Math.abs(dx) < 0.25) dx = 0; if (Math.abs(dy) < 0.25) dy = 0; }
      }
    }
    pl.walking = !!(dx || dy);
    if (pl.walking) {
      const n = Math.hypot(dx, dy) || 1, sp = WALK_SPEED * dt;
      const moved = this.moveEnt(pl, dx / n * sp, dy / n * sp);
      if (Math.abs(dx) > Math.abs(dy)) pl.face = dx < 0 ? 'l' : 'r'; else pl.face = dy < 0 ? 'u' : 'd';
      if (!moved && this.target) { const ent = this.target.ent; this.target = null; if (ent && this.dist(ent) < 30) this.talkTo(ent); }
      this.checkDoor();
    }
    // NPC berjalan santai
    for (const n of this.npcs) {
      if (n === this.talking) { n.walking = false; continue; }
      if (!n.wander) { n.walking = false; continue; }
      if (n.wait > 0) { n.wait -= dt; n.walking = false; continue; }
      if (!n.goal) {
        const a = n.wander[Math.floor(Math.random() * n.wander.length)];
        n.goal = { x: (a[0] + Math.random() * (a[2] - a[0] + 1)) * TILE, y: (a[1] + Math.random() * (a[3] - a[1] + 1)) * TILE + 10 };
      }
      const gx = n.goal.x - n.x, gy = n.goal.y - n.y, dd = Math.hypot(gx, gy);
      if (dd < 2) { n.goal = null; n.wait = 1.5 + Math.random() * 4; n.walking = false; continue; }
      const sp = WALK_SPEED * 0.55 * dt;
      const ok = this.moveEnt(n, Math.abs(gx) > 1 ? Math.sign(gx) * sp : 0, Math.abs(gy) > 1 ? Math.sign(gy) * sp : 0);
      n.walking = ok;
      if (Math.abs(gx) > Math.abs(gy)) n.face = gx < 0 ? 'l' : 'r'; else n.face = gy < 0 ? 'u' : 'd';
      if (!ok) { n.goal = null; n.wait = 0.6 + Math.random(); }
    }
    // siapa yang bisa diajak bicara
    let best = null, bd = Infinity;
    for (const e of [...this.npcs, ...this.map.objs]) { const d0 = this.dist(e); if (d0 < (e.r || 26) && d0 < bd) { bd = d0; best = e; } }
    this.near = best;
    $('#w-act').classList.toggle('hot', !!best && !this.dlg);
  },
  dist(e) { return Math.hypot(e.x - this.player.x, (e.y - this.player.y) * 1.3); },
  checkDoor() {
    const pl = this.player, m = this.map;
    if (m.id === 'lobby' && pl.y > 10 * TILE + 2) this.go('garden', 'fromLobby');
    else if (m.id === 'lobby' && pl.x < 8) this.go('street:' + this.prop().district, 'villa:' + this.pid);
    else if (m.id === 'garden' && pl.y > (m.h - 1) * TILE + 4) this.go('lobby', 'fromGarden');
    else if (m.exits) for (const x of m.exits) if (x.test(pl)) { this.go(x.to, x.entry); break; }
  },

  resize() {
    if (!this.cv) return;
    const r = this.cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    this.cv.width = Math.round(r.width * dpr); this.cv.height = Math.round(r.height * dpr);
    this.k = Math.max(2, Math.round(Math.min(r.width / 200, r.height / 170) * dpr));
    this.cw = r.width; this.ch = r.height; this.dpr = dpr;
  },
  render(t) {
    if (!this.on) return;
    const dt = Math.min(0.05, (t - (this.last || t)) / 1000); this.last = t;
    this.update(dt, t);
    const g = this.g, k = this.k, m = this.map;
    const VW = this.cv.width / k, VH = this.cv.height / k, MW = m.w * TILE, MH = m.h * TILE;
    let cx = this.player.x - VW / 2, cy = this.player.y - 12 - VH / 2;
    cx = MW <= VW ? (MW - VW) / 2 : clamp(cx, 0, MW - VW);
    cy = MH <= VH ? (MH - VH) / 2 : clamp(cy, 0, MH - VH);
    cx = Math.round(cx); cy = Math.round(cy);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false;
    g.fillStyle = m.fill || (m.id === 'lobby' ? '#3B2A20' : '#5DA24E'); g.fillRect(0, 0, this.cv.width, this.cv.height);
    g.setTransform(k, 0, 0, k, -cx * k, -cy * k);
    // latar (dicache per peta)
    const key = m.id + ':' + (m.city ? m.key : this.pid) + ':' + (m.n || 0);
    if (this.bgKey !== key) {
      const BS = 3, c = document.createElement('canvas'); c.width = MW * BS; c.height = MH * BS;   // latar 3× agar teks papan tajam
      const cg = c.getContext('2d'); cg.imageSmoothingEnabled = false; cg.scale(BS, BS); m.bg(cg);
      this.bgCanvas = c; this.bgKey = key;
    }
    g.drawImage(this.bgCanvas, 0, 0, MW, MH);
    // objek + karakter, urut berdasarkan y
    const items = m.furn.map(f => ({ y: f.y, draw: f.draw }));
    const pl = this.player;
    items.push({ y: pl.y, draw: (gg, tt) => chibi(gg, pl.x, pl.y, pl.look, tt, pl.face, pl.walking) });
    for (const n of this.npcs) items.push({ y: n.y, draw: (gg, tt) => this.drawNpc(gg, n, tt) });
    if (m.movers) for (const v of m.movers) items.push({ y: v.y, draw: (gg, tt) => v.draw(gg, tt) });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw(g, t);
    // suasana waktu di luar ruangan (lobi tetap terang)
    if (m.id !== 'lobby') {
      const ML = Mood.light(Mood.hour(t));
      g.setTransform(1, 0, 0, 1, 0, 0);
      Mood.apply(g, 0, 0, this.cv.width, this.cv.height, ML, 0.85);
      g.setTransform(k, 0, 0, k, -cx * k, -cy * k);
      if (ML.night > 0.05) {
        for (const f of m.furn) if (f.lamp) Mood.glow(g, f.lamp[0], f.lamp[1], f.lamp[2] || 30, ML);
        Mood.glow(g, pl.x, pl.y - 10, 40, ML, '255,235,190');
      }
    }
    // overlay tajam (gelembung & label) di koordinat layar
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const sx = x => (x - cx) * k / this.dpr, sy = y => (y - cy) * k / this.dpr;
    for (const n of this.npcs) {
      const ic = n.alert ? '❗' : n.kind === 'arrival' ? '🛎️' : n.kind === 'walker' && !this.chatted['w:' + n.pid] && n.icon && this.dist(n) < 150 ? n.icon : null;
      if (ic) drawBubble(g, sx(n.x), sy(n.y - 27), ic, t, n.alert ? '#FFE3E0' : '#FFF9EC');
    }
    if (this.near && !this.dlg) {
      const e = this.near;
      const lbl = e.label || (e.kind === 'mentor' ? 'Mentor' : e.s ? e.s.name.split(' ')[0] : e.b ? e.b.g.name.split(' ')[0] : e.per ? e.per.short : '');
      drawBubble(g, sx(e.x), sy(e.y - (e.label ? 14 : 30)), '💬 ' + lbl, t, '#FFFFFF');
    }
    if (this.target && !this.target.ent) { const ax = sx(this.target.x), ay = sy(this.target.y); g.strokeStyle = '#FFC23D'; g.lineWidth = 2; g.beginPath(); g.ellipse(ax, ay, 7, 3, 0, 0, 7); g.stroke(); }
    // info atas
    const tip = (this.toastMap && t < this.toastMap.until) ? this.toastMap.text : null;
    if (tip) {
      g.font = 'bold 15px "Baloo 2", Nunito, sans-serif'; const tw = g.measureText(tip).width + 24;
      g.fillStyle = 'rgba(255,249,236,.95)'; g.strokeStyle = LINE; g.lineWidth = 2.5; rr(g, this.cw / 2 - tw / 2, 58, tw, 30, 15); g.fill(); g.stroke();
      g.fillStyle = LINE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tip, this.cw / 2, 74);
    }
    if (this.hello && t < this.hello.until && !this.dlg) $('#w-hint').textContent = this.hello.text;
    else $('#w-hint').textContent = '';
  },
  drawNpc(g, n, t) {
    if (n.kind === 'mentor') { chibi(g, n.x, n.y, n.look, t, n.face, false, { wave: this.near === n }); return; }
    if (n.kind === 'walker') { if (n.prop) n.prop(g, n, t); chibi(g, n.x, n.y, n.look, t, n.face, n.walking, { bag: n.bag, bagCol: n.bagCol, sit: n.sit }); return; }
    const sad = n.kind === 'staff' ? n.s.morale < 35 : n.b && n.alert;
    chibi(g, n.x, n.y, n.look, t, n.face, n.walking, { bag: n.bag, broom: n.broom && !n.walking, sad, bagCol: SHIRT[(n.b ? n.b.id : 0) % SHIRT.length] });
  },

  // ---------- input ----------
  bind() {
    this.bound = true;
    window.addEventListener('keydown', e => {
      if (!this.on || e.target.matches('input,select,textarea')) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'].includes(k)) { this.keys[k] = true; e.preventDefault(); e.stopPropagation(); }
      if (k === ' ' || k === 'Enter' || k === 'e') { e.preventDefault(); e.stopPropagation(); this.action(); }
      if (k === 'Escape') { e.stopPropagation(); if (this.dlg) this.endDlg(); else this.close(); }
    }, true);
    window.addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.keys[k] = false; });
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('blur', () => { this.keys = {}; this.dir = null; });
    // d-pad
    document.querySelectorAll('#w-pad [data-dir]').forEach(b => {
      const on = e => { e.preventDefault(); this.dir = b.dataset.dir; b.classList.add('on'); };
      const off = e => { e.preventDefault(); if (this.dir === b.dataset.dir) this.dir = null; b.classList.remove('on'); };
      b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointerleave', off); b.addEventListener('pointercancel', off);
    });
    $('#w-act').addEventListener('click', e => { e.preventDefault(); this.action(); });
    $('#w-x').addEventListener('click', () => this.close());
    $('#w-note').addEventListener('click', e => { e.preventDefault(); if (!this.dlg) this.showSurvey(); });
    $('#wdlg').addEventListener('click', e => { if (!e.target.closest('button')) this.advance(); });
    // ketuk peta: jalan ke titik / ke orang
    this.cv.addEventListener('pointerdown', e => {
      if (this.dlg) { this.advance(); return; }
      const r = this.cv.getBoundingClientRect(), k = this.k / this.dpr, m = this.map;
      const VW = this.cv.width / this.k, VH = this.cv.height / this.k, MW = m.w * TILE, MH = m.h * TILE;
      let cx = this.player.x - VW / 2, cy = this.player.y - 12 - VH / 2;
      cx = Math.round(MW <= VW ? (MW - VW) / 2 : clamp(cx, 0, MW - VW)); cy = Math.round(MH <= VH ? (MH - VH) / 2 : clamp(cy, 0, MH - VH));
      const wx = (e.clientX - r.left) / k + cx, wy = (e.clientY - r.top) / k + cy;
      const hit = [...this.npcs, ...m.objs].find(n => Math.abs(n.x - wx) < 10 && wy > n.y - (n.label ? 18 : 28) && wy < n.y + 6);
      if (hit) { if (this.dist(hit) < 28) this.talkTo(hit); else this.target = { x: hit.x + (this.player.x < hit.x ? -12 : 12), y: hit.y + 2, ent: hit }; }
      else this.target = { x: wx, y: wy };
    });
  },
  action() {
    if (this.dlg) { this.advance(); return; }
    if (this.near) this.talkTo(this.near);
  },
  talkTo(e) {
    if (e.door) { this.go(e.door, e.entry); return; }
    // saling berhadapan
    const pl = this.player;
    if (Math.abs(e.x - pl.x) > Math.abs(e.y - pl.y)) { pl.face = e.x < pl.x ? 'l' : 'r'; } else pl.face = e.y < pl.y ? 'u' : 'd';
    if (e.kind) { this.talking = e; if (!e.home || e.kind !== 'staff') e.face = { l: 'r', r: 'l', u: 'd', d: 'u' }[pl.face]; }
    if (e.talk) return e.talk();
    if (e.kind === 'mentor') return this.talkMentor();
    if (e.kind === 'staff') return this.talkStaff(e.s, e);
    if (e.kind === 'guest') return this.talkGuest(e.b, e);
    if (e.kind === 'arrival') return this.talkArrival(e.b, e);
    if (e.kind === 'walker') return this.talkWalker(e);
  },

  // ---------- dialog ----------
  // pages: [{who:{name, look|emoji}, text, choices:[{t, fn}]}]
  say(pages) { this.dlg = { pages: Array.isArray(pages) ? pages : [pages], i: 0, shown: 0, t0: performance.now() }; this.renderDlg(); },
  advance() {
    const d = this.dlg; if (!d) return;
    const pg = d.pages[d.i];
    if (d.shown < pg.text.length) { d.shown = pg.text.length; this.renderDlg(true); return; }
    if (pg.choices && pg.choices.length) return;
    if (d.i < d.pages.length - 1) { d.i++; d.shown = 0; d.t0 = performance.now(); this.renderDlg(); } else this.endDlg();
  },
  endDlg() { this.dlg = null; this.talking = null; this.renderDlg(); },
  renderDlg(full) {
    const box = $('#wdlg');
    const d = this.dlg;
    box.classList.toggle('show', !!d);
    $('#w-pad').classList.toggle('hide', !!d);
    if (!d) return;
    const pg = d.pages[d.i];
    $('#wd-name').textContent = pg.who.name;
    const pc = $('#wd-face'), g = pc.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pc.width, pc.height); g.imageSmoothingEnabled = false;
    if (pg.who.look) { g.setTransform(4, 0, 0, 4, 0, 0); chibi(g, 10, 30, pg.who.look, 0, 'd', false, { sad: pg.who.sad }); }
    else { g.font = '44px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(pg.who.emoji || '💬', pc.width / 2, pc.height / 2 + 2); }
    clearInterval(this._tw);
    const txt = $('#wd-text'), ch = $('#wd-ch');
    ch.innerHTML = '';
    const showChoices = () => {
      if (!pg.choices) { $('#wd-more').style.visibility = 'visible'; return; }
      $('#wd-more').style.visibility = 'hidden';
      ch.innerHTML = pg.choices.map((c, i) => `<button class="btn sm ${c.ghost ? 'ghost' : ''}" data-i="${i}" ${c.disabled ? 'disabled title="' + esc(c.why || '') + '"' : ''}>${esc(c.t)}${c.disabled ? ' 🔒' : ''}</button>`).join('');
      ch.querySelectorAll('button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const c = pg.choices[+b.dataset.i]; if (c && !c.disabled) { const r = c.fn ? c.fn() : null; if (!r) { if (this.dlg && this.dlg.pages[this.dlg.i] === pg) this.endDlg(); } } }));
    };
    $('#wd-more').style.visibility = 'hidden';
    if (full || d.shown >= pg.text.length) { d.shown = pg.text.length; txt.textContent = pg.text; showChoices(); return; }
    this._tw = setInterval(() => {
      if (!this.dlg || this.dlg.pages[this.dlg.i] !== pg) { clearInterval(this._tw); return; }
      d.shown = Math.min(pg.text.length, d.shown + 2);
      txt.textContent = pg.text.slice(0, d.shown);
      if (d.shown >= pg.text.length) { clearInterval(this._tw); showChoices(); }
    }, 22);
  },
  me() { return { name: S.player.name, look: ownerLook() }; },
  sir() { return S.player.gender === 'F' ? 'Bu' : 'Pak'; },
  first() { return S.player.name.split(' ')[0]; },

  // ---------- isi percakapan ----------
  today(p) {
    const arr = p.bookings.filter(b => b.st === 'R' && b.arr === S.day && !b.cxl).length;
    const dep = p.bookings.filter(b => b.st === 'I' && b.arr + b.n === S.day).length;
    const inh = p.bookings.filter(b => b.st === 'I').length;
    const c = { VC: 0, VD: 0, OC: 0, OOO: 0, BUILD: 0 }; for (const r of p.rooms) c[r.st]++;
    return { arr, dep, inh, c, sell: sellableRooms(p).length };
  },
  talkStaff(s, ent) {
    const p = this.prop(), who = { name: s.name + ' · ' + STAFF_ROLES[s.role].name, look: ent.look, sad: s.morale < 35 };
    const sir = this.sir(), nm = this.first(), T = this.today(p);
    const mood = s.morale >= 70 ? `Selamat ${this.timeWord()}, ${sir} ${nm}! 😄 Hari ini semangat sekali!` : s.morale >= 40 ? `Eh, ${sir} ${nm}. Selamat ${this.timeWord()}.` : `…${sir} ${nm}. Maaf, saya agak capek. Kerjaannya banyak, gajinya pas-pasan…`;
    let report = '';
    switch (s.role) {
      case 'resepsionis': report = `Hari ini ${T.arr} tamu dijadwalkan check-in dan ${T.dep} check-out. Tamu menginap ${T.inh} kamar dari ${T.sell}. Kamar siap jual (VC): ${T.c.VC}.${T.c.VD ? ` Masih ada ${T.c.VD} kamar kotor (VD).` : ''}`; break;
      case 'hk': { const vd = p.rooms.filter(r => r.st === 'VD').map(r => r.no); report = vd.length ? `Kamar kotor: ${vd.join(', ')}. Saya kerjakan habis ini ya, ${sir}.` : `Semua kamar sudah bersih, ${sir}! ✨ Tinggal cek handuk & amenities.`; if (staffOf(p, 'hk').length * 8 < T.inh + T.dep) report += ' Tapi jujur, kamarnya kebanyakan untuk kami. Butuh tambahan orang.'; break; }
      case 'security': report = p.lostRecent ? 'Kemarin sempat ada laporan barang tamu hilang. Saya perketat patroli malam.' : 'Aman terkendali, ' + sir + '. Parkiran rapi, gerbang terkunci tiap malam.'; break;
      case 'manager': report = `Rating kita sekarang ⭐ ${propRating(p).toFixed(2)} dari ${p.ratingCount} ulasan. Komplain tamu saya tangani langsung.`; break;
      case 'marketing': report = `Konten IG/TikTok minggu ini lumayan, ${sir}. Booking langsung (tanpa komisi OTA) bulan ini: ${p.ledger.byCh && p.ledger.byCh.direct ? p.ledger.byCh.direct : 'lumayan'}.`; break;
      case 'revenue': report = `Harga Standard sekarang ${fmtS(p.prices.standard)}, harga wajar pasar ±${fmtS(fairPrice(p, 'standard'))}. Weekend saya naikkan ${p.weekendPct}%.`; break;
      case 'cook': report = p.facilities.breakfast ? 'Sarapan pagi ini nasi goreng & omelet, tamu suka!' : `Kalau ada sarapan, tamu keluarga pasti senang, ${sir}.`; break;
      case 'teknisi': { const ooo = p.rooms.filter(r => r.st === 'OOO').map(r => r.no); report = ooo.length ? `Kamar ${ooo.join(', ')} sedang saya perbaiki.` : 'AC, air panas, listrik semua normal. 👍'; break; }
      default: report = 'Siap, ' + sir + '!';
    }
    const cheered = s.cheer === S.day;
    this.say([
      { who, text: mood },
      { who, text: report, choices: [
        { t: '💪 Beri semangat', disabled: cheered, why: 'Sudah hari ini', fn: () => {
          s.cheer = S.day; s.morale = clamp(s.morale + 3, 0, 100);
          this.say({ who: { ...who, sad: false }, text: s.morale >= 60 ? `Terima kasih, ${sir}! Siap kerja lebih baik! 🙌 (moral +3)` : `Terima kasih sudah peduli, ${sir}. Tapi kalau bisa, gaji kami dinaikkan… 🙏 (moral +3)` });
          return true;
        } },
        { t: '💰 Soal gaji', fn: () => { this.say({ who, text: `Gaji saya ${fmtS(salaryOf(s))}/bulan, level ${SALARY_LEVELS[s.level].name}. Moral saya ${Math.round(s.morale)}/100.${s.level === 'hemat' ? ' Kalau naik level, saya makin betah.' : ''}`, choices: [{ t: 'Atur gaji staf', fn: () => { this.close(); UI.openModal({ kind: 'prop', pid: p.id, tab: 'staf' }); return true; } }, { t: 'Nanti saja', ghost: true }] }); return true; } },
        { t: '👋 Sampai nanti', ghost: true },
      ] },
    ]);
  },
  timeWord() { const h = new Date().getHours(); return h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18 ? 'sore' : 'malam'; },
  guestMood(b) {
    const serv = b.servN ? b.serv / b.servN : 0.8, clean = b.cleanN ? b.clean / b.cleanN : 0.8;
    return { serv, clean, score: (serv + clean) / 2 + b.adj * 0.2 };
  },
  talkGuest(b, ent) {
    const p = this.prop(), g = b.g, who = { name: g.name + (g.foreign ? ' · ' + g.origin : ' · ' + g.origin), look: ent.look };
    const dec = S.decisions.find(d => d.kind === 'complaint' && d.propId === p.id && d.bid === b.id);
    if (dec) {
      const opts = dec.options.map((o0, i) => { const o = { ...o0, ...optionAvail(p, o0) }; return { t: o.t, disabled: o.ok === false, why: o.why, fn: () => { resolveDecision(dec, i, false); ent.alert = false; this.say({ who: { ...who, sad: false }, text: o0.sat > 0.15 ? 'Wah, terima kasih banyak sudah turun tangan langsung! 🙏' : o0.sat > 0 ? 'Baik, terima kasih.' : 'Hmm… ya sudahlah.' }); UI.refreshAll(); return true; } }; });
      this.say([{ who: { ...who, sad: true }, text: g.foreign ? `Excuse me… ${dec.text}` : `Permisi, ${this.sir()}… ${dec.text}` }, { who: this.me(), text: 'Apa yang sebaiknya saya lakukan?', choices: opts }]);
      return;
    }
    const nights = S.day - b.arr, left = b.arr + b.n - S.day;
    const segLine = { keluarga: 'Anak-anak senang sekali main di sini!', pasangan: 'Suasananya romantis, cocok buat kami berdua. 💕', backpacker: 'Lumayan buat istirahat sebelum jalan lagi besok.', bisnis: 'WiFi-nya penting buat kerja saya.' }[g.seg] || '';
    const greet = g.foreign ? `Hello! I'm ${g.name.split(' ')[0]} from ${g.origin}. ${segLine ? '(' + segLine + ')' : ''}` : `Halo, ${this.sir()}! Saya ${g.name.split(' ')[0]} dari ${g.origin}. ${segLine}`;
    const m = this.guestMood(b);
    const asked = this.chatted[p.id + ':' + b.id];
    this.say([
      { who, text: greet },
      { who, text: `Ini malam ke-${nights + 1} saya di kamar ${b.room}${left > 0 ? `, masih ${left} malam lagi` : ', hari ini check-out'}.`, choices: [
        { t: '🙂 Tanya kesan menginap', fn: () => {
          const lines = [];
          if (m.clean > 0.85) lines.push('Kamarnya bersih sekali!'); else if (m.clean < 0.65) lines.push('Jujur, kamarnya kurang bersih…');
          if (m.serv > 0.85) lines.push('Pelayanannya ramah.'); else if (m.serv < 0.65) lines.push('Tadi sempat lama menunggu di resepsionis.');
          if (p.concept === 'private') lines.push('Private pool-nya juara! 🏊');
          if (!lines.length) lines.push('Sejauh ini oke kok.');
          if (!asked) { this.chatted[p.id + ':' + b.id] = true; b.adj += 0.05; }
          this.say({ who: { ...who, sad: m.score < 0.65 }, text: lines.join(' ') + (asked ? '' : ` Senang owner-nya mau menyapa langsung. 😊`) });
          return true;
        } },
        { t: '🎁 Tawarkan bantuan', fn: () => { this.say({ who, text: m.score < 0.7 ? 'Kalau bisa, tolong kamar saya dirapikan lagi ya.' : 'Tidak usah, sudah nyaman. Terima kasih!' }); return true; } },
        { t: '👋 Selamat berlibur', ghost: true },
      ] },
    ]);
  },
  talkArrival(b, ent) {
    const p = this.prop(), g = b.g, who = { name: g.name + ' · tamu baru', look: ent.look };
    const hasRes = staffOf(p, 'resepsionis').length > 0;
    const pages = [{ who, text: g.foreign ? `Hi! I have a booking for tonight, ${b.n} night(s), ${unitName(p, b.rtype)} room.` : `Selamat ${this.timeWord()}! Saya ada booking ${b.n} malam, kamar ${unitName(p, b.rtype)}, lewat ${b.ch === 'direct' ? 'WA langsung' : (CHANNELS[b.ch] || {}).name || b.ch}.` }];
    if (hasRes) pages.push({ who: { name: staffOf(p, 'resepsionis')[0].name, look: staffLook(staffOf(p, 'resepsionis')[0]) }, text: `Biar saya yang urus check-in-nya, ${this.sir()}. 🙂` });
    else pages.push({ who: this.me(), text: 'Belum ada resepsionis — aku sendiri yang check-in.', choices: [
      { t: '🛎️ Check-in tamu', fn: () => { const r = manualCheckIn(p, b.id); if (r.ok) { this.npcs = this.npcs.filter(n => n !== ent); this.say({ who, text: `Terima kasih! Kamar ${b.room}, ya? Asyik! 🧳` }); UI.refreshAll(); } else this.say({ who: this.me(), text: r.msg || 'Belum bisa check-in sekarang.' }); return true; } },
      { t: 'Nanti dulu', ghost: true },
    ] });
    this.say(pages);
  },
  talkMentor() {
    const tip = mentorTip(), last = S.reports[S.reports.length - 1];
    const strip = h => String(h).replace(/<[^>]+>/g, '');
    const who = { name: 'Mentor Loonars', look: this.npcs.find(n => n.kind === 'mentor').look };
    const pages = [{ who, text: `Halo, ${this.first()}. ${strip(tip.title)}.` }, { who, text: strip(tip.text) }];
    if (last && last.lessons && last.lessons.length) pages.push({ who, text: 'Catatan dari laporan bulan lalu: ' + last.lessons[0], choices: [{ t: '📊 Buka laporan', fn: () => { this.close(); UI.openModal({ kind: 'report', co: last }); return true; } }, { t: 'Terima kasih!', ghost: true }] });
    this.say(pages);
  },
  talkBoard(p) {
    const T = this.today(p), L = p.ledger, m = companyMetrics();
    this.say([{ who: { name: 'Papan laporan', emoji: '📋' }, text: `${fmtDate(S.day)} — Okupansi bulan ini ${L.avail ? pct(L.sold / L.avail) : '-'}, pendapatan kotor ${fmtS(L.gross + L.extra)}. Hari ini: ${T.arr} datang, ${T.dep} pulang, ${T.inh} kamar terisi.` },
      { who: { name: 'Papan laporan', emoji: '📋' }, text: `Rating ⭐ ${propRating(p).toFixed(2)} (${p.ratingCount} ulasan). Kas perusahaan ${fmtS(S.cash)}, valuasi ${fmtS(m.valuation)}.`, choices: [{ t: '📊 Kelola properti', fn: () => { this.close(); UI.openModal({ kind: 'prop', pid: p.id, tab: 'ringkasan' }); return true; } }, { t: 'Tutup', ghost: true }] }]);
  },
  talkBrochure(p) {
    const otas = OTA_KEYS.filter(k => p.channels[k]).map(k => CHANNELS[k].name);
    this.say({ who: { name: 'Rak brosur', emoji: '📚' }, text: `Brosur ${p.name}: harga mulai ${fmtS(p.prices.standard)}/malam. ${otas.length ? 'Tersedia di ' + otas.join(', ') + '.' : 'Belum tayang di OTA mana pun.'}${p.concept === 'private' ? ' Setiap kamar punya private pool.' : ''}` });
  },
  talkRoom(p, r) {
    const who = { name: 'Kamar ' + r.no + ' · ' + unitName(p, r.type), emoji: '🚪' };
    const b = p.bookings.find(x => x.st === 'I' && x.room === r.no);
    const txt = { VC: 'Kamar bersih & siap dijual (VC).', VD: 'Kamar kotor (VD) — perlu dibersihkan sebelum dijual lagi.', OC: `Terisi (OC)${b ? ' oleh ' + b.g.name : ''}. Jangan diganggu. 🤫`, OOO: 'Sedang rusak/perbaikan (OOO).', BUILD: `Masih dibangun, ${r.daysLeft} hari lagi.` }[r.st];
    const ch = r.st === 'VD' ? [{ t: '🧹 Bersihkan sendiri', fn: () => { const res = manualClean(p, r.no); this.say({ who, text: res.ok ? 'Kamar sekarang bersih (VC). Keringat owner! 💦' : (res.msg || 'Belum bisa.') }); UI.refreshAll(); return true; } }, { t: 'Biarkan HK', ghost: true }] : null;
    this.say({ who, text: `${txt} Kondisi bangunan ${pct(r.cond)}.${r.pool ? ' Private pool-nya jernih.' : ''}`, choices: ch });
  },
};
window.Walk = Walk;
