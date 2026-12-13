# Modelo de Seguridad (STRIDE), CSP y Plan de Verificación Técnica

Aplica a **Adopta una Mascotita · Tehuacán** (Fase 0 → Fase 3), alineado con `ADR-001` a `ADR-010`.

---

## 1. Modelo de Amenazas (STRIDE-Lite)

| Amenaza | Vector Real en Tehuacán | Mitigación Arquitectónica Obligatoria |
| :--- | :--- | :--- |
| **Spoofing (Suplantación)** | Estafadores haciéndose pasar por `@adoptaunamascotita_th` pidiendo anticipos o "envíos" en Facebook/WhatsApp. | Sello Anti-Estafas fijo en cada ficha y fondo (*"Nunca cobramos por adoptar ni pedimos depósitos a cuentas personales"*), folios verificables en veterinarias aliadas y Open Graph desde dominio oficial. |
| **Tampering (Manipulación)** | Trolls o bots declarando vales falsos para inflar `covered_amount_mxn` o llenar artificialmente metas; alteración de parámetros `?ref=`. | Trigger SQL `private.sync_verified_voucher_totals()` ignora `proof_status = 'declared'`; solo clínica/admin verificados actualizan totales. `POST /api/ref` valida formato estricto (Zod >= 4.5.0) y deduplica por sesión. |
| **Repudiation (Desconocimiento)** | Disputas de adopción sobre esterilización o abandono posterior. | **Carta Compromiso PDF Puebla** con los 5 requisitos reales + 4 cláusulas (interior/no azotea, esterilización 5.º–8.º mes, devolución obligatoria, aviso 24–72 h) firmada físicamente con validación directa de INE. |
| **Information Disclosure (Fuga de Datos)** | Exposición de INE, teléfonos de hogares temporales o direcciones exactas de refugios (provocando abandonos en puerta). | Zero-INE Storage (`ADR-004`), constraint SQL `organizations_no_shelter_exact_geo`, separación de `organization_private_contacts` y vista segura `public.public_allies_board` respetando `visibility_mode`. |
| **Denial of Service / Spam** | Bots inundando formularios de `Dar en adopción` o `Pre-solicitud`, o picos virales agotando cuotas de Gemini/Supabase. | **Cloudflare Turnstile** con `siteverify` (`success`, `action`, `hostname`), límites de tamaño de payload en Workers (sin `request.text()` ilimitado), fallback determinístico local cuando Gemini devuelve `429` y ancho de banda estático ilimitado en Workers Static Assets. |
| **Elevation of Privilege** | Acceso no autorizado al Estudio Express o aprobación de vales/mascotas. | RLS forzado en 100% de tablas Supabase con `(select auth.uid())`, helpers `private.is_hub_admin()` / `private.is_org_member()` en esquema no expuesto con `REVOKE EXECUTE` de roles públicos. |

---

## 2. Política de Seguridad de Contenidos (CSP) Recomendada

Compatible con **React + Vite**, **MapLibre GL JS (WebGL Workers)**, **OpenFreeMap**, **Supabase** y **Cloudflare Turnstile**:

```http
Content-Security-Policy:
  default-src 'self';
  script-src 'self' https://challenges.cloudflare.com;
  worker-src 'self' blob:;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob: https://*.supabase.co https://tiles.openfreemap.org https://*.r2.dev;
  connect-src 'self' https://*.supabase.co https://tiles.openfreemap.org https://challenges.cloudflare.com;
  font-src 'self' data:;
  frame-src https://challenges.cloudflare.com;
  object-src 'none';
  base-uri 'self';
  frame-ancestors 'none';
```

*(Nota: si se incrustan fuentes externas en Fase 0, preferir `@fontsource/*` autoalojado en `self` para eliminar peticiones de terceros, acelerar 4G móvil y endurecer la CSP.)*

---

## 3. Estándares de Código para Cloudflare Workers (`ADR-001` / `ADR-007`)
* Configuración en `wrangler.jsonc` con `compatibility_date` vigente (`2026-12-12`) y `"compatibility_flags": ["nodejs_compat"]`.
* Observabilidad activa: `observability.enabled: true`, `observability.logs.enabled: true`, `observability.traces.enabled: true` (`head_sampling_rate`), logs en `JSON.stringify({...})`.
* `export default { ... } satisfies ExportedHandler<Env>;` con `Env` generado exclusivamente vía `wrangler types`.
* Zod `>= 4.5.0` para validación de entrada en Workers; `ctx.waitUntil(...)` (sin desestructurar `ctx`) para registro asíncrono de `?ref=`; `crypto.randomUUID()` para folios.

---

## 4. Matriz de Pruebas y Verificación por Fase

| Nivel de Prueba | Qué Verifica | Herramienta | Gate Obligatorio |
| :--- | :--- | :--- | :--- |
| **Unitarias de Dominio** | Invariantes anti-sesgo de edad en `matchPetToLifestyle()`, sanitización de hashtags (cero `#gatitosenadopcion` en perros), cálculo de brechas > 180 días en el Mapa, generador de enlaces Google Calendar y `.ics`. | Vitest | Fase 0+ |
| **Canvas y WebView Fallback** | Render PNG 1080×1920 y 1080×1080 sin taint CORS, presencia de `<img src="data:image/png;base64,...">` con `-webkit-touch-callout: default` cuando no hay `navigator.share`. | Vitest + Playwright | Fase 0+ |
| **UX Móvil y Resiliencia** | Viewport 375×812 (iPhone SE / Android gama media), autosave de borradores tras recarga, cero filtros de edad visibles en DOM, contraste WCAG 2.1 AA, teclado accesible. | Playwright + axe-core | Fase 0+ |
| **Rendimiento (CWV)** | Bundle inicial < 220 KB gzip (verificando que `maplibre-gl` vive en chunk diferido), LCP < 2.5 s, INP < 200 ms, CLS < 0.05 en 4G móvil. | Vite Bundle Analyzer + Lighthouse | Fase 0+ |
| **Seguridad RLS y Triggers** | `anon` no puede leer `organization_private_contacts`, `adoption_inquiries` ni `foster_applications`; `declared` no mueve `covered_amount_mxn`; `shelter` rechaza inserción con `public_lat`. | pgTAP / Supabase SQL Test Script | Fase 1 (antes de Go-Live) |
| **Open Graph y Turnstile** | `User-Agent: facebookexternalhit` recibe `og:image` real de la mascota; `POST` sin token Turnstile válido devuelve `403`. | Vitest (`@cloudflare/vitest-pool-workers`) + Meta Sharing Debugger | Fase 1 |
