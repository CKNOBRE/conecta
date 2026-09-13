import { useState } from 'react';
import { MapPin, Navigation, Loader2, AlertCircle } from 'lucide-react';

interface LocationOnboardingProps {
  onActivate: () => Promise<{ status: 'success' | 'denied' | 'unavailable' | 'error'; message?: string }>;
  title?: string;
  description?: string;
}

export function LocationOnboarding({
  onActivate,
  title = 'Descubra pessoas perto de você',
  description = 'Ative sua localização para encontrar pessoas disponíveis próximas. Mostramos apenas a distância aproximada — nunca seu endereço ou localização exata.',
}: LocationOnboardingProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleActivate = async () => {
    setLoading(true);
    setError(null);
    const result = await onActivate();
    setLoading(false);

    if (result.status === 'denied') {
      setError('Permissão de localização negada. Ative nas configurações do navegador para descobrir pessoas próximas.');
    } else if (result.status === 'unavailable') {
      setError(result.message ?? 'Localização indisponível no momento.');
    } else if (result.status === 'error') {
      setError(result.message ?? 'Não foi possível ativar a localização.');
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-br from-coral-50 to-teal-50 p-5 text-center">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#131813] shadow-card">
        <MapPin size={28} className="text-coral-500" />
      </div>
      <h3 className="font-display text-lg font-bold text-gray-900">
        {title}
      </h3>
      <p className="mt-1 text-sm text-gray-600">
        {description}
      </p>
      <button
        onClick={handleActivate}
        disabled={loading}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-coral-500 py-3.5 text-sm font-semibold text-coral-800 shadow-card transition-transform active:scale-95 disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Ativando...
          </>
        ) : (
          <>
            <Navigation size={18} />
            Ativar localização
          </>
        )}
      </button>
      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#131813]/70 p-3 text-left">
          <AlertCircle size={16} className="mt-0.5 shrink-0 text-coral-500" />
          <p className="text-xs text-gray-600">{error}</p>
        </div>
      )}
      <p className="mt-2 text-[11px] text-gray-400">
        Sua localização exata nunca é compartilhada. Apenas a distância aproximada é exibida.
      </p>
    </div>
  );
}
