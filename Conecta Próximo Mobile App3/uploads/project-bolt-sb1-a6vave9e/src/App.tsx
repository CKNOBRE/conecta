import { useState, useCallback, useEffect } from 'react';
import type { Session } from '@supabase/supabase-js';
import type {
  TabKey,
  CurrentUser,
  Conversation,
  NearbyPerson,
  AvailabilityStatus,
  GenderIdentity,
  DiscoveryPreference,
  Message,
} from '@/types';
import {
  loadProfile,
  ensureProfile,
  updateProfileFields,
  updateVisibility,
  updateAvailability,
  updateGenderIdentity,
  updateDiscoveryPreference,
  type ProfileLoadState,
} from '@/lib/profileService';
import { getSession, onAuthStateChange, signOut } from '@/lib/authService';
import {
  getOrCreateConversation,
  getUserConversations,
  getConversationMessages,
  sendMessage as dbSendMessage,
  markConversationAsRead,
  subscribeToConversationMessages,
  conversationListItemToNearbyPerson,
  type ConversationListItem,
} from '@/lib/chatService';
import { AuthScreen } from '@/screens/AuthScreen';
import { BottomNav } from '@/components/BottomNav';
import { ExploreScreen } from '@/screens/ExploreScreen';
import { ConversasScreen } from '@/screens/ConversasScreen';
import { CanaisScreen } from '@/screens/CanaisScreen';
import { GruposScreen } from '@/screens/GruposScreen';
import { PerfilScreen } from '@/screens/PerfilScreen';

type AuthState =
  | { status: 'loading' }
  | { status: 'unauthenticated' }
  | { status: 'authenticated'; session: Session }
  | { status: 'error'; message: string };

