import type { ReactNode } from 'react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

/**
 * Screen/section title pattern per DESIGN_SOURCE_OF_TRUTH.md:
 * font-display text-2xl bold title + text-sm gray-500 subtitle, with an
 * optional right-aligned action (e.g. "Filtros", "+ Criar rolê").
 */
export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-3 pt-2 pb-3">
      <div>
        <h1 className="font-display text-2xl font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
