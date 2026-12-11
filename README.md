# Campus Service & Facility Management

<img src="frontend/public/logo-uin.png" alt="Logo UIN Syarif Hidayatullah Jakarta" width="72">

Aplikasi web pelaporan dan pemantauan kerusakan fasilitas kampus — Fakultas Sains dan Teknologi.
Proyek Akhir Mata Kuliah Pemrograman Berbasis Platform.

| Bagian    | Teknologi                                                        |
| --------- | ---------------------------------------------------------------- |
| Frontend  | React 19 + Vite, React Router, Bootstrap 5.3, i18next, Recharts, Axios |
| Backend   | Node.js + Express.js 5, JWT, bcrypt, Multer                      |
| Database  | PostgreSQL 16 (dijalankan dengan Docker)                         |
| Email     | Nodemailer + Mailpit (server email lokal untuk pengujian, Docker) |

## Dokumentasi

| File | Isi |
| ---- | --- |
| `docs/Modul_Tutorial_Campus_Facility_Management.docx` / `.pdf` | Modul tutorial pembuatan aplikasi dari awal sampai akhir (perancangan database, backend, frontend, pengujian, panduan penggunaan) |
| `docs/Panduan_Penggunaan_Campus_Facility_Management.docx` / `.pdf` | Panduan penggunaan (user manual) untuk Pelapor, Petugas, dan Admin |

## Struktur Folder

```
mangemenget-fst/
├── docker-compose.yml        # container PostgreSQL
├── package.json              # script untuk menjalankan frontend + backend sekaligus
├── backend/
│   ├── database/
│   │   ├── schema.sql        # struktur tabel (DDL)
│   │   └── init.js           # membuat tabel + data awal (seed)
│   ├── uploads/              # foto laporan yang diunggah
│   └── src/
│       ├── index.js          # entry point server Express
│       ├── config/db.js      # koneksi PostgreSQL (pg Pool)
│       ├── middleware/       # auth (JWT & role), upload (Multer), error handler
│       ├── controllers/      # logika tiap fitur
│       ├── routes/index.js   # daftar endpoint REST API
│       └── utils/            # helper (error, WHERE builder, notifikasi)
└── frontend/
    ├── vite.config.js        # proxy /api & /uploads ke backend
    └── src/
        ├── main.jsx, App.jsx # entry point & routing
        ├── api/client.js     # axios + token JWT
        ├── context/          # AuthContext, ToastContext
        ├── components/       # Layout, NotificationBell, LanguageSwitcher, UI
        ├── pages/            # halaman aplikasi
        ├── locales/          # terjemahan id.json & en.json
        └── utils/            # format tanggal, lookup data
```

## Cara Menjalankan

Prasyarat: **Node.js 20+** dan **Docker Desktop**.

```bash
# 1. Install semua dependensi (root, backend, frontend)
npm run install:all

# 2. Salin konfigurasi backend
cp backend/.env.example backend/.env      # Windows: copy backend\.env.example backend\.env

# 3. Jalankan PostgreSQL + Mailpit + Adminer (Docker Desktop harus sudah terbuka)
npm run db:up

# 4. Buat tabel + data awal
npm run db:init

# 5. Jalankan backend (port 5000) & frontend (port 5173) sekaligus
npm run dev
```

Buka **http://localhost:5173**. Email yang dikirim aplikasi (lupa password) dapat dibaca di **http://localhost:8025** (Mailpit).

### Akun Demo

| Role    | Email                     | Password    |
| ------- | ------------------------- | ----------- |
| Admin   | admin@fst.uinjkt.test     | admin123    |
| Petugas | petugas@fst.uinjkt.test   | petugas123  |
| Petugas | teknisi@fst.uinjkt.test   | petugas123  |
| Pelapor | pelapor@fst.uinjkt.test   | pelapor123  |
| Pelapor | dosen@fst.uinjkt.test     | pelapor123  |

Akun demo memakai domain `.test` (khusus pengujian) agar email reset password tidak pernah terkirim ke orang sungguhan.

> `npm run db:init` membuat ulang tabel dan data contoh. Akun yang didaftarkan sendiri **tetap dipertahankan**.
> Untuk mengosongkan semuanya (hanya akun demo): `npm run db:init -- --fresh`.

### Data Contoh (FST UIN Syarif Hidayatullah Jakarta)

Gedung pada data awal mengacu pada FST UIN Jakarta, Kampus 1, Jl. Ir. H. Juanda No. 95, Ciputat:

| Gedung | Ruangan yang diketahui | Sumber |
| ------ | --- | ------ |
| Gedung Fakultas Sains dan Teknologi (7 lantai) | Mushola Al-Hikmah (Lt. 1), Ruang D.3015 (Lt. 3), Teater (Lt. 6) | uinjakarta.id, akun resmi FST, OpenStreetMap |
| Gedung Pusat Laboratorium Terpadu / PLT (6 lantai) | Lt. dasar Lab Uji Material, Lt. 2 Lab Fisika, Lt. 3 Lab Kimia, Lt. 4 Lab Biologi, Lt. 5–6 Lab Komputer (TISIMAT) | plt.uinjakarta.id, OpenStreetMap |

Koordinat Gedung FST dan PLT diambil dari OpenStreetMap. **Data fasilitas sengaja dikosongkan**: admin menambahkannya sendiri melalui menu **Fasilitas** (nama, kategori, gedung, lantai, ruangan, kondisi). Laporan, komentar, dan rating pada data awal adalah contoh fiktif untuk demo.

## Hak Akses

