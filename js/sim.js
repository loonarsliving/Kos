// =====================================================================
// Simulasi harian: permintaan, booking, front desk, housekeeping,
// tamu (komplain/pujian/ulasan/repeat), keuangan bulanan model Loonars.
// =====================================================================

const WAHANA_RIDES = {
  bianglala: { name: 'Bianglala',      cost: 0,      cap: 900,  attract: 0.35, icon: '🎡' },
  bumper:    { name: 'Bom-bom Car',    cost: 250e6,  cap: 400,  attract: 0.10, icon: '🚗' },
  hantu:     { name: 'Rumah Hantu',    cost: 300e6,  cap: 450,  attract: 0.12, icon: '👻' },
  kereta:    { name: 'Kereta Mini',    cost: 400e6,  cap: 600,  attract: 0.12, icon: '🚂' },
  coaster:   { name: 'Roller Coaster', cost: 1.5e9,  cap: 1000, attract: 0.30, icon: '🎢' },
  waterpark: { name: 'Water Park',     cost: 2e9,    cap: 1600, attract: 0.35, icon: '🌊' },
};

const LEAD = (() => { const a = [0]; let s = 0; for (let k = 1; k <= 30; k++) { const v = Math.exp(-(k - 1) / 7); a.push(v); s += v; } return a.map(v => v / s); })();

function P(id) { return S.props.find(p => p.id === id); }
function addLog(text, type = 'info', propId = null) {
  S.log.unshift({ d: S.day, text, type, propId });
  if (S.log.length > 250) S.log.length = 250;
  if (window.UI) UI.onLog();
}
function addCash(n) { S.cash += n; }

function newLedger(month) {
  return { month, avail: 0, sold: 0, gross: 0, comm: 0, extra: 0, cogs: 0, misc: 0, walkin: 0, lost: 0, guests: 0, visitors: 0,
    byCh: {}, nightsCh: {}, cancel: 0, relocate: 0, invNights: 0, reqs: 0 };
}

// ---------------------------------------------------------------------
// Properti
// ---------------------------------------------------------------------
function createProperty(o) {
  const d = districtOf(o.city, o.district);
  const T = PROP_TYPES[o.type];
  const p = {
    id: 'P' + (S.seq++), name: o.name, type: o.type, city: o.city, district: o.district, plotId: o.plotId, mode: o.mode || 'own',
    concept: o.concept || null, created: S.day, openedDay: null, coreDaysLeft: T.coreDays, rooms: [], facilities: {}, staff: [], prices: {}, weekendPct: 20,
    channels: { traveloka: false, tiket: false, agoda: false, booking: false, airbnb: false }, preferred: {}, channelManager: false,
    marketing: 0, bookings: [], bseq: 1, ledger: newLedger(monthKey(S.day)), reports: [], reviews: [], ratingSum: 0, ratingCount: 0,
    chRating: {}, investors: [], unitSale: { active: false, price: 250e6, guarantee: 3e6, months: 12 }, owner: null,
    autoPrice: true, seasonPct: 25, manualClean: 0, manualDay: -1, licensed: false, roomSeq: {}, wahana: null, capex: o.capex || 0,
    hkLoad: 0, lostRecent: 0, genset: false,
  };
  for (const k in ROOM_TYPES) p.prices[k] = Math.round(refADR(d) * ROOM_TYPES[k].mult * T.adrMult / 5000) * 5000;
  if (o.type === 'resort') { p.facilities.pool = true; p.facilities.cafe = true; p.facilities.parkir = true; p.facilities.wifi = true; }
  if (isAttrType(o.type)) p.wahana = { ticket: T.attraction.ticket, rides: o.type === 'wahana' ? ['bianglala'] : [], visitors: 0 };
  if (o.type === 'glamping' || o.type === 'agro') p.facilities.parkir = true;
  if (!isAttrType(o.type)) { const uc = unitCost(p, 'standard'); p.unitSale.price = Math.round(uc * 1.4 / 5e6) * 5e6 || 10e6; p.unitSale.guarantee = Math.round(p.unitSale.price * 0.012 / 1e5) * 1e5; }
  S.props.push(p);
  return p;
}

function removeProperty(p) {
  S.props = S.props.filter(x => x !== p);
  S.decisions = S.decisions.filter(x => x.propId !== p.id);
  if (window.UI) UI.refreshAll();
}

function sellableRooms(p) { return p.rooms.filter(r => r.st !== 'BUILD'); }
function staffOf(p, role) { return p.staff.filter(s => s.role === role); }
function staffCount(p, role) { return p.staff.filter(s => s.role === role).length; }
function avgMorale(list) { return list.length ? list.reduce((a, s) => a + s.morale, 0) / list.length : 0; }
function moraleF(m) { return 0.7 + 0.3 * m / 100; }
function salaryOf(s) { return STAFF_ROLES[s.role].salary * SALARY_LEVELS[s.level].mult * S.wageIndex; }
function propRating(p) { return (p.ratingSum + 4.0 * 3) / (p.ratingCount + 3); }
function isOperating(p) { return p.openedDay != null; }

function staffStats(p) {
  const res = staffOf(p, 'resepsionis'), hk = staffOf(p, 'hk'), sec = staffOf(p, 'security');
  const mgr = staffCount(p, 'manager') > 0;
  const bonus = mgr ? 8 : 0;
  const resMor = avgMorale(res) + bonus, hkMor = avgMorale(hk) + bonus;
  const hkCapRaw = hk.length * 8;
  return {
    resep: res.length, resepCov: Math.min(res.length, 3) / 3, resepQ: moraleF(Math.min(100, resMor)),
    hk: hk.length, hkCapRaw, hkCap: hk.reduce((a, s) => a + 8 * moraleF(Math.min(100, s.morale + bonus)), 0), hkQ: 0.82 + 0.18 * Math.min(100, hkMor) / 100,
    sec: sec.length, secCov: Math.min(sec.length, 2) / 2,
    tek: staffCount(p, 'teknisi'), cook: staffCount(p, 'cook'), mgr, mkt: staffCount(p, 'marketing'), rev: staffCount(p, 'revenue'),
    op: staffCount(p, 'operator'),
  };
}

// ---------------------------------------------------------------------
// Faktor permintaan
// ---------------------------------------------------------------------
function seasonInfo(cityId, day) {
  const d = dateOf(day), m = d.getUTCMonth(), dd = d.getUTCDate(), y = d.getUTCFullYear();
  let s = 1, label = 'Normal';
  if ((m === 11 && dd >= 20) || (m === 0 && dd <= 3)) { s = 1.55; label = 'Libur Natal & Tahun Baru'; }
  else if ((m === 5 && dd >= 20) || (m === 6 && dd <= 15)) { s = 1.4; label = 'Libur sekolah'; }
  else if (m === 1 || m === 10) { s = 0.82; label = 'Low season'; }
  const leb = lebaranDay(y), diff = day - leb;
  if (diff >= -30 && diff < -3) { s *= 0.72; label = 'Ramadan (sepi)'; }
  else if (diff >= -3 && diff <= 7) { s = 1.7; label = 'Libur Lebaran'; }
  if (cityId === 'bali' || cityId === 'labuanbajo') {
    if (m === 6 || m === 7) { s = Math.max(s, 1.35); label = 'Peak season (liburan Eropa)'; }
    if (diff >= -30 && diff < -3) { s /= 0.72; s *= 0.95; label = 'Normal'; }
  }
  if (cityId === 'labuanbajo' && m >= 0 && m <= 2) { s *= 0.62; label = 'Musim hujan (sepi)'; }
  return { s, label };
}
function dowF(dist, day) {
  const wk = dist.weekend || 1.2;
  return isWeekendNight(day) ? wk : (7 - 2 * wk) / 5;
}
function eventMult(p, day) {
  let m = 1;
  for (const e of S.events) {
    if (day < e.from || day > e.to) continue;
    if ((e.scope === 'city' && e.key === p.city) || (e.scope === 'district' && e.key === p.city + ':' + p.district) || (e.scope === 'prop' && e.key === p.id)) m *= e.mult;
  }
  return m;
}
function priceMod(p, day) {
  let m = 1;
  for (const e of S.events) if (e.priceMod && e.scope === 'prop' && e.key === p.id && day >= e.from && day <= e.to) m *= e.priceMod;
  return m;
}
function facilityFair(p) { let f = 0; for (const k in p.facilities) if (p.facilities[k] && FACILITIES[k]) f += FACILITIES[k].fair; return f; }
function fitOf(p) { return locationFit(p.type, districtOf(p.city, p.district)); }
function fairPrice(p, type) {
  const d = districtOf(p.city, p.district);
  return clamp(0.8 + 0.2 * fitOf(p), 0.7, 1.15) * refADR(d) * ROOM_TYPES[type].mult * PROP_TYPES[p.type].adrMult * (p.concept === 'private' ? PRIVATE_POOL.fairMult : 1) * (1 + facilityFair(p)) * (0.85 + 0.15 * avgCond(p));
}
function priceFor(p, type, night) {
  const hs = seasonInfo(p.city, night).s >= 1.3 ? 1 + (p.seasonPct || 0) / 100 : 1;
  return Math.round(p.prices[type] * (isWeekendNight(night) ? 1 + p.weekendPct / 100 : 1) * hs * priceMod(p, night));
}
function avgCond(p) { const r = sellableRooms(p); return r.length ? r.reduce((a, x) => a + x.cond, 0) / r.length : 1; }

function channelEff(key, foreign) {
  const c = CHANNELS[key];
  return c.w * (c.dom * (1 - foreign) + c.frg * foreign);
}
function reachInfo(p) {
  const d = districtOf(p.city, p.district);
  const f = d.foreign;
  let all = 0, act = 0;
  for (const k in CHANNELS) {
    const e = channelEff(k, f);
    all += e;
    if (k === 'direct') act += e;
    else if (p.channels[k]) act += e * (p.preferred[k] ? 1 + PREFERRED_PROGRAM.boost : 1);
  }
  const mkt = staffCount(p, 'marketing') * 0.06 + (p.marketing / 10e6) * 0.05 + S.brand / 1500;
  return { factor: clamp((act + mkt) / all * 1.05, 0.05, 1.45), all, act, mkt };
}
function ratingF(p) {
  if (p.ratingCount < 3) return 0.9;
  return clamp(0.86 + (propRating(p) - 4.2) * 0.6, 0.3, 1.3);
}
function wahanaBoost(p) {
  const n = S.props.filter(x => x.type === 'wahana' && x.city === p.city && isOperating(x)).length;
  return 1 + Math.min(0.15, n * 0.07);
}
function baseDemandFactor(p) {
  return reachInfo(p).factor * ratingF(p) * (0.9 + S.brand / 500) * wahanaBoost(p) * (p.premium ? PREMIUM_BOOST : 1) * (0.75 + 0.25 * avgCond(p)) * (typeof MP !== 'undefined' && MP.on ? MP.compFactor(p) : 1);
}

// ---------------------------------------------------------------------
// Booking
// ---------------------------------------------------------------------
function bookedCount(p, type, night) {
  let c = 0;
  for (const b of p.bookings) if ((b.st === 'R' || b.st === 'I') && b.rtype === type && b.arr <= night && night < b.arr + b.n) c++;
  return c;
}
function typeCap(p, type) { return p.rooms.filter(r => r.type === type && r.st !== 'BUILD').length; }
function canBook(p, type, arr, n) {
  const cap = typeCap(p, type);
  if (!cap) return false;
  for (let t = arr; t < arr + n; t++) if (bookedCount(p, type, t) >= cap) return false;
  return true;
}
function makeGuest(dist, seg) {
  const foreign = chance(clamp(dist.foreign * (seg === 'backpacker' ? 1.5 : seg === 'keluarga' ? 0.6 : 1), 0, 0.95));
  if (foreign) {
    const country = pick(Object.keys(NAMES.fr));
    return { name: pick(NAMES.fr[country]), origin: country, foreign: true, seg };
  }
  return { name: personName(chance(0.5) ? 'F' : 'M'), origin: pick(NAMES.origins), foreign: false, seg };
}
function pickChannel(p, g) {
  if (g.repeat) return 'direct';
  const list = [];
  for (const k in CHANNELS) {
    if (k !== 'direct' && !p.channels[k]) continue;
    const c = CHANNELS[k];
    let w = c.w * (g.foreign ? c.frg : c.dom);
    if (k === 'direct') w += staffCount(p, 'marketing') * 0.05 + p.marketing / 10e6 * 0.04 + S.brand / 1500;
    if (p.preferred[k]) w *= 1 + PREFERRED_PROGRAM.boost;
    list.push([k, w]);
  }
  return wpick(list);
}
function commOf(p, ch) {
  if (ch === 'direct' || ch === 'walkin' || ch === 'investor') return 0;
  return CHANNELS[ch].comm + (p.preferred[ch] ? PREFERRED_PROGRAM.extraComm : 0);
}
function avgRate(p, type, arr, n) { let s = 0; for (let t = arr; t < arr + n; t++) s += priceFor(p, type, t); return Math.round(s / n); }

