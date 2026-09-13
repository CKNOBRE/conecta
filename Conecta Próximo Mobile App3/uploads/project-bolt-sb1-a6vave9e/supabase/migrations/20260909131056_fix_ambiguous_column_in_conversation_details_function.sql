/*
# Fix ambiguous column reference in get_user_conversations_with_details

The LATERAL subquery used an unqualified `conversation_id` which conflicted
with the function's output column of the same name. Qualify it with the
table alias to remove ambiguity.
*/

CREATE OR REPLACE FUNCTION get_user_conversations_with_details(
  p_user_id uuid
)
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
BEGIN
  RETURN QUERY
  SELECT
    c.id AS conversation_id,
    CASE WHEN c.participant_a = p_user_id THEN c.participant_b ELSE c.participant_a END AS other_user_id,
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
        AND m.sender_id != p_user_id
        AND m.is_read = false
    ), 0) AS unread_count
  FROM conversations c
  INNER JOIN profiles p ON p.id = CASE WHEN c.participant_a = p_user_id THEN c.participant_b ELSE c.participant_a END
  LEFT JOIN LATERAL (
    SELECT msg.content, msg.created_at FROM messages msg
    WHERE msg.conversation_id = c.id
    ORDER BY msg.created_at DESC
    LIMIT 1
  ) lm ON true
  WHERE c.participant_a = p_user_id OR c.participant_b = p_user_id
  ORDER BY COALESCE(lm.created_at, c.last_message_at) DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION get_user_conversations_with_details(uuid) TO anon, authenticated;
