/*
# Advertisements coordinate exposure fix (mirrors public_events)

## Problem
`advertisements` has `target_latitude`/`target_longitude` (ad targeting
metadata). The existing policy (`USING (true)` for SELECT) permits any
anon/authenticated client to run
  supabase.from('advertisements').select('target_latitude,target_longitude')
and read exact targeting coordinates directly from the table. RLS
restricts rows, not columns, so the row-level policy alone cannot hide
these two columns.

## Fix
- REVOKE ALL table-level grants on `advertisements` from anon/authenticated
  (defense in depth, same as the events fix).
- Drop the existing anon-select-everything policy (moot once grants are
  revoked, but kept explicit for clarity/idempotency).
- Create view `public_advertisements` exposing only what the UI needs to
  render an ad: id, advertiser_id, advertiser_name (from advertisers,
  intentionally public marketing data), title, description, banner_url,
  cta_text, cta_url, start_date, end_date, is_active. Excludes
  target_latitude, target_longitude, target_radius_meters, impressions,
  clicks (internal ad-server metrics, not needed by any client).
- GRANT SELECT on the view to anon, authenticated.

## advertisers table
No coordinate columns here. Its own SELECT policy (`USING (true)`) stays
untouched — advertiser name/logo are meant to be public. Its write
policies were already closed in 20260910170000_rls_security_patch.sql.

## Frontend impact
None. ExploreScreen currently renders ads from src/lib/mockData.ts
(mock, not a live table query) — no code change is required. The view
exists so that any future real integration reads from
`public_advertisements` instead of the raw table, the same posture as
`public_events`.

## Not touched
events, event_participants, chat/messages, channels, profiles,
user_locations, the map. advertisers' RLS is left exactly as it was.
*/

DROP POLICY IF EXISTS "anon_select_advertisements" ON advertisements;
REVOKE ALL ON advertisements FROM anon, authenticated;

CREATE OR REPLACE VIEW public_advertisements AS
SELECT
  a.id,
  a.advertiser_id,
  adv.name AS advertiser_name,
  a.title,
  a.description,
  a.banner_url,
  a.cta_text,
  a.cta_url,
  a.start_date,
  a.end_date,
  a.is_active
FROM advertisements a
LEFT JOIN advertisers adv ON adv.id = a.advertiser_id
WHERE a.is_active = true
  AND (a.end_date IS NULL OR a.end_date > now());

GRANT SELECT ON public_advertisements TO anon, authenticated;
