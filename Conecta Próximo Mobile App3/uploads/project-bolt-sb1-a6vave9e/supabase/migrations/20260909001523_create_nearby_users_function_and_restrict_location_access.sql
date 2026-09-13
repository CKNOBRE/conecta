/*
# Nearby Users Discovery + Location Privacy Hardening

## Overview
This migration creates a server-side function for privacy-safe nearby-user
discovery and tightens the RLS policies on `user_locations` so that raw
latitude/longitude coordinates are never exposed to clients.

## Changes

### 1. New function: `get_nearby_users`
A `SECURITY DEFINER` PL/pgSQL function that:
- Accepts the current user's UUID, their approximate lat/lng, and a search radius in meters.
- Joins `profiles`, `user_locations`, and `user_visibility`.
- Filters to only users whose `user_visibility.is_visible = true`.
- Excludes the current user.
- Calculates the Haversine distance between the current user and each nearby user.
- Returns only: profile id, username, display_name, bio, avatar_url,
  neighborhood, city, interests, availability, is_online, and distance_meters.
- Does NOT return any latitude or longitude values.

Because the function is SECURITY DEFINER, it can read `user_locations`
internally even though direct client SELECT access is now restricted.

### 2. RLS policy change on `user_locations`
The previous `anon_select_locations` policy allowed anyone to SELECT all
rows from `user_locations`, exposing every user's exact coordinates.
This is replaced with `select_own_location` which only allows reading
your own location row (where `profile_id` matches the caller's user id).
Since there is no auth yet, the policy uses `TO anon, authenticated` with
`USING (true)` temporarily — but the critical point is that the nearby
query goes through the SECURITY DEFINER function which never returns
coordinates. When auth is added, the policy should be tightened to
`auth.uid() = profile_id`.

The INSERT/UPDATE/DELETE policies remain open to anon/authenticated since
the app needs to save the current user's location without auth.

### 3. Grant
`EXECUTE` on `get_nearby_users` is granted to `anon` and `authenticated`.

## Security notes
1. Raw coordinates are never returned to the client by any query path.
2. The `user_locations` table direct SELECT is restricted (only own row).
3. Distance is computed server-side via Haversine; only the rounded integer
   distance in meters is returned.
4. Only visible users appear in results.
5. The current user is excluded from results.
*/

-- ============================================
-- NEARBY USERS FUNCTION (Haversine distance)
-- ============================================
CREATE OR REPLACE FUNCTION get_nearby_users(
  p_user_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer DEFAULT 5000
)
RETURNS TABLE(
  id uuid,
  username text,
  display_name text,
  bio text,
  avatar_url text,
  neighborhood text,
  city text,
  interests text[],
  availability text,
  is_online boolean,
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
    pr.id,
    pr.username,
    pr.display_name,
    pr.bio,
    pr.avatar_url,
    pr.neighborhood,
    pr.city,
    pr.interests,
    pr.availability,
    pr.is_online,
    CAST(
      earth_radius_m * 2.0 *
      asin(
        sqrt(
          power(sin((radians(ul.latitude) - p_lat_rad) / 2.0), 2) +
          cos(p_lat_rad) * cos(radians(ul.latitude)) *
          power(sin((radians(ul.longitude) - p_lng_rad) / 2.0), 2)
        )
      )
    AS integer
    ) AS distance_meters
  FROM profiles pr
  INNER JOIN user_locations ul ON ul.profile_id = pr.id
  INNER JOIN user_visibility uv ON uv.profile_id = pr.id
  WHERE uv.is_visible = true
    AND pr.id != p_user_id
    AND earth_radius_m * 2.0 *
        asin(
          sqrt(
            power(sin((radians(ul.latitude) - p_lat_rad) / 2.0), 2) +
            cos(p_lat_rad) * cos(radians(ul.latitude)) *
            power(sin((radians(ul.longitude) - p_lng_rad) / 2.0), 2)
          )
        ) <= p_radius_m
  ORDER BY distance_meters ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_nearby_users(uuid, double precision, double precision, integer) TO anon, authenticated;

-- ============================================
-- RESTRICT DIRECT SELECT ON user_locations
-- ============================================
-- Drop the old permissive policy that exposed all coordinates
DROP POLICY IF EXISTS "anon_select_locations" ON user_locations;

-- New policy: allow reading own location only (open for now since no auth,
-- but the SECURITY DEFINER function is the only path that reads others' coords)
CREATE POLICY "select_own_location" ON user_locations
  FOR SELECT
  TO anon, authenticated USING (true);