function addBooking(p, g, ch, type, arr, n, opts = {}) {
  const rate = opts.rate != null ? opts.rate : avgRate(p, type, arr, n);
  const b = {
    id: p.bseq++, g, ch, rtype: type, arr, n, rate, comm: commOf(p, ch), st: 'R', room: null,
    clean: 0, cleanN: 0, serv: 0, servN: 0, adj: 0, made: S.day, overbook: !!opts.overbook, inv: !!opts.inv,
    cxl: null, extra: 0,
  };
  if (!opts.inv && !opts.noCancel) {
    const pc = ch === 'direct' ? 0.03 : 0.09;
    if (chance(pc) && arr - S.day > 1) b.cxl = ri(S.day + 1, arr - 1);
  }
  p.bookings.push(b);
  return b;
}

const SEG_BY_TYPE = { hostel: { backpacker: 4, keluarga: 0.2, bisnis: 0.5 }, glamping: { pasangan: 1.8, keluarga: 1.4, bisnis: 0.2 }, homestay: { backpacker: 1.6, keluarga: 1.2 }, resort: { keluarga: 1.3, pasangan: 1.3, backpacker: 0.3 } };
function genDemand(p, d) {
  const dist = districtOf(p.city, p.district);
  const types = {};
  for (const r of sellableRooms(p)) types[r.type] = (types[r.type] || 0) + 1;
  if (!Object.keys(types).length) return;
  const base = baseDemandFactor(p);
  const fitF = Math.pow(fitOf(p), 1.5);
  const otaCount = OTA_KEYS.filter(k => p.channels[k]).length;
  for (let k = 1; k <= 30; k++) {
    const t = d + k;
    const sea = seasonInfo(p.city, t).s, dw = dowF(dist, t), ev = eventMult(p, t);
    for (const type in types) {
      const price = priceFor(p, type, t), fair = fairPrice(p, type);
      const pf = clamp(Math.exp(-1.7 * (price / fair - 1)), 0.06, 2.6);
      const occT = dist.baseOcc * 1.3 * sea * dw * ev * base * pf * fitF;
      const lam = types[type] * occT / 2.2 * LEAD[k];
      const n = poisson(lam);
      for (let i = 0; i < n; i++) {
        p.ledger.reqs++;
        const wkd = isWeekendNight(t);
        const segAdj = SEG_BY_TYPE[p.type] || {};
        const seg = wpick(Object.keys(SEGMENTS).map(s => [s, SEGMENTS[s].w * (segAdj[s] || 1) * (wkd ? SEGMENTS[s].wkd : (2 - SEGMENTS[s].wkd))]));
        const SG = SEGMENTS[seg];
        const los = ri(SG.los[0], SG.los[1]);
        // tamu sensitif harga menolak jika terlalu mahal untuk segmennya
        if (price / fair > 1.05 && chance(clamp((price / fair - 1.05) * SG.elastic * 0.8, 0, 0.9))) { p.ledger.lost++; continue; }
        let rt = type;
        if (!canBook(p, rt, t, los)) {
          const alt = Object.keys(types).find(x => x !== rt && canBook(p, x, t, los));
          if (alt && chance(0.5)) rt = alt;
          else {
            const g = makeGuest(dist, seg);
            const ch = pickChannel(p, g);
            if (!p.channelManager && otaCount >= 2 && ch !== 'direct' && chance(0.07)) {
              addBooking(p, g, ch, rt, t, los, { overbook: true }); // overbooking karena tanpa channel manager
            } else p.ledger.lost++;
            continue;
          }
        }
        const g = makeGuest(dist, seg);
        let ch = pickChannel(p, g);
        if (k === 1 && chance(0.12) && staffCount(p, 'resepsionis') > 0) ch = 'walkin';
        addBooking(p, g, ch, rt, t, los);
      }
    }
  }
}

// ---------------------------------------------------------------------
// Front desk
// ---------------------------------------------------------------------
function findRoomFor(p, b) {
  const R = p.rooms;
  let r = R.find(x => x.st === 'VC' && x.type === b.rtype);
  if (r) return { r, clean: r.cleanQ || 0.9, adj: 0 };
  r = R.find(x => x.st === 'VC' && ROOM_TYPES[x.type].mult > ROOM_TYPES[b.rtype].mult);
  if (r) return { r, clean: r.cleanQ || 0.9, adj: 0.25, note: 'upgrade' };
  r = R.find(x => x.st === 'VD' && x.type === b.rtype);
  if (r) return { r, clean: 0.2, adj: -0.1, note: 'dirty' };
  r = R.find(x => x.st === 'VC');
  if (r) return { r, clean: r.cleanQ || 0.9, adj: -0.45, note: 'downgrade' };
  r = R.find(x => x.st === 'VD');
  if (r) return { r, clean: 0.2, adj: -0.5, note: 'dirty' };
  return null;
}

function checkIn(p, b, manual) {
  const st = staffStats(p);
  const f = findRoomFor(p, b);
  if (!f) {
    // overbooking / tidak ada kamar: relokasi ke hotel lain
    const cost = 1000000 + b.rate;
    addCash(-cost); p.ledger.misc += cost; p.ledger.relocate++;
    b.st = 'X';
    postReview(p, b, 1, ['Datang malam-malam, kamar ternyata penuh! Dipindah ke hotel lain. Parah.']);
    addLog(`🚨 ${p.name}: tamu ${b.g.name} tidak mendapat kamar (${b.overbook ? 'overbooking OTA' : 'kamar penuh/rusak'}) — relokasi ke hotel lain ${fmtS(cost)}. 💡 Pakai Channel Manager agar stok kamar sinkron di semua OTA.`, 'bad', p.id);
    return false;
  }
  const r = f.r;
  r.st = 'OC'; r.bid = b.id;
  b.room = r.no; b.st = 'I'; b.clean = f.clean; b.cleanN = 1; b.adj += f.adj;
  if (f.note === 'dirty') addLog(`⚠️ ${p.name}: ${b.g.name} masuk ke kamar ${r.no} yang belum dibersihkan (VD). Housekeeping kurang!`, 'warn', p.id);
  if (manual) { b.serv = 0.92; }
  else if (st.resep > 0) { b.serv = chance(st.resepCov) ? st.resepQ : 0.5; }
  else {
    b.serv = 0.3;
    if (!b.inv && chance(0.6)) raiseComplaint(p, b, 'checkin');
  }
  b.servN = 1;
  p.ledger.guests++; S.stats.guests++;
  if (!b.inv && b.g.seg === 'keluarga' && chance(0.07)) raiseComplaint(p, b, 'extrabed');
  return true;
}

function checkOut(p, b, manual) {
  const r = p.rooms.find(x => x.no === b.room);
  if (r) { r.st = 'VD'; r.bid = null; }
  b.st = 'D';
  if (!manual && staffCount(p, 'resepsionis') === 0) { b.serv += 0.4; b.servN += 1; }
  if (b.inv) return;
  const score = guestScore(p, b);
  b.score = score;
  // ulasan
  if (chance(b.ch === 'direct' || b.ch === 'walkin' ? 0.35 : 0.58)) postReview(p, b, score);
  // tamu repeat
  if (score >= 4.4 && chance(b.g.foreign ? 0.12 : 0.38)) {
    S.guestDB.push({ name: b.g.name, origin: b.g.origin, foreign: b.g.foreign, seg: b.g.seg, prop: p.id, city: p.city, visits: (b.g.visits || 1), last: S.day });
    if (S.guestDB.length > 400) S.guestDB.shift();
  }
  // pujian ke staf
  if (score >= 4.7 && chance(0.25)) {
    const res = staffOf(p, 'resepsionis').concat(staffOf(p, 'hk'));
    if (res.length) { const s = pick(res); s.morale = Math.min(100, s.morale + 3); addLog(`💬 ${b.g.name} memuji ${s.name} (${STAFF_ROLES[s.role].name}) di ${p.name}. Moral naik.`, 'good', p.id); }
  }
}

function guestScore(p, b) {
  const clean = b.clean / Math.max(1, b.cleanN);
  const serv = b.serv / Math.max(1, b.servN);
  const fair = fairPrice(p, b.rtype);
  const ratio = b.rate / fair;
  const value = clamp((1 - ratio) * 1.6, -1.2, 0.6);
  let fac = 0;
  for (const k in p.facilities) {
    if (!p.facilities[k] || !FACILITIES[k]) continue;
    const F = FACILITIES[k];
    if ((F.needs === 'cook') && staffCount(p, 'cook') === 0) continue;
    fac += F.likes.includes(b.g.seg) || (F.foreign && b.g.foreign) ? F.sat : F.sat * 0.35;
  }
  if (p.concept === 'private') fac += ['pasangan', 'keluarga'].includes(b.g.seg) ? PRIVATE_POOL.sat : PRIVATE_POOL.sat * 0.5;
  fac = Math.min(0.6, fac);
  const room = p.rooms.find(x => x.no === b.room);
  const cond = room ? (room.cond - 0.8) * 1.4 : 0;
  const s = 3.15 + (clean - 0.7) * 2.0 + (serv - 0.7) * 1.5 + value + fac + cond + b.adj + gauss() * 0.32;
  return clamp(s, 1, 5);
}

function postReview(p, b, score, custom) {
  const lang = b.g.foreign && !['Malaysia'].includes(b.g.origin) ? 'en' : 'id';
  const T = REVIEW_TPL[lang];
  const parts = [];
  const clean = b.clean / Math.max(1, b.cleanN), serv = b.serv / Math.max(1, b.servN);
  const dist = districtOf(p.city, p.district);
  const staffName = (staffOf(p, 'resepsionis')[0] || {}).name || 'Mbak resepsionis';
  if (custom) parts.push(...custom);
  else {
    if (clean > 0.85) parts.push(pick(T.clean_pos)); else if (clean < 0.6) parts.push(pick(T.clean_neg));
    if (serv > 0.85) parts.push(pick(T.serv_pos).replace('{staff}', staffName.split(' ')[0])); else if (serv < 0.6) parts.push(pick(T.serv_neg));
    const ratio = b.rate / fairPrice(p, b.rtype);
    if (ratio < 0.92 && score > 3.5) parts.push(pick(T.value_pos)); else if (ratio > 1.15) parts.push(pick(T.value_neg));
    const room = p.rooms.find(x => x.no === b.room);
    if (room && room.cond < 0.6) parts.push(pick(T.maint_neg));
    if (score >= 4 && (p.facilities.pool || p.facilities.breakfast || p.type === 'resort') && chance(0.5)) parts.push(pick(T.fac_pos));
    if (chance(0.5)) parts.push(pick(T.loc).replace('{district}', dist.name));
    parts.push(score >= 4 ? pick(T.close_pos) : score < 3 ? pick(T.close_neg) : '');
  }
  const rv = { d: S.day, guest: b.g.name, origin: b.g.origin, ch: b.ch === 'walkin' ? 'direct' : b.ch, score: Math.round(score * 10) / 10, text: parts.filter(Boolean).join(' '), seg: b.g.seg, room: b.room };
  p.reviews.unshift(rv);
  if (p.reviews.length > 80) p.reviews.length = 80;
  p.ratingSum += score; p.ratingCount++;
  const cr = p.chRating[rv.ch] || (p.chRating[rv.ch] = { s: 0, n: 0 });
  cr.s += score; cr.n++;
  S.stats.reviews++;
  const db = (score - 4.1) * 0.12;
  S.brand = clamp(S.brand + (db > 0 ? db * (100 - S.brand) / 100 : db), 0, 100);
  if (score <= 2.5) addLog(`⭐ Ulasan buruk ${score.toFixed(1)} di ${chName(rv.ch)} untuk ${p.name}: “${rv.text.slice(0, 90)}”`, 'bad', p.id);
  else if (score >= 4.8 && chance(0.3)) addLog(`⭐ Ulasan ${score.toFixed(1)} di ${chName(rv.ch)}: “${rv.text.slice(0, 90)}”`, 'good', p.id);
  checkMilestones();
}
function chName(k) { return k === 'google' ? 'Google Maps' : (CHANNELS[k] ? CHANNELS[k].name : k); }
function fmtRating(score, ch) {
  const sc = CHANNELS[ch] ? CHANNELS[ch].scale : 5;
  return sc === 10 ? (score * 2).toFixed(1).replace('.', ',') + '/10' : score.toFixed(1).replace('.', ',') + '/5';
}

