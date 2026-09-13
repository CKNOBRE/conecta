import { useMemo, useState, useCallback, useEffect } from 'react';
import { SlidersHorizontal, Loader2, AlertCircle, MapPinOff, ArrowRight } from 'lucide-react';
import type {
  CurrentUser,
  NearbyPerson,
  AvailabilityStatus,
  DistanceFilter,
  SortOption,
  LocalEvent,
} from '@/types';
import { advertisements } from '@/lib/mockData';
import {
  activateLocation,
  getNearbyUsers,
  type Coordinates,
} from '@/lib/locationService';
import { getFeaturedEvents } from '@/lib/eventService';
import { demoEvents } from '@/lib/mockEvents';
import { VisibilityControl } from '@/components/VisibilityControl';
import { LocationOnboarding } from '@/components/LocationOnboarding';
import { AdCarousel } from '@/components/AdCarousel';
import { FeaturedEventsCarousel } from '@/components/FeaturedEventsCarousel';
import { DiscoveryCard } from '@/components/DiscoveryCard';
import { Sheet } from '@/components/Sheet';
import { Avatar } from '@/components/Avatar';
import { Chip } from '@/components/ui/Chip';
import { Button } from '@/components/ui/Button';

interface ExploreScreenProps {
  user: CurrentUser;
  onToggleVisibility: () => void;
  onChangeAvailability: (status: AvailabilityStatus) => void;
  onStartChat: (person: NearbyPerson) => void;
  onOpenEvent: (eventId: string) => void;
}

const distanceFilters: { key: DistanceFilter; label: string }[] = [
  { key: '100m', label: 'Até 100 m' },
  { key: '1km', label: 'Até 1 km' },
  { key: '5km', label: 'Até 5 km' },
];

const sortOptions: SortOption[] = ['Mais próximos', 'Mais recentes', 'Disponíveis agora'];

const distanceLimits: Record<DistanceFilter, number> = {
  '100m': 100,
  '1km': 1000,
  '5km': 5000,
};

type LocationState =
  | { status: 'inactive' }
  | { status: 'activating' }
  | { status: 'active'; coords: Coordinates }
  | { status: 'denied' }
  | { status: 'error'; message: string };

type NearbyState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; people: NearbyPerson[] }
  | { status: 'error'; message: string };

