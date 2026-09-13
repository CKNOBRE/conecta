import { useState } from 'react';
import {
  Eye,
  EyeOff,
  Shield,
  Pencil,
  ChevronRight,
  Bell,
  Lock,
  LogOut,
  CircleHelp,
  Flag,
  Compass,
} from 'lucide-react';
import type { CurrentUser, AvailabilityStatus, GenderIdentity, DiscoveryPreference } from '@/types';
import { Avatar } from '@/components/Avatar';
import { Sheet } from '@/components/Sheet';
import { reportReasons } from '@/lib/mockData';

interface PerfilScreenProps {
  user: CurrentUser;
  onToggleVisibility: () => void;
  onChangeAvailability: (status: AvailabilityStatus) => void;
  onSaveProfile: (fields: { displayName: string; bio: string; neighborhood: string }) => void;
  onChangeGenderIdentity: (identity: GenderIdentity) => void;
  onChangeDiscoveryPreference: (preference: DiscoveryPreference) => void;
  onLogout: () => void;
}

const availabilityOptions: AvailabilityStatus[] = [
  'Aberta a conversar',
  'Ocupada agora',
  'Disponível mais tarde',
];

const discoveryOptions: { key: DiscoveryPreference; label: string }[] = [
  { key: 'men', label: 'Homens' },
  { key: 'women', label: 'Mulheres' },
  { key: 'men_and_women', label: 'Homens e mulheres' },
  { key: 'lgbtqia', label: 'Pessoas LGBTQIA+' },
  { key: 'everyone', label: 'Todas as pessoas' },
  { key: 'prefer_not_to_say', label: 'Prefiro não informar' },
];

const identityOptions: { key: GenderIdentity; label: string }[] = [
  { key: 'man', label: 'Homem' },
  { key: 'woman', label: 'Mulher' },
  { key: 'non_binary', label: 'Pessoa não binária' },
  { key: 'other', label: 'Outra identidade' },
  { key: 'prefer_not_to_say', label: 'Prefiro não informar' },
];

const interestEmojis: Record<string, string> = {
  Design: '🎨',
  Games: '🎮',
  Música: '🎵',
  Fotografia: '📷',
  Cinema: '🎬',
  Corrida: '🏃',
  Programadores: '💻',
  Gamers: '🎮',
  Café: '☕',
};

