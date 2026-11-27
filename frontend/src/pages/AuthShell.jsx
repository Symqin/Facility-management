import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher';
import Brand from '../components/Brand';
import Icon from '../components/Icon';

// Garis orbit emas, diambil dari bentuk orbit pada emblem UIN
function Orbits() {
  return (
    <svg className="auth-orbits" viewBox="0 0 640 640" fill="none" aria-hidden="true">
      <g stroke="#c19a1a" strokeOpacity="0.35" strokeWidth="2">
        <ellipse cx="320" cy="320" rx="300" ry="120" transform="rotate(-24 320 320)" />
        <ellipse cx="320" cy="320" rx="300" ry="120" transform="rotate(32 320 320)" />
        <ellipse cx="320" cy="320" rx="120" ry="300" transform="rotate(8 320 320)" />
      </g>
      <circle cx="320" cy="320" r="150" fill="#005f8f" fillOpacity="0.25" />
    </svg>
  );
}

// Kerangka tampilan halaman Login, Register, Lupa Password, dan Reset Password
export default function AuthShell({ title, subtitle, children }) {
  const { t } = useTranslation();
  return (
    <div className="container-fluid">
      <div className="row min-vh-100">
        <aside className="col-lg-5 col-xl-6 auth-panel d-none d-lg-flex flex-column justify-content-between p-5">
          <Orbits />
          <div className="position-relative">
            <Brand size={56} dark />
          </div>

          <div className="position-relative" style={{ maxWidth: 460 }}>
            <div className="gold-rule mb-4" />
            <p className="eyebrow mb-2" style={{ color: 'var(--fst-gold)' }}>
              {t('app.serviceName')}
            </p>
            <h2 className="fw-bold lh-sm" style={{ fontSize: '2.1rem' }}>
              {t('auth.heroTitle')}
            </h2>
            <p className="mt-3 mb-4" style={{ color: 'rgba(255,255,255,0.72)' }}>
              {t('auth.heroText')}
            </p>
            <ul className="list-unstyled d-grid gap-2 small mb-0">
              {['auth.feature1', 'auth.feature2', 'auth.feature3'].map((k) => (
                <li key={k} className="d-flex align-items-center gap-2">
                  <Icon name="check" size={16} className="auth-check" />
                  <span style={{ color: 'rgba(255,255,255,0.85)' }}>{t(k)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="position-relative small" style={{ color: 'rgba(255,255,255,0.55)' }}>
            Kampus 1 · Jl. Ir. H. Juanda No. 95, Ciputat, Tangerang Selatan
          </div>
        </aside>

        <main className="col-lg-7 col-xl-6 d-flex flex-column bg-white px-3 px-sm-4 py-4">
          <div className="d-flex align-items-center justify-content-between">
            <div className="d-lg-none">
              <Brand size={36} sub={false} />
            </div>
            <div className="ms-auto">
              <LanguageSwitcher />
            </div>
          </div>
          <div className="flex-grow-1 d-flex align-items-center justify-content-center">
            <div className="w-100" style={{ maxWidth: 400 }}>
              <h1 className="h3 fw-bold mb-1">{title}</h1>
              {subtitle && <p className="text-body-secondary mb-4">{subtitle}</p>}
              {!subtitle && <div className="mb-4" />}
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
