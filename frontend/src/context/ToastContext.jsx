import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

// Notifikasi singkat (toast Bootstrap) di pojok kanan bawah
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((list) => [...list, { id, message, type }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  const colors = { success: 'text-bg-success', error: 'text-bg-danger', info: 'text-bg-dark' };

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-container position-fixed bottom-0 end-0 p-3" style={{ zIndex: 1090 }}>
        {toasts.map((t) => (
          <div key={t.id} className={`toast show align-items-center border-0 ${colors[t.type]}`} role="status">
            <div className="toast-body">{t.message}</div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
