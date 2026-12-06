// =====================================================================
// Multiplayer: satu kota bersama untuk banyak owner.
// Server (Supabase) menyimpan dunia, pemain, kepemilikan kavling, kabar
// dunia & simpanan cloud. Simulasi tetap berjalan di perangkat masing-masing
// mengikuti jam dunia yang sama; persaingan antar pemain di distrik yang
// sama memengaruhi permintaan tamu.
// =====================================================================

const MP_CFG = {
  url: 'https://gluoioiimapyhchdasfl.supabase.co/rest/v1',
  key: 'sb_publishable_UwwplAclqir3ZbW2RcXRHw_xXkrJz5t',
  // project villa & MK Connect: hanya untuk memeriksa login karyawan
  staffUrl: 'https://svcmybsziaelwwdrnzcv.supabase.co/rest/v1',
  staffKey: 'sb_publishable_nr0cIwCYfzpRhPS8fjJDow_Q20Nxb7o',
};
const MP_ACCESS_KEY = 'loonars_tycoon_access';
const MP_SESSION_KEY = 'loonars_tycoon_mp_session';
const MP_SPEEDS = [
  [60000, '1 menit = 1 hari (sesi kelas, ±6 jam = 1 tahun)'],
  [300000, '5 menit = 1 hari (±30 jam = 1 tahun)'],
  [900000, '15 menit = 1 hari (±4 hari = 1 tahun)'],
  [3600000, '1 jam = 1 hari (±15 hari = 1 tahun)'],
];
const MP_ERR = {
  dunia_tidak_ada: 'Kode dunia tidak ditemukan.',
  nama_dipakai: 'Nama itu sudah dipakai pemain lain di dunia ini. Pakai nama lain.',
  dunia_penuh: 'Dunia ini sudah penuh (maks. 30 owner).',
  akses_ditolak: 'Sesi pemain tidak valid. Masuk ulang dengan akunmu.',
  perlu_login: 'Sesi login berakhir. Silakan masuk lagi.',
  login_gagal: 'Email atau password salah, atau akun ini bukan akun karyawan aktif.',
  isi_login: 'Isi email dan password.',
  terlalu_banyak_percobaan: 'Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.',
  tiket_tidak_valid: 'Login tidak dapat diverifikasi. Coba lagi.',
  tiket_kedaluwarsa: 'Login kedaluwarsa. Coba lagi.',
  terlalu_banyak_dunia: 'Terlalu banyak dunia dibuat dalam satu jam. Coba lagi nanti.',
  batas_lahan: 'Batas jumlah kavling per pemain tercapai.',
};

