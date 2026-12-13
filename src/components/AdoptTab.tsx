import { useEffect, useState, type CSSProperties } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  FileText,
  Heart,
  MapPin,
  MessageCircle,
  Moon,
  Share2,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import { isResponsibleHolidaySeason, VIBE_LABELS } from '../config/features';
import { buildAdoptionHandoffMessage } from '../data/localDemoRepository';
import { OFFICIAL_HIGHLIGHTS } from '../data/seedTehuacan';
import { openAdoptionContractPrintView } from '../lib/calendarAndPdf';
import { getDaysWaiting, matchPetToLifestyle, sortPetsForFairDiscovery } from '../lib/matching';
import { selectAvailablePets, selectPriorityWaitingPets } from '../state/demoStore';
import type {
  AdoptionInquiryDraft,
  MatchQuizAnswers,
  MatchResult,
  Pet,
  PetSpecies,
  VibeTag,
} from '../types/domain';
import { ModalDialog } from './ModalDialog';
import { Disclosure } from './ui/Disclosure';
import { SegmentedTabs } from './ui/SegmentedTabs';
import { useToast } from './ui/ToastProvider';

interface AdoptTabProps {
  pets: Pet[];
  activeRefHandle?: string;
  onSharePet: (pet: Pet) => void;
  onGoToSleepover: () => void;
}

const DRAFT_STORAGE_KEY = 'adopta_th_inquiry_draft_v1';

const VIBE_OPTIONS: ReadonlyArray<VibeTag> = [
  'tranquilo',
  'esterilizado',
  'apto_depa',
  'pareja_junta',
  'apto_ninos',
  'apto_mascotas',
  'paseador',
];

const SPECIES_OPTIONS = [
  { value: 'all', label: 'Todos' },
  { value: 'dog', label: 'Perros' },
  { value: 'cat', label: 'Gatos' },
] as const;

// Shrinking non-uniform stagger delays for first-load priority cards (choreograph skill)
const HERO_CARD_DELAYS_MS = [0, 45, 80, 105] as const;

type AdoptModalState =
  | { kind: 'closed' }
  | { kind: 'quiz'; results: MatchResult[] | null }
  | { kind: 'pet'; petId: number; step: 1 | 2 | 3 };

function loadInitialDraft(refHandle?: string): Omit<AdoptionInquiryDraft, 'petId'> {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as Omit<AdoptionInquiryDraft, 'petId'>;
    } catch {
      // Ignore malformed draft
    }
  }
  return {
    applicantName: '',
    contactChannel: 'whatsapp',
    contactValue: '',
    housingType: 'house_fenced',
    hoursAway: 6,
    householdAgreed: false,
    acceptedFiveRules: false,
    acceptedPrivacyNotice: false,
    refHandle,
  };
}

