import { MessageCircle } from 'lucide-react';
import type { NearbyPerson } from '@/types';
import { formatDistance } from '@/lib/format';
import { Avatar } from './Avatar';

interface PersonCardProps {
  person: NearbyPerson;
  onStartChat: (person: NearbyPerson) => void;
}

export function PersonCard({ person, onStartChat }: PersonCardProps) {
  const availabilityDot =
    person.availability === 'Aberta a conversar'
      ? 'bg-teal-500'
      : person.availability === 'Ocupada agora'
      ? 'bg-red-400'
      : 'bg-amber-400';

  return (
    <div className="rounded-2xl border border-[#202220] bg-[#131813] p-3.5 shadow-card transition-all press-lift hover:shadow-card-lg">
      <div className="flex items-start gap-3">
        <Avatar
          src={person.avatarUrl}
          alt={person.displayName}
          size="md"
          isOnline={person.isOnline}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between">
            <h3 className="truncate font-display text-base font-bold text-gray-900">
              {person.displayName}
            </h3>
            <span className="shrink-0 text-xs font-semibold text-coral-600">
              {formatDistance(person.distanceMeters)}
            </span>
          </div>
          <p className="truncate text-xs text-gray-400">@{person.username}</p>
          <p className="mt-0.5 truncate text-xs text-gray-500">{person.neighborhood}</p>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${availabilityDot}`} />
            <span className="text-[11px] text-gray-600">{person.availability}</span>
          </div>
        </div>
      </div>

      {person.interests.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {person.interests.slice(0, 3).map((interest, i) => (
            <span
              key={interest}
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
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
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-coral-50 py-2.5 text-sm font-semibold text-coral-600 transition-all active:scale-95 hover:bg-coral-100"
      >
        <MessageCircle size={16} />
        Conversar
      </button>
    </div>
  );
}
