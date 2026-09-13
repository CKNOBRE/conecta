/*
# Batched event participation summary (list performance)

## Overview
GruposScreen now shows real interest/participation counters directly on
each EventCard in the list, not only in the full-screen detail. Calling
the existing single-event `get_event_participation_summary` once per
visible card would mean N round-trips for N cards. This migration adds
ONE new function that takes an array of event ids and returns all of
their summaries in a single call — used only by the list; the detail
screen keeps using the existing single-event function (no need to touch
it, it's already correct and only ever called once per opened event).

Same security shape as the existing function: SECURITY DEFINER (needed
to aggregate everyone's rows for the counts), caller identity from
auth.uid() (never a client-supplied id), no participant identities
returned — only aggregate counts and the caller's own status per event.
*/

CREATE OR REPLACE FUNCTION get_events_participation_summary(
  p_event_ids uuid[]
)
RETURNS TABLE(
  event_id uuid,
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
    ids.id,
    COALESCE((
      SELECT COUNT(*)::integer FROM event_participants ep
      WHERE ep.event_id = ids.id AND ep.status = 'interested'
    ), 0),
    COALESCE((
      SELECT COUNT(*)::integer FROM event_participants ep
      WHERE ep.event_id = ids.id AND ep.status = 'going'
    ), 0),
    (
      SELECT ep.status FROM event_participants ep
      WHERE ep.event_id = ids.id AND ep.profile_id = v_caller
    )
  FROM unnest(p_event_ids) AS ids(id);
END;
$$;

GRANT EXECUTE ON FUNCTION get_events_participation_summary(uuid[]) TO authenticated;
