// =====================================================================
// Antarmuka: top bar, sidebar, panel konteks, modal manajemen, keputusan
// =====================================================================

const $ = s => document.querySelector(s);
const ST_LABEL = { VC: 'Siap (VC)', VD: 'Kotor (VD)', OC: 'Terisi (OC)', OOO: 'Rusak (OOO)', BUILD: 'Dibangun' };

function chBadge(k) {
  if (k === 'walkin') return '<span class="ch" style="background:#7F8C8D">Walk-in</span>';
  if (k === 'investor') return '<span class="ch" style="background:#C4A05C">Pemilik/Gratis</span>';
  if (k === 'google') return '<span class="ch" style="background:#34A853">Google</span>';
  const c = CHANNELS[k];
  return c ? `<span class="ch" style="background:${c.color}">${c.short}</span>` : k;
}
function stars(r) { const f = Math.round(r * 2) / 2; let s = ''; for (let i = 1; i <= 5; i++) s += i <= f ? '★' : (i - 0.5 === f ? '⯪' : '☆'); return s; }
function bar(v, color) { return `<div class="bar"><div style="width:${clamp(v, 0, 1) * 100}%;background:${color || 'var(--sage)'}"></div></div>`; }
function kpi(label, val, sub, cls = '') { return `<div class="kpi ${cls}"><div class="kl">${label}</div><div class="kv">${val}</div>${sub ? `<div class="ks">${sub}</div>` : ''}</div>`; }

const isMobile = () => window.matchMedia('(max-width:820px)').matches;

