// =====================================================================
// Tempat wisata yang bisa dikunjungi saat jalan-jalan, di semua kota.
// Tiap tempat dibangun dari template pemandangan (gunung, pantai,
// perbukitan, alun-alun, candi/pura) dengan opsi sendiri. Ada pengunjung,
// pedagang/pemandu, papan info, papan peluang usaha, dan papan "lahan
// disewakan" di distrik terdekat. Kota yang belum dibuka tetap bisa
// dikunjungi sebagai survei lapangan sebelum ekspansi.
// =====================================================================

const SPOTS = {
  // ---------------- Jogja ----------------
  merapi:    { city: 'jogja', did: 'kaliurang', tpl: 'volcano', name: 'Lereng Merapi · Lava Tour', icon: '🌋 ', fill: '#5E8F4A', pull: 0.22, lm: 'Gunung Merapi',
               mix: { turis: 7, asing: 1.2, warga: 2, pedagang: 1 },
               info: 'Kaliadem, 5 km dari puncak Merapi. Bunker ini dibangun sebagai tempat berlindung dari awan panas. Sejak erupsi 2010, lereng Merapi jadi rute jeep lava tour: Bunker Kaliadem, Batu Alien, museum Sisa Hartaku.' },
  pantai:    { city: 'jogja', did: 'parangtritis', tpl: 'beach', name: 'Pantai Parangtritis', icon: '🏖️ ', fill: '#E9D8A6', pull: 0.35, lm: null,
               mix: { turis: 7, asing: 1.2, warga: 2, pedagang: 1.5 },
               info: 'Pantai Parangtritis, 27 km di selatan kota. Ombaknya besar, dilarang berenang. Wisatawan datang untuk sunset, naik andong & ATV, paralayang di bukit, dan kuliner seafood.' },
  menoreh:   { city: 'jogja', did: 'kulonprogo', tpl: 'hills', name: 'Bukit Menoreh · Kalibiru', icon: '⛰️ ', fill: '#7FB069', pull: 0.1, lm: 'Bukit Menoreh',
               mix: { turis: 5, asing: 1, warga: 3, pedagang: 1 },
               info: 'Kalibiru di perbukitan Menoreh, Kulon Progo: gardu pandang di atas pohon dengan view Waduk Sermo. Dikelola warga desa (ekowisata). Dekat Bandara YIA, makin ramai sejak bandara dibuka.' },
  alkid:     { city: 'jogja', did: 'prawirotaman', tpl: 'square', name: 'Kraton & Alun-alun Kidul', icon: '🏯 ', fill: '#D9C9A0', pull: 0.3, lm: 'Kraton',
               mix: { turis: 5, asing: 2.5, warga: 3, mahasiswa: 1.5, pedagang: 1 },
               info: 'Plengkung Gading, gerbang selatan benteng Kraton Ngayogyakarta. Di dalamnya Alun-alun Kidul: malam hari ramai odong-odong lampu warna-warni, wedang ronde, dan tradisi masangin.' },
  prambanan: { city: 'jogja', did: 'seturan', tpl: 'temple', name: 'Candi Prambanan', icon: '🛕 ', fill: '#7FB069', pull: 0.4, lm: 'Candi Prambanan',
               mix: { turis: 6, asing: 3, warga: 1, mahasiswa: 1 },
               info: 'Candi Prambanan, candi Hindu abad ke-9 dan Warisan Dunia UNESCO. Candi Siwa tingginya 47 m. Salah satu objek wisata tersibuk di Jogja, ramai turis asing & rombongan sekolah.' },

  // ---------------- Bandung ----------------
  tangkuban: { city: 'bandung', did: 'lembang', tpl: 'volcano', name: 'Kawah Tangkuban Perahu', icon: '🌋 ', fill: '#5E8F4A', pull: 0.2, lm: 'Tangkuban Perahu',
               mix: { turis: 7, asing: 0.6, warga: 2, pedagang: 1.5 },
               info: 'Gunung Tangkuban Perahu, 30 menit dari Lembang. Bentuknya seperti perahu terbalik (legenda Sangkuriang). Wisatawan melihat Kawah Ratu dari bibir kawah, lalu mampir ke kebun stroberi, farm house, dan susu murni Lembang.',
               o: { mountain: 'flat', center: 'crater', centerLabel: 'KAWAH RATU', centerObj: 'Kawah Ratu', rock: null, biz: ['glamping', 'Lahan glamping?'],
                    npc: [['warga', 'Pemandu kawah', '🧭'], ['pedagang', 'Penjual susu murni', '🥛']], jeepCols: ['#2C3E50', '#7F8C8D', '#C0392B', '#4E6B3A'] } },
  kawahputih:{ city: 'bandung', did: 'ciwidey', tpl: 'hills', name: 'Kawah Putih & Kebun Teh', icon: '🍃 ', fill: '#7FB069', pull: 0.12, lm: 'Kebun Teh',
               mix: { turis: 6, asing: 0.5, warga: 3, pedagang: 1 },
               info: 'Ciwidey: Kawah Putih (danau kawah berwarna putih kehijauan), kebun teh Rancabali, dan bumi perkemahan Ranca Upas. Ramai keluarga Jakarta tiap akhir pekan, sepi hari kerja.',
               o: { crop: 'teh', lake: ['KAWAH PUTIH', '#BFE8E0'], gardu: 'Gardu Pandang', npc: [['pedagang', 'Penjual stroberi', '🍓'], ['warga', 'Pemetik teh', '🍃']], biz2: ['agro', 'Kebun teh'] } },
  gedungsate:{ city: 'bandung', did: 'braga', tpl: 'square', name: 'Gedung Sate & Gasibu', icon: '🏛️ ', fill: '#D9C9A0', pull: 0.22, lm: 'Gedung Sate',
               mix: { turis: 4, asing: 1, warga: 3, mahasiswa: 3, pedagang: 1.5 },
               info: 'Gedung Sate, kantor Gubernur Jawa Barat sejak 1920, dengan ornamen "tusuk sate" di puncaknya. Lapangan Gasibu di depannya ramai warga berolahraga & pasar kaget tiap Minggu pagi. Jalan Braga yang bergaya kolonial ada di dekatnya.',
               o: { wall: 'sate', gateObj: 'Gedung Sate', center: 'taman', odong: false,
                    npc: [['pedagang', 'Penjual cilok', '🍡'], ['warga', 'Fotografer jalanan', '📷'], ['ojol', 'Driver ojol', '🛵']] } },

  // ---------------- Malang – Batu ----------------
  bromo:     { city: 'malang', did: 'bromo', tpl: 'volcano', name: 'Bromo · Lautan Pasir', icon: '🌄 ', fill: '#B8A88C', pull: 0.25, lm: 'Gunung Bromo',
               mix: { turis: 6, asing: 3, warga: 2, pedagang: 1 },
               info: 'Gunung Bromo dikelilingi lautan pasir seluas 10 km². Wisatawan berangkat dini hari naik jeep untuk sunrise di Penanjakan, lalu naik kuda ke kawah. Pura Luhur Poten milik masyarakat Tengger berdiri di tengah lautan pasir.',
               o: { center: 'crater', centerLabel: 'KAWAH BROMO', centerObj: 'Kawah Bromo', rock: 'pura', rockLabel: 'PURA LUHUR POTEN', ground: ['#B8A88C', '#A39478'], track: '#9C8C74',
                    biz: ['jeep', 'Basecamp jeep Bromo'], npc: [['warga', 'Driver jeep Bromo', '🚙'], ['warga', 'Penyewa kuda Tengger', '🐎']] } },
  alunbatu:  { city: 'malang', did: 'batu', tpl: 'square', name: 'Alun-alun Kota Batu', icon: '🎡 ', fill: '#D9C9A0', pull: 0.3, lm: 'Alun-alun Batu',
               mix: { turis: 7, asing: 0.4, warga: 3, pedagang: 1.5 },
               info: 'Alun-alun Kota Batu dengan bianglala di tengahnya, dikelilingi penjual ketan, susu, dan apel. Batu adalah kota wisata keluarga: taman rekreasi, museum, petik apel, dan udara sejuk lereng Arjuno.',
               o: { wall: 'balai', gateObj: 'Balai Kota Batu', center: 'bianglala', odong: true, biz: ['wahana', 'Lahan wahana?'],
                    npc: [['pedagang', 'Penjual apel Batu', '🍎'], ['warga', 'Petugas bianglala', '🎡'], ['ojol', 'Driver ojol', '🛵']] } },
  tugumalang:{ city: 'malang', did: 'malangkota', tpl: 'square', name: 'Alun-alun Tugu Malang', icon: '🏛️ ', fill: '#D9C9A0', pull: 0.15, lm: null,
               mix: { turis: 3, asing: 0.8, warga: 3, mahasiswa: 4, pedagang: 1 },
               info: 'Alun-alun Tugu di depan Balai Kota Malang, dengan kolam teratai dan Tugu Kemerdekaan. Di sekitarnya bangunan kolonial, kampus-kampus besar, dan Kampung Warna-Warni Jodipan.',
               o: { wall: 'balai', gateObj: 'Balai Kota Malang', center: 'tugu', odong: false,
                    npc: [['pedagang', 'Penjual bakso Malang', '🍜'], ['warga', 'Mahasiswa fotografi', '📷'], ['ojol', 'Driver ojol', '🛵']] } },

  // ---------------- Bali ----------------
  tegallalang:{ city: 'bali', did: 'ubud', tpl: 'hills', name: 'Sawah Tegallalang', icon: '🌾 ', fill: '#7FB069', pull: 0.12, lm: 'Tegallalang',
               mix: { turis: 3, asing: 7, warga: 2, pedagang: 1 },
               info: 'Sawah terasering Tegallalang, utara Ubud, diairi sistem subak (Warisan Budaya Dunia UNESCO). Ramai turis asing untuk foto, Bali swing, dan kafe dengan view sawah. Di bawahnya Sungai Ayung, jalur rafting.',
               o: { crop: 'sawah', lake: ['SUNGAI AYUNG', '#5FA8B5'], gardu: 'Bali swing', garduStyle: 'swing', biz: ['villa', 'Lahan villa?'], biz2: ['cafe', 'Kafe view sawah?'],
                    npc: [['pedagang', 'Penjual kelapa muda', '🥥'], ['warga', 'Petani subak', '🌾']] } },
  batubolong:{ city: 'bali', did: 'canggu', tpl: 'beach', name: 'Pantai Batu Bolong', icon: '🏄 ', fill: '#E9D8A6', pull: 0.1, lm: null,
               mix: { turis: 3, asing: 8, warga: 1, pedagang: 1 },
               info: 'Pantai Batu Bolong, Canggu: ombak ramah pemula, sekolah surf berjejer, kafe smoothie bowl & coworking untuk digital nomad, dan beach club saat sunset.',
               o: { left: 'shops', shops: ['cafe:SMOOTHIE', 'ruko:SURF RENTAL', 'cafe:COWORKING', 'guesthouse', 'cafe:BEACH CLUB', 'ruko:TATTOO', 'cafe:VEGAN', 'guesthouse'], para: false, dunes: false, surf: true,
                    extra: ['🏄', 'Sekolah surf', 'Sekolah surf', 'Kelas surf 2 jam ±Rp 350 rb. Murid kebanyakan turis Australia & Eropa yang menginap 1–3 minggu — pasar yang cocok untuk villa bulanan atau hostel.'],
                    npc: [['warga', 'Instruktur surf', '🏄'], ['pedagang', 'Penjual jagung bakar', '🌽'], ['asing', 'Digital nomad', '💻']], movers: ['motor', 'motor', 'motor'] } },
  seminyak:  { city: 'bali', did: 'seminyak', tpl: 'beach', name: 'Pantai Seminyak', icon: '🍹 ', fill: '#E9D8A6', pull: 0.12, lm: null,
               mix: { turis: 3, asing: 8, warga: 1, pedagang: 1 },
               info: 'Pantai Seminyak: deretan beach club, bean bag warna-warni saat sunset, butik, dan restoran kelas atas. Pasar villa paling mahal sekaligus paling padat pesaing di Bali.',
               o: { left: 'shops', shops: ['cafe:BEACH CLUB', 'ruko:BOUTIQUE', 'cafe:RESTO', 'guesthouse', 'cafe:BAR', 'ruko:SPA', 'cafe:GELATO', 'guesthouse'], para: false, dunes: false, umbrellas: 5,
                    npc: [['warga', 'Promotor beach club', '🎧'], ['pedagang', 'Penjual sarung pantai', '🧣']], movers: ['motor', 'motor', 'motor'] } },
  uluwatu:   { city: 'bali', did: 'uluwatu', tpl: 'temple', name: 'Pura Uluwatu', icon: '⛩️ ', fill: '#8FBF6E', pull: 0.12, lm: null,
               mix: { turis: 3, asing: 7, warga: 1, pedagang: 1 },
               info: 'Pura Luhur Uluwatu berdiri di tebing 70 m di atas Samudra Hindia. Sore hari ada tari Kecak dengan latar sunset. Uluwatu terkenal dengan villa & resort mewah di tebing dan pantai surf kelas dunia.',
               o: { style: 'meru', backdrop: 'sea', stage: 'KECAK', stageObj: 'Tari Kecak', stageText: 'Tari Kecak dipentaskan tiap sore di amfiteater tebing, tiket ±Rp 150 rb. Ratusan turis datang untuk sunset — banyak yang lalu mencari villa & resort mewah di sekitar Uluwatu.', centerObj: 'Pura Uluwatu',
                    biz: ['resort', 'Lahan resort tebing?'], npc: [['warga', 'Pemandu pura', '🧭'], ['pedagang', 'Penyewa sarung & selendang', '🧣']] } },

  // ---------------- Labuan Bajo ----------------
  pelabuhan: { city: 'labuanbajo', did: 'kotabajo', tpl: 'beach', name: 'Pelabuhan & Kapal Phinisi', icon: '⛵ ', fill: '#E9D8A6', pull: 0.3, lm: 'Pelabuhan',
               mix: { turis: 4, asing: 6, warga: 2, pedagang: 1 },
               info: 'Pelabuhan Labuan Bajo: titik berangkat kapal phinisi ke Pulau Komodo, Padar, dan Pink Beach (trip 1–3 hari). Musim kering April–Oktober sangat ramai, hotel penuh; musim hujan sepi.',
               o: { left: 'shops', shops: ['ruko:DIVE CENTER', 'ruko:TRIP KOMODO', 'warung:SEAFOOD', 'guesthouse', 'cafe:SUNSET BAR', 'ruko:MUTIARA', 'warung:KOPI FLORES', 'guesthouse'], para: false, dunes: false, boats: true,
                    extra: ['⛵', 'Dermaga phinisi', 'Dermaga kapal phinisi', 'Trip phinisi 3 hari 2 malam ±Rp 2,5–5 jt per orang. Turis biasanya menginap 1–2 malam di kota sebelum & sesudah trip — peluang hostel & homestay dekat pelabuhan.'],
                    biz: ['hostel', 'Hostel dekat pelabuhan?'], npc: [['warga', 'Kapten kapal phinisi', '⛵'], ['pedagang', 'Penjual mutiara', '🦪'], ['warga', 'Dive master', '🤿']], movers: ['motor', 'motor', 'motor'] } },
  batugosok: { city: 'labuanbajo', did: 'batugosok', tpl: 'beach', name: 'Pantai Batu Gosok', icon: '🏝️ ', fill: '#E9D8A6', pull: 0.08, lm: null,
               mix: { turis: 3, asing: 7, warga: 1, pedagang: 0.5 },
               info: 'Batu Gosok: pantai sepi berpasir putih dengan bukit savana di belakangnya, 20 menit dari kota. Kawasan resort mewah dengan dermaga sendiri; tamu kebanyakan pasangan bulan madu & keluarga asing.',
               o: { left: 'savana', shops: ['guesthouse', 'cafe:RESORT', 'ruko:SNORKEL', 'guesthouse'], para: false, dunes: false, boats: true, umbrellas: 2,
                    biz: ['resort', 'Lahan resort?'], npc: [['warga', 'Staf resort', '🛎️'], ['warga', 'Nelayan', '🎣'], ['warga', 'Guide snorkeling', '🤿']], movers: ['motor'] } },
};
function spotsOfCity(cityId) { return Object.keys(SPOTS).filter(k => SPOTS[k].city === cityId); }
function spotOfDistrict(did) { return Object.keys(SPOTS).find(k => SPOTS[k].did === did) || null; }
function spotOfLandmark(name) { return Object.keys(SPOTS).find(k => SPOTS[k].lm === name) || null; }
function spotVisitors(id) {
  const s = SPOTS[id], C = CITIES[s.city];
  return Math.round(C.tourism * s.pull * seasonInfo(s.city, S.day).s * (isWeekendNight(S.day) ? 1.6 : 1) / 10) * 10;
}

