import type { DemoStoreState } from './localDemoRepository';
import { createInitialDemoState } from '../state/demoStore';

/**
 * Fixtures adversariales realistas (break-ui skill) cargables únicamente en desarrollo
 * vía `?data=worst | empty | one` para probar nombres largos, imágenes rotas, singularización y listas vacías.
 * Nunca se incluye en producción (tree-shaken vía `import.meta.env.DEV`).
 */
export function loadDevStressFixture(mode: string): DemoStoreState | null {
  const base = createInitialDemoState();
  if (mode === 'empty') {
    return {
      ...base,
      pets: base.pets.map((p) => ({ ...p, status: 'adopted' as const })),
      vaccineCard: [],
    };
  }
  if (mode === 'one') {
    return {
      ...base,
      pets: [
        {
          ...base.pets[0],
          listedAt: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(), // 1 día exacto (pluralización)
        },
      ],
      causes: [base.causes[0]],
    };
  }
  if (mode === 'worst') {
    const remainingPets = base.pets.filter((p) => p.id !== 104 && p.id !== 102);
    return {
      ...base,
      pets: [
        {
          ...base.pets[3],
          id: 901,
          slug: 'don-maximiliano-guadalupe',
          name: 'Don Maximiliano Guadalupe de la Concepción',
          publicZone: 'San Cristóbal Tepeteopan — Sección Norte Ampliación',
          sourceLabel: 'Hogar temporal comunitario verificado · San Cristóbal Tepeteopan',
          photoUrl: '/pets/no-existe-imagen-rota.jpg', // Prueba respaldo visual cálido
          adultSuperpowers: [
            'Súper tranquilo con personas mayores y departamentos con escaleras angostas',
            'Ya esterilizado, desparasitado y con valoración geriátrica preventiva',
          ],
          listedAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(), // 1 día esperando
        },
        {
          ...base.pets[1],
          name: 'Jo',
          ageDisplay: '4 años',
          adultSuperpowers: [],
        },
        ...remainingPets,
      ],
      ally: {
        ...base.ally,
        displayName: 'Alejandra Guadalupe Villaseñor-Montemayor',
        handle: 'alejandra_villasenor_tehuacan_mx',
        visibilityMode: 'impact_and_amount',
        sharesCount: 1284,
        verifiedVouchersCount: 47,
        verifiedAmountMxn: 14850,
      },
      refVisits: {
        alejandra_villasenor_tehuacan_mx: 9421,
      },
    };
  }
  return null;
}
