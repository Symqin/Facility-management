import jwt from 'jsonwebtoken';

// Memastikan request membawa token JWT yang valid (header: Authorization: Bearer <token>)
export function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ code: 'UNAUTHORIZED', message: 'Silakan login terlebih dahulu' });
  }
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET); // { id, name, email, role }
    next();
  } catch {
    return res.status(401).json({ code: 'TOKEN_INVALID', message: 'Sesi tidak valid atau kedaluwarsa' });
  }
}

// Membatasi akses berdasarkan role, contoh: authorize('admin', 'petugas')
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ code: 'FORBIDDEN', message: 'Anda tidak memiliki akses' });
  }
  next();
};

export const isStaff = (user) => user.role === 'admin' || user.role === 'petugas';
