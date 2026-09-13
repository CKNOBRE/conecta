import { Component, type ReactNode } from 'react';

interface MapErrorBoundaryProps {
  children: ReactNode;
  height?: number;
}

interface MapErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches render-time failures in the map (e.g. a Leaflet/tile issue) so a
 * broken map never takes down the rest of the screen — the event list below
 * stays fully usable either way.
 */
export class MapErrorBoundary extends Component<MapErrorBoundaryProps, MapErrorBoundaryState> {
  state: MapErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): MapErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('[MapErrorBoundary] Map failed to render:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{ height: this.props.height ?? 300 }}
          className="flex flex-col items-center justify-center rounded-2xl border border-[#202220] bg-[#131813] p-6 text-center shadow-card"
        >
          <p className="text-sm font-medium text-gray-600">Não foi possível carregar o mapa agora.</p>
          <p className="mt-1 text-xs text-gray-400">A lista de rolês abaixo continua disponível.</p>
        </div>
      );
    }
    return this.props.children;
  }
}
