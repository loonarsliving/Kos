# Loonars Tycoon

Game simulator bisnis hospitality berbasis web. Kamu membangun Loonars mulai dari villa maksimal 10 kamar di Yogyakarta, lalu berkembang menjadi grup multi-kota dengan resort dan wahana bermain.

Mekanik permainan mengikuti model bisnis Loonars Private Living (repo `villa`):

- **Bagi hasil 70/30.** Laba bersih (net) dibagi 70% ke pool pemilik unit/investor dan 30% ke Loonars sebagai pengelola.
- **Rumus laporan.** Revenue (setelah komisi OTA) dikurangi COGS (Rp 65 rb per malam terisi), dikurangi biaya tetap (internet, listrik, channel manager), dikurangi gaji staf, menghasilkan Net.
- **Jaminan pendapatan minimal.** Investor dijamin menerima jumlah minimal per unit setiap bulan. Bila bagiannya kurang, Loonars yang menambal.
- **Operasional harian.** Front desk (check-in/out), housekeeping (alur status VD → VC → OC → OOO), staf, gaji, THR dan UMK.
- **OTA.** Traveloka, tiket.com, Agoda, Booking.com dan Airbnb masing-masing punya komisi dan pasar sendiri. Channel manager diperlukan agar tidak terjadi overbooking.
- **Tamu.** Tamu bisa komplain, memuji, menulis ulasan, dan melakukan repeat order lewat WhatsApp.
- **Pendanaan.** Investor saham (term sheet, valuasi, dilusi), pinjaman bank, dan penjualan unit ke investor.
- **Konsep villa.** Villa pertama adalah *Loonars Private Living*, dengan private pool di tiap kamar. Kolam pribadi menambah biaya bangun Rp 60 jt dan perawatan Rp 400 rb per kamar per bulan, tapi harga wajarnya ×1,4. Villa berikutnya boleh memilih Private Living atau *Excellent Living* (kolam komunal).
- **Bebas pilih usaha wisata.** Tidak harus villa: di tiap lahan kamu bisa membangun villa (Private/Excellent Living), glamping, homestay, hostel backpacker, kafe wisata, jeep lava tour, resort, wahana bermain, beach club, atau agrowisata & outbound.
- **Kecocokan lokasi.** Setiap jenis usaha punya nilai kecocokan per distrik di semua kota (`LOCATION_FIT` di `data.js`): jeep laris di Kaliurang tapi sepi di Malioboro, beach club hanya hidup di Parangtritis, hostel cocok di Prawirotaman & Malioboro, glamping di daerah sejuk/alam. Kecocokan memengaruhi jumlah tamu/pengunjung (penginapan × fit^1,5, atraksi × fit²) dan harga wajar. Kartu bangun menampilkan label kecocokan, alasannya, dan studi kelayakan kasar (perkiraan laba/rugi per bulan & balik modal). Salah pilih tempat bisa membuat rugi sampai bangkrut.
- **Ekspansi.** Akuisisi (beli atau jadi operator), ekspansi kota (Bandung, Malang–Batu, Bali, Labuan Bajo), resort, dan wahana bermain.

## Tampilan

