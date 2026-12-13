import {
  DEFAULT_ALLY,
  SEED_ADOPTED_STORIES,
  SEED_FUNDING_CAUSES,
  SEED_MAP_CAMPAIGNS,
  SEED_ORGANIZATIONS,
  SEED_PETS,
} from './seedTehuacan';
import { sanitizeDemoState } from '../lib/sanitize';
import type {
  AdoptedStory,
  AdoptionInquiryDraft,
  AllyProfile,
  CapacityStatus,
  FundingCause,
  MapCampaign,
  Organization,
  Pet,
  PetStatus,
  VaccineCardEntry,
  VoucherPledge,
} from '../types/domain';

const LEGACY_STORAGE_KEY = 'adopta_tehuacan_demo_v1';
const STORAGE_KEY = 'adopta_tehuacan_demo_v2';

export interface DemoStoreState {
  pets: Pet[];
  organizations: Organization[];
  causes: FundingCause[];
  pledges: VoucherPledge[];
  campaigns: MapCampaign[];
  adoptedStories: AdoptedStory[];
  ally: AllyProfile;
  vaccineCard: VaccineCardEntry[];
  pendingSubmissions: Array<{ id: number; petName: string; zone: string; createdAt: string }>;
  fosterRequests: Array<{ id: number; name: string; mode: string; zone: string; createdAt: string }>;
  partnerRequests: Array<{ id: number; businessName: string; kind: string; createdAt: string }>;
  refVisits: Record<string, number>;
}

function getDefaultState(): DemoStoreState {
  return {
    pets: SEED_PETS,
    organizations: SEED_ORGANIZATIONS,
    causes: SEED_FUNDING_CAUSES,
    pledges: [],
    campaigns: SEED_MAP_CAMPAIGNS,
    adoptedStories: SEED_ADOPTED_STORIES,
    ally: DEFAULT_ALLY,
    vaccineCard: [
      {
        id: 'vac-demo-1',
        petName: 'Mi compañero',
        vaccineName: 'Refuerzo antirrábica anual',
        dueDate: '2027-01-17',
        locality: 'Tehuacán Centro',
      },
    ],
    pendingSubmissions: [],
    fosterRequests: [],
    partnerRequests: [],
    refVisits: { tu_usuario_th: 18 },
  };
}

export function loadDemoState(): DemoStoreState {
  const defaults = getDefaultState();
  if (typeof window === 'undefined') return defaults;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return sanitizeDemoState(JSON.parse(raw), defaults);
  } catch {
    return defaults;
  }
}

export function saveDemoState(state: DemoStoreState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors on private browsing
  }
}

export function resetDemoState(): DemoStoreState {
  const fresh = getDefaultState();
  saveDemoState(fresh);
  return fresh;
}

export function generateSafeFolio(prefix: string): string {
  const bytes = new Uint8Array(3);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    bytes[0] = 17;
    bytes[1] = 42;
    bytes[2] = 99;
  }
  const code = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `${prefix}-${code}`;
}

