// =====================================================================
// Suasana: pencahayaan waktu (pagi, siang, sore keemasan, malam),
// bayangan yang mengikuti matahari, lampu malam, dan detail hidup di peta
// (kilau air, kapal, burung, asap dapur). Semua digambar di atas kanvas
// yang sudah ada, tanpa aset gambar tambahan.
// =====================================================================

const MOOD_PRESET = { pagi: 7.2, siang: 12, sore: 17.2, malam: 21 };
const Mood = {
  // Jam suasana (0–24). Otomatis: ikut jam dunia multiplayer bila satu hari
  // game ≥ 1 menit; selain itu siklus santai 6 menit dengan malam dipadatkan,
  // supaya kecepatan simulasi tinggi tidak membuat layar berkedip.
  hour(now) {
    const set = (S && S.settings && S.settings.mood) || 'auto';
    if (MOOD_PRESET[set] != null) return MOOD_PRESET[set];
    if (typeof MP !== 'undefined' && MP.on && MP.world && MP.world.ms_per_day >= 60000) return (MP.dayFrac() * 24) % 24;
    const p = ((now || performance.now()) / 360000 + 0.62) % 1;
    if (p < 0.75) return 6 + p / 0.75 * 12;
    if (p < 0.85) return 18 + (p - 0.75) / 0.1 * 2;
    return (20 + (p - 0.85) / 0.15 * 10) % 24;
  },
  // nilai pencahayaan untuk jam tertentu
  light(h) {
    const ramp = (a, b) => clamp((h - a) / (b - a), 0, 1);
    const night = h >= 19 ? ramp(18.6, 20.2) : h < 6 ? 1 : 1 - ramp(5, 6.6);
    const warm = h < 12 ? 1 - ramp(6.3, 8.5) : ramp(14.8, 17.4) * (1 - ramp(18.3, 19.4));
    const dawn = h < 12 ? 1 - ramp(5.6, 7.4) : 0;
    const sun = clamp((h - 6) / 12, 0, 1);             // 0 = terbit di timur, 1 = terbenam di barat
    return { h, night, warm, dawn, sun, shadowDx: (sun - 0.5) * 2 * 7, shadowA: 0.18 * (1 - night) };
  },
  label(h) {
    const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
    const ic = h < 5 || h >= 19 ? '🌙' : h < 7.5 ? '🌅' : h < 15 ? '☀️' : h < 18.5 ? '🌇' : '🌆';
    return `${ic} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  },
  // tint seluruh area (koordinat saat ini) — dipanggil setelah dunia digambar
  apply(g, x, y, w, h, L, strength) {
    const k = strength == null ? 1 : strength;
    g.save();
    if (L.warm > 0.01) {
      g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(255,140,40,${0.55 * L.warm * k})`; g.fillRect(x, y, w, h);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(255,214,170,${0.28 * L.warm * k})`; g.fillRect(x, y, w, h);
    }
    if (L.dawn > 0.01) { g.globalCompositeOperation = 'soft-light'; g.fillStyle = `rgba(255,150,170,${0.45 * L.dawn * k})`; g.fillRect(x, y, w, h); }
    if (L.night > 0.01) { g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgba(48,62,128,${0.62 * L.night * k})`; g.fillRect(x, y, w, h); }
    g.restore();
  },
  // cahaya lampu (aditif), hanya terlihat saat gelap
  glow(g, x, y, r, L, col) {
    if (L.night < 0.05) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = col || '255,200,110';
    gr.addColorStop(0, `rgba(${c},${0.55 * L.night})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    g.restore();
  },
  // matahari terbenam / bulan di langit peta (pojok)
  sky(g, W, H, L) {
    if (L.warm < 0.05 && L.night < 0.3) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    const x = W * (0.15 + 0.7 * L.sun), y = H * 0.02;
    const gr = g.createRadialGradient(x, y, 0, x, y, W * 0.38);
    if (L.night > 0.3) { gr.addColorStop(0, `rgba(150,170,255,${0.10 * L.night})`); gr.addColorStop(1, 'rgba(150,170,255,0)'); }
    else { gr.addColorStop(0, `rgba(255,170,80,${0.2 * L.warm})`); gr.addColorStop(1, 'rgba(255,120,40,0)'); }
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.restore();
  },
};

// ---------------------------------------------------------------------
// Detail hidup di peta kota
// ---------------------------------------------------------------------
const MapLife = {
  city: null,
  prepare(cityId, m) {
    if (this.city === cityId) return;
    this.city = cityId;
    this.water = []; this.sea = []; this.lamps = []; this.seaRows = {};
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
      const t = m.t[y][x];
      if (t === 'W') this.water.push([x, y]);
      if (t === 'O') { this.sea.push([x, y]); (this.seaRows[y] = this.seaRows[y] || []).push(x); }
      if (t === 'R' && (x * 7 + y * 3) % 5 === 0) this.lamps.push([x, y]);
      if (t === 'U' && (x * 5 + y * 11) % 3 === 0) this.lamps.push([x, y, 1]);
    }
    const rows = Object.keys(this.seaRows).map(Number).filter(y => this.seaRows[y].length > 8);
    this.boats = rows.length ? Array.from({ length: Math.min(4, rows.length) }, (_, i) => {
      const y = rows[(i * 7) % rows.length], xs = this.seaRows[y];
      return { y, x0: Math.min(...xs), x1: Math.max(...xs) + 1, x: Math.min(...xs) + Math.random() * (xs.length), v: (0.15 + Math.random() * 0.2) * (i % 2 ? -1 : 1), sail: i % 2 ? '#FDFEFE' : '#F6D7A7' };
    }) : [];
    this.birds = Array.from({ length: 3 }, (_, i) => ({ x: Math.random() * GRID_W * TS, y: (0.1 + Math.random() * 0.6) * GRID_H * TS, v: 18 + Math.random() * 14, n: 3 + i }));
    this.last = performance.now();
  },
  draw(g, now, L) {
    const dt = Math.min(0.1, (now - (this.last || now)) / 1000); this.last = now;
    // kilau air: garis cahaya yang berkedip, hangat saat sore
    const col = L.warm > 0.3 ? '255,210,150' : L.night > 0.5 ? '190,205,255' : '255,255,255';
    for (let i = 0; i < this.water.length; i += 2) {
      const [x, y] = this.water[i], a = Math.max(0, Math.sin(now / 700 + i * 1.7));
      if (a < 0.35) continue;
      g.fillStyle = `rgba(${col},${(a - 0.35) * 0.9})`; g.fillRect(x * TS + 9 + (i % 3) * 3, y * TS + 8 + ((i * 7) % 14), 6, 1.5);
    }
    for (let i = 0; i < this.sea.length; i += 3) {
      const [x, y] = this.sea[i], a = Math.max(0, Math.sin(now / 900 + i * 2.3));
      if (a < 0.4) continue;
      g.fillStyle = `rgba(${col},${(a - 0.4) * 0.8})`; g.fillRect(x * TS + 4 + (i % 5) * 4, y * TS + 6 + ((i * 11) % 20), 9, 1.5);
    }
    // jalur pantulan matahari di laut saat sore
    if (L.warm > 0.2 && this.sea.length) {
      const sx = (0.15 + 0.7 * L.sun) * GRID_W * TS;
      for (let i = 0; i < 14; i++) {
        const yy = (GRID_H - 1 - (i % 3)) * TS + (i * 7) % TS, a = 0.25 + 0.25 * Math.sin(now / 300 + i);
        g.fillStyle = `rgba(255,200,120,${a * L.warm})`; g.fillRect(sx - 14 + ((i * 13) % 28), yy, 8 + (i % 3) * 4, 1.5);
      }
    }
    // kapal
    for (const b of this.boats) {
      b.x += b.v * dt; if (b.x > b.x1) b.x = b.x0; if (b.x < b.x0) b.x = b.x1;
      const X = b.x * TS, Y = b.y * TS + TS / 2 + Math.sin(now / 600 + b.y) * 1.2, f = b.v < 0 ? -1 : 1;
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X - 10 * f - (f < 0 ? 6 : 0), Y + 2, 6, 1);
      g.fillStyle = '#6D4C41'; g.beginPath(); g.moveTo(X - 7, Y - 1); g.lineTo(X + 7, Y - 1); g.lineTo(X + 5, Y + 2); g.lineTo(X - 5, Y + 2); g.fill();
      g.fillStyle = '#4A3426'; g.fillRect(X - 0.5, Y - 11, 1, 10);
      g.fillStyle = b.sail; g.beginPath(); g.moveTo(X + 0.5, Y - 11); g.lineTo(X + 6 * f, Y - 2); g.lineTo(X + 0.5, Y - 2); g.fill();
      Mood.glow(g, X, Y - 2, 7, L);
    }
    // burung (siang–sore)
    if (L.night < 0.5) for (const b of this.birds) {
      b.x += b.v * dt; if (b.x > GRID_W * TS + 40) { b.x = -40; b.y = (0.1 + Math.random() * 0.6) * GRID_H * TS; }
      g.strokeStyle = `rgba(60,40,30,${0.7 * (1 - L.night)})`; g.lineWidth = 1;
      for (let i = 0; i < b.n; i++) {
        const bx = b.x - i * 7, by = b.y + Math.abs(i - (b.n - 1) / 2) * 4 + Math.sin(now / 400 + i) * 1.5, fl = Math.sin(now / 120 + i) * 1.5;
        g.beginPath(); g.moveTo(bx - 3, by - fl); g.lineTo(bx, by); g.lineTo(bx + 3, by - fl); g.stroke();
      }
    }
  },
  // bayangan bangunan & asap dapur untuk properti — dipanggil sebelum kavling digambar
  shadows(g, plots, L) {
    if (L.shadowA < 0.02) return;
    g.fillStyle = `rgba(30,20,10,${L.shadowA})`;
    for (const pl of plots) {
      const st = S.plots[pl.id]; if (!st || !st.propId) continue;
      const X = pl.x * TS, Y = pl.y * TS, W = pl.n * TS;
      rr(g, X + 3 + L.shadowDx, Y + 5, W - 4, W - 4, 7); g.fill();
    }
  },
  smoke(g, plots, now, L) {
    for (const pl of plots) {
      const st = S.plots[pl.id]; if (!st || !st.propId) continue;
      const p = P(st.propId); if (!p || p.coreDaysLeft > 0) continue;
      const X = pl.x * TS + 15, Y = pl.y * TS + 6;
      for (let i = 0; i < 3; i++) {
        const k = ((now / 2400) + i / 3 + (pl.x % 7) / 7) % 1;
        g.fillStyle = `rgba(245,245,245,${0.45 * (1 - k)})`;
        g.beginPath(); g.arc(X + Math.sin(k * 6 + i) * 2 + k * 6, Y - k * 16, 1.5 + k * 3, 0, 7); g.fill();
      }
    }
  },
  lights(g, plots, L) {
    if (L.night < 0.05) return;
    for (const [x, y, urban] of this.lamps) Mood.glow(g, x * TS + TS / 2, y * TS + TS / 2, urban ? 14 : 10, L, urban ? '255,215,140' : '255,190,100');
    for (const pl of plots) {
      const st = S.plots[pl.id]; if (!st || !st.propId) continue;
      const p = P(st.propId); if (!p || p.coreDaysLeft > 0) continue;
      const X = pl.x * TS, Y = pl.y * TS, W = pl.n * TS;
      Mood.glow(g, X + W / 2, Y + W / 2, W * 0.75, L, '255,205,120');
      if (p.facilities && p.facilities.pool) Mood.glow(g, X + W - 13, Y + W - 11, 14, L, '120,220,255');
    }
  },
};
