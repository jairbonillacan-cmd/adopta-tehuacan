# 🐾 Adopta una Mascotita · Tehuacán

**Hub Ciudadano de Adopción y Bienestar Animal para Tehuacán, Puebla y alrededores** — impulsado junto a [`@adoptaunamascotita_th`](https://www.instagram.com/adoptaunamascotita_th/).

> *"No necesitas adoptar para cambiar una vida. Un simple compartido puede cambiar una vida. ♡"*

* **Demo Interactiva Fase 0 en vivo (Cloudflare Workers):** [adopta-tehuacan.jairbonillacan.workers.dev](https://adopta-tehuacan.jairbonillacan.workers.dev)
* **Salud del Worker:** [`/api/health`](https://adopta-tehuacan.jairbonillacan.workers.dev/api/health)

Este repositorio contiene tanto la **aplicación web progresiva mobile-first de Fase 0** (React 19, TypeScript estricto, Tailwind v4, primitivas atómicas y motor de movimiento `devand-ui`, MapLibre GL JS + OpenFreeMap y Cloudflare Workers Static Assets) como la **propuesta integral, PRD v1.3, ADRs (`ADR-001`–`ADR-010`), esquema SQL/RLS y playbook de lanzamiento en Tehuacán**.

### Desarrollo local

```bash
pnpm install
pnpm dev          # Servidor local Vite + Cloudflare Worker en http://localhost:5173
pnpm test         # Suite unitaria Vitest (matching anti-sesgo, reducer puro, privacidad, vales, calendario)
pnpm build        # Verificación tsc -b + build cliente y Worker
pnpm cf:deploy    # Build + despliegue a Cloudflare Workers
```

---

## Principios Innegociables del Proyecto

1. **Cero filtros por edad:** Descubrimiento por estilo de vida y rutina, dando visibilidad prioritaria a mascotas adultas y parejas inseparables ([ADR-005](./docs/adr/ADR-005-anti-age-bias-discovery-matching.md)).
2. **Cero custodia de efectivo en cuentas personales (SAT):** Toda cooperación opera mediante vales directos verificados en veterinarias aliadas, apoyo en especie/acopio o canalización a A.C. formal ([ADR-003](./docs/adr/ADR-003-zero-custody-funding-sat-compliance.md)).
3. **Cero almacenamiento web de INE o comprobantes (LFPDPPP 2025 / SABG):** Privacidad por diseño; la validación documental ocurre directo con el rescatista/refugio responsable ([ADR-004](./docs/adr/ADR-004-privacy-by-design-lfpdppp-ine.md)).
4. **Cero direcciones exactas de refugios u hogares temporales:** Protección anti-abandono con ubicación solo por zona general y **Semáforo de Cupo 🟢🟡🔴** ([ADR-008](./docs/adr/ADR-008-multi-actor-hub-governance-feature-flags.md), [ADR-009](./docs/adr/ADR-009-interactive-map-tehuacan-openfreemap.md)).
5. **Cero fotos alteradas con IA generativa:** Tarjetas virales en HTML5 Canvas cliente (9:16 y 1:1) compatibles con WebViews de Instagram y Facebook, sin etiqueta `Contenido de IA` ([ADR-006](./docs/adr/ADR-006-client-canvas-cards-referral-attribution.md)).
6. **Costo operativo base MXN 0/mes e independencia apartidista:** PWA sobre Cloudflare Workers con Static Assets + Supabase Free Tier + OpenFreeMap ([ADR-001](./docs/adr/ADR-001-frontend-pwa-cloudflare-workers.md), [ADR-002](./docs/adr/ADR-002-data-adapter-supabase-postgres-r2.md)).

---

## Documentación del Proyecto (`v1.3`)

| Documento | Descripción |
| :--- | :--- |
| [**Propuesta Integral**](./docs/PROPUESTA_INTEGRAL.md) | Diagnóstico de Tehuacán, estrategia de plataforma + redes (IG/FB/WhatsApp), mapa de patrocinadores/veterinarias/eventos y blindaje legal. |
| [**PRD y MVP por Fases**](./docs/PRD.md) | 8 personas, 26 requisitos funcionales (`FR-01`–`FR-26`), 10 NFRs, reglas anti-alcance y matriz Fase 0 → Fase 3 con Gates de salida. |
| [**Architecture Decision Records (ADRs)**](./docs/adr/README.md) | 10 ADRs (`ADR-001` a `ADR-010`) cubriendo Workers Static Assets, Supabase/RLS, SAT, LFPDPPP 2025, Anti-Sesgo, Canvas WebView-safe, Gemini, Gobernanza, Mapa OpenFreeMap y Prueba Social Opt-In / OG dinámico. |
| [**Esquema SQL + RLS + Triggers**](./docs/database/schema_blueprint.sql) | DDL listo para Supabase Postgres (13 tablas con RLS, constraint anti-pin en refugios y trigger atómico anti-fraude en vales). |
| [**Contratos TypeScript de Dominio**](./docs/architecture/domain_contracts.ts) | Interfaces estrictas para el patrón `DataRepository` (`LocalDemoRepository` F0 → `SupabaseRepository` F1+). |
| [**Seguridad (STRIDE), CSP y Pruebas**](./docs/architecture/SECURITY_AND_TEST_PLAN.md) | Modelo de amenazas, Content-Security-Policy, estándares de Workers y matriz de verificación por Gate. |
| [**Playbook Go-To-Market Tehuacán**](./docs/GTM_PLAYBOOK_TEHUACAN.md) | Guion de pitch, cierre de veterinarias/empresas/refugios/universidades, plan anti-"Bus Factor" y calendario Dic 2026 – Mar 2027. |

---

## Hoja de Ruta por Fases

* **Fase 0 — Demo Interactiva (Semanas 1–2):** 5 módulos navegables sobre `LocalDemoRepository`, Mapa de Tehuacán y 12 juntas auxiliares, Prueba Social Opt-In, Triage de Urgencias y generador PNG real compatible con WebViews IG/FB.
* **Fase 1 — MVP Vivo ("Link en Bio" + Facebook) (Semanas 3–4):** Migración a Supabase (Postgres + RLS + Auth + Turnstile + WebP), Open Graph dinámico (`HTMLRewriter`), Estudio Express, Carta Compromiso PDF Puebla y publicación 1×2 vía Meta Business Suite.
* **Fase 2 — Red de Acogida, Veterinarias y Fondos (Semanas 5–8):** Vales Directos anti-fraude con 2–3 veterinarias aliadas, 3–5 Negocios Amigos, Refugios con Semáforo 🟢🟡🔴, *Pijamada con un Adulto* y piloto *Vaquita de Colonia*.
* **Fase 3 — Hub Completo Tehuacán (Semanas 9–12+):** Integración verificada de redes universitarias (UTT, BUAP, ITT, UVP), asociaciones civiles (TAC A.C., EDA), *Reto Croquetón* y Pasaporte Post-Adopción completo.

---

## Licencia

Distribuido bajo licencia [MIT](./LICENSE) como infraestructura cívica abierta para el bienestar animal en Tehuacán.
