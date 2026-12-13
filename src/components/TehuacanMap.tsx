import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Calendar, Download, ExternalLink, List, Map as MapIcon, MapPin } from 'lucide-react';
import { TEHUACAN_CENTER } from '../data/seedTehuacan';
import { buildGoogleCalendarUrl, downloadIcsFile } from '../lib/calendarAndPdf';
import { computeLocalityCoverageGaps } from '../lib/matching';
import { formatCountLabel, formatLocalDate, formatRelativeDays } from '../lib/sanitize';
import { selectPublicGeoOrganizations } from '../state/demoStore';
import type { MapCampaign, Organization } from '../types/domain';
import { SegmentedTabs } from './ui/SegmentedTabs';

interface TehuacanMapProps {
  campaigns: MapCampaign[];
  organizations: Organization[];
  resolvedScheme: 'light' | 'dark';
}

type LayerFilter = 'all' | 'upcoming' | 'history' | 'health';

const VIEW_OPTIONS = [
  { value: 'map', label: 'Mapa', icon: <MapIcon className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" /> },
  { value: 'list', label: 'Localidades', icon: <List className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" /> },
] as const;

export function TehuacanMap({ campaigns, organizations, resolvedScheme }: TehuacanMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  const [layer, setLayer] = useState<LayerFilter>('all');
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [mapError, setMapError] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string>(
    campaigns[0] ? `camp-${campaigns[0].id}` : '',
  );

  const coverage = computeLocalityCoverageGaps(campaigns);
  const gaps = coverage.filter((c) => c.needsAttention);
  // Invariante mecánica: selectPublicGeoOrganizations JAMÁS incluye refugios (ADR-008/009)
  const publicGeoOrgs = selectPublicGeoOrganizations(organizations);

  const visibleCampaigns =
    layer === 'upcoming'
      ? campaigns.filter((c) => c.status === 'upcoming')
      : layer === 'history'
        ? campaigns.filter((c) => c.status === 'completed')
        : layer === 'health'
          ? []
          : campaigns;

  const orgAsCampaign = (org: Organization): MapCampaign => ({
    id: org.id * 1000,
    slug: org.slug,
    organizerName: org.publicZone,
    title: org.name,
    campaignType: org.orgType === 'sponsor' ? 'collection_point' : 'event',
    status: 'upcoming',
    localityName: org.publicZone,
    lat: org.publicLat!,
    lng: org.publicLng!,
    startsAt: '2026-12-19T15:00:00Z',
    requirementsNote: org.description,
  });

  const selectedCampaign: MapCampaign | null = (() => {
    if (selectedKey.startsWith('org-')) {
      const id = Number(selectedKey.slice(4));
      const foundOrg = publicGeoOrgs.find((o) => o.id === id);
      return foundOrg ? orgAsCampaign(foundOrg) : (campaigns[0] ?? null);
    }
    if (selectedKey.startsWith('camp-')) {
      const id = Number(selectedKey.slice(5));
      return campaigns.find((c) => c.id === id) ?? campaigns[0] ?? null;
    }
    return campaigns[0] ?? null;
  })();

  const mapStyleUrl =
    resolvedScheme === 'dark'
      ? 'https://tiles.openfreemap.org/styles/dark'
      : 'https://tiles.openfreemap.org/styles/positron';

  useEffect(() => {
    if (viewMode !== 'map' || !containerRef.current) return undefined;
    setMapError(false);

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: mapStyleUrl,
        center: [TEHUACAN_CENTER.lng, TEHUACAN_CENTER.lat],
        zoom: 11.7,
        attributionControl: { compact: true },
      });

      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('error', () => {
        setMapError(true);
      });
      mapRef.current = map;

      return () => {
        markersRef.current.forEach((m) => m.remove());
        markersRef.current = [];
        map.remove();
        mapRef.current = null;
      };
    } catch {
      setMapError(true);
      return undefined;
    }
  }, [viewMode, mapStyleUrl]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || viewMode !== 'map') return;

    const prefersReducedMotion =
      typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const flyDuration = prefersReducedMotion ? 0 : 380;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const ringColor = resolvedScheme === 'dark' ? '#0a0a0b' : '#ffffff';
    const upcomingColor = resolvedScheme === 'dark' ? '#4ade80' : '#15803d';
    const historyColor = resolvedScheme === 'dark' ? '#8f929b' : '#71717a';
    const healthColor = resolvedScheme === 'dark' ? '#e4e2e5' : '#111113';

    const addPin = (lng: number, lat: number, color: string, label: string, onClick: () => void) => {
      const safeLabel = label.trim() || 'Campaña o punto comunitario en Tehuacán';
      const el = document.createElement('button');
      el.type = 'button';
      el.style.width = '22px';
      el.style.height = '22px';
      el.style.borderRadius = '9999px';
      el.style.backgroundColor = color;
      el.style.border = `3px solid ${ringColor}`;
      el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.36)';
      el.style.cursor = 'pointer';
      el.addEventListener('click', onClick);

      const marker = new maplibregl.Marker({ element: el }).setLngLat([lng, lat]).addTo(map);
      el.setAttribute('aria-label', safeLabel);
      markersRef.current.push(marker);
    };

    visibleCampaigns.forEach((c) => {
      const color = c.status === 'upcoming' ? upcomingColor : historyColor;
      addPin(c.lng, c.lat, color, `${c.title} en ${c.localityName}`, () => {
        setSelectedKey(`camp-${c.id}`);
        map.flyTo({ center: [c.lng, c.lat], zoom: 13.2, duration: flyDuration });
      });
    });

    if (layer === 'all' || layer === 'health') {
      publicGeoOrgs.forEach((org) => {
        if (typeof org.publicLat !== 'number' || typeof org.publicLng !== 'number') return;
        addPin(org.publicLng, org.publicLat, healthColor, org.name, () => {
          setSelectedKey(`org-${org.id}`);
          map.flyTo({ center: [org.publicLng!, org.publicLat!], zoom: 13.2, duration: flyDuration });
        });
      });
    }
  }, [campaigns, organizations, layer, viewMode, resolvedScheme]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="snap-track -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          role="group"
          aria-label="Capas del mapa de Tehuacán"
        >
          {(
            [
              ['all', 'Todo Tehuacán'],
              ['upcoming', 'Próximas'],
              ['history', 'Histórico'],
              ['health', 'Salud y acopio'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={layer === id}
              onClick={() => setLayer(id)}
              className="devand-filter-pill shrink-0"
            >
              {label}
            </button>
          ))}
        </div>

        <SegmentedTabs
          ariaLabel="Modo de vista del mapa"
          options={VIEW_OPTIONS}
          value={viewMode}
          onChange={setViewMode}
          className="self-start sm:self-auto"
        />
      </div>

      {viewMode === 'map' ? (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
          <div className="relative overflow-hidden rounded-[24px] border border-line bg-surface-low lg:col-span-2">
            <div
              ref={containerRef}
              aria-label="Mapa interactivo de campañas y salud animal en Tehuacán"
              className="h-[300px] w-full sm:h-[400px]"
            />
            {mapError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-pane/95 p-5 text-center">
                <p className="text-sm font-medium text-ink">
                  Vista de mapa no disponible sin conexión a teselas
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Cambia a “Localidades” para consultar todas las juntas auxiliares y campañas.
                </p>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className="devand-btn devand-btn--primary devand-btn--sm mt-3"
                >
                  Abrir vista por localidad
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-line bg-pane px-4 py-2.5 text-[11.5px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="devand-dot devand-dot--success" aria-hidden="true" /> Próxima
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="devand-dot devand-dot--neutral" aria-hidden="true" /> Histórica
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" /> Salud / Acopio
              </span>
              <span className="ml-auto font-mono text-[11px] text-ink-secondary">Sin pines de refugios</span>
            </div>
          </div>

          <div className="devand-card flex min-w-0 flex-col justify-between p-4 sm:p-5">
            {selectedCampaign ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="devand-chip text-[11px]">
                    <span
                      className={`devand-dot ${
                        selectedCampaign.status === 'upcoming' ? 'devand-dot--success' : 'devand-dot--neutral'
                      }`}
                      aria-hidden="true"
                    />
                    <span>{selectedCampaign.status === 'upcoming' ? 'Próxima fecha' : 'Campaña realizada'}</span>
                  </span>
                  <span className="min-w-0 truncate text-ink-muted">{selectedCampaign.localityName}</span>
                </div>
                <h3 className="break-words text-[16px] font-semibold text-ink">{selectedCampaign.title}</h3>
                <p className="text-xs text-ink-muted">{selectedCampaign.organizerName}</p>
                <p className="font-mono tabular-nums text-xs font-medium text-ink">
                  {formatLocalDate(selectedCampaign.startsAt, 'long')}
                </p>
                {selectedCampaign.petsServedCount && (
                  <p className="devand-subcard font-mono tabular-nums px-3 py-2 text-xs font-medium text-accent">
                    {formatCountLabel(selectedCampaign.petsServedCount, 'mascota atendida', 'mascotas atendidas')} en esa jornada
                  </p>
                )}
                {selectedCampaign.requirementsNote && (
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    {selectedCampaign.requirementsNote}
                  </p>
                )}

                <div className="space-y-2 pt-2">
                  {selectedCampaign.status === 'upcoming' && (
                    <>
                      <a
                        href={buildGoogleCalendarUrl({
                          title: selectedCampaign.title,
                          description: selectedCampaign.requirementsNote ?? selectedCampaign.organizerName,
                          location: `${selectedCampaign.localityName}, Tehuacán, Puebla`,
                          startsAtIso: selectedCampaign.startsAt,
                          endsAtIso: selectedCampaign.endsAt,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="devand-btn devand-btn--primary devand-btn--sm w-full"
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                        <span>Agregar a Google Calendar</span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          downloadIcsFile(
                            {
                              title: selectedCampaign.title,
                              description: selectedCampaign.requirementsNote ?? selectedCampaign.organizerName,
                              location: `${selectedCampaign.localityName}, Tehuacán, Puebla`,
                              startsAtIso: selectedCampaign.startsAt,
                              endsAtIso: selectedCampaign.endsAt,
                            },
                            selectedCampaign.slug,
                          )
                        }
                        className="devand-btn devand-btn--secondary devand-btn--sm w-full"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                        <span>Descargar .ics (Apple / Outlook)</span>
                      </button>
                    </>
                  )}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${selectedCampaign.lat},${selectedCampaign.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="devand-btn devand-btn--secondary devand-btn--sm w-full"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    <span>Cómo llegar en Google Maps</span>
                  </a>
                </div>
              </div>
            ) : (
              <p className="text-xs text-ink-muted">Toca un marcador en el mapa para ver los detalles.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {coverage.map((loc) => (
            <div key={loc.localityName} className="devand-card flex min-w-0 items-start justify-between gap-2 p-3.5">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <span className="truncate">{loc.localityName}</span>
                </p>
                <p className="font-mono tabular-nums mt-1 text-[11.5px] text-ink-muted">
                  {loc.daysSinceLastCampaign !== null
                    ? `Última campaña ${formatRelativeDays(loc.daysSinceLastCampaign)} (${formatCountLabel(loc.totalPetsServed, 'atendida', 'atendidas')})`
                    : 'Sin campaña registrada aún'}
                </p>
              </div>
              <span className="devand-chip shrink-0 text-[11px]">
                <span
                  className={`devand-dot ${
                    loc.upcomingCount > 0
                      ? 'devand-dot--success'
                      : loc.needsAttention
                        ? 'devand-dot--warning'
                        : 'devand-dot--neutral'
                  }`}
                  aria-hidden="true"
                />
                <span>{loc.upcomingCount > 0 ? 'Próxima' : loc.needsAttention ? '> 6 meses' : 'Cubierta'}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="devand-subcard flex items-start gap-2.5 px-4 py-3 text-xs leading-relaxed text-ink-secondary">
        <span className="devand-dot devand-dot--warning mt-1.5" aria-hidden="true" />
        <p>
          <strong className="font-medium text-ink">
            Brechas de cobertura ({formatCountLabel(gaps.length, 'localidad', 'localidades')} con +6 meses sin campaña):
          </strong>{' '}
          {gaps
            .slice(0, 6)
            .map((g) => g.localityName)
            .join(', ')}
          {gaps.length > 6 ? ` y ${gaps.length - 6} más.` : '.'}
        </p>
      </div>
    </div>
  );
}
