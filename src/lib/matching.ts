import { TEHUACAN_LOCALITIES } from '../data/seedTehuacan';
import type {
  LocalityCoverage,
  MapCampaign,
  MatchQuizAnswers,
  MatchResult,
  Pet,
} from '../types/domain';

export function getDaysWaiting(listedAt: string, now: Date = new Date()): number {
  const diffMs = now.getTime() - new Date(listedAt).getTime();
  return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

/**
 * Ordenamiento justo anti-sesgo de edad (ADR-005):
 * Prioriza adultos/seniors y mascotas con mayor tiempo en espera arriba del catálogo.
 */
export function sortPetsForFairDiscovery(pets: Pet[], now: Date = new Date()): Pet[] {
  return pets.toSorted((a, b) => {
    const aPriority = a.lifeStage === 'senior' ? 3 : a.lifeStage === 'adult' ? 2 : 1;
    const bPriority = b.lifeStage === 'senior' ? 3 : b.lifeStage === 'adult' ? 2 : 1;

    if (aPriority !== bPriority) {
      return bPriority - aPriority;
    }
    return getDaysWaiting(b.listedAt, now) - getDaysWaiting(a.listedAt, now);
  });
}

export function getPriorityWaitingPets(pets: Pet[], now: Date = new Date()): Pet[] {
  return sortPetsForFairDiscovery(
    pets.filter(
      (p) =>
        p.status === 'available' &&
        (p.lifeStage === 'adult' || p.lifeStage === 'senior' || getDaysWaiting(p.listedAt, now) >= 14),
    ),
    now,
  );
}

/**
 * Motor determinístico de compatibilidad por rutina (ADR-005).
 * Sin filtros de edad: evalúa ritmo de vida real y explica con empatía por qué un adulto encaja mejor.
 */
export function matchPetToLifestyle(answers: MatchQuizAnswers, pets: Pet[]): MatchResult[] {
  const available = pets.filter((p) => p.status === 'available');

  const scored: MatchResult[] = available.map((pet) => {
    let score = 52;
    const reasons: string[] = [];
    let adultRecommendationNote: string | undefined;

    // 1. Horas fuera de casa (clave para redirigir con empatía hacia adultos)
    if (answers.hoursAway === 'high_8_plus') {
      if (pet.lifeStage === 'adult' || pet.lifeStage === 'senior') {
        score += 22;
        reasons.push('Por su madurez tolera mejor jornadas laborales sin ansiedad destructora');
        adultRecommendationNote =
          'Con jornadas de más de 8 h fuera, un cachorro exigiría entrenamiento cada 2–3 h; una mascota adulta tranquila se adapta mucho mejor a tu ritmo.';
      } else {
        score -= 18;
      }
      if (pet.isBondedPair) {
        score += 10;
        reasons.push('Al ser pareja inseparable, se acompañan entre sí mientras trabajas');
      }
    } else if (answers.hoursAway === 'medium_4_7') {
      if (pet.lifeStage !== 'young') {
        score += 12;
        reasons.push('Se adapta fácilmente a horarios de oficina o escuela');
      } else {
        score += 2;
      }
    } else {
      score += 10;
      reasons.push('Tu disponibilidad en casa facilita una adaptación rápida');
    }

    // 2. Vivienda
    if (answers.housing === 'apartment') {
      if (pet.vibeTags.includes('apto_depa')) {
        score += 16;
        reasons.push('Ideal para departamento y espacios interiores tranquilos');
      } else {
        score -= 6;
      }
    } else if (answers.housing === 'house_fenced') {
      score += 10;
      reasons.push('Casa con patio bardeado le da espacio seguro para estirarse y tomar el sol');
    } else {
      if (pet.species === 'cat' && pet.vibeTags.includes('apto_depa')) {
        score += 6;
        reasons.push('Es de interior y conviene mantener ventanas protegidas');
      } else {
        score -= 4;
      }
    }

    // 3. Nivel de energía deseado
    if (answers.energyDesired === 'calm') {
      if (pet.vibeTags.includes('tranquilo')) {
        score += 16;
        reasons.push('Tiene temperamento sereno y disfruta descansar contigo');
      } else {
        score -= 10;
      }
    } else if (answers.energyDesired === 'active') {
      if (pet.vibeTags.includes('paseador')) {
        score += 15;
        reasons.push('Disfruta caminar contigo y explorar parques de Tehuacán');
      } else if (pet.lifeStage === 'senior') {
        score -= 12;
      }
    } else {
      score += 8;
      reasons.push('Energía equilibrada entre paseos moderados y descanso en casa');
    }

    // 4. Convivencia
    if (answers.hasKidsOrPets === 'kids' || answers.hasKidsOrPets === 'both') {
      if (pet.vibeTags.includes('apto_ninos')) {
        score += 10;
        reasons.push('Noble y paciente para convivir en familia con niños');
      }
    }
    if (answers.hasKidsOrPets === 'pets' || answers.hasKidsOrPets === 'both') {
      if (pet.vibeTags.includes('apto_mascotas') || pet.isBondedPair) {
        score += 8;
        reasons.push('Acostumbrado a compartir hogar con otras mascotas');
      }
    }

    // 5. Experiencia previa
    if (answers.experience === 'first_time') {
      if (pet.isSterilized && pet.lifeStage !== 'young') {
        score += 10;
        reasons.push('Ya está esterilizado y con personalidad definida: gran primer compañero');
      }
    }

    const clamped = Math.max(45, Math.min(99, score));
    return {
      pet,
      score: clamped,
      reasons: reasons.slice(0, 3),
      adultRecommendationNote,
    };
  });

  return scored.sort((a, b) => b.score - a.score);
}

/**
 * Calcula cobertura histórica por junta auxiliar / municipio y detecta zonas > 180 días sin campaña (FR-22 / ADR-009).
 */
export function computeLocalityCoverageGaps(
  campaigns: MapCampaign[],
  now: Date = new Date(),
): LocalityCoverage[] {
  return TEHUACAN_LOCALITIES.map((loc) => {
    const matching = campaigns.filter((c) => c.localityName === loc.name);
    const completed = matching
      .filter((c) => c.status === 'completed')
      .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
    const upcomingCount = matching.filter((c) => c.status === 'upcoming').length;

    const latest = completed[0] ?? null;
    const daysSinceLastCampaign = latest
      ? Math.max(0, Math.floor((now.getTime() - new Date(latest.startsAt).getTime()) / (1000 * 60 * 60 * 24)))
      : null;

    const totalPetsServed = completed.reduce((acc, item) => acc + (item.petsServedCount ?? 0), 0);
    const needsAttention =
      upcomingCount === 0 && (daysSinceLastCampaign === null || daysSinceLastCampaign > 180);

    return {
      localityName: loc.name,
      lat: loc.lat,
      lng: loc.lng,
      lastCampaignDate: latest ? latest.startsAt : null,
      daysSinceLastCampaign,
      needsAttention,
      totalPetsServed,
      upcomingCount,
    };
  });
}
