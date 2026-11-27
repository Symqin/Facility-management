// Script inisialisasi database: membuat tabel (schema.sql) lalu mengisi data awal (seed).
//
//   npm run db:init              -> buat ulang tabel + data contoh. Akun yang didaftarkan
//                                   pengguna sendiri (selain akun demo) DIPERTAHANKAN.
//   npm run db:init -- --fresh   -> kosongkan semuanya, hanya akun demo yang dibuat.
//
// Data gedung & fasilitas mengacu pada Fakultas Sains dan Teknologi (FST)
// UIN Syarif Hidayatullah Jakarta. Sumber:
//   - Koordinat & jumlah lantai gedung : OpenStreetMap (way 1080085739 dan 534469481)
//   - Laboratorium per lantai & alat    : https://plt.uinjakarta.id (Lab Komputer, Fisika, Kimia,
//                                         Biologi, Uji Material)
//   - Nama ruang Lab Komputer           : daftar lokasi ujian SSE UM-PTKIN 2025 (uinjkt.ac.id)
//   - Ruang D.3015 Lt. 3 Gedung FST     : https://uinjakarta.id/contact-us/
//   - Mushola Al-Hikmah (Lt. 1), Teater (Lt. 6) Gedung FST : akun resmi FST & himpunan mahasiswa
//   - Gedung Praktikum Agribisnis       : https://plt.puslab.net/archives/1469 (diresmikan 11 Feb 2025)
// Laporan, komentar, dan rating adalah CONTOH (fiktif) untuk demo aplikasi.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool } from '../src/config/db.js';
import { UPLOAD_DIR } from '../src/middleware/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRESH = process.argv.includes('--fresh');

// Domain .test dicadangkan khusus untuk pengujian (RFC 2606), sehingga email ke akun demo
// tidak akan pernah terkirim ke orang sungguhan.
const DEMO_USERS = [
  ['Administrator FST', 'admin@fst.uinjkt.test', 'admin123', 'admin', '081200000001'],
  ['Budi Santoso', 'petugas@fst.uinjkt.test', 'petugas123', 'petugas', '081200000002'],
  ['Siti Rahmawati', 'teknisi@fst.uinjkt.test', 'petugas123', 'petugas', '081200000003'],
  ['Andi Pratama', 'pelapor@fst.uinjkt.test', 'pelapor123', 'pelapor', '081200000004'],
  ['Dr. Rina Kusuma', 'dosen@fst.uinjkt.test', 'pelapor123', 'pelapor', '081200000005'],
];

const CATEGORIES = [
  ['Ruang Kelas', 'Classroom'],
  ['Laboratorium', 'Laboratory'],
  ['Komputer', 'Computer'],
  ['Jaringan Internet', 'Internet Network'],
  ['AC', 'Air Conditioner'],
  ['Proyektor', 'Projector'],
  ['Lift', 'Elevator'],
  ['Toilet', 'Restroom'],
  ['Lainnya', 'Others'],
];

// [kode, nama, jumlah lantai, latitude, longitude, deskripsi]
const BUILDINGS = [
  [
    'FST',
    'Gedung Fakultas Sains dan Teknologi',
    7,
    -6.3063785,
    106.7528635,
    'Kampus 1 UIN Syarif Hidayatullah Jakarta, Jl. Ir. H. Juanda No. 95, Ciputat. Gedung perkuliahan dan administrasi FST. Terdapat Mushola Al-Hikmah (Lt. 1), Ruang D.3015 (Lt. 3), dan Teater (Lt. 6).',
  ],
  [
    'PLT',
    'Gedung Pusat Laboratorium Terpadu (PLT)',
    6,
    -6.3061381,
    106.7531585,
    'Kampus 1, bersebelahan dengan Gedung FST. Lantai dasar: Lab Uji Material; Lt. 2: Lab Fisika; Lt. 3: Lab Kimia; Lt. 4: Lab Biologi; Lt. 5-6: Lab Komputer (TISIMAT).',
  ],
  [
    'AGB',
    'Gedung Praktikum Agribisnis',
    1,
    null,
    null,
    'Berada di lahan PPG UIN Jakarta, diresmikan 11 Februari 2025. Jumlah lantai dan koordinat belum diverifikasi; silakan dilengkapi admin.',
  ],
];

