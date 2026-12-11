import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { query, pool } from '../config/db.js';
import { httpError, requireFields } from '../utils/httpError.js';
import { sendMail, resetPasswordEmail } from '../utils/mailer.js';
import { removeUpload } from '../middleware/upload.js';

const RESET_MINUTES = 30; // masa berlaku link reset password
const RESET_COOLDOWN_SECONDS = 60; // jeda minimal antar permintaan untuk email yang sama
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
}

const publicUser = ({ password, ...u }) => u;

// POST /api/auth/register  -> pendaftaran akun baru (role otomatis "pelapor")
export async function register(req, res) {
  requireFields(req.body, ['name', 'email', 'password']);
  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const { password, phone } = req.body;

  if (!EMAIL_RE.test(email)) throw httpError(400, 'INVALID_EMAIL', 'Format email tidak valid');
  if (password.length < 6) throw httpError(400, 'PASSWORD_SHORT', 'Password minimal 6 karakter');

  const exists = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (exists.rowCount) throw httpError(409, 'EMAIL_EXISTS', 'Email sudah terdaftar');

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await query(
    `INSERT INTO users (name, email, password, role, phone)
     VALUES ($1, $2, $3, 'pelapor', $4)
     RETURNING id, name, email, role, phone, avatar, created_at`,
    [name, email, hash, phone || null]
  );
  const user = rows[0];
  res.status(201).json({ token: signToken(user), user });
}

// POST /api/auth/login
export async function login(req, res) {
  requireFields(req.body, ['email', 'password']);
  const email = req.body.email.trim().toLowerCase();
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    throw httpError(401, 'INVALID_CREDENTIALS', 'Email atau password salah');
  }
  res.json({ token: signToken(user), user: publicUser(user) });
}

// GET /api/auth/me -> data user yang sedang login
export async function me(req, res) {
  const { rows } = await query(
    'SELECT id, name, email, role, phone, avatar, created_at FROM users WHERE id = $1',
    [req.user.id]
  );
  if (!rows[0]) throw httpError(401, 'UNAUTHORIZED', 'Akun tidak ditemukan');
  res.json(rows[0]);
}

// PUT /api/auth/profile -> ubah nama, telepon, dan (opsional) password
export async function updateProfile(req, res) {
  requireFields(req.body, ['name']);
  const { name, phone, current_password, new_password } = req.body;

  if (new_password) {
    if (new_password.length < 6) throw httpError(400, 'PASSWORD_SHORT', 'Password minimal 6 karakter');
    const { rows } = await query('SELECT password FROM users WHERE id = $1', [req.user.id]);
    if (!(await bcrypt.compare(current_password || '', rows[0].password))) {
      throw httpError(400, 'WRONG_PASSWORD', 'Password lama salah');
    }
    await query('UPDATE users SET password = $1 WHERE id = $2', [await bcrypt.hash(new_password, 10), req.user.id]);
  }

  const { rows } = await query(
    `UPDATE users SET name = $1, phone = $2 WHERE id = $3
     RETURNING id, name, email, role, phone, avatar, created_at`,
    [name.trim(), phone || null, req.user.id]
  );
  res.json({ token: signToken(rows[0]), user: rows[0] });
}

// POST /api/auth/avatar (multipart, field "avatar") -> unggah/ganti foto profil
export async function updateAvatar(req, res) {
  if (!req.file) throw httpError(400, 'PHOTO_REQUIRED', 'Foto wajib diunggah');
  const old = await query('SELECT avatar FROM users WHERE id = $1', [req.user.id]);
  const { rows } = await query(
    `UPDATE users SET avatar = $1 WHERE id = $2
     RETURNING id, name, email, role, phone, avatar, created_at`,
    [req.file.filename, req.user.id]
  );
  removeUpload(old.rows[0]?.avatar); // hapus file foto lama dari folder uploads
  res.json({ user: rows[0] });
}

// DELETE /api/auth/avatar -> hapus foto profil (kembali ke inisial nama)
export async function removeAvatar(req, res) {
  const old = await query('SELECT avatar FROM users WHERE id = $1', [req.user.id]);
  const { rows } = await query(
    `UPDATE users SET avatar = NULL WHERE id = $1
     RETURNING id, name, email, role, phone, avatar, created_at`,
    [req.user.id]
  );
  removeUpload(old.rows[0]?.avatar);
  res.json({ user: rows[0] });
}