// ---------------------------------------------------------------------
// Komplain & keputusan
// ---------------------------------------------------------------------
function raiseComplaint(p, b, cid) {
  const C = COMPLAINTS.find(c => c.id === cid);
  if (!C) return;
  if (S.decisions.some(x => x.bid === b.id && x.propId === p.id)) return;
  const text = C.text.replace('{room}', b.room || '-').replace('{guest}', b.g.name);
  const opts = C.options.map(o => ({ ...o, ...optionAvail(p, o) }));
  const dec = { id: 'D' + (S.seq++), kind: 'complaint', cid, propId: p.id, bid: b.id, title: (C.cause === 'request' ? '🙋 Permintaan tamu' : '😠 Komplain tamu') + ' — ' + p.name, text, options: opts, exp: S.day + 1 };
  if (staffCount(p, 'manager') > 0 || S.decisions.length >= 4) {
    // manager menangani otomatis (pilih opsi terbaik yang tersedia & wajar)
    const mgr = staffCount(p, 'manager') > 0;
    let best = opts.length - 1;
    if (mgr) {
      let bs = -9;
      opts.forEach((o, i) => { if (o.ok && !o.upgrade && (typeof o.cost !== 'number' || o.cost <= 2e6) && o.sat > bs) { bs = o.sat; best = i; } });
    }
    resolveDecision(dec, best, true, mgr ? 'Manager' : 'Tidak ada yang merespons');
    return;
  }
  S.decisions.push(dec);
  if (window.UI) UI.onDecision(dec);
}
function optionAvail(p, o) {
  if (o.needVacant && !p.rooms.some(r => r.st === 'VC')) return { ok: false, why: 'Tidak ada kamar VC' };
  if (o.needRole && staffCount(p, o.needRole) === 0) return { ok: false, why: 'Belum punya ' + STAFF_ROLES[o.needRole].name };
  if (o.needFac && !p.facilities[o.needFac]) return { ok: false, why: 'Belum punya ' + FACILITIES[o.needFac].name };
  return { ok: true };
}

function resolveDecision(dec, idx, auto, who) {
  S.decisions = S.decisions.filter(x => x.id !== dec.id);
  const p = P(dec.propId);
  if (dec.kind === 'complaint') {
    if (!p) return;
    const b = p.bookings.find(x => x.id === dec.bid);
    let o = dec.options[idx];
    if (o) o = { ...o, ...optionAvail(p, o) };
    if (!o || o.ok === false) o = dec.options[dec.options.length - 1];
    if (!b || b.st !== 'I') { return; }
    let cost = 0;
    if (o.cost === 'teknisi') cost = staffCount(p, 'teknisi') > 0 ? 0 : 350000;
    else if (typeof o.cost === 'number') cost = o.cost;
    if (o.discount) cost += Math.round(b.rate * o.discount);
    if (o.upgrade) { addCash(-FACILITIES[o.upgrade].cost); p.capex += FACILITIES[o.upgrade].cost; p.facilities[o.upgrade] = true; }
    if (o.income) { const inc = o.income < 1 ? Math.round(b.rate * o.income) : o.income; p.ledger.extra += inc; addCash(inc); }
    if (o.needVacant) {
      const nr = p.rooms.find(r => r.st === 'VC');
      const old = p.rooms.find(r => r.no === b.room);
      if (nr) { if (old) { old.st = 'VD'; old.bid = null; } nr.st = 'OC'; nr.bid = b.id; b.room = nr.no; b.clean += nr.cleanQ || 0.9; b.cleanN++; }
    }
    if (o.cost === 'teknisi') { const room = p.rooms.find(r => r.no === b.room); if (room) room.cond = Math.max(room.cond, 0.85); }
    if (cost) { addCash(-cost); p.ledger.misc += cost; }
    b.adj += o.sat;
    addLog(`${auto ? '🤖 ' + who + ': ' : '✅ '}${dec.text} → “${o.t}”${cost ? ' (' + fmtS(cost) + ')' : ''}. 💡 ${o.lesson}`, o.sat >= 0.2 ? 'good' : o.sat < 0 ? 'bad' : 'info', p.id);
  } else if (dec.kind === 'event') {
    applyEventChoice(dec, idx, auto);
  }
  if (window.UI) UI.onDecisionsChanged();
}
function expireDecisions(d) {
  for (const dec of S.decisions.slice()) if (dec.exp <= d) resolveDecision(dec, dec.options.length - 1, true, 'Tidak direspons');
}

// ---------------------------------------------------------------------
// Simulasi properti per hari
// ---------------------------------------------------------------------
function simProperty(p, d) {
  // konstruksi
  corpPropDaily(p, d);
  if (p.coreDaysLeft > 0 && !(p.haltUntil > d)) {
    p.coreDaysLeft--;
    if (p.coreDaysLeft === 0) addLog(`🏗️ Bangunan inti ${p.name} selesai dibangun.`, 'good', p.id);
  }
  for (const r of p.rooms) if (r.st === 'BUILD') {
    r.daysLeft--;
    if (r.daysLeft <= 0 && p.coreDaysLeft <= 0) { r.st = 'VC'; r.cleanQ = 0.95; addLog(`🛏️ Kamar ${r.no} (${unitName(p, r.type)}) di ${p.name} siap dijual.`, 'good', p.id); }
  }
  if (p.coreDaysLeft > 0) return;
  if (p.sealedUntil > d) { if (isAttr(p) && p.wahana) { p.wahana.visitors = 0; p.wahana.delivery = 0; } return; }
  if (isAttr(p)) { simWahana(p, d); return; }
  const sell = sellableRooms(p);
  if (!sell.length) return;
  if (p.openedDay == null) { p.openedDay = d; addLog(`🎉 ${p.name} resmi beroperasi!`, 'good', p.id); }
  const st = staffStats(p);
  const L = p.ledger;

  // pembatalan
  for (const b of p.bookings) if (b.st === 'R' && b.cxl === d) { b.st = 'X'; L.cancel++; }

  // kamar OOO selesai diperbaiki
  for (const r of p.rooms) if (r.st === 'OOO' && d >= r.oooUntil) { r.st = 'VD'; r.cond = Math.max(r.cond, 0.8); }

  // 1) check-out
  for (const b of p.bookings) if (b.st === 'I' && b.arr + b.n <= d) checkOut(p, b, false);

  // 2) housekeeping
  let cap = st.hkCap;
  const arrivals = p.bookings.filter(b => b.st === 'R' && b.arr === d);
  const need = {}; for (const b of arrivals) need[b.rtype] = (need[b.rtype] || 0) + 1;
  const vd = p.rooms.filter(r => r.st === 'VD').sort((a, b) => (need[b.type] || 0) - (need[a.type] || 0));
  const vdCount = vd.length;
  for (const r of vd) { if (cap >= 1) { cap -= 1; r.st = 'VC'; r.cleanQ = st.hkQ; } }
  const stay = p.bookings.filter(b => b.st === 'I');
  for (const b of stay) { if (cap >= 0.35) { cap -= 0.35; b.clean += st.hkQ; } else b.clean += 0.45; b.cleanN++; }
  p.hkLoad = (vdCount + stay.length * 0.35) / Math.max(0.01, st.hkCapRaw);

  // 3) check-in
  for (const b of arrivals) if (b.st === 'R') checkIn(p, b, false);
  p.bookings = p.bookings.filter(b => b.st === 'R' || b.st === 'I');

  // 4) menginap malam ini: pendapatan, COGS, layanan
  const res = staffOf(p, 'resepsionis');
  let occN = 0;
  for (const b of p.bookings) {
    if (b.st !== 'I') continue;
    occN++;
    L.sold++;
    if (b.inv) { L.invNights++; }
    else {
      const comm = Math.round(b.rate * b.comm / 100);
      L.gross += b.rate; L.comm += comm; addCash(b.rate - comm);
      L.byCh[b.ch] = (L.byCh[b.ch] || 0) + b.rate;
      L.nightsCh[b.ch] = (L.nightsCh[b.ch] || 0) + 1;
    }
    L.cogs += COGS_PER_NIGHT; addCash(-COGS_PER_NIGHT);
    if (p.facilities.breakfast && st.cook > 0) { const c = FACILITIES.breakfast.perGuest * 2; L.cogs += c; addCash(-c); }
    if (b.arr < d) { b.serv += st.resep > 0 ? st.resepCov * st.resepQ + (1 - st.resepCov) * 0.55 : 0.45; b.servN++; }
    if (st.mgr) b.serv += 0.03;
    // insiden harian
    if (!b.inv) dailyIncident(p, b, st, d);
  }
  L.avail += sell.length;

  // 5) perawatan kamar
  for (const r of p.rooms) {
    if (r.st === 'BUILD' || r.st === 'OOO') continue;
    r.cond = Math.max(0.2, r.cond - (st.tek ? 0.00035 : 0.0008));
    if (chance(0.0025 + (1 - r.cond) * 0.008)) {
      if (st.tek) { r.cond = Math.max(r.cond, 0.8); }
      else if (r.st === 'OC') { const b = p.bookings.find(x => x.id === r.bid); if (b && !b.inv) raiseComplaint(p, b, chance(0.5) ? 'ac' : 'airpanas'); }
      else if (r.st === 'VC' || r.st === 'VD') {
        r.st = 'OOO'; r.oooUntil = d + 2; const c = 750000; addCash(-c); L.misc += c;
        addLog(`🔧 Kamar ${r.no} di ${p.name} rusak (AC/air) — Out of Order 2 hari, panggil tukang ${fmtS(c)}. 💡 Teknisi tetap memperbaiki di hari yang sama.`, 'warn', p.id);
      }
    }
  }

  // 6) pendapatan walk-in cafe & spa (tidak masuk bagi hasil, seperti di Loonars)
  if (p.facilities.cafe && st.cook > 0) {
    const vis = poisson(occN * 2 * 0.35 + 10 * (districtOf(p.city, p.district).baseOcc));
    const net = vis * 45000 * 0.55; L.walkin += net; addCash(net);
  }
  if (p.facilities.spa) {
    const vis = poisson(occN * 0.12 + 1.5);
    const net = vis * 150000 * 0.6; L.walkin += net; addCash(net);
  }

  // 7) security: kehilangan
  if (occN && chance(0.0035 * occN * (1 - st.secCov * 0.85) * (p.facilities.cctv ? 0.5 : 1))) {
    const b = pick(p.bookings.filter(x => x.st === 'I' && !x.inv));
    if (b) raiseComplaint(p, b, 'hilang');
  }

  // 8) permintaan baru
  genDemand(p, d);

  // 9) malam gratis pemilik unit (12 malam/tahun di luar high season)
  for (const inv of p.investors) {
    for (let u = 0; u < inv.units; u++) {
      if (chance(LOONARS.investorFreeNights / 365 / 1.6)) {
        const t = d + ri(5, 20);
        if (seasonInfo(p.city, t).s < 1.2 && canBook(p, 'standard', t, 2)) {
          addBooking(p, { name: inv.name + ' (pemilik unit)', origin: '-', foreign: false, seg: 'keluarga' }, 'investor', 'standard', t, 2, { rate: 0, inv: true, noCancel: true });
        }
      }
    }
  }

  // 10) harga dinamis (Revenue Manager)
  if (st.rev > 0 && p.autoPrice && d % 3 === 0) autoPrice(p, d);

  // owner turun tangan: reset jatah harian
  if (p.manualDay !== d) { p.manualDay = d; p.manualClean = 0; }
}

function dailyIncident(p, b, st, d) {
  const last = b.arr + b.n - 1 === d;
  const clean = b.clean / Math.max(1, b.cleanN);
  const room = p.rooms.find(r => r.no === b.room);
  let pc = (1 - clean) * 0.05;
  if (chance(pc)) return raiseComplaint(p, b, 'kotor');
  if (!p.facilities.wifi && (b.g.seg === 'bisnis' || b.g.seg === 'backpacker') && chance(0.025)) return raiseComplaint(p, b, 'wifi');
  if (chance(0.004 * (1 - st.secCov * 0.7))) return raiseComplaint(p, b, 'berisik');
  if (last && chance(0.05)) return raiseComplaint(p, b, 'latecheckout');
  if (room && room.cond < 0.55 && chance(0.03)) return raiseComplaint(p, b, chance(0.5) ? 'ac' : 'airpanas');
}

function autoPrice(p, d) {
  for (const type in ROOM_TYPES) {
    const cap = typeCap(p, type);
    if (!cap) continue;
    let booked = 0;
    for (let t = d + 1; t <= d + 14; t++) booked += bookedCount(p, type, t);
    const occ = booked / (cap * 14);
    const fair = fairPrice(p, type);
    let pr = p.prices[type];
    if (occ > 0.8 || p.ledger.lost > p.ledger.sold * 0.4) pr *= 1.05;
    else if (occ < 0.4) pr *= 0.96;
    p.prices[type] = Math.round(clamp(pr, fair * 0.6, fair * 1.9) / 5000) * 5000;
  }
}

