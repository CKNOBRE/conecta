import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Users, Lock, Heart, Share2, Check, Loader2, AlertCircle, Radio } from 'lucide-react';
import type { Channel, ChannelPost, ChannelSubscriptionSummary, CurrentUser } from '@/types';
import { formatSubscriberCount, formatTime } from '@/lib/format';
import {
  getChannels,
  getChannel,
  getChannelPosts,
  getChannelSubscriptionSummary,
  subscribeToChannel,
  unsubscribeFromChannel,
} from '@/lib/channelService';
import { Avatar } from '@/components/Avatar';
import { MediaCardSkeleton } from '@/components/Skeletons';

interface CanaisScreenProps {
  user: CurrentUser;
}

type ChannelsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; channels: Channel[] };

type ChannelDetailState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; channel: Channel; posts: ChannelPost[] };

export function CanaisScreen({ user }: CanaisScreenProps) {
  const [channelsState, setChannelsState] = useState<ChannelsState>({ status: 'loading' });
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const [detailState, setDetailState] = useState<ChannelDetailState | null>(null);
  const [subscription, setSubscription] = useState<ChannelSubscriptionSummary | null>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [mutating, setMutating] = useState(false);

  useEffect(() => {
    setChannelsState({ status: 'loading' });
    getChannels()
      .then((channels) => setChannelsState({ status: 'success', channels }))
      .catch((err) =>
        setChannelsState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Erro ao carregar canais.',
        })
      );
  }, []);

  const loadSubscription = useCallback(
    (channelId: string) => {
      setSubscriptionLoading(true);
      getChannelSubscriptionSummary(channelId, user.id)
        .then((summary) => setSubscription(summary))
        .catch(() => setSubscription(null))
        .finally(() => setSubscriptionLoading(false));
    },
    [user.id]
  );

  useEffect(() => {
    if (!selectedChannelId) return;
    setDetailState({ status: 'loading' });
    setSubscription(null);

    Promise.all([getChannel(selectedChannelId), getChannelPosts(selectedChannelId)])
      .then(([channel, posts]) => {
        if (!channel) {
          setDetailState({ status: 'error', message: 'Canal não encontrado.' });
          return;
        }
        setDetailState({ status: 'success', channel, posts });
      })
      .catch((err) =>
        setDetailState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Erro ao carregar canal.',
        })
      );

    loadSubscription(selectedChannelId);
  }, [selectedChannelId, loadSubscription]);

  const handleSubscribe = useCallback(async () => {
    if (!selectedChannelId || mutating) return;
    setMutating(true);
    try {
      await subscribeToChannel(selectedChannelId, user.id);
      loadSubscription(selectedChannelId);
    } catch (err) {
      console.error('[CanaisScreen] Failed to subscribe:', err);
    } finally {
      setMutating(false);
    }
  }, [selectedChannelId, mutating, user.id, loadSubscription]);

  const handleUnsubscribe = useCallback(async () => {
    if (!selectedChannelId || mutating) return;
    setMutating(true);
    try {
      await unsubscribeFromChannel(selectedChannelId, user.id);
      loadSubscription(selectedChannelId);
    } catch (err) {
      console.error('[CanaisScreen] Failed to unsubscribe:', err);
    } finally {
      setMutating(false);
    }
  }, [selectedChannelId, mutating, user.id, loadSubscription]);

  if (selectedChannelId) {
    return (
      <ChannelDetail
        state={detailState}
        subscription={subscription}
        subscriptionLoading={subscriptionLoading}
        mutating={mutating}
        onBack={() => {
          setSelectedChannelId(null);
          setDetailState(null);
        }}
        onSubscribe={handleSubscribe}
        onUnsubscribe={handleUnsubscribe}
      />
    );
  }

  return (
    <div className="px-4 pb-4">
      <div className="pt-2 pb-3">
        <h1 className="font-display text-2xl font-bold text-gray-900">Canais</h1>
        <p className="text-sm text-gray-500">Acompanhe criadores da sua região</p>
      </div>

      {channelsState.status === 'loading' && (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <MediaCardSkeleton key={i} />
          ))}
        </div>
      )}

      {channelsState.status === 'error' && (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#131813] p-8 text-center shadow-card">
          <AlertCircle size={32} className="mb-2 text-coral-500" />
          <p className="text-sm font-medium text-gray-700">Não foi possível carregar os canais</p>
          <p className="mt-1 text-xs text-gray-400">{channelsState.message}</p>
        </div>
      )}

      {channelsState.status === 'success' && channelsState.channels.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#131813] p-8 text-center shadow-card">
          <Radio size={32} className="mb-2 text-gray-300" />
          <p className="text-sm font-medium text-gray-600">Nenhum canal por aqui ainda</p>
          <p className="mt-1 text-xs text-gray-400">Volte em breve — criadores da sua região vão aparecer aqui.</p>
        </div>
      )}

      {channelsState.status === 'success' && channelsState.channels.length > 0 && (
        <div className="space-y-3">
          {channelsState.channels.map((channel) => (
            <ChannelCard key={channel.id} channel={channel} onClick={() => setSelectedChannelId(channel.id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function ChannelCard({ channel, onClick }: { channel: Channel; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="block w-full overflow-hidden rounded-2xl bg-[#131813] text-left shadow-card transition-all press-lift hover:shadow-card-lg"
    >
      <div className="relative h-24 bg-gradient-to-br from-coral-50 to-teal-50">
        {channel.bannerUrl ? (
          <img src={channel.bannerUrl} alt={channel.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="font-mono text-[11px] uppercase tracking-wide text-gray-400">capa do canal</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
      </div>
      <div className="p-3.5">
        <div className="flex items-center gap-3">
          <Avatar src={channel.avatarUrl} alt={channel.name} size="md" showRing />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-base font-bold text-gray-900">{channel.name}</h3>
            <p className="truncate text-xs text-gray-500">{channel.ownerName}</p>
            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-gray-400">
              <Users size={12} />
              {formatSubscriberCount(channel.subscriberCount)} assinantes
            </div>
          </div>
        </div>
        {channel.description && (
          <p className="mt-2 line-clamp-2 text-xs text-gray-500">{channel.description}</p>
        )}
      </div>
    </button>
  );
}

function ChannelDetail({
  state,
  subscription,
  subscriptionLoading,
  mutating,
  onBack,
  onSubscribe,
  onUnsubscribe,
}: {
  state: ChannelDetailState | null;
  subscription: ChannelSubscriptionSummary | null;
  subscriptionLoading: boolean;
  mutating: boolean;
  onBack: () => void;
  onSubscribe: () => void;
  onUnsubscribe: () => void;
}) {
  if (!state || state.status === 'loading') {
    return (
      <div className="flex items-center justify-center p-16">
        <Loader2 size={24} className="animate-spin text-coral-500" />
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="px-4 pt-4">
        <button onClick={onBack} aria-label="Voltar" className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-600">
          <ArrowLeft size={20} />
        </button>
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#131813] p-8 text-center shadow-card">
          <AlertCircle size={32} className="mb-2 text-coral-500" />
          <p className="text-sm font-medium text-gray-700">{state.message}</p>
        </div>
      </div>
    );
  }

  const { channel, posts } = state;
  const isSubscribed = subscription?.isSubscribed ?? false;
  const subscriberCount = subscription?.subscriberCount ?? channel.subscriberCount;

  return (
    <div className="animate-fade-in">
      {/* Banner */}
      <div className="relative h-40 safe-top bg-gradient-to-br from-coral-50 to-teal-50">
        {channel.bannerUrl ? (
          <img src={channel.bannerUrl} alt={channel.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="font-mono text-xs uppercase tracking-wide text-gray-400">capa do canal</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/50" />
        <button
          onClick={onBack}
          aria-label="Voltar"
          className="absolute left-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/40"
        >
          <ArrowLeft size={20} />
        </button>
      </div>

      {/* Channel info */}
      <div className="px-4">
        <div className="-mt-10 flex items-end gap-3">
          <Avatar src={channel.avatarUrl} alt={channel.name} size="xl" showRing />
          <div className="pb-1">
            <h1 className="font-display text-xl font-bold text-gray-900">{channel.name}</h1>
            <p className="text-xs text-gray-500">por {channel.ownerName}</p>
          </div>
        </div>

        {channel.description && <p className="mt-3 text-sm text-gray-600">{channel.description}</p>}

        <div className="mt-3 flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-sm text-gray-600">
            <Users size={16} className="text-gray-400" />
            <span className="font-semibold">
              {subscriptionLoading ? '...' : formatSubscriberCount(subscriberCount)}
            </span>
            <span className="text-gray-400">assinantes</span>
          </div>
        </div>

        {/* Subscribe button */}
        <div className="mt-4 mb-5">
          {isSubscribed ? (
            <>
              <div className="flex items-center justify-center gap-2 rounded-xl bg-teal-50 py-3 text-sm font-semibold text-teal-500">
                <Check size={18} />
                Você é assinante
              </div>
              <button
                onClick={onUnsubscribe}
                disabled={mutating}
                className="mt-2 w-full text-center text-xs font-medium text-gray-400 disabled:opacity-50"
              >
                Cancelar assinatura
              </button>
            </>
          ) : (
            <button
              onClick={onSubscribe}
              disabled={mutating}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-coral-500 py-3 text-sm font-bold text-coral-800 shadow-card transition-all active:scale-95 disabled:opacity-60"
            >
              {channel.subscriptionPrice > 0
                ? `Assinar por R$ ${channel.subscriptionPrice.toFixed(2).replace('.', ',')}/mês`
                : 'Assinar canal'}
            </button>
          )}
          <p className="mt-1.5 text-center text-[11px] text-gray-400">Cancelamento a qualquer momento</p>
        </div>
      </div>

      {/* Posts */}
      <div className="space-y-3 px-4 pb-4">
        <h2 className="text-sm font-bold text-gray-900">Publicações</h2>
        {posts.length === 0 && (
          <div className="rounded-2xl bg-[#131813] p-6 text-center shadow-card">
            <p className="text-sm text-gray-400">Este canal ainda não publicou nada.</p>
          </div>
        )}
        {posts.map((post) => {
          const isLocked = post.isExclusive && !isSubscribed;
          return (
            <div key={post.id} className="rounded-2xl bg-[#131813] p-4 shadow-card">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Avatar src={channel.avatarUrl} alt={channel.name} size="sm" />
                  <div>
                    <p className="text-xs font-bold text-gray-900">{channel.name}</p>
                    <p className="text-[10px] text-gray-400">{formatTime(post.createdAt)}</p>
                  </div>
                </div>
                {post.isExclusive && (
                  <span className="flex items-center gap-1 rounded-full bg-coral-50 px-2 py-0.5 text-[10px] font-semibold text-coral-600">
                    <Lock size={10} />
                    Exclusivo
                  </span>
                )}
              </div>

              {isLocked ? (
                <div className="rounded-xl bg-gradient-to-br from-gray-50 to-coral-50 p-6 text-center">
                  <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#131813] shadow-card">
                    <Lock size={24} className="text-coral-500" />
                  </div>
                  <p className="text-sm font-bold text-gray-700">Conteúdo exclusivo</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Assine este canal para acompanhar conteúdos exclusivos.
                  </p>
                  <button
                    onClick={onSubscribe}
                    disabled={mutating}
                    className="mt-3 rounded-lg bg-coral-500 px-4 py-2 text-xs font-bold text-coral-800 transition-transform active:scale-95 disabled:opacity-60"
                  >
                    Assinar canal
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-sm font-bold text-gray-900">{post.title}</h3>
                  {post.imageUrl && (
                    <img src={post.imageUrl} alt={post.title} className="mt-2 h-40 w-full rounded-xl object-cover" />
                  )}
                  {post.content && <p className="mt-2 text-sm text-gray-600">{post.content}</p>}
                  <div className="mt-3 flex items-center gap-4">
                    <span className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Heart size={16} />
                      {post.likesCount}
                    </span>
                    <button className="flex items-center gap-1.5 text-xs text-gray-500">
                      <Share2 size={16} />
                      Compartilhar
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
