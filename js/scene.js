// =====================================================================
// Scene villa bergaya game farming retro: piksel tampak atas, rumput
// berpetak, jalan tanah, pagar kayu, pondok kamar dengan private pool.
// Dunia digambar di kanvas resolusi rendah lalu diperbesar tanpa
// smoothing; label & gelembung digambar tajam di atasnya.
// =====================================================================

const SKIN = ['#F6D1B1', '#EDBB94', '#D9A07A', '#B97E58', '#FBE0C8', '#8E5B3C'];
const HAIR = ['#2B1D14', '#4A2E1E', '#1A1A1A', '#6B4226', '#3B2A20'];
const HAIR_FR = ['#E8C26A', '#C98B4B', '#8A5A2B', '#D9B26F', '#2B1D14'];
const SHIRT = ['#FF8A80', '#4DB2F0', '#FFC23D', '#A77BE0', '#5DBB4A', '#FF7EB6', '#26C6DA', '#FFA94D', '#7986CB', '#F06292'];
const PANTS = ['#3E4A61', '#5A4636', '#2F3B52', '#6B5B4B', '#37474F'];

function pick2(r, a) { return a[Math.floor(r() * a.length)]; }
function lookFor(seed, guest) {
  const r = mulberry32(hashStr(String(seed)));
  const fem = r() < 0.5;
  const fr = guest && guest.foreign;
  return {
    skin: fr ? pick2(r, ['#FBE0C8', '#F6D1B1', '#EDBB94', '#8E5B3C']) : pick2(r, SKIN.slice(0, 5)),
    hair: fr ? pick2(r, HAIR_FR) : pick2(r, HAIR),
    style: fem ? (!fr && r() < 0.4 ? 2 : 1) : 0,
    shirt: pick2(r, SHIRT), pants: pick2(r, PANTS),
    hijab: pick2(r, ['#F48FB1', '#90CAF9', '#FFE082', '#CE93D8', '#A5D6A7', '#BCAAA4']),
  };
}
const UNIFORM = {
  resepsionis: { skin: '#EDBB94', hair: '#2B1D14', style: 1, shirt: '#3C8C2E', pants: '#2F3B52', hijab: '#3C8C2E' },
  hk: { skin: '#D9A07A', hair: '#2B1D14', style: 2, shirt: '#A77BE0', pants: '#5E4B8B', hijab: '#7E57C2', apron: true },
  security: { skin: '#B97E58', hair: '#1A1A1A', style: 0, shirt: '#2C3E73', pants: '#1F2A4D', cap: '#1F2A4D' },
};
function playerLook() {
  return S.player.gender === 'F' ? { skin: '#F6D1B1', hair: '#3B2A20', style: 1, shirt: '#FFC23D', pants: '#3E4A61' } : { skin: '#EDBB94', hair: '#2B1D14', style: 0, shirt: '#FFC23D', pants: '#3E4A61' };
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LINE = '#4A3426';
const PO = '#3B2A20'; // garis piksel

function drawBubble(g, x, y, text, t, col) {
  const b = Math.round(Math.sin(t / 250 + x) * 1.5);
  g.save();
  g.font = 'bold 13px Nunito,"Baloo 2","Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const w = Math.max(22, g.measureText(text).width + 10);
  g.fillStyle = col || '#FFFFFF'; g.strokeStyle = LINE; g.lineWidth = 2;
  g.fillRect(x - w / 2, y - 22 + b, w, 19); g.strokeRect(x - w / 2, y - 22 + b, w, 19);
  g.beginPath(); g.moveTo(x - 4, y - 3 + b); g.lineTo(x, y + 2 + b); g.lineTo(x + 4, y - 3 + b); g.fill(); g.stroke();
  g.fillRect(x - 3, y - 4 + b, 6, 2);
  g.fillStyle = LINE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y - 12 + b);
  g.restore();
  return { x: x - w / 2, y: y - 22, w, h: 24 };
}

// ---------- piksel ----------
function px(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); }

