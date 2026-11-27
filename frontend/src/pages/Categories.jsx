import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { Alert, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/format';

export default function Categories() {
  const { t } = useTranslation();
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    api.get('/categories').then(({ data }) => setItems(data));
  }, []);
  useEffect(load, [load]);

  async function remove(c) {
    if (!window.confirm(t('common.confirmDelete', { name: c.name_id }))) return;
    try {
      await api.delete(`/categories/${c.id}`);
      toast(t('common.deleted'));
      load();
    } catch (err) {
      toast(errorMessage(err, t), 'error');
    }
  }

  return (
    <>
      <PageHeader
        title={t('nav.categories')}
        subtitle={t('categories.subtitle')}
        actions={
          <button className="btn btn-primary d-inline-flex align-items-center gap-1" onClick={() => setEditing({})}>
            <Icon name="plus" size={16} />
            {t('categories.add')}
          </button>
        }
      />
      <div className="card shadow-sm overflow-hidden">
        {!items ? (
          <Spinner />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th className="ps-3">#</th>
                  <th>{t('categories.nameId')}</th>
                  <th>{t('categories.nameEn')}</th>
                  <th>{t('dashboard.reports')}</th>
                  <th className="text-end pe-3">{t('common.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td className="ps-3 text-body-tertiary">{c.id}</td>
                    <td className="fw-medium">{c.name_id}</td>
                    <td>{c.name_en}</td>
                    <td>{c.report_count}</td>
                    <td className="text-end text-nowrap pe-3">
                      <button className="btn btn-light btn-icon me-1" onClick={() => setEditing(c)} aria-label={t('common.edit')}>
                        <Icon name="edit" size={16} />
                      </button>
                      <button className="btn btn-light btn-icon text-danger" onClick={() => remove(c)} aria-label={t('common.delete')}>
                        <Icon name="trash" size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {editing && (
        <CategoryForm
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

function CategoryForm({ item, onClose, onSaved }) {
  const { t } = useTranslation();
  const toast = useToast();
  const isEdit = Boolean(item.id);
  const [form, setForm] = useState({ name_id: item.name_id || '', name_en: item.name_en || '' });
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    try {
      if (isEdit) await api.put(`/categories/${item.id}`, form);
      else await api.post('/categories', form);
      toast(t('common.saved'));
      onSaved();
    } catch (err) {
      setError(errorMessage(err, t));
    }
  }

  return (
    <Modal open title={isEdit ? t('categories.edit') : t('categories.add')} onClose={onClose}>
      <form onSubmit={submit} className="d-grid gap-3">
        <Alert>{error}</Alert>
        <Field label={t('categories.nameId')}>
          <input className="form-control" required value={form.name_id} onChange={(e) => setForm({ ...form, name_id: e.target.value })} />
        </Field>
        <Field label={t('categories.nameEn')}>
          <input className="form-control" required value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} />
        </Field>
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
