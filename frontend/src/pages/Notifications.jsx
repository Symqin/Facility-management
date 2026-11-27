import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { EmptyState, PageHeader, Spinner } from '../components/ui';
import { NOTIF_EVENT, notificationText } from '../components/NotificationBell';
import { formatDate } from '../utils/format';

const TYPE_ICON = { new_report: 'file', status: 'refresh', comment: 'chat' };

export default function Notifications() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    api.get('/notifications', { params: { limit: 100 } }).then(({ data }) => setData(data));
  }, []);

  useEffect(() => {
    load();
    window.addEventListener(NOTIF_EVENT, load);
    return () => window.removeEventListener(NOTIF_EVENT, load);
  }, [load]);

  async function open(n) {
    if (!n.is_read) {
      await api.patch(`/notifications/${n.id}/read`);
      window.dispatchEvent(new Event(NOTIF_EVENT));
    }
    if (n.report_id) navigate(`/reports/${n.report_id}`);
  }

  async function readAll() {
    await api.patch('/notifications/read-all');
    window.dispatchEvent(new Event(NOTIF_EVENT));
  }

  return (
    <>
      <PageHeader
        title={t('nav.notifications')}
        subtitle={data ? t('notif.unreadCount', { count: data.unread }) : ''}
        actions={
          data?.unread > 0 && (
            <button className="btn btn-outline-secondary d-inline-flex align-items-center gap-1" onClick={readAll}>
              <Icon name="check" size={16} />
              {t('notif.markAll')}
            </button>
          )
        }
      />
      <div className="card shadow-sm overflow-hidden">
        {!data ? (
          <Spinner />
        ) : data.data.length === 0 ? (
          <EmptyState icon="bell" message={t('notif.empty')} />
        ) : (
          <div className="list-group list-group-flush">
            {data.data.map((n) => (
              <button
                key={n.id}
                onClick={() => open(n)}
                className={`list-group-item list-group-item-action d-flex align-items-start gap-3 py-3 ${n.is_read ? '' : 'notif-unread'}`}
              >
                <span
                  className={`avatar rounded-circle d-flex align-items-center justify-content-center ${
                    n.is_read ? 'bg-body-tertiary text-body-secondary' : 'bg-primary text-white'
                  }`}
                >
                  <Icon name={TYPE_ICON[n.type]} size={16} />
                </span>
                <span className="min-w-0 flex-grow-1">
                  <span className={`d-block small ${n.is_read ? 'text-body-secondary' : 'fw-medium'}`}>{notificationText(n, t)}</span>
                  <small className="text-body-tertiary">{formatDate(n.created_at, i18n.language, true)}</small>
                </span>
                {!n.is_read && <span className="rounded-circle bg-primary mt-2 flex-shrink-0" style={{ width: 8, height: 8 }} />}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
