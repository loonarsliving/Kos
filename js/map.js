// =====================================================================
// Peta kota bergaya city-builder (canvas 2D, tampak atas)
// =====================================================================

const TS = 32; // ukuran petak dalam piksel dunia

const MapView = {
  canvas: null, ctx: null, dpr: 1, cw: 0, ch: 0,
  cam: { zoom: 1, cx: GRID_W * TS / 2, cy: GRID_H * TS / 2 },
  terrain: {}, hover: null, selected: null, cars: [], floats: [], t: 0,
  drag: null,

  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
    canvas.addEventListener('mousemove', e => this.onMove(e));
    canvas.addEventListener('mousedown', e => { this.drag = { x: e.clientX, y: e.clientY, cx: this.cam.cx, cy: this.cam.cy, moved: false }; });
    window.addEventListener('mouseup', e => { if (this.drag && !this.drag.moved && e.target === canvas) this.onClick(e); this.drag = null; });
    canvas.addEventListener('mouseleave', () => { this.hover = null; UI.hideTip(); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
    // sentuh
    const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    canvas.addEventListener('touchstart', e => {
      e.preventDefault();
      if (e.touches.length >= 2) { this.pinch = { d: dist(e), z: this.cam.zoom }; if (this.drag) this.drag.moved = true; return; }
      const t = e.touches[0]; this.drag = { x: t.clientX, y: t.clientY, cx: this.cam.cx, cy: this.cam.cy, moved: false };
    }, { passive: false });
    canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      if (e.touches.length >= 2 && this.pinch) { this.cam.zoom = clamp(this.pinch.z * dist(e) / this.pinch.d, 1, 3.5); this.clampCam(); return; }
      if (this.pinch) return;
      const t = e.touches[0]; this.dragTo(t.clientX, t.clientY);
    }, { passive: false });
    canvas.addEventListener('touchend', e => {
      if (e.touches.length === 0) {
        if (this.drag && !this.drag.moved && !this.pinch) { const t = e.changedTouches[0]; this.onClick({ clientX: t.clientX, clientY: t.clientY }); }
        this.drag = null; this.pinch = null;
      } else if (e.touches.length === 1 && this.pinch) {
        const t = e.touches[0]; this.drag = { x: t.clientX, y: t.clientY, cx: this.cam.cx, cy: this.cam.cy, moved: true };
      }
    });
  },
  resize() {
    const r = this.canvas.parentElement.getBoundingClientRect();
    this.dpr = window.devicePixelRatio || 1;
    this.cw = r.width; this.ch = r.height;
    this.canvas.width = Math.round(r.width * this.dpr);
    this.canvas.height = Math.round(r.height * this.dpr);
    this.canvas.style.width = r.width + 'px';
    this.canvas.style.height = r.height + 'px';
  },
  scale() { const a = this.cw / (GRID_W * TS), b = this.ch / (GRID_H * TS); return (this.ch > this.cw ? Math.max(a, b) * 0.62 : Math.min(a, b)) * this.cam.zoom; },
  toWorld(sx, sy) { const s = this.scale(); return { x: (sx - this.cw / 2) / s + this.cam.cx, y: (sy - this.ch / 2) / s + this.cam.cy }; },
  zoomBy(f) { this.cam.zoom = clamp(this.cam.zoom * f, 1, 3.5); this.clampCam(); },
  clampCam() {
    const s = this.scale();
    const hw = this.cw / 2 / s, hh = this.ch / 2 / s;
    const W = GRID_W * TS, H = GRID_H * TS;
    this.cam.cx = hw * 2 >= W ? W / 2 : clamp(this.cam.cx, hw, W - hw);
    this.cam.cy = hh * 2 >= H ? H / 2 : clamp(this.cam.cy, hh, H - hh);
  },
  dragTo(x, y) {
    if (!this.drag) return;
    const dx = x - this.drag.x, dy = y - this.drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) this.drag.moved = true;
    if (this.drag.moved) { const s = this.scale(); this.cam.cx = this.drag.cx - dx / s; this.cam.cy = this.drag.cy - dy / s; this.clampCam(); }
  },
  rel(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; },
  plotAt(wx, wy) {
    const m = genCityMap(S.city);
    const tx = Math.floor(wx / TS), ty = Math.floor(wy / TS);
    return m.plots.find(p => tx >= p.x && tx < p.x + p.n && ty >= p.y && ty < p.y + p.n) || null;
  },
  onMove(e) {
    if (this.drag) this.dragTo(e.clientX, e.clientY);
    const r = this.rel(e), w = this.toWorld(r.x, r.y);
    const pl = this.plotAt(w.x, w.y);
    this.hover = pl ? pl.id : null;
    this.canvas.style.cursor = pl ? 'pointer' : (this.drag && this.drag.moved ? 'grabbing' : 'grab');
    if (pl) UI.showTip(e.clientX, e.clientY, plotTip(pl)); else UI.hideTip();
  },
  onClick(e) {
    const r = this.rel(e), w = this.toWorld(r.x, r.y);
    const pl = this.plotAt(w.x, w.y);
    this.selected = pl ? pl.id : null;
    const lm = !pl && typeof spotOfLandmark === 'function' ? CITIES[S.city].landmarks.find(l => spotOfLandmark(l.name) && Math.hypot(w.x - (l.x + 0.5) * TS, w.y - (l.y + 0.5) * TS) < TS * 1.6) : null;
    if (lm) { UI.spotPanel(spotOfLandmark(lm.name)); return; }
    UI.selectPlot(pl ? pl.id : null);
  },
  focusPlot(plotId) {
    const pl = plotById(plotId);
    if (!pl) return;
    this.cam.cx = (pl.x + pl.n / 2) * TS; this.cam.cy = (pl.y + pl.n / 2) * TS;
    this.cam.zoom = Math.max(this.cam.zoom, 1.6); this.clampCam();
    this.selected = plotId;
  },
  floatText(propId, text, color) {
    const p = P(propId); if (!p) return;
    const pl = plotById(p.plotId); if (!pl || pl.city !== S.city) return;
    this.floats.push({ x: (pl.x + pl.n / 2) * TS + (Math.random() - 0.5) * 20, y: pl.y * TS, text, color, t0: performance.now() });
    if (this.floats.length > 40) this.floats.shift();
  },

  // ---------------- terrain (pra-render) ----------------
  getTerrain(cityId) {
    if (this.terrain[cityId]) return this.terrain[cityId];
    const m = genCityMap(cityId);
    const c = document.createElement('canvas');
    c.width = GRID_W * TS; c.height = GRID_H * TS;
    const g = c.getContext('2d');
    const ground = CITIES[cityId].theme.ground;
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) drawTile(g, m, x, y, ground);
    // landmark
    for (const lm of CITIES[cityId].landmarks) drawLandmark(g, lm);
    this.terrain[cityId] = c;
    // mobil
    this.cars = [];
    const roads = [];
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) if (m.t[y][x] === 'R') roads.push([x, y]);
    for (let i = 0; i < Math.min(18, roads.length / 6); i++) {
      const [x, y] = roads[Math.floor(Math.random() * roads.length)];
      this.cars.push({ x, y, px: x, py: y, nx: x, ny: y, prog: 1, sp: 0.01 + Math.random() * 0.015, col: pick(['#FF6B5E', '#FFC23D', '#FFFFFF', '#4DB2F0', '#A77BE0', '#FF9F43', '#5DBB4A']) });
    }
    this.peds = [];
    for (let i = 0; i < Math.min(26, roads.length / 4); i++) {
      const [x, y] = roads[Math.floor(Math.random() * roads.length)];
      this.peds.push({ x, y, px: x, py: y, nx: x, ny: y, prog: 1, sp: 0.003 + Math.random() * 0.003, side: Math.random() < 0.5 ? -1 : 1, col: pick(SHIRT), skin: pick(SKIN) });
    }
    this.clouds = [];
    for (let i = 0; i < 6; i++) this.clouds.push({ x: Math.random() * GRID_W * TS, y: Math.random() * GRID_H * TS, s: 0.8 + Math.random() * 0.9, v: 4 + Math.random() * 5 });
    return c;
  },

  // ---------------- render loop ----------------
  render(now) {
    this.t = now;
    const g = this.ctx, s = this.scale();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#6FC0E8';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const ox = this.cw / 2 - this.cam.cx * s, oy = this.ch / 2 - this.cam.cy * s;
    g.setTransform(s * this.dpr, 0, 0, s * this.dpr, ox * this.dpr, oy * this.dpr);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.getTerrain(S.city), 0, 0);
    const m = genCityMap(S.city);
    const L = Mood.light(Mood.hour(now)); this.mood = L;
    MapLife.prepare(S.city, m);
    MapLife.draw(g, now, L);
    this.drawCars(g, m);
    this.drawPeds(g, m, now);
    // asap gunung
    for (const lm of CITIES[S.city].landmarks) if (lm.kind === 'volcano') drawSmoke(g, lm, now);
    // kavling
    MapLife.shadows(g, m.plots, L);
    for (const pl of m.plots) drawPlot(g, pl, now, pl.id === this.hover, pl.id === this.selected);
    MapLife.smoke(g, m.plots, now, L);
    this.drawClouds(g, now);
    // suasana waktu: tint seluruh layar, lalu lampu malam di atasnya
    g.setTransform(1, 0, 0, 1, 0, 0);
    Mood.apply(g, 0, 0, this.canvas.width, this.canvas.height, L);
    Mood.sky(g, this.canvas.width, this.canvas.height, L);
    g.setTransform(s * this.dpr, 0, 0, s * this.dpr, ox * this.dpr, oy * this.dpr);
    MapLife.lights(g, m.plots, L);
    // label distrik
    for (const d of CITIES[S.city].districts) drawDistrictLabel(g, d, s);
    // teks melayang
    const keep = [];
    for (const f of this.floats) {
      const age = (now - f.t0) / 1600;
      if (age > 1) continue;
      keep.push(f);
      g.globalAlpha = 1 - age;
      g.font = '800 12px "Baloo 2", Nunito, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 3.5; g.strokeStyle = '#4A3426';
      g.strokeText(f.text, f.x, f.y - age * 30);
      g.fillStyle = f.color; g.fillText(f.text, f.x, f.y - age * 30);
      g.globalAlpha = 1;
    }
    this.floats = keep;
  },
  drawCars(g, m) {
    for (const c of this.cars) {
      c.prog += c.sp;
      if (c.prog >= 1) {
        c.px = c.nx; c.py = c.ny; c.prog = 0;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [c.px + dx, c.py + dy])
          .filter(([x, y]) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H && m.t[y][x] === 'R' && !(x === c.x && y === c.y));
        c.x = c.px; c.y = c.py;
        const n = nb.length ? pick(nb) : [c.x, c.y];
        c.nx = n[0]; c.ny = n[1];
      }
      const x = (c.px + (c.nx - c.px) * c.prog) * TS + TS / 2, y = (c.py + (c.ny - c.py) * c.prog) * TS + TS / 2;
      const horiz = c.nx !== c.px;
      const off = horiz ? (c.nx > c.px ? 4 : -4) : (c.ny > c.py ? -4 : 4);
      g.fillStyle = c.col; g.strokeStyle = '#4A3426'; g.lineWidth = 1;
      if (horiz) { rr(g, x - 5.5, y + off - 3, 11, 6, 2.5); g.fill(); g.stroke(); g.fillStyle = '#BFE8FA'; g.fillRect(x + (c.nx > c.px ? 1 : -4), y + off - 2, 3, 4); }
      else { rr(g, x + off - 3, y - 5.5, 6, 11, 2.5); g.fill(); g.stroke(); g.fillStyle = '#BFE8FA'; g.fillRect(x + off - 2, y + (c.ny > c.py ? 1 : -4), 4, 3); }
    }
  },
  drawPeds(g, m, now) {
    if (!this.peds) return;
    for (const c of this.peds) {
      c.prog += c.sp;
      if (c.prog >= 1) {
        c.px = c.nx; c.py = c.ny; c.prog = 0;
        const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [c.px + dx, c.py + dy])
          .filter(([x, y]) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H && m.t[y][x] === 'R' && !(x === c.x && y === c.y));
        c.x = c.px; c.y = c.py;
        const n = nb.length ? pick(nb) : [c.x, c.y];
        c.nx = n[0]; c.ny = n[1];
      }
      const horiz = c.nx !== c.px;
      const x = (c.px + (c.nx - c.px) * c.prog) * TS + TS / 2 + (horiz ? 0 : c.side * 12.5);
      const y = (c.py + (c.ny - c.py) * c.prog) * TS + TS / 2 + (horiz ? c.side * 12.5 : 0);
      const b = Math.abs(Math.sin(now / 120 + c.sp * 1e4)) * 0.8;
      g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(x, y + 2, 2, 0.8, 0, 0, 7); g.fill();
      g.strokeStyle = '#4A3426'; g.lineWidth = 0.6;
      g.fillStyle = c.col; rr(g, x - 1.5, y - 3 - b, 3, 3.2, 1); g.fill(); g.stroke();
      g.fillStyle = c.skin; g.beginPath(); g.arc(x, y - 4.6 - b, 1.6, 0, 7); g.fill(); g.stroke();
    }
  },
  drawClouds(g, now) {
    if (!this.clouds) return;
    const dt = Math.min(0.1, (now - (this._ct || now)) / 1000); this._ct = now;
    const W = GRID_W * TS;
    for (const c of this.clouds) {
      c.x += c.v * dt; if (c.x > W + 80) { c.x = -80; c.y = Math.random() * GRID_H * TS; }
      const s = c.s;
      g.fillStyle = 'rgba(40,60,40,.08)';
      g.beginPath(); g.ellipse(c.x + 20 * s, c.y + 34 * s, 26 * s, 9 * s, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.78)';
      g.beginPath(); g.arc(c.x, c.y + 8 * s, 10 * s, 0, 7); g.arc(c.x + 13 * s, c.y + 2 * s, 14 * s, 0, 7); g.arc(c.x + 29 * s, c.y + 8 * s, 10 * s, 0, 7); g.rect(c.x, c.y + 6 * s, 29 * s, 12 * s); g.fill();
    }
  },
};

