import { supabase } from '@/lib/supabase';
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';

export interface FriendlyAuthError {
  message: string;
}

function toFriendly(err: unknown): FriendlyAuthError {
  const raw = (err instanceof Error ? err.message : String(err)).toLowerCase();

  if (raw.includes('invalid login credentials')) {
    return { message: 'E-mail ou senha incorretos.' };
  }
  if (raw.includes('already registered') || raw.includes('already exists') || raw.includes('duplicate')) {
    return { message: 'Este e-mail já está cadastrado. Tente entrar em vez de criar uma nova conta.' };
  }
  if (raw.includes('password') && (raw.includes('at least') || raw.includes('6 characters') || raw.includes('short'))) {
    return { message: 'A senha deve ter pelo menos 6 caracteres.' };
  }
  if (raw.includes('invalid email') || raw.includes('unable to validate email') || raw.includes('email address')) {
    return { message: 'Informe um e-mail válido.' };
  }
  if (raw.includes('email not confirmed')) {
    return { message: 'Confirme seu e-mail antes de entrar.' };
  }
  if (raw.includes('rate limit')) {
    return { message: 'Muitas tentativas. Aguarde um momento e tente novamente.' };
  }
  if (raw.includes('fetch') || raw.includes('network') || raw.includes('failed to fetch')) {
    return { message: 'Erro de conexão. Verifique sua internet e tente novamente.' };
  }
  if (raw.includes('not authenticated') || raw.includes('session') && raw.includes('expired')) {
    return { message: 'Sua sessão expirou. Entre novamente.' };
  }

  return { message: 'Algo deu errado. Tente novamente.' };
}

export async function signUp(
  email: string,
  password: string,
  displayName: string
): Promise<void> {
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) throw toFriendly(error);
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw toFriendly(error);
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw toFriendly(error);
}

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw toFriendly(error);
  return data.session;
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void
): () => void {
  const { data } = supabase.auth.onAuthStateChange((event, session) => callback(event, session));
  return () => data.subscription.unsubscribe();
}
