import { MapPin, Clock, Heart, CalendarCheck } from 'lucide-react';
import type { LocalEvent, EventParticipationSummary } from '@/types';
import { formatDistance, formatEventDate, formatEventTime } from '@/lib/format';

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function whenLabel(startsAt: string): string {
  const start = new Date(startsAt);
  const now = new Date();
  const time = formatEventTime(startsAt);

  if (isSameDay(start, now)) return `Hoje · ${time}`;

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (isSameDay(start, tomorrow)) return `Amanhã · ${time}`;

  const day = start.getDay();
  const daysAhead = Math.round((start.getTime() - now.getTime()) / 86400000);
  if (daysAhead > 0 && daysAhead <= 6 && (day === 0 || day === 6)) return `Fim de semana · ${time}`;

  return `${formatEventDate(startsAt)} · ${time}`;
}

interface EventCardProps {
  event: LocalEvent;
  onOpen: () => void;
  isDemo?: boolean;
  participation?: EventParticipationSummary | null;
  participationBusy?: boolean;
  onToggleInterested?: () => void;
  onToggleGoing?: () => void;
}

export function EventCard({
  event,
  onOpen,
  isDemo,
  participation,
  participationBusy,
  onToggleInterested,
  onToggleGoing,
}: EventCardProps) {
  const isInterested = participation?.myStatus === 'interested';
  const isGoing = participation?.myStatus === 'going';
  const totalCount = (participation?.interestedCount ?? 0) + (participation?.goingCount ?? 0);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#202220] bg-[#131813] shadow-card transition-all press-lift hover:shadow-card-lg">
      <button onClick={onOpen} className="block w-full text-left">
        <div className="relative h-40 bg-gradient-to-br from-coral-50 to-teal-50">
          {event.coverImageUrl ? (
            <img src={event.coverImageUrl} alt={event.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="font-mono text-[11px] uppercase tracking-wide text-gray-400">
                capa do evento
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-coral-600">
            {event.category || 'Rolê'}
          </span>
          {isDemo && (
            <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2 py-1 text-[10px] font-bold text-white">
              DEMO
            </span>
          )}
          <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-gray-700">
            {formatDistance(event.distanceMeters)}
          </span>
        </div>
        <div className="p-3.5 pb-2">
          <h3 className="font-display text-base font-bold text-gray-900">{event.title}</h3>
          <div className="mt-1.5 flex items-center gap-3 text-xs text-gray-500">
            <span className="flex items-center gap-1">
              <Clock size={12} />
              {whenLabel(event.startsAt)}
            </span>
          </div>
          {(event.venueName || event.neighborhood) && (
            <div className="mt-1 flex items-center gap-1 text-xs text-gray-500">
              <MapPin size={12} />
              {event.venueName && <span>{event.venueName}</span>}
              {event.venueName && event.neighborhood && <span>·</span>}
              {event.neighborhood && <span>{event.neighborhood}</span>}
            </div>
          )}
          {event.isFree && (
            <span className="mt-2 inline-block rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-500">
              Gratuito
            </span>
          )}
        </div>
      </button>

      <div className="px-3.5 pb-3.5">
        {isDemo ? (
          <p className="text-[11px] text-gray-400">Dados de demonstração — sem interesse/participação reais.</p>
        ) : (
          <>
            {totalCount > 0 && (
              <p className="mb-2 text-[11px] text-gray-500">
                {participation?.interestedCount ?? 0} interessados · {participation?.goingCount ?? 0} participantes
              </p>
            )}
            <div className="flex gap-2">
              <button
                onClick={onToggleInterested}
                disabled={participationBusy}
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 ${
                  isInterested ? 'bg-coral-500 text-coral-800' : 'bg-coral-50 text-coral-600'
                }`}
              >
                <Heart size={13} className={isInterested ? 'fill-white' : ''} />
                Interesse
              </button>
              <button
                onClick={onToggleGoing}
                disabled={participationBusy}
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-2 text-xs font-bold transition-all active:scale-95 disabled:opacity-50 ${
                  isGoing ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                <CalendarCheck size={13} />
                Participar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
