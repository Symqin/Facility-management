import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { Alert, EmptyState, Field, MapEmbed, mapsLink, Modal, PageHeader, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { errorMessage } from '../utils/format';

const EMPTY = { code: '', name: '', floors: '1', latitude: '', longitude: '', description: '' };

export default function Buildings() {
  const { t } = useTranslation();
  const toast = useToast();
  const { isAdmin } = useAuth();
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null);

  const load = useCallback(() => {
    api.get('/buildings').then(({ data }) => setItems(data));
  }, []);
  useEffect(load, [load]);

  async function remove(b) {
    if (!window.confirm(t('common.confirmDelete', { name: b.name }))) return;
    try {
      await api.delete(`/buildings/${b.id}`);
      toast(t('common.deleted'));
      load();
    } catch (err) {
      toast(errorMessage(err, t), 'error');
    }
  }

  return (
    <>
      <PageHeader
        title={t('nav.buildings')}
        subtitle={t('buildings.subtitle')}
        actions={
          isAdmin && (
            <button className="btn btn-primary d-inline-flex align-items-center gap-1" onClick={() => setEditing({})}>
              <Icon name="plus" size={16} />
              {t('buildings.add')}
            </button>
          )
        }
      />

      {!items ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState icon="building" message={t('common.noData')} />
      ) : (
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-4">
          {items.map((b) => (
            <div key={b.id} className="col">
              <div className="card shadow-sm h-100 overflow-hidden">
                <MapEmbed lat={b.latitude} lng={b.longitude} title={b.name} height={176} className="rounded-0" />
                <div className="card-body d-flex flex-column">
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <div>
                      <span className="badge bg-primary-subtle text-primary-emphasis">{b.code}</span>
                      <h2 className="h6 fw-semibold mt-2 mb-1">{b.name}</h2>
                    </div>
                    {isAdmin && (
                      <div className="d-flex flex-shrink-0">
                        <button className="btn btn-light btn-icon me-1" onClick={() => setEditing(b)} aria-label={t('common.edit')}>
                          <Icon name="edit" size={16} />
                        </button>
                        <button className="btn btn-light btn-icon text-danger" onClick={() => remove(b)} aria-label={t('common.delete')}>
                          <Icon name="trash" size={16} />
                        </button>
                      </div>
                    )}
                  </div>
                  {b.description && <p className="small text-body-secondary mb-0">{b.description}</p>}
                  <div className="row g-2 text-center mt-auto pt-3">
                    {[
                      [b.floors, t('buildings.floors')],
                      [b.facility_count, t('nav.facilities')],
                      [b.report_count, t('dashboard.reports')],
                    ].map(([value, label]) => (
                      <div key={label} className="col-4">
                        <div className="bg-body-tertiary rounded-3 py-2">
                          <div className="fw-bold">{value}</div>
                          <div className="text-body-secondary" style={{ fontSize: '0.75rem' }}>
                            {label}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {b.latitude != null && (
                    <a href={mapsLink(b.latitude, b.longitude)} target="_blank" rel="noreferrer" className="small fw-medium text-decoration-none d-inline-flex align-items-center gap-1 mt-3">
                      <Icon name="pin" size={16} />
                      {t('map.open')}
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <BuildingForm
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

function BuildingForm({ item, onClose, onSaved }) {
  const { t } = useTranslation();
  const toast = useToast();
  const isEdit = Boolean(item.id);
  const [form, setForm] = useState(() =>
    isEdit ? Object.fromEntries(Object.keys(EMPTY).map((k) => [k, item[k] == null ? '' : String(item[k])])) : EMPTY
  );
  const [error, setError] = useState('');
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const lat = parseFloat(form.latitude);
  const lng = parseFloat(form.longitude);
  const hasCoords = !Number.isNaN(lat) && !Number.isNaN(lng);

  async function submit(e) {
    e.preventDefault();
    try {
      if (isEdit) await api.put(`/buildings/${item.id}`, form);
      else await api.post('/buildings', form);
      toast(t('common.saved'));
      onSaved();
    } catch (err) {
      setError(errorMessage(err, t));
    }
  }

  return (
    <Modal open title={isEdit ? t('buildings.edit') : t('buildings.add')} onClose={onClose} size="modal-lg">
      <form onSubmit={submit} className="d-grid gap-3">
        <Alert>{error}</Alert>
        <div className="row g-3">
          <div className="col-4">
            <Field label={t('field.code')}>
              <input className="form-control text-uppercase" required value={form.code} onChange={set('code')} placeholder="PLT" />
            </Field>
          </div>
          <div className="col-8">
            <Field label={t('field.name')}>
              <input className="form-control" required value={form.name} onChange={set('name')} />
            </Field>
          </div>
        </div>
        <div className="row g-3">
          <div className="col-4">
            <Field label={t('buildings.floors')}>
              <input type="number" min="1" max="50" className="form-control" required value={form.floors} onChange={set('floors')} />
            </Field>
          </div>
          <div className="col-4">
            <Field label="Latitude">
              <input type="number" step="any" className="form-control" value={form.latitude} onChange={set('latitude')} placeholder="-6.30" />
            </Field>
          </div>
          <div className="col-4">
            <Field label="Longitude">
              <input type="number" step="any" className="form-control" value={form.longitude} onChange={set('longitude')} placeholder="106.75" />
            </Field>
          </div>
        </div>
        <p className="form-text mb-0">{t('buildings.coordHint')}</p>
        {hasCoords && <MapEmbed lat={lat} lng={lng} height={192} />}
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
