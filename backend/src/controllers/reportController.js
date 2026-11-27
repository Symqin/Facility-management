import { query, pool } from '../config/db.js';
import { httpError, requireFields, toIntOrNull } from '../utils/httpError.js';
import { WhereBuilder } from '../utils/whereBuilder.js';
import { removeUpload } from '../middleware/upload.js';
import { isStaff } from '../middleware/auth.js';
import { notify, staffIds } from '../utils/notify.js';

export const STATUSES = ['menunggu', 'diproses', 'selesai', 'ditolak'];

const BASE_SELECT = `
  SELECT r.*,
         u.name  AS reporter_name, u.email AS reporter_email,
         h.name  AS handler_name,
         c.name_id AS category_name_id, c.name_en AS category_name_en,
         b.code AS building_code, b.name AS building_name,
         b.latitude, b.longitude,
         f.name AS facility_name,
         rt.score AS rating_score
  FROM reports r
  JOIN users u       ON u.id = r.user_id
  LEFT JOIN users h  ON h.id = r.handled_by
  JOIN categories c  ON c.id = r.category_id
  JOIN buildings b   ON b.id = r.building_id
  LEFT JOIN facilities f ON f.id = r.facility_id
  LEFT JOIN ratings rt   ON rt.report_id = r.id`;

async function findReport(id) {
  const { rows } = await query(`${BASE_SELECT} WHERE r.id = $1`, [id]);
  if (!rows[0]) throw httpError(404, 'NOT_FOUND', 'Laporan tidak ditemukan');
  return rows[0];
}

// Pelapor hanya boleh mengubah/menghapus laporannya sendiri selama status masih "menunggu".
// Admin boleh mengubah/menghapus laporan apa pun.
function assertCanModify(report, user) {
  if (user.role === 'admin') return;
  if (report.user_id !== user.id) throw httpError(403, 'FORBIDDEN', 'Bukan laporan Anda');
  if (report.status !== 'menunggu') {
    throw httpError(400, 'REPORT_LOCKED', 'Laporan yang sudah diproses tidak dapat diubah');
  }
}

function readBody(body) {
  requireFields(body, ['title', 'description', 'category_id', 'building_id', 'floor', 'room']);
  return {
    title: body.title.trim(),
    description: body.description.trim(),
    category_id: toIntOrNull(body.category_id),
    building_id: toIntOrNull(body.building_id),
    facility_id: toIntOrNull(body.facility_id),
    floor: String(body.floor).trim(),
    room: body.room.trim(),
  };
}

// GET /api/reports
// Query: q, category_id, building_id, floor, room, status, date_from, date_to, mine, sort, page, limit
export async function list(req, res) {
  const { q, category_id, building_id, floor, room, status, date_from, date_to, mine, sort } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const w = new WhereBuilder();
  if (q) w.add('(r.title ILIKE ? OR r.description ILIKE ? OR r.room ILIKE ?)', `%${q}%`);
  if (category_id) w.add('r.category_id = ?', category_id);
  if (building_id) w.add('r.building_id = ?', building_id);
  if (floor) w.add('r.floor = ?', floor);
  if (room) w.add('r.room ILIKE ?', `%${room}%`);
  if (status) w.add('r.status = ?', status);
  if (date_from) w.add('r.created_at::date >= ?', date_from);
  if (date_to) w.add('r.created_at::date <= ?', date_to);
  if (mine === '1' || mine === 'true') w.add('r.user_id = ?', req.user.id);

  const countRes = await query(`SELECT COUNT(*) AS total FROM reports r ${w.sql()}`, w.params);
  const total = countRes.rows[0].total;

  const order = sort === 'oldest' ? 'r.created_at ASC' : 'r.created_at DESC';
  const limitPh = w.next();
  const offsetPh = `$${w.params.length + 2}`;
  const { rows } = await query(
    `${BASE_SELECT} ${w.sql()} ORDER BY ${order} LIMIT ${limitPh} OFFSET ${offsetPh}`,
    [...w.params, limit, (page - 1) * limit]
  );

  res.json({
    data: rows,
    pagination: { page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1) },
  });
}

// GET /api/reports/:id  -> detail + riwayat status + komentar + rating
export async function get(req, res) {
  const report = await findReport(req.params.id);
  const [logs, comments, rating] = await Promise.all([
    query(
      `SELECT l.*, u.name AS changed_by_name, u.role AS changed_by_role
       FROM report_status_logs l LEFT JOIN users u ON u.id = l.changed_by
       WHERE l.report_id = $1 ORDER BY l.created_at, l.id`,
      [report.id]
    ),
    query(
      `SELECT cm.*, u.name AS user_name, u.role AS user_role
       FROM comments cm JOIN users u ON u.id = cm.user_id
       WHERE cm.report_id = $1 ORDER BY cm.created_at, cm.id`,
      [report.id]
    ),
    query('SELECT * FROM ratings WHERE report_id = $1', [report.id]),
  ]);
  res.json({ ...report, logs: logs.rows, comments: comments.rows, rating: rating.rows[0] || null });
}

