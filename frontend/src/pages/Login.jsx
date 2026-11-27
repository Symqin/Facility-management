import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import { Alert, Field } from '../components/ui';
import { errorMessage } from '../utils/format';
import AuthShell from './AuthShell';

const DEMO = [
  { role: 'admin', email: 'admin@fst.uinjkt.test', password: 'admin123' },
  { role: 'petugas', email: 'petugas@fst.uinjkt.test', password: 'petugas123' },
  { role: 'pelapor', email: 'pelapor@fst.uinjkt.test', password: 'pelapor123' },
];

export default function Login() {
  const { t } = useTranslation();
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.email, form.password);
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      <form onSubmit={handleSubmit} className="d-grid gap-3">
        <Alert>{error}</Alert>
        <Field label={t('field.email')}>
          <input
            type="email"
            className="form-control"
            required
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <div>
          <div className="d-flex align-items-center justify-content-between mb-2">
            <label htmlFor="password" className="form-label fw-medium small mb-0">
              {t('field.password')}
            </label>
            <Link to="/forgot-password" className="small fw-medium text-decoration-none">
              {t('auth.forgot')}
            </Link>
          </div>
          <input
            id="password"
            type="password"
            className="form-control"
            required
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>
        <button className="btn btn-primary w-100" disabled={loading}>
          {loading ? t('common.loading') : t('auth.login')}
        </button>
      </form>

      <p className="text-center small text-body-secondary mt-4">
        {t('auth.noAccount')}{' '}
        <Link to="/register" className="fw-medium text-decoration-none">
          {t('auth.register')}
        </Link>
      </p>

      <div className="border border-dashed rounded-3 p-3 mt-4" style={{ borderStyle: 'dashed' }}>
        <p className="text-uppercase fw-semibold text-body-secondary small mb-2">{t('auth.demo')}</p>
        <div className="row g-2">
          {DEMO.map((d) => (
            <div key={d.role} className="col-4">
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm w-100"
                onClick={() => setForm({ email: d.email, password: d.password })}
              >
                {t(`role.${d.role}`)}
              </button>
            </div>
          ))}
        </div>
      </div>
    </AuthShell>
  );
}
