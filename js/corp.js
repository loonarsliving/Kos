// =====================================================================
// Korporasi: perizinan, pajak, kredit bank, tata kelola, IPO & bursa.
// Aturan disederhanakan dari praktik Indonesia (OSS/PBG/SLF, PB1, PPh,
// SLIK OJK, Peraturan Pencatatan BEI & OJK) agar bisa dimainkan.
// =====================================================================

// ---------- Perizinan ----------
const PERMITS = {
  nib:    { name: 'NIB & KBLI (OSS)', icon: '🪪', fixed: 0, days: 3, desc: 'Nomor Induk Berusaha dari sistem OSS. Gratis, syarat semua izin lain.' },
  pbg:    { name: 'PBG (dulu IMB)', icon: '📐', rate: 0.006, min: 5e6, days: 30, need: ['nib'], desc: 'Persetujuan Bangunan Gedung. Wajib SEBELUM membangun — tanpa PBG proyek bisa disegel.' },
  slf:    { name: 'SLF — Sertifikat Laik Fungsi', icon: '🏢', rate: 0.002, min: 5e6, days: 21, need: ['pbg'], afterBuild: true, desc: 'Bangunan dinyatakan aman dipakai. Wajib sebelum beroperasi.' },
  sertif: { name: 'Sertifikat Standar Usaha Pariwisata', icon: '🏅', fixed: 12e6, days: 30, need: ['nib'], desc: 'Sertifikasi usaha pariwisata (termasuk CHSE: kebersihan, kesehatan, keamanan, lingkungan).' },
  slhs:   { name: 'Sertifikat Laik Higiene Sanitasi', icon: '🧼', fixed: 3e6, days: 14, need: ['nib'], food: true, desc: 'Wajib untuk dapur yang menjual makanan & minuman (cafe, sarapan, beach club).' },
  amdal:  { name: 'Dokumen lingkungan (UKL-UPL)', icon: '🌿', fixed: 80e6, days: 60, need: ['nib'], big: true, desc: 'Wajib untuk usaha besar: resort, wahana, beach club.' },
};
const BIG_TYPES = ['resort', 'wahana', 'beachclub'];
function permitsNeeded(p) {
  const food = p.type === 'cafe' || p.type === 'beachclub' || p.type === 'resort' || (p.facilities && (p.facilities.cafe || p.facilities.breakfast));
  return Object.keys(PERMITS).filter(k => (!PERMITS[k].food || food) && (!PERMITS[k].big || BIG_TYPES.includes(p.type)));
}
function permitCost(p, k) {
  const K = PERMITS[k], core = PROP_TYPES[p.type].core || 150e6;
  return Math.round(K.fixed != null ? K.fixed : Math.max(K.min, core * K.rate));
}
function permitOk(p, k) { return p.permits && p.permits[k] && p.permits[k].st === 'ok'; }
function permitMissing(p, stage) {
  // stage: 'build' (sebelum membangun) | 'operate' (sebelum beroperasi)
  return permitsNeeded(p).filter(k => !permitOk(p, k) && (stage === 'operate' || !PERMITS[k].afterBuild) && !(stage === 'build' && k !== 'pbg' && k !== 'nib'));
}
function startPermit(p, k, viaConsultant) {
  p.permits = p.permits || {};
  const K = PERMITS[k], cur = p.permits[k];
  if (cur && (cur.st === 'ok' || cur.st === 'proses')) return { ok: false, msg: 'Sudah diurus' };
  const miss = (K.need || []).filter(x => !permitOk(p, x));
  if (miss.length) return { ok: false, msg: 'Butuh ' + miss.map(x => PERMITS[x].name).join(', ') + ' dulu' };
  if (K.afterBuild && p.coreDaysLeft > 0) return { ok: false, msg: 'SLF diurus setelah bangunan selesai' };
  const cost = Math.round(permitCost(p, k) * (viaConsultant ? 1.35 : 1) + (viaConsultant ? 3e6 : 0));
  if (!canAfford(cost)) return { ok: false, msg: 'Kas tidak cukup' };
  addCash(-cost); if (p.ledger) p.ledger.misc += cost;
  const days = Math.max(1, Math.round(K.days * (viaConsultant ? 0.5 : 1)));
  p.permits[k] = { st: 'proses', done: S.day + days, via: !!viaConsultant };
  addLog(`${K.icon} Pengurusan ${K.name} untuk ${p.name} dimulai${cost ? ' (' + fmtS(cost) + ')' : ''} — selesai ±${days} hari${viaConsultant ? ' lewat konsultan' : ''}.`, 'info', p.id);
  return { ok: true };
}
function startAllPermits(p) {
  let n = 0, last = null;
  for (let pass = 0; pass < 3; pass++) for (const k of permitsNeeded(p)) { const r = startPermit(p, k, true); if (r.ok) n++; else last = r.msg; }
  return n ? { ok: true } : { ok: false, msg: last || 'Tidak ada izin yang bisa diurus sekarang' };
}
function permitsDaily(p, d) {
  if (!p.permits) return;
  for (const k in p.permits) {
    const x = p.permits[k];
    if (x.st === 'proses' && d >= x.done) {
      // OSS/dinas kadang minta revisi dokumen
      if (!x.rev && chance(x.via ? 0.08 : 0.22)) { x.rev = true; x.done = d + Math.ceil(PERMITS[k].days * 0.4); addLog(`📝 Dinas meminta revisi dokumen ${PERMITS[k].name} untuk ${p.name}. Selesai mundur ±${x.done - d} hari.`, 'warn', p.id); continue; }
      x.st = 'ok'; x.at = d;
      addLog(`✅ ${PERMITS[k].icon} ${PERMITS[k].name} untuk ${p.name} terbit.`, 'good', p.id);
      // izin berikutnya otomatis diantrekan bila lewat konsultan
      if (x.via) for (const k2 of permitsNeeded(p)) if (!p.permits[k2] && (PERMITS[k2].need || []).includes(k)) startPermit(p, k2, true);
    }
  }
}
// Pembangunan tanpa PBG berisiko disegel; operasi tanpa izin berisiko ditindak.
function permitEnforceDaily(p, d) {
  if ((p.permitGrace || 0) > d) return;
  if (p.coreDaysLeft > 0 && !permitOk(p, 'pbg') && !(p.haltUntil > d) && chance(1 / 90)) {
    p.haltUntil = d + 14; const fine = 25e6; addCash(-fine); if (p.ledger) p.ledger.misc += fine;
    addLog(`🚧 Satpol PP menyegel proyek ${p.name}: membangun tanpa PBG. Denda ${fmtS(fine)}, pembangunan berhenti 14 hari. 💡 Urus PBG di tab Izin.`, 'bad', p.id);
    if (window.UI) UI.toast('🚧 Proyek ' + esc(p.name) + ' disegel!');
  }
}
function permitInspectMonthly(p) {
  if (p.mode === 'operator' || p.coreDaysLeft > 0 || !isOperating(p) || (p.permitGrace || 0) > S.day) return;
  const miss = permitMissing(p, 'operate');
  if (!miss.length || !chance(Math.min(0.6, 0.12 * miss.length))) return;
  p.warnings = (p.warnings || 0) + 1;
  if (p.warnings >= 2) {
    p.sealedUntil = S.day + 14; const fine = 50e6 * (BIG_TYPES.includes(p.type) ? 2 : 1); addCash(-fine);
    addLog(`⛔ ${p.name} DISEGEL 14 hari oleh dinas (izin belum lengkap: ${miss.map(k => PERMITS[k].name).join(', ')}). Denda ${fmtS(fine)}. Tamu & pengunjung tidak bisa dilayani.`, 'bad', p.id);
    if (window.UI) UI.toast('⛔ ' + esc(p.name) + ' disegel dinas!');
  } else {
    addLog(`📋 Inspeksi dinas di ${p.name}: izin belum lengkap (${miss.map(k => PERMITS[k].name).join(', ')}). Surat teguran pertama — berikutnya bisa disegel.`, 'warn', p.id);
  }
}

