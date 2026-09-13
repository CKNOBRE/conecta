/*
# Real authentication (Supabase Auth) + RLS hardening to auth.uid()

## Overview
Wires the app's identity to Supabase Auth instead of a client-supplied
user id. Every RPC that used to accept a caller-identity parameter now
derives it from `auth.uid()` inside the function; every RLS policy on
tables holding private user data is rewritten from the old MVP
`USING (true)` pattern to `auth.uid()`-based ownership checks.

## profiles <-> auth.users
`profiles.id` was already a bare uuid PK (no FK). We now add a FK to
`auth.users(id)` so future profile rows are guaranteed to correspond to a
real authenticated user — but added as NOT VALID so it does not touch or
reject any pre-existing row (see "Known structural issue" below).

## Functions changed (signature changes — old overloads dropped)
- get_nearby_users(uuid, double precision, double precision, integer)
  -> get_nearby_users(double precision, double precision, integer)
  Caller identity + their discovery_preference now come from auth.uid()
  inside the function, never from a client-supplied id.
- get_or_create_conversation(uuid, uuid) -> get_or_create_conversation(uuid)
  Takes only the OTHER user's id; "self" is auth.uid().
- get_user_conversations_with_details(uuid) -> get_user_conversations_with_details()
  No params; caller is auth.uid().
- get_nearby_events(uuid, double precision, double precision, integer)
  -> get_nearby_events(double precision, double precision, integer)
  The old p_user_id was reserved but unused for filtering; dropped rather
  than kept as a trust-me client claim. Events stay publicly discoverable
  (GRANT to anon + authenticated), consistent with "events can be public".

All four are re-created with the same body semantics (SECURITY DEFINER,
SET search_path = public) plus the auth.uid() change described above.

## RLS rewritten to auth.uid() for:
- profiles: SELECT/UPDATE/DELETE scoped to `auth.uid() = id`; INSERT scoped
  to `auth.uid() = id` (used by the client's ensureProfile step right after
  signup). Cross-user profile reads (nearby people, conversation list) still
  work because get_nearby_users / get_user_conversations_with_details are
  SECURITY DEFINER and bypass RLS — direct table access no longer needs to
  be public.
- user_locations: SELECT/INSERT/UPDATE/DELETE scoped to `auth.uid() = profile_id`.
  get_nearby_users can still read everyone's coordinates internally (SECURITY
  DEFINER) to compute distance; it still never returns them to the client.
- user_visibility: same auth.uid()-scoped pattern.
- conversations: SELECT/INSERT/UPDATE/DELETE scoped to being a participant
  (`auth.uid() = participant_a OR auth.uid() = participant_b`).
- messages: SELECT/UPDATE scoped to being a participant of the parent
  conversation; INSERT additionally requires `auth.uid() = sender_id` —
  this is what makes "sending a message as someone else" impossible even
  if a bug ever passed the wrong sender_id from the client.

`events`, `channels`, `channel_posts`, `channel_subscribers`, `groups`,
`group_members`, `advertisers`, `advertisements`, `reports`, `blocks` are
UNCHANGED by this migration — out of scope for this step (no private
per-user data model to harden yet; revisit alongside their own features).

## Known structural issue — needs a product decision, not guessed here
The pre-existing "dev profile" row (id 00000000-0000-0000-0000-000000000001,
username 'marina') has no corresponding row in auth.users — it was created
before Supabase Auth existed in this app. Under the new auth.uid()-based
policies, that row (and its user_locations/user_visibility/conversations/
messages) becomes unreachable through the app (nobody can ever authenticate
AS that uuid). This migration deliberately does NOT delete it, rewrite it,
or try to auto-adopt it into a new account:
- Adding a hard-validated FK would not fail today (NOT VALID skips existing
  rows) but reassigning that row's id to a real auth uid would additionally
  require ON UPDATE CASCADE on every FK that references profiles(id), which
  does not exist today and is not added here.
- If you want to keep "Marina" as your own account: sign up for a real
  account first, then decide (with a service-role key, outside the app)
  whether to bulk-reassign the old rows' foreign keys to the new auth uid,
  or simply copy the profile fields over by hand. That is a one-time,
  operator-run decision, not something this migration should do silently.
- If you don't need that data: it is safe to leave in place (inert) or
  delete it later; nothing in the app will reference it anymore.
*/

