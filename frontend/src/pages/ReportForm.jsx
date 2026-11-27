import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { Alert, Field, PageHeader, Spinner } from '../components/ui';
import { useToast } from '../context/ToastContext';
import { categoryName, errorMessage, photoUrl } from '../utils/format';
import { useLookups } from '../utils/useLookups';

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED = ['image/jpeg', 'image/png'];

const EMPTY = { title: '', description: '', category_id: '', building_id: '', floor: '', room: '', facility_id: '' };

// Form buat / ubah laporan (dipakai di /reports/new dan /reports/:id/edit)
export default function ReportForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const { categories, buildings } = useLookups();
  const [facilities, setFacilities] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  // Mode edit: ambil data laporan lama
  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/reports/${id}`)
      .then(({ data }) => {
        setForm({
          title: data.title,
          description: data.description,
          category_id: String(data.category_id),
          building_id: String(data.building_id),
          floor: data.floor,
          room: data.room,
          facility_id: data.facility_id ? String(data.facility_id) : '',
        });
        setPreview(photoUrl(data.photo));
      })
      .catch((err) => setError(errorMessage(err, t)))
      .finally(() => setLoading(false));
  }, [id, isEdit, t]);

  // Daftar fasilitas mengikuti gedung yang dipilih
  useEffect(() => {
    if (!form.building_id) return setFacilities([]);
    api.get('/facilities', { params: { building_id: form.building_id } }).then(({ data }) => setFacilities(data));
  }, [form.building_id]);

  // Bersihkan object URL preview foto ketika diganti
  useEffect(() => () => preview?.startsWith('blob:') && URL.revokeObjectURL(preview), [preview]);

  const building = buildings.find((b) => String(b.id) === form.building_id);
  const floors = useMemo(() => Array.from({ length: building?.floors || 0 }, (_, i) => String(i + 1)), [building]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  function changeBuilding(e) {
    setForm((f) => ({ ...f, building_id: e.target.value, floor: '', room: '', facility_id: '' }));
  }

  // Memilih fasilitas otomatis mengisi kategori, lantai, dan ruangan
  function changeFacility(e) {
    const fac = facilities.find((f) => String(f.id) === e.target.value);
    setForm((f) =>
      fac
        ? { ...f, facility_id: String(fac.id), category_id: String(fac.category_id), floor: fac.floor, room: fac.room }
        : { ...f, facility_id: '' }
    );
  }

  function changePhoto(e) {
    const file = e.target.files[0];
    setError('');
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      e.target.value = '';
      return setError(t('errors.INVALID_FILE_TYPE'));
    }
    if (file.size > MAX_SIZE) {
      e.target.value = '';
      return setError(t('errors.FILE_TOO_LARGE'));
    }
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!isEdit && !photo) return setError(t('errors.PHOTO_REQUIRED'));

    // Kirim sebagai multipart/form-data karena menyertakan file foto
    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => body.append(k, v));
    if (photo) body.append('photo', photo);

    setSaving(true);
    try {
      const { data } = isEdit ? await api.put(`/reports/${id}`, body) : await api.post('/reports', body);
      toast(isEdit ? t('reports.updated') : t('reports.created'));
      navigate(`/reports/${data.id}`);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner />;

  return (
    <>
      <PageHeader title={isEdit ? t('reports.editTitle') : t('nav.newReport')} subtitle={t('reports.formSubtitle')} />

      <form onSubmit={handleSubmit} className="row g-4">
        <div className="col-lg-8">
          <div className="card shadow-sm">
            <div className="card-body d-grid gap-3">
              <Alert>{error}</Alert>

              <Field label={t('field.title')}>
                <input className="form-control" required maxLength={150} value={form.title} onChange={set('title')} placeholder={t('reports.titlePlaceholder')} />
              </Field>

              <Field label={t('field.description')}>
                <textarea className="form-control" rows={5} required value={form.description} onChange={set('description')} placeholder={t('reports.descPlaceholder')} />
              </Field>

              <fieldset>
                <legend className="fs-6 fw-semibold d-flex align-items-center gap-2 mb-2">
                  <Icon name="pin" size={16} className="text-primary" />
                  {t('field.location')}
                </legend>
                <div className="row g-3">
                  <div className="col-sm-4">
                    <Field label={t('field.building')}>
                      <select className="form-select" required value={form.building_id} onChange={changeBuilding}>
                        <option value="">{t('common.choose')}</option>
                        {buildings.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.code} – {b.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <div className="col-sm-4">
                    <Field label={t('field.floor')}>
                      <select className="form-select" required value={form.floor} onChange={set('floor')} disabled={!building}>
                        <option value="">{t('common.choose')}</option>
                        {floors.map((f) => (
                          <option key={f} value={f}>
                            {t('common.floor')} {f}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <div className="col-sm-4">
                    <Field label={t('field.room')}>
                      <input className="form-control" required value={form.room} onChange={set('room')} placeholder="Lab Kimia" />
                    </Field>
                  </div>
                </div>
              </fieldset>

              <div className="row g-3">
                <div className="col-sm-6">
                  <Field label={t('field.facility')} hint={t('reports.facilityHint')}>
                    <select className="form-select" value={form.facility_id} onChange={changeFacility} disabled={!building}>
                      <option value="">{t('reports.noFacility')}</option>
                      {facilities.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} ({t('common.floorShort')} {f.floor} · {f.room})
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="col-sm-6">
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
              </div>
            </div>
          </div>
        </div>

        <div className="col-lg-4 d-flex flex-column gap-3">
          <div className="card shadow-sm">
            <div className="card-body">
              <p className="form-label fw-medium small">{t('field.photo')}</p>
              <label className="upload-box rounded-3 d-flex flex-column align-items-center justify-content-center overflow-hidden text-center w-100">
                {preview ? (
                  <img src={preview} alt="preview" className="w-100 object-fit-cover" style={{ maxHeight: 290 }} />
                ) : (
                  <span className="d-flex flex-column align-items-center gap-2 px-3 py-5 small text-body-secondary">
                    <Icon name="image" size={40} className="opacity-25" />
                    {t('reports.choosePhoto')}
                  </span>
                )}
                <input type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="visually-hidden" onChange={changePhoto} />
              </label>
              <p className="form-text mb-0">{t('reports.photoHint')}</p>
            </div>
          </div>

          <div className="d-flex gap-2">
            <button type="button" className="btn btn-outline-secondary flex-fill" onClick={() => navigate(-1)}>
              {t('common.cancel')}
            </button>
            <button className="btn btn-primary flex-fill" disabled={saving}>
              {saving ? t('common.saving') : isEdit ? t('common.save') : t('reports.submit')}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
