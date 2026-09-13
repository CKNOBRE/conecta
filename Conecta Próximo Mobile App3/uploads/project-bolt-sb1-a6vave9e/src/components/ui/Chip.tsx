import type { ButtonHTMLAttributes } from 'react';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  tone?: 'coral' | 'dark';
}

/**
 * Filter/radius/interest pill per DESIGN_SOURCE_OF_TRUTH.md — selected =
 * solid fill (coral or dark, per tone), unselected = neutral gray-100.
 */
export function Chip({ selected, tone = 'coral', className = '', children, ...rest }: ChipProps) {
  const selectedBg = tone === 'dark' ? 'bg-gray-900 text-coral-500' : 'bg-coral-500 text-coral-800';
  return (
    <button
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors min-h-9 ${
        selected ? selectedBg : 'bg-gray-100 text-gray-600'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
