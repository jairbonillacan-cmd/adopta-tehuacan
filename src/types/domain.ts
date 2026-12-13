export type PetSpecies = 'dog' | 'cat';
export type PetSex = 'female' | 'male' | 'pair';
export type PetLifeStage = 'young' | 'adult' | 'senior';
export type PetStatus = 'available' | 'in_process' | 'adopted';
export type ModerationStatus = 'pending' | 'approved' | 'archived';

export type VibeTag =
  | 'tranquilo'
  | 'esterilizado'
  | 'apto_depa'
  | 'pareja_junta'
  | 'apto_ninos'
  | 'apto_mascotas'
  | 'paseador';

export interface Pet {
  id: number;
  slug: string;
  organizationId: number | null;
  sourceLabel: string;
  name: string;
  species: PetSpecies;
  sex: PetSex;
  lifeStage: PetLifeStage;
  ageDisplay: string;
  isBondedPair: boolean;
  isSpecialNeeds: boolean;
  specialNeedsRoutine?: string;
  isSterilized: boolean;
  isVaccinated: boolean;
  hasAdultVetBonus: boolean;
  eligibleForSleepover: boolean;
  status: PetStatus;
  moderationStatus: ModerationStatus;
  vibeTags: VibeTag[];
  adultSuperpowers: string[];
  story: string;
  publicZone: string;
  photoUrl: string;
  videoReelUrl?: string;
  listedAt: string;
  adoptedAt?: string;
}

export type OrganizationType =
  | 'shelter'
  | 'vet_clinic'
  | 'sponsor'
  | 'university'
  | 'association'
  | 'public_facility';

export type VerificationStatus = 'public_directory' | 'open_invite' | 'verified_partner';
export type CapacityStatus = 'green' | 'yellow' | 'red' | 'na';
export type VetSponsorTier = 'none' | 'tier1_consult' | 'tier2_vaccines' | 'tier3_surgery';
export type BusinessSponsorTier = 'none' | 'tier1_corporate' | 'tier2_anchor' | 'tier3_local';

export interface Organization {
  id: number;
  slug: string;
  name: string;
  orgType: OrganizationType;
  verificationStatus: VerificationStatus;
  publicZone: string;
  publicAddress?: string;
  publicLat?: number;
  publicLng?: number;
  capacityStatus: CapacityStatus;
  vetSponsorTier: VetSponsorTier;
  sponsorTier: BusinessSponsorTier;
  adultAdoptionBonus: boolean;
  emergency24h: boolean;
  urgentNeeds: string[];
  description: string;
  publicUrl?: string;
  hours?: string;
}

export type FundingChannel = 'vet_voucher' | 'in_kind_store' | 'authorized_ac';
export type CauseType = 'sterilization' | 'food_foster' | 'vet_care' | 'community_cer';
export type VoucherProofStatus = 'declared' | 'verified_by_provider' | 'verified_by_admin' | 'rejected';

export interface FundingCause {
  id: number;
  slug: string;
  petId: number | null;
  providerOrgId: number;
  providerName: string;
  title: string;
  causeType: CauseType;
  fundingChannel: FundingChannel;
  localityName: string;
  targetAmountMxn: number;
  coveredAmountMxn: number;
  transparencyReceiptNote?: string;
  status: 'active' | 'completed' | 'paused';
  verifiedSupportersCount: number;
  recentPositiveActivity: Array<{
    displayName: string;
    label: string;
    amountMxn?: number;
    timeAgo: string;
  }>;
}

export interface VoucherPledge {
  id: number;
  causeId: number;
  providerOrgId: number;
  folio: string;
  allyHandle?: string;
  amountMxn: number;
  proofStatus: VoucherProofStatus;
  createdAt: string;
  verifiedAt?: string;
}

export type VisibilityMode = 'impact_and_amount' | 'impact_only' | 'anonymous';

export interface AllyProfile {
  id: number;
  handle: string;
  platform: 'instagram' | 'facebook';
  displayName: string;
  visibilityMode: VisibilityMode;
  sharesCount: number;
  adultSharesCount: number;
  verifiedVouchersCount: number;
  verifiedAmountMxn: number;
  badges: string[];
}

export type MapCampaignType = 'vaccination' | 'sterilization' | 'event' | 'collection_point';

export interface MapCampaign {
  id: number;
  slug: string;
  organizerName: string;
  title: string;
  campaignType: MapCampaignType;
  status: 'upcoming' | 'completed';
  localityName: string;
  lat: number;
  lng: number;
  startsAt: string;
  endsAt?: string;
  petsServedCount?: number;
  requirementsNote?: string;
}

export interface LocalityCoverage {
  localityName: string;
  lat: number;
  lng: number;
  lastCampaignDate: string | null;
  daysSinceLastCampaign: number | null;
  needsAttention: boolean;
  totalPetsServed: number;
  upcomingCount: number;
}

export interface MatchQuizAnswers {
  housing: 'apartment' | 'house_fenced' | 'house_open';
  hoursAway: 'low_0_4' | 'medium_4_7' | 'high_8_plus';
  energyDesired: 'calm' | 'balanced' | 'active';
  hasKidsOrPets: 'none' | 'kids' | 'pets' | 'both';
  experience: 'first_time' | 'experienced';
}

export interface MatchResult {
  pet: Pet;
  score: number;
  reasons: string[];
  adultRecommendationNote?: string;
}

export interface AdoptionInquiryDraft {
  petId: number;
  applicantName: string;
  contactChannel: 'whatsapp' | 'instagram_dm';
  contactValue: string;
  housingType: 'apartment' | 'house_fenced' | 'house_open';
  hoursAway: number;
  householdAgreed: boolean;
  acceptedFiveRules: boolean;
  acceptedPrivacyNotice: boolean;
  refHandle?: string;
}

export interface AdoptedStory {
  id: number;
  petName: string;
  adopterTag: string;
  photoUrl: string;
  quote: string;
  zone: string;
  milestoneLabel: string;
}

export interface VaccineCardEntry {
  id: string;
  petName: string;
  vaccineName: string;
  dueDate: string; // YYYY-MM-DD
  locality: string;
}

export type AppTab = 'adoptar' | 'fondos' | 'red' | 'comunidad' | 'estudio';
