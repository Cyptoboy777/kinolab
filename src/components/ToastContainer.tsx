import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastItem } from '../types';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-18 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 flex flex-col gap-2.5 sm:w-96 pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
            ? AlertCircle
            : Info;

        const accentClass =
          toast.variant === 'success'
            ? 'text-emerald-400'
            : toast.variant === 'error'
            ? 'text-rose-400'
            : 'text-cyan-400';

        const borderClass =
          toast.variant === 'error'
            ? 'border-rose-500/30'
            : toast.variant === 'success'
            ? 'border-emerald-500/25'
            : 'border-white/[0.12]';

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${borderClass} bg-[#18181B]/95 backdrop-blur-md px-4 py-3.5 shadow-xl shadow-black/50`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${accentClass}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-zinc-100">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
