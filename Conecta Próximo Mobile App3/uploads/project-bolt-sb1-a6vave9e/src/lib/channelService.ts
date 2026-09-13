import { supabase } from '@/lib/supabase';
import type { Channel, ChannelPost, ChannelSubscriptionSummary } from '@/types';

interface ChannelRow {
  id: string;
  owner_id: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  banner_url: string | null;
  subscription_price: number | string | null;
}

interface ProfileRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
}

interface ChannelPostRow {
  id: string;
  channel_id: string;
  title: string;
  content: string | null;
  image_url: string | null;
  is_exclusive: boolean;
  likes_count: number;
  created_at: string;
}

interface SubscriberCountRow {
  channel_id: string;
  subscriber_count: number;
}

function toChannel(row: ChannelRow, owner: ProfileRow | undefined, subscriberCount: number): Channel {
  return {
    id: row.id,
    ownerId: row.owner_id,
    ownerName: owner?.display_name ?? 'Criador',
    ownerAvatarUrl: owner?.avatar_url ?? '',
    name: row.name,
    description: row.description ?? '',
    avatarUrl: row.avatar_url ?? '',
    bannerUrl: row.banner_url ?? '',
    subscriberCount,
    subscriptionPrice: Number(row.subscription_price ?? 0),
    posts: [],
  };
}

export async function getChannels(): Promise<Channel[]> {
  const { data: channelRows, error } = await supabase
    .from('channels')
    .select('id, owner_id, name, description, avatar_url, banner_url, subscription_price')
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!channelRows || channelRows.length === 0) return [];

  const ownerIds = [...new Set(channelRows.map((c) => c.owner_id))];

  const [{ data: ownerRows, error: ownerError }, { data: countRows, error: countError }] = await Promise.all([
    supabase.from('profiles').select('id, display_name, avatar_url').in('id', ownerIds),
    supabase.rpc('get_channel_subscriber_counts'),
  ]);

  if (ownerError) throw ownerError;
  if (countError) throw countError;

  const ownerMap = new Map((ownerRows as ProfileRow[] | null ?? []).map((o) => [o.id, o]));
  const countMap = new Map(
    (countRows as SubscriberCountRow[] | null ?? []).map((r) => [r.channel_id, r.subscriber_count])
  );

  return (channelRows as ChannelRow[]).map((c) =>
    toChannel(c, ownerMap.get(c.owner_id), countMap.get(c.id) ?? 0)
  );
}

export async function getChannel(channelId: string): Promise<Channel | null> {
  const { data: c, error } = await supabase
    .from('channels')
    .select('id, owner_id, name, description, avatar_url, banner_url, subscription_price')
    .eq('id', channelId)
    .eq('is_active', true)
    .maybeSingle();

  if (error) throw error;
  if (!c) return null;

  const [{ data: owner, error: ownerError }, { data: countRows, error: countError }] = await Promise.all([
    supabase.from('profiles').select('id, display_name, avatar_url').eq('id', c.owner_id).maybeSingle(),
    supabase.rpc('get_channel_subscriber_counts'),
  ]);

  if (ownerError) throw ownerError;
  if (countError) throw countError;

  const count =
    (countRows as SubscriberCountRow[] | null ?? []).find((r) => r.channel_id === channelId)
      ?.subscriber_count ?? 0;

  return toChannel(c as ChannelRow, (owner as ProfileRow | null) ?? undefined, count);
}

export async function getChannelPosts(channelId: string): Promise<ChannelPost[]> {
  const { data, error } = await supabase
    .from('channel_posts')
    .select('id, channel_id, title, content, image_url, is_exclusive, likes_count, created_at')
    .eq('channel_id', channelId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  if (!data) return [];

  return (data as ChannelPostRow[]).map((p) => ({
    id: p.id,
    channelId: p.channel_id,
    title: p.title,
    content: p.content ?? '',
    imageUrl: p.image_url ?? undefined,
    isExclusive: p.is_exclusive,
    likesCount: p.likes_count,
    createdAt: p.created_at,
  }));
}

export async function getChannelSubscriptionSummary(
  channelId: string,
  userId: string
): Promise<ChannelSubscriptionSummary> {
  const [{ data: countRows, error: countError }, { data: ownRow, error: ownError }] = await Promise.all([
    supabase.rpc('get_channel_subscriber_counts'),
    supabase
      .from('channel_subscribers')
      .select('id')
      .eq('channel_id', channelId)
      .eq('subscriber_id', userId)
      .eq('is_active', true)
      .maybeSingle(),
  ]);

  if (countError) throw countError;
  if (ownError) throw ownError;

  const count =
    (countRows as SubscriberCountRow[] | null ?? []).find((r) => r.channel_id === channelId)
      ?.subscriber_count ?? 0;

  return { subscriberCount: count, isSubscribed: !!ownRow };
}

export async function subscribeToChannel(channelId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('channel_subscribers').upsert(
    {
      channel_id: channelId,
      subscriber_id: userId,
      is_active: true,
      subscribed_at: new Date().toISOString(),
    },
    { onConflict: 'channel_id,subscriber_id' }
  );

  if (error) throw error;
}

export async function unsubscribeFromChannel(channelId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('channel_subscribers')
    .delete()
    .eq('channel_id', channelId)
    .eq('subscriber_id', userId);

  if (error) throw error;
}
