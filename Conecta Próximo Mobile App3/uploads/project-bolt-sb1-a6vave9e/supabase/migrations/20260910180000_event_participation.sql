/*
# Event participation (interesse / participar) — real persistence

## Overview
Replaces the client-only "Tenho interesse"/"Participar" toggles in
GruposScreen with real, auth.uid()-scoped persistence, plus public
aggregate counters. Does not touch `events`, `get_nearby_events`,
`profiles`, `user_locations`, `conversations`, `messages`, `channels`,
`groups`, or any auth/RLS outside what this feature needs.

## New table: event_participants
One row per (event, profile) pair — a user is either "interested" or
"going" for a given event, never both at once (status is a single value
per row, changed in place via upsert rather than having two rows).
`UNIQUE(event_id, profile_id)` prevents duplicates.

`event_id` is a real FK to `events(id)`. This means a client can never
create a persisted participation row for a DEMO event (ids like
'demo-1'), because no such row exists in `events` — the FK insert would
fail. Demo events are additionally guarded in the UI (buttons disabled
with an explanatory note) so the failed insert is never actually
attempted, but the database itself is the real backstop.

## RLS — auth.uid()-scoped, no cross-user access
A user can SELECT/INSERT/UPDATE/DELETE only their OWN row
(`auth.uid() = profile_id`). This means a normal client query can never
see or touch another user's participation — and, since RLS restricts
rows (not aggregates), it also means a plain client query cannot count
everyone else's rows either. That's what the RPC below is for.

## get_event_participation_summary(p_event_id)
SECURITY DEFINER (so it can read every row to compute the two counts),
SET search_path = public. Returns only:
- interested_count (integer)
- going_count (integer)
- my_status ('interested' | 'going' | null) — the CALLER's own status,
  derived from auth.uid() inside the function, never from a client
  parameter.
No participant identities (profile_id, username, etc.) are ever
returned — only aggregate counts and the caller's own status.
*/

-- ============================================
-- EVENT_PARTICIPANTS
-- ============================================
CREATE TABLE IF NOT EXISTS event_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('interested', 'going')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(event_id, profile_id)
);

ALTER TABLE event_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_event_participation" ON event_participants FOR SELECT
  TO authenticated USING (auth.uid() = profile_id);

CREATE POLICY "insert_own_event_participation" ON event_participants FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "update_own_event_participation" ON event_participants FOR UPDATE
  TO authenticated USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "delete_own_event_participation" ON event_participants FOR DELETE
  TO authenticated USING (auth.uid() = profile_id);

CREATE INDEX IF NOT EXISTS idx_event_participants_event ON event_participants(event_id);
CREATE INDEX IF NOT EXISTS idx_event_participants_profile ON event_participants(profile_id);

-- ============================================
-- get_event_participation_summary (public counts + caller's own status)
-- ============================================
CREATE OR REPLACE FUNCTION get_event_participation_summary(
  p_event_id uuid
)
RETURNS TABLE(
  interested_count integer,
  going_count integer,
  my_status text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
BEGIN
  RETURN QUERY
  SELECT
    (SELECT COUNT(*)::integer FROM event_participants WHERE event_id = p_event_id AND status = 'interested'),
    (SELECT COUNT(*)::integer FROM event_participants WHERE event_id = p_event_id AND status = 'going'),
    (SELECT status FROM event_participants WHERE event_id = p_event_id AND profile_id = v_caller);
END;
$$;

GRANT EXECUTE ON FUNCTION get_event_participation_summary(uuid) TO authenticated;
