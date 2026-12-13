import { describe, expect, it } from 'vitest';
import {
  declareVoucherInState,
  loadDemoState,
  verifyVoucherInState,
} from '../../data/localDemoRepository';
import {
  SEED_FUNDING_CAUSES,
  SEED_MAP_CAMPAIGNS,
  SEED_ORGANIZATIONS,
  SEED_PETS,
} from '../../data/seedTehuacan';
import {
  buildVoucherPledge,
  createInitialDemoState,
  demoStoreReducer,
  selectPublicGeoOrganizations,
} from '../../state/demoStore';
import { buildGoogleCalendarUrl, buildIcsContent } from '../calendarAndPdf';
import { buildInstagramCopy, buildLocalHashtags } from '../hashtagsAndCopy';
import {
  computeLocalityCoverageGaps,
  matchPetToLifestyle,
  sortPetsForFairDiscovery,
} from '../matching';

describe('Anti-Age-Bias Discovery & Matching (ADR-005)', () => {
  it('places seniors and adults ahead of young pets by default without mutating input', () => {
    const originalFirstId = SEED_PETS[0].id;
    const ordered = sortPetsForFairDiscovery(SEED_PETS, new Date('2026-12-12T18:00:00Z'));
    expect(ordered[0].lifeStage).toBe('senior');
    expect(ordered[ordered.length - 1].lifeStage).toBe('young');
    expect(SEED_PETS[0].id).toBe(originalFirstId);
  });

  it('recommends calm adult/senior pets for adopters working 8+ hours away', () => {
    const results = matchPetToLifestyle(
      {
        housing: 'apartment',
        hoursAway: 'high_8_plus',
        energyDesired: 'calm',
        hasKidsOrPets: 'none',
        experience: 'first_time',
      },
      SEED_PETS,
    );

    expect(results[0].pet.lifeStage).not.toBe('young');
    expect(results[0].adultRecommendationNote).toBeTruthy();
    expect(results[0].reasons.length).toBeGreaterThanOrEqual(2);
  });
});

describe('Hashtags & Copy Hygiene (FR-17)', () => {
  it('never leaks #gatitosenadopcion into dog posts', () => {
    const dogTags = buildLocalHashtags('dog', true);
    expect(dogTags.length).toBe(5);
    expect(dogTags.join(' ').toLowerCase()).not.toContain('gatito');

    const dogCopy = buildInstagramCopy(SEED_PETS[0]);
    expect(dogCopy.toLowerCase()).not.toContain('gatitosenadopcion');
  });

  it('uses feline tags for cat posts', () => {
    const catTags = buildLocalHashtags('cat', false);
    expect(catTags.length).toBe(5);
    expect(catTags).toContain('#GatitosEnAdopcion');
  });
});

describe('Tehuacán Map Coverage & Shelter Privacy (ADR-008, ADR-009)', () => {
  it('detects juntas auxiliares with >180 days without a campaign', () => {
    const coverage = computeLocalityCoverageGaps(SEED_MAP_CAMPAIGNS, new Date('2026-12-12T18:00:00Z'));
    const coapan = coverage.find((c) => c.localityName === 'Santa María Coapan');
    const sanNicolas = coverage.find((c) => c.localityName === 'San Nicolás Tetitzintla');

    expect(coapan?.needsAttention).toBe(true);
    expect(sanNicolas?.needsAttention).toBe(false);
  });

  it('never exposes exact street addresses or map coordinates on shelter records', () => {
    const shelters = SEED_ORGANIZATIONS.filter((o) => o.orgType === 'shelter');
    expect(shelters.length).toBeGreaterThan(0);
    for (const shelter of shelters) {
      expect(shelter.publicAddress).toBeUndefined();
      expect(shelter.publicLat).toBeUndefined();
      expect(shelter.publicLng).toBeUndefined();
    }

    // Mechanical selector invariant: even if a shelter erroneously carried lat/lng, selector excludes it
    const polluted = [
      ...SEED_ORGANIZATIONS,
      { ...shelters[0], id: 999, publicLat: 18.46, publicLng: -97.39 },
    ];
    const geoVisible = selectPublicGeoOrganizations(polluted);
    expect(geoVisible.some((o) => o.orgType === 'shelter')).toBe(false);
  });
});

