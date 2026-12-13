import { lazy, Suspense, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  GraduationCap,
  Home,
  Moon,
  Scale,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import { INPUT_LIMITS, sanitizeText } from '../lib/sanitize';
import type { CapacityStatus, MapCampaign, Organization } from '../types/domain';
import { ModalDialog } from './ModalDialog';
import { Disclosure } from './ui/Disclosure';

const LazyTehuacanMap = lazy(() =>
  import('./TehuacanMap').then((mod) => ({ default: mod.TehuacanMap })),
);

interface NetworkTabProps {
  organizations: Organization[];
  campaigns: MapCampaign[];
  resolvedScheme: 'light' | 'dark';
  onUpdateShelterCapacity: (orgId: number, status: CapacityStatus) => void;
  onSubmitFoster: (name: string, mode: string, zone: string) => void;
  onGoToFunds: () => void;
  onGoToAdopt: () => void;
}

const CAPACITY_LABELS: Record<
  Exclude<CapacityStatus, 'na'>,
  { label: string; dotClass: string }
> = {
  green: { label: 'Con lugar disponible', dotClass: 'devand-dot--success' },
  yellow: { label: 'Solo urgencias / con alimento', dotClass: 'devand-dot--warning' },
  red: { label: 'Saturado — necesita apoyos', dotClass: 'devand-dot--danger' },
};

type FosterModalState =
  | { kind: 'closed' }
  | { kind: 'open'; mode: string; saved: boolean };

export function NetworkTab({
  organizations,
  campaigns,
  resolvedScheme,
  onUpdateShelterCapacity,
  onSubmitFoster,
  onGoToFunds,
  onGoToAdopt,
}: NetworkTabProps) {
  const [fosterModal, setFosterModal] = useState<FosterModalState>({ kind: 'closed' });
  const [fosterName, setFosterName] = useState('');
  const [fosterZone, setFosterZone] = useState('Tehuacán Centro');

  const shelters = organizations.filter((o) => o.orgType === 'shelter');
  const vets = organizations.filter((o) => o.orgType === 'vet_clinic');
  const publicFacility = organizations.find((o) => o.orgType === 'public_facility');
  const associations = organizations.filter((o) => o.orgType === 'association');
  const universities = organizations.filter((o) => o.orgType === 'university');

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Encabezado directo de vista */}
      <section className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[28px]">
            Red y mapa de Tehuacán
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-muted sm:text-sm">
            12 juntas auxiliares, Jurisdicción Sanitaria No. 10 y campañas locales
          </p>
        </div>
        <span className="font-mono text-[11.5px] text-ink-muted">Mapa abierto sin costo</span>
      </section>

      {/* Panel 1: Mapa interactivo */}
      <section aria-label="Mapa de campañas y cobertura local" className="devand-pane p-4 sm:p-5">
        <Suspense
          fallback={
            <div className="devand-card flex h-[340px] items-center justify-center text-sm text-ink-muted sm:h-[420px]">
              Cargando mapa interactivo de Tehuacán…
            </div>
          }
        >
          <LazyTehuacanMap
            campaigns={campaigns}
            organizations={organizations}
            resolvedScheme={resolvedScheme}
          />
        </Suspense>
      </section>

      {/* Panel 2: Hogares Temporales + Pijamada con un Adulto (Hero ambient card 1:1 tasks.devand.net) */}
      <section className="devand-ambient-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <span className="devand-chip text-[11px]">
              <Moon className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} aria-hidden="true" />
              <span>Respaldado por Maddie’s Fund</span>
            </span>
            <h2 className="text-lg font-semibold tracking-[-0.02em] text-ink sm:text-[20px]">
              Hogar temporal o Pijamada con un adulto
            </h2>
            <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
              Una <strong className="font-medium text-ink">Pijamada de 1 a 2 noches</strong> reduce el estrés de un perro adulto y multiplica sus adopciones gracias a fotos tranquilas en casa. El Fondo Comunitario respalda croquetas y esterilización.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <button
              type="button"
              onClick={() =>
                setFosterModal({
                  kind: 'open',
                  mode: 'Hogar temporal (2–4 semanas)',
                  saved: false,
                })
              }
              className="devand-btn devand-btn--secondary devand-btn--sm flex-1 sm:flex-initial"
            >
              Hogar temporal
            </button>
            <button
              type="button"
              onClick={() =>
                setFosterModal({
                  kind: 'open',
                  mode: 'Pijamada con un adulto (1–2 noches)',
                  saved: false,
                })
              }
              className="devand-btn devand-btn--primary devand-btn--sm flex-1 sm:flex-initial"
            >
              Hacer pijamada
            </button>
          </div>
        </div>
      </section>

      {/* Panel 3: Refugios Aliados con Semáforo */}
      <section aria-labelledby="shelters-title" className="devand-pane space-y-4 p-4 sm:p-5">
        <div>
          <h2 id="shelters-title" className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
            Refugios aliados con semáforo de cupo
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted sm:text-[13px]">
            Jamás publicamos direcciones exactas de refugios para evitar abandonos en puerta. Prueba cambiar el semáforo en demo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {shelters.map((shelter) => {
            const cap = shelter.capacityStatus === 'na' ? 'red' : shelter.capacityStatus;
            const info = CAPACITY_LABELS[cap];
            return (
              <article key={shelter.id} className="devand-card min-w-0 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="devand-chip text-[11.5px]">
                    <span className={`devand-dot ${info.dotClass}`} aria-hidden="true" />
                    <span className="text-ink">{info.label}</span>
                  </span>
                  <span className="devand-chip text-[11px]">Espacio abierto · Demo</span>
                </div>

                <h3 className="mt-3 break-words text-[15px] font-semibold text-ink">{shelter.name}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                  <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span className="min-w-0 truncate">{shelter.publicZone}</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{shelter.description}</p>

                {shelter.urgentNeeds.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {shelter.urgentNeeds.map((need) => (
                      <span key={need} className="devand-chip text-[11px]">
                        {need}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-3.5">
                  <div
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-pane p-0.5 text-[11.5px]"
                    role="group"
                    aria-label={`Semáforo de cupo para ${shelter.name}`}
                  >
                    {(['green', 'yellow', 'red'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={cap === status}
                        onClick={() => onUpdateShelterCapacity(shelter.id, status)}
                        className={`rounded-full px-2.5 py-1 font-medium transition-colors duration-150 ${
                          cap === status ? 'bg-action text-on-action' : 'text-ink-secondary hover:text-ink'
                        }`}
                      >
                        {status === 'green' ? 'Verde' : status === 'yellow' ? 'Ámbar' : 'Rojo'}
                      </button>
                    ))}
                  </div>

                  {cap === 'red' ? (
                    <button
                      type="button"
                      onClick={onGoToFunds}
                      className="devand-btn devand-btn--accent devand-btn--sm"
                    >
                      Apadrinar alimento
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToAdopt}
                      className="devand-btn devand-btn--primary devand-btn--sm"
                    >
                      Ver residentes
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Panel 4: Directorio Institucional Público */}
      <section aria-labelledby="hub-actors-title" className="devand-pane space-y-4 p-4 sm:p-5">
        <div>
          <h2 id="hub-actors-title" className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
            Infraestructura pública, asociaciones, veterinarias y universidades
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted sm:text-[13px]">
            Fichas marcadas como “Directorio público” informan recursos reales de Tehuacán sin atribuir convenios aún no formalizados.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {publicFacility && (
            <article className="devand-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                  <Building2 className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <span className="truncate">Infraestructura Pública</span>
                </span>
                <span className="devand-chip text-[11px]">Directorio público</span>
              </div>
              <h3 className="mt-2.5 break-words text-[15px] font-semibold text-ink">{publicFacility.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{publicFacility.description}</p>
              <p className="mt-1.5 text-xs text-ink-muted">{publicFacility.publicAddress}</p>
            </article>
          )}

          {universities.map((uni) => (
            <article key={uni.id} className="devand-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                  <GraduationCap className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <span className="truncate">Red Universitaria</span>
                </span>
                <span className="devand-chip text-[11px]">Invitación abierta</span>
              </div>
              <h3 className="mt-2.5 break-words text-[15px] font-semibold text-ink">{uni.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{uni.description}</p>
              <p className="mt-1.5 text-xs font-medium text-accent">
                Voluntariados y servicio social: UTT, BUAP, ITT, UVP y CEUNI
              </p>
            </article>
          ))}

          {associations.map((ac) => (
            <article key={ac.id} className="devand-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                  <Scale className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <span className="truncate">Asociación Civil</span>
                </span>
                <span className="devand-chip text-[11px]">Directorio público</span>
              </div>
              <h3 className="mt-2.5 break-words text-[15px] font-semibold text-ink">{ac.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{ac.description}</p>
              {ac.publicAddress && <p className="mt-1.5 text-xs text-ink-muted">{ac.publicAddress}</p>}
            </article>
          ))}

          {vets.map((vet) => (
            <article key={vet.id} className="devand-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                  <Stethoscope className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <span className="truncate">Veterinaria Aliada</span>
                </span>
                <span className="devand-chip text-[11px]">Espacio disponible</span>
              </div>
              <h3 className="mt-2.5 break-words text-[15px] font-semibold text-ink">{vet.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{vet.description}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {vet.emergency24h && (
                  <span className="devand-chip text-[11px]">
                    <span className="devand-dot devand-dot--danger" aria-hidden="true" />
                    <span>Urgencias 24 h</span>
                  </span>
                )}
                {vet.adultAdoptionBonus && (
                  <span className="devand-chip text-[11px]">
                    <span className="devand-dot devand-dot--accent" aria-hidden="true" />
                    <span>Bono 1ª revisión</span>
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>

        <Disclosure
          summary={
            <span className="flex items-center gap-2 text-xs font-medium text-ink sm:text-[13px]">
              <ShieldAlert className="h-4 w-4 shrink-0 text-status-warning" strokeWidth={1.6} aria-hidden="true" />
              <span>Ruta legal ante maltrato o abandono animal en Puebla (3 pasos)</span>
            </span>
          }
        >
          <div className="grid grid-cols-1 gap-2.5 text-xs text-ink-secondary md:grid-cols-3">
            <div className="devand-subcard p-3">
              <strong className="block font-medium text-ink">Paso 1 · Evidencia original</strong>
              Fotos o videos propios (no capturas) con fecha, calle y referencias en Tehuacán.
            </div>
            <div className="devand-subcard p-3">
              <strong className="block font-medium text-ink">Paso 2 · Vía administrativa</strong>
              Bienestar Animal Municipal o <strong className="font-medium text-ink">IBA Puebla</strong> (tus datos quedan reservados).
            </div>
            <div className="devand-subcard p-3">
              <strong className="block font-medium text-ink">Paso 3 · Crueldad grave (Penal)</strong>
              Denuncia ante la <strong className="font-medium text-ink">FGE Puebla</strong> (Unidad de Delitos contra los Animales).
            </div>
          </div>
        </Disclosure>
      </section>

      {/* Modal: Registro Hogar Temporal / Pijamada */}
      <ModalDialog
        open={fosterModal.kind === 'open'}
        onClose={() => setFosterModal({ kind: 'closed' })}
        title="Sumarme a la Red de Acogida"
        subtitle="Tus datos quedan privados y solo se comparten con las administradoras"
      >
        {fosterModal.kind === 'open' && fosterModal.saved ? (
          <div className="space-y-3 py-2 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-status-success" strokeWidth={1.6} aria-hidden="true" />
            <p className="text-base font-medium text-ink">Registro guardado en modo demo</p>
            <p className="text-sm text-ink-secondary">
              Gracias por ofrecer tu espacio en Tehuacán. En Fase 1+ recibirás coordinación directa para elegir una mascota compatible y apoyo de croquetas.
            </p>
            <button
              type="button"
              onClick={() => setFosterModal({ kind: 'closed' })}
              className="devand-btn devand-btn--primary devand-btn--sm"
            >
              Cerrar
            </button>
          </div>
        ) : fosterModal.kind === 'open' ? (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const cleanName = sanitizeText(fosterName, INPUT_LIMITS.name);
              const cleanZone = sanitizeText(fosterZone, INPUT_LIMITS.zone) || 'Tehuacán Centro';
              if (!cleanName) return;
              onSubmitFoster(cleanName, fosterModal.mode, cleanZone);
              setFosterModal({ ...fosterModal, saved: true });
              setFosterName('');
            }}
          >
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="foster-mode">
                Modalidad de acogida
              </label>
              <select
                id="foster-mode"
                name="foster_mode"
                value={fosterModal.mode}
                onChange={(e) => setFosterModal({ ...fosterModal, mode: e.target.value })}
                className="devand-input"
              >
                <option value="Pijamada con un adulto (1–2 noches)">
                  Pijamada con un adulto (1–2 noches) — incluye guía de fotos relajadas
                </option>
                <option value="Paseo de fin de semana (2 horas)">
                  Paseo de fin de semana (2 horas con correa doble)
                </option>
                <option value="Hogar temporal (2–4 semanas)">
                  Hogar temporal (2–4 semanas con apoyo de croquetas)
                </option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="foster-name">
                Tu nombre
              </label>
              <input
                id="foster-name"
                name="foster_name"
                type="text"
                autoComplete="name"
                enterKeyHint="next"
                maxLength={INPUT_LIMITS.name}
                required
                value={fosterName}
                onChange={(e) => setFosterName(e.target.value)}
                placeholder="Ej. Valeria Cruz…"
                className="devand-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="foster-zone">
                Zona aproximada en Tehuacán
              </label>
              <input
                id="foster-zone"
                name="foster_zone"
                type="text"
                enterKeyHint="done"
                maxLength={INPUT_LIMITS.zone}
                required
                value={fosterZone}
                onChange={(e) => setFosterZone(e.target.value)}
                className="devand-input"
              />
            </div>
            <p className="devand-subcard p-3 text-xs text-ink-muted">
              Seguridad incluida: pechera o doble correa, placa identificadora temporal y nunca soltar sin correa en vía pública.
            </p>
            <button type="submit" className="devand-btn devand-btn--primary w-full">
              Registrar mi disponibilidad
            </button>
          </form>
        ) : null}
      </ModalDialog>
    </div>
  );
}
