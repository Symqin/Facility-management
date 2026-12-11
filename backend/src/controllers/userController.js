import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';
import { httpError, requireFields } from '../utils/httpError.js';
import { WhereBuilder } from '../utils/whereBuilder.js';
import { removeUpload } from '../middleware/upload.js';

const ROLES = ['admin', 'petugas', 'pelapor'];
const COLUMNS = 'id, name, email, role, phone, avatar, created_at';

// GET /api/users?q=&role=  (admin)
export async function list(req, res) {
  const w = new WhereBuilder();
  if (req.query.q) w.add('(name ILIKE ? OR email ILIKE ?)', `%${req.query.q}%`);
  if (req.query.role) w.add('role = ?', req.query.role);
  const { rows } = await query(
    `SELECT ${COLUMNS}, (SELECT COUNT(*) FROM reports r WHERE r.user_id = users.id) AS report_count
     FROM users ${w.sql()} ORDER BY created_at DESC`,
    w.params
  );
  res.json(rows);
}

// GET /api/users/staff -> daftar petugas (untuk ditampilkan di form)
export async function staff(req, res) {
  const { rows } = await query(
    "SELECT id, name, role FROM users WHERE role IN ('admin','petugas') ORDER BY name"
  );
  res.json(rows);
}

// POST /api/users  (admin) -> admin dapat membuat akun dengan role apa pun
export async function create(req, res) {
  requireFields(req.body, ['name', 'email', 'password', 'role']);
  const { name, email, password, role, phone } = req.body;
  if (!ROLES.includes(role)) throw httpError(400, 'VALIDATION', 'Role tidak valid');
  if (password.length < 6) throw httpError(400, 'PASSWORD_SHORT', 'Password minimal 6 karakter');

  const { rows } = await query(
    `INSERT INTO users (name, email, password, role, phone) VALUES ($1,$2,$3,$4,$5) RETURNING ${COLUMNS}`,
    [name.trim(), email.trim().toLowerCase(), await bcrypt.hash(password, 10), role, phone || null]
  );
  res.status(201).json(rows[0]);
}

// PUT /api/users/:id  (admin) -> password opsional
export async function update(req, res) {
  requireFields(req.body, ['name', 'email', 'role']);
  const { name, email, role, phone, password } = req.body;
  if (!ROLES.includes(role)) throw httpError(400, 'VALIDATION', 'Role tidak valid');
  if (Number(req.params.id) === req.user.id && role !== 'admin') {
    throw httpError(400, 'SELF_ROLE', 'Anda tidak dapat menurunkan role akun sendiri');
  }

  const { rows } = await query(
    `UPDATE users SET name=$1, email=$2, role=$3, phone=$4 WHERE id=$5 RETURNING ${COLUMNS}`,
    [name.trim(), email.trim().toLowerCase(), role, phone || null, req.params.id]
  );
  if (!rows[0]) throw httpError(404, 'NOT_FOUND', 'Pengguna tidak ditemukan');

  if (password) {
    if (password.length < 6) throw httpError(400, 'PASSWORD_SHORT', 'Password minimal 6 karakter');
    await query('UPDATE users SET password = $1 WHERE id = $2', [await bcrypt.hash(password, 10), req.params.id]);
  }
  res.json(rows[0]);
}

// DELETE /api/users/:id  (admin)
export async function remove(req, res) {
  if (Number(req.params.id) === req.user.id) {
    throw httpError(400, 'SELF_DELETE', 'Anda tidak dapat menghapus akun sendiri');
  }
  const { rows, rowCount } = await query('DELETE FROM users WHERE id = $1 RETURNING avatar', [req.params.id]);
  if (!rowCount) throw httpError(404, 'NOT_FOUND', 'Pengguna tidak ditemukan');
  removeUpload(rows[0].avatar);
  res.json({ message: 'Pengguna dihapus' });
}
