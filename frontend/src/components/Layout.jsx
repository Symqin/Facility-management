import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';
import Brand from './Brand';
import LanguageSwitcher from './LanguageSwitcher';
import NotificationBell from './NotificationBell';

// Menu sidebar. "roles" = role yang boleh melihat menu tersebut.
const MENU = [
  { to: '/', icon: 'grid', label: 'nav.dashboard', end: true },
  { to: '/reports', icon: 'file', label: 'nav.reports', end: true },
  { to: '/reports/new', icon: 'plus', label: 'nav.newReport' },
  { to: '/my-reports', icon: 'clock', label: 'nav.myReports' },
  { section: 'nav.masterData' },
  { to: '/facilities', icon: 'box', label: 'nav.facilities' },
  { to: '/buildings', icon: 'building', label: 'nav.buildings' },
  { to: '/categories', icon: 'tag', label: 'nav.categories', roles: ['admin'] },
  { to: '/users', icon: 'users', label: 'nav.users', roles: ['admin'] },
];

export default function Layout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const sidebar = (
    <nav className="d-flex flex-column h-100">
      <div className="px-3 pt-4 pb-3">
        <Brand size={42} dark />
      </div>
      <hr className="sidebar-divider mx-3 my-0" />
      <ul className="nav flex-column gap-1 px-2 py-3 flex-grow-1 overflow-auto">
        {MENU.filter((m) => !m.roles || m.roles.includes(user.role)).map((m) =>
          m.section ? (
            <li key={m.section} className="sidebar-section text-uppercase fw-bold px-3 pt-3 pb-1">
              {t(m.section)}
            </li>
          ) : (
            <li key={m.to} className="nav-item">
              <NavLink
                to={m.to}
                end={m.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) => `nav-link d-flex align-items-center gap-2 ${isActive ? 'active' : ''}`}
              >
                <Icon name={m.icon} />
                {t(m.label)}
              </NavLink>
            </li>
          )
        )}
      </ul>
      <div className="p-2" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <NavLink
          to="/profile"
          onClick={() => setOpen(false)}
          className="d-flex align-items-center gap-2 rounded p-2 text-decoration-none text-white"
        >
          <span
            className="avatar rounded-circle fw-bold d-flex align-items-center justify-content-center"
            style={{ background: 'var(--fst-gold)', color: 'var(--fst-navy)' }}
          >
            {user.name.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 lh-sm">
            <span className="d-block text-truncate fw-semibold small">{user.name}</span>
            <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)' }}>{t(`role.${user.role}`)}</span>
          </span>
        </NavLink>
        <button
          onClick={handleLogout}
          className="btn btn-link text-decoration-none d-flex align-items-center gap-2 w-100 px-2 fw-medium"
          style={{ color: '#f1a7a0' }}
        >
          <Icon name="logout" />
          {t('nav.logout')}
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-vh-100">
      {/* Sidebar desktop */}
      <aside className="app-sidebar d-none d-lg-block">{sidebar}</aside>

      {/* Sidebar mobile (offcanvas) */}
      {open && (
        <>
          <div
            className="offcanvas offcanvas-start show app-sidebar border-0"
            style={{ width: 'var(--sidebar-width)', visibility: 'visible' }}
          >
            {sidebar}
          </div>
          <div className="offcanvas-backdrop fade show" onClick={() => setOpen(false)} />
        </>
      )}

      <div className="app-main">
        <header className="app-header navbar sticky-top border-bottom px-3 px-sm-4">
          <div className="d-flex align-items-center gap-2">
            <button className="btn btn-light btn-icon d-lg-none" onClick={() => setOpen(true)} aria-label="Menu">
              <Icon name="menu" />
            </button>
            <img src="/logo-uin.png" alt="" width="28" height="28" className="d-lg-none" />
            <span className="small fw-semibold text-body-secondary d-none d-sm-inline">{t('app.title')}</span>
          </div>
          <div className="d-flex align-items-center gap-2 ms-auto">
            <LanguageSwitcher />
            <NotificationBell />
          </div>
        </header>

        <main className="container-xxl px-3 px-sm-4 px-lg-5 py-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
