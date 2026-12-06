// =====================================================================
// LOONARS TYCOON — data & konstanta permainan
// Angka-angka di sini diambil dari model bisnis Loonars Private Living
// (repo villa: computeReport, COGS standar, payroll, jaminan investor).
// =====================================================================

const START_DATE = Date.UTC(2027, 0, 1); // 1 Januari 2027
const GRID_W = 40, GRID_H = 26;

// ---------- Rumus Loonars (repo villa: supabase/functions/villa-api) ----------
const LOONARS = {
  ownerPct: 0.70,          // 70% net ke pool pemilik unit / investor
  operatorPct: 0.30,       // 30% net ke Loonars sebagai pengelola
  cogsDirect: [            // biaya langsung per malam terisi
    { label: 'Listrik kamar', nominal: 25000 },
    { label: 'Laundry', nominal: 35000 },
    { label: 'Amenities', nominal: 5000 },
  ],
  fixedMonthly: [          // biaya tetap bulanan per properti (villa 10 kamar)
    { key: 'internet', label: 'Internet keseluruhan', nominal: 650000 },
    { key: 'listrik', label: 'Listrik area umum & resepsionis', nominal: 3000000 },
  ],
  channelManagerFee: 1500000, // Channel manager (Loonars memakai Cloudbeds)
  occStandardPct: 37.9,       // okupansi standar alokasi COGS
  guaranteeDefault: 5000000,  // jaminan pendapatan minimal per investor / bulan
  investorFreeNights: 12,     // hak menginap pemilik unit per tahun (di luar high season)
};
const COGS_PER_NIGHT = LOONARS.cogsDirect.reduce((s, c) => s + c.nominal, 0); // 65.000

// ---------- Kanal penjualan / OTA ----------
// comm = komisi (%), w = jangkauan dasar, dom/frg = daya tarik tamu domestik / asing
const CHANNELS = {
  direct:    { name: 'WhatsApp / Website', short: 'Direct', comm: 0,  w: 0.08, dom: 1.0, frg: 0.6, scale: 5,  color: '#3D5E3F', always: true,
               note: 'Tanpa komisi. Naik lewat marketing, rating & tamu repeat.' },
  traveloka: { name: 'Traveloka',          short: 'TVLK',   comm: 15, w: 0.30, dom: 1.35, frg: 0.45, scale: 10, color: '#1BA0E2',
               note: 'OTA terbesar untuk tamu domestik.' },
  tiket:     { name: 'tiket.com',          short: 'TIKET',  comm: 15, w: 0.15, dom: 1.3, frg: 0.25, scale: 5,  color: '#0064D2',
               note: 'Kuat di tamu domestik, sering promo bank.' },
  agoda:     { name: 'Agoda',              short: 'AGODA',  comm: 17, w: 0.20, dom: 0.9, frg: 1.35, scale: 10, color: '#E4405F',
               note: 'Campuran domestik & asing (Asia).' },
  booking:   { name: 'Booking.com',        short: 'BDC',    comm: 15, w: 0.13, dom: 0.4, frg: 1.8,  scale: 10, color: '#003580',
               note: 'Andalan tamu Eropa & Australia.' },
  airbnb:    { name: 'Airbnb',             short: 'ABNB',   comm: 3,  w: 0.10, dom: 0.5, frg: 1.6,  scale: 5,  color: '#FF5A5F',
               note: 'Host fee ±3% (tamu bayar service fee). Cocok villa & tamu asing.' },
};
const OTA_KEYS = ['traveloka', 'tiket', 'agoda', 'booking', 'airbnb'];
const PREFERRED_PROGRAM = { extraComm: 3, boost: 0.25 }; // program "Preferred Partner": +3% komisi, +25% visibilitas

// ---------- Tipe kamar ----------
// Konsep villa Loonars (repo villa): Private Living = kolam renang pribadi
// di tiap kamar; Excellent Living = kamar dengan kolam komunal.
const VILLA_CONCEPTS = {
  private:   { name: 'Private Living',   short: 'Private Pool', desc: 'Setiap kamar punya kolam renang pribadi (private pool). Harga jual jauh lebih tinggi, disukai pasangan & keluarga.', defName: 'Loonars Private Living' },
  excellent: { name: 'Excellent Living', short: 'Kolam Komunal', desc: 'Kamar biasa, kolam renang dipakai bersama (bisa dipasang sebagai fasilitas). Modal per kamar lebih ringan.', defName: 'Loonars Excellent Living' },
};
const PRIVATE_POOL = { build: 60e6, monthly: 400000, fairMult: 1.4, sat: 0.22 };

const ROOM_TYPES = {
  standard: { name: 'Standard',     build: 175e6, mult: 1.00, days: 20, prefix: 'A' },
  deluxe:   { name: 'Sawah View',   build: 225e6, mult: 1.35, days: 25, prefix: 'B' },
  suite:    { name: 'Pool Suite',   build: 400e6, mult: 2.40, days: 35, prefix: 'S' },
};

