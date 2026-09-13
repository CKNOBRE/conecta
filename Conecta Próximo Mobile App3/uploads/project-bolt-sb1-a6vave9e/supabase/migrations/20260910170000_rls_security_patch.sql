/*
# RLS security patch — events coordinates, reports, blocks, channel_subscribers,
# group_members, channels/channel_posts write scope, advertisers/advertisements writes

## Scope
Security/RLS only. No UI, no component, no auth flow, no get_nearby_users,
no location system, no chat changes. get_nearby_events is untouched (its
RETURNS TABLE already excludes latitude/longitude — the problem was the
*table's own* RLS allowing direct SELECT of every column, not the RPC).

## 1. events -> public_events view (fixes the CRITICAL finding)
RLS restricts ROWS, not COLUMNS. The previous policy
(`USING (is_active = true)`) let any anon/authenticated client run
`select('latitude,longitude')` directly against `events` and get exact
coordinates. Fix:
- Drop the table's SELECT policy entirely (events keeps RLS enabled with
  NO select policy for anon/authenticated -> direct table reads return
  zero rows for those roles, full stop).
- REVOKE table-level grants from anon/authenticated as defense in depth
  (belt-and-suspenders on top of RLS).
- Create a VIEW `public_events` exposing only the safe columns (no
  latitude, no longitude, no created_by) and GRANT SELECT on the view to
  anon/authenticated. Views run with the view owner's privileges by
  default in Postgres (no `security_invoker`), so the owner (this
  migration's role) can read the RLS-protected table and hand back only
  the chosen columns — this is why the view sees rows the querying role
  cannot see directly.
- get_nearby_events is SECURITY DEFINER, so it runs with the function
  owner's privileges regardless of table grants — unaffected by the
  REVOKE. Not touched in this migration.
- The frontend already only calls the RPC (`getNearbyEvents` in
  locationService.ts uses `supabase.rpc('get_nearby_events', …)`), so no
  app code needs to change. `public_events` exists for any future direct
  read (e.g. an admin list) that should never see coordinates.

## 2. reports -> auth.uid()-scoped
Was fully public SELECT. Now: an authenticated user can only see and
create reports where they are the reporter (`auth.uid() = reporter_id`).
No UPDATE/DELETE policy created — the app has no such feature, so writes
beyond INSERT stay closed by default under RLS (no policy = denied).

## 3. blocks -> auth.uid()-scoped
Was fully public SELECT/write. Now: a user can only see, create, and
delete block rows where they are the blocker (`auth.uid() = blocker_id`).
Deliberately NOT letting the blocked_id see the row (would let a blocked
user discover who blocked them).

## 4. channel_subscribers -> auth.uid()-scoped
Was fully public SELECT/write. Now: a user can only see/create/update/
delete their OWN subscription row (`auth.uid() = subscriber_id`). This
does not touch `channels`/`channel_posts` visibility — public content
stays public; only the *subscription relationship* is locked down.

## 5. group_members -> auth.uid()-scoped
Was fully public SELECT/write. Now: a user can only see/create/update/
delete their OWN membership row (`auth.uid() = profile_id`). A future
"see who else is in a group I belong to" feature would need an
additional SELECT policy with a self-membership EXISTS check — not
added here since no current UI reads this table and it wasn't asked for.

## 6. channels / channel_posts -> writes scoped to owner, reads stay public
`channels` has `owner_id`. INSERT/UPDATE/DELETE now require
`auth.uid() = owner_id`. `channel_posts` has no owner column of its own,
but is always tied to a channel via `channel_id`, so its write policies
check ownership through `channels.owner_id` via EXISTS. SELECT on both
tables is left exactly as it was (public) — channel content is meant to
be publicly discoverable and CanaisScreen currently reads it (via mock
data only today, but the policy itself is unchanged either way).

## 7. groups -> NOT changed
`groups` (unlike `channels`) has no owner_id/created_by column at all.
Per instructions, no ownership column is invented here. Group *creation/
edit* write policy tightening is therefore not attempted in this patch —
documented as a limitation, to be revisited if/when `groups` gets an
owner column. Only `group_members` (item 5) was tightened, since that
table does have an identifying column (`profile_id`).

## 8. advertisers / advertisements -> writes closed, reads stay public
Neither table has any ownership column, and there is no admin system.
INSERT/UPDATE/DELETE policies are dropped and NOT recreated (no policy =
denied for those operations under RLS). SELECT policies are left as-is
(public) — this is demo/marketing content, not user data.

## Anon review
Anon keeps SELECT-only access to genuinely public content: `channels`,
`channel_posts`, `advertisers`, `advertisements`, and the new
`public_events` view. Anon loses ALL access (read and write) to `events`
directly, `reports`, `blocks`, `channel_subscribers`, and `group_members`
— those either hold private per-user data or, in the case of `events`,
column-level data that must never reach any unauthenticated or
authenticated client outside the RPC.
*/

-- ============================================
-- 1. EVENTS -> public_events view (no lat/lng, no created_by)
-- ============================================
DROP POLICY IF EXISTS "anon_select_active_events" ON events;
REVOKE ALL ON events FROM anon, authenticated;

CREATE OR REPLACE VIEW public_events AS
SELECT
  id,
  title,
  description,
  cover_image_url,
  category,
  starts_at,
  ends_at,
  venue_name,
  neighborhood,
  city,
  created_at,
  updated_at,
  is_active
FROM events
WHERE is_active = true;

GRANT SELECT ON public_events TO anon, authenticated;

-- ============================================
-- 2. REPORTS -> auth.uid()-scoped
-- ============================================
DROP POLICY IF EXISTS "anon_select_reports" ON reports;
DROP POLICY IF EXISTS "anon_insert_reports" ON reports;
DROP POLICY IF EXISTS "anon_update_reports" ON reports;
DROP POLICY IF EXISTS "anon_delete_reports" ON reports;