describe('Pure DemoStore Reducer & Mechanical Invariants (Lauren Tan / ADR-003)', () => {
  it('enforces two-state voucher verification atomically through discriminated actions', () => {
    const initial = createInitialDemoState();
    const targetCause = initial.causes[0];
    const pledge = buildVoucherPledge(initial, { causeId: targetCause.id, amountMxn: 200 });

    const declared = demoStoreReducer(initial, { type: 'declare_voucher', pledge });
    expect(declared.pledges).toHaveLength(1);
    expect(declared.causes.find((c) => c.id === targetCause.id)?.coveredAmountMxn).toBe(
      targetCause.coveredAmountMxn,
    );
    expect(declared.ally.verifiedAmountMxn).toBe(initial.ally.verifiedAmountMxn);

    const verified = demoStoreReducer(declared, {
      type: 'verify_voucher',
      pledgeId: pledge.id,
      nowIso: '2026-12-13T12:00:00Z',
    });
    expect(verified.causes.find((c) => c.id === targetCause.id)?.coveredAmountMxn).toBe(
      targetCause.coveredAmountMxn + 200,
    );
    expect(verified.ally.verifiedAmountMxn).toBe(initial.ally.verifiedAmountMxn + 200);
    expect(verified.ally.badges).toContain('Pro-Esterilización');

    // Idempotence: verifying an already-verified pledge is a no-op
    const doubleVerified = demoStoreReducer(verified, {
      type: 'verify_voucher',
      pledgeId: pledge.id,
      nowIso: '2026-12-13T12:05:00Z',
    });
    expect(doubleVerified.ally.verifiedAmountMxn).toBe(verified.ally.verifiedAmountMxn);
  });

  it('guards shelter capacity updates so non-shelter organizations cannot be mutated', () => {
    const initial = createInitialDemoState();
    const publicFacility = initial.organizations.find((o) => o.orgType === 'public_facility')!;
    const shelter = initial.organizations.find((o) => o.orgType === 'shelter')!;

    const afterPublicAttempt = demoStoreReducer(initial, {
      type: 'update_shelter_capacity',
      orgId: publicFacility.id,
      capacityStatus: 'green',
    });
    expect(
      afterPublicAttempt.organizations.find((o) => o.id === publicFacility.id)?.capacityStatus,
    ).toBe('na');

    const afterShelterUpdate = demoStoreReducer(initial, {
      type: 'update_shelter_capacity',
      orgId: shelter.id,
      capacityStatus: 'green',
    });
    expect(afterShelterUpdate.organizations.find((o) => o.id === shelter.id)?.capacityStatus).toBe(
      'green',
    );
  });

  it('guarantees zero-custody funding channels across all causes', () => {
    const allowed = new Set(['vet_voucher', 'in_kind_store', 'authorized_ac']);
    for (const cause of SEED_FUNDING_CAUSES) {
      expect(allowed.has(cause.fundingChannel)).toBe(true);
    }
  });

  it('awards Team Adultos and Altavoz badges when sharing adult pets', () => {
    let current = createInitialDemoState();
    const adultPet = current.pets.find((p) => p.lifeStage === 'adult')!;
    for (let i = 0; i < 4; i++) {
      current = demoStoreReducer(current, { type: 'record_card_shared', petId: adultPet.id });
    }
    expect(current.ally.badges).toContain('Altavoz de Tehuacán');
    expect(current.ally.badges).toContain('Team Adultos');
  });

  it('preserves legacy helper compatibility for two-state voucher verification', () => {
    const initial = loadDemoState();
    const targetCause = initial.causes[0];
    const { state: afterDeclare, pledge } = declareVoucherInState(initial, {
      causeId: targetCause.id,
      amountMxn: 150,
      allyHandle: initial.ally.handle,
    });
    expect(pledge.proofStatus).toBe('declared');
    const afterVerify = verifyVoucherInState(afterDeclare, pledge.id);
    expect(afterVerify.ally.verifiedAmountMxn).toBe(initial.ally.verifiedAmountMxn + 150);
  });
});

describe('Dual WebView-Safe Calendar Reminders (ADR-010)', () => {
  it('builds both a direct Google Calendar URL and valid RFC 5545 ICS content', () => {
    const input = {
      title: 'Jornada de Esterilización — Los Bungalows',
      description: 'Ayuno de 8 a 12 h y cobija limpia.',
      location: 'Tehuacán, Puebla',
      startsAtIso: '2026-12-19T14:30:00Z',
    };

    const gcal = buildGoogleCalendarUrl(input);
    expect(gcal).toContain('https://calendar.google.com/calendar/render?');
    expect(gcal).toContain('action=TEMPLATE');

    const ics = buildIcsContent(input);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('END:VCALENDAR');
  });
});