// ---------- Tipe properti ----------
const PROP_TYPES = {
  villa:  { name: 'Villa',           maxRooms: 10, core: 150e6, coreDays: 30, plot: 'S', adrMult: 1.00, fixedMult: 1,
            desc: 'Villa butik maksimal 10 kamar. Cara Loonars memulai.' },
  resort: { name: 'Resort',          maxRooms: 40, core: 2.5e9, coreDays: 90, plot: 'L', adrMult: 1.30, fixedMult: 4,
            desc: 'Resort hingga 40 kamar, sudah termasuk kolam renang & restoran.' },
  wahana: { name: 'Wahana Bermain',  maxRooms: 0,  core: 3.5e9, coreDays: 120, plot: 'L', adrMult: 1, fixedMult: 6,
            desc: 'Taman rekreasi: pendapatan tiket + menaikkan permintaan properti sekota.' },
  hotel:  { name: 'Hotel / Guesthouse', maxRooms: 40, core: 0, coreDays: 0, plot: 'S', adrMult: 0.95, fixedMult: 2,
            desc: 'Properti hasil akuisisi.' },
  // ---- usaha wisata lain (bebas dipilih, tidak harus villa) ----
  glamping: { name: 'Glamping', icon: '⛺', maxRooms: 16, core: 250e6, coreDays: 25, plot: 'SL', adrMult: 0.7, fixedMult: 1.2, unitMult: 0.35, unitDays: 0.4,
            units: { standard: 'Tenda Dome', deluxe: 'Tenda Safari', suite: 'Kabin Kaca' }, unitWord: 'tenda',
            desc: 'Tenda mewah di alam terbuka: modal per unit murah, laris di daerah sejuk/alam, sepi di tengah kota.' },
  homestay: { name: 'Homestay', icon: '🏠', maxRooms: 8, core: 60e6, coreDays: 15, plot: 'S', adrMult: 0.5, fixedMult: 0.6, unitMult: 0.3, unitDays: 0.5,
            units: { standard: 'Kamar Standar', deluxe: 'Kamar Keluarga', suite: 'Joglo Suite' }, unitWord: 'kamar',
            desc: 'Rumah warga yang disewakan per kamar. Modal kecil, harga murah, cocok hampir di mana saja.' },
  hostel:   { name: 'Hostel Backpacker', icon: '🎒', maxRooms: 20, core: 150e6, coreDays: 20, plot: 'S', adrMult: 0.3, fixedMult: 1, unitMult: 0.12, unitDays: 0.3,
            units: { standard: 'Bed Dorm', deluxe: 'Kamar Privat', suite: 'Family Room' }, unitWord: 'bed',
            desc: 'Bed dorm murah untuk backpacker & turis asing. Hidup di kampung turis/pusat kota, mati di pelosok.' },
  cafe:     { name: 'Kafe Wisata', icon: '☕', maxRooms: 0, core: 450e6, coreDays: 30, plot: 'S', adrMult: 1, fixedMult: 1.5,
            attraction: { base: 28, perOp: 80, ref: 55000, ticket: 55000, fnb: 0, cogs: 22000, maint: 0.005, priceWord: 'Belanja rata-rata', crew: 'Barista & pelayan' },
            desc: 'Kafe/resto tempat nongkrong & foto. Ramai di daerah kampus, kampung turis, dan view bagus.' },
  jeep:     { name: 'Jeep Lava Tour', icon: '🚙', maxRooms: 0, core: 650e6, coreDays: 30, plot: 'S', adrMult: 1, fixedMult: 1.2,
            attraction: { base: 8, perOp: 20, ref: 120000, ticket: 125000, fnb: 10000, cogs: 35000, maint: 0.01, priceWord: 'Tiket per orang', crew: 'Driver jeep' },
            desc: 'Armada jeep wisata keliling lereng gunung berapi. Sangat laris di dekat gunung, tidak laku di tempat lain.' },
  beachclub:{ name: 'Beach Club', icon: '🏖️', maxRooms: 0, core: 2.2e9, coreDays: 75, plot: 'L', adrMult: 1, fixedMult: 3,
            attraction: { base: 18, perOp: 120, ref: 120000, ticket: 100000, fnb: 60000, cogs: 40000, maint: 0.008, priceWord: 'Tiket masuk (min. spend)', crew: 'Crew beach club' },
            desc: 'Kolam renang, bar & daybed menghadap laut. Hanya masuk akal di tepi pantai.' },
  agro:     { name: 'Agrowisata & Outbound', icon: '🌾', maxRooms: 0, core: 900e6, coreDays: 45, plot: 'L', adrMult: 1, fixedMult: 2,
            attraction: { base: 30, perOp: 150, ref: 40000, ticket: 35000, fnb: 20000, cogs: 10000, maint: 0.005, priceWord: 'Tiket masuk', crew: 'Pemandu outbound' },
            desc: 'Petik buah, tanam padi, flying fox & outbound untuk sekolah dan keluarga. Butuh suasana desa/alam.' },
};
PROP_TYPES.wahana.attraction = { rides: true, perOp: 250, ref: 60000, ticket: 75000, fnb: 25000, cogs: 12000, maint: 0.006, priceWord: 'Harga tiket', crew: 'Operator wahana' };
PROP_TYPES.villa.icon = '🏡'; PROP_TYPES.resort.icon = '🏝️'; PROP_TYPES.wahana.icon = '🎡'; PROP_TYPES.hotel.icon = '🏨';
const BUILD_TYPES = ['villa', 'glamping', 'homestay', 'hostel', 'cafe', 'jeep', 'resort', 'wahana', 'beachclub', 'agro'];
function isAttrType(t) { return !!(PROP_TYPES[t] && PROP_TYPES[t].attraction); }
function isAttr(p) { return !!p && isAttrType(p.type); }
function unitName(p, type) { const T = PROP_TYPES[p.type]; return (T.units && T.units[type]) || ROOM_TYPES[type].name; }
function plotFits(type, size) { const pl = PROP_TYPES[type].plot; return pl === 'SL' || pl === size; }