// Karakter piksel 10×16. (x,y) = titik kaki. face: d/u/l/r
function pixPerson(g, x, y, L, t, o = {}) {
  const fr = o.walking ? Math.floor(t / 150) % 2 : 0;
  const X = Math.round(x) - 5, Y = Math.round(y) - 16 - (o.walking ? fr : 0);
  const face = o.face || 'd';
  px(g, X + 1, Math.round(y) - 1, 8, 2, 'rgba(0,0,0,.22)');
  // kaki
  px(g, X + 2, Y + 12, 3, fr ? 3 : 4, L.pants); px(g, X + 5, Y + 12, 3, fr ? 4 : 3, L.pants);
  px(g, X + 2, Y + (fr ? 15 : 16) - 1, 3, 1, PO); px(g, X + 5, Y + (fr ? 16 : 15) - 1, 3, 1, PO);
  // badan
  px(g, X, Y + 8, 10, 5, PO); px(g, X + 1, Y + 8, 8, 4, L.shirt);
  if (L.apron) px(g, X + 3, Y + 9, 4, 3, '#FFFFFF');
  const sw = o.sweep ? Math.floor(t / 160) % 2 : 0;
  px(g, X - 1, Y + 9 + (o.walking ? fr : 0), 1, 3, L.skin); px(g, X + 10, Y + 9 + (o.walking ? 1 - fr : sw), 1, 3, L.skin);
  // kepala
  px(g, X + 1, Y, 8, 1, PO); px(g, X, Y + 1, 1, 7, PO); px(g, X + 9, Y + 1, 1, 7, PO);
  px(g, X + 1, Y + 1, 8, 7, L.skin);
  if (L.style === 2) { px(g, X, Y, 10, 9, L.hijab); px(g, X, Y, 10, 1, PO); if (face !== 'u') px(g, X + 2, Y + 2, 6, 5, L.skin); }
  else {
    px(g, X + 1, Y + 1, 8, 2, L.hair); px(g, X + 1, Y + 3, 1, L.style === 1 ? 6 : 2, L.hair); px(g, X + 8, Y + 3, 1, L.style === 1 ? 6 : 2, L.hair);
    if (L.style === 1) { px(g, X, Y + 3, 1, 6, L.hair); px(g, X + 9, Y + 3, 1, 6, L.hair); }
    if (face === 'u') px(g, X + 1, Y + 1, 8, 7, L.hair);
  }
  if (L.cap) { px(g, X, Y, 10, 3, L.cap); px(g, face === 'l' ? X - 2 : X + 6, Y + 2, 6, 1, L.cap); }
  if (face !== 'u') {
    if (o.sleep) { px(g, X + 2, Y + 5, 2, 1, PO); px(g, X + 6, Y + 5, 2, 1, PO); }
    else if (face === 'l') px(g, X + 2, Y + 4, 1, 2, PO);
    else if (face === 'r') px(g, X + 7, Y + 4, 1, 2, PO);
    else { px(g, X + 3, Y + 4, 1, 2, PO); px(g, X + 6, Y + 4, 1, 2, PO); px(g, X + 2, Y + 6, 1, 1, '#F48FB1'); px(g, X + 7, Y + 6, 1, 1, '#F48FB1'); }
  }
  if (o.bag) { const bx = face === 'l' ? X - 5 : X + 11; px(g, bx, Y + 10, 4, 5, PO); px(g, bx + 1, Y + 11, 2, 3, o.bagCol || '#FF8A80'); px(g, bx + 1, Y + 9, 2, 1, PO); }
  if (o.sweep) { const bx = X + 11 + sw; px(g, bx, Y + 7, 1, 8, '#8D6E63'); px(g, bx - 1, Y + 14, 3, 2, '#E8B84A'); }
}

function pixTree(g, x, y, s = 1) {
  px(g, x - 1, y, 3, 5 * s, '#7A4E2D');
  const r = 6 * s;
  g.fillStyle = PO; g.beginPath(); g.arc(x, y - r + 2, r + 1, 0, 7); g.fill();
  g.fillStyle = '#3E8E3A'; g.beginPath(); g.arc(x, y - r + 2, r, 0, 7); g.fill();
  g.fillStyle = '#58AE45'; g.beginPath(); g.arc(x - 1, y - r + 1, r - 2, 0, 7); g.fill();
  px(g, x - 3, y - r - 1, 2, 2, '#86D16A');
}