const UI = {
  modal: null, tipEl: null, lastFrame: 0, dirty: true, sheetName: null,

  sheet(name) {
    this.sheetName = name || null;
    document.body.dataset.sheet = name || '';
    const on = ['side', 'biz', 'log'].includes(name) ? name : 'peta';
    document.querySelectorAll('#bnav [data-act=bnav]').forEach(b => b.classList.toggle('on', b.dataset.v === on));
  },

  init() {
    this.tipEl = $('#tip');
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-act]');
      if (el && !el.disabled) { e.preventDefault(); this.act(el.dataset.act, el.dataset, el); }
    });
    document.addEventListener('change', e => {
      const el = e.target.closest('[data-chg]');
      if (el) this.chg(el.dataset.chg, el.dataset, el);
    });
    document.addEventListener('keydown', e => {
      if (e.target.matches('input,select,textarea')) return;
      if (e.code === 'Space') { e.preventDefault(); Game.setSpeed(Game.speed ? 0 : (Game.prevSpeed || 1)); }
      if (e.key === '1' || e.key === '2' || e.key === '3') Game.setSpeed(+e.key);
      if (e.key === 'Escape') this.closeModal();
    });
  },

  // ---------------- dipanggil dari simulasi ----------------
  onLog() { this.logDirty = true; },
  onDecision(dec) { this.renderDecisions(); if (S.settings.pauseOnDecision && Game.speed) { Game.setSpeed(0, true); this.toast('⏸ Dijeda: ada yang perlu keputusanmu'); } },
  onDecisionsChanged() { this.renderDecisions(); },
  onMonthClosed(co) { if (S.settings.pauseOnReport) { Game.setSpeed(0, true); this.openModal({ kind: 'report', co }); } else this.toast('📊 Laporan ' + monthLabel(co.month) + ' tersedia'); },
  onGameOver() { Game.setSpeed(0); this.openModal({ kind: 'gameover' }); },
  onTick() {
    this.renderTop();
    this.renderSide();
    if (this.logDirty) { this.renderLog(); this.logDirty = false; }
    if (MapView.selected) this.selectPlot(MapView.selected, true);
    if (this.modal && this.modal.live !== false) this.renderModal(true);
    this.renderMentor();
  },
  refreshAll() { this.renderTop(); this.renderSide(); this.renderLog(); this.renderDecisions(); this.renderMentor(); this.selectPlot(MapView.selected, true); if (this.modal) this.renderModal(); },

  toast(msg) {
    const box = $('#toasts');
    while (box.children.length >= 3) box.firstChild.remove();
    const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = msg;
    box.appendChild(t);
    setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3200);
  },
  showTip(x, y, html) { const t = this.tipEl; t.innerHTML = html; t.style.display = 'block'; t.style.left = (x + 14) + 'px'; t.style.top = (y + 14) + 'px'; },
  hideTip() { if (this.tipEl) this.tipEl.style.display = 'none'; },

  // ---------------- top bar ----------------
  renderTop() {
    const sea = seasonInfo(S.city, S.day);
    $('#t-date').innerHTML = `${fmtDate(S.day)}<small>${sea.label}${isWeekendNight(S.day) ? ' · Weekend' : ''}</small>`;
    const cash = $('#t-cash'); cash.textContent = fmtS(S.cash); cash.classList.toggle('neg', S.cash < 0);
    $('#t-brand').innerHTML = `${Math.round(S.brand)}<small>/100</small>`;
    const m = companyMetrics();
    $('#t-val').textContent = fmtS(m.valuation);
    $('#t-own').textContent = pct(S.ownership, 1);
    document.querySelectorAll('[data-act=speed]').forEach(b => b.classList.toggle('on', +b.dataset.v === Game.speed));
    const nd = S.decisions.length;
    $('#t-dec').textContent = nd; $('#t-dec').style.display = nd ? 'inline-block' : 'none';
    const offers = S.proposals.filter(p => p.status === 'offer').length;
    $('#t-offer').textContent = offers; $('#t-offer').style.display = offers ? 'inline-block' : 'none';
    $('#b-offer').textContent = offers; $('#b-offer').style.display = offers ? 'inline-block' : 'none';
    $('#b-dec').textContent = nd; $('#b-dec').style.display = nd ? 'inline-block' : 'none';
    if (this._cash != null && Math.abs(S.cash - this._cash) >= 1) { cash.classList.remove('bump'); void cash.offsetWidth; cash.classList.add('bump'); }
    this._cash = S.cash;
    $('#walkfab').style.display = 'flex';
    if (MP.on) {
      const ranked = [...MP.players.values()].sort((a, b) => (b.id === MP.me ? m.valuation : b.valuation) - (a.id === MP.me ? m.valuation : a.valuation));
      const rk = ranked.findIndex(x => x.id === MP.me) + 1;
      $('#t-world').innerHTML = `<i>${MP.online ? '🌐' : '📴'}</i><div><label>${esc(MP.world.code)}</label><b>${rk ? '#' + rk + '/' + ranked.length : '…'}</b></div>`;
    }
    if (this.sheetName === 'biz') $('#biz-stats').innerHTML = kpi('⭐ Brand', Math.round(S.brand) + '<small>/100</small>') + kpi('📈 Valuasi', fmtS(m.valuation)) + kpi('🥧 Sahammu', pct(S.ownership, 1));
  },

  // ---------------- sidebar ----------------
  renderSide() {
    let h = '<button class="shx" data-act="sheet">✕</button><div class="sec-t">Kota</div><div class="cities">';
    for (const cid of CITY_ORDER) {
      const C = CITIES[cid];
      if (S.unlocked[cid]) h += `<button class="city ${S.city === cid ? 'on' : ''}" data-act="city" data-c="${cid}">${C.short}</button>`;
      else h += `<button class="city lock" data-act="openCities" title="Buka ekspansi">🔒 ${C.short}</button>`;
    }
    h += '</div><div class="sec-t">Portofolio <span class="muted">(' + S.props.length + ')</span></div>';
    if (!S.props.length) h += '<div class="empty">Belum ada properti. Klik kavling bertanda <b>SEWA</b> di peta.</div>';
    for (const p of S.props) {
      const sell = sellableRooms(p).length;
      const oc = p.rooms.filter(r => r.st === 'OC').length;
      const dec = S.decisions.filter(d => d.propId === p.id).length;
      const status = p.coreDaysLeft > 0 ? `🏗️ ${p.coreDaysLeft} hari` : isAttr(p) ? `🎟️ ${p.wahana.visitors || 0} pengunjung` : `🛏️ ${oc}/${sell} · ⭐ ${propRating(p).toFixed(1)}`;
      h += `<div class="pcard ${p.mode === 'operator' ? 'op' : ''}" data-act="openProp" data-p="${p.id}">
        <div class="pn">${esc(p.name)} ${dec ? `<span class="dot">${dec}</span>` : ''}</div>
        <div class="ps">${CITIES[p.city].short} · ${PROP_TYPES[p.type].name}${p.mode === 'operator' ? ' · Operator' : ''}</div>
        <div class="ps2">${status}</div>
        ${sell ? bar(oc / Math.max(1, sell), '#C4A05C') : ''}
      </div>`;
    }
    const seen = new Set();
    const act = S.events.filter(e => e.from <= S.day && e.to >= S.day && e.label && !seen.has(e.label + e.key) && seen.add(e.label + e.key));
    if (act.length) {
      h += '<div class="sec-t">Event aktif</div>';
      for (const e of act) h += `<div class="evt ${e.mult < 1 ? 'neg' : ''}">${esc(e.label)} <span>${e.mult !== 1 ? (e.mult > 1 ? '+' : '') + Math.round((e.mult - 1) * 100) + '%' : ''}${e.priceMod ? ' harga ' + Math.round((e.priceMod - 1) * 100) + '%' : ''}</span></div>`;
    }
    const done = Object.keys(S.milestones).length;
    const next = MILESTONES.find(m => !S.milestones[m.id]);
    h += `<div class="sec-t">Pencapaian ${done}/${MILESTONES.length}</div>`;
    if (next) h += `<div class="ms" data-act="openLearn" data-tab="ms">🎯 ${next.t}<small>${next.d}</small></div>`;
    $('#side').innerHTML = h;
  },

  // ---------------- log ----------------
  renderLog() {
    const cls = { good: 'g', bad: 'b', warn: 'w', gold: 'y', info: '' };
    const l0 = S.log[0];
    if (l0) { const tk = $('#ticker'); tk.className = cls[l0.type] || ''; $('#ticker-t').textContent = l0.text; }
    $('#log').innerHTML = '<button class="shx" data-act="sheet">✕</button><div class="sec-t">Kabar terbaru</div>' + S.log.slice(0, 60).map(l => `<div class="ll ${cls[l.type] || ''}" ${l.propId ? `data-act="openProp" data-p="${l.propId}"` : ''}><span>${fmtDate(l.d, false)}</span>${esc(l.text).replace(/💡/g, '<b class="tipx">💡</b>')}</div>`).join('');
  },

  // ---------------- keputusan ----------------
  renderDecisions() {
    const box = $('#decisions');
    box.innerHTML = S.decisions.slice(0, 3).map(d => `<div class="dec">
      <div class="dt">${esc(d.title)}</div><div class="dx">${esc(d.text)}</div>
      <div class="dopts">${d.options.map((o0, i) => { const o = d.kind === 'complaint' && P(d.propId) ? { ...o0, ...optionAvail(P(d.propId), o0) } : o0; return `<button class="btn sm ${i === d.options.length - 1 ? 'ghost' : ''}" data-act="dec" data-id="${d.id}" data-i="${i}" ${o.ok === false ? 'disabled title="' + esc(o.why || '') + '"' : ''}>${esc(o.t)}${o.ok === false ? ' 🔒' : ''}</button>`; }).join('')}</div>
      <div class="dexp">Kedaluwarsa ${d.exp - S.day <= 1 ? 'saat hari berganti' : 'dalam ' + (d.exp - S.day) + ' hari'}${S.decisions.length > 3 ? ` · +${S.decisions.length - 3} lainnya` : ''}</div>
    </div>`).join('');
    this.renderTop();
  },

  // ---------------- mentor ----------------
  renderMentor() {
    const t = mentorTip();
    const el = $('#mentor');
    if (this._mentor === t.text) return;
    this._mentor = t.text;
    el.dataset.act = 'mentor';
    el.classList.remove('min');
    clearTimeout(this._mentorT);
    if (isMobile()) this._mentorT = setTimeout(() => el.classList.add('min'), 9000);
    el.innerHTML = `<div class="mav">${S.player.gender === 'F' ? '👨‍🏫' : '👩‍🏫'}</div><div><div class="mt">${t.title}</div><div class="mx">${t.text}</div></div>`;
  },

  // ---------------- panel konteks (kanan) ----------------
  selectPlot(id, silent) {
    const el = $('#panel');
    if (!id) { el.innerHTML = '<button class="shx" data-act="sheet">✕</button>' + this.panelDefault(); if (!silent && this.sheetName === 'panel') this.sheet(null); return; }
    if (!silent && isMobile()) this.sheet('panel');
    const pl = plotById(id);
    if (!pl) return;
    // jangan render ulang saat pengguna sedang mengetik di panel
    if (silent && el.contains(document.activeElement) && document.activeElement.matches('input,select')) return;
    const st = S.plots[id] || { status: 'available' };
    const d = districtOf(pl.city, pl.district);
    let h = `<button class="shx" data-act="sheet">✕</button><div class="ph"><div class="pt">${d.name}</div><div class="psub">${d.area}, ${CITIES[pl.city].name}</div></div>`;
    h += `<button class="btn sm ghost" style="margin:0 0 8px" data-act="walk" data-m="${pl.city === 'jogja' && d.id === 'malioboro' ? 'tugu' : 'street:' + d.id}">🚶 Jalan-jalan & survei di ${d.name}</button>`;
    { const sid = spotOfDistrict(d.id); if (sid) h += `<button class="btn sm ghost" style="margin:0 0 8px" data-act="walk" data-m="spot:${sid}">${SPOTS[sid].icon}Kunjungi ${SPOTS[sid].name}</button>`; }
    h += `<div class="dinfo"><div>💰 Harga pasar Standard <b>${fmtS(refADR(d))}</b>/malam</div><div>📊 Okupansi pasar ±<b>${pct(d.baseOcc)}</b></div><div>🌏 Tamu asing ±<b>${pct(d.foreign)}</b></div><div>🏷️ ${esc(d.tags)}</div></div>`;
    const rv = !st.propId && MP.rivalAt(id);
    if (rv) h += rivalCard(rv);
    else if (st.status === 'available') {
      const firstVilla = !S.props.some(x => x.type === 'villa');
      const lease = pl.size === 'L' ? d.leaseL : d.leaseS;
      h += `<div class="box"><div class="bt">${pl.size === 'L' ? 'Lahan besar' : 'Lahan kecil'} disewakan</div>
        <div class="row"><span>Sewa lahan</span><b>${fmtS(lease)}/tahun</b></div><div class="note">Dibayar per tahun di muka, naik 5% setiap perpanjangan.</div>
        <label class="lbl">Nama properti</label><input id="bname" value="${firstVilla ? 'Loonars Private Living' : pl.size === 'L' ? 'Loonars ' + d.name : 'Loonars Villa ' + d.name}" maxlength="40">`;
      const opts = BUILD_TYPES.filter(t => plotFits(t, pl.size));
      const cards = [];
      for (const type of opts) {
        if (type === 'villa') for (const c of ['private', 'excellent']) cards.push([type, c]);
        else cards.push([type, '']);
      }
      cards.sort((a, b) => locationFit(b[0], d) - locationFit(a[0], d));
      h += `<div class="note" style="margin-top:8px">Bebas pilih usaha wisata apa saja. <b>Kecocokan lokasi</b> menentukan seberapa banyak tamu datang — usaha yang salah tempat bisa membuat rugi sampai bangkrut.</div>`;
      for (const [type, concept] of cards) {
        const T = PROP_TYPES[type];
        const lock = buildLock(type);
        const C = concept ? VILLA_CONCEPTS[concept] : null;
        const F = feasibility(type, pl, concept), [fl, fc] = fitLabel(F.fit);
        h += `<div class="buildopt ${lock ? 'locked' : ''}"><div><b>${C ? (concept === 'private' ? '🏊 ' : '🏡 ') + 'Villa ' + C.name : T.icon + ' ' + T.name}</b> <span class="fit ${fc}">${fl}</span>
          <div class="note">${esc(fitReason(type, d, F.fit))}</div>
          <div class="feas ${F.net < 0 ? 'neg' : ''}">📊 ${F.attr ? `±${Math.round(F.vis)} pengunjung/hari` : `okupansi ±${pct(F.occ)}`} · ${F.net < 0 ? `⚠️ rugi ±${fmtS(-F.net)}/bln — risiko bangkrut` : `laba ±${fmtS(F.net)}/bln · balik modal ±${F.payback > 120 ? '>10 thn' : Math.round(F.payback) + ' bln'}`}<small>Studi kelayakan kasar: ${F.desc}</small></div><div class="note">${C ? C.desc : T.desc}</div>${concept === 'private' ? `<div class="note">Tiap kamar + kolam pribadi ${fmtS(PRIVATE_POOL.build)} · perawatan ${fmtS(PRIVATE_POOL.monthly)}/kamar/bulan · harga wajar ×${PRIVATE_POOL.fairMult}</div>` : ''}${firstVilla && concept === 'private' ? '<div class="note">⭐ Konsep asli Loonars Private Living.</div>' : ''}<div class="cost"><div class="row"><span>Sewa lahan 1 tahun</span><b>${fmtS(lease)}</b></div><div class="row"><span>Bangunan inti (${T.coreDays} hari)${type === 'villa' ? '<br><small>lobby, resepsionis, parkir — belum termasuk kamar</small>' : ''}</span><b>${fmtS(T.core)}</b></div><div class="row tot"><span>Bayar sekarang</span><b>${fmtS(lease + T.core)}</b></div>${F.n ? `<div class="row"><span>Lalu bangun ${F.n} ${T.unitWord || 'kamar'} bertahap<br><small>±${fmtS(F.unit)} per ${T.unitWord || 'kamar'} Standard${concept === 'private' ? ' + kolam' : ''} · maks. ${T.maxRooms}</small></span><b>+${fmtS(F.n * F.unit)}</b></div><div class="row tot"><span>Total modal sampai siap jual</span><b>±${fmtS(F.capex)}</b></div>` : `<div class="note">Tidak perlu bangun unit lagi — tinggal rekrut ${A_crew(T)}.</div>`}</div>${lock ? `<div class="lockmsg">🔒 ${lock}</div>` : ''}</div>
          <button class="btn" data-act="lease" data-plot="${id}" data-type="${type}" data-concept="${concept}" ${lock ? 'disabled' : ''}>Sewa & bangun<br><small>bayar sekarang ${fmtS(lease + T.core)}</small></button></div>`;
      }
      h += '</div>';
    } else if (st.status === 'thirdparty') {
      const T = S.acq.find(a => a.plotId === id);
      if (T) h += acqCard(T);
      else h += '<div class="box">Properti milik pihak ketiga.</div>';
    } else {
      const p = P(st.propId);
      if (p) h += propQuick(p);
    }
    el.innerHTML = h;
  },
  spotPanel(id) {
    const sp = SPOTS[id], d = districtOf(sp.city, sp.did), el = $('#panel');
    MapView.selected = null;
    if (isMobile()) this.sheet('panel');
    const top = BUILD_TYPES.filter(t => t !== 'wahana').map(t => [t, locationFit(t, d)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    el.innerHTML = `<button class="shx" data-act="sheet">✕</button><div class="ph"><div class="pt">${sp.icon}${sp.name}</div><div class="psub">Tempat wisata · dekat ${d.name}</div></div>
      <div class="dinfo"><div>👥 Pengunjung hari ini ±<b>${spotVisitors(id)}</b></div><div>💡 Cocok untuk: ${top.map(([t]) => PROP_TYPES[t].icon + ' ' + PROP_TYPES[t].name).join(', ')}</div></div>
      <button class="btn full" data-act="walk" data-m="spot:${id}">🚶 Jalan-jalan ke ${sp.name}</button>
      <div class="note" style="margin-top:8px">Temui wisatawan, pedagang & pemandu. Tanyakan "kalau dibangun usaha di sini, laku?" untuk menguji ide usahamu sebelum menyewa lahan.</div>`;
  },
  panelDefault() {
    const C = CITIES[S.city];
    let h = `<div class="ph"><div class="pt">${C.name}</div><div class="psub">${esc(C.desc)}</div></div>`;
    h += `<button class="btn full ghost" data-act="walk" data-m="city">🚶 ${S.city === 'jogja' ? 'Jalan-jalan ke Tugu & Malioboro' : 'Jalan-jalan di kota'} — tanya pejalan kaki soal pasar</button>`;
    const sps = spotsOfCity(S.city);
    if (sps.length) { h += `<div class="sec-t">Tempat wisata</div><div class="spots">`; for (const k of sps) h += `<button class="btn sm ghost" data-act="walk" data-m="spot:${k}">${SPOTS[k].icon}${SPOTS[k].name}</button>`; h += '</div>'; }
    h += `<div class="sec-t">Distrik</div>`;
    for (const d of C.districts) {
      const free = genCityMap(S.city).plots.filter(p => p.district === d.id && (S.plots[p.id] || {}).status === 'available').length;
      h += `<div class="drow"><div><b>${d.name}</b><div class="note">${esc(d.tags)}</div></div><div class="dr">${fmtS(refADR(d))}<small>okupansi ${pct(d.baseOcc)} · ${free} lahan</small></div></div>`;
    }
    h += '<div class="note" style="margin-top:10px">Ketuk kavling di peta untuk menyewa lahan, mengelola properti, atau melihat peluang akuisisi (ikon <b style="color:#2980B9">$</b>). Cubit/scroll untuk zoom, seret untuk menggeser.</div>';
    return h;
  },

  // ---------------- aksi ----------------
  act(a, ds, el) {
    const p = ds.p ? P(ds.p) : (this.modal && this.modal.pid ? P(this.modal.pid) : null);
    const res = r => { if (r && r.ok === false && r.msg) this.toast('⚠️ ' + r.msg); this.refreshAll(); };
    switch (a) {
      case 'speed': Game.setSpeed(+ds.v); break;
      case 'sheet': this.sheet(null); break;
      case 'mentor': el.classList.toggle('min'); break;
      case 'bnav': {
        const v = ds.v;
        if (v === 'peta') this.sheet(null);
        else if (v === 'learn') { this.sheet(null); this.openModal({ kind: 'learn', tab: 'mentor' }); }
        else { this.sheet(this.sheetName === v ? null : v); if (v === 'biz') this.renderTop(); if (v === 'log') this.renderLog(); }
        break;
      }
      case 'city': S.city = ds.c; MapView.selected = null; MapView.cam.zoom = 1; MapView.clampCam(); this.selectPlot(null); this.sheet(null); this.refreshAll(); break;
      case 'openProp': {
        const pp = P(ds.p); if (!pp) return;
        if (pp.city !== S.city) { S.city = pp.city; }
        MapView.focusPlot(pp.plotId); this.selectPlot(pp.plotId, true);
        this.sheet(null);
        this.openModal({ kind: 'prop', pid: pp.id, tab: ds.tab || (isAttr(pp) ? 'ringkasan' : 'villa') });
        break;
      }
      case 'focus': { const pp = P(ds.p); if (pp) { S.city = pp.city; MapView.focusPlot(pp.plotId); this.selectPlot(pp.plotId); this.closeModal(); } break; }
      case 'tab': this.modal.tab = ds.tab; this.renderModal(); break;
      case 'close': this.closeModal(); break;
      case 'lease': {
        const inp = $('#bname'), pl = plotById(ds.plot);
        let name = ((inp || {}).value || '').trim() || 'Loonars Villa';
        if (inp && inp.value === inp.defaultValue && ds.type !== 'villa') name = 'Loonars ' + PROP_TYPES[ds.type].name + ' ' + districtOf(pl.city, pl.district).name;
        this.mpClaim(ds.plot, { building: true, name, type: ds.type, city: pl.city, district: pl.district }, () => {
          const r = leaseAndBuild(ds.plot, ds.type, name, ds.concept || null);
          if (r.ok) { this.toast('🏗️ Pembangunan dimulai!'); this.sheet(null); this.openModal({ kind: 'prop', pid: r.p.id, tab: isAttr(r.p) ? 'wahana' : 'kamar' }); }
          res(r); return r;
        });
        break;
      }
      case 'addRoom': res(addRoom(p, ds.type)); break;
      case 'renov': res(renovateRoom(p, p.rooms.find(r => r.no === ds.no))); break;
      case 'fac': res(buyFacility(p, ds.k)); break;
      case 'ride': res(addRide(p, ds.k)); break;
      case 'hire': { const lvl = ($('#lvl-' + ds.role) || {}).value || 'standar'; hireStaff(p, ds.role, lvl); this.refreshAll(); break; }
      case 'fire': if (confirm('Berhentikan staf ini? Pesangon 1x gaji.')) { fireStaff(p, ds.s); this.refreshAll(); } break;
      case 'ci': { const r = manualCheckIn(p, +ds.b); if (r.ok) this.toast('🛎️ Check-in berhasil'); res(r); break; }
      case 'co': { const r = manualCheckOut(p, +ds.b); if (r.ok) this.toast('👋 Check-out — kamar jadi VD'); res(r); break; }
      case 'clean': { const r = manualClean(p, ds.no); if (r.ok) this.toast('🧹 Kamar ' + ds.no + ' bersih (VC)'); res(r); break; }
      case 'dec': { const d = S.decisions.find(x => x.id === ds.id); if (d) resolveDecision(d, +ds.i, false); this.refreshAll(); break; }
      case 'openCompany': this.sheet(null); this.openModal({ kind: 'company', tab: ds.tab || 'ringkasan' }); break;
      case 'openFunding': this.sheet(null); this.openModal({ kind: 'funding', tab: ds.tab || 'investor' }); break;
      case 'openAcq': this.sheet(null); this.openModal({ kind: 'acq' }); break;
      case 'openCities': this.sheet(null); this.openModal({ kind: 'cities' }); break;
      case 'openLearn': this.openModal({ kind: 'learn', tab: ds.tab || 'mentor' }); break;
      case 'openMenu': this.openModal({ kind: 'menu' }); break;
      case 'pitch': {
        const amt = parseFloat(($('#amt-' + ds.inv) || {}).value) * 1e6;
        const pc = parseFloat(($('#pct-' + ds.inv) || {}).value) / 100;
        if (!(amt > 0) || !(pc > 0 && pc < 0.8)) { this.toast('Isi nominal & persen saham dengan benar'); break; }
        res(proposeEquity(ds.inv, amt, pc)); break;
      }
      case 'loan': { const amt = parseFloat(($('#loan-' + ds.bank) || {}).value) * 1e6; if (!(amt > 0)) { this.toast('Isi nominal'); break; } res(applyLoan(ds.bank, amt)); break; }
      case 'acceptOffer': acceptOffer(ds.id); this.refreshAll(); break;
      case 'declineOffer': declineOffer(ds.id); this.refreshAll(); break;
      case 'buyT': case 'opT': {
        const T = S.acq.find(x => x.id === ds.t); if (!T) break;
        this.mpClaim(T.plotId, { nego: true, name: T.name, city: T.city, district: T.district }, () => {
          if (a === 'opT') { const r = proposeOperator(ds.t, +ds.m); res(r); return r; }
          const r = buyTarget(ds.t); if (r.ok) this.openModal({ kind: 'prop', pid: r.p.id, tab: 'ringkasan' }); res(r); return r;
        });
        break;
      }
      case 'walk': Walk.open(ds.p, ds.m); break;
      case 'openWorld': this.sheet(null); this.openModal({ kind: 'world', tab: ds.tab || 'peringkat' }); break;
      case 'mpCreate': Game.mpCreate(); break;
      case 'mpJoin': Game.mpJoin(); break;
      case 'mpResume': { const p = MP.myWorlds[+ds.i]; if (p) Game.mpResume({ player: p.player_id, token: p.token }); break; }
      case 'login': Game.doLogin(); break;
      case 'logout': Game.doLogout(); break;
      case 'mpLeave': Game.mpLeave(); break;
      case 'mpRestart': Game.mpRestart(); break;
      case 'copy': { const t = ds.text; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => this.toast('📋 Disalin'), () => prompt('Salin:', t)); break; }
      case 'unlock': { const r = unlockCity(ds.c); if (r.ok) { S.city = ds.c; MapView.selected = null; this.closeModal(); } res(r); break; }
      case 'save': saveGame(); break;
      case 'export': exportSave(); break;
      case 'import': { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json'; inp.onchange = () => importSave(inp.files[0], ok => { if (ok) { this.closeModal(); Game.afterLoad(); } }); inp.click(); break; }
      case 'newgame': if (MP.on) { Game.mpLeave(); break; } if (confirm('Mulai permainan baru? Progres yang belum disimpan akan hilang.')) { this.closeModal(); Game.showStart(); } break;
      case 'showReport': { const co = S.reports.find(r => r.month === ds.m); if (co) this.openModal({ kind: 'report', co }); break; }
      case 'start': Game.start(); break;
      case 'continue': Game.continueGame(); break;
      case 'gender': document.querySelectorAll('.gsel').forEach(x => x.classList.toggle('on', x === el)); Game.pickGender = ds.g; break;
      case 'zoom': MapView.zoomBy(ds.z === 'in' ? 1.3 : 1 / 1.3); break;
    }
  },
  // multiplayer: klaim kavling ke server sebelum aksi, agar tidak bentrok dengan owner lain
  async mpClaim(plotId, info, fn) {
    if (!MP.on) { fn(); return; }
    if (this._claiming) return;
    this._claiming = true;
    try {
      const r = await MP.claim(plotId, info);
      if (!r.ok) { this.toast('⛔ Keduluan! Lahan ini sudah diambil ' + esc(r.owner || 'owner lain')); await MP.poll(); this.refreshAll(); return; }
      const out = fn();
      if (!out || out.ok === false) MP.release(plotId);
      else { MP.lastSync = 0; MP.sync(false).catch(() => {}); }
    } catch (e) { this.toast('⚠️ ' + esc(e.message)); }
    finally { this._claiming = false; }
  },
  chg(c, ds, el) {
    const p = this.modal && this.modal.pid ? P(this.modal.pid) : null;
    const v = el.type === 'checkbox' ? el.checked : el.value;
    switch (c) {
      case 'price': p.prices[ds.k] = Math.max(50000, Math.round((+v) / 5000) * 5000); break;
      case 'wk': p.weekendPct = +v; break;
      case 'sea': p.seasonPct = +v; break;
      case 'autoPrice': p.autoPrice = v; break;
      case 'ota': p.channels[ds.k] = v; if (v) addLog(`🌐 ${p.name} tayang di ${CHANNELS[ds.k].name} (komisi ${CHANNELS[ds.k].comm}%).`, 'info', p.id); break;
      case 'pref': p.preferred[ds.k] = v; break;
      case 'cm': p.channelManager = v; if (v) addLog(`🔗 Channel manager aktif di ${p.name}: stok kamar sinkron ke semua OTA (${fmtS(LOONARS.channelManagerFee)}/bulan).`, 'info', p.id); break;
      case 'mkt': p.marketing = +v; break;
      case 'usPrice': p.unitSale.price = Math.max(50e6, (+v) * 1e6); break;
      case 'usG': p.unitSale.guarantee = +v; break;
      case 'usM': p.unitSale.months = +v; break;
      case 'usActive': p.unitSale.active = v; if (v) addLog(`🏷️ Penjualan unit ${p.name} dibuka: ${fmtS(p.unitSale.price)}/unit.`, 'info', p.id); break;
      case 'ticket': p.wahana.ticket = Math.max(10000, Math.round((+v) / 5000) * 5000); break;
      case 'set': S.settings[ds.k] = v; break;
    }
    this.refreshAll();
  },

  // ---------------- modal ----------------
  openModal(m) { this.modal = m; $('#modal').classList.add('show'); this.renderModal(); },
  closeModal() { this.modal = null; $('#modal').classList.remove('show'); },
  renderModal(fromTick) {
    const m = this.modal;
    if (!m) return;
    const body = $('#mbody');
    if (m.kind === 'prop' && m.tab === 'villa') {
      const cv = $('#scene'), p = P(m.pid);
      if (cv && p && cv.dataset.pid === p.id) { const vi = $('#villa-info'); if (vi) vi.innerHTML = villaInfo(p); return; }
    }
    if (fromTick) {
      if (!['prop', 'company', 'world'].includes(m.kind)) return;
      if (body.contains(document.activeElement) && document.activeElement.matches('input,select')) return;
    }
    const st = body.scrollTop;
    let title = '', tabs = [], html = '';
    if (m.kind === 'prop') {
      const p = P(m.pid);
      if (!p) { this.closeModal(); return; }
      title = `${esc(p.name)} <small>${PROP_TYPES[p.type].name} · ${districtOf(p.city, p.district).name}, ${CITIES[p.city].short}${p.mode === 'operator' ? ' · Operator' : ''}</small>`;
      tabs = propTabs(p);
      html = renderPropTab(p, m.tab);
    } else if (m.kind === 'company') { title = 'Perusahaan Loonars'; tabs = [['ringkasan', 'Ringkasan'], ['laporan', 'Laporan bulanan'], ['portofolio', 'Portofolio']]; html = renderCompany(m.tab); }
    else if (m.kind === 'funding') { title = 'Pendanaan'; tabs = [['investor', 'Investor (saham)'], ['bank', 'Pinjaman bank'], ['proposal', 'Status pengajuan']]; html = renderFunding(m.tab); }
    else if (m.kind === 'acq') { title = 'Akuisisi & kerja sama operator'; html = renderAcq(); }
    else if (m.kind === 'cities') { title = 'Ekspansi kota'; html = renderCities(); }
    else if (m.kind === 'learn') { title = 'Belajar bisnis Loonars'; tabs = [['mentor', 'Mentor'], ['rumus', 'Rumus Loonars'], ['glos', 'Glosarium'], ['ms', 'Pencapaian']]; html = renderLearn(m.tab); }
    else if (m.kind === 'menu') { title = 'Menu'; html = renderMenu(); }
    else if (m.kind === 'report') { title = '📊 Laporan bulanan — ' + monthLabel(m.co.month); html = renderMonthReport(m.co); }
    else if (m.kind === 'intro') { title = 'Selamat datang di Loonars Tycoon'; html = renderIntro(); }
    else if (m.kind === 'world') { title = '🌐 Dunia “' + esc(MP.world.name) + '”'; tabs = [['peringkat', '🏆 Peringkat'], ['kabar', '📰 Kabar dunia'], ['info', 'ℹ️ Info & undang']]; html = renderWorld(m.tab); }
    else if (m.kind === 'gameover' && MP.on) { title = 'Bangkrut'; html = `<p>Kas perusahaan negatif selama 60 hari. Bank menyita aset & investor menarik diri. Lahanmu dilepas dan bisa diambil owner lain.</p><p class="note">Kamu bisa mulai lagi dari nol di dunia yang sama — waktu dunia terus berjalan.</p><div class="btnrow"><button class="btn" data-act="mpRestart">Mulai lagi di dunia ini</button><button class="btn ghost" data-act="mpLeave">Keluar dunia</button></div>`; }
    else if (m.kind === 'gameover') { title = 'Bangkrut'; html = `<p>Kas perusahaan negatif selama 60 hari. Bank menyita aset & investor menarik diri.</p><p class="note">Pelajaran: jaga cadangan kas minimal 3 bulan biaya operasional, jangan ekspansi terlalu cepat, dan hitung risiko jaminan investor.</p><button class="btn" data-act="newgame">Main lagi</button>`; }
    $('#mtitle').innerHTML = title;
    $('#mtabs').innerHTML = tabs.map(([k, l]) => `<button class="tab ${m.tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${l}</button>`).join('');
    $('#mtabs').style.display = tabs.length ? 'flex' : 'none';
    body.innerHTML = html;
    if (m.kind === 'prop' && m.tab === 'villa' && $('#scene')) Scene.attach($('#scene'), m.pid);
    if (fromTick) body.scrollTop = st;
    else if (!this._keepScroll) body.scrollTop = 0;
  },
};

window.UI = UI;

// =====================================================================
// Isi panel & modal
// =====================================================================
function A_crew(T) { return T.attraction ? T.attraction.crew.toLowerCase() : 'staf'; }
function buildLock(type) {
  return ''; // semua jenis usaha bebas dibangun; risikonya ada di kecocokan lokasi & modal
  const n = S.props.filter(isOperating).length;
  if (type === 'resort' && !(n >= 3 && S.brand >= 55)) return `Butuh 3 properti beroperasi & brand ≥ 55 (sekarang ${n} & ${Math.round(S.brand)})`;
  if (type === 'wahana' && !(S.milestones.resort || (n >= 4 && S.brand >= 60))) return 'Butuh resort pertama, atau 4 properti & brand ≥ 60';
  return '';
}

function propQuick(p) {
  let h = `<div class="box"><div class="bt">${esc(p.name)}</div>`;
  if (p.coreDaysLeft > 0) h += `<div class="note">🏗️ Bangunan inti selesai dalam ${p.coreDaysLeft} hari. ${p.rooms.length ? p.rooms.length + ' kamar dalam pembangunan.' : 'Tambahkan kamar sekarang agar selesai bersamaan.'}</div>`;
  else if (isAttr(p)) h += `<div class="row"><span>Pengunjung hari ini</span><b>${p.wahana.visitors || 0}</b></div><div class="row"><span>Tiket</span><b>${fmtS(p.wahana.ticket)}</b></div>`;
  else {
    const c = { VC: 0, VD: 0, OC: 0, OOO: 0, BUILD: 0 }; for (const r of p.rooms) c[r.st]++;
    h += `<div class="rstat"><span class="s VC">${c.VC} VC</span><span class="s VD">${c.VD} VD</span><span class="s OC">${c.OC} OC</span><span class="s OOO">${c.OOO} OOO</span>${c.BUILD ? `<span class="s BUILD">${c.BUILD} 🏗️</span>` : ''}</div>`;
    h += `<div class="row"><span>Rating</span><b>⭐ ${propRating(p).toFixed(2)} (${p.ratingCount})</b></div>`;
    const L = p.ledger;
    h += `<div class="row"><span>Okupansi bulan ini</span><b>${L.avail ? pct(L.sold / L.avail) : '-'}</b></div><div class="row"><span>Pendapatan kotor</span><b>${fmtS(L.gross + L.extra)}</b></div>`;
    const arr = p.bookings.filter(b => b.st === 'R' && b.arr === S.day).length, dep = p.bookings.filter(b => b.st === 'I' && b.arr + b.n === S.day).length;
    h += `<div class="row"><span>Hari ini</span><b>${arr} datang · ${dep} pulang</b></div>`;
  }
  h += `<button class="btn full" data-act="openProp" data-p="${p.id}">Kelola properti →</button>`;
  if (!isAttr(p)) h += `<button class="btn full ghost" data-act="walk" data-p="${p.id}">🚶 Jalan-jalan di villa</button>`;
  h += '</div>';
  return h;
}

function acqCard(T) {
  const rv = MP.rivalAt(T.plotId);
  if (rv) return rivalCard(rv);
  const d = districtOf(T.city, T.district);
  const pend = S.proposals.find(x => x.kind === 'operator' && x.tid === T.id && x.status === 'pending');
  return `<div class="box acq"><div class="bt">${esc(T.name)}</div><div class="note">${T.kind} · ${T.rooms} kamar · ${d.name}</div>
    <div class="row"><span>Kondisi bangunan</span><b>${pct(T.cond)}</b></div><div class="row"><span>Rating OTA</span><b>${T.rating.toFixed(1)}/5</b></div><div class="row"><span>Okupansi saat ini</span><b>${pct(T.occ)}</b></div>
    <div class="opt"><b>Opsi A — Beli</b><div class="row"><span>Harga</span><b>${fmtS(T.price)}</b></div><div class="note">+ rebranding ${fmtS(T.rooms * 5e6)}. Aset milikmu 100%, termasuk tanah.</div>
      <button class="btn" data-act="buyT" data-t="${T.id}" ${T.status !== 'open' ? 'disabled' : ''}>Beli ${fmtS(T.price + T.rooms * 5e6)}</button></div>
    <div class="opt"><b>Opsi B — Jadi operator (asset-light)</b><div class="note">Tanpa beli aset. Pemilik dapat 70% net atau jaminan minimal; Loonars 30%. Kontrak ${T.years} tahun. Rebranding ${fmtS(T.rooms * 4e6)} saat disetujui.</div>
      <div class="row"><span>Jaminan yang diminta pemilik</span><b>${fmtS(T.guarantee)}/bulan</b></div>
      ${pend ? `<div class="note">⏳ Menunggu jawaban pemilik (${pend.due - S.day} hari)</div>` : `<div class="btnrow">
        <button class="btn sm" data-act="opT" data-t="${T.id}" data-m="0.8" ${T.status !== 'open' ? 'disabled' : ''}>Tawar 80%</button>
        <button class="btn sm" data-act="opT" data-t="${T.id}" data-m="1" ${T.status !== 'open' ? 'disabled' : ''}>Sesuai 100%</button>
        <button class="btn sm" data-act="opT" data-t="${T.id}" data-m="1.2" ${T.status !== 'open' ? 'disabled' : ''}>Lebih 120%</button></div>`}
    </div></div>`;
}

function propTabs(p) {
  if (isAttr(p)) return [['ringkasan', 'Ringkasan'], ['wahana', p.type === 'wahana' ? 'Wahana & tiket' : 'Harga & lokasi'], ['staf', 'Staf'], ['tamu', 'Ulasan'], ['keuangan', 'Keuangan']];
  const t = [['villa', '🏡 Villa'], ['ringkasan', '📊 Ringkasan'], ['frontdesk', '🛎️ Front Desk'], ['hk', '🧹 Housekeeping'], ['kamar', 'Kamar & Fasilitas'], ['harga', 'Harga & OTA'], ['staf', 'Staf'], ['tamu', 'Tamu & Ulasan'], ['keuangan', 'Keuangan']];
  if (p.mode === 'operator') t.push(['kontrak', 'Kontrak Pemilik']); else t.push(['investor', 'Investor Unit']);
  return t;
}

function renderPropTab(p, tab) {
  switch (tab) {
    case 'frontdesk': return tabFrontDesk(p);
    case 'hk': return tabHK(p);
    case 'kamar': return tabKamar(p);
    case 'harga': return tabHarga(p);
    case 'staf': return tabStaf(p);
    case 'tamu': return tabTamu(p);
    case 'keuangan': return tabKeuangan(p);
    case 'investor': return tabInvestor(p);
    case 'kontrak': return tabKontrak(p);
    case 'wahana': return tabWahana(p);
    case 'villa': return tabVilla(p);
    default: return tabRingkasan(p);
  }
}

function checklist(p) {
  const st = staffStats(p);
  const n = sellableRooms(p).length || p.rooms.length;
  const otas = OTA_KEYS.filter(k => p.channels[k]).length;
  const hkNeed = Math.max(1, Math.ceil(n / 7));
  const items = [
    [otas > 0, `OTA aktif: ${otas} kanal`, 'Aktifkan Traveloka/Agoda/dll di tab Harga & OTA.'],
    [otas < 2 || p.channelManager, 'Channel manager', 'Menjual di ≥2 OTA tanpa channel manager berisiko overbooking.'],
    [st.hk >= hkNeed, `Housekeeping ${st.hk}/${hkNeed}`, `Butuh ±1 HK per 7 kamar. Beban saat ini ${pct(p.hkLoad || 0)}.`],
    [st.resep >= 3, `Resepsionis ${st.resep}/3 shift`, 'Tanpa resepsionis kamu harus check-in tamu sendiri di Front Desk.'],
    [st.sec >= 2 || n < 4, `Security ${st.sec}/2`, 'Security siang & malam mencegah kehilangan & keributan.'],
    [st.tek >= 1 || n < 6, `Teknisi ${st.tek}`, 'Teknisi memperbaiki AC/air panas di hari yang sama.'],
    [!p.facilities.breakfast && !p.facilities.cafe || st.cook > 0, 'Juru masak', 'Sarapan/cafe tidak berjalan tanpa juru masak.'],
  ];
  return '<div class="check">' + items.map(([ok, t, tip]) => `<div class="ci ${ok ? 'ok' : 'no'}" title="${esc(tip)}">${ok ? '✅' : '⚠️'} ${t}${ok ? '' : `<small>${tip}</small>`}</div>`).join('') + '</div>';
}

function forecastBars(p, days = 21) {
  const cap = sellableRooms(p).length || 1;
  let h = '<div class="fc">';
  for (let t = S.day; t < S.day + days; t++) {
    let n = 0; for (const type in ROOM_TYPES) n += bookedCount(p, type, t);
    const o = n / cap;
    h += `<div class="fcb ${isWeekendNight(t) ? 'wk' : ''}" title="${fmtDate(t)}: ${n}/${cap} kamar"><div style="height:${Math.min(100, o * 100)}%;background:${o > 0.85 ? '#C0392B' : o > 0.55 ? '#C4A05C' : '#5E8060'}"></div><span>${dateOf(t).getUTCDate()}</span></div>`;
  }
  return h + '</div>';
}

function tabRingkasan(p) {
  if (isAttr(p)) {
    const W = p.wahana, L = p.ledger;
    return `<div class="kpis">${kpi('Pengunjung hari ini', W.visitors || 0, 'potensi ' + (W.potential || 0))}${kpi('Antrean', pct(W.queue || 0), W.queue > 0.1 ? 'tambah operator!' : 'lancar')}${kpi('Pengunjung bulan ini', L.visitors.toLocaleString('id-ID'))}${kpi('Pendapatan bulan ini', fmtS(L.gross + L.extra))}${kpi('Rating', '⭐ ' + propRating(p).toFixed(2), p.ratingCount + ' ulasan')}</div>
      ${p.coreDaysLeft > 0 ? `<div class="alert">🏗️ Sedang dibangun — ${p.coreDaysLeft} hari lagi.</div>` : ''}
      ${p.type === 'wahana' ? `<div class="note">Wahana menaikkan permintaan semua properti Loonars di ${CITIES[p.city].name} hingga +15%.</div>` : ''}`;
  }
  const L = p.ledger, st = staffStats(p);
  const sea = seasonInfo(p.city, S.day);
  const occ = L.avail ? L.sold / L.avail : 0;
  const adr = (L.sold - L.invNights) ? L.gross / (L.sold - L.invNights) : 0;
  let h = '';
  if (p.coreDaysLeft > 0) h += `<div class="alert">🏗️ Bangunan inti selesai dalam <b>${p.coreDaysLeft} hari</b>. Sambil menunggu: tambah kamar, aktifkan OTA, rekrut staf, dan buka penjualan unit ke investor (pre-sale).</div>`;
  else if (!sellableRooms(p).length) h += '<div class="alert">Belum ada kamar siap jual. Bangun kamar di tab <b>Kamar & Fasilitas</b>.</div>';
  h += `<div class="kpis">${kpi('Okupansi bulan ini', pct(occ), L.sold + '/' + L.avail + ' malam')}${kpi('ADR', fmtS(adr), 'rata-rata harga terjual')}${kpi('RevPAR', fmtS(L.avail ? L.gross / L.avail : 0))}${kpi('Pendapatan kotor', fmtS(L.gross + L.extra), 'komisi OTA ' + fmtS(L.comm))}${kpi('Rating', '⭐ ' + propRating(p).toFixed(2), p.ratingCount + ' ulasan')}${kpi('Permintaan ditolak', L.lost, 'penuh/kemahalan', L.lost > L.guests ? 'warn' : '')}</div>`;
  h += `<div class="grid2"><div><div class="sec-t">Kesiapan operasional</div>${checklist(p)}</div>
    <div><div class="sec-t">Okupansi terpesan 21 hari ke depan</div>${forecastBars(p)}<div class="note">Musim: <b>${sea.label}</b>. Batang kuning = weekend. Merah = hampir penuh → pertimbangkan naikkan harga.</div>
    <div class="sec-t">Demand</div><div class="row"><span>Jangkauan kanal penjualan</span><b>${pct(reachInfo(p).factor)}</b></div><div class="row"><span>Faktor rating</span><b>${ratingF(p).toFixed(2)}×</b></div><div class="row"><span>Harga Standard vs nilai wajar</span><b>${pct(p.prices.standard / fairPrice(p, 'standard'))}</b></div></div></div>`;
  return h;
}

function tabFrontDesk(p) {
  const st = staffStats(p);
  const arr = p.bookings.filter(b => b.st === 'R' && b.arr === S.day);
  const dep = p.bookings.filter(b => b.st === 'I' && b.arr + b.n === S.day);
  let h = `<div class="alert ${st.resep ? 'ok' : ''}">${st.resep ? `🛎️ ${st.resep} resepsionis bertugas (cakupan shift ${pct(st.resepCov)}). Check-in/out berjalan otomatis saat hari berganti, tapi kamu tetap bisa melayani sendiri.` :
    '🙋 <b>Belum ada resepsionis — kamu yang jaga Front Desk!</b> Check-in tamu yang datang & check-out tamu yang pulang sebelum hari berganti. Tamu yang tidak dilayani akan menunggu lama dan kecewa. Jeda permainan (Spasi) bila perlu.'}</div>`;
  h += `<div class="grid2"><div><div class="sec-t">Kedatangan hari ini (${arr.length})</div>`;
  h += arr.length ? '<table class="tbl"><tr><th>Tamu</th><th>Kanal</th><th>Kamar</th><th>Malam</th><th></th></tr>' + arr.map(b => `<tr><td>${esc(b.g.name)}<small>${esc(b.g.origin)} · ${SEGMENTS[b.g.seg] ? SEGMENTS[b.g.seg].name : ''}${b.g.repeat ? ' · 🔁 repeat' : ''}${b.overbook ? ' · ⚠️ overbook' : ''}</small></td><td>${chBadge(b.ch)}</td><td>${unitName(p, b.rtype)}</td><td>${b.n}</td><td><button class="btn sm" data-act="ci" data-b="${b.id}">Check-in</button></td></tr>`).join('') + '</table>' : '<div class="empty">Tidak ada kedatangan hari ini.</div>';
  h += `</div><div><div class="sec-t">Keberangkatan hari ini (${dep.length})</div>`;
  h += dep.length ? '<table class="tbl"><tr><th>Tamu</th><th>Kamar</th><th>Kanal</th><th></th></tr>' + dep.map(b => `<tr><td>${esc(b.g.name)}</td><td>${b.room}</td><td>${chBadge(b.ch)}</td><td><button class="btn sm ghost" data-act="co" data-b="${b.id}">Check-out</button></td></tr>`).join('') + '</table>' : '<div class="empty">Tidak ada tamu pulang hari ini.</div>';
  h += '</div></div><div class="sec-t">Room rack</div><div class="rack">';
  for (const r of p.rooms) {
    const b = r.bid != null ? p.bookings.find(x => x.id === r.bid) : null;
    h += `<div class="room ${r.st}"><div class="rn">${r.no}<small>${unitName(p, r.type)}</small></div><div class="rs">${ST_LABEL[r.st]}${r.st === 'BUILD' ? ' ' + r.daysLeft + 'h' : ''}</div>${b ? `<div class="rg">${esc(b.g.name)}<small>${b.arr + b.n - S.day > 0 ? 'sisa ' + (b.arr + b.n - S.day) + ' malam' : 'pulang hari ini'} ${chBadge(b.ch)}</small></div>` : ''}<div class="rc">${bar(r.cond, r.cond < 0.6 ? '#C0392B' : '#5E8060')}</div></div>`;
  }
  h += '</div>';
  const up = p.bookings.filter(b => b.st === 'R' && b.arr > S.day && b.arr <= S.day + 7).sort((a, b) => a.arr - b.arr);
  h += `<div class="sec-t">Reservasi 7 hari ke depan (${up.length})</div>`;
  h += up.length ? '<table class="tbl"><tr><th>Tanggal</th><th>Tamu</th><th>Kanal</th><th>Tipe</th><th>Malam</th><th>Tarif/malam</th></tr>' + up.slice(0, 40).map(b => `<tr><td>${fmtDate(b.arr)}</td><td>${esc(b.g.name)}<small>${esc(b.g.origin)}</small></td><td>${chBadge(b.ch)}</td><td>${unitName(p, b.rtype)}</td><td>${b.n}</td><td>${fmtS(b.rate)}${b.comm ? `<small>komisi ${b.comm}%</small>` : ''}</td></tr>`).join('') + '</table>' : '<div class="empty">Belum ada reservasi. Aktifkan OTA & cek harga.</div>';
  return h;
}

function tabHK(p) {
  const st = staffStats(p);
  const vd = p.rooms.filter(r => r.st === 'VD'), oc = p.rooms.filter(r => r.st === 'OC'), ooo = p.rooms.filter(r => r.st === 'OOO');
  const load = vd.length + oc.length * 0.35;
  let h = `<div class="kpis">${kpi('Staf housekeeping', st.hk, 'kapasitas ±' + Math.round(st.hkCap) + ' kamar/hari')}${kpi('Beban hari ini', load.toFixed(1), vd.length + ' VD + ' + oc.length + ' stayover', load > st.hkCap ? 'warn' : '')}${kpi('Kualitas bersih', pct(st.hkQ), 'dipengaruhi moral')}${kpi('Bersihkan sendiri', (p.manualDay === S.day ? p.manualClean : 0) + '/4', 'jatah owner per hari')}</div>`;
  h += '<div class="note">Alur Loonars: tamu check-out → kamar <b>VD</b> (kotor) → housekeeping membersihkan → <b>VC</b> (siap jual) → tamu check-in → <b>OC</b>. Kamar terisi juga perlu dirapikan setiap hari (stayover). Tamu yang masuk ke kamar VD hampir pasti komplain.</div>';
  h += `<div class="sec-t">Kamar kotor (VD) — ${vd.length}</div><div class="rack">` + (vd.length ? vd.map(r => `<div class="room VD"><div class="rn">${r.no}<small>${unitName(p, r.type)}</small></div><button class="btn sm" data-act="clean" data-no="${r.no}">🧹 Bersihkan sendiri</button></div>`).join('') : '<div class="empty">Semua kamar bersih 👍</div>') + '</div>';
  h += `<div class="sec-t">Stayover (OC) — ${oc.length}</div><div class="note">${oc.map(r => r.no).join(', ') || '-'}</div>`;
  h += `<div class="sec-t">Out of order — ${ooo.length}</div><div class="note">${ooo.map(r => `${r.no} (selesai ${fmtDate(r.oooUntil, false)})`).join(', ') || '-'}</div>`;
  h += `<div class="sec-t">Amenities & laundry</div><div class="note">Setiap malam terisi memakai biaya langsung Rp 65 rb (listrik kamar 25 rb, laundry 35 rb, amenities 5 rb) — sama dengan COGS Loonars.</div>`;
  return h;
}

function tabKamar(p) {
  const T = PROP_TYPES[p.type];
  const F = locationFit(p.type, districtOf(p.city, p.district)), [fl, fc] = fitLabel(F);
  let h = `<div class="note">Kecocokan lokasi ${T.name} di ${districtOf(p.city, p.district).name}: <span class="fit ${fc}">${fl}</span> — ${esc(fitReason(p.type, districtOf(p.city, p.district), F))}</div>`;
  h += `<div class="sec-t">Bangun ${T.unitWord || 'kamar'} (${p.rooms.length}/${T.maxRooms})</div><div class="cards3">`;
  for (const k in ROOM_TYPES) {
    h += `<div class="card"><div class="ct">${unitName(p, k)}${p.concept === 'private' ? ' <small>+ private pool</small>' : ''}</div><div class="note">Biaya ${fmtS(unitCost(p, k))} · ${unitDays(p, k)} hari</div><div class="note">Harga wajar ±${fmtS(fairPrice(p, k))}/malam</div><button class="btn sm" data-act="addRoom" data-type="${k}" ${p.rooms.length >= T.maxRooms ? 'disabled' : ''}>+ Bangun</button></div>`;
  }
  h += '</div><div class="sec-t">Daftar kamar</div><table class="tbl"><tr><th>No</th><th>Tipe</th><th>Status</th><th>Kondisi</th><th>Pemilik unit</th><th></th></tr>';
  const owners = []; for (const i of p.investors) for (let u = 0; u < i.units; u++) owners.push(i.name);
  p.rooms.forEach((r, idx) => {
    h += `<tr><td>${r.no}</td><td>${unitName(p, r.type)}</td><td><span class="s ${r.st}">${ST_LABEL[r.st]}${r.st === 'BUILD' ? ' (' + r.daysLeft + ' hari)' : ''}</span></td><td style="width:120px">${bar(r.cond, r.cond < 0.6 ? '#C0392B' : '#5E8060')}</td><td>${p.mode === 'operator' ? 'Pemilik properti' : esc(owners[idx] || 'Loonars')}</td><td>${r.st !== 'BUILD' && r.cond < 0.9 ? `<button class="btn sm ghost" data-act="renov" data-no="${r.no}">Renovasi ${fmtS(ROOM_TYPES[r.type].build * 0.12)}</button>` : ''}</td></tr>`;
  });
  h += '</table><div class="sec-t">Fasilitas</div><div class="cards3">';
  for (const k in FACILITIES) {
    const F = FACILITIES[k];
    if (k === 'pool' && p.concept === 'private') { h += `<div class="card has"><div class="ct">🏊 Private pool</div><div class="note">Setiap kamar punya kolam renang pribadi · ${fmtS(PRIVATE_POOL.monthly)}/kamar/bulan</div></div>`; continue; }
    const has = p.facilities[k];
    const cost = k === 'pool' && p.type !== 'villa' ? F.cost * 2 : F.cost;
    h += `<div class="card ${has ? 'has' : ''}"><div class="ct">${F.icon} ${F.name}</div><div class="note">${has ? 'Terpasang' : fmtS(cost)}${F.monthly ? ' · ' + fmtS(F.monthly) + '/bln' : ''}${F.perGuest ? ' · ' + fmtS(F.perGuest) + '/tamu' : ''}</div><div class="note">Disukai: ${F.likes.map(s => SEGMENTS[s].name).join(', ') || '-'}${F.needs ? ' · butuh juru masak' : ''}${F.income ? ' · pendapatan walk-in' : ''}</div>${has ? '' : `<button class="btn sm" data-act="fac" data-k="${k}">Pasang</button>`}</div>`;
  }
  return h + '</div>';
}

function tabHarga(p) {
  const d = districtOf(p.city, p.district);
  const ri = reachInfo(p);
  let h = '<div class="sec-t">Harga per malam (hari biasa)</div><table class="tbl"><tr><th>Tipe</th><th>Harga kamu</th><th>Nilai wajar</th><th>Posisi</th><th>Kamar</th></tr>';
  for (const k in ROOM_TYPES) {
    const fair = fairPrice(p, k), r = p.prices[k] / fair;
    h += `<tr><td>${unitName(p, k)}</td><td><input type="number" step="5000" value="${p.prices[k]}" data-chg="price" data-k="${k}" class="inp"></td><td>${fmtS(fair)}</td><td>${r > 1.15 ? '🔴 kemahalan' : r > 1.03 ? '🟡 premium' : r < 0.85 ? '🔵 murah' : '🟢 wajar'} ${pct(r)}</td><td>${typeCap(p, k)}</td></tr>`;
  }
  h += `</table><div class="grid2"><div><label class="lbl">Kenaikan weekend (Jumat–Sabtu): <b>${p.weekendPct}%</b></label><input type="range" min="0" max="60" step="5" value="${p.weekendPct}" data-chg="wk">
    <label class="lbl">Kenaikan high season (libur sekolah, Lebaran, Natal–Tahun Baru): <b>${p.seasonPct || 0}%</b></label><input type="range" min="0" max="100" step="5" value="${p.seasonPct || 0}" data-chg="sea"></div>
    <div><label class="lbl"><input type="checkbox" ${p.autoPrice ? 'checked' : ''} data-chg="autoPrice" ${staffCount(p, 'revenue') ? '' : 'disabled'}> Harga dinamis otomatis ${staffCount(p, 'revenue') ? '(Revenue Manager aktif)' : '— butuh Revenue Manager'}</label><div class="note">Nilai wajar = harga pasar ${d.name} × tipe kamar × fasilitas × kondisi. Tamu sensitif harga menolak bila kemahalan; terlalu murah = ulasan “worth it” tapi kehilangan pendapatan.</div></div></div>`;
  h += `<div class="sec-t">Kanal penjualan / OTA — jangkauan ${pct(ri.factor)}</div><table class="tbl"><tr><th>Aktif</th><th>Kanal</th><th>Komisi</th><th>Preferred partner</th><th>Rating</th><th>Pendapatan bln ini</th><th>Catatan</th></tr>`;
  for (const k of ['direct', ...OTA_KEYS]) {
    const C = CHANNELS[k];
    const cr = p.chRating[k];
    h += `<tr><td>${k === 'direct' ? '✅' : `<input type="checkbox" ${p.channels[k] ? 'checked' : ''} data-chg="ota" data-k="${k}">`}</td><td>${chBadge(k)} ${C.name}</td><td>${C.comm}%${p.preferred[k] ? ' +' + PREFERRED_PROGRAM.extraComm + '%' : ''}</td><td>${k === 'direct' ? '-' : `<input type="checkbox" ${p.preferred[k] ? 'checked' : ''} data-chg="pref" data-k="${k}"> +${PREFERRED_PROGRAM.boost * 100}% visibilitas`}</td><td>${cr ? fmtRating(cr.s / cr.n, k) + ` <small>(${cr.n})</small>` : '-'}</td><td>${fmtS(p.ledger.byCh[k] || 0)}</td><td class="note">${C.note}</td></tr>`;
  }
  h += `</table><div class="grid2"><div><label class="lbl"><input type="checkbox" ${p.channelManager ? 'checked' : ''} data-chg="cm"> Channel Manager (${fmtS(LOONARS.channelManagerFee)}/bulan)</label><div class="note">Loonars memakai Cloudbeds. Menyinkronkan stok kamar ke semua OTA — tanpa ini, menjual di ≥2 OTA bisa overbooking.</div></div>
    <div><label class="lbl">Budget iklan digital (IG/TikTok/Google Ads)</label><select data-chg="mkt">${[0, 2e6, 5e6, 10e6, 25e6].map(v => `<option value="${v}" ${p.marketing === v ? 'selected' : ''}>${v ? fmtS(v) + '/bulan' : 'Tidak ada'}</option>`).join('')}</select><div class="note">Menambah booking langsung (tanpa komisi) & brand.</div></div></div>`;
  h += `<div class="sec-t">Forecast 21 hari</div>${forecastBars(p)}<div class="note">Bulan ini: ${p.ledger.reqs} permintaan masuk, ${p.ledger.lost} ditolak (penuh / kemahalan), ${p.ledger.cancel} batal.</div>`;
  return h;
}

function tabStaf(p) {
  const n = sellableRooms(p).length || p.rooms.length;
  const rec = { resepsionis: 3, hk: Math.max(1, Math.ceil(n / 7)), security: 2, teknisi: n >= 6 ? 1 : 0, cook: (p.facilities.breakfast || p.facilities.cafe) ? 1 : 0, manager: S.props.length > 1 || n > 10 ? 1 : 0, marketing: 0, revenue: 0, operator: isAttr(p) ? 4 : 0 };
  if (isAttr(p)) { const A = PROP_TYPES[p.type].attraction; rec.operator = Math.max(2, Math.ceil((p.wahana.potential || A.perOp * 2) * 1.3 / A.perOp)); }
  const roles = isAttr(p) ? ['operator', 'security', 'teknisi', 'manager', 'marketing'] : ['resepsionis', 'hk', 'security', 'teknisi', 'cook', 'manager', 'marketing', 'revenue'];
  const payroll = p.staff.reduce((a, s) => a + salaryOf(s), 0);
  let h = `<div class="note">Struktur staf villa Loonars (10 kamar): 2 cleaning service, 3 resepsionis, 2 security. Gaji naik ±6,5% tiap Januari mengikuti UMK; THR wajib sebelum Lebaran. Total gaji di properti ini: <b>${fmtS(payroll)}/bulan</b>.</div><table class="tbl"><tr><th>Peran</th><th>Jumlah</th><th>Saran</th><th>Gaji standar</th><th>Rekrut</th></tr>`;
  for (const role of roles) {
    const R = STAFF_ROLES[role], c = staffCount(p, role);
    const nm = role === 'operator' && isAttr(p) ? PROP_TYPES[p.type].attraction.crew : R.name, ds0 = role === 'operator' && isAttr(p) ? `Melayani ±${PROP_TYPES[p.type].attraction.perOp} pengunjung/hari.` : R.desc;
    h += `<tr><td>${R.icon} <b>${nm}</b><small>${ds0}</small></td><td>${c}</td><td>${rec[role] || '-'} ${c < (rec[role] || 0) ? '⚠️' : ''}</td><td>${fmtS(R.salary * S.wageIndex)}</td><td><select id="lvl-${role}" class="inp sm">${Object.entries(SALARY_LEVELS).map(([k, v]) => `<option value="${k}" ${k === 'standar' ? 'selected' : ''}>${v.name} (×${v.mult})</option>`).join('')}</select> <button class="btn sm" data-act="hire" data-role="${role}">+ Rekrut</button></td></tr>`;
  }
  h += '</table><div class="sec-t">Tim</div>';
  if (!p.staff.length) h += '<div class="empty">Belum ada staf. Kamu mengurus semuanya sendiri.</div>';
  else h += '<table class="tbl"><tr><th>Nama</th><th>Peran</th><th>Level gaji</th><th>Gaji</th><th>Moral</th><th></th></tr>' + p.staff.map(s => `<tr><td>${esc(s.name)}<small>sejak ${fmtDate(s.hired, false)}</small></td><td>${STAFF_ROLES[s.role].icon} ${STAFF_ROLES[s.role].name}</td><td>${SALARY_LEVELS[s.level].name}</td><td>${fmtS(salaryOf(s))}</td><td style="width:110px">${bar(s.morale / 100, s.morale < 40 ? '#C0392B' : s.morale < 60 ? '#C4A05C' : '#5E8060')}</td><td><button class="btn sm ghost" data-act="fire" data-s="${s.id}">Berhentikan</button></td></tr>`).join('') + '</table>';
  return h;
}

function tabTamu(p) {
  let h = `<div class="kpis">${kpi('Rating keseluruhan', '⭐ ' + propRating(p).toFixed(2), p.ratingCount + ' ulasan')}`;
  for (const k in p.chRating) { const c = p.chRating[k]; h += kpi(chName(k), fmtRating(c.s / c.n, k), c.n + ' ulasan'); }
  const loyal = S.guestDB.filter(g => g.prop === p.id).length;
  h += kpi('Tamu loyal (database WA)', loyal, 'berpotensi repeat order') + '</div>';
  h += '<div class="note">Tamu menilai dari kebersihan, pelayanan (resepsionis/manager), harga vs nilai, fasilitas yang cocok dengan segmennya, kondisi kamar, dan cara kamu menangani komplain. Tamu yang puas (≥4,4) bisa masuk database dan booking lagi langsung via WhatsApp — tanpa komisi OTA.</div><div class="sec-t">Ulasan terbaru</div>';
  if (!p.reviews.length) h += '<div class="empty">Belum ada ulasan.</div>';
  for (const r of p.reviews.slice(0, 30)) h += `<div class="rev ${r.score < 3 ? 'neg' : r.score >= 4.5 ? 'pos' : ''}"><div class="rh">${chBadge(r.ch)} <b>${esc(r.guest)}</b> <small>${esc(r.origin)} · ${fmtDate(r.d, false)}${r.room && r.room !== '-' ? ' · kamar ' + r.room : ''}</small><span class="rsc">${fmtRating(r.score, r.ch)}</span></div><div class="rt">${esc(r.text)}</div></div>`;
  return h;
}

function reportTable(r, p) {
  const row = (l, v, cls = '', note = '') => `<tr class="${cls}"><td>${l}${note ? `<small>${note}</small>` : ''}</td><td>${fmt(v)}</td></tr>`;
  let h = '<table class="tbl fin">';
  if (r.visitors) h += row('Penjualan tiket', r.gross, '', r.visitors.toLocaleString('id-ID') + ' pengunjung') + row('F&B wahana', r.extra);
  else {
    h += row('Pendapatan kamar (kotor)', r.gross, '', `${r.sold} malam · okupansi ${pct(r.occ)} · ADR ${fmtS(r.adr)}`);
    h += row('− Komisi OTA', -r.comm);
    if (r.extra) h += row('+ Pendapatan lain (late check-out, extra bed)', r.extra);
  }
  h += row('= Pendapatan bersih (Revenue)', r.revenue, 'sum');
  h += row('− COGS (biaya langsung per malam terisi)', -r.cogs, '', r.visitors ? 'biaya per pengunjung' : 'Rp 65 rb × malam terisi + sarapan');
  if (r.misc) h += row('− Biaya insiden (perbaikan, kompensasi, relokasi)', -r.misc);
  h += row('− Biaya tetap', -r.fixed.total, '', `internet ${fmtS(r.fixed.internet)}, listrik ${fmtS(r.fixed.listrik)}${r.fixed.cm ? ', channel manager ' + fmtS(r.fixed.cm) : ''}${r.fixed.fac ? ', fasilitas ' + fmtS(r.fixed.fac) : ''}${r.fixed.mkt ? ', iklan ' + fmtS(r.fixed.mkt) : ''}${r.fixed.wahana ? ', perawatan wahana ' + fmtS(r.fixed.wahana) : ''}`);
  h += row('= Gross profit', r.grossProfit, 'sum');
  h += row('− Opex (gaji staf)', -r.payroll, '', Object.entries(r.payDetail).map(([k, v]) => STAFF_ROLES[k].name + ' ' + fmtS(v)).join(', '));
  h += row('= Laba bersih (Net)', r.net, 'sum big');
  if (r.mode === 'operator' || r.invUnits > 0) {
    h += row(`Pool pemilik ${r.mode === 'operator' ? '' : 'unit '}70%`, r.pool, '', r.mode === 'operator' ? '' : `${r.units} unit · ${fmtS(r.perUnit)}/unit`);
    h += row('Fee pengelola Loonars 30%', r.fee);
    if (r.topup) h += row('Top-up jaminan oleh Loonars', -r.topup, 'neg');
    h += row('Dibayarkan ke pemilik/investor', -r.payout, '', r.invDetail.map(i => `${i.name} (${i.units}u) ${fmtS(i.amount)}`).join(', '));
  }
  if (r.walkin) h += row('+ Pendapatan walk-in cafe/spa (tidak dibagi)', r.walkin);
  h += row('= Bagian Loonars (kamu)', r.take, 'sum big gold');
  return h + '</table>';
}

function tabKeuangan(p) {
  const L = p.ledger;
  let h = `<div class="sec-t">Bulan berjalan (${monthLabel(L.month)})</div><div class="kpis">${kpi('Pendapatan kotor', fmtS(L.gross + L.extra))}${kpi('Komisi OTA', fmtS(L.comm))}${kpi('COGS', fmtS(L.cogs))}${kpi('Biaya insiden', fmtS(L.misc))}${kpi('Walk-in', fmtS(L.walkin))}</div>`;
  if (!p.reports.length) return h + '<div class="empty">Laporan pertama keluar pada tanggal 1 bulan depan.</div>';
  const r = p.reports[p.reports.length - 1];
  h += `<div class="sec-t">Laporan ${monthLabel(r.month)} — format bagi hasil Loonars</div>` + reportTable(r, p);
  h += '<div class="sec-t">Riwayat</div><table class="tbl"><tr><th>Bulan</th><th>Okupansi</th><th>ADR</th><th>Revenue</th><th>Net</th><th>Ke investor</th><th>Bagian kamu</th><th>Rating</th></tr>';
  for (const x of p.reports.slice().reverse()) h += `<tr><td>${monthLabel(x.month)}</td><td>${x.visitors ? x.visitors.toLocaleString('id-ID') + ' pengunjung' : pct(x.occ)}</td><td>${fmtS(x.adr)}</td><td>${fmtS(x.revenue)}</td><td class="${x.net < 0 ? 'neg' : ''}">${fmtS(x.net)}</td><td>${fmtS(x.payout)}</td><td class="${x.take < 0 ? 'neg' : ''}"><b>${fmtS(x.take)}</b></td><td>${x.rating.toFixed(2)}</td></tr>`;
  return h + '</table>';
}

function tabInvestor(p) {
  const sold = p.investors.reduce((a, i) => a + i.units, 0);
  const U = p.unitSale;
  const y = unitYield(p);
  let h = `<div class="alert ok">🤝 <b>Model investor unit Loonars:</b> investor membeli unit kamar. Laba bersih (net) villa dibagi <b>70% ke pool pemilik unit</b> (rata per unit) dan <b>30% ke Loonars</b> sebagai pengelola. Investor juga mendapat <b>12 malam menginap/tahun</b> di luar high season, dan bisa diberi <b>jaminan pendapatan minimal</b> per bulan yang ditambal Loonars bila bagiannya kurang.</div>`;
  h += `<div class="kpis">${kpi('Unit terjual', sold + '/' + p.rooms.length)}${kpi('Dana dari investor', fmtS(p.investors.reduce((a, i) => a + i.price * i.units, 0)))}${kpi('Estimasi bagi hasil/unit', fmtS(y.est) + '/bln', 'yield ' + pct(y.yEst, 1) + '/tahun')}${kpi('Yield yang dilihat investor', pct(y.y, 1), U.guarantee ? 'termasuk jaminan' : 'tanpa jaminan')}</div>`;
  h += `<div class="sec-t">Penawaran unit</div><div class="grid3">
    <div><label class="lbl">Harga per unit (juta)</label><input type="number" class="inp" value="${U.price / 1e6}" step="5" data-chg="usPrice"><div class="note">Biaya bangun Standard ${fmtS(ROOM_TYPES.standard.build)} — selisihnya margin pengembang untukmu.</div></div>
    <div><label class="lbl">Jaminan pendapatan minimal</label><select data-chg="usG">${[0, 3e6, 5e6].map(v => `<option value="${v}" ${U.guarantee === v ? 'selected' : ''}>${v ? fmtS(v) + '/unit/bulan' : 'Tanpa jaminan'}</option>`).join('')}</select>
      <select data-chg="usM" style="margin-top:6px">${[12, 24, 36].map(v => `<option value="${v}" ${U.months === v ? 'selected' : ''}>selama ${v} bulan</option>`).join('')}</select></div>
    <div><label class="lbl"><input type="checkbox" ${U.active ? 'checked' : ''} data-chg="usActive" ${sold >= p.rooms.length ? 'disabled' : ''}> Buka penjualan unit</label><div class="note">Pembeli datang bertahap tergantung yield, jaminan, brand & marketing. Fee agen 2,5%. Pre-sale (sebelum beroperasi) lebih lambat laku.</div></div></div>`;
  h += '<div class="sec-t">Pemilik unit</div>';
  if (!p.investors.length) h += '<div class="empty">Semua unit masih milik Loonars (100% laba untukmu).</div>';
  else h += '<table class="tbl"><tr><th>Investor</th><th>Unit</th><th>Harga</th><th>Jaminan</th><th>Sisa jaminan</th><th>Total diterima</th></tr>' + p.investors.map(i => `<tr><td>${esc(i.name)}<small>sejak ${fmtDate(i.day, false)}</small></td><td>${i.units}</td><td>${fmtS(i.price)}</td><td>${i.guarantee ? fmtS(i.guarantee) : '-'}</td><td>${i.gLeft ? i.gLeft + ' bln' : '-'}</td><td>${fmtS(i.total)}</td></tr>`).join('') + '</table>';
  return h;
}

function tabKontrak(p) {
  const o = p.owner;
  return `<div class="alert ok">🤝 <b>Model operator (asset-light):</b> Loonars mengelola properti milik orang lain. Net dibagi 70% pemilik / 30% Loonars, dengan jaminan minimal untuk pemilik yang ditambal Loonars bila kurang. Kualitas buruk → pemilik bisa memutus kontrak.</div>
    <div class="kpis">${kpi('Pemilik', esc(o.name))}${kpi('Jaminan/bulan', fmtS(o.guarantee))}${kpi('Kontrak sampai', fmtDate(o.until, false))}${kpi('Kepuasan pemilik', Math.round(o.sat) + '/100', o.sat < 40 ? 'berisiko putus!' : '', o.sat < 40 ? 'warn' : '')}</div>
    <div class="note">Kepuasan pemilik naik bila rating ≥ 4,4 dan bagi hasil melebihi jaminan; turun bila rating < 3,8.</div>`;
}

function tabWahana(p) {
  const W = p.wahana, A = PROP_TYPES[p.type].attraction, d = districtOf(p.city, p.district), F = locationFit(p.type, d), [fl, fc] = fitLabel(F);
  let h = `<div class="kpis">${kpi(A.priceWord, fmtS(W.ticket))}${kpi('Pengunjung hari ini', W.visitors || 0)}${kpi('Potensi pengunjung', W.potential || 0)}${kpi(A.crew, staffCount(p, 'operator'), 'melayani ' + staffCount(p, 'operator') * A.perOp + '/hari')}</div>
    <div class="note">Kecocokan lokasi: <span class="fit ${fc}">${fl}</span> — ${esc(fitReason(p.type, d, F))}</div>
    <label class="lbl">${A.priceWord}</label><input type="number" class="inp" step="5000" value="${W.ticket}" data-chg="ticket"><div class="note">Acuan pasar ±${fmtS(A.ref * (S.priceIndex || 1))}.${A.fnb ? ` Pengunjung juga belanja F&B ±${fmtS(A.fnb)}.` : ''} Biaya bahan/operasional ±${fmtS(A.cogs)} per pengunjung.</div>`;
  if (!A.rides) return h;
  h += `<div class="sec-t">Wahana</div><div class="cards3">`;
  for (const k in WAHANA_RIDES) {
    const R = WAHANA_RIDES[k], has = W.rides.includes(k);
    h += `<div class="card ${has ? 'has' : ''}"><div class="ct">${R.icon} ${R.name}</div><div class="note">Kapasitas ${R.cap}/hari · daya tarik +${Math.round(R.attract * 100)}</div>${has ? '<div class="note">✅ Beroperasi</div>' : `<button class="btn sm" data-act="ride" data-k="${k}">Bangun ${fmtS(R.cost)}</button>`}</div>`;
  }
  return h + '</div>';
}

// ---------------- perusahaan ----------------
function renderCompany(tab) {
  const m = companyMetrics();
  if (tab === 'laporan') {
    if (!S.reports.length) return '<div class="empty">Belum ada laporan bulanan.</div>';
    const maxV = Math.max(1, ...S.reports.map(r => Math.abs(r.profit)));
    let h = '<div class="chart">' + S.reports.slice(-24).map(r => `<div class="cb" title="${monthLabel(r.month)}: ${fmtS(r.profit)}"><div class="${r.profit < 0 ? 'neg' : ''}" style="height:${Math.abs(r.profit) / maxV * 100}%"></div><span>${r.month.slice(5)}</span></div>`).join('') + '</div><div class="note">Laba bersih perusahaan per bulan.</div>';
    h += '<table class="tbl"><tr><th>Bulan</th><th>Pendapatan kotor</th><th>Bagian Loonars</th><th>Kantor pusat</th><th>Sewa lahan</th><th>Bunga</th><th>Laba</th><th>Kas akhir</th><th></th></tr>';
    for (const r of S.reports.slice().reverse()) h += `<tr><td>${monthLabel(r.month)}</td><td>${fmtS(r.gross)}</td><td>${fmtS(r.take)}</td><td>${fmtS(r.hq)}</td><td>${fmtS(r.lease || 0)}</td><td>${fmtS(r.interest)}</td><td class="${r.profit < 0 ? 'neg' : ''}"><b>${fmtS(r.profit)}</b></td><td>${fmtS(r.cash)}</td><td><button class="btn sm ghost" data-act="showReport" data-m="${r.month}">Detail</button></td></tr>`;
    return h + '</table>';
  }
  if (tab === 'portofolio') {
    let h = '<table class="tbl"><tr><th>Properti</th><th>Kota</th><th>Model</th><th>Kamar</th><th>Okupansi bln lalu</th><th>Rating</th><th>Bagian kamu bln lalu</th><th></th></tr>';
    for (const p of S.props) {
      const r = p.reports[p.reports.length - 1];
      h += `<tr><td><b>${esc(p.name)}</b><small>${PROP_TYPES[p.type].name}</small></td><td>${CITIES[p.city].short}</td><td>${p.mode === 'operator' ? 'Operator' : p.investors.length ? 'Investor unit 70/30' : 'Milik sendiri'}</td><td>${p.rooms.length}</td><td>${r ? (r.visitors ? r.visitors.toLocaleString('id-ID') + ' pengunjung' : pct(r.occ)) : '-'}</td><td>${propRating(p).toFixed(2)}</td><td>${r ? fmtS(r.take) : '-'}</td><td><button class="btn sm" data-act="openProp" data-p="${p.id}">Kelola</button></td></tr>`;
    }
    return h + '</table>';
  }
  let h = `<div class="kpis">${kpi('Kas', fmtS(S.cash), '', S.cash < 0 ? 'warn' : '')}${kpi('Valuasi perusahaan', fmtS(m.valuation))}${kpi('Kepemilikanmu', pct(S.ownership, 1), 'nilai ' + fmtS(m.valuation * S.ownership))}${kpi('Brand Loonars', Math.round(S.brand) + '/100')}${kpi('Laba rata-rata 3 bln', fmtS(m.avgProfit))}${kpi('Okupansi grup', pct(m.occ))}</div>`;
  h += `<div class="sec-t">Cara valuasi dihitung</div><table class="tbl fin"><tr><td>Laba tahunan × 8 × premi brand (1 + brand/200)</td><td>${fmt(m.earnings)}</td></tr><tr><td>Aset (bangunan milikmu, 75% nilai buku)</td><td>${fmt(m.assets)}</td></tr><tr><td>Kas</td><td>${fmt(S.cash)}</td></tr><tr><td>Utang bank</td><td>${fmt(-m.debt)}</td></tr><tr class="sum big"><td>Valuasi</td><td>${fmt(m.valuation)}</td></tr></table>`;
  h += '<div class="sec-t">Pemegang saham</div><table class="tbl"><tr><th>Nama</th><th>Saham</th><th>Investasi</th></tr>' + `<tr><td><b>${esc(S.player.name)} (founder)</b></td><td>${pct(S.ownership, 1)}</td><td>${fmtS(S.startCash)}</td></tr>` + S.equity.map(e => `<tr><td>${esc(e.name)}</td><td>${pct(e.pct, 1)}</td><td>${fmtS(e.amount)}</td></tr>`).join('') + '</table>';
  h += '<div class="sec-t">Pinjaman</div>' + (S.loans.length ? '<table class="tbl"><tr><th>Bank</th><th>Pokok</th><th>Sisa</th><th>Cicilan/bulan</th><th>Sisa tenor</th></tr>' + S.loans.map(l => `<tr><td>${esc(l.name)}</td><td>${fmtS(l.principal)}</td><td>${fmtS(l.balance)}</td><td>${fmtS(l.monthly)}</td><td>${l.left} bln</td></tr>`).join('') + '</table>' : '<div class="empty">Tidak ada pinjaman.</div>');
  const nOp = S.props.filter(isOperating).length;
  h += `<div class="note">Kantor pusat (finance, HR, sales) mulai dibutuhkan saat punya ≥3 properti: Rp 10 jt + Rp 5 jt per properti tambahan per bulan. Saat ini: ${nOp >= 3 ? fmtS(10e6 + (nOp - 3) * 5e6) : 'belum ada'}.</div>`;
  return h;
}

function renderFunding(tab) {
  const m = companyMetrics();
  if (tab === 'bank') {
    let h = '<div class="note">Pinjaman bank tidak mengurangi kepemilikan, tapi cicilan wajib dibayar tiap bulan apa pun kondisinya.</div>';
    for (const B of BANKS) {
      const max = loanMax(B, m);
      const pend = S.proposals.find(x => x.kind === 'loan' && x.bank === B.id && x.status === 'pending');
      h += `<div class="card wide"><div class="ct">🏦 ${B.name}</div><div class="note">${B.desc}</div><div class="row"><span>Plafon saat ini</span><b>${fmtS(max)}</b></div><div class="row"><span>Syarat</span><b>${B.req.months ? 'usaha ≥' + B.req.months + ' bln' : 'tanpa syarat'}${B.req.props ? ', ≥' + B.req.props + ' properti' : ''}</b></div>
        ${pend ? `<div class="note">⏳ Diproses, jawaban ${pend.due - S.day} hari lagi</div>` : `<div class="btnrow"><input id="loan-${B.id}" type="number" class="inp" placeholder="Nominal (juta)" value="${Math.round(Math.min(max || 100e6, B.max || max) / 1e6)}"><button class="btn" data-act="loan" data-bank="${B.id}">Ajukan</button></div>`}</div>`;
    }
    return h;
  }
  if (tab === 'proposal') {
    if (!S.proposals.length) return '<div class="empty">Belum ada pengajuan.</div>';
    const lab = { pending: '⏳ Diproses', offer: '📨 Term sheet', rejected: '❌ Ditolak', accepted: '✅ Diterima', declined: '🚫 Kamu tolak', expired: '⌛ Kedaluwarsa' };
    return S.proposals.slice().reverse().map(pr => `<div class="card wide"><div class="ct">${esc(pr.title)} <span class="tag">${lab[pr.status]}</span></div><div class="note">Diajukan ${fmtDate(pr.made, false)}${pr.amount ? ' · ' + fmtS(pr.amount) : ''}${pr.pct ? ' untuk ' + pct(pr.pct, 1) : ''}${pr.guarantee ? ' · jaminan ' + fmtS(pr.guarantee) + '/bln' : ''}</div>
      ${pr.reasons ? `<div class="note">Alasan: ${pr.reasons.map(esc).join('; ')}</div>` : ''}${pr.note ? `<div class="note"><b>${esc(pr.note)}</b></div>` : ''}
      ${pr.status === 'offer' ? `<div class="btnrow"><button class="btn" data-act="acceptOffer" data-id="${pr.id}">Tanda tangani (${pct(pr.offerPct, 1)})</button><button class="btn ghost" data-act="declineOffer" data-id="${pr.id}">Tolak</button><span class="note">berlaku sampai ${fmtDate(pr.offerExp, false)}</span></div>` : ''}</div>`).join('');
  }
  let h = `<div class="note">Menjual saham perusahaan ke investor: uang masuk tanpa cicilan, tapi kepemilikanmu terdilusi. Investor menilai <b>track record, okupansi, rating, jumlah properti, laba</b>, dan apakah valuasi yang kamu minta masuk akal. Valuasi Loonars saat ini ±<b>${fmtS(m.valuation)}</b>.</div>
    <div class="kpis">${kpi('Track record', m.months + ' bln')}${kpi('Okupansi', pct(m.occ))}${kpi('Rating', m.rating ? m.rating.toFixed(2) : '-')}${kpi('Properti', m.props)}${kpi('Kota', m.cities)}${kpi('Laba/bln', fmtS(m.avgProfit))}</div>`;
  for (const I of INVESTORS) {
    const R = I.req;
    const ok = (c, t) => `<span class="${c ? 'okx' : 'nox'}">${c ? '✓' : '✗'} ${t}</span>`;
    const sugg = Math.min(I.max, Math.max(I.min, m.valuation * 0.2));
    h += `<div class="card wide"><div class="ct">${esc(I.name)} <small>${I.kind} · ${I.city}</small></div><div class="note">${esc(I.style)} Ticket size ${fmtS(I.min)}–${fmtS(I.max)}.</div>
      <div class="reqs">${ok(m.months >= R.months, '≥' + R.months + ' bln')} ${ok(!R.occ || m.occ >= R.occ, 'okupansi ≥' + pct(R.occ))} ${ok(!R.rating || m.rating >= R.rating, 'rating ≥' + R.rating)} ${ok(!R.props || m.props >= R.props, '≥' + R.props + ' properti')} ${R.cities ? ok(m.cities >= R.cities, '≥' + R.cities + ' kota') : ''} ${R.profit ? ok(m.avgProfit >= R.profit, 'laba ≥' + fmtS(R.profit) + '/bln') : ''}</div>
      <div class="btnrow"><label>Nominal (juta) <input id="amt-${I.id}" type="number" class="inp" value="${Math.round(sugg / 1e6)}"></label><label>Saham ditawarkan (%) <input id="pct-${I.id}" type="number" class="inp" value="15" step="0.5"></label><button class="btn" data-act="pitch" data-inv="${I.id}">Kirim pitch deck</button></div></div>`;
  }
  return h;
}

function renderAcq() {
  const list = S.acq.filter(a => S.unlocked[a.city]);
  let h = '<div class="note">Properti pihak ketiga (ikon <b style="color:#2980B9">$</b> di peta). <b>Beli</b> = aset jadi milikmu. <b>Operator</b> = Loonars mengelola properti orang lain dengan bagi hasil 70/30 dan jaminan minimal untuk pemilik — pertumbuhan cepat tanpa modal besar, tapi kamu menanggung risiko jaminan.</div>';
  if (!list.length) return h + '<div class="empty">Belum ada peluang. Pasar diperbarui tiap 3 bulan.</div>';
  return h + '<div class="cards2">' + list.map(T => `<div>${acqCard(T)}<button class="btn sm ghost" data-act="city" data-c="${T.city}">Lihat di peta ${CITIES[T.city].short}</button></div>`).join('') + '</div>';
}

function renderCities() {
  const n = S.props.filter(isOperating).length;
  return '<div class="cards2">' + CITY_ORDER.map(cid => {
    const C = CITIES[cid];
    const un = S.unlocked[cid];
    const sps = spotsOfCity(cid);
    const trip = sps.length ? `<div class="note" style="margin-top:6px"><b>🧭 Survei lapangan${un ? '' : ' (sebelum ekspansi)'}:</b> jalan-jalan & tanya wisatawan</div><div class="spots">${sps.map(k => `<button class="btn sm ghost" data-act="walk" data-m="spot:${k}">${SPOTS[k].icon}${SPOTS[k].name}</button>`).join('')}</div>` : '';
    return `<div class="card ${un ? 'has' : ''}"><div class="ct">${C.name}</div><div class="note">${esc(C.desc)}</div>${trip}<div class="note">Distrik: ${C.districts.map(d => d.name + ' (' + fmtS(refADR(d)) + ')').join(', ')}</div>
      ${un ? `<button class="btn sm" data-act="city" data-c="${cid}">Lihat peta</button>` : `<div class="row"><span>Biaya studi pasar, izin & tim lokal</span><b>${fmtS(C.unlockCost)}</b></div><div class="row"><span>Syarat</span><b>${C.needProps} properti beroperasi (kamu ${n})</b></div><button class="btn sm" data-act="unlock" data-c="${cid}" ${n < C.needProps ? 'disabled' : ''}>Ekspansi ke ${C.short}</button>`}</div>`;
  }).join('') + '</div>';
}

function renderLearn(tab) {
  if (tab === 'glos') return '<div class="glos">' + GLOSSARY.map(([t, d]) => `<div><b>${t}</b><p>${d}</p></div>`).join('') + '</div>';
  if (tab === 'ms') return '<div class="mslist">' + MILESTONES.map(m => `<div class="msi ${S.milestones[m.id] != null ? 'done' : ''}"><div>${S.milestones[m.id] != null ? '🏆' : '⬜'}</div><div><b>${m.t}</b><small>${m.d}${S.milestones[m.id] != null ? ' · tercapai ' + fmtDate(S.milestones[m.id], false) : ''}</small></div><div class="tag">${m.reward}</div></div>`).join('') + '</div>';
  if (tab === 'rumus') return `<div class="note">Rumus ini sama dengan perhitungan bagi hasil di sistem Loonars Private Living (villa-api <code>computeReport</code>).</div>
    <table class="tbl fin"><tr><td>Pendapatan kotor kamar</td><td>Σ tarif × malam</td></tr><tr><td>− Komisi OTA</td><td>Traveloka/tiket.com/Booking.com 15%, Agoda 17%, Airbnb 3%, direct 0%</td></tr><tr class="sum"><td>= Revenue</td><td></td></tr>
    <tr><td>− COGS</td><td>Rp 65.000 × malam terisi (listrik 25 rb, laundry 35 rb, amenities 5 rb)</td></tr><tr><td>− Biaya tetap</td><td>Internet Rp 650 rb, listrik area umum Rp 3 jt, channel manager Rp 1,5 jt</td></tr><tr class="sum"><td>= Gross profit</td><td></td></tr>
    <tr><td>− Opex (gaji)</td><td>Villa 10 kamar: 2 cleaning + 3 resepsionis + 2 security</td></tr><tr class="sum big"><td>= Net</td><td></td></tr>
    <tr><td>Pool investor</td><td>70% × Net, dibagi rata per unit</td></tr><tr><td>Fee Loonars</td><td>30% × Net</td></tr><tr><td>Jaminan</td><td>Bila bagian per unit < Rp 5 jt, Loonars menambal selisihnya</td></tr><tr><td>Walk-in cafe/spa</td><td>Tidak masuk bagi hasil</td></tr></table>`;
  const t = mentorTip();
  const tips = [
    ['Mulai kecil, buktikan dulu', 'Bangun 3–4 kamar, capai okupansi & rating bagus, lalu jual unit ke investor untuk menambah kamar sampai 10.'],
    ['OTA dulu, direct kemudian', 'Villa baru butuh OTA untuk terlihat. Setelah rating & tamu repeat terbentuk, dorong booking langsung via WhatsApp agar hemat komisi 15–17%.'],
    ['Housekeeping = rating', 'Kebersihan adalah komponen ulasan terbesar. Rasio aman: 1 housekeeping per 7 kamar.'],
    ['Resepsionis 3 shift', 'Tamu datang di jam berapa saja. Tanpa resepsionis malam, tamu menunggu dan komplain.'],
    ['Harga mengikuti permintaan', 'Penuh & banyak permintaan ditolak? Naikkan harga. Sepi? Turunkan atau ikut kampanye OTA.'],
    ['Jaminan investor adalah utang tersembunyi', 'Jaminan Rp 5 jt/unit membuat unit cepat laku, tapi bila okupansi rendah Loonars harus menambal setiap bulan.'],
    ['Asset-light untuk tumbuh cepat', 'Model operator memungkinkan menambah kamar tanpa modal bangun — kuncinya reputasi brand.'],
    ['Diversifikasi lokasi', 'Merapi, musim hujan, kompetitor baru: satu lokasi saja berisiko. Sebar ke distrik & kota lain.'],
  ];
  return `<div class="alert ok"><b>${t.title}</b><br>${t.text}</div>` + tips.map(([a, b]) => `<div class="card wide"><div class="ct">💡 ${a}</div><div class="note">${b}</div></div>`).join('');
}

function renderMenu() {
  if (MP.on) return `<div class="cards2"><div class="card"><div class="ct">🌐 Dunia “${esc(MP.world.name)}”</div><div class="note">Kode ${esc(MP.world.code)} · ${esc(MP.speedLabel())}. Progres tersimpan otomatis di cloud & perangkat ini.</div><div class="btnrow"><button class="btn" data-act="openWorld">Peringkat & kabar</button><button class="btn ghost" data-act="openWorld" data-tab="info">Undang teman</button><button class="btn ghost" data-act="save">Simpan sekarang</button></div></div>
    <div class="card"><div class="ct">⏱️ Waktu dunia</div><div class="note">Di mode bersama waktu tidak bisa dijeda atau dipercepat: semua owner hidup di kalender yang sama. Saat kamu offline, bisnismu tetap berjalan otomatis dan dikejar ketika kamu kembali.</div></div>
    <div class="card"><div class="ct">🚪 Keluar</div><div class="note">Kembali ke layar awal. Lanjutkan kapan saja dari tombol “Lanjut di dunia”.</div><button class="btn ghost" data-act="mpLeave">Keluar dunia</button></div></div>`;
  return `<div class="cards2"><div class="card"><div class="ct">💾 Simpan & muat</div><div class="note">Otomatis tersimpan di browser setiap awal bulan.</div><div class="btnrow"><button class="btn" data-act="save">Simpan sekarang</button><button class="btn ghost" data-act="export">Ekspor file</button><button class="btn ghost" data-act="import">Impor file</button></div></div>
    <div class="card"><div class="ct">⚙️ Pengaturan</div><label class="lbl"><input type="checkbox" data-chg="set" data-k="pauseOnDecision" ${S.settings.pauseOnDecision ? 'checked' : ''}> Jeda otomatis saat ada komplain/keputusan</label><label class="lbl"><input type="checkbox" data-chg="set" data-k="pauseOnReport" ${S.settings.pauseOnReport ? 'checked' : ''}> Tampilkan laporan bulanan</label><label class="lbl">🌇 Suasana waktu <select data-chg="set" data-k="mood">${[['auto','Otomatis (berganti)'],['pagi','Pagi'],['siang','Siang'],['sore','Sore keemasan'],['malam','Malam']].map(([k, n]) => `<option value="${k}" ${(S.settings.mood || 'auto') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
    <div class="card"><div class="ct">⌨️ Kontrol</div><div class="note">Spasi: jeda/lanjut · 1/2/3: kecepatan · Scroll: zoom peta · Seret: geser peta · Esc: tutup jendela</div></div>
    <div class="card"><div class="ct">🔄 Permainan baru</div><button class="btn ghost" data-act="newgame">Mulai ulang</button></div></div>`;
}

function renderMonthReport(co) {
  let h = `<div class="kpis">${kpi('Pendapatan kotor grup', fmtS(co.gross))}${kpi('Bagian Loonars', fmtS(co.take))}${kpi('Kantor pusat', fmtS(co.hq))}${kpi('Sewa lahan (amortisasi)', fmtS(co.lease || 0), 'dibayar tahunan di muka')}${kpi('Cicilan bank', fmtS(co.loanPay))}${kpi('Laba bersih perusahaan', fmtS(co.profit), '', co.profit < 0 ? 'warn' : '')}${kpi('Kas akhir bulan', fmtS(co.cash), '', co.cash < 0 ? 'warn' : '')}</div>`;
  h += '<div class="sec-t">📝 Catatan mentor</div><ul class="lessons">' + co.lessons.map(l => `<li>${esc(l)}</li>`).join('') + '</ul>';
  for (const x of co.props) {
    const p = P(x.id);
    h += `<details ${co.props.length <= 2 ? 'open' : ''}><summary><b>${esc(x.name)}</b> — net ${fmtS(x.rep.net)} · bagian kamu ${fmtS(x.rep.take)}</summary>${reportTable(x.rep, p)}</details>`;
  }
  return h + '<div class="btnrow" style="margin-top:12px"><button class="btn" data-act="close">Lanjutkan</button></div>';
}

function renderIntro() {
  const g = S.player.gender === 'F';
  return `<div class="intro"><div class="big">${g ? '👩‍💼' : '👨‍💼'}</div><div>
    <p>Halo <b>${esc(S.player.name)}</b>! Kamu adalah pendiri <b>Loonars</b>. Dengan modal <b>${fmtS(S.cash)}</b> kamu memulai dari <b>Yogyakarta</b>: menyewa lahan dan membangun villa butik maksimal 10 kamar.</p>
    <p>Kelola operasional seperti di Loonars sungguhan: <b>resepsionis</b> (check-in/out), <b>housekeeping</b> (VD → VC), harga & <b>OTA</b> (Traveloka, tiket.com, Agoda, Booking.com, Airbnb), staf & gaji, sampai <b>bagi hasil 70/30</b> dengan investor unit.</p>
    <p>Tamu akan memuji, komplain, menulis ulasan, dan yang puas bisa <b>booking lagi</b>. Kembangkan Loonars: villa kedua, kelola properti orang lain sebagai <b>operator</b>, ajukan <b>investasi</b> ke investor & bank, ekspansi ke Bali dan kota lain, bangun <b>resort</b> dan <b>wahana bermain</b>, sampai IPO!</p>
    ${MP.on ? `<p class="note">🌐 <b>Mode bersama</b> di dunia “${esc(MP.world.name)}” (kode <b>${esc(MP.world.code)}</b>). Owner lain bersaing di kota yang sama: lahan yang sudah diambil orang lain bertanda bendera warna mereka, dan villa yang berdekatan berebut tamu — harga & rating menentukan siapa yang dapat lebih banyak. Waktu berjalan sendiri (${esc(MP.speedLabel())}).</p>` : ''}
    <p class="note">Mulai: klik kavling bertanda <b>SEWA</b> di peta (misalnya di Mlati, lokasi asli Loonars Private Living). ${MP.on ? 'Ambil lahan terbaik sebelum keduluan!' : 'Permainan dimulai dalam keadaan dijeda — tekan ▶ atau Spasi untuk menjalankan waktu.'}</p>
    <button class="btn" data-act="close">Ayo mulai!</button></div></div>`;
}

// ---------------- mentor dinamis ----------------
function mentorTip() {
  if (!S.props.length) return { title: 'Langkah 1 — Pilih lahan', text: 'Ketuk kavling bertanda <b>SEWA</b> di peta Jogja untuk membangun usaha pertamamu. Bebas: villa (konsep asli <b>Loonars Private Living</b> dengan private pool), glamping, homestay, hostel, kafe, jeep tour, beach club, agrowisata, resort atau wahana. Tiap kartu menampilkan <b>kecocokan lokasi</b> & studi kelayakan — salah tempat bisa rugi. <b>Mlati</b> (Sleman) adalah lokasi asli Loonars Private Living: tenang, dekat Jl. Magelang. Kaliurang sejuk & ramai keluarga saat weekend; Prawirotaman banyak turis asing; Kulon Progo lahannya murah.' };
  const p = S.props.find(x => !isAttr(x)) || S.props[0];
  const otas = OTA_KEYS.filter(k => p.channels[k]).length;
  if (S.decisions.length) return { title: 'Ada tamu yang menunggu keputusanmu', text: 'Tangani komplain di pojok kanan atas. Respons cepat & tepat menjaga rating. Rekrut <b>Manager Properti</b> agar komplain ditangani otomatis.' };
  if (p.rooms.length === 0) return { title: 'Langkah 2 — Bangun kamar', text: `Buka <b>${esc(p.name)}</b> → tab <b>Kamar & Fasilitas</b>. Bangun 3–4 kamar Standard dulu agar kas tetap aman. Kamar baru bisa dijual setelah bangunan inti selesai.` };
  if (!otas) return { title: 'Langkah 3 — Tayang di OTA', text: 'Tab <b>Harga & OTA</b>: aktifkan Traveloka dan Agoda dulu. Tanpa OTA, villa baru hampir tidak terlihat calon tamu.' };
  if (otas >= 2 && !p.channelManager) return { title: 'Pasang channel manager', text: 'Kamu menjual di 2+ OTA. Tanpa channel manager (Loonars memakai Cloudbeds) stok kamar tidak sinkron → risiko <b>overbooking</b> & tamu direlokasi.' };
  if (p.coreDaysLeft > 10) return { title: 'Menunggu pembangunan', text: `Bangunan inti selesai ${p.coreDaysLeft} hari lagi. Jalankan waktu (▶). Rekrut staf ±1 minggu sebelum buka — gaji dibayar sejak direkrut. Sementara itu kamu bisa membuka <b>pre-sale unit</b> ke investor di tab Investor Unit.` };
  if (!staffCount(p, 'hk')) return { title: 'Rekrut housekeeping', text: 'Kamar yang ditinggal tamu menjadi <b>VD (kotor)</b>. Tanpa housekeeping kamu harus membersihkan sendiri (maks. 4/hari) di tab Housekeeping.' };
  if (!staffCount(p, 'resepsionis')) return { title: 'Kamu masih jadi resepsionis', text: 'Saat tamu datang, buka <b>Front Desk</b> dan klik <b>Check-in</b>. Rekrut 3 resepsionis (3 shift) agar check-in/out otomatis dan tamu tidak menunggu.' };
  if (p.coreDaysLeft > 0) return { title: 'Menunggu pembangunan', text: `Bangunan inti selesai ${p.coreDaysLeft} hari lagi. Jalankan waktu (▶). Sementara itu kamu bisa membuka <b>pre-sale unit</b> ke investor di tab Investor Unit.` };
  if (!isOperating(p)) return { title: 'Hampir buka!', text: 'Jalankan waktu sampai kamar pertama siap jual.' };
  if (staffCount(p, 'security') < 2) return { title: 'Lengkapi security', text: 'Villa Loonars memakai 2 security (siang & malam). Tanpa itu risiko kehilangan barang tamu & keributan meningkat.' };
  if (p.rooms.length < 10 && p.type === 'villa' && !p.investors.length) return { title: 'Tambah kamar dengan dana investor', text: 'Buka tab <b>Investor Unit</b> dan jual unit dengan skema 70/30 seperti Loonars. Uang investor membiayai pembangunan kamar sampai 10.' };
  if (S.props.length < 2) return { title: 'Ekspansi: properti kedua', text: 'Sewa lahan di distrik lain, atau klik bangunan berikon <b>$</b> untuk membeli / menjadi <b>operator</b> properti orang lain (asset-light).' };
  if (Object.keys(S.unlocked).length < 2) return { title: 'Saatnya keluar Jogja', text: 'Dengan 2+ properti kamu bisa ekspansi ke Bandung atau Malang (menu <b>Kota</b>). Bali butuh 3 properti.' };
  const next = MILESTONES.find(m => !S.milestones[m.id]);
  return { title: next ? '🎯 Target berikutnya: ' + next.t : 'Loonars Group', text: next ? next.d + ' Lihat menu <b>Belajar</b> untuk strategi.' : 'Kamu sudah IPO! Terus kembangkan Loonars.' };
}

// =====================================================================
// Multiplayer: kartu properti owner lain & jendela dunia
// =====================================================================
function rivalCard(rv) {
  const i = rv.info, pl = rv.player, act = pl.updated_at ? agoText(pl.updated_at) : '';
  let h = `<div class="box rival" style="border-color:${pl.color}"><div class="bt"><span class="mpdot" style="background:${pl.color}"></span>${esc(i.name || 'Properti')}</div>
    <div class="note">Milik <b>${esc(pl.name)}</b>${pl.bankrupt ? ' (bangkrut)' : ''}${act ? ' · aktif ' + act : ''}</div>`;
  if (i.nego) h += '<div class="note">🤝 Sedang dinegosiasikan oleh owner ini. Tunggu sampai lepas, atau cari peluang lain.</div>';
  else if (i.building) h += '<div class="note">🏗️ Sedang dibangun.</div>';
  else {
    if (i.type !== 'wahana') h += `<div class="row"><span>Kamar siap jual</span><b>${i.rooms}</b></div><div class="row"><span>Harga Standard</span><b>${fmtS(i.price)}/malam</b></div><div class="row"><span>Okupansi</span><b>${pct(i.occ || 0)}</b></div>`;
    h += `<div class="row"><span>Rating</span><b>⭐ ${(i.rating || 0).toFixed(2)}</b></div>`;
    if (i.concept === 'private') h += '<div class="note">🏊 Konsep Private Living (kolam pribadi tiap kamar)</div>';
    h += '<div class="note">⚔️ Pesaing di distrik ini berebut tamu denganmu. Harga lebih bersaing & rating lebih tinggi = porsi tamu lebih besar.</div>';
  }
  return h + `<button class="btn full ghost" data-act="openWorld">🏆 Lihat peringkat dunia</button></div>`;
}
function agoText(ts) {
  const s = Math.max(0, (Date.now() + MP.offset - Date.parse(ts)) / 1000);
  if (s < 90) return 'baru saja';
  if (s < 3600) return Math.round(s / 60) + ' mnt lalu';
  if (s < 86400) return Math.round(s / 3600) + ' jam lalu';
  return Math.round(s / 86400) + ' hari lalu';
}
function renderWorld(tab) {
  const W = MP.world;
  if (tab === 'kabar') {
    if (!MP.feed.length) return '<div class="empty">Belum ada kabar.</div>';
    return '<div class="feed">' + MP.feed.map(f => { const pl = MP.players.get(f.player_id); return `<div class="frow"><span class="mpdot" style="background:${pl ? pl.color : '#bbb'}"></span><div>${esc(f.text)}<small>${agoText(f.created_at)}</small></div></div>`; }).join('') + '</div>';
  }
  if (tab === 'info') {
    const link = location.origin + location.pathname + '?w=' + W.code;
    return `<div class="cards2"><div class="card"><div class="ct">📨 Undang owner lain</div><div class="note">Bagikan kode atau link ini. Setiap orang main di perangkatnya sendiri sebagai owner Loonars masing-masing, di kota yang sama.</div>
      <div class="bigcode">${esc(W.code)}</div><div class="btnrow"><button class="btn" data-act="copy" data-text="${esc(W.code)}">Salin kode</button><button class="btn ghost" data-act="copy" data-text="${esc(link)}">Salin link</button></div></div>
      <div class="card"><div class="ct">⏱️ Waktu dunia</div><div class="row"><span>Kecepatan</span><b>${esc(MP.speedLabel())}</b></div><div class="row"><span>Hari dunia</span><b>${MP.dayNow()} · ${fmtDate(MP.dayNow())}</b></div><div class="row"><span>Owner</span><b>${MP.players.size}/30</b></div><div class="note">Waktu berjalan terus untuk semua owner. Saat offline, bisnismu berjalan otomatis.</div></div>
      <div class="card"><div class="ct">📱 Pindah perangkat</div><div class="note">Buka game di HP/laptop lain, masuk dengan akun karyawan yang sama, lalu pilih “Lanjut di …”. Karaktermu ikut dengan akunmu.</div></div>
      <div class="card"><div class="ct">🚪 Keluar</div><button class="btn ghost" data-act="mpLeave">Keluar dunia</button></div></div>`;
  }
  const me = MP.stats();
  const rows = [...MP.players.values()].map(p => p.id === MP.me ? { ...p, ...me, name: S.player.name } : p).sort((a, b) => b.valuation - a.valuation);
  let h = '<div class="note">Peringkat berdasarkan valuasi perusahaan. Diperbarui tiap beberapa detik.</div><div class="tblwrap"><table class="tbl rank"><tr><th>#</th><th>Owner</th><th>Valuasi</th><th>Kas</th><th>Laba bln lalu</th><th>Properti</th><th>Kamar</th><th>Rating</th><th>Aktif</th></tr>';
  rows.forEach((p, i) => {
    const mine = p.id === MP.me;
    h += `<tr class="${mine ? 'me' : ''}"><td><b>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</b></td><td><span class="mpdot" style="background:${p.color}"></span>${p.gender === 'F' ? '👩‍💼' : '👨‍💼'} <b>${esc(p.name)}</b>${mine ? ' (kamu)' : ''}${p.bankrupt ? ' 💥' : ''}</td><td><b>${fmtS(p.valuation)}</b></td><td>${fmtS(p.cash)}</td><td class="${p.profit < 0 ? 'neg' : ''}">${fmtS(p.profit)}</td><td>${p.props}</td><td>${p.rooms}</td><td>${p.rating ? '⭐ ' + (+p.rating).toFixed(2) : '-'}</td><td>${mine ? 'kamu' : agoText(p.updated_at)}</td></tr>`;
  });
  h += '</table></div>';
  // pesaing di distrik yang sama
  const mine = S.props.filter(p => !isAttr(p) && isOperating(p));
  const comp = mine.map(p => ({ p, n: MP.rivalsIn(p.city, p.district).length, f: MP.compFactor(p) })).filter(x => x.n);
  if (comp.length) h += '<div class="sec-t">⚔️ Persaingan di distrikmu</div>' + comp.map(x => `<div class="row"><span>${esc(x.p.name)} — ${x.n} pesaing</span><b>porsi permintaan ${pct(x.f)}</b></div>`).join('') + '<div class="note">Turunkan harga atau naikkan rating untuk merebut lebih banyak tamu dari pesaing.</div>';
  return h;
}