// Kecocokan lokasi: "analogi" pasar. 1 = normal, >1 = magnet tamu, <1 = sepi.
// Ditetapkan per distrik (semua kota); distrik baru tanpa data diturunkan dari cirinya.
const LOCATION_FIT = {
  villa:     { kaliurang: 1.1,  mlati: 1.1,  kulonprogo: 1.05, parangtritis: 1.0, prawirotaman: 0.95, seturan: 0.9, malioboro: 0.9,
             lembang: 1.15, dago: 0.9, braga: 0.8, ciwidey: 1.1, batu: 1.15, malangkota: 0.85, bromo: 0.9, ubud: 1.3, canggu: 1.25, seminyak: 1.2, uluwatu: 1.35, kotabajo: 0.95, batugosok: 1.2 },
  resort:    { kaliurang: 1.25, parangtritis: 1.2, kulonprogo: 1.05, mlati: 0.95, malioboro: 0.85, prawirotaman: 0.8, seturan: 0.7,
             lembang: 1.25, dago: 0.8, braga: 0.7, ciwidey: 1.15, batu: 1.1, malangkota: 0.7, bromo: 1.0, ubud: 1.35, canggu: 1.0, seminyak: 1.1, uluwatu: 1.45, kotabajo: 0.9, batugosok: 1.5 },
  glamping:  { kaliurang: 1.5,  kulonprogo: 1.35, parangtritis: 1.2, mlati: 0.95, prawirotaman: 0.45, seturan: 0.4, malioboro: 0.3,
             lembang: 1.45, dago: 0.5, braga: 0.3, ciwidey: 1.55, batu: 1.2, malangkota: 0.35, bromo: 1.4, ubud: 1.3, canggu: 0.6, seminyak: 0.3, uluwatu: 0.9, kotabajo: 0.7, batugosok: 1.2 },
  homestay:  { prawirotaman: 1.25, malioboro: 1.2, seturan: 1.15, mlati: 1.0, kaliurang: 1.0, kulonprogo: 0.95, parangtritis: 0.95,
             lembang: 1.0, dago: 1.15, braga: 1.2, ciwidey: 1.0, batu: 1.15, malangkota: 1.15, bromo: 1.3, ubud: 1.25, canggu: 1.0, seminyak: 0.9, uluwatu: 0.8, kotabajo: 1.2, batugosok: 0.7 },
  hostel:    { prawirotaman: 1.45, malioboro: 1.35, seturan: 1.05, parangtritis: 0.6, mlati: 0.55, kaliurang: 0.45, kulonprogo: 0.35,
             lembang: 0.45, dago: 1.25, braga: 1.35, ciwidey: 0.4, batu: 0.6, malangkota: 1.3, bromo: 0.9, ubud: 0.9, canggu: 1.4, seminyak: 1.1, uluwatu: 0.9, kotabajo: 1.45, batugosok: 0.4 },
  cafe:      { prawirotaman: 1.4, seturan: 1.4, malioboro: 1.3, kaliurang: 1.2, mlati: 1.0, parangtritis: 0.9, kulonprogo: 0.8,
             lembang: 1.3, dago: 1.5, braga: 1.4, ciwidey: 1.0, batu: 1.2, malangkota: 1.4, bromo: 0.8, ubud: 1.35, canggu: 1.5, seminyak: 1.45, uluwatu: 1.1, kotabajo: 1.3, batugosok: 0.8 },
  jeep:      { kaliurang: 1.7, mlati: 0.25, parangtritis: 0.3, kulonprogo: 0.3, seturan: 0.15, prawirotaman: 0.12, malioboro: 0.1,
             lembang: 0.9, dago: 0.15, braga: 0.1, ciwidey: 0.5, batu: 0.6, malangkota: 0.15, bromo: 1.75, ubud: 0.3, canggu: 0.15, seminyak: 0.1, uluwatu: 0.2, kotabajo: 0.2, batugosok: 0.1 },
  beachclub: { parangtritis: 1.6, kulonprogo: 0.5, kaliurang: 0.1, mlati: 0.1, seturan: 0.1, prawirotaman: 0.1, malioboro: 0.1,
             lembang: 0.1, dago: 0.1, braga: 0.1, ciwidey: 0.1, batu: 0.1, malangkota: 0.1, bromo: 0.1, ubud: 0.1, canggu: 1.6, seminyak: 1.55, uluwatu: 1.5, kotabajo: 1.1, batugosok: 1.35 },
  agro:      { kulonprogo: 1.4, mlati: 1.3, kaliurang: 1.25, parangtritis: 0.7, seturan: 0.3, prawirotaman: 0.25, malioboro: 0.2,
             lembang: 1.4, dago: 0.3, braga: 0.2, ciwidey: 1.45, batu: 1.5, malangkota: 0.3, bromo: 0.7, ubud: 1.2, canggu: 0.3, seminyak: 0.2, uluwatu: 0.2, kotabajo: 0.3, batugosok: 0.2 },
  wahana:    { mlati: 1.1, kulonprogo: 1.05, kaliurang: 1.0, parangtritis: 1.0, seturan: 0.9, prawirotaman: 0.7, malioboro: 0.7,
             lembang: 1.2, dago: 0.8, braga: 0.6, ciwidey: 0.9, batu: 1.4, malangkota: 0.8, bromo: 0.4, ubud: 0.5, canggu: 0.5, seminyak: 0.5, uluwatu: 0.4, kotabajo: 0.3, batugosok: 0.2 },
};
function locationFit(type, d) {
  const T = LOCATION_FIT[type];
  if (T && T[d.id] != null) return T[d.id];
  const tg = (d.tags + ' ' + d.name).toLowerCase();
  const beach = /pantai|sunset|laut|surf|diving|beach|pulau/.test(tg), nature = beach || /sejuk|view|gunung|kebun|alam|sawah|teh|bukit|hutan|danau|apel/.test(tg);
  const urban = /kota|pusat|belanja|bisnis|kampus|kuliner|cafe/.test(tg), volcano = d.risk === 'merapi' || /gunung|kawah|bromo|tangkuban|vulkan/.test(tg);
  switch (type) {
    case 'glamping': return nature ? 1.3 : 0.5;
    case 'hostel': return urban || d.foreign > 0.35 ? 1.3 : 0.5;
    case 'homestay': return urban ? 1.15 : 1.0;
    case 'cafe': return urban ? 1.3 : nature ? 1.05 : 0.9;
    case 'jeep': return volcano ? 1.6 : 0.15;
    case 'beachclub': return beach ? 1.5 : 0.1;
    case 'agro': return nature && !beach ? 1.3 : 0.4;
    case 'resort': return nature ? 1.2 : 0.85;
    default: return 1;
  }
}
function fitLabel(f) { return f >= 1.3 ? ['Sangat cocok', 'great'] : f >= 0.95 ? ['Cocok', 'ok'] : f >= 0.6 ? ['Kurang cocok', 'meh'] : ['Tidak cocok', 'bad']; }
function fitReason(type, d, f) {
  const good = f >= 0.95;
  const R = {
    glamping: good ? `Wisatawan ${d.name} mencari alam & udara terbuka — glamping jadi pengalaman unik.` : `Wisatawan ${d.name} datang untuk ${d.tags} — jarang yang mau tidur di tenda.`,
    homestay: good ? `Banyak wisatawan hemat & keluarga mencari penginapan sederhana di ${d.name}.` : `Permintaan penginapan murah di ${d.name} tipis.`,
    hostel: good ? `${d.name} ramai backpacker & turis asing yang mencari bed murah dan teman jalan.` : `Backpacker jarang menginap di ${d.name} — terlalu jauh dari keramaian.`,
    cafe: good ? `${d.name} penuh anak muda/turis yang suka nongkrong & foto.` : `Lalu-lalang orang di ${d.name} sedikit, kafe akan sepi.`,
    jeep: good ? (d.id === 'kaliurang' ? `Lereng Merapi: jeep lava tour adalah atraksi wajib turis.` : `${d.name} dekat kawah/gunung: tur jeep adalah atraksi wajib turis.`) : `Tidak ada gunung berapi di ${d.name} — tidak ada yang mencari jeep wisata.`,
    beachclub: good ? `Pantai & sunset ${d.name} cocok untuk beach club.` : `${d.name} tidak di tepi pantai — beach club tanpa laut tidak menarik.`,
    agro: good ? `Suasana desa & sawah ${d.name} cocok untuk wisata edukasi dan outbound.` : `Pengunjung ${d.name} datang untuk ${d.tags}, bukan wisata kebun & desa.`,
    resort: good ? `Wisatawan ${d.name} mau membayar mahal untuk resort dengan pemandangan.` : `Lahan & suasana ${d.name} kurang mendukung resort.`,
    villa: good ? `Villa diminati keluarga & pasangan di ${d.name}.` : `Villa kurang dicari di ${d.name}.`,
    wahana: good ? `Mudah dijangkau keluarga dari kota.` : `Kurang strategis untuk taman rekreasi keluarga.`,
  };
  return R[type] || '';
}


// ---------- Fasilitas ----------
// fair = tambahan nilai wajar harga (%), sat = tambahan kepuasan, likes = segmen yang menyukai
const FACILITIES = {
  wifi:     { name: 'WiFi Cepat 100 Mbps', cost: 12e6,  monthly: 800000, fair: 0.02, sat: 0.10, likes: ['bisnis', 'backpacker'], icon: '📶' },
  breakfast:{ name: 'Sarapan',             cost: 30e6,  perGuest: 35000, fair: 0.10, sat: 0.12, likes: ['keluarga', 'bisnis'], icon: '🍳', needs: 'cook' },
  pool:     { name: 'Kolam Renang',        cost: 250e6, monthly: 1500000, fair: 0.15, sat: 0.18, likes: ['keluarga', 'pasangan'], icon: '🏊' },
  cafe:     { name: 'Cafe',                cost: 120e6, monthly: 0, fair: 0.03, sat: 0.06, likes: ['backpacker', 'pasangan'], icon: '☕', income: 'cafe', needs: 'cook' },
  spa:      { name: 'Spa & Pijat',         cost: 90e6,  monthly: 0, fair: 0.05, sat: 0.08, likes: ['pasangan'], icon: '💆', income: 'spa' },
  parkir:   { name: 'Parkir Luas',         cost: 40e6,  monthly: 0, fair: 0.02, sat: 0.06, likes: ['keluarga', 'bisnis'], icon: '🅿️' },
  mushola:  { name: 'Mushola',             cost: 25e6,  monthly: 0, fair: 0.00, sat: 0.05, likes: ['keluarga'], icon: '🕌' },
  shuttle:  { name: 'Antar-Jemput Bandara', cost: 280e6, monthly: 3500000, fair: 0.05, sat: 0.08, likes: ['bisnis'], foreign: true, icon: '🚐' },
  cctv:     { name: 'CCTV',                cost: 18e6,  monthly: 0, fair: 0, sat: 0.02, likes: [], icon: '📹' },
};