- **Gaya kasual.** Panel krem bergaris tebal, tombol empuk, karakter chibi, awan dan pejalan kaki di peta.
- **Tab 🏡 Villa.** Kompleks villa bergaya game farming retro (piksel tampak atas): tiap kamar berupa pondok, lengkap dengan private pool, jalan tanah, dan pagar kayu. Isinya hidup: tamu datang membawa koper dan pulang, housekeeping menyapu kamar kotor, resepsionis (atau kamu sendiri) di lobby. Ketuk tamu yang antre untuk check-in, ikon 🧹 untuk membersihkan, ikon 🧳 untuk check-out, dan petak "+" untuk membangun kamar.
- **Peta Jogja asli.** Letaknya mengikuti geografi Jogja (dipadatkan): Merapi di utara, sumbu Merapi–Tugu–Malioboro–Kraton–Laut Selatan, Ring Road, Kali Progo/Code/Opak, Jl. Magelang (Mlati), Jl. Kaliurang, Jl. Solo ke Prambanan, Jl. Wates ke YIA, Jl. Parangtritis ke pantai.
- **🚶 Jalan-jalan.** Karakter owner bisa berjalan di lobby & halaman villa (menyapa staf dan tamu), keluar ke jalan distrik, naik Trans Jogja dari halte, dan menyusuri Tugu & Malioboro. Pejalan kaki (turis, turis asing, mahasiswa, warga, pedagang angkringan, tukang becak, ojol) bisa ditanya soal penginapan & budget, daerah favorit, keramaian, dan pendapat tentang Loonars. Jawaban mereka berasal dari data simulasi (harga pasar, musim, event, pesaing, brand, rating) dan dicatat di **📓 Catatan survei**.
- **🏞️ Tempat wisata di semua kota.** Bisa dikunjungi dengan berjalan kaki, 17 tempat:
  - *Jogja:* Lereng Merapi · Lava Tour, Pantai Parangtritis, Bukit Menoreh · Kalibiru, Kraton & Alun-alun Kidul, Candi Prambanan.
  - *Bandung:* Kawah Tangkuban Perahu, Kawah Putih & Kebun Teh, Gedung Sate & Gasibu.
  - *Malang–Batu:* Bromo · Lautan Pasir, Alun-alun Kota Batu, Alun-alun Tugu Malang.
  - *Bali:* Sawah Tegallalang, Pantai Batu Bolong (Canggu), Pantai Seminyak, Pura Uluwatu.
  - *Labuan Bajo:* Pelabuhan & Kapal Phinisi, Pantai Batu Gosok.

  Kota yang belum dibuka tetap bisa dikunjungi lewat menu **Kota** (🧭 Survei lapangan) untuk riset sebelum ekspansi. Masuk juga lewat halte, papan arah di jalan distrik, tombol di panel distrik/kota, atau ketuk landmark di peta. Tiap tempat punya papan info (jumlah pengunjung, usaha yang cocok), papan peluang usaha dengan studi kasar, dan papan "lahan disewakan". Pejalan kaki bisa ditanya "kalau dibangun usaha X di sini, laku?" — jawabannya mengikuti kecocokan lokasi dan diringkas di 📓 Catatan survei. Tempat dibangun dari 5 template pemandangan (gunung/kawah, pantai, perbukitan, alun-alun, candi/pura) di `js/spots.js`, sehingga tempat baru cukup ditambah sebagai data.
- **HP.** Di layar ≤ 820px peta tampil penuh, dengan menu bawah (Peta, Properti, Bisnis, Kabar, Belajar, Menu). Panel lain muncul sebagai lembar dari bawah. Peta bisa dicubit untuk zoom, dan modal tampil layar penuh.
- **Suasana waktu**: peta kota, villa, dan mode jalan-jalan berganti pagi → siang → sore keemasan → malam (lampu jalan, jendela kamar, dan lobi menyala). Ada kilau air sungai & laut, pantulan matahari sore, kapal, burung, asap dapur di usaha yang beroperasi, dan bayangan bangunan yang mengikuti matahari. Di solo, siklusnya santai (±6 menit nyata) agar tidak berkedip saat simulasi dipercepat; di multiplayer ikut jam dunia bila 1 hari ≥ 1 menit. Bisa dikunci di ⚙️ Pengaturan → Suasana waktu.
- **🎯 Strategi per properti**: tab baru yang menyusun saran dari angka properti itu sendiri (rugi bulan lalu dan sebabnya, OTA yang belum aktif, harga terlalu mahal/murah, tambah kamar, harga dinamis, iklan, komisi OTA, rating, modal dari investor), lengkap dengan tombol ke tab yang perlu diubah.
- **Atraksi bisa tumbuh**: cafe, jeep, beach club, agrowisata, dan wahana punya program penarik pengunjung (mis. cafe: spot foto/rooftop, menu signature, area kerja, live music, GoFood/GrabFood). Pengunjung juga naik dari marketing (staf & iklan) dan getok tular ulasan (×0,85 → ×1,15 di 100 ulasan). Tab Harga & program menunjukkan pembatas saat ini: permintaan, kru, atau kapasitas.
- **Investor unit**: tab Investor Unit menampilkan peluang laku per bulan dan faktor-faktornya (yield, brand, marketing, track record laba, rating, pre-sale), saran harga yang memberi yield 12%, risiko jaminan, agen properti (fee 5%, peluang ×1,6), dan open house investor (Rp 15 jt, peluang ×2,5 selama 3 minggu, tiap 2 bulan). Harga unit awal kini mengikuti biaya bangun tipe usahanya.

