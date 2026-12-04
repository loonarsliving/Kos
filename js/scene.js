// =====================================================================
// Scene villa: potongan bangunan tampak samping (gaya "rumah boneka")
// dengan karakter chibi — tamu datang/pulang, housekeeping bersih-bersih,
// resepsionis di lobby. Ketuk kamar/antrean untuk bertindak langsung.
// =====================================================================

const SKIN = ['#F6D1B1', '#EDBB94', '#D9A07A', '#B97E58', '#FBE0C8', '#8E5B3C'];
const HAIR = ['#2B1D14', '#4A2E1E', '#1A1A1A', '#6B4226', '#3B2A20'];
const HAIR_FR = ['#E8C26A', '#C98B4B', '#8A5A2B', '#D9B26F', '#2B1D14'];
const SHIRT = ['#FF8A80', '#4DB2F0', '#FFC23D', '#A77BE0', '#5DBB4A', '#FF7EB6', '#26C6DA', '#FFA94D', '#7986CB', '#F06292'];
const PANTS = ['#3E4A61', '#5A4636', '#2F3B52', '#6B5B4B', '#37474F'];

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
function pick2(r, a) { return a[Math.floor(r() * a.length)]; }

const UNIFORM = {
  resepsionis: { skin: '#EDBB94', hair: '#2B1D14', style: 1, shirt: '#3C8C2E', pants: '#2F3B52', hijab: '#3C8C2E', badge: '#FFC23D' },
  hk: { skin: '#D9A07A', hair: '#2B1D14', style: 2, shirt: '#A77BE0', pants: '#5E4B8B', hijab: '#7E57C2', apron: true },
  security: { skin: '#B97E58', hair: '#1A1A1A', style: 0, shirt: '#2C3E73', pants: '#1F2A4D', cap: '#1F2A4D' },
};

function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const LINE = '#4A3426';

// Karakter chibi. (x,y) = posisi kaki. s = skala.
function drawPerson(g, x, y, L, t, o = {}) {
  const s = (o.s || 1) * (Scene.L ? Scene.L.ps : 1), walk = o.walking ? Math.sin(t / 90) : 0, bob = o.walking ? Math.abs(Math.sin(t / 90)) * 1.5 : Math.sin(t / 600 + x) * 0.6;
  const dir = o.dir || 1;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(0, 0, 8, 2.6, 0, 0, 7); g.fill();
  g.translate(0, -bob);
  g.lineWidth = 1.6; g.strokeStyle = LINE; g.lineJoin = 'round';
  // kaki
  g.fillStyle = L.pants;
  rr(g, -5 + walk * 1.5, -8, 4, 8, 2); g.fill(); g.stroke();
  rr(g, 1 - walk * 1.5, -8, 4, 8, 2); g.fill(); g.stroke();
  // badan
  g.fillStyle = L.shirt; rr(g, -6.5, -19, 13, 12, 4); g.fill(); g.stroke();
  if (L.apron) { g.fillStyle = '#FFFFFF'; rr(g, -4, -15, 8, 8, 2); g.fill(); }
  if (L.badge) { g.fillStyle = L.badge; g.fillRect(2, -16, 3, 2); }
  // tangan
  g.fillStyle = L.skin;
  const arm = o.walking ? walk * 2 : o.sweep ? Math.sin(t / 120) * 3 : 0;
  g.beginPath(); g.arc(-7 + arm * 0.3, -11 + arm * 0.3, 2.2, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.arc(7 - arm * 0.3, -11 - arm * 0.3, 2.2, 0, 7); g.fill(); g.stroke();
  if (o.sweep) { g.strokeStyle = '#8D6E63'; g.lineWidth = 2; g.beginPath(); g.moveTo(8 * dir, -12); g.lineTo(11 * dir + arm, 0); g.stroke(); g.fillStyle = '#FFC23D'; g.fillRect(9 * dir + arm - 2, -2, 5, 3); g.strokeStyle = LINE; g.lineWidth = 1.6; }
  // kepala
  const hy = -28;
  if (L.style === 2) { g.fillStyle = L.hijab; g.beginPath(); g.arc(0, hy, 10, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-8, hy + 5); g.quadraticCurveTo(0, hy + 14, 8, hy + 5); g.fill(); }
  else if (L.style === 1) { g.fillStyle = L.hair; rr(g, -9.5, hy - 8, 19, 18, 7); g.fill(); g.stroke(); }
  g.fillStyle = L.skin; g.beginPath(); g.arc(0, hy, L.style === 2 ? 7 : 8.5, 0, 7); g.fill(); g.stroke();
  if (L.style !== 2) {
    g.fillStyle = L.hair; g.beginPath(); g.arc(0, hy - 1, 8.8, Math.PI * 1.02, Math.PI * 1.98); g.quadraticCurveTo(2 * dir, hy - 3, -8.6, hy - 1); g.fill();
  }
  if (L.cap) { g.fillStyle = L.cap; g.beginPath(); g.arc(0, hy - 3, 8.8, Math.PI, 0); g.fill(); g.stroke(); g.fillRect(dir > 0 ? 0 : -12, hy - 4, 12, 2.5); }
  // wajah
  const ex = dir * 1.5;
  if (o.sleep) { g.strokeStyle = LINE; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-4 + ex, hy + 1); g.lineTo(-1.5 + ex, hy + 1); g.moveTo(1.5 + ex, hy + 1); g.lineTo(4 + ex, hy + 1); g.stroke(); }
  else { g.fillStyle = LINE; g.beginPath(); g.arc(-3 + ex, hy + 0.5, 1.3, 0, 7); g.arc(3 + ex, hy + 0.5, 1.3, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,120,120,.45)'; g.beginPath(); g.arc(-5 + ex, hy + 3.5, 1.8, 0, 7); g.arc(5 + ex, hy + 3.5, 1.8, 0, 7); g.fill();
  g.strokeStyle = LINE; g.lineWidth = 1.1; g.beginPath();
  if (o.mood === 'sad') g.arc(ex, hy + 6.5, 2, Math.PI * 1.15, Math.PI * 1.85); else g.arc(ex, hy + 3.5, 2, 0.15 * Math.PI, 0.85 * Math.PI);
  g.stroke();
  // koper
  if (o.bag) { g.fillStyle = o.bagCol || '#FF8A80'; g.lineWidth = 1.5; rr(g, -dir * 13 - 4, -11, 8, 11, 2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-dir * 13 - 2, -11); g.lineTo(-dir * 13 - 2, -14); g.lineTo(-dir * 13 + 2, -14); g.lineTo(-dir * 13 + 2, -11); g.stroke(); }
  g.restore();
}

function drawBubble(g, x, y, text, t, col) {
  const b = Math.sin(t / 250 + x) * 1.5;
  g.save();
  g.font = '13px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const w = Math.max(22, g.measureText(text).width + 10);
  g.fillStyle = col || '#FFFFFF'; g.strokeStyle = LINE; g.lineWidth = 1.8;
  rr(g, x - w / 2, y - 22 + b, w, 19, 9); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(x - 3, y - 3.5 + b); g.lineTo(x, y + 1 + b); g.lineTo(x + 3, y - 3.5 + b); g.fill(); g.stroke();
  g.fillStyle = LINE; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y - 12 + b);
  g.restore();
  return { x: x - w / 2, y: y - 22, w, h: 22 };
}

