# Product

<!-- impeccable:product-schema 1 -->

> Disimpulkan dari kode, README, Assignment.md, dan Modul Tutorial (belum dikonfirmasi langsung oleh pemilik proyek).

## Platform

web

## Users

- **Pelapor**: mahasiswa, dosen, dan tenaga kependidikan Fakultas Sains dan Teknologi (FST) UIN Syarif Hidayatullah Jakarta yang menemukan kerusakan fasilitas (proyektor, AC, WiFi, lab, toilet, lift) dan ingin melaporkannya tanpa harus mencari petugas.
- **Petugas**: staf sarana dan prasarana yang menerima laporan, memperbarui status penanganan, dan berdiskusi dengan pelapor.
- **Admin**: pengelola data master (fasilitas, gedung, kategori) dan pengguna beserta hak aksesnya.
- **Penilai**: dosen mata kuliah Pemrograman Berbasis Platform yang menilai proyek akhir ini.

## Product Purpose

Campus Service & Facility Management adalah aplikasi web untuk melaporkan dan memantau kerusakan fasilitas kampus FST. Laporan dilengkapi foto bukti dan lokasi (gedung, lantai, ruangan), lalu statusnya dipantau dari Menunggu, Diproses, sampai Selesai atau Ditolak. Proyek ini adalah Proyek Akhir mata kuliah Pemrograman Berbasis Platform; keberhasilannya diukur dari terpenuhinya 10 fitur wajib dan 7 fitur bonus pada spesifikasi tugas.

## Positioning

Dibuat khusus untuk FST UIN Jakarta: gedung FST (7 lantai) dan PLT (6 lantai) dengan koordinat dari OpenStreetMap, kategori pengaduan dua bahasa, dan alur status yang tercatat lengkap beserta riwayat, diskusi, dan rating dari pelapor.

## Operating Context

Dipakai di lingkungan kampus melalui browser di laptop maupun HP. Dijalankan lokal dengan Docker (PostgreSQL, Mailpit, Adminer). Email reset password dikirim lewat Mailpit secara bawaan atau Gmail SMTP bila dikonfigurasi.

## Capabilities and Constraints

- Frontend React 19 + Vite, Bootstrap 5.3, i18next (Indonesia/Inggris), Recharts, Axios.
- Backend Express 5, JWT, bcrypt, Multer, Nodemailer; PostgreSQL 16 di Docker.
- Fitur: login/register, lupa password via email, form laporan + foto JPG/PNG maks 2 MB, CRUD fasilitas & laporan, kategori, lokasi gedung/lantai/ruangan, status penanganan, pencarian & filter, hak akses Admin/Petugas/Pelapor, language switcher, dashboard statistik, notifikasi, diskusi, riwayat per pengguna, pagination, Google Maps, rating, foto profil.
- Data fasilitas sengaja kosong; admin mengisinya sendiri. Laporan contoh pada data awal bersifat fiktif.

## Brand Commitments

Identitas visual FST UIN Syarif Hidayatullah Jakarta: emblem UIN (`frontend/public/logo-uin.png`), palet dari emblem (biru bola dunia, emas orbit, hijau buku) dengan navy sebagai warna dasar gelap, dan font Plus Jakarta Sans seperti pada aplikasi. Bahasa utama Indonesia.

## Evidence on Hand

- Screenshot aplikasi di `docs/` (Modul Tutorial & Panduan Penggunaan).
- Hasil pengujian black box (23 skenario, nomor 1–19 ditambah 3a–3d, semua berhasil) di Modul Tutorial bab 6.
- Tidak ada data pengguna nyata, testimoni, atau angka pemakaian; jangan dikarang.

## Product Principles

- Melapor harus cepat: satu form dengan foto dan lokasi yang jelas.
- Setiap laporan bisa dilacak: status, riwayat, dan siapa yang menangani selalu terlihat.
- Hak akses mengikuti peran, bukan kepercayaan.
- Data sesuai kampus sungguhan, bukan contoh asal.