## Main bersama (multiplayer)

Banyak orang bisa bermain di satu kota yang sama; tiap perangkat menjadi owner Loonars masing-masing.

- **Mulai.** Layar awal → 🌐 *Main bersama*. Buat dunia baru (pilih kecepatan: 1 menit, 5 menit, 15 menit, atau 1 jam per hari game), lalu bagikan kode 6 huruf atau link `?w=KODE`.
- **Waktu.** Semua owner memakai kalender yang sama dan waktu tidak bisa dijeda. Saat offline, bisnis berjalan otomatis dan dikejar begitu pemain kembali.
- **Lahan.** Setiap kavling hanya bisa dimiliki satu owner. Server memutuskan siapa yang lebih dulu, dan lahan owner lain tampil dengan bendera warna mereka. Pemain yang bangkrut melepas lahannya.
- **Persaingan tamu.** Villa owner lain di distrik yang sama mengurangi permintaan tamu. Porsimu ditentukan oleh jumlah kamar, rating, dan harga dibanding harga wajar.
- **Peringkat & kabar.** Peringkat menurut valuasi dan kabar dunia (sewa lahan, akuisisi, pencapaian) ada di pill 🌐 pada HUD.
- **Pindah perangkat.** Masuk dengan akun yang sama di perangkat lain, lalu pilih *Lanjut di …*.

Server memakai Supabase, dengan tabel ber-prefix `tycoon_` (worlds, players, plots, feed, saves, secrets, accounts, access). Data dunia hanya bisa dibaca dan diubah lewat fungsi RPC yang memeriksa token pemain. Simulasi tetap berjalan di perangkat masing-masing.

## Login karyawan

Game hanya bisa dimainkan karyawan Loonars. Layar awal meminta email dan password akun:

- **MK Connect (mkhsistem):** karyawan aktif yang sudah disetujui (`employees` + Supabase Auth, project villa).
- **Sistem villa:** staf aktif di `villa_users`, kecuali pemilik unit (`owner`).
- **Finance:** akun Supabase Auth di project finance.

Password diperiksa di database masing-masing (bcrypt) dan tidak disimpan oleh game; ada batas 5 percobaan gagal per 15 menit. Untuk akun MK Connect dan villa, project villa menerbitkan tiket HMAC berlaku 5 menit (`tycoon_staff_ticket`) yang diverifikasi project finance (`tycoon_login_ticket`). Kunci HMAC ada di tabel `tycoon_gate` di kedua project. Sesi login berlaku 30 hari. Satu akun mendapat satu karakter per dunia.

## Menjalankan

Game ini berupa situs statis tanpa build step. Buka `index.html` lewat web server apa saja, misalnya:

```
python3 -m http.server 8000
```

Setelah itu buka http://localhost:8000. Untuk Vercel, `vercel.json` sudah menunjuk folder root sebagai output.

## Struktur

