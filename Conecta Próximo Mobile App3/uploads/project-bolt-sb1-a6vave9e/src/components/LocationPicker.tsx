import { useCallback, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Search, Navigation, X, Check, Loader2 } from 'lucide-react';
import { requestDeviceLocation, type Coordinates } from '@/lib/locationService';

interface LocationPickerProps {
  initialCenter: Coordinates;
  onConfirm: (coords: Coordinates, label: string) => void;
  onClose: () => void;
}

const pinIcon = L.divIcon({
  className: '',
  html: `<div style="filter:drop-shadow(0 3px 6px rgba(0,0,0,0.3))">
    <svg viewBox="0 0 24 32" width="36" height="36">
      <path d="M12 0C5.4 0 0 5.4 0 12c0 8.5 10.4 18.6 11 19.2.3.3.7.3 1 0 .6-.6 11-10.7 11-19.2C23 5.4 17.6 0 12 0z" fill="#FF6B47"/>
      <circle cx="12" cy="12" r="5" fill="#fff"/>
    </svg>
  </div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
});

interface SearchResult {
  label: string;
  lat: number;
  lng: number;
}

function ClickToPlace({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => onPick(e.latlng.lat, e.latlng.lng),
  });
  return null;
}

export function LocationPicker({ initialCenter, onConfirm, onClose }: LocationPickerProps) {
  const [marker, setMarker] = useState<Coordinates>(initialCenter);
  const [mapKey, setMapKey] = useState(0);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [locatingMe, setLocatingMe] = useState(false);
  const [label, setLabel] = useState('');

  const recenterTo = useCallback((coords: Coordinates) => {
    setMarker(coords);
    setMapKey((k) => k + 1); // remount MapContainer to move its view to the new center
  }, []);

  const handleUseCurrentLocation = useCallback(async () => {
    setLocatingMe(true);
    try {
      const result = await requestDeviceLocation();
      if (result.status === 'success') {
        recenterTo(result.coords);
        setLabel('Minha localização atual');
        setResults([]);
      }
    } finally {
      setLocatingMe(false);
    }
  }, [recenterTo]);

  const handleSearch = useCallback(async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    setResults([]);
    try {
      // Free-text lookup via OpenStreetMap Nominatim — no key/dependency
      // beyond a plain fetch. If it fails or is unreachable (offline,
      // rate-limited), we fail quietly: manual tap/drag on the map still
      // works, so location selection never gets blocked by this.
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`
      );
      if (!res.ok) throw new Error('search failed');
      const data = (await res.json()) as { display_name: string; lat: string; lon: string }[];
      setResults(data.map((d) => ({ label: d.display_name, lat: parseFloat(d.lat), lng: parseFloat(d.lon) })));
    } catch {
      setSearchError('Não foi possível buscar agora. Toque no mapa para escolher o local.');
    } finally {
      setSearching(false);
    }
  }, [query]);

  return (
    <div className="fixed inset-0 z-[2000] flex flex-col bg-[#131813]">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 safe-top">
        <h2 className="font-display text-base font-bold text-gray-900">Onde será o rolê?</h2>
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-600"
        >
          <X size={18} />
        </button>
      </div>

      <div className="space-y-2 border-b border-gray-100 px-4 py-3">
        <div className="flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-xl bg-gray-100 px-3 py-2.5">
            <Search size={16} className="text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Buscar endereço ou lugar"
              className="flex-1 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={searching || !query.trim()}
            className="flex h-11 items-center justify-center rounded-xl bg-gray-900 px-4 text-sm font-semibold text-white disabled:opacity-40"
          >
            {searching ? <Loader2 size={16} className="animate-spin" /> : 'Buscar'}
          </button>
        </div>

        {searchError && <p className="text-[11px] text-gray-400">{searchError}</p>}

        {results.length > 0 && (
          <div className="max-h-32 space-y-1 overflow-y-auto">
            {results.map((r, i) => (
              <button
                key={i}
                onClick={() => {
                  recenterTo({ lat: r.lat, lng: r.lng });
                  setLabel(r.label);
                  setResults([]);
                  setQuery('');
                }}
                className="block w-full truncate rounded-lg bg-gray-50 px-3 py-2 text-left text-xs text-gray-700"
              >
                {r.label}
              </button>
            ))}
          </div>
        )}

        <button
          onClick={handleUseCurrentLocation}
          disabled={locatingMe}
          className="flex items-center gap-1.5 text-xs font-semibold text-coral-600 disabled:opacity-50"
        >
          {locatingMe ? <Loader2 size={14} className="animate-spin" /> : <Navigation size={14} />}
          Usar minha localização atual
        </button>
      </div>

      <div className="relative flex-1">
        <MapContainer
          key={mapKey}
          center={[marker.lat, marker.lng]}
          zoom={16}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
          attributionControl={false}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <ClickToPlace onPick={(lat, lng) => { setMarker({ lat, lng }); setLabel(''); }} />
          <Marker
            position={[marker.lat, marker.lng]}
            icon={pinIcon}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const pos = e.target.getLatLng();
                setMarker({ lat: pos.lat, lng: pos.lng });
                setLabel('');
              },
            }}
          />
        </MapContainer>
        <div className="pointer-events-none absolute left-3 top-3 right-3 rounded-lg bg-[#131813]/90 px-3 py-1.5 text-center text-[11px] font-medium text-gray-500 shadow-card">
          Toque no mapa ou arraste o marcador para ajustar o local
        </div>
      </div>

      <div className="border-t border-gray-100 px-4 py-3 safe-bottom">
        <button
          onClick={() => onConfirm(marker, label)}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-coral-500 py-3 text-sm font-bold text-coral-800 shadow-card transition-all active:scale-95"
        >
          <Check size={18} />
          Confirmar local
        </button>
      </div>
    </div>
  );
}
