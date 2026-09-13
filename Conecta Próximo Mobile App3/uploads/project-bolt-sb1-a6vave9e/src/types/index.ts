export type TabKey = 'explorar' | 'conversas' | 'canais' | 'grupos' | 'perfil';

export type VisibilityStatus = 'visivel' | 'invisivel';

export type GenderIdentity = 'man' | 'woman' | 'non_binary' | 'other' | 'prefer_not_to_say';

export type DiscoveryPreference =
  | 'men'
  | 'women'
  | 'men_and_women'
  | 'lgbtqia'
  | 'everyone'
  | 'prefer_not_to_say';

export type AvailabilityStatus =
  | 'Aberta a conversar'
  | 'Ocupada agora'
  | 'Disponível mais tarde';

export type DistanceFilter = '100m' | '1km' | '5km';

export type SortOption = 'Mais próximos' | 'Mais recentes' | 'Disponíveis agora';

export interface LocalEvent {
  id: string;
  title: string;
  description: string;
  coverImageUrl: string;
  category: string;
  startsAt: string;
  endsAt: string | null;
  venueName: string;
  neighborhood: string;
  city: string;
  isFree: boolean;
  distanceMeters: number;
  isMine?: boolean;
  /** Demo-only: real events never carry coordinates in this type (see EventMapPin). */
  lat?: number;
  lng?: number;
}

export interface EventMapPin {
  id: string;
  lat: number;
  lng: number;
}

export type EventQuickFilter = 'hoje' | 'amanha' | 'fim_de_semana' | 'gratuitos' | 'meus_interesses';

export type EventDistanceFilter = '500m' | '1km' | '3km' | '5km' | '10km';

export type EventParticipationStatus = 'interested' | 'going';

export interface EventParticipationSummary {
  interestedCount: number;
  goingCount: number;
  myStatus: EventParticipationStatus | null;
}

export interface NearbyPerson {
  id: string;
  displayName: string;
  username: string;
  neighborhood: string;
  avatarUrl: string;
  availability: AvailabilityStatus;
  isOnline: boolean;
  distanceMeters: number;
  interests: string[];
  bio: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface Conversation {
  id: string;
  otherPerson: NearbyPerson;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
  messages: Message[];
}

export interface ChannelPost {
  id: string;
  channelId: string;
  title: string;
  content: string;
  imageUrl?: string;
  isExclusive: boolean;
  likesCount: number;
  createdAt: string;
}

export interface Channel {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerAvatarUrl: string;
  name: string;
  description: string;
  avatarUrl: string;
  bannerUrl: string;
  subscriberCount: number;
  subscriptionPrice: number;
  posts: ChannelPost[];
}

export interface ChannelSubscriptionSummary {
  subscriberCount: number;
  isSubscribed: boolean;
}

export interface Group {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  category: string;
  memberCount: number;
  isPrivate: boolean;
  recentMessages: { senderName: string; content: string; time: string }[];
}

export interface Advertisement {
  id: string;
  advertiserName: string;
  title: string;
  description: string;
  bannerUrl: string;
  ctaText: string;
  distanceMeters: number;
}

export interface CurrentUser {
  id: string;
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  neighborhood: string;
  city: string;
  interests: string[];
  availability: AvailabilityStatus;
  visibility: VisibilityStatus;
  genderIdentity: GenderIdentity | null;
  discoveryPreference: DiscoveryPreference;
}