-- ============================================
-- 1. profiles <-> auth.users (best-effort FK, non-destructive)
-- ============================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_id_fkey') THEN
    ALTER TABLE profiles
      ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;

-- ============================================
-- 2. profiles RLS -> auth.uid()
-- ============================================
DROP POLICY IF EXISTS "anon_select_profiles" ON profiles;
DROP POLICY IF EXISTS "anon_insert_profiles" ON profiles;
DROP POLICY IF EXISTS "anon_update_profiles" ON profiles;
DROP POLICY IF EXISTS "anon_delete_profiles" ON profiles;

CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE POLICY "delete_own_profile" ON profiles FOR DELETE
  TO authenticated USING (auth.uid() = id);

-- ============================================
-- 3. user_locations RLS -> auth.uid()
-- ============================================
DROP POLICY IF EXISTS "select_own_location" ON user_locations;
DROP POLICY IF EXISTS "anon_insert_locations" ON user_locations;
DROP POLICY IF EXISTS "anon_update_locations" ON user_locations;
DROP POLICY IF EXISTS "anon_delete_locations" ON user_locations;

CREATE POLICY "select_own_location" ON user_locations FOR SELECT
  TO authenticated USING (auth.uid() = profile_id);

CREATE POLICY "insert_own_location" ON user_locations FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "update_own_location" ON user_locations FOR UPDATE
  TO authenticated USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "delete_own_location" ON user_locations FOR DELETE
  TO authenticated USING (auth.uid() = profile_id);

-- ============================================
-- 4. user_visibility RLS -> auth.uid()
-- ============================================
DROP POLICY IF EXISTS "anon_select_visibility" ON user_visibility;
DROP POLICY IF EXISTS "anon_insert_visibility" ON user_visibility;
DROP POLICY IF EXISTS "anon_update_visibility" ON user_visibility;
DROP POLICY IF EXISTS "anon_delete_visibility" ON user_visibility;

CREATE POLICY "select_own_visibility" ON user_visibility FOR SELECT
  TO authenticated USING (auth.uid() = profile_id);

CREATE POLICY "insert_own_visibility" ON user_visibility FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "update_own_visibility" ON user_visibility FOR UPDATE
  TO authenticated USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "delete_own_visibility" ON user_visibility FOR DELETE
  TO authenticated USING (auth.uid() = profile_id);

-- ============================================
-- 5. conversations RLS -> auth.uid() (participant-scoped)
-- ============================================
DROP POLICY IF EXISTS "anon_select_conversations" ON conversations;
DROP POLICY IF EXISTS "anon_insert_conversations" ON conversations;
DROP POLICY IF EXISTS "anon_update_conversations" ON conversations;
DROP POLICY IF EXISTS "anon_delete_conversations" ON conversations;

CREATE POLICY "select_own_conversations" ON conversations FOR SELECT
  TO authenticated USING (auth.uid() = participant_a OR auth.uid() = participant_b);

CREATE POLICY "insert_own_conversations" ON conversations FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = participant_a OR auth.uid() = participant_b);

CREATE POLICY "update_own_conversations" ON conversations FOR UPDATE
  TO authenticated
  USING (auth.uid() = participant_a OR auth.uid() = participant_b)
  WITH CHECK (auth.uid() = participant_a OR auth.uid() = participant_b);

CREATE POLICY "delete_own_conversations" ON conversations FOR DELETE
  TO authenticated USING (auth.uid() = participant_a OR auth.uid() = participant_b);

-- ============================================
-- 6. messages RLS -> auth.uid() (participant-scoped, sender-enforced)
-- ============================================
DROP POLICY IF EXISTS "anon_select_messages" ON messages;
DROP POLICY IF EXISTS "anon_insert_messages" ON messages;
DROP POLICY IF EXISTS "anon_update_messages" ON messages;
DROP POLICY IF EXISTS "anon_delete_messages" ON messages;

CREATE POLICY "select_own_conversation_messages" ON messages FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_a = auth.uid() OR c.participant_b = auth.uid())
    )
  );

CREATE POLICY "insert_own_messages" ON messages FOR INSERT
  TO authenticated WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_a = auth.uid() OR c.participant_b = auth.uid())
    )
  );

CREATE POLICY "update_own_conversation_messages" ON messages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_a = auth.uid() OR c.participant_b = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
        AND (c.participant_a = auth.uid() OR c.participant_b = auth.uid())
    )
  );

-- No DELETE policy on messages (message deletion is not implemented).

