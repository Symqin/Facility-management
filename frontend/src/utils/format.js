// Nama kategori sesuai bahasa aktif (data kategori disimpan dua bahasa di database)
export function categoryName(obj, lang, prefix = 'category_') {
  if (!obj) return '-';
  return lang === 'en' ? obj[`${prefix}name_en`] : obj[`${prefix}name_id`];
}

const locale = (lang) => (lang === 'en' ? 'en-US' : 'id-ID');

export function formatDate(value, lang, withTime = false) {
  if (!value) return '-';
  return new Intl.DateTimeFormat(locale(lang), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(new Date(value));
}

export function formatMonth(yyyyMm, lang) {
  const [y, m] = yyyyMm.split('-').map(Number);
  return new Intl.DateTimeFormat(locale(lang), { month: 'short', year: '2-digit' }).format(new Date(y, m - 1, 1));
}

// Waktu relatif singkat, mis. "5 menit lalu"
export function timeAgo(value, lang) {
  const rtf = new Intl.RelativeTimeFormat(locale(lang), { numeric: 'auto' });
  const diff = (new Date(value).getTime() - Date.now()) / 1000;
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ];
  for (const [unit, sec] of units) {
    if (Math.abs(diff) >= sec) return rtf.format(Math.round(diff / sec), unit);
  }
  return rtf.format(Math.round(diff), 'second');
}

// Lokasi ringkas: "PLT · Lt 3 · Lab Kimia"
export function locationText(r, t) {
  return `${r.building_code} · ${t('common.floorShort')} ${r.floor} · ${r.room}`;
}

export const photoUrl = (filename) => (filename ? `/uploads/${filename}` : null);

// Pesan error dari response API -> diterjemahkan berdasarkan kode error
export function errorMessage(err, t) {
  const code = err?.response?.data?.code;
  if (!err?.response) return t('errors.NETWORK');
  if (code) return t(`errors.${code}`, { defaultValue: err.response.data.message || t('errors.SERVER_ERROR') });
  return t('errors.SERVER_ERROR');
}