// ---------- Staf ----------
const STAFF_ROLES = {
  resepsionis: { name: 'Resepsionis',     salary: 1800000, icon: '🛎️', desc: 'Check-in/out, telepon & WA tamu. 3 orang = 3 shift 24 jam.' },
  hk:          { name: 'Housekeeping',    salary: 1600000, icon: '🧹', desc: 'Membersihkan ±8 kamar per hari (kamar checkout & stayover).' },
  security:    { name: 'Security',        salary: 1600000, icon: '🛡️', desc: '2 orang = jaga siang & malam. Mencegah kehilangan barang.' },
  teknisi:     { name: 'Teknisi',         salary: 2200000, icon: '🔧', desc: 'Memperbaiki AC, air panas, listrik di hari yang sama.' },
  cook:        { name: 'Juru Masak',      salary: 2400000, icon: '👨‍🍳', desc: 'Wajib untuk sarapan & cafe.' },
  manager:     { name: 'Manager Properti', salary: 5000000, icon: '👔', desc: 'Menangani komplain otomatis & menjaga moral staf.' },
  marketing:   { name: 'Marketing / Sosmed', salary: 3500000, icon: '📱', desc: 'Konten IG/TikTok: menambah booking langsung tanpa komisi.' },
  revenue:     { name: 'Revenue Manager', salary: 7000000, icon: '📈', desc: 'Harga dinamis otomatis mengikuti permintaan (seperti harga AI Loonars).' },
  operator:    { name: 'Operator Wahana', salary: 1800000, icon: '🎢', desc: 'Menjalankan wahana. 1 orang melayani ±250 pengunjung/hari.' },
};
const SALARY_LEVELS = {
  hemat:   { name: 'Hemat',   mult: 0.80, morale: 38 },
  standar: { name: 'Standar', mult: 1.00, morale: 65 },
  premium: { name: 'Premium', mult: 1.35, morale: 85 },
};

// ---------- Kota & distrik ----------
// rect = [x, y, w, h] dalam petak peta (40 x 26)
const CITIES = {
  jogja: {
    name: 'Yogyakarta', short: 'Jogja', unlockCost: 0, needProps: 0, tourism: 1300, foreign: 0.22, layout: 'real',
    desc: 'Kota pertama Loonars. Budaya, kuliner, kampus dan wisata alam dari Merapi sampai Parangtritis.',
    theme: { sea: 'S', ground: '#9CC57A' },
    landmarks: [
      { name: 'Gunung Merapi', x: 18, y: 0, kind: 'volcano' },
      { name: 'Tugu Jogja', x: 20, y: 9, kind: 'tugu' },
      { name: 'Kraton', x: 20, y: 14, kind: 'kraton' },
      { name: 'Bandara YIA', x: 5, y: 21, kind: 'airport' },
      { name: 'Candi Prambanan', x: 36, y: 6, kind: 'candi' },
      { name: 'Kali Progo', x: 9, y: 7, kind: 'label' },
      { name: 'Ring Road', x: 15, y: 18, kind: 'label' },
      { name: 'Bukit Menoreh', x: 3, y: 3, kind: 'label' },
      { name: 'Gunungkidul', x: 36, y: 18, kind: 'label' },
      { name: 'Samudra Hindia', x: 16, y: 23, kind: 'label' },
    ],
    districts: [
      { id: 'kaliurang',   name: 'Kaliurang',          area: 'Sleman',      rect: [19, 1, 13, 6], refADR: 450000, baseOcc: 0.52, leaseS: 60e6,  leaseL: 200e6, foreign: 0.12, weekend: 1.45, tags: 'sejuk, view Merapi, favorit keluarga', risk: 'merapi', plotsS: 5, plotsL: 2 },
      { id: 'seturan',     name: 'Seturan–Babarsari',  area: 'Sleman',      rect: [29, 10, 5, 5],  refADR: 380000, baseOcc: 0.60, leaseS: 85e6,  leaseL: 0,     foreign: 0.08, weekend: 1.15, tags: 'kampus, bisnis, kuliner', plotsS: 4, plotsL: 0 },
      { id: 'malioboro',   name: 'Malioboro',          area: 'Kota',        rect: [17, 11, 6, 3],  refADR: 520000, baseOcc: 0.66, leaseS: 150e6, leaseL: 0,     foreign: 0.25, weekend: 1.2,  tags: 'pusat kota, belanja, Tugu & Kraton', plotsS: 3, plotsL: 0 },
      { id: 'prawirotaman',name: 'Prawirotaman',       area: 'Kota',        rect: [23, 14, 3, 5], refADR: 420000, baseOcc: 0.62, leaseS: 110e6, leaseL: 0,     foreign: 0.45, weekend: 1.1,  tags: 'kampung turis asing, cafe', plotsS: 3, plotsL: 0 },
      { id: 'kulonprogo',  name: 'Kulon Progo',        area: 'Kulon Progo', rect: [1, 10, 8, 10],  refADR: 400000, baseOcc: 0.40, leaseS: 35e6,  leaseL: 120e6, foreign: 0.15, weekend: 1.3,  tags: 'dekat bandara YIA, Kalibiru, harga tanah murah', plotsS: 4, plotsL: 2 },
      { id: 'parangtritis',name: 'Parangtritis',       area: 'Bantul',      rect: [27, 18, 10, 6], refADR: 380000, baseOcc: 0.44, leaseS: 45e6,  leaseL: 150e6, foreign: 0.18, weekend: 1.6,  tags: 'pantai, sunset, gumuk pasir', plotsS: 4, plotsL: 2 },
      { id: 'mlati',       name: 'Mlati',              area: 'Sleman',      rect: [11, 5, 5, 8],  refADR: 420000, baseOcc: 0.50, leaseS: 50e6,  leaseL: 0,     foreign: 0.15, weekend: 1.35, tags: 'Sleman barat, dekat Jl. Magelang & Tugu, sawah tenang; lokasi asli Loonars Private Living', plotsS: 4, plotsL: 0 },
    ],
  },
  bandung: {
    name: 'Bandung', short: 'Bandung', unlockCost: 300e6, needProps: 2, tourism: 1500, foreign: 0.08,
    desc: 'Pasar weekend warga Jakarta. Lembang ramai Sabtu-Minggu, sepi hari kerja.',
    theme: { sea: '', ground: '#8FBF6E' },
    landmarks: [
      { name: 'Tangkuban Perahu', x: 18, y: 0, kind: 'volcano' },
      { name: 'Gedung Sate', x: 22, y: 13, kind: 'kraton' },
      { name: 'Kebun Teh', x: 6, y: 21, kind: 'tea' },
    ],
    districts: [
      { id: 'lembang',  name: 'Lembang',  area: 'Bandung Barat', rect: [12, 3, 16, 6], refADR: 600000, baseOcc: 0.50, leaseS: 90e6,  leaseL: 280e6, foreign: 0.05, weekend: 1.9, tags: 'sejuk, keluarga Jakarta, wisata alam', plotsS: 5, plotsL: 2 },
      { id: 'dago',     name: 'Dago',     area: 'Kota',          rect: [24, 10, 9, 5], refADR: 550000, baseOcc: 0.58, leaseS: 140e6, leaseL: 0,     foreign: 0.08, weekend: 1.5, tags: 'kafe, kampus ITB', plotsS: 4, plotsL: 0 },
      { id: 'braga',    name: 'Braga',    area: 'Kota',          rect: [14, 12, 7, 4], refADR: 500000, baseOcc: 0.62, leaseS: 160e6, leaseL: 0,     foreign: 0.10, weekend: 1.35, tags: 'heritage, belanja', plotsS: 3, plotsL: 0 },
      { id: 'ciwidey',  name: 'Ciwidey',  area: 'Kab. Bandung',  rect: [3, 15, 12, 6], refADR: 480000, baseOcc: 0.42, leaseS: 45e6,  leaseL: 140e6, foreign: 0.04, weekend: 1.8, tags: 'Kawah Putih, kebun teh', plotsS: 4, plotsL: 2 },
    ],
  },
  malang: {
    name: 'Malang – Batu', short: 'Malang', unlockCost: 300e6, needProps: 2, tourism: 1700, foreign: 0.07,
    desc: 'Kota wisata keluarga: Batu terkenal dengan taman rekreasi. Cocok untuk wahana bermain.',
    theme: { sea: '', ground: '#93C373' },
    landmarks: [
      { name: 'Gunung Arjuno', x: 8, y: 0, kind: 'volcano' },
      { name: 'Alun-alun Batu', x: 12, y: 9, kind: 'tugu' },
      { name: 'Gunung Bromo', x: 36, y: 20, kind: 'volcano' },
    ],
    districts: [
      { id: 'batu',      name: 'Kota Batu',     area: 'Batu',   rect: [4, 5, 14, 7],  refADR: 550000, baseOcc: 0.58, leaseS: 80e6,  leaseL: 250e6, foreign: 0.04, weekend: 1.7, tags: 'taman rekreasi, apel, keluarga', plotsS: 5, plotsL: 3 },
      { id: 'malangkota',name: 'Malang Kota',   area: 'Kota',   rect: [20, 10, 9, 5], refADR: 420000, baseOcc: 0.60, leaseS: 100e6, leaseL: 0,     foreign: 0.06, weekend: 1.2, tags: 'kampus, kuliner, heritage', plotsS: 4, plotsL: 0 },
      { id: 'bromo',     name: 'Tumpang (Bromo)', area: 'Kab. Malang', rect: [28, 16, 9, 6], refADR: 500000, baseOcc: 0.45, leaseS: 40e6, leaseL: 130e6, foreign: 0.30, weekend: 1.4, tags: 'gerbang sunrise Bromo', plotsS: 4, plotsL: 1 },
    ],
  },
  bali: {
    name: 'Bali', short: 'Bali', unlockCost: 750e6, needProps: 3, tourism: 4000, foreign: 0.65,
    desc: 'Pasar villa terbesar di Indonesia. Harga tinggi, sewa tanah mahal, persaingan ketat.',
    theme: { sea: 'SW', ground: '#86BA68' },
    landmarks: [
      { name: 'Gunung Batur', x: 30, y: 0, kind: 'volcano' },
      { name: 'Bandara Ngurah Rai', x: 22, y: 22, kind: 'airport' },
      { name: 'Tegallalang', x: 24, y: 4, kind: 'tea' },
    ],
    districts: [
      { id: 'ubud',     name: 'Ubud',     area: 'Gianyar', rect: [18, 3, 14, 6], refADR: 950000,  baseOcc: 0.66, leaseS: 300e6, leaseL: 900e6,  foreign: 0.72, weekend: 1.1, tags: 'sawah terasering, yoga, budaya', plotsS: 5, plotsL: 2 },
      { id: 'canggu',   name: 'Canggu',   area: 'Badung',  rect: [7, 9, 10, 5],  refADR: 1100000, baseOcc: 0.70, leaseS: 380e6, leaseL: 1.2e9,  foreign: 0.80, weekend: 1.1, tags: 'surf, digital nomad, beach club', plotsS: 4, plotsL: 1 },
      { id: 'seminyak', name: 'Seminyak', area: 'Badung',  rect: [12, 15, 8, 4], refADR: 1200000, baseOcc: 0.68, leaseS: 450e6, leaseL: 0,      foreign: 0.78, weekend: 1.1, tags: 'nightlife, belanja', plotsS: 3, plotsL: 0 },
      { id: 'uluwatu',  name: 'Uluwatu',  area: 'Badung',  rect: [20, 20, 10, 4], refADR: 1500000, baseOcc: 0.60, leaseS: 350e6, leaseL: 1.1e9, foreign: 0.82, weekend: 1.1, tags: 'tebing, sunset, luxury', plotsS: 3, plotsL: 2 },
    ],
  },
  labuanbajo: {
    name: 'Labuan Bajo', short: 'L. Bajo', unlockCost: 900e6, needProps: 4, tourism: 900, foreign: 0.6,
    desc: 'Destinasi super prioritas. ADR tinggi, musim kering (Apr–Okt) sangat ramai.',
    theme: { sea: 'SWN', ground: '#B5C98A' },
    landmarks: [
      { name: 'Bandara Komodo', x: 26, y: 6, kind: 'airport' },
      { name: 'Pelabuhan', x: 12, y: 12, kind: 'tugu' },
    ],
    districts: [
      { id: 'kotabajo', name: 'Kota Labuan Bajo', area: 'Manggarai Barat', rect: [14, 8, 10, 6], refADR: 1100000, baseOcc: 0.58, leaseS: 220e6, leaseL: 0,     foreign: 0.55, weekend: 1.05, tags: 'pelabuhan kapal phinisi', plotsS: 4, plotsL: 0 },
      { id: 'batugosok',name: 'Batu Gosok',       area: 'Manggarai Barat', rect: [24, 13, 12, 6], refADR: 1600000, baseOcc: 0.52, leaseS: 300e6, leaseL: 1e9, foreign: 0.7, weekend: 1.05, tags: 'pantai privat, resort', plotsS: 3, plotsL: 2 },
    ],
  },
};
const CITY_ORDER = ['jogja', 'bandung', 'malang', 'bali', 'labuanbajo'];

