import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Field, PageHeader } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errorMessage, formatDate } from '../utils/format';

export default function Profile() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', current_password: '', new_password: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await updateProfile(form);
      setForm((f) => ({ ...f, current_password: '', new_password: '' }));
      toast(t('common.saved'));
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader title={t('nav.profile')} subtitle={t('profile.subtitle')} />
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card shadow-sm h-100">
            <div className="card-body d-flex flex-column align-items-center text-center py-4">
              <span
                className="rounded-circle bg-primary-subtle text-primary-emphasis fw-bold d-flex align-items-center justify-content-center fs-2"
                style={{ width: 80, height: 80 }}
              >
                {user.name.charAt(0).toUpperCase()}
              </span>
              <h2 className="h5 fw-semibold mt-3 mb-1">{user.name}</h2>
              <p className="small text-body-secondary mb-2">{user.email}</p>
              <span className="badge rounded-pill bg-primary-subtle text-primary-emphasis">{t(`role.${user.role}`)}</span>
              <small className="text-body-tertiary mt-3">{t('profile.memberSince', { date: formatDate(user.created_at, i18n.language) })}</small>
            </div>
          </div>
        </div>

        <div className="col-lg-8">
          <form onSubmit={submit} className="card shadow-sm">
            <div className="card-body d-grid gap-3">
              <Alert>{error}</Alert>
              <div className="row g-3">
                <div className="col-sm-6">
                  <Field label={t('field.name')}>
                    <input className="form-control" required value={form.name} onChange={set('name')} />
                  </Field>
                </div>
                <div className="col-sm-6">
                  <Field label={t('field.phone')}>
                    <input className="form-control" value={form.phone} onChange={set('phone')} />
                  </Field>
                </div>
              </div>
              <div className="border-top pt-3">
                <h3 className="h6 fw-semibold mb-3">{t('profile.changePassword')}</h3>
                <div className="row g-3">
                  <div className="col-sm-6">
                    <Field label={t('profile.currentPassword')}>
                      <input type="password" className="form-control" value={form.current_password} onChange={set('current_password')} autoComplete="current-password" />
                    </Field>
                  </div>
                  <div className="col-sm-6">
                    <Field label={t('profile.newPassword')} hint={t('profile.passwordHint')}>
                      <input type="password" className="form-control" minLength={6} value={form.new_password} onChange={set('new_password')} autoComplete="new-password" />
                    </Field>
                  </div>
                </div>
              </div>
              <div className="d-flex justify-content-end">
                <button className="btn btn-primary" disabled={saving}>
                  {saving ? t('common.saving') : t('common.save')}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