// ---------------------------------------------------------------------
// Wahana bermain
// ---------------------------------------------------------------------
const ATTR_REVIEWS = {
  wahana: [['Seru banget buat anak-anak!', 'Wahananya lengkap, worth it.', 'Liburan keluarga yang menyenangkan.'], ['Lumayan untuk mengisi akhir pekan.', 'Oke, tapi antre agak lama.'], ['Antrean panjang sekali, petugas kurang.', 'Tiket mahal, wahana sedikit.', 'Kurang terawat.']],
  cafe: [['Kopinya enak, tempatnya instagramable!', 'View-nya juara, betah nongkrong.'], ['Lumayan buat nugas.', 'Enak, tapi agak ramai.'], ['Pesanan lama banget datangnya.', 'Mahal untuk rasanya.']],
  jeep: [['Lava tour paling seru! Driver-nya asik.', 'Wajib coba kalau ke Merapi!'], ['Seru, tapi debunya banyak.', 'Oke lah, rutenya standar.'], ['Nunggu jeep lama sekali.', 'Mahal, rutenya pendek.']],
  beachclub: [['Sunset-nya luar biasa, cocktail enak!', 'Daybed nyaman, view laut cantik.'], ['Oke, tapi minimum spend lumayan.', 'Musiknya asik.'], ['Antre daybed lama, pelayan kurang.', 'Kemahalan untuk fasilitasnya.']],
  agro: [['Anak-anak senang petik buah & main lumpur!', 'Outbound-nya seru, cocok buat rombongan.'], ['Lumayan untuk edukasi anak.', 'Oke, tapi panas.'], ['Pemandunya kurang, banyak menunggu.', 'Kurang terawat.']],
};
function avgCondAttr(p) { return p.cond == null ? 1 : p.cond; }
// Faktor tumbuh atraksi: upgrade, marketing, dan getok tular dari ulasan
function attrUps(p) { const U = ATTR_UPGRADES[p.type] || {}; return ((p.wahana && p.wahana.ups) || []).filter(k => U[k]).map(k => U[k]); }
function attrGrowth(p, d) {
  const ups = attrUps(p), w = dow(d == null ? S.day : d), isWk = w === 0 || w === 6;
  const sum = k => ups.reduce((a, u) => a + (u[k] || 0), 0);
  const mkt = 1 + Math.min(0.3, staffCount(p, 'marketing') * 0.08 + (p.marketing || 0) / 10e6 * 0.06);
  const wom = 0.85 + 0.3 * Math.min(1, p.ratingCount / 100);
  const ups1 = 1 + sum('demand') + (isWk ? sum('wk') : sum('wd'));
  const avgUps = 1 + sum('demand') + (2 * sum('wk') + 5 * sum('wd')) / 7;
  return { mkt, wom, ups: ups1, avgUps, spend: sum('spend'), comm: sum('comm'), delivery: sum('delivery'), monthly: sum('monthly'), mult: mkt * wom * ups1 };
}
function addAttrUpgrade(p, key) {
  const U = (ATTR_UPGRADES[p.type] || {})[key];
  if (!U) return { ok: false };
  p.wahana.ups = p.wahana.ups || [];
  if (p.wahana.ups.includes(key)) return { ok: false, msg: 'Sudah ada' };
  if (!canAfford(U.cost)) return { ok: false, msg: 'Kas tidak cukup' };
  addCash(-U.cost); p.capex += U.cost; p.wahana.ups.push(key);
  addLog(`${U.icon} ${U.name} dimulai di ${p.name}${U.cost ? ' (' + fmtS(U.cost) + ')' : ''}${U.monthly ? ', biaya ' + fmtS(U.monthly) + '/bulan' : ''}.`, 'info', p.id);
  return { ok: true };
}
function removeAttrUpgrade(p, key) {
  const ups = (p.wahana && p.wahana.ups) || [];
  if (!ups.includes(key)) return { ok: false };
  p.wahana.ups = ups.filter(k => k !== key);
  addLog(`${ATTR_UPGRADES[p.type][key].icon} ${ATTR_UPGRADES[p.type][key].name} dihentikan di ${p.name}.`, 'warn', p.id);
  return { ok: true };
}
function simWahana(p, d) {
  if (p.openedDay == null) { p.openedDay = d; addLog(`🎡 ${p.name} dibuka untuk umum!`, 'good', p.id); }
  const city = CITIES[p.city];
  const st = staffStats(p);
  const W = p.wahana;
  const sea = seasonInfo(p.city, d).s;
  const w = dow(d);
  const wk = (w === 0 || w === 6) ? 1.9 : 0.65;
  const A = PROP_TYPES[p.type].attraction, fit = fitOf(p);
  let attract = 0, cap = 0;
  if (A.rides) for (const k of W.rides) { attract += WAHANA_RIDES[k].attract; cap += WAHANA_RIDES[k].cap; }
  else { attract = 0.6; cap = A.perOp * 40; }
  const pf = clamp(Math.exp(-1.2 * (W.ticket / (A.ref * (S.priceIndex || 1)) - 1)), 0.1, 2);
  const demandBase = A.rides ? city.tourism * attract * fit : A.base * (city.tourism / 1300) * fit * fit;
  const G = attrGrowth(p, d);
  const potential = demandBase * sea * wk * pf * ratingF(p) * eventMult(p, d) * (0.9 + S.brand / 500) * 0.9 * (0.75 + 0.25 * avgCondAttr(p)) * G.mult;
  const opCap = st.op * A.perOp;
  const served = Math.round(Math.min(potential, cap, opCap));
  const queue = potential > opCap ? 1 - opCap / Math.max(1, potential) : 0;
  // pesanan antar (ojol): tidak butuh kursi, tapi dapur/kru tetap terbatas
  const deliv = G.delivery && st.op ? Math.round(Math.min(potential * G.delivery, st.op * A.perOp * 0.5)) : 0;
  W.visitors = served; W.potential = Math.round(potential); W.queue = queue; W.delivery = deliv;
  W.limit = !st.op ? 'crew' : potential > opCap ? 'crew' : potential > cap ? 'cap' : 'demand';
  const L = p.ledger;
  const tix = served * W.ticket, fnb = served * (A.fnb + G.spend);
  const dRev = deliv * (W.ticket + G.spend), comm = tix * G.comm + dRev * 0.2;
  L.gross += tix + dRev; L.extra += fnb; L.comm += comm; L.cogs += (served + deliv) * A.cogs; L.visitors += served + deliv;
  addCash(tix + fnb + dRev - comm - (served + deliv) * A.cogs);
  const nrev = poisson(served / (A.rides ? 450 : 60));
  for (let i = 0; i < nrev; i++) {
    const sc = clamp(4.0 + (attract - 0.6) * 0.9 - queue * 2.2 + (A.ref - W.ticket) / A.ref * 0.7 + (st.mgr ? 0.1 : 0) + (fit - 1) * 0.4 + gauss() * 0.5, 1, 5);
    const g = makeGuest(districtOf(p.city, p.district), 'keluarga');
    const TX = ATTR_REVIEWS[p.type] || ATTR_REVIEWS.wahana;
    const txt = sc >= 4.3 ? pick(TX[0]) : sc < 3 ? pick(TX[2]) : pick(TX[1]);
    postReview(p, { g, ch: 'google', clean: 1, cleanN: 1, serv: 1, servN: 1, room: '-' }, sc, [txt]);
  }
  if (!st.op && d % 7 === 0) addLog(`🎢 ${p.name} tidak beroperasi: belum ada Operator Wahana!`, 'bad', p.id);
}

// ---------------------------------------------------------------------
// Bulanan: laporan model Loonars
// ---------------------------------------------------------------------
function fixedCosts(p, factor) {
  const T = PROP_TYPES[p.type];
  const f = {};
  const scale = p.type === 'villa' ? clamp(sellableRooms(p).length / 10, 0.4, 1) : T.maxRooms ? T.fixedMult * clamp(sellableRooms(p).length / T.maxRooms, 0.4, 1) : T.fixedMult;
  f.internet = LOONARS.fixedMonthly[0].nominal * (p.type === 'villa' ? 1 : T.fixedMult);
  f.listrik = LOONARS.fixedMonthly[1].nominal * scale;
  f.cm = p.channelManager ? LOONARS.channelManagerFee : 0;
  f.fac = 0; for (const k in p.facilities) if (p.facilities[k] && FACILITIES[k]) f.fac += FACILITIES[k].monthly || 0;
  f.fac += p.rooms.filter(r => r.pool && r.st !== 'BUILD').length * PRIVATE_POOL.monthly;
  f.mkt = p.marketing || 0;
  f.wahana = isAttr(p) ? p.capex * PROP_TYPES[p.type].attraction.maint : 0;
  f.ups = isAttr(p) ? attrGrowth(p).monthly : 0;
  for (const k in f) f[k] = Math.round(f[k] * factor);
  f.total = Object.values(f).reduce((a, b) => a + b, 0);
  return f;
}

function buildReport(p, d) {
  const L = p.ledger;
  const dim = daysInMonthOf(d - 1);
  const monthStart = d - dim;
  const opDays = p.openedDay == null ? 0 : Math.min(dim, d - Math.max(monthStart, p.openedDay));
  const factor = opDays / dim;
  const fixed = fixedCosts(p, factor);
  let payroll = 0;
  const payDetail = {};
  for (const s of p.staff) {
    const days = Math.min(dim, d - Math.max(monthStart, s.hired));
    const amt = Math.round(salaryOf(s) * days / dim);
    payroll += amt;
    payDetail[s.role] = (payDetail[s.role] || 0) + amt;
  }
  const revenue = L.gross - L.comm + L.extra;
  const grossProfit = revenue - L.cogs - L.misc - fixed.total;
  const net = grossProfit - payroll;
  const units = p.rooms.length;
  const invUnits = p.investors.reduce((a, i) => a + i.units, 0);
  let pool = 0, perUnit = 0, fee = 0, topup = 0, payout = 0;
  const invDetail = [];
  if (p.mode === 'operator' && p.owner) {
    pool = Math.max(0, net) * LOONARS.ownerPct;
    fee = Math.max(0, net) * LOONARS.operatorPct;
    const g = p.owner.guarantee * factor;
    payout = Math.max(pool, g);
    topup = Math.max(0, g - pool);
    invDetail.push({ name: p.owner.name, units, amount: payout });
  } else if (invUnits > 0) {
    pool = Math.max(0, net) * LOONARS.ownerPct;
    fee = Math.max(0, net) * LOONARS.operatorPct;
    perUnit = units ? pool / units : 0;
    for (const inv of p.investors) {
      let amt = perUnit * inv.units;
      if (inv.gLeft > 0 && inv.guarantee > 0) {
        const g = inv.guarantee * inv.units * factor;
        if (amt < g) { topup += g - amt; amt = g; }
        if (factor > 0) inv.gLeft--;
      }
      inv.total += amt; payout += amt;
      invDetail.push({ name: inv.name, units: inv.units, amount: amt });
    }
  }
  const take = net - payout + L.walkin;
  return {
    month: L.month, avail: L.avail, sold: L.sold, invNights: L.invNights, occ: L.avail ? L.sold / L.avail : 0,
    adr: (L.sold - L.invNights) ? L.gross / (L.sold - L.invNights) : 0, revpar: L.avail ? L.gross / L.avail : 0,
    gross: L.gross, comm: L.comm, extra: L.extra, revenue, cogs: L.cogs, misc: L.misc, fixed, grossProfit, payroll, payDetail, net,
    units, invUnits, pool, perUnit, fee, topup, payout, invDetail, walkin: L.walkin, take,
    rating: propRating(p), reviews: p.ratingCount, lost: L.lost, reqs: L.reqs, guests: L.guests, byCh: { ...L.byCh }, cancel: L.cancel, relocate: L.relocate,
    visitors: L.visitors, opDays, mode: p.mode,
  };
}

function closeMonth(d) {
  const mk = monthKey(d - 1);
  const co = { month: mk, gross: 0, revenue: 0, net: 0, take: 0, payout: 0, topup: 0, walkin: 0, fixed: 0, payroll: 0, hq: 0, loanPay: 0, interest: 0, props: [], lessons: [] };
  for (const p of S.props) {
    if (p.ledger.month !== mk) { p.ledger = newLedger(monthKey(d)); continue; }
    const rep = buildReport(p, d);
    p.ledger = newLedger(monthKey(d));
    if (p.openedDay == null && rep.gross === 0 && rep.payroll === 0) continue;
    addCash(-(rep.fixed.total + rep.payroll + rep.payout));
    p.reports.push(rep); if (p.reports.length > 36) p.reports.shift();
    co.gross += rep.gross + rep.extra; co.revenue += rep.revenue; co.net += rep.net; co.take += rep.take; co.payout += rep.payout; co.topup += rep.topup;
    co.walkin += rep.walkin; co.fixed += rep.fixed.total; co.payroll += rep.payroll;
    co.props.push({ id: p.id, name: p.name, rep });
    if (rep.occ >= 0.6 && !isAttr(p)) milestone('occ60');
    monthlyStaff(p, rep);
    monthlyOwner(p, rep);
  }
  const nOp = S.props.filter(isOperating).length;
  if (nOp >= 3) { co.hq = 10e6 + (nOp - 3) * 5e6; addCash(-co.hq); }
  co.lease = 0;
  for (const id in S.plots) { const pl = S.plots[id]; if (pl.status === 'leased' && pl.leaseYearly) co.lease += pl.leaseYearly / 12; }
  co.profit = co.take - co.hq - co.lease;
  loansMonthly(co);
  co.profit -= co.interest;
  corpMonthly(co, d);
  co.cash = S.cash;
  co.valuation = companyMetrics().valuation;
  co.lessons = monthLessons(co);
  S.reports.push(co); if (S.reports.length > 60) S.reports.shift();
  if (co.gross >= 1e9) milestone('rev1m');
  // UMK naik tiap Januari
  if (dateOf(d).getUTCMonth() === 0) { S.wageIndex *= 1.06; S.priceIndex = (S.priceIndex || 1) * 1.05; addLog('📈 Januari: UMK naik 6% (gaji staf ikut naik) dan harga pasar hotel naik ±5%. 💡 Sesuaikan harga kamarmu di tab Harga & OTA agar margin tidak tergerus inflasi.', 'warn'); }
  // segarkan pasar akuisisi tiap 3 bulan
  if (dateOf(d).getUTCMonth() % 3 === 0) refreshAcqMarket();
  checkMilestones();
  if (window.UI) UI.onMonthClosed(co);
  saveGame(true);
}