| File | Isi |
|---|---|
| `js/data.js` | Konstanta: rumus Loonars, OTA, kota & distrik, staf, fasilitas, komplain, investor |
| `js/util.js` | Format rupiah, tanggal (Lebaran, weekend), acak |
| `js/world.js` | Pembuatan peta kota, state awal, simpan/muat (localStorage) |
| `js/sim.js` | Simulasi harian: demand, booking, front desk, HK, ulasan, laporan bulanan, pendanaan, event |
| `js/map.js` | Peta kota bergaya city-builder (canvas), pinch zoom |
| `js/scene.js` | Scene villa animasi (karakter chibi, interaksi ketuk) |
| `js/walk.js` | Mode jalan-jalan: karakter owner, lobby & halaman villa, dialog staf/tamu |
| `js/city.js` | Jalan-jalan di kota: Tugu & Malioboro, jalan distrik, pejalan kaki & survei pasar |
| `js/mood.js` | Suasana waktu: pencahayaan, lampu malam, air, kapal, burung, asap |
| `js/spots.js` | Tempat wisata yang bisa dikunjungi & pertanyaan potensi usaha |
| `js/ui.js` | Panel, modal manajemen, keputusan, mentor |
| `js/mp.js` | Multiplayer: koneksi Supabase, jam dunia, klaim lahan, sinkron, faktor persaingan |
| `js/main.js` | Loop permainan & kecepatan waktu |

## Satu Dunia Loonars
Semua pemain otomatis masuk ke satu dunia bersama (5 menit nyata = 1 hari game). Progres lama di perangkat ikut dibawa; usaha yang lahannya sudah dipakai owner lain dipindah ke lahan kosong terdekat. Tiap distrik kini punya ±4× lebih banyak kavling.

## Korporasi seperti aslinya
- **Perizinan** (tab 📋 Izin tiap properti): NIB/OSS, PBG, SLF, Sertifikat Usaha Pariwisata, SLHS (usaha makanan), UKL-UPL (usaha besar). Tanpa izin: pembangunan dihentikan, usaha ditegur lalu disegel 14 hari + denda. Bisa diurus lewat konsultan (lebih mahal, 2× lebih cepat).
- **Pajak** (Perusahaan → 🧾 Pajak & audit): PB1 10% tiap bulan, PPh badan (UMKM 0,5% final selama 4 tahun pertama bila omzet ≤ Rp 4,8 M, lalu 22% dengan angsuran PPh 25 & SPT tahunan April), tunggakan berdenda, skor kepatuhan, pemeriksaan pajak.
- **Audit KAP**: opini WTP/WDP/TMP per tahun buku; butuh CFO, pajak patuh, kredit lancar & izin lengkap.
- **Bank**: skor kredit SLIK, kolektabilitas Lancar → Macet (agunan disita), nilai agunan, covenant DSCR ≥ 1,25, pelunasan dipercepat (refinancing).
- **📈 Bursa & IPO**: syarat Papan Akselerasi / Pengembangan / Utama, penjamin emisi, due diligence, RUPS Tbk, review OJK, bookbuilding (bisa gagal bila valuasi terlalu tinggi atau IHSG lesu), penawaran umum, pencatatan. Setelah listing: harga saham harian (IHSG bersama, laporan kuartalan, ARA/ARB), dividen, buyback, rights issue, tata kelola.

## Persaingan antar pemain (🌐 → ⚔️ Persaingan)
- **Lelang lahan premium**: lahan terbaik dilelang ke semua owner; pemenang membayar premi sekali dan usahanya mendapat +12% tamu.
- **Akuisisi**: klik usaha owner lain di peta → tawar beli. Bila diterima, usaha beserta staf & kamarnya pindah.
- **Bajak staf**: kirim headhunter; peluang tergantung gaji & moral staf sasaran.
- **Perang harga**: notifikasi saat pesaing membanting harga & opsi ikut harga pesaing.
