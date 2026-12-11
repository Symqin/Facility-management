import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from './Icon';

// ---------- Judul halaman ----------
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-3 mb-4">
      <div>
        <h1 className="h3 fw-bold mb-1">{title}</h1>
        {subtitle && <p className="text-body-secondary small mb-0">{subtitle}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

// ---------- Badge status laporan ----------
const STATUS_STYLE = {
  menunggu: 'bg-warning-subtle text-warning-emphasis border-warning-subtle',
  diproses: 'bg-primary-subtle text-primary-emphasis border-primary-subtle',
  selesai: 'bg-success-subtle text-success-emphasis border-success-subtle',
  ditolak: 'bg-danger-subtle text-danger-emphasis border-danger-subtle',
};
export const STATUS_COLORS = {
  menunggu: '#c19a1a',
  diproses: '#005f8f',
  selesai: '#1f7a3a',
  ditolak: '#b42318',
};

export function StatusBadge({ status }) {
  const { t } = useTranslation();
  return <span className={`badge rounded-pill border fw-medium ${STATUS_STYLE[status]}`}>{t(`status.${status}`)}</span>;
}

// ---------- Badge kondisi fasilitas ----------
const CONDITION_STYLE = {
  baik: 'bg-success-subtle text-success-emphasis border-success-subtle',
  rusak_ringan: 'bg-warning-subtle text-warning-emphasis border-warning-subtle',
  rusak_berat: 'bg-danger-subtle text-danger-emphasis border-danger-subtle',
};
export function ConditionBadge({ condition }) {
  const { t } = useTranslation();
  return <span className={`badge rounded-pill border fw-medium ${CONDITION_STYLE[condition]}`}>{t(`condition.${condition}`)}</span>;
}

// ---------- Loading & kosong ----------
export function Spinner({ className = '' }) {
  return (
    <div className={`d-flex justify-content-center py-5 ${className}`}>
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
  );
}

export function EmptyState({ message, icon = 'file', action }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center gap-2 py-5 text-center text-body-secondary">
      <Icon name={icon} size={40} className="opacity-25" />
      <p className="small mb-0">{message}</p>
      {action}
    </div>
  );
}

// ---------- Pagination ----------
export function Pagination({ page, totalPages, total, onChange }) {
  const { t } = useTranslation();
  if (!total) return null;

  // Tampilkan maksimal 5 nomor halaman di sekitar halaman aktif
  const start = Math.max(1, Math.min(page - 2, totalPages - 4));
  const pages = [];
  for (let p = start; p <= Math.min(totalPages, start + 4); p++) pages.push(p);

  return (
    <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 border-top px-3 py-3">
      <small className="text-body-secondary">{t('pagination.info', { page, totalPages, total })}</small>
      <ul className="pagination pagination-sm mb-0">
        <li className={`page-item ${page <= 1 ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onChange(page - 1)} aria-label={t('pagination.prev')}>
            <Icon name="left" size={14} />
          </button>
        </li>
        {pages.map((p) => (
          <li key={p} className={`page-item ${p === page ? 'active' : ''}`}>
            <button className="page-link" onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}>
              {p}
            </button>
          </li>
        ))}
        <li className={`page-item ${page >= totalPages ? 'disabled' : ''}`}>
          <button className="page-link" onClick={() => onChange(page + 1)} aria-label={t('pagination.next')}>
            <Icon name="right" size={14} />
          </button>
        </li>
      </ul>
    </div>
  );
}

// ---------- Modal ----------
// Memakai markup modal Bootstrap, tetapi buka/tutup dikendalikan state React.
export function Modal({ open, title, onClose, children, size = '' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open');
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <>
      <div className="modal d-block" tabIndex="-1" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}`}>
          <div className="modal-content border-0 shadow" role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2 className="modal-title h5">{title}</h2>
              <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
            </div>
            <div className="modal-body">{children}</div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}

// ---------- Google Maps (embed tanpa API key) ----------
export function MapEmbed({ lat, lng, title, height = 256, className = 'rounded' }) {
  const { t } = useTranslation();
  if (lat == null || lng == null) {
    return (
      <div
        className={`d-flex align-items-center justify-content-center bg-body-tertiary text-body-secondary small ${className}`}
        style={{ height }}
      >
        {t('map.noCoordinates')}
      </div>
    );
  }
  return (
    <iframe
      title={title || 'map'}
      className={`w-100 border-0 d-block ${className}`}
      style={{ height }}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      src={`https://maps.google.com/maps?q=${lat},${lng}&z=18&output=embed`}
    />
  );
}

export function mapsLink(lat, lng) {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

// ---------- Rating bintang ----------
export function StarRating({ value = 0, onChange, size = 24 }) {
  return (
    <div className="d-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const star = <Icon name="star" size={size} filled={n <= value} className={n <= value ? 'text-warning' : 'text-body-tertiary'} />;
        return onChange ? (
          <button key={n} type="button" onClick={() => onChange(n)} aria-label={`${n}`} className="btn btn-link p-0 border-0">
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        );
      })}
    </div>
  );
}

// ---------- Field form ----------
export function Field({ label, children, hint, className = '' }) {
  return (
    <label className={`d-block ${className}`}>
      <span className="form-label d-block fw-medium small">{label}</span>
      {children}
      {hint && <span className="form-text d-block">{hint}</span>}
    </label>
  );
}

export function Alert({ children, type = 'error' }) {
  if (!children) return null;
  return (
    <div className={`alert ${type === 'error' ? 'alert-danger' : 'alert-success'} py-2 small mb-0`} role="alert">
      {children}
    </div>
  );
}

// ---------- Foto profil (avatar) ----------
// Menampilkan foto profil pengguna; jika belum ada, tampil huruf pertama nama.
export function Avatar({ user, size = 36, className = '', style = {} }) {
  const box = { width: size, height: size, flexShrink: 0, ...style };
  if (user?.avatar) {
    return <img src={`/uploads/${user.avatar}`} alt={user.name} className={`rounded-circle object-fit-cover ${className}`} style={box} />;
  }
  return (
    <span
      className={`rounded-circle fw-bold d-flex align-items-center justify-content-center ${className}`}
      style={{ ...box, fontSize: size * 0.42 }}
    >
      {user?.name?.charAt(0).toUpperCase()}
    </span>
  );
}
