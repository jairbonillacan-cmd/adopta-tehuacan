import { useEffect, useReducer } from 'react';
import {
  DEFAULT_ALLY,
  SEED_ADOPTED_STORIES,
  SEED_FUNDING_CAUSES,
  SEED_MAP_CAMPAIGNS,
  SEED_ORGANIZATIONS,
  SEED_PETS,
} from '../data/seedTehuacan';
import {
  generateSafeFolio,
  loadDemoState,
  saveDemoState,
  type DemoStoreState,
} from '../data/localDemoRepository';
import { loadDevStressFixture } from '../data/worstCaseFixture.dev';
import { getPriorityWaitingPets } from '../lib/matching';
import type {
  AllyProfile,
  CapacityStatus,
  Organization,
  Pet,
  PetStatus,
  VaccineCardEntry,
  VoucherPledge,
} from '../types/domain';

/**
 * Unión discriminada exhaustiva de todas las transiciones de estado (filosofía Lauren Tan):
 * - Cero estados inválidos representables
 * - Reducer 100% puro sin efectos secundarios (persistencia en una sola frontera)
 */
export type DemoStoreAction =
  | { type: 'record_ref_visit'; handle: string }
  | { type: 'record_card_shared'; petId: number }
  | { type: 'update_ally'; patch: Partial<AllyProfile> }
  | { type: 'publish_demo_pet'; pet: Omit<Pet, 'id' | 'listedAt'>; id: number; listedAt: string }
  | { type: 'update_pet_status'; petId: number; status: PetStatus; nowIso: string }
  | {
      type: 'declare_voucher';
      pledge: VoucherPledge;
    }
  | { type: 'verify_voucher'; pledgeId: number; nowIso: string }
  | { type: 'update_shelter_capacity'; orgId: number; capacityStatus: CapacityStatus }
  | { type: 'submit_foster'; id: number; name: string; mode: string; zone: string; createdAt: string }
  | { type: 'register_partner'; id: number; businessName: string; kind: string; createdAt: string }
  | { type: 'submit_citizen_pet'; id: number; petName: string; zone: string; createdAt: string }
  | { type: 'add_vaccine_entry'; entry: VaccineCardEntry }
  | { type: 'remove_vaccine_entry'; id: string }
  | { type: 'reset_demo' };

function assertNever(x: never): never {
  throw new Error(`Acción no manejada: ${JSON.stringify(x)}`);
}

