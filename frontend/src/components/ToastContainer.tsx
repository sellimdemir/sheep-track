'use client';
import { useStore } from '@/store/useStore';
import clsx from 'clsx';
import { X } from 'lucide-react';

export default function ToastContainer() {
  const toasts = useStore(s => s.toasts);
  const remove = useStore(s => s.removeToast);

  return (
    <div className="fixed top-20 right-6 flex flex-col gap-2 z-[9999] pointer-events-none">
      {toasts.map(t => (
        <div
          key={t.id}
          className={clsx(
            'toast-enter pointer-events-auto bg-white rounded-lg shadow-lg border border-line border-l-4 px-4 py-3 min-w-[300px] max-w-[400px]',
            t.severity === 'critical' && 'border-l-clay',
            t.severity === 'warning' && 'border-l-amber',
            t.severity === 'info' && 'border-l-moss'
          )}
        >
          <div className="flex items-start gap-2">
            <div className="flex-1">
              <div className="font-semibold text-sm">{t.title}</div>
              <div className="text-xs text-ink-2 mt-0.5">{t.message}</div>
            </div>
            <button onClick={() => remove(t.id)} className="text-ink-3 hover:text-ink-1">
              <X size={16} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