function monthlyStaff(p, rep) {
  const st = staffStats(p);
  for (const s of p.staff.slice()) {
    const base = SALARY_LEVELS[s.level].morale + (st.mgr ? 8 : 0);
    let target = base;
    if (s.role === 'hk' && p.hkLoad > 1.1) target -= 15;
    if (rep.rating >= 4.5) target += 5;
    s.morale = clamp(s.morale + (target - s.morale) * 0.4 + gauss() * 4, 5, 100);
    if (s.morale < 40 && chance(0.3)) {
      p.staff = p.staff.filter(x => x !== s);
      addLog(`🚪 ${s.name} (${STAFF_ROLES[s.role].name}) di ${p.name} resign karena moral rendah. 💡 Gaji di bawah UMK & beban kerja berlebih membuat turnover tinggi.`, 'bad', p.id);
    }
  }
}
function monthlyOwner(p, rep) {
  if (p.mode !== 'operator' || !p.owner) return;
  const o = p.owner;
  let delta = 0;
  if (rep.rating >= 4.4) delta += 4; else if (rep.rating < 3.8) delta -= 10;
  if (rep.payout > o.guarantee * 1.2) delta += 5;
  o.sat = clamp(o.sat + delta, 0, 100);
  if (o.sat < 20) {
    addLog(`📄 Pemilik ${p.name} memutus kontrak operator karena kinerja buruk (rating ${rep.rating.toFixed(2)}). 💡 Operator harus menjaga kualitas — reputasi adalah aset utama model asset-light.`, 'bad', p.id);
    const plot = S.plots[p.plotId]; plot.status = 'thirdparty'; plot.propId = null;
    removeProperty(p);
    const pl = plotById(p.plotId); if (pl) makeAcqTarget(pl);
    S.brand = clamp(S.brand - 6, 0, 100);
  } else if (S.day >= o.until) {
    if (o.sat >= 50) { o.until += 365 * 5; addLog(`🤝 Kontrak operator ${p.name} diperpanjang 5 tahun (kepuasan pemilik ${Math.round(o.sat)}).`, 'good', p.id); }
    else { addLog(`📄 Kontrak operator ${p.name} berakhir dan tidak diperpanjang.`, 'warn', p.id); const plot = S.plots[p.plotId]; plot.status = 'thirdparty'; plot.propId = null; removeProperty(p); }
  }
}

function monthLessons(co) {
  const L = [];
  for (const { name, rep } of co.props) {
    if (rep.opDays < 10) continue;
    if (rep.visitors) { continue; }
    if (rep.occ < LOONARS.occStandardPct / 100) L.push(`${name}: okupansi ${pct(rep.occ)} di bawah standar COGS Loonars 37,9%. Aktifkan lebih banyak OTA, turunkan harga, atau tingkatkan rating.`);
    if (rep.lost > rep.guests * 0.6 && rep.occ > 0.7) L.push(`${name}: ${rep.lost} permintaan ditolak karena penuh/kemahalan sementara okupansi ${pct(rep.occ)} — saatnya naikkan harga atau tambah kamar.`);
    if (rep.gross && rep.comm / rep.gross > 0.13) L.push(`${name}: komisi OTA ${pct(rep.comm / rep.gross)} dari pendapatan kotor. Dorong booking langsung via WA/website (marketing & tamu repeat).`);
    if (rep.revenue && rep.payroll / rep.revenue > 0.45) L.push(`${name}: gaji = ${pct(rep.payroll / rep.revenue)} dari pendapatan bersih. Terlalu banyak staf untuk okupansi saat ini.`);
    if (rep.topup > 0) L.push(`${name}: Loonars menambal jaminan investor ${fmtS(rep.topup)}. Jaminan menarik investor, tapi berisiko saat okupansi rendah.`);
    if (rep.rating < 4.0 && rep.reviews > 5) L.push(`${name}: rating ${rep.rating.toFixed(2)} menurunkan permintaan. Fokus kebersihan (housekeeping) & resepsionis 3 shift.`);
    if (rep.relocate) L.push(`${name}: ${rep.relocate} tamu direlokasi karena overbooking. Pasang Channel Manager.`);
    if (rep.net < 0) L.push(`${name}: rugi ${fmtS(rep.net)}. Cek struktur biaya: gaji, biaya tetap, dan harga.`);
  }
  if (S.cash < 0) L.push('Kas perusahaan negatif! Ajukan pinjaman, jual unit ke investor, atau kurangi biaya. Bangkrut bila negatif 60 hari.');
  if (!L.length) L.push('Bulan yang sehat. Pertimbangkan ekspansi: tambah kamar, jual unit ke investor, atau cari properti untuk dikelola sebagai operator.');
  return L.slice(0, 6);
}

// ---------------------------------------------------------------------
// Perusahaan: metrik, valuasi, milestone
// ---------------------------------------------------------------------
function companyMetrics() {
  const op = S.props.filter(isOperating);
  const reps = S.reports.slice(-3);
  const avgProfit = reps.length ? reps.reduce((a, r) => a + r.profit, 0) / reps.length : 0;
  const first = op.length ? Math.min(...op.map(p => p.openedDay)) : null;
  const months = first == null ? 0 : Math.floor((S.day - first) / 30);
  let sold = 0, avail = 0, rs = 0, rn = 0;
  for (const p of op) {
    for (const r of p.reports.slice(-3)) { if (!isAttr(p)) { sold += r.sold; avail += r.avail; } }
    rs += p.ratingSum; rn += p.ratingCount;
  }
  const occ = avail ? sold / avail : 0;
  const rating = rn ? rs / rn : 0;
  const cities = new Set(op.map(p => p.city)).size;
  let assets = 0;
  for (const p of S.props) {
    if (p.mode === 'operator') continue;
    const totalUnits = p.rooms.length || 1;
    const invUnits = p.investors.reduce((a, i) => a + i.units, 0);
    const roomCapex = p.rooms.reduce((a, r) => a + r.cost, 0);
    assets += p.capex * 0.75 + roomCapex * 0.75 * (1 - invUnits / totalUnits);
  }
  const debt = S.loans.reduce((a, l) => a + l.balance, 0);
  const earnings = Math.max(0, avgProfit) * 12 * 8 * (1 + S.brand / 200);
  const valuation = S.listed ? S.listed.price * S.listed.shares : Math.max(0, earnings + assets + S.cash - debt);
  return { months, occ, rating, props: op.length, cities, avgProfit, assets, debt, earnings, valuation };
}

function milestone(id) {
  if (S.milestones[id]) return;
  S.milestones[id] = S.day;
  const M = MILESTONES.find(m => m.id === id);
  const n = parseInt((M.reward.match(/\d+/) || [0])[0]);
  S.brand = clamp(S.brand + n, 0, 100);
  addLog(`🏆 Pencapaian: ${M.t}! (${M.reward})`, 'gold');
  mpPost(`🏆 ${S.player.name}: ${M.t}`);
  if (window.UI) UI.toast('🏆 ' + M.t);
}
function checkMilestones() {
  for (const p of S.props) {
    if (p.ratingCount >= 20 && propRating(p) >= 4.5) milestone('rating45');
    if (p.rooms.length >= 10 && p.type === 'villa') milestone('full10');
    if (p.investors.length) milestone('unit');
    if (p.mode === 'operator') milestone('operator');
    if (p.type === 'resort') milestone('resort');
    if (p.type === 'wahana') milestone('wahana');
  }
  if (S.props.some(isOperating)) milestone('first');
  if (S.props.length >= 2) milestone('second');
  if (Object.keys(S.unlocked).length >= 2) milestone('city2');
  const v = companyMetrics().valuation;
  if (v >= 100e9) milestone('val100');
  // milestone IPO kini hanya lewat proses IPO sungguhan (menu Bursa)
}

// ---------------------------------------------------------------------
// Perusahaan harian: sewa lahan, kas, investor unit, tamu repeat, proposal
// ---------------------------------------------------------------------
function simCompany(d) {
  // sewa lahan tahunan
  for (const id in S.plots) {
    const pl = S.plots[id];
    if (pl.status === 'leased' && pl.leaseUntil && d >= pl.leaseUntil) {
      pl.leaseYearly = Math.round(pl.leaseYearly * 1.05);
      addCash(-pl.leaseYearly); pl.leaseUntil += 365;
      const p = P(pl.propId);
      addLog(`📜 Sewa lahan ${p ? p.name : id} diperpanjang 1 tahun: ${fmtS(pl.leaseYearly)} (naik 5%/tahun).`, 'warn', pl.propId);
    }
  }
  // THR sebelum Lebaran
  const y = dateOf(d).getUTCFullYear();
  if (d === lebaranDay(y) - 10 && S.lastLebaranPaid !== y) {
    S.lastLebaranPaid = y;
    let thr = 0;
    for (const p of S.props) for (const s of p.staff) thr += salaryOf(s);
    if (thr > 0) { addCash(-thr); addLog(`🕌 THR dibayarkan ke seluruh staf: ${fmtS(thr)}. 💡 THR wajib 1x gaji, paling lambat H-7 Lebaran.`, 'warn'); }
    for (const p of S.props) for (const s of p.staff) s.morale = Math.min(100, s.morale + 8);
  }
  // penjualan unit ke investor
  for (const p of S.props) if (p.unitSale.active && p.mode !== 'operator' && !isAttr(p)) unitSaleTick(p, d);
  // tamu repeat (booking langsung via WhatsApp — tanpa komisi)
  for (const g of S.guestDB) {
    if (d - g.last < 20 || !chance(1 / 160)) continue;
    let p = P(g.prop);
    if (!p || !isOperating(p) || p.type === 'wahana') p = S.props.find(x => x.city === g.city && isOperating(x) && !isAttr(x));
    if (!p) continue;
    const t = d + ri(5, 25), los = ri(1, 3);
    const type = Object.keys(ROOM_TYPES).find(k => canBook(p, k, t, los));
    if (!type) continue;
    g.visits++; g.last = d;
    addBooking(p, { name: g.name, origin: g.origin, foreign: g.foreign, seg: g.seg, repeat: true, visits: g.visits }, 'direct', type, t, los);
    if (chance(0.5)) addLog(`🔁 Tamu repeat ${g.name} booking lagi ${p.name} via WhatsApp (kunjungan ke-${g.visits}) — tanpa komisi OTA!`, 'good', p.id);
  }
  // proposal jatuh tempo
  for (const pr of S.proposals) if (pr.status === 'pending' && d >= pr.due) evaluateProposal(pr);
  for (const pr of S.proposals) if (pr.status === 'offer' && d > pr.offerExp) { pr.status = 'expired'; addLog(`⌛ Penawaran ${pr.title} kedaluwarsa.`, 'warn'); }
  // kas negatif
  if (S.cash < 0) {
    S.negDays++;
    if (S.negDays === 1) addLog('⚠️ Kas perusahaan NEGATIF. Segera cari dana (pinjaman / investor / jual unit).', 'bad');
    if (S.negDays === 30) { addLog('🚨 Kas negatif 30 hari. 30 hari lagi perusahaan dinyatakan bangkrut!', 'bad'); if (window.UI) UI.toast('🚨 Kas negatif 30 hari!'); }
    if (S.negDays >= 60) { S.gameOver = true; mpPost(`💥 ${S.player.name} bangkrut.`); if (window.UI) UI.onGameOver(); }
  } else S.negDays = 0;
  // event kedaluwarsa
  S.events = S.events.filter(e => e.to >= d);
}

