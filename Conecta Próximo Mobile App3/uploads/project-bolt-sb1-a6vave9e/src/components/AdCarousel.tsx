import { useEffect, useState } from 'react';
import { Sparkles, ChevronRight } from 'lucide-react';
import type { Advertisement } from '@/types';
import { formatDistance } from '@/lib/format';

interface AdCarouselProps {
  ads: Advertisement[];
}

export function AdCarousel({ ads }: AdCarouselProps) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % ads.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [ads.length]);

  return (
    <div className="relative">
      <div className="overflow-hidden rounded-2xl shadow-card">
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${current * 100}%)` }}
        >
          {ads.map((item) => (
            <div key={item.id} className="min-w-full">
              <div className="relative h-36">
                <img
                  src={item.bannerUrl}
                  alt={item.advertiserName}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="mb-1 flex items-center gap-1.5">
                    <Sparkles size={12} className="text-coral-300" />
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-coral-200">
                      {item.advertiserName}
                    </span>
                  </div>
                  <p className="font-display text-base font-bold text-white">{item.title}</p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-[11px] text-white/70">
                      {formatDistance(item.distanceMeters)} de você
                    </span>
                    <button className="flex items-center gap-0.5 rounded-full bg-coral-500 px-3 py-1 text-xs font-semibold text-coral-800 transition-transform active:scale-95">
                      {item.ctaText}
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-2 flex justify-center gap-1.5">
        {ads.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            className={`h-1.5 rounded-full transition-all ${
              i === current ? 'w-5 bg-coral-500' : 'w-1.5 bg-gray-300'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
