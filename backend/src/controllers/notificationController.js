import { query } from '../config/db.js';

// GET /api/notifications -> 30 notifikasi terbaru + jumlah belum dibaca
export async function list(req, res) {
  const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
  const [items, unread] = await Promise.all([
    query(
      `SELECT n.*, r.title AS report_title
       FROM notifications n LEFT JOIN reports r ON r.id = n.report_id
       WHERE n.user_id = $1 ORDER BY n.created_at DESC, n.id DESC LIMIT $2`,
      [req.user.id, limit]
    ),
    query('SELECT COUNT(*) AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE', [req.user.id]),
  ]);
  res.json({ data: items.rows, unread: unread.rows[0].count });
}

// PATCH /api/notifications/:id/read
export async function markRead(req, res) {
  await query('UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2', [
    req.params.id,
    req.user.id,
  ]);
  res.json({ message: 'OK' });
}

// PATCH /api/notifications/read-all
export async function markAllRead(req, res) {
  await query('UPDATE notifications SET is_read = TRUE WHERE user_id = $1', [req.user.id]);
  res.json({ message: 'OK' });
}
