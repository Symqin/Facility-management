import { useTranslation } from 'react-i18next';
import Icon from './Icon';

// Tombol pengganti bahasa Indonesia / English
export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const current = i18n.language?.startsWith('en') ? 'en' : 'id';

  return (
    <div className="d-flex align-items-center gap-1 border rounded-3 bg-white p-1" role="group" aria-label="Language">
      <Icon name="globe" size={16} className="text-body-tertiary ms-1" />
      {['id', 'en'].map((lng) => (
        <button
          key={lng}
          onClick={() => i18n.changeLanguage(lng)}
          className={`btn btn-sm py-0 px-2 fw-semibold text-uppercase ${current === lng ? 'btn-primary' : 'btn-light text-body-secondary'}`}
          aria-pressed={current === lng}
        >
          {lng}
        </button>
      ))}
    </div>
  );
}
