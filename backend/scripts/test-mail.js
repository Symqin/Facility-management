// Menguji konfigurasi SMTP di .env dengan mengirim satu email percobaan.
// Pemakaian: npm run mail:test -- alamat@email.com
import 'dotenv/config';
import { sendMail, DEV_INBOX } from '../src/utils/mailer.js';

const to = process.argv[2];
if (!to) {
  console.error('Pemakaian: npm run mail:test -- alamat@email.com');
  process.exit(1);
}

console.log(`SMTP: ${process.env.SMTP_HOST}:${process.env.SMTP_PORT} (secure=${process.env.SMTP_SECURE}) user=${process.env.SMTP_USER || '-'}`);
try {
  const info = await sendMail({
    to,
    subject: 'Tes email - Campus Facility FST',
    text: 'Jika email ini diterima, konfigurasi SMTP aplikasi sudah benar.',
    html: '<p>Jika email ini diterima, konfigurasi SMTP aplikasi <b>sudah benar</b>.</p>',
  });
  console.log(`Berhasil dikirim ke ${to} (${info.messageId})`);
  if (DEV_INBOX) console.log(`Mode Mailpit: email ditampung di ${DEV_INBOX}, tidak masuk ke inbox sungguhan.`);
} catch (err) {
  console.error(`Gagal mengirim: ${err.message}`);
  if (/Invalid login|Username and Password not accepted|535/.test(err.message)) {
    console.error('Periksa SMTP_USER dan SMTP_PASS. Untuk Gmail, SMTP_PASS harus App Password (bukan password akun Google).');
  }
  process.exit(1);
}
