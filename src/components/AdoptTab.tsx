import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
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
  Search,
  Share2,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react';
import { isResponsibleHolidaySeason, VIBE_LABELS } from '../config/features';
import { buildAdoptionHandoffMessage } from '../data/localDemoRepository';
import { OFFICIAL_HIGHLIGHTS } from '../data/seedTehuacan';
import { openAdoptionContractPrintView } from '../lib/calendarAndPdf';
import { copyTextSafely } from '../lib/clipboard';
import { getDaysWaiting, matchPetToLifestyle, sortPetsForFairDiscovery } from '../lib/matching';
import {
  formatCountLabel,
  formatDaysWaiting,
  INPUT_LIMITS,
  sanitizeAdoptionDraft,
  sanitizeText,
} from '../lib/sanitize';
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
import { PetPhoto } from './ui/PetPhoto';
import { SegmentedTabs } from './ui/SegmentedTabs';
import { useToast } from './ui/ToastProvider';

interface AdoptTabProps {
  pets: Pet[];
  activeRefHandle?: string;
  initialPetSlug?: string;
  onInitialPetHandled?: () => void;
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

const QUIZ_QUESTIONS: ReadonlyArray<{
  key: keyof MatchQuizAnswers;
  legend: string;
  options: ReadonlyArray<{ value: string; label: string; hint?: string }>;
}> = [
  {
    key: 'housing',
    legend: '1. ¿Cómo es el lugar donde vives?',
    options: [
      { value: 'apartment', label: 'Departamento o interior', hint: 'Sin patio exterior' },
      { value: 'house_fenced', label: 'Casa con patio bardeado', hint: 'Acceso exterior seguro' },
      { value: 'house_open', label: 'Patio abierto o compartido', hint: 'Supervisión o interior' },
    ],
  },
  {
    key: 'hoursAway',
    legend: '2. ¿Cuántas horas pasa sola la casa entre semana?',
    options: [
      { value: 'high_8_plus', label: 'Más de 8 h', hint: 'Jornada completa fuera' },
      { value: 'medium_4_7', label: '4 a 7 h', hint: 'Medio tiempo' },
      { value: 'low_0_4', label: 'Menos de 4 h', hint: 'Home office o familia en casa' },
    ],
  },
  {
    key: 'energyDesired',
    legend: '3. ¿Qué ritmo de compañía prefieres?',
    options: [
      { value: 'calm', label: 'Tranquilo', hint: 'Sillón y paseos cortos' },
      { value: 'balanced', label: 'Equilibrado', hint: 'Juego moderado y descanso' },
      { value: 'active', label: 'Activo', hint: 'Caminatas largas o correr' },
    ],
  },
  {
    key: 'hasKidsOrPets',
    legend: '4. ¿Hay niños pequeños u otras mascotas en casa?',
    options: [
      { value: 'none', label: 'Solo adultos' },
      { value: 'kids', label: 'Hay niños' },
      { value: 'pets', label: 'Hay mascotas' },
      { value: 'both', label: 'Niños y mascotas' },
    ],
  },
  {
    key: 'experience',
    legend: '5. ¿Es tu primera vez adoptando?',
    options: [
      { value: 'first_time', label: 'Sí, primera vez', hint: 'Primera adopción en casa' },
      { value: 'experienced', label: 'Ya tengo experiencia', hint: 'He cuidado antes' },
    ],
  },
];

const HERO_CARD_DELAYS_MS = [0, 45, 80, 105] as const;

type AdoptModalState =
  | { kind: 'closed' }
  | { kind: 'quiz'; results: MatchResult[] | null }
  | { kind: 'pet'; petId: number; step: 1 | 2 | 3 };

function defaultDraft(refHandle?: string): Omit<AdoptionInquiryDraft, 'petId'> {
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

function loadInitialDraft(refHandle?: string): Omit<AdoptionInquiryDraft, 'petId'> {
  const base = defaultDraft(refHandle);
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(DRAFT_STORAGE_KEY);
      if (saved) return sanitizeAdoptionDraft(JSON.parse(saved), base);
    } catch {
      // Ignore malformed draft
    }
  }
  return base;
}

