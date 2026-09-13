/*
# User-created events (rolês) — creation RPC + ownership RLS

## Scope
Adds the ability for an authenticated user to create their own event.
Does not touch groups, group_members, profiles, user_locations, chat,
channels, or any historical migration. Only `events` gains write
capability; `event_participants`/`get_event_participation_summary` and
the map/RPC read path (`get_nearby_events`, `get_nearby_events_map_pins`,
`public_events`) are unchanged and untouched.

## Why an RPC instead of a raw table INSERT from the client
Coordinates on `events` are protected server-side by design (the
`public_events` view + revoked table grants fixed the earlier lat/lng
leak). Creation needs to write those same coordinates. Rather than
re-opening broad INSERT/SELECT access on the raw table to make that
possible, `create_event` is a SECURITY DEFINER function that:
  - takes auth.uid() as the creator (never a client-supplied created_by),
  - validates all required fields server-side,
  - inserts with created_by = auth.uid(),
  - returns only the new row's id (no coordinates echoed back to the
    client — the app already knows the coords it just sent, and reads
    the event back through the existing privacy-safe get_nearby_events
    path).

## RLS — defense in depth (not the primary write path)
Even though create_event runs as SECURITY DEFINER (bypassing RLS by
definition), explicit INSERT/UPDATE/DELETE policies are added scoped to
auth.uid() = created_by, and the matching GRANTs are restored to
`authenticated` only (never anon). This means if any future code ever
attempts a direct table write, it is still correctly confined to a
user's own rows — the RPC is not the only thing standing between a
user and someone else's event.

SELECT stays exactly as fixed previously: no SELECT grant on the raw
`events` table for anon/authenticated; reads go through
`get_nearby_events` / `get_nearby_events_map_pins` / `public_events`.

## Validation enforced by create_event
- caller must be authenticated (auth.uid() IS NOT NULL)
- title: required, non-empty after trim
- category: required, non-empty after trim
- starts_at: required, must not be in the past
- latitude/longitude: required, must be within valid ranges
No photo upload, no approval/moderation, no payments — all explicitly
out of scope for this step.
*/

-- ============================================
-- OWNERSHIP RLS (defense in depth; create_event is the primary path)
-- ============================================
GRANT INSERT, UPDATE, DELETE ON events TO authenticated;

DROP POLICY IF EXISTS "authenticated_insert_own_events" ON events;
CREATE POLICY "authenticated_insert_own_events" ON events FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "creator_update_own_events" ON events;
CREATE POLICY "creator_update_own_events" ON events FOR UPDATE
  TO authenticated USING (auth.uid() = created_by) WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "creator_delete_own_events" ON events;
CREATE POLICY "creator_delete_own_events" ON events FOR DELETE
  TO authenticated USING (auth.uid() = created_by);

-- ============================================
-- CREATE EVENT (validated, privacy-safe)
-- ============================================
CREATE OR REPLACE FUNCTION create_event(
  p_title text,
  p_description text,
  p_category text,
  p_starts_at timestamptz,
  p_venue_name text,
  p_neighborhood text,
  p_city text,
  p_is_free boolean,
  p_lat double precision,
  p_lng double precision
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_id uuid;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Você precisa estar autenticado para criar um rolê.';
  END IF;

  IF p_title IS NULL OR length(trim(p_title)) = 0 THEN
    RAISE EXCEPTION 'Informe o nome do rolê.';
  END IF;

  IF p_category IS NULL OR length(trim(p_category)) = 0 THEN
    RAISE EXCEPTION 'Escolha uma categoria.';
  END IF;

  IF p_starts_at IS NULL THEN
    RAISE EXCEPTION 'Informe a data e o horário do rolê.';
  END IF;

  IF p_starts_at < now() THEN
    RAISE EXCEPTION 'A data do rolê não pode estar no passado.';
  END IF;

  IF p_lat IS NULL OR p_lng IS NULL OR p_lat < -90 OR p_lat > 90 OR p_lng < -180 OR p_lng > 180 THEN
    RAISE EXCEPTION 'Localização do rolê inválida.';
  END IF;

  INSERT INTO events (
    title, description, category, starts_at, venue_name, neighborhood, city,
    is_free, latitude, longitude, created_by, is_active
  ) VALUES (
    trim(p_title), p_description, trim(p_category), p_starts_at,
    p_venue_name, p_neighborhood, p_city, COALESCE(p_is_free, true),
    p_lat, p_lng, v_caller, true
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION create_event(text, text, text, timestamptz, text, text, text, boolean, double precision, double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION create_event(text, text, text, timestamptz, text, text, text, boolean, double precision, double precision) TO authenticated;