export function buildAdoptionHandoffMessage(pet: Pet, draft: AdoptionInquiryDraft): string {
  const housingMap = {
    apartment: 'Departamento',
    house_fenced: 'Casa con patio bardeado',
    house_open: 'Casa sin barda completa',
  } as const;

  return [
    `Hola @adoptaunamascotita_th, me interesa adoptar a ${pet.name} (${pet.publicZone}).`,
    '',
    `• Nombre: ${draft.applicantName}`,
    `• Contacto: ${draft.contactValue}`,
    `• Vivienda: ${housingMap[draft.housingType]}`,
    `• Horas fuera de casa al día: ${draft.hoursAway} h`,
    `• Toda la familia está de acuerdo: ${draft.householdAgreed ? 'Sí' : 'Pendiente'}`,
    '• Confirmo los 5 requisitos (mostraré INE y comprobante directo al responsable, espacio/tiempo, vacunas al día y seguimiento con fotos).',
    draft.refHandle ? `• Conocí el caso por difusión de @${draft.refHandle.replace(/^@/, '')}.` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export function updatePetStatusInState(state: DemoStoreState, petId: number, status: PetStatus): DemoStoreState {
  const nextPets = state.pets.map((p) =>
    p.id === petId
      ? {
          ...p,
          status,
          adoptedAt: status === 'adopted' ? new Date().toISOString() : undefined,
        }
      : p,
  );
  const next = { ...state, pets: nextPets };
  saveDemoState(next);
  return next;
}

export function updateShelterCapacityInState(
  state: DemoStoreState,
  orgId: number,
  capacityStatus: CapacityStatus,
): DemoStoreState {
  const nextOrgs = state.organizations.map((o) =>
    o.id === orgId && o.orgType === 'shelter' ? { ...o, capacityStatus } : o,
  );
  const next = { ...state, organizations: nextOrgs };
  saveDemoState(next);
  return next;
}

/**
 * Aplica Doble Estado Anti-Fraude (ADR-003): declarar un vale crea un folio pendiente
 * sin alterar la barra pública ni verifiedAmountMxn hasta que se verifique.
 */
export function declareVoucherInState(
  state: DemoStoreState,
  input: { causeId: number; amountMxn: number; allyHandle?: string },
): { state: DemoStoreState; pledge: VoucherPledge } {
  const cause = state.causes.find((c) => c.id === input.causeId);
  const folio = generateSafeFolio('VALE-TH');
  const pledge: VoucherPledge = {
    id: Date.now(),
    causeId: input.causeId,
    providerOrgId: cause?.providerOrgId ?? 4,
    folio,
    allyHandle: input.allyHandle,
    amountMxn: input.amountMxn,
    proofStatus: 'declared',
    createdAt: new Date().toISOString(),
  };
  const next = { ...state, pledges: [pledge, ...state.pledges] };
  saveDemoState(next);
  return { state: next, pledge };
}

/**
 * Simula verificación de clínica/admin en Demo (solo entonces suma a barra pública y perfil).
 */
export function verifyVoucherInState(state: DemoStoreState, pledgeId: number): DemoStoreState {
  const target = state.pledges.find((p) => p.id === pledgeId);
  if (!target || target.proofStatus !== 'declared') return state;

  const nextPledges = state.pledges.map((p) =>
    p.id === pledgeId ? { ...p, proofStatus: 'verified_by_provider' as const, verifiedAt: new Date().toISOString() } : p,
  );

  const nextCauses = state.causes.map((c) => {
    if (c.id !== target.causeId) return c;
    const nextCovered = Math.min(c.targetAmountMxn, c.coveredAmountMxn + target.amountMxn);
    const displayName =
      state.ally.visibilityMode === 'anonymous'
        ? 'Aliado anónimo'
        : state.ally.handle.startsWith('@')
          ? state.ally.handle
          : `@${state.ally.handle}`;
    return {
      ...c,
      coveredAmountMxn: nextCovered,
      verifiedSupportersCount: c.verifiedSupportersCount + 1,
      recentPositiveActivity: [
        {
          displayName,
          label: 'apoyó con vale verificado',
          amountMxn: state.ally.visibilityMode === 'impact_and_amount' ? target.amountMxn : undefined,
          timeAgo: 'Justo ahora',
        },
        ...c.recentPositiveActivity.slice(0, 3),
      ],
    };
  });

  const nextBadges = Array.from(new Set([...state.ally.badges, 'Pro-Esterilización']));
  const nextAlly: AllyProfile = {
    ...state.ally,
    verifiedVouchersCount: state.ally.verifiedVouchersCount + 1,
    verifiedAmountMxn: state.ally.verifiedAmountMxn + target.amountMxn,
    badges: nextBadges,
  };

  const next = { ...state, pledges: nextPledges, causes: nextCauses, ally: nextAlly };
  saveDemoState(next);
  return next;
}