// ---------- Pajak ----------
const TAX = { pb1: 0.10, pph: 0.22, umkmRate: 0.005, umkmLimit: 4.8e9, umkmYears: 4, latePenalty: 0.02 };
function taxRegime() {
  const age = (S.day - (S.founded || 0)) / 365;
  const last12 = S.reports.slice(-12).reduce((a, r) => a + r.gross, 0);
  return age < TAX.umkmYears && last12 <= TAX.umkmLimit ? 'umkm' : 'umum';
}
// dipanggil di closeMonth setelah laporan perusahaan dihitung
function taxMonthly(co, d) {
  const T = S.tax;
  // PB1 10%: harga jual sudah termasuk pajak, disetor ke Pemda
  const pb1 = Math.round(co.gross * TAX.pb1 / (1 + TAX.pb1));
  const regime = taxRegime();
  let pph = 0;
  if (regime === 'umkm') pph = Math.round(co.gross * TAX.umkmRate);
  else pph = Math.round(T.lastYearTax / 12);                 // angsuran PPh 25
  co.pb1 = pb1; co.pph = pph; co.taxRegime = regime;
  co.profitBT = co.profit - pb1;                              // PB1 biaya; PPh dari laba
  T.year[co.month.slice(0, 4)] = (T.year[co.month.slice(0, 4)] || 0) + co.profitBT;
  if (regime === 'umum') T.prepaid += pph;
  const due = pb1 + pph + T.arrears * (1 + TAX.latePenalty);
  if (S.cash >= due) {
    addCash(-due);
    if (T.arrears) addLog(`🧾 Tunggakan pajak ${fmtS(T.arrears)} + denda lunas.`, 'good');
    T.arrears = 0; T.onTime++;
    T.compliance = Math.min(100, T.compliance + 2);
  } else {
    T.arrears = Math.round(due); T.late++;
    T.compliance = Math.max(0, T.compliance - 12);
    addLog(`⚠️ Pajak bulan ${monthLabel(co.month)} (${fmtS(pb1 + pph)}) belum disetor — kas kurang. Denda 2%/bulan & kepatuhan pajak turun.`, 'bad');
  }
  co.profit = co.profitBT - pph;
  co.taxPaid = pb1 + pph;
  // SPT Tahunan (tutup April): PPh badan 22% atas laba tahun lalu dikurangi kompensasi rugi
  if (co.month.endsWith('-04')) annualTax(String(+co.month.slice(0, 4) - 1));
  // pemeriksaan pajak bila tidak patuh
  if (T.compliance < 70 && chance(0.15)) {
    const fine = Math.round(Math.max(25e6, T.arrears * 2));
    addCash(-fine); T.compliance = Math.max(0, T.compliance - 10);
    addLog(`🔍 Pemeriksaan pajak oleh KPP: sanksi administrasi ${fmtS(fine)}. 💡 Setor pajak tepat waktu agar kepatuhan naik.`, 'bad');
  }
}
function annualTax(year) {
  const T = S.tax;
  if (T.filed[year] || T.year[year] == null) return;
  T.filed[year] = true;
  const yRegime = S.reports.filter(r => r.month.startsWith(year)).some(r => r.taxRegime === 'umum') ? 'umum' : 'umkm';
  if (yRegime === 'umkm') { T.lastYearTax = 0; addLog(`🧾 SPT Tahunan ${year}: PPh final UMKM 0,5% sudah dibayar tiap bulan — tidak ada kurang bayar.`, 'info'); return; }
  let base = T.year[year] - T.lossCarry;
  if (base < 0) { T.lossCarry = -base; base = 0; } else T.lossCarry = 0;
  const tax = Math.round(base * TAX.pph);
  const diff = tax - T.prepaid;
  T.prepaid = 0; T.lastYearTax = tax;
  if (diff > 0) {
    if (S.cash >= diff) { addCash(-diff); addLog(`🧾 SPT Tahunan ${year}: PPh badan 22% = ${fmtS(tax)}. Kurang bayar ${fmtS(diff)} disetor.`, 'warn'); }
    else { T.arrears += diff; T.compliance = Math.max(0, T.compliance - 15); addLog(`⚠️ SPT Tahunan ${year}: kurang bayar ${fmtS(diff)} belum disetor (kas kurang).`, 'bad'); }
  } else if (diff < 0) {
    addCash(-diff); addLog(`🧾 SPT Tahunan ${year}: lebih bayar ${fmtS(-diff)} dikembalikan (restitusi) setelah pemeriksaan.`, 'good');
  } else addLog(`🧾 SPT Tahunan ${year}: nihil.`, 'info');
  if (T.lossCarry) addLog(`📉 Rugi fiskal ${fmtS(T.lossCarry)} bisa dikompensasikan ke tahun berikutnya (maks. 5 tahun).`, 'info');
}