// [kunci, nama, kategori, kode gedung, lantai, ruangan, kondisi, deskripsi]
// Lantai dasar ditulis sebagai lantai 1.
const FACILITIES = [
  // ---- Gedung FST ----
  ['mushola', 'Mushola Al-Hikmah', 'Lainnya', 'FST', '1', 'Mushola Al-Hikmah', 'baik', 'Mushola di lantai 1 Gedung FST.'],
  ['d3015', 'Ruang D.3015', 'Lainnya', 'FST', '3', 'D.3015', 'baik', 'Ruang di lantai 3 Gedung FST yang tercantum pada kontak resmi FST.'],
  ['teater', 'Teater Gedung FST', 'Ruang Kelas', 'FST', '6', 'Teater', 'baik', 'Ruang teater di lantai 6 Gedung FST untuk kuliah umum, seminar, dan acara fakultas.'],
  // ---- PLT lantai dasar: Lab Uji Material ----
  ['uji', 'Laboratorium Uji Material', 'Laboratorium', 'PLT', '1', 'Lab Uji Material', 'baik', 'Satu ruangan di lantai dasar PLT sisi kanan. Karakterisasi termogravimetri dan difraksi sinar-X.'],
  ['xrd', 'X-Ray Diffractometer (XRD) Shimadzu 7000', 'Laboratorium', 'PLT', '1', 'Lab Uji Material', 'baik', 'Alat difraksi sinar-X untuk karakterisasi material.'],
  ['tga', 'Thermogravimetry Analysis (TGA) TA Instrument Q-50', 'Laboratorium', 'PLT', '1', 'Lab Uji Material', 'baik', 'Alat analisis termogravimetri.'],
  // ---- PLT lantai 2: Lab Fisika ----
  ['fisika', 'Laboratorium Fisika', 'Laboratorium', 'PLT', '2', 'Lab Fisika', 'baik', '5 ruang laboratorium, digunakan terutama oleh Prodi Fisika.'],
  ['fisins', 'Lab Fisika Instrumentasi', 'Laboratorium', 'PLT', '2', 'Lab Fisika Instrumentasi', 'baik', 'Kapasitas 15 orang.'],
  ['geofis', 'Lab Geofisika', 'Laboratorium', 'PLT', '2', 'Lab Geofisika', 'baik', 'Kapasitas 15 orang. Alat: GPS Handy Talky, Magnetic Susceptibility, Iris Syscal Junior Resistivity.'],
  ['osilo', 'Osiloskop', 'Laboratorium', 'PLT', '2', 'Lab Fisika', 'baik', 'Alat ukur praktikum elektronika.'],
  // ---- PLT lantai 3: Lab Kimia ----
  ['kimia', 'Laboratorium Kimia', 'Laboratorium', 'PLT', '3', 'Lab Kimia', 'baik', '4 ruang laboratorium (maks. 20 peserta per kegiatan). Digunakan Prodi Kimia, Fisika, Biologi, dan Teknik Pertambangan.'],
  ['spektro', 'Spectrophotometer Ultra Spec 100', 'Laboratorium', 'PLT', '3', 'Lab Kimia', 'baik', null],
  ['fume', 'Fume Hood', 'Laboratorium', 'PLT', '3', 'Lab Kimia', 'baik', null],
  // ---- PLT lantai 4: Lab Biologi ----
  ['biologi', 'Laboratorium Biologi', 'Laboratorium', 'PLT', '4', 'Lab Biologi', 'baik', '4 ruang laboratorium (maks. 20 peserta per kegiatan). Digunakan Prodi Biologi dan Agribisnis.'],
  ['zeiss', 'Mikroskop Zeiss Primostar 3', 'Laboratorium', 'PLT', '4', 'Lab Biologi', 'baik', null],
  ['bsc', 'Biosafety Cabinet Tipe IIA', 'Laboratorium', 'PLT', '4', 'Lab Biologi', 'baik', null],
  ['pcr', 'Realtime PCR', 'Laboratorium', 'PLT', '4', 'Lab Biologi', 'baik', null],
  // ---- PLT lantai 5-6: Lab Komputer (TISIMAT) ----
  ['kom5', 'Lab Komputer (TISIMAT) Lantai 5', 'Komputer', 'PLT', '5', 'Lab Komputer Lt. 5', 'baik', 'Lab Komputer TI, SI, dan Matematika menempati lantai 5-6 (8 ruang kelas, 20-30 peserta). Ruang: Lab Aplikasi 1, Lab Aplikasi 2, Lab Jaringan, Lab Matematika, Lab Multimedia 1, Lab Multimedia 2, Lab Programming, Lab Sistem Operasi.'],
  ['kom6', 'Lab Komputer (TISIMAT) Lantai 6', 'Komputer', 'PLT', '6', 'Lab Komputer Lt. 6', 'baik', 'Ruang khusus: Lab Digital dan Robotik, Lab Data Sains, Lab Riset & Pengembangan, ELC Matematika.'],
];