// ---------- Tamu ----------
const NAMES = {
  idM: ['Budi', 'Agus', 'Rizky', 'Dimas', 'Andi', 'Fajar', 'Hendra', 'Yoga', 'Bayu', 'Reza', 'Arif', 'Teguh', 'Gilang', 'Wahyu', 'Galih', 'Iqbal', 'Rangga', 'Doni', 'Eko', 'Fikri'],
  idF: ['Sari', 'Dewi', 'Putri', 'Ayu', 'Rina', 'Nadia', 'Intan', 'Fitri', 'Laras', 'Anisa', 'Wulan', 'Citra', 'Maya', 'Tika', 'Nur', 'Dinda', 'Rara', 'Lestari', 'Kirana', 'Salsa'],
  idL: ['Santoso', 'Wibowo', 'Pratama', 'Saputra', 'Hidayat', 'Kusuma', 'Nugroho', 'Setiawan', 'Siregar', 'Halim', 'Wijaya', 'Purnomo', 'Lubis', 'Hutapea', 'Rahman', 'Gunawan', 'Utomo', 'Prasetyo'],
  fr: {
    Australia: ['Jack Wilson', 'Olivia Brown', 'Liam Taylor', 'Chloe Smith', 'Noah Harris'],
    Belanda:   ['Daan de Vries', 'Sanne Jansen', 'Lars Bakker', 'Emma Visser'],
    Jerman:    ['Lukas Müller', 'Lena Schmidt', 'Felix Weber', 'Hannah Fischer'],
    Prancis:   ['Louis Martin', 'Camille Dubois', 'Hugo Bernard', 'Léa Moreau'],
    Malaysia:  ['Ahmad Faizal', 'Nurul Aisyah', 'Lim Wei Jie', 'Siti Hajar'],
    Singapura: ['Tan Jun Wei', 'Rachel Lim', 'Marcus Ong', 'Priya Nair'],
    Jepang:    ['Yuki Tanaka', 'Haruto Sato', 'Aoi Suzuki'],
    Korea:     ['Kim Min-jun', 'Park Ji-woo', 'Lee Seo-yeon'],
    Amerika:   ['Emily Johnson', 'Michael Davis', 'Ashley Miller', 'Ryan Garcia'],
    Inggris:   ['Oliver Clarke', 'Amelia Hughes', 'George Evans'],
  },
  origins: ['Jakarta', 'Jakarta', 'Jakarta', 'Surabaya', 'Bandung', 'Semarang', 'Solo', 'Medan', 'Makassar', 'Bekasi', 'Tangerang', 'Depok', 'Balikpapan', 'Palembang', 'Denpasar', 'Malang'],
};
const SEGMENTS = {
  keluarga:   { name: 'Keluarga',   los: [2, 3], elastic: 1.5, wkd: 1.4, pax: 4, w: 0.34 },
  pasangan:   { name: 'Pasangan',   los: [1, 3], elastic: 1.2, wkd: 1.25, pax: 2, w: 0.26 },
  backpacker: { name: 'Backpacker', los: [2, 4], elastic: 2.3, wkd: 1.0, pax: 2, w: 0.18 },
  bisnis:     { name: 'Bisnis',     los: [1, 2], elastic: 0.8, wkd: 0.6, pax: 1, w: 0.22 },
};

