/*
# Event owner edit/delete support

## Scope
Adds ownership visibility to the read path (so the app can show
"Editar"/"Excluir" only to the creator) and a validated update RPC.
Does not touch groups, channels, chat, profiles, or historical
migrations. `event_participants` already cascades on event delete
(`event_id ... REFERENCES events(id) ON DELETE CASCADE`, added in
20260910180000) — no FK fix needed, no orphan rows possible.

## get_nearby_events: + is_mine
Adds a single boolean column, `is_mine := (ev.created_by = auth.uid())`.
This is NOT the created_by uuid itself — it never leaks who created an
event you don't own, only whether the row belongs to the caller. Demo
events (client-side only, never from this RPC) are never "mine".

## update_event RPC
Mirrors create_event: SECURITY DEFINER, validates the same required
fields, and only touches a row where created_by = auth.uid() (checked
explicitly inside the function, not just left to RLS) — a caller
passing another user's event id updates zero rows and gets a clear
error instead of a silent no-op. Only the same fields create_event
accepts are editable (title/description/category/starts_at/venue/
neighborhood/city/is_free/lat/lng). Commercial fields (is_featured,
featured_priority, featured_until) are not parameters here, so a
regular creator has no path to touch them — consistent with the
"criador não pode alterar campos comerciais" requirement.

## delete_event RPC
SECURITY DEFINER, deletes only a row owned by auth.uid(). Raises a
clear error if the event doesn't exist or isn't owned by the caller
(never a silent 0-row success), so the client can distinguish "not
found/not yours" from a real failure. event_participants rows cascade
automatically; is_featured events are simply removed from the table,
so they no longer appear in get_featured_events either.

Direct table UPDATE/DELETE already has matching RLS + GRANTs from
20260911100000 (defense in depth) — these RPCs are the primary,
validated path the app uses.
*/

DROP FUNCTION IF EXISTS get_nearby_events(double precision, double precision, integer);

CREATE FUNCTION get_nearby_events(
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
  distance_meters integer,
  is_mine boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  earth_radius_m constant double precision := 6371000.0;
  p_lat_rad double precision := radians(p_lat);
  p_lng_rad double precision := radians(p_lng);
  v_caller uuid := auth.uid();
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
    ) AS distance_meters,
    (v_caller IS NOT NULL AND ev.created_by = v_caller) AS is_mine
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

GRANT EXECUTE ON FUNCTION get_nearby_events(double precision, double precision, integer) TO anon, authenticated;

-- ============================================
-- UPDATE EVENT (validated, owner-only)
-- ============================================
CREATE OR REPLACE FUNCTION update_event(
  p_event_id uuid,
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
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_owner uuid;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Você precisa estar autenticado para editar um rolê.';
  END IF;

  SELECT created_by INTO v_owner FROM events WHERE id = p_event_id;
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'Rolê não encontrado.';
  END IF;
  IF v_owner <> v_caller THEN
    RAISE EXCEPTION 'Você só pode editar rolês que você criou.';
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
  IF p_lat IS NULL OR p_lng IS NULL OR p_lat < -90 OR p_lat > 90 OR p_lng < -180 OR p_lng > 180 THEN
    RAISE EXCEPTION 'Localização do rolê inválida.';
  END IF;

  UPDATE events SET
    title = trim(p_title),
    description = p_description,
    category = trim(p_category),
    starts_at = p_starts_at,
    venue_name = p_venue_name,
    neighborhood = p_neighborhood,
    city = p_city,
    is_free = COALESCE(p_is_free, true),
    latitude = p_lat,
    longitude = p_lng,
    updated_at = now()
  WHERE id = p_event_id AND created_by = v_caller;
END;
$$;

REVOKE ALL ON FUNCTION update_event(uuid, text, text, text, timestamptz, text, text, text, boolean, double precision, double precision) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION update_event(uuid, text, text, text, timestamptz, text, text, text, boolean, double precision, double precision) TO authenticated;

-- ============================================
-- GET EVENT FOR EDIT (owner-only; the one place a creator can read their
-- own event's exact coordinates back, to prefill the edit map picker —
-- never exposed to anyone else, and never through the public read path)
-- ============================================
CREATE OR REPLACE FUNCTION get_event_for_edit(p_event_id uuid)
RETURNS TABLE(
  id uuid,
  title text,
  description text,
  category text,
  starts_at timestamptz,
  venue_name text,
  neighborhood text,
  city text,
  is_free boolean,
  latitude double precision,
  longitude double precision
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Você precisa estar autenticado.';
  END IF;

  RETURN QUERY
  SELECT ev.id, ev.title, ev.description, ev.category, ev.starts_at,
         ev.venue_name, ev.neighborhood, ev.city, ev.is_free, ev.latitude, ev.longitude
  FROM events ev
  WHERE ev.id = p_event_id AND ev.created_by = v_caller;
END;
$$;

REVOKE ALL ON FUNCTION get_event_for_edit(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_event_for_edit(uuid) TO authenticated;

-- ============================================
-- DELETE EVENT (owner-only; cascades event_participants)
-- ============================================
CREATE OR REPLACE FUNCTION delete_event(p_event_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_owner uuid;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Você precisa estar autenticado para excluir um rolê.';
  END IF;

  SELECT created_by INTO v_owner FROM events WHERE id = p_event_id;
  IF v_owner IS NULL THEN
    RAISE EXCEPTION 'Rolê não encontrado.';
  END IF;
  IF v_owner <> v_caller THEN
    RAISE EXCEPTION 'Você só pode excluir rolês que você criou.';
  END IF;

  DELETE FROM events WHERE id = p_event_id AND created_by = v_caller;
END;
$$;

REVOKE ALL ON FUNCTION delete_event(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION delete_event(uuid) TO authenticated;
