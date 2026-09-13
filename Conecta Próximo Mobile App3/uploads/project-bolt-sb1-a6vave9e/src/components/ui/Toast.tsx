import { useEffect, useState, type ReactNode } from 'react';

interface ToastProps {
  message: ReactNode | null;
  onDismiss?: () => void;
  durationMs?: number;
}

/**
 * Bottom toast for lightweight, non-blocking feedback (e.g. "Link copiado",
 * "Sessão encerrada"). Purely presentational — callers own the message
 * state; this only handles the auto-dismiss timer and transition.
 */
export function Toast({ message, onDismiss, durationMs = 1800 }: ToastProps) {
  const [visible, setVisible] = useState(!!message);

  useEffect(() => {
    setVisible(!!message);
    if (!message) return;
    const t = setTimeout(() => {
      setVisible(false);
      onDismiss?.();
    }, durationMs);
    return () => clearTimeout(t);
  }, [message, durationMs, onDismiss]);

  if (!message || !visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex justify-center px-6">
      <div className="rounded-2xl bg-gray-900 px-4 py-3 text-center text-sm font-semibold text-white shadow-card-lg animate-fade-in">
        {message}
      </div>
    </div>
  );
}
