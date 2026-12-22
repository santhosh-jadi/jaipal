import { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success', duration = 3400) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const toast = {
    success: (m) => addToast(m, 'success'),
    error: (m) => addToast(m, 'error', 4200),
    info: (m) => addToast(m, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="no-print fixed bottom-20 right-4 z-[90] flex max-w-sm flex-col gap-2 md:bottom-5">
        {toasts.map((t) => {
          const Icon = t.type === 'error' ? AlertTriangle : t.type === 'info' ? Info : CheckCircle2;
          const colors =
            t.type === 'error'
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : t.type === 'info'
              ? 'border-amber-300 bg-amber-50 text-[#452310]'
              : 'border-emerald-300 bg-emerald-50 text-emerald-900';
          return (
            <div
              key={t.id}
              className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-warm backdrop-blur ${colors}`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="flex-1">{t.message}</span>
              <button
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="opacity-60 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
