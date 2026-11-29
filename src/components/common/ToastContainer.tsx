import React from 'react';
import { useERP } from '../../context/ERPContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useERP();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-1/2 translate-x-1/2 z-[70] flex flex-col gap-2 items-center pointer-events-none no-print">
      {toasts.map((t) => {
        const icon =
          t.type === 'error'
            ? 'error'
            : t.type === 'warning'
            ? 'warning'
            : t.type === 'info'
            ? 'info'
            : 'check_circle';
        const iconBg =
          t.type === 'error'
            ? 'bg-error text-white'
            : t.type === 'warning'
            ? 'bg-amber-500 text-white'
            : t.type === 'info'
            ? 'bg-tertiary text-white'
            : 'bg-emerald-500 text-white';

        return (
          <div
            key={t.id}
            className="pointer-events-auto px-5 py-3 rounded-2xl bg-inverse-surface text-inverse-on-surface shadow-2xl flex items-center gap-3 min-w-[290px] max-w-md border border-white/10"
          >
            <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
              <span className="material-symbols-outlined text-base">{icon}</span>
            </span>
            <div className="flex-1 min-w-0">
              <span className="font-label-md block font-bold truncate">{t.title}</span>
              {t.subtitle && <span className="font-body-sm opacity-85 block truncate">{t.subtitle}</span>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="opacity-60 hover:opacity-100 transition-opacity"
              aria-label="إغلاق الإشعار"
            >
              <span className="material-symbols-outlined text-base">close</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};
