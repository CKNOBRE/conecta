import { Eye, EyeOff, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { CurrentUser, AvailabilityStatus } from '@/types';
import { Sheet } from './Sheet';

interface VisibilityControlProps {
  user: CurrentUser;
  onToggleVisibility: () => void;
  onChangeAvailability: (status: AvailabilityStatus) => void;
}

const availabilityOptions: AvailabilityStatus[] = [
  'Aberta a conversar',
  'Ocupada agora',
  'Disponível mais tarde',
];

export function VisibilityControl({
  user,
  onToggleVisibility,
  onChangeAvailability,
}: VisibilityControlProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const isVisible = user.visibility === 'visivel';

  return (
    <>
      <div className="rounded-2xl border border-[#202220] bg-[#131813] p-4 shadow-card transition-shadow press-lift">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                isVisible ? 'bg-teal-50' : 'bg-gray-100'
              }`}
            >
              {isVisible ? (
                <Eye size={22} className="text-teal-500" />
              ) : (
                <EyeOff size={22} className="text-gray-400" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-gray-900">
                {isVisible ? 'Você está visível' : 'Você está invisível'}
              </p>
              <button
                onClick={() => setSheetOpen(true)}
                className="flex items-center gap-1 text-xs text-gray-500"
              >
                <span className={`inline-block h-2 w-2 rounded-full ${isVisible ? 'bg-teal-500' : 'bg-gray-400'}`} />
                {user.availability}
                <ChevronDown size={14} />
              </button>
            </div>
          </div>

          <button
            onClick={onToggleVisibility}
            className={`relative h-7 w-12 rounded-full transition-colors ${
              isVisible ? 'bg-teal-500' : 'bg-gray-300'
            }`}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-[#131813] shadow-md transition-transform ${
                isVisible ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      <Sheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Status de disponibilidade"
      >
        <div className="space-y-2">
          {availabilityOptions.map((option) => (
            <button
              key={option}
              onClick={() => {
                onChangeAvailability(option);
                setSheetOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl p-3.5 transition-colors ${
                user.availability === option
                  ? 'bg-coral-50 ring-1 ring-coral-200'
                  : 'bg-gray-50'
              }`}
            >
              <span className="text-sm font-medium text-gray-800">{option}</span>
              <span
                className={`h-4 w-4 rounded-full border-2 ${
                  user.availability === option
                    ? 'border-coral-500 bg-coral-500'
                    : 'border-gray-300'
                }`}
              />
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
