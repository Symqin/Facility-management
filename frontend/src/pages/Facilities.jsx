import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { Alert, ConditionBadge, EmptyState, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { categoryName, errorMessage } from '../utils/format';
import { useLookups } from '../utils/useLookups';

const CONDITIONS = ['baik', 'rusak_ringan', 'rusak_berat'];
const EMPTY = { name: '', category_id: '', building_id: '', floor: '', room: '', condition: 'baik', description: '' };

export default function Facilities() {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { isAdmin, isStaff } = useAuth();
  const { categories, buildings } = useLookups();
  const [items, setItems] = useState(null);
  const [filter, setFilter] = useState({ q: '', category_id: '', building_id: '', condition: '' });
  const [editing, setEditing] = useState(null); // null = modal tertutup, {} = tambah, {id..} = ubah

  const load = useCallback(() => {
    const params = Object.fromEntries(Object.entries(filter).filter(([, v]) => v));
    api.get('/facilities', { params }).then(({ data }) => setItems(data));
  }, [filter]);

  useEffect(() => {
    const timer = setTimeout(load, 250); // debounce pencarian
    return () => clearTimeout(timer);
  }, [load]);

  async function remove(item) {
    if (!window.confirm(t('common.confirmDelete', { name: item.name }))) return;
    try {
      await api.delete(`/facilities/${item.id}`);
      toast(t('common.deleted'));
      load();
    } catch (err) {
      toast(errorMessage(err, t), 'error');
    }
  }

  const setF = (key) => (e) => setFilter({ ...filter, [key]: e.target.value });

  return (
    <>
      <PageHeader
        title={t('nav.facilities')}
        subtitle={t('facilities.subtitle')}
        actions={
          isAdmin && (
            <button className="btn btn-primary d-inline-flex align-items-center gap-1" onClick={() => setEditing({})}>
              <Icon name="plus" size={16} />
              {t('facilities.add')}
            </button>
          )
        }
      />

      <div className="card shadow-sm mb-4">
        <div className="card-body row g-3">
          <div className="col-sm-6 col-lg-3">
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Icon name="search" size={16} className="text-body-tertiary" />
              </span>
              <input className="form-control" placeholder={t('facilities.search')} value={filter.q} onChange={setF('q')} />
            </div>
          </div>
          <div className="col-sm-6 col-lg-3">
            <select className="form-select" value={filter.category_id} onChange={setF('category_id')} aria-label={t('field.category')}>
              <option value="">{t('reports.allCategories')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {categoryName(c, i18n.language, '')}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-6 col-lg-3">
            <select className="form-select" value={filter.building_id} onChange={setF('building_id')} aria-label={t('field.building')}>
              <option value="">{t('reports.allBuildings')}</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} – {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-6 col-lg-3">
            <select className="form-select" value={filter.condition} onChange={setF('condition')} aria-label={t('field.condition')}>
              <option value="">{t('facilities.allConditions')}</option>
              {CONDITIONS.map((c) => (
                <option key={c} value={c}>
                  {t(`condition.${c}`)}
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
          <EmptyState icon="box" message={t('common.noData')} />
        ) : (
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th className="ps-3">{t('field.name')}</th>
                  <th>{t('field.category')}</th>
                  <th>{t('field.building')}</th>
                  <th>{t('field.floor')}</th>
                  <th>{t('field.room')}</th>
                  <th>{t('field.condition')}</th>
                  {isStaff && <th className="text-end pe-3">{t('common.actions')}</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((f) => (
                  <tr key={f.id}>
                    <td className="ps-3 fw-medium">{f.name}</td>
                    <td className="text-nowrap">{categoryName(f, i18n.language)}</td>
                    <td className="text-nowrap">{f.building_code}</td>
                    <td>{f.floor}</td>
                    <td>{f.room}</td>
                    <td>
                      <ConditionBadge condition={f.condition} />
                    </td>
                    {isStaff && (
                      <td className="text-end text-nowrap pe-3">
                        <button className="btn btn-light btn-icon me-1" onClick={() => setEditing(f)} aria-label={t('common.edit')}>
                          <Icon name="edit" size={16} />
                        </button>
                        {isAdmin && (
                          <button className="btn btn-light btn-icon text-danger" onClick={() => remove(f)} aria-label={t('common.delete')}>
                            <Icon name="trash" size={16} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <FacilityForm
          item={editing}
          categories={categories}
          buildings={buildings}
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

function FacilityForm({ item, categories, buildings, onClose, onSaved }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const isEdit = Boolean(item.id);
  const [form, setForm] = useState(() =>
    isEdit
      ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, item[k] == null ? '' : String(item[k])]))
      : EMPTY
  );
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const building = buildings.find((b) => String(b.id) === form.building_id);

  async function submit(e) {
    e.preventDefault();
    try {
      if (isEdit) await api.put(`/facilities/${item.id}`, form);
      else await api.post('/facilities', form);
      toast(t('common.saved'));
      onSaved();
    } catch (err) {
      setError(errorMessage(err, t));
    }
  }

  return (
    <Modal open title={isEdit ? t('facilities.edit') : t('facilities.add')} onClose={onClose}>
      <form onSubmit={submit} className="d-grid gap-3">
        <Alert>{error}</Alert>
        <Field label={t('field.name')}>
          <input className="form-control" required value={form.name} onChange={set('name')} />
        </Field>
        <div className="row g-3">
          <div className="col-6">
            <Field label={t('field.category')}>
              <select className="form-select" required value={form.category_id} onChange={set('category_id')}>
                <option value="">{t('common.choose')}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {categoryName(c, i18n.language, '')}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="col-6">
            <Field label={t('field.condition')}>
              <select className="form-select" value={form.condition} onChange={set('condition')}>
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {t(`condition.${c}`)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        <div className="row g-3">
          <div className="col-4">
            <Field label={t('field.building')}>
              <select className="form-select" required value={form.building_id} onChange={set('building_id')}>
                <option value="">{t('common.choose')}</option>
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="col-4">
            <Field label={t('field.floor')}>
              <select className="form-select" required value={form.floor} onChange={set('floor')} disabled={!building}>
                <option value="">-</option>
                {Array.from({ length: building?.floors || 0 }, (_, i) => String(i + 1)).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="col-4">
            <Field label={t('field.room')}>
              <input className="form-control" required value={form.room} onChange={set('room')} />
            </Field>
          </div>
        </div>
        <Field label={t('field.description')}>
          <textarea className="form-control" rows={2} value={form.description} onChange={set('description')} />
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
