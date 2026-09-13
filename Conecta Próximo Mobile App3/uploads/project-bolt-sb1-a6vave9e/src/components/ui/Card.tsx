import type { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  as?: 'div' | 'button';
  hero?: boolean;
  pressable?: boolean;
}

/**
 * Base surface for list/content cards per DESIGN_SOURCE_OF_TRUTH.md.
 * `hero` = rounded-3xl + shadow-card-lg (DiscoveryCard-scale cards);
 * default = rounded-2xl + shadow-card. `pressable` adds press-lift +
 * active:scale for clickable cards — never apply to a non-interactive card.
 */
export function Card({ as = 'div', hero, pressable, className = '', children, ...rest }: CardProps) {
  const Tag = as as 'div';
  return (
    <Tag
      className={`overflow-hidden border border-[#202220] bg-[#131813] ${hero ? 'rounded-3xl shadow-card-lg' : 'rounded-2xl shadow-card'} ${
        pressable ? 'press-lift transition-all active:scale-[0.98] cursor-pointer text-left' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