// ---------- Kredit bank ----------
const KOL = ['', 'Lancar', 'Dalam perhatian khusus', 'Kurang lancar', 'Diragukan', 'Macet'];
function creditScore() { return Math.round(S.credit.score); }
function worstKol() { return S.loans.reduce((a, l) => Math.max(a, l.kol || 1), 1); }
function collateralValue() {
  let v = 0;
  for (const p of S.props) {
    if (p.mode === 'operator') continue;
    const st = S.plots[p.plotId] || {};
    const inv = p.investors.reduce((a, i) => a + i.units, 0) / Math.max(1, p.rooms.length);
    const bld = (p.capex + p.rooms.reduce((a, r) => a + r.cost, 0) * (1 - inv)) * (permitOk(p, 'pbg') ? 1 : 0.5);
    v += bld * (st.status === 'owned' ? 0.7 : 0.5);   // bangunan di lahan sewa dinilai lebih rendah
  }
  return v;
}
function pledged() { return S.loans.reduce((a, l) => a + (l.secured ? l.balance : 0), 0); }
function rateFor(B) { return B.rate + Math.max(0, (720 - creditScore())) / 4000 + (S.credit.covenantFlag ? 0.02 : 0); }
function loansMonthly(co) {
  for (const l of S.loans) {
    const r = (l.rate + (l.penalty || 0)) / 12, interest = l.balance * r;
    const pay = l.monthly + (l.arrears || 0);
    if (S.cash >= pay) {
      addCash(-pay);
      const principal = Math.min(l.balance, l.monthly - interest + (l.arrears || 0));
      l.balance -= principal; l.left--; l.arrears = 0; l.missed = 0;
      if (l.kol > 1) { l.kol = 1; addLog(`🏦 Tunggakan ${l.name} lunas — kolektabilitas kembali Lancar.`, 'good'); }
      S.credit.score = Math.min(850, S.credit.score + 4);
      co.loanPay += pay; co.interest += interest;
    } else {
      l.arrears = (l.arrears || 0) + l.monthly; l.missed = (l.missed || 0) + 1;
      l.balance += interest; co.interest += interest;
      l.kol = l.missed >= 6 ? 5 : l.missed >= 4 ? 4 : l.missed >= 2 ? 3 : 2;
      S.credit.score = Math.max(300, S.credit.score - 45 * l.missed);
      addLog(`🚨 Cicilan ${l.name} ${fmtS(l.monthly)} GAGAL dibayar (kas kurang). Kolektabilitas: ${KOL[l.kol]}. Tercatat di SLIK OJK.`, 'bad');
      if (l.kol === 5) seizeCollateral(l);
    }
  }
  S.loans = S.loans.filter(l => l.balance > 1 && (l.left > 0 || l.arrears > 0));
  // riwayat usaha yang sehat (pajak patuh, tanpa tunggakan) pelan-pelan menaikkan skor
  if (worstKol() <= 1 && S.tax.compliance >= 90 && S.credit.score < 700) S.credit.score += 1.5;
  // covenant DSCR untuk kredit investasi
  const debt = co.loanPay || S.loans.reduce((a, l) => a + l.monthly, 0);
  if (debt > 0 && S.loans.some(l => l.dscrMin)) {
    const dscr = (co.profit + co.interest) / debt;
    co.dscr = dscr;
    if (dscr < 1.25) {
      S.credit.breach = (S.credit.breach || 0) + 1;
      if (S.credit.breach === 1) addLog(`⚠️ DSCR ${dscr.toFixed(2)} di bawah covenant bank (min. 1,25). Bila 3 bulan berturut-turut, bunga dinaikkan.`, 'warn');
      if (S.credit.breach === 3) { S.credit.covenantFlag = true; for (const l of S.loans) if (l.dscrMin) l.penalty = 0.02; S.credit.score = Math.max(300, S.credit.score - 30); addLog('🏦 Covenant dilanggar 3 bulan: bank menaikkan bunga +2% dan menahan kredit baru sampai DSCR pulih.', 'bad'); }
    } else if (S.credit.breach) {
      S.credit.breach = 0;
      if (S.credit.covenantFlag) { S.credit.covenantFlag = false; for (const l of S.loans) l.penalty = 0; addLog('🏦 DSCR pulih di atas 1,25 — bunga penalti dicabut.', 'good'); }
    }
  }
}
function seizeCollateral(l) {
  const own = S.props.filter(p => p.mode !== 'operator').sort((a, b) => b.capex - a.capex);
  let recovered = 0;
  while (recovered < l.balance + l.arrears && own.length) {
    const p = own.shift();
    const val = (p.capex + p.rooms.reduce((a, r) => a + r.cost, 0)) * 0.5;
    recovered += val;
    addLog(`🏚️ Bank mengeksekusi agunan: ${p.name} dilelang (nilai lelang ±${fmtS(val)}) untuk melunasi kredit macet ${l.name}.`, 'bad', p.id);
    const plot = S.plots[p.plotId]; if (plot) { plot.status = 'available'; plot.propId = null; }
    removeProperty(p);
  }
  l.balance = Math.max(0, l.balance + l.arrears - recovered); l.arrears = 0; l.left = 0;
  S.credit.score = 300;
  mpPost(`🏚️ Aset ${S.player.name} disita bank karena kredit macet.`);
}
function prepayLoan(idx) {
  const l = S.loans[idx]; if (!l) return { ok: false };
  const cost = l.balance * 1.02 + (l.arrears || 0);
  if (!canAfford(cost)) return { ok: false, msg: 'Kas tidak cukup (' + fmtS(cost) + ')' };
  addCash(-cost); addLog(`🏦 ${l.name} dilunasi dipercepat ${fmtS(cost)} (termasuk penalti 2%).`, 'good');
  S.loans.splice(idx, 1); S.credit.score = Math.min(850, S.credit.score + 10);
  return { ok: true };
}
function loanCheck(B, m) {
  const reasons = [];
  if (B.req.months && m.months < B.req.months) reasons.push(`Usaha baru berjalan ${m.months} bulan (min. ${B.req.months})`);
  if (B.req.props && m.props < B.req.props) reasons.push(`Properti beroperasi ${m.props} (min. ${B.req.props})`);
  if (B.minScore && creditScore() < B.minScore) reasons.push(`Skor kredit ${creditScore()} (min. ${B.minScore})`);
  if (worstKol() >= 3) reasons.push(`Ada kredit berstatus ${KOL[worstKol()]} di SLIK OJK`);
  if (S.credit.covenantFlag && B.secured) reasons.push('Covenant DSCR sedang dilanggar');
  if (B.secured && S.tax.compliance < 60) reasons.push('Kepatuhan pajak rendah');
  return reasons;
}

