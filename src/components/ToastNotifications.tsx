import React from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface ToastNotificationsProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastNotifications: React.FC<ToastNotificationsProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-2 sm:px-0"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const styles =
          toast.type === 'success'
            ? 'border-[#34D399]/40 bg-[#0B3D2E]/95 text-[#FFFDF5]'
            : toast.type === 'error'
              ? 'border-[#EF4444]/50 bg-[#5E0B0B]/95 text-[#FFFDF5]'
              : 'border-[#FFD700]/40 bg-[#172822]/95 text-[#FFFDF5]';

        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertTriangle
              : Info;

        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-md transition-all ${styles}`}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD700]" />
            <p className="flex-1 text-sm leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-md p-1 text-[#FFFDF5]/70 hover:bg-white/10 hover:text-[#FFFDF5] focus-visible:outline-2 focus-visible:outline-[#FFD700]"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
