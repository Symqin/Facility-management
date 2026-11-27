import { query } from '../config/db.js';

// GET /api/stats -> data untuk dashboard statistik.
// Admin/petugas melihat semua laporan, pelapor hanya laporannya sendiri.
export async function summary(req, res) {
  const own = req.user.role === 'pelapor';
  const filter = own ? 'WHERE r.user_id = $1' : '';
  const params = own ? [req.user.id] : [];

  const [byStatus, byCategory, byBuilding, monthly, rating, latest] = await Promise.all([
    query(`SELECT r.status, COUNT(*) AS total FROM reports r ${filter} GROUP BY r.status`, params),
    query(
      `SELECT c.id, c.name_id, c.name_en, COUNT(r.id) AS total
       FROM categories c LEFT JOIN reports r ON r.category_id = c.id ${own ? 'AND r.user_id = $1' : ''}
       GROUP BY c.id ORDER BY c.id`,
      params
    ),
    query(
      `SELECT b.id, b.code, b.name, COUNT(r.id) AS total
       FROM buildings b LEFT JOIN reports r ON r.building_id = b.id ${own ? 'AND r.user_id = $1' : ''}
       GROUP BY b.id ORDER BY b.code`,
      params
    ),
    // Jumlah laporan per bulan selama 6 bulan terakhir (bulan kosong tetap tampil)
    query(
      `SELECT to_char(m.month, 'YYYY-MM') AS month, COUNT(r.id) AS total
       FROM generate_series(date_trunc('month', NOW()) - INTERVAL '5 months',
                            date_trunc('month', NOW()), INTERVAL '1 month') AS m(month)
       LEFT JOIN reports r ON date_trunc('month', r.created_at) = m.month ${own ? 'AND r.user_id = $1' : ''}
       GROUP BY m.month ORDER BY m.month`,
      params
    ),
    query(
      `SELECT ROUND(AVG(rt.score)::numeric, 2) AS average, COUNT(rt.id) AS count
       FROM ratings rt JOIN reports r ON r.id = rt.report_id ${filter}`,
      params
    ),
    query(
      `SELECT r.id, r.title, r.status, r.created_at, b.code AS building_code, r.room
       FROM reports r JOIN buildings b ON b.id = r.building_id ${filter}
       ORDER BY r.created_at DESC LIMIT 5`,
      params
    ),
  ]);

  const status = { menunggu: 0, diproses: 0, selesai: 0, ditolak: 0 };
  byStatus.rows.forEach((row) => (status[row.status] = row.total));
  const total = Object.values(status).reduce((a, b) => a + b, 0);

  res.json({
    total,
    status,
    byCategory: byCategory.rows,
    byBuilding: byBuilding.rows,
    monthly: monthly.rows,
    rating: { average: rating.rows[0].average, count: rating.rows[0].count },
    latest: latest.rows,
  });
}
