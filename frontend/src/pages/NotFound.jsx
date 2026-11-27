import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="d-flex flex-column align-items-center text-center py-5">
      <p className="display-3 fw-bold text-primary mb-2">404</p>
      <p className="text-body-secondary">{t('common.notFound')}</p>
      <Link to="/" className="btn btn-primary mt-2">
        {t('nav.dashboard')}
      </Link>
    </div>
  );
}
