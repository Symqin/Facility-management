import axios from 'axios';

// Instance axios dengan baseURL /api (diteruskan ke backend oleh proxy Vite)
const api = axios.create({ baseURL: '/api' });

// Sisipkan token JWT ke setiap request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Jika token kedaluwarsa (401), hapus sesi dan arahkan ke halaman login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default api;