// ---------------------------------------------------------------------
// LUPA PASSWORD
// ---------------------------------------------------------------------

// POST /api/auth/forgot-password  body: { email, lang }
// Respons selalu sama, baik email terdaftar maupun tidak, agar orang lain
// tidak bisa mengecek email mana saja yang terdaftar (user enumeration).
export async function forgotPassword(req, res) {
  requireFields(req.body, ['email']);
  const email = req.body.email.trim().toLowerCase();
  const lang = req.body.lang === 'en' ? 'en' : 'id';
  const done = () => res.json({ message: 'Jika email terdaftar, link reset password telah dikirim' });

  const { rows } = await query('SELECT id, name, email FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user) return done();

  // Cegah spam: abaikan jika baru saja meminta link
  const recent = await query(
    `SELECT 1 FROM password_resets
     WHERE user_id = $1 AND created_at > NOW() - ($2 || ' seconds')::interval`,
    [user.id, RESET_COOLDOWN_SECONDS]
  );
  if (recent.rowCount) return done();

  // Token acak 64 karakter dikirim lewat email; database hanya menyimpan hash-nya
  const token = crypto.randomBytes(32).toString('hex');
  await query('DELETE FROM password_resets WHERE user_id = $1 AND used_at IS NULL', [user.id]);
  await query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + ($3 || ' minutes')::interval)`,
    [user.id, hashToken(token), RESET_MINUTES]
  );

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  const link = `${clientUrl}/reset-password?token=${token}`;
  const mail = resetPasswordEmail({ name: user.name, link, minutes: RESET_MINUTES, lang });
  // Email dikirim di latar belakang (tidak ditunggu) agar waktu respons sama
  // untuk email terdaftar maupun tidak.
  sendMail({ to: user.email, ...mail }).catch((err) => {
    // Jika server email tidak tersedia, tampilkan link di log server (hanya untuk pengembangan)
    console.error(`Gagal mengirim email ke ${user.email}: ${err.message}`);
    console.log(`[DEV] Link reset password untuk ${user.email}: ${link}`);
  });
  done();
}

async function findValidReset(token) {
  if (!token || typeof token !== 'string') return null;
  const { rows } = await query(
    `SELECT pr.id, pr.user_id, u.email
     FROM password_resets pr JOIN users u ON u.id = pr.user_id
     WHERE pr.token_hash = $1 AND pr.used_at IS NULL AND pr.expires_at > NOW()`,
    [hashToken(token)]
  );
  return rows[0] || null;
}

// POST /api/auth/reset-password/verify  body: { token }
// Dipakai halaman reset untuk mengecek link masih berlaku sebelum form ditampilkan
export async function verifyResetToken(req, res) {
  const reset = await findValidReset(req.body.token);
  if (!reset) throw httpError(400, 'RESET_TOKEN_INVALID', 'Link reset password tidak valid atau sudah kedaluwarsa');
  // Sebagian email disamarkan, mis. pe*****@fst.uinjkt.test
  const [name, domain] = reset.email.split('@');
  res.json({ email: `${name.slice(0, 2)}${'*'.repeat(Math.max(name.length - 2, 3))}@${domain}` });
}

// POST /api/auth/reset-password  body: { token, password }
export async function resetPassword(req, res) {
  requireFields(req.body, ['token', 'password']);
  const { token, password } = req.body;
  if (password.length < 6) throw httpError(400, 'PASSWORD_SHORT', 'Password minimal 6 karakter');

  const reset = await findValidReset(token);
  if (!reset) throw httpError(400, 'RESET_TOKEN_INVALID', 'Link reset password tidak valid atau sudah kedaluwarsa');

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('UPDATE users SET password = $1 WHERE id = $2', [await bcrypt.hash(password, 10), reset.user_id]);
    await client.query('UPDATE password_resets SET used_at = NOW() WHERE id = $1', [reset.id]);
    // Token lain milik user yang sama ikut dibatalkan
    await client.query('DELETE FROM password_resets WHERE user_id = $1 AND used_at IS NULL', [reset.user_id]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
  res.json({ message: 'Password berhasil diubah, silakan login' });
}
