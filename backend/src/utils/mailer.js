import nodemailer from 'nodemailer';

// Transport SMTP dibaca dari .env.
// Default (docker-compose) memakai Mailpit: SMTP localhost:1025, inbox di http://localhost:8025
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'localhost',
  port: Number(process.env.SMTP_PORT || 1025),
  secure: process.env.SMTP_SECURE === 'true', // true untuk port 465
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
});

const FROM = process.env.MAIL_FROM || 'Campus Facility FST <no-reply@fst.uinjkt.test>';

// Jika memakai Mailpit (SMTP lokal port 1025), email TIDAK dikirim ke inbox sungguhan,
// melainkan ditampung di web inbox Mailpit. Alamat inbox ini ditampilkan oleh script npm run mail:test.
const isLocalHost = ['localhost', '127.0.0.1', '::1'].includes(process.env.SMTP_HOST || 'localhost');
export const DEV_INBOX =
  isLocalHost && Number(process.env.SMTP_PORT || 1025) === 1025
    ? process.env.MAIL_INBOX_URL || 'http://localhost:8025'
    : null;

export async function sendMail({ to, subject, html, text }) {
  return transporter.sendMail({ from: FROM, to, subject, html, text });
}

// Template email reset password (Indonesia / Inggris)
export function resetPasswordEmail({ name, link, minutes, lang }) {
  const en = lang === 'en';
  const t = en
    ? {
        subject: 'Reset your password - Campus Facility FST',
        hello: `Hello ${name},`,
        body: 'We received a request to reset the password for your account. Click the button below to create a new password.',
        button: 'Reset Password',
        expire: `This link is valid for ${minutes} minutes and can only be used once.`,
        ignore: "If you didn't request this, you can safely ignore this email. Your password will not change.",
        alt: 'If the button does not work, copy this link into your browser:',
      }
    : {
        subject: 'Reset password akun Anda - Campus Facility FST',
        hello: `Halo ${name},`,
        body: 'Kami menerima permintaan untuk mengatur ulang password akun Anda. Klik tombol di bawah ini untuk membuat password baru.',
        button: 'Atur Ulang Password',
        expire: `Link ini berlaku selama ${minutes} menit dan hanya dapat digunakan satu kali.`,
        ignore: 'Jika Anda tidak merasa meminta reset password, abaikan email ini. Password Anda tidak akan berubah.',
        alt: 'Jika tombol tidak berfungsi, salin link berikut ke browser:',
      };

  const html = `
  <div style="font-family:Arial,sans-serif;background:#f1f5f9;padding:32px 16px">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;border:1px solid #e2e8f0">
      <p style="margin:0 0 4px;font-size:13px;font-weight:bold;color:#005f8f">Fakultas Sains dan Teknologi · UIN Syarif Hidayatullah Jakarta</p>
      <h1 style="margin:0 0 20px;font-size:20px;color:#0f172a">${t.button}</h1>
      <p style="color:#334155;font-size:14px;line-height:1.6">${t.hello}</p>
      <p style="color:#334155;font-size:14px;line-height:1.6">${t.body}</p>
      <p style="text-align:center;margin:28px 0">
        <a href="${link}" style="background:#005f8f;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold;font-size:14px;display:inline-block">${t.button}</a>
      </p>
      <p style="color:#64748b;font-size:13px;line-height:1.6">${t.expire}<br>${t.ignore}</p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
      <p style="color:#94a3b8;font-size:12px;line-height:1.6">${t.alt}<br><a href="${link}" style="color:#005f8f;word-break:break-all">${link}</a></p>
    </div>
  </div>`;
  const text = `${t.hello}\n\n${t.body}\n\n${link}\n\n${t.expire}\n${t.ignore}`;
  return { subject: t.subject, html, text };
}
