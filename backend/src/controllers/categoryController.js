import { query } from '../config/db.js';
import { httpError, requireFields } from '../utils/httpError.js';

// GET /api/categories -> daftar kategori + jumlah laporan
export async function list(req, res) {
  const { rows } = await query(
    `SELECT c.*, COUNT(r.id) AS report_count
     FROM categories c
     LEFT JOIN reports r ON r.category_id = c.id
     GROUP BY c.id
     ORDER BY c.id`
  );
  res.json(rows);
}

// POST /api/categories (admin)
export async function create(req, res) {
  requireFields(req.body, ['name_id', 'name_en']);
  const { rows } = await query(
    'INSERT INTO categories (name_id, name_en) VALUES ($1, $2) RETURNING *',
    [req.body.name_id.trim(), req.body.name_en.trim()]
  );
  res.status(201).json(rows[0]);
}

// PUT /api/categories/:id (admin)
export async function update(req, res) {
  requireFields(req.body, ['name_id', 'name_en']);
  const { rows } = await query(
    'UPDATE categories SET name_id = $1, name_en = $2 WHERE id = $3 RETURNING *',
    [req.body.name_id.trim(), req.body.name_en.trim(), req.params.id]
  );
  if (!rows[0]) throw httpError(404, 'NOT_FOUND', 'Kategori tidak ditemukan');
  res.json(rows[0]);
}

// DELETE /api/categories/:id (admin)
export async function remove(req, res) {
  const { rowCount } = await query('DELETE FROM categories WHERE id = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'NOT_FOUND', 'Kategori tidak ditemukan');
  res.json({ message: 'Kategori dihapus' });
}
