/*
# Realtime event participation counters

## Why not subscribe to event_participants directly
`event_participants` RLS (select_own_event_participation) scopes SELECT to
`auth.uid() = profile_id` — by design, so no one can see who else is
interested/going. Supabase Realtime enforces that same RLS per connection,
so a broad subscription to event_participants would either (a) deliver
nothing to anyone but the row's own owner, making cross-user realtime
impossible, or (b) require loosening SELECT to everyone, which would leak
participant identity (profile_id) on every INSERT/UPDATE/DELETE payload —
explicitly what this feature must never do.

## Solution: a personal-data-free aggregate table
`event_participation_counts` holds ONLY event_id + two integers, kept in
sync by a trigger on event_participants. It contains no profile_id, no
names — exactly the same "aggregate counts, no participant identity"
shape the existing get_event_participation_summary RPC already exposes,
just kept live instead of computed on demand. This table is safe to make
readable by anyone (like public_events) and safe to put on Realtime.

## Trigger
sync_event_participation_counts() recomputes both counters for the
affected event_id after any INSERT/UPDATE/DELETE on event_participants
and upserts them here. Runs as the function owner (not SECURITY DEFINER
needed for a trigger — it fires with the invoking statement's rights,
but writes only ever touch this single aggregate row).
*/

CREATE TABLE IF NOT EXISTS event_participation_counts (
  event_id uuid PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
  interested_count integer NOT NULL DEFAULT 0,
  going_count integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE event_participation_counts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_event_participation_counts" ON event_participation_counts;
CREATE POLICY "select_event_participation_counts" ON event_participation_counts FOR SELECT
  TO anon, authenticated USING (true);

-- No client-facing INSERT/UPDATE/DELETE grant — only the trigger writes here.
REVOKE INSERT, UPDATE, DELETE ON event_participation_counts FROM anon, authenticated;

CREATE OR REPLACE FUNCTION sync_event_participation_counts()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_event_id uuid := COALESCE(NEW.event_id, OLD.event_id);
BEGIN
  INSERT INTO event_participation_counts (event_id, interested_count, going_count, updated_at)
  VALUES (
    v_event_id,
    (SELECT COUNT(*) FROM event_participants WHERE event_id = v_event_id AND status = 'interested'),
    (SELECT COUNT(*) FROM event_participants WHERE event_id = v_event_id AND status = 'going'),
    now()
  )
  ON CONFLICT (event_id) DO UPDATE SET
    interested_count = EXCLUDED.interested_count,
    going_count = EXCLUDED.going_count,
    updated_at = now();
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_event_participation_counts ON event_participants;
CREATE TRIGGER trg_sync_event_participation_counts
  AFTER INSERT OR UPDATE OR DELETE ON event_participants
  FOR EACH ROW EXECUTE FUNCTION sync_event_participation_counts();

-- Backfill counts for any participation rows that already exist.
INSERT INTO event_participation_counts (event_id, interested_count, going_count, updated_at)
SELECT event_id,
       COUNT(*) FILTER (WHERE status = 'interested'),
       COUNT(*) FILTER (WHERE status = 'going'),
       now()
FROM event_participants
GROUP BY event_id
ON CONFLICT (event_id) DO UPDATE SET
  interested_count = EXCLUDED.interested_count,
  going_count = EXCLUDED.going_count,
  updated_at = now();

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'event_participation_counts'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE event_participation_counts;
  END IF;
END $$;