// Laporan CONTOH (fiktif) di lokasi nyata.
// [email pelapor, kategori, kode gedung, kunci fasilitas, lantai, ruangan, judul, deskripsi, status, email petugas, hari lalu, foto, catatan status]
const REPORTS = [
  ['pelapor@fst.uinjkt.test', 'Proyektor', 'FST', 'teater', '6', 'Teater', 'Proyektor Teater FST tidak menyala',
    'Proyektor di Teater lantai 6 Gedung FST tidak mau menyala saat kuliah umum, lampu indikator berkedip merah.',
    'selesai', 'petugas@fst.uinjkt.test', 20, 'projector.jpg', 'Lampu proyektor sudah diganti'],
  ['pelapor@fst.uinjkt.test', 'Jaringan Internet', 'PLT', 'kom5', '5', 'Lab Komputer Lt. 5', 'WiFi Lab Komputer lantai 5 sering putus',
    'Koneksi WiFi di Lab Komputer lantai 5 PLT terputus setiap beberapa menit saat praktikum.',
    'diproses', 'petugas@fst.uinjkt.test', 6, 'wifi.jpg', 'Sedang dicek teknisi jaringan'],
  ['dosen@fst.uinjkt.test', 'AC', 'FST', 'mushola', '1', 'Mushola Al-Hikmah', 'AC Mushola Al-Hikmah bocor',
    'AC di Mushola Al-Hikmah lantai 1 Gedung FST meneteskan air ke karpet.',
    'menunggu', null, 2, 'ac.jpg', null],
  ['dosen@fst.uinjkt.test', 'Komputer', 'PLT', 'kom6', '6', 'Lab Komputer Lt. 6', 'Satu PC di Lab Komputer lantai 6 mati total',
    'Salah satu PC di Lab Komputer lantai 6 PLT tidak bisa booting.',
    'ditolak', 'teknisi@fst.uinjkt.test', 12, 'pc.jpg', 'Laporan duplikat, sudah ditangani pada laporan lain'],
  ['pelapor@fst.uinjkt.test', 'Laboratorium', 'PLT', 'kimia', '3', 'Lab Kimia', 'Kursi praktikum Lab Kimia patah',
    'Terdapat 3 kursi praktikum yang patah di Laboratorium Kimia lantai 3 PLT.',
    'menunggu', null, 1, 'chair.jpg', null],
];

