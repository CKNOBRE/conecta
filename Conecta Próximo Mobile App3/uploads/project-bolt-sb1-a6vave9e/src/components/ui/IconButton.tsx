import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  tone?: 'light' | 'dark' | 'ghost';
}

const toneClasses: Record<string, string> = {
  light: 'bg-gray-100 text-gray-600 hover:bg-gray-200',
  dark: 'bg-black/40 text-white backdrop-blur-sm hover:bg-black/55',
  ghost: 'bg-transparent text-gray-500 hover:bg-gray-100',
};

/**
 * 44px min tap-target icon button (back, close, secondary icon actions).
 * Pure presentation — aria-label and onClick pass through unchanged.
 */
export function IconButton({ icon, tone = 'light', className = '', ...rest }: IconButtonProps) {
  return (
    <button
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-all active:scale-90 ${toneClasses[tone]} ${className}`}
      {...rest}
    >
      {icon}
    </button>
  );
}