const Scene = {
  canvas: null, g: null, wc: null, wg: null, bg: null, bgKey: '', pid: null, W: 0, H: 0, dpr: 1, L: null,
  prev: null, walkers: [], hk: [], hits: [], lastT: 0, queueBids: [], flies: [],

  attach(canvas, pid) {
    if (this.pid !== pid) { this.prev = null; this.walkers = []; this.hk = []; this.pid = pid; }
    this.canvas = canvas; this.g = canvas.getContext('2d');
    if (!this.wc) { this.wc = document.createElement('canvas'); this.wg = this.wc.getContext('2d'); }
    if (!this.flies.length) for (let i = 0; i < 3; i++) this.flies.push({ x: Math.random() * 300, y: 30 + Math.random() * 200, v: 8 + Math.random() * 8, c: pick(['#FFFFFF', '#FFE27A', '#FF9FC4']) });
    canvas.onclick = e => this.onTap(e);
    this.resize(true);
  },
  active() { return this.canvas && document.body.contains(this.canvas) && UI.modal && UI.modal.kind === 'prop' && UI.modal.pid === this.pid; },

  layout(p, W) {
    const n = p.rooms.length;
    const k = W >= 900 && n <= 10 ? 3 : 2;
    const ww = Math.floor(W / k);
    const perRow = clamp(Math.floor((ww - 30) / 44), 1, n > 10 ? 10 : 5);
    const rows = Math.max(1, Math.ceil(n / perRow));
    const top = 18, poolH = 22, rowH = poolH + 34 + 14;
    const yardTop = top + rows * rowH + 4;
    const yardPathY = yardTop + 48;
    return { k, ww, perRow, rows, top, poolH, rowH, ux0: 26, LX: 13, lobbyX: 26, lobbyW: 64, yardTop, yardPathY, WH: yardPathY + 18, n };
  },
  resize(force) {
    const p = P(this.pid); if (!p || !this.canvas) return;
    const w = Math.round(this.canvas.parentElement.clientWidth);
    if (!force && w === this.W && this.L && this.L.n === p.rooms.length) return;
    this.W = w; this.L = this.layout(p, w);
    const L = this.L;
    this.H = L.WH * L.k;
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(L.ww * L.k * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
    this.canvas.style.width = L.ww * L.k + 'px'; this.canvas.style.height = this.H + 'px';
    this.wc.width = L.ww; this.wc.height = L.WH;
    this.bgKey = '';
  },
  unit(i) {
    const L = this.L, r = Math.floor(i / L.perRow), c = i % L.perRow;
    const ux = L.ux0 + c * 44, rowTop = L.top + r * L.rowH;
    const hx = ux + 4, hy = rowTop + L.poolH, hb = hy + 34;
    return { row: r, ux, rowTop, hx, hy, hb, doorX: hx + 18, doorY: hb + 2, pathY: hb + 7 };
  },
  pathY(row) { return row < 0 ? this.L.yardPathY : this.L.top + row * this.L.rowH + this.L.poolH + 34 + 7; },
  lobbyDoor() { return { x: this.L.lobbyX + 32, y: this.L.yardTop + 42 }; },
  gate() { return { x: this.L.LX, y: this.L.WH + 12 }; },

  // ----- gerak: lewat jalan setapak -----
  step(s, dt) {
    const sp = (s.speed || 30) * dt;
    const goH = tx => { const d = tx - s.x; if (Math.abs(d) <= sp) { s.x = tx; return true; } s.x += Math.sign(d) * sp; s.face = d > 0 ? 'r' : 'l'; s.walking = true; return false; };
    const goV = ty => { const d = ty - s.y; if (Math.abs(d) <= sp) { s.y = ty; return true; } s.y += Math.sign(d) * sp; s.face = d > 0 ? 'd' : 'u'; s.walking = true; return false; };
    s.walking = false;
    const T = s.targets[0]; if (!T) return true;
    if (s.row === T.row) {
      if (Math.abs(s.x - T.x) > 0.5) { if (goV(this.pathY(s.row))) goH(T.x); return false; }
      if (goV(T.y)) s.targets.shift();
      return !s.targets.length;
    }
    if (goV(this.pathY(s.row)) && goH(this.L.LX) && goV(this.pathY(T.row))) s.row = T.row;
    return false;
  },

  diff(p) {
    const cur = {};
    p.rooms.forEach((r, i) => { cur[r.no] = { st: r.st, bid: r.bid, i }; });
    if (this.prev) {
      const ld = this.lobbyDoor(), gt = this.gate();
      for (const no in cur) {
        const c = cur[no], o = this.prev[no];
        if (!o || this.walkers.length >= 16) continue;
        const u = this.unit(c.i);
        if (o.st !== 'OC' && c.st === 'OC') {
          const b = p.bookings.find(x => x.id === c.bid);
          const qi = this.queueBids.indexOf(c.bid);
          const w = { kind: 'in', room: no, look: lookFor(c.bid, b && b.g), row: -1, targets: [], speed: 34, bag: true, bagCol: pick(SHIRT) };
          if (qi >= 0) { w.x = ld.x + 10 + qi * 10; w.y = this.L.yardPathY + 2; }
          else { w.x = gt.x; w.y = gt.y; w.targets.push({ x: ld.x, y: ld.y, row: -1 }); }
          w.targets.push({ x: u.doorX, y: u.doorY, row: u.row });
          this.walkers.push(w);
        }
        if (o.st === 'OC' && c.st !== 'OC') {
          const b = p.bookings.find(x => x.id === o.bid);
          this.walkers.push({ kind: 'out', room: no, look: lookFor(o.bid, b && b.g), x: u.doorX, y: u.doorY, row: u.row, targets: [{ x: gt.x, y: gt.y, row: -1 }], speed: 36, bag: true, bagCol: pick(SHIRT), happy: b && b.score != null ? b.score >= 3.8 : true });
        }
      }
    }
    this.prev = cur;
  },
  updateHK(p, dt) {
    const L = this.L, n = Math.min(4, staffStats(p).hk);
    const home = i => ({ x: L.lobbyX + L.lobbyW + 8 + i * 11, y: L.yardPathY, row: -1 });
    while (this.hk.length < n) { const h0 = home(this.hk.length); this.hk.push({ x: h0.x, y: h0.y, row: -1, targets: [], room: null, speed: 28, face: 'd' }); }
    while (this.hk.length > n) this.hk.pop();
    const vd = p.rooms.map((r, i) => ({ r, i })).filter(o => o.r.st === 'VD');
    this.hk.forEach((h, idx) => {
      if (h.room && !vd.some(o => o.r.no === h.room)) { h.room = null; h.targets = [home(idx)]; }
      if (!h.room) {
        const free = vd.find(o => !this.hk.some(k => k.room === o.r.no));
        if (free) { const u = this.unit(free.i); h.room = free.r.no; h.targets = [{ x: u.doorX + 9, y: u.doorY + 1, row: u.row }]; }
      }
      const done = this.step(h, dt);
      h.sweep = done && !!h.room;
      if (h.sweep) h.face = 'l';
    });
  },

  onTap(e) {
    const r = this.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const p = P(this.pid); if (!p) return;
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { this.doHit(p, h); return; }
    }
  },
  doHit(p, h) {
    const done = (r, msg) => { if (r && r.ok === false) UI.toast('⚠️ ' + (r.msg || 'Tidak bisa')); else if (msg) UI.toast(msg); UI.refreshAll(); };
    if (h.act === 'dec') { UI.closeModal(); UI.sheet(null); UI.toast('😠 Lihat kartu keputusan di peta'); return; }
    if (h.act === 'queue') { const b = p.bookings.find(x => x.id === h.bid); const r = manualCheckIn(p, h.bid); done(r, r.ok ? `🛎️ ${b ? esc(b.g.name) : 'Tamu'} check-in` : null); return; }
    if (h.act === 'co') { const r = manualCheckOut(p, h.bid); done(r, r.ok ? '👋 Check-out! Kamar ' + h.no + ' perlu dibersihkan' : null); return; }
    if (h.act === 'clean') { const r = manualClean(p, h.no); done(r, r.ok ? '🧹✨ Kamar ' + h.no + ' kinclong!' : null); return; }
    if (h.act === 'build') { UI.modal.tab = 'kamar'; UI.renderModal(); return; }
    if (h.act === 'room') {
      const rm = p.rooms.find(x => x.no === h.no); if (!rm) return;
      const b = rm.bid != null ? p.bookings.find(x => x.id === rm.bid) : null;
      UI.toast(`🚪 ${rm.no} · ${unitName(p, rm.type)}${rm.pool ? ' + private pool' : ''} — ${ST_LABEL[rm.st]}${b ? ' · ' + esc(b.g.name) : ''}${rm.st === 'OOO' ? ' · sedang diperbaiki' : ''}${rm.st === 'BUILD' ? ' · ' + rm.daysLeft + ' hari lagi' : ''}`);
    }
  },

  // ----- latar statis (rumput, jalan, pagar, pohon) -----
  drawBg(p) {
    const L = this.L, key = [L.ww, L.WH, L.rows, L.perRow, p.id].join(',');
    if (this.bgKey === key) return;
    this.bgKey = key;
    if (!this.bg) this.bg = document.createElement('canvas');
    const c = this.bg; c.width = L.ww; c.height = L.WH;
    const g = c.getContext('2d'), R = mulberry32(hashStr(p.id));
    px(g, 0, 0, L.ww, L.WH, '#7CC453');
    for (let ty = 0; ty < L.WH; ty += 16) for (let tx = 0; tx < L.ww; tx += 16) {
      if (((tx + ty) / 16) % 2) px(g, tx, ty, 16, 16, '#78BF4F');
      for (let k = 0; k < 3; k++) { const x = tx + Math.floor(R() * 14), y = ty + Math.floor(R() * 14); px(g, x, y, 1, 2, '#5FA83A'); px(g, x + 2, y + 1, 1, 1, '#5FA83A'); }
      if (R() < 0.12) { const x = tx + 3 + Math.floor(R() * 10), y = ty + 3 + Math.floor(R() * 10), fc = pick2(R, ['#FFFFFF', '#FFE27A', '#FF9FC4']); px(g, x - 1, y, 3, 1, fc); px(g, x, y - 1, 1, 3, fc); px(g, x, y, 1, 1, '#E8A33D'); }
    }
    const path = (x, y, w, h) => {
      px(g, x, y, w, h, '#D9B97C'); px(g, x, y, w, 1, '#BF9A5E'); px(g, x, y + h - 1, w, 1, '#C9A66A');
      for (let k = 0; k < (w * h) / 40; k++) px(g, x + Math.floor(R() * w), y + 1 + Math.floor(R() * (h - 2)), 1, 1, R() < 0.5 ? '#C8A66A' : '#E6CC96');
    };
    for (let r = 0; r < L.rows; r++) path(L.LX - 7, this.pathY(r) - 5, L.ww - L.LX - 2, 11);
    path(L.LX - 7, this.pathY(-1) - 5, L.ww - L.LX - 2, 11);
    path(L.LX - 7, this.pathY(0) - 5, 14, L.WH - this.pathY(0) + 5);
    // pagar bawah dengan gerbang
    const fy = L.yardPathY + 8;
    for (let x = 0; x < L.ww; x += 6) { if (x > L.LX - 10 && x < L.LX + 8) continue; px(g, x, fy, 2, 8, '#9C6B3F'); px(g, x, fy, 2, 1, '#C08A55'); }
    px(g, 0, fy + 2, L.LX - 9, 1, '#9C6B3F'); px(g, L.LX + 8, fy + 2, L.ww, 1, '#9C6B3F'); px(g, 0, fy + 5, L.LX - 9, 1, '#9C6B3F'); px(g, L.LX + 8, fy + 5, L.ww, 1, '#9C6B3F');
    px(g, L.LX - 10, fy - 6, 3, 14, '#7A4E2D'); px(g, L.LX + 7, fy - 6, 3, 14, '#7A4E2D');
    // pohon di tepi atas & kanan
    for (let x = 6; x < L.ww; x += 20 + Math.floor(R() * 8)) pixTree(g, x, 12, 0.8);
    const right = L.ux0 + L.perRow * 44 + 4;
    for (let y = 40; y < L.yardTop; y += 26) for (let x = right + 8; x < L.ww - 4; x += 24) if (R() < 0.7) pixTree(g, x + Math.floor(R() * 6), y + Math.floor(R() * 8), 1);
  },

  // ----- gambar per frame -----
  render(now) {
    if (!this.active()) return;
    const p = P(this.pid); if (!p) return;
    this.resize(false);
    const dt = Math.min(0.1, (now - (this.lastT || now)) / 1000); this.lastT = now;
    const L = this.L, w = this.wg, t = now;
    this.hits = [];
    this.diff(p);
    this.drawBg(p);
    w.drawImage(this.bg, 0, 0);
    const slots = L.rows * L.perRow;
    for (let i = 0; i < slots; i++) this.drawUnit(w, p, p.rooms[i], i, t);
    this.drawLobby(w, p, t);
    this.drawYard(w, p, t);
    // karakter diurutkan menurut y supaya tumpang tindih wajar
    const actors = [];
    const st = staffStats(p), ld = this.lobbyDoor();
    actors.push({ y: ld.y + 1, f: () => pixPerson(w, ld.x - 10, ld.y + 1, st.resep > 0 ? UNIFORM.resepsionis : playerLook(), t, { face: 'd' }) });
    if (st.sec > 0) actors.push({ y: L.yardPathY + 4, f: () => pixPerson(w, L.LX + 12, L.yardPathY + 4, UNIFORM.security, t, { face: 'd' }) });
    const q = p.bookings.filter(b => b.st === 'R' && b.arr === S.day);
    this.queueBids = q.map(b => b.id);
    const maxQ = 4;
    q.slice(0, maxQ).forEach((b, i) => { const qx = ld.x + 10 + i * 10, qy = L.yardPathY + 2; actors.push({ y: qy, f: () => pixPerson(w, qx, qy, lookFor(b.id, b.g), t, { face: 'l', bag: i === 0 }) }); });
    this.updateHK(p, dt);
    for (const h of this.hk) actors.push({ y: h.y, f: () => pixPerson(w, h.x, h.y, UNIFORM.hk, t, { walking: h.walking, sweep: h.sweep, face: h.face }) });
    const keep = [];
    for (const wk of this.walkers) {
      if (this.step(wk, dt)) continue;
      keep.push(wk);
      actors.push({ y: wk.y, f: () => pixPerson(w, wk.x, wk.y, wk.look, t, { walking: wk.walking, face: wk.face, bag: wk.bag, bagCol: wk.bagCol }) });
    }
    this.walkers = keep;
    actors.sort((a, b) => a.y - b.y).forEach(a => a.f());
    // kupu-kupu
    for (const f of this.flies) {
      f.x += f.v * dt; if (f.x > L.ww + 10) { f.x = -10; f.y = 30 + Math.random() * (L.WH - 60); }
      const fy = f.y + Math.sin(t / 300 + f.v) * 4, wing = Math.floor(t / 120) % 2;
      px(w, f.x, fy, 1, 2, PO); px(w, f.x - 1, fy - wing, 1, 2, f.c); px(w, f.x + 1, fy - wing, 1, 2, f.c);
    }
    // suasana waktu (sore keemasan, malam dengan lampu kamar & lobi)
    const ML = Mood.light(Mood.hour(now));
    Mood.apply(w, 0, 0, L.ww, L.WH, ML, 0.9);
    if (ML.night > 0.05) {
      for (let i = 0; i < Math.min(slots, p.rooms.length); i++) { const u = this.unit(i); Mood.glow(w, u.hx + 18, u.hy + 18, 24, ML); }
      Mood.glow(w, ld.x, ld.y - 6, 34, ML);
      Mood.glow(w, L.LX + 12, L.yardPathY - 10, 18, ML, '255,225,160');
    }

    // ---- perbesar ke kanvas utama ----
    const g = this.g, k = L.k;
    g.setTransform(this.dpr * k, 0, 0, this.dpr * k, 0, 0);
    g.imageSmoothingEnabled = false;
    g.drawImage(this.wc, 0, 0);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.overlay(g, p, q, st, t);
  },

  drawUnit(w, p, r, i, t) {
    const u = this.unit(i), { hx, hy, hb, rowTop } = u;
    if (!r) {
      // kavling kosong
      px(w, hx + 2, hy + 6, 32, 26, '#B89464'); px(w, hx + 3, hy + 7, 30, 24, '#C9A574');
      for (let k = 0; k < 6; k++) px(w, hx + 5 + k * 5, hy + 12 + (k % 2) * 8, 3, 1, '#A88355');
      px(w, hx + 17, hy + 14, 2, 14, '#7A4E2D'); px(w, hx + 11, hy + 10, 14, 8, PO); px(w, hx + 12, hy + 11, 12, 6, '#F3E3C3');
      return;
    }
    const pool = r.pool;
    // kolam pribadi / taman
    const py = rowTop + 2;
    if (pool) {
      px(w, hx, py, 36, 19, PO); px(w, hx + 1, py + 1, 34, 17, '#E6DBC3');
      for (let k = 0; k < 6; k++) px(w, hx + 1 + k * 6, py + 1, 1, 17, '#D4C7AB');
      if (r.st === 'BUILD') { px(w, hx + 4, py + 4, 28, 11, '#8F6E48'); px(w, hx + 4, py + 4, 28, 2, '#6E5236'); }
      else {
        px(w, hx + 3, py + 3, 30, 13, PO); px(w, hx + 4, py + 4, 28, 11, '#4FB6E8'); px(w, hx + 4, py + 11, 28, 4, '#3A9FD6'); px(w, hx + 4, py + 4, 28, 1, '#2E86C1');
        for (let k = 0; k < 4; k++) { const sx = hx + 5 + Math.floor((t / 140 + k * 7) % 24), sy = py + 6 + (k * 3) % 7; px(w, sx, sy, 2, 1, '#CFF0FF'); }
        px(w, hx + 29, py + 3, 1, 5, '#C0C6CC'); px(w, hx + 31, py + 3, 1, 5, '#C0C6CC'); px(w, hx + 29, py + 5, 3, 1, '#C0C6CC');
        // tamu berenang
        if (r.st === 'OC' && (hashStr(r.no + S.day) % 3) !== 0 && !this.walkers.some(o => o.kind === 'in' && o.room === r.no)) {
          const b = p.bookings.find(o => o.id === r.bid), Lk = lookFor(r.bid, b && b.g);
          const sx = hx + 10 + Math.round(Math.sin(t / 900 + i) * 6), sy = py + 8 + Math.round(Math.sin(t / 300 + i));
          px(w, sx - 4, sy + 1, 9, 4, '#FF8A80'); px(w, sx - 2, sy + 2, 5, 2, '#4FB6E8');
          px(w, sx - 2, sy - 3, 5, 5, PO); px(w, sx - 1, sy - 2, 3, 4, Lk.skin); px(w, sx - 1, sy - 2, 3, 1, Lk.style === 2 ? Lk.hijab : Lk.hair);
        }
      }
    } else {
      px(w, hx + 4, py + 6, 28, 10, '#6A4A30'); px(w, hx + 5, py + 7, 26, 8, '#8B5E3C');
      for (let k = 0; k < 6; k++) { const fc = ['#FF7EB6', '#FFE27A', '#FFFFFF'][k % 3]; px(w, hx + 7 + k * 4, py + 9 + (k % 2) * 2, 2, 2, fc); px(w, hx + 7 + k * 4, py + 11 + (k % 2) * 2, 1, 2, '#3E8E3A'); }
    }
    // rumah
    const roof = r.type === 'suite' ? ['#7A5BA8', '#9576C4', '#5E4386'] : r.type === 'deluxe' ? ['#4F8A3C', '#69A653', '#3B6D2C'] : ['#B5523B', '#D06A4E', '#8E3D2B'];
    if (r.st === 'BUILD') {
      px(w, hx + 1, hy + 8, 34, 26, '#CDB38A');
      for (let x = hx + 2; x < hx + 34; x += 8) px(w, x, hy + 4, 2, 30, '#B07A3E');
      for (let y = hy + 10; y < hb; y += 8) px(w, hx + 1, y, 34, 2, '#B07A3E');
      px(w, hx + 6, hb - 6, 10, 5, '#A8A8A8'); px(w, hx + 7, hb - 7, 8, 1, '#C8C8C8');
      return;
    }
    px(w, hx - 1, hy + 1, 38, 18, PO);
    px(w, hx, hy + 2, 36, 16, roof[0]);
    for (let y = hy + 5; y < hy + 18; y += 3) px(w, hx, y, 36, 1, roof[2]);
    px(w, hx + 3, hy + 2, 30, 2, roof[1]); px(w, hx + 6, hy, 24, 2, PO); px(w, hx + 6, hy + 1, 24, 1, roof[1]);
    px(w, hx + 1, hy + 18, 34, 16, PO); px(w, hx + 2, hy + 18, 32, 15, '#F3E3C3'); px(w, hx + 2, hy + 18, 32, 2, '#D8C29A');
    const lit = r.st === 'OC', ooo = r.st === 'OOO';
    for (const wx of [hx + 5, hx + 24]) { px(w, wx, hy + 21, 7, 6, PO); px(w, wx + 1, hy + 22, 5, 4, ooo ? '#6B6B6B' : lit ? '#FFE27A' : '#9ED8F0'); px(w, wx + 3, hy + 22, 1, 4, PO); if (!lit && !ooo) px(w, wx + 1, hy + 22, 2, 1, '#E0F6FF'); }
    px(w, hx + 14, hy + 22, 9, 12, PO);
    px(w, hx + 15, hy + 23, 7, 11, r.st === 'VD' ? '#2A1E16' : '#8A5A35');
    if (r.st !== 'VD') { px(w, hx + 15, hy + 23, 7, 1, '#A87048'); px(w, hx + 20, hy + 28, 1, 1, '#FFC23D'); }
    px(w, hx + 13, hb, 11, 1, '#BDAF95');
    if (r.cond < 0.6) { px(w, hx + 4, hy + 28, 1, 2, PO); px(w, hx + 5, hy + 30, 1, 2, PO); px(w, hx + 6, hy + 31, 2, 1, PO); }
    if (r.st === 'VC') { const on = (Math.floor(t / 400) + i) % 3 === 0; if (on) { px(w, hx + 27, hb - 6, 1, 3, '#FFF6A8'); px(w, hx + 26, hb - 5, 3, 1, '#FFF6A8'); } }
    if (r.st === 'VD') {
      px(w, hx + 25, hb - 5, 7, 5, PO); px(w, hx + 26, hb - 4, 5, 4, '#C8A26B'); px(w, hx + 26, hb - 6, 3, 2, '#FFFFFF');
      for (let k = 0; k < 2; k++) px(w, hx + 28 + Math.round(Math.cos(t / 200 + k * 3) * 4), hb - 10 + Math.round(Math.sin(t / 150 + k) * 2), 1, 1, PO);
    }
    if (ooo) { px(w, hx + 28, hb - 8, 1, 8, '#7A4E2D'); px(w, hx + 25, hb - 10, 8, 5, PO); px(w, hx + 26, hb - 9, 6, 3, '#FFC23D'); px(w, hx + 27, hb - 9, 1, 3, PO); px(w, hx + 30, hb - 9, 1, 3, PO); }
  },
  drawLobby(w, p, t) {
    const L = this.L, x = L.lobbyX, y = L.yardTop;
    // atap joglo bertingkat
    px(w, x - 2, y + 8, 68, 14, PO); px(w, x - 1, y + 9, 66, 12, '#6B4A33');
    for (let k = y + 12; k < y + 21; k += 3) px(w, x - 1, k, 66, 1, '#583B28');
    px(w, x + 12, y, 40, 10, PO); px(w, x + 13, y + 1, 38, 8, '#7E5A3E'); px(w, x + 18, y - 2, 28, 3, PO); px(w, x + 19, y - 1, 26, 1, '#E8B84A');
    px(w, x, y + 22, 64, 18, PO); px(w, x + 1, y + 22, 62, 17, '#F6E7C8');
    for (const cx of [x + 4, x + 57]) px(w, cx, y + 22, 3, 17, '#9C6B3F');
    for (const wx of [x + 10, x + 44]) { px(w, wx, y + 25, 10, 7, PO); px(w, wx + 1, y + 26, 8, 5, '#9ED8F0'); px(w, wx + 1, y + 26, 3, 1, '#E0F6FF'); }
    px(w, x + 25, y + 26, 14, 14, PO); px(w, x + 26, y + 27, 6, 13, '#8A5A35'); px(w, x + 33, y + 27, 5, 13, '#8A5A35');
    px(w, x + 22, y + 40, 20, 2, '#BDAF95');
    // pot tanaman
    for (const tx of [x + 21, x + 42]) { px(w, tx, y + 34, 4, 5, '#B5651D'); px(w, tx - 1, y + 30, 6, 5, '#3E8E3A'); px(w, tx, y + 31, 2, 2, '#58AE45'); }
  },
  drawYard(w, p, t) {
    const L = this.L, y = L.yardTop;
    let x = L.lobbyX + L.lobbyW + 10;
    const room = () => L.ww - 6 - x;
    if ((p.facilities.cafe || p.facilities.breakfast) && room() >= 32) {
      px(w, x, y + 12, 30, 28, PO); px(w, x + 1, y + 20, 28, 19, '#F6E7C8');
      for (let k = 0; k < 7; k++) px(w, x + k * 4 + 1, y + 13, 4, 7, k % 2 ? '#FFFFFF' : '#FF8A80');
      px(w, x + 4, y + 24, 22, 4, '#8A5A35'); px(w, x + 7, y + 22, 3, 2, '#FFFFFF'); px(w, x + 17, y + 22, 3, 2, '#FFE27A');
      px(w, x + 12, y + 30, 6, 9, '#8A5A35');
      x += 36;
    }
    if (p.facilities.pool && p.concept !== 'private' && room() >= 42) {
      px(w, x, y + 14, 42, 26, PO); px(w, x + 1, y + 15, 40, 24, '#E6DBC3'); px(w, x + 4, y + 18, 34, 18, '#4FB6E8'); px(w, x + 4, y + 30, 34, 6, '#3A9FD6');
      for (let k = 0; k < 4; k++) px(w, x + 6 + Math.floor((t / 150 + k * 8) % 30), y + 21 + (k * 4) % 12, 2, 1, '#CFF0FF');
      x += 48;
    }
    if (p.facilities.parkir && room() >= 26) {
      px(w, x, y + 24, 26, 16, '#BDB5A6'); for (let k = 0; k < 3; k++) px(w, x + 2 + k * 9, y + 25, 1, 14, '#FFFFFF');
      px(w, x + 4, y + 27, 14, 9, PO); px(w, x + 5, y + 28, 12, 7, '#FF6B5E'); px(w, x + 7, y + 29, 8, 2, '#BFE8FA');
      x += 30;
    }
    while (room() >= 14) { pixTree(w, x + 7, y + 38, 1); x += 18; }
  },
  overlay(g, p, q, st, t) {
    const L = this.L, k = L.k, f = n => `700 ${n}px "Pixelify Sans", "Press Start 2P", monospace`;
    const label = (txt, cx, cy, bg, fg, size) => {
      g.font = f(size || 10); const tw = Math.ceil(g.measureText(txt).width) + 8, h = (size || 10) + 6;
      g.fillStyle = PO; g.fillRect(Math.round(cx - tw / 2) - 1, Math.round(cy - h / 2) - 1, tw + 2, h + 2);
      g.fillStyle = bg; g.fillRect(Math.round(cx - tw / 2), Math.round(cy - h / 2), tw, h);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, cy + 1);
    };
    g.textAlign = 'center';
    // papan nama villa
    label(p.name.length > 26 ? p.name.slice(0, 25) + '…' : p.name, (L.ux0 + Math.min(L.perRow, 5) * 22) * k, 8 * k, '#8A5A35', '#FFF4DE', 11);
    const slots = L.rows * L.perRow;
    for (let i = 0; i < slots; i++) {
      const u = this.unit(i), r = p.rooms[i];
      const box = { x: u.hx * k, y: u.rowTop * k, w: 36 * k, h: (u.hb - u.rowTop + 3) * k };
      if (!r) { label('+', (u.hx + 18) * k, (u.hy + 14) * k, '#F3E3C3', PO, 12); this.hits.push({ ...box, act: 'build' }); continue; }
      label(r.no, (u.hx + 18) * k, (u.hy + 19.5) * k, '#FFF4DE', PO, 8);
      const hit = { ...box, act: 'room', no: r.no };
      this.hits.push(hit);
      if (r.st === 'BUILD') { label('🏗️ ' + r.daysLeft + ' hari', (u.hx + 18) * k, (u.hy + 20) * k, '#FFC23D', PO, 9); continue; }
      const bx = (u.hx + 18) * k, by = u.hy * k + 2;
      if (r.st === 'VD') { const hkHere = this.hk.some(h => h.room === r.no && h.sweep); if (!hkHere) { this.hits.push({ ...drawBubble(g, bx, by, '🧹', t, '#FFF0C7'), act: 'clean', no: r.no }); hit.act = 'clean'; } else drawBubble(g, bx, by, '✨', t); }
      else if (r.st === 'OC') {
        const b = p.bookings.find(o => o.id === r.bid);
        if (b && b.arr + b.n === S.day && b.st === 'I') { this.hits.push({ ...drawBubble(g, bx, by, '🧳', t, '#DDF1FD'), act: 'co', bid: b.id, no: r.no }); hit.act = 'co'; hit.bid = b.id; }
        else if (!r.pool || hashStr(r.no + S.day) % 3 === 0) { g.font = f(10); g.fillStyle = PO; const z = (t / 900 + i * 0.3) % 1; g.globalAlpha = 1 - z; g.fillText('z', bx + 14 * k / 2 + z * 8, by + 30 - z * 14); g.globalAlpha = 1; }
      } else if (r.st === 'OOO') drawBubble(g, bx, by, '🔧', t);
    }
    // lobby
    const ld = this.lobbyDoor();
    label('LOBBY', (L.lobbyX + 32) * k, (L.yardTop + 15) * k, '#3C8C2E', '#FFFFFF', 9);
    if (!st.resep) label('KAMU', (ld.x - 10) * k, (ld.y - 20) * k, '#FFC23D', PO, 8);
    if (q.length) {
      q.slice(0, 4).forEach((b, i) => this.hits.push({ x: (ld.x + 4 + i * 10) * k, y: (L.yardPathY - 16) * k, w: 10 * k, h: 18 * k, act: 'queue', bid: b.id }));
      this.hits.push({ ...drawBubble(g, (ld.x + 10) * k, (L.yardPathY - 17) * k, st.resep ? '🛎️' : '⏳ ' + q.length, t, st.resep ? '#fff' : '#FFF0C7'), act: 'queue', bid: q[0].id });
    }
    for (const wk of this.walkers) if (wk.kind === 'out' && wk.row === -1) drawBubble(g, wk.x * k, (wk.y - 17) * k, wk.happy ? '💖' : '😤', t);
    const dec = S.decisions.filter(d => d.propId === p.id).length;
    if (dec) this.hits.push({ ...drawBubble(g, (L.lobbyX + 32) * k, (L.yardTop - 1) * k, '😠 ' + dec, t, '#FFE1DC'), act: 'dec' });
    if (p.coreDaysLeft > 0) label(`🏗️ Bangunan inti: ${p.coreDaysLeft} hari lagi`, L.ww * k / 2, (L.yardTop - 10) * k, '#FFF4DE', PO, 12);
  },
};

