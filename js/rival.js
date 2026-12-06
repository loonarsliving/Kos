// =====================================================================
// Persaingan antar pemain di Dunia Loonars:
// lelang lahan premium, tawaran akuisisi usaha, bajak staf, perang harga.
// Server hanya mencatat lelang & pesan antar pemain; tiap klien
// memproses bagiannya sendiri (penjual melepas usaha, pembeli menerima).
// =====================================================================
const PREMIUM_BOOST = 1.12;      // lahan premium hasil lelang: +12% permintaan
const AUCTION_TARGET = 4;        // jumlah lelang terbuka yang dijaga di dunia
const POACH_OFFERS = {
  premium: { name: 'Gaji premium', mult: 1.35, fee: 2 },
  bonus:   { name: 'Gaji premium + bonus tanda tangan', mult: 1.6, fee: 4 },
};

const Rival = {
  auctions: [], actions: [], busy: new Set(), lastOpen: 0,

  st() { S.rival = S.rival || { paid: {}, done: {}, lastPi: {} }; return S.rival; },
  now() { return Date.now() + (MP.offset || 0); },
  openAt(plotId) { return this.auctions.find(a => !a.settled && a.plot_id === plotId && Date.parse(a.ends_at) > this.now()); },
  pname(id) { if (id === MP.me) return S.player.name; const p = MP.players.get(id); return p ? p.name : 'owner lain'; },
  minBid(a) { return Math.max(a.min_bid, a.top_bid ? Math.ceil(a.top_bid * 1.05) : 0); },
  leftText(a) {
    const s = Math.max(0, (Date.parse(a.ends_at) - this.now()) / 1000);
    const days = s / (MP.world ? MP.world.ms_per_day / 1000 : 300);
    return s < 60 ? 'kurang dari 1 menit' : s < 3600 ? Math.round(s / 60) + ' menit' : (s / 3600).toFixed(1).replace('.', ',') + ' jam';
  },

  // dipanggil MP.poll dengan data state dari server
  update(st) {
    this.auctions = st.auctions || [];
    this.actions = st.actions || [];
    if (!S || !MP.on) return;
    this.st();
    this.settleDue();
    this.collectWins();
    this.handleIncoming();
    this.handleReplies();
    this.priceWatch();
    this.maybeOpen();
  },

  // ---------- lelang lahan ----------
  settleDue() {
    let n = 0;
    for (const a of this.auctions) {
      if (a.settled || Date.parse(a.ends_at) > this.now() || this.busy.has('s' + a.id) || n++ >= 2) continue;
      this.busy.add('s' + a.id);
      MP.rpc('tycoon_auction_settle', { ...MP.auth(), p_auction: a.id }).catch(() => {}).finally(() => this.busy.delete('s' + a.id));
    }
  },
  collectWins() {
    const R = this.st();
    for (const a of this.auctions) {
      if (a.settled && a.top_player !== MP.me && R.bids && R.bids[a.id] && !R.paid[a.id]) {
        R.paid[a.id] = true; const pl = plotById(a.plot_id);
        addLog(`🔨 Kalah lelang lahan ${pl ? districtOf(pl.city, pl.district).name : ''}: dimenangkan ${this.pname(a.top_player)} dengan ${fmtS(a.top_bid)}. Kas tidak terpotong.`, 'warn');
        continue;
      }
      if (!a.settled || a.top_player !== MP.me || R.paid[a.id]) continue;
      const row = MP.plots.get(a.plot_id);
      if (!row || row.player_id !== MP.me) continue;   // lahan sudah dilepas (mis. mulai ulang)
      R.paid[a.id] = true;
      const pl = plotById(a.plot_id);
      if (!pl) continue;
      const d = districtOf(pl.city, pl.district);
      addCash(-a.top_bid);
      S.plots[a.plot_id] = { status: 'reserved', premium: true, paid: a.top_bid };
      if (!S.unlocked[pl.city]) S.unlocked[pl.city] = true, normalizeState();
      addLog(`🏆 Kamu MENANG lelang lahan premium di ${d.name}, ${CITIES[pl.city].short} — premi hak sewa ${fmtS(a.top_bid)}. Lahan sudah atas namamu; bangun kapan saja (sewa tahunan tetap dibayar saat membangun). Usaha di lahan premium mendapat +${Math.round((PREMIUM_BOOST - 1) * 100)}% tamu.`, 'gold');
      mpPost(`🏆 ${S.player.name} memenangkan lelang lahan premium di ${d.name} seharga ${fmtS(a.top_bid)}.`);
      if (window.UI) UI.toast('🏆 Menang lelang lahan ' + d.name);
    }
  },
  // menjaga selalu ada beberapa lelang lahan premium di dunia
  maybeOpen() {
    const open = this.auctions.filter(a => !a.settled).length;
    if (open >= AUCTION_TARGET || Date.now() - this.lastOpen < 90000 || !S.props.length) return;
    this.lastOpen = Date.now();
    const cands = [];
    for (const cid in S.unlocked) {
      if (!S.unlocked[cid]) continue;
      for (const pl of genCityMap(cid).plots) {
        if (MP.plots.has(pl.id) || this.openAt(pl.id) || (S.plots[pl.id] || {}).status !== 'available') continue;
        const d = districtOf(pl.city, pl.district);
        cands.push({ pl, score: refADR(d) * d.baseOcc * (pl.size === 'L' ? 1.4 : 1) * (0.8 + Math.random() * 0.4) });
      }
    }
    if (!cands.length) return;
    cands.sort((a, b) => b.score - a.score);
    const { pl } = cands[Math.floor(Math.random() * Math.min(8, cands.length))];
    const d = districtOf(pl.city, pl.district), lease = pl.size === 'L' ? d.leaseL : d.leaseS;
    MP.rpc('tycoon_auction_open', { ...MP.auth(), p_plot: pl.id, p_min: Math.round(lease * 1.5 / 1e6) * 1e6, p_minutes: 120 })
      .then(r => { if (r && r.ok) mpPost(`🔨 Lelang lahan premium dibuka di ${d.name}, ${CITIES[pl.city].short}. Tutup ±2 jam lagi!`); }).catch(() => {});
  },
  async bid(id, amount) {
    const a = this.auctions.find(x => x.id === id);
    if (!a) return { ok: false, msg: 'Lelang tidak ditemukan' };
    if (!canAfford(amount)) return { ok: false, msg: 'Kas tidak cukup untuk tawaran ini' };
    const r = await MP.rpc('tycoon_bid', { ...MP.auth(), p_auction: id, p_amount: Math.round(amount) });
    if (r.ok) {
      const R = this.st(); R.bids = R.bids || {}; R.bids[id] = true;
      const pl = plotById(a.plot_id), d = pl ? districtOf(pl.city, pl.district) : null;
      addLog(`🔨 Kamu menawar ${fmtS(amount)} untuk lahan premium ${d ? d.name : ''}. Bila ada yang menawar lebih tinggi, kas tidak terpotong.`, 'info');
      if (a.top_player && a.top_player !== MP.me) mpPost(`🔨 ${S.player.name} menawar ${fmtS(amount)} untuk lahan premium ${d ? d.name : ''}, mengungguli ${this.pname(a.top_player)}.`);
      await MP.poll();
    }
    return r.ok ? { ok: true } : { ok: false, msg: r.msg || 'Tawaran ditolak' };
  },

  // ---------- aksi antar pemain ----------
  async send(to, kind, payload) {
    const r = await MP.rpc('tycoon_act_send', { ...MP.auth(), p_to: to, p_kind: kind, p_payload: payload });
    if (r.ok) await MP.poll();
    return r.ok ? { ok: true } : { ok: false, msg: r.msg || 'Gagal mengirim' };
  },
  reply(id, status, reply) { return MP.rpc('tycoon_act_reply', { ...MP.auth(), p_id: id, p_status: status, p_reply: reply || {} }); },
  close(id) { return MP.rpc('tycoon_act_close', { ...MP.auth(), p_id: id }).catch(() => {}); },
  cancel(id) { return MP.rpc('tycoon_act_cancel', { ...MP.auth(), p_id: id }).then(() => MP.poll()); },

  // nilai wajar kasar usaha pesaing dari info publiknya
  estValue(i) {
    if (!i || !i.type) return 0;
    const T = PROP_TYPES[i.type] || {}, rooms = i.rooms || 0;
    const build = (T.core || 150e6) + rooms * ROOM_TYPES.standard.build * (T.unitMult || 1) * (i.concept === 'private' ? 1.6 : 1);
    const profitY = rooms * (i.occ || 0) * 30.4 * (i.price || 0) * 0.3 * 12;
    return Math.round(Math.max(build * 0.9, build * 0.5 + profitY * 4) / 1e6) * 1e6;
  },
  offerBuy(plotId, price) {
    const row = MP.plots.get(plotId); if (!row || row.player_id === MP.me) return Promise.resolve({ ok: false, msg: 'Bukan usaha owner lain' });
    if (!(price > 0)) return Promise.resolve({ ok: false, msg: 'Isi harga' });
    if (!canAfford(price)) return Promise.resolve({ ok: false, msg: 'Kas tidak cukup — penjual akan menagih begitu menerima' });
    const i = row.info || {};
    addLog(`💼 Tawaran beli ${fmtS(price)} dikirim ke ${this.pname(row.player_id)} untuk “${i.name}”. Menunggu jawaban (owner harus online).`, 'info');
    return this.send(row.player_id, 'buy', { plot_id: plotId, name: i.name, price: Math.round(price), buyer: S.player.name });
  },
  offerPoach(to, role, offer, propId) {
    const O = POACH_OFFERS[offer], fee = STAFF_ROLES[role].salary * S.wageIndex * O.fee;
    if (!P(propId)) return Promise.resolve({ ok: false, msg: 'Pilih properti tujuan' });
    if (!canAfford(fee)) return Promise.resolve({ ok: false, msg: 'Kas tidak cukup untuk fee headhunter' });
    addCash(-fee);
    addLog(`🕵️ Headhunter dikirim untuk membajak ${STAFF_ROLES[role].name} milik ${this.pname(to)} (${O.name}). Fee ${fmtS(fee)} tidak kembali.`, 'info');
    return this.send(to, 'poach', { role, offer, propId, from: S.player.name });
  },

  // penerima: bajak staf diproses otomatis, tawaran beli menunggu keputusan
  handleIncoming() {
    for (const a of this.actions) {
      if (a.to !== MP.me || a.status !== 'open' || this.busy.has('i' + a.id)) continue;
      if (a.kind === 'poach') { this.busy.add('i' + a.id); this.resolvePoach(a); }
      else if (a.kind === 'buy') {
        const R = this.st();
        if (!R.done['seen' + a.id]) {
          R.done['seen' + a.id] = true;
          addLog(`💼 ${a.payload.buyer || this.pname(a.from)} menawar beli “${a.payload.name}” seharga ${fmtS(a.payload.price)}. Jawab di menu ⚔️ Persaingan.`, 'gold');
          if (window.UI) UI.toast('💼 Ada tawaran beli usahamu');
        }
        const st = S.plots[a.payload.plot_id];
        if (!st || !st.propId || Date.now() + MP.offset - Date.parse(a.created_at) > 48 * 3600e3) { this.busy.add('i' + a.id); this.reply(a.id, 'declined', { why: 'kedaluwarsa' }).catch(() => {}); }
      }
    }
  },
  resolvePoach(a) {
    const { role, offer } = a.payload, O = POACH_OFFERS[offer] || POACH_OFFERS.premium;
    const pool = [];
    for (const p of S.props) for (const s of p.staff) if (s.role === role) pool.push({ p, s });
    let reply;
    if (!pool.length) reply = { ok: false, why: 'none' };
    else {
      pool.sort((x, y) => x.s.morale - y.s.morale);
      const { p, s } = pool[0];
      const lv = SALARY_LEVELS[s.level].mult;
      const ch = clamp(0.3 + (O.mult - lv) * 0.9 + (60 - s.morale) / 120 - (staffCount(p, 'manager') ? 0.1 : 0), 0.05, 0.85);
      if (Math.random() < ch) {
        p.staff = p.staff.filter(x => x !== s);
        for (const o of p.staff) o.morale = Math.max(5, o.morale - 2);
        addLog(`🕵️ ${s.name} (${STAFF_ROLES[role].name}, ${p.name}) DIBAJAK ${a.payload.from || this.pname(a.from)} dengan ${O.name.toLowerCase()}. 💡 Gaji premium & moral tinggi membuat staf setia.`, 'bad', p.id);
        reply = { ok: true, staff: { name: s.name, role, level: s.level, morale: s.morale }, prop: p.name };
      } else {
        s.morale = Math.min(100, s.morale + 4);
        addLog(`🛡️ ${s.name} di ${p.name} menolak tawaran bajakan dari ${a.payload.from || this.pname(a.from)} — tetap setia.`, 'good', p.id);
        reply = { ok: false, why: 'loyal', name: s.name };
      }
    }
    this.reply(a.id, 'done', reply).catch(() => this.busy.delete('i' + a.id));
  },
  async acceptBuy(id) {
    const a = this.actions.find(x => x.id === id);
    if (!a || a.status !== 'open') return { ok: false, msg: 'Tawaran sudah tidak berlaku' };
    const plotId = a.payload.plot_id, st = S.plots[plotId], p = st && P(st.propId);
    if (!p) return { ok: false, msg: 'Usaha tidak ditemukan' };
    if (p.mode === 'operator') return { ok: false, msg: 'Properti ini milik pihak ketiga (kamu hanya operator) — tidak bisa dijual' };
    const snap = this.snapshot(p);
    this.busy.add('i' + id);
    const r = await this.reply(id, 'accepted', { prop: snap, plot: { ...st, propId: null } });
    if (!r || !r.ok) { this.busy.delete('i' + id); return { ok: false, msg: 'Gagal: ' + ((r && r.msg) || 'coba lagi') }; }
    const book = p.capex || 0;
    removeProperty(p);
    S.plots[plotId] = { status: 'available' };
    MP.plots.set(plotId, { plot_id: plotId, player_id: a.from, info: MP.plots.get(plotId) ? MP.plots.get(plotId).info : {} });
    addCash(a.payload.price);
    addLog(`🤝 “${p.name}” dijual ke ${a.payload.buyer || this.pname(a.from)} seharga ${fmtS(a.payload.price)} (nilai buku ±${fmtS(book)}). Staf, kamar & ulasan ikut pindah.`, 'gold');
    mpPost(`🤝 ${S.player.name} menjual “${p.name}” ke ${a.payload.buyer || this.pname(a.from)} seharga ${fmtS(a.payload.price)}.`);
    MP.sync(true).catch(() => {});
    return { ok: true };
  },
  declineBuy(id) { this.busy.add('i' + id); return this.reply(id, 'declined', { why: 'ditolak' }).then(() => MP.poll()); },
  snapshot(p) {
    const q = JSON.parse(JSON.stringify(p));
    q.bookings = []; q.reviews = (q.reviews || []).slice(-15); q.reports = (q.reports || []).slice(-12);
    for (const r of q.rooms) { if (r.st === 'OC') r.st = 'VD'; r.bid = null; }
    return q;
  },

  // pengirim: proses jawaban
  handleReplies() {
    const R = this.st();
    for (const a of this.actions) {
      if (a.from !== MP.me || !['accepted', 'declined', 'done'].includes(a.status) || R.done[a.id]) continue;
      R.done[a.id] = true;
      const rp = a.reply || {}, who = this.pname(a.to);
      if (a.kind === 'buy') {
        if (a.status === 'accepted' && rp.prop) this.receiveProp(a, rp);
        else addLog(`💼 ${who} ${rp.why === 'kedaluwarsa' ? 'tidak menjawab' : 'menolak'} tawaran belimu untuk “${a.payload.name}”.`, 'warn');
      } else if (a.kind === 'poach') {
        if (rp.ok && rp.staff) {
          const p = P(a.payload.propId) || S.props[0];
          if (p) {
            const O = POACH_OFFERS[a.payload.offer] || POACH_OFFERS.premium;
            p.staff.push({ id: 'E' + (S.seq++), name: rp.staff.name, role: rp.staff.role, level: 'premium', morale: 80, hired: S.day, poached: true });
            addLog(`🕵️ Berhasil! ${rp.staff.name} (${STAFF_ROLES[rp.staff.role].name}) pindah dari ${rp.prop || who} ke ${p.name} dengan ${O.name.toLowerCase()}.`, 'good', p.id);
          }
        } else addLog(rp.why === 'none' ? `🕵️ ${who} tidak punya ${STAFF_ROLES[a.payload.role].name} — headhunter pulang tangan kosong.` : `🕵️ ${rp.name || 'Staf'} milik ${who} menolak tawaranmu — tetap setia.`, 'warn');
      }
      this.close(a.id);
    }
  },
  receiveProp(a, rp) {
    const q = rp.prop, oldId = q.id;
    q.id = 'P' + (S.seq++);
    for (const s of q.staff || []) s.id = 'E' + (S.seq++);
    q.mode = 'own'; q.bookings = [];
    if (!q.permits) initPermits(q, 'existing');
    S.props.push(q);
    S.plots[a.payload.plot_id] = Object.assign({ status: 'leased', leaseYearly: 0, leaseUntil: S.day + 365 }, rp.plot || {}, { propId: q.id });
    if (!S.unlocked[q.city]) { S.unlocked[q.city] = true; normalizeState(); }
    addCash(-a.payload.price);
    addLog(`🏷️ AKUISISI BERHASIL: “${q.name}” dibeli dari ${this.pname(a.to)} seharga ${fmtS(a.payload.price)}. ${q.rooms.length} ${PROP_TYPES[q.type].unitWord || 'kamar'} & ${q.staff.length} staf kini milikmu.`, 'gold', q.id);
    if (window.UI) { UI.toast('🏷️ Akuisisi berhasil: ' + esc(q.name)); UI.refreshAll(); }
    checkMilestones();
    MP.sync(true).catch(() => {});
  },

  // ---------- perang harga ----------
  minRivalPi(p) { const rv = MP.rivalsIn(p.city, p.district); return rv.length ? Math.min(...rv.map(r => r.pi || 1)) : null; },
  priceWatch() {
    const R = this.st();
    for (const p of S.props) {
      if (isAttr(p) || !isOperating(p)) continue;
      const k = p.city + '|' + p.district, mn = this.minRivalPi(p);
      if (mn == null) continue;
      const prev = R.lastPi[k];
      if (prev != null && mn < prev - 0.08 && mn < 0.95) {
        const who = MP.rivalsIn(p.city, p.district).find(r => r.pi === mn);
        addLog(`⚔️ PERANG HARGA di ${districtOf(p.city, p.district).name}: ${who ? this.pname(who.owner) : 'pesaing'} membanting harga ke ${pct(mn)} dari harga wajar. Porsi tamumu bisa turun — pertimbangkan “Ikuti harga pesaing” di menu ⚔️ Persaingan, atau bertahan dengan rating.`, 'warn', p.id);
      }
      R.lastPi[k] = mn;
      if (p.priceMatch) this.matchPrice(p, mn);
    }
  },
  matchPrice(p, mn) {
    if (!p.pmBase) p.pmBase = {};
    for (const t in p.prices) {
      const fair = fairPrice(p, t);
      if (!p.pmBase[t]) p.pmBase[t] = p.prices[t] / Math.max(1, fair);
      const target = Math.max(p.pmFloor || 0.8, Math.min(p.pmBase[t], mn - 0.02));
      p.prices[t] = Math.max(50000, Math.round(fair * target / 5000) * 5000);
    }
  },
  togglePriceMatch(p) {
    p.priceMatch = !p.priceMatch;
    if (p.priceMatch) { p.pmBase = null; const mn = this.minRivalPi(p); if (mn != null) this.matchPrice(p, mn); }
    else if (p.pmBase) { for (const t in p.prices) if (p.pmBase[t]) p.prices[t] = Math.round(fairPrice(p, t) * p.pmBase[t] / 5000) * 5000; p.pmBase = null; }
    addLog(`⚔️ ${p.name}: ${p.priceMatch ? 'ikut harga pesaing termurah di distrik (batas bawah 80% harga wajar)' : 'kembali ke harga semula'}.`, 'info', p.id);
    return { ok: true };
  },
};

