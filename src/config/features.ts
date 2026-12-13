export const FEATURES = {
  FF_DEMO_BANNER: true,
  FF_FUNDS_DEMO_INTERACTIVE: true,
  FF_SHELTER_SELF_SERVICE: true,
  FF_GEMINI_STUDIO_ASSIST: false,
  FF_POST_ADOPTION_PASSPORT: true,
} as const;

export function isResponsibleHolidaySeason(date: Date = new Date()): {
  active: boolean;
  seasonName: string;
} {
  const month = date.getMonth() + 1;
  const day = date.getDate();

  if (month === 12 || (month === 1 && day <= 15)) {
    return { active: true, seasonName: 'Navidad y Día de Reyes' };
  }
  if (month === 2 && day <= 16) {
    return { active: true, seasonName: 'San Valentín' };
  }
  return { active: false, seasonName: '' };
}

export const VIBE_LABELS: Record<string, string> = {
  tranquilo: 'Tranquilo / de casa',
  esterilizado: 'Ya esterilizado',
  apto_depa: 'Ideal para depa',
  pareja_junta: 'En adopción juntos',
  apto_ninos: 'Convive con niños',
  apto_mascotas: 'Convive con mascotas',
  paseador: 'Listo para paseos',
};