CREATE POLICY "select_own_reports" ON reports FOR SELECT
  TO authenticated USING (auth.uid() = reporter_id);

CREATE POLICY "insert_own_reports" ON reports FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = reporter_id);

-- No UPDATE/DELETE policy: not used by the app; writes beyond INSERT stay closed.

-- ============================================
-- 3. BLOCKS -> auth.uid()-scoped
-- ============================================
DROP POLICY IF EXISTS "anon_select_blocks" ON blocks;
DROP POLICY IF EXISTS "anon_insert_blocks" ON blocks;
DROP POLICY IF EXISTS "anon_update_blocks" ON blocks;
DROP POLICY IF EXISTS "anon_delete_blocks" ON blocks;

CREATE POLICY "select_own_blocks" ON blocks FOR SELECT
  TO authenticated USING (auth.uid() = blocker_id);

CREATE POLICY "insert_own_blocks" ON blocks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = blocker_id);

CREATE POLICY "delete_own_blocks" ON blocks FOR DELETE
  TO authenticated USING (auth.uid() = blocker_id);

-- No UPDATE policy: a block is created or removed, never edited in place.

-- ============================================
-- 4. CHANNEL_SUBSCRIBERS -> auth.uid()-scoped
-- ============================================
DROP POLICY IF EXISTS "anon_select_channel_subs" ON channel_subscribers;
DROP POLICY IF EXISTS "anon_insert_channel_subs" ON channel_subscribers;
DROP POLICY IF EXISTS "anon_update_channel_subs" ON channel_subscribers;
DROP POLICY IF EXISTS "anon_delete_channel_subs" ON channel_subscribers;

CREATE POLICY "select_own_channel_subscription" ON channel_subscribers FOR SELECT
  TO authenticated USING (auth.uid() = subscriber_id);

CREATE POLICY "insert_own_channel_subscription" ON channel_subscribers FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = subscriber_id);

CREATE POLICY "update_own_channel_subscription" ON channel_subscribers FOR UPDATE
  TO authenticated USING (auth.uid() = subscriber_id) WITH CHECK (auth.uid() = subscriber_id);

CREATE POLICY "delete_own_channel_subscription" ON channel_subscribers FOR DELETE
  TO authenticated USING (auth.uid() = subscriber_id);

-- ============================================
-- 5. GROUP_MEMBERS -> auth.uid()-scoped
-- ============================================
DROP POLICY IF EXISTS "anon_select_group_members" ON group_members;
DROP POLICY IF EXISTS "anon_insert_group_members" ON group_members;
DROP POLICY IF EXISTS "anon_update_group_members" ON group_members;
DROP POLICY IF EXISTS "anon_delete_group_members" ON group_members;

CREATE POLICY "select_own_group_membership" ON group_members FOR SELECT
  TO authenticated USING (auth.uid() = profile_id);

CREATE POLICY "insert_own_group_membership" ON group_members FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "update_own_group_membership" ON group_members FOR UPDATE
  TO authenticated USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "delete_own_group_membership" ON group_members FOR DELETE
  TO authenticated USING (auth.uid() = profile_id);

-- ============================================
-- 6. CHANNELS -> writes scoped to owner_id, reads stay public
-- ============================================
DROP POLICY IF EXISTS "anon_insert_channels" ON channels;
DROP POLICY IF EXISTS "anon_update_channels" ON channels;
DROP POLICY IF EXISTS "anon_delete_channels" ON channels;
-- "anon_select_channels" (public read) intentionally left unchanged.

CREATE POLICY "insert_own_channel" ON channels FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "update_own_channel" ON channels FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "delete_own_channel" ON channels FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

-- ============================================
-- 6b. CHANNEL_POSTS -> writes scoped to the parent channel's owner_id
-- ============================================
DROP POLICY IF EXISTS "anon_insert_channel_posts" ON channel_posts;
DROP POLICY IF EXISTS "anon_update_channel_posts" ON channel_posts;
DROP POLICY IF EXISTS "anon_delete_channel_posts" ON channel_posts;
-- "anon_select_channel_posts" (public read) intentionally left unchanged.

CREATE POLICY "insert_own_channel_posts" ON channel_posts FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM channels c WHERE c.id = channel_posts.channel_id AND c.owner_id = auth.uid())
  );

CREATE POLICY "update_own_channel_posts" ON channel_posts FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM channels c WHERE c.id = channel_posts.channel_id AND c.owner_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM channels c WHERE c.id = channel_posts.channel_id AND c.owner_id = auth.uid()));

CREATE POLICY "delete_own_channel_posts" ON channel_posts FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM channels c WHERE c.id = channel_posts.channel_id AND c.owner_id = auth.uid())
  );

-- ============================================
-- 7. ADVERTISERS / ADVERTISEMENTS -> writes closed (no ownership column,
--    no admin system yet), reads stay public
-- ============================================
DROP POLICY IF EXISTS "anon_insert_advertisers" ON advertisers;
DROP POLICY IF EXISTS "anon_update_advertisers" ON advertisers;
DROP POLICY IF EXISTS "anon_delete_advertisers" ON advertisers;
-- "anon_select_advertisers" (public read) intentionally left unchanged.
-- No replacement write policy: INSERT/UPDATE/DELETE are now denied by
-- default (no policy) until an admin system exists.

DROP POLICY IF EXISTS "anon_insert_advertisements" ON advertisements;
DROP POLICY IF EXISTS "anon_update_advertisements" ON advertisements;
DROP POLICY IF EXISTS "anon_delete_advertisements" ON advertisements;
-- "anon_select_advertisements" (public read) intentionally left unchanged.
