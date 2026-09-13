import { supabase } from '@/lib/supabase';
import type { NearbyPerson, AvailabilityStatus, LocalEvent, EventMapPin } from '@/types';

export const DEFAULT_RADIUS_M = 5000;
export const DEFAULT_EVENTS_RADIUS_M = 5000;

export interface Coordinates {
  lat: number;
  lng: number;
}

export type LocationRequestResult =
  | { status: 'success'; coords: Coordinates }
  | { status: 'denied' }
  | { status: 'unavailable'; message: string };

export function requestDeviceLocation(): Promise<LocationRequestResult> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) {
      resolve({ status: 'unavailable', message: 'Geolocalização não suportada neste dispositivo.' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          status: 'success',
          coords: {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          },
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({ status: 'denied' });
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          resolve({ status: 'unavailable', message: 'Localização indisponível no momento.' });
        } else {
          resolve({ status: 'unavailable', message: 'Tempo esgotado ao obter localização.' });
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  });
}

export async function saveUserLocation(
  userId: string,
  coords: Coordinates
): Promise<void> {
  const { error } = await supabase
    .from('user_locations')
    .upsert(
      {
        profile_id: userId,
        latitude: coords.lat,
        longitude: coords.lng,
        accuracy_meters: 100,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'profile_id' }
    );

  if (error) {
    console.error('[locationService] Failed to save location:', error);
    throw error;
  }
}

interface NearbyUserRow {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  neighborhood: string | null;
  city: string | null;
  interests: string[] | null;
  availability: string;
  is_online: boolean;
  distance_meters: number;
}

export async function getNearbyUsers(
  coords: Coordinates,
  radiusM: number = DEFAULT_RADIUS_M
): Promise<NearbyPerson[]> {
  const { data, error } = await supabase.rpc('get_nearby_users', {
    p_lat: coords.lat,
    p_lng: coords.lng,
    p_radius_m: radiusM,
  });

  if (error) throw error;
  if (!data) return [];

  return (data as NearbyUserRow[]).map((row) => ({
    id: row.id,
    displayName: row.display_name,
    username: row.username,
    neighborhood: row.neighborhood ?? '',
    avatarUrl: row.avatar_url ?? '',
    availability: row.availability as AvailabilityStatus,
    isOnline: row.is_online,
    distanceMeters: row.distance_meters,
    interests: row.interests ?? [],
    bio: row.bio ?? '',
    createdAt: new Date().toISOString(),
  }));
}

interface NearbyEventRow {
  id: string;
  title: string;
  description: string | null;
  cover_image_url: string | null;
  category: string | null;
  starts_at: string;
  ends_at: string | null;
  venue_name: string | null;
  neighborhood: string | null;
  city: string | null;
  is_free: boolean;
  distance_meters: number;
  is_mine: boolean;
}

export async function getNearbyEvents(
  coords: Coordinates,
  radiusM: number = DEFAULT_EVENTS_RADIUS_M
): Promise<LocalEvent[]> {
  const { data, error } = await supabase.rpc('get_nearby_events', {
    p_lat: coords.lat,
    p_lng: coords.lng,
    p_radius_m: radiusM,
  });

  if (error) throw error;
  if (!data) return [];

  return (data as NearbyEventRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    coverImageUrl: row.cover_image_url ?? '',
    category: row.category ?? '',
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    venueName: row.venue_name ?? '',
    neighborhood: row.neighborhood ?? '',
    city: row.city ?? '',
    isFree: row.is_free,
    distanceMeters: row.distance_meters,
    isMine: row.is_mine,
  }));
}

interface MapPinRow {
  id: string;
  lat: number;
  lng: number;
}

export async function getNearbyEventPins(
  coords: Coordinates,
  radiusM: number = DEFAULT_EVENTS_RADIUS_M
): Promise<EventMapPin[]> {
  const { data, error } = await supabase.rpc('get_nearby_events_map_pins', {
    p_lat: coords.lat,
    p_lng: coords.lng,
    p_radius_m: radiusM,
  });

  if (error) throw error;
  if (!data) return [];

  return (data as MapPinRow[]).map((row) => ({ id: row.id, lat: row.lat, lng: row.lng }));
}

export async function activateLocation(
  userId: string
): Promise<
  | { status: 'success'; coords: Coordinates; nearby: NearbyPerson[] }
  | { status: 'denied' }
  | { status: 'unavailable'; message: string }
  | { status: 'error'; message: string }
> {
  const result = await requestDeviceLocation();

  if (result.status !== 'success') return result;

  try {
    await saveUserLocation(userId, result.coords);
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Erro ao salvar localização.',
    };
  }

  try {
    const nearby = await getNearbyUsers(result.coords);
    return { status: 'success', coords: result.coords, nearby };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Erro ao buscar pessoas próximas.',
    };
  }
}
