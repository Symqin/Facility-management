import multer from 'multer';

export function notFound(req, res) {
  res.status(404).json({ code: 'NOT_FOUND', message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan` });
}

// Penanganan error terpusat. Express 5 otomatis meneruskan error dari fungsi async ke sini.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    const code = err.code === 'LIMIT_FILE_SIZE' ? 'FILE_TOO_LARGE' : 'UPLOAD_ERROR';
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran foto maksimal 2 MB' : err.message;
    return res.status(400).json({ code, message });
  }
  // Kode error PostgreSQL
  if (err.code === '23503') {
    return res.status(409).json({ code: 'IN_USE', message: 'Data masih digunakan oleh data lain' });
  }
  if (err.code === '23505') {
    return res.status(409).json({ code: 'DUPLICATE', message: 'Data sudah ada' });
  }
  if (err.code === '22P02' || err.code === '23514') {
    return res.status(400).json({ code: 'VALIDATION', message: 'Data yang dikirim tidak valid' });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    code: err.code && typeof err.code === 'string' && status !== 500 ? err.code : 'SERVER_ERROR',
    message: status === 500 ? 'Terjadi kesalahan pada server' : err.message,
  });
}
