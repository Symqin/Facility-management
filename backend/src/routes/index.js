import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import * as auth from '../controllers/authController.js';
import * as category from '../controllers/categoryController.js';
import * as building from '../controllers/buildingController.js';
import * as facility from '../controllers/facilityController.js';
import * as report from '../controllers/reportController.js';
import * as notification from '../controllers/notificationController.js';
import * as stats from '../controllers/statsController.js';
import * as user from '../controllers/userController.js';

const router = Router();
const admin = authorize('admin');
const staff = authorize('admin', 'petugas');

// ---------- Autentikasi ----------
router.post('/auth/register', auth.register);
router.post('/auth/login', auth.login);
router.post('/auth/forgot-password', auth.forgotPassword);
router.post('/auth/reset-password/verify', auth.verifyResetToken);
router.post('/auth/reset-password', auth.resetPassword);
router.get('/auth/me', authenticate, auth.me);
router.put('/auth/profile', authenticate, auth.updateProfile);
router.post('/auth/avatar', authenticate, upload.single('avatar'), auth.updateAvatar);
router.delete('/auth/avatar', authenticate, auth.removeAvatar);

// Semua route di bawah ini wajib login
router.use(authenticate);

// ---------- Kategori ----------
router.get('/categories', category.list);
router.post('/categories', admin, category.create);
router.put('/categories/:id', admin, category.update);
router.delete('/categories/:id', admin, category.remove);

// ---------- Gedung ----------
router.get('/buildings', building.list);
router.post('/buildings', admin, building.create);
router.put('/buildings/:id', admin, building.update);
router.delete('/buildings/:id', admin, building.remove);

// ---------- Fasilitas ----------
router.get('/facilities', facility.list);
router.get('/facilities/:id', facility.get);
router.post('/facilities', admin, facility.create);
router.put('/facilities/:id', staff, facility.update);
router.delete('/facilities/:id', admin, facility.remove);

// ---------- Laporan / Pengaduan ----------
router.get('/reports', report.list);
router.get('/reports/:id', report.get);
router.post('/reports', upload.single('photo'), report.create);
router.put('/reports/:id', upload.single('photo'), report.update);
router.delete('/reports/:id', report.remove);
router.patch('/reports/:id/status', staff, report.updateStatus);
router.post('/reports/:id/comments', report.addComment);
router.delete('/reports/:id/comments/:commentId', report.removeComment);
router.post('/reports/:id/rating', report.rate);

// ---------- Notifikasi ----------
router.get('/notifications', notification.list);
router.patch('/notifications/read-all', notification.markAllRead);
router.patch('/notifications/:id/read', notification.markRead);

// ---------- Statistik ----------
router.get('/stats', stats.summary);

// ---------- Pengguna (admin) ----------
router.get('/users/staff', staff, user.staff);
router.get('/users', admin, user.list);
router.post('/users', admin, user.create);
router.put('/users/:id', admin, user.update);
router.delete('/users/:id', admin, user.remove);

export default router;
