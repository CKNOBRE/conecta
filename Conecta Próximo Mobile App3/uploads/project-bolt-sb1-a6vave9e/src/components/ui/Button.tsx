import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'destructive';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
  fullWidth?: boolean;
}

const base = 'flex items-center justify-center gap-2 font-bold transition-all active:scale-95 disabled:opacity-40 rounded-xl';

const variantClasses: Record<Variant, string> = {
  primary: 'font-display bg-coral-500 text-coral-800 shadow-card hover:bg-coral-600',
  secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
  tertiary: 'bg-transparent text-gray-600 hover:bg-gray-100',
  destructive: 'bg-red-50 text-red-500 hover:bg-red-100',
};

/**
 * Design-system button per DESIGN_SOURCE_OF_TRUTH.md. Pure presentation —
 * behavior (onClick, disabled, type) passes straight through via
 * ButtonHTMLAttributes, so swapping a raw <button> for this component never
 * changes what it does, only how it looks.
 */
export function Button({
  variant = 'primary',
  loading,
  icon,
  fullWidth,
  disabled,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`${base} ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} py-3 px-4 text-sm min-h-11 ${className}`}
      {...rest}
    >
      {loading ? (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
