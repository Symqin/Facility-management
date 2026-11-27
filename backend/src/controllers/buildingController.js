import { query } from '../config/db.js';
import { httpError, requireFields } from '../utils/httpError.js';

const numOrNull = (v) => (v === undefined || v === null || v === '' ? null : Number(v));

function payload(body) {
  requireFields(body, ['code', 'name', 'floors']);
  return [
    body.code.trim().toUpperCase(),
    body.name.trim(),
    parseInt(body.floors, 10),
    numOrNull(body.latitude),
    numOrNull(body.longitude),
    body.description || null,
  ];
}

// GET /api/buildings
export async function list(req, res) {
  const { rows } = await query(
    `SELECT b.*,
            (SELECT COUNT(*) FROM facilities f WHERE f.building_id = b.id) AS facility_count,
            (SELECT COUNT(*) FROM reports r WHERE r.building_id = b.id) AS report_count
     FROM buildings b ORDER BY b.code`
  );
  res.json(rows);
}

// POST /api/buildings (admin)
export async function create(req, res) {
  const { rows } = await query(
    `INSERT INTO buildings (code, name, floors, latitude, longitude, description)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    payload(req.body)
  );
  res.status(201).json(rows[0]);
}

// PUT /api/buildings/:id (admin)
export async function update(req, res) {
  const { rows } = await query(
    `UPDATE buildings SET code=$1, name=$2, floors=$3, latitude=$4, longitude=$5, description=$6
     WHERE id = $7 RETURNING *`,
    [...payload(req.body), req.params.id]
  );
  if (!rows[0]) throw httpError(404, 'NOT_FOUND', 'Gedung tidak ditemukan');
  res.json(rows[0]);
}

// DELETE /api/buildings/:id (admin)
export async function remove(req, res) {
  const { rowCount } = await query('DELETE FROM buildings WHERE id = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'NOT_FOUND', 'Gedung tidak ditemukan');
  res.json({ message: 'Gedung dihapus' });
}