// ---------- Komplain & permintaan tamu saat menginap ----------
// cause: faktor penyebab yang menaikkan peluang; options: pilihan resepsionis/owner
const COMPLAINTS = [
  { id: 'ac', cause: 'maint', text: 'AC di kamar {room} tidak dingin, tamu {guest} kepanasan.',
    options: [
      { t: 'Kirim teknisi sekarang', cost: 'teknisi', sat: 0.35, lesson: 'Respon cepat < 30 menit membuat tamu merasa diperhatikan.' },
      { t: 'Pindahkan ke kamar kosong', needVacant: true, sat: 0.5, lesson: 'Room move adalah solusi terbaik bila ada kamar VC (Vacant Clean).' },
      { t: 'Diskon 20% malam ini', discount: 0.2, sat: 0.2, lesson: 'Diskon menenangkan, tapi masalah inti tetap ada.' },
      { t: 'Minta maaf saja', sat: -0.4, lesson: 'Komplain fasilitas yang diabaikan hampir selalu jadi ulasan buruk.' },
    ] },
  { id: 'airpanas', cause: 'maint', text: 'Air panas di kamar {room} tidak keluar.',
    options: [
      { t: 'Kirim teknisi / panggil tukang', cost: 'teknisi', sat: 0.3, lesson: 'Water heater wajib dicek rutin oleh teknisi.' },
      { t: 'Antar air panas dari dapur', cost: 50000, sat: 0.05, lesson: 'Solusi darurat — lebih baik daripada tidak sama sekali.' },
      { t: 'Minta maaf saja', sat: -0.45, lesson: 'Air panas adalah kebutuhan dasar di daerah sejuk.' },
    ] },
  { id: 'kotor', cause: 'clean', text: 'Tamu {guest} menemukan kamar mandi {room} masih kotor & handuk kurang.',
    options: [
      { t: 'Kirim housekeeping segera + handuk baru', sat: 0.3, needRole: 'hk', lesson: 'Kebersihan adalah faktor #1 rating di semua OTA.' },
      { t: 'Bersihkan sendiri (owner turun tangan)', sat: 0.25, lesson: 'Owner yang turun langsung menunjukkan standar — tapi tidak bisa terus-menerus.' },
      { t: 'Beri voucher sarapan / kopi', cost: 75000, sat: 0.1, lesson: 'Kompensasi tanpa memperbaiki masalah hanya menunda ulasan buruk.' },
      { t: 'Minta maaf saja', sat: -0.5, lesson: 'Tamu akan menulis “kotor” di ulasan. Rating turun, permintaan turun.' },
    ] },
  { id: 'berisik', cause: 'random', text: 'Tamu {guest} komplain kamar sebelah berisik sampai larut malam.',
    options: [
      { t: 'Tegur tamu yang berisik dengan sopan', sat: 0.25, needRole: 'security', lesson: 'Security/resepsionis malam menegakkan quiet hours (22.00).' },
      { t: 'Pindahkan ke kamar lain', needVacant: true, sat: 0.4, lesson: 'Room move menyelesaikan masalah langsung.' },
      { t: 'Abaikan', sat: -0.35, lesson: 'Tamu merasa tidak dilindungi pengelola.' },
    ] },
  { id: 'wifi', cause: 'wifi', text: 'WiFi di kamar {room} lemot, tamu {guest} harus kerja online.',
    options: [
      { t: 'Upgrade WiFi properti (Rp 12 jt)', upgrade: 'wifi', sat: 0.35, lesson: 'Investasi kecil yang dinilai besar oleh tamu bisnis & digital nomad.' },
      { t: 'Pinjamkan modem/hotspot', cost: 100000, sat: 0.15, lesson: 'Solusi sementara yang baik.' },
      { t: 'Minta maaf saja', sat: -0.3, lesson: 'WiFi lemot sering muncul di ulasan bintang 3.' },
    ] },
  { id: 'checkin', cause: 'front', text: 'Tamu {guest} menunggu lama saat check-in, tidak ada yang standby di resepsionis.',
    options: [
      { t: 'Beri welcome drink & minta maaf', cost: 30000, sat: 0.15, lesson: 'Gestur kecil memperbaiki first impression.' },
      { t: 'Upgrade kamar gratis', needVacant: true, sat: 0.45, lesson: 'Upgrade gratis saat sepi = biaya nol, kesan besar.' },
      { t: 'Biarkan saja', sat: -0.3, lesson: 'Rekrut resepsionis cukup (3 shift) agar tamu tidak menunggu.' },
    ] },
  { id: 'hilang', cause: 'security', text: 'Tamu {guest} melapor kehilangan HP/dompet di area villa.',
    options: [
      { t: 'Cek CCTV & bantu lapor polisi', sat: 0.2, needFac: 'cctv', lesson: 'CCTV seperti di Loonars membantu investigasi & memberi rasa aman.' },
      { t: 'Ganti rugi Rp 1,5 jt', cost: 1500000, sat: 0.35, lesson: 'Ganti rugi menjaga reputasi, tapi pencegahan (security) jauh lebih murah.' },
      { t: 'Bukan tanggung jawab kami', sat: -0.7, lesson: 'Ulasan “tidak aman” merusak permintaan berbulan-bulan.' },
    ] },
  { id: 'latecheckout', cause: 'request', text: 'Tamu {guest} minta late check-out jam 15.00 dari kamar {room}.',
    options: [
      { t: 'Gratis (kamar tidak dipakai hari ini)', sat: 0.25, lesson: 'Late check-out gratis saat okupansi rendah = loyalitas murah.' },
      { t: 'Kenakan biaya 50% tarif', income: 0.5, sat: 0.0, lesson: 'Upselling: pendapatan tambahan dari kamar yang sama.' },
      { t: 'Tolak, harus keluar jam 12.00', sat: -0.15, lesson: 'Tolak hanya bila kamar sudah dipesan tamu berikutnya.' },
    ] },
  { id: 'extrabed', cause: 'request', text: 'Keluarga {guest} minta extra bed di kamar {room}.',
    options: [
      { t: 'Sediakan, tarif Rp 150 rb', income: 150000, sat: 0.1, lesson: 'Extra bed = pendapatan tambahan + tamu senang.' },
      { t: 'Gratis sebagai bonus', cost: 40000, sat: 0.3, lesson: 'Bonus kecil untuk tamu keluarga sering berbuah ulasan bintang 5.' },
      { t: 'Tolak', sat: -0.2, lesson: 'Siapkan extra bed — permintaan keluarga sangat umum di Jogja.' },
    ] },
];

