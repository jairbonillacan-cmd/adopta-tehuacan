import { describe, expect, it } from 'vitest';
import { createInitialDemoState } from '../../state/demoStore';
import { SEED_PETS } from '../../data/seedTehuacan';
import { DEFAULT_APPEARANCE, sanitizeAppearance } from '../appearance';
import { buildAdoptionContractHtml, buildIcsContent } from '../calendarAndPdf';
import { buildFacebookGroupCopy, buildPetShareUrl } from '../hashtagsAndCopy';
import {
  formatCountLabel,
  formatDaysWaiting,
  formatMxn,
  formatRelativeDays,
  isSafeImageUrl,
  sanitizeAdoptionDraft,
  sanitizeDemoState,
  sanitizeRefHandle,
} from '../sanitize';

describe('Security & Sanitization Invariants', () => {
  it('blocks dangerous image URLs and permits only safe local/https/raster data URLs', () => {
    expect(isSafeImageUrl('/pets/canela.jpg')).toBe(true);
    expect(isSafeImageUrl('https://example.org/dog.webp')).toBe(true);
    expect(isSafeImageUrl('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
    expect(isSafeImageUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);

    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeImageUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafeImageUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeImageUrl('/pets/../../etc/passwd')).toBe(false);
    expect(isSafeImageUrl('http://insecure.example/dog.jpg')).toBe(false);
  });

  it('sanitizes corrupted or hostile localStorage state and strips shelter coordinates mechanically', () => {
    const fallback = createInitialDemoState();
    const shelter = fallback.organizations.find((o) => o.orgType === 'shelter')!;
    const poisoned = {
      pets: [
        {
          ...SEED_PETS[0],
          name: 'Canela\u0000\u0007',
          photoUrl: 'javascript:alert(1)',
        },
      ],
      organizations: [
        {
          ...shelter,
          publicAddress: 'Calle Secreta #123',
          publicLat: 18.46,
          publicLng: -97.39,
        },
      ],
      causes: [
        {
          ...fallback.causes[0],
          fundingChannel: 'personal_bank_account', // debe ser rechazado
        },
      ],
      ally: {
        ...fallback.ally,
        handle: '@@bad<script>handle!!',
        visibilityMode: 'invalid_mode',
        sharesCount: -50,
      },
    };

    const clean = sanitizeDemoState(poisoned, fallback);
    expect(clean.pets[0].photoUrl).toBe('/pets/canela.jpg');
    expect(clean.pets[0].name).toBe('Canela');
    expect(clean.organizations[0].publicAddress).toBeUndefined();
    expect(clean.organizations[0].publicLat).toBeUndefined();
    expect(clean.organizations[0].publicLng).toBeUndefined();
    expect(clean.causes).toEqual(fallback.causes);
    expect(clean.ally.visibilityMode).toBe(fallback.ally.visibilityMode);
    expect(clean.ally.sharesCount).toBe(0);
    expect(clean.ally.handle).not.toContain('<');
  });

  it('sanitizes adoption inquiry draft bounds and enums', () => {
    const fallback = {
      applicantName: '',
      contactChannel: 'whatsapp' as const,
      contactValue: '',
      housingType: 'house_fenced' as const,
      hoursAway: 6,
      householdAgreed: false,
      acceptedFiveRules: false,
      acceptedPrivacyNotice: false,
    };
    const cleaned = sanitizeAdoptionDraft(
      {
        applicantName: 'A'.repeat(200),
        contactChannel: 'sms',
        housingType: 'castle',
        hoursAway: 999,
      },
      fallback,
    );
    expect(cleaned.applicantName.length).toBe(80);
    expect(cleaned.contactChannel).toBe('whatsapp');
    expect(cleaned.housingType).toBe('house_fenced');
    expect(cleaned.hoursAway).toBe(18);
  });

  it('builds CSP-safe adoption contract HTML with zero inline scripts or onclick handlers and escapes XSS', () => {
    const html = buildAdoptionContractHtml(
      { ...SEED_PETS[0], name: 'Canela <img src=x onerror=alert(1)>' },
      '<script>alert(1)</script>',
    );
    expect(html).not.toContain('onclick=');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('properly escapes backslashes, commas, semicolons and newlines in RFC 5545 ICS', () => {
    const ics = buildIcsContent({
      title: 'Campaña \\ Centro; Tehuacán, Pue.\nGratis',
      description: 'Traer correa; ayuno, 8h',
      location: 'Tehuacán, Puebla',
      startsAtIso: 'invalid-date',
    });
    expect(ics).toContain('SUMMARY:Campaña \\\\ Centro\\; Tehuacán\\, Pue.\\nGratis');
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('END:VCALENDAR');
  });

  it('builds server-readable query-param deep links (never ?ref after #hash)', () => {
    const url = buildPetShareUrl('don-tito-sillon', '@andrea_th');
    expect(url).toContain('?pet=don-tito-sillon&ref=andrea_th');
    expect(url).not.toContain('#mascota=');

    const fbCopy = buildFacebookGroupCopy(SEED_PETS[3], '@andrea_th');
    expect(fbCopy).toContain('?pet=don-tito-sillon&ref=andrea_th');
  });
});

describe('Locale Formatting & Pluralization (break-ui)', () => {
  it('formats MXN, days waiting, relative days and singular/plural counts accurately', () => {
    expect(formatMxn(14850)).toBe('$14,850');
    expect(formatDaysWaiting(1)).toBe('1 día');
    expect(formatDaysWaiting(65)).toBe('65 días');
    expect(formatRelativeDays(0)).toBe('hoy');
    expect(formatRelativeDays(1)).toBe('hace 1 día');
    expect(formatRelativeDays(12)).toBe('hace 12 días');
    expect(formatCountLabel(1, 'compañero disponible', 'compañeros disponibles')).toBe(
      '1 compañero disponible',
    );
    expect(formatCountLabel(0, 'meta', 'metas')).toBe('0 metas');
    expect(sanitizeRefHandle('...')).toBeUndefined();
    expect(sanitizeRefHandle('@andrea_th')).toBe('andrea_th');
  });

  it('sanitizes persisted devand-ui appearance state safely against invalid values', () => {
    expect(DEFAULT_APPEARANCE).toEqual({ scheme: 'light', palette: 'ink', navStyle: 'tasks' });
    expect(sanitizeAppearance(null)).toEqual(DEFAULT_APPEARANCE);
    expect(
      sanitizeAppearance({ scheme: 'dark', palette: 'violet', navStyle: 'classic' }),
    ).toEqual({ scheme: 'dark', palette: 'violet', navStyle: 'classic' });
    expect(
      sanitizeAppearance({ scheme: 'neon', palette: 'xss', navStyle: 'floating' }),
    ).toEqual(DEFAULT_APPEARANCE);
  });

  it('keeps seed pet bios and matching copy free of slop clichés', () => {
    const bannedPatterns = [
      /etapa destructora/i,
      /ansiedad destructora/i,
      /puro coraz[oó]n/i,
      /conquista a todos/i,
      /portarse incre[ií]ble/i,
    ];
    for (const pet of SEED_PETS) {
      const combined = `${pet.story} ${pet.adultSuperpowers.join(' ')}`;
      for (const rx of bannedPatterns) {
        expect(combined).not.toMatch(rx);
      }
    }
  });
});
