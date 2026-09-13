/*
# Channel subscriber counts — public aggregate RPC

## Overview
`channel_subscribers` RLS (from 20260910170000_rls_security_patch.sql) is
already correctly scoped to `auth.uid() = subscriber_id` for SELECT/INSERT/
UPDATE/DELETE — a client can only ever see their OWN subscription row via
a normal query. That is exactly right for privacy, but it means a plain
client query can no longer compute "how many people subscribe to this
channel" (it would only ever count 0 or 1 — the caller's own row).

This migration adds one small SECURITY DEFINER function that returns
ONLY the aggregate count per channel — never subscriber identities — so
the Canais UI can show a real, bank-backed subscriber count without
loosening the row-level policy that protects the subscription relationship.

No RLS policy is changed by this migration — `channels`/`channel_posts`/
`channel_subscribers` policies were already correct from the prior
security patch (public read on channels/posts, owner-scoped writes,
subscriber-scoped subscription rows).
*/

CREATE OR REPLACE FUNCTION get_channel_subscriber_counts()
RETURNS TABLE(
  channel_id uuid,
  subscriber_count integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT cs.channel_id, COUNT(*)::integer
  FROM channel_subscribers cs
  WHERE cs.is_active = true
  GROUP BY cs.channel_id;
END;
$$;

GRANT EXECUTE ON FUNCTION get_channel_subscriber_counts() TO anon, authenticated;