// ---------- Template ulasan ----------
const REVIEW_TPL = {
  id: {
    clean_pos: ['Kamarnya bersih banget, wangi.', 'Kebersihan juara, sprei putih bersih.', 'Kamar mandi bersih, handuk lengkap.'],
    clean_neg: ['Kamar mandi kurang bersih, ada rambut.', 'Kamarnya bau apek dan agak kotor.', 'Debu di meja, sprei kurang bersih.'],
    serv_pos: ['{staff} di resepsionis ramah dan sigap.', 'Pelayanan ramah, check-in cepat.', 'Staf membantu banget, fast response WA.'],
    serv_neg: ['Check-in lama, tidak ada yang jaga resepsionis.', 'Chat WA lama dibalas.', 'Staf kurang ramah.'],
    value_pos: ['Harga sepadan, worth it!', 'Murah untuk fasilitas segini.'],
    value_neg: ['Terlalu mahal untuk kualitasnya.', 'Harga tidak sebanding dengan kamar.'],
    fac_pos: ['Kolam renangnya bikin anak-anak betah.', 'Sarapannya enak.', 'Viewnya cantik banget, sawah dan gunung.', 'Spa-nya rileks.'],
    loc: ['Lokasi strategis di {district}.', 'Suasana {district} tenang.'],
    maint_neg: ['AC kurang dingin.', 'Air panas mati.', 'Beberapa fasilitas rusak.'],
    close_pos: ['Pasti balik lagi!', 'Recommended untuk liburan keluarga.', 'Akan rekomendasikan ke teman.'],
    close_neg: ['Tidak akan menginap lagi.', 'Kecewa.', 'Semoga dibenahi.'],
  },
  en: {
    clean_pos: ['Spotless room, very clean.', 'Super clean and fresh linen.'],
    clean_neg: ['Bathroom was not clean.', 'Room smelled musty and dusty.'],
    serv_pos: ['{staff} at reception was lovely and helpful.', 'Great service, quick check-in.'],
    serv_neg: ['Nobody at reception when we arrived.', 'Slow replies from staff.'],
    value_pos: ['Great value for money.', 'Worth every rupiah.'],
    value_neg: ['Overpriced for what you get.', 'Not worth the price.'],
    fac_pos: ['Loved the pool!', 'Breakfast was delicious.', 'Beautiful rice field view.', 'Amazing spa.'],
    loc: ['Great location in {district}.', 'Peaceful area in {district}.'],
    maint_neg: ['AC was weak.', 'No hot water.', 'Some things were broken.'],
    close_pos: ['Would definitely come back!', 'Highly recommended.'],
    close_neg: ['Would not stay again.', 'Disappointing.'],
  },
};

// ---------- Investor & bank (fiktif) ----------
const INVESTORS = [
  { id: 'ratna', name: 'Ibu Ratna Wijaya', kind: 'Angel investor', city: 'Yogyakarta', min: 200e6, max: 1e9, type: 'equity',
    style: 'Suka bisnis lokal yang sudah jalan. Ingin melihat bukti okupansi.',
    req: { months: 3, occ: 0.45, rating: 4.0, props: 1 } },
  { id: 'hendra', name: 'Pak Hendra Gunawan', kind: 'Family office (Surabaya)', city: 'Surabaya', min: 1e9, max: 5e9, type: 'equity',
    style: 'Konservatif. Fokus laba bersih stabil & rating tinggi.',
    req: { months: 6, occ: 0.55, rating: 4.3, props: 2, profit: 50e6 } },
  { id: 'nhv', name: 'Nusantara Hospitality Ventures', kind: 'Venture capital', city: 'Jakarta', min: 5e9, max: 30e9, type: 'equity',
    style: 'Mencari pertumbuhan cepat & ekspansi multi-kota.',
    req: { months: 12, occ: 0.55, rating: 4.3, props: 4, cities: 2, profit: 150e6 } },
  { id: 'garuda', name: 'Garuda Capital Partners', kind: 'Private equity', city: 'Singapura', min: 30e9, max: 200e9, type: 'equity',
    style: 'Hanya masuk ke grup besar dengan EBITDA kuat.',
    req: { months: 24, occ: 0.6, rating: 4.4, props: 8, cities: 3, profit: 1.2e9 } },
];
const BANKS = [
  { id: 'kur', name: 'KUR — Bank Mitra UMKM', rate: 0.06, years: 3, max: 500e6, desc: 'Kredit Usaha Rakyat, bunga 6%/tahun, maks Rp 500 jt.', req: { months: 0 }, minScore: 500 },
  { id: 'ki', name: 'Kredit Investasi — Bank Nusantara', rate: 0.105, years: 5, maxEbitda: 36, desc: 'Bunga mulai 10,5%/tahun, plafon hingga 36x laba bulanan & maks. nilai agunan. Covenant DSCR ≥ 1,25.', req: { months: 6 }, minScore: 620, secured: true },
  { id: 'syariah', name: 'Pembiayaan Syariah — Bank Amanah', rate: 0.095, years: 7, maxEbitda: 48, desc: 'Margin mulai 9,5%/tahun, tenor 7 tahun, untuk grup dengan ≥2 properti. Agunan aset, covenant DSCR ≥ 1,25.', req: { months: 12, props: 2 }, minScore: 660, secured: true },
];
// Strategi tumbuh untuk atraksi (selain wahana yang memakai WAHANA_RIDES).
// demand = tambahan permintaan harian, wk = tambahan khusus Sabtu–Minggu, wd = khusus hari kerja,
// spend = tambahan belanja per pengunjung, monthly = biaya rutin, comm = komisi per pengunjung.
const ATTR_UPGRADES = {
  cafe: {
    spotfoto: { name: 'Spot foto & rooftop', icon: '📸', cost: 90e6, demand: 0.12, desc: 'Sudut instagramable yang dibagikan pengunjung — promosi gratis di IG/TikTok.' },
    menu:     { name: 'Menu signature & dessert', icon: '🍰', cost: 35e6, demand: 0.06, spend: 10000, desc: 'Ada alasan untuk datang lagi, dan belanja per orang naik.' },
    wfc:      { name: 'Area kerja (WiFi kencang & colokan)', icon: '💻', cost: 25e6, wd: 0.2, desc: 'Mahasiswa & pekerja remote mengisi hari kerja yang sepi.' },
    music:    { name: 'Live music akhir pekan', icon: '🎸', cost: 0, monthly: 6e6, wk: 0.25, desc: 'Malam Sabtu–Minggu jadi ramai.' },
    delivery: { name: 'GoFood / GrabFood', icon: '🛵', cost: 5e6, delivery: 0.2, desc: 'Pesanan antar tanpa butuh kursi. Komisi aplikasi 20%.' },
  },
  jeep: {
    paket:    { name: 'Paket sunrise & bunker', icon: '🌄', cost: 20e6, demand: 0.12, spend: 25000, desc: 'Rute premium dengan harga lebih tinggi.' },
    foto:     { name: 'Fotografer & drone', icon: '📷', cost: 0, monthly: 4e6, demand: 0.06, spend: 15000, desc: 'Foto jadi kenang-kenangan yang dijual & diunggah tamu.' },
    agen:     { name: 'Kerja sama hotel & travel agent', icon: '🤝', cost: 10e6, demand: 0.2, comm: 0.1, desc: 'Tamu hotel diarahkan ke kamu. Komisi agen 10% tiket.' },
  },
  beachclub: {
    dj:       { name: 'DJ & sunset party akhir pekan', icon: '🎧', cost: 0, monthly: 15e6, wk: 0.3, desc: 'Magnet anak muda Sabtu–Minggu.' },
    cabana:   { name: 'Daybed premium & cabana', icon: '🛏️', cost: 250e6, demand: 0.08, spend: 40000, desc: 'Minimum spend lebih tinggi untuk rombongan.' },
    event:    { name: 'Paket event, gathering & wedding', icon: '🎉', cost: 80e6, wd: 0.2, desc: 'Kantor & pasangan menyewa di hari kerja.' },
    agen:     { name: 'Kerja sama hotel & travel agent', icon: '🤝', cost: 10e6, demand: 0.15, comm: 0.1, desc: 'Komisi agen 10% tiket.' },
  },
  agro: {
    outbound: { name: 'Outbound & flying fox', icon: '🧗', cost: 120e6, demand: 0.15, desc: 'Rombongan kantor & keluarga betah seharian.' },
    sekolah:  { name: 'Paket study tour sekolah', icon: '🏫', cost: 15e6, wd: 0.3, desc: 'Bus sekolah mengisi hari kerja.' },
    petik:    { name: 'Kebun petik buah & oleh-oleh', icon: '🍓', cost: 60e6, demand: 0.08, spend: 20000, desc: 'Pengunjung pulang membawa belanjaan.' },
  },
  wahana: {
    agen:     { name: 'Kerja sama sekolah & travel agent', icon: '🤝', cost: 10e6, wd: 0.2, comm: 0.1, desc: 'Rombongan di hari kerja. Komisi agen 10% tiket.' },
  },
};