export function AdoptTab({ pets, activeRefHandle, onSharePet, onGoToSleepover }: AdoptTabProps) {
  const { showToast } = useToast();

  const [speciesFilter, setSpeciesFilter] = useState<'all' | PetSpecies>('all');
  const [selectedVibes, setSelectedVibes] = useState<VibeTag[]>([]);
  const [modal, setModal] = useState<AdoptModalState>({ kind: 'closed' });
  const [quizAnswers, setQuizAnswers] = useState<MatchQuizAnswers>({
    housing: 'apartment',
    hoursAway: 'high_8_plus',
    energyDesired: 'calm',
    hasKidsOrPets: 'none',
    experience: 'first_time',
  });
  const [draft, setDraft] = useState<Omit<AdoptionInquiryDraft, 'petId'>>(() =>
    loadInitialDraft(activeRefHandle),
  );
  const [copiedDm, setCopiedDm] = useState(false);

  // Persistencia silenciosa del borrador para sobrevivir recargas en WebView IG/FB (FR-05)
  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft]);

  // Estado derivado puro durante el render (filosofía Lauren Tan)
  const holidaySeason = isResponsibleHolidaySeason();
  const availablePets = selectAvailablePets(pets);
  const priorityWaiting = selectPriorityWaitingPets(pets);

  const filteredPets = sortPetsForFairDiscovery(availablePets).filter((pet) => {
    if (speciesFilter !== 'all' && pet.species !== speciesFilter) return false;
    if (selectedVibes.length > 0 && !selectedVibes.every((v) => pet.vibeTags.includes(v))) {
      return false;
    }
    return true;
  });

  const selectedPet =
    modal.kind === 'pet' ? (pets.find((p) => p.id === modal.petId) ?? null) : null;

  const toggleVibe = (tag: VibeTag) => {
    setSelectedVibes((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const openPetModal = (pet: Pet) => {
    setCopiedDm(false);
    setModal({ kind: 'pet', petId: pet.id, step: 1 });
  };

  const handleRunQuiz = () => {
    const results = matchPetToLifestyle(quizAnswers, availablePets).slice(0, 3);
    setModal({ kind: 'quiz', results });
  };

  const handoffMessage = selectedPet
    ? buildAdoptionHandoffMessage(selectedPet, {
        ...draft,
        petId: selectedPet.id,
        refHandle: activeRefHandle || draft.refHandle,
      })
    : '';

  const canAdvanceStep1 =
    draft.applicantName.trim().length >= 2 &&
    draft.contactValue.trim().length >= 4 &&
    draft.householdAgreed;
  const canAdvanceStep2 = draft.acceptedFiveRules && draft.acceptedPrivacyNotice;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Cabecera editorial compacta mobile-first: las mascotas aparecen visibles en la primera pantalla */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-xl space-y-1">
          <p className="text-xs font-medium text-brand-ink">
            Tehuacán, Puebla · Adopción por rutina, sin filtros por edad
          </p>
          <h1 className="text-[22px] font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-[28px]">
            Compañeros que encajan con tu vida real
          </h1>
          <p className="hidden text-sm leading-relaxed text-ink-secondary sm:block">
            Priorizamos adultos y parejas inseparables según tu espacio, horarios y ritmo de casa.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
          <button
            type="button"
            onClick={() => setModal({ kind: 'quiz', results: null })}
            className="style-7 primary-container on-primary-container-text rounded-xl slim justify-center"
          >
            <Compass className="h-4 w-4 shrink-0" strokeWidth={1.5} />
            <span>Test de afinidad</span>
          </button>
          <button
            type="button"
            onClick={onGoToSleepover}
            className="style-7 surface-container rounded-xl slim justify-center text-ink"
          >
            <Moon className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} />
            <span>Pijamada adulta</span>
          </button>
        </div>
      </section>

      {/* Bloque prioritario visible arriba del pliegue en móvil: Llevan más tiempo esperando */}
      <section aria-labelledby="waiting-title" className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <h2 id="waiting-title" className="text-base font-medium text-ink sm:text-lg">
              Llevan más tiempo esperando
            </h2>
            <p className="text-xs text-ink-muted sm:text-sm">
              Adultos esterilizados y parejas con carácter definido
            </p>
          </div>
          <span className="tabular-nums shrink-0 whitespace-nowrap text-xs font-medium text-brand-ink">
            {priorityWaiting.length} en espera
          </span>
        </div>

        <div className="snap-track -mx-3.5 flex gap-3 overflow-x-auto px-3.5 pb-1.5 sm:mx-0 sm:gap-4 sm:px-0">
          {priorityWaiting.slice(0, 4).map((pet, idx) => {
            const days = getDaysWaiting(pet.listedAt);
            const delayMs = HERO_CARD_DELAYS_MS[idx] ?? 105;
            return (
              <article
                key={pet.id}
                style={{ '--enter-delay': `${delayMs}ms` } as CSSProperties}
                className="choreo-enter snap-item adopta-card flex w-[76vw] max-w-[272px] shrink-0 flex-col p-2.5 sm:w-[292px] sm:max-w-none sm:p-3"
              >
                <div className="relative overflow-hidden rounded-xl bg-peach-50">
                  <img
                    src={pet.photoUrl}
                    alt={`${pet.name}, ${pet.species === 'dog' ? 'perro' : 'gato'} en adopción en ${pet.publicZone}`}
                    width={400}
                    height={400}
                    fetchPriority={idx < 2 ? 'high' : undefined}
                    className="aspect-square w-full object-cover"
                  />
                  <span className="tabular-nums absolute left-2 top-2 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-medium text-ink shadow-xs">
                    {days} días esperando
                  </span>
                  {pet.isBondedPair && (
                    <span className="absolute bottom-2 left-2 rounded-md bg-ink/90 px-2 py-0.5 text-[11px] font-medium text-white">
                      Se van juntos
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex flex-1 flex-col">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[15px] font-medium text-ink">{pet.name}</h3>
                    <span className="text-xs text-ink-muted">{pet.ageDisplay}</span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                    <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
                    <span className="truncate">{pet.publicZone}</span>
                  </p>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                    {pet.adultSuperpowers[0]} · {pet.adultSuperpowers[1] ?? 'Listo para hogar'}
                  </p>
                  <div className="mt-3 flex gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => openPetModal(pet)}
                      className="style-7 primary-container on-primary-container-text slim flex-1 rounded-xl"
                    >
                      Conocer a {pet.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSharePet(pet)}
                      aria-label={`Crear tarjeta para compartir a ${pet.name}`}
                      className="style-7 for-icon surface-container-low shrink-0 rounded-xl"
                    >
                      <Share2 className="h-4 w-4 text-ink" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Aviso Temporada Responsable discreto y desplegable (sin empujar mascotas fuera de pantalla) */}
        {holidaySeason.active && (
          <Disclosure
            className="bg-peach-50/90"
            summary={
              <span className="flex items-center gap-2 text-xs font-medium text-ink">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} />
                <span>
                  Temporada de {holidaySeason.seasonName}: adopción responsable, no regalo sorpresa
                </span>
              </span>
            }
          >
            <p className="text-xs leading-relaxed text-ink-secondary">
              Una mascota es un compromiso de 12 a 15 años. Todas las solicitudes contemplan 24 a 48 h de reflexión y acuerdo previo de todas las personas que viven en casa.
            </p>
          </Disclosure>
        )}
      </section>

      {/* Catálogo con filtros por especie y estilo de vida (CERO filtro por edad - ADR-005) */}
      <section aria-labelledby="catalog-title" className="space-y-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="catalog-title" className="text-base font-medium text-ink sm:text-lg">
              Catálogo en Tehuacán
            </h2>
            <p className="text-xs text-ink-muted sm:text-sm">
              Filtra por especie y estilo de vida, con estatus al día
            </p>
          </div>
          <SegmentedTabs
            ariaLabel="Filtrar por especie"
            options={SPECIES_OPTIONS}
            value={speciesFilter}
            onChange={setSpeciesFilter}
            className="self-start sm:self-auto"
          />
        </div>

        {/* Chips de rutina en una sola fila desplazable en móvil (sin amontonar 4 filas) */}
        <div
          className="snap-track -mx-3.5 flex items-center gap-1.5 overflow-x-auto px-3.5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
          role="group"
          aria-label="Filtrar por estilo de vida"
        >
          {VIBE_OPTIONS.map((tag) => {
            const active = selectedVibes.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                {...(active ? { active: '' } : {})}
                onClick={() => toggleVibe(tag)}
                className="style-2 rounded-full shrink-0 whitespace-nowrap text-xs"
              >
                {VIBE_LABELS[tag]}
              </button>
            );
          })}
          {selectedVibes.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedVibes([])}
              className="shrink-0 whitespace-nowrap px-2.5 py-2 text-xs font-medium text-brand-ink underline underline-offset-4"
            >
              Limpiar
            </button>
          )}
        </div>

        {filteredPets.length === 0 ? (
          <div className="adopta-card p-6 text-center">
            <p className="text-sm font-medium text-ink">
              No hay una mascota que combine todos esos filtros a la vez
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Quita algún filtro o responde el test de afinidad para ver las opciones más cercanas a tu rutina.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSpeciesFilter('all');
                  setSelectedVibes([]);
                }}
                className="style-6"
              >
                Ver todas
              </button>
              <button
                type="button"
                onClick={() => setModal({ kind: 'quiz', results: null })}
                className="style-7 primary-container on-primary-container-text slim rounded-xl"
              >
                Hacer test de afinidad
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPets.map((pet) => {
              const days = getDaysWaiting(pet.listedAt);
              return (
                <article key={pet.id} className="adopta-card flex flex-col p-3.5 sm:p-4">
                  <div className="relative overflow-hidden rounded-xl bg-peach-50">
                    <img
                      src={pet.photoUrl}
                      alt={`${pet.name} en adopción en ${pet.publicZone}`}
                      width={480}
                      height={480}
                      loading="lazy"
                      className="aspect-square w-full object-cover"
                    />
                    <span
                      className={`absolute right-2.5 top-2.5 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        pet.status === 'available'
                          ? 'bg-emerald-50/95 text-emerald-900 ring-1 ring-emerald-200'
                          : 'bg-amber-50/95 text-amber-950 ring-1 ring-amber-200'
                      }`}
                    >
                      {pet.status === 'available' ? 'Disponible' : 'En proceso'}
                    </span>
                  </div>

                  <div className="mt-3.5 flex flex-1 flex-col">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-medium text-ink">{pet.name}</h3>
                      <span className="tabular-nums shrink-0 whitespace-nowrap text-xs text-ink-muted">
                        {days} d en espera
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">{pet.sourceLabel}</p>

                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-secondary">
                      {pet.story}
                    </p>

                    <ul className="mt-3 space-y-1">
                      {pet.adultSuperpowers.slice(0, 3).map((power) => (
                        <li key={power} className="flex items-center gap-2 text-xs text-ink-secondary">
                          <Check className="h-3.5 w-3.5 shrink-0 text-brand-ink" strokeWidth={1.75} />
                          <span>{power}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pet.hasAdultVetBonus && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-peach-100 px-2 py-1 text-[11px] font-medium text-ink">
                          <Stethoscope className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.5} />
                          <span>Bono 1ª revisión</span>
                        </span>
                      )}
                      {pet.isSpecialNeeds && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-peach-200 bg-paper px-2 py-1 text-[11px] font-medium text-ink">
                          <Heart className="h-3.5 w-3.5 text-brand-ink" strokeWidth={1.5} />
                          <span>Cuidado especial</span>
                        </span>
                      )}
                      {pet.eligibleForSleepover && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-black/8 bg-paper px-2 py-1 text-[11px] font-medium text-ink-secondary">
                          <Moon className="h-3.5 w-3.5" strokeWidth={1.5} />
                          <span>Pijamada</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex gap-2 border-t border-black/6 pt-3">
                      <button
                        type="button"
                        onClick={() => openPetModal(pet)}
                        className="style-7 primary-container on-primary-container-text slim flex-1 rounded-xl"
                      >
                        Ver ficha y postularme
                      </button>
                      <button
                        type="button"
                        onClick={() => onSharePet(pet)}
                        className="style-7 surface-container-low slim rounded-xl text-ink"
                      >
                        <Share2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        <span>Difundir</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Sello anti-estafas fijo */}
        <div className="flex items-start gap-2.5 rounded-xl border border-black/8 bg-white px-4 py-3 text-xs text-ink-secondary">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} />
          <p>
            <strong className="font-medium text-ink">Sello Anti-Estafas:</strong> Adopta una Mascotita nunca cobra por adoptar, no pide anticipos para “envíos” ni depósitos a cuentas personales. Cada adopción se coordina directo con el responsable en Tehuacán.
          </p>
        </div>
      </section>

      {/* Modal 1: Quiz de Afinidad por Rutina */}
      <ModalDialog
        open={modal.kind === 'quiz'}
        onClose={() => setModal({ kind: 'closed' })}
        title="Test de afinidad por rutina"
        subtitle="5 preguntas sobre tu día a día en Tehuacán, sin filtros por edad"
      >
        <div className="space-y-4">
          {modal.kind === 'quiz' && !modal.results ? (
            <>
              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="q-housing">
                  1. ¿Cómo es el lugar donde vives?
                </label>
                <select
                  id="q-housing"
                  value={quizAnswers.housing}
                  onChange={(e) =>
                    setQuizAnswers({
                      ...quizAnswers,
                      housing: e.target.value as MatchQuizAnswers['housing'],
                    })
                  }
                  className="style-2"
                >
                  <option value="apartment">Departamento o espacio interior sin patio</option>
                  <option value="house_fenced">Casa con patio completamente bardeado</option>
                  <option value="house_open">Casa con patio abierto o compartido</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="q-hours">
                  2. ¿Cuántas horas pasa sola la casa entre semana?
                </label>
                <select
                  id="q-hours"
                  value={quizAnswers.hoursAway}
                  onChange={(e) =>
                    setQuizAnswers({
                      ...quizAnswers,
                      hoursAway: e.target.value as MatchQuizAnswers['hoursAway'],
                    })
                  }
                  className="style-2"
                >
                  <option value="high_8_plus">Más de 8 horas (trabajo o escuela todo el día)</option>
                  <option value="medium_4_7">Entre 4 y 7 horas</option>
                  <option value="low_0_4">Menos de 4 horas (trabajo en casa o siempre hay alguien)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="q-energy">
                  3. ¿Qué ritmo de compañía prefieres?
                </label>
                <select
                  id="q-energy"
                  value={quizAnswers.energyDesired}
                  onChange={(e) =>
                    setQuizAnswers({
                      ...quizAnswers,
                      energyDesired: e.target.value as MatchQuizAnswers['energyDesired'],
                    })
                  }
                  className="style-2"
                >
                  <option value="calm">Compañero tranquilo, de sillón y paseos cortos</option>
                  <option value="balanced">Equilibrado: juego moderado y descanso en casa</option>
                  <option value="active">Activo para caminatas largas o salir a correr</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="q-kids">
                  4. ¿Hay niños pequeños u otras mascotas en casa?
                </label>
                <select
                  id="q-kids"
                  value={quizAnswers.hasKidsOrPets}
                  onChange={(e) =>
                    setQuizAnswers({
                      ...quizAnswers,
                      hasKidsOrPets: e.target.value as MatchQuizAnswers['hasKidsOrPets'],
                    })
                  }
                  className="style-2"
                >
                  <option value="none">No, solo adultos</option>
                  <option value="kids">Sí, niños en casa</option>
                  <option value="pets">Sí, ya convivimos con otra mascota</option>
                  <option value="both">Sí, niños y otras mascotas</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="sb-field-label" htmlFor="q-exp">
                  5. ¿Es tu primera vez adoptando?
                </label>
                <select
                  id="q-exp"
                  value={quizAnswers.experience}
                  onChange={(e) =>
                    setQuizAnswers({
                      ...quizAnswers,
                      experience: e.target.value as MatchQuizAnswers['experience'],
                    })
                  }
                  className="style-2"
                >
                  <option value="first_time">Sí, quiero un compañero noble y fácil de adaptar</option>
                  <option value="experienced">Ya he cuidado perros o gatos antes</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleRunQuiz}
                className="style-7 primary-container on-primary-container-text w-full rounded-xl"
              >
                Ver mis mejores opciones
              </button>
            </>
          ) : modal.kind === 'quiz' && modal.results ? (
            <div className="space-y-3.5">
              {modal.results[0]?.adultRecommendationNote && (
                <div className="flex items-start gap-2.5 rounded-xl border border-peach-200 bg-peach-50 p-3 text-xs leading-relaxed text-ink-secondary">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} />
                  <p>{modal.results[0].adultRecommendationNote}</p>
                </div>
              )}

              <div className="space-y-2.5">
                {modal.results.map(({ pet, score, reasons }) => (
                  <div
                    key={pet.id}
                    className="flex flex-col gap-3 rounded-xl border border-black/8 bg-paper p-3 sm:flex-row sm:items-center"
                  >
                    <img
                      src={pet.photoUrl}
                      alt={pet.name}
                      width={80}
                      height={80}
                      className="h-18 w-18 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-ink">{pet.name}</h3>
                        <span className="tabular-nums rounded-md bg-peach-100 px-2 py-0.5 text-xs font-medium text-brand-ink">
                          {score}% afinidad
                        </span>
                      </div>
                      <ul className="mt-1 space-y-0.5 text-xs text-ink-secondary">
                        {reasons.map((r) => (
                          <li key={r}>· {r}</li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPetModal(pet)}
                      className="style-7 primary-container on-primary-container-text slim shrink-0 rounded-xl"
                    >
                      Ver ficha
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setModal({ kind: 'quiz', results: null })}
                className="style-6 w-full justify-center"
              >
                Cambiar mis respuestas
              </button>
            </div>
          ) : null}
        </div>
      </ModalDialog>

      {/* Modal 2: Ficha de Mascota + Pre-Solicitud (3 pasos con autosave y sin subir INE) */}
      <ModalDialog
        open={Boolean(selectedPet)}
        onClose={() => setModal({ kind: 'closed' })}
        title={selectedPet ? `Adoptar a ${selectedPet.name}` : 'Ficha de adopción'}
        subtitle={selectedPet ? `${selectedPet.sourceLabel} · ${selectedPet.ageDisplay}` : undefined}
        size="wide"
      >
        {selectedPet && modal.kind === 'pet' && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3.5 rounded-xl border border-black/8 bg-paper p-3 sm:flex-row">
              <img
                src={selectedPet.photoUrl}
                alt={selectedPet.name}
                width={112}
                height={112}
                className="h-24 w-24 shrink-0 rounded-xl object-cover"
              />
              <div className="space-y-1.5 text-sm">
                <p className="text-ink-secondary">{selectedPet.story}</p>
                {selectedPet.specialNeedsRoutine && (
                  <p className="rounded-lg bg-peach-50 px-2.5 py-1.5 text-xs text-ink">
                    <strong className="font-medium">Rutina de cuidado:</strong>{' '}
                    {selectedPet.specialNeedsRoutine}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-0.5 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />{' '}
                    {getDaysWaiting(selectedPet.listedAt)} días esperando
                  </span>
                  <span>·</span>
                  <span>{selectedPet.isSterilized ? 'Ya esterilizado' : 'Compromiso de esterilización'}</span>
                </div>
              </div>
            </div>

            {/* devand-ui Stepper */}
            <div className="sb-stepper grid grid-cols-3 gap-1.5" role="list" aria-label="Pasos de solicitud">
              {(
                [
                  [1, '1. Rutina'],
                  [2, '2. Requisitos'],
                  [3, '3. Mensaje'],
                ] as const
              ).map(([stepNum, label]) => (
                <div
                  key={stepNum}
                  role="listitem"
                  className={`sb-step justify-center text-xs ${
                    modal.step === stepNum
                      ? 'is-current'
                      : modal.step > stepNum
                        ? 'is-done'
                        : ''
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>

            {modal.step === 1 && (
              <div className="space-y-3.5">
                <p className="text-xs text-ink-muted">
                  Tu avance se guarda en este dispositivo por si cambias de aplicación.
                </p>
                <div className="space-y-1">
                  <label className="sb-field-label" htmlFor="app-name">
                    Tu nombre completo
                  </label>
                  <input
                    id="app-name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={draft.applicantName}
                    onChange={(e) => setDraft({ ...draft, applicantName: e.target.value })}
                    placeholder="Ej. María López"
                    className="style-2"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="sb-field-label" htmlFor="app-channel">
                      Canal de contacto
                    </label>
                    <select
                      id="app-channel"
                      value={draft.contactChannel}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactChannel: e.target.value as 'whatsapp' | 'instagram_dm',
                        })
                      }
                      className="style-2"
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="instagram_dm">Instagram DM</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="sb-field-label" htmlFor="app-contact">
                      {draft.contactChannel === 'whatsapp' ? 'Tu WhatsApp (10 dígitos)' : 'Tu @usuario de Instagram'}
                    </label>
                    <input
                      id="app-contact"
                      type={draft.contactChannel === 'whatsapp' ? 'tel' : 'text'}
                      inputMode={draft.contactChannel === 'whatsapp' ? 'tel' : 'text'}
                      autoCapitalize="none"
                      autoCorrect="off"
                      required
                      value={draft.contactValue}
                      onChange={(e) => setDraft({ ...draft, contactValue: e.target.value })}
                      placeholder={draft.contactChannel === 'whatsapp' ? '238 123 4567' : '@tu_usuario'}
                      className="style-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="sb-field-label" htmlFor="app-housing">
                      Tipo de vivienda
                    </label>
                    <select
                      id="app-housing"
                      value={draft.housingType}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          housingType: e.target.value as AdoptionInquiryDraft['housingType'],
                        })
                      }
                      className="style-2"
                    >
                      <option value="house_fenced">Casa con patio bardeado</option>
                      <option value="apartment">Departamento</option>
                      <option value="house_open">Casa con patio sin barda</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="sb-field-label" htmlFor="app-hours">
                      Horas fuera de casa al día
                    </label>
                    <input
                      id="app-hours"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={18}
                      value={draft.hoursAway}
                      onChange={(e) => setDraft({ ...draft, hoursAway: Number(e.target.value) || 0 })}
                      className="style-2 tabular-nums"
                    />
                  </div>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-black/8 bg-paper p-3 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={draft.householdAgreed}
                    onChange={(e) => setDraft({ ...draft, householdAgreed: e.target.checked })}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                  />
                  <span>
                    Confirmo que todas las personas que viven en mi casa están de acuerdo con la adopción (no es un regalo sorpresa).
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!canAdvanceStep1}
                  onClick={() => setModal({ kind: 'pet', petId: selectedPet.id, step: 2 })}
                  className="style-7 primary-container on-primary-container-text w-full rounded-xl"
                >
                  Continuar a requisitos
                </button>
              </div>
            )}

            {modal.step === 2 && (
              <div className="space-y-3.5">
                <div className="rounded-xl border border-black/8 bg-paper p-3.5">
                  <p className="text-xs font-medium text-ink">
                    Los 5 requisitos de @adoptaunamascotita_th
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-ink-secondary">
                    {OFFICIAL_HIGHLIGHTS.requisitos.map((req) => (
                      <li key={req} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" strokeWidth={1.5} />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-emerald-950">
                  <strong className="font-medium">Tu privacidad protegida (LFPDPPP 2025 — SABG):</strong> aquí jamás te pedimos subir foto de tu INE ni comprobante. Solo los muestras directo a la persona responsable en la entrega (te sugerimos añadir marca de agua: “Solo para adopción responsable”).
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={draft.acceptedFiveRules}
                    onChange={(e) => setDraft({ ...draft, acceptedFiveRules: e.target.checked })}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                  />
                  <span>Acepto cumplir los 5 requisitos de adopción responsable y el seguimiento fotográfico.</span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    checked={draft.acceptedPrivacyNotice}
                    onChange={(e) => setDraft({ ...draft, acceptedPrivacyNotice: e.target.checked })}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-brand"
                  />
                  <span>
                    Acepto el Aviso de Privacidad simplificado (Derechos ARCO bajo la LFPDPPP 2025 ante la Secretaría Anticorrupción y Buen Gobierno).
                  </span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModal({ kind: 'pet', petId: selectedPet.id, step: 1 })}
                    className="style-7 surface-container-low rounded-xl text-ink"
                  >
                    Atrás
                  </button>
                  <button
                    type="button"
                    disabled={!canAdvanceStep2}
                    onClick={() => setModal({ kind: 'pet', petId: selectedPet.id, step: 3 })}
                    className="style-7 primary-container on-primary-container-text flex-1 rounded-xl"
                  >
                    Generar pre-solicitud lista
                  </button>
                </div>
              </div>
            )}

            {modal.step === 3 && (
              <div className="space-y-3.5">
                <p className="text-xs text-ink-secondary">
                  Tu mensaje ya va completo para ahorrar tiempo al rescatista. Cópialo para Instagram DM o ábrelo en WhatsApp:
                </p>
                <pre className="whitespace-pre-wrap rounded-xl border border-black/8 bg-paper p-3 font-sans text-xs leading-relaxed text-ink">
                  {handoffMessage}
                </pre>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(handoffMessage);
                      setCopiedDm(true);
                      showToast('Mensaje copiado para Instagram DM', 'success');
                      setTimeout(() => setCopiedDm(false), 2000);
                    }}
                    className="style-7 primary-container on-primary-container-text slim rounded-xl"
                  >
                    {copiedDm ? <Check className="h-4 w-4" strokeWidth={1.75} /> : <Copy className="h-4 w-4" strokeWidth={1.5} />}
                    <span>{copiedDm ? 'Copiado' : 'Copiar para IG DM'}</span>
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(handoffMessage)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="style-7 surface-container-low slim rounded-xl text-ink"
                  >
                    <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                    <span>Abrir WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openAdoptionContractPrintView(selectedPet, draft.applicantName)}
                    className="style-7 surface-container slim rounded-xl text-ink"
                  >
                    <FileText className="h-4 w-4" strokeWidth={1.5} />
                    <span>Carta PDF</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
