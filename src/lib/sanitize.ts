import type { DemoStoreState } from '../data/localDemoRepository';
import type {
  AdoptionInquiryDraft,
  AllyProfile,
  CapacityStatus,
  Organization,
  Pet,
  VaccineCardEntry,
  VisibilityMode,
  VoucherPledge,
} from '../types/domain';

export const INPUT_LIMITS = {
  name: 80,
  handle: 32,
  zone: 80,
  contact: 64,
  story: 600,
  businessName: 100,
  vaccineName: 80,
} as const;

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

const MXN_FORMATTER = new Intl.NumberFormat('es-MX', {
  maximumFractionDigits: 0,
});

const DATE_FORMATTER = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const LONG_DATE_FORMATTER = new Intl.DateTimeFormat('es-MX', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const PLURAL_RULES = new Intl.PluralRules('es-MX');

export function sanitizeText(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeRefHandle(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, INPUT_LIMITS.handle);
  return cleaned.length >= 2 ? cleaned : undefined;
}

export function sanitizeSlug(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 48);
  return cleaned || undefined;
}

/**
 * Permite únicamente rutas locales `/pets/...`, HTTPS o Data URLs raster (JPEG/PNG/WebP).
 * Bloquea `javascript:`, `data:text/html`, `data:image/svg+xml` y esquemas desconocidos.
 */
export function isSafeImageUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const value = raw.trim();
  if (!value || value.length > 2_000_000) return false;
  if (value.startsWith('/pets/') && !value.includes('..') && /^\/pets\/[a-zA-Z0-9._-]+$/.test(value)) {
    return true;
  }
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function safeImageUrl(raw: unknown, fallback = '/pets/canela.jpg'): string {
  return isSafeImageUrl(raw) ? raw : fallback;
}

export function formatMxn(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `$${MXN_FORMATTER.format(safe)}`;
}

export function formatDaysWaiting(days: number): string {
  const safe = Number.isFinite(days) ? Math.max(1, Math.floor(days)) : 1;
  const unit = PLURAL_RULES.select(safe) === 'one' ? 'día' : 'días';
  return `${MXN_FORMATTER.format(safe)} ${unit}`;
}

export function formatRelativeDays(days: number): string {
  const safe = Number.isFinite(days) ? Math.max(0, Math.floor(days)) : 0;
  if (safe === 0) return 'hoy';
  const unit = PLURAL_RULES.select(safe) === 'one' ? 'día' : 'días';
  return `hace ${MXN_FORMATTER.format(safe)} ${unit}`;
}

export function formatCountLabel(count: number, singular: string, plural: string): string {
  const safe = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
  return `${MXN_FORMATTER.format(safe)} ${PLURAL_RULES.select(safe) === 'one' ? singular : plural}`;
}

export function formatLocalDate(isoOrYmd: string, style: 'short' | 'long' = 'short'): string {
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(isoOrYmd) ? `${isoOrYmd}T12:00:00` : isoOrYmd;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return isoOrYmd;
  return style === 'long' ? LONG_DATE_FORMATTER.format(date) : DATE_FORMATTER.format(date);
}

/**
 * Re-codifica una foto cargada por el usuario a JPEG/WebP seguro (<= 1080px).
 * - Bloquea SVG y archivos no raster o mayores a 8 MB
 * - Al pasar por Canvas 2D elimina metadatos EXIF (incluyendo coordenadas GPS del rescatista)
 */