-- ============================================
-- 7. get_nearby_users -> auth.uid()-based identity
-- ============================================
DROP FUNCTION IF EXISTS get_nearby_users(uuid, double precision, double precision, integer);

CREATE FUNCTION get_nearby_users(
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
  v_caller uuid := auth.uid();
  v_pref text;
BEGIN
  IF v_caller IS NULL THEN
    RETURN;
  END IF;

  SELECT discovery_preference INTO v_pref FROM profiles WHERE profiles.id = v_caller;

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
    AND pr.id != v_caller
    AND (
      v_pref IS NULL
      OR v_pref IN ('everyone', 'prefer_not_to_say', 'lgbtqia')
      OR (v_pref = 'men' AND pr.gender_identity = 'man')
      OR (v_pref = 'women' AND pr.gender_identity = 'woman')
      OR (v_pref = 'men_and_women' AND pr.gender_identity IN ('man', 'woman'))
    )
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

REVOKE ALL ON FUNCTION get_nearby_users(double precision, double precision, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_nearby_users(double precision, double precision, integer) TO authenticated;

-- ============================================
-- 8. get_or_create_conversation -> auth.uid() as caller
-- ============================================
DROP FUNCTION IF EXISTS get_or_create_conversation(uuid, uuid);

CREATE FUNCTION get_or_create_conversation(
  p_other_user_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  conv_id uuid;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'not authenticated';
  END IF;

  SELECT id INTO conv_id
  FROM conversations
  WHERE (participant_a = v_caller AND participant_b = p_other_user_id)
     OR (participant_a = p_other_user_id AND participant_b = v_caller)
  LIMIT 1;

  IF conv_id IS NOT NULL THEN
    RETURN conv_id;
  END IF;

  INSERT INTO conversations (participant_a, participant_b)
  VALUES (LEAST(v_caller, p_other_user_id), GREATEST(v_caller, p_other_user_id))
  RETURNING id INTO conv_id;

  RETURN conv_id;
END;
$$;

REVOKE ALL ON FUNCTION get_or_create_conversation(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_or_create_conversation(uuid) TO authenticated;

-- ============================================
-- 9. get_user_conversations_with_details -> auth.uid() as caller
-- ============================================
DROP FUNCTION IF EXISTS get_user_conversations_with_details(uuid);

CREATE FUNCTION get_user_conversations_with_details()
RETURNS TABLE(
  conversation_id uuid,
  other_user_id uuid,
  other_username text,
  other_display_name text,
  other_avatar_url text,
  other_neighborhood text,
  other_availability text,
  other_is_online boolean,
  last_message_content text,
  last_message_at timestamptz,
  unread_count integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
BEGIN
  IF v_caller IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    c.id AS conversation_id,
    CASE WHEN c.participant_a = v_caller THEN c.participant_b ELSE c.participant_a END AS other_user_id,
    p.username AS other_username,
    p.display_name AS other_display_name,
    p.avatar_url AS other_avatar_url,
    p.neighborhood AS other_neighborhood,
    p.availability AS other_availability,
    p.is_online AS other_is_online,
    lm.content AS last_message_content,
    COALESCE(lm.created_at, c.last_message_at) AS last_message_at,
    COALESCE((
      SELECT COUNT(*)::integer FROM messages m
      WHERE m.conversation_id = c.id
        AND m.sender_id != v_caller
        AND m.is_read = false
    ), 0) AS unread_count
  FROM conversations c
  INNER JOIN profiles p ON p.id = CASE WHEN c.participant_a = v_caller THEN c.participant_b ELSE c.participant_a END
  LEFT JOIN LATERAL (
    SELECT msg.content, msg.created_at FROM messages msg
    WHERE msg.conversation_id = c.id
    ORDER BY msg.created_at DESC
    LIMIT 1
  ) lm ON true
  WHERE c.participant_a = v_caller OR c.participant_b = v_caller
  ORDER BY COALESCE(lm.created_at, c.last_message_at) DESC;
END;
$$;

REVOKE ALL ON FUNCTION get_user_conversations_with_details() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_user_conversations_with_details() TO authenticated;

-- ============================================
-- 10. get_nearby_events -> drop unused client-supplied identity param
-- ============================================
DROP FUNCTION IF EXISTS get_nearby_events(uuid, double precision, double precision, integer);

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

GRANT EXECUTE ON FUNCTION get_nearby_events(double precision, double precision, integer) TO anon, authenticated;
