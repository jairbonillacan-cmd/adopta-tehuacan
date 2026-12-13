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
  onUpdateShelterCapacity: (orgId: number, status: CapacityStatus) => void;
  onSubmitFoster: (name: string, mode: string, zone: string) => void;
  onGoToFunds: () => void;
  onGoToAdopt: () => void;
}

const CAPACITY_LABELS: Record<
  Exclude<CapacityStatus, 'na'>,
  { label: string; badge: string; dot: string }
> = {
  green: { label: 'Con lugar disponible', badge: 'bg-emerald-50 text-emerald-800', dot: 'bg-emerald-600' },
  yellow: { label: 'Solo urgencias / con alimento', badge: 'bg-amber-50 text-amber-900', dot: 'bg-amber-500' },
  red: { label: 'Saturado — necesita apoyos', badge: 'bg-red-50 text-red-800', dot: 'bg-red-600' },
};

type FosterModalState =
  | { kind: 'closed' }
  | { kind: 'open'; mode: string; saved: boolean };

export function NetworkTab({
  organizations,
  campaigns,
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
    <div className="space-y-6 sm:space-y-8">
      {/* Mapa interactivo de Tehuacán y 12 juntas auxiliares */}
      <section aria-labelledby="map-section-title" className="space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-brand-ink">
              Tehuacán, 12 juntas auxiliares y Jurisdicción Sanitaria No. 10
            </p>
            <h1 id="map-section-title" className="text-[22px] font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-[26px]">
              Mapa de campañas y cobertura local
            </h1>
          </div>
          <p className="text-xs text-ink-muted">Mapa abierto sin costo · Actualizado por localidad</p>
        </div>

        <Suspense
          fallback={
            <div className="adopta-card flex h-[340px] items-center justify-center text-sm text-ink-muted sm:h-[440px]">
              Cargando mapa interactivo de Tehuacán…
            </div>
          }
        >
          <LazyTehuacanMap campaigns={campaigns} organizations={organizations} />
        </Suspense>
      </section>

      {/* Hogares Temporales + Pijamada con un Adulto */}
      <section className="rounded-2xl border border-peach-200 bg-peach-50/75 p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-ink">
              <Moon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Respaldado por estudios de bienestar animal (Maddie’s Fund)</span>
            </div>
            <h2 className="text-lg font-medium text-ink sm:text-xl">
              Hogar temporal o Pijamada con un adulto
            </h2>
            <p className="text-xs leading-relaxed text-ink-secondary sm:text-sm">
              Una <strong className="font-medium text-ink">Pijamada de 1 a 2 noches</strong> reduce el estrés de un perro adulto y multiplica sus adopciones gracias a fotos tranquilas en casa. El Fondo Comunitario respalda croquetas y esterilización.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
            <button
              type="button"
              onClick={() =>
                setFosterModal({
                  kind: 'open',
                  mode: 'Pijamada con un adulto (1–2 noches)',
                  saved: false,
                })
              }
              className="style-7 primary-container on-primary-container-text rounded-xl slim"
            >
              Hacer pijamada
            </button>
            <button
              type="button"
              onClick={() =>
                setFosterModal({
                  kind: 'open',
                  mode: 'Hogar temporal (2–4 semanas)',
                  saved: false,
                })
              }
              className="style-7 surface-container-lowest rounded-xl slim text-ink ring-1 ring-black/10"
            >
              Hogar temporal
            </button>
          </div>
        </div>
      </section>

      {/* Refugios Aliados con Semáforo */}
      <section aria-labelledby="shelters-title" className="space-y-3">
        <div>
          <h2 id="shelters-title" className="text-base font-medium text-ink sm:text-lg">
            Refugios aliados con semáforo de cupo
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Jamás publicamos direcciones exactas de refugios para evitar abandonos en puerta. Prueba cambiar el semáforo en demo.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {shelters.map((shelter) => {
            const cap = shelter.capacityStatus === 'na' ? 'red' : shelter.capacityStatus;
            const info = CAPACITY_LABELS[cap];
            return (
              <article key={shelter.id} className="adopta-card min-w-0 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${info.badge}`}>
                    <span className={`h-2 w-2 rounded-full ${info.dot}`} aria-hidden="true" />
                    <span>{info.label}</span>
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-black/8">
                    Espacio abierto · Demo
                  </span>
                </div>

                <h3 className="mt-2.5 break-words text-[15px] font-medium text-ink">{shelter.name}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                  <Home className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span className="min-w-0 truncate">{shelter.publicZone}</span>
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{shelter.description}</p>

                {shelter.urgentNeeds.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {shelter.urgentNeeds.map((need) => (
                      <span key={need} className="rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-secondary">
                        {need}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/6 pt-3">
                  <div
                    className="flex items-center gap-1 text-[11px] text-ink-muted"
                    role="group"
                    aria-label={`Semáforo de cupo para ${shelter.name}`}
                  >
                    <span>Cupo:</span>
                    {(['green', 'yellow', 'red'] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={cap === status}
                        onClick={() => onUpdateShelterCapacity(shelter.id, status)}
                        className={`rounded-md px-2 py-1 font-medium transition-colors duration-150 ${
                          cap === status ? 'bg-ink text-white' : 'bg-paper text-ink-secondary'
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
                      className="style-7 brand-accent slim rounded-xl"
                    >
                      Apadrinar alimento
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToAdopt}
                      className="style-7 primary-container on-primary-container-text slim rounded-xl"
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

      {/* Directorio Institucional Público */}
      <section aria-labelledby="hub-actors-title" className="space-y-3">
        <div>
          <h2 id="hub-actors-title" className="text-base font-medium text-ink sm:text-lg">
            Infraestructura pública, asociaciones, veterinarias y universidades
          </h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Fichas marcadas como “Directorio público” informan recursos reales de Tehuacán sin atribuir convenios aún no formalizados.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {publicFacility && (
            <article className="adopta-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                  <Building2 className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">Infraestructura Pública</span>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-black/8">
                  Directorio público
                </span>
              </div>
              <h3 className="mt-2 break-words text-[15px] font-medium text-ink">{publicFacility.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{publicFacility.description}</p>
              <p className="mt-1.5 text-xs text-ink-muted">{publicFacility.publicAddress}</p>
            </article>
          )}

          {universities.map((uni) => (
            <article key={uni.id} className="adopta-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                  <GraduationCap className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">Red Universitaria</span>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-black/8">
                  Invitación abierta
                </span>
              </div>
              <h3 className="mt-2 break-words text-[15px] font-medium text-ink">{uni.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{uni.description}</p>
              <p className="mt-1.5 text-xs font-medium text-brand-ink">
                Voluntariados y servicio social: UTT, BUAP, ITT, UVP y CEUNI
              </p>
            </article>
          ))}

          {associations.map((ac) => (
            <article key={ac.id} className="adopta-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                  <Scale className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">Asociación Civil</span>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-black/8">
                  Directorio público
                </span>
              </div>
              <h3 className="mt-2 break-words text-[15px] font-medium text-ink">{ac.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{ac.description}</p>
              {ac.publicAddress && <p className="mt-1.5 text-xs text-ink-muted">{ac.publicAddress}</p>}
            </article>
          ))}

          {vets.map((vet) => (
            <article key={vet.id} className="adopta-card min-w-0 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-ink">
                  <Stethoscope className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} aria-hidden="true" />
                  <span className="truncate">Veterinaria Aliada</span>
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-md bg-paper px-2 py-0.5 text-[11px] text-ink-muted ring-1 ring-black/8">
                  Espacio disponible
                </span>
              </div>
              <h3 className="mt-2 break-words text-[15px] font-medium text-ink">{vet.name}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{vet.description}</p>
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium">
                {vet.emergency24h && (
                  <span className="rounded-md bg-red-50 px-2 py-0.5 text-red-800">Urgencias 24 h</span>
                )}
                {vet.adultAdoptionBonus && (
                  <span className="rounded-md bg-peach-100 px-2 py-0.5 text-ink">Bono 1ª revisión</span>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* Ruta formal de denuncia en acordeón devand-ui */}
        <Disclosure
          className="bg-amber-50/75"
          summary={
            <span className="flex items-center gap-2 text-xs font-medium text-amber-950 sm:text-sm">
              <ShieldAlert className="h-4 w-4 shrink-0 text-amber-900" strokeWidth={1.5} aria-hidden="true" />
              <span>Ruta legal ante maltrato o abandono animal en Puebla (3 pasos)</span>
            </span>
          }
        >
          <div className="grid grid-cols-1 gap-2.5 text-xs text-ink-secondary md:grid-cols-3">
            <div className="rounded-xl bg-white p-3">
              <strong className="block font-medium text-ink">Paso 1 · Evidencia original</strong>
              Fotos o videos propios (no capturas) con fecha, calle y referencias en Tehuacán.
            </div>
            <div className="rounded-xl bg-white p-3">
              <strong className="block font-medium text-ink">Paso 2 · Vía administrativa</strong>
              Bienestar Animal Municipal o <strong className="font-medium text-ink">IBA Puebla</strong> (tus datos quedan reservados).
            </div>
            <div className="rounded-xl bg-white p-3">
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
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-700" strokeWidth={1.5} aria-hidden="true" />
            <p className="text-base font-medium text-ink">Registro guardado en modo demo</p>
            <p className="text-sm text-ink-secondary">
              Gracias por ofrecer tu espacio en Tehuacán. En Fase 1+ recibirás coordinación directa para elegir una mascota compatible y apoyo de croquetas.
            </p>
            <button
              type="button"
              onClick={() => setFosterModal({ kind: 'closed' })}
              className="style-7 primary-container on-primary-container-text slim rounded-xl"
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
            <div className="space-y-1">
              <label className="sb-field-label" htmlFor="foster-mode">
                Modalidad de acogida
              </label>
              <select
                id="foster-mode"
                name="foster_mode"
                value={fosterModal.mode}
                onChange={(e) => setFosterModal({ ...fosterModal, mode: e.target.value })}
                className="style-2"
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
            <div className="space-y-1">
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
                className="style-2"
              />
            </div>
            <div className="space-y-1">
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
                className="style-2"
              />
            </div>
            <p className="rounded-xl bg-paper p-3 text-xs text-ink-muted">
              Seguridad incluida: pechera o doble correa, placa identificadora temporal y nunca soltar sin correa en vía pública.
            </p>
            <button
              type="submit"
              className="style-7 primary-container on-primary-container-text w-full rounded-xl"
            >
              Registrar mi disponibilidad
            </button>
          </form>
        ) : null}
      </ModalDialog>
    </div>
  );
}