export function PerfilScreen({
  user,
  onToggleVisibility,
  onChangeAvailability,
  onSaveProfile,
  onChangeGenderIdentity,
  onChangeDiscoveryPreference,
  onLogout,
}: PerfilScreenProps) {
  const [editing, setEditing] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [availabilityOpen, setAvailabilityOpen] = useState(false);
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [editName, setEditName] = useState(user.displayName);
  const [editBio, setEditBio] = useState(user.bio);
  const [editNeighborhood, setEditNeighborhood] = useState(user.neighborhood);

  const handleSave = () => {
    onSaveProfile({
      displayName: editName,
      bio: editBio,
      neighborhood: editNeighborhood,
    });
    setEditing(false);
  };

  const currentDiscoveryLabel =
    discoveryOptions.find((o) => o.key === user.discoveryPreference)?.label ?? 'Todas as pessoas';

  return (
    <div className="px-4 pb-4">
      {/* Profile header */}
      <div className="pt-4 pb-5">
        <div className="flex flex-col items-center text-center">
          <Avatar
            src={user.avatarUrl}
            alt={user.displayName}
            size="xl"
            isOnline={user.visibility === 'visivel'}
            showRing
          />
          <h1 className="mt-3 font-display text-2xl font-bold text-gray-900">{user.displayName}</h1>
          <p className="text-sm text-gray-400">@{user.username}</p>
          <p className="mt-1 text-sm text-gray-500">
            {user.neighborhood}, {user.city}
          </p>

          {/* Availability badge */}
          <div className="mt-2 flex items-center gap-1.5 rounded-full bg-gray-50 px-3 py-1">
            <span
              className={`h-2 w-2 rounded-full ${
                user.visibility === 'visivel' ? 'bg-teal-500' : 'bg-gray-400'
              }`}
            />
            <span className="text-xs font-medium text-gray-600">{user.availability}</span>
          </div>

          {/* Interests */}
          {user.interests.length > 0 && (
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {user.interests.map((interest) => (
                <span
                  key={interest}
                  className="rounded-full bg-coral-50 px-3 py-1 text-xs font-medium text-coral-600"
                >
                  {interestEmojis[interest] || '✨'} {interest}
                </span>
              ))}
            </div>
          )}

          {user.bio && (
            <p className="mt-3 max-w-xs text-sm text-gray-600">{user.bio}</p>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="mb-5 grid grid-cols-2 gap-3">
        <button
          onClick={() => setEditing(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-coral-500 py-3 text-sm font-semibold text-coral-800 shadow-card transition-all active:scale-95"
        >
          <Pencil size={16} />
          Editar perfil
        </button>
        <button
          onClick={() => setPrivacyOpen(true)}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#131813] py-3 text-sm font-semibold text-gray-700 shadow-card transition-all active:scale-95"
        >
          <Shield size={16} />
          Privacidade
        </button>
      </div>

      {/* Settings list */}
      <div className="space-y-1.5">
        {/* Visibility toggle */}
        <div className="flex items-center justify-between rounded-2xl bg-[#131813] p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50">
              {user.visibility === 'visivel' ? (
                <Eye size={20} className="text-teal-500" />
              ) : (
                <EyeOff size={20} className="text-gray-400" />
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900">Visibilidade</p>
              <p className="text-xs text-gray-500">
                {user.visibility === 'visivel' ? 'Visível para outros' : 'Invisível'}
              </p>
            </div>
          </div>
          <button
            onClick={onToggleVisibility}
            className={`relative h-7 w-12 rounded-full transition-colors ${
              user.visibility === 'visivel' ? 'bg-teal-500' : 'bg-gray-300'
            }`}
          >
            <span
              className={`absolute top-0.5 h-6 w-6 rounded-full bg-[#131813] shadow-md transition-transform ${
                user.visibility === 'visivel' ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Availability */}
        <button
          onClick={() => setAvailabilityOpen(true)}
          className="flex w-full items-center justify-between rounded-2xl bg-[#131813] p-4 shadow-card"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50">
              <CircleHelp size={20} className="text-coral-500" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-gray-900">Disponibilidade</p>
              <p className="text-xs text-gray-500">{user.availability}</p>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300" />
        </button>

        {/* Discovery preference */}
        <button
          onClick={() => setDiscoveryOpen(true)}
          className="flex w-full items-center justify-between rounded-2xl bg-[#131813] p-4 shadow-card"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50">
              <Compass size={20} className="text-coral-500" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-gray-900">Preferências de descoberta</p>
              <p className="text-xs text-gray-500">{currentDiscoveryLabel}</p>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300" />
        </button>

        {/* Notifications */}
        <button className="flex w-full items-center justify-between rounded-2xl bg-[#131813] p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50">
              <Bell size={20} className="text-gray-500" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-gray-900">Notificações</p>
              <p className="text-xs text-gray-500">Mensagens e novidades</p>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300" />
        </button>

        {/* Help */}
        <button className="flex w-full items-center justify-between rounded-2xl bg-[#131813] p-4 shadow-card">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50">
              <Flag size={20} className="text-gray-500" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-gray-900">Ajuda e suporte</p>
              <p className="text-xs text-gray-500">Dúvidas e denúncias</p>
            </div>
          </div>
          <ChevronRight size={20} className="text-gray-300" />
        </button>

        {/* Logout */}
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-2xl bg-[#131813] p-4 shadow-card"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
            <LogOut size={20} className="text-red-500" />
          </div>
          <p className="text-sm font-semibold text-red-500">Sair da conta</p>
        </button>
      </div>

      {/* Edit profile sheet */}
      <Sheet
        isOpen={editing}
        onClose={() => setEditing(false)}
        title="Editar perfil"
      >
        <div className="space-y-4">
          <div className="flex flex-col items-center pb-2">
            <div className="relative">
              <Avatar src={user.avatarUrl} alt={user.displayName} size="xl" showRing />
              <button className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full bg-coral-500 text-coral-800 shadow-card">
                <Pencil size={14} />
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Nome</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl bg-gray-50 px-3.5 py-3 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-coral-200"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">Bio</label>
            <textarea
              value={editBio}
              onChange={(e) => setEditBio(e.target.value)}
              rows={3}
              maxLength={150}
              className="w-full resize-none rounded-xl bg-gray-50 px-3.5 py-3 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-coral-200"
            />
            <p className="mt-1 text-right text-[11px] text-gray-400">
              {editBio.length}/150
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">
              Bairro / Região
            </label>
            <input
              type="text"
              value={editNeighborhood}
              onChange={(e) => setEditNeighborhood(e.target.value)}
              className="w-full rounded-xl bg-gray-50 px-3.5 py-3 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-coral-200"
            />
            <p className="mt-1 text-[11px] text-gray-400">
              Apenas região aproximada. Seu endereço nunca é compartilhado.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-gray-600">
              Como você se identifica? <span className="font-normal text-gray-400">(opcional)</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {identityOptions.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => onChangeGenderIdentity(opt.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                    user.genderIdentity === opt.key
                      ? 'bg-coral-500 text-coral-800'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleSave}
            className="w-full rounded-xl bg-coral-500 py-3 text-sm font-bold text-coral-800 transition-transform active:scale-95"
          >
            Salvar alterações
          </button>
        </div>
      </Sheet>
      <Sheet
        isOpen={availabilityOpen}
        onClose={() => setAvailabilityOpen(false)}
        title="Status de disponibilidade"
      >
        <div className="space-y-2">
          {availabilityOptions.map((option) => (
            <button
              key={option}
              onClick={() => {
                onChangeAvailability(option);
                setAvailabilityOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl p-3.5 transition-colors ${
                user.availability === option
                  ? 'bg-coral-50 ring-1 ring-coral-200'
                  : 'bg-gray-50'
              }`}
            >
              <span className="text-sm font-medium text-gray-800">{option}</span>
              <span
                className={`h-4 w-4 rounded-full border-2 ${
                  user.availability === option
                    ? 'border-coral-500 bg-coral-500'
                    : 'border-gray-300'
                }`}
              />
            </button>
          ))}
        </div>
      </Sheet>

      {/* Discovery preference sheet */}
      <Sheet
        isOpen={discoveryOpen}
        onClose={() => setDiscoveryOpen(false)}
        title="Quem você gostaria de encontrar?"
      >
        <p className="mb-4 text-xs text-gray-500">
          Escolha com quem você gostaria de conversar. Você pode alterar essa preferência quando
          quiser.
        </p>
        <div className="space-y-2">
          {discoveryOptions.map((opt) => (
            <button
              key={opt.key}
              onClick={() => {
                onChangeDiscoveryPreference(opt.key);
                setDiscoveryOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl p-3.5 transition-colors ${
                user.discoveryPreference === opt.key
                  ? 'bg-coral-50 ring-1 ring-coral-200'
                  : 'bg-gray-50'
              }`}
            >
              <span className="text-sm font-medium text-gray-800">{opt.label}</span>
              <span
                className={`h-4 w-4 rounded-full border-2 ${
                  user.discoveryPreference === opt.key
                    ? 'border-coral-500 bg-coral-500'
                    : 'border-gray-300'
                }`}
              />
            </button>
          ))}
        </div>
      </Sheet>

      {/* Privacy sheet */}
      <Sheet
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="Privacidade e segurança"
      >
        <div className="space-y-3">
          <PrivacyItem
            icon={<Lock size={20} className="text-gray-500" />}
            title="Localização aproximada"
            description="Apenas a distância aproximada é exibida. Sua localização exata nunca é compartilhada."
            action="Sempre ativo"
            readOnly
          />
          <PrivacyItem
            icon={<Eye size={20} className="text-gray-500" />}
            title="Aparecer na descoberta"
            description="Controla se você aparece na lista de pessoas próximas."
            action={user.visibility === 'visivel' ? 'Ativo' : 'Inativo'}
            onToggle={onToggleVisibility}
          />
          <PrivacyItem
            icon={<Shield size={20} className="text-gray-500" />}
            title="Usuários bloqueados"
            description="Veja e gerencie a lista de pessoas que você bloqueou."
            action="0 bloqueados"
          />
          <PrivacyItem
            icon={<Flag size={20} className="text-gray-500" />}
            title="Denunciar usuário"
            description="Reporte comportamento inadequado de outros usuários."
            action="Denunciar"
          />
        </div>

        <div className="mt-5 rounded-xl bg-gray-50 p-3.5">
          <h3 className="mb-2 text-xs font-bold text-gray-700">Denunciar usuário</h3>
          <p className="mb-3 text-[11px] text-gray-500">
            Selecione o motivo da denúncia:
          </p>
          <div className="space-y-1.5">
            {reportReasons.map((reason) => (
              <button
                key={reason}
                className="flex w-full items-center justify-between rounded-lg bg-[#131813] px-3 py-2.5 text-left text-xs font-medium text-gray-700 shadow-soft"
              >
                {reason}
                <ChevronRight size={14} className="text-gray-300" />
              </button>
            ))}
          </div>
        </div>
      </Sheet>
    </div>
  );
}

function PrivacyItem({
  icon,
  title,
  description,
  action,
  readOnly,
  onToggle,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action: string;
  readOnly?: boolean;
  onToggle?: () => void;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-3.5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#131813]">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-gray-900">{title}</p>
        <p className="mt-0.5 text-xs text-gray-500">{description}</p>
      </div>
      {readOnly ? (
        <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-500">
          {action}
        </span>
      ) : onToggle ? (
        <button
          onClick={onToggle}
          className={`relative mt-1 h-6 w-10 shrink-0 rounded-full transition-colors ${
            action === 'Ativo' ? 'bg-teal-500' : 'bg-gray-300'
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-[#131813] shadow-md transition-transform ${
              action === 'Ativo' ? 'translate-x-4' : 'translate-x-0.5'
            }`}
          />
        </button>
      ) : (
        <span className="shrink-0 text-[11px] font-medium text-coral-600">{action}</span>
      )}
    </div>
  );
}