// ---------- Tata kelola (syarat IPO) ----------
const GOV = {
  cfo:    { name: 'CFO & tim akuntansi', icon: '🧮', monthly: 45e6, desc: 'Pembukuan standar PSAK — syarat opini audit WTP.' },
  komind: { name: 'Komisaris independen', icon: '⚖️', monthly: 30e6, desc: 'Wajib untuk perusahaan terbuka (min. 30% dewan komisaris).' },
  sekper: { name: 'Sekretaris perusahaan & investor relations', icon: '📣', monthly: 25e6, desc: 'Keterbukaan informasi ke BEI/OJK & publik.' },
  audit:  { name: 'Komite audit & audit internal', icon: '🔎', monthly: 20e6, desc: 'Wajib bagi emiten. Mengurangi risiko temuan audit.' },
};
function govMonthly(co) {
  let c = 0; for (const k in GOV) if (S.gov[k]) c += GOV[k].monthly;
  if (c) { addCash(-c); co.gov = c; co.profit -= c; }
}
function toggleGov(k) { S.gov[k] = !S.gov[k]; addLog(`${GOV[k].icon} ${GOV[k].name} ${S.gov[k] ? 'diangkat' : 'diberhentikan'} (${fmtS(GOV[k].monthly)}/bulan).`, 'info'); return { ok: true }; }

// ---------- Audit KAP ----------
function closedYears() { const ys = [...new Set(S.reports.map(r => r.month.slice(0, 4)))]; return ys.filter(y => S.reports.filter(r => r.month.startsWith(y)).length === 12); }
function auditFindings() {
  const f = [];
  if (!S.gov.cfo) f.push('Pembukuan belum standar PSAK (angkat CFO & tim akuntansi)');
  if (S.tax.arrears > 0) f.push('Ada tunggakan pajak');
  if (S.tax.compliance < 80) f.push('Kepatuhan pajak di bawah 80');
  if (worstKol() >= 3) f.push('Kredit bermasalah di SLIK');
  const noPermit = S.props.filter(p => p.mode !== 'operator' && isOperating(p) && permitMissing(p, 'operate').length);
  if (noPermit.length) f.push(`${noPermit.length} usaha izinnya belum lengkap`);
  return f;
}
function auditCost(n) { const rev = S.reports.slice(-12).reduce((a, r) => a + r.gross, 0); return Math.round(n * Math.max(75e6, rev * 0.002)); }
function startAudit() {
  const ys = closedYears().filter(y => !S.audits[y]);
  if (!ys.length) return { ok: false, msg: 'Belum ada tahun buku penuh (Jan–Des) yang bisa diaudit' };
  if (S.auditJob) return { ok: false, msg: 'Audit sedang berjalan' };
  const take = ys.slice(-3), cost = auditCost(take.length);
  if (!canAfford(cost)) return { ok: false, msg: 'Kas tidak cukup (' + fmtS(cost) + ')' };
  addCash(-cost);
  S.auditJob = { years: take, done: S.day + 25 + 10 * take.length, cost };
  addLog(`🔎 KAP mulai mengaudit laporan keuangan ${take.join(', ')} (${fmtS(cost)}), selesai ±${S.auditJob.done - S.day} hari.`, 'info');
  return { ok: true };
}
function auditDaily(d) {
  const J = S.auditJob; if (!J || d < J.done) return;
  const f = auditFindings();
  const op = f.length === 0 ? 'WTP' : f.length <= 2 && S.gov.cfo ? 'WDP' : 'TMP';
  for (const y of J.years) S.audits[y] = { op, findings: f, day: d };
  S.auditJob = null;
  const lab = { WTP: 'Wajar Tanpa Pengecualian ✅', WDP: 'Wajar Dengan Pengecualian ⚠️', TMP: 'Tidak Menyatakan Pendapat ❌' }[op];
  addLog(`🔎 Hasil audit ${J.years.join(', ')}: opini ${lab}.${f.length ? ' Temuan: ' + f.join('; ') + '.' : ''}`, op === 'WTP' ? 'good' : 'bad');
}
function auditedYears() { const ys = closedYears().reverse(); let n = 0, op = null; for (const y of ys) { const a = S.audits[y]; if (!a) break; if (n === 0) op = a.op; n++; } return { n, lastOp: op }; }

