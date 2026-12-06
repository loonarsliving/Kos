// =====================================================================
// Tampilan korporasi: izin, pajak & audit, bank, bursa (IPO & saham)
// =====================================================================

function tabIzin(p) {
  const need = permitsNeeded(p), miss = permitMissing(p, 'operate');
  let h = `<div class="note">Usaha pariwisata di Indonesia wajib berizin lewat OSS & dinas. Tanpa izin: proyek bisa disegel, usaha bisa ditegur lalu <b>disegel 14 hari</b> + denda, bank menilai agunan lebih rendah, dan IPO gagal di due diligence.${(p.permitGrace || 0) > S.day ? ` <b>Masa transisi sampai ${fmtDate(p.permitGrace, false)}</b> — belum ada inspeksi.` : ''}</div>`;
  if (p.sealedUntil > S.day) h += `<div class="alert bad">⛔ Disegel sampai ${fmtDate(p.sealedUntil, false)}.</div>`;
  if (p.haltUntil > S.day) h += `<div class="alert bad">🚧 Pembangunan dihentikan sampai ${fmtDate(p.haltUntil, false)}.</div>`;
  h += '<table class="tbl"><tr><th>Izin</th><th>Status</th><th>Biaya</th><th></th></tr>';
  for (const k of need) {
    const K = PERMITS[k], x = (p.permits || {})[k];
    const st = !x ? '❌ Belum' : x.st === 'ok' ? '✅ Terbit' : `⏳ Diproses, ±${Math.max(0, x.done - S.day)} hari`;
    const blocked = (K.need || []).filter(n => !permitOk(p, n));
    h += `<tr><td>${K.icon} <b>${K.name}</b><small>${K.desc}</small></td><td>${st}</td><td>${fmtS(permitCost(p, k))}<small>${K.days} hari</small></td><td>${!x ? `<button class="btn sm" data-act="permit" data-k="${k}" ${blocked.length || (K.afterBuild && p.coreDaysLeft > 0) ? 'disabled' : ''}>Urus</button>${blocked.length ? `<small>butuh ${blocked.map(n => PERMITS[n].name).join(', ')}</small>` : K.afterBuild && p.coreDaysLeft > 0 ? '<small>setelah bangunan selesai</small>' : ''}` : ''}</td></tr>`;
  }
  h += '</table>';
  if (miss.length) h += `<div class="btnrow"><button class="btn" data-act="permitAll">🧑‍💼 Urus semua lewat konsultan (+35% biaya, 2× lebih cepat)</button></div><div class="note">Konsultan juga otomatis melanjutkan izin berikutnya begitu syaratnya terbit, dan lebih jarang diminta revisi.</div>`;
  else h += '<div class="alert ok">✅ Izin usaha lengkap.</div>';
  return h;
}