const Scene = {
  canvas: null, g: null, pid: null, W: 0, H: 0, dpr: 1, L: null,
  prev: null, walkers: [], hk: [], hits: [], lastT: 0, queueBids: [], clouds: [],

  attach(canvas, pid) {
    if (this.pid !== pid) { this.prev = null; this.walkers = []; this.hk = []; this.pid = pid; }
    this.canvas = canvas; this.g = canvas.getContext('2d');
    if (!this.clouds.length) for (let i = 0; i < 4; i++) this.clouds.push({ x: Math.random() * 600, y: 8 + Math.random() * 26, s: 0.7 + Math.random() * 0.6, v: 4 + Math.random() * 6 });
    canvas.onclick = e => this.onTap(e);
    this.resize(true);
  },
  active() { return this.canvas && document.body.contains(this.canvas) && UI.modal && UI.modal.kind === 'prop' && UI.modal.pid === this.pid; },

  layout(p) {
    const W = this.W, n = Math.max(1, p.rooms.length);
    const cols = W < 600 ? Math.min(5, Math.max(3, n)) : Math.min(10, Math.max(5, n));
    const floors = Math.max(1, Math.ceil(n / cols));
    const m = 10, stairW = 22;
    const lobbyW = clamp(Math.round(W * 0.22), 84, 150);
    const rw = Math.floor((W - m * 2 - lobbyW - stairW) / cols);
    const fh = clamp(Math.round(rw * 0.95), 64, 92);
    const top = 58, baseY = top + floors * fh;
    return { ps: W >= 600 ? 1.25 : 1, cols, floors, m, lobbyW, rw, fh, top, baseY, walkY: baseY + 22, H: baseY + 92, bx: m, roomX0: m + lobbyW, stairX: m + lobbyW + cols * rw + stairW / 2 };
  },
  resize(force) {
    const p = P(this.pid); if (!p || !this.canvas) return;
    const w = Math.round(this.canvas.parentElement.clientWidth);
    if (!force && w === this.W && this.L && this.L.nRooms === p.rooms.length) return;
    this.W = w; this.L = this.layout(p); this.L.nRooms = p.rooms.length; this.H = this.L.H;
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(this.W * this.dpr); this.canvas.height = Math.round(this.H * this.dpr);
    this.canvas.style.height = this.H + 'px';
  },
  roomRect(i) { const L = this.L, f = Math.floor(i / L.cols), c = i % L.cols; return { x: L.roomX0 + c * L.rw, y: L.baseY - (f + 1) * L.fh, w: L.rw, h: L.fh, f }; },
  levelY(lv) { return lv < 0 ? this.L.walkY : this.L.baseY - lv * this.L.fh - 7; },
  deskX() { return this.L.bx + this.L.lobbyW * 0.62; },

  // ----- pergerakan: lewat jalan setapak & tangga luar -----
  step(s, dt) {
    const sp = (s.speed || 60) * dt;
    const goH = tx => { const d = tx - s.x; if (Math.abs(d) <= sp) { s.x = tx; return true; } s.x += Math.sign(d) * sp; s.dir = Math.sign(d); s.walking = true; return false; };
    const goV = ty => { const d = ty - s.y; if (Math.abs(d) <= sp) { s.y = ty; return true; } s.y += Math.sign(d) * sp; s.walking = true; return false; };
    s.walking = false;
    const T = s.targets[0]; if (!T) return true;
    if (s.level === T.lv) { if (goV(this.levelY(s.level)) && goH(T.x)) { s.targets.shift(); } return !s.targets.length; }
    if (s.level <= 0 && T.lv <= 0) {
      if (s.level === -1) { if (goH(T.x) && goV(this.levelY(T.lv))) s.level = T.lv; }
      else if (goV(this.levelY(-1))) s.level = -1;
    } else if (goH(this.L.stairX)) { if (goV(this.levelY(T.lv))) s.level = T.lv; }
    return false;
  },

  // ----- deteksi perubahan status kamar → animasi -----
  diff(p) {
    const cur = {};
    p.rooms.forEach((r, i) => { cur[r.no] = { st: r.st, bid: r.bid, i }; });
    if (this.prev) {
      for (const no in cur) {
        const c = cur[no], o = this.prev[no];
        if (!o) continue;
        const rc = this.roomRect(c.i), rx = rc.x + rc.w * 0.5;
        if (o.st !== 'OC' && c.st === 'OC' && this.walkers.length < 16) {
          const b = p.bookings.find(x => x.id === c.bid);
          const fromQ = this.queueBids.includes(c.bid);
          const w = { kind: 'in', room: no, look: lookFor(c.bid, b && b.g), x: fromQ ? this.deskX() - 16 : this.L.m + 4, y: fromQ ? this.levelY(0) : this.levelY(-1), level: fromQ ? 0 : -1, targets: [], speed: 70, bag: true, bagCol: pick(SHIRT) };
          if (!fromQ) w.targets.push({ x: this.deskX() - 16, lv: 0 });
          w.targets.push({ x: rx - 4, lv: rc.f });
          this.walkers.push(w);
        }
        if (o.st === 'OC' && c.st !== 'OC' && this.walkers.length < 16) {
          const b = p.bookings.find(x => x.id === o.bid);
          this.walkers.push({ kind: 'out', room: no, look: lookFor(o.bid, b && b.g), x: rx, y: this.levelY(rc.f), level: rc.f, targets: [{ x: this.L.m - 30, lv: -1 }], speed: 75, bag: true, bagCol: pick(SHIRT), happy: b && b.score != null ? b.score >= 3.8 : true });
        }
      }
    }
    this.prev = cur;
  },

  // ----- staf housekeeping -----
  updateHK(p, dt) {
    const n = Math.min(4, staffStats(p).hk);
    while (this.hk.length < n) this.hk.push({ x: this.L.bx + 20 + this.hk.length * 12, y: this.levelY(0), level: 0, targets: [], room: null, speed: 55, dir: 1 });
    while (this.hk.length > n) this.hk.pop();
    const vd = p.rooms.map((r, i) => ({ r, i })).filter(o => o.r.st === 'VD');
    for (const h of this.hk) {
      if (h.room && !vd.some(o => o.r.no === h.room)) { h.room = null; h.targets = [{ x: this.L.bx + 16 + this.hk.indexOf(h) * 12, lv: 0 }]; }
      if (!h.room) {
        const free = vd.find(o => !this.hk.some(k => k.room === o.r.no));
        if (free) { const rc = this.roomRect(free.i); h.room = free.r.no; h.targets = [{ x: rc.x + rc.w * 0.72, lv: rc.f }]; }
      }
      const done = this.step(h, dt);
      h.sweep = done && !!h.room;
      if (h.sweep) h.dir = -1;
    }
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
      UI.toast(`🚪 ${rm.no} · ${ROOM_TYPES[rm.type].name} — ${ST_LABEL[rm.st]}${b ? ' · ' + esc(b.g.name) : ''}${rm.st === 'OOO' ? ' · sedang diperbaiki' : ''}${rm.st === 'BUILD' ? ' · ' + rm.daysLeft + ' hari lagi' : ''}`);
    }
  },

  // ----- gambar -----
  render(now) {
    if (!this.active()) return;
    const p = P(this.pid); if (!p) return;
    this.resize(false);
    const dt = Math.min(0.1, (now - (this.lastT || now)) / 1000); this.lastT = now;
    const g = this.g, L = this.L, W = this.W, t = now;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.hits = [];
    this.diff(p);
    // langit
    const sky = g.createLinearGradient(0, 0, 0, L.baseY);
    sky.addColorStop(0, '#8FD6F6'); sky.addColorStop(1, '#D6F2FC');
    g.fillStyle = sky; g.fillRect(0, 0, W, this.H);
    g.fillStyle = '#FFE27A'; g.beginPath(); g.arc(W - 34, 30, 15, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,214,90,.6)'; g.lineWidth = 3;
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t / 4000; g.beginPath(); g.moveTo(W - 34 + Math.cos(a) * 20, 30 + Math.sin(a) * 20); g.lineTo(W - 34 + Math.cos(a) * 26, 30 + Math.sin(a) * 26); g.stroke(); }
    for (const c of this.clouds) { c.x += c.v * dt; if (c.x > W + 60) c.x = -60; this.cloud(g, c.x, c.y, c.s); }
    // gunung di kejauhan
    g.fillStyle = '#A8D8B9'; g.beginPath(); g.moveTo(0, L.baseY); g.lineTo(W * 0.25, L.top + 10); g.lineTo(W * 0.5, L.baseY); g.fill();
    g.fillStyle = '#B9E2C6'; g.beginPath(); g.moveTo(W * 0.35, L.baseY); g.lineTo(W * 0.7, L.top + 24); g.lineTo(W * 1.05, L.baseY); g.fill();
    // halaman
    g.fillStyle = '#8BD06F'; g.fillRect(0, L.baseY, W, this.H - L.baseY);
    g.fillStyle = '#7CC260'; for (let x = 6; x < W; x += 18) { g.beginPath(); g.arc(x, L.baseY + 52 + (x % 36 ? 4 : 0), 3, 0, 7); g.fill(); }
    g.fillStyle = '#F2DDB0'; rr(g, 0, L.walkY - 9, W, 16, 8); g.fill();
    g.strokeStyle = '#E2C890'; g.lineWidth = 1; for (let x = 10; x < W; x += 22) { g.beginPath(); g.moveTo(x, L.walkY - 6); g.lineTo(x + 8, L.walkY + 4); g.stroke(); }
    this.drawYard(g, p, t);
    // bangunan
    this.drawLobby(g, p, t);
    if (L.floors > 1) this.drawUpper(g, p);
    p.rooms.forEach((r, i) => this.drawRoom(g, p, r, i, t));
    for (let i = p.rooms.length; i < L.cols * L.floors; i++) this.drawEmpty(g, p, i);
    this.drawStairs(g);
    // atap
    const rx0 = L.bx - 6, rx1 = L.roomX0 + L.cols * L.rw + 6;
    g.fillStyle = '#C0573E'; g.strokeStyle = LINE; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(rx0 - 6, L.top); g.lineTo(rx0 + 26, L.top - 26); g.lineTo(rx1 - 26, L.top - 26); g.lineTo(rx1 + 6, L.top); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1.5;
    for (let x = rx0 + 20; x < rx1 - 10; x += 12) { g.beginPath(); g.moveTo(x, L.top - 3); g.lineTo(x + 6, L.top - 22); g.stroke(); }
    g.fillStyle = '#FFF4DE'; g.strokeStyle = LINE; g.lineWidth = 2; rr(g, (rx0 + rx1) / 2 - 56, L.top - 22, 112, 16, 6); g.fill(); g.stroke();
    g.fillStyle = LINE; g.font = '800 10px "Baloo 2",Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const nm = p.name.length > 20 ? p.name.slice(0, 19) + '…' : p.name; g.fillText(nm, (rx0 + rx1) / 2, L.top - 13.5);
    // staf & tamu
    const st = staffStats(p);
    if (st.sec > 0) drawPerson(g, L.m + 20, L.walkY + 1, UNIFORM.security, t, { dir: 1 });
    this.updateHK(p, dt);
    for (const h of this.hk) drawPerson(g, h.x, h.y, UNIFORM.hk, t, { walking: h.walking, sweep: h.sweep, dir: h.dir });
    const keep = [];
    for (const w of this.walkers) {
      const done = this.step(w, dt);
      if (done) continue;
      keep.push(w);
      drawPerson(g, w.x, w.y, w.look, t, { walking: w.walking, dir: w.dir, bag: w.bag, bagCol: w.bagCol, mood: w.kind === 'out' && !w.happy ? 'sad' : null });
      if (w.kind === 'out' && w.level === -1) drawBubble(g, w.x, w.y - 34, w.happy ? '💖' : '😤', t);
    }
    this.walkers = keep;
    // keputusan
    const dec = S.decisions.filter(d => d.propId === p.id).length;
    if (dec) this.hits.push({ ...drawBubble(g, L.bx + L.lobbyW / 2, L.baseY - L.fh - 2, '😠 ' + dec, t, '#FFE1DC'), act: 'dec' });
    if (p.coreDaysLeft > 0) {
      g.fillStyle = 'rgba(255,251,240,.85)'; rr(g, W / 2 - 120, L.top + 10, 240, 34, 12); g.fill(); g.strokeStyle = LINE; g.lineWidth = 2; g.stroke();
      g.fillStyle = LINE; g.font = '800 13px "Baloo 2",Nunito,sans-serif'; g.textAlign = 'center'; g.fillText(`🏗️ Bangunan inti: ${p.coreDaysLeft} hari lagi`, W / 2, L.top + 28);
    }
  },
  cloud(g, x, y, s) {
    g.fillStyle = 'rgba(255,255,255,.95)';
    g.beginPath(); g.arc(x, y + 8 * s, 9 * s, 0, 7); g.arc(x + 11 * s, y + 3 * s, 12 * s, 0, 7); g.arc(x + 25 * s, y + 8 * s, 9 * s, 0, 7); g.rect(x, y + 6 * s, 25 * s, 11 * s); g.fill();
  },
  drawStairs(g) {
    const L = this.L, x = L.stairX - 9;
    g.fillStyle = '#E9D6B3'; g.strokeStyle = LINE; g.lineWidth = 2;
    rr(g, x, L.top, 18, L.walkY - L.top, 4); g.fill(); g.stroke();
    g.strokeStyle = '#B89870'; g.lineWidth = 2;
    for (let y = L.top + 8; y < L.walkY - 4; y += 8) { g.beginPath(); g.moveTo(x + 3, y); g.lineTo(x + 15, y); g.stroke(); }
  },
  drawLobby(g, p, t) {
    const L = this.L, x = L.bx, y = L.baseY - L.fh, w = L.lobbyW, h = L.fh;
    g.fillStyle = '#FFE9C2'; g.strokeStyle = LINE; g.lineWidth = 2.5; g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h);
    g.fillStyle = '#D8A86E'; g.fillRect(x, y + h - 8, w, 8);
    // papan lobby
    g.fillStyle = '#3C8C2E'; rr(g, x + 6, y + 6, 46, 14, 5); g.fill(); g.strokeStyle = LINE; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#fff'; g.font = '800 9px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LOBBY', x + 29, y + 13.5);
    // tanaman
    g.fillStyle = '#B5651D'; rr(g, x + 5, y + h - 20, 10, 12, 2); g.fill(); g.stroke();
    g.fillStyle = '#5DBB4A'; g.beginPath(); g.arc(x + 10, y + h - 24, 7, 0, 7); g.fill(); g.stroke();
    // resepsionis / pemain di balik meja
    const st = staffStats(p), dx = this.deskX();
    const me = S.player.gender === 'F' ? { skin: '#F6D1B1', hair: '#3B2A20', style: 1, shirt: '#FFC23D', pants: '#3E4A61' } : { skin: '#EDBB94', hair: '#2B1D14', style: 0, shirt: '#FFC23D', pants: '#3E4A61' };
    drawPerson(g, dx + 8, y + h - 12, st.resep > 0 ? UNIFORM.resepsionis : me, t, { dir: -1 });
    if (!st.resep) { g.fillStyle = LINE; g.font = '800 8px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText('KAMU', dx + 8, y + 10); }
    g.fillStyle = '#8D5A3B'; g.strokeStyle = LINE; g.lineWidth = 2; rr(g, dx - 4, y + h - 24, 26, 17, 3); g.fill(); g.stroke();
    g.fillStyle = '#FFC23D'; g.beginPath(); g.arc(dx + 4, y + h - 26, 2.5, 0, 7); g.fill();
    // antrean tamu datang
    const q = p.bookings.filter(b => b.st === 'R' && b.arr === S.day);
    this.queueBids = q.map(b => b.id);
    const maxQ = Math.max(1, Math.floor((dx - x - 24) / 13));
    q.slice(0, maxQ).forEach((b, i) => {
      const qx = dx - 16 - i * 13 * this.L.ps;
      drawPerson(g, qx, y + h - 7, lookFor(b.id, b.g), t, { dir: 1, bag: i === 0, s: 0.92 });
      this.hits.push({ x: qx - 9, y: y + h - 40, w: 18, h: 40, act: 'queue', bid: b.id });
    });
    if (q.length) {
      const bb = drawBubble(g, dx - 16, y + h - 44, st.resep ? '🛎️' : '⏳ ' + q.length, t, st.resep ? '#fff' : '#FFF0C7');
      this.hits.push({ ...bb, act: 'queue', bid: q[0].id });
    }
  },
  drawUpper(g, p) {
    const L = this.L, x = L.bx, w = L.lobbyW;
    for (let f = 1; f < L.floors; f++) {
      const y = L.baseY - (f + 1) * L.fh;
      g.fillStyle = f === 1 ? '#E3F0FA' : '#EAF6E3'; g.strokeStyle = LINE; g.lineWidth = 2.5; g.fillRect(x, y, w, L.fh); g.strokeRect(x, y, w, L.fh);
      g.fillStyle = '#C9B8A0'; g.fillRect(x, y + L.fh - 8, w, 8);
      g.font = '18px "Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(f === 1 ? '🧺' : '🪴', x + w / 2, y + L.fh / 2 - 2);
      g.fillStyle = LINE; g.font = '800 8px Nunito,sans-serif'; g.fillText(f === 1 ? 'LAUNDRY' : 'TERAS', x + w / 2, y + 10);
    }
  },
  drawRoom(g, p, r, i, t) {
    const rc = this.roomRect(i), { x, y, w, h } = rc;
    const wall = r.type === 'suite' ? '#F6E6F7' : r.type === 'deluxe' ? '#E3F5DA' : '#FFF4DE';
    g.fillStyle = r.st === 'BUILD' ? '#E8DCC8' : wall; g.strokeStyle = LINE; g.lineWidth = 2.5;
    g.fillRect(x, y, w, h); g.strokeRect(x, y, w, h);
    g.fillStyle = '#C89B6D'; g.fillRect(x + 1, y + h - 8, w - 2, 7);
    // nomor
    g.fillStyle = '#fff'; g.lineWidth = 1.5; rr(g, x + 4, y + 4, 22, 12, 4); g.fill(); g.stroke();
    g.fillStyle = LINE; g.font = '800 8.5px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r.no, x + 15, y + 10.5);
    const hit = { x, y, w, h, act: 'room', no: r.no };
    if (r.st === 'BUILD') {
      g.strokeStyle = '#F39C12'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x + 6, y + h - 8); g.lineTo(x + w - 6, y + 20); g.moveTo(x + w - 6, y + h - 8); g.lineTo(x + 6, y + 20); g.stroke();
      g.fillStyle = LINE; g.font = '800 10px Nunito,sans-serif'; g.fillText('🏗️ ' + r.daysLeft + 'h', x + w / 2, y + h / 2 + 4);
      this.hits.push(hit); return;
    }
    // jendela
    const wx = x + w - 20, wy = y + 6;
    g.fillStyle = '#BFE8FA'; g.strokeStyle = LINE; g.lineWidth = 1.5; rr(g, wx, wy, 14, 14, 2); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(wx + 7, wy); g.lineTo(wx + 7, wy + 14); g.moveTo(wx, wy + 7); g.lineTo(wx + 14, wy + 7); g.stroke();
    // kasur
    const bw = Math.min(w - 14, 40), bx = x + (w - bw) / 2 - 2, by = y + h - 22;
    const blanket = r.type === 'suite' ? '#CE93D8' : r.type === 'deluxe' ? '#81C784' : '#64B5F6';
    g.fillStyle = '#8D5A3B'; g.strokeStyle = LINE; g.lineWidth = 1.8; rr(g, bx - 3, by - 10, 5, 24, 2); g.fill(); g.stroke();
    g.fillStyle = '#fff'; rr(g, bx, by, bw, 9, 3); g.fill(); g.stroke();
    g.fillStyle = '#8D5A3B'; g.fillRect(bx + 1, by + 9, 3, 5); g.fillRect(bx + bw - 4, by + 9, 3, 5);
    const b = r.bid != null ? p.bookings.find(o => o.id === r.bid) : null;
    const arriving = this.walkers.some(o => o.kind === 'in' && o.room === r.no);
    if (r.st === 'VC') {
      g.fillStyle = '#fff'; rr(g, bx + 2, by - 5, 10, 6, 3); g.fill(); g.stroke();
      g.fillStyle = blanket; rr(g, bx + 13, by - 2, bw - 14, 6, 2); g.fill(); g.stroke();
      const tw = (Math.sin(t / 300 + i) + 1) / 2;
      g.fillStyle = `rgba(255,214,90,${0.4 + tw * 0.6})`; this.star(g, x + w * 0.3, y + 26, 3 + tw * 2);
    } else if (r.st === 'VD') {
      g.fillStyle = blanket; g.beginPath(); g.moveTo(bx + 4, by + 1); for (let k = 0; k <= 6; k++) g.lineTo(bx + 4 + k * (bw - 6) / 6, by - 4 + (k % 2) * 5); g.lineTo(bx + bw - 2, by + 6); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#fff'; rr(g, bx + bw * 0.3, y + h - 12, 9, 5, 2); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(120,160,60,.8)'; g.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) { const sx = x + 10 + k * 8, o = Math.sin(t / 200 + k) * 2; g.beginPath(); g.moveTo(sx, by - 8); g.quadraticCurveTo(sx + 3 + o, by - 13, sx, by - 18); g.stroke(); }
      const hkHere = this.hk.some(k => k.room === r.no && k.sweep);
      if (!hkHere) { this.hits.push({ ...drawBubble(g, x + w / 2, y + 26, '🧹', t, '#FFF0C7'), act: 'clean', no: r.no }); hit.act = 'clean'; }
      else { g.fillStyle = `rgba(255,255,255,${0.5 + Math.sin(t / 100) * 0.4})`; this.star(g, x + w * 0.7, y + 22, 4); }
    } else if (r.st === 'OC') {
      if (!arriving) {
        g.fillStyle = '#fff'; rr(g, bx + 2, by - 5, 10, 6, 3); g.fill(); g.stroke();
        const L2 = lookFor(r.bid, b && b.g);
        g.fillStyle = L2.skin; g.beginPath(); g.arc(bx + 8, by - 6, 5, 0, 7); g.fill(); g.stroke();
        g.fillStyle = L2.style === 2 ? L2.hijab : L2.hair; g.beginPath(); g.arc(bx + 8, by - 7, 5.2, Math.PI, Math.PI * 1.9); g.fill();
        g.fillStyle = blanket; rr(g, bx + 10, by - 4, bw - 11, 8, 3); g.fill(); g.stroke();
        g.fillStyle = LINE; g.font = '800 9px Nunito,sans-serif';
        const z = (t / 900) % 1; g.globalAlpha = 1 - z; g.fillText('z', bx + 14 + z * 6, by - 12 - z * 10); g.globalAlpha = 1;
      } else { g.fillStyle = blanket; rr(g, bx + 13, by - 2, bw - 14, 6, 2); g.fill(); g.stroke(); }
      if (b && b.arr + b.n === S.day && b.st === 'I') { this.hits.push({ ...drawBubble(g, x + w / 2, y + 26, '🧳', t, '#DDF1FD'), act: 'co', bid: b.id, no: r.no }); hit.act = 'co'; hit.bid = b.id; }
    } else if (r.st === 'OOO') {
      g.fillStyle = 'rgba(80,80,80,.25)'; g.fillRect(x + 1, y + 1, w - 2, h - 2);
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      g.strokeStyle = '#FFC23D'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 4, y + h * 0.75); g.lineTo(x + w + 4, y + h * 0.35); g.stroke();
      g.strokeStyle = LINE; g.lineWidth = 2; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(x - 4, y + h * 0.75); g.lineTo(x + w + 4, y + h * 0.35); g.stroke(); g.setLineDash([]);
      g.restore();
      drawBubble(g, x + w / 2, y + 26, '🔧', t);
    }
    if (r.cond < 0.6) { g.strokeStyle = 'rgba(74,52,38,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x + 6, y + 22); g.lineTo(x + 10, y + 28); g.lineTo(x + 7, y + 33); g.lineTo(x + 11, y + 40); g.stroke(); }
    this.hits.unshift(hit);
  },
  drawEmpty(g, p, i) {
    const { x, y, w, h } = this.roomRect(i);
    g.fillStyle = 'rgba(255,251,240,.55)'; g.fillRect(x, y, w, h);
    g.strokeStyle = LINE; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(x + 3, y + 3, w - 6, h - 6); g.setLineDash([]);
    g.fillStyle = '#A08B7B'; g.font = '900 18px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('+', x + w / 2, y + h / 2 - 4);
    if (w > 70) { g.font = '800 8px Nunito,sans-serif'; g.fillText('KAMAR BARU', x + w / 2, y + h / 2 + 12); }
    this.hits.unshift({ x, y, w, h, act: 'build' });
  },
  star(g, x, y, r) {
    g.beginPath();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rad = k % 2 ? r * 0.35 : r; g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
    g.closePath(); g.fill();
  },
  drawYard(g, p, t) {
    const L = this.L, W = this.W, y0 = L.walkY + 12;
    // gerbang
    g.fillStyle = '#8D5A3B'; g.strokeStyle = LINE; g.lineWidth = 2;
    rr(g, L.m - 4, L.walkY - 34, 6, 36, 2); g.fill(); g.stroke();
    g.fillStyle = '#FFF4DE'; rr(g, L.m - 8, L.walkY - 44, 40, 12, 4); g.fill(); g.stroke();
    g.fillStyle = LINE; g.font = '800 7.5px Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LOONARS', L.m + 12, L.walkY - 38);
    let x = W - 12;
    if (p.facilities.pool) {
      const pw = 84; x -= pw;
      g.fillStyle = '#E9F3F7'; rr(g, x - 4, y0 + 4, pw + 8, 40, 12); g.fill(); g.stroke();
      g.fillStyle = '#4FC3F7'; rr(g, x, y0 + 8, pw, 32, 10); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2;
      for (let k = 0; k < 3; k++) { const o = Math.sin(t / 500 + k) * 4; g.beginPath(); g.moveTo(x + 10 + k * 22 + o, y0 + 18 + k * 5); g.lineTo(x + 22 + k * 22 + o, y0 + 18 + k * 5); g.stroke(); }
      const occ = p.rooms.filter(r => r.st === 'OC').length;
      if (occ >= 2) { const L2 = lookFor('pool' + S.day, null); g.fillStyle = L2.skin; g.strokeStyle = LINE; g.lineWidth = 1.5; const bx = x + 30 + Math.sin(t / 900) * 18; g.beginPath(); g.arc(bx, y0 + 25, 5, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#FF8A80'; g.beginPath(); g.ellipse(bx, y0 + 30, 9, 3.5, 0, 0, 7); g.fill(); g.stroke(); }
      x -= 14;
    }
    if (p.facilities.cafe || p.facilities.breakfast) {
      const cw = 52; x -= cw;
      g.fillStyle = '#FFF4DE'; g.strokeStyle = LINE; g.lineWidth = 2; rr(g, x, y0 + 14, cw, 28, 4); g.fill(); g.stroke();
      g.fillStyle = '#FF8A80'; g.beginPath(); g.moveTo(x - 4, y0 + 16); for (let k = 0; k <= 4; k++) g.quadraticCurveTo(x + k * 13 - 6.5, y0 + 24, x + k * 13, y0 + 16); g.lineTo(x + cw + 4, y0 + 16); g.lineTo(x + cw, y0 + 4); g.lineTo(x, y0 + 4); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = LINE; g.font = '800 7.5px Nunito,sans-serif'; g.textAlign = 'center'; g.fillText(p.facilities.cafe ? 'CAFE' : 'SARAPAN', x + cw / 2, y0 + 32);
      x -= 14;
    }
    if (p.facilities.parkir) {
      g.fillStyle = '#FF8A80'; g.strokeStyle = LINE; g.lineWidth = 2; rr(g, L.m + 40, y0 + 18, 30, 14, 5); g.fill(); g.stroke(); rr(g, L.m + 46, y0 + 11, 18, 9, 4); g.fill(); g.stroke();
      g.fillStyle = '#333'; g.beginPath(); g.arc(L.m + 47, y0 + 33, 3.5, 0, 7); g.arc(L.m + 63, y0 + 33, 3.5, 0, 7); g.fill();
    }
    // pohon & bunga
    for (let k = 0; k < 6; k++) {
      const tx = (L.m + 90 + k * 57) % Math.max(100, x - 10);
      if (tx > x - 16 || tx < L.m + 30) continue;
      if (k % 2) { g.fillStyle = '#8D5A3B'; g.fillRect(tx - 2, y0 + 22, 4, 14); g.fillStyle = '#5DBB4A'; g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.arc(tx, y0 + 18, 11, 0, 7); g.fill(); g.stroke(); }
      else { for (let f = 0; f < 3; f++) { g.fillStyle = ['#FF7EB6', '#FFC23D', '#fff'][f]; g.beginPath(); g.arc(tx + f * 7, y0 + 34 - (f % 2) * 3, 3, 0, 7); g.fill(); } }
    }
  },
};

// ----- isi tab "Villa" -----
function tabVilla(p) {
  return `<div id="villa-info">${villaInfo(p)}</div><div class="scene-wrap"><canvas id="scene" data-pid="${p.id}"></canvas></div>
    <div class="btnrow" style="margin-top:0">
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
    <span class="chip ok">🛏️ ${c.OC}/${p.rooms.length - c.BUILD} terisi</span>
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
