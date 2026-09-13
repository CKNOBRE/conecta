import { useState } from 'react';
import { ArrowLeft, Send, Phone, Video, MoreVertical, Loader2, AlertCircle } from 'lucide-react';
import type { Conversation, Message } from '@/types';
import { formatTimeShort } from '@/lib/format';
import { Avatar } from '@/components/Avatar';

interface ChatWindowProps {
  conversation: Conversation;
  messagesLoading: boolean;
  currentUserId: string;
  onBack: () => void;
  onSendMessage: (content: string) => Promise<void>;
}

export function ChatWindow({
  conversation,
  messagesLoading,
  currentUserId,
  onBack,
  onSendMessage,
}: ChatWindowProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const other = conversation.otherPerson;

  const handleSend = async () => {
    const content = input.trim();
    if (!content || sending) return;

    setSending(true);
    setSendError(null);
    try {
      await onSendMessage(content);
      setInput('');
    } catch {
      setSendError('Não foi possível enviar a mensagem. Tente novamente.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Chat header */}
      <div className="flex items-center gap-3 border-b border-gray-100 bg-[#131813] px-3 py-2.5 safe-top">
        <button
          onClick={onBack}
          aria-label="Voltar"
          className="flex h-11 w-11 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100"
        >
          <ArrowLeft size={20} />
        </button>
        <Avatar src={other.avatarUrl} alt={other.displayName} size="sm" isOnline={other.isOnline} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-base font-bold text-gray-900">{other.displayName}</h2>
          <p className="text-[11px] text-gray-500">
            {other.isOnline ? 'online agora' : 'offline'}
          </p>
        </div>
        <button aria-label="Ligar" className="flex h-11 w-11 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100">
          <Phone size={18} />
        </button>
        <button aria-label="Videochamada" className="flex h-11 w-11 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100">
          <Video size={18} />
        </button>
        <button aria-label="Mais opções" className="flex h-11 w-11 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100">
          <MoreVertical size={18} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-2 overflow-y-auto bg-gray-50 px-4 py-4 no-scrollbar">
        {messagesLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 size={20} className="animate-spin text-coral-500" />
            <span className="ml-2 text-sm text-gray-400">Carregando mensagens...</span>
          </div>
        )}

        {!messagesLoading && conversation.messages.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-gray-400">
              Diga olá para {other.displayName}!
            </p>
          </div>
        )}

        {!messagesLoading && conversation.messages.map((msg: Message) => {
          const isMe = msg.senderId === currentUserId;
          return (
            <div
              key={msg.id}
              className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-slide-up`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-3.5 py-2 shadow-soft ${
                  isMe
                    ? 'rounded-br-md bg-coral-500 text-coral-800'
                    : 'rounded-bl-md bg-[#131813] text-gray-800'
                }`}
              >
                <p className="text-sm leading-relaxed">{msg.content}</p>
                <p
                  className={`mt-0.5 text-right text-[10px] ${
                    isMe ? 'text-white/60' : 'text-gray-400'
                  }`}
                >
                  {formatTimeShort(msg.createdAt)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Input */}
      <div className="border-t border-gray-100 bg-[#131813] px-3 py-2.5 safe-bottom">
        {sendError && (
          <div className="mb-2 flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5">
            <AlertCircle size={14} className="shrink-0 text-red-500" />
            <p className="text-xs text-red-600">{sendError}</p>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !sending) handleSend();
            }}
            placeholder="Mensagem..."
            className="flex-1 rounded-full bg-gray-100 px-4 py-2.5 text-sm text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:bg-gray-50 focus:ring-2 focus:ring-coral-200"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-coral-500 text-coral-800 transition-all active:scale-90 disabled:opacity-40"
          >
            {sending ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
