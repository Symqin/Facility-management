import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { Alert, EmptyState, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errorMessage, formatDate } from '../utils/format';

const ROLES = ['admin', 'petugas', 'pelapor'];
const ROLE_STYLE = {
  admin: 'bg-info-subtle text-info-emphasis',
  petugas: 'bg-primary-subtle text-primary-emphasis',
  pelapor: 'bg-secondary-subtle text-secondary-emphasis',
};

export default function Users() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { user: me } = useAuth();
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState({ q: '', role: '' });
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    const params = Object.fromEntries(Object.entries(filter).filter(([, v]) => v));
    api.get('/users', { params }).then(({ data }) => setItems(data));
  }, [filter]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  async function remove(u) {
    if (!window.confirm(t('common.confirmDelete', { name: u.name }))) return;
    try {
      await api.delete(`/users/${u.id}`);
      toast(t('common.deleted'));
      load();
    } catch (err) {
      toast(errorMessage(err, t), 'error');
    }
  }

  return (
    <>
      <PageHeader
        title={t('nav.users')}
        subtitle={t('users.subtitle')}
        actions={
          <button className="btn btn-primary d-inline-flex align-items-center gap-1" onClick={() => setEditing({})}>
            <Icon name="plus" size={16} />
            {t('users.add')}
          </button>
        }
      />

      <div className="card shadow-sm mb-4">
        <div className="card-body row g-3">
          <div className="col-sm-8">
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Icon name="search" size={16} className="text-body-tertiary" />
              </span>
              <input className="form-control" placeholder={t('users.search')} value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} />
            </div>
          </div>
          <div className="col-sm-4">
            <select className="form-select" value={filter.role} onChange={(e) => setFilter({ ...filter, role: e.target.value })} aria-label={t('field.role')}>
              <option value="">{t('users.allRoles')}</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`role.${r}`)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card shadow-sm overflow-hidden">
        {!items ? (
          <Spinner />
        ) : items.length === 0 ? (
          <EmptyState icon="users" message={t('common.noData')} />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th className="ps-3">{t('field.name')}</th>
                  <th>{t('field.email')}</th>
                  <th>{t('field.phone')}</th>
                  <th>{t('field.role')}</th>
                  <th>{t('dashboard.reports')}</th>
                  <th>{t('users.joined')}</th>
                  <th className="text-end pe-3">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((u) => (
                  <tr key={u.id}>
                    <td className="ps-3 fw-medium text-nowrap">{u.name}</td>
                    <td>{u.email}</td>
                    <td className="text-nowrap">{u.phone || '-'}</td>
                    <td>
                      <span className={`badge rounded-pill fw-medium ${ROLE_STYLE[u.role]}`}>{t(`role.${u.role}`)}</span>
                    </td>
                    <td>{u.report_count}</td>
                    <td className="text-nowrap">{formatDate(u.created_at, i18n.language)}</td>
                    <td className="text-end text-nowrap pe-3">
                      <button className="btn btn-light btn-icon me-1" onClick={() => setEditing(u)} aria-label={t('common.edit')}>
                        <Icon name="edit" size={16} />
                      </button>
                      {u.id !== me.id && (
                        <button className="btn btn-light btn-icon text-danger" onClick={() => remove(u)} aria-label={t('common.delete')}>
                          <Icon name="trash" size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <UserForm
          item={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </>
  );
}

function UserForm({ item, onClose, onSaved }) {
  const { t } = useTranslation();
  const toast = useToast();
  const isEdit = Boolean(item.id);
  const [form, setForm] = useState({
    name: item.name || '',
    email: item.email || '',
    phone: item.phone || '',
    role: item.role || 'pelapor',
    password: '',
  });
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    try {
      if (isEdit) await api.put(`/users/${item.id}`, form);
      else await api.post('/users', form);
      toast(t('common.saved'));
      onSaved();
    } catch (err) {
      setError(errorMessage(err, t));
    }
  }

  return (
    <Modal open title={isEdit ? t('users.edit') : t('users.add')} onClose={onClose}>
      <form onSubmit={submit} className="d-grid gap-3">
        <Alert>{error}</Alert>
        <Field label={t('field.name')}>
          <input className="form-control" required value={form.name} onChange={set('name')} />
        </Field>
        <div className="row g-3">
          <div className="col-6">
            <Field label={t('field.email')}>
              <input type="email" className="form-control" required value={form.email} onChange={set('email')} />
            </Field>
          </div>
          <div className="col-6">
            <Field label={t('field.phone')}>
              <input className="form-control" value={form.phone} onChange={set('phone')} />
            </Field>
          </div>
        </div>
        <div className="row g-3">
          <div className="col-6">
            <Field label={t('field.role')}>
              <select className="form-select" value={form.role} onChange={set('role')}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {t(`role.${r}`)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="col-6">
            <Field label={t('field.password')} hint={isEdit ? t('users.passwordHint') : undefined}>
              <input type="password" className="form-control" required={!isEdit} minLength={6} value={form.password} onChange={set('password')} autoComplete="new-password" />
            </Field>
          </div>
        </div>
        <div className="d-flex justify-content-end gap-2 pt-1">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button className="btn btn-primary">{t('common.save')}</button>
        </div>
      </form>
    </Modal>
  );
}