// ---------- gambar bantu ----------
function wTree(g, x, y, r, col) {
  px(g, x - 2, y - 8, 4, 8, '#6D4C41');
  g.fillStyle = PO; g.beginPath(); g.arc(x, y - 8 - r, r + 1, 0, 7); g.fill();
  g.fillStyle = col || '#3B7F3F'; g.beginPath(); g.arc(x, y - 8 - r, r, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.15)'; g.beginPath(); g.arc(x - r / 3, y - 8 - r - r / 3, r / 2.5, 0, 7); g.fill();
}
function wPalm(g, x, y) {
  g.strokeStyle = PO; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 5, y - 18, x + 2, y - 34); g.stroke();
  g.strokeStyle = '#8D6E63'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 5, y - 18, x + 2, y - 34); g.stroke();
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; g.strokeStyle = PO; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 2, y - 34); g.quadraticCurveTo(x + 2 + Math.cos(a) * 9, y - 40 + Math.sin(a) * 4, x + 2 + Math.cos(a) * 15, y - 32 + Math.sin(a) * 8); g.stroke(); g.strokeStyle = '#2E8B57'; g.lineWidth = 2.5; g.stroke(); }
  px(g, x, y - 35, 4, 4, '#6D4C41');
}
function grassTex(g, x, y, w, h, base, dark) {
  px(g, x, y, w, h, base);
  for (let i = 0; i < w * h / 70; i++) px(g, x + ((i * 37) % w), y + ((i * 53) % h), 2, 1, dark);
}
function skyBand(g, W, H, top, bot) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}
function hillLayer(g, W, y, amp, col, seed) {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, y + 40);
  for (let x = 0; x <= W; x += 8) g.lineTo(x, y - amp * (0.5 + 0.5 * Math.sin(x / 47 + seed) * Math.cos(x / 83 + seed * 2)));
  g.lineTo(W, y + 40); g.closePath(); g.fill();
}
function jeepSide(g, x, y, col) {
  const wheel = cx => { g.fillStyle = PO; g.beginPath(); g.arc(cx, y - 4, 4.5, 0, 7); g.fill(); g.fillStyle = '#9AA0A6'; g.beginPath(); g.arc(cx, y - 4, 1.8, 0, 7); g.fill(); };
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y - 1, 15, 2.5, 0, 0, 7); g.fill();
  wheel(x - 9); wheel(x + 9);
  px(g, x - 15, y - 15, 30, 10, PO); px(g, x - 14, y - 14, 28, 8, col);
  px(g, x - 12, y - 23, 2, 8, PO); px(g, x + 9, y - 23, 2, 8, PO); px(g, x - 13, y - 24, 25, 2, PO);
  px(g, x - 15, y - 12, 3, 3, '#FFE9A6'); px(g, x + 15, y - 13, 3, 6, '#5D4037');
}
function drawPhinisi(g, x, y) {
  g.fillStyle = PO; g.beginPath(); g.moveTo(x - 30, y - 10); g.lineTo(x + 34, y - 12); g.lineTo(x + 24, y); g.lineTo(x - 24, y); g.closePath(); g.fill();
  g.fillStyle = '#8D5A3A'; g.beginPath(); g.moveTo(x - 28, y - 9); g.lineTo(x + 31, y - 11); g.lineTo(x + 23, y - 1); g.lineTo(x - 23, y - 1); g.closePath(); g.fill();
  px(g, x - 20, y - 14, 34, 4, '#F6F0E4');
  for (const [mx, hgt] of [[-8, 34], [10, 28]]) {
    px(g, x + mx, y - 10 - hgt, 2, hgt, PO);
    g.fillStyle = '#FDFEFE'; g.beginPath(); g.moveTo(x + mx + 2, y - 8 - hgt); g.lineTo(x + mx + 16, y - 14); g.lineTo(x + mx + 2, y - 14); g.closePath(); g.fill();
    g.strokeStyle = PO; g.lineWidth = 0.8; g.stroke();
  }
}
function drawCrater(g, cx, cy, rx, ry, water) {
  g.fillStyle = PO; g.beginPath(); g.ellipse(cx, cy, rx + 4, ry + 3, 0, 0, 7); g.fill();
  g.fillStyle = '#8E8174'; g.beginPath(); g.ellipse(cx, cy, rx + 3, ry + 2, 0, 0, 7); g.fill();
  g.fillStyle = '#6E6358'; g.beginPath(); g.ellipse(cx, cy + 2, rx - 4, ry - 4, 0, 0, 7); g.fill();
  g.fillStyle = water; g.beginPath(); g.ellipse(cx, cy + 4, rx - 12, ry - 9, 0, 0, 7); g.fill();
  for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(250,250,250,${0.55 - i * 0.1})`; g.beginPath(); g.arc(cx - 10 + i * 7, cy - 6 - i * 5, 5 + i * 2, 0, 7); g.fill(); }
}
function drawSmallPura(g, x, y) {
  px(g, x - 16, y - 4, 32, 6, PO); px(g, x - 15, y - 3, 30, 4, '#A0522D');
  for (let i = 0; i < 3; i++) { const w = 22 - i * 6; px(g, x - w / 2 - 1, y - 12 - i * 7, w + 2, 6, PO); px(g, x - w / 2, y - 11 - i * 7, w, 4, '#3A2E28'); }
  px(g, x - 6, y - 10, 12, 8, '#C1693C'); px(g, x - 2, y - 7, 4, 5, PO);
}

// ---------- pembangun peta tempat wisata ----------
function makeSpot(id, entry) {
  const sp = SPOTS[id], w = 32, h = 22, solid = new Uint8Array(w * h);
  const S_ = (x, y) => { if (x >= 0 && y >= 0 && x < w && y < h) solid[y * w + x] = 1; };
  const box = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) S_(x, y); };
  for (let y = 0; y < h; y++) { S_(0, y); S_(w - 1, y); }
  for (let x = 0; x < w; x++) S_(x, h - 1);
  const furn = [], objs = [], movers = [], fixed = [];
  const d = districtOf(sp.city, sp.did);
  const o = sp.o || {};
  const ctx = { w, h, S_, box, furn, objs, movers, fixed, d, sp, o, id };
  const cfg = SPOT_TPL[sp.tpl](ctx);
  // NPC tetap dari opsi (judul & ikon) di posisi yang disediakan template
  if (o.npc) cfg.npcSlots.forEach((slot, i) => { const n = o.npc[i]; if (n) fixed.push({ kind: n[0], title: n[1], icon: n[2], x: slot[0], y: slot[1], face: slot[2] }); });
  else cfg.npcSlots.forEach(slot => fixed.push({ kind: slot[3], title: slot[4], icon: slot[5], x: slot[0], y: slot[1], face: slot[2] }));
  // halte & papan lahan (posisi dari template)
  const [hx, hy] = cfg.halte;
  S_(hx, hy); S_(hx + 1, hy); furn.push({ y: hy * TILE + 15, draw: g => drawHalte(g, hx * TILE, hy * TILE + 15) });
  objs.push({ x: (hx + 1) * TILE + 8, y: (hy + 1) * TILE + 10, r: 20, icon: '🚏', label: 'Halte', talk: () => Walk.travelMenu() });
  const [lx, ly] = cfg.lahan;
  S_(lx, ly); furn.push({ y: ly * TILE + 14, draw: g => wLeaseSign(g, lx * TILE + 8, ly * TILE + 14) });
  objs.push({ x: lx * TILE + 8, y: (ly + 1) * TILE + 6, r: 20, icon: '📋', label: 'Lahan disewakan', talk: () => Walk.talkLahan(sp.did) });
  const th = { ...themeFor(sp.did), mix: sp.mix };
  return {
    id: 'spot:' + id, spot: id, city: sp.city, did: sp.did, theme: th, key: 'spot:' + id, name: sp.name, icon: sp.icon, w, h, solid, furn, objs, movers, fill: sp.fill,
    entries: { start: cfg.start, halte: cfg.start, fromStreet: cfg.start },
    tick: dt => tickMovers(movers, dt),
    bg: g => cfg.bg(g),
    zones: cfg.zones, fixed,
    count: Math.round(6 + Math.min(6, spotVisitors(id) / 150)),
  };
}
function wLeaseSign(g, x, y) {
  px(g, x - 1, y - 20, 2, 20, '#6E4B2A');
  px(g, x - 12, y - 30, 24, 13, PO); px(g, x - 11, y - 29, 22, 11, '#FDFEFE'); px(g, x - 11, y - 29, 22, 3, '#C0392B');
  wText(g, 'DISEWA', x, y - 22, '#C0392B', 6);
}
const bizObj = (biz, x, y) => biz && { x, y, r: 22, icon: PROP_TYPES[biz[0]].icon, label: biz[1], talk: () => Walk.talkBiz(biz[0]) };

const SPOT_TPL = {
  // Gunung/kawah: jalur jeep melingkar, bangunan/kawah di tengah, batu/pura, pinus
  volcano({ w, h, S_, box, furn, objs, movers, o, id, sp }) {
    const ground = o.ground || ['#6FA055', '#5E8F4A'], track = o.track || '#8B7B65', center = o.center || 'bunker';
    const jeepCols = o.jeepCols || ['#4E6B3A', '#C0392B', '#F4D03F', '#2C3E50'];
    const rock = o.rock === undefined ? 'alien' : o.rock;
    box(0, 0, w - 1, 4);
    box(13, 10, 18, 12);
    if (rock) box(7, 11, 8, 12);
    const pines = ground[0] === '#6FA055' || ground[0] === '#5E8F4A' ? [[2, 6], [2, 9], [2, 12], [29, 6], [29, 9], [29, 12], [29, 15], [11, 15], [21, 15], [24, 10]] : [[2, 6], [29, 6], [29, 15]];
    for (const [x, y] of pines) { S_(x, y); furn.push({ y: y * TILE + 12, draw: g => wPine(g, x * TILE + 8, y * TILE + 12) }); }
    for (let i = 0; i < 3; i++) { const x = 5 + i * 3; S_(x, 19); S_(x + 1, 19); furn.push({ y: 19 * TILE + 14, draw: g => jeepSide(g, x * TILE + 16, 19 * TILE + 14, jeepCols[i]) }); }
    const ml = makeMovers({ lanes: [
      { axis: 'x', at: 7 * TILE + 10, dir: 1, from: 3 * TILE, to: 29 * TILE, n: 2, kinds: ['car'] },
      { axis: 'x', at: 17 * TILE + 10, dir: -1, from: 3 * TILE, to: 29 * TILE, n: 2, kinds: ['car'] },
    ] }, id + S.day);
    ml.forEach((v, i) => { v.col = jeepCols[i % 4]; v.draw = g => jeepSide(g, v.x, v.y, v.col); });
    movers.push(...ml);
    objs.push({ x: 16 * TILE, y: 13 * TILE + 8, r: 24, icon: sp.icon.trim(), label: o.centerObj || 'Bunker Kaliadem', talk: () => Walk.talkSpotInfo(id) });
    const biz = o.biz || ['jeep', 'Basecamp jeep'];
    objs.push(bizObj(biz, 8 * TILE + 8, 18 * TILE + 8));
    return {
      start: { x: 5 * TILE + 8, y: 10 * TILE + 8, face: 'r' }, halte: [9, 14], lahan: [27, 18],
      zones: [[3, 5, 28, 6], [3, 8, 28, 16], [12, 18, 26, 20]],
      npcSlots: [[14 * TILE + 8, 19 * TILE + 8, 'l', 'warga', 'Driver jeep', '🚙'], [24 * TILE + 8, 19 * TILE + 8, 'd', 'pedagang', 'Penjual jadah tempe', '🍘']],
      bg: g => {
        const W = w * TILE;
        skyBand(g, W, 5 * TILE, '#9ED3F0', '#D9EEF7');
        if (o.mountain === 'flat') {
          g.fillStyle = PO; g.beginPath(); g.moveTo(40, 5 * TILE); g.lineTo(150, 18); g.lineTo(380, 14); g.lineTo(480, 5 * TILE); g.fill();
          g.fillStyle = '#6E7F5E'; g.beginPath(); g.moveTo(44, 5 * TILE); g.lineTo(151, 20); g.lineTo(379, 16); g.lineTo(476, 5 * TILE); g.fill();
          for (let i = 0; i < 3; i++) { g.fillStyle = `rgba(240,240,240,${0.7 - i * 0.15})`; g.beginPath(); g.arc(270 + i * 8, 12 - i * 2, 6 + i * 2, 0, 7); g.fill(); }
        } else {
          g.fillStyle = PO; g.beginPath(); g.moveTo(90, 5 * TILE); g.lineTo(240, 6); g.lineTo(272, 6); g.lineTo(430, 5 * TILE); g.fill();
          g.fillStyle = o.mountainCol || '#7A6E64'; g.beginPath(); g.moveTo(93, 5 * TILE); g.lineTo(241, 8); g.lineTo(271, 8); g.lineTo(427, 5 * TILE); g.fill();
          g.fillStyle = '#968A7E'; g.beginPath(); g.moveTo(241, 8); g.lineTo(271, 8); g.lineTo(300, 5 * TILE); g.lineTo(256, 5 * TILE); g.fill();
          for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(240,240,240,${0.8 - i * 0.12})`; g.beginPath(); g.arc(256 + i * 9, 4 - i * 2, 7 + i * 2, 0, 7); g.fill(); }
        }
        hillLayer(g, W, 4 * TILE + 8, 10, ground[0] === '#B8A88C' ? '#8E7F6A' : '#3E6B3A', 1);
        grassTex(g, 0, 5 * TILE, W, (h - 5) * TILE, ground[0], ground[1]);
        px(g, 3 * TILE, 7 * TILE, 26 * TILE, 2 * TILE, track); px(g, 3 * TILE, 16 * TILE, 26 * TILE, 2 * TILE, track);
        px(g, 3 * TILE, 7 * TILE, 2 * TILE, 11 * TILE, track); px(g, 27 * TILE, 7 * TILE, 2 * TILE, 11 * TILE, track);
        for (let i = 0; i < 160; i++) px(g, 3 * TILE + ((i * 61) % (26 * TILE)), (i % 2 ? 7 : 16) * TILE + ((i * 17) % 28), 2, 1, '#6E6152');
        px(g, 0, 18 * TILE, W, 3 * TILE, '#9C8C74'); for (let i = 0; i < 90; i++) px(g, (i * 53) % W, 18 * TILE + ((i * 29) % 46), 2, 1, '#85765F');
        if (center === 'crater') {
          drawCrater(g, 16 * TILE, 11 * TILE + 6, 52, 26, o.craterCol || '#9FD9C9');
          wText(g, o.centerLabel || 'KAWAH', 16 * TILE, 9 * TILE - 6, '#2C2C2C', 7);
        } else {
          g.fillStyle = PO; g.beginPath(); g.ellipse(16 * TILE, 12 * TILE + 6, 50, 26, 0, Math.PI, 0); g.fill();
          g.fillStyle = '#A8A39A'; g.beginPath(); g.ellipse(16 * TILE, 12 * TILE + 6, 48, 24, 0, Math.PI, 0); g.fill();
          px(g, 16 * TILE - 9, 12 * TILE - 8, 18, 14, PO); px(g, 16 * TILE - 8, 12 * TILE - 7, 16, 13, '#3A3530');
          wText(g, o.centerLabel || 'BUNKER KALIADEM', 16 * TILE, 10 * TILE - 8, '#2C2C2C', 7);
        }
        if (rock === 'alien') {
          g.fillStyle = PO; g.beginPath(); g.ellipse(8 * TILE, 12 * TILE + 6, 18, 14, 0, 0, 7); g.fill();
          g.fillStyle = '#5D5A55'; g.beginPath(); g.ellipse(8 * TILE, 12 * TILE + 5, 16, 12, 0, 0, 7); g.fill();
          px(g, 8 * TILE - 6, 12 * TILE, 3, 3, '#3A3835'); px(g, 8 * TILE + 3, 12 * TILE, 3, 3, '#3A3835'); px(g, 8 * TILE - 3, 12 * TILE + 8, 6, 2, '#3A3835');
          wText(g, 'BATU ALIEN', 8 * TILE, 10 * TILE + 4, '#2C2C2C', 6);
        } else if (rock === 'pura') {
          drawSmallPura(g, 8 * TILE, 13 * TILE);
          wText(g, o.rockLabel || 'PURA', 8 * TILE, 10 * TILE + 2, '#2C2C2C', 6);
        }
      },
    };
  },

  // Pantai: latar bukit/toko/savana, pasir, laut; opsi paralayang, gumuk pasir, kapal, surfer
  beach({ w, h, S_, box, furn, objs, movers, o, id, sp }) {
    const left = o.left || 'hills', shops = o.shops || ['warung:SEAFOOD', 'ruko:SEWA ATV', 'warung:ES KELAPA', 'guesthouse'];
    const para = o.para !== false, dunes = o.dunes !== false;
    box(0, 0, w - 1, 4); box(0, 15, w - 1, h - 1);
    if (dunes) for (const [x, y] of [[9, 6], [10, 6], [5, 8], [6, 8]]) S_(x, y);
    const kinds = o.movers || ['andong', 'andong', 'motor'];
    movers.push(...makeMovers({ lanes: [
      { axis: 'x', at: 13 * TILE + 8, dir: 1, from: -40, to: w * TILE + 40, n: kinds.length, kinds },
      { axis: 'x', at: 10 * TILE + 4, dir: -1, from: -40, to: w * TILE + 40, n: 2, kinds },
    ] }, id + S.day));
    const um = [[13, 7], [20, 7], [26, 11], [8, 11], [17, 12]].slice(0, o.umbrellas || 3);
    for (const [x, y] of um) { S_(x, y); furn.push({ y: y * TILE + 14, draw: g => drawUmbrella(g, x * TILE + 8, y * TILE + 14) }); }
    if (o.boats) for (const [x, y] of [[8, 17], [22, 19]]) furn.push({ y: 22 * TILE, draw: g => drawPhinisi(g, x * TILE, y * TILE) });
    if (left === 'savana' || left === 'shops') for (const x of [3, 27]) { S_(x, 9); furn.push({ y: 9 * TILE + 14, draw: g => wPalm(g, x * TILE + 8, 9 * TILE + 14) }); }
    objs.push({ x: 16 * TILE, y: 14 * TILE + 6, r: 26, icon: '🌊', label: o.shoreObj || 'Bibir pantai', talk: () => Walk.talkSpotInfo(id) });
    if (dunes) objs.push({ x: 7 * TILE, y: 9 * TILE + 8, r: 22, icon: '🏜️', label: 'Gumuk Pasir', talk: () => Walk.say({ who: { name: 'Gumuk Pasir Parangkusumo', emoji: '🏜️' }, text: 'Bukit pasir langka di Asia Tenggara, terbentuk dari pasir Merapi yang terbawa sungai lalu diterbangkan angin laut. Wisatawan main sandboarding & foto prewedding di sini.' }) });
    if (o.extra) { const [ic, lb, nm, tx] = o.extra; objs.push({ x: 7 * TILE, y: 12 * TILE + 8, r: 22, icon: ic, label: lb, talk: () => Walk.say({ who: { name: nm, emoji: ic }, text: tx }) }); }
    objs.push(bizObj(o.biz || ['beachclub', 'Beach club?'], 24 * TILE, 5 * TILE + 10));
    return {
      start: { x: 4 * TILE + 8, y: 6 * TILE + 8, face: 'd' }, halte: [1, 5], lahan: [29, 6],
      zones: [[2, 5, 29, 14]],
      npcSlots: [[3 * TILE + 8, 12 * TILE + 8, 'r', 'becak', 'Kusir andong', '🐴'], [18 * TILE + 8, 5 * TILE + 12, 'd', 'pedagang', 'Penjual es kelapa', '🥥'], [22 * TILE + 8, 14 * TILE, 'd', 'warga', 'Tim SAR pantai', '🛟']],
      bg: g => {
        const W = w * TILE;
        skyBand(g, W, 5 * TILE, '#8FCBEF', '#CFEAF7');
        if (left === 'hills') {
          hillLayer(g, 16 * TILE, 4 * TILE, 30, '#4E7F45', 3); hillLayer(g, 16 * TILE, 5 * TILE, 14, '#3E6B3A', 5);
        } else if (left === 'savana') {
          hillLayer(g, 16 * TILE, 4 * TILE, 34, '#C2B067', 2); hillLayer(g, 16 * TILE, 5 * TILE, 16, '#A89A55', 4);
          for (let i = 0; i < 20; i++) px(g, (i * 37) % (16 * TILE), 3 * TILE + ((i * 13) % 26), 2, 2, '#7E8F45');
        }
        if (para) {
          g.fillStyle = PO; g.beginPath(); g.ellipse(100, 22, 17, 6, 0, Math.PI, 0); g.fill(); g.fillStyle = '#E74C3C'; g.beginPath(); g.ellipse(100, 22, 15, 4.5, 0, Math.PI, 0); g.fill();
          g.strokeStyle = PO; g.lineWidth = 0.6; g.beginPath(); g.moveTo(86, 22); g.lineTo(100, 36); g.lineTo(114, 22); g.stroke(); px(g, 98, 35, 4, 5, '#2C3E50');
        }
        const sx = left === 'shops' ? 0 : 16;
        shops.forEach((s, i) => { const [k, l] = s.split(':'); facade(g, (sx + i * 4) * TILE, TILE, 4 * TILE, k, l || '', id + i); });
        px(g, 0, 5 * TILE, W, 10 * TILE, '#E9D8A6'); for (let i = 0; i < 220; i++) px(g, (i * 47) % W, 5 * TILE + ((i * 31) % (10 * TILE)), 2, 1, '#D4BF86');
        if (dunes) for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#E0C98E' : '#EFDDA8'; g.beginPath(); g.ellipse(5 * TILE + i * 22, 8 * TILE + (i % 2) * 14, 34, 12, 0, Math.PI, 0); g.fill(); }
        px(g, 0, 13 * TILE + 10, W, 1, '#C9B27A'); px(g, 0, 10 * TILE + 6, W, 1, '#C9B27A');
        px(g, 0, 14 * TILE + 8, W, 8, '#D8C48E');
        const sea = o.boats ? ['#2BB3C0', '#1C8FA8'] : ['#3D9BD6', '#2E86C1'];
        px(g, 0, 15 * TILE, W, 7 * TILE, sea[0]); px(g, 0, 15 * TILE, W, 3, '#FFFFFF');
        for (let y = 16; y < 22; y++) for (let x = (y % 2) * 9; x < W; x += 26) px(g, x, y * TILE + 4, 12, 1, 'rgba(255,255,255,.55)');
        px(g, 0, 19 * TILE, W, 3 * TILE, sea[1]);
        if (o.boats) { px(g, 14 * TILE, 14 * TILE, 3 * TILE, 5 * TILE, PO); px(g, 14 * TILE + 1, 14 * TILE, 3 * TILE - 2, 5 * TILE - 1, '#A86E43'); for (let y = 14 * TILE + 4; y < 19 * TILE; y += 5) px(g, 14 * TILE + 1, y, 3 * TILE - 2, 1, '#8D5A3A'); }
        if (o.surf) for (const [x, y] of [[90, 17], [260, 18], [400, 16]]) {
          px(g, x - 10, y * TILE + 8, 20, 3, PO); px(g, x - 9, y * TILE + 8, 18, 2, '#F1C40F');
          px(g, x - 2, y * TILE - 4, 5, 12, PO); px(g, x - 1, y * TILE - 3, 3, 10, '#2C3E50'); px(g, x - 2, y * TILE - 9, 5, 5, '#D9A07A');
          px(g, x - 20, y * TILE + 12, 40, 2, '#FFFFFF');
        }
      },
    };
  },

  // Perbukitan: kebun/teh/sawah bertingkat, danau/sungai, gardu pandang atau ayunan
  hills({ w, h, S_, box, furn, objs, movers, o, id, sp }) {
    const crop = o.crop || 'kebun', lake = o.lake || ['WADUK SERMO', '#4FA3C7'];
    box(0, 0, w - 1, 4); box(18, 14, 30, 20);
    box(21, 7, 23, 8);
    for (const [x, y] of [[2, 6], [15, 6], [16, 10], [12, 12], [26, 11], [29, 8], [3, 16], [9, 19], [15, 17]]) {
      S_(x, y); const c = (x * 7 + y) % 3;
      furn.push({ y: y * TILE + 12, draw: crop === 'sawah' && c === 0 ? g => wPalm(g, x * TILE + 8, y * TILE + 12) : g => wTree(g, x * TILE + 8, y * TILE + 12, 7, ['#3B7F3F', '#2E6B34', '#4E8A48'][c]) });
    }
    objs.push({ x: 22 * TILE + 8, y: 9 * TILE + 10, r: 24, icon: o.garduStyle === 'swing' ? '🎢' : '🌄', label: o.gardu || 'Gardu Pandang', talk: () => Walk.talkSpotInfo(id) });
    objs.push(bizObj(o.biz || ['glamping', 'Lahan glamping?'], 24 * TILE, 13 * TILE + 8));
    objs.push(bizObj(o.biz2 || ['agro', 'Kebun'], 7 * TILE, 12 * TILE + 8));
    const cropCol = { kebun: ['#5E9B37', '#4E8A2E', '#F39C12'], teh: ['#3F8F3A', '#2F7A30', '#5FB04F'], sawah: ['#8BC34A', '#7CB342', '#B3E5FC'] }[crop];
    return {
      start: { x: 3 * TILE + 8, y: 7 * TILE + 8, face: 'd' }, halte: [1, 5], lahan: [13, 6],
      zones: [[2, 6, 16, 19], [17, 6, 29, 12]],
      npcSlots: [[10 * TILE + 8, 6 * TILE + 8, 'd', 'pedagang', 'Penjual kopi Menoreh', '☕'], [20 * TILE + 8, 10 * TILE + 8, 'r', 'warga', 'Pengelola wisata desa', '🧑‍🌾']],
      bg: g => {
        const W = w * TILE;
        skyBand(g, W, 5 * TILE, '#A9D8F2', '#E3F2F9');
        hillLayer(g, W, 3 * TILE, 26, '#6E9C7A', 0); hillLayer(g, W, 4 * TILE, 20, '#4F8A55', 2); hillLayer(g, W, 5 * TILE, 10, '#3B7044', 4);
        g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 3 * TILE + 6, W, 6);
        grassTex(g, 0, 5 * TILE, W, (h - 5) * TILE, '#7FB069', '#6E9F5A');
        for (let y = 11 * TILE; y < 20 * TILE; y += 9) {
          px(g, 2 * TILE, y, 14 * TILE, 5, cropCol[0]);
          for (let x = 2 * TILE; x < 16 * TILE; x += 7) px(g, x, y + 1, 4, 3, crop === 'sawah' ? ((x / 7 + y) % 4 ? cropCol[1] : cropCol[2]) : (x / 7 + y) % 3 ? cropCol[1] : cropCol[2]);
          px(g, 2 * TILE, y + 5, 14 * TILE, 2, crop === 'sawah' ? '#6D8B3A' : '#8D6E63');
        }
        px(g, 3 * TILE, 6 * TILE, 2 * TILE, 4 * TILE, '#C8A87A'); px(g, 3 * TILE, 9 * TILE, 18 * TILE, 2 * TILE - 4, '#C8A87A');
        px(g, 18 * TILE, 14 * TILE - 4, 13 * TILE, 4, '#8D6E63');
        px(g, 18 * TILE, 14 * TILE, 13 * TILE, 7 * TILE, lake[1]);
        for (let i = 0; i < 18; i++) px(g, 18 * TILE + 8 + ((i * 41) % (12 * TILE)), 15 * TILE + ((i * 23) % (5 * TILE)), 10, 1, 'rgba(255,255,255,.5)');
        wText(g, lake[0], 24 * TILE, 17 * TILE, lake[1] === '#BFE8E0' ? '#2E6B64' : '#FFFFFF', 7);
        const gx = 22 * TILE + 8, gy = 9 * TILE;
        if (o.garduStyle === 'swing') {
          px(g, gx - 22, gy - 50, 4, 52, PO); px(g, gx + 18, gy - 50, 4, 52, PO); px(g, gx - 21, gy - 49, 2, 50, '#8D6E63'); px(g, gx + 19, gy - 49, 2, 50, '#8D6E63');
          px(g, gx - 22, gy - 52, 44, 4, PO); px(g, gx - 21, gy - 51, 42, 2, '#A86E43');
          g.strokeStyle = PO; g.lineWidth = 1; g.beginPath(); g.moveTo(gx - 6, gy - 48); g.lineTo(gx - 2, gy - 12); g.moveTo(gx + 6, gy - 48); g.lineTo(gx + 10, gy - 12); g.stroke();
          px(g, gx - 5, gy - 13, 18, 3, '#6D4C41');
          for (let i = 0; i < 5; i++) px(g, gx - 30 + i * 3, gy - 56 + (i % 2) * 2, 4, 3, ['#E74C3C', '#F1C40F', '#FFFFFF', '#9B59B6', '#2ECC71'][i]);
        } else {
          g.fillStyle = PO; g.beginPath(); g.arc(gx, gy - 22, 22, 0, 7); g.fill(); g.fillStyle = '#2E6B34'; g.beginPath(); g.arc(gx, gy - 22, 21, 0, 7); g.fill();
          px(g, gx - 3, gy - 10, 6, 12, '#6D4C41');
          px(g, gx - 22, gy - 40, 44, 5, PO); px(g, gx - 21, gy - 39, 42, 3, '#A86E43');
          for (let i = -20; i <= 20; i += 5) px(g, gx + i, gy - 46, 1, 6, '#6D4C41'); px(g, gx - 21, gy - 46, 42, 1, '#6D4C41');
          px(g, gx + 10, gy - 52, 6, 7, '#E74C3C');
        }
      },
    };
  },

  // Alun-alun: tembok/gedung bersejarah di utara, lapangan di tengah, jalan keliling
  square({ w, h, S_, box, furn, objs, movers, o, id, sp }) {
    const wall = o.wall || 'kraton', center = o.center || 'beringin';
    box(0, 0, w - 1, 4);
    if (center === 'beringin') { box(12, 11, 13, 12); box(18, 11, 19, 12); }
    else if (center === 'bianglala') box(14, 10, 17, 13);
    else if (center === 'tugu') box(13, 11, 18, 14);
    else for (const [x, y] of [[8, 12], [23, 12]]) { S_(x, y); furn.push({ y: y * TILE + 12, draw: g => wTree(g, x * TILE + 8, y * TILE + 12, 9, '#3B7F3F') }); }
    S_(6, 17); S_(7, 17); furn.push({ y: 17 * TILE + 14, draw: (g, t) => drawAngkringan(g, 6 * TILE, 17 * TILE + 14, t) });
    const ml = makeMovers({ lanes: [
      { axis: 'x', at: 6 * TILE + 12, dir: 1, from: -40, to: w * TILE + 40, n: 3, kinds: ['car', 'becak', 'motor'] },
      { axis: 'x', at: 20 * TILE + 4, dir: -1, from: -40, to: w * TILE + 40, n: 3, kinds: ['car', 'car', 'motor'] },
    ] }, id + S.day);
    if (o.odong !== false) ml.forEach(v => { if (v.k === 'car') { v.odong = true; v.draw = (g, t) => drawOdong(g, v, t); } });
    if (sp.city !== 'jogja') ml.forEach(v => { if (v.k === 'becak') v.k = 'motor'; });
    movers.push(...ml);
    if (center === 'beringin') objs.push({ x: 16 * TILE, y: 13 * TILE + 8, r: 24, icon: '🌳', label: 'Beringin kembar', talk: () => Walk.talkMasangin() });
    if (center === 'bianglala') objs.push({ x: 16 * TILE, y: 14 * TILE + 8, r: 24, icon: '🎡', label: 'Bianglala', talk: () => Walk.say({ who: { name: 'Bianglala alun-alun', emoji: '🎡' }, text: 'Naik bianglala ±Rp 5 rb, antre panjang tiap akhir pekan. Keluarga dari Surabaya & Jakarta memenuhi alun-alun — tanda permintaan wahana & penginapan keluarga di Batu tinggi.' }) });
    objs.push({ x: 16 * TILE, y: 5 * TILE + 10, r: 24, icon: sp.icon.trim(), label: o.gateObj || 'Plengkung Gading', talk: () => Walk.talkSpotInfo(id) });
    if (o.biz) objs.push(bizObj(o.biz, 24 * TILE, 16 * TILE + 8));
    return {
      start: { x: 4 * TILE + 8, y: 9 * TILE + 8, face: 'r' }, halte: [1, 8], lahan: [28, 16],
      zones: [[3, 9, 28, 18]],
      npcSlots: [[8 * TILE + 8, 17 * TILE + 10, 'l', 'pedagang', 'Penjual wedang ronde', '🥣'], [15 * TILE + 8, 15 * TILE + 8, 'u', 'warga', 'Penyewa penutup mata', '🙈'], [27 * TILE, 9 * TILE + 8, 'l', 'becak', 'Tukang becak', '🛺']],
      bg: g => {
        const W = w * TILE, gx = 16 * TILE;
        if (wall === 'kraton') {
          px(g, 0, 0, W, 5 * TILE, '#F3EEDF');
          for (let x = 0; x < W; x += 10) px(g, x, 0, 6, 5, '#E3DCC6');
          px(g, 0, 5 * TILE - 8, W, 8, '#D8CFB5'); px(g, 0, 5 * TILE - 9, W, 1, PO);
          px(g, gx - 40, 4, 80, 5 * TILE - 4, PO); px(g, gx - 39, 5, 78, 5 * TILE - 6, '#FBF8EE');
          g.fillStyle = PO; g.beginPath(); g.ellipse(gx, 5 * TILE, 22, 40, 0, Math.PI, 0); g.fill();
          g.fillStyle = '#4A4E55'; g.beginPath(); g.ellipse(gx, 5 * TILE, 20, 38, 0, Math.PI, 0); g.fill();
          for (const dx of [-34, 26]) px(g, gx + dx, 12, 8, 30, '#E9E1C9');
          wText(g, 'PLENGKUNG GADING', gx, 8, '#7B241C', 6);
        } else {
          skyBand(g, W, 5 * TILE, '#A9D8F2', '#E3F2F9');
          for (let x = 0; x < W; x += 40) wTreeBg(g, x + 10, 5 * TILE);
          if (wall === 'sate') {
            px(g, gx - 120, 22, 240, 5 * TILE - 22, PO); px(g, gx - 119, 23, 238, 5 * TILE - 24, '#F6F0E4');
            px(g, gx - 122, 18, 244, 6, '#8D6E63');
            for (let x = gx - 112; x < gx + 112; x += 16) { px(g, x, 32, 8, 12, PO); px(g, x + 1, 33, 6, 10, '#9FDBF7'); px(g, x, 54, 8, 12, PO); px(g, x + 1, 55, 6, 10, '#9FDBF7'); }
            px(g, gx - 22, 4, 44, 18, PO); px(g, gx - 21, 5, 42, 16, '#F6F0E4'); px(g, gx - 24, 2, 48, 4, '#8D6E63');
            px(g, gx - 1, -6, 2, 10, PO); for (let i = 0; i < 4; i++) { g.fillStyle = PO; g.beginPath(); g.arc(gx, -4 + i * 2.5, 1.6, 0, 7); g.fill(); }
            px(g, gx - 12, 60, 24, 20, PO); px(g, gx - 11, 61, 22, 19, '#6D4C41');
            wText(g, 'GEDUNG SATE', gx, 13, '#7B241C', 6);
          } else {
            px(g, gx - 100, 18, 200, 5 * TILE - 18, PO); px(g, gx - 99, 19, 198, 5 * TILE - 20, '#FBF8EE');
            g.fillStyle = PO; g.beginPath(); g.moveTo(gx - 106, 20); g.lineTo(gx, 0); g.lineTo(gx + 106, 20); g.fill();
            g.fillStyle = '#B5532E'; g.beginPath(); g.moveTo(gx - 102, 19); g.lineTo(gx, 2); g.lineTo(gx + 102, 19); g.fill();
            for (let x = gx - 90; x < gx + 90; x += 18) { px(g, x, 30, 4, 46, '#E3DCC6'); }
            for (let x = gx - 82; x < gx + 82; x += 18) { px(g, x, 36, 9, 14, PO); px(g, x + 1, 37, 7, 12, '#9FDBF7'); }
            px(g, gx - 12, 56, 24, 24, PO); px(g, gx - 11, 57, 22, 23, '#6D4C41');
            wText(g, (o.gateObj || 'BALAI KOTA').toUpperCase(), gx, 26, '#7B241C', 6);
          }
        }
        asphalt(g, 0, 5 * TILE, W, 3 * TILE); asphalt(g, 0, 19 * TILE, W, 2 * TILE);
        for (let x = 4; x < W; x += 22) { px(g, x, 6 * TILE + 7, 12, 2, '#EDE6C8'); }
        pave(g, 0, 8 * TILE, W, TILE); pave(g, 0, 18 * TILE, W, TILE);
        if (center === 'beringin' || center === 'bianglala') { px(g, 0, 9 * TILE, W, 9 * TILE, '#DCCB9D'); for (let i = 0; i < 200; i++) px(g, (i * 43) % W, 9 * TILE + ((i * 37) % (9 * TILE)), 2, 1, '#C9B585'); }
        else grassTex(g, 0, 9 * TILE, W, 9 * TILE, '#8CC06A', '#7AAE5A');
        for (let i = 0; i < 60; i++) px(g, 3 * TILE + ((i * 71) % (26 * TILE)), 9 * TILE + 4 + ((i * 13) % (8 * TILE)), 3, 2, '#9CBF6A');
        if (center === 'beringin') for (const bx of [13, 19]) {
          const cx = bx * TILE, cy = 12 * TILE;
          px(g, cx - 20, cy - 4, 40, 22, PO); px(g, cx - 19, cy - 3, 38, 20, '#E8E1CC'); for (let i = -18; i < 18; i += 4) px(g, cx + i, cy - 3, 1, 20, '#B8AE92');
          px(g, cx - 4, cy - 8, 8, 18, '#5D4037');
          g.fillStyle = PO; g.beginPath(); g.arc(cx, cy - 22, 27, 0, 7); g.fill(); g.fillStyle = '#2E6B34'; g.beginPath(); g.arc(cx, cy - 22, 26, 0, 7); g.fill();
          g.fillStyle = '#3B7F3F'; g.beginPath(); g.arc(cx - 8, cy - 28, 14, 0, 7); g.arc(cx + 10, cy - 18, 12, 0, 7); g.fill();
          for (let i = -16; i <= 16; i += 4) px(g, cx + i, cy - 8, 1, 10, '#6D4C41');
        }
        if (center === 'bianglala') {
          const cx = gx, cy = 11 * TILE, R = 30;
          g.strokeStyle = PO; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 18, 14 * TILE); g.lineTo(cx, cy); g.lineTo(cx + 18, 14 * TILE); g.stroke();
          g.strokeStyle = '#ECF0F1'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
          for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); px(g, cx + Math.cos(a) * R - 4, cy + Math.sin(a) * R - 3, 8, 7, ['#E74C3C', '#3498DB', '#F1C40F', '#9B59B6'][i % 4]); }
        }
        if (center === 'tugu') {
          const cx = gx + 8, cy = 13 * TILE;
          g.fillStyle = PO; g.beginPath(); g.ellipse(cx, cy, 52, 30, 0, 0, 7); g.fill(); g.fillStyle = '#4FA3C7'; g.beginPath(); g.ellipse(cx, cy, 50, 28, 0, 0, 7); g.fill();
          for (let i = 0; i < 9; i++) { g.fillStyle = '#4CAF50'; g.beginPath(); g.arc(cx - 40 + (i * 37) % 80, cy - 16 + (i * 23) % 30, 4, 0, 7); g.fill(); if (i % 2) { g.fillStyle = '#F48FB1'; g.beginPath(); g.arc(cx - 40 + (i * 37) % 80, cy - 16 + (i * 23) % 30, 1.8, 0, 7); g.fill(); } }
          px(g, cx - 6, cy - 46, 12, 46, PO); px(g, cx - 5, cy - 45, 10, 44, '#ECF0F1'); px(g, cx - 2, cy - 56, 4, 12, PO); px(g, cx - 1, cy - 55, 2, 10, '#F1C40F');
        }
      },
    };
  },

  // Candi/pura: kompleks di utara, jalur batu, panggung pertunjukan, loket
  temple({ w, h, S_, box, furn, objs, movers, o, id, sp }) {
    const meru = o.style === 'meru';
    box(0, 0, w - 1, 6);
    box(25, 9, 29, 11);
    S_(21, 18); S_(22, 18);
    for (const [x, y] of [[3, 9], [3, 13], [9, 16], [10, 9], [22, 14], [28, 15], [6, 19], [27, 19]]) {
      S_(x, y); furn.push({ y: y * TILE + 12, draw: meru && (x + y) % 2 ? g => wPalm(g, x * TILE + 8, y * TILE + 12) : g => wTree(g, x * TILE + 8, y * TILE + 12, 8, '#3B7F3F') });
    }
    furn.push({ y: 18 * TILE + 14, draw: g => { const x = 21 * TILE; px(g, x, 18 * TILE - 10, 32, 24, PO); px(g, x + 1, 18 * TILE - 9, 30, 22, '#E8D2B0'); px(g, x - 2, 18 * TILE - 14, 36, 6, '#7B241C'); px(g, x + 6, 18 * TILE - 4, 20, 8, '#9FDBF7'); wText(g, 'TIKET', x + 16, 18 * TILE + 10, '#7B241C', 6); } });
    objs.push({ x: 16 * TILE, y: 7 * TILE + 10, r: 26, icon: sp.icon.trim(), label: o.centerObj || 'Candi Siwa', talk: () => Walk.talkSpotInfo(id) });
    const stageText = o.stageText || 'Sendratari Ramayana Prambanan dipentaskan di panggung terbuka dengan latar candi saat malam bulan purnama musim kemarau. Penonton menginap semalam dulu — peluang untuk penginapan dekat Prambanan & Jl. Solo.';
    objs.push({ x: 27 * TILE, y: 12 * TILE + 10, r: 24, icon: '🎭', label: o.stageObj || 'Sendratari Ramayana', talk: () => Walk.say({ who: { name: o.stageObj || 'Panggung Ramayana', emoji: '🎭' }, text: stageText }) });
    objs.push(bizObj(o.biz || ['cafe', 'Kafe dekat candi?'], 12 * TILE, 17 * TILE + 8));
    return {
      start: { x: 15 * TILE + 8, y: 9 * TILE + 8, face: 'u' }, halte: [11, 13], lahan: [4, 17],
      zones: [[2, 7, 29, 20]],
      npcSlots: [[18 * TILE + 8, 9 * TILE + 8, 'l', 'warga', 'Pemandu candi', '🧭'], [19 * TILE + 8, 18 * TILE + 8, 'u', 'pedagang', 'Penjual topi & suvenir', '🧢']],
      bg: g => {
        const W = w * TILE;
        if (o.backdrop === 'sea') {
          skyBand(g, W, 4 * TILE, '#F5B97A', '#FCE3B5');
          g.fillStyle = '#F39C12'; g.beginPath(); g.arc(26 * TILE, 3 * TILE, 14, 0, 7); g.fill();
          px(g, 0, 4 * TILE, W, 3 * TILE, '#2E86C1'); for (let x = 0; x < W; x += 20) px(g, x, 4 * TILE + 8 + (x % 3) * 6, 10, 1, 'rgba(255,255,255,.5)');
          g.fillStyle = '#8D7B68'; g.beginPath(); g.moveTo(6 * TILE, 7 * TILE); g.lineTo(9 * TILE, 3 * TILE); g.lineTo(23 * TILE, 3 * TILE); g.lineTo(26 * TILE, 7 * TILE); g.fill();
        } else { skyBand(g, W, 7 * TILE, '#9ED3F0', '#E0F1F8'); hillLayer(g, W, 6 * TILE, 8, '#5E8F4A', 6); }
        const candi = (cx, base, hh, ww) => {
          for (let i = 0; i < 6; i++) { const tw = ww * (1 - i * 0.14), th = hh / 7; px(g, cx - tw / 2 - 1, base - (i + 1) * th - 1, tw + 2, th + 2, PO); px(g, cx - tw / 2, base - (i + 1) * th, tw, th, i % 2 ? '#8E8174' : '#A3968A'); for (let x = cx - tw / 2 + 3; x < cx + tw / 2 - 3; x += 6) px(g, x, base - (i + 1) * th + 2, 2, 2, '#6E6358'); }
          px(g, cx - 2, base - hh - 8, 4, 10, PO); px(g, cx - 1, base - hh - 7, 2, 8, '#A3968A');
          px(g, cx - 5, base - hh / 7 + 2, 10, hh / 7 - 2, '#3A332C');
        };
        const meruT = (cx, base, hh, ww, tiers) => {
          px(g, cx - ww / 2 - 1, base - hh * 0.3 - 1, ww + 2, hh * 0.3 + 2, PO); px(g, cx - ww / 2, base - hh * 0.3, ww, hh * 0.3, '#B5654A');
          px(g, cx - 4, base - hh * 0.2, 8, hh * 0.2, '#3A2E28');
          for (let i = 0; i < tiers; i++) { const tw = ww * (1.1 - i * 0.16), y = base - hh * 0.3 - (i + 1) * (hh * 0.7 / tiers); px(g, cx - tw / 2 - 1, y - 1, tw + 2, hh * 0.7 / tiers * 0.7 + 2, PO); px(g, cx - tw / 2, y, tw, hh * 0.7 / tiers * 0.7, '#3A2E28'); }
          px(g, cx - 1, base - hh - 6, 2, 8, '#D4AC0D');
        };
        if (meru) { meruT(16 * TILE, 7 * TILE, 90, 54, 7); meruT(10 * TILE, 7 * TILE, 56, 34, 3); meruT(22 * TILE, 7 * TILE, 56, 34, 3); }
        else {
          candi(16 * TILE, 7 * TILE, 98, 66);
          candi(9 * TILE, 7 * TILE, 70, 46); candi(23 * TILE, 7 * TILE, 70, 46);
          for (let i = 0; i < 8; i++) candi((2 + i * 4 + (i > 3 ? 1 : 0)) * TILE, 7 * TILE, 24, 16);
        }
        grassTex(g, 0, 7 * TILE, W, (h - 7) * TILE, sp.fill === '#7FB069' ? '#7FB069' : sp.fill, '#6E9F5A');
        const stone = (x, y, ww, hh) => { px(g, x, y, ww, hh, '#BFB5A4'); for (let yy = y; yy < y + hh; yy += 6) for (let xx = x + ((yy / 6) % 2) * 5; xx < x + ww; xx += 10) px(g, xx, yy, 1, 6, '#A39886'), px(g, x, yy, ww, 1, '#A39886'); };
        stone(14 * TILE, 7 * TILE, 4 * TILE, 14 * TILE); stone(3 * TILE, 11 * TILE, 26 * TILE, 2 * TILE);
        px(g, 25 * TILE - 1, 9 * TILE - 1, 5 * TILE + 2, 3 * TILE + 2, PO); px(g, 25 * TILE, 9 * TILE, 5 * TILE, 3 * TILE, meru ? '#9C8C74' : '#8D5A3A');
        px(g, 25 * TILE, 9 * TILE, 5 * TILE, 4, '#C0392B'); wText(g, o.stage || 'RAMAYANA', 27 * TILE + 8, 10 * TILE + 8, '#FFE9A6', 7);
      },
    };
  },
};
function wTreeBg(g, x, y) { g.fillStyle = '#3E6B3A'; g.beginPath(); g.arc(x, y - 10, 12, 0, 7); g.fill(); g.fillStyle = '#4E8A48'; g.beginPath(); g.arc(x + 14, y - 6, 9, 0, 7); g.fill(); }

