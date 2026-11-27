import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { pool } from './config/db.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Foto laporan dapat diakses di http://localhost:5000/uploads/<nama-file>
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok', time: new Date().toISOString() });
});

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

// Express 5 meneruskan error (mis. port sudah dipakai) ke callback, bukan melemparnya.
app.listen(PORT, (err) => {
  if (err) {
    console.error(
      err.code === 'EADDRINUSE'
        ? `Port ${PORT} sudah dipakai proses lain. Hentikan proses tersebut atau ubah PORT di .env.`
        : `Gagal menjalankan server: ${err.message}`
    );
    process.exit(1);
  }
  console.log(`API berjalan di http://localhost:${PORT}`);
});