function App() {
  const [authState, setAuthState] = useState<AuthState>({ status: 'loading' });
  const [activeTab, setActiveTab] = useState<TabKey>('explorar');
  const [pendingGrupoEventId, setPendingGrupoEventId] = useState<string | null>(null);
  const [profileState, setProfileState] = useState<ProfileLoadState>({
    status: 'loading',
  });
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    let receivedEvent = false;

    const unsubscribe = onAuthStateChange((event, session) => {
      receivedEvent = true;
      // Token refreshes swap the session object (new access token) without
      // any real change of identity — ignore them so downstream state
      // (and the profile-loading effect keyed off it) never reacts to them.
      if (event === 'TOKEN_REFRESHED') return;
      setAuthState(session ? { status: 'authenticated', session } : { status: 'unauthenticated' });
    });

    getSession()
      .then((session) => {
        // The listener may have already reported the current state (Supabase
        // dispatches to new listeners promptly); if so, it's more current
        // than this call, so don't let a late resolution overwrite it.
        if (receivedEvent) return;
        setAuthState(session ? { status: 'authenticated', session } : { status: 'unauthenticated' });
      })
      .catch((err) => {
        if (!receivedEvent) setAuthState({ status: 'error', message: err.message ?? 'Erro de autenticação' });
      });

    return () => {
      unsubscribe();
    };
  }, []);

  // Stable primitives derived from authState — an effect keyed on these
  // (instead of the whole authState/session object) only reruns when the
  // signed-in identity actually changes, never on a token refresh.
  const authUserId = authState.status === 'authenticated' ? authState.session.user.id : null;
  const authEmail = authState.status === 'authenticated' ? authState.session.user.email ?? '' : '';
  const authDisplayName =
    authState.status === 'authenticated'
      ? ((authState.session.user.user_metadata?.display_name as string | undefined) ?? '')
      : '';

  useEffect(() => {
    if (authUserId === null) {
      // Signed out (or not yet signed in): clear anything tied to the
      // previous user so it can't linger on screen after logout.
      setProfileState({ status: 'loading' });
      setConversations([]);
      setActiveConversationId(null);
      setMessages([]);
      setActiveTab('explorar');
      return;
    }

    let cancelled = false;
    setProfileState({ status: 'loading' });
    setConversations([]);
    setActiveConversationId(null);
    setMessages([]);

    ensureProfile(authUserId, authEmail, authDisplayName)
      .then(() => loadProfile(authUserId))
      .then((user) => {
        if (!cancelled) setProfileState({ status: 'loaded', user });
      })
      .catch((err) => {
        if (!cancelled)
          setProfileState({
            status: 'error',
            message: err.message ?? 'Erro ao carregar perfil',
          });
      });

    return () => {
      cancelled = true;
    };
  }, [authUserId, authEmail, authDisplayName]);

  const refreshConversations = useCallback(() => {
    setConversationsLoading(true);
    getUserConversations()
      .then((items) => {
        const convs: Conversation[] = items.map(itemToConversation);
        setConversations(convs);
      })
      .catch((err) => {
        console.error('[App] Failed to load conversations:', err);
      })
      .finally(() => {
        setConversationsLoading(false);
      });
  }, []);

  const loadMessages = useCallback((conversationId: string) => {
    setMessagesLoading(true);
    getConversationMessages(conversationId)
      .then((msgs) => {
        setMessages(msgs);
      })
      .catch((err) => {
        console.error('[App] Failed to load messages:', err);
        setMessages([]);
      })
      .finally(() => {
        setMessagesLoading(false);
      });
  }, []);

  const updateUser = useCallback(
    (updater: (prev: CurrentUser) => CurrentUser) => {
      setProfileState((prev) =>
        prev.status === 'loaded'
          ? { status: 'loaded', user: updater(prev.user) }
          : prev
      );
    },
    []
  );

  const toggleVisibility = useCallback(() => {
    if (profileState.status !== 'loaded') return;
    const newVisible = profileState.user.visibility === 'visivel' ? false : true;
    updateUser((prev) => ({
      ...prev,
      visibility: newVisible ? 'visivel' : 'invisivel',
    }));
    updateVisibility(profileState.user.id, newVisible).catch(() => {
      updateUser((prev) => ({
        ...prev,
        visibility: newVisible ? 'invisivel' : 'visivel',
      }));
    });
  }, [profileState, updateUser]);

  const changeAvailability = useCallback(
    (status: AvailabilityStatus) => {
      if (profileState.status !== 'loaded') return;
      const prevAvailability = profileState.user.availability;
      updateUser((prev) => ({ ...prev, availability: status }));
      updateAvailability(profileState.user.id, status).catch(() => {
        updateUser((prev) => ({ ...prev, availability: prevAvailability }));
      });
    },
    [profileState, updateUser]
  );

  const saveProfile = useCallback(
    (fields: { displayName: string; bio: string; neighborhood: string }) => {
      if (profileState.status !== 'loaded') return;
      const prev = profileState.user;
      updateUser((u) => ({
        ...u,
        displayName: fields.displayName,
        bio: fields.bio,
        neighborhood: fields.neighborhood,
      }));
      updateProfileFields(profileState.user.id, fields).catch(() => {
        updateUser((u) => ({
          ...u,
          displayName: prev.displayName,
          bio: prev.bio,
          neighborhood: prev.neighborhood,
        }));
      });
    },
    [profileState, updateUser]
  );

  const changeGenderIdentity = useCallback(
    (identity: GenderIdentity) => {
      if (profileState.status !== 'loaded') return;
      const prev = profileState.user.genderIdentity;
      updateUser((u) => ({ ...u, genderIdentity: identity }));
      updateGenderIdentity(profileState.user.id, identity).catch(() => {
        updateUser((u) => ({ ...u, genderIdentity: prev }));
      });
    },
    [profileState, updateUser]
  );

  const changeDiscoveryPreference = useCallback(
    (preference: DiscoveryPreference) => {
      if (profileState.status !== 'loaded') return;
      const prev = profileState.user.discoveryPreference;
      updateUser((u) => ({ ...u, discoveryPreference: preference }));
      updateDiscoveryPreference(profileState.user.id, preference).catch(() => {
        updateUser((u) => ({ ...u, discoveryPreference: prev }));
      });
    },
    [profileState, updateUser]
  );

  const startChat = useCallback(
    async (person: NearbyPerson) => {
      if (profileState.status !== 'loaded') return;

      try {
        const convId = await getOrCreateConversation(person.id);

        const existing = conversations.find((c) => c.id === convId);
        if (!existing) {
          const newConv: Conversation = {
            id: convId,
            otherPerson: person,
            lastMessage: '',
            lastMessageAt: new Date().toISOString(),
            unreadCount: 0,
            messages: [],
          };
          setConversations((prev) => [newConv, ...prev]);
        }

        setActiveConversationId(convId);
        setActiveTab('conversas');
        loadMessages(convId);
        refreshConversations();
      } catch (err) {
        console.error('[App] Failed to start chat:', err);
      }
    },
    [profileState, conversations, loadMessages, refreshConversations]
  );

  const openConversation = useCallback(
    (conversationId: string) => {
      setActiveConversationId(conversationId);
      loadMessages(conversationId);
      if (profileState.status === 'loaded') {
        markConversationAsRead(conversationId, profileState.user.id).then(() => {
          refreshConversations();
        });
      }
    },
    [profileState, loadMessages, refreshConversations]
  );

  const handleSendMessage = useCallback(
    async (conversationId: string, content: string) => {
      if (profileState.status !== 'loaded') return;
      const userId = profileState.user.id;

      try {
        const newMessage = await dbSendMessage(conversationId, userId, content);
        setMessages((prev) => [...prev, newMessage]);

        setConversations((prev) =>
          prev.map((conv) =>
            conv.id === conversationId
              ? {
                  ...conv,
                  lastMessage: content,
                  lastMessageAt: newMessage.createdAt,
                }
              : conv
          )
        );
      } catch (err) {
        console.error('[App] Failed to send message:', err);
        throw err;
      }
    },
    [profileState]
  );

  const closeConversation = useCallback(() => {
    setActiveConversationId(null);
    setMessages([]);
  }, []);

  useEffect(() => {
    if (!activeConversationId) return;

    const unsubscribe = subscribeToConversationMessages(activeConversationId, (newMessage) => {
      setMessages((prev) => {
        // The sender already appended the real DB row optimistically-free
        // (via the direct insert response in handleSendMessage), so the
        // Realtime echo of that same INSERT must be deduped by real id.
        if (prev.some((m) => m.id === newMessage.id)) return prev;
        return [...prev, newMessage];
      });
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === activeConversationId
            ? { ...conv, lastMessage: newMessage.content, lastMessageAt: newMessage.createdAt }
            : conv
        )
      );
    });

    return () => {
      unsubscribe();
    };
  }, [activeConversationId]);

  const handleLogout = useCallback(() => {
    signOut().catch((err) => console.error('[App] Failed to sign out:', err));
  }, []);

  useEffect(() => {
    if (profileState.status === 'loaded' && activeTab === 'conversas') {
      refreshConversations();
    }
  }, [profileState, activeTab, refreshConversations]);

  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId
  );

  if (authState.status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <div className="mx-auto flex min-h-screen max-w-md items-center justify-center bg-gray-50">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-coral-200 border-t-coral-500" />
        </div>
      </div>
    );
  }

  if (authState.status === 'error') {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <div className="mx-auto flex min-h-screen max-w-md items-center justify-center bg-gray-50 px-6">
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-700">Não foi possível verificar sua sessão</p>
            <p className="mt-1 text-xs text-gray-400">{authState.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-coral-500 px-4 py-2 text-sm font-semibold text-coral-800"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (authState.status === 'unauthenticated') {
    return <AuthScreen />;
  }

  if (profileState.status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <div className="mx-auto flex min-h-screen max-w-md items-center justify-center bg-gray-50">
          <div className="text-center">
            <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-coral-200 border-t-coral-500" />
            <p className="text-sm text-gray-400">Carregando perfil...</p>
          </div>
        </div>
      </div>
    );
  }

  if (profileState.status === 'error') {
    return (
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <div className="mx-auto flex min-h-screen max-w-md items-center justify-center bg-gray-50 px-6">
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-700">
              Não foi possível carregar seu perfil
            </p>
            <p className="mt-1 text-xs text-gray-400">{profileState.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-xl bg-coral-500 px-4 py-2 text-sm font-semibold text-coral-800"
            >
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  const user = profileState.user;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <div className="mx-auto min-h-screen max-w-md bg-gray-50 pb-20">
        {activeTab === 'explorar' && (
          <ExploreScreen
            user={user}
            onToggleVisibility={toggleVisibility}
            onChangeAvailability={changeAvailability}
            onStartChat={startChat}
            onOpenEvent={(eventId) => {
              setPendingGrupoEventId(eventId);
              setActiveTab('grupos');
            }}
          />
        )}
        {activeTab === 'conversas' && (
          <ConversasScreen
            conversations={conversations}
            conversationsLoading={conversationsLoading}
            activeConversation={activeConversation}
            activeMessages={messages}
            messagesLoading={messagesLoading}
            currentUserId={user.id}
            onOpenConversation={openConversation}
            onCloseConversation={closeConversation}
            onSendMessage={handleSendMessage}
          />
        )}
        {activeTab === 'canais' && <CanaisScreen user={user} />}
        {activeTab === 'grupos' && (
          <GruposScreen
            user={user}
            initialEventId={pendingGrupoEventId}
            onInitialEventConsumed={() => setPendingGrupoEventId(null)}
          />
        )}
        {activeTab === 'perfil' && (
          <PerfilScreen
            user={user}
            onToggleVisibility={toggleVisibility}
            onChangeAvailability={changeAvailability}
            onSaveProfile={saveProfile}
            onChangeGenderIdentity={changeGenderIdentity}
            onChangeDiscoveryPreference={changeDiscoveryPreference}
            onLogout={handleLogout}
          />
        )}
      </div>

      <BottomNav
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unreadCount={totalUnread}
      />
    </div>
  );
}

function itemToConversation(item: ConversationListItem): Conversation {
  return {
    id: item.conversationId,
    otherPerson: conversationListItemToNearbyPerson(item),
    lastMessage: item.lastMessageContent ?? '',
    lastMessageAt: item.lastMessageAt,
    unreadCount: item.unreadCount,
    messages: [],
  };
}

export default App;
