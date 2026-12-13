# ADR-001: Frontend PWA y Despliegue en Cloudflare Workers con Static Assets

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0 – F3
* **Requisitos PRD:** `NFR-01`, `NFR-02`, `NFR-08`, `NFR-09`

## Contexto
Más del 85% del tráfico provendrá de navegadores embebidos dentro de Instagram, Facebook y WhatsApp en teléfonos móviles en Tehuacán. El proyecto requiere costo base MXN 0/mes, tolerancia a picos virales y capacidad para añadir endpoints ligeros (`/api/ref`, `/api/studio/assist`) en el mismo despliegue.

## Opciones Consideradas
1. **React + TypeScript + Vite + Tailwind CSS (PWA) en Cloudflare Workers con Static Assets (`@cloudflare/vite-plugin` + `wrangler.jsonc`)** *(Elegida)*.
2. **Next.js SSR en Vercel / OpenNext:** Sobrecarga de SSR y cuotas estrictas de bandwidth gratuito innecesarias para un catálogo local cacheable.
3. **Cloudflare Pages clásico:** Desaconsejado para aplicaciones nuevas frente a Workers Static Assets.
4. **App nativa iOS/Android:** Fricción de instalación fatal desde el link de la bio de Instagram o grupos de Facebook.

## Decisión
* Construir SPA/PWA móvil-first en **React + TypeScript + Vite + Tailwind CSS**.
* Desplegar en **Cloudflare Workers con Static Assets** configurado vía `wrangler.jsonc`:
  * `compatibility_date`: fecha vigente (`2026-12-12`) y `"compatibility_flags": ["nodejs_compat"]`.
  * Observabilidad habilitada desde producción: `observability.enabled: true`, `observability.logs.enabled: true` y `observability.traces.enabled: true` con logs JSON estructurados.
  * Tipos de bindings generados con `wrangler types` y `satisfies ExportedHandler<Env>` (sin tipar `Env` manualmente ni usar `any`).
  * Validación en Workers con **Zod >= 4.5.0**, tareas asíncronas con `ctx.waitUntil(...)` (sin desestructurar `ctx`) y fuentes autoalojadas (`@fontsource/*`) compatibles con la CSP en [SECURITY_AND_TEST_PLAN.md](../architecture/SECURITY_AND_TEST_PLAN.md).
  * Secretos almacenados exclusivamente con **Wrangler secrets**.
  * Configurar placement cercano a Supabase cuando el Worker realice múltiples consultas secuenciales en F1+.
* Usar `100dvh`, `viewport-fit=cover`, etiquetas Open Graph para previsualizaciones en Facebook/WhatsApp y `manifest.webmanifest`.

## Consecuencias
* **Positivas:** Ancho de banda estático gratuito e ilimitado; hasta 100,000 invocaciones dinámicas/día; arquitectura unificada F0 → F3.
* **Mitigaciones:** El plan gratuito limita CPU a 10 ms por petición en Workers → todo render de imágenes (Canvas) y compresión WebP corre en el navegador cliente.
