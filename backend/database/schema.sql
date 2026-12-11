-- =====================================================================
-- Database : campus_facility (PostgreSQL 14+)
-- Aplikasi : Campus Service & Facility Management
-- =====================================================================

DROP TABLE IF EXISTS password_resets, ratings, notifications, comments, report_status_logs,
  reports, facilities, buildings, categories, users CASCADE;

-- ---------------------------------------------------------------------
-- 1. users : data pengguna + hak akses (admin, petugas, pelapor)
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        VARCHAR(10)  NOT NULL DEFAULT 'pelapor'
              CHECK (role IN ('admin','petugas','pelapor')),
  phone       VARCHAR(20),
  avatar      VARCHAR(255),          -- nama file foto profil di folder uploads (boleh kosong)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 1b. password_resets : token lupa password (sekali pakai, ada masa berlaku)
--     Yang disimpan hanya hash SHA-256 dari token, bukan token aslinya.
-- ---------------------------------------------------------------------
CREATE TABLE password_resets (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash  CHAR(64) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_password_resets_user ON password_resets(user_id);

-- ---------------------------------------------------------------------
-- 2. categories : kategori pengaduan (dua bahasa)
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  id          SERIAL PRIMARY KEY,
  name_id     VARCHAR(100) NOT NULL,
  name_en     VARCHAR(100) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 3. buildings : gedung kampus + koordinat untuk Google Maps
-- ---------------------------------------------------------------------
CREATE TABLE buildings (
  id          SERIAL PRIMARY KEY,
  code        VARCHAR(20)  NOT NULL UNIQUE,
  name        VARCHAR(100) NOT NULL,
  floors      SMALLINT     NOT NULL DEFAULT 1 CHECK (floors > 0),
  latitude    NUMERIC(10,7),
  longitude   NUMERIC(10,7),
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 4. facilities : data fasilitas (lokasi = gedung + lantai + ruangan)
-- ---------------------------------------------------------------------
CREATE TABLE facilities (
  id           SERIAL PRIMARY KEY,
  name         VARCHAR(150) NOT NULL,
  category_id  INT NOT NULL REFERENCES categories(id),
  building_id  INT NOT NULL REFERENCES buildings(id),
  floor        VARCHAR(10)  NOT NULL,
  room         VARCHAR(50)  NOT NULL,
  condition    VARCHAR(15)  NOT NULL DEFAULT 'baik'
               CHECK (condition IN ('baik','rusak_ringan','rusak_berat')),
  description  TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 5. reports : laporan / pengaduan kerusakan
-- ---------------------------------------------------------------------
CREATE TABLE reports (
  id           SERIAL PRIMARY KEY,
  user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id  INT NOT NULL REFERENCES categories(id),
  building_id  INT NOT NULL REFERENCES buildings(id),
  facility_id  INT REFERENCES facilities(id) ON DELETE SET NULL,
  floor        VARCHAR(10)  NOT NULL,
  room         VARCHAR(50)  NOT NULL,
  title        VARCHAR(150) NOT NULL,
  description  TEXT NOT NULL,
  photo        VARCHAR(255),
  status       VARCHAR(10)  NOT NULL DEFAULT 'menunggu'
               CHECK (status IN ('menunggu','diproses','selesai','ditolak')),
  handled_by   INT REFERENCES users(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ
);
CREATE INDEX idx_reports_status  ON reports(status);
CREATE INDEX idx_reports_created ON reports(created_at);
CREATE INDEX idx_reports_user    ON reports(user_id);

-- ---------------------------------------------------------------------
-- 6. report_status_logs : riwayat perubahan status laporan
-- ---------------------------------------------------------------------
CREATE TABLE report_status_logs (
  id          SERIAL PRIMARY KEY,
  report_id   INT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  old_status  VARCHAR(10),
  new_status  VARCHAR(10) NOT NULL,
  note        TEXT,
  changed_by  INT REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 7. comments : komunikasi pelapor <-> petugas
-- ---------------------------------------------------------------------
CREATE TABLE comments (
  id          SERIAL PRIMARY KEY,
  report_id   INT NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  user_id     INT NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  message     TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 8. notifications : notifikasi (laporan baru, status berubah, komentar)
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
  id          SERIAL PRIMARY KEY,
  user_id     INT NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  report_id   INT REFERENCES reports(id)          ON DELETE CASCADE,
  type        VARCHAR(15) NOT NULL CHECK (type IN ('new_report','status','comment')),
  data        VARCHAR(50),
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notif_user ON notifications(user_id, is_read);

-- ---------------------------------------------------------------------
-- 9. ratings : penilaian hasil penanganan (1 laporan = 1 rating)
-- ---------------------------------------------------------------------
CREATE TABLE ratings (
  id          SERIAL PRIMARY KEY,
  report_id   INT NOT NULL UNIQUE REFERENCES reports(id) ON DELETE CASCADE,
  user_id     INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score       SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 5),
  feedback    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
