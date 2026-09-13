import { supabase } from '@/lib/supabase';
import type { CurrentUser, AvailabilityStatus, VisibilityStatus, GenderIdentity, DiscoveryPreference } from '@/types';

interface ProfileRow {
  id: string;
  username: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  neighborhood: string | null;
  city: string | null;
  interests: string[] | null;
  availability: string;
  gender_identity: string | null;
  discovery_preference: string;
}

interface VisibilityRow {
  is_visible: boolean;
  availability: string;
}

export type ProfileLoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'loaded'; user: CurrentUser };

function toCurrentUser(
  profile: ProfileRow,
  visibility: VisibilityRow
): CurrentUser {
  return {
    id: profile.id,
    displayName: profile.display_name,
    username: profile.username,
    bio: profile.bio ?? '',
    avatarUrl: profile.avatar_url ?? '',
    neighborhood: profile.neighborhood ?? '',
    city: profile.city ?? '',
    interests: profile.interests ?? [],
    availability: profile.availability as AvailabilityStatus,
    visibility: (visibility.is_visible ? 'visivel' : 'invisivel') as VisibilityStatus,
    genderIdentity: (profile.gender_identity as GenderIdentity | null) ?? null,
    discoveryPreference: (profile.discovery_preference as DiscoveryPreference) ?? 'everyone',
  };
}

export async function loadProfile(userId: string): Promise<CurrentUser> {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select(
      'id, username, display_name, bio, avatar_url, neighborhood, city, interests, availability, gender_identity, discovery_preference'
    )
    .eq('id', userId)
    .maybeSingle();

  if (profileError) throw profileError;
  if (!profile) throw new Error('Perfil não encontrado');

  const { data: visibility, error: visError } = await supabase
    .from('user_visibility')
    .select('is_visible, availability')
    .eq('profile_id', userId)
    .maybeSingle();

  if (visError) throw visError;

  const vis: VisibilityRow = visibility ?? {
    is_visible: true,
    availability: profile.availability,
  };

  return toCurrentUser(profile as ProfileRow, vis);
}

export async function ensureProfile(
  userId: string,
  email: string,
  displayName: string
): Promise<void> {
  const { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (selectError) throw selectError;
  if (existing) return;

  const usernameBase = (email.split('@')[0] || 'usuario').toLowerCase().replace(/[^a-z0-9]/g, '') || 'usuario';
  const username = `${usernameBase}${Math.floor(1000 + Math.random() * 9000)}`;

  const { error: insertError } = await supabase.from('profiles').insert({
    id: userId,
    username,
    display_name: displayName.trim() || usernameBase,
  });

  if (insertError) throw insertError;
}

export async function updateProfileFields(
  userId: string,
  fields: { displayName: string; bio: string; neighborhood: string }
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({
      display_name: fields.displayName,
      bio: fields.bio,
      neighborhood: fields.neighborhood,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  if (error) throw error;
}

export async function updateVisibility(
  userId: string,
  isVisible: boolean
): Promise<void> {
  const { error: existingError } = await supabase
    .from('user_visibility')
    .select('id')
    .eq('profile_id', userId)
    .maybeSingle();

  if (existingError) throw existingError;

  const { error: upsertError } = await supabase
    .from('user_visibility')
    .upsert({
      profile_id: userId,
      is_visible: isVisible,
      updated_at: new Date().toISOString(),
    });

  if (upsertError) throw upsertError;
}

export async function updateGenderIdentity(
  userId: string,
  genderIdentity: GenderIdentity
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ gender_identity: genderIdentity, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) throw error;
}

export async function updateDiscoveryPreference(
  userId: string,
  discoveryPreference: DiscoveryPreference
): Promise<void> {
  const { error } = await supabase
    .from('profiles')
    .update({ discovery_preference: discoveryPreference, updated_at: new Date().toISOString() })
    .eq('id', userId);

  if (error) throw error;
}

export async function updateAvailability(
  userId: string,
  availability: AvailabilityStatus
): Promise<void> {
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      availability,
      updated_at: new Date().toISOString(),
    })
    .eq('id', userId);

  if (profileError) throw profileError;

  const { error: visError } = await supabase
    .from('user_visibility')
    .upsert({
      profile_id: userId,
      availability,
      updated_at: new Date().toISOString(),
    });

  if (visError) throw visError;
}