export function AdoptTab({
  pets,
  activeRefHandle,
  initialPetSlug,
  onInitialPetHandled,
  onSharePet,
  onGoToSleepover,
}: AdoptTabProps) {
  const { showToast } = useToast();

  const [speciesFilter, setSpeciesFilter] = useState<'all' | PetSpecies>('all');
  const [selectedVibes, setSelectedVibes] = useState<VibeTag[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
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
  const [step1Errors, setStep1Errors] = useState<{
    applicantName?: string;
    contactValue?: string;
    householdAgreed?: string;
  }>({});
  const [step2Error, setStep2Error] = useState<string | null>(null);
  const [copiedDm, setCopiedDm] = useState(false);

  const applicantNameRef = useRef<HTMLInputElement>(null);
  const contactValueRef = useRef<HTMLInputElement>(null);
  const householdAgreedRef = useRef<HTMLInputElement>(null);
  const rulesCheckboxRef = useRef<HTMLInputElement>(null);
  const quizResultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Atajo instantáneo `/` para enfocar búsqueda del catálogo (Emil Kowalski: cero animación en atajos)
  useEffect(() => {
    let slashPending = false;
    const isEditableTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      return Boolean(
        el &&
          (el.tagName === 'INPUT' ||
            el.tagName === 'TEXTAREA' ||
            el.tagName === 'SELECT' ||
            el.isContentEditable),
      );
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (modal.kind !== 'closed' || isEditableTarget(event.target)) return;
      event.preventDefault();
      slashPending = true;
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (!slashPending || event.key !== '/') return;
      slashPending = false;
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
    };
  }, [modal.kind]);

  useEffect(() => {
    if (!initialPetSlug) return;
    const match = pets.find((p) => p.slug === initialPetSlug);
    if (match) {
      setCopiedDm(false);
      setStep1Errors({});
      setStep2Error(null);
      setModal({ kind: 'pet', petId: match.id, step: 1 });
    }
    onInitialPetHandled?.();
  }, [initialPetSlug, pets, onInitialPetHandled]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft]);

  const holidaySeason = isResponsibleHolidaySeason();
  const availablePets = selectAvailablePets(pets);
  const priorityWaiting = selectPriorityWaitingPets(pets);
  const dogCount = availablePets.filter((p) => p.species === 'dog').length;
  const catCount = availablePets.filter((p) => p.species === 'cat').length;
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase('es-MX');

  const speciesOptions = [
    { value: 'all', label: 'Todos', count: availablePets.length },
    { value: 'dog', label: 'Perros', count: dogCount },
    { value: 'cat', label: 'Gatos', count: catCount },
  ] as const;

  const filteredPets = sortPetsForFairDiscovery(availablePets).filter((pet) => {
    if (speciesFilter !== 'all' && pet.species !== speciesFilter) return false;
    if (selectedVibes.length > 0 && !selectedVibes.every((v) => pet.vibeTags.includes(v))) {
      return false;
    }
    if (normalizedQuery) {
      const haystack = `${pet.name} ${pet.publicZone} ${pet.sourceLabel} ${pet.story} ${pet.adultSuperpowers.join(' ')}`.toLocaleLowerCase(
        'es-MX',
      );
      if (!haystack.includes(normalizedQuery)) return false;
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
    setStep1Errors({});
    setStep2Error(null);
    setModal({ kind: 'pet', petId: pet.id, step: 1 });
  };

  const handleRunQuiz = (e: FormEvent) => {
    e.preventDefault();
    const results = matchPetToLifestyle(quizAnswers, availablePets).slice(0, 3);
    setModal({ kind: 'quiz', results });
    requestAnimationFrame(() => {
      quizResultsHeadingRef.current?.focus();
    });
  };

  const handleStep1Submit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPet) return;
    const errors: typeof step1Errors = {};
    if (draft.applicantName.trim().length < 2) {
      errors.applicantName = 'Escribe tu nombre completo para presentarte con el rescatista.';
    }
    if (draft.contactValue.trim().length < 4) {
      errors.contactValue =
        draft.contactChannel === 'whatsapp'
          ? 'Ingresa un número de WhatsApp válido (ej. 238 123 4567).'
          : 'Escribe tu @usuario de Instagram para poder contactarte.';
    }
    if (!draft.householdAgreed) {
      errors.householdAgreed = 'Confirma que toda tu familia está de acuerdo antes de continuar.';
    }

    if (Object.keys(errors).length > 0) {
      setStep1Errors(errors);
      if (errors.applicantName) applicantNameRef.current?.focus();
      else if (errors.contactValue) contactValueRef.current?.focus();
      else if (errors.householdAgreed) householdAgreedRef.current?.focus();
      return;
    }

    setStep1Errors({});
    setModal({ kind: 'pet', petId: selectedPet.id, step: 2 });
  };

  const handleStep2Submit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedPet) return;
    if (!draft.acceptedFiveRules || !draft.acceptedPrivacyNotice) {
      setStep2Error('Marca ambas casillas de requisitos y aviso de privacidad para generar tu pre-solicitud.');
      rulesCheckboxRef.current?.focus();
      return;
    }
    setStep2Error(null);
    setModal({ kind: 'pet', petId: selectedPet.id, step: 3 });
  };

  const handoffMessage = selectedPet
    ? buildAdoptionHandoffMessage(selectedPet, {
        ...draft,
        petId: selectedPet.id,
        refHandle: activeRefHandle || draft.refHandle,
      })
    : '';

  const hasActiveFilters = speciesFilter !== 'all' || selectedVibes.length > 0 || normalizedQuery.length > 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Cabecera de vista estilo tasks.devand.net: título directo + barra de acciones píldora */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] text-ink sm:text-[28px]">
            Adoptar en Tehuacán
          </h1>
          <p className="mt-0.5 text-[13px] text-ink-muted sm:text-sm">
            Elige por rutina y convivencia, sin filtros por edad
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          <button
            type="button"
            onClick={onGoToSleepover}
            className="devand-btn devand-btn--secondary devand-btn--sm flex-1 sm:flex-initial"
          >
            <Moon className="h-4 w-4 shrink-0 text-ink-secondary" strokeWidth={1.6} aria-hidden="true" />
            <span>Pijamada adulta</span>
          </button>
          <button
            type="button"
            onClick={() => setModal({ kind: 'quiz', results: null })}
            className="devand-btn devand-btn--primary devand-btn--sm flex-1 sm:flex-initial"
          >
            <Compass className="h-4 w-4 shrink-0" strokeWidth={1.7} aria-hidden="true" />
            <span>Test de afinidad</span>
          </button>
        </div>
      </section>

      {/* Panel 1: Prioritarios en espera — contenedor 28px devand-ui */}
      {priorityWaiting.length > 0 && (
        <section aria-labelledby="waiting-title" className="devand-pane space-y-4 p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <h2 id="waiting-title" className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
                Llevan más tiempo esperando
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted sm:text-[13px]">
                Adultos y parejas con más días en espera
              </p>
            </div>
            <span className="font-mono tabular-nums shrink-0 whitespace-nowrap text-xs text-ink-muted">
              {priorityWaiting.length} en espera
            </span>
          </div>

          <div className="snap-track -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:gap-3.5 sm:px-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:pb-0">
            {priorityWaiting.slice(0, 4).map((pet, idx) => {
              const days = getDaysWaiting(pet.listedAt);
              const delayMs = HERO_CARD_DELAYS_MS[idx] ?? 105;
              return (
                <article
                  key={pet.id}
                  style={{ '--enter-delay': `${delayMs}ms` } as CSSProperties}
                  className="choreo-enter snap-item devand-card flex w-[76vw] max-w-[272px] shrink-0 flex-col p-2.5 sm:w-[280px] sm:max-w-none lg:w-auto"
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => openPetModal(pet)}
                      aria-label={`Ver ficha y postularme para ${pet.name}`}
                      className="photo-trigger"
                    >
                      <PetPhoto
                        src={pet.photoUrl}
                        name={pet.name}
                        alt={`${pet.name}, ${pet.species === 'dog' ? 'perro' : 'gato'} en adopción en ${pet.publicZone}`}
                        width={400}
                        height={400}
                        fetchPriority={idx === 0 ? 'high' : undefined}
                        className="aspect-square w-full object-cover"
                      />
                    </button>
                    <span className="devand-chip devand-chip--overlay pointer-events-none font-mono tabular-nums absolute left-2 top-2 px-2.5 py-1 text-[11px]">
                      {formatDaysWaiting(days)} esperando
                    </span>
                    {pet.isBondedPair && (
                      <span className="devand-chip devand-chip--overlay pointer-events-none absolute bottom-2 left-2 px-2.5 py-1 text-[11px]">
                        <span className="devand-dot devand-dot--accent" aria-hidden="true" />
                        <span>Se van juntos</span>
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex min-w-0 flex-1 flex-col px-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="min-w-0 truncate text-[15px] font-semibold tracking-[-0.01em] text-ink" title={pet.name}>
                        {pet.name}
                      </h3>
                      <span className="shrink-0 whitespace-nowrap font-mono text-[11.5px] text-ink-muted">
                        {pet.ageDisplay}
                      </span>
                    </div>
                    <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-ink-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                      <span className="truncate">{pet.publicZone}</span>
                    </p>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                      {pet.adultSuperpowers[0] ?? 'Compañero listo para familia'}
                      {pet.adultSuperpowers[1] ? ` · ${pet.adultSuperpowers[1]}` : ''}
                    </p>
                    <div className="mt-auto flex items-center gap-1.5 pt-3">
                      <button
                        type="button"
                        onClick={() => openPetModal(pet)}
                        className="devand-btn devand-btn--primary devand-btn--sm min-w-0 flex-1"
                      >
                        <span className="truncate">Conocer a {pet.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSharePet(pet)}
                        aria-label={`Crear tarjeta para compartir a ${pet.name}`}
                        className="devand-btn devand-btn--secondary devand-btn--icon-sm shrink-0"
                      >
                        <Share2 className="h-4 w-4 text-ink-secondary" strokeWidth={1.6} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {holidaySeason.active && (
            <Disclosure
              summary={
                <span className="flex items-center gap-2 text-xs font-medium text-ink">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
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
      )}

      {/* Panel 2: Catálogo completo — barra segmentada + búsqueda + chips de rutina (CERO filtro de edad) */}
      <section aria-labelledby="catalog-title" className="devand-pane space-y-4 p-4 sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="catalog-title" className="text-[16px] font-semibold tracking-[-0.015em] text-ink sm:text-[18px]">
              Catálogo
            </h2>
            <SegmentedTabs
              ariaLabel="Filtrar por especie"
              options={speciesOptions}
              value={speciesFilter}
              onChange={setSpeciesFilter}
            />
          </div>

          <search className="relative w-full md:max-w-xs">
            <label htmlFor="catalog-search" className="sr-only">
              Buscar por nombre, colonia o rutina
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="catalog-search"
              name="catalog_search"
              type="text"
              role="searchbox"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              maxLength={60}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setSearchQuery('');
                  searchInputRef.current?.blur();
                }
              }}
              placeholder="Buscar por nombre o colonia"
              className="devand-input rounded-full pl-10 pr-10 text-[13.5px]"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-surface-subtle hover:text-ink"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : (
              <kbd aria-hidden="true" className="devand-kbd absolute right-3 top-1/2 hidden -translate-y-1/2 md:inline-flex">
                /
              </kbd>
            )}
          </search>
        </div>

        {/* Chips táctiles de rutina + conteo accesible */}
        <div className="space-y-2">
          <div
            className="snap-track -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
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
                  onClick={() => toggleVibe(tag)}
                  className="devand-filter-pill shrink-0"
                >
                  {VIBE_LABELS[tag]}
                </button>
              );
            })}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSpeciesFilter('all');
                  setSelectedVibes([]);
                  setSearchQuery('');
                }}
                className="shrink-0 whitespace-nowrap px-2.5 py-1.5 text-xs font-medium text-accent underline underline-offset-4"
              >
                Limpiar filtros
              </button>
            )}
          </div>
          <p className="font-mono text-[11.5px] text-ink-muted" aria-live="polite">
            {formatCountLabel(filteredPets.length, 'compañero disponible', 'compañeros disponibles')} · Orden justo por tiempo de espera
          </p>
        </div>

        {filteredPets.length === 0 ? (
          <div className="devand-card p-8 text-center">
            <p className="text-[15px] font-medium text-ink">
              {availablePets.length === 0
                ? 'Todas las mascotitas de este momento ya encontraron hogar'
                : 'No hay una mascota que combine todos esos filtros a la vez'}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {availablePets.length === 0
                ? 'Puedes apoyar en Fondos o sumarte como hogar temporal mientras llegan nuevos casos'
                : 'Quita algún filtro o responde el test de afinidad para ver las opciones más cercanas a tu rutina'}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSpeciesFilter('all');
                    setSelectedVibes([]);
                    setSearchQuery('');
                  }}
                  className="devand-btn devand-btn--secondary devand-btn--sm"
                >
                  Ver todas
                </button>
              )}
              {availablePets.length > 0 && (
                <button
                  type="button"
                  onClick={() => setModal({ kind: 'quiz', results: null })}
                  className="devand-btn devand-btn--primary devand-btn--sm"
                >
                  Hacer test de afinidad
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPets.map((pet) => {
              const days = getDaysWaiting(pet.listedAt);
              return (
                <article key={pet.id} className="devand-card flex min-w-0 flex-col p-3.5">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => openPetModal(pet)}
                      aria-label={`Ver ficha y postularme para ${pet.name}`}
                      className="photo-trigger"
                    >
                      <PetPhoto
                        src={pet.photoUrl}
                        name={pet.name}
                        alt={`${pet.name} en adopción en ${pet.publicZone}`}
                        width={480}
                        height={480}
                        loading="lazy"
                        className="aspect-square w-full object-cover"
                      />
                    </button>
                    <span className="devand-chip devand-chip--overlay pointer-events-none absolute right-2.5 top-2.5 px-2.5 py-1 text-[11px]">
                      <span
                        className={`devand-dot ${
                          pet.status === 'available' ? 'devand-dot--success' : 'devand-dot--warning'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{pet.status === 'available' ? 'Disponible' : 'En proceso'}</span>
                    </span>
                  </div>

                  <div className="mt-3.5 flex min-w-0 flex-1 flex-col px-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="min-w-0 truncate text-[16px] font-semibold tracking-[-0.015em] text-ink" title={pet.name}>
                        {pet.name}
                      </h3>
                      <span className="font-mono tabular-nums shrink-0 whitespace-nowrap text-xs text-ink-muted">
                        {formatDaysWaiting(days)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink-muted" title={pet.sourceLabel}>
                      {pet.sourceLabel}
                    </p>

                    <p className="mt-2 line-clamp-3 break-words text-[13.5px] leading-relaxed text-ink-secondary">
                      {pet.story}
                    </p>

                    {pet.adultSuperpowers.length > 0 && (
                      <ul className="mt-3 space-y-1">
                        {pet.adultSuperpowers.slice(0, 3).map((power) => (
                          <li key={power} className="flex items-start gap-2 text-xs text-ink-secondary">
                            <Check
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            <span className="min-w-0 break-words">{power}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pet.hasAdultVetBonus && (
                        <span className="devand-chip text-[11px]">
                          <Stethoscope className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} aria-hidden="true" />
                          <span>Bono 1ª revisión</span>
                        </span>
                      )}
                      {pet.isSpecialNeeds && (
                        <span className="devand-chip text-[11px]">
                          <Heart className="h-3.5 w-3.5 text-accent" strokeWidth={1.6} aria-hidden="true" />
                          <span>Cuidado especial</span>
                        </span>
                      )}
                      {pet.eligibleForSleepover && (
                        <span className="devand-chip text-[11px]">
                          <Moon className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                          <span>Pijamada</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-auto flex items-center gap-2 border-t border-line pt-3 mt-4">
                      <button
                        type="button"
                        onClick={() => openPetModal(pet)}
                        className="devand-btn devand-btn--primary devand-btn--sm min-w-0 flex-1"
                      >
                        <span className="truncate">Ver ficha</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSharePet(pet)}
                        className="devand-btn devand-btn--secondary devand-btn--sm shrink-0"
                      >
                        <Share2 className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.6} aria-hidden="true" />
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
        <div className="devand-subcard flex items-start gap-2.5 px-4 py-3 text-xs text-ink-secondary">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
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
            <form onSubmit={handleRunQuiz} className="space-y-4">
              {QUIZ_QUESTIONS.map((q) => (
                <fieldset key={q.key} className="space-y-2 border-0 p-0">
                  <legend className="text-xs font-medium text-ink sm:text-[13px]">{q.legend}</legend>
                  <div
                    className={`grid gap-2 ${
                      q.options.length === 2
                        ? 'grid-cols-2'
                        : q.options.length === 4
                          ? 'grid-cols-2'
                          : 'grid-cols-1 sm:grid-cols-3'
                    }`}
                  >
                    {q.options.map((opt) => {
                      const checked = quizAnswers[q.key] === opt.value;
                      return (
                        <label
                          key={opt.value}
                          data-selected={checked}
                          className={`press-card flex cursor-pointer items-start gap-2 rounded-2xl border p-3 text-left ${
                            checked
                              ? 'border-transparent bg-action text-on-action'
                              : 'border-line bg-surface-low text-ink'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`quiz_${q.key}`}
                            value={opt.value}
                            checked={checked}
                            onChange={() =>
                              setQuizAnswers((prev) => ({
                                ...prev,
                                [q.key]: opt.value,
                              }))
                            }
                            className="sr-only"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-xs font-medium leading-snug">{opt.label}</span>
                            {opt.hint && (
                              <span
                                className={`mt-0.5 block text-[11px] leading-snug ${
                                  checked ? 'opacity-75' : 'text-ink-muted'
                                }`}
                              >
                                {opt.hint}
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}

              <button type="submit" className="devand-btn devand-btn--primary w-full">
                Ver mis mejores opciones
              </button>
            </form>
          ) : modal.kind === 'quiz' && modal.results ? (
            <div className="space-y-3.5">
              <h2
                ref={quizResultsHeadingRef}
                tabIndex={-1}
                className="text-sm font-medium text-ink outline-none"
              >
                Tus mejores coincidencias por estilo de vida
              </h2>

              {modal.results[0]?.adultRecommendationNote && (
                <div className="devand-subcard flex items-start gap-2.5 p-3 text-xs leading-relaxed text-ink-secondary">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.6} aria-hidden="true" />
                  <p>{modal.results[0].adultRecommendationNote}</p>
                </div>
              )}

              <div className="space-y-2.5">
                {modal.results.map(({ pet, score, reasons }) => (
                  <div
                    key={pet.id}
                    className="devand-subcard flex flex-col gap-3 p-3 sm:flex-row sm:items-center"
                  >
                    <PetPhoto
                      src={pet.photoUrl}
                      name={pet.name}
                      alt={pet.name}
                      width={72}
                      height={72}
                      className="h-18 w-18 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="min-w-0 truncate text-sm font-semibold text-ink">{pet.name}</h3>
                        <span className="devand-chip font-mono tabular-nums shrink-0 text-[11px] text-accent">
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
                      className="devand-btn devand-btn--primary devand-btn--sm shrink-0"
                    >
                      Ver ficha
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setModal({ kind: 'quiz', results: null })}
                className="devand-btn devand-btn--secondary w-full"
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
            <div className="devand-subcard flex flex-col gap-3.5 p-3.5 sm:flex-row">
              <PetPhoto
                src={selectedPet.photoUrl}
                name={selectedPet.name}
                alt={selectedPet.name}
                width={96}
                height={96}
                className="h-24 w-24 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0 flex-1 space-y-1.5 text-sm">
                <p className="break-words text-ink-secondary">{selectedPet.story}</p>
                {selectedPet.specialNeedsRoutine && (
                  <p className="rounded-xl border border-line bg-pane px-3 py-2 text-xs text-ink">
                    <strong className="font-medium">Rutina de cuidado:</strong>{' '}
                    {selectedPet.specialNeedsRoutine}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-0.5 text-xs text-ink-muted">
                  <span className="font-mono tabular-nums inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />{' '}
                    {formatDaysWaiting(getDaysWaiting(selectedPet.listedAt))} esperando
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPet.isSterilized ? 'Ya esterilizado' : 'Compromiso de esterilización'}</span>
                </div>
              </div>
            </div>

            {/* Stepper devand-ui */}
            <ol className="sb-stepper grid grid-cols-3 gap-1.5" aria-label="Pasos de solicitud">
              {(
                [
                  [1, '1. Rutina'],
                  [2, '2. Requisitos'],
                  [3, '3. Mensaje'],
                ] as const
              ).map(([stepNum, label]) => (
                <li
                  key={stepNum}
                  aria-current={modal.step === stepNum ? 'step' : undefined}
                  className={`sb-step justify-center text-xs ${
                    modal.step === stepNum
                      ? 'is-current'
                      : modal.step > stepNum
                        ? 'is-done'
                        : ''
                  }`}
                >
                  {label}
                </li>
              ))}
            </ol>

            {modal.step === 1 && (
              <form noValidate onSubmit={handleStep1Submit} className="space-y-3.5">
                <p className="text-xs text-ink-muted">
                  Tu avance se guarda en este dispositivo por si cambias de aplicación
                </p>
                <div className="space-y-1.5">
                  <label className="sb-field-label" htmlFor="app-name">
                    Tu nombre completo <span aria-hidden="true" className="text-accent">*</span>
                  </label>
                  <input
                    ref={applicantNameRef}
                    id="app-name"
                    name="applicant_name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={INPUT_LIMITS.name}
                    autoComplete="name"
                    enterKeyHint="next"
                    aria-invalid={Boolean(step1Errors.applicantName)}
                    aria-describedby={step1Errors.applicantName ? 'app-name-err' : undefined}
                    value={draft.applicantName}
                    onChange={(e) => {
                      const next = sanitizeText(e.target.value, INPUT_LIMITS.name);
                      setDraft({ ...draft, applicantName: e.target.value.slice(0, INPUT_LIMITS.name) });
                      if (next.length >= 2 && step1Errors.applicantName) {
                        setStep1Errors((prev) => ({ ...prev, applicantName: undefined }));
                      }
                    }}
                    placeholder="Ej. María López…"
                    className="devand-input"
                  />
                  {step1Errors.applicantName && (
                    <p id="app-name-err" role="alert" className="text-xs text-status-danger">
                      {step1Errors.applicantName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="sb-field-label" htmlFor="app-channel">
                      Canal de contacto
                    </label>
                    <select
                      id="app-channel"
                      name="contact_channel"
                      value={draft.contactChannel}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          contactChannel: e.target.value as 'whatsapp' | 'instagram_dm',
                        })
                      }
                      className="devand-input"
                    >
                      <option value="whatsapp">WhatsApp</option>
                      <option value="instagram_dm">Instagram DM</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="sb-field-label" htmlFor="app-contact">
                      {draft.contactChannel === 'whatsapp' ? 'Tu WhatsApp (10 dígitos)' : 'Tu @usuario de Instagram'}{' '}
                      <span aria-hidden="true" className="text-accent">*</span>
                    </label>
                    <input
                      ref={contactValueRef}
                      id="app-contact"
                      name="contact_value"
                      type={draft.contactChannel === 'whatsapp' ? 'tel' : 'text'}
                      inputMode={draft.contactChannel === 'whatsapp' ? 'tel' : 'text'}
                      autoComplete={draft.contactChannel === 'whatsapp' ? 'tel' : 'username'}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="next"
                      maxLength={INPUT_LIMITS.contact}
                      required
                      aria-invalid={Boolean(step1Errors.contactValue)}
                      aria-describedby={step1Errors.contactValue ? 'app-contact-err' : undefined}
                      value={draft.contactValue}
                      onChange={(e) => {
                        setDraft({ ...draft, contactValue: e.target.value.slice(0, INPUT_LIMITS.contact) });
                        if (e.target.value.trim().length >= 4 && step1Errors.contactValue) {
                          setStep1Errors((prev) => ({ ...prev, contactValue: undefined }));
                        }
                      }}
                      placeholder={draft.contactChannel === 'whatsapp' ? '238 123 4567…' : '@tu_usuario…'}
                      className="devand-input"
                    />
                    {step1Errors.contactValue && (
                      <p id="app-contact-err" role="alert" className="text-xs text-status-danger">
                        {step1Errors.contactValue}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="sb-field-label" htmlFor="app-housing">
                      Tipo de vivienda
                    </label>
                    <select
                      id="app-housing"
                      name="housing_type"
                      value={draft.housingType}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          housingType: e.target.value as AdoptionInquiryDraft['housingType'],
                        })
                      }
                      className="devand-input"
                    >
                      <option value="house_fenced">Casa con patio bardeado</option>
                      <option value="apartment">Departamento</option>
                      <option value="house_open">Casa con patio sin barda</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="sb-field-label" htmlFor="app-hours">
                      Horas fuera de casa al día
                    </label>
                    <input
                      id="app-hours"
                      name="hours_away"
                      type="number"
                      inputMode="numeric"
                      enterKeyHint="done"
                      min={0}
                      max={18}
                      value={draft.hoursAway}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          hoursAway: Math.max(0, Math.min(18, Number(e.target.value) || 0)),
                        })
                      }
                      className="devand-input font-mono tabular-nums"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="devand-subcard flex cursor-pointer items-start gap-2.5 p-3 text-xs text-ink-secondary">
                    <input
                      ref={householdAgreedRef}
                      type="checkbox"
                      name="household_agreed"
                      checked={draft.householdAgreed}
                      aria-invalid={Boolean(step1Errors.householdAgreed)}
                      aria-describedby={step1Errors.householdAgreed ? 'app-agree-err' : undefined}
                      onChange={(e) => {
                        setDraft({ ...draft, householdAgreed: e.target.checked });
                        if (e.target.checked && step1Errors.householdAgreed) {
                          setStep1Errors((prev) => ({ ...prev, householdAgreed: undefined }));
                        }
                      }}
                      className="mt-0.5 h-4 w-4 shrink-0"
                    />
                    <span>
                      Confirmo que todas las personas que viven en mi casa están de acuerdo con la adopción (no es un regalo sorpresa).
                    </span>
                  </label>
                  {step1Errors.householdAgreed && (
                    <p id="app-agree-err" role="alert" className="text-xs text-status-danger">
                      {step1Errors.householdAgreed}
                    </p>
                  )}
                </div>

                <button type="submit" className="devand-btn devand-btn--primary w-full">
                  Continuar a requisitos
                </button>
              </form>
            )}

            {modal.step === 2 && (
              <form noValidate onSubmit={handleStep2Submit} className="space-y-3.5">
                <div className="devand-subcard p-3.5">
                  <p className="text-xs font-medium text-ink">
                    Los 5 requisitos de <span translate="no">@adoptaunamascotita_th</span>
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs text-ink-secondary">
                    {OFFICIAL_HIGHLIGHTS.requisitos.map((req) => (
                      <li key={req} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                          strokeWidth={1.6}
                          aria-hidden="true"
                        />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="devand-subcard flex items-start gap-2.5 p-3 text-xs leading-relaxed text-ink-secondary">
                  <span className="devand-dot devand-dot--success mt-1.5" aria-hidden="true" />
                  <p>
                    <strong className="font-medium text-ink">Privacidad protegida (LFPDPPP 2025 — SABG):</strong> aquí jamás te pedimos subir foto de tu INE ni comprobante. Solo los muestras directo a la persona responsable en la entrega (te sugerimos añadir marca de agua: “Solo para adopción responsable”).
                  </p>
                </div>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-secondary">
                  <input
                    ref={rulesCheckboxRef}
                    type="checkbox"
                    name="accepted_five_rules"
                    checked={draft.acceptedFiveRules}
                    onChange={(e) => {
                      setDraft({ ...draft, acceptedFiveRules: e.target.checked });
                      if (e.target.checked && draft.acceptedPrivacyNotice) setStep2Error(null);
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  <span>Acepto cumplir los 5 requisitos de adopción responsable y el seguimiento fotográfico.</span>
                </label>

                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-ink-secondary">
                  <input
                    type="checkbox"
                    name="accepted_privacy_notice"
                    checked={draft.acceptedPrivacyNotice}
                    onChange={(e) => {
                      setDraft({ ...draft, acceptedPrivacyNotice: e.target.checked });
                      if (draft.acceptedFiveRules && e.target.checked) setStep2Error(null);
                    }}
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  <span>
                    Acepto el Aviso de Privacidad simplificado (Derechos ARCO bajo la LFPDPPP 2025 ante la Secretaría Anticorrupción y Buen Gobierno).
                  </span>
                </label>

                {step2Error && (
                  <p role="alert" className="text-xs text-status-danger">
                    {step2Error}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setModal({ kind: 'pet', petId: selectedPet.id, step: 1 })}
                    className="devand-btn devand-btn--secondary"
                  >
                    Atrás
                  </button>
                  <button type="submit" className="devand-btn devand-btn--primary flex-1">
                    Generar pre-solicitud lista
                  </button>
                </div>
              </form>
            )}

            {modal.step === 3 && (
              <div className="space-y-3.5">
                <p className="text-xs text-ink-secondary">
                  Tu mensaje ya va completo para ahorrar tiempo al rescatista. Cópialo para Instagram DM o ábrelo en WhatsApp:
                </p>
                <pre className="devand-subcard overflow-x-auto whitespace-pre-wrap break-words p-3.5 font-sans text-xs leading-relaxed text-ink">
                  {handoffMessage}
                </pre>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextSafely(handoffMessage);
                      if (ok) {
                        setCopiedDm(true);
                        showToast('Mensaje copiado para Instagram DM', 'success');
                        window.setTimeout(() => setCopiedDm(false), 2000);
                      } else {
                        showToast('Selecciona y copia el mensaje manualmente', 'info');
                      }
                    }}
                    className="devand-btn devand-btn--primary devand-btn--sm"
                  >
                    {copiedDm ? (
                      <Check className="h-4 w-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                    ) : (
                      <Copy className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    )}
                    <span>{copiedDm ? 'Copiado' : 'Copiar para IG DM'}</span>
                  </button>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(handoffMessage)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="devand-btn devand-btn--secondary devand-btn--sm"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                    <span>Abrir WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const opened = openAdoptionContractPrintView(selectedPet, draft.applicantName);
                      if (opened) {
                        showToast('Carta Compromiso lista para guardar como PDF', 'info');
                      }
                    }}
                    className="devand-btn devand-btn--secondary devand-btn--sm"
                  >
                    <FileText className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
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
