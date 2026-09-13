import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  MapPin,
  Navigation,
  Clock,
  Heart,
  CalendarCheck,
  Plus,
  X,
  Pencil,
  Trash2,
} from 'lucide-react';
import { LocationOnboarding } from '@/components/LocationOnboarding';
import type {
  CurrentUser,
  LocalEvent,
  EventQuickFilter,
  EventDistanceFilter,
  EventParticipationSummary,
  EventMapPin,
} from '@/types';
import { requestDeviceLocation, getNearbyEvents, getNearbyEventPins, type Coordinates } from '@/lib/locationService';
import { formatDistance, formatEventDate, formatEventTime } from '@/lib/format';
import {
  getEventParticipationSummary,
  getEventsParticipationSummaries,
  setEventParticipation,
  removeEventParticipation,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventForEdit,
  subscribeToEventParticipationCounts,
} from '@/lib/eventService';
import { EventCard } from '@/components/EventCard';
import { MediaCardSkeleton } from '@/components/Skeletons';
import { EventsMap, type MapPinDatum } from '@/components/EventsMap';
import { LocationPicker } from '@/components/LocationPicker';
import { MapErrorBoundary } from '@/components/MapErrorBoundary';
import { demoEvents } from '@/lib/mockEvents';

interface GruposScreenProps {
  user: CurrentUser;
  initialEventId?: string | null;
  onInitialEventConsumed?: () => void;
}

type LocationState =
  | { status: 'inactive' }
  | { status: 'activating' }
  | { status: 'active'; coords: Coordinates }
  | { status: 'denied' }
  | { status: 'error'; message: string };

type EventsState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; events: LocalEvent[] }
  | { status: 'error'; message: string };

const quickFilters: { key: EventQuickFilter; label: string }[] = [
  { key: 'hoje', label: 'Hoje' },
  { key: 'amanha', label: 'Amanhã' },
  { key: 'fim_de_semana', label: 'Fim de semana' },
  { key: 'gratuitos', label: 'Grátis' },
  { key: 'meus_interesses', label: 'Meus interesses' },
];

const eventDistanceFilters: { key: EventDistanceFilter; label: string; meters: number }[] = [
  { key: '500m', label: '500 m', meters: 500 },
  { key: '1km', label: '1 km', meters: 1000 },
  { key: '3km', label: '3 km', meters: 3000 },
  { key: '5km', label: '5 km', meters: 5000 },
  { key: '10km', label: '10 km', meters: 10000 },
];

const eventCategories = ['Happy Hour', 'Arte e cultura', 'Esporte', 'Música', 'Tecnologia', 'Comunidade', 'Gastronomia', 'Outro'];

interface CreateEventFormState {
  title: string;
  description: string;
  category: string;
  date: string;
  time: string;
  venueName: string;
  neighborhood: string;
  city: string;
  isFree: boolean;
  lat: number | null;
  lng: number | null;
  locationLabel: string;
}

const emptyCreateForm: CreateEventFormState = {
  title: '',
  description: '',
  category: '',
  date: '',
  time: '',
  venueName: '',
  neighborhood: '',
  city: '',
  isFree: true,
  lat: null,
  lng: null,
  locationLabel: '',
};

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isThisWeekend(date: Date): boolean {
  const now = new Date();
  const end = new Date(now);
  end.setDate(now.getDate() + (7 - now.getDay() === 0 ? 7 : 7 - now.getDay()) + 1);
  const day = date.getDay();
  return date >= now && date <= end && (day === 0 || day === 6);
}

