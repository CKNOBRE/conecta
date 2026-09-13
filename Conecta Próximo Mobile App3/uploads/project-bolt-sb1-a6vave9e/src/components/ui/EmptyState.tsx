import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

/**
 * Human, contextual empty state per DESIGN_SOURCE_OF_TRUTH.md — never a
 * bare "no results" line. Used for empty nearby-people/events/
 * conversations/channels lists.
 */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#202220] bg-[#131813] p-8 text-center shadow-card">
      <div className="mb-2 text-gray-300">{icon}</div>
      <p className="text-sm font-medium text-gray-700">{title}</p>
      {description && <p className="mt-1 text-xs text-gray-400">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
