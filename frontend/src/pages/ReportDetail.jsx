import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import api from '../api/client';
import Icon from '../components/Icon';
import { Alert, EmptyState, MapEmbed, mapsLink, Spinner, StarRating, StatusBadge } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { categoryName, errorMessage, formatDate, photoUrl, timeAgo } from '../utils/format';

const STATUSES = ['menunggu', 'diproses', 'selesai', 'ditolak'];

function Info({ label, children }) {
  return (
    <div className="col-6 col-sm-4">
      <dt className="small text-uppercase text-body-secondary fw-medium" style={{ fontSize: '0.72rem' }}>
        {label}
      </dt>
      <dd className="mb-0 mt-1">{children}</dd>
    </div>
  );
}

export default function ReportDetail() {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const navigate = useNavigate();
  const toast = useToast();
  const { user, isStaff, isAdmin } = useAuth();
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .get(`/reports/${id}`)
      .then(({ data }) => setReport(data))
      .catch((err) => setError(errorMessage(err, t)));
  }, [id, t]);

  useEffect(load, [load]);

  if (error) return <Alert>{error}</Alert>;
  if (!report) return <Spinner />;

  const isOwner = report.user_id === user.id;
  const canModify = isAdmin || (isOwner && report.status === 'menunggu');
  const canComment = isOwner || isStaff;

  async function handleDelete() {
    if (!window.confirm(t('reports.confirmDelete'))) return;
    try {
      await api.delete(`/reports/${report.id}`);
      toast(t('reports.deleted'));
      navigate('/reports');
    } catch (err) {
      toast(errorMessage(err, t), 'error');
    }
  }

  return (
    <>
      <div className="d-flex flex-column flex-sm-row align-items-sm-start justify-content-between gap-3 mb-4">
        <div>
          <button onClick={() => navigate(-1)} className="btn btn-link btn-sm text-body-secondary text-decoration-none p-0 mb-2 d-inline-flex align-items-center gap-1">
            <Icon name="left" size={16} />
            {t('common.back')}
          </button>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <h1 className="h3 fw-bold mb-0">{report.title}</h1>
            <StatusBadge status={report.status} />
          </div>
          <p className="small text-body-secondary mt-1 mb-0">
            #{report.id} · {t('reports.reportedBy', { name: report.reporter_name })} · {formatDate(report.created_at, lang, true)}
          </p>
        </div>
        {canModify && (
          <div className="d-flex gap-2">
            <Link to={`/reports/${report.id}/edit`} className="btn btn-outline-secondary d-inline-flex align-items-center gap-1">
              <Icon name="edit" size={16} />
              {t('common.edit')}
            </Link>
            <button className="btn btn-danger d-inline-flex align-items-center gap-1" onClick={handleDelete}>
              <Icon name="trash" size={16} />
              {t('common.delete')}
            </button>
          </div>
        )}
      </div>

      <div className="row g-4">
        <div className="col-lg-8 d-flex flex-column gap-4">
          <div className="card shadow-sm overflow-hidden">
            {report.photo && (
              <a href={photoUrl(report.photo)} target="_blank" rel="noreferrer" className="bg-body-tertiary text-center">
                <img src={photoUrl(report.photo)} alt={report.title} className="img-fluid object-fit-contain w-100" style={{ maxHeight: 448 }} />
              </a>
            )}
            <div className="card-body">
              <h2 className="h6 fw-semibold">{t('field.description')}</h2>
              <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>
                {report.description}
              </p>
              <dl className="row g-3 border-top pt-3 mt-3 mb-0">
                <Info label={t('field.category')}>{categoryName(report, lang)}</Info>
                <Info label={t('field.building')}>{report.building_name}</Info>
                <Info label={t('field.floor')}>{report.floor}</Info>
                <Info label={t('field.room')}>{report.room}</Info>
                <Info label={t('field.facility')}>{report.facility_name || '-'}</Info>
                <Info label={t('reports.handler')}>{report.handler_name || '-'}</Info>
              </dl>
            </div>
          </div>

          <Comments report={report} canComment={canComment} onChange={load} />
        </div>

        <div className="col-lg-4 d-flex flex-column gap-4">
          {isStaff && <StatusUpdater report={report} onChange={load} />}
          <Timeline logs={report.logs} />
          <RatingBox report={report} isOwner={isOwner} onChange={load} />
          <div className="card shadow-sm">
            <div className="card-body">
              <div className="d-flex align-items-center justify-content-between mb-3">
                <h2 className="h6 fw-semibold mb-0">{t('map.title')}</h2>
                {report.latitude != null && (
                  <a href={mapsLink(report.latitude, report.longitude)} target="_blank" rel="noreferrer" className="small fw-medium text-decoration-none">
                    {t('map.open')}
                  </a>
                )}
              </div>
              <MapEmbed lat={report.latitude} lng={report.longitude} title={report.building_name} height={224} />
              <p className="small text-body-secondary mt-2 mb-0">
                {report.building_name} · {t('common.floor')} {report.floor} · {report.room}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ---------- Ubah status (admin & petugas) ----------
function StatusUpdater({ report, onChange }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [status, setStatus] = useState(report.status);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/reports/${report.id}/status`, { status, note });
      toast(t('reports.statusUpdated'));
      setNote('');
      onChange();
    } catch (err) {
      toast(errorMessage(err, t), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="card shadow-sm border-primary-subtle">
      <div className="card-body d-grid gap-3">
        <h2 className="h6 fw-semibold mb-0">{t('reports.updateStatus')}</h2>
        <div className="row g-2">
          {STATUSES.map((s) => (
            <div key={s} className="col-6">
              <button
                type="button"
                onClick={() => setStatus(s)}
                className={`btn btn-sm w-100 ${status === s ? 'btn-primary' : 'btn-outline-secondary'}`}
              >
                {t(`status.${s}`)}
              </button>
            </div>
          ))}
        </div>
        <textarea className="form-control" rows={2} placeholder={t('reports.notePlaceholder')} value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn btn-primary w-100" disabled={saving || status === report.status}>
          {saving ? t('common.saving') : t('common.save')}
        </button>
      </div>
    </form>
  );
}

// ---------- Riwayat status ----------
function Timeline({ logs }) {
  const { t, i18n } = useTranslation();
  return (
    <div className="card shadow-sm">
      <div className="card-body">
        <h2 className="h6 fw-semibold mb-3">{t('reports.history')}</h2>
        <ol className="timeline list-unstyled mb-0 d-grid gap-3">
          {logs.map((log) => (
            <li key={log.id} className="position-relative">
              <span className="timeline-dot" />
              <div className="d-flex flex-wrap align-items-center gap-2">
                <StatusBadge status={log.new_status} />
                <small className="text-body-tertiary">{formatDate(log.created_at, i18n.language, true)}</small>
              </div>
              <div className="small text-body-secondary mt-1">
                {log.old_status ? t('reports.changedBy', { name: log.changed_by_name || '-' }) : t('reports.createdBy', { name: log.changed_by_name || '-' })}
              </div>
              {log.note && <div className="small bg-body-tertiary rounded-2 px-3 py-2 mt-1">{log.note}</div>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// ---------- Komentar pelapor <-> petugas ----------
function Comments({ report, canComment, onChange }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const { user, isAdmin } = useAuth();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!message.trim()) return;
    setSending(true);
    try {
      await api.post(`/reports/${report.id}/comments`, { message });
      setMessage('');
      onChange();
    } catch (err) {
      toast(errorMessage(err, t), 'error');
    } finally {
      setSending(false);
    }
  }

  async function remove(commentId) {
    if (!window.confirm(t('reports.confirmDeleteComment'))) return;
    await api.delete(`/reports/${report.id}/comments/${commentId}`);
    onChange();
  }

  return (
    <div className="card shadow-sm">
      <div className="card-header bg-white py-3">
        <h2 className="h6 fw-semibold mb-0 d-flex align-items-center gap-2">
          <Icon name="chat" className="text-primary" />
          {t('reports.comments')} ({report.comments.length})
        </h2>
      </div>
      <div className="card-body d-grid gap-3">
        {report.comments.length === 0 && <EmptyState icon="chat" message={t('reports.noComments')} />}
        {report.comments.map((c) => {
          const mine = c.user_id === user.id;
          return (
            <div key={c.id} className={`d-flex ${mine ? 'justify-content-end' : 'justify-content-start'}`}>
              <div className={`bubble ${mine ? 'bubble-mine bg-primary text-white' : 'bubble-other bg-body-tertiary'}`}>
                <div className={`d-flex flex-wrap align-items-center column-gap-1 small mb-1 ${mine ? 'text-white-50' : 'text-body-secondary'}`}>
                  <span className="fw-semibold">{c.user_name}</span>
                  <span>· {t(`role.${c.user_role}`)}</span>
                  <span>· {timeAgo(c.created_at, i18n.language)}</span>
                  {(mine || isAdmin) && (
                    <button onClick={() => remove(c.id)} className={`btn btn-link btn-sm p-0 ms-1 ${mine ? 'text-white-50' : 'text-body-secondary'}`} aria-label={t('common.delete')}>
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </div>
                <div style={{ whiteSpace: 'pre-line' }}>{c.message}</div>
              </div>
            </div>
          );
        })}
      </div>
      {canComment ? (
        <form onSubmit={submit} className="card-footer bg-white d-flex gap-2 py-3">
          <input className="form-control" placeholder={t('reports.commentPlaceholder')} value={message} onChange={(e) => setMessage(e.target.value)} />
          <button className="btn btn-primary btn-icon px-3" disabled={sending || !message.trim()} aria-label={t('reports.send')}>
            <Icon name="send" size={16} />
          </button>
        </form>
      ) : (
        <div className="card-footer bg-white small text-body-secondary">{t('reports.commentOnlyOwner')}</div>
      )}
    </div>
  );
}

// ---------- Rating hasil penanganan ----------
function RatingBox({ report, isOwner, onChange }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [score, setScore] = useState(report.rating?.score || 0);
  const [feedback, setFeedback] = useState(report.rating?.feedback || '');
  const [editing, setEditing] = useState(false);

  if (report.status !== 'selesai') return null;

  async function submit(e) {
    e.preventDefault();
    if (!score) return toast(t('reports.chooseScore'), 'error');
    try {
      await api.post(`/reports/${report.id}/rating`, { score, feedback });
      toast(t('reports.ratingSaved'));
      setEditing(false);
      onChange();
    } catch (err) {
      toast(errorMessage(err, t), 'error');
    }
  }

  const showForm = isOwner && (!report.rating || editing);

  return (
    <div className="card shadow-sm">
      <div className="card-body">
        <h2 className="h6 fw-semibold mb-3">{t('reports.rating')}</h2>
        {showForm ? (
          <form onSubmit={submit} className="d-grid gap-3">
            <p className="small text-body-secondary mb-0">{t('reports.ratingAsk')}</p>
            <StarRating value={score} onChange={setScore} size={32} />
            <textarea className="form-control" rows={2} placeholder={t('reports.feedbackPlaceholder')} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            <button className="btn btn-primary w-100">{t('reports.sendRating')}</button>
          </form>
        ) : report.rating ? (
          <div>
            <StarRating value={report.rating.score} />
            {report.rating.feedback && <p className="fst-italic small mt-2 mb-0">“{report.rating.feedback}”</p>}
            {isOwner && (
              <button className="btn btn-link btn-sm p-0 mt-2 text-decoration-none" onClick={() => setEditing(true)}>
                {t('reports.changeRating')}
              </button>
            )}
          </div>
        ) : (
          <p className="small text-body-secondary mb-0">{t('reports.notRated')}</p>
        )}
      </div>
    </div>
  );
}