async function main() {
  const client = await pool.connect();
  try {
    // 1. Simpan akun yang didaftarkan pengguna (bukan akun demo) sebelum tabel dibuat ulang
    let keptUsers = [];
    if (!FRESH) {
      const exists = await client.query("SELECT to_regclass('public.users') AS t");
      if (exists.rows[0].t) {
        const demoEmails = DEMO_USERS.map((u) => u[1]);
        const { rows } = await client.query(
          `SELECT name, email, password, role, phone, created_at FROM users
           WHERE email <> ALL($1) AND email NOT LIKE '%@kampus.ac.id'`,
          [demoEmails]
        );
        keptUsers = rows;
      }
    }

    // Semua langkah (termasuk DROP/CREATE TABLE) berada dalam SATU transaksi.
    // Jika ada yang gagal, database kembali seperti semula dan tidak ada data yang hilang.
    await client.query('BEGIN');

    console.log('> Membuat tabel dari schema.sql ...');
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await client.query(schema);

    console.log('> Mengisi data pengguna ...');
    const userId = {};
    for (const [name, email, pass, role, phone] of DEMO_USERS) {
      const { rows } = await client.query(
        'INSERT INTO users (name, email, password, role, phone) VALUES ($1,$2,$3,$4,$5) RETURNING id',
        [name, email, await bcrypt.hash(pass, 10), role, phone]
      );
      userId[email] = rows[0].id;
    }
    for (const u of keptUsers) {
      await client.query(
        'INSERT INTO users (name, email, password, role, phone, created_at) VALUES ($1,$2,$3,$4,$5,$6)',
        [u.name, u.email, u.password, u.role, u.phone, u.created_at]
      );
    }

    console.log('> Mengisi kategori ...');
    const categoryId = {};
    for (const [id, en] of CATEGORIES) {
      const { rows } = await client.query('INSERT INTO categories (name_id, name_en) VALUES ($1,$2) RETURNING id', [id, en]);
      categoryId[id] = rows[0].id;
    }

    console.log('> Mengisi gedung ...');
    const buildingId = {};
    for (const b of BUILDINGS) {
      const { rows } = await client.query(
        'INSERT INTO buildings (code, name, floors, latitude, longitude, description) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
        b
      );
      buildingId[b[0]] = rows[0].id;
    }

    console.log('> Mengisi fasilitas ...');
    const facilityId = {};
    for (const [key, name, cat, bld, floor, room, condition, desc] of FACILITIES) {
      const { rows } = await client.query(
        `INSERT INTO facilities (name, category_id, building_id, floor, room, condition, description)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [name, categoryId[cat], buildingId[bld], floor, room, condition, desc]
      );
      facilityId[key] = rows[0].id;
    }

    console.log('> Mengisi contoh laporan ...');
    const reportIds = [];
    for (const r of REPORTS) {
      const [reporter, cat, bld, fac, floor, room, title, desc, status, handler, daysAgo, sample, note] = r;
      // Salin foto contoh dari database/sample-photos ke folder uploads
      const photo = `sample-${sample}`;
      fs.copyFileSync(path.join(__dirname, 'sample-photos', sample), path.join(UPLOAD_DIR, photo));
      const { rows } = await client.query(
        `INSERT INTO reports (user_id, category_id, building_id, facility_id, floor, room, title, description,
                              status, handled_by, photo, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, NOW() - ($12 || ' days')::interval, NOW())
         RETURNING id, created_at`,
        [userId[reporter], categoryId[cat], buildingId[bld], facilityId[fac], floor, room, title, desc,
          status, handler ? userId[handler] : null, photo, daysAgo]
      );
      const reportId = rows[0].id;
      reportIds.push(reportId);
      await client.query(
        `INSERT INTO report_status_logs (report_id, old_status, new_status, changed_by, created_at)
         VALUES ($1, NULL, 'menunggu', $2, $3)`,
        [reportId, userId[reporter], rows[0].created_at]
      );
      if (status === 'selesai') {
        await client.query(
          `INSERT INTO report_status_logs (report_id, old_status, new_status, note, changed_by)
           VALUES ($1, 'menunggu', 'diproses', 'Sedang dicek teknisi', $2)`,
          [reportId, userId[handler]]
        );
      }
      if (status !== 'menunggu') {
        await client.query(
          `INSERT INTO report_status_logs (report_id, old_status, new_status, note, changed_by)
           VALUES ($1, $2, $3, $4, $5)`,
          [reportId, status === 'selesai' ? 'diproses' : 'menunggu', status, note, userId[handler]]
        );
      }
    }
    await client.query(
      `INSERT INTO comments (report_id, user_id, message) VALUES
       ($1, $2, 'Mohon segera ditangani, mengganggu praktikum Pemrograman Web.'),
       ($1, $3, 'Baik, teknisi jaringan sedang menuju Lab Komputer lantai 5.')`,
      [reportIds[1], userId['pelapor@fst.uinjkt.test'], userId['petugas@fst.uinjkt.test']]
    );
    await client.query(
      `INSERT INTO ratings (report_id, user_id, score, feedback) VALUES ($1, $2, 5, 'Penanganan cepat, terima kasih!')`,
      [reportIds[0], userId['pelapor@fst.uinjkt.test']]
    );

    await client.query('COMMIT');
    console.log('\nDatabase siap! Akun demo:');
    console.table(DEMO_USERS.map(([name, email, pass, role]) => ({ name, email, password: pass, role })));
    if (keptUsers.length) {
      console.log(`Akun pengguna yang dipertahankan (${keptUsers.length}): ${keptUsers.map((u) => u.email).join(', ')}`);
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Gagal inisialisasi database:', err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