// ----- isi tab "Villa" -----
function tabVilla(p) {
  return `<div id="villa-info">${villaInfo(p)}</div><div class="scene-wrap"><canvas id="scene" data-pid="${p.id}"></canvas></div>
    <div class="btnrow" style="margin-top:0">
      <button class="btn sm" data-act="walk" data-p="${p.id}">🚶 Jalan-jalan sebagai owner</button>
      <button class="btn sm ghost" data-act="tab" data-tab="frontdesk">🛎️ Front Desk</button>
      <button class="btn sm ghost" data-act="tab" data-tab="hk">🧹 Housekeeping</button>
      <button class="btn sm ghost" data-act="tab" data-tab="staf">👥 Rekrut staf</button>
      <button class="btn sm ghost" data-act="tab" data-tab="harga">🌐 Harga & OTA</button>
      <button class="btn sm ghost" data-act="tab" data-tab="kamar">🛏️ Bangun kamar</button>
    </div>`;
}
function villaInfo(p) {
  const c = { VC: 0, VD: 0, OC: 0, OOO: 0, BUILD: 0 }; for (const r of p.rooms) c[r.st]++;
  const st = staffStats(p);
  const q = p.bookings.filter(b => b.st === 'R' && b.arr === S.day).length;
  const dep = p.bookings.filter(b => b.st === 'I' && b.arr + b.n === S.day).length;
  const L = p.ledger, occ = L.avail ? L.sold / L.avail : 0;
  let h = `<div class="scene-bar">
    ${p.concept === 'private' ? '<span class="chip ok">🏊 Private pool tiap kamar</span>' : ''}<span class="chip ok">🛏️ ${c.OC}/${p.rooms.length - c.BUILD} terisi</span>
    <span class="chip">✨ ${c.VC} siap</span>
    <span class="chip ${c.VD ? 'warn' : ''}">🧹 ${c.VD} kotor</span>
    ${c.OOO ? `<span class="chip bad">🔧 ${c.OOO} rusak</span>` : ''}${c.BUILD ? `<span class="chip">🏗️ ${c.BUILD} dibangun</span>` : ''}
    <span class="chip ${q && !st.resep ? 'warn' : ''}">🛬 ${q} datang</span><span class="chip">🧳 ${dep} pulang</span>
    <span class="chip">⭐ ${propRating(p).toFixed(1)}</span><span class="chip">📊 ${pct(occ)} bln ini</span></div>`;
  let hint;
  if (p.coreDaysLeft > 0) hint = '🏗️ Sambil menunggu bangunan jadi: bangun kamar, aktifkan OTA, dan rekrut staf.';
  else if (!p.rooms.length) hint = '🛏️ Belum ada kamar — ketuk <b>Bangun kamar</b> di bawah.';
  else if (!st.resep && q) hint = `🙋 Kamu yang jaga resepsionis! <b>Ketuk tamu yang antre</b> di lobby untuk check-in (${q} menunggu).`;
  else if (c.VD && !st.hk) hint = '🧹 Belum ada housekeeping. <b>Ketuk ikon sapu</b> di kamar kotor untuk membersihkan sendiri (maks. 4/hari) — atau rekrut HK.';
  else if (dep && !st.resep) hint = '🧳 Ada tamu yang pulang hari ini. Ketuk ikon koper untuk check-out.';
  else if (!OTA_KEYS.some(k => p.channels[k])) hint = '🌐 Villa belum tayang di OTA mana pun. Buka <b>Harga & OTA</b> agar tamu berdatangan.';
  else hint = '😊 Villa berjalan lancar. Ketuk kamar untuk melihat siapa yang menginap.';
  return h + `<div class="scene-hint">${hint}</div>`;
}
