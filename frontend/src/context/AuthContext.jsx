import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem('user'));
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

  // Saat aplikasi dibuka, cek ulang token ke server (GET /auth/me)
  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api
      .get('/auth/me')
      .then(({ data }) => saveSession(null, data))
      .catch(() => clearSession())
      .finally(() => setLoading(false));
  }, []);

  function saveSession(token, userData) {
    if (token) localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  }

  function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    saveSession(data.token, data.user);
    return data.user;
  }

  async function register(payload) {
    const { data } = await api.post('/auth/register', payload);
    saveSession(data.token, data.user);
    return data.user;
  }

  async function updateProfile(payload) {
    const { data } = await api.put('/auth/profile', payload);
    saveSession(data.token, data.user);
    return data.user;
  }

  // Foto profil dikirim sebagai multipart/form-data (field "avatar")
  async function updateAvatar(file) {
    const body = new FormData();
    body.append('avatar', file);
    const { data } = await api.post('/auth/avatar', body);
    saveSession(null, data.user);
    return data.user;
  }

  async function removeAvatar() {
    const { data } = await api.delete('/auth/avatar');
    saveSession(null, data.user);
    return data.user;
  }

  const value = {
    user,
    loading,
    login,
    register,
    updateProfile,
    updateAvatar,
    removeAvatar,
    logout: clearSession,
    isAdmin: user?.role === 'admin',
    isStaff: user?.role === 'admin' || user?.role === 'petugas',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
