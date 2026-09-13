/*
# Featured events architecture (no payments yet)

## Overview
Adds the minimum schema needed to later distinguish free vs. paid
featured placements in the "Rolês em destaque" carousel, without
building any billing. Today every eligible event has an equal random
chance of being selected — these columns exist so a future paid tier
can slot in by giving certain events priority, with zero UI/schema
rework later.

## New columns on events
- is_featured boolean DEFAULT false — future flag for a sponsored/paid
  placement. Always false for every event created today (create_event
  never sets it).
- featured_priority integer DEFAULT 0 — future ordering weight for paid
  placements (higher = more likely to surface). 0 for everyone today,
  which makes the ORDER BY in get_featured_events degrade to pure
  randomness across all eligible events — exactly the "free, random"
  MVP behavior asked for.
- featured_until timestamptz — future expiry for a paid placement
  window. NULL today; unused by get_featured_events until a paid tier
  reads it.

## Security — commercial fields are not editable by regular users
The existing "creator_update_own_events" policy (auth.uid() = created_by)
already lets a creator UPDATE their own row's ordinary fields (title,
description, etc). That policy is UNCHANGED. Instead, column-level
privileges are used to carve out the three commercial columns: even
though the row-level policy would otherwise pass, Postgres checks
column privileges first, so a REVOKE UPDATE on just these columns
blocks any authenticated user (including the event's own creator) from
setting is_featured/featured_priority/featured_until via a direct table
write or a future generic "edit event" feature — regardless of RLS.
Only a service-role connection (a future admin/sales tool, not built
here) can set them.

create_event is intentionally NOT changed to accept these as
parameters — new events are always inserted with the column defaults
(false / 0 / NULL), so there is no client-controlled path to set them
at creation either.

## get_featured_events RPC
Mirrors get_nearby_events (SECURITY DEFINER, Haversine distance, no
lat/lng in the result) but is a distinct function because its ordering
and purpose differ: it explicitly excludes ended events, orders by
is_featured DESC, featured_priority DESC, then random() as the
tiebreaker (today that tiebreaker is the ONLY thing that matters, since
every row is is_featured=false/priority=0 — giving every eligible
event an equal, random shot exactly as requested), and caps the result
via p_limit (default 6, capped at 20 server-side so a caller can't ask
for an unbounded scan).

## DEMO
Unrelated to this migration. Demo events are a client-side fallback
array (src/lib/mockEvents.ts) and never touch this table or RPC — they
cannot carry featured/priority status because they are not real rows.
*/

ALTER TABLE events
  ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS featured_priority integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS featured_until timestamptz;

CREATE INDEX IF NOT EXISTS idx_events_featured
  ON events(is_featured, featured_priority)
  WHERE is_active = true;

-- Commercial fields: carve out of the existing creator UPDATE grant.
-- creator_update_own_events (auth.uid() = created_by) is untouched —
-- this only removes column-level write access to these three columns,
-- for every authenticated user including the row's own creator.
REVOKE UPDATE (is_featured, featured_priority, featured_until) ON events FROM authenticated;

-- ============================================
-- GET FEATURED EVENTS (privacy-safe, random among eligible today)
-- ============================================
CREATE OR REPLACE FUNCTION get_featured_events(
  p_lat double precision,
  p_lng double precision,
  p_radius_m integer DEFAULT 5000,
  p_limit integer DEFAULT 6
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
  is_featured boolean,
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
  v_limit integer := LEAST(GREATEST(COALESCE(p_limit, 6), 1), 20);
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
    ev.is_featured,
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
    AND ev.starts_at >= now() - interval '2 hours'
    AND earth_radius_m * 2.0 *
        asin(
          sqrt(
            power(sin((radians(ev.latitude) - p_lat_rad) / 2.0), 2) +
            cos(p_lat_rad) * cos(radians(ev.latitude)) *
            power(sin((radians(ev.longitude) - p_lng_rad) / 2.0), 2)
          )
        ) <= p_radius_m
  ORDER BY ev.is_featured DESC, ev.featured_priority DESC, random()
  LIMIT v_limit;
END;
$$;

GRANT EXECUTE ON FUNCTION get_featured_events(double precision, double precision, integer, integer) TO anon, authenticated;