const MP = {
  on: false, world: null, me: null, token: null, offset: 0,
  plots: new Map(), players: new Map(), feed: [], rivals: {}, lastFeedId: 0,
  lastSync: 0, lastSave: 0, timer: null, syncing: false, online: true, compCache: {},

  // ---------- jaringan ----------
  async req(path, opts = {}, base, key) {
    let r;
    try {
      r = await fetch((base || MP_CFG.url) + path, { ...opts, headers: { apikey: key || MP_CFG.key, 'Content-Type': 'application/json', ...(opts.headers || {}) } });
    } catch (e) { this.online = false; throw new Error('Tidak bisa terhubung ke server. Cek internet.'); }
    this.online = true;
    const txt = await r.text();
    let data = null; try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!r.ok) { const m = data && data.message; throw new Error(MP_ERR[m] || m || ('Server error ' + r.status)); }
    return data;
  },
  rpc(name, args) { return this.req('/rpc/' + name, { method: 'POST', body: JSON.stringify(args || {}) }); },
  auth() { return { p_player: this.me, p_token: this.token }; },

  // ---------- login karyawan (mkhsistem / villa / finance) ----------
  account: null, access: null, myWorlds: [],
  loadAccess() { try { const a = JSON.parse(localStorage.getItem(MP_ACCESS_KEY) || 'null'); if (a) { this.access = a.access; this.account = a.account; } } catch (e) {} return !!this.access; },
  async login(email, password) {
    const args = { p_email: email, p_password: password };
    let r = await this.rpc('tycoon_login', args);           // akun finance
    if (!r.ok) {
      let t = null;
      try { t = await this.req('/rpc/tycoon_staff_ticket', { method: 'POST', body: JSON.stringify(args) }, MP_CFG.staffUrl, MP_CFG.staffKey); } // mkhsistem & villa
      catch (e) { if (r.error !== 'terlalu_banyak_percobaan') throw e; }
      if (t && t.ok) r = await this.rpc('tycoon_login_ticket', { p_payload: t.payload, p_sig: t.sig });
      else if (t && t.error === 'terlalu_banyak_percobaan') r = t;
    }
    if (!r.ok) throw new Error(MP_ERR[r.error] || r.error || 'Login gagal');
    this.access = r.access; this.account = r.account;
    localStorage.setItem(MP_ACCESS_KEY, JSON.stringify({ access: r.access, account: r.account }));
    return r.account;
  },
  // periksa sesi login & ambil daftar dunia milik akun ini
  async me() {
    const r = await this.rpc('tycoon_me', { p_access: this.access });
    this.account = r.account; this.myWorlds = r.players || [];
    localStorage.setItem(MP_ACCESS_KEY, JSON.stringify({ access: this.access, account: this.account }));
    return r;
  },
  logout() {
    if (this.access) this.rpc('tycoon_logout', { p_access: this.access }).catch(() => {});
    this.access = null; this.account = null; this.myWorlds = [];
    localStorage.removeItem(MP_ACCESS_KEY); localStorage.removeItem(MP_SESSION_KEY);
  },

  // ---------- sesi ----------
  session() { try { return JSON.parse(localStorage.getItem(MP_SESSION_KEY) || 'null'); } catch (e) { return null; } },
  saveSession() { localStorage.setItem(MP_SESSION_KEY, JSON.stringify({ player: this.me, token: this.token, code: this.world.code, world: this.world.name, name: S && S.player ? S.player.name : '' })); },
  localKey() { return 'loonars_tycoon_mp_' + this.me; },

  // ---------- jam dunia ----------
  async syncClock() { const now = await this.rpc('tycoon_now'); this.offset = Date.parse(now) - Date.now(); },
  elapsed() { return Date.now() + this.offset - Date.parse(this.world.started_at); },
  dayNow() { return Math.max(0, Math.floor(this.elapsed() / this.world.ms_per_day)); },
  dayFrac() { return (this.elapsed() / this.world.ms_per_day) % 1; },
  speedLabel() { const s = MP_SPEEDS.find(x => x[0] === this.world.ms_per_day); return s ? s[1] : Math.round(this.world.ms_per_day / 1000) + ' detik = 1 hari'; },

  // ---------- Dunia Loonars (satu dunia untuk semua) ----------
  async enter(name, gender) {
    const r = await this.rpc('tycoon_enter', { p_access: this.access, p_name: name, p_gender: gender });
    this.world = r.world; this.me = r.player_id; this.token = r.token;
    await this.syncClock();
    return r;
  },
  // pindahkan properti yang lahannya sudah dipakai owner lain ke lahan kosong terdekat
  relocate(occupied) {
    const moved = [];
    const free = q => !occupied.has(q.id) && (S.plots[q.id] || { status: 'available' }).status === 'available';
    for (const id of Object.keys(S.plots)) {
      const st = S.plots[id];
      if (!['leased', 'owned', 'operated'].includes(st.status) || !occupied.has(id)) continue;
      const pl = plotById(id); if (!pl) continue;
      const all = genCityMap(pl.city).plots;
      const alt = all.find(q => q.district === pl.district && q.size === pl.size && free(q)) || all.find(q => q.size === pl.size && free(q));
      const p = P(st.propId);
      if (!alt) { if (p) addLog(`⚠️ Lahan ${p.name} sudah dipakai owner lain dan tidak ada lahan kosong sepadan.`, 'bad', p.id); continue; }
      S.plots[alt.id] = st; S.plots[id] = { status: 'available' };
      if (p) { p.plotId = alt.id; p.district = alt.district; moved.push(p.name + ' → ' + districtOf(alt.city, alt.district).name); }
    }
    S.acq = S.acq.filter(T => !(T.status === 'nego' && T.plotId && occupied.has(T.plotId)));
    return moved;
  },

  // ---------- masuk dunia ----------
  async create(name, ms) { return this.rpc('tycoon_create_world', { p_access: this.access, p_name: name, p_ms: ms }); },
  async join(code, name, gender) {
    const r = await this.rpc('tycoon_join', { p_access: this.access, p_code: code, p_name: name, p_gender: gender });
    this.world = r.world; this.me = r.player_id; this.token = r.token;
    await this.syncClock();
    return r;
  },
  async resume(sess) {
    this.me = sess.player; this.token = sess.token;
    const r = await this.rpc('tycoon_resume', this.auth());
    this.world = r.world;
    this.offset = Date.parse(r.now) - Date.now();
    return r;
  },
  // state baru untuk pemain yang bergabung (bisa di tengah jalan)
  prepareNewState() {
    S.day = this.dayNow();
    const years = dateOf(S.day).getUTCFullYear() - 2027;
    S.priceIndex = Math.pow(1.05, years); S.wageIndex = Math.pow(1.06, years);
    S.settings.pauseOnDecision = false; S.settings.pauseOnReport = false;
    S.mp = { world: this.world.id, code: this.world.code, player: this.me };
    addLog(`🌐 Bergabung di dunia “${this.world.name}” (kode ${this.world.code}). Owner lain bersaing di kota yang sama!`, 'gold');
  },
  start() {
    this.on = true;
    document.body.classList.add('mp');
    S.settings.pauseOnDecision = false; S.settings.pauseOnReport = false;
    this.saveSession();
    this.lastFeedId = 0; this.feedPrimed = false;
    clearInterval(this.timer);
    this.poll();
    this.timer = setInterval(() => this.poll(), 8000);
  },
  stop() {
    if (this.on && S) { this.saveLocal(); this.lastSync = 0; this.syncing = false; this.sync(true).catch(() => {}); }
    this.on = false; clearInterval(this.timer); this.timer = null;
    document.body.classList.remove('mp');
    this.plots.clear(); this.players.clear(); this.rivals = {}; this.feed = [];
    if (typeof Rival !== 'undefined') { Rival.auctions = []; Rival.actions = []; Rival.busy.clear(); }
  },
  forget() { localStorage.removeItem(MP_SESSION_KEY); },
  saveLocal() { try { localStorage.setItem(this.localKey(), JSON.stringify(S)); } catch (e) {} },
  loadLocal() { try { const raw = localStorage.getItem(this.localKey()); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } },

  // ---------- data dunia ----------
  async poll() {
    if (!this.on) return;
    try {
      const st = await this.rpc('tycoon_state', this.auth());
      const { players, plots, feed } = st;
      this.offset = Date.parse(st.now) - Date.now();
      this.players = new Map(players.map(p => [p.id, p]));
      this.plots = new Map(plots.map(p => [p.plot_id, p]));
      this.feed = feed;
      this.buildRivals();
      if (typeof Rival !== 'undefined') Rival.update(st);
      // kabar dari owner lain → toast & log
      const fresh = feed.filter(f => f.id > this.lastFeedId).reverse();
      if (this.feedPrimed) {
        let shown = 0;
        for (const f of fresh) {
          if (f.player_id === this.me) continue;
          addLog('🌐 ' + f.text, 'info');
          if (shown++ < 2 && window.UI) UI.toast('🌐 ' + esc(f.text));
        }
      }
      if (feed.length) this.lastFeedId = Math.max(this.lastFeedId, feed[0].id);
      this.feedPrimed = true;
      if (Date.now() - this.lastSync > 15000) await this.sync(Date.now() - this.lastSave > 60000);
      if (window.UI) { UI.renderTop(); if (UI.modal && UI.modal.kind === 'world') UI.renderModal(true); }
    } catch (e) { console.warn('MP poll', e.message); if (window.UI) UI.renderTop(); }
  },
  buildRivals() {
    this.rivals = {}; this.compCache = {};
    for (const row of this.plots.values()) {
      if (row.player_id === this.me) continue;
      const i = row.info || {};
      if (!i.city || i.building || i.nego || isAttrType(i.type) || !(i.rooms > 0)) continue;
      const k = i.city + '|' + i.district;
      (this.rivals[k] = this.rivals[k] || []).push({ rooms: i.rooms, rating: i.rating || 4, pi: i.pi || 1, owner: row.player_id });
    }
  },
  rivalAt(plotId) {
    if (!this.on) return null;
    const row = this.plots.get(plotId);
    if (!row || row.player_id === this.me) return null;
    return { row, info: row.info || {}, player: this.players.get(row.player_id) || { name: '?', color: '#999' } };
  },
  rivalsIn(city, district) { return this.rivals[city + '|' + district] || []; },

  // Faktor persaingan untuk permintaan tamu (1 = tanpa pesaing)
  compFactor(p) {
    const rv = this.rivalsIn(p.city, p.district);
    if (!rv.length || isAttr(p)) return 1;
    const key = p.id + ':' + S.day;
    if (this.compCache[key] != null) return this.compCache[key];
    const myRooms = Math.max(1, sellableRooms(p).length);
    const myPi = p.prices.standard / Math.max(1, fairPrice(p, 'standard'));
    const aMe = myRooms * ratingF(p) * clamp(Math.exp(-1.7 * (myPi - 1)), 0.3, 2.5);
    let sum = 0;
    for (const r of rv) sum += r.rooms * clamp(0.86 + (r.rating - 4.2) * 0.6, 0.3, 1.3) * clamp(Math.exp(-1.7 * (r.pi - 1)), 0.3, 2.5);
    const share = aMe / (aMe + 0.55 * sum);
    const f = clamp(share * (1 + 0.25 * Math.min(3, rv.length)), 0.3, 1);
    this.compCache[key] = f;
    return f;
  },

  // ---------- kavling ----------
  plotInfo(p) {
    const L = p.ledger, occ = L && L.avail ? L.sold / L.avail : (p.reports && p.reports.length ? p.reports[p.reports.length - 1].sold / Math.max(1, p.reports[p.reports.length - 1].avail) : 0);
    return {
      name: p.name, type: p.type, concept: p.concept || null, mode: p.mode, city: p.city, district: p.district,
      rooms: sellableRooms(p).length, total: p.rooms.length, building: p.coreDaysLeft > 0,
      price: p.prices && p.prices.standard ? Math.round(p.prices.standard) : 0,
      pi: isAttr(p) ? 1 : +(p.prices.standard / Math.max(1, fairPrice(p, 'standard'))).toFixed(3),
      rating: +propRating(p).toFixed(2), occ: +occ.toFixed(3),
      ticket: p.wahana ? p.wahana.ticket : undefined, premium: p.premium || undefined,
    };
  },
  heldPlots() {
    const held = new Map();
    if (S.gameOver) return held; // bangkrut: semua lahan dilepas untuk owner lain
    for (const id in S.plots) {
      const st = S.plots[id];
      if (['leased', 'owned', 'operated'].includes(st.status)) { const p = P(st.propId); held.set(id, p ? this.plotInfo(p) : {}); }
      else if (st.status === 'reserved') { const pl = plotById(id); held.set(id, { reserved: true, name: 'Lahan premium', city: pl && pl.city, district: pl && pl.district }); }
    }
    for (const T of S.acq) if (T.status === 'nego' && T.plotId && !held.has(T.plotId)) held.set(T.plotId, { nego: true, name: T.name, city: T.city, district: T.district });
    return held;
  },
  async claim(plotId, info, auth) {
    const r = await this.rpc('tycoon_claim', { ...(auth || this.auth()), p_plot: plotId, p_info: info || {} });
    if (r.ok && (!auth || auth.p_player === this.me)) this.plots.set(plotId, { plot_id: plotId, player_id: this.me, info: info || {} });
    return r;
  },
  post(text) { if (this.on) this.rpc('tycoon_post', { ...this.auth(), p_text: String(text).slice(0, 200) }).catch(() => {}); },

  stats() {
    const m = companyMetrics();
    const last = S.reports[S.reports.length - 1];
    return { day: S.day, cash: Math.round(S.cash), valuation: Math.round(m.valuation), profit: Math.round(last ? last.profit : 0), brand: +S.brand.toFixed(1), props: S.props.length, rooms: S.props.reduce((a, p) => a + p.rooms.length, 0), rating: +(m.rating || 0).toFixed(2), bankrupt: !!S.gameOver };
  },
  // sinkron: statistik, info kavling, rekonsiliasi kepemilikan, simpanan cloud
  async sync(withSave) {
    if (!this.on || this.syncing || !S) return;
    this.syncing = true;
    // siapkan semua data secara sinkron (S bisa berganti selama menunggu jaringan)
    const auth = this.auth(), held = this.heldPlots(), stats = this.stats();
    const save = withSave ? JSON.parse(JSON.stringify(S)) : null;
    if (withSave) this.lastSave = Date.now();
    const stale = [...this.plots.values()].filter(r => r.player_id === this.me && !held.has(r.plot_id)).map(r => r.plot_id);
    const missing = [...held].filter(([id]) => !this.plots.has(id));
    this.saveLocal();
    try {
      for (const id of stale) { await this.rpc('tycoon_release', { ...auth, p_plot: id }); if (auth.p_player === this.me) this.plots.delete(id); }
      for (const [id, info] of missing) await this.claim(id, info, auth).catch(() => {});
      await this.rpc('tycoon_sync', { ...auth, p_stats: stats, p_plots: [...held].map(([plot_id, info]) => ({ plot_id, info })), p_save: save });
      this.lastSync = Date.now();
    } finally { this.syncing = false; }
  },
  async release(plotId) { await this.rpc('tycoon_release', { ...this.auth(), p_plot: plotId }).catch(() => {}); this.plots.delete(plotId); },
  async reset() { await this.rpc('tycoon_reset', this.auth()); this.plots.forEach((r, k) => { if (r.player_id === this.me) this.plots.delete(k); }); },
};

function mpPost(text) { if (typeof MP !== 'undefined' && MP.on) MP.post(text); }