function renderPajak() {
  const T = S.tax, reg = taxRegime(), au = auditedYears(), last = S.reports[S.reports.length - 1];
  let h = `<div class="kpis">${kpi('Rezim PPh', reg === 'umkm' ? 'UMKM final 0,5%' : 'Umum 22%', reg === 'umkm' ? 'omzet ≤ Rp 4,8 M/th & usia < 4 th' : 'angsuran PPh 25 tiap bulan')}${kpi('Kepatuhan pajak', Math.round(T.compliance) + '/100', T.compliance < 80 ? 'berisiko diperiksa' : 'baik', T.compliance < 80 ? 'warn' : '')}${kpi('Tunggakan', fmtS(T.arrears), T.arrears ? 'denda 2%/bulan' : '', T.arrears ? 'warn' : '')}${kpi('Rugi fiskal dibawa', fmtS(T.lossCarry))}${kpi('PPh tahun lalu', fmtS(T.lastYearTax))}</div>`;
  h += `<div class="sec-t">Pajak yang dibayar Loonars</div><table class="tbl">
    <tr><td>🧾 <b>PB1 (Pajak Barang & Jasa Tertentu) 10%</b><small>Pajak hotel, restoran & hiburan ke Pemda. Harga jual dianggap sudah termasuk pajak, jadi 10/110 dari omzet disetor tiap bulan.</small></td><td>${last && last.pb1 != null ? fmtS(last.pb1) + '/bln lalu' : '-'}</td></tr>
    <tr><td>🏛️ <b>PPh Badan</b><small>${reg === 'umkm' ? 'PP 55/2022: PPh final 0,5% dari omzet selama 4 tahun pertama bila omzet ≤ Rp 4,8 M setahun.' : '22% dari laba fiskal. Dicicil tiap bulan (PPh 25 = 1/12 pajak tahun lalu), SPT Tahunan ditutup April: kurang bayar disetor, lebih bayar dikembalikan. Rugi bisa dikompensasikan maks. 5 tahun.'}</small></td><td>${last && last.pph != null ? fmtS(last.pph) + '/bln lalu' : '-'}</td></tr></table>`;
  if (T.arrears) h += `<div class="alert bad">Tunggakan ${fmtS(T.arrears)} akan otomatis dilunasi bersama pajak bulan depan bila kas cukup.</div>`;
  h += `<div class="sec-t">🔎 Audit laporan keuangan (KAP)</div><div class="note">Syarat bank besar, investor institusi, dan <b>wajib untuk IPO</b>. Hanya tahun buku penuh (Jan–Des) yang bisa diaudit; KAP bisa mengaudit sampai 3 tahun terakhir sekaligus. Opini WTP butuh pembukuan standar (CFO), pajak patuh, kredit lancar, dan izin lengkap.</div>`;
  const ys = closedYears();
  h += '<table class="tbl"><tr><th>Tahun buku</th><th>Opini</th><th>Temuan</th></tr>' + (ys.length ? ys.slice().reverse().map(y => { const a = S.audits[y]; return `<tr><td>${y}</td><td>${a ? { WTP: '✅ WTP', WDP: '⚠️ WDP', TMP: '❌ TMP' }[a.op] : 'Belum diaudit'}</td><td>${a && a.findings.length ? esc(a.findings.join('; ')) : '-'}</td></tr>`; }).join('') : '<tr><td colspan="3">Belum ada tahun buku yang tutup.</td></tr>') + '</table>';
  const f = auditFindings(), todo = ys.filter(y => !S.audits[y]).slice(-3);
  h += S.auditJob ? `<div class="note">⏳ Audit ${S.auditJob.years.join(', ')} berjalan, selesai ${fmtDate(S.auditJob.done, false)}.</div>`
    : `<div class="btnrow"><button class="btn" data-act="audit" ${todo.length ? '' : 'disabled'}>Audit ${todo.length ? todo.join(', ') + ' (' + fmtS(auditCost(todo.length)) + ')' : '— belum ada tahun yang bisa diaudit'}</button></div>`;
  h += `<div class="note">Perkiraan opini saat ini: <b>${f.length ? (f.length <= 2 && S.gov.cfo ? 'WDP' : 'TMP') : 'WTP'}</b>${f.length ? ' — perbaiki: ' + esc(f.join('; ')) : ''}. Audit sekarang: ${au.n} tahun berturut-turut${au.lastOp ? ', terakhir ' + au.lastOp : ''}.</div>`;
  return h;
}