export function ExploreScreen({
  user,
  onToggleVisibility,
  onChangeAvailability,
  onStartChat,
  onOpenEvent,
}: ExploreScreenProps) {
  const [locationState, setLocationState] = useState<LocationState>({
    status: 'inactive',
  });
  const [nearbyState, setNearbyState] = useState<NearbyState>({ status: 'idle' });
  const [distanceFilter, setDistanceFilter] = useState<DistanceFilter>('5km');
  const [sortBy, setSortBy] = useState<SortOption>('Mais próximos');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [featuredEvents, setFeaturedEvents] = useState<(LocalEvent & { isFeatured?: boolean })[]>([]);
  const [featuredIsDemo, setFeaturedIsDemo] = useState(false);

  // Selection (which events, free-vs-featured ordering, and randomization
  // among equally-eligible events) all happen server-side in
  // get_featured_events — this just loads the result once per activation.
  const loadFeaturedEvents = useCallback(async (coords: Coordinates) => {
    try {
      const events = await getFeaturedEvents(coords, 5000, 6);
      if (events.length === 0) {
        const shuffled = [...demoEvents].sort(() => Math.random() - 0.5);
        setFeaturedIsDemo(true);
        setFeaturedEvents(shuffled.slice(0, 6));
      } else {
        setFeaturedIsDemo(false);
        setFeaturedEvents(events);
      }
    } catch (err) {
      console.error('[ExploreScreen] Failed to load featured events:', err);
    }
  }, []);

  const fetchNearby = useCallback(
    async (coords: Coordinates) => {
      setNearbyState({ status: 'loading' });
      try {
        const people = await getNearbyUsers(coords, distanceLimits[distanceFilter]);
        setNearbyState({ status: 'success', people });
      } catch (err) {
        setNearbyState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Erro ao buscar pessoas próximas.',
        });
      }
    },
    [user.id, distanceFilter]
  );

  const handleActivate = useCallback(async () => {
    setLocationState({ status: 'activating' });
    const result = await activateLocation(user.id);

    if (result.status === 'success') {
      setLocationState({ status: 'active', coords: result.coords });
      setNearbyState({ status: 'loading' });
      try {
        setNearbyState({ status: 'success', people: result.nearby });
      } catch {
        setNearbyState({ status: 'error', message: 'Erro ao buscar pessoas próximas.' });
      }
      loadFeaturedEvents(result.coords);
      return { status: 'success' as const };
    }

    if (result.status === 'denied') {
      setLocationState({ status: 'denied' });
    } else if (result.status === 'unavailable') {
      setLocationState({ status: 'error', message: result.message });
    } else {
      setLocationState({ status: 'error', message: result.message });
    }
    return result;
  }, [user.id, loadFeaturedEvents]);

  useEffect(() => {
    if (locationState.status === 'active') {
      fetchNearby(locationState.coords);
    }
  }, [distanceFilter, locationState, fetchNearby]);

  const filteredPeople = useMemo(() => {
    if (nearbyState.status !== 'success') return [];

    let result = nearbyState.people.filter(
      (p) => p.distanceMeters <= distanceLimits[distanceFilter]
    );

    if (sortBy === 'Mais próximos') {
      result = [...result].sort((a, b) => a.distanceMeters - b.distanceMeters);
    } else if (sortBy === 'Mais recentes') {
      result = [...result].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    } else if (sortBy === 'Disponíveis agora') {
      result = result
        .filter((p) => p.isOnline && p.availability === 'Aberta a conversar')
        .sort((a, b) => a.distanceMeters - b.distanceMeters);
    }

    return result;
  }, [nearbyState, distanceFilter, sortBy]);

  useEffect(() => {
    setCurrentIndex(0);
  }, [distanceFilter, sortBy]);

  const currentPerson =
    filteredPeople.length > 0 ? filteredPeople[currentIndex % filteredPeople.length] : null;

  const nextPerson = useCallback(() => {
    setCurrentIndex((i) => i + 1);
  }, []);

  const showOnboarding = locationState.status === 'inactive' || locationState.status === 'denied' || locationState.status === 'error' || locationState.status === 'activating';

  return (
    <div className="px-4 pb-4">
      {/* Header */}
      <div className="flex items-center gap-3 pt-2 pb-4">
        <Avatar src={user.avatarUrl} alt={user.displayName} size="md" isOnline={user.visibility === 'visivel'} />
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Olá, {user.displayName} 👋</h1>
          <p className="text-sm text-gray-500">Tem gente e rolês perto de você.</p>
        </div>
      </div>

      {showOnboarding ? (
        <LocationOnboarding onActivate={handleActivate} />
      ) : (
        <div className="animate-fade-in">
          {/* Filter bar */}
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-gray-900">Pessoas próximas</h2>
            <button
              onClick={() => setFilterSheetOpen(true)}
              className="flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600"
            >
              <SlidersHorizontal size={14} />
              Filtros
            </button>
          </div>

          {/* Quick distance chips */}
          <div className="mb-3 flex gap-2 overflow-x-auto no-scrollbar">
            {distanceFilters.map((filter) => (
              <Chip
                key={filter.key}
                selected={distanceFilter === filter.key}
                onClick={() => setDistanceFilter(filter.key)}
              >
                {filter.label}
              </Chip>
            ))}
          </div>

          {/* People list */}
          {nearbyState.status === 'loading' && (
            <div className="flex items-center justify-center rounded-2xl bg-[#131813] p-8 shadow-card">
              <Loader2 size={24} className="animate-spin text-coral-500" />
              <span className="ml-2 text-sm text-gray-500">Buscando pessoas próximas...</span>
            </div>
          )}

          {nearbyState.status === 'error' && (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#131813] p-8 text-center shadow-card">
              <AlertCircle size={32} className="mb-2 text-coral-500" />
              <p className="text-sm font-medium text-gray-700">Não foi possível carregar pessoas próximas</p>
              <p className="mt-1 text-xs text-gray-400">{nearbyState.message}</p>
              <Button
                variant="primary"
                onClick={() => locationState.status === 'active' && fetchNearby(locationState.coords)}
                className="mt-3"
              >
                Tentar novamente
              </Button>
            </div>
          )}

          {nearbyState.status === 'success' && filteredPeople.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#131813] p-8 text-center shadow-card">
              <MapPinOff size={32} className="mb-2 text-gray-300" />
              <p className="text-sm font-medium text-gray-700">
                Não encontramos ninguém por perto agora.
              </p>
              <p className="mt-1 text-xs text-gray-400">
                Você pode aumentar o raio de descoberta ou tentar novamente mais tarde.
              </p>
            </div>
          )}

          {nearbyState.status === 'success' && filteredPeople.length > 0 && currentPerson && (
            <div>
              <p className="mb-2 text-xs font-semibold text-gray-400">
                {(currentIndex % filteredPeople.length) + 1} de {filteredPeople.length} por perto
              </p>
              <DiscoveryCard person={currentPerson} onStartChat={onStartChat} />
              {filteredPeople.length > 1 && (
                <Button variant="secondary" onClick={nextPerson} icon={<ArrowRight size={15} className="order-2" />} className="mt-3" fullWidth>
                  Próxima pessoa
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {!showOnboarding && featuredEvents.length > 0 && (
        <div className="mb-4 mt-5">
          <p className="mb-2 font-display text-lg font-bold text-gray-900">✦ Rolês em destaque</p>
          <FeaturedEventsCarousel events={featuredEvents} isDemo={featuredIsDemo} onOpenEvent={onOpenEvent} />
        </div>
      )}

      {!showOnboarding && (
        <div className="mb-4">
          <VisibilityControl
            user={user}
            onToggleVisibility={onToggleVisibility}
            onChangeAvailability={onChangeAvailability}
          />
        </div>
      )}

      {!showOnboarding && (
        <div className="mb-4">
          <AdCarousel ads={advertisements} />
        </div>
      )}

      {/* Filter sheet */}
      <Sheet
        isOpen={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filtros e ordenação"
      >
        <div className="space-y-5">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-700">Distância</h3>
            <div className="space-y-2">
              {distanceFilters.map((filter) => (
                <button
                  key={filter.key}
                  onClick={() => setDistanceFilter(filter.key)}
                  className={`flex w-full items-center justify-between rounded-xl p-3.5 transition-colors ${
                    distanceFilter === filter.key
                      ? 'bg-coral-50 ring-1 ring-coral-200'
                      : 'bg-gray-50'
                  }`}
                >
                  <span className="text-sm font-medium text-gray-800">{filter.label}</span>
                  <span
                    className={`h-4 w-4 rounded-full border-2 ${
                      distanceFilter === filter.key
                        ? 'border-coral-500 bg-coral-500'
                        : 'border-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold text-gray-700">Ordenar por</h3>
            <div className="space-y-2">
              {sortOptions.map((option) => (
                <button
                  key={option}
                  onClick={() => setSortBy(option)}
                  className={`flex w-full items-center justify-between rounded-xl p-3.5 transition-colors ${
                    sortBy === option
                      ? 'bg-coral-50 ring-1 ring-coral-200'
                      : 'bg-gray-50'
                  }`}
                >
                  <span className="text-sm font-medium text-gray-800">{option}</span>
                  <span
                    className={`h-4 w-4 rounded-full border-2 ${
                      sortBy === option
                        ? 'border-coral-500 bg-coral-500'
                        : 'border-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </Sheet>
    </div>
  );
}