function estPerUnit(p) {
  const reps = p.reports.filter(r => r.opDays > 20).slice(-3);
  const units = Math.max(1, p.rooms.length);
  if (reps.length) return reps.reduce((a, r) => a + Math.max(0, r.net) * 0.7 / Math.max(1, r.units), 0) / reps.length;
  const d = districtOf(p.city, p.district);
  return p.prices.standard * 30 * d.baseOcc * 0.85 * 0.5 * 0.7 * (units >= 1 ? 1 : 0);
}
function unitYield(p) {
  const est = estPerUnit(p);
  const g = p.unitSale.guarantee;
  const eff = Math.max(est, g * 0.9);
  return { est, eff, y: eff * 12 / p.unitSale.price, yEst: est * 12 / p.unitSale.price };
}
// Peluang unit laku per hari + faktor-faktornya (dipakai simulasi & UI strategi)
function unitSaleChance(p) {
  const U = p.unitSale, { y } = unitYield(p);
  const base = clamp(0.003 + (y - 0.08) * 0.22, 0, 0.07);
  const f = [];
  f.push(['Brand Loonars ' + Math.round(S.brand), 0.55 + S.brand / 100]);
  if (staffCount(p, 'marketing')) f.push(['Ada staf marketing', 1.25]);
  if (!isOperating(p)) f.push(['Pre-sale (belum beroperasi)', 0.6]);
  const good = p.reports.slice(-3).filter(r => r.opDays > 20 && r.net > 0).length;
  if (good) f.push([`Track record: ${good} bulan laba positif`, 1 + 0.15 * good]);
  if (p.ratingCount >= 10) { const r = propRating(p); if (r >= 4.5) f.push(['Rating ≥ 4,5', 1.15]); else if (r < 3.8) f.push(['Rating di bawah 3,8', 0.7]); }
  if (U.agent) f.push(['Agen properti (fee 5%)', 1.6]);
  if ((U.openUntil || 0) > S.day) f.push([`Open house (sampai ${fmtDate(U.openUntil, false)})`, 2.5]);
  const prob = clamp(base * f.reduce((a, x) => a * x[1], 1), 0, 0.25);
  return { y, base, prob, perMonth: 1 - Math.pow(1 - prob, 30), factors: f };
}
function holdOpenHouse(p) {
  const U = p.unitSale, cost = 15e6;
  if ((U.openUntil || 0) > S.day) return { ok: false, msg: 'Open house masih berjalan' };
  if ((U.openNext || 0) > S.day) return { ok: false, msg: 'Open house berikutnya bisa ' + fmtDate(U.openNext, false) };
  if (!canAfford(cost)) return { ok: false, msg: 'Kas tidak cukup' };
  addCash(-cost); U.openUntil = S.day + 21; U.openNext = S.day + 60; U.active = true;
  addLog(`🥂 Open house investor di ${p.name} (${fmtS(cost)}): calon pembeli diajak melihat unit & laporan keuangan. Peluang unit laku ×2,5 selama 3 minggu.`, 'info', p.id);
  return { ok: true };
}
function unitSaleTick(p, d) {
  const sold = p.investors.reduce((a, i) => a + i.units, 0);
  if (sold >= p.rooms.length) { p.unitSale.active = false; addLog(`🏷️ Semua unit ${p.name} sudah terjual.`, 'good', p.id); return; }
  if (!chance(unitSaleChance(p).prob)) return;
  const price = p.unitSale.price;
  const name = pick(UNIT_BUYER_NAMES);
  const ex = p.investors.find(i => i.name === name);
  if (ex) { ex.units++; }
  else p.investors.push({ name, units: 1, price, guarantee: p.unitSale.guarantee, gLeft: p.unitSale.guarantee ? p.unitSale.months : 0, day: d, total: 0 });
  const feePct = p.unitSale.agent ? 0.05 : 0.025, fee = price * feePct;
  addCash(price - fee);
  addLog(`🤝 ${name} membeli 1 unit ${p.name} seharga ${fmtS(price)} (fee agen ${p.unitSale.agent ? '5' : '2,5'}%). Ia mendapat bagian dari pool 70% + 12 malam menginap/tahun${p.unitSale.guarantee ? ' + jaminan ' + fmtS(p.unitSale.guarantee) + '/bulan' : ''}.`, 'gold', p.id);
  milestone('unit');
}

function evaluateProposal(pr) {
  const m = companyMetrics();
  if (pr.kind === 'equity') {
    const I = INVESTORS.find(x => x.id === pr.inv);
    const R = I.req, reasons = [];
    if (m.months < R.months) reasons.push(`Track record baru ${m.months} bulan (min. ${R.months})`);
    if (R.occ && m.occ < R.occ) reasons.push(`Okupansi rata-rata ${pct(m.occ)} (min. ${pct(R.occ)})`);
    if (R.rating && m.rating < R.rating) reasons.push(`Rating ${m.rating.toFixed(2)} (min. ${R.rating})`);
    if (R.props && m.props < R.props) reasons.push(`Properti beroperasi ${m.props} (min. ${R.props})`);
    if (R.cities && m.cities < R.cities) reasons.push(`Kota ${m.cities} (min. ${R.cities})`);
    if (R.profit && m.avgProfit < R.profit) reasons.push(`Laba bulanan ${fmtS(m.avgProfit)} (min. ${fmtS(R.profit)})`);
    if (pr.amount < I.min || pr.amount > I.max) reasons.push(`Nominal di luar ticket size ${fmtS(I.min)}–${fmtS(I.max)}`);
    if (reasons.length) { pr.status = 'rejected'; pr.reasons = reasons; addLog(`❌ ${I.name} menolak proposal: ${reasons.join('; ')}.`, 'bad'); return; }
    const askPost = pr.amount / pr.pct;
    const fairPost = m.valuation + pr.amount;
    const ratio = askPost / fairPost;
    if (ratio > 2.2) { pr.status = 'rejected'; pr.reasons = [`Valuasi terlalu tinggi: kamu meminta post-money ${fmtS(askPost)}, kami menilai ±${fmtS(fairPost)}`]; addLog(`❌ ${I.name}: valuasi terlalu tinggi.`, 'bad'); return; }
    pr.status = 'offer'; pr.offerExp = S.day + 14;
    if (ratio <= 1.15) { pr.offerPct = pr.pct; pr.note = 'Investor setuju dengan valuasimu.'; }
    else { pr.offerPct = Math.ceil(pr.amount / fairPost * 200) / 200; pr.note = `Investor menawar balik: ${fmtS(pr.amount)} untuk ${pct(pr.offerPct, 1)} saham (valuasi post-money ${fmtS(pr.amount / pr.offerPct)}).`; }
    addLog(`📨 Term sheet dari ${I.name}: ${pr.note}`, 'gold');
    if (window.UI) UI.toast('📨 Term sheet dari ' + I.name);
  } else if (pr.kind === 'loan') {
    const B = BANKS.find(b => b.id === pr.bank);
    const reasons = loanCheck(B, m);
    const max = loanMax(B, m);
    if (pr.amount > max) reasons.push(`Plafon maksimal saat ini ${fmtS(max)}`);
    if (reasons.length) { pr.status = 'rejected'; pr.reasons = reasons; addLog(`❌ ${B.name} menolak pengajuan: ${reasons.join('; ')}.`, 'bad'); return; }
    const rate = rateFor(B), r = rate / 12, n = B.years * 12;
    const monthly = pr.amount * r / (1 - Math.pow(1 + r, -n));
    const prov = pr.amount * 0.01;
    S.loans.push({ name: B.name, bank: B.id, principal: pr.amount, balance: pr.amount, rate, monthly, left: n, day: S.day, kol: 1, secured: !!B.secured, dscrMin: B.secured ? 1.25 : 0 });
    addCash(pr.amount - prov);
    pr.status = 'accepted';
    addLog(`🏦 ${B.name} mencairkan ${fmtS(pr.amount)} (bunga ${pct(rate, 1)}/th sesuai skor kredit ${creditScore()}, provisi 1% ${fmtS(prov)}). Cicilan ${fmtS(monthly)}/bulan selama ${n} bulan.${B.secured ? ' Agunan: aset properti, covenant DSCR ≥ 1,25.' : ''}`, 'gold');
  } else if (pr.kind === 'operator') {
    const T = S.acq.find(a => a.id === pr.tid);
    if (!T || T.status !== 'nego') { pr.status = 'expired'; return; }
    const avgR = m.rating || 4;
    let prob = 0.2 + S.brand / 160 + m.props * 0.05 + (avgR - 4) * 0.3 + (pr.guarantee / T.guarantee - 1) * 1.2;
    if (m.props === 0) prob -= 0.3;
    if (chance(clamp(prob, 0.03, 0.95))) {
      pr.status = 'accepted';
      startOperator(T, pr.guarantee);
    } else {
      pr.status = 'rejected'; T.status = 'open';
      pr.reasons = ['Pemilik belum yakin dengan rekam jejak & jaminan yang ditawarkan'];
      addLog(`❌ Pemilik ${T.name} menolak kerja sama operator. 💡 Naikkan jaminan atau perkuat brand & portofolio dulu.`, 'bad');
    }
  }
}
function loanMax(B, m) {
  const owed = S.loans.filter(l => l.bank === B.id).reduce((a, l) => a + l.balance, 0);
  if (B.max) return Math.max(0, B.max - owed);
  let lim = Math.max(0, m.avgProfit) * B.maxEbitda;
  if (B.secured) lim = Math.min(lim, Math.max(0, collateralValue() - pledged()));
  return Math.max(0, lim);
}

// ---------------------------------------------------------------------
// Aksi pemain
// ---------------------------------------------------------------------
function canAfford(n) { return S.cash >= n; }

function leaseAndBuild(plotId, type, name, concept) {
  const pl = plotById(plotId), d = districtOf(pl.city, pl.district), T = PROP_TYPES[type];
  const lease = pl.size === 'L' ? d.leaseL : d.leaseS;
  const total = lease + T.core;
  if (!canAfford(total)) return { ok: false, msg: `Kas tidak cukup. Butuh ${fmtS(total)}.` };
  addCash(-total);
  const prem = !!(S.plots[plotId] && S.plots[plotId].premium);
  const p = createProperty({ type, city: pl.city, district: pl.district, plotId, name, capex: T.core, concept: type === 'villa' ? (concept || 'excellent') : null });
  S.plots[plotId] = { status: 'leased', leaseYearly: lease, leaseUntil: S.day + 365, propId: p.id, premium: prem || undefined };
  if (prem) p.premium = true;
  initPermits(p, 'new');
  mpPost(`${S.player.name} menyewa lahan di ${d.name} & membangun ${T.name} “${name}”.`);
  addLog(`📝 Sewa lahan ${d.name} ${fmtS(lease)}/tahun & mulai bangun ${T.name} “${name}” (${fmtS(T.core)}, ${T.coreDays} hari).`, 'gold', p.id);
  checkMilestones();
  return { ok: true, p };
}

