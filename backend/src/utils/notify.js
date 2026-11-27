import { query } from '../config/db.js';

// Membuat notifikasi untuk satu atau beberapa user.
// type : 'new_report' | 'status' | 'comment'
// data : informasi tambahan (mis. status baru) yang diterjemahkan di frontend
export async function notify(userIds, reportId, type, data = null) {
  const ids = [...new Set(userIds.filter(Boolean))];
  for (const userId of ids) {
    await query(
      'INSERT INTO notifications (user_id, report_id, type, data) VALUES ($1, $2, $3, $4)',
      [userId, reportId, type, data]
    );
  }
}

// Mengambil id seluruh admin & petugas
export async function staffIds() {
  const { rows } = await query("SELECT id FROM users WHERE role IN ('admin','petugas')");
  return rows.map((r) => r.id);
}
