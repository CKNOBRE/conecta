import { MessageCircle } from 'lucide-react';
import type { NearbyPerson } from '@/types';
import { formatDistance } from '@/lib/format';

interface DiscoveryCardProps {
  person: NearbyPerson;
  onStartChat: (person: NearbyPerson) => void;
}

export function DiscoveryCard({ person, onStartChat }: DiscoveryCardProps) {
  const availabilityDot =
    person.availability === 'Aberta a conversar'
      ? 'bg-teal-500'
      : person.availability === 'Ocupada agora'
      ? 'bg-red-400'
      : 'bg-amber-400';

  return (
    <div className="overflow-hidden rounded-3xl border border-[#202220] bg-[#131813] shadow-card-lg">
      <div className="relative h-[26rem] bg-gradient-to-br from-coral-50 to-teal-50">
        {person.avatarUrl ? (
          <img
            src={person.avatarUrl}
            alt={person.displayName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="font-display text-7xl font-bold text-coral-200">
              {person.displayName.charAt(0)}
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

        <span className="absolute left-3.5 top-3.5 rounded-full bg-black/35 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          Perto de você
        </span>
        <span className="absolute right-3.5 top-3.5 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-gray-800 shadow-soft">
          {formatDistance(person.distanceMeters)}
        </span>

        <div className="absolute inset-x-0 bottom-0 p-5">
          <div className="mb-1.5 flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${availabilityDot}`} />
            <span className="text-xs font-semibold text-white/90">{person.availability}</span>
          </div>
          <h2 className="font-display text-2xl font-bold leading-tight text-white">{person.displayName}</h2>
          {person.neighborhood && (
            <p className="mt-0.5 text-sm text-white/75">{person.neighborhood}</p>
          )}
        </div>
      </div>

      <div className="p-5">
        {person.bio && <p className="text-sm leading-relaxed text-gray-600">"{person.bio}"</p>}
        {person.interests.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {person.interests.slice(0, 4).map((interest, i) => (
              <span
                key={interest}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  i % 2 === 0 ? 'bg-coral-50 text-coral-600' : 'bg-teal-50 text-teal-700'
                }`}
              >
                {interest}
              </span>
            ))}
          </div>
        )}
        <button
          onClick={() => onStartChat(person)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-coral-500 py-3.5 text-base font-bold text-coral-800 shadow-lift transition-all active:scale-95 hover:bg-coral-600"
        >
          <MessageCircle size={18} />
          Conversar
        </button>
      </div>
    </div>
  );
}
