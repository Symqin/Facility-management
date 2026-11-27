import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { EmptyState, PageHeader, Pagination, Spinner, StatusBadge } from '../components/ui';
import { categoryName, formatDate, locationText, photoUrl } from '../utils/format';
import { useLookups } from '../utils/useLookups';

const FILTER_KEYS = ['q', 'category_id', 'building_id', 'status', 'date_from', 'date_to', 'sort'];
const STATUSES = ['menunggu', 'diproses', 'selesai', 'ditolak'];

// Halaman daftar laporan. Prop "mine" = riwayat laporan milik user yang login.
export default function Reports({ mine = false }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { categories, buildings } = useLookups();
  const [searchParams, setSearchParams] = useSearchParams();
  const [result, setResult] = useState(null);

  // Filter disimpan di URL (?status=menunggu&page=2) agar bisa di-bookmark / dibagikan
  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, searchParams.get(k) || '']));
  const page = Number(searchParams.get('page') || 1);
  const [draft, setDraft] = useState(filters);

  useEffect(() => {
    setResult(null);
    const params = { page, limit: 10, ...(mine ? { mine: 1 } : {}) };
    FILTER_KEYS.forEach((k) => filters[k] && (params[k] = filters[k]));
    api.get('/reports', { params }).then(({ data }) => setResult(data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString(), mine]);

  function apply(next, newPage = 1) {
    const params = {};
    Object.entries(next).forEach(([k, v]) => v && (params[k] = v));
    if (newPage > 1) params.page = newPage;
    setSearchParams(params);
  }

  function handleSubmit(e) {
    e.preventDefault();
    apply(draft);
  }

  function reset() {
    const empty = Object.fromEntries(FILTER_KEYS.map((k) => [k, '']));
    setDraft(empty);
    apply(empty);
  }

  const setD = (key) => (e) => setDraft({ ...draft, [key]: e.target.value });
  const hasFilter = FILTER_KEYS.some((k) => filters[k]);

  return (
    <>
      <PageHeader
        title={mine ? t('nav.myReports') : t('nav.reports')}
        subtitle={mine ? t('reports.mySubtitle') : t('reports.subtitle')}
        actions={
          <Link to="/reports/new" className="btn btn-primary d-inline-flex align-items-center gap-1">
            <Icon name="plus" size={16} />
            {t('nav.newReport')}
          </Link>
        }
      />

      <form onSubmit={handleSubmit} className="card shadow-sm mb-4">
        <div className="card-body row g-3">
          <div className="col-md-6">
            <div className="input-group">
              <span className="input-group-text bg-white">
                <Icon name="search" size={16} className="text-body-tertiary" />
              </span>
              <input className="form-control" placeholder={t('reports.searchPlaceholder')} value={draft.q} onChange={setD('q')} />
            </div>
          </div>
          <div className="col-sm-6 col-md-3">
            <select className="form-select" value={draft.category_id} onChange={setD('category_id')} aria-label={t('field.category')}>
              <option value="">{t('reports.allCategories')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {categoryName(c, i18n.language, '')}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-6 col-md-3">
            <select className="form-select" value={draft.building_id} onChange={setD('building_id')} aria-label={t('field.building')}>
              <option value="">{t('reports.allBuildings')}</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} – {b.name}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-6 col-md-3">
            <select className="form-select" value={draft.status} onChange={setD('status')} aria-label={t('field.status')}>
              <option value="">{t('reports.allStatuses')}</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t(`status.${s}`)}
                </option>
              ))}
            </select>
          </div>
          <div className="col-sm-6 col-md-3">
            <div className="input-group">
              <span className="input-group-text">{t('reports.from')}</span>
              <input type="date" className="form-control" value={draft.date_from} onChange={setD('date_from')} />
            </div>
          </div>
          <div className="col-sm-6 col-md-3">
            <div className="input-group">
              <span className="input-group-text">{t('reports.to')}</span>
              <input type="date" className="form-control" value={draft.date_to} onChange={setD('date_to')} />
            </div>
          </div>
          <div className="col-sm-6 col-md-3">
            <select className="form-select" value={draft.sort} onChange={setD('sort')} aria-label={t('reports.sort')}>
              <option value="">{t('reports.newest')}</option>
              <option value="oldest">{t('reports.oldest')}</option>
            </select>
          </div>
          <div className="col-12 d-flex gap-2 justify-content-md-end">
            {hasFilter && (
              <button type="button" className="btn btn-light" onClick={reset}>
                {t('common.reset')}
              </button>
            )}
            <button className="btn btn-primary d-inline-flex align-items-center gap-1">
              <Icon name="search" size={16} />
              {t('common.search')}
            </button>
          </div>
        </div>
      </form>

      <div className="card shadow-sm overflow-hidden">
        {!result ? (
          <Spinner />
        ) : result.data.length === 0 ? (
          <EmptyState message={hasFilter ? t('reports.noMatch') : t('reports.empty')} />
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th className="ps-3">{t('reports.report')}</th>
                    <th>{t('field.category')}</th>
                    <th>{t('field.location')}</th>
                    {!mine && <th>{t('reports.reporter')}</th>}
                    <th>{t('field.date')}</th>
                    <th className="pe-3">{t('field.status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((r) => (
                    <tr key={r.id} className="cursor-pointer" onClick={() => navigate(`/reports/${r.id}`)}>
                      <td className="ps-3">
                        <div className="d-flex align-items-center gap-3">
                          {r.photo ? (
                            <img src={photoUrl(r.photo)} alt="" className="thumb rounded-3" />
                          ) : (
                            <span className="thumb rounded-3 bg-body-tertiary d-flex align-items-center justify-content-center">
                              <Icon name="image" className="text-body-tertiary" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <Link
                              to={`/reports/${r.id}`}
                              className="d-block text-truncate fw-medium text-body text-decoration-none"
                              style={{ maxWidth: 280 }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {r.title}
                            </Link>
                            <small className="text-body-tertiary">#{r.id}</small>
                          </div>
                        </div>
                      </td>
                      <td className="text-nowrap">{categoryName(r, i18n.language)}</td>
                      <td className="text-nowrap text-body-secondary">{locationText(r, t)}</td>
                      {!mine && <td className="text-nowrap">{r.reporter_name}</td>}
                      <td className="text-nowrap text-body-secondary">{formatDate(r.created_at, i18n.language)}</td>
                      <td className="pe-3">
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination {...result.pagination} onChange={(p) => apply(filters, p)} />
          </>
        )}
      </div>
    </>
  );
}