// ------------------------------------------------------------------
// Gambar petak
// ------------------------------------------------------------------
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r * f), 0, 255); g = clamp(Math.round(g * f), 0, 255); b = clamp(Math.round(b * f), 0, 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function drawTile(g, m, x, y, ground) {
  const t = m.t[y][x], v = m.v[y][x], X = x * TS, Y = y * TS;
  const at = (xx, yy) => (xx >= 0 && yy >= 0 && xx < GRID_W && yy < GRID_H) ? m.t[yy][xx] : 'G';
  switch (t) {
    case 'G': case 'F':
      g.fillStyle = shade(ground, 0.94 + v * 0.1); g.fillRect(X, Y, TS, TS);
      g.fillStyle = 'rgba(255,255,255,.08)';
      for (let i = 0; i < 3; i++) g.fillRect(X + ((v * 97 + i * 11) % 28), Y + ((v * 53 + i * 17) % 28), 2, 2);
      if (t === 'F') {
        for (let i = 0; i < 3; i++) {
          const cx = X + 8 + ((v * 131 + i * 9) % 18), cy = Y + 8 + ((v * 71 + i * 13) % 18), r = 6 + (i % 2) * 2;
          g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(cx + 2, cy + 3, r, 0, 7); g.fill();
          g.fillStyle = i % 2 ? '#2E6B34' : '#3B7F3F'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(cx - 2, cy - 2, r / 2.5, 0, 7); g.fill();
        }
      }
      break;
    case 'S':
      g.fillStyle = v > 0.5 ? '#A8D26B' : '#9CCB5E'; g.fillRect(X, Y, TS, TS);
      g.strokeStyle = 'rgba(60,110,40,.35)'; g.lineWidth = 1;
      for (let i = 4; i < TS; i += 5) { g.beginPath(); g.moveTo(X, Y + i); g.lineTo(X + TS, Y + i); g.stroke(); }
      g.strokeStyle = 'rgba(120,90,50,.5)'; g.strokeRect(X + 0.5, Y + 0.5, TS - 1, TS - 1);
      break;
    case 'T':
      g.fillStyle = '#6FA34E'; g.fillRect(X, Y, TS, TS);
      g.fillStyle = '#4E8A38';
      for (let i = 3; i < TS; i += 7) { g.beginPath(); g.ellipse(X + TS / 2, Y + i + 2, TS / 2 - 2, 2.6, 0, 0, 7); g.fill(); }
      break;
    case 'W':
      g.fillStyle = shade(ground, 0.95); g.fillRect(X, Y, TS, TS);
      g.fillStyle = '#4D9DD1'; g.fillRect(X + 6, Y, TS - 12, TS);
      if (at(x - 1, y) === 'W' || at(x + 1, y) === 'W') g.fillRect(X, Y + 6, TS, TS - 12);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(X + 10, Y + 6 + v * 10, 6, 2);
      break;
    case 'O':
      g.fillStyle = v > 0.5 ? '#2C82C9' : '#2A7BC0'; g.fillRect(X, Y, TS, TS);
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(X + 4, Y + 10 + v * 8); g.quadraticCurveTo(X + 10, Y + 6 + v * 8, X + 16, Y + 10 + v * 8); g.stroke();
      break;
    case 'B':
      g.fillStyle = '#E9D8A6'; g.fillRect(X, Y, TS, TS);
      g.fillStyle = 'rgba(180,150,90,.3)'; g.fillRect(X + v * 20, Y + 12, 3, 2);
      break;
    case 'U': {
      g.fillStyle = '#C9C3B6'; g.fillRect(X, Y, TS, TS);
      const cols = ['#C0392B', '#A04000', '#B9770E', '#7B7D7D', '#935116', '#5D6D7E'];
      const bw = 12 + Math.floor(v * 4);
      for (const [ox, oy] of [[2, 2], [17, 3], [3, 17], [17, 17]]) {
        if (((v * 1000 + ox + oy) | 0) % 5 === 0) { g.fillStyle = '#7FB069'; g.fillRect(X + ox, Y + oy, 12, 12); continue; }
        g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(X + ox + 2, Y + oy + 2, bw - 2, 12);
        g.fillStyle = '#F2EBDD'; g.fillRect(X + ox, Y + oy, bw - 2, 12);
        g.fillStyle = cols[((v * 7 + ox) | 0) % cols.length]; g.fillRect(X + ox, Y + oy, bw - 2, 5);
      }
      break;
    }
    case 'R': {
      g.fillStyle = shade(ground, 0.95); g.fillRect(X, Y, TS, TS);
      const h = at(x - 1, y) === 'R' || at(x + 1, y) === 'R';
      const vv = at(x, y - 1) === 'R' || at(x, y + 1) === 'R';
      g.fillStyle = '#5B5F66';
      if (h || !vv) g.fillRect(X, Y + 6, TS, TS - 12);
      if (vv) g.fillRect(X + 6, Y, TS - 12, TS);
      g.fillStyle = '#EDE6C8';
      if (h && !vv) for (let i = 2; i < TS; i += 10) g.fillRect(X + i, Y + TS / 2 - 1, 5, 2);
      if (vv && !h) for (let i = 2; i < TS; i += 10) g.fillRect(X + TS / 2 - 1, Y + i, 2, 5);
      const n = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
      if (n.includes('W') || m.t[y][x] === 'W') { g.fillStyle = '#8D6E63'; g.fillRect(X, Y + 4, TS, 2); g.fillRect(X, Y + TS - 6, TS, 2); }
      break;
    }
    case 'M':
      g.fillStyle = '#7A6A58'; g.fillRect(X, Y, TS, TS);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(X + v * 20, Y + 8, 8, 4);
      break;
    case 'A':
      g.fillStyle = '#8E9AA5'; g.fillRect(X, Y, TS, TS);
      g.fillStyle = '#FFF'; g.fillRect(X, Y + TS / 2 - 1, TS * 0.5, 2);
      break;
  }
}
function drawLandmark(g, lm) {
  const X = lm.x * TS, Y = lm.y * TS;
  g.save();
  if (lm.kind === 'volcano') {
    const bx = X + TS / 2, by = Y + 3 * TS;
    const grd = g.createLinearGradient(bx, Y, bx, by);
    grd.addColorStop(0, '#6E5A4B'); grd.addColorStop(1, '#5F7E4A');
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(bx - 3.6 * TS, by); g.lineTo(bx - 0.6 * TS, Y + 4); g.lineTo(bx + 0.6 * TS, Y + 4); g.lineTo(bx + 3.6 * TS, by); g.closePath(); g.fill();
    g.fillStyle = '#4A3C32'; g.beginPath(); g.moveTo(bx - 0.6 * TS, Y + 4); g.lineTo(bx + 0.6 * TS, Y + 4); g.lineTo(bx + 0.9 * TS, Y + 22); g.lineTo(bx - 0.9 * TS, Y + 22); g.fill();
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(bx - 0.6 * TS, Y + 4); g.lineTo(bx - 3 * TS, by); g.lineTo(bx - 2 * TS, by); g.fill();
  } else if (lm.kind === 'tugu') {
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 13, Y + 26, 10, 4);
    g.fillStyle = '#FDFEFE'; g.fillRect(X + 12, Y + 8, 8, 20);
    g.fillStyle = '#D4AC0D'; g.beginPath(); g.moveTo(X + 16, Y + 1); g.lineTo(X + 20, Y + 9); g.lineTo(X + 12, Y + 9); g.fill();
  } else if (lm.kind === 'kraton') {
    g.fillStyle = '#F5EEDC'; g.fillRect(X - 10, Y + 6, 52, 22);
    g.fillStyle = '#7B241C'; g.beginPath(); g.moveTo(X - 14, Y + 10); g.lineTo(X + 4, Y - 4); g.lineTo(X + 28, Y - 4); g.lineTo(X + 46, Y + 10); g.fill();
    g.fillStyle = '#D4AC0D'; g.fillRect(X + 12, Y + 16, 8, 12);
  } else if (lm.kind === 'candi') {
    g.fillStyle = '#7F8C8D';
    for (const [dx, h] of [[-8, 18], [8, 26], [24, 18]]) { g.beginPath(); g.moveTo(X + dx, Y + 30); g.lineTo(X + dx + 6, Y + 30 - h); g.lineTo(X + dx + 12, Y + 30); g.fill(); }
  } else if (lm.kind === 'airport') {
    g.fillStyle = '#566573'; g.fillRect(X - 2 * TS, Y + 20, 6 * TS, 14);
    g.fillStyle = '#FFF'; for (let i = 0; i < 6 * TS; i += 16) g.fillRect(X - 2 * TS + i, Y + 26, 8, 2);
    g.fillStyle = '#ECF0F1'; g.fillRect(X + TS, Y + 6, 12, 2); g.fillRect(X + TS + 4, Y + 2, 3, 10);
  }
  if (lm.kind === 'label') {
    g.font = 'italic 700 10px Nunito, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.7)'; g.strokeText(lm.name, X + TS / 2, Y + TS / 2);
    g.fillStyle = 'rgba(40,60,80,.85)'; g.fillText(lm.name, X + TS / 2, Y + TS / 2);
  } else if (lm.kind !== 'tea') {
    g.font = '600 9px Nunito, sans-serif'; g.textAlign = 'center';
    g.fillStyle = 'rgba(0,0,0,.55)'; const w = g.measureText(lm.name).width + 8;
    const ly = lm.kind === 'volcano' ? Y + 3 * TS - 6 : Y + 40;
    g.fillRect(X + TS / 2 - w / 2, ly - 9, w, 12);
    g.fillStyle = '#FFF'; g.fillText(lm.name, X + TS / 2, ly);
  }
  g.restore();
}
function drawSmoke(g, lm, now) {
  const X = lm.x * TS + TS / 2, Y = lm.y * TS;
  for (let i = 0; i < 4; i++) {
    const ph = ((now / 2600) + i / 4) % 1;
    g.fillStyle = `rgba(230,230,230,${0.45 * (1 - ph)})`;
    g.beginPath(); g.arc(X + Math.sin(ph * 4 + i) * 6 + ph * 14, Y - ph * 26, 5 + ph * 9, 0, 7); g.fill();
  }
}
function drawDistrictLabel(g, d, s) {
  const [x, y] = d.rect;
  const X = x * TS + 2, Y = y * TS - 2;
  const owned = S.props.some(p => p.district === d.id && p.city === S.city);
  const fs = clamp(11 / Math.max(0.6, s), 9, 14);
  g.font = `800 ${fs}px Nunito, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  const t = (owned ? '🏡 ' : '') + d.name;
  const w = g.measureText(t).width + 14, h = fs + 7;
  g.fillStyle = owned ? '#FFC23D' : 'rgba(255,251,240,.95)'; g.strokeStyle = '#4A3426'; g.lineWidth = 1.6;
  rr(g, X, Y - h + 3, w, h, h / 2); g.fill(); g.stroke();
  g.fillStyle = '#4A3426'; g.fillText(t, X + 7, Y - 1.5);
}

// ------------------------------------------------------------------
// Gambar kavling & bangunan
// ------------------------------------------------------------------
function drawPlot(g, pl, now, hover, sel) {
  const st = S.plots[pl.id] || { status: 'available' };
  const X = pl.x * TS, Y = pl.y * TS, W = pl.n * TS;
  const p = st.propId ? P(st.propId) : null;
  const rv = !p && typeof MP !== 'undefined' ? MP.rivalAt(pl.id) : null;
  if (rv) drawRival(g, X, Y, W, rv, now, st);
  else if (st.status === 'available' || st.status === 'reserved') {
    const auc = st.status === 'available' && typeof Rival !== 'undefined' && MP.on && Rival.openAt(pl.id);
    g.fillStyle = st.status === 'reserved' ? '#F5D77A' : auc ? '#F3C86B' : '#E8CF98'; rr(g, X + 2, Y + 2, W - 4, W - 4, 6); g.fill();
    g.fillStyle = 'rgba(120,80,30,.08)';
    for (let i = 6; i < W - 4; i += 8) g.fillRect(X + 4, Y + i, W - 8, 2);
    const pulse = 0.55 + Math.sin(now / 500 + pl.x) * 0.45;
    g.setLineDash([4, 3]); g.strokeStyle = `rgba(255,255,255,${pulse})`; g.lineWidth = 2; rr(g, X + 2, Y + 2, W - 4, W - 4, 6); g.stroke(); g.setLineDash([]);
    // papan disewakan
    g.fillStyle = '#6E4B2A'; g.fillRect(X + W / 2 - 1, Y + W / 2 - 2, 2, 12);
    g.fillStyle = '#FDFEFE'; g.fillRect(X + W / 2 - 11, Y + W / 2 - 12, 22, 11);
    g.fillStyle = '#C0392B'; g.fillRect(X + W / 2 - 11, Y + W / 2 - 12, 22, 3);
    g.fillStyle = '#C0392B'; g.font = 'bold 5px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText(st.status === 'reserved' ? 'MILIKMU' : auc ? 'LELANG' : 'SEWA', X + W / 2, Y + W / 2 - 3);
    if (pl.size === 'L') { g.fillStyle = '#4A3426'; g.font = '900 7px Nunito'; g.fillText('LAHAN BESAR', X + W / 2, Y + W - 8); }
  } else if (st.status === 'thirdparty') {
    const T = S.acq.find(a => a.plotId === pl.id);
    drawOldBuilding(g, X, Y, W, T);
  } else if (p) {
    if (p.coreDaysLeft > 0) drawConstruction(g, X, Y, W, p, now);
    else if (p.type === 'wahana') drawWahana(g, X, Y, W, p, now);
    else if (isAttr(p)) drawAttr(g, X, Y, W, p, now);
    else if (p.type === 'glamping') drawGlamping(g, X, Y, W, p, now);
    else if (p.type === 'resort') drawResort(g, X, Y, W, p, now);
    else if (p.type === 'hotel') drawHotel(g, X, Y, W, p, true);
    else drawVilla(g, X, Y, W, p, now);
    // nama
    g.font = '800 8px Nunito, sans-serif'; g.textAlign = 'center';
    const nm = p.name.length > 22 ? p.name.slice(0, 21) + '…' : p.name;
    const tw = g.measureText(nm).width + 10;
    g.fillStyle = p.mode === 'operator' ? '#DDF1FD' : '#FFF9EC'; g.strokeStyle = '#4A3426'; g.lineWidth = 1.2;
    rr(g, X + W / 2 - tw / 2, Y + W - 3, tw, 12, 6); g.fill(); g.stroke();
    g.fillStyle = '#4A3426'; g.fillText(nm, X + W / 2, Y + W + 6);
    // indikator masalah
    const issues = S.decisions.filter(d => d.propId === p.id).length;
    if (issues) {
      const b = Math.sin(now / 200) * 2;
      g.fillStyle = '#FF6B5E'; g.strokeStyle = '#4A3426'; g.lineWidth = 1.5; g.beginPath(); g.arc(X + W - 4, Y + 4 + b, 7, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#FFF'; g.font = '900 10px Nunito'; g.fillText('!', X + W - 4, Y + 7.5 + b);
    }
  }
  if (hover || sel) {
    const pulse = sel ? 1 + Math.sin(now / 180) * 0.8 : 0;
    g.strokeStyle = sel ? '#FFC23D' : 'rgba(255,255,255,.95)'; g.lineWidth = sel ? 3 + pulse : 2;
    rr(g, X, Y, W, W, 6); g.stroke();
    if (sel) { g.strokeStyle = '#4A3426'; g.lineWidth = 1; rr(g, X - 2 - pulse / 2, Y - 2 - pulse / 2, W + 4 + pulse, W + 4 + pulse, 8); g.stroke(); }
  }
}
function drawJoglo(g, x, y, w, h, roof, wall) {
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 2, y + 3, w, h);
  g.strokeStyle = '#4A3426'; g.lineWidth = 0.9; g.lineJoin = 'round';
  g.fillStyle = wall; g.fillRect(x, y + h * 0.35, w, h * 0.65); g.strokeRect(x, y + h * 0.35, w, h * 0.65);
  g.fillStyle = roof;
  g.beginPath(); g.moveTo(x - 1.5, y + h * 0.5); g.lineTo(x + w * 0.25, y + h * 0.12); g.lineTo(x + w * 0.75, y + h * 0.12); g.lineTo(x + w + 1.5, y + h * 0.5); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = shade(roof, 1.35); g.fillRect(x + w * 0.25, y + h * 0.05, w * 0.5, h * 0.12);
  g.fillStyle = '#5D4037'; g.fillRect(x + w / 2 - 1.5, y + h * 0.72, 3, h * 0.28);
}
function drawScaffold(g, x, y, w, h) {
  g.fillStyle = '#B9A07A'; g.fillRect(x, y + h * 0.3, w, h * 0.7);
  g.strokeStyle = '#E67E22'; g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + h * 0.3, w - 1, h * 0.7 - 0.5);
  g.beginPath(); g.moveTo(x, y + h * 0.3); g.lineTo(x + w, y + h); g.moveTo(x + w, y + h * 0.3); g.lineTo(x, y + h); g.stroke();
}
function drawVilla(g, X, Y, W, p, now) {
  g.fillStyle = '#7DCB5E'; g.strokeStyle = '#4A3426'; g.lineWidth = 1.5; rr(g, X + 2, Y + 2, W - 4, W - 4, 6); g.fill(); g.stroke();
  g.strokeStyle = '#FFF4DE'; g.lineWidth = 1.5; g.setLineDash([3, 2]); rr(g, X + 4, Y + 4, W - 8, W - 8, 4); g.stroke(); g.setLineDash([]);
  // lobby
  drawJoglo(g, X + 5, Y + 5, 20, 16, '#C0573E', '#FFF4DE');
  const n = p.rooms.length;
  const cols = W > 70 ? 5 : 4;
  const cw = W > 70 ? 15 : 12, chh = 11;
  let i = 0;
  for (const r of p.rooms) {
    const slot = i + 2;
    const cx = X + 5 + (slot % cols) * (cw + 2), cy = Y + 6 + Math.floor(slot / cols) * (chh + 3);
    if (cy + chh > Y + W - 4) break;
    if (r.st === 'BUILD') drawScaffold(g, cx, cy, cw - 1, chh);
    else drawJoglo(g, cx, cy, cw - 1, chh, r.type === 'suite' ? '#A77BE0' : r.type === 'deluxe' ? '#E07B5A' : '#D9774F', r.st === 'OC' ? '#FFE27A' : r.st === 'VD' ? '#E3CBB4' : r.st === 'OOO' ? '#B0B0B0' : '#FFFBF0');
    if (r.pool && r.st !== 'BUILD') { g.fillStyle = '#4FC3F7'; g.strokeStyle = '#4A3426'; g.lineWidth = 0.6; g.fillRect(cx + 1, cy - 2, cw - 3, 3); g.strokeRect(cx + 1, cy - 2, cw - 3, 3); }
    i++;
  }
  if (p.facilities.pool) { g.fillStyle = '#4FC3F7'; g.strokeStyle = '#4A3426'; g.lineWidth = 1; rr(g, X + W - 22, Y + W - 16, 17, 10, 3); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(X + W - 20, Y + W - 13 + Math.sin(now / 400), 8, 1); }
  if (n === 0) { g.fillStyle = 'rgba(0,0,0,.5)'; g.font = '700 6px Nunito'; g.textAlign = 'center'; g.fillText('belum ada kamar', X + W / 2, Y + W / 2 + 6); }
}
function drawResort(g, X, Y, W, p, now) {
  g.fillStyle = '#7DCB5E'; g.strokeStyle = '#4A3426'; g.lineWidth = 1.5; rr(g, X + 2, Y + 2, W - 4, W - 4, 8); g.fill(); g.stroke();
  g.strokeStyle = '#FFF4DE'; g.lineWidth = 1.5; g.setLineDash([3, 2]); rr(g, X + 4, Y + 4, W - 8, W - 8, 6); g.stroke(); g.setLineDash([]);
  drawJoglo(g, X + W / 2 - 18, Y + 5, 36, 22, '#C0573E', '#FFF4DE');
  g.fillStyle = '#35A2D8'; g.beginPath(); g.ellipse(X + W / 2, Y + W / 2 + 6, 18, 9, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(X + W / 2 - 8, Y + W / 2 + 4 + Math.sin(now / 500), 12, 1.2);
  let i = 0;
  const spots = [];
  for (let k = 0; k < 7; k++) spots.push([X + 6 + k * 12.5, Y + W - 18]);
  for (let k = 0; k < 4; k++) { spots.push([X + 6, Y + 32 + k * 13]); spots.push([X + W - 17, Y + 32 + k * 13]); }
  for (const r of p.rooms) {
    if (i >= spots.length) break;
    const [cx, cy] = spots[i++];
    if (r.st === 'BUILD') drawScaffold(g, cx, cy, 10, 10); else drawJoglo(g, cx, cy, 10, 10, '#D9774F', r.st === 'OC' ? '#FFE27A' : '#FFFBF0');
  }
  for (const [px, py] of [[X + 30, Y + 34], [X + W - 32, Y + 36]]) drawPalm(g, px, py, now);
}
function drawPalm(g, x, y, now) {
  g.strokeStyle = '#8D6E63'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 10); g.lineTo(x + 1, y); g.stroke();
  g.strokeStyle = '#2E7D32'; g.lineWidth = 2;
  const sw = Math.sin(now / 700) * 0.15;
  for (let a = 0; a < 5; a++) { const an = a * 1.25 + sw; g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + 1 + Math.cos(an) * 7, y + Math.sin(an) * 4 - 1); g.stroke(); }
}
function drawHotel(g, X, Y, W, p, loonars) {
  g.fillStyle = '#9DB88A'; g.fillRect(X + 2, Y + 2, W - 4, W - 4);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X + 9, Y + 9, W - 14, W - 18);
  g.fillStyle = loonars ? '#F4ECD8' : '#BDB7AB'; g.fillRect(X + 6, Y + 6, W - 14, W - 18);
  g.fillStyle = loonars ? '#3D5E3F' : '#7F7F7F'; g.fillRect(X + 6, Y + 6, W - 14, 6);
  g.fillStyle = loonars ? '#85C1E9' : '#95A5A6';
  for (let yy = Y + 15; yy < Y + W - 16; yy += 7) for (let xx = X + 9; xx < X + W - 12; xx += 6) g.fillRect(xx, yy, 3, 4);
  if (loonars) { g.fillStyle = '#C4A05C'; g.fillRect(X + W / 2 - 8, Y + W - 14, 16, 4); }
  if (loonars && p && p.facilities.pool) { g.fillStyle = '#3FA7D6'; g.fillRect(X + W - 14, Y + W - 12, 10, 7); }
}
function drawOldBuilding(g, X, Y, W, T) {
  drawHotel(g, X, Y, W, null, false);
  if (T) {
    g.fillStyle = T.status === 'nego' ? '#F39C12' : '#2980B9';
    g.beginPath(); g.arc(X + W - 6, Y + 6, 6, 0, 7); g.fill();
    g.fillStyle = '#FFF'; g.font = '900 8px Nunito'; g.textAlign = 'center'; g.fillText(T.status === 'nego' ? '…' : '$', X + W - 6, Y + 9);
  }
}
function drawConstruction(g, X, Y, W, p, now) {
  g.fillStyle = '#A98B5D'; g.fillRect(X + 2, Y + 2, W - 4, W - 4);
  g.fillStyle = 'rgba(0,0,0,.08)'; for (let i = 6; i < W; i += 9) g.fillRect(X + 3, Y + i, W - 6, 3);
  g.strokeStyle = '#F1C40F'; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(X + 3, Y + 3, W - 6, W - 6); g.setLineDash([]);
  // derek
  const cx = X + W * 0.3, cy = Y + 8;
  g.strokeStyle = '#F39C12'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(cx, Y + W - 8); g.lineTo(cx, cy); g.lineTo(cx + W * 0.5, cy); g.stroke();
  const sw = Math.sin(now / 600) * 4;
  g.lineWidth = 1; g.beginPath(); g.moveTo(cx + W * 0.4 + sw, cy); g.lineTo(cx + W * 0.4 + sw, cy + 14); g.stroke();
  g.fillStyle = '#7F8C8D'; g.fillRect(cx + W * 0.4 + sw - 3, cy + 14, 6, 4);
  const T = PROP_TYPES[p.type];
  const prog = 1 - p.coreDaysLeft / T.coreDays;
  g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(X + 6, Y + W - 10, W - 12, 5);
  g.fillStyle = '#2ECC71'; g.fillRect(X + 6, Y + W - 10, (W - 12) * prog, 5);
}
function drawWahana(g, X, Y, W, p, now) {
  g.fillStyle = '#7CC36B'; g.fillRect(X + 2, Y + 2, W - 4, W - 4);
  g.strokeStyle = '#F1C40F'; g.lineWidth = 2; g.strokeRect(X + 3, Y + 3, W - 6, W - 6);
  const rides = p.wahana.rides;
  // bianglala
  const cx = X + 28, cy = Y + 30, R = 18, rot = now / 3000;
  g.strokeStyle = '#ECF0F1'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = rot + i * Math.PI / 4;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke();
    g.fillStyle = ['#E74C3C', '#3498DB', '#F1C40F', '#9B59B6'][i % 4]; g.fillRect(cx + Math.cos(a) * R - 2.5, cy + Math.sin(a) * R - 2, 5, 5);
  }
  g.strokeStyle = '#7F8C8D'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 10, cy + R + 4); g.lineTo(cx, cy); g.lineTo(cx + 10, cy + R + 4); g.stroke();
  if (rides.includes('coaster')) {
    g.strokeStyle = '#C0392B'; g.lineWidth = 2; g.beginPath();
    for (let i = 0; i <= 40; i++) { const x = X + 50 + i, y = Y + 22 + Math.sin(i / 5) * 9; i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    const k = (now / 40) % 40; g.fillStyle = '#F1C40F'; g.fillRect(X + 50 + k - 2, Y + 22 + Math.sin(k / 5) * 9 - 2, 5, 4);
  }
  if (rides.includes('waterpark')) { g.fillStyle = '#3FA7D6'; g.beginPath(); g.ellipse(X + 70, Y + 70, 18, 11, 0, 0, 7); g.fill(); g.strokeStyle = '#E67E22'; g.lineWidth = 3; g.beginPath(); g.arc(X + 62, Y + 62, 10, 3.5, 5.5); g.stroke(); }
  const tents = rides.filter(r => ['bumper', 'hantu', 'kereta'].includes(r)).length;
  for (let i = 0; i < tents; i++) {
    const tx = X + 10 + i * 15, ty = Y + W - 22;
    g.fillStyle = i % 2 ? '#E74C3C' : '#8E44AD'; g.beginPath(); g.moveTo(tx, ty + 12); g.lineTo(tx + 6, ty); g.lineTo(tx + 12, ty + 12); g.fill();
    g.fillStyle = '#FFF'; g.fillRect(tx + 5, ty + 7, 2, 5);
  }
  // pengunjung
  const v = Math.min(30, Math.round((p.wahana.visitors || 0) / 60));
  for (let i = 0; i < v; i++) { g.fillStyle = ['#E74C3C', '#F1C40F', '#3498DB', '#FFF'][i % 4]; g.fillRect(X + 8 + ((i * 37 + Math.floor(now / 900) * 3) % (W - 16)), Y + 56 + ((i * 19) % 16), 2, 2); }
}

// usaha wisata non-wahana: kafe, jeep, beach club, agrowisata
function drawAttr(g, X, Y, W, p, now) {
  const t = p.type;
  const ground = { cafe: '#9ACD7A', jeep: '#B79A6B', beachclub: '#F1DDA0', agro: '#86C46A' }[t] || '#7CC36B';
  g.fillStyle = ground; g.strokeStyle = '#4A3426'; g.lineWidth = 1.5; rr(g, X + 2, Y + 2, W - 4, W - 4, 6); g.fill(); g.stroke();
  if (t === 'cafe') {
    drawJoglo(g, X + 6, Y + 6, W - 12, W * 0.42, '#6D4C41', '#FFF4DE');
    for (let i = 0; i < 3; i++) {
      const ux = X + 10 + i * (W - 20) / 3 + 4, uy = Y + W * 0.62;
      g.fillStyle = ['#E74C3C', '#F1C40F', '#16A085'][i]; g.beginPath(); g.arc(ux, uy, 6, Math.PI, 0); g.fill();
      g.fillStyle = '#8D6E63'; g.fillRect(ux - 0.5, uy, 1, 6); g.fillStyle = '#FFF'; g.fillRect(ux - 4, uy + 6, 8, 2);
    }
    const st = Math.sin(now / 300) * 1.5; g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(X + W / 2 - 1 + st, Y + 2, 2, 4);
  } else if (t === 'jeep') {
    g.strokeStyle = '#8C6D46'; g.lineWidth = 4; g.beginPath();
    for (let i = 0; i <= 30; i++) { const a = i / 30 * Math.PI * 2; const x = X + W / 2 + Math.cos(a) * (W / 2 - 10), y = Y + W / 2 + 4 + Math.sin(a) * (W / 2 - 16); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    g.fillStyle = '#5E7F3A'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(X + 14 + i * (W - 28) / 3, Y + 12, 5, 0, 7); g.fill(); }
    const n = Math.max(1, Math.min(4, p.staff ? p.staff.filter(s => s.role === 'operator').length : 1));
    for (let i = 0; i < n; i++) {
      const a = now / 1600 + i * Math.PI * 2 / n;
      const x = X + W / 2 + Math.cos(a) * (W / 2 - 10), y = Y + W / 2 + 4 + Math.sin(a) * (W / 2 - 16);
      g.fillStyle = ['#2E7D32', '#F9A825', '#C62828', '#1565C0'][i]; g.fillRect(x - 4, y - 3, 8, 6);
      g.fillStyle = '#222'; g.fillRect(x - 4, y + 2, 2, 2); g.fillRect(x + 2, y + 2, 2, 2);
    }
  } else if (t === 'beachclub') {
    g.fillStyle = '#3FA7D6'; g.fillRect(X + 3, Y + W * 0.7, W - 6, W * 0.3 - 3);
    g.fillStyle = 'rgba(255,255,255,.7)'; const wv = Math.sin(now / 500) * 3; g.fillRect(X + 6 + wv, Y + W * 0.72, W - 16, 1.5);
    drawJoglo(g, X + W / 2 - 20, Y + 6, 40, 22, '#A1887F', '#FFF4DE');
    g.fillStyle = '#4FC3F7'; g.strokeStyle = '#4A3426'; g.lineWidth = 1; rr(g, X + W / 2 - 18, Y + 32, 36, 12, 3); g.fill(); g.stroke();
    for (let i = 0; i < 4; i++) { const lx = X + 10 + i * (W - 20) / 4; g.fillStyle = '#FFFFFF'; g.fillRect(lx, Y + W * 0.6, 8, 3); g.fillStyle = '#E74C3C'; g.beginPath(); g.arc(lx + 4, Y + W * 0.58, 4, Math.PI, 0); g.fill(); }
  } else if (t === 'agro') {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const x = X + 8 + c * (W - 16) / 6, y = Y + 30 + r * (W - 40) / 4;
      g.fillStyle = r % 2 ? '#2E7D32' : '#388E3C'; g.beginPath(); g.arc(x + 4, y + 4, 4, 0, 7); g.fill();
      if ((r + c) % 3 === 0) { g.fillStyle = r < 2 ? '#E53935' : '#FFB300'; g.fillRect(x + 3, y + 3, 2, 2); }
    }
    drawJoglo(g, X + 6, Y + 5, 24, 18, '#795548', '#FFF4DE');
    g.fillStyle = '#6D4C41'; g.fillRect(X + W - 30, Y + 10, 22, 2); g.fillRect(X + W - 28, Y + 6, 2, 10); g.fillRect(X + W - 12, Y + 6, 2, 10);
  }
  const v = Math.min(24, Math.round((p.wahana && p.wahana.visitors || 0) / 40));
  for (let i = 0; i < v; i++) { g.fillStyle = ['#E74C3C', '#F1C40F', '#3498DB', '#FFF'][i % 4]; g.fillRect(X + 8 + ((i * 37 + Math.floor(now / 900) * 3) % (W - 16)), Y + W * 0.5 + ((i * 19) % 12), 2, 2); }
}
function drawGlamping(g, X, Y, W, p, now) {
  g.fillStyle = '#7DCB5E'; g.strokeStyle = '#4A3426'; g.lineWidth = 1.5; rr(g, X + 2, Y + 2, W - 4, W - 4, 6); g.fill(); g.stroke();
  g.fillStyle = '#4E7F3A'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(X + 6 + i * (W - 12) / 6, Y + 14); g.lineTo(X + 10 + i * (W - 12) / 6, Y + 4); g.lineTo(X + 14 + i * (W - 12) / 6, Y + 14); g.fill(); }
  // api unggun
  const fx = X + W / 2, fy = Y + W / 2 + 4;
  g.fillStyle = '#6D4C41'; g.fillRect(fx - 5, fy + 2, 10, 2);
  g.fillStyle = Math.sin(now / 120) > 0 ? '#FF7043' : '#FFCA28'; g.beginPath(); g.moveTo(fx - 3, fy + 2); g.lineTo(fx, fy - 5); g.lineTo(fx + 3, fy + 2); g.fill();
  const cols = W > 70 ? 4 : 3; let i = 0;
  for (const r of p.rooms) {
    const cx = X + 8 + (i % cols) * ((W - 16) / cols), cy = Y + 18 + Math.floor(i / cols) * 16;
    if (cy + 12 > Y + W - 4) break;
    if (Math.abs(cy + 6 - fy) < 8 && Math.abs(cx + 6 - fx) < 10) { i++; continue; }
    if (r.st === 'BUILD') drawScaffold(g, cx, cy, 12, 11);
    else {
      const col = r.type === 'suite' ? '#B3E5FC' : r.type === 'deluxe' ? '#C8A165' : '#FFF8E1';
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(cx + 7, cy + 12, 7, 2, 0, 0, 7); g.fill();
      g.fillStyle = col; g.strokeStyle = '#4A3426'; g.lineWidth = 0.8; g.beginPath(); g.arc(cx + 6, cy + 11, 6, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = r.st === 'OC' ? '#FFE27A' : '#5D4037'; g.fillRect(cx + 5, cy + 7, 2, 4);
    }
    i++;
  }
  if (!p.rooms.length) { g.fillStyle = 'rgba(0,0,0,.5)'; g.font = '700 6px Nunito'; g.textAlign = 'center'; g.fillText('belum ada tenda', X + W / 2, Y + W - 10); }
}

// properti milik owner lain (multiplayer)
function drawRival(g, X, Y, W, rv, now, st) {
  const i = rv.info, col = rv.player.color || '#999';
  if (i.reserved) {
    g.fillStyle = '#F5D77A'; rr(g, X + 2, Y + 2, W - 4, W - 4, 6); g.fill();
    g.strokeStyle = col; g.lineWidth = 2.5; rr(g, X + 2, Y + 2, W - 4, W - 4, 6); g.stroke();
    g.fillStyle = col; g.beginPath(); g.arc(X + W / 2, Y + W / 2, 5, 0, 7); g.fill();
    g.fillStyle = '#FFF'; g.font = '900 7px Nunito'; g.textAlign = 'center'; g.fillText('★', X + W / 2, Y + W / 2 + 2.5);
    return;
  }
  if (i.nego) {
    drawHotel(g, X, Y, W, null, false);
    g.fillStyle = col; g.beginPath(); g.arc(X + W - 6, Y + 6, 6, 0, 7); g.fill();
    g.fillStyle = '#FFF'; g.font = '900 8px Nunito'; g.textAlign = 'center'; g.fillText('…', X + W - 6, Y + 9);
  } else if (i.building) {
    g.fillStyle = '#A98B5D'; g.fillRect(X + 2, Y + 2, W - 4, W - 4);
    g.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 6; k < W; k += 9) g.fillRect(X + 3, Y + k, W - 6, 3);
    g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([5, 4]); g.strokeRect(X + 3, Y + 3, W - 6, W - 6); g.setLineDash([]);
    g.fillStyle = '#F39C12'; g.fillRect(X + W * 0.3, Y + 8, 2, W - 16); g.fillRect(X + W * 0.3, Y + 8, W * 0.45, 2);
  } else if (i.type === 'hotel' || (st && st.status === 'thirdparty')) {
    drawHotel(g, X, Y, W, null, true);
    g.fillStyle = col; g.fillRect(X + 6, Y + 6, W - 14, 6);
  } else {
    g.fillStyle = i.type === 'wahana' ? '#7CC36B' : '#8FC46F'; g.fillRect(X + 2, Y + 2, W - 4, W - 4);
    g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(X + 3, Y + 3, W - 6, W - 6);
    const n = clamp(Math.ceil((i.total || i.rooms || 1) / 2), 1, i.type === 'resort' ? 9 : 5);
    const cols = n > 4 ? 3 : 2, cw = (W - 16) / cols, chh = Math.min(cw * 0.8, (W - 26) / Math.ceil(n / cols));
    for (let k = 0; k < n; k++) {
      const cx = X + 8 + (k % cols) * cw, cy = Y + 8 + Math.floor(k / cols) * (chh + 3);
      drawJoglo(g, cx + 2, cy, cw - 6, chh, col, '#F4ECD8');
      if (i.concept === 'private') { g.fillStyle = '#3FA7D6'; g.fillRect(cx + cw - 8, cy + chh * 0.6, 5, 4); }
    }
  }
  // bendera pemilik
  const fx = X + 6, fy = Y + 4 + Math.sin(now / 400 + X) * 0.6;
  g.fillStyle = '#4A3426'; g.fillRect(fx, fy, 1.5, 14);
  g.fillStyle = col; g.beginPath(); g.moveTo(fx + 1.5, fy); g.lineTo(fx + 11, fy + 3.5); g.lineTo(fx + 1.5, fy + 7); g.fill();
  // nama
  g.font = '800 8px Nunito, sans-serif'; g.textAlign = 'center';
  const nm0 = rv.player.name + ' · ' + (i.name || 'Properti');
  const nm = nm0.length > 24 ? nm0.slice(0, 23) + '…' : nm0;
  const tw = g.measureText(nm).width + 10;
  g.fillStyle = '#FFF9EC'; g.strokeStyle = col; g.lineWidth = 2;
  rr(g, X + W / 2 - tw / 2, Y + W - 3, tw, 12, 6); g.fill(); g.stroke();
  g.fillStyle = '#4A3426'; g.fillText(nm, X + W / 2, Y + W + 6);
}
function rivalTip(rv) {
  const i = rv.info, who = `<span style="color:${rv.player.color}">●</span> Milik <b>${esc(rv.player.name)}</b>`;
  if (i.nego) return `<b>${esc(i.name || 'Properti')}</b><br>${who} sedang bernegosiasi`;
  if (i.building) return `<b>${esc(i.name)}</b><br>${who}<br>Sedang dibangun`;
  if (i.type === 'wahana') return `<b>${esc(i.name)}</b><br>${who}<br>Wahana · ⭐ ${(i.rating || 0).toFixed(2)}`;
  return `<b>${esc(i.name)}</b><br>${who}<br>${i.rooms} kamar · ${fmtS(i.price)}/malam · ⭐ ${(i.rating || 0).toFixed(2)}`;
}

// tooltip kavling
function plotTip(pl) {
  const st = S.plots[pl.id] || { status: 'available' };
  const d = districtOf(pl.city, pl.district);
  if (!st.propId && typeof MP !== 'undefined') { const rv = MP.rivalAt(pl.id); if (rv) return rivalTip(rv); }
  if (st.status === 'available') return `<b>Lahan disewakan — ${d.name}</b><br>${pl.size === 'L' ? 'Lahan besar (resort/wahana)' : 'Lahan villa (maks. 10 kamar)'}<br>Sewa ${fmtS(pl.size === 'L' ? d.leaseL : d.leaseS)}/tahun`;
  if (st.status === 'thirdparty') { const T = S.acq.find(a => a.plotId === pl.id); return T ? `<b>${esc(T.name)}</b><br>${T.kind}, ${T.rooms} kamar · rating ${T.rating.toFixed(1)}<br>${T.status === 'nego' ? 'Sedang negosiasi' : 'Bisa dibeli / dikelola (operator)'}` : 'Properti pihak ketiga'; }
  const p = P(st.propId);
  if (!p) return d.name;
  if (p.coreDaysLeft > 0) return `<b>${esc(p.name)}</b><br>Sedang dibangun: ${p.coreDaysLeft} hari lagi`;
  if (isAttr(p)) return `<b>${esc(p.name)}</b><br>Pengunjung hari ini: ${p.wahana.visitors || 0}<br>Rating ${propRating(p).toFixed(2)}`;
  const occ = p.rooms.filter(r => r.st === 'OC').length;
  return `<b>${esc(p.name)}</b><br>${occ}/${sellableRooms(p).length} kamar terisi · ⭐ ${propRating(p).toFixed(2)}<br>${p.mode === 'operator' ? 'Dikelola (operator)' : 'Milik Loonars'}`;
}
