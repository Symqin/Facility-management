import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { Alert, Field } from '../components/ui';
import { errorMessage } from '../utils/format';
import AuthShell from './AuthShell';

// Halaman "Lupa Password": pengguna memasukkan email, server mengirim link reset
export default function ForgotPassword() {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devInbox, setDevInbox] = useState(null); // diisi backend jika email ditampung Mailpit
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Bahasa dikirim agar email reset ditulis sesuai bahasa yang sedang dipakai
      const { data } = await api.post('/auth/forgot-password', { email, lang: i18n.language });
      setDevInbox(data.devInbox || null);
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title={t('forgot.title')} subtitle={sent ? '' : t('forgot.subtitle')}>
      {sent ? (
        <div className="d-grid gap-3">
          <div className="alert alert-success d-flex gap-2 mb-0 small" role="status">
            <Icon name="check" className="mt-1" />
            <div>
              <div className="fw-semibold">{t('forgot.sentTitle')}</div>
              <div className="mt-1">{t('forgot.sentText', { email })}</div>
            </div>
          </div>
          {devInbox && (
            <div className="alert alert-warning mb-0 small">
              <div className="fw-semibold">{t('forgot.devTitle')}</div>
              <div className="mt-1">{t('forgot.devText')}</div>
              <a
                href={devInbox}
                target="_blank"
                rel="noreferrer"
                className="btn btn-primary btn-sm mt-3 d-inline-flex align-items-center gap-1"
              >
                <Icon name="send" size={14} />
                {t('forgot.devOpen')}
              </a>
            </div>
          )}
          <p className="small text-body-secondary mb-0">{t('forgot.notReceived')}</p>
          <button type="button" className="btn btn-outline-secondary w-100" onClick={() => setSent(false)}>
            {t('forgot.tryAgain')}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="d-grid gap-3">
          <Alert>{error}</Alert>
          <Field label={t('field.email')}>
            <input
              type="email"
              className="form-control"
              required
              autoComplete="email"
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <button className="btn btn-primary w-100" disabled={loading}>
            {loading ? t('common.loading') : t('forgot.submit')}
          </button>
        </form>
      )}
      <p className="text-center small mt-4">
        <Link to="/login" className="d-inline-flex align-items-center gap-1 fw-medium text-decoration-none">
          <Icon name="left" size={16} />
          {t('forgot.backToLogin')}
        </Link>
      </p>
    </AuthShell>
  );
}
