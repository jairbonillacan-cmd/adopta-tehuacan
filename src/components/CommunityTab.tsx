import { useState } from 'react';
import {
  Award,
  Calendar,
  Copy,
  Download,
  Eye,
  EyeOff,
  Heart,
  Plus,
  Share2,
  Syringe,
  Trash2,
  Users,
} from 'lucide-react';
import { DEMO_COMMUNITY_ALLIES } from '../data/seedTehuacan';
import { buildGoogleCalendarUrl, downloadIcsFile } from '../lib/calendarAndPdf';
import { copyTextSafely } from '../lib/clipboard';
import {
  formatLocalDate,
  formatMxn,
  INPUT_LIMITS,
  sanitizeText,
} from '../lib/sanitize';
import { selectAllyLevel, selectAvailablePets } from '../state/demoStore';
import type {
  AdoptedStory,
  AllyProfile,
  Pet,
  VaccineCardEntry,
  VisibilityMode,
} from '../types/domain';
import { PetPhoto } from './ui/PetPhoto';
import { useToast } from './ui/ToastProvider';

interface CommunityTabProps {
  ally: AllyProfile;
  pets: Pet[];
  adoptedStories: AdoptedStory[];
  refVisits: Record<string, number>;
  vaccineCard: VaccineCardEntry[];
  onUpdateAlly: (patch: Partial<AllyProfile>) => void;
  onSharePet: (pet: Pet) => void;
  onAddVaccineEntry: (entry: Omit<VaccineCardEntry, 'id'>) => void;
  onRemoveVaccineEntry: (entry: VaccineCardEntry) => void;
}

const VISIBILITY_OPTIONS: ReadonlyArray<{ id: VisibilityMode; title: string; desc: string }> = [
  {
    id: 'impact_and_amount',
    title: 'Impacto y monto contribuido',
    desc: 'Muestra tus difusiones, insignias y el total verificado que impulsaste.',
  },
  {
    id: 'impact_only',
    title: 'Solo mi impacto (recomendado)',
    desc: 'Muestra tu usuario, insignias y logros sin revelar cantidades en pesos.',
  },
  {
    id: 'anonymous',
    title: 'Modo discreto / anónimo',
    desc: 'Tus aportes suman al logro colectivo como “Aliado anónimo”.',
  },
];