// POST /api/reports  (multipart/form-data, field foto: "photo")
export async function create(req, res) {
  try {
    if (!req.file) throw httpError(400, 'PHOTO_REQUIRED', 'Foto kerusakan wajib diunggah');
    const d = readBody(req.body);

    const client = await pool.connect();
    let id;
    try {
      await client.query('BEGIN');
      const { rows } = await client.query(
        `INSERT INTO reports (user_id, category_id, building_id, facility_id, floor, room, title, description, photo)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [req.user.id, d.category_id, d.building_id, d.facility_id, d.floor, d.room, d.title, d.description, req.file.filename]
      );
      id = rows[0].id;
      await client.query(
        `INSERT INTO report_status_logs (report_id, old_status, new_status, changed_by)
         VALUES ($1, NULL, 'menunggu', $2)`,
        [id, req.user.id]
      );
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }

    // Beri tahu admin & petugas bahwa ada laporan baru
    await notify((await staffIds()).filter((uid) => uid !== req.user.id), id, 'new_report');
    res.status(201).json(await findReport(id));
  } catch (err) {
    if (req.file) removeUpload(req.file.filename); // batalkan file jika gagal
    throw err;
  }
}

// PUT /api/reports/:id  (multipart/form-data, foto opsional)
export async function update(req, res) {
  try {
    const report = await findReport(req.params.id);
    assertCanModify(report, req.user);
    const d = readBody(req.body);
    const photo = req.file ? req.file.filename : report.photo;

    await query(
      `UPDATE reports SET category_id=$1, building_id=$2, facility_id=$3, floor=$4, room=$5,
              title=$6, description=$7, photo=$8, updated_at=NOW()
       WHERE id = $9`,
      [d.category_id, d.building_id, d.facility_id, d.floor, d.room, d.title, d.description, photo, report.id]
    );
    if (req.file && report.photo) removeUpload(report.photo);
    res.json(await findReport(report.id));
  } catch (err) {
    if (req.file) removeUpload(req.file.filename);
    throw err;
  }
}

// DELETE /api/reports/:id
export async function remove(req, res) {
  const report = await findReport(req.params.id);
  assertCanModify(report, req.user);
  await query('DELETE FROM reports WHERE id = $1', [report.id]);
  removeUpload(report.photo);
  res.json({ message: 'Laporan dihapus' });
}

// PATCH /api/reports/:id/status  (admin & petugas)  body: { status, note }
export async function updateStatus(req, res) {
  requireFields(req.body, ['status']);
  const { status, note } = req.body;
  if (!STATUSES.includes(status)) throw httpError(400, 'VALIDATION', 'Status tidak valid');

  const report = await findReport(req.params.id);
  if (report.status === status) throw httpError(400, 'SAME_STATUS', 'Status tidak berubah');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'UPDATE reports SET status = $1, handled_by = $2, updated_at = NOW() WHERE id = $3',
      [status, req.user.id, report.id]
    );
    await client.query(
      `INSERT INTO report_status_logs (report_id, old_status, new_status, note, changed_by)
       VALUES ($1, $2, $3, $4, $5)`,
      [report.id, report.status, status, note || null, req.user.id]
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  // Notifikasi ke pelapor bahwa status laporannya berubah
  if (report.user_id !== req.user.id) await notify([report.user_id], report.id, 'status', status);
  res.json(await findReport(report.id));
}

// POST /api/reports/:id/comments  body: { message }
export async function addComment(req, res) {
  requireFields(req.body, ['message']);
  const report = await findReport(req.params.id);
  const owner = report.user_id === req.user.id;
  if (!owner && !isStaff(req.user)) {
    throw httpError(403, 'FORBIDDEN', 'Hanya pelapor dan petugas yang dapat berkomentar');
  }

  const { rows } = await query(
    `INSERT INTO comments (report_id, user_id, message) VALUES ($1, $2, $3) RETURNING *`,
    [report.id, req.user.id, req.body.message.trim()]
  );

  // Pelapor berkomentar -> beri tahu petugas penanggung jawab (atau semua staf).
  // Petugas berkomentar -> beri tahu pelapor.
  const targets = owner ? (report.handled_by ? [report.handled_by] : await staffIds()) : [report.user_id];
  await notify(targets.filter((uid) => uid !== req.user.id), report.id, 'comment');

  res.status(201).json({ ...rows[0], user_name: req.user.name, user_role: req.user.role });
}

// DELETE /api/reports/:id/comments/:commentId  (pemilik komentar atau admin)
export async function removeComment(req, res) {
  const { rows } = await query('SELECT * FROM comments WHERE id = $1 AND report_id = $2', [
    req.params.commentId,
    req.params.id,
  ]);
  const comment = rows[0];
  if (!comment) throw httpError(404, 'NOT_FOUND', 'Komentar tidak ditemukan');
  if (comment.user_id !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'FORBIDDEN', 'Anda tidak memiliki akses');
  }
  await query('DELETE FROM comments WHERE id = $1', [comment.id]);
  res.json({ message: 'Komentar dihapus' });
}

// POST /api/reports/:id/rating  body: { score (1-5), feedback }
export async function rate(req, res) {
  const report = await findReport(req.params.id);
  if (report.user_id !== req.user.id) throw httpError(403, 'FORBIDDEN', 'Hanya pelapor yang dapat memberi rating');
  if (report.status !== 'selesai') {
    throw httpError(400, 'NOT_FINISHED', 'Rating hanya bisa diberikan untuk laporan yang selesai');
  }
  const score = parseInt(req.body.score, 10);
  if (!(score >= 1 && score <= 5)) throw httpError(400, 'VALIDATION', 'Nilai rating harus 1 - 5');

  const { rows } = await query(
    `INSERT INTO ratings (report_id, user_id, score, feedback) VALUES ($1, $2, $3, $4)
     ON CONFLICT (report_id) DO UPDATE SET score = EXCLUDED.score, feedback = EXCLUDED.feedback,
                                           created_at = NOW()
     RETURNING *`,
    [report.id, req.user.id, score, req.body.feedback || null]
  );
  res.json(rows[0]);
}