// Studi kelayakan kasar sebelum membangun (rumus yang sama dengan simulasi, disederhanakan)
function feasibility(type, pl, concept) {
  const d = districtOf(pl.city, pl.district), T = PROP_TYPES[type], fit = locationFit(type, d), city = CITIES[pl.city];
  const lease = pl.size === 'L' ? d.leaseL : d.leaseS, pi = S.priceIndex || 1, wage = 1.8e6 * S.wageIndex;
  const fixed = (650000 + 3e6) * (T.fixedMult || 1) + lease / 12;
  if (T.attraction) {
    const A = T.attraction;
    const vis = (A.rides ? Math.min(WAHANA_RIDES.bianglala.cap, city.tourism * WAHANA_RIDES.bianglala.attract * fit * 0.95) : A.base * (city.tourism / 1300) * fit * fit * 0.95) * 0.95;
    const ops = Math.max(2, Math.ceil(vis * 1.9 / A.perOp));
    const gross = vis * 30.4 * (A.ticket * pi + A.fnb - A.cogs);
    const net = gross - (ops + 2) * wage - T.core * A.maint - fixed;
    const capex = lease + T.core;
    return { attr: true, fit, vis, net, capex, now: capex, n: 0, unit: 0, payback: net > 0 ? capex / net : Infinity, desc: `${ops} ${A.crew.toLowerCase()} + 2 staf` };
  }
  const n = type === 'villa' ? 6 : type === 'resort' ? 20 : Math.round(T.maxRooms * 0.6);
  const fair = clamp(0.8 + 0.2 * fit, 0.7, 1.15) * refADR(d) * T.adrMult * (concept === 'private' ? PRIVATE_POOL.fairMult : 1) * (type === 'resort' ? 1.3 : 1);
  const occ = clamp(d.baseOcc * Math.pow(fit, 1.5) * 0.9, 0.03, 0.8);
  const sold = n * occ * 30.4;
  const staff = type === 'homestay' ? 2 : type === 'hostel' ? 3 + Math.ceil(n / 10) : n <= 8 ? 4 : Math.ceil(n / 3) + 3;
  const net = sold * fair * 0.85 - sold * COGS_PER_NIGHT * Math.max(0.3, T.adrMult) - staff * wage - fixed - (concept === 'private' ? n * PRIVATE_POOL.monthly : 0);
  const unit = Math.round(ROOM_TYPES.standard.build * (T.unitMult || 1)) + (concept === 'private' ? PRIVATE_POOL.build : 0);
  const capex = lease + T.core + n * unit;
  return { attr: false, fit, occ, net, capex, now: lease + T.core, n, unit, payback: net > 0 ? capex / net : Infinity, desc: `${n} ${T.unitWord || 'kamar'} × ${fmtS(fair)}/malam, ${staff} staf` };
}
function unitCost(p, type) { return Math.round(ROOM_TYPES[type].build * (PROP_TYPES[p.type].unitMult || 1)) + (p.concept === 'private' ? PRIVATE_POOL.build : 0); }
function unitDays(p, type) { return Math.max(5, Math.round(ROOM_TYPES[type].days * (PROP_TYPES[p.type].unitDays || 1))); }
function addRoom(p, type) {
  const T = PROP_TYPES[p.type], R = ROOM_TYPES[type];
  if (p.rooms.length >= T.maxRooms) return { ok: false, msg: `Maksimal ${T.maxRooms} ${T.unitWord || 'kamar'} untuk ${T.name}.` };
  const cost = unitCost(p, type);
  if (!canAfford(cost)) return { ok: false, msg: `Kas tidak cukup (${fmtS(cost)}).` };
  addCash(-cost);
  p.roomSeq[type] = (p.roomSeq[type] || 0) + 1;
  const no = R.prefix + p.roomSeq[type];
  p.rooms.push({ no, type, st: 'BUILD', daysLeft: unitDays(p, type), cond: 1, cost, bid: null, cleanQ: 0.95, pool: p.concept === 'private' });
  addLog(`🧱 Mulai bangun ${T.unitWord || 'kamar'} ${no} (${unitName(p, type)}${p.concept === 'private' ? ' + private pool' : ''}) di ${p.name}: ${fmtS(cost)}, ${R.days} hari.`, 'info', p.id);
  return { ok: true };
}
function renovateRoom(p, r) {
  const c = ROOM_TYPES[r.type].build * 0.12;
  if (!canAfford(c)) return { ok: false, msg: 'Kas tidak cukup' };
  if (r.st === 'OC') return { ok: false, msg: 'Kamar sedang terisi' };
  addCash(-c); p.capex += c * 0.5;
  r.cond = 1; r.st = 'OOO'; r.oooUntil = S.day + 5;
  addLog(`🛠️ Renovasi kamar ${r.no} di ${p.name} (${fmtS(c)}, 5 hari).`, 'info', p.id);
  return { ok: true };
}
function buyFacility(p, key) {
  const F = FACILITIES[key];
  let cost = F.cost;
  if (key === 'pool' && p.concept === 'private') return { ok: false, msg: 'Setiap kamar sudah punya private pool.' };
  if (key === 'pool' && p.type !== 'villa') cost *= 2;
  if (!canAfford(cost)) return { ok: false, msg: 'Kas tidak cukup' };
  addCash(-cost); p.capex += cost; p.facilities[key] = true;
  addLog(`${F.icon} ${F.name} dipasang di ${p.name} (${fmtS(cost)}).`, 'info', p.id);
  return { ok: true };
}
function hireStaff(p, role, level) {
  const s = { id: 'E' + (S.seq++), name: personName(chance(0.5) ? 'F' : 'M'), role, level, morale: SALARY_LEVELS[level].morale + ri(-5, 5), hired: S.day };
  p.staff.push(s);
  addCash(-300000);
  addLog(`👋 ${s.name} bergabung sebagai ${STAFF_ROLES[role].name} di ${p.name} (${SALARY_LEVELS[level].name}, ${fmtS(salaryOf(s))}/bulan).`, 'info', p.id);
  return s;
}
function fireStaff(p, sid) {
  const s = p.staff.find(x => x.id === sid);
  if (!s) return;
  const sev = salaryOf(s);
  addCash(-sev);
  p.staff = p.staff.filter(x => x !== s);
  for (const o of p.staff) o.morale = Math.max(5, o.morale - 3);
  addLog(`👋 ${s.name} diberhentikan dari ${p.name}. Pesangon ${fmtS(sev)}.`, 'warn', p.id);
}
function addRide(p, key) {
  const R = WAHANA_RIDES[key];
  if (p.wahana.rides.includes(key)) return { ok: false, msg: 'Sudah ada' };
  if (!canAfford(R.cost)) return { ok: false, msg: 'Kas tidak cukup' };
  addCash(-R.cost); p.capex += R.cost; p.wahana.rides.push(key);
  addLog(`${R.icon} ${R.name} dibangun di ${p.name} (${fmtS(R.cost)}).`, 'info', p.id);
  return { ok: true };
}

// manual front desk & housekeeping oleh pemain
function manualCheckIn(p, bid) {
  const b = p.bookings.find(x => x.id === bid);
  if (!b || b.st !== 'R' || b.arr !== S.day) return { ok: false };
  const hasVC = p.rooms.some(r => r.st === 'VC');
  if (!hasVC) return { ok: false, msg: 'Belum ada kamar bersih (VC). Bersihkan kamar VD dulu!' };
  checkIn(p, b, true);
  return { ok: true };
}
function manualCheckOut(p, bid) {
  const b = p.bookings.find(x => x.id === bid);
  if (!b || b.st !== 'I') return { ok: false };
  checkOut(p, b, true);
  p.bookings = p.bookings.filter(x => x !== b);
  return { ok: true };
}
function manualClean(p, no) {
  if (p.manualDay !== S.day) { p.manualDay = S.day; p.manualClean = 0; }
  if (p.manualClean >= 4) return { ok: false, msg: 'Kamu sudah membersihkan 4 kamar hari ini — capek! Rekrut housekeeping.' };
  const r = p.rooms.find(x => x.no === no);
  if (!r || r.st !== 'VD') return { ok: false };
  r.st = 'VC'; r.cleanQ = 0.85; p.manualClean++;
  return { ok: true };
}

// kota
function unlockCity(cid) {
  const C = CITIES[cid];
  const n = S.props.filter(isOperating).length;
  if (n < C.needProps) return { ok: false, msg: `Butuh minimal ${C.needProps} properti beroperasi.` };
  if (!canAfford(C.unlockCost)) return { ok: false, msg: 'Kas tidak cukup' };
  addCash(-C.unlockCost);
  S.unlocked[cid] = true;
  initCityPlots(cid);
  mpPost(`${S.player.name} ekspansi ke ${C.name}!`);
  addLog(`🗺️ Ekspansi ke ${C.name}! Studi pasar, perizinan & tim lokal: ${fmtS(C.unlockCost)}.`, 'gold');
  checkMilestones();
  return { ok: true };
}

// akuisisi
function buyTarget(tid) {
  const T = S.acq.find(a => a.id === tid);
  const rebrand = T.rooms * 5e6;
  if (!canAfford(T.price + rebrand)) return { ok: false, msg: `Kas tidak cukup (${fmtS(T.price + rebrand)}).` };
  addCash(-(T.price + rebrand));
  const p = takeOver(T, 'bought');
  p.capex = T.price + rebrand;
  mpPost(`${S.player.name} membeli ${T.name} di ${districtOf(T.city, T.district).name}.`);
  addLog(`🏢 ${T.name} dibeli ${fmtS(T.price)} + rebranding ${fmtS(rebrand)} → kini “${p.name}”.`, 'gold', p.id);
  return { ok: true, p };
}
function proposeOperator(tid, mult) {
  const T = S.acq.find(a => a.id === tid);
  if (T.status !== 'open') return { ok: false, msg: 'Sedang negosiasi' };
  T.status = 'nego';
  const g = Math.round(T.guarantee * mult / 1e5) * 1e5;
  S.proposals.push({ id: 'PR' + (S.seq++), kind: 'operator', tid, guarantee: g, due: S.day + 14, status: 'pending', title: 'Operator ' + T.name, made: S.day });
  addLog(`📨 Proposal kerja sama operator dikirim ke pemilik ${T.name} (jaminan ${fmtS(g)}/bulan). Jawaban ±14 hari.`, 'info');
  return { ok: true };
}
function startOperator(T, guarantee) {
  const rebrand = T.rooms * 4e6;
  addCash(-rebrand);
  const p = takeOver(T, 'operator');
  p.owner = { name: 'Pemilik ' + T.name, guarantee, until: S.day + 365 * T.years, sat: 65 };
  p.capex = 0;
  mpPost(`${S.player.name} kini mengelola ${T.name} sebagai operator.`);
  addLog(`🤝 Pemilik ${T.name} setuju! Loonars menjadi operator (70% pemilik / 30% Loonars, jaminan ${fmtS(guarantee)}/bulan). Rebranding ${fmtS(rebrand)}.`, 'gold', p.id);
  checkMilestones();
}
function takeOver(T, mode) {
  const d = districtOf(T.city, T.district);
  const type = T.kind === 'Villa' && T.rooms <= 10 ? 'villa' : 'hotel';
  const p = createProperty({ type, city: T.city, district: T.district, plotId: T.plotId, name: 'Loonars ' + d.name + ' (eks ' + T.name.split(' ').slice(-2).join(' ') + ')', mode });
  p.coreDaysLeft = 0;
  initPermits(p, 'existing');
  if (mode === 'operator') for (const k of permitsNeeded(p)) p.permits[k] = { st: 'ok' };   // izin milik pemilik properti
  for (let i = 0; i < T.rooms; i++) {
    const type2 = i < Math.ceil(T.rooms * 0.7) ? 'standard' : 'deluxe';
    p.roomSeq[type2] = (p.roomSeq[type2] || 0) + 1;
    p.rooms.push({ no: ROOM_TYPES[type2].prefix + p.roomSeq[type2], type: type2, st: 'VC', cond: T.cond, cost: mode === 'operator' ? 0 : T.price / T.rooms, bid: null, cleanQ: 0.8 });
  }
  p.prices.standard = Math.round(refADR(d) * 0.9 / 5000) * 5000;
  p.prices.deluxe = Math.round(refADR(d) * 1.2 / 5000) * 5000;
  p.channels.traveloka = true; p.channels.agoda = true;
  p.ratingSum = T.rating * 15; p.ratingCount = 15;
  for (const [role, n] of [['hk', Math.ceil(T.rooms / 8)], ['resepsionis', 2], ['security', 1]])
    for (let i = 0; i < n; i++) p.staff.push({ id: 'E' + (S.seq++), name: personName(chance(0.5) ? 'F' : 'M'), role, level: 'hemat', morale: 45, hired: S.day });
  S.plots[T.plotId] = { status: mode === 'operator' ? 'operated' : 'owned', propId: p.id };
  T.status = 'taken';
  S.acq = S.acq.filter(a => a.id !== T.id);
  return p;
}
function refreshAcqMarket() {
  for (const cid in S.unlocked) {
    const open = S.acq.filter(a => a.city === cid && a.status !== 'taken').length;
    if (open >= 3) continue;
    const m = genCityMap(cid);
    const free = m.plots.filter(pl => pl.size === 'S' && S.plots[pl.id] && S.plots[pl.id].status === 'available');
    if (free.length < 2) continue;
    const pl = pick(free);
    S.plots[pl.id] = { status: 'thirdparty' };
    const T = makeAcqTarget(pl);
    addLog(`🏷️ Peluang baru: ${T.name} di ${districtOf(cid, pl.district).name} (${T.rooms} kamar) terbuka untuk dibeli / dikelola.`, 'info');
  }
}

// pendanaan
function proposeEquity(invId, amount, pctv) {
  const I = INVESTORS.find(x => x.id === invId);
  if (S.proposals.some(p => p.kind === 'equity' && p.inv === invId && (p.status === 'pending' || p.status === 'offer'))) return { ok: false, msg: 'Masih ada proposal aktif ke investor ini.' };
  S.proposals.push({ id: 'PR' + (S.seq++), kind: 'equity', inv: invId, amount, pct: pctv, due: S.day + ri(10, 21), status: 'pending', title: 'Investasi ' + I.name, made: S.day });
  addCash(-5e6);
  addLog(`📨 Pitch deck dikirim ke ${I.name}: ${fmtS(amount)} untuk ${pct(pctv, 1)} saham. Due diligence 10–21 hari (biaya legal & data room Rp 5 jt).`, 'info');
  return { ok: true };
}
function acceptOffer(prId) {
  const pr = S.proposals.find(x => x.id === prId);
  if (!pr || pr.status !== 'offer') return;
  const I = INVESTORS.find(x => x.id === pr.inv);
  for (const e of S.equity) e.pct *= (1 - pr.offerPct);
  S.equity.push({ name: I.name, pct: pr.offerPct, amount: pr.amount, day: S.day });
  S.ownership *= (1 - pr.offerPct);
  addCash(pr.amount);
  pr.status = 'accepted';
  addLog(`✍️ Term sheet ditandatangani: ${I.name} masuk ${fmtS(pr.amount)} untuk ${pct(pr.offerPct, 1)}. Kepemilikanmu kini ${pct(S.ownership, 1)}.`, 'gold');
}
function declineOffer(prId) { const pr = S.proposals.find(x => x.id === prId); if (pr) pr.status = 'declined'; }
function applyLoan(bankId, amount) {
  const B = BANKS.find(b => b.id === bankId);
  if (S.proposals.some(p => p.kind === 'loan' && p.bank === bankId && p.status === 'pending')) return { ok: false, msg: 'Pengajuan masih diproses.' };
  S.proposals.push({ id: 'PR' + (S.seq++), kind: 'loan', bank: bankId, amount, due: S.day + 7, status: 'pending', title: 'Pinjaman ' + B.name, made: S.day });
  addLog(`🏦 Pengajuan ${fmtS(amount)} ke ${B.name} diproses (±7 hari, analisa kredit).`, 'info');
  return { ok: true };
}

