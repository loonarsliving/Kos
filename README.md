# Loonars Security System

Penjaga otomatis untuk database Supabase Loonars. Isinya dua tugas:

1. **Backup harian** setiap project Supabase. Backup dienkripsi AES-256, diverifikasi, lalu disimpan 30 hari.
2. **Health & security check setiap 3 jam**: mencari kondisi yang bisa membuat sistem crash, lambat, atau bocor, lalu **membuka GitHub Issue** sebagai alarm. GitHub mengirim email ke pemilik repo. Issue otomatis ditutup lagi setelah kondisinya pulih.

Semuanya berjalan di GitHub Actions, jadi tidak perlu server.

## Project yang dijaga

Daftarnya ada di [`config/projects.json`](config/projects.json):

| key | Project | Ref |
|---|---|---|
| `private_living` | Loonars Private Living | `svcmybsziaelwwdrnzcv` |
| `kos` | Loonars Kos / Keuangan | `gluoioiimapyhchdasfl` |

Untuk menambah project, tambahkan satu entri di file itu, lalu buat secret `SUPABASE_DB_URL_<KEY>` (key ditulis huruf besar).

## Setup (sekali saja)

Buka **Settings → Secrets and variables → Actions → New repository secret** di repo GitHub, lalu isi:

| Secret | Isi |
|---|---|
| `SUPABASE_DB_URL_PRIVATE_LIVING` | Connection string database Private Living |
| `SUPABASE_DB_URL_KOS` | Connection string database Kos |
| `BACKUP_PASSPHRASE` | Passphrase panjang dan acak untuk mengenkripsi backup. **Simpan juga di password manager.** Tanpa passphrase ini backup tidak bisa dibuka. |
| `SUPABASE_ACCESS_TOKEN` | (disarankan) Personal access token dari https://supabase.com/dashboard/account/tokens. Dipakai untuk membaca status project, kesehatan layanan, dan Security/Performance Advisor. |

**Connection string:** di dashboard Supabase klik **Connect** → pilih **Session pooler**. Formatnya:
`postgresql://postgres.<ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres`.
Jangan pakai *Direct connection*, karena alamatnya hanya IPv6 dan runner GitHub tidak bisa menjangkaunya.

Setelah itu buka tab **Actions** dan jalankan **Backup Supabase** dan **Health & Security Check** secara manual (*Run workflow*) untuk mencoba.

## Apa saja yang dicek

| Pengecekan | Kenapa penting | Level |
|---|---|---|
| Status project dan health layanan (db, auth, rest, realtime, storage) | Project paused/tidak sehat berarti aplikasi mati | 🔴 kritis |
| Database bisa dihubungi | | 🔴 |
| Ukuran database vs batas disk (8 GB, paket Pro) | Disk penuh membuat database read-only | 🟡 70% / 🔴 90% |
| Pemakaian koneksi vs `max_connections` | Koneksi habis membuat semua request gagal | 🟡 70% / 🔴 90% |
| Query aktif lebih dari 5 menit | Membebani CPU, sering jadi awal timeout | 🟡 |
| Transaksi menggantung (*idle in transaction*) | Menahan lock dan menghambat vacuum | 🟡 |
| Query yang terkunci oleh query lain | Request macet berantai | 🟡 / 🔴 |
| Umur transaction ID (wraparound) | Postgres berhenti menerima tulisan kalau dibiarkan | 🟡 / 🔴 |
| Sequence hampir mencapai nilai maksimum | Insert gagal total saat sequence habis | 🟡 75% / 🔴 90% |
| Cache hit ratio | RAM kurang atau ada query yang membaca tabel penuh | 🟡 < 95% |
| Penumpukan baris mati (bloat) | Tabel dan query makin lambat | 🟡 |
| Tabel terbesar | Melihat tabel log yang terus membesar | 🔵 / 🟡 > 100 MB |
| Tabel `public` tanpa RLS | Data bisa dibaca atau diubah siapa pun yang punya anon key | 🔴 |
| Tabel tanpa primary key | | 🔵 |
| Index rusak (invalid) | | 🟡 |
| Cron job (pg_cron) gagal dalam 24 jam | Otomasi diam-diam berhenti | 🟡 / 🔴 ≥ 20x |
| Riwayat `cron.job_run_details` menumpuk | Tabel tumbuh tanpa batas | 🟡 |
| Panggilan HTTP pg_net yang timeout/5xx | Integrasi (WA, sync) gagal | 🟡 / 🔴 |
| Replication slot nganggur | Menahan WAL sampai disk penuh | 🟡 |
| Supabase Security & Performance Advisor | Linter resmi Supabase | 🟡 |
| Endpoint aplikasi (edge function) | HTTP 5xx atau lambat | 🔴 / 🟡 |

Batas-batasnya bisa diubah di `config/projects.json`: bagian `thresholds` untuk semua project, atau di dalam entri project untuk satu project saja. Nama kunci dan nilai bawaannya ada di [`scripts/checks.py`](scripts/checks.py).

Workflow gagal (dan alarm dibuka) hanya kalau ada temuan 🔴. Laporan lengkap, termasuk 🟡, selalu tersedia di ringkasan run dan sebagai artifact `health-<key>-<run>`.

## Backup

Workflow **Backup Supabase** berjalan setiap hari pukul 01:47 WIB:

1. `supabase db dump` → `roles.sql`, `schema.sql`, `data.sql` (cara resmi Supabase).
2. Verifikasi: file tidak kosong, ada `CREATE TABLE`, ada data, dan dump tidak terpotong.
3. Dikemas dan dienkripsi (`gpg` AES-256), lalu didekripsi sekali untuk memastikan arsipnya bisa dibuka.
4. Disimpan sebagai artifact GitHub Actions selama **30 hari**, bersama `manifest.json` (checksum SHA-256).

Kalau gagal, alarm dibuka di Issues.

> **Belum termasuk:** file di Supabase **Storage** (foto, lampiran) dan kode Edge Function. Backup ini hanya database (termasuk tabel `auth` dan metadata storage).

### Restore

1. Unduh artifact `<key>-<tanggal>` dari halaman run di tab Actions, lalu ekstrak zip-nya.
2. Dekripsi dan cek checksum saja:
   ```bash
   scripts/restore.sh kos-20261126-184700.tar.gz.gpg
   ```
3. Restore ke project **baru atau kosong** (jangan langsung menimpa database produksi):
   ```bash
   scripts/restore.sh kos-20261126-184700.tar.gz.gpg "postgresql://postgres.<ref-baru>:<pw>@...:5432/postgres"
   ```

## Menjalankan di komputer sendiri

```bash
pip install -r requirements.txt
export SUPABASE_DB_URL="postgresql://..."      # session pooler
export SUPABASE_ACCESS_TOKEN="sbp_..."          # opsional
python scripts/health_check.py --project kos
```

## Struktur

```
config/projects.json            daftar project + batas peringatan
scripts/checks.py               semua query pengecekan database
scripts/health_check.py         runner pengecekan + laporan markdown
scripts/backup.sh               dump, verifikasi, enkripsi
scripts/restore.sh              dekripsi, cek checksum, restore
scripts/alert.sh                buka/tutup GitHub Issue sebagai alarm
.github/workflows/backup.yml        jadwal backup harian
.github/workflows/health-check.yml  jadwal pengecekan tiap 3 jam
```