function drawUmbrella(g, x, y) {
  px(g, x, y - 20, 1, 20, '#6D4C41');
  g.fillStyle = PO; g.beginPath(); g.arc(x, y - 18, 13, Math.PI, 0); g.fill();
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#FFFFFF' : '#E74C3C'; g.beginPath(); g.moveTo(x, y - 18); g.arc(x, y - 18, 12, Math.PI + i * Math.PI / 4, Math.PI + (i + 1) * Math.PI / 4); g.fill(); }
  px(g, x - 9, y - 4, 18, 3, '#FDFEFE'); px(g, x - 9, y - 1, 2, 3, PO); px(g, x + 7, y - 1, 2, 3, PO);
}
function drawOdong(g, v, t) {
  const x = Math.round(v.x), y = Math.round(v.y), f = v.dir < 0;
  g.save(); if (f) { g.translate(2 * x, 0); g.scale(-1, 1); }
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(x, y - 1, 18, 2.5, 0, 0, 7); g.fill();
  for (const cx of [x - 12, x, x + 12]) { g.fillStyle = PO; g.beginPath(); g.arc(cx, y - 3, 3, 0, 7); g.fill(); }
  px(g, x - 19, y - 16, 38, 12, PO); px(g, x - 18, y - 15, 36, 10, '#8E44AD');
  px(g, x - 19, y - 22, 38, 3, PO);
  const on = Math.floor(t / 250) % 2;
  for (let i = 0; i < 9; i++) px(g, x - 17 + i * 4, y - 15 + (i % 2) * 7, 2, 2, (i + on) % 3 === 0 ? '#F1C40F' : (i + on) % 3 === 1 ? '#2ECC71' : '#E74C3C');
  px(g, x - 18, y - 19, 1, 3, PO); px(g, x + 17, y - 19, 1, 3, PO);
  g.restore();
}

