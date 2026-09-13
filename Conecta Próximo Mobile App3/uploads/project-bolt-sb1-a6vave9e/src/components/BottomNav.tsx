import { Compass, MessageCircle, Radio, Users, User } from 'lucide-react';
import type { TabKey } from '@/types';

interface BottomNavProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  unreadCount: number;
}

const tabs: { key: TabKey; label: string; icon: typeof Compass }[] = [
  { key: 'explorar', label: 'Explorar', icon: Compass },
  { key: 'conversas', label: 'Conversas', icon: MessageCircle },
  { key: 'canais', label: 'Canais', icon: Radio },
  { key: 'grupos', label: 'Grupos', icon: Users },
  { key: 'perfil', label: 'Perfil', icon: User },
];

export function BottomNav({ activeTab, onTabChange, unreadCount }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 px-3 pb-2 safe-bottom">
      <div className="mx-auto flex max-w-md items-stretch justify-around gap-1 rounded-full bg-[#131813]/95 px-1.5 py-1.5 shadow-card-lg backdrop-blur-lg ring-1 ring-black/[0.03]">
        {tabs.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          const showBadge = key === 'conversas' && unreadCount > 0;
          return (
            <button
              key={key}
              onClick={() => onTabChange(key)}
              className="group relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-2 transition-transform active:scale-90"
            >
              <div className="relative">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200 ${
                    isActive
                      ? 'bg-coral-500 text-coral-800 shadow-lift'
                      : 'text-gray-400'
                  }`}
                >
                  <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                </div>
                {showBadge && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-semibold transition-colors ${
                  isActive ? 'text-coral-600' : 'text-gray-400'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
