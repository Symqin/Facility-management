import { query } from '../config/db.js';
import { httpError, requireFields } from '../utils/httpError.js';
import { WhereBuilder } from '../utils/whereBuilder.js';

const CONDITIONS = ['baik', 'rusak_ringan', 'rusak_berat'];

const BASE_SELECT = `
  SELECT f.*, c.name_id AS category_name_id, c.name_en AS category_name_en,
         b.code AS building_code, b.name AS building_name
  FROM facilities f
  JOIN categories c ON c.id = f.category_id
  JOIN buildings  b ON b.id = f.building_id`;

function payload(body) {
  requireFields(body, ['name', 'category_id', 'building_id', 'floor', 'room']);
  const condition = body.condition || 'baik';
  if (!CONDITIONS.includes(condition)) throw httpError(400, 'VALIDATION', 'Kondisi tidak valid');
  return [
    body.name.trim(),
    body.category_id,
    body.building_id,
    String(body.floor).trim(),
    body.room.trim(),
    condition,
    body.description || null,
  ];
}

// GET /api/facilities?q=&category_id=&building_id=&condition=
export async function list(req, res) {
  const w = new WhereBuilder();
  const { q, category_id, building_id, condition } = req.query;
  if (q) w.add('(f.name ILIKE ? OR f.room ILIKE ?)', `%${q}%`);
  if (category_id) w.add('f.category_id = ?', category_id);
  if (building_id) w.add('f.building_id = ?', building_id);
  if (condition) w.add('f.condition = ?', condition);

  const { rows } = await query(
    `${BASE_SELECT} ${w.sql()} ORDER BY b.code, f.floor, f.room, f.name`,
    w.params
  );
  res.json(rows);
}

// GET /api/facilities/:id
export async function get(req, res) {
  const { rows } = await query(`${BASE_SELECT} WHERE f.id = $1`, [req.params.id]);
  if (!rows[0]) throw httpError(404, 'NOT_FOUND', 'Fasilitas tidak ditemukan');
  res.json(rows[0]);
}

// POST /api/facilities (admin)
export async function create(req, res) {
  const { rows } = await query(
    `INSERT INTO facilities (name, category_id, building_id, floor, room, condition, description)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    payload(req.body)
  );
  const result = await query(`${BASE_SELECT} WHERE f.id = $1`, [rows[0].id]);
  res.status(201).json(result.rows[0]);
}

// PUT /api/facilities/:id (admin & petugas)
export async function update(req, res) {
  const { rowCount } = await query(
    `UPDATE facilities SET name=$1, category_id=$2, building_id=$3, floor=$4, room=$5,
            condition=$6, description=$7
     WHERE id = $8`,
    [...payload(req.body), req.params.id]
  );
  if (!rowCount) throw httpError(404, 'NOT_FOUND', 'Fasilitas tidak ditemukan');
  const result = await query(`${BASE_SELECT} WHERE f.id = $1`, [req.params.id]);
  res.json(result.rows[0]);
}

// DELETE /api/facilities/:id (admin)
export async function remove(req, res) {
  const { rowCount } = await query('DELETE FROM facilities WHERE id = $1', [req.params.id]);
  if (!rowCount) throw httpError(404, 'NOT_FOUND', 'Fasilitas tidak ditemukan');
  res.json({ message: 'Fasilitas dihapus' });
}