| Fitur                                   | Pelapor | Petugas | Admin |
| --------------------------------------- | :-----: | :-----: | :---: |
| Membuat laporan + upload foto           | ✓       | ✓       | ✓     |
| Melihat daftar & detail laporan         | ✓       | ✓       | ✓     |
| Ubah/hapus laporan sendiri (status Menunggu) | ✓  | ✓       | ✓ (semua) |
| Mengubah status laporan                 |         | ✓       | ✓     |
| Komentar pada laporan                   | milik sendiri | ✓ | ✓     |
| Memberi rating (laporan Selesai)        | milik sendiri |   |       |
| Ubah data fasilitas                     |         | ✓       | ✓     |
| Tambah/hapus fasilitas, gedung, kategori |        |         | ✓     |
| Kelola pengguna & role                  |         |         | ✓     |

## Fitur

**Wajib:** login & register (termasuk lupa password via email) · form pelaporan · upload foto JPG/JPEG/PNG (maks 2 MB) · CRUD fasilitas & laporan ·
kategori pengaduan · lokasi gedung/lantai/ruangan · status Menunggu/Diproses/Selesai/Ditolak ·
pencarian berdasarkan kata kunci, kategori, lokasi, status, dan rentang tanggal · hak akses Admin/Petugas/Pelapor ·
language switcher Indonesia/Inggris.

**Bonus:** dashboard statistik (kategori, status, gedung, tren bulanan) · notifikasi perubahan status, komentar, dan laporan baru ·
diskusi pelapor–petugas · riwayat laporan per pengguna · pagination · Google Maps lokasi gedung ·
rating 1–5 bintang terhadap hasil penanganan · riwayat perubahan status (timeline).

## Ringkasan REST API

Semua endpoint diawali `/api`. Selain `auth/register` dan `auth/login`, wajib header `Authorization: Bearer <token>`.

| Method | Endpoint                               | Keterangan                          | Role          |
| ------ | -------------------------------------- | ----------------------------------- | ------------- |
| POST   | /auth/register                         | Daftar akun pelapor                 | publik        |
| POST   | /auth/login                            | Login, mengembalikan token JWT      | publik        |
| GET    | /auth/me                               | Data user login                     | semua         |
| PUT    | /auth/profile                          | Ubah profil / password              | semua         |
| POST   | /auth/avatar                           | Unggah/ganti foto profil (multipart, `avatar`) | semua |
| DELETE | /auth/avatar                           | Hapus foto profil                   | semua         |
| POST   | /auth/forgot-password                  | Kirim link reset password ke email  | publik        |
| POST   | /auth/reset-password/verify            | Cek link reset masih berlaku        | publik        |
| POST   | /auth/reset-password                   | Simpan password baru                | publik        |
| GET    | /reports                               | Daftar laporan (filter + pagination)| semua         |
| GET    | /reports/:id                           | Detail + riwayat + komentar + rating| semua         |
| POST   | /reports                               | Buat laporan (multipart, `photo`)   | semua         |
| PUT    | /reports/:id                           | Ubah laporan                        | pemilik/admin |
| DELETE | /reports/:id                           | Hapus laporan                       | pemilik/admin |
| PATCH  | /reports/:id/status                    | Ubah status                         | petugas/admin |
| POST   | /reports/:id/comments                  | Tambah komentar                     | pemilik/staf  |
| DELETE | /reports/:id/comments/:commentId       | Hapus komentar                      | penulis/admin |
| POST   | /reports/:id/rating                    | Beri rating 1–5                     | pemilik       |
| GET    | /stats                                 | Statistik dashboard                 | semua         |
| GET    | /notifications                         | Notifikasi + jumlah belum dibaca    | semua         |
| PATCH  | /notifications/:id/read, /read-all     | Tandai dibaca                       | semua         |
| CRUD   | /categories, /buildings, /facilities   | Data master                         | lihat: semua, ubah: admin* |
| CRUD   | /users                                 | Kelola pengguna                     | admin         |

\* `PUT /facilities/:id` juga boleh dilakukan petugas.

Parameter `GET /reports`: `q`, `category_id`, `building_id`, `floor`, `room`, `status`, `date_from`, `date_to`
(format `YYYY-MM-DD`), `mine=1`, `sort=oldest`, `page`, `limit`.

## Melihat Isi Database

- **Browser (Adminer):** buka http://localhost:8080, lalu isi System = **PostgreSQL**, Server = `db`, Username = `postgres`, Password = `postgres`, Database = `campus_facility`.
- **Terminal:** `docker exec -it campus_facility_db psql -U postgres -d campus_facility` (`dt` daftar tabel, `q` keluar).
- **Aplikasi GUI** (DBeaver, pgAdmin, TablePlus): host `localhost`, port `5432`, database `campus_facility`, user/password `postgres`/`postgres`.

## Lupa Password & Email

Link reset dikirim ke email, berlaku 30 menit, dan hanya bisa dipakai sekali (database hanya menyimpan hash token).
Secara default email dikirim ke **Mailpit** (`http://localhost:8025`). Untuk mengirim email sungguhan, ubah `backend/.env`:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=alamat@gmail.com
SMTP_PASS=app-password-gmail
MAIL_FROM="Campus Facility FST <alamat@gmail.com>"
```

`SMTP_PASS` untuk Gmail harus **App Password** (buat di https://myaccount.google.com/apppasswords, perlu verifikasi 2 langkah), bukan password akun Google.
Uji konfigurasi dengan `npm run mail:test -- emailtujuan@gmail.com`, lalu restart backend.
Selama masih memakai Mailpit, email reset dibaca di **http://localhost:8025**.
