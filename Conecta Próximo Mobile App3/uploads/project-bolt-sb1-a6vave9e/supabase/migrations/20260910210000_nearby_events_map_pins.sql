/*
# Nearby events map pins — approximate coordinates only

## Overview
Adds ONE new SECURITY DEFINER function so the Grupos map can render pins
for nearby events. Does not touch `get_nearby_events`, `events` RLS, the
`public_events` view, or any user-location table/function — those stay
exactly as they are.

## Why a separate function instead of extending get_nearby_events
`get_nearby_events` deliberately never returns coordinates (it's used for
the event list/detail, which never needed them). Rather than change that
contract, this migration adds a second, narrow function whose ONLY job is
to return pin positions — nothing else about the event.

## What is returned, and why this is still privacy-safe
- Returns only `id`, `lat`, `lng` — no title, no venue, no owner, no user
  data of any kind. The frontend joins this against the event list it
  already fetched (by `id`) to render the pin's label/preview.
- Coordinates are ROUNDED to 3 decimal places (`round(x::numeric, 3)`),
  i.e. snapped to a ~100m grid — the same "approximate, never exact"
  principle used everywhere else in this app (distance_meters, not raw
  coordinates). This is a deliberate, evaluated exception to "never
  return event coordinates": event venues are public places people are
  meant to physically go to (unlike a person's private location), and
  ~100m precision is enough for a city-level pin without pinpointing an
  exact doorway.
- No user/profile coordinates are involved anywhere in this function.
- No pin represents a person — only events.

## Security
SECURITY DEFINER, SET search_path = public, same filters as
get_nearby_events (is_active, non-null coordinates, not-yet-ended,
within radius). Granted to anon + authenticated, consistent with events
being publicly discoverable content.
*/

CREATE OR REPLACE FUNCTION get_nearby_events_map_pins(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer DEFAULT 5000
)
RETURNS TABLE(
  id uuid,
  lat double precision,
  lng double precision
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
    round(ev.latitude::numeric, 3)::double precision,
    round(ev.longitude::numeric, 3)::double precision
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
        ) <= p_radius_m;
END;
$$;

GRANT EXECUTE ON FUNCTION get_nearby_events_map_pins(double precision, double precision, integer) TO anon, authenticated;