export function GruposScreen({ user, initialEventId, onInitialEventConsumed }: GruposScreenProps) {
  const [locationState, setLocationState] = useState<LocationState>({ status: 'inactive' });
  const [eventsState, setEventsState] = useState<EventsState>({ status: 'idle' });
  const [activeFilter, setActiveFilter] = useState<EventQuickFilter | null>(null);
  const [eventDistanceFilter, setEventDistanceFilter] = useState<EventDistanceFilter>('5km');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [usingDemo, setUsingDemo] = useState(false);
  const [participation, setParticipation] = useState<EventParticipationSummary | null>(null);
  const [participationLoading, setParticipationLoading] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [mapPins, setMapPins] = useState<EventMapPin[]>([]);
  const [selectedPinId, setSelectedPinId] = useState<string | null>(null);
  const [pinParticipation, setPinParticipation] = useState<EventParticipationSummary | null>(null);
  const [listParticipation, setListParticipation] = useState<Record<string, EventParticipationSummary>>({});
  const [listBusyId, setListBusyId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState<CreateEventFormState>(emptyCreateForm);
  const [createSubmitting, setCreateSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const radiusMeters = eventDistanceFilters.find((f) => f.key === eventDistanceFilter)?.meters ?? 5000;

  const consumedInitialEventRef = useRef(false);
  const selectedEventIdRef = useRef<string | null>(null);
  selectedEventIdRef.current = selectedEventId;

  // One channel for the whole screen (list + detail), not one per event
  // card — event_participation_counts carries no participant identity
  // (see migration), only aggregate numbers, so merging a live update into
  // state is always just overwriting a count with the latest server truth:
  // replaying the same value twice (e.g. once from our own optimistic
  // refetch, once from this Realtime echo) is a no-op, never a duplicate.
  useEffect(() => {
    const unsubscribe = subscribeToEventParticipationCounts((eventId, counts) => {
      setListParticipation((prev) => {
        if (!(eventId in prev) && selectedEventIdRef.current !== eventId) return prev;
        const existing = prev[eventId];
        return { ...prev, [eventId]: { myStatus: existing?.myStatus ?? null, ...counts } };
      });
      if (selectedEventIdRef.current === eventId) {
        setParticipation((prev) => (prev ? { ...prev, ...counts } : prev));
        setPinParticipation((prev) => (prev ? { ...prev, ...counts } : prev));
      }
    });
    return unsubscribe;
  }, []);

  const fetchEvents = useCallback(
    async (coords: Coordinates, radiusM: number) => {
      setEventsState({ status: 'loading' });
      setSelectedPinId(null);
      try {
        const [events, pins] = await Promise.all([
          getNearbyEvents(coords, radiusM),
          getNearbyEventPins(coords, radiusM).catch((err) => {
            console.error('[GruposScreen] Failed to load map pins:', err);
            return [];
          }),
        ]);
        if (events.length === 0) {
          setUsingDemo(true);
          setEventsState({ status: 'success', events: demoEvents });
          setMapPins([]);
          setListParticipation({});
        } else {
          setUsingDemo(false);
          setEventsState({ status: 'success', events });
          setMapPins(pins);
          getEventsParticipationSummaries(events.map((e) => e.id))
            .then(setListParticipation)
            .catch((err) => {
              console.error('[GruposScreen] Failed to load participation summaries:', err);
              setListParticipation({});
            });
        }
      } catch (err) {
        setEventsState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Erro ao buscar rolês próximos.',
        });
      }
    },
    []
  );

  const handleActivate = useCallback(async (): Promise<{
    status: 'success' | 'denied' | 'unavailable' | 'error';
    message?: string;
  }> => {
    setLocationState({ status: 'activating' });
    const result = await requestDeviceLocation();

    if (result.status === 'success') {
      setLocationState({ status: 'active', coords: result.coords });
      fetchEvents(result.coords, radiusMeters);
      return { status: 'success' };
    } else if (result.status === 'denied') {
      setLocationState({ status: 'denied' });
      return { status: 'denied' };
    } else {
      setLocationState({ status: 'error', message: result.message });
      return { status: result.status, message: result.message };
    }
  }, [fetchEvents, radiusMeters]);

  useEffect(() => {
    if (locationState.status === 'active') {
      fetchEvents(locationState.coords, radiusMeters);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radiusMeters]);

  // Deep-link from the Explorar featured carousel: activate location if
  // needed (reusing the same flow as the manual "Ativar localização" button)
  // then open the event's detail once it shows up in the fetched list —
  // never a second event-detail screen, just this same one, pre-opened.
  useEffect(() => {
    if (!initialEventId || consumedInitialEventRef.current) return;
    if (locationState.status === 'inactive') {
      handleActivate();
      return;
    }
    if (eventsState.status === 'success' && events.some((e) => e.id === initialEventId)) {
      setSelectedEventId(initialEventId);
      consumedInitialEventRef.current = true;
      onInitialEventConsumed?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialEventId, locationState.status, eventsState.status]);

  const events = eventsState.status === 'success' ? eventsState.events : [];

  const filteredEvents = events.filter((ev) => {
    if (!activeFilter) return true;
    const start = new Date(ev.startsAt);
    if (activeFilter === 'hoje') return isSameDay(start, new Date());
    if (activeFilter === 'amanha') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      return isSameDay(start, tomorrow);
    }
    if (activeFilter === 'fim_de_semana') return isThisWeekend(start);
    if (activeFilter === 'gratuitos') return ev.isFree;
    if (activeFilter === 'meus_interesses') {
      return user.interests.some((i) => i.toLowerCase() === ev.category.toLowerCase());
    }
    return true;
  });

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? null;
  const isDemoEvent = usingDemo;

  const todayCount = events.filter((ev) => isSameDay(new Date(ev.startsAt), new Date())).length;
  const weekendCount = events.filter((ev) => isThisWeekend(new Date(ev.startsAt))).length;

  const mapPinData: MapPinDatum[] = usingDemo
    ? demoEvents
        .filter((e): e is LocalEvent & { lat: number; lng: number } => e.lat != null && e.lng != null)
        .map((e) => ({ id: e.id, lat: e.lat, lng: e.lng, isDemo: true }))
    : mapPins.map((p) => ({ id: p.id, lat: p.lat, lng: p.lng, isDemo: false }));

  const selectedPinEvent = events.find((e) => e.id === selectedPinId) ?? null;
  const focusPin = mapPinData.find((p) => p.id === selectedPinId) ?? null;

  useEffect(() => {
    if (!selectedPinEvent || usingDemo) {
      setPinParticipation(null);
      return;
    }
    let cancelled = false;
    getEventParticipationSummary(selectedPinEvent.id)
      .then((summary) => {
        if (!cancelled) setPinParticipation(summary);
      })
      .catch(() => {
        if (!cancelled) setPinParticipation(null);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedPinEvent?.id, usingDemo]);

  const refreshParticipation = useCallback((eventId: string) => {
    setParticipationLoading(true);
    getEventParticipationSummary(eventId)
      .then((summary) => setParticipation(summary))
      .catch(() => setParticipation(null))
      .finally(() => setParticipationLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedEvent || isDemoEvent) {
      setParticipation(null);
      return;
    }
    refreshParticipation(selectedEvent.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedEvent?.id, isDemoEvent]);

  const toggleInterested = useCallback(async () => {
    if (!selectedEvent || isDemoEvent || mutating) return;
    setMutating(true);
    try {
      if (participation?.myStatus === 'interested') {
        await removeEventParticipation(selectedEvent.id, user.id);
      } else {
        await setEventParticipation(selectedEvent.id, user.id, 'interested');
      }
      refreshParticipation(selectedEvent.id);
    } catch (err) {
      console.error('[GruposScreen] Failed to update interest:', err);
    } finally {
      setMutating(false);
    }
  }, [selectedEvent, isDemoEvent, mutating, participation, user.id, refreshParticipation]);

  const toggleGoing = useCallback(async () => {
    if (!selectedEvent || isDemoEvent || mutating) return;
    setMutating(true);
    try {
      if (participation?.myStatus === 'going') {
        await removeEventParticipation(selectedEvent.id, user.id);
      } else {
        await setEventParticipation(selectedEvent.id, user.id, 'going');
      }
      refreshParticipation(selectedEvent.id);
    } catch (err) {
      console.error('[GruposScreen] Failed to update participation:', err);
    } finally {
      setMutating(false);
    }
  }, [selectedEvent, isDemoEvent, mutating, participation, user.id, refreshParticipation]);

  const refreshListParticipation = useCallback((eventId: string) => {
    getEventParticipationSummary(eventId)
      .then((summary) => setListParticipation((prev) => ({ ...prev, [eventId]: summary })))
      .catch(() => {});
  }, []);

  const toggleCardInterested = useCallback(
    async (eventId: string) => {
      if (usingDemo || listBusyId) return;
      setListBusyId(eventId);
      try {
        const current = listParticipation[eventId]?.myStatus;
        if (current === 'interested') {
          await removeEventParticipation(eventId, user.id);
        } else {
          await setEventParticipation(eventId, user.id, 'interested');
        }
        refreshListParticipation(eventId);
      } catch (err) {
        console.error('[GruposScreen] Failed to update interest from list:', err);
      } finally {
        setListBusyId(null);
      }
    },
    [usingDemo, listBusyId, listParticipation, user.id, refreshListParticipation]
  );

  const toggleCardGoing = useCallback(
    async (eventId: string) => {
      if (usingDemo || listBusyId) return;
      setListBusyId(eventId);
      try {
        const current = listParticipation[eventId]?.myStatus;
        if (current === 'going') {
          await removeEventParticipation(eventId, user.id);
        } else {
          await setEventParticipation(eventId, user.id, 'going');
        }
        refreshListParticipation(eventId);
      } catch (err) {
        console.error('[GruposScreen] Failed to update participation from list:', err);
      } finally {
        setListBusyId(null);
      }
    },
    [usingDemo, listBusyId, listParticipation, user.id, refreshListParticipation]
  );

  const submitCreateEvent = useCallback(async () => {
    if (locationState.status !== 'active') return;
    setCreateError(null);

    const title = createForm.title.trim();
    const category = createForm.category.trim();
    const venueName = createForm.venueName.trim();

    if (!title) return setCreateError('Informe o nome do rolê.');
    if (!category) return setCreateError('Escolha uma categoria.');
    if (!createForm.date || !createForm.time) return setCreateError('Informe a data e o horário.');
    if (!venueName) return setCreateError('Informe o local do rolê.');
    if (createForm.lat === null || createForm.lng === null) return setCreateError('Escolha onde o rolê vai acontecer no mapa.');

    const startsAt = new Date(`${createForm.date}T${createForm.time}`);
    if (Number.isNaN(startsAt.getTime())) return setCreateError('Data ou horário inválido.');
    if (startsAt.getTime() < Date.now()) return setCreateError('A data do rolê não pode estar no passado.');

    setCreateSubmitting(true);
    try {
      const payload = {
        title,
        description: createForm.description.trim(),
        category,
        startsAt: startsAt.toISOString(),
        venueName,
        neighborhood: createForm.neighborhood.trim(),
        city: createForm.city.trim(),
        isFree: createForm.isFree,
        lat: createForm.lat,
        lng: createForm.lng,
      };
      if (editingEventId) {
        await updateEvent(editingEventId, payload);
      } else {
        await createEvent(payload);
      }
      setShowCreateForm(false);
      setEditingEventId(null);
      setCreateForm(emptyCreateForm);
      fetchEvents(locationState.coords, radiusMeters);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Não foi possível criar o rolê agora.');
    } finally {
      setCreateSubmitting(false);
    }
  }, [createForm, locationState, radiusMeters, fetchEvents, editingEventId]);

  const startEditEvent = useCallback(async () => {
    if (!selectedEvent || isDemoEvent) return;
    try {
      const data = await getEventForEdit(selectedEvent.id);
      if (!data) {
        setCreateError('Não foi possível carregar este rolê para edição.');
        return;
      }
      const start = new Date(data.startsAt);
      setCreateForm({
        title: data.title,
        description: data.description,
        category: data.category,
        date: start.toISOString().slice(0, 10),
        time: start.toISOString().slice(11, 16),
        venueName: data.venueName,
        neighborhood: data.neighborhood,
        city: data.city,
        isFree: data.isFree,
        lat: data.lat,
        lng: data.lng,
        locationLabel: '',
      });
      setEditingEventId(selectedEvent.id);
      setCreateError(null);
      setShowCreateForm(true);
    } catch (err) {
      console.error('[GruposScreen] Failed to load event for edit:', err);
    }
  }, [selectedEvent, isDemoEvent]);

  const confirmDeleteEvent = useCallback(async () => {
    if (!selectedEvent || isDemoEvent || deleting) return;
    setDeleting(true);
    try {
      await deleteEvent(selectedEvent.id);
      setShowDeleteConfirm(false);
      setSelectedEventId(null);
      setMapPins((prev) => prev.filter((p) => p.id !== selectedEvent.id));
      setEventsState((prev) =>
        prev.status === 'success' ? { status: 'success', events: prev.events.filter((e) => e.id !== selectedEvent.id) } : prev
      );
      if (locationState.status === 'active') fetchEvents(locationState.coords, radiusMeters);
    } catch (err) {
      console.error('[GruposScreen] Failed to delete event:', err);
    } finally {
      setDeleting(false);
    }
  }, [selectedEvent, isDemoEvent, deleting, locationState, radiusMeters, fetchEvents]);


  if (showCreateForm) {
    return (
      <div className="px-4 pb-6">
        {showLocationPicker && locationState.status === 'active' && (
          <LocationPicker
            initialCenter={
              createForm.lat !== null && createForm.lng !== null
                ? { lat: createForm.lat, lng: createForm.lng }
                : locationState.coords
            }
            onClose={() => setShowLocationPicker(false)}
            onConfirm={(coords, label) => {
              setCreateForm((f) => ({ ...f, lat: coords.lat, lng: coords.lng, locationLabel: label }));
              setShowLocationPicker(false);
            }}
          />
        )}
        <div className="sticky top-0 z-10 -mx-4 mb-3 flex items-center justify-between bg-[#131813]/95 px-4 py-3 backdrop-blur">
          <h1 className="text-base font-bold text-gray-900">{editingEventId ? 'Editar rolê' : 'Criar rolê'}</h1>
          <button
            onClick={() => {
              setShowCreateForm(false);
              setEditingEventId(null);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-600">Nome do rolê *</label>
            <input
              value={createForm.title}
              onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Ex: Happy Hour na Vila"
              className="w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-coral-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-600">Descrição</label>
            <textarea
              value={createForm.description}
              onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Conte o que vai acontecer"
              rows={3}
              className="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-coral-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-600">Categoria *</label>
            <div className="flex flex-wrap gap-2">
              {eventCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCreateForm((f) => ({ ...f, category: cat }))}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    createForm.category === cat ? 'bg-coral-500 text-coral-800' : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600">Data *</label>
              <input
                type="date"
                value={createForm.date}
                onChange={(e) => setCreateForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-coral-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600">Horário *</label>
              <input
                type="time"
                value={createForm.time}
                onChange={(e) => setCreateForm((f) => ({ ...f, time: e.target.value }))}
                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm focus:border-coral-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-600">Gratuito ou pago</label>
            <div className="flex gap-2">
              <button
                onClick={() => setCreateForm((f) => ({ ...f, isFree: true }))}
                className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition-colors ${
                  createForm.isFree ? 'bg-teal-50 text-teal-500' : 'bg-gray-100 text-gray-500'
                }`}
              >
                Gratuito
              </button>
              <button
                onClick={() => setCreateForm((f) => ({ ...f, isFree: false }))}
                className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition-colors ${
                  !createForm.isFree ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-500'
                }`}
              >
                Pago
              </button>
            </div>
            <p className="mt-1 text-[11px] text-gray-400">Apenas informativo — nenhuma cobrança é processada.</p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-600">Local do rolê *</label>
            <input
              value={createForm.venueName}
              onChange={(e) => setCreateForm((f) => ({ ...f, venueName: e.target.value }))}
              placeholder="Nome do local (ex: Bar do Zé)"
              className="mb-2 w-full rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-coral-400 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={createForm.neighborhood}
                onChange={(e) => setCreateForm((f) => ({ ...f, neighborhood: e.target.value }))}
                placeholder="Bairro"
                className="rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-coral-400 focus:outline-none"
              />
              <input
                value={createForm.city}
                onChange={(e) => setCreateForm((f) => ({ ...f, city: e.target.value }))}
                placeholder="Cidade"
                className="rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm focus:border-coral-400 focus:outline-none"
              />
            </div>
            <p className="mt-1.5 flex items-center gap-1 text-[11px] text-gray-400">
              <MapPin size={11} />
              Nome e bairro são só informativos — o ponto exato do mapa é definido abaixo.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-gray-600">Onde será? *</label>
            <button
              onClick={() => setShowLocationPicker(true)}
              className="flex w-full items-center justify-between rounded-xl border border-gray-200 px-3.5 py-3 text-left"
            >
              <span className="flex items-center gap-2 text-sm text-gray-700">
                <MapPin size={16} className="text-coral-500" />
                {createForm.lat !== null
                  ? createForm.locationLabel || 'Local escolhido no mapa'
                  : 'Escolher no mapa'}
              </span>
              <span className="text-xs font-semibold text-coral-600">
                {createForm.lat !== null ? 'Alterar' : 'Selecionar'}
              </span>
            </button>
          </div>

          {createError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-500">{createError}</p>
          )}

          <button
            onClick={submitCreateEvent}
            disabled={createSubmitting}
            className="w-full rounded-xl bg-coral-500 py-3 text-sm font-bold text-coral-800 shadow-card transition-transform active:scale-95 disabled:opacity-60"
          >
            {createSubmitting ? (editingEventId ? 'Salvando...' : 'Criando...') : editingEventId ? 'Salvar alterações' : 'Publicar rolê'}
          </button>
        </div>
      </div>
    );
  }

  if (selectedEvent) {
    const isInterested = participation?.myStatus === 'interested';
    const isGoing = participation?.myStatus === 'going';
    const totalCount = (participation?.interestedCount ?? 0) + (participation?.goingCount ?? 0);

    return (
      <div className="animate-fade-in">
        <div className="relative h-48 bg-gradient-to-br from-coral-50 to-teal-50 safe-top">
          {selectedEvent.coverImageUrl ? (
            <img
              src={selectedEvent.coverImageUrl}
              alt={selectedEvent.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <span className="font-mono text-xs uppercase tracking-wide text-gray-400">
                capa do evento
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/50" />
          <button
            onClick={() => setSelectedEventId(null)}
            aria-label="Voltar"
            className="absolute left-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/40"
          >
            <ArrowLeft size={20} />
          </button>
        </div>

        <div className="px-4 pb-4">
          <div className="mt-3 flex items-center gap-2">
            <span className="rounded-full bg-coral-50 px-2.5 py-1 text-xs font-bold text-coral-600">
              {selectedEvent.category || 'Rolê'}
            </span>
            {selectedEvent.isFree && (
              <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-500">
                Gratuito
              </span>
            )}
            {isDemoEvent && (
              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-500">
                DEMO
              </span>
            )}
          </div>
          <h1 className="mt-2 text-lg font-extrabold text-gray-900">{selectedEvent.title}</h1>

          <div className="mt-3 space-y-1.5 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <Clock size={15} className="text-gray-400" />
              {formatEventDate(selectedEvent.startsAt)} · {formatEventTime(selectedEvent.startsAt)}
            </div>
            {(selectedEvent.venueName || selectedEvent.neighborhood) && (
              <div className="flex items-center gap-2">
                <MapPin size={15} className="text-gray-400" />
                {[selectedEvent.venueName, selectedEvent.neighborhood].filter(Boolean).join(' · ')}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Navigation size={15} className="text-gray-400" />
              {formatDistance(selectedEvent.distanceMeters)} de você
            </div>
          </div>

          {selectedEvent.description && (
            <p className="mt-3 text-sm text-gray-600">{selectedEvent.description}</p>
          )}

          {isDemoEvent ? (
            <p className="mt-3 text-xs text-gray-400">Este é um evento de demonstração.</p>
          ) : (
            <p className="mt-3 text-xs font-medium text-gray-500">
              {participationLoading
                ? 'Carregando...'
                : totalCount === 0
                ? 'Seja o primeiro a demonstrar interesse.'
                : `${participation?.interestedCount ?? 0} interessados · ${participation?.goingCount ?? 0} participantes`}
            </p>
          )}

          <div className="mt-4 flex gap-2">
            <button
              onClick={toggleInterested}
              disabled={isDemoEvent || mutating}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-bold transition-all active:scale-95 disabled:opacity-50 ${
                isInterested ? 'bg-coral-500 text-coral-800' : 'bg-coral-50 text-coral-600'
              }`}
            >
              <Heart size={16} className={isInterested ? 'fill-white' : ''} />
              Tenho interesse
            </button>
            <button
              onClick={toggleGoing}
              disabled={isDemoEvent || mutating}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-bold transition-all active:scale-95 disabled:opacity-50 ${
                isGoing ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-700'
              }`}
            >
              <CalendarCheck size={16} />
              Participar
            </button>
          </div>

          {selectedEvent.isMine && !isDemoEvent && (
            <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3">
              <button
                onClick={startEditEvent}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gray-100 py-2.5 text-xs font-bold text-gray-700 transition-all active:scale-95"
              >
                <Pencil size={14} />
                Editar rolê
              </button>
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-50 py-2.5 text-xs font-bold text-red-500 transition-all active:scale-95"
              >
                <Trash2 size={14} />
                Excluir rolê
              </button>
            </div>
          )}
        </div>

        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/40 px-6">
            <div className="w-full max-w-sm rounded-2xl bg-[#131813] p-5 shadow-card-lg">
              <h3 className="font-display text-base font-bold text-gray-900">Excluir este rolê?</h3>
              <p className="mt-1.5 text-sm text-gray-500">Essa ação não poderá ser desfeita.</p>
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  disabled={deleting}
                  className="flex-1 rounded-xl bg-gray-100 py-2.5 text-sm font-semibold text-gray-700 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmDeleteEvent}
                  disabled={deleting}
                  className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-bold text-white disabled:opacity-60"
                >
                  {deleting ? 'Excluindo...' : 'Excluir'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="px-4 pb-4">
      <div className="pt-2 pb-3 flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-gray-900">Rolês por perto</h1>
          <p className="text-sm text-gray-500">Vamos ver o que está acontecendo agora, perto de você.</p>
        </div>
        <button
          onClick={() => {
            setCreateError(null);
            setShowLocationPicker(false);
            setCreateForm({
              ...emptyCreateForm,
              lat: locationState.status === 'active' ? locationState.coords.lat : null,
              lng: locationState.status === 'active' ? locationState.coords.lng : null,
            });
            setShowCreateForm(true);
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-coral-500 px-3.5 py-2 text-xs font-bold text-coral-800 shadow-card transition-transform active:scale-95"
        >
          <Plus size={15} />
          Criar rolê
        </button>
      </div>

      {locationState.status !== 'active' ? (
        <LocationOnboarding
          onActivate={handleActivate}
          title="O que está acontecendo perto de você?"
          description="Ative sua localização para descobrir rolês, eventos e encontros próximos. Mostramos apenas a distância aproximada."
        />
      ) : (
        <div className="animate-fade-in">
          <div className="mb-3 flex items-center gap-1.5 text-xs text-gray-500">
            <MapPin size={13} />
            Baseado na sua localização aproximada
          </div>

          {eventsState.status === 'loading' && mapPinData.length === 0 ? (
            <div className="mb-3 flex items-center justify-center rounded-2xl bg-[#131813] p-8 shadow-card" style={{ height: 280 }}>
              <Loader2 size={24} className="animate-spin text-coral-500" />
            </div>
          ) : (
            <div className="mb-3">
              <MapErrorBoundary height={280}>
                <EventsMap
                center={locationState.coords}
                pins={mapPinData}
                selectedPinId={selectedPinId}
                focusPin={focusPin}
                onSelectPin={(id) => setSelectedPinId((prev) => (prev === id ? null : id))}
                overlay={
                  selectedPinEvent && (
                    <div className="rounded-2xl bg-[#131813] p-3.5 shadow-card-lg">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-coral-50 px-2 py-0.5 text-[11px] font-bold text-coral-600">
                          {selectedPinEvent.category || 'Rolê'}
                        </span>
                        {usingDemo && (
                          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-500">
                            DEMO
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-gray-900">{selectedPinEvent.title}</h3>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {formatEventDate(selectedPinEvent.startsAt)} · {formatEventTime(selectedPinEvent.startsAt)} ·{' '}
                        {formatDistance(selectedPinEvent.distanceMeters)}
                      </p>
                      {usingDemo ? (
                        <p className="mt-1 text-[11px] text-gray-400">Este é um evento de demonstração.</p>
                      ) : pinParticipation && pinParticipation.interestedCount + pinParticipation.goingCount > 0 ? (
                        <p className="mt-1 text-[11px] text-gray-500">
                          {pinParticipation.interestedCount} interessados · {pinParticipation.goingCount} participantes
                        </p>
                      ) : null}
                      <button
                        onClick={() => {
                          setSelectedEventId(selectedPinEvent.id);
                          setSelectedPinId(null);
                        }}
                        className="mt-2.5 w-full rounded-lg bg-coral-500 py-2.5 text-xs font-bold text-coral-800 transition-transform active:scale-95"
                      >
                        Ver rolê
                      </button>
                    </div>
                  )
                }
              />
              </MapErrorBoundary>
            </div>
          )}

          <div className="mb-4 flex gap-1.5 overflow-x-auto no-scrollbar">
            {eventDistanceFilters.map((f) => (
              <button
                key={f.key}
                onClick={() => setEventDistanceFilter(f.key)}
                className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  eventDistanceFilter === f.key
                    ? 'bg-coral-500 text-coral-800'
                    : 'bg-gray-100 text-gray-500'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mb-3">
            <p className="text-xs font-semibold text-gray-500">
              {mapPinData.length > 0
                ? `${mapPinData.length} rolês por perto`
                : 'Nenhum rolê nesse raio ainda'}
              {(todayCount > 0 || weekendCount > 0) &&
                ` · ${[todayCount > 0 ? `${todayCount} hoje` : null, weekendCount > 0 ? `${weekendCount} no fim de semana` : null]
                  .filter(Boolean)
                  .join(' · ')}`}
            </p>
          </div>

          <div className="mb-4 flex gap-2 overflow-x-auto no-scrollbar">
            <button
              onClick={() => setActiveFilter(null)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                !activeFilter ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'
              }`}
            >
              Todos
            </button>
            {quickFilters.map((f) => (
              <button
                key={f.key}
                onClick={() => setActiveFilter((prev) => (prev === f.key ? null : f.key))}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  activeFilter === f.key ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {eventsState.status === 'loading' && (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <MediaCardSkeleton key={i} />
              ))}
            </div>
          )}

          {eventsState.status === 'error' && (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#131813] p-8 text-center shadow-card">
              <AlertCircle size={32} className="mb-2 text-coral-500" />
              <p className="text-sm font-medium text-gray-700">Não foi possível carregar os rolês</p>
              <p className="mt-1 text-xs text-gray-400">{eventsState.message}</p>
            </div>
          )}

          {eventsState.status === 'success' && filteredEvents.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#131813] p-8 text-center shadow-card">
              <MapPin size={32} className="mb-2 text-gray-300" />
              <p className="text-sm font-medium text-gray-600">Nada por aqui com esse filtro</p>
              <p className="mt-1 text-xs text-gray-400">Tente outro filtro ou aumente o raio de busca.</p>
            </div>
          )}

          {eventsState.status === 'success' && filteredEvents.length > 0 && (
            <>
              {usingDemo && (
                <p className="mb-3 text-xs font-medium text-gray-400">
                  Ainda não há rolês cadastrados perto de você — mostrando dados de demonstração.
                </p>
              )}
              <h2 className="mb-2 text-sm font-bold text-gray-900">Rolês perto de você</h2>
              <div className="space-y-3">
                {filteredEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className={`rounded-2xl transition-shadow ${
                      ev.id === selectedPinId ? 'ring-2 ring-coral-400' : ''
                    }`}
                  >
                    <EventCard
                      event={ev}
                      isDemo={usingDemo}
                      onOpen={() => setSelectedPinId((prev) => (prev === ev.id ? null : ev.id))}
                      participation={listParticipation[ev.id]}
                      participationBusy={listBusyId === ev.id}
                      onToggleInterested={() => toggleCardInterested(ev.id)}
                      onToggleGoing={() => toggleCardGoing(ev.id)}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