export async function stripExifAndResizeImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error('Usa una fotografía JPG, PNG o WebP.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('La fotografía supera 8 MB. Elige una imagen más ligera.');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la fotografía seleccionada.'));
      el.src = objectUrl;
    });

    const maxSide = 1080;
    const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const width = Math.max(1, Math.round((img.naturalWidth || maxSide) * ratio));
    const height = Math.max(1, Math.round((img.naturalHeight || maxSide) * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('No se pudo procesar la imagen en este navegador.');
    }
    ctx.drawImage(img, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    if (!isSafeImageUrl(dataUrl)) {
      throw new Error('El formato procesado no es válido.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

const VALID_VISIBILITY: ReadonlySet<VisibilityMode> = new Set([
  'impact_and_amount',
  'impact_only',
  'anonymous',
]);
const VALID_CAPACITY: ReadonlySet<CapacityStatus> = new Set(['green', 'yellow', 'red', 'na']);

function sanitizeOrganization(org: Organization): Organization {
  const safeCap = VALID_CAPACITY.has(org.capacityStatus) ? org.capacityStatus : 'na';
  if (org.orgType === 'shelter') {
    // Invariante de seguridad geográfica (ADR-008/009): jamás persiste dirección exacta ni lat/lng de refugios
    const { publicAddress: _a, publicLat: _lat, publicLng: _lng, ...rest } = org;
    return {
      ...rest,
      capacityStatus: safeCap === 'na' ? 'red' : safeCap,
      name: sanitizeText(org.name, INPUT_LIMITS.businessName),
      publicZone: sanitizeText(org.publicZone, INPUT_LIMITS.zone),
      description: sanitizeText(org.description, INPUT_LIMITS.story),
    };
  }
  return {
    ...org,
    capacityStatus: safeCap,
    name: sanitizeText(org.name, INPUT_LIMITS.businessName),
    publicZone: sanitizeText(org.publicZone, INPUT_LIMITS.zone),
    description: sanitizeText(org.description, INPUT_LIMITS.story),
  };
}

function sanitizePet(pet: Pet): Pet {
  return {
    ...pet,
    name: sanitizeText(pet.name, INPUT_LIMITS.name) || 'Mascotita',
    publicZone: sanitizeText(pet.publicZone, INPUT_LIMITS.zone) || 'Tehuacán',
    story: sanitizeText(pet.story, INPUT_LIMITS.story),
    sourceLabel: sanitizeText(pet.sourceLabel, INPUT_LIMITS.businessName),
    photoUrl: safeImageUrl(pet.photoUrl),
    adultSuperpowers: Array.isArray(pet.adultSuperpowers)
      ? pet.adultSuperpowers.slice(0, 5).map((s) => sanitizeText(s, 120)).filter(Boolean)
      : [],
  };
}

function sanitizeAlly(raw: Partial<AllyProfile> | undefined, fallback: AllyProfile): AllyProfile {
  if (!raw || typeof raw !== 'object') return fallback;
  const visibilityMode = VALID_VISIBILITY.has(raw.visibilityMode as VisibilityMode)
    ? (raw.visibilityMode as VisibilityMode)
    : fallback.visibilityMode;
  const platform = raw.platform === 'facebook' ? 'facebook' : 'instagram';

  return {
    id: typeof raw.id === 'number' && Number.isFinite(raw.id) ? raw.id : fallback.id,
    handle: sanitizeRefHandle(raw.handle) ?? fallback.handle,
    platform,
    displayName: sanitizeText(raw.displayName, INPUT_LIMITS.name) || fallback.displayName,
    visibilityMode,
    sharesCount:
      typeof raw.sharesCount === 'number' && Number.isFinite(raw.sharesCount)
        ? Math.max(0, Math.min(100_000, Math.floor(raw.sharesCount)))
        : fallback.sharesCount,
    adultSharesCount:
      typeof raw.adultSharesCount === 'number' && Number.isFinite(raw.adultSharesCount)
        ? Math.max(0, Math.min(100_000, Math.floor(raw.adultSharesCount)))
        : fallback.adultSharesCount,
    verifiedVouchersCount:
      typeof raw.verifiedVouchersCount === 'number' && Number.isFinite(raw.verifiedVouchersCount)
        ? Math.max(0, Math.min(100_000, Math.floor(raw.verifiedVouchersCount)))
        : fallback.verifiedVouchersCount,
    verifiedAmountMxn:
      typeof raw.verifiedAmountMxn === 'number' && Number.isFinite(raw.verifiedAmountMxn)
        ? Math.max(0, Math.min(10_000_000, Math.floor(raw.verifiedAmountMxn)))
        : fallback.verifiedAmountMxn,
    badges: Array.isArray(raw.badges)
      ? raw.badges.slice(0, 12).map((b) => sanitizeText(b, 48)).filter(Boolean)
      : fallback.badges,
  };
}

/**
 * Valida y sanea todo el estado restaurado desde `localStorage` para prevenir crashes
 * por corrupción, URLs inseguras o fuga accidental de coordenadas de refugios.
 */
export function sanitizeDemoState(raw: unknown, fallback: DemoStoreState): DemoStoreState {
  if (!raw || typeof raw !== 'object') return fallback;
  const candidate = raw as Partial<DemoStoreState>;

  const filteredPets = Array.isArray(candidate.pets)
    ? candidate.pets
        .filter((p): p is Pet => Boolean(p && typeof p === 'object' && typeof p.id === 'number' && typeof p.slug === 'string'))
        .slice(0, 100)
        .map(sanitizePet)
    : [];
  const pets = filteredPets.length > 0 ? filteredPets : fallback.pets;

  const filteredOrgs = Array.isArray(candidate.organizations)
    ? candidate.organizations
        .filter((o): o is Organization => Boolean(o && typeof o === 'object' && typeof o.id === 'number' && typeof o.orgType === 'string'))
        .slice(0, 100)
        .map(sanitizeOrganization)
    : [];
  const organizations = filteredOrgs.length > 0 ? filteredOrgs : fallback.organizations;

  const filteredCauses = Array.isArray(candidate.causes)
    ? candidate.causes
        .filter(
          (c) =>
            Boolean(
              c &&
                typeof c === 'object' &&
                typeof c.id === 'number' &&
                (c.fundingChannel === 'vet_voucher' ||
                  c.fundingChannel === 'in_kind_store' ||
                  c.fundingChannel === 'authorized_ac'),
            ),
        )
        .slice(0, 50)
    : [];
  const causes = filteredCauses.length > 0 ? filteredCauses : fallback.causes;

  const pledges: VoucherPledge[] = Array.isArray(candidate.pledges)
    ? candidate.pledges
        .filter(
          (p): p is VoucherPledge =>
            Boolean(
              p &&
                typeof p === 'object' &&
                typeof p.id === 'number' &&
                typeof p.folio === 'string' &&
                typeof p.amountMxn === 'number' &&
                Number.isFinite(p.amountMxn) &&
                p.amountMxn > 0,
            ),
        )
        .slice(0, 50)
    : fallback.pledges;

  const vaccineCard: VaccineCardEntry[] = Array.isArray(candidate.vaccineCard)
    ? candidate.vaccineCard
        .filter(
          (v): v is VaccineCardEntry =>
            Boolean(
              v &&
                typeof v === 'object' &&
                typeof v.id === 'string' &&
                typeof v.petName === 'string' &&
                typeof v.vaccineName === 'string' &&
                typeof v.dueDate === 'string',
            ),
        )
        .slice(0, 40)
        .map((v) => ({
          id: sanitizeText(v.id, 48) || `vac-${Date.now()}`,
          petName: sanitizeText(v.petName, INPUT_LIMITS.name),
          vaccineName: sanitizeText(v.vaccineName, INPUT_LIMITS.vaccineName),
          dueDate: /^\d{4}-\d{2}-\d{2}$/.test(v.dueDate) ? v.dueDate : '2027-01-17',
          locality: sanitizeText(v.locality, INPUT_LIMITS.zone) || 'Tehuacán',
        }))
    : fallback.vaccineCard;

  const refVisits: Record<string, number> = { ...fallback.refVisits };
  if (candidate.refVisits && typeof candidate.refVisits === 'object') {
    for (const [k, v] of Object.entries(candidate.refVisits).slice(0, 50)) {
      const cleanKey = sanitizeRefHandle(k);
      if (cleanKey && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        refVisits[cleanKey] = Math.min(1_000_000, Math.floor(v));
      }
    }
  }

  return {
    ...fallback,
    pets,
    organizations,
    causes,
    pledges,
    campaigns: Array.isArray(candidate.campaigns) && candidate.campaigns.length > 0 ? candidate.campaigns : fallback.campaigns,
    adoptedStories:
      Array.isArray(candidate.adoptedStories) && candidate.adoptedStories.length > 0
        ? candidate.adoptedStories
        : fallback.adoptedStories,
    ally: sanitizeAlly(candidate.ally, fallback.ally),
    vaccineCard,
    pendingSubmissions: Array.isArray(candidate.pendingSubmissions)
      ? candidate.pendingSubmissions.slice(0, 50)
      : fallback.pendingSubmissions,
    fosterRequests: Array.isArray(candidate.fosterRequests)
      ? candidate.fosterRequests.slice(0, 50)
      : fallback.fosterRequests,
    partnerRequests: Array.isArray(candidate.partnerRequests)
      ? candidate.partnerRequests.slice(0, 50)
      : fallback.partnerRequests,
    refVisits,
  };
}

export function sanitizeAdoptionDraft(
  raw: unknown,
  fallback: Omit<AdoptionInquiryDraft, 'petId'>,
): Omit<AdoptionInquiryDraft, 'petId'> {
  if (!raw || typeof raw !== 'object') return fallback;
  const candidate = raw as Partial<Omit<AdoptionInquiryDraft, 'petId'>>;
  const housingType =
    candidate.housingType === 'apartment' ||
    candidate.housingType === 'house_fenced' ||
    candidate.housingType === 'house_open'
      ? candidate.housingType
      : fallback.housingType;
  const contactChannel = candidate.contactChannel === 'instagram_dm' ? 'instagram_dm' : 'whatsapp';
  const hoursAway =
    typeof candidate.hoursAway === 'number' && Number.isFinite(candidate.hoursAway)
      ? Math.max(0, Math.min(18, Math.round(candidate.hoursAway)))
      : fallback.hoursAway;

  return {
    applicantName: sanitizeText(candidate.applicantName, INPUT_LIMITS.name),
    contactChannel,
    contactValue: sanitizeText(candidate.contactValue, INPUT_LIMITS.contact),
    housingType,
    hoursAway,
    householdAgreed: Boolean(candidate.householdAgreed),
    acceptedFiveRules: Boolean(candidate.acceptedFiveRules),
    acceptedPrivacyNotice: Boolean(candidate.acceptedPrivacyNotice),
    refHandle: sanitizeRefHandle(candidate.refHandle) ?? fallback.refHandle,
  };
}
