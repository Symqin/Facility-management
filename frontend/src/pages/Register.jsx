import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Alert, Field } from '../components/ui';
import { errorMessage } from '../utils/format';
import AuthShell from './AuthShell';

export default function Register() {
  const { t } = useTranslation();
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) return setError(t('errors.PASSWORD_SHORT'));
    if (form.password !== form.confirm) return setError(t('errors.PASSWORD_MISMATCH'));
    setLoading(true);
    try {
      const { confirm, ...payload } = form;
      await register(payload);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')}>
      <form onSubmit={handleSubmit} className="d-grid gap-3">
        <Alert>{error}</Alert>
        <Field label={t('field.name')}>
          <input className="form-control" required value={form.name} onChange={set('name')} autoComplete="name" />
        </Field>
        <Field label={t('field.email')}>
          <input type="email" className="form-control" required value={form.email} onChange={set('email')} autoComplete="email" />
        </Field>
        <Field label={t('field.phone')}>
          <input className="form-control" value={form.phone} onChange={set('phone')} autoComplete="tel" />
        </Field>
        <div className="row g-3">
          <div className="col-6">
            <Field label={t('field.password')}>
              <input type="password" className="form-control" required value={form.password} onChange={set('password')} autoComplete="new-password" />
            </Field>
          </div>
          <div className="col-6">
            <Field label={t('field.confirmPassword')}>
              <input type="password" className="form-control" required value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
            </Field>
          </div>
        </div>
        <button className="btn btn-primary w-100" disabled={loading}>
          {loading ? t('common.loading') : t('auth.register')}
        </button>
      </form>
      <p className="text-center small text-body-secondary mt-4">
        {t('auth.haveAccount')}{' '}
        <Link to="/login" className="fw-medium text-decoration-none">
          {t('auth.login')}
        </Link>
      </p>
    </AuthShell>
  );
}
