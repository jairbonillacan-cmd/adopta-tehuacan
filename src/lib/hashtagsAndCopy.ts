import type { Pet, PetSpecies } from '../types/domain';

/**
 * Garantiza 5 hashtags locales precisos según especie (FR-17).
 * Nunca mezcla #gatitosenadopcion en publicaciones de perros ni viceversa.
 */
export function buildLocalHashtags(species: PetSpecies, isAdult: boolean): string[] {
  const base = ['#AdoptaTehuacan', '#AdoptaNoCompres', '#AdopcionResponsable', '#TehuacanPuebla'];
  if (species === 'dog') {
    return isAdult
      ? ['#AdoptaUnAdulto', '#PerritosEnAdopcion', ...base.slice(0, 3)]
      : ['#PerritosEnAdopcion', ...base];
  }
  return isAdult
    ? ['#AdoptaUnGatoAdulto', '#GatitosEnAdopcion', ...base.slice(0, 3)]
    : ['#GatitosEnAdopcion', ...base];
}

export function buildInstagramCopy(pet: Pick<Pet, 'name' | 'species' | 'sex' | 'lifeStage' | 'isBondedPair' | 'isSterilized' | 'story' | 'publicZone' | 'adultSuperpowers'>): string {
  const headline = pet.isBondedPair ? 'BUSCAMOS UN HOGAR JUNTOS' : 'BUSCO UN HOGAR EN TEHUACÁN';
  const tags = buildLocalHashtags(pet.species, pet.lifeStage !== 'young').join(' ');
  const superpowerLine =
    pet.adultSuperpowers.length > 0 ? `Lo mejor de mí: ${pet.adultSuperpowers.slice(0, 2).join(' · ')}.` : '';
  const sterilizedLine = pet.isSterilized ? 'Ya estoy esterilizado y listo para llegar a casa.' : 'Se entrega con compromiso de esterilización.';

  return [
    `${headline} — Soy ${pet.name}`,
    '',
    pet.story,
    superpowerLine,
    sterilizedLine,
    `Zona: ${pet.publicZone}, Tehuacán.`,
    '',
    'Si te interesa adoptarme, toca el enlace en nuestra bio para llenar la pre-solicitud en 1 minuto o escríbenos por DM.',
    'Y si hoy no puedes adoptar, envíale esta publicación a alguien en Tehuacán que busque un compañero tranquilo. Un simple compartido puede cambiar una vida.',
    '',
    tags,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildPetShareUrl(petSlug: string, refHandle?: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://adopta-tehuacan.jairbonillacan.workers.dev';
  const params = new URLSearchParams({ pet: petSlug });
  const cleanRef = refHandle?.replace(/^@+/, '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 32);
  if (cleanRef) {
    params.set('ref', cleanRef);
  }
  return `${origin}/?${params.toString()}`;
}

export function buildFacebookGroupCopy(
  pet: Pick<Pet, 'name' | 'species' | 'lifeStage' | 'isBondedPair' | 'isSterilized' | 'isVaccinated' | 'story' | 'publicZone' | 'slug'>,
  refHandle?: string,
): string {
  const speciesWord = pet.species === 'dog' ? 'Perrito/a' : 'Gatito/a';
  const link = buildPetShareUrl(pet.slug, refHandle);

  return [
    `EN ADOPCIÓN RESPONSABLE EN TEHUACÁN — ${pet.name.toUpperCase()} (${speciesWord})`,
    `Zona: ${pet.publicZone} · ${pet.isSterilized ? 'Ya esterilizado' : 'Compromiso de esterilización'} · ${pet.isVaccinated ? 'Vacunado' : 'Salud revisada'}`,
    '',
    pet.story,
    '',
    'Requisitos: mostrar INE y comprobante al responsable en la entrega, espacio y tiempo, vacunas al día y seguimiento con fotos. No cobramos por adoptar.',
    `Ver ficha completa y postularse: ${link}`,
  ].join('\n');
}

export function buildShortReelScript(pet: Pick<Pet, 'name' | 'species' | 'lifeStage' | 'adultSuperpowers' | 'publicZone'>): string[] {
  const hook =
    pet.lifeStage !== 'young'
      ? `0–3 s (Gancho): Grabación a la altura de los ojos de ${pet.name} con luz natural de frente. Texto: "Lleva esperando hogar en Tehuacán y ya sabe portarse increíble en casa".`
      : `0–3 s (Gancho): Plano cercano jugando con luz natural. Texto: "${pet.name} busca una familia paciente en Tehuacán".`;
  const middle = `3–8 s (Prueba real): Muestra su rutina tranquila en patio o sala. Texto: "${pet.adultSuperpowers[0] ?? 'Cariñoso y listo para familia'}".`;
  const cta = `8–12 s (Envío DM): Texto final: "¿Conoces a alguien en ${pet.publicZone} o Tehuacán que necesite este compañero? Envíale este video".`;
  return [hook, middle, cta];
}
