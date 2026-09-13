import { supabase } from '@/lib/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { EventParticipationStatus, EventParticipationSummary } from '@/types';

interface SummaryRow {
  interested_count: number;
  going_count: number;
  my_status: string | null;
}

export async function getEventParticipationSummary(
  eventId: string
): Promise<EventParticipationSummary> {
  const { data, error } = await supabase.rpc('get_event_participation_summary', {
    p_event_id: eventId,
  });

  if (error) throw error;
  const row = (data as SummaryRow[] | null)?.[0];

  return {
    interestedCount: row?.interested_count ?? 0,
    goingCount: row?.going_count ?? 0,
    myStatus: (row?.my_status as EventParticipationStatus | null) ?? null,
  };
}

export async function getEventsParticipationSummaries(
  eventIds: string[]
): Promise<Record<string, EventParticipationSummary>> {
  if (eventIds.length === 0) return {};

  const { data, error } = await supabase.rpc('get_events_participation_summary', {
    p_event_ids: eventIds,
  });

  if (error) throw error;

  const result: Record<string, EventParticipationSummary> = {};
  for (const row of (data as (SummaryRow & { event_id: string })[] | null) ?? []) {
    result[row.event_id] = {
      interestedCount: row.interested_count ?? 0,
      goingCount: row.going_count ?? 0,
      myStatus: (row.my_status as EventParticipationStatus | null) ?? null,
    };
  }
  return result;
}

export async function setEventParticipation(
  eventId: string,
  profileId: string,
  status: EventParticipationStatus
): Promise<void> {
  const { error } = await supabase.from('event_participants').upsert(
    {
      event_id: eventId,
      profile_id: profileId,
      status,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'event_id,profile_id' }
  );

  if (error) throw error;
}

export async function removeEventParticipation(
  eventId: string,
  profileId: string
): Promise<void> {
  const { error } = await supabase
    .from('event_participants')
    .delete()
    .eq('event_id', eventId)
    .eq('profile_id', profileId);

  if (error) throw error;
}

interface CountsRow {
  event_id: string;
  interested_count: number;
  going_count: number;
}

/**
 * Live counters for whichever events are currently on screen. Backed by
 * event_participation_counts — a personal-data-free aggregate table (no
 * profile_id, no identity) kept in sync by a DB trigger on
 * event_participants, so this subscription can never leak who is
 * interested/going, only the numbers. One channel for the whole screen
 * (list + detail share it) rather than one subscription per event card.
 * Rows for events not currently rendered are filtered out client-side by
 * the caller before touching state.
 */
