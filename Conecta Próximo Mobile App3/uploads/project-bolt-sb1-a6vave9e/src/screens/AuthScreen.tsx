import { useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import { signIn, signUp } from '@/lib/authService';

type Mode = 'login' | 'signup';

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signupDone, setSignupDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Informe seu nome.');
        return;
      }
      if (password !== confirmPassword) {
        setError('As senhas não coincidem.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        await signUp(email.trim(), password, name.trim());
        setSignupDone(true);
      } else {
        await signIn(email.trim(), password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Algo deu errado. Tente novamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
        <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-coral-500 shadow-card">
          <MapPin size={28} className="text-white" />
        </div>
        <h1 className="text-center font-display text-2xl font-bold text-gray-900">
          Bem-vindo ao Conecta Próximo
        </h1>
        <p className="mt-1.5 text-center text-sm text-gray-500">
          Encontre pessoas, conversas e rolês perto de você.
        </p>

        {signupDone ? (
          <div className="mt-8 rounded-2xl border border-[#202220] bg-[#131813] p-5 text-center shadow-card">
            <p className="text-sm font-semibold text-gray-800">Conta criada!</p>
            <p className="mt-1 text-sm text-gray-500">
              Verifique seu e-mail para confirmar o cadastro, se necessário, e depois entre com sua
              senha.
            </p>
            <button
              onClick={() => {
                setSignupDone(false);
                setMode('login');
              }}
              className="mt-4 w-full rounded-xl bg-coral-500 py-3 text-sm font-bold text-coral-800 transition-transform active:scale-95"
            >
              Ir para o login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">Nome</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl bg-[#131813] px-3.5 py-3 text-sm text-gray-800 shadow-soft outline-none focus:ring-2 focus:ring-coral-200"
                  placeholder="Seu nome"
                />
              </div>
            )}
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-600">E-mail</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-[#131813] px-3.5 py-3 text-sm text-gray-800 shadow-soft outline-none focus:ring-2 focus:ring-coral-200"
                placeholder="voce@exemplo.com"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-gray-600">Senha</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl bg-[#131813] px-3.5 py-3 text-sm text-gray-800 shadow-soft outline-none focus:ring-2 focus:ring-coral-200"
                placeholder="Mínimo 6 caracteres"
              />
            </div>
            {mode === 'signup' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                  Confirmação de senha
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl bg-[#131813] px-3.5 py-3 text-sm text-gray-800 shadow-soft outline-none focus:ring-2 focus:ring-coral-200"
                  placeholder="Repita a senha"
                />
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-coral-500 py-3 text-sm font-bold text-coral-800 shadow-card transition-transform active:scale-95 disabled:opacity-60"
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {mode === 'signup' ? 'Criar minha conta' : 'Entrar'}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode((m) => (m === 'login' ? 'signup' : 'login'));
                setError(null);
              }}
              className="w-full text-center text-xs font-semibold text-coral-600"
            >
              {mode === 'login' ? 'Criar minha conta' : 'Já tenho conta, entrar'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