export function createInitialDemoState(): DemoStoreState {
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

export function buildVoucherPledge(
  state: DemoStoreState,
  input: { causeId: number; amountMxn: number },
): VoucherPledge {
  const cause = state.causes.find((c) => c.id === input.causeId);
  return {
    id: Date.now(),
    causeId: input.causeId,
    providerOrgId: cause?.providerOrgId ?? 4,
    folio: generateSafeFolio('VALE-TH'),
    allyHandle: state.ally.handle,
    amountMxn: input.amountMxn,
    proofStatus: 'declared',
    createdAt: new Date().toISOString(),
  };
}

export function demoStoreReducer(state: DemoStoreState, action: DemoStoreAction): DemoStoreState {
  switch (action.type) {
    case 'record_ref_visit': {
      const clean = action.handle.trim();
      if (!clean) return state;
      return {
        ...state,
        refVisits: {
          ...state.refVisits,
          [clean]: (state.refVisits[clean] ?? 0) + 1,
        },
      };
    }

    case 'record_card_shared': {
      const pet = state.pets.find((p) => p.id === action.petId);
      const isAdultOrSenior = pet ? pet.lifeStage !== 'young' : false;
      const nextShares = state.ally.sharesCount + 1;
      const nextAdultShares = state.ally.adultSharesCount + (isAdultOrSenior ? 1 : 0);
      const nextBadges = new Set(state.ally.badges);
      if (nextShares >= 5) nextBadges.add('Altavoz de Tehuacán');
      if (nextAdultShares >= 3) nextBadges.add('Team Adultos');
      return {
        ...state,
        ally: {
          ...state.ally,
          sharesCount: nextShares,
          adultSharesCount: nextAdultShares,
          badges: Array.from(nextBadges),
        },
      };
    }

    case 'update_ally': {
      return {
        ...state,
        ally: { ...state.ally, ...action.patch },
      };
    }

    case 'publish_demo_pet': {
      const created: Pet = {
        ...action.pet,
        id: action.id,
        listedAt: action.listedAt,
      };
      return {
        ...state,
        pets: [created, ...state.pets],
      };
    }

    case 'update_pet_status': {
      return {
        ...state,
        pets: state.pets.map((p) =>
          p.id === action.petId
            ? {
                ...p,
                status: action.status,
                adoptedAt: action.status === 'adopted' ? action.nowIso : undefined,
              }
            : p,
        ),
      };
    }

    case 'declare_voucher': {
      // Doble estado anti-fraude (ADR-003): declarar JAMÁS altera causes ni verifiedAmountMxn
      return {
        ...state,
        pledges: [action.pledge, ...state.pledges],
      };
    }

    case 'verify_voucher': {
      const target = state.pledges.find((p) => p.id === action.pledgeId);
      if (!target || target.proofStatus !== 'declared') return state;

      const nextPledges = state.pledges.map((p) =>
        p.id === action.pledgeId
          ? { ...p, proofStatus: 'verified_by_provider' as const, verifiedAt: action.nowIso }
          : p,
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
      return {
        ...state,
        pledges: nextPledges,
        causes: nextCauses,
        ally: {
          ...state.ally,
          verifiedVouchersCount: state.ally.verifiedVouchersCount + 1,
          verifiedAmountMxn: state.ally.verifiedAmountMxn + target.amountMxn,
          badges: nextBadges,
        },
      };
    }

    case 'update_shelter_capacity': {
      // Guardrail mecánico: solo muta organizaciones de tipo 'shelter'
      return {
        ...state,
        organizations: state.organizations.map((o) =>
          o.id === action.orgId && o.orgType === 'shelter'
            ? { ...o, capacityStatus: action.capacityStatus }
            : o,
        ),
      };
    }

    case 'submit_foster': {
      return {
        ...state,
        fosterRequests: [
          {
            id: action.id,
            name: action.name,
            mode: action.mode,
            zone: action.zone,
            createdAt: action.createdAt,
          },
          ...state.fosterRequests,
        ],
      };
    }

    case 'register_partner': {
      return {
        ...state,
        partnerRequests: [
          {
            id: action.id,
            businessName: action.businessName,
            kind: action.kind,
            createdAt: action.createdAt,
          },
          ...state.partnerRequests,
        ],
      };
    }

    case 'submit_citizen_pet': {
      return {
        ...state,
        pendingSubmissions: [
          {
            id: action.id,
            petName: action.petName,
            zone: action.zone,
            createdAt: action.createdAt,
          },
          ...state.pendingSubmissions,
        ],
      };
    }

    case 'add_vaccine_entry': {
      return {
        ...state,
        vaccineCard: [action.entry, ...state.vaccineCard],
      };
    }

    case 'remove_vaccine_entry': {
      return {
        ...state,
        vaccineCard: state.vaccineCard.filter((e) => e.id !== action.id),
      };
    }

    case 'reset_demo': {
      return createInitialDemoState();
    }

    default:
      return assertNever(action);
  }
}

/* ---------- Selectores puros derivados (cero duplicación de estado) ---------- */

export function selectAvailablePets(pets: readonly Pet[]): Pet[] {
  return pets.filter((p) => p.status !== 'adopted');
}

export function selectPriorityWaitingPets(pets: readonly Pet[]): Pet[] {
  return getPriorityWaitingPets(selectAvailablePets(pets));
}

export function selectPendingPledges(pledges: readonly VoucherPledge[]): VoucherPledge[] {
  return pledges.filter((p) => p.proofStatus === 'declared');
}

/**
 * Invariante de privacidad geográfica (ADR-008/009):
 * jamás emite coordenadas exactas para refugios (`shelter`).
 */
export function selectPublicGeoOrganizations(organizations: readonly Organization[]): Organization[] {
  return organizations.filter(
    (o) => o.orgType !== 'shelter' && typeof o.publicLat === 'number' && typeof o.publicLng === 'number',
  );
}

export function selectAllyLevel(ally: AllyProfile): string {
  const points = ally.sharesCount + ally.adultSharesCount * 2 + ally.verifiedVouchersCount * 4;
  if (points >= 25) return 'Héroe de Tehuacán';
  if (points >= 14) return 'Puente de Hogar';
  if (points >= 7) return 'Padrino de Patitas';
  return 'Difusor Local';
}

function loadInitialStateForRuntime(): DemoStoreState {
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    const mode = new URLSearchParams(window.location.search).get('data');
    if (mode) {
      const fixture = loadDevStressFixture(mode);
      if (fixture) return fixture;
    }
  }
  return loadDemoState();
}

/**
 * Hook único de frontera con persistencia localStorage.
 */
export function useDemoStore() {
  const [state, dispatch] = useReducer(demoStoreReducer, undefined, loadInitialStateForRuntime);

  useEffect(() => {
    if (import.meta.env.DEV && typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('data')) {
      return;
    }
    saveDemoState(state);
  }, [state]);

  return { state, dispatch };
}