export function CommunityTab({
  ally,
  pets,
  adoptedStories,
  refVisits,
  vaccineCard,
  onUpdateAlly,
  onSharePet,
  onAddVaccineEntry,
  onRemoveVaccineEntry,
}: CommunityTabProps) {
  const { showToast } = useToast();
  const [newPetName, setNewPetName] = useState('');
  const [newVacName, setNewVacName] = useState('Refuerzo antirrábica');
  const [newDueDate, setNewDueDate] = useState('2027-02-15');

  const cleanHandle = ally.handle.replace(/^@+/, '') || 'aliado_th';
  const personalRefUrl = `${window.location.origin}/?ref=${encodeURIComponent(cleanHandle)}`;
  const visitsCount = refVisits[cleanHandle] ?? 18;
  const availablePets = selectAvailablePets(pets);
  const allyLevel = selectAllyLevel(ally);

  return (
    <div className="space-y-5 sm:space-y-6">
      <section>
        <h1 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[28px]">
          Comunidad y perfil
        </h1>
        <p className="mt-0.5 text-[13px] text-ink-muted sm:text-sm">
          Pasaporte de aliado, prueba social configurable y cartilla local de vacunas
        </p>
      </section>

      {/* Pasaporte de Aliado (ambient hero card 1:1 tasks.devand.net Cuenta) + Muro colectivo */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="devand-ambient-card min-w-0 p-5 sm:p-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-ink-muted">Pasaporte de aliado</p>
              <h2 className="mt-0.5 break-words text-xl font-semibold tracking-[-0.02em] text-ink sm:text-2xl">
                {ally.visibilityMode === 'anonymous' ? 'Aliado anónimo de Tehuacán' : ally.displayName}
              </h2>
              <p className="truncate font-mono text-xs text-ink-muted">
                {ally.visibilityMode === 'anonymous'
                  ? 'Identidad oculta en el muro público'
                  : `${ally.platform === 'instagram' ? '@' : ''}${cleanHandle} · ${allyLevel}`}
              </p>
            </div>
            <span className="devand-chip shrink-0">
              <Award className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} aria-hidden="true" />
              <span className="text-ink">{allyLevel}</span>
            </span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="devand-subcard p-3.5">
              <p className="text-[11px] text-ink-muted">Difusiones</p>
              <p className="font-mono tabular-nums mt-1 text-xl font-semibold text-ink">
                {ally.sharesCount.toLocaleString('es-MX')}
              </p>
            </div>
            <div className="devand-subcard p-3.5">
              <p className="text-[11px] text-ink-muted">Visitas enlace</p>
              <p className="font-mono tabular-nums mt-1 text-xl font-semibold text-ink">
                {visitsCount.toLocaleString('es-MX')}
              </p>
            </div>
            <div className="devand-subcard p-3.5">
              <p className="text-[11px] text-ink-muted">Vales verificados</p>
              <p className="font-mono tabular-nums mt-1 text-xl font-semibold text-ink">
                {ally.verifiedVouchersCount.toLocaleString('es-MX')}
              </p>
            </div>
            <div className="devand-subcard p-3.5">
              <p className="text-[11px] text-ink-muted">
                {ally.visibilityMode === 'impact_and_amount' ? 'Monto visible' : 'Monto privado'}
              </p>
              <p className="font-mono tabular-nums mt-1 text-xl font-semibold text-ink">
                {ally.visibilityMode === 'impact_and_amount'
                  ? formatMxn(ally.verifiedAmountMxn)
                  : 'Oculto'}
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {ally.badges.map((badge) => (
              <span key={badge} className="devand-chip text-[11.5px]">
                <Heart className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                <span>{badge}</span>
              </span>
            ))}
          </div>

          {/* Edición rápida con inputs devand-ui */}
          <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="ally-name">
                Nombre visible
              </label>
              <input
                id="ally-name"
                name="ally_display_name"
                type="text"
                autoComplete="name"
                maxLength={INPUT_LIMITS.name}
                value={ally.displayName}
                onChange={(e) => onUpdateAlly({ displayName: e.target.value.slice(0, INPUT_LIMITS.name) })}
                className="devand-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="ally-handle">
                Usuario IG o FB
              </label>
              <input
                id="ally-handle"
                name="ally_handle"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={INPUT_LIMITS.handle}
                value={ally.handle}
                onChange={(e) =>
                  onUpdateAlly({
                    handle: e.target.value.replace(/[^a-zA-Z0-9._@-]/g, '').slice(0, INPUT_LIMITS.handle),
                  })
                }
                className="devand-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="ally-platform">
                Red principal
              </label>
              <select
                id="ally-platform"
                name="ally_platform"
                value={ally.platform}
                onChange={(e) => onUpdateAlly({ platform: e.target.value as 'instagram' | 'facebook' })}
                className="devand-input"
              >
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
              </select>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
              {ally.visibilityMode === 'anonymous' ? (
                <EyeOff className="h-3.5 w-3.5 shrink-0 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
              )}
              <span>¿Cómo quieres aparecer en tu perfil y el muro de Tehuacán?</span>
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Nivel de visibilidad">
              {VISIBILITY_OPTIONS.map((opt) => {
                const selected = ally.visibilityMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-selected={selected}
                    onClick={() => {
                      onUpdateAlly({ visibilityMode: opt.id });
                      showToast(`Visibilidad cambiada a: ${opt.title}`, 'info');
                    }}
                    className={`press-card rounded-2xl border p-3 text-left ${
                      selected
                        ? 'border-transparent bg-action text-on-action'
                        : 'border-line bg-surface-low text-ink'
                    }`}
                  >
                    <span className="block text-xs font-medium">{opt.title}</span>
                    <span
                      className={`mt-1 block text-[11px] leading-snug ${
                        selected ? 'opacity-75' : 'text-ink-muted'
                      }`}
                    >
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="devand-subcard mt-4 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
            <span
              translate="no"
              title={personalRefUrl}
              className="font-mono min-w-0 flex-1 break-all text-xs text-ink-secondary sm:truncate"
            >
              {personalRefUrl}
            </span>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextSafely(personalRefUrl);
                if (ok) {
                  showToast('Tu enlace personal quedó copiado', 'success');
                } else {
                  showToast('Selecciona y copia tu enlace manualmente', 'info');
                }
              }}
              className="devand-btn devand-btn--primary devand-btn--sm shrink-0"
            >
              <Copy className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
              <span>Copiar enlace</span>
            </button>
          </div>
        </div>

        {/* Muro colectivo de Tehuacán */}
        <aside className="devand-pane flex min-w-0 flex-col justify-between p-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-1.5 text-[16px] font-semibold text-ink">
                <Users className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                <span>Muro de Tehuacán</span>
              </h2>
              <span className="devand-chip font-mono text-[11px]">Demo</span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">
              Entre vecinos y negocios locales logramos este mes{' '}
              <strong className="font-medium text-ink">6 adopciones</strong> (4 adultas) y{' '}
              <strong className="font-medium text-ink">5 esterilizaciones con recibo</strong>.
            </p>
            <div className="space-y-2">
              {DEMO_COMMUNITY_ALLIES.map((member) => (
                <div key={member.handle} className="devand-subcard p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="min-w-0 truncate font-medium text-ink">
                      {member.visibilityMode === 'anonymous' ? 'Aliado anónimo' : member.displayName}
                    </strong>
                    {member.visibilityMode === 'impact_and_amount' && member.verifiedAmountMxn && (
                      <span className="devand-chip font-mono tabular-nums shrink-0 text-[11px] text-accent">
                        {formatMxn(member.verifiedAmountMxn)} MXN
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-ink-secondary">{member.impactSummary}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </section>

      {/* Difundir en 1 toque */}
      {availablePets.length > 0 && (
        <section aria-labelledby="quick-share-title" className="devand-pane space-y-3.5 p-4 sm:p-5">
          <div>
            <h2 id="quick-share-title" className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
              Crea tu tarjeta para Instagram Stories o Facebook
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted sm:text-[13px]">
              Elige una mascota en espera y genera tu imagen lista con tu firma
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {availablePets.slice(0, 3).map((pet) => (
              <div key={pet.id} className="devand-card flex min-w-0 items-center justify-between gap-3 p-3">
                <div className="flex min-w-0 items-center gap-3">
                  <PetPhoto
                    src={pet.photoUrl}
                    name={pet.name}
                    alt={pet.name}
                    width={52}
                    height={52}
                    loading="lazy"
                    className="h-13 w-13 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{pet.name}</p>
                    <p className="truncate text-xs text-ink-muted">{pet.publicZone}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSharePet(pet)}
                  className="devand-btn devand-btn--primary devand-btn--sm shrink-0"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span>Generar</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Historias de adopción + Cartilla Digital de Vacunas */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="devand-pane min-w-0 space-y-3.5 p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
                Historias de adopción
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                Seguimiento real al mes 1, 3 y 6 de adoptantes responsables
              </p>
            </div>
            <span className="devand-chip shrink-0 text-[11px]">
              <span className="devand-dot devand-dot--success" aria-hidden="true" />
              <span>Adoptados</span>
            </span>
          </div>
          <div className="space-y-2.5">
            {adoptedStories.map((st) => (
              <article key={st.id} className="devand-card flex items-start gap-3 p-3.5">
                <PetPhoto
                  src={st.photoUrl}
                  name={st.petName}
                  alt={st.petName}
                  width={60}
                  height={60}
                  loading="lazy"
                  className="h-15 w-15 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-sm font-semibold text-ink">{st.petName}</strong>
                    <span className="devand-chip text-[11px]">
                      <span className="devand-dot devand-dot--success" aria-hidden="true" />
                      <span>{st.milestoneLabel}</span>
                    </span>
                  </div>
                  <p className="leading-relaxed text-ink-secondary">“{st.quote}”</p>
                  <p className="text-ink-muted">
                    <span translate="no">{st.adopterTag}</span> · {st.zone}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="devand-pane min-w-0 space-y-4 p-4 sm:p-5">
          <div>
            <h2 className="flex items-center gap-1.5 text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
              <Syringe className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
              <span>Mi cartilla de vacunas</span>
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Guarda fechas de refuerzo en este dispositivo y agéndalas en tu calendario.
            </p>
          </div>

          <form
            aria-label="Agregar recordatorio de vacuna"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
            onSubmit={(e) => {
              e.preventDefault();
              const cleanPet = sanitizeText(newPetName, INPUT_LIMITS.name);
              const cleanVac = sanitizeText(newVacName, INPUT_LIMITS.vaccineName);
              if (!cleanPet || !cleanVac) return;
              onAddVaccineEntry({
                petName: cleanPet,
                vaccineName: cleanVac,
                dueDate: newDueDate,
                locality: 'Tehuacán',
              });
              setNewPetName('');
            }}
          >
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="vac-pet-name">
                Mascota
              </label>
              <input
                id="vac-pet-name"
                name="vaccine_pet_name"
                type="text"
                maxLength={INPUT_LIMITS.name}
                enterKeyHint="next"
                required
                value={newPetName}
                onChange={(e) => setNewPetName(e.target.value)}
                placeholder="Ej. Canela…"
                className="devand-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="vac-name">
                Vacuna o cuidado
              </label>
              <input
                id="vac-name"
                name="vaccine_name"
                type="text"
                maxLength={INPUT_LIMITS.vaccineName}
                enterKeyHint="next"
                required
                value={newVacName}
                onChange={(e) => setNewVacName(e.target.value)}
                placeholder="Ej. Antirrábica…"
                className="devand-input"
              />
            </div>
            <div className="space-y-1.5">
              <label className="sb-field-label" htmlFor="vac-date">
                Fecha objetivo
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="vac-date"
                  name="vaccine_due_date"
                  type="date"
                  required
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="devand-input font-mono tabular-nums min-w-0 flex-1"
                />
                <button
                  type="submit"
                  aria-label="Agregar recordatorio de vacuna"
                  className="devand-btn devand-btn--primary devand-btn--icon shrink-0"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                </button>
              </div>
            </div>
          </form>

          {vaccineCard.length === 0 ? (
            <p className="devand-subcard border-dashed p-5 text-center text-xs text-ink-muted">
              Aún no tienes recordatorios en tu cartilla local. Agrega la próxima vacuna o desparasitación arriba.
            </p>
          ) : (
            <div className="space-y-2">
              {vaccineCard.map((entry) => {
                const iso = `${entry.dueDate}T16:00:00Z`;
                return (
                  <div
                    key={entry.id}
                    className="devand-subcard flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-medium text-ink">
                        {entry.petName} — {entry.vaccineName}
                      </p>
                      <p className="font-mono tabular-nums text-[11.5px] text-ink-muted">
                        Fecha objetivo: {formatLocalDate(entry.dueDate, 'short')}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <a
                        href={buildGoogleCalendarUrl({
                          title: `${entry.vaccineName} — ${entry.petName}`,
                          description: 'Recordatorio creado en Adopta una Mascotita · Tehuacán.',
                          location: `${entry.locality}, Puebla`,
                          startsAtIso: iso,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="devand-btn devand-btn--primary devand-btn--sm"
                      >
                        <Calendar className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                        <span>Google</span>
                      </a>
                      <button
                        type="button"
                        onClick={() =>
                          downloadIcsFile(
                            {
                              title: `${entry.vaccineName} — ${entry.petName}`,
                              description: 'Recordatorio creado en Adopta una Mascotita · Tehuacán.',
                              location: `${entry.locality}, Puebla`,
                              startsAtIso: iso,
                            },
                            `vacuna-${entry.petName}`,
                          )
                        }
                        aria-label={`Descargar archivo .ics para ${entry.petName}`}
                        className="devand-btn devand-btn--secondary devand-btn--icon-sm"
                      >
                        <Download className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.6} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveVaccineEntry(entry)}
                        aria-label={`Eliminar recordatorio de ${entry.petName}`}
                        className="devand-btn devand-btn--secondary devand-btn--icon-sm"
                      >
                        <Trash2 className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
