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
  },
  start() {
    const name = ($('#pname').value || '').trim() || (this.pickGender === 'F' ? 'Rara' : 'Raka');
    newState({ name, gender: this.pickGender, difficulty: $('#pdiff').value });
    addLog(`🚀 ${name} mendirikan Loonars di Yogyakarta dengan modal ${fmtS(S.cash)}.`, 'gold');
    this.afterLoad();
    UI.openModal({ kind: 'intro' });
  },
  continueGame() {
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
    if (S && this.speed && !S.gameOver && !(UI.modal && ['report', 'intro', 'gameover'].includes(UI.modal.kind))) {
      this.acc += dt;
      if (this.acc >= this.speeds[this.speed]) { this.acc = 0; this.tick(); }
    }
    if (S) {
      if (!(UI.modal && isMobile())) MapView.render(now);
      if (UI.modal && UI.modal.kind === 'prop') Scene.render(now);
      const prog = this.speed ? Math.min(1, this.acc / this.speeds[this.speed]) : 0;
      const el = document.getElementById('dayprog'); if (el) el.style.width = (prog * 100) + '%';
    }
    requestAnimationFrame(t => this.loop(t));
  },
};

window.addEventListener('beforeunload', () => { if (S && !S.gameOver) saveGame(true); });
window.addEventListener('load', () => Game.boot());