// ---------- tampilan ----------
function renderRivalry() {
  if (!MP.on) return '<div class="empty">Persaingan hanya ada di Dunia Loonars.</div>';
  const R = Rival, now = R.now();
  let h = '<div class="sec-t">🔨 Lelang lahan premium</div><div class="note">Lahan di lokasi terbaik dilelang ke semua owner. Pemenang membayar <b>premi hak sewa</b> (sekali), lalu bisa membangun kapan saja — usaha di lahan premium mendapat <b>+12% tamu</b>. Kas baru terpotong bila menang. Tawaran di menit terakhir memperpanjang lelang 5 menit.</div>';
  const open = R.auctions.filter(a => !a.settled && Date.parse(a.ends_at) > now);
  if (!open.length) h += '<div class="empty">Belum ada lelang berjalan. Lelang baru dibuka otomatis.</div>';
  else h += '<div class="tblwrap"><table class="tbl"><tr><th>Lahan</th><th>Tawaran tertinggi</th><th>Sisa waktu</th><th>Tawaranmu</th></tr>' + open.map(a => {
    const pl = plotById(a.plot_id), d = pl ? districtOf(pl.city, pl.district) : null, mine = a.top_player === MP.me;
    const can = pl && S.unlocked[pl.city];
    return `<tr><td><b>${d ? d.name : a.plot_id}</b><small>${pl ? CITIES[pl.city].short + ' · ' + (pl.size === 'L' ? 'lahan besar' : 'lahan kecil') + ' · sewa ' + fmtS(pl.size === 'L' ? d.leaseL : d.leaseS) + '/th' : ''}</small>${can ? `<button class="btn sm ghost" data-act="showPlot" data-plot="${a.plot_id}">Lihat di peta</button>` : ''}</td>
      <td>${a.top_bid ? `<b>${fmtS(a.top_bid)}</b><small>${mine ? '🏆 kamu unggul' : esc(R.pname(a.top_player))} · ${a.bids} tawaran</small>` : `buka ${fmtS(a.min_bid)}`}</td><td>${R.leftText(a)}</td>
      <td>${can ? `<div class="btnrow"><input id="bid-${a.id}" type="number" class="inp" value="${Math.ceil(R.minBid(a) / 1e6)}" min="${Math.ceil(R.minBid(a) / 1e6)}"><button class="btn sm" data-act="bid" data-id="${a.id}" ${mine ? 'disabled' : ''}>Tawar (jt)</button></div>` : '<small>Buka kota ini dulu (Ekspansi kota)</small>'}</td></tr>`;
  }).join('') + '</table></div>';
  const won = R.auctions.filter(a => a.settled && a.top_player === MP.me);
  if (won.length) h += `<div class="note">🏆 Lelang yang kamu menangkan: ${won.map(a => { const pl = plotById(a.plot_id); return pl ? districtOf(pl.city, pl.district).name : a.plot_id; }).join(', ')} — buka lahannya di peta untuk membangun.</div>`;

  const inc = R.actions.filter(a => a.to === MP.me && a.kind === 'buy' && a.status === 'open');
  h += '<div class="sec-t">💼 Tawaran beli untuk usahamu</div>' + (inc.length ? inc.map(a => {
    const st = S.plots[a.payload.plot_id], p = st && P(st.propId), last = p && p.reports[p.reports.length - 1];
    return `<div class="card wide"><div class="ct">${esc(a.payload.buyer || R.pname(a.from))} ingin membeli “${esc(a.payload.name)}”</div><div class="row"><span>Harga ditawarkan</span><b>${fmtS(a.payload.price)}</b></div>${p ? `<div class="row"><span>Modal yang sudah kamu tanam</span><b>${fmtS(p.capex)}</b></div><div class="row"><span>Laba bersih bulan lalu</span><b>${last ? fmtS(last.net) : '-'}</b></div>` : ''}<div class="note">Bila dijual: usaha beserta staf, kamar & ulasannya pindah ke pembeli; kas langsung masuk. Pinjaman tetap atas nama Loonars.</div><div class="btnrow"><button class="btn" data-act="acceptBuy" data-id="${a.id}">Jual</button><button class="btn ghost" data-act="declineBuy" data-id="${a.id}">Tolak</button></div></div>`;
  }).join('') : '<div class="empty">Tidak ada tawaran masuk.</div>');

  const out = R.actions.filter(a => a.from === MP.me);
  if (out.length) {
    const lab = { open: '⏳ menunggu (owner harus online)', accepted: '✅ diterima', declined: '❌ ditolak', done: '✔️ selesai', closed: '✔️ selesai', cancelled: '🚫 dibatalkan' };
    h += '<div class="sec-t">📤 Aksimu ke owner lain</div><table class="tbl"><tr><th>Aksi</th><th>Kepada</th><th>Status</th><th></th></tr>' + out.slice(0, 15).map(a => `<tr><td>${a.kind === 'buy' ? `💼 Beli “${esc(a.payload.name)}” ${fmtS(a.payload.price)}` : `🕵️ Bajak ${STAFF_ROLES[a.payload.role].name}`}</td><td>${esc(R.pname(a.to))}</td><td>${lab[a.status] || a.status}</td><td>${a.status === 'open' && a.kind === 'buy' ? `<button class="btn sm ghost" data-act="cancelAct" data-id="${a.id}">Batalkan</button>` : ''}</td></tr>`).join('') + '</table>';
  }

  const mine = S.props.filter(p => !isAttr(p) && isOperating(p));
  h += '<div class="sec-t">⚔️ Perang harga</div><div class="note">Owner lain di distrik yang sama berebut tamu yang sama. Bila pesaing membanting harga, kamu bisa ikut turun (tamu bertahan, margin tipis) atau bertahan dengan rating & fasilitas.</div>';
  if (!mine.length) h += '<div class="empty">Belum ada usaha beroperasi.</div>';
  else h += '<div class="tblwrap"><table class="tbl"><tr><th>Usahamu</th><th>Pesaing</th><th>Harga termurah pesaing</th><th>Hargamu</th><th>Porsi tamu</th><th></th></tr>' + mine.map(p => {
    const rv = MP.rivalsIn(p.city, p.district), mn = R.minRivalPi(p), myPi = p.prices.standard / Math.max(1, fairPrice(p, 'standard'));
    return `<tr><td><b>${esc(p.name)}</b>${p.premium ? '<small>⭐ lahan premium</small>' : ''}</td><td>${rv.length}</td><td>${mn != null ? pct(mn) + ' wajar' : '-'}</td><td>${pct(myPi)} wajar</td><td>${rv.length ? pct(MP.compFactor(p)) : '100%'}</td><td>${rv.length ? `<button class="btn sm ${p.priceMatch ? '' : 'ghost'}" data-act="priceMatch" data-p="${p.id}">${p.priceMatch ? '✅ Ikut harga pesaing' : 'Ikut harga pesaing'}</button>` : ''}</td></tr>`;
  }).join('') + '</table></div>';
  h += '<div class="note">💡 Klik bangunan owner lain di peta untuk <b>menawar beli usahanya</b> atau <b>membajak stafnya</b>.</div>';
  return h;
}