function renderBank() {
  const m = companyMetrics(), sc = creditScore(), wk = worstKol();
  let h = `<div class="kpis">${kpi('Skor kredit (SLIK OJK)', sc, sc >= 720 ? 'sangat baik' : sc >= 650 ? 'baik' : sc >= 550 ? 'cukup' : 'buruk', sc < 600 ? 'warn' : '')}${kpi('Kolektabilitas terburuk', KOL[wk], '', wk > 1 ? 'warn' : '')}${kpi('Nilai agunan', fmtS(collateralValue()), 'sudah dijaminkan ' + fmtS(pledged()))}${kpi('Utang bank', fmtS(m.debt))}${S.reports.length && S.reports[S.reports.length - 1].dscr != null ? kpi('DSCR bln lalu', S.reports[S.reports.length - 1].dscr.toFixed(2), 'covenant ≥ 1,25', S.reports[S.reports.length - 1].dscr < 1.25 ? 'warn' : '') : ''}</div>
    <div class="note">Bunga mengikuti skor kredit. Cicilan yang gagal dibayar menurunkan kolektabilitas (Lancar → DPK → Kurang lancar → Diragukan → <b>Macet</b>); di status macet bank <b>melelang agunan</b>. Kredit investasi mensyaratkan agunan & covenant DSCR (laba sebelum bunga ÷ cicilan) ≥ 1,25.</div>`;
  for (const B of BANKS) {
    const max = loanMax(B, m), why = loanCheck(B, m);
    const pend = S.proposals.find(x => x.kind === 'loan' && x.bank === B.id && x.status === 'pending');
    h += `<div class="card wide"><div class="ct">🏦 ${B.name}</div><div class="note">${B.desc}</div><div class="row"><span>Bunga untukmu</span><b>${pct(rateFor(B), 1)}/tahun</b></div><div class="row"><span>Plafon saat ini</span><b>${fmtS(max)}</b></div><div class="row"><span>Syarat</span><b>${B.req.months ? 'usaha ≥' + B.req.months + ' bln' : 'tanpa syarat usia'}${B.req.props ? ', ≥' + B.req.props + ' properti' : ''}${B.minScore ? ', skor ≥' + B.minScore : ''}${B.secured ? ', agunan' : ''}</b></div>
      ${why.length ? `<div class="note nox">✗ ${why.map(esc).join(' · ')}</div>` : !max && B.maxEbitda ? '<div class="note">Plafon Rp 0: laba rata-rata 3 bulan terakhir belum positif (plafon = kelipatan laba bulanan, dibatasi nilai agunan bebas).</div>' : ''}
      ${pend ? `<div class="note">⏳ Diproses, jawaban ${pend.due - S.day} hari lagi</div>` : `<div class="btnrow"><input id="loan-${B.id}" type="number" class="inp" placeholder="Nominal (juta)" value="${Math.round(Math.max(0, Math.min(max || 100e6, B.max || max)) / 1e6)}"><button class="btn" data-act="loan" data-bank="${B.id}">Ajukan</button></div>`}</div>`;
  }
  if (S.loans.length) h += '<div class="sec-t">Pinjaman berjalan</div><table class="tbl"><tr><th>Bank</th><th>Sisa pokok</th><th>Bunga</th><th>Cicilan</th><th>Status</th><th></th></tr>' + S.loans.map((l, i) => `<tr><td>${esc(l.name)}<small>${l.left} bln lagi</small></td><td>${fmtS(l.balance)}</td><td>${pct(l.rate + (l.penalty || 0), 1)}</td><td>${fmtS(l.monthly)}${l.arrears ? `<small class="neg">tunggakan ${fmtS(l.arrears)}</small>` : ''}</td><td>${KOL[l.kol || 1]}</td><td><button class="btn sm ghost" data-act="prepay" data-i="${i}">Lunasi (${fmtS(l.balance * 1.02 + (l.arrears || 0))})</button></td></tr>`).join('') + '</table><div class="note">Pelunasan dipercepat kena penalti 2%. Untuk refinancing: ajukan kredit baru berbunga lebih rendah lalu lunasi yang lama.</div>';
  return h;
}

function stockChart(L) {
  const pts = L.hist, w = 560, hgt = 140;
  if (pts.length < 2) return '';
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs) || 1, y0 = Math.min(...ys) * 0.95, y1 = Math.max(...ys) * 1.05;
  const P2 = pts.map(([x, y]) => `${((x - x0) / Math.max(1, x1 - x0) * w).toFixed(1)},${(hgt - (y - y0) / (y1 - y0) * hgt).toFixed(1)}`).join(' ');
  const up = ys[ys.length - 1] >= L.ipoPrice;
  return `<svg viewBox="0 0 ${w} ${hgt}" class="stock" preserveAspectRatio="none"><polyline points="${P2}" fill="none" stroke="${up ? '#3E9B4F' : '#C0392B'}" stroke-width="2.5"/></svg>`;
}

