import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from 'recharts';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/Icon';
import { PageHeader, Spinner, StatusBadge, STATUS_COLORS, StarRating, EmptyState } from '../components/ui';
import { formatDate, formatMonth } from '../utils/format';

// Kartu angka: titik warna status + label kecil, lalu angka besar
function StatCard({ label, value, color }) {
  return (
    <div className="card shadow-sm h-100">
      <div className="card-body">
        <div className="d-flex align-items-center gap-2 mb-2">
          <span className="stat-dot" style={{ background: color }} />
          <span className="eyebrow">{label}</span>
        </div>
        <div className="stat-value">{value}</div>
      </div>
    </div>
  );
}

function ChartCard({ title, children, className = '' }) {
  return (
    <div className={`card shadow-sm h-100 ${className}`}>
      <div className="card-body">
        <h2 className="h6 fw-semibold mb-3">{title}</h2>
        {children}
      </div>
    </div>
  );
}

const PRIMARY = '#005f8f';
const tooltipStyle = { borderRadius: 8, border: '1px solid #dee2e6', fontSize: 13 };

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const { user, isStaff } = useAuth();
  const [stats, setStats] = useState(null);
  const lang = i18n.language;

  useEffect(() => {
    api.get('/stats').then(({ data }) => setStats(data));
  }, []);

  if (!stats) return <Spinner />;

  const statusData = Object.entries(stats.status)
    .map(([key, value]) => ({ key, name: t(`status.${key}`), value }))
    .filter((d) => d.value > 0);
  const categoryData = stats.byCategory.map((c) => ({
    name: lang === 'en' ? c.name_en : c.name_id,
    total: c.total,
  }));
  const monthlyData = stats.monthly.map((m) => ({ name: formatMonth(m.month, lang), total: m.total }));
  const buildingData = stats.byBuilding.map((b) => ({ name: b.code, full: b.name, total: b.total }));
  const maxBuilding = Math.max(...buildingData.map((x) => x.total), 1);

  return (
    <>
      <PageHeader
        title={t('dashboard.greeting', { name: user.name.split(' ')[0] })}
        subtitle={`${formatDate(new Date(), lang)} · ${isStaff ? t('dashboard.subtitleStaff') : t('dashboard.subtitleUser')}`}
        actions={
          <Link to="/reports/new" className="btn btn-primary d-inline-flex align-items-center gap-1">
            <Icon name="plus" size={16} />
            {t('nav.newReport')}
          </Link>
        }
      />

      <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3">
        <div className="col">
          <StatCard label={t('dashboard.total')} value={stats.total} color="#0b2f4a" />
        </div>
        <div className="col">
          <StatCard label={t('status.menunggu')} value={stats.status.menunggu} color={STATUS_COLORS.menunggu} />
        </div>
        <div className="col">
          <StatCard label={t('status.diproses')} value={stats.status.diproses} color={STATUS_COLORS.diproses} />
        </div>
        <div className="col">
          <StatCard label={t('status.selesai')} value={stats.status.selesai} color={STATUS_COLORS.selesai} />
        </div>
        <div className="col">
          <StatCard label={t('status.ditolak')} value={stats.status.ditolak} color={STATUS_COLORS.ditolak} />
        </div>
      </div>

      <div className="row g-4 mt-0">
        <div className="col-lg-8">
          <ChartCard title={t('dashboard.byCategory')}>
            <div style={{ height: 288 }}>
              <ResponsiveContainer>
                <BarChart data={categoryData} margin={{ left: -20, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9ecef" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-30} textAnchor="end" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f1f3f5' }} />
                  <Bar dataKey="total" name={t('dashboard.reports')} fill={PRIMARY} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="col-lg-4">
          <ChartCard title={t('dashboard.byStatus')}>
            {statusData.length === 0 ? (
              <EmptyState message={t('dashboard.noData')} />
            ) : (
              <>
                <div style={{ height: 208 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={2}>
                        {statusData.map((d) => (
                          <Cell key={d.key} fill={STATUS_COLORS[d.key]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="row row-cols-2 g-2 small mt-1">
                  {statusData.map((d) => (
                    <div key={d.key} className="col d-flex align-items-center gap-2">
                      <span className="rounded-circle" style={{ width: 10, height: 10, background: STATUS_COLORS[d.key] }} />
                      <span className="text-body-secondary">{d.name}</span>
                      <span className="ms-auto fw-semibold">{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </ChartCard>
        </div>

        <div className="col-lg-8">
          <ChartCard title={t('dashboard.monthly')}>
            <div style={{ height: 240 }}>
              <ResponsiveContainer>
                <AreaChart data={monthlyData} margin={{ left: -20 }}>
                  <defs>
                    <linearGradient id="gradMonthly" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={PRIMARY} stopOpacity={0.3} />
                      <stop offset="100%" stopColor={PRIMARY} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9ecef" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Area type="monotone" dataKey="total" name={t('dashboard.reports')} stroke={PRIMARY} strokeWidth={2} fill="url(#gradMonthly)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="col-lg-4 d-flex flex-column gap-4">
          <ChartCard title={t('dashboard.rating')} className="h-auto">
            <div className="d-flex align-items-center gap-3">
              <span className="display-6 fw-bold">{stats.rating.average ?? '-'}</span>
              <div>
                <StarRating value={Math.round(stats.rating.average || 0)} size={20} />
                <div className="small text-body-secondary mt-1">{t('dashboard.ratingCount', { count: stats.rating.count })}</div>
              </div>
            </div>
          </ChartCard>
          <ChartCard title={t('dashboard.byBuilding')} className="h-auto">
            <div className="d-grid gap-3">
              {buildingData.map((b) => (
                <div key={b.name}>
                  <div className="d-flex justify-content-between small mb-1">
                    <span className="text-body-secondary">{b.full}</span>
                    <span className="fw-semibold">{b.total}</span>
                  </div>
                  <div className="progress" style={{ height: 8 }} role="progressbar" aria-valuenow={b.total} aria-valuemin="0" aria-valuemax={maxBuilding}>
                    <div className="progress-bar" style={{ width: `${(b.total / maxBuilding) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      </div>

      <div className="card shadow-sm mt-4">
        <div className="card-header bg-white d-flex align-items-center justify-content-between py-3">
          <h2 className="h6 fw-semibold mb-0">{t('dashboard.latest')}</h2>
          <Link to={isStaff ? '/reports' : '/my-reports'} className="small fw-medium text-decoration-none">
            {t('common.viewAll')}
          </Link>
        </div>
        {stats.latest.length === 0 ? (
          <EmptyState message={t('reports.empty')} />
        ) : (
          <div className="list-group list-group-flush">
            {stats.latest.map((r) => (
              <Link key={r.id} to={`/reports/${r.id}`} className="list-group-item list-group-item-action d-flex align-items-center gap-3 py-3">
                <div className="min-w-0 flex-grow-1">
                  <div className="fw-medium text-truncate">{r.title}</div>
                  <div className="small text-body-secondary">
                    #{r.id} · {r.building_code} · {r.room} · {formatDate(r.created_at, lang)}
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
