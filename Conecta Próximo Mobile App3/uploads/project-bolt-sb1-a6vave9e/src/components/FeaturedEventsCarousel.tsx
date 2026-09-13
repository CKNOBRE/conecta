import { useRef, useState } from 'react';
import { Sparkles, MapPin } from 'lucide-react';
import type { LocalEvent } from '@/types';
import { formatDistance, formatEventDate, formatEventTime } from '@/lib/format';

interface FeaturedEventsCarouselProps {
  events: (LocalEvent & { isFeatured?: boolean })[];
  isDemo: boolean;
  onOpenEvent: (eventId: string) => void;
}

const categoryFallbackGradient: Record<string, string> = {
  'Happy Hour': 'from-coral-200 to-amber-100',
  'Música': 'from-teal-200 to-coral-100',
  'Esporte': 'from-teal-300 to-teal-50',
  'Arte e cultura': 'from-coral-300 to-teal-50',
  'Tecnologia': 'from-teal-200 to-gray-50',
  'Comunidade': 'from-coral-100 to-teal-100',
  'Gastronomia': 'from-amber-200 to-coral-100',
};

function fallbackGradient(category: string): string {
  return categoryFallbackGradient[category] || 'from-coral-100 to-teal-50';
}

/**
 * Reads as editorial "what's happening nearby" discovery, not an ad slot.
 * `isSponsored` is always false today (no paid placements exist yet) but
 * kept on the item shape so a future priority/sponsored tier can slot in
 * without reshaping this component.
 */
interface FeaturedItem {
  event: LocalEvent;
  isSponsored: boolean;
}

export function FeaturedEventsCarousel({ events, isDemo, onOpenEvent }: FeaturedEventsCarouselProps) {
  const items: FeaturedItem[] = events.map((event) => ({ event, isSponsored: !isDemo && !!event.isFeatured }));
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (items.length === 0) return null;

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el) return;
    const cardWidth = el.scrollWidth / items.length;
    setActiveIndex(Math.round(el.scrollLeft / cardWidth));
  };

  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5">
        <Sparkles size={15} className="text-coral-500" />
        <h2 className="font-display text-base font-bold text-gray-900">Rolês em destaque</h2>
      </div>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 no-scrollbar"
      >
        {items.map(({ event, isSponsored }) => (
          <button
            key={event.id}
            onClick={() => onOpenEvent(event.id)}
            className="relative block w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl border border-[#202220] bg-[#131813] text-left shadow-card transition-transform active:scale-[0.98]"
          >
            <div className={`relative h-36 bg-gradient-to-br ${fallbackGradient(event.category)}`}>
              {event.coverImageUrl && (
                <img src={event.coverImageUrl} alt={event.title} className="h-full w-full object-cover" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-coral-600">
                {formatEventDate(event.startsAt)} · {formatEventTime(event.startsAt)}
              </span>
              {isDemo && (
                <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2 py-1 text-[10px] font-bold text-white">
                  DEMO
                </span>
              )}
              {isSponsored && (
                <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-1 text-[10px] font-bold text-gray-600">
                  Patrocinado
                </span>
              )}
              <div className="absolute inset-x-0 bottom-0 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-white/80">
                  {event.category || 'Rolê'}
                </p>
                <h3 className="font-display text-base font-bold leading-tight text-white">{event.title}</h3>
              </div>
            </div>
            <div className="flex items-center justify-between px-3.5 py-2.5">
              <span className="flex items-center gap-1 text-xs text-gray-500">
                <MapPin size={12} />
                {formatDistance(event.distanceMeters)}
              </span>
              <span className="text-xs font-bold text-coral-600">Ver rolê</span>
            </div>
          </button>
        ))}
      </div>

      {items.length > 1 && (
        <div className="mt-2 flex justify-center gap-1.5">
          {items.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === activeIndex ? 'w-5 bg-coral-500' : 'w-1.5 bg-gray-300'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