// ---------------------------------------------------------------------
// Event acak & kalender
// ---------------------------------------------------------------------
function addEvent(e) { S.events.push(e); }

function calendarEvents(d) {
  const dt = dateOf(d), m = dt.getUTCMonth(), dd = dt.getUTCDate();
  if (S.unlocked.jogja) {
    if (m === 5 && dd === 10) { addEvent({ scope: 'city', key: 'jogja', mult: 1.15, from: d, to: d + 40, label: 'ARTJOG' }); addLog('🎨 ARTJOG dimulai — wisatawan seni ramai ke Jogja (+15% permintaan, 40 hari).', 'info'); }
    if (m === 6 && dd === 1) { addEvent({ scope: 'city', key: 'jogja', mult: 1.3, from: d + 2, to: d + 4, label: 'Prambanan Jazz' }); addLog('🎷 Prambanan Jazz Festival minggu ini (+30% permintaan 3 hari).', 'info'); }
    if (m === 3 && dd === 20) { addEvent({ scope: 'city', key: 'jogja', mult: 1.2, from: d + 5, to: d + 7, label: 'Jogja Marathon' }); addLog('🏃 Jogja Marathon akhir pekan depan (+20%).', 'info'); }
  }
  if (S.unlocked.bali && m === 2 && dd === 1) { addEvent({ scope: 'city', key: 'bali', mult: 0.15, from: d + 6, to: d + 6, label: 'Nyepi' }); addLog('🕯️ Hari Raya Nyepi minggu depan — Bali sunyi 24 jam, bandara tutup.', 'info'); }
}

function randomEvents(d) {
  const op = S.props.filter(p => isOperating(p) && !isAttr(p));
  if (!op.length) return;
  if (!chance(1 / 9)) return;
  const p = pick(op);
  const d0 = districtOf(p.city, p.district);
  const roll = wpick([['kompetitor', 2], ['otasale', p.channels.traveloka ? 3 : 0], ['influencer', 2], ['listrik', p.genset ? 0 : 2], ['izin', p.licensed ? 0 : 2],
    ['gaji', p.staff.length >= 3 ? 2 : 0], ['mice', 2], ['viral', staffCount(p, 'marketing') ? 2 : 0.3], ['merapi', d0.risk === 'merapi' ? 0.6 : 0], ['hujan', 1]]);
  const mk = (title, text, options, data = {}) => {
    const dec = { id: 'D' + (S.seq++), kind: 'event', eid: roll, propId: p.id, title, text, options, data, exp: d + 2 };
    if (S.decisions.length >= 5) { applyEventChoice(dec, options.length - 1, true); return; }
    S.decisions.push(dec);
    if (window.UI) UI.onDecision(dec);
  };
  switch (roll) {
    case 'kompetitor': mk('🏨 Kompetitor baru — ' + d0.name, `Villa baru berkonsep serupa dibuka di ${d0.name} dengan harga promo. Permintaan di ${p.name} diperkirakan turun.`,
      [{ t: 'Turunkan harga 10% selama 2 bulan', lesson: 'Perang harga menjaga okupansi tapi menggerus ADR.' },
       { t: 'Tingkatkan layanan: bonus staf Rp 3 jt & welcome drink', lesson: 'Diferensiasi layanan lebih tahan lama daripada perang harga.' },
       { t: 'Abaikan', lesson: 'Kompetitor menggerus pasar sementara.' }]); break;
    case 'otasale': mk('🛫 Undangan Traveloka EPIC Sale', `Traveloka mengundang ${p.name} ikut kampanye diskon: harga −15% (ditanggung properti), visibilitas +40% selama 14 hari.`,
      [{ t: 'Ikut kampanye', lesson: 'Kampanye OTA efektif mengisi low season — hitung apakah volume menutup diskon.' }, { t: 'Tidak ikut', lesson: 'Tetap jaga ADR.' }]); break;
    case 'influencer': mk('📸 Influencer minta staycation gratis', `Travel influencer (320 rb followers) minta menginap gratis 2 malam di ${p.name} untuk konten.`,
      [{ t: 'Terima (1 kamar 2 malam gratis)', lesson: 'Barter dengan influencer: murah, tapi hasilnya tidak pasti.' }, { t: 'Tolak dengan sopan', lesson: 'Pilih influencer yang audiensnya cocok dengan target tamu.' }]); break;
    case 'listrik': mk('⚡ Pemadaman listrik PLN', `Listrik di area ${d0.name} padam 6 jam malam ini. Tamu ${p.name} mulai mengeluh.`,
      [{ t: 'Beli genset Rp 35 jt (mencegah ke depan)', lesson: 'Genset = investasi kenyamanan tamu & keamanan operasional.' },
       { t: 'Sewa genset darurat Rp 2,5 jt', lesson: 'Solusi cepat, tapi akan terulang.' },
       { t: 'Bagikan lilin & minta maaf', lesson: 'Tamu kecewa → ulasan buruk.' }]); break;
    case 'izin': mk('📋 Pemeriksaan perizinan usaha', `Dinas melakukan pemeriksaan perizinan ${p.name}: NIB (OSS), PBG, Sertifikat Laik Fungsi & TDUP. Perizinanmu belum lengkap.`,
      [{ t: 'Urus lengkap via konsultan (Rp 15 jt)', lesson: 'Izin lengkap = aman beroperasi, syarat kerja sama investor & bank.' },
       { t: 'Ambil risiko', lesson: 'Risiko denda & penyegelan sementara.' }]); break;
    case 'gaji': mk('💼 Staf minta kenaikan gaji', `Staf ${p.name} meminta kenaikan gaji karena beban kerja bertambah.`,
      [{ t: 'Naikkan ke level UMK/Premium', lesson: 'Staf yang dihargai = layanan bagus = rating naik.' }, { t: 'Tolak', lesson: 'Moral turun, risiko resign.' }]); break;
    case 'mice': {
      const rooms = Math.min(6, sellableRooms(p).length);
      const t = d + ri(10, 25);
      mk('🏢 Permintaan rombongan kantor (MICE)', `Sebuah BUMN ingin booking ${rooms} kamar di ${p.name} untuk 2 malam (${fmtDate(t)}) dengan diskon korporat 25%.`,
        [{ t: 'Terima rombongan (diskon 25%)', lesson: 'Group booking mengisi banyak kamar sekaligus — cocok untuk hari kerja.' }, { t: 'Tolak', lesson: 'Diskon besar di tanggal ramai bisa merugikan.' }], { rooms, t });
      break;
    }
    case 'viral': addEvent({ scope: 'prop', key: p.id, mult: 1.35, from: d, to: d + 21, label: 'Viral di TikTok' });
      addLog(`📱 Konten ${p.name} viral di TikTok! Permintaan +35% selama 3 minggu.`, 'gold', p.id); break;
    case 'merapi': addEvent({ scope: 'district', key: p.city + ':' + p.district, mult: 0.5, from: d, to: d + 30, label: 'Status Merapi Siaga' });
      addLog(`🌋 Status Gunung Merapi naik menjadi Siaga. Permintaan di ${d0.name} turun 50% selama 30 hari. 💡 Diversifikasi lokasi mengurangi risiko bencana.`, 'bad', p.id); break;
    case 'hujan': {
      const r = pick(sellableRooms(p)); if (r) r.cond = Math.max(0.3, r.cond - 0.25);
      addLog(`🌧️ Hujan deras & angin di ${d0.name}: atap kamar ${r ? r.no : ''} di ${p.name} bocor (kondisi turun).`, 'warn', p.id); break;
    }
  }
}

function applyEventChoice(dec, idx, auto) {
  const p = P(dec.propId);
  if (!p) return;
  const o = dec.options[idx] || dec.options[dec.options.length - 1];
  const d = S.day;
  const ev = dec.eid;
  let note = '';
  if (ev === 'kompetitor') {
    if (idx === 0) { addEvent({ scope: 'prop', key: p.id, mult: 1.0, priceMod: 0.9, from: d, to: d + 60, label: 'Diskon lawan kompetitor' }); addEvent({ scope: 'district', key: p.city + ':' + p.district, mult: 0.92, from: d, to: d + 90, label: 'Kompetitor baru' }); }
    else if (idx === 1) { addCash(-3e6); p.ledger.misc += 3e6; for (const s of p.staff) s.morale = Math.min(100, s.morale + 10); addEvent({ scope: 'district', key: p.city + ':' + p.district, mult: 0.95, from: d, to: d + 90, label: 'Kompetitor baru' }); }
    else addEvent({ scope: 'district', key: p.city + ':' + p.district, mult: 0.88, from: d, to: d + 90, label: 'Kompetitor baru' });
  } else if (ev === 'otasale') {
    if (idx === 0) addEvent({ scope: 'prop', key: p.id, mult: 1.4, priceMod: 0.85, from: d, to: d + 14, label: 'EPIC Sale' });
  } else if (ev === 'influencer') {
    if (idx === 0) {
      const t = d + 3;
      if (canBook(p, 'standard', t, 2)) addBooking(p, { name: 'Influencer @jalanjalanmulu', origin: 'Jakarta', foreign: false, seg: 'pasangan' }, 'investor', 'standard', t, 2, { rate: 0, inv: true, noCancel: true });
      if (chance(0.6)) { addEvent({ scope: 'prop', key: p.id, mult: 1.25, from: d + 5, to: d + 25, label: 'Konten influencer' }); note = ' Kontennya ramai! Permintaan +25% 3 minggu.'; }
      else note = ' Kontennya kurang menjangkau target tamu.';
    }
  } else if (ev === 'listrik') {
    const inh = p.bookings.filter(b => b.st === 'I');
    if (idx === 0) { addCash(-35e6); p.capex += 35e6; p.genset = true; }
    else if (idx === 1) { addCash(-2.5e6); p.ledger.misc += 2.5e6; }
    else for (const b of inh) b.adj -= 0.45;
  } else if (ev === 'izin') {
    if (idx === 0) { addCash(-15e6); p.ledger.misc += 15e6; p.licensed = true; }
    else if (chance(0.55)) { addCash(-50e6); p.ledger.misc += 50e6; S.brand = clamp(S.brand - 3, 0, 100); note = ' Terkena denda Rp 50 jt!'; }
    else note = ' Kali ini lolos — tapi risikonya tetap ada.';
  } else if (ev === 'gaji') {
    if (idx === 0) for (const s of p.staff) { if (s.level === 'hemat') s.level = 'standar'; else if (s.level === 'standar' && chance(0.5)) s.level = 'premium'; s.morale = Math.min(100, s.morale + 15); }
    else for (const s of p.staff) s.morale = Math.max(5, s.morale - 15);
  } else if (ev === 'mice') {
    if (idx === 0) {
      const { rooms, t } = dec.data;
      let ok = 0;
      for (let i = 0; i < rooms; i++) {
        const type = Object.keys(ROOM_TYPES).find(k => canBook(p, k, t, 2));
        if (!type) break;
        const rate = Math.round(avgRate(p, type, t, 2) * 0.75);
        addBooking(p, { name: 'Rombongan BUMN #' + (i + 1), origin: 'Jakarta', foreign: false, seg: 'bisnis' }, 'direct', type, t, 2, { rate, noCancel: true });
        ok++;
      }
      note = ` ${ok} kamar terkunci untuk rombongan.`;
    }
  }
  addLog(`${auto ? '🤖 ' : '✅ '}${dec.title}: “${o.t}”.${note} 💡 ${o.lesson}`, 'info', p.id);
}

// ---------------------------------------------------------------------
// Satu hari permainan
// ---------------------------------------------------------------------
function simDay() {
  if (S.gameOver) return;
  const d = S.day;
  expireDecisions(d);
  calendarEvents(d);
  for (const p of S.props.slice()) simProperty(p, d);
  simCompany(d);
  corpDaily(d);
  randomEvents(d);
  S.day++;
  if (dateOf(S.day).getUTCDate() === 1) closeMonth(S.day);
}
