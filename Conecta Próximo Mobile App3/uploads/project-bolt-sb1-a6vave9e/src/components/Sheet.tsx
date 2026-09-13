import { useEffect } from 'react';
import { X } from 'lucide-react';

interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export function Sheet({ isOpen, onClose, title, children }: SheetProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md animate-slide-up rounded-t-3xl border border-[#202220] bg-[#131813] p-5 pb-8 safe-bottom sm:rounded-3xl max-h-[85vh] overflow-y-auto no-scrollbar">
        <div className="mb-4 flex items-center justify-between">
          <div className="mx-auto h-1.5 w-10 rounded-full bg-gray-200 sm:hidden absolute left-1/2 -translate-x-1/2 -top-2" />
          {title && (
            <h2 className="mt-2 font-display text-lg font-bold text-gray-900">{title}</h2>
          )}
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
