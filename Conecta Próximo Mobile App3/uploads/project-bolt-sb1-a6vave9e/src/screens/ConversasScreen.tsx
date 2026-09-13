import { useState } from 'react';
import { Search, MessageCircle } from 'lucide-react';
import type { Conversation, Message } from '@/types';
import { formatTime } from '@/lib/format';
import { Avatar } from '@/components/Avatar';
import { ChatWindow } from '@/components/ChatWindow';
import { RowSkeleton } from '@/components/Skeletons';

interface ConversasScreenProps {
  conversations: Conversation[];
  conversationsLoading: boolean;
  activeConversation: Conversation | undefined;
  activeMessages: Message[];
  messagesLoading: boolean;
  currentUserId: string;
  onOpenConversation: (conversationId: string) => void;
  onCloseConversation: () => void;
  onSendMessage: (conversationId: string, content: string) => Promise<void>;
}

export function ConversasScreen({
  conversations,
  conversationsLoading,
  activeConversation,
  activeMessages,
  messagesLoading,
  currentUserId,
  onOpenConversation,
  onCloseConversation,
  onSendMessage,
}: ConversasScreenProps) {
  const [search, setSearch] = useState('');

  const filteredConversations = conversations.filter((c) =>
    c.otherPerson.displayName.toLowerCase().includes(search.toLowerCase())
  );

  if (activeConversation) {
    const conversationWithMessages: Conversation = {
      ...activeConversation,
      messages: activeMessages,
    };
    return (
      <ChatWindow
        conversation={conversationWithMessages}
        messagesLoading={messagesLoading}
        currentUserId={currentUserId}
        onBack={onCloseConversation}
        onSendMessage={(content) =>
          onSendMessage(activeConversation.id, content)
        }
      />
    );
  }

  return (
    <div className="px-4 pb-4">
      <div className="pt-2 pb-3">
        <h1 className="font-display text-2xl font-bold text-gray-900">Conversas</h1>
        <p className="text-sm text-gray-500">Fale com quem está por perto.</p>
      </div>

      {/* Search */}
      <div className="mb-4 flex items-center gap-2 rounded-xl bg-[#131813] px-3.5 py-2.5 shadow-soft">
        <Search size={18} className="text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar conversa..."
          className="flex-1 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
        />
      </div>

      {conversationsLoading ? (
        <div className="space-y-1.5">
          {[0, 1, 2, 3].map((i) => (
            <RowSkeleton key={i} />
          ))}
        </div>
      ) : filteredConversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-gray-100">
            <MessageCircle size={32} className="text-gray-300" />
          </div>
          <p className="text-sm font-medium text-gray-600">
            {search ? 'Nenhuma conversa encontrada' : 'Suas conversas vão aparecer aqui'}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {search ? 'Tente buscar por outro nome.' : 'Vá em Explorar e diga oi para alguém perto de você.'}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {filteredConversations.map((conv) => {
            const other = conv.otherPerson;
            return (
              <button
                key={conv.id}
                onClick={() => onOpenConversation(conv.id)}
                className="flex w-full items-center gap-3 rounded-2xl border border-[#202220] bg-[#131813] p-3 text-left shadow-soft transition-all press-lift hover:shadow-card"
              >
                <Avatar
                  src={other.avatarUrl}
                  alt={other.displayName}
                  size="md"
                  isOnline={other.isOnline}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="truncate font-display text-base font-bold text-gray-900">
                      {other.displayName}
                    </h3>
                    <span className="shrink-0 text-[11px] text-gray-400">
                      {formatTime(conv.lastMessageAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs text-gray-500">
                      {conv.lastMessage || 'Nenhuma mensagem ainda'}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-teal-500 px-1.5 text-[10px] font-bold text-white">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
