import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { MapContainer, TileLayer, Marker, useMap, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapPinDatum {
  id: string;
  lat: number;
  lng: number;
  isDemo: boolean;
}

interface EventsMapProps {
  center: { lat: number; lng: number };
  pins: MapPinDatum[];
  selectedPinId: string | null;
  onSelectPin: (id: string) => void;
  focusPin: { lat: number; lng: number } | null;
  overlay?: ReactNode;
  height?: number;
}

// Teardrop-shaped pin (a location marker, not a person avatar) so it reads
// clearly as "there's a rôle happening here" and never as a dating-app cue.
// Pure CSS/SVG, no external icon asset.
function buildIcon(isDemo: boolean, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 40 : 30;
  const color = isDemo ? '#9CA3AF' : '#FF6B47';
  const glow = isSelected
    ? `filter:drop-shadow(0 0 0 4px ${isDemo ? 'rgba(156,163,175,0.3)' : 'rgba(255,107,71,0.28)'}) drop-shadow(0 3px 6px rgba(0,0,0,0.3));`
    : 'filter:drop-shadow(0 2px 4px rgba(0,0,0,0.28));';
  const dot = isSelected ? '5' : '3.6';
  return L.divIcon({
    className: '',
    html: `<div style="width:${size}px;height:${size}px;${glow}transition:filter .15s ease,transform .15s ease;transform-origin:bottom center;${
      isSelected ? 'transform:scale(1.05);' : ''
    }">
      <svg viewBox="0 0 24 32" width="${size}" height="${size}">
        <path d="M12 0C5.4 0 0 5.4 0 12c0 8.5 10.4 18.6 11 19.2.3.3.7.3 1 0 .6-.6 11-10.7 11-19.2C23 5.4 17.6 0 12 0z" fill="${color}"/>
        <circle cx="12" cy="12" r="${dot}" fill="#fff"/>
      </svg>
    </div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
}

// Placed bottom-right (not the Leaflet default top-left) so it never covers
// the top status readout, and sits within comfortable thumb reach on mobile.
function ZoomControlBottomRight() {
  return <ZoomControl position="bottomright" />;
}

// Pans the map without recreating it whenever the caller wants to focus a
// specific pin (from a list selection). No-op when focusPin is null, and
// guards against flying to the same spot repeatedly.
function FlyToPin({ target }: { target: { lat: number; lng: number } | null }) {
  const map = useMap();
  const lastRef = useRef<string | null>(null);

  useEffect(() => {
    if (!target) return;
    const key = `${target.lat},${target.lng}`;
    if (lastRef.current === key) return;
    lastRef.current = key;
    map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [target, map]);

  return null;
}

export function EventsMap({
  center,
  pins,
  selectedPinId,
  onSelectPin,
  focusPin,
  overlay,
  height = 300,
}: EventsMapProps) {
  const [tileError, setTileError] = useState(false);

  // Icons are cheap DOM-less divIcons; memoizing avoids rebuilding on every render.
  const icons = useMemo(() => {
    const map = new Map<string, L.DivIcon>();
    for (const pin of pins) {
      map.set(pin.id, buildIcon(pin.isDemo, pin.id === selectedPinId));
    }
    return map;
  }, [pins, selectedPinId]);

  return (
    <div style={{ height, position: 'relative' }} className="overflow-hidden rounded-2xl shadow-card">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={14}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
        attributionControl={false}
        zoomControl={false}
        tap={true}
        touchZoom={true}
        dragging={true}
      >
        <ZoomControlBottomRight />
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ tileerror: () => setTileError(true) }}
        />
        <FlyToPin target={focusPin} />
        {pins.map((pin) => (
          <Marker
            key={pin.id}
            position={[pin.lat, pin.lng]}
            icon={icons.get(pin.id)}
            eventHandlers={{ click: () => onSelectPin(pin.id) }}
          />
        ))}
      </MapContainer>
      {tileError && (
        <div
          style={{ position: 'absolute', top: 8, left: 8, right: 8, zIndex: 1000 }}
          className="rounded-lg bg-[#131813]/95 px-3 py-1.5 text-center text-[11px] font-medium text-gray-500 shadow-card"
        >
          Alguns mapas não carregaram. A lista abaixo continua funcionando.
        </div>
      )}
      {overlay && (
        <div style={{ position: 'absolute', left: 12, right: 12, bottom: 12, zIndex: 1000 }}>
          {overlay}
        </div>
      )}
    </div>
  );
}