// ---------- IPO ----------
const BOARDS = {
  akselerasi: { name: 'Papan Akselerasi', icon: '🌱', maxAssets: 250e9, minNTA: 1, months: 0, audit: 1, float: 0.2, holders: 300, profit: false,
    desc: 'Untuk usaha kecil-menengah (aset ≤ Rp 250 M). Boleh belum laba. Valuasi pasar lebih rendah.' },
  pengembangan: { name: 'Papan Pengembangan', icon: '🌿', minNTA: 5e9, months: 12, audit: 1, float: 0.15, holders: 500, profit: false,
    desc: 'Perusahaan yang sedang tumbuh. Boleh belum laba asal ada proyeksi laba.' },
  utama: { name: 'Papan Utama', icon: '🌳', minNTA: 250e9, months: 36, audit: 3, float: 0.2, holders: 1000, profit: true,
    desc: 'Perusahaan besar & mapan: aset berwujud bersih ≥ Rp 250 M, laba usaha positif, 3 tahun laporan diaudit.' },
};
const UNDERWRITERS = {
  lokal:  { name: 'PT Sekuritas Lokal Mandiri', fee: 0.035, power: 0.85, boards: ['akselerasi', 'pengembangan'] },
  menengah: { name: 'PT Nusantara Sekuritas', fee: 0.025, power: 1.0, boards: ['akselerasi', 'pengembangan', 'utama'] },
  besar:  { name: 'PT Garuda Sekuritas Indonesia', fee: 0.02, power: 1.2, boards: ['utama'], minNTA: 500e9 },
};
const IPO_STAGES = [
  ['persiapan', 'Tunjuk penjamin emisi & profesi penunjang'],
  ['dd', 'Due diligence hukum (konsultan hukum pasar modal)'],
  ['rups', 'RUPS: ubah status menjadi PT Tbk'],
  ['ojk', 'Pernyataan pendaftaran ke OJK & BEI'],
  ['book', 'Public expose & bookbuilding'],
  ['offer', 'Penawaran umum'],
  ['listed', 'Pencatatan di BEI'],
];
function nta() { const m = companyMetrics(); return m.assets + S.cash - m.debt; }
function totalAssets() { const m = companyMetrics(); return m.assets + S.cash; }
function last12Profit() { return S.reports.slice(-12).reduce((a, r) => a + r.profit, 0); }
function ipoCheck(bk) {
  const B = BOARDS[bk], m = companyMetrics(), au = auditedYears(), out = [];
  const add = (ok, t, fix) => out.push({ ok, t, fix });
  if (B.maxAssets) add(totalAssets() <= B.maxAssets, `Total aset ≤ ${fmtS(B.maxAssets)} (sekarang ${fmtS(totalAssets())})`, 'Papan ini untuk perusahaan kecil–menengah; pilih papan lain.');
  if (B.minNTA > 1) add(nta() >= B.minNTA, `Aset berwujud bersih ≥ ${fmtS(B.minNTA)} (sekarang ${fmtS(nta())})`, 'Tambah aset (bangun/beli properti) atau lunasi utang.');
  if (B.months) add(m.months >= B.months, `Beroperasi ≥ ${B.months} bulan (sekarang ${m.months})`, 'Tunggu track record lebih panjang.');
  add(au.n >= B.audit, `Laporan keuangan diaudit KAP ${B.audit} tahun terakhir (sekarang ${au.n})`, 'Mulai audit KAP di tab Audit & pajak (tahun buku Jan–Des yang sudah tutup).');
  add(au.n >= 1 && au.lastOp === 'WTP', `Opini audit terakhir WTP (sekarang ${au.lastOp || 'belum diaudit'})`, 'Bereskan temuan audit lalu audit ulang.');
  if (B.profit) add(last12Profit() > 0, `Laba usaha 12 bulan terakhir positif (${fmtS(last12Profit())})`, 'Naikkan laba dulu (lihat tab 🎯 Strategi tiap properti).');
  add(S.tax.compliance >= 80 && !S.tax.arrears, `Pajak patuh & tanpa tunggakan (kepatuhan ${Math.round(S.tax.compliance)})`, 'Setor pajak tepat waktu.');
  add(worstKol() <= 2, `Tidak ada kredit bermasalah (kolektabilitas ${KOL[worstKol()]})`, 'Bayar tunggakan cicilan bank.');
  const noPermit = S.props.filter(p => p.mode !== 'operator' && isOperating(p) && permitMissing(p, 'operate').length);
  add(!noPermit.length, `Semua usaha berizin lengkap${noPermit.length ? ` (${noPermit.length} belum: ${noPermit.slice(0, 3).map(p => p.name).join(', ')}${noPermit.length > 3 ? '…' : ''})` : ''}`, 'Urus izin di tab Izin tiap properti.');
  add(S.gov.komind && S.gov.sekper && S.gov.audit, 'Tata kelola emiten: komisaris independen, sekretaris perusahaan, komite audit', 'Angkat di tab Tata kelola.');
  return out;
}
function ipoReady(bk) { return ipoCheck(bk).every(x => x.ok); }
// IHSG bersama: fungsi deterministik dari hari dunia, sama untuk semua pemain
function ihsg(d) {
  const h = x => { let t = Math.sin(x * 12.9898) * 43758.5453; return t - Math.floor(t); };
  const smooth = d0 => { const i = Math.floor(d0), f = d0 - i; return h(i) * (1 - f) + h(i + 1) * f; };
  const v = 0.18 * Math.sin(d / 365 * 2 * Math.PI * 0.6) + 0.1 * Math.sin(d / 97 + 1.3) + 0.06 * (smooth(d / 23) - 0.5) + 0.03 * (h(d) - 0.5) + d * 0.00018;
  return Math.round(7200 * Math.exp(v));
}
function marketMood(d) { return ihsg(d) / ihsg(Math.max(0, d - 60)); }
function sectorPER(d) { return 16 * Math.pow(ihsg(d) / 7200, 1.2); }
function fairValue(d) {
  const p12 = last12Profit(), n = Math.max(0, nta());
  const growth = (() => { const a = S.reports.slice(-6).reduce((x, r) => x + r.profit, 0), b = S.reports.slice(-12, -6).reduce((x, r) => x + r.profit, 0); return b > 0 ? clamp(a / b, 0.5, 2) : 1; })();
  return Math.max(n * 0.6, p12 * sectorPER(d) * Math.sqrt(growth) * (1 + S.brand / 400) + n * 0.25);
}
function ipoStart(bk, uw) {
  if (S.ipo && S.ipo.stage && S.ipo.stage !== 'gagal') return { ok: false, msg: 'Proses IPO sudah berjalan' };
  if (S.listed) return { ok: false, msg: 'Sudah tercatat di bursa' };
  if (!ipoReady(bk)) return { ok: false, msg: 'Syarat ' + BOARDS[bk].name + ' belum terpenuhi' };
  const U = UNDERWRITERS[uw];
  if (!U.boards.includes(bk)) return { ok: false, msg: U.name + ' tidak menangani ' + BOARDS[bk].name };
  if (U.minNTA && nta() < U.minNTA) return { ok: false, msg: U.name + ' hanya menerima perusahaan dengan aset bersih ≥ ' + fmtS(U.minNTA) };
  const retainer = bk === 'utama' ? 1.5e9 : bk === 'pengembangan' ? 600e6 : 300e6;
  if (!canAfford(retainer)) return { ok: false, msg: 'Biaya profesi penunjang ' + fmtS(retainer) + ' — kas tidak cukup' };
  addCash(-retainer);
  S.ipo = { stage: 'dd', board: bk, uw, day: S.day, next: S.day + 20, spent: retainer, ojkRev: 0 };
  addLog(`🔔 Proses IPO dimulai di ${BOARDS[bk].name} bersama ${U.name}. Biaya konsultan hukum, KAP, notaris & penilai ${fmtS(retainer)}. Tahap berikut: due diligence hukum (±20 hari).`, 'gold');
  mpPost(`🔔 ${S.player.name} memulai proses IPO Loonars di ${BOARDS[bk].name}.`);
  return { ok: true };
}
function ipoDaily(d) {
  const I = S.ipo; if (!I || !I.stage || ['gagal', 'listed', 'bookwait'].includes(I.stage) || d < I.next) return;
  if (I.stage === 'dd') {
    const bad = ipoCheck(I.board).filter(x => !x.ok);
    if (bad.length) { I.issues = bad.map(x => x.t); I.next = d + 7; if (!I.ddWarn) { I.ddWarn = true; addLog(`⚖️ Due diligence menemukan masalah: ${I.issues.join('; ')}. Proses tertahan sampai diperbaiki.`, 'bad'); } return; }
    I.issues = null; I.stage = 'rups'; I.next = d + 7;
    addLog('⚖️ Due diligence hukum bersih. RUPS & notaris menyiapkan perubahan menjadi PT Loonars Tbk (±7 hari).', 'info');
  } else if (I.stage === 'rups') {
    addCash(-75e6); I.spent += 75e6; I.stage = 'ojk'; I.next = d + 45;
    addLog('📑 PT Loonars Tbk resmi. Pernyataan pendaftaran diajukan ke OJK & permohonan pencatatan ke BEI (review ±45 hari). Biaya notaris & pungutan OJK Rp 75 jt.', 'info');
  } else if (I.stage === 'ojk') {
    if (I.ojkRev < 2 && chance(0.45)) { I.ojkRev++; I.next = d + 12; addLog(`📨 OJK mengirim tanggapan ke-${I.ojkRev}: minta penjelasan tambahan atas prospektus (risiko usaha, proyeksi okupansi). Dijawab ±12 hari.`, 'warn'); return; }
    I.stage = 'bookwait'; I.fair = fairValue(d); I.shares0 = clamp(Math.round(I.fair / 500 / 1e6) * 1e6, 1e7, 5e10);
    addLog(`✅ OJK menyatakan dokumen lengkap. Saatnya public expose & bookbuilding — tentukan jumlah saham & rentang harga di menu Bursa.`, 'gold');
    if (window.UI) UI.toast('📈 IPO: atur bookbuilding di menu Bursa');
  } else if (I.stage === 'book') {
    const U = UNDERWRITERS[I.uw];
    const ratio = Math.pow(I.fair / I.askPre, 2.2) * marketMood(d) * U.power * (0.8 + S.brand / 250) * (0.85 + Math.random() * 0.3);
    I.demand = ratio;
    if (ratio < 0.6) {
      I.stage = 'gagal';
      addLog(`📉 Bookbuilding sepi peminat (permintaan ${pct(ratio)} dari saham yang ditawarkan). Penjamin emisi menunda IPO. 💡 Turunkan valuasi atau tunggu IHSG membaik, lalu coba lagi.`, 'bad');
      mpPost(`📉 IPO ${S.player.name} ditunda karena sepi peminat.`);
      return;
    }
    // harga final: atas rentang bila oversubscribe kuat
    const lo = I.lo, hi = I.hi;
    I.price = Math.round(ratio >= 1.5 ? hi : ratio >= 1 ? lo + (hi - lo) * (ratio - 1) / 0.5 : lo);
    I.stage = 'offer'; I.next = d + 4;
    addLog(`📊 Bookbuilding selesai: permintaan ${ratio.toFixed(1).replace('.', ',')}x. Harga IPO ditetapkan Rp ${I.price.toLocaleString('id-ID')}/saham. OJK menyatakan efektif — masa penawaran umum 4 hari.`, 'gold');
  } else if (I.stage === 'offer') {
    listCompany(d);
  }
}
function ipoBook(floatPct, lo, hi) {
  const I = S.ipo;
  if (!I || I.stage !== 'bookwait') return { ok: false, msg: 'Belum tahap bookbuilding' };
  const B = BOARDS[I.board];
  if (floatPct < B.float || floatPct > 0.49) return { ok: false, msg: `Saham publik minimal ${pct(B.float)} dan maksimal 49%` };
  if (!(lo > 0 && hi >= lo && hi <= lo * 1.3)) return { ok: false, msg: 'Rentang harga tidak valid (atas maks. 30% di atas bawah)' };
  const shares0 = I.shares0 || 1e9, minPx = I.board === 'akselerasi' ? 50 : 100;
  if (lo < minPx) return { ok: false, msg: `Harga penawaran minimal Rp ${minPx}/saham` };
  I.float = floatPct; I.lo = Math.round(lo); I.hi = Math.round(hi); I.shares0 = shares0;
  I.askPre = (I.lo + I.hi) / 2 * shares0; I.stage = 'book'; I.next = S.day + 10;
  addLog(`🎤 Public expose & bookbuilding 10 hari: ${pct(floatPct)} saham baru, rentang Rp ${I.lo.toLocaleString('id-ID')}–${I.hi.toLocaleString('id-ID')}/saham (valuasi pra-IPO ${fmtS(I.lo * shares0)}–${fmtS(I.hi * shares0)}).`, 'info');
  return { ok: true };
}
function listCompany(d) {
  const I = S.ipo, U = UNDERWRITERS[I.uw];
  const newShares = Math.round(I.shares0 * I.float / (1 - I.float));
  const gross = newShares * I.price;
  const fee = gross * (U.fee + 0.012);  // underwriter + biaya emisi lain & pencatatan BEI
  addCash(gross - fee);
  const shares = I.shares0 + newShares;
  const myShares = Math.round(I.shares0 * S.ownership);
  for (const e of S.equity) e.pct *= (1 - I.float);
  S.equity.push({ name: 'Publik (IPO)', pct: I.float, amount: gross, day: d });
  S.ownership = myShares / shares;
  const pop = Math.min(0.35, Math.max(-0.1, (I.demand - 1) * 0.15 + gauss() * 0.05));   // hari pertama
  const ticker = (S.player.name.replace(/[^A-Za-z]/g, '').toUpperCase() + 'LNRS').slice(0, 4);
  S.listed = { ticker, board: I.board, ipoPrice: I.price, price: Math.round(I.price * (1 + pop)), shares, myShares, day: d, hist: [[d, I.price], [d, Math.round(I.price * (1 + pop))]], divYield: 0, payout: 0, lastQ: null, suspend: 0 };
  I.stage = 'listed'; I.listedDay = d; I.raised = gross - fee;
  milestone('ipo');
  addLog(`🔔🔔🔔 LOONARS RESMI MELANTAI DI BEI (kode ${ticker}) — ${BOARDS[I.board].name}! Dana segar ${fmtS(gross - fee)} (bruto ${fmtS(gross)}, biaya emisi ${fmtS(fee)}). Hari pertama ${pop >= 0 ? 'naik' : 'turun'} ${pct(Math.abs(pop), 1)}. Kepemilikanmu kini ${pct(S.ownership, 1)}.`, 'gold');
  mpPost(`🔔 ${S.player.name} membawa Loonars IPO di BEI (kode ${ticker}), meraup ${fmtS(gross)}!`);
  if (window.UI) UI.toast('🔔 Loonars resmi IPO! Kode saham ' + ticker);
}
// harga saham harian setelah listing
function stockDaily(d) {
  const L = S.listed; if (!L) return;
  if (L.suspend > d) return;
  const fair = fairValue(d) / L.shares;
  const mkt = ihsg(d) / ihsg(d - 1) - 1;
  let r = 0.02 * Math.log(Math.max(1, fair) / L.price) + mkt * 1.1 + gauss() * 0.018 + (L.divYield || 0) / 365;
  r = clamp(r, -0.15, 0.2);                                   // batas ARB/ARA
  L.price = Math.max(50, Math.round(L.price * (1 + r)));
  if (d % 3 === 0) { L.hist.push([d, L.price]); if (L.hist.length > 240) L.hist.shift(); }
}
function stockQuarter(co) {
  const L = S.listed; if (!L) return;
  const m = +co.month.slice(5);
  if (m % 3 !== 0) return;
  const q = S.reports.slice(-3).reduce((a, r) => a + r.profit, 0), prev = S.reports.slice(-6, -3).reduce((a, r) => a + r.profit, 0);
  const surprise = prev > 0 ? clamp(q / prev - 1, -0.6, 0.6) : q > 0 ? 0.2 : -0.2;
  L.price = Math.max(50, Math.round(L.price * (1 + surprise * 0.25)));
  L.lastQ = { month: co.month, profit: q, surprise };
  addLog(`📈 Laporan keuangan kuartal ${co.month} dipublikasikan: laba ${fmtS(q)} (${surprise >= 0 ? '+' : ''}${pct(surprise)} vs kuartal lalu). Saham ${L.ticker} ${surprise >= 0 ? 'naik' : 'turun'} ±${pct(Math.abs(surprise * 0.25), 1)}.`, surprise >= 0 ? 'good' : 'warn');
}
function stockAnnual(co) {
  const L = S.listed; if (!L || !co.month.endsWith('-05')) return;
  // RUPS tahunan: dividen dari laba tahun lalu sesuai kebijakan
  const y = String(+co.month.slice(0, 4) - 1);
  const prof = S.reports.filter(r => r.month.startsWith(y)).reduce((a, r) => a + r.profit, 0);
  if (L.payout > 0 && prof > 0) {
    const div = prof * L.payout;
    if (S.cash > div * 1.5) {
      addCash(-div);
      L.divYield = div / (L.price * L.shares);
      addLog(`💸 RUPS tahunan: dividen ${pct(L.payout)} dari laba ${y} = ${fmtS(div)} (yield ${pct(L.divYield, 1)}). Bagianmu sebagai pemegang saham ${fmtS(div * S.ownership)}.`, 'good');
      S.personal = (S.personal || 0) + div * S.ownership;
    } else addLog('💸 RUPS tahunan: dividen ditunda karena kas tidak cukup. Investor kecewa.', 'warn'), L.price = Math.round(L.price * 0.94);
  } else L.divYield = 0;
}
function buyback(amount) {
  const L = S.listed; if (!L) return { ok: false };
  if (!canAfford(amount)) return { ok: false, msg: 'Kas tidak cukup' };
  const n = Math.floor(amount / (L.price * 1.02));
  if (n < 1) return { ok: false };
  if (n > (L.shares - L.myShares) * 0.1) return { ok: false, msg: 'Buyback maksimal 10% saham beredar' };
  addCash(-n * L.price * 1.02); L.shares -= n; S.ownership = L.myShares / L.shares; L.price = Math.round(L.price * 1.03);
  addLog(`🔁 Buyback ${n.toLocaleString('id-ID')} saham ${L.ticker} (${fmtS(n * L.price)}). Kepemilikanmu naik ke ${pct(S.ownership, 1)}.`, 'info');
  return { ok: true };
}
function rightsIssue(pctNew) {
  const L = S.listed; if (!L) return { ok: false };
  if ((L.riDay || -999) > S.day - 365) return { ok: false, msg: 'Rights issue maksimal sekali setahun' };
  const n = Math.round(L.shares * pctNew), px = Math.round(L.price * 0.85);
  const take = clamp(marketMood(S.day) * (0.7 + S.brand / 300), 0.3, 1);
  const sold = Math.round(n * take), gross = sold * px;
  addCash(gross * 0.97); L.shares += sold; S.ownership = L.myShares / L.shares; L.riDay = S.day; L.price = Math.round(L.price * 0.95);
  addLog(`🧾 Rights issue (HMETD): ${sold.toLocaleString('id-ID')} saham baru @Rp ${px.toLocaleString('id-ID')} terserap ${pct(take)} → dana ${fmtS(gross * 0.97)}. Kepemilikanmu terdilusi ke ${pct(S.ownership, 1)}.`, 'gold');
  return { ok: true };
}