function rivalActions(rv) {
  const i = rv.info, pid = rv.row.player_id;
  if (!MP.on || i.nego || i.reserved) return '';
  let h = '';
  if (!i.building && i.type) {
    const est = Rival.estValue(i);
    h += `<div class="sec-t">💼 Tawar beli usaha ini</div><div class="note">Perkiraan nilai wajar ±${fmtS(est)}. Owner memutuskan saat online (maks. 2 hari).</div><div class="btnrow"><input id="buy-${rv.row.plot_id}" type="number" class="inp" value="${Math.round(est * 1.1 / 1e6)}"><button class="btn sm" data-act="offerBuy" data-plot="${rv.row.plot_id}">Tawar (jt)</button></div>`;
  }
  const mine = S.props.filter(p => p.mode !== 'operator');
  if (mine.length) {
    h += `<div class="sec-t">🕵️ Bajak staf</div><div class="note">Headhunter mendekati staf owner ini yang paling tidak puas. Peluang naik bila tawaranmu jauh di atas gajinya & moralnya rendah. Fee headhunter tidak kembali.</div>
      <select id="pr-role" class="inp">${Object.keys(STAFF_ROLES).map(k => `<option value="${k}">${STAFF_ROLES[k].icon} ${STAFF_ROLES[k].name}</option>`).join('')}</select>
      <select id="pr-offer" class="inp">${Object.entries(POACH_OFFERS).map(([k, O]) => `<option value="${k}">${O.name} (fee ${O.fee}× gaji)</option>`).join('')}</select>
      <select id="pr-prop" class="inp">${mine.map(p => `<option value="${p.id}">ke ${esc(p.name)}</option>`).join('')}</select>
      <button class="btn sm full" data-act="poach" data-to="${pid}">Kirim headhunter</button>`;
  }
  return h;
}
