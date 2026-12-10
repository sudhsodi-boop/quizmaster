import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { subscribeToasts, dismissToast, Toast } from '../../services/toast';

const STYLES: Record<Toast['kind'], { wrap: string; icon: React.ReactNode }> = {
  success: {
    wrap: 'bg-emerald-600 text-white border-emerald-400',
    icon: <CheckCircle2 className="w-4 h-4 shrink-0" />,
  },
  error: {
    wrap: 'bg-rose-600 text-white border-rose-400',
    icon: <AlertCircle className="w-4 h-4 shrink-0" />,
  },
  info: {
    wrap: 'bg-slate-900 text-white border-slate-600',
    icon: <Info className="w-4 h-4 shrink-0" />,
  },
};

export const Toaster: React.FC = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => subscribeToasts(setToasts), []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-[100] flex flex-col gap-2 max-w-sm safe-bottom"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const style = STYLES[toast.kind];
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 shadow-2xl ${style.wrap}`}
          >
            {style.icon}
            <span className="text-xs font-bold leading-snug flex-1">{toast.message}</span>
            <button
              onClick={() => dismissToast(toast.id)}
              className="p-0.5 rounded hover:bg-white/20 transition"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