// ---------- dialog khusus tempat wisata ----------
Object.assign(Walk, {
  talkSpotInfo(id) {
    const sp = SPOTS[id], d = districtOf(sp.city, sp.did), v = spotVisitors(id), s = seasonInfo(sp.city, S.day).s;
    const text = sp.info;
    const top = BUILD_TYPES.filter(t => t !== 'wahana').map(t => [t, locationFit(t, d)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    this.say([
      { who: { name: sp.name, emoji: sp.icon.trim() }, text },
      { who: { name: sp.name, emoji: sp.icon.trim() }, text: `📊 Pengunjung hari ini ±${v} orang (${s >= 1.3 ? 'musim ramai' : s < 0.9 ? 'musim sepi' : 'normal'}${isWeekendNight(S.day) ? ', akhir pekan' : ''}). Distrik terdekat: ${d.name}, sewa lahan kecil ±${fmtS(d.leaseS)}/tahun.` },
      { who: { name: sp.name, emoji: sp.icon.trim() }, text: `💡 Usaha yang paling cocok di sekitar sini: ${top.map(([t, f]) => `${PROP_TYPES[t].icon} ${PROP_TYPES[t].name} (${fitLabel(f)[0].toLowerCase()})`).join(', ')}. Tanya pejalan kaki "kalau dibangun usaha di sini, laku?" untuk dengar pendapat mereka.` },
    ]);
  },
  // papan usaha: siapa yang sudah buka di sini + studi kasar
  talkBiz(type) {
    const m = this.map, d = districtOf(m.city, m.did), T = PROP_TYPES[type], f = locationFit(type, d), [fl] = fitLabel(f);
    const mine = S.props.filter(p => p.city === m.city && p.district === d.id && p.type === type);
    const pl = genCityMap(m.city).plots.find(p => p.district === d.id && plotFits(type, p.size) && (S.plots[p.id] || { status: 'available' }).status === 'available');
    const F = pl ? feasibility(type, pl, type === 'villa' ? 'private' : null) : null;
    const who = { name: `${T.icon} Peluang ${T.name}`, emoji: T.icon };
    const pages = [{ who, text: `${fitReason(type, d, f)} Kecocokan lokasi: ${fl}.${mine.length ? ` Kamu sudah punya ${mine.length} ${T.name.toLowerCase()} di ${d.name}.` : ''}` }];
    if (F) pages.push({ who, text: `📊 Studi kasar: ${F.attr ? `±${Math.round(F.vis)} pengunjung/hari` : `okupansi ±${pct(F.occ)}`}, ${F.net < 0 ? `rugi ±${fmtS(-F.net)}/bln` : `laba ±${fmtS(F.net)}/bln, balik modal ±${F.payback > 120 ? '>10 thn' : Math.round(F.payback) + ' bln'}`}. Modal ±${fmtS(F.capex)}.`,
      choices: S.unlocked[m.city] ? [{ t: '📋 Lihat lahannya di peta', fn: () => { this.showPlot(pl.id); } }, { t: 'Nanti saja', ghost: true }] : [{ t: '🗺️ Rencana ekspansi ke ' + CITIES[m.city].short, fn: () => { this.expandInfo(m.city); return true; } }, { t: 'Nanti saja', ghost: true }] });
    else pages.push({ who, text: `Saat ini tidak ada lahan ${T.plot === 'L' ? 'besar ' : ''}kosong di ${d.name} yang cocok untuk ${T.name.toLowerCase()}.` });
    this.say(pages);
  },
  talkLahan(did) {
    const m = this.map, d = districtOf(m.city, did);
    const free = genCityMap(m.city).plots.filter(p => p.district === did && (S.plots[p.id] || { status: 'available' }).status === 'available');
    const who = { name: 'Papan: tanah disewakan', emoji: '📋' };
    if (!free.length) { this.say({ who, text: `Semua lahan di ${d.name} sudah tersewa. Coba cek peluang akuisisi atau distrik lain.` }); return; }
    const S1 = free.filter(p => p.size === 'S').length, L1 = free.length - S1;
    const txt = `Tanah disewakan di ${d.name}: ${S1 ? `${S1} lahan kecil (±${fmtS(d.leaseS)}/thn)` : ''}${S1 && L1 ? ' dan ' : ''}${L1 ? `${L1} lahan besar (±${fmtS(d.leaseL)}/thn)` : ''}. Hubungi pemilik: 08xx-xxxx.`;
    if (!S.unlocked[m.city]) { this.say({ who, text: txt + ` Loonars belum beroperasi di ${CITIES[m.city].name}, jadi lahan ini belum bisa disewa.`, choices: [{ t: '🗺️ Rencana ekspansi ke ' + CITIES[m.city].short, fn: () => { this.expandInfo(m.city); return true; } }, { t: 'Nanti saja', ghost: true }] }); return; }
    this.say({ who, text: txt,
      choices: [{ t: '📋 Lihat di peta & pilih usaha', fn: () => { this.showPlot(free[0].id); } }, { t: 'Nanti saja', ghost: true }] });
  },
  expandInfo(cityId) {
    const C = CITIES[cityId], n = S.props.filter(isOperating).length, ok = n >= C.needProps;
    const rows = (S.survey || []).filter(e => e.c === cityId && S.day - e.d <= 90);
    this.say({ who: { name: 'Rencana ekspansi · ' + C.name, emoji: '🗺️' }, text: `Untuk membuka ${C.name}: biaya studi pasar, izin & tim lokal ${fmtS(C.unlockCost)}, syarat ${C.needProps} properti beroperasi (kamu punya ${n}). ${ok ? 'Syarat sudah terpenuhi — buka menu Kota untuk ekspansi.' : 'Syarat belum terpenuhi, kembangkan bisnis di kota sekarang dulu.'} Survei lapangan di sini: ${rows.length} responden tercatat.`,
      choices: [ok ? { t: '🏙️ Buka menu Kota', fn: () => { this.close(); UI.openModal({ kind: 'cities' }); } } : null, { t: 'Oke', ghost: true }].filter(Boolean) });
  },
  showPlot(plotId) {
    const pl = plotById(plotId); if (!pl) return;
    this.close(); S.city = pl.city; MapView.focusPlot(plotId); UI.selectPlot(plotId);
  },
  talkMasangin() {
    const who = { name: 'Beringin kembar', emoji: '🌳' };
    const tried = this.chatted['masangin:' + S.day];
    this.say({ who, text: 'Tradisi masangin: berjalan dengan mata tertutup dari depan Pagelaran, lurus melewati celah dua beringin. Konon yang berhasil, keinginannya terkabul.',
      choices: tried ? [{ t: 'Sudah coba hari ini', ghost: true }] : [{ t: '🙈 Coba masangin (sewa penutup mata Rp 5 rb)', fn: () => {
        this.chatted['masangin:' + S.day] = true; addCash(-5000);
        const ok = Math.random() < 0.3;
        if (ok) { S.brand = clamp(S.brand + 1, 0, 100); }
        this.say({ who, text: ok ? '🎉 Berhasil lewat di tengah dua beringin! Warga bersorak. (Brand +1 — kabarnya menyebar di media sosial.)' : 'Waduh, malah melenceng ke arah penjual wedang ronde 😅 Warga tertawa. Coba lagi besok!' });
        return true;
      } }, { t: 'Nanti saja', ghost: true }] });
  },

  // pertanyaan baru untuk semua pejalan kaki: "kalau dibangun usaha X di sini, laku?"
  askBuild(n, who) {
    const types = ['villa', 'glamping', 'homestay', 'hostel', 'cafe', 'jeep', 'beachclub', 'agro'];
    const opts = types.map(t => ({ t: PROP_TYPES[t].icon + ' ' + PROP_TYPES[t].name, fn: () => this.answerBuild(n, who, t) }));
    opts.push({ t: 'Tidak jadi', ghost: true, fn: () => { this.say(this.walkerMenu(n, who)); return true; } });
    this.say({ who: this.me(), text: `Kalau saya bangun usaha di sekitar ${districtOf(this.map.city, this.map.did).name}, kira-kira apa yang laku?`, choices: opts });
    return true;
  },
  answerBuild(n, who, type) {
    const per = n.per; n.asked.build = true;
    const d = districtOf(this.map.city, this.map.did), T = PROP_TYPES[type];
    const f = locationFit(type, d), op = f * (0.85 + per.r2 * 0.3);
    const local = !['turis', 'asing'].includes(per.kind);
    const sir = this.sir(), name = T.name.toLowerCase();
    let t;
    if (op >= 1.3) t = per.foreign ? `Oh yes! ${T.name} here would be great. Saya pasti datang!` : `Wah, cocok banget, ${sir}! ${name.charAt(0).toUpperCase() + name.slice(1)} di sini pasti ramai.`;
    else if (op >= 0.9) t = per.foreign ? `Hmm, maybe good. Tergantung harga dan kualitasnya.` : `Lumayan, ${sir}. Bisa laku asal harganya pas dan promosinya jalan.`;
    else if (op >= 0.55) t = per.foreign ? `Not sure… saya kira orang ke sini bukan untuk itu.` : `Hmm, ragu saya, ${sir}. Yang datang ke sini jarang cari ${name}.`;
    else t = per.foreign ? `No, no. Nobody will come for that here!` : `Jangan, ${sir}! ${name.charAt(0).toUpperCase() + name.slice(1)} di sini bisa sepi, rugi nanti.`;
    let t2 = fitReason(type, d, f);
    if (op >= 0.9 && !local) {
      if (T.attraction) t2 += ` Saya mau bayar sekitar ${fmtS(Math.round(T.attraction.ref * (0.75 + per.r2 * 0.5) / 5000) * 5000)} per orang.`;
      else t2 += ` Kalau menginap, budget saya ±${fmtS(Math.round(per.budget * T.adrMult / 25000) * 25000)} per malam.`;
    } else if (local && op >= 0.9) t2 += ' Turis yang lewat sini sering tanya soal itu.';
    this.rec(n, { bt: type, bf: Math.round(op * 100) / 100 });
    this.say([{ who, text: t }, { who, text: t2 }, this.walkerMenu(n, who)]);
    return true;
  },
});

// ---------- akses dari jalan distrik & halte ----------
(function () {
  const baseCity = makeCityMap;
  makeCityMap = function (mapId, entry) {
    if (mapId.startsWith('spot:')) return makeSpot(mapId.slice(5), entry);
    const m = baseCity(mapId, entry);
    // jalan distrik: papan arah ke tempat wisata terdekat
    const sid = m.did && spotOfDistrict(m.did);
    if (sid && m.id.startsWith('street:')) {
      const sp = SPOTS[sid];
      m.furn.push({ y: 11 * TILE + 14, draw: g => wSignPost(g, 30 * TILE + 8, 11 * TILE + 14, '➜ ' + sp.name.split(' · ')[0], '#7B241C') });
      m.solid[11 * m.w + 30] = 1;
      m.objs.push({ x: 30 * TILE + 8, y: 10 * TILE + 8, r: 22, icon: sp.icon.trim(), label: 'Ke ' + sp.name, talk: () => Walk.go('spot:' + sid, 'fromStreet') });
    }
    if (m.id === 'tugu') m.objs.push({ x: 10 * TILE, y: 39 * TILE + 8, r: 20, icon: '🏯', label: 'Ke Alun-alun Kidul', talk: () => Walk.go('spot:alkid', 'start') });
    return m;
  };
  const baseTravel = Walk.travelMenu;
  Walk.travelMenu = function () {
    const cityId = this.map.city, ids = spotsOfCity(cityId).filter(k => this.map.id !== 'spot:' + k);
    if (!ids.length) return baseTravel.call(this);
    this.say({ who: { name: cityId === 'jogja' ? 'Halte Trans Jogja' : 'Halte bus', emoji: '🚏' }, text: 'Mau ke mana? Ke tempat wisata atau ke jalan di distrik?', choices: [
      ...ids.map(k => ({ t: SPOTS[k].icon + SPOTS[k].name, fn: () => { this.go('spot:' + k, 'halte'); } })),
      { t: '🏙️ Jalan kota & distrik…', fn: () => { baseTravel.call(this); return true; } },
      { t: 'Batal', ghost: true },
    ] });
  };
  const baseMenu = Walk.walkerMenu;
  Walk.walkerMenu = function (n, who, first) {
    const pg = baseMenu.call(this, n, who, first);
    if (!(n.asked || {}).build && pg.choices) pg.choices.splice(Math.max(0, pg.choices.length - 1), 0, { t: '🏗️ Kalau dibangun usaha di sini?', fn: () => this.askBuild(n, who) });
    if (pg.choices && pg.choices.length > 1 && pg.text.startsWith('Terima kasih banyak')) pg.text = 'Satu lagi ya…';
    return pg;
  };
  const baseSurvey = Walk.showSurvey;
  Walk.showSurvey = function () {
    baseSurvey.call(this);
    const cityId = this.map.city || S.city;
    const rows = (S.survey || []).filter(e => e.c === cityId && S.day - e.d <= 60 && e.bt);
    if (!rows.length || !this.dlg) return;
    const by = {};
    for (const e of rows) { const k = e.at + ':' + e.bt; (by[k] = by[k] || []).push(e.bf); }
    const list = Object.entries(by).map(([k, a]) => { const [did, t] = k.split(':'); return { did, t, n: a.length, v: a.reduce((s, x) => s + x, 0) / a.length }; }).sort((a, b) => b.v - a.v);
    const fmt = x => `${PROP_TYPES[x.t].icon} ${PROP_TYPES[x.t].name} di ${districtOf(cityId, x.did).name} (${x.n} orang)`;
    const good = list.filter(x => x.v >= 1.1).slice(0, 3), bad = list.filter(x => x.v < 0.7).slice(-3);
    this.dlg.pages.push({ who: this.dlg.pages[0].who, text: `🏗️ Pendapat soal usaha baru: ${good.length ? 'didukung → ' + good.map(fmt).join(', ') : 'belum ada yang didukung kuat'}${bad.length ? '. Ditolak → ' + bad.map(fmt).join(', ') : ''}.` });
  };
})();
