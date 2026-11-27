// Membuat error dengan status HTTP + kode, lalu dilempar (throw) dari controller.
export function httpError(status, code, message) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

// Validasi sederhana: pastikan field wajib terisi
export function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) {
    throw httpError(400, 'VALIDATION', `Field wajib diisi: ${missing.join(', ')}`);
  }
}

export const toIntOrNull = (v) => (v === undefined || v === null || v === '' ? null : parseInt(v, 10));
