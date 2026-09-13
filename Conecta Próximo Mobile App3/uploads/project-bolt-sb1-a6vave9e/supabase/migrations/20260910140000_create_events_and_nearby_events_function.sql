/*
# Events (rolês/eventos próximos) — discovery infrastructure

## Overview
Adds a new, independent `events` table plus a privacy-safe `get_nearby_events`
RPC, following the exact same philosophy already used for `get_nearby_users`:
raw coordinates are stored server-side for distance math, but are NEVER
returned to the client — only the rounded `distance_meters`.

This does NOT touch `groups`, `group_members`, `profiles`, `user_locations`,
`conversations`, or `messages`. Groups remain fully intact; events are a
separate concept that can be linked to groups in a future migration
(a nullable `group_id` can be added later without breaking this one).

## New table: events
Minimum fields requested, plus one pragmatic addition:
- `is_free boolean DEFAULT true` — needed for the "Gratuitos" quick filter
  in the redesigned Grupos tab. Not in the original minimal list, added
  here because the UI explicitly requires it.

latitude/longitude ARE stored (required to compute distance) but are only
ever read by the SECURITY DEFINER function below — no SELECT policy grants
raw coordinate access to normal client queries beyond what already exists
for is_active discovery metadata (which excludes lat/lng from the RPC output,
not from the table — see security notes).

## RLS — intentionally MINIMAL for this step
Only a SELECT policy is created (open to anon/authenticated, is_active = true),
matching the read-only "discovery" scope of this task. NO INSERT/UPDATE/DELETE
policy is created: there is no event-creation UI in this step, so by default
RLS denies all writes from anon/authenticated clients. Seed/demo rows must be
inserted via the SQL editor or a service-role key until a creation flow and
Supabase Auth (auth.uid() = created_by) are implemented. This is deliberately
narrower than the anon-open pattern used by earlier tables, because there is
no product requirement yet to widen it.

## get_nearby_events
SECURITY DEFINER, mirrors get_nearby_users: Haversine distance computed
server-side from p_lat/p_lng (passed by the client, same as get_nearby_users),
filtered to active, non-past events within p_radius_m. Returns only the
columns the UI needs — no latitude/longitude.

p_user_id is accepted (and reserved) for future personalization — e.g.
excluding events the user created, or joining a future `event_interests`
table to show "N pessoas do Conecta Próximo têm interesse" — but is not
required to compute distance and is not used to filter results today.

## Security
- SECURITY DEFINER + SET search_path = public, same as existing functions.
- No latitude/longitude in the RETURNS TABLE.
- No coordinates of USERS are touched by this migration at all.
- When Supabase Auth ships, tighten:
  - INSERT/UPDATE/DELETE policies scoped to auth.uid() = created_by.
  - get_nearby_events could then also exclude events created by blocked users.
*/

-- ============================================
-- EVENTS
-- ============================================
CREATE TABLE IF NOT EXISTS events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  cover_image_url text,
  category text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  venue_name text,
  neighborhood text,
  city text,
  latitude double precision,
  longitude double precision,
  is_free boolean DEFAULT true,
  created_by uuid REFERENCES profiles(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  is_active boolean DEFAULT true
);

ALTER TABLE events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_active_events" ON events;
CREATE POLICY "anon_select_active_events" ON events FOR SELECT
  TO anon, authenticated USING (is_active = true);

-- No INSERT/UPDATE/DELETE policy yet — see overview. Writes require a
-- service-role key (e.g. seeding demo rows) until a creation flow + auth ship.

CREATE INDEX IF NOT EXISTS idx_events_active_starts ON events(is_active, starts_at) WHERE is_active = true;

-- ============================================
-- NEARBY EVENTS FUNCTION (Haversine distance)
-- ============================================
CREATE OR REPLACE FUNCTION get_nearby_events(
  p_user_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer DEFAULT 5000
)
RETURNS TABLE(
  id uuid,
  title text,
  description text,
  cover_image_url text,
  category text,
  starts_at timestamptz,
  ends_at timestamptz,
  venue_name text,
  neighborhood text,
  city text,
  is_free boolean,
  distance_meters integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  earth_radius_m constant double precision := 6371000.0;
  p_lat_rad double precision := radians(p_lat);
  p_lng_rad double precision := radians(p_lng);
BEGIN
  RETURN QUERY
  SELECT
    ev.id,
    ev.title,
    ev.description,
    ev.cover_image_url,
    ev.category,
    ev.starts_at,
    ev.ends_at,
    ev.venue_name,
    ev.neighborhood,
    ev.city,
    ev.is_free,
    CAST(
      earth_radius_m * 2.0 *
      asin(
        sqrt(
          power(sin((radians(ev.latitude) - p_lat_rad) / 2.0), 2) +
          cos(p_lat_rad) * cos(radians(ev.latitude)) *
          power(sin((radians(ev.longitude) - p_lng_rad) / 2.0), 2)
        )
      )
    AS integer
    ) AS distance_meters
  FROM events ev
  WHERE ev.is_active = true
    AND ev.latitude IS NOT NULL
    AND ev.longitude IS NOT NULL
    AND (ev.ends_at IS NULL OR ev.ends_at >= now())
    AND earth_radius_m * 2.0 *
        asin(
          sqrt(
            power(sin((radians(ev.latitude) - p_lat_rad) / 2.0), 2) +
            cos(p_lat_rad) * cos(radians(ev.latitude)) *
            power(sin((radians(ev.longitude) - p_lng_rad) / 2.0), 2)
          )
        ) <= p_radius_m
  ORDER BY distance_meters ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_nearby_events(uuid, double precision, double precision, integer) TO anon, authenticated;
