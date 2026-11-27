import pg from 'pg';
import 'dotenv/config';

// Kolom NUMERIC (latitude/longitude) dikembalikan pg sebagai string.
// Ubah menjadi number agar mudah dipakai di frontend.
pg.types.setTypeParser(1700, (val) => (val === null ? null : parseFloat(val)));
// COUNT(*) bertipe BIGINT (int8) -> ubah ke number.
pg.types.setTypeParser(20, (val) => parseInt(val, 10));

export const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  max: 10,
  // Zona waktu sesi agar filter tanggal & statistik bulanan sesuai WIB
  options: `-c timezone=${process.env.DB_TIMEZONE || 'Asia/Jakarta'}`,
});

// Helper singkat: const { rows } = await query('SELECT ... WHERE id = $1', [id]);
export const query = (text, params) => pool.query(text, params);