const UNIT_BUYER_NAMES = ['dr. Andi Prasetyo', 'Bu Lina (Jakarta)', 'Pak Rudi Hartono', 'Keluarga Tanoto', 'Ir. Bambang S.', 'Bu Meilani', 'Pak Yusuf (Balikpapan)', 'drg. Nadya', 'Pak Kevin Halim', 'Bu Sri Rejeki', 'Pak Arman (Medan)', 'Bu Theresia', 'Pak Darmawan', 'Bu Ningsih (Solo)', 'Pak Hasan Basri'];

// ---------- Akuisisi ----------
const ACQ_NAMES = ['Hotel Melati Sumber Rejeki', 'Guesthouse Omah Kayu', 'Villa Bukit Asri', 'Penginapan Sido Mampir', 'Homestay Lestari', 'Hotel Graha Indah', 'Wisma Kenanga', 'Villa Kampung Damai', 'Losmen Bu Darmi', 'Griya Teduh Guesthouse', 'Hotel Puri Asri', 'Pondok Wisata Mekar', 'Villa Cemara Sewu', 'Ndalem Joglo Homestay'];

// ---------- Milestone ----------
const MILESTONES = [
  { id: 'first',    t: 'Usaha pertama beroperasi',          d: 'Selesaikan pembangunan dan terima tamu pertama.', reward: 'Brand +5' },
  { id: 'occ60',    t: 'Okupansi bulanan ≥ 60%',             d: 'Satu properti mencapai okupansi ≥60% dalam sebulan.', reward: 'Brand +5' },
  { id: 'rating45', t: 'Rating ≥ 4,5 (min. 20 ulasan)',      d: 'Kualitas layanan setara Loonars.', reward: 'Brand +8' },
  { id: 'unit',     t: 'Investor unit pertama',              d: 'Jual 1 unit ke investor dengan skema 70/30.', reward: 'Brand +3' },
  { id: 'full10',   t: 'Villa penuh 10 kamar',               d: 'Satu villa mencapai 10 kamar.', reward: 'Brand +5' },
  { id: 'second',   t: 'Properti kedua',                     d: 'Sewa lahan & bangun / akuisisi properti kedua.', reward: 'Brand +5' },
  { id: 'operator', t: 'Jadi operator properti orang lain',  d: 'Kelola properti pihak ketiga dengan model operator.', reward: 'Brand +5' },
  { id: 'city2',    t: 'Ekspansi ke kota baru',              d: 'Buka kota kedua.', reward: 'Brand +8' },
  { id: 'resort',   t: 'Resort pertama',                     d: 'Bangun resort (butuh 3 properti & brand ≥ 55).', reward: 'Brand +8' },
  { id: 'wahana',   t: 'Wahana bermain pertama',             d: 'Bangun taman rekreasi.', reward: 'Brand +8' },
  { id: 'rev1m',    t: 'Pendapatan grup Rp 1 M / bulan',     d: 'Total pendapatan kotor sebulan ≥ Rp 1 miliar.', reward: 'Brand +10' },
  { id: 'val100',   t: 'Valuasi Rp 100 M — Loonars Group',   d: 'Valuasi perusahaan ≥ Rp 100 miliar.', reward: 'Brand +10' },
  { id: 'ipo',      t: 'IPO di Bursa Efek',                  d: 'Lolos syarat BEI, audit, OJK & bookbuilding — Loonars tercatat di bursa!', reward: '🏆' },
];

// ---------- Glosarium (belajar) ----------
const GLOSSARY = [
  ['Okupansi (Occupancy)', 'Malam kamar terisi ÷ malam kamar tersedia. Standar alokasi biaya Loonars memakai 37,9%. Target sehat villa Jogja: 55–75%.'],
  ['ADR (Average Daily Rate)', 'Rata-rata harga per malam kamar yang terjual = pendapatan kamar ÷ malam terisi.'],
  ['RevPAR', 'Revenue per available room = ADR × okupansi. Ukuran terbaik apakah harga & okupansi seimbang.'],
  ['Komisi OTA', 'Potongan Traveloka/tiket.com/Booking.com ±15%, Agoda ±17%, Airbnb ±3%. Pendapatan bersih = kotor − komisi. Booking langsung (WA/website) tanpa komisi.'],
  ['Channel Manager', 'Software (Loonars memakai Cloudbeds) yang menyinkronkan ketersediaan kamar ke semua OTA. Tanpa ini, menjual di >1 OTA berisiko overbooking.'],
  ['COGS', 'Biaya langsung per malam terisi: listrik kamar Rp 25 rb + laundry Rp 35 rb + amenities Rp 5 rb = Rp 65 rb.'],
  ['Opex', 'Biaya operasional, terutama gaji staf (cleaning, resepsionis, security, dll).'],
  ['Bagi hasil 70/30', 'Laba bersih (net) properti: 70% ke pool pemilik unit/investor dibagi rata per unit, 30% ke Loonars sebagai pengelola.'],
  ['Jaminan pendapatan minimal', 'Loonars menjamin investor menerima minimal Rp 5 jt/bulan per unit. Bila bagiannya kurang, Loonars yang menambal (top-up).'],
  ['Model operator', 'Mengelola properti milik orang lain tanpa membeli. Pemilik dapat 70% net (atau jaminan), Loonars 30%. Pertumbuhan cepat tanpa modal besar (asset-light).'],
  ['Status kamar', 'VC = Vacant Clean (siap jual), VD = Vacant Dirty (perlu dibersihkan), OC = Occupied (ada tamu), OOO = Out of Order (rusak/perbaikan).'],
  ['Valuasi', 'Nilai perusahaan ≈ laba tahunan × kelipatan (±8x) + aset + kas − utang. Investor membeli % saham berdasarkan valuasi ini.'],
  ['Dilusi', 'Saat menjual saham ke investor, persentase kepemilikanmu berkurang. Uang masuk, tapi kue dibagi lebih banyak orang.'],
  ['THR', 'Tunjangan Hari Raya: wajib dibayar 1x gaji sebelum Lebaran.'],
  ['Gaji & UMK', 'Upah Minimum Kabupaten/Kota naik tiap Januari. Gaji hemat membuat moral rendah dan turnover tinggi; gaji premium menaikkan kualitas layanan.'],
];