export function subscribeToEventParticipationCounts(
  onChange: (eventId: string, counts: { interestedCount: number; goingCount: number }) => void
): () => void {
  const channel: RealtimeChannel = supabase
    .channel('event_participation_counts')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'event_participation_counts' },
      (payload) => {
        const row = (payload.new ?? payload.old) as CountsRow | null;
        if (!row) return;
        onChange(row.event_id, {
          interestedCount: row.interested_count ?? 0,
          goingCount: row.going_count ?? 0,
        });
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export interface FeaturedEventRow extends Omit<import('@/types').LocalEvent, 'lat' | 'lng'> {
  isFeatured: boolean;
}

/**
 * Selection for the "Rolês em destaque" carousel. Randomization and the
 * free/paid ordering both happen server-side in get_featured_events —
 * this is just the typed wrapper, no client-side shuffling needed.
 */
export async function getFeaturedEvents(
  coords: { lat: number; lng: number },
  radiusM: number = 5000,
  limit: number = 6
): Promise<FeaturedEventRow[]> {
  const { data, error } = await supabase.rpc('get_featured_events', {
    p_lat: coords.lat,
    p_lng: coords.lng,
    p_radius_m: radiusM,
    p_limit: limit,
  });

  if (error) throw error;

  return ((data as Record<string, unknown>[]) ?? []).map((row) => ({
    id: row.id as string,
    title: row.title as string,
    description: (row.description as string) ?? '',
    coverImageUrl: (row.cover_image_url as string) ?? '',
    category: (row.category as string) ?? '',
    startsAt: row.starts_at as string,
    endsAt: (row.ends_at as string) ?? null,
    venueName: (row.venue_name as string) ?? '',
    neighborhood: (row.neighborhood as string) ?? '',
    city: (row.city as string) ?? '',
    isFree: row.is_free as boolean,
    isFeatured: row.is_featured as boolean,
    distanceMeters: row.distance_meters as number,
  }));
}

export interface CreateEventInput {
  title: string;
  description: string;
  category: string;
  startsAt: string;
  venueName: string;
  neighborhood: string;
  city: string;
  isFree: boolean;
  lat: number;
  lng: number;
}

/**
 * Creates a new event via the create_event RPC. The creator is always
 * derived server-side from auth.uid() — no created_by is ever sent from
 * the client. Coordinates are sent because they ARE this event's own
 * location (not the user's residence) and the RPC never echoes them
 * back; the app re-reads the event through the existing privacy-safe
 * get_nearby_events / map-pins path.
 */
export async function createEvent(input: CreateEventInput): Promise<string> {
  const { data, error } = await supabase.rpc('create_event', {
    p_title: input.title,
    p_description: input.description || null,
    p_category: input.category,
    p_starts_at: input.startsAt,
    p_venue_name: input.venueName || null,
    p_neighborhood: input.neighborhood || null,
    p_city: input.city || null,
    p_is_free: input.isFree,
    p_lat: input.lat,
    p_lng: input.lng,
  });

  if (error) throw error;
  return data as string;
}

/**
 * Reads back an event's editable fields (including its exact coordinates)
 * so the edit form/map picker can be prefilled. Owner-only server-side —
 * returns no row at all if the caller isn't the creator.
 */
export interface EditableEventData {
  title: string;
  description: string;
  category: string;
  startsAt: string;
  venueName: string;
  neighborhood: string;
  city: string;
  isFree: boolean;
  lat: number;
  lng: number;
}

export async function getEventForEdit(eventId: string): Promise<EditableEventData | null> {
  const { data, error } = await supabase.rpc('get_event_for_edit', { p_event_id: eventId });
  if (error) throw error;
  const row = (data as Record<string, unknown>[] | null)?.[0];
  if (!row) return null;

  return {
    title: row.title as string,
    description: (row.description as string) ?? '',
    category: (row.category as string) ?? '',
    startsAt: row.starts_at as string,
    venueName: (row.venue_name as string) ?? '',
    neighborhood: (row.neighborhood as string) ?? '',
    city: (row.city as string) ?? '',
    isFree: row.is_free as boolean,
    lat: row.latitude as number,
    lng: row.longitude as number,
  };
}

/**
 * Updates an event the caller owns via the update_event RPC — mirrors
 * create_event's validation and, like it, never accepts a client-supplied
 * owner id; ownership is checked server-side against auth.uid(). Commercial
 * fields (is_featured/featured_priority/featured_until) aren't parameters
 * here, so a regular creator has no path to change them.
 */
export async function updateEvent(eventId: string, input: CreateEventInput): Promise<void> {
  const { error } = await supabase.rpc('update_event', {
    p_event_id: eventId,
    p_title: input.title,
    p_description: input.description || null,
    p_category: input.category,
    p_starts_at: input.startsAt,
    p_venue_name: input.venueName || null,
    p_neighborhood: input.neighborhood || null,
    p_city: input.city || null,
    p_is_free: input.isFree,
    p_lat: input.lat,
    p_lng: input.lng,
  });

  if (error) throw error;
}

/**
 * Deletes an event the caller owns via the delete_event RPC. Ownership is
 * re-checked server-side (auth.uid() = created_by) even though RLS already
 * scopes DELETE the same way — the RPC raises a clear error instead of a
 * silent no-op if the event isn't found or isn't the caller's.
 * event_participants rows for it cascade automatically (existing FK).
 */
export async function deleteEvent(eventId: string): Promise<void> {
  const { error } = await supabase.rpc('delete_event', { p_event_id: eventId });
  if (error) throw error;
}
