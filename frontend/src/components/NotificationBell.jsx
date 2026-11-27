import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from './Icon';
import { timeAgo } from '../utils/format';

export const NOTIF_EVENT = 'notifications:changed';

// Teks notifikasi diterjemahkan di sisi frontend berdasarkan tipe notifikasi
export function notificationText(n, t) {
  return t(`notif.${n.type}`, {
    id: n.report_id,
    title: n.report_title || '',
    status: n.data ? t(`status.${n.data}`) : '',
  });
}

// Ikon lonceng + dropdown notifikasi. Memeriksa notifikasi baru setiap 30 detik.
export default function NotificationBell() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);

  const load = useCallback(() => {
    api
      .get('/notifications', { params: { limit: 8 } })
      .then(({ data }) => {
        setItems(data.data);
        setUnread(data.unread);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    window.addEventListener(NOTIF_EVENT, load);
    return () => {
      clearInterval(timer);
      window.removeEventListener(NOTIF_EVENT, load);
    };
  }, [load]);

  // Tutup dropdown ketika klik di luar
  useEffect(() => {
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  async function openItem(n) {
    setOpen(false);
    if (!n.is_read) await api.patch(`/notifications/${n.id}/read`).catch(() => {});
    load();
    if (n.report_id) navigate(`/reports/${n.report_id}`);
  }

  async function readAll() {
    await api.patch('/notifications/read-all');
    load();
    window.dispatchEvent(new Event(NOTIF_EVENT));
  }

  return (
    <div className="dropdown" ref={ref}>
      <button
        className="btn btn-light btn-icon position-relative rounded-circle"
        onClick={() => setOpen((o) => !o)}
        aria-label={t('nav.notifications')}
        aria-expanded={open}
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="dropdown-menu dropdown-menu-end show shadow border-0 p-0 mt-2" style={{ width: 340, maxWidth: 'calc(100vw - 2rem)', right: 0 }}>
          <div className="d-flex align-items-center justify-content-between border-bottom px-3 py-2">
            <span className="fw-semibold">{t('nav.notifications')}</span>
            {unread > 0 && (
              <button className="btn btn-link btn-sm p-0 text-decoration-none" onClick={readAll}>
                {t('notif.markAll')}
              </button>
            )}
          </div>
          <div className="list-group list-group-flush overflow-auto" style={{ maxHeight: 380 }}>
            {items.length === 0 && <div className="text-center text-body-secondary small py-4">{t('notif.empty')}</div>}
            {items.map((n) => (
              <button
                key={n.id}
                onClick={() => openItem(n)}
                className={`list-group-item list-group-item-action d-flex gap-2 py-2 ${n.is_read ? '' : 'notif-unread'}`}
              >
                <span
                  className={`rounded-circle mt-2 flex-shrink-0 ${n.is_read ? '' : 'bg-primary'}`}
                  style={{ width: 8, height: 8 }}
                />
                <span className="small">
                  <span className="d-block">{notificationText(n, t)}</span>
                  <span className="text-body-tertiary">{timeAgo(n.created_at, i18n.language)}</span>
                </span>
              </button>
            ))}
          </div>
          <button
            className="btn btn-link w-100 border-top rounded-0 text-decoration-none small py-2"
            onClick={() => {
              setOpen(false);
              navigate('/notifications');
            }}
          >
            {t('notif.viewAll')}
          </button>
        </div>
      )}
    </div>
  );
}
