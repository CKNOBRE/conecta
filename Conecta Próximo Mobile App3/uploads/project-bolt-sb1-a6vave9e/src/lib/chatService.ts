import { supabase } from '@/lib/supabase';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Message, NearbyPerson, AvailabilityStatus } from '@/types';

export interface ConversationListItem {
  conversationId: string;
  otherUserId: string;
  otherUsername: string;
  otherDisplayName: string;
  otherAvatarUrl: string;
  otherNeighborhood: string;
  otherAvailability: AvailabilityStatus;
  otherIsOnline: boolean;
  lastMessageContent: string | null;
  lastMessageAt: string;
  unreadCount: number;
}

interface ConversationListRow {
  conversation_id: string;
  other_user_id: string;
  other_username: string;
  other_display_name: string;
  other_avatar_url: string | null;
  other_neighborhood: string | null;
  other_availability: string;
  other_is_online: boolean;
  last_message_content: string | null;
  last_message_at: string;
  unread_count: number;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export async function getOrCreateConversation(otherUserId: string): Promise<string> {
  const { data, error } = await supabase.rpc('get_or_create_conversation', {
    p_other_user_id: otherUserId,
  });

  if (error) {
    console.error('[chatService] getOrCreateConversation error:', error);
    throw error;
  }

  return data as string;
}

export async function getUserConversations(): Promise<ConversationListItem[]> {
  const { data, error } = await supabase.rpc('get_user_conversations_with_details');

  if (error) {
    console.error('[chatService] getUserConversations error:', error);
    throw error;
  }
  if (!data) return [];

  return (data as ConversationListRow[]).map((row) => ({
    conversationId: row.conversation_id,
    otherUserId: row.other_user_id,
    otherUsername: row.other_username,
    otherDisplayName: row.other_display_name,
    otherAvatarUrl: row.other_avatar_url ?? '',
    otherNeighborhood: row.other_neighborhood ?? '',
    otherAvailability: row.other_availability as AvailabilityStatus,
    otherIsOnline: row.other_is_online,
    lastMessageContent: row.last_message_content,
    lastMessageAt: row.last_message_at,
    unreadCount: row.unread_count,
  }));
}

export async function getConversationMessages(
  conversationId: string
): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, content, is_read, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[chatService] getConversationMessages error:', error);
    throw error;
  }
  if (!data) return [];

  return (data as MessageRow[]).map((row) => ({
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    content: row.content,
    isRead: row.is_read,
    createdAt: row.created_at,
  }));
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  content: string
): Promise<Message> {
  const trimmed = content.trim();
  if (!trimmed) throw new Error('Mensagem vazia');

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      content: trimmed,
      is_read: true,
    })
    .select('id, conversation_id, sender_id, content, is_read, created_at')
    .single();

  if (error) {
    console.error('[chatService] sendMessage error:', error);
    throw error;
  }

  const row = data as MessageRow;
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    content: row.content,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

export async function markConversationAsRead(
  conversationId: string,
  currentUserId: string
): Promise<void> {
  const { error } = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('conversation_id', conversationId)
    .neq('sender_id', currentUserId)
    .eq('is_read', false);

  if (error) {
    console.error('[chatService] markConversationAsRead error:', error);
  }
}

export function conversationListItemToNearbyPerson(
  item: ConversationListItem
): NearbyPerson {
  return {
    id: item.otherUserId,
    displayName: item.otherDisplayName,
    username: item.otherUsername,
    neighborhood: item.otherNeighborhood,
    avatarUrl: item.otherAvatarUrl,
    availability: item.otherAvailability,
    isOnline: item.otherIsOnline,
    distanceMeters: 0,
    interests: [],
    bio: '',
    createdAt: '',
  };
}

/**
 * Subscribes to new messages inserted into a single conversation via
 * Supabase Realtime (postgres_changes). Returns an unsubscribe function —
 * call it when the conversation changes or the chat is closed/unmounted.
 * RLS (`select_own_conversation_messages`) still governs which INSERTs the
 * server will ever deliver to this client; the `filter` here is just an
 * efficiency narrowing, not the security boundary.
 */
export function subscribeToConversationMessages(
  conversationId: string,
  onInsert: (message: Message) => void
): () => void {
  const channel: RealtimeChannel = supabase
    .channel(`messages:conversation:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        const row = payload.new as MessageRow;
        onInsert({
          id: row.id,
          conversationId: row.conversation_id,
          senderId: row.sender_id,
          content: row.content,
          isRead: row.is_read,
          createdAt: row.created_at,
        });
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
