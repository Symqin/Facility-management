import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { Alert, Field, Spinner } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/format';
import AuthShell from './AuthShell';

// Halaman reset password, dibuka dari link di email: /reset-password?token=...
export default function ResetPassword() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [state, setState] = useState('checking'); // checking | valid | invalid
  const [email, setEmail] = useState('');
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Cek dulu apakah link masih berlaku sebelum menampilkan form
  useEffect(() => {
    if (!token) return setState('invalid');
    api
      .post('/auth/reset-password/verify', { token })
      .then(({ data }) => {
        setEmail(data.email);
        setState('valid');
      })
      .catch(() => setState('invalid'));
  }, [token]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError(t('errors.PASSWORD_SHORT'));
    if (form.password !== form.confirm) return setError(t('errors.PASSWORD_MISMATCH'));
    setSaving(true);
    try {
      await api.post('/auth/reset-password', { token, password: form.password });
      toast(t('reset.success'));
      navigate('/login', { replace: true });
    } catch (err) {
      if (err.response?.data?.code === 'RESET_TOKEN_INVALID') setState('invalid');
      else setError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  }

  if (state === 'checking') {
    return (
      <AuthShell title={t('reset.title')} subtitle="">
        <Spinner />
      </AuthShell>
    );
  }

  if (state === 'invalid') {
    return (
      <AuthShell title={t('reset.invalidTitle')} subtitle="">
        <div className="alert alert-danger d-flex gap-2 small" role="alert">
          <Icon name="x" className="mt-1" />
          <div>{t('reset.invalidText')}</div>
        </div>
        <Link to="/forgot-password" className="btn btn-primary w-100 mt-2">
          {t('reset.requestNew')}
        </Link>
        <p className="text-center small mt-4">
          <Link to="/login" className="fw-medium text-decoration-none">
            {t('forgot.backToLogin')}
          </Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('reset.title')} subtitle={t('reset.subtitle', { email })}>
      <form onSubmit={handleSubmit} className="d-grid gap-3">
        <Alert>{error}</Alert>
        <Field label={t('profile.newPassword')} hint={t('reset.hint')}>
          <input
            type="password"
            className="form-control"
            required
            minLength={6}
            autoFocus
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <Field label={t('field.confirmPassword')}>
          <input
            type="password"
            className="form-control"
            required
            autoComplete="new-password"
            value={form.confirm}
            onChange={(e) => setForm({ ...form, confirm: e.target.value })}
          />
        </Field>
        <button className="btn btn-primary w-100" disabled={saving}>
          {saving ? t('common.saving') : t('reset.submit')}
        </button>
      </form>
    </AuthShell>
  );
}
