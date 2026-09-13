/*
# Enable Realtime replication for messages

## Overview
Supabase Realtime only emits `postgres_changes` events for tables that
are part of the `supabase_realtime` publication. `messages` was never
added to it, so no INSERT event could ever reach a subscribed client —
this is the only change needed to make the existing chat real-time.

## Security
This does NOT change or replace RLS. `messages` already has
`select_own_conversation_messages` (participant-scoped, added in
`20260910160000_real_auth_and_rls_hardening.sql`) — Supabase Realtime
evaluates that same SELECT policy per connected client's JWT before
delivering a postgres_changes event, so a client only ever receives
INSERT events for rows their existing RLS policy already lets them
SELECT. No table, policy, or grant is loosened by this migration; it
only turns on change broadcasting for a table whose read access was
already correctly scoped.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE messages;
  END IF;
END $$;
