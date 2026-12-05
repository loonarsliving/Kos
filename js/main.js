// =====================================================================
// Loop permainan
// =====================================================================
const Game = {
  speed: 0, prevSpeed: 1, acc: 0, last: 0, pickGender: 'M',
  speeds: [0, 2600, 1000, 300], // ms per hari

  boot() {
    UI.init();
    MapView.init($('#map'));
    this.showStart();
    requestAnimationFrame(t => this.loop(t));
  },
  showStart() {
    this.setSpeed(0);
    $('#start').classList.add('show');
    $('#btn-continue').style.display = hasSave() ? 'inline-block' : 'none';
    this.renderMpStart();
  },
  // ---------- multiplayer ----------
  renderMpStart() {
    const sel = $('#mp-speed');
    if (!sel.options.length) sel.innerHTML = MP_SPEEDS.map(([v, l]) => `<option value="${v}" ${v === 300000 ? 'selected' : ''}>${l}</option>`).join('');
    const sess = MP.session(), el = $('#mp-resume');
    el.innerHTML = sess ? `<button class="btn big mpgo" data-act="mpResume">🌐 Lanjut di dunia “${esc(sess.world || sess.code)}”<small>${esc(sess.name || '')} · kode ${esc(sess.code)}</small></button>` : '';
    const w = new URLSearchParams(location.search).get('w');
    if (w && !$('#mp-code').value) { $('#mp-code').value = w.toUpperCase(); $('#mpbox').open = true; }
  },
  mpName() { return ($('#pname').value || '').trim() || (this.pickGender === 'F' ? 'Rara' : 'Raka'); },
  async mpBusy(fn) {
    const box = $('#mpbox'); if (box.classList.contains('busy')) return;
    box.classList.add('busy');
    try { await fn(); } catch (e) { UI.toast('⚠️ ' + esc(e.message)); console.warn(e); }
    finally { box.classList.remove('busy'); }
  },
  mpCreate() {
    this.mpBusy(async () => {
      const wn = ($('#mp-wname').value || '').trim() || ('Kota ' + this.mpName());
      const w = await MP.create(wn, +$('#mp-speed').value);
      $('#mp-code').value = w.code;
      await this.mpJoinCode(w.code);
    });
  },
  mpJoin() { this.mpBusy(() => this.mpJoinCode(($('#mp-code').value || '').trim().toUpperCase())); },
  async mpJoinCode(code) {
    if (!/^[A-Z0-9]{6}$/.test(code)) throw new Error('Kode dunia 6 huruf/angka.');
    if (MP.on) MP.stop();
    const name = this.mpName();
    await MP.join(code, name, this.pickGender);
    newState({ name, gender: this.pickGender, difficulty: 'normal' });
    addLog(`🚀 ${name} mendirikan Loonars di Yogyakarta dengan modal ${fmtS(S.cash)}.`, 'gold');
    MP.prepareNewState();
    MP.start();
    this.afterLoad();
    UI.openModal({ kind: 'intro' });
    MP.sync(true).catch(() => {});
  },
  mpResume(sess) {
    this.mpBusy(async () => {
      sess = sess || MP.session();
      if (!sess) throw new Error('Tidak ada sesi tersimpan.');
      if (MP.on) MP.stop();
      const r = await MP.resume(sess);
      const local = MP.loadLocal(), cloud = r.save;
      let st = null;
      if (local && cloud) st = (cloud.day || 0) > (local.day || 0) ? cloud : local;
      else st = local || cloud;
      if (st && st.version && st.props) { S = st; for (const c in S.unlocked) genCityMap(c); }
      else { newState({ name: r.player.name, gender: r.player.gender, difficulty: 'normal' }); MP.prepareNewState(); }
      MP.start();
      this.afterLoad();
      const gap = MP.dayNow() - S.day;
      UI.toast(`🌐 Selamat datang kembali di “${esc(MP.world.name)}”` + (gap > 1 ? ` — mengejar ${gap} hari` : ''));
    });
  },
  mpLoginCode() {
    const c = MP.parseCode(prompt('Tempel kode pemain (dari menu Dunia → Info di perangkat lain):') || '');
    if (!c) { UI.toast('Kode pemain tidak valid'); return; }
    this.mpResume(c);
  },
  mpLeave() {
    if (!confirm('Keluar dari dunia ini? Progresmu tetap tersimpan di cloud dan bisa dilanjutkan.')) return;
    MP.stop(); UI.closeModal(); S = null; this.showStart();
  },
  mpRestart() {
    this.mpBusy(async () => {
      await MP.reset();
      const name = S.player.name, gender = S.player.gender;
      newState({ name, gender, difficulty: 'normal' });
      MP.prepareNewState();
      UI.closeModal(); this.afterLoad();
      await MP.sync(true);
      mpPost(`${name} memulai Loonars dari awal.`);
    });
  },
  start() {
    if (MP.on) MP.stop();
    const name = ($('#pname').value || '').trim() || (this.pickGender === 'F' ? 'Rara' : 'Raka');
    newState({ name, gender: this.pickGender, difficulty: $('#pdiff').value });
    addLog(`🚀 ${name} mendirikan Loonars di Yogyakarta dengan modal ${fmtS(S.cash)}.`, 'gold');
    this.afterLoad();
    UI.openModal({ kind: 'intro' });
  },
  continueGame() {
    if (MP.on) MP.stop();
    if (!loadGame()) { UI.toast('Tidak ada simpanan'); return; }
    this.afterLoad();
    UI.toast('Selamat datang kembali, ' + S.player.name);
  },
  afterLoad() {
    $('#start').classList.remove('show');
    MapView.terrain = {}; MapView.selected = null; MapView.cam.zoom = 1; MapView.clampCam();
    $('#t-player').innerHTML = `${S.player.gender === 'F' ? '👩‍💼' : '👨‍💼'} ${esc(S.player.name)}`;
    UI.selectPlot(null, true);
    UI.sheet(null);
    UI.refreshAll();
    this.setSpeed(0);
  },
  setSpeed(v, auto) {
    if (MP.on) { this.speed = 0; if (S) UI.renderTop(); return; }
    if (v && S && S.gameOver) return;
    if (this.speed) this.prevSpeed = this.speed;
    this.speed = v; this.acc = 0;
    if (S) UI.renderTop();
  },
  tick() {
    const before = new Map(S.props.map(p => [p.id, p.ledger.gross + p.ledger.extra]));
    simDay();
    for (const p of S.props) {
      const b = before.get(p.id);
      if (b == null) continue;
      const diff = p.ledger.gross + p.ledger.extra - b;
      if (diff > 0) MapView.floatText(p.id, '+' + fmtS(diff).replace('Rp ', ''), '#7CFC9A');
    }
    UI.onTick();
  },
  loop(now) {
    const dt = Math.min(500, now - (this.last || now));
    this.last = now;
    if (S && MP.on) {
      // jam dunia bersama: kejar hari server (maks. 40 hari per frame)
      const target = MP.dayNow();
      let n = 0;
      while (S.day < target - 1 && n < 40 && !S.gameOver) { simDay(); n++; }
      if (S.day < target && !S.gameOver && n < 40) this.tick();
      else if (n) UI.onTick();
    } else if (S && this.speed && !S.gameOver && !(UI.modal && ['report', 'intro', 'gameover'].includes(UI.modal.kind))) {
      this.acc += dt;
      if (this.acc >= this.speeds[this.speed]) { this.acc = 0; this.tick(); }
    }
    if (S) {
      if (!(UI.modal && isMobile())) MapView.render(now);
      if (UI.modal && UI.modal.kind === 'prop') Scene.render(now);
      const prog = MP.on ? MP.dayFrac() : this.speed ? Math.min(1, this.acc / this.speeds[this.speed]) : 0;
      const el = document.getElementById('dayprog'); if (el) el.style.width = (prog * 100) + '%';
    }
    requestAnimationFrame(t => this.loop(t));
  },
};

window.addEventListener('beforeunload', () => { if (MP.on) MP.saveLocal(); else if (S && !S.gameOver) saveGame(true); });
document.addEventListener('visibilitychange', () => { if (MP.on && document.hidden) MP.sync(true).catch(() => {}); });
window.addEventListener('load', () => Game.boot());