// ---------- kait ke simulasi ----------
function normalizeCorp() {
  if (S.founded == null) S.founded = Math.min(S.day, ...S.props.map(p => p.created == null ? S.day : p.created));
  S.tax = S.tax || { arrears: 0, compliance: 95, prepaid: 0, lossCarry: 0, lastYearTax: 0, year: {}, filed: {}, onTime: 0, late: 0 };
  S.credit = S.credit || { score: 680, breach: 0, covenantFlag: false };
  S.gov = S.gov || {};
  S.audits = S.audits || {};
  if (S.ipo === undefined) S.ipo = null;
  if (S.listed === undefined) S.listed = null;
  for (const p of S.props) {
    if (p.permits) continue;
    // usaha lama: bangunan & NIB dianggap sudah ada, izin usaha baru diberi masa transisi 90 hari
    p.permits = { nib: { st: 'ok' } };
    if (p.coreDaysLeft <= 0 || p.mode === 'operator') { p.permits.pbg = { st: 'ok' }; p.permits.slf = { st: 'ok' }; }
    else p.permits.pbg = { st: 'ok' };
    if (p.licensed) p.permits.sertif = { st: 'ok' };
    p.permitGrace = S.day + 90;
  }
  for (const l of S.loans) { if (!l.kol) l.kol = 1; }
}
function corpPropDaily(p, d) { permitsDaily(p, d); permitEnforceDaily(p, d); }
function corpDaily(d) { auditDaily(d); ipoDaily(d); stockDaily(d); }
function corpMonthly(co, d) {
  govMonthly(co);
  taxMonthly(co, d);
  for (const p of S.props) permitInspectMonthly(p);
  stockQuarter(co); stockAnnual(co);
}
// properti baru: izin awal sesuai cara memperolehnya
function initPermits(p, how) {
  p.permits = {};
  if (how === 'existing') { p.permits.pbg = { st: 'ok' }; p.permits.slf = { st: 'ok' }; }
  startPermit(p, 'nib', false);
}