function renderBursa(tab) {
  const I = S.ipo, L = S.listed;
  const day = S.day, ih = ihsg(day), ih30 = ihsg(Math.max(0, day - 30));
  const head = `<div class="kpis">${kpi('IHSG', ih.toLocaleString('id-ID'), (ih >= ih30 ? '▲ ' : '▼ ') + pct(Math.abs(ih / ih30 - 1), 1) + ' sebulan')}${kpi('PER sektor hospitality', sectorPER(day).toFixed(1).replace('.', ',') + 'x')}${kpi('Nilai wajar Loonars', fmtS(fairValue(day)), 'perkiraan analis')}${L ? kpi('Saham ' + L.ticker, 'Rp ' + L.price.toLocaleString('id-ID'), (L.price >= L.ipoPrice ? '▲ ' : '▼ ') + pct(Math.abs(L.price / L.ipoPrice - 1), 1) + ' dari harga IPO') : ''}</div>`;
  if (tab === 'tatakelola') {
    let h = head + '<div class="note">Perusahaan terbuka wajib punya tata kelola (GCG). Juga membantu opini audit & kepercayaan investor. Biaya rutin per bulan.</div><table class="tbl">';
    for (const k in GOV) h += `<tr><td>${GOV[k].icon} <b>${GOV[k].name}</b><small>${GOV[k].desc}</small></td><td>${fmtS(GOV[k].monthly)}/bln</td><td><button class="btn sm ${S.gov[k] ? 'ghost' : ''}" data-act="gov" data-k="${k}">${S.gov[k] ? 'Berhentikan' : 'Angkat'}</button></td></tr>`;
    return h + '</table>';
  }
  if (tab === 'saham') {
    if (!L) return head + '<div class="empty">Loonars belum tercatat di bursa. Lihat tab Syarat IPO.</div>';
    const cap = L.price * L.shares;
    let h = head + `<div class="kpis">${kpi('Kapitalisasi pasar', fmtS(cap))}${kpi('Saham beredar', (L.shares / 1e6).toFixed(0) + ' jt lembar')}${kpi('Kepemilikanmu', pct(S.ownership, 1), 'senilai ' + fmtS(cap * S.ownership))}${kpi('Dividen untukmu (total)', fmtS(S.personal || 0))}${kpi('Papan', BOARDS[L.board].name)}</div>${stockChart(L)}
      <div class="note">Harga bergerak harian mengikuti IHSG, laba (laporan kuartalan), dan dividen; dibatasi ARA +20% / ARB −15% per hari.${L.lastQ ? ` Kuartal terakhir: laba ${fmtS(L.lastQ.profit)} (${L.lastQ.surprise >= 0 ? '+' : ''}${pct(L.lastQ.surprise)}).` : ''}</div>
      <div class="sec-t">Aksi korporasi</div><div class="cards2">
      <div class="card"><div class="ct">💸 Kebijakan dividen</div><div class="note">Diputuskan di RUPS tiap Mei dari laba tahun lalu. Dividen menarik investor (harga naik), tapi kas berkurang.</div><select data-chg="payout">${[0, 0.2, 0.3, 0.5].map(v => `<option value="${v}" ${L.payout === v ? 'selected' : ''}>${v ? pct(v) + ' dari laba' : 'Tidak bagi dividen'}</option>`).join('')}</select></div>
      <div class="card"><div class="ct">🔁 Buyback saham</div><div class="note">Beli kembali saham dari publik dengan kas perusahaan: kepemilikanmu naik, harga cenderung naik. Maks. 10% saham publik.</div><div class="btnrow">${[1e9, 5e9, 20e9].map(v => `<button class="btn sm" data-act="buyback" data-v="${v}">${fmtS(v)}</button>`).join('')}</div></div>
      <div class="card"><div class="ct">🧾 Rights issue (HMETD)</div><div class="note">Terbitkan saham baru diskon 15% untuk dana ekspansi. Kepemilikanmu terdilusi. Maks. sekali setahun.</div><div class="btnrow">${[0.1, 0.2].map(v => `<button class="btn sm" data-act="rights" data-v="${v}">+${pct(v)} saham</button>`).join('')}</div></div></div>`;
    return h;
  }
  if (tab === 'proses') {
    let h = head;
    if (!I || !I.stage) return h + '<div class="empty">Proses IPO belum dimulai. Penuhi syarat di tab Syarat IPO lalu tekan Mulai.</div>';
    if (I.stage === 'gagal') h += `<div class="alert bad">IPO sebelumnya ditunda (bookbuilding sepi). Kamu bisa memulai lagi dari tab Syarat IPO.</div>`;
    const idx = IPO_STAGES.findIndex(s => s[0] === (I.stage === 'bookwait' ? 'book' : I.stage));
    h += `<div class="note">${BOARDS[I.board].icon} ${BOARDS[I.board].name} · penjamin emisi ${UNDERWRITERS[I.uw].name} · biaya sejauh ini ${fmtS(I.spent)}</div><div class="steps">` +
      IPO_STAGES.map(([k, t], i) => `<div class="step ${i < idx || I.stage === 'listed' ? 'done' : i === idx ? 'now' : ''}">${i < idx || I.stage === 'listed' ? '✅' : i === idx ? '⏳' : '▫️'} ${t}${i === idx && I.next && I.stage !== 'listed' && I.stage !== 'bookwait' ? ` <small>±${Math.max(0, I.next - S.day)} hari</small>` : ''}</div>`).join('') + '</div>';
    if (I.issues) h += `<div class="alert bad">⚖️ Due diligence tertahan: ${I.issues.map(esc).join('; ')}</div>`;
    if (I.stage === 'bookwait') {
      const fv = fairValue(S.day), sh0 = I.shares0 || 1e9, per = fv / sh0, minPx = I.board === 'akselerasi' ? 50 : 100;
      const def = Math.max(minPx, Math.round(per * 0.9 / 5) * 5);
      h += `<div class="sec-t">🎤 Atur bookbuilding</div><div class="note">Saham pra-IPO ${(sh0 / 1e6).toLocaleString('id-ID')} juta lembar, harga minimal Rp ${minPx}. Nilai wajar menurut analis ±<b>${fmtS(fv)}</b> (≈ Rp ${Math.round(per).toLocaleString('id-ID')}/saham). Harga di atas nilai wajar = investor enggan; di bawah = permintaan tinggi tapi kamu menjual murah. Saham publik minimal ${pct(BOARDS[I.board].float)}.</div>
        <div class="grid3"><label class="lbl">Saham baru ke publik (%)<input id="ipo-float" type="number" class="inp" value="${Math.round(BOARDS[I.board].float * 100)}" min="${Math.round(BOARDS[I.board].float * 100)}" max="49"></label>
        <label class="lbl">Harga bawah (Rp/saham)<input id="ipo-lo" type="number" class="inp" value="${def}"></label>
        <label class="lbl">Harga atas (Rp/saham)<input id="ipo-hi" type="number" class="inp" value="${Math.round(def * 1.15)}"></label></div>
        <div class="btnrow"><button class="btn" data-act="ipoBook">Mulai public expose & bookbuilding</button></div>`;
    }
    if (I.stage === 'listed') h += `<div class="alert ok">🔔 Tercatat ${fmtDate(I.listedDay, false)} — dana bersih ${fmtS(I.raised)}.</div>`;
    return h;
  }
  // syarat
  let h = head + `<div class="note">IPO = menjual saham baru ke publik lewat Bursa Efek Indonesia. Syarat di bawah disederhanakan dari Peraturan Pencatatan BEI & OJK. Semua centang harus hijau untuk memulai. Proses ±3–5 bulan game (konsultan, due diligence, OJK, bookbuilding), biaya profesi Rp 300 jt–1,5 M + fee penjamin emisi 2–3,5% dari dana.</div>`;
  if (L) h += `<div class="alert ok">🔔 Loonars sudah tercatat di BEI (${L.ticker}). Lihat tab Saham.</div>`;
  else if (I && I.stage && !['gagal'].includes(I.stage)) h += `<div class="alert ok">⏳ Proses IPO berjalan — lihat tab Proses IPO.</div>`;
  for (const bk in BOARDS) {
    const B = BOARDS[bk], chk = ipoCheck(bk), ok = chk.every(x => x.ok);
    h += `<div class="card wide"><div class="ct">${B.icon} ${B.name} ${ok ? '<span class="tag">✅ memenuhi syarat</span>' : `<span class="tag">${chk.filter(x => !x.ok).length} syarat belum</span>`}</div><div class="note">${B.desc} Saham publik min. ${pct(B.float)}, min. ${B.holders.toLocaleString('id-ID')} pemegang saham (dipenuhi penjamin emisi).</div>
      <div class="reqlist">${chk.map(x => `<div class="${x.ok ? 'okx' : 'nox'}">${x.ok ? '✓' : '✗'} ${esc(x.t)}${x.ok ? '' : `<small>${esc(x.fix)}</small>`}</div>`).join('')}</div>
      ${ok && !L && !(I && I.stage && I.stage !== 'gagal') ? `<div class="btnrow">${Object.entries(UNDERWRITERS).filter(([k, U]) => U.boards.includes(bk) && !(U.minNTA && nta() < U.minNTA)).map(([k, U]) => `<button class="btn sm" data-act="ipoStart" data-b="${bk}" data-u="${k}">Mulai dengan ${U.name} (fee ${pct(U.fee, 1)})</button>`).join('')}</div>` : ''}</div>`;
  }
  return h;
}

function izinBadge(p) { const n = permitMissing(p, 'operate').length; return '📋 Izin' + (n ? ` <span class="badge" style="display:inline-block">${n}</span>` : ''); }
