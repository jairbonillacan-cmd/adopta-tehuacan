# ADR-002: Persistencia Desacoplada (`DataRepository`), Supabase Postgres y Media WebP/R2

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0 – F3
* **Requisitos PRD:** `NFR-04`, `NFR-08`, `NFR-10`

## Contexto
Se requiere lanzar una Demo completa e interactiva en Fase 0 sin infraestructura externa y migrar a producción real en Fase 1 sin reescribir la UI, soportando múltiples actores (admins, refugios, veterinarias, aliados) con aislamiento de datos privados.

## Opciones Consideradas
1. **Patrón `DataRepository` (`LocalDemoRepository` en F0 → `SupabaseRepository` en F1+ sobre Postgres + RLS + Auth, más compresión WebP cliente y Cloudflare R2 opcional)** *(Elegida)*.
2. **Google Sheets / Airtable:** Sin RLS real ni integridad relacional.
3. **Firebase / Firestore:** Menos natural para relaciones cruzadas (mascotas, refugios, vales, recibos, seguimientos) y restricciones SQL.

## Decisión
* **Capa de acceso desacoplada ([domain_contracts.ts](../architecture/domain_contracts.ts)):** La UI consume `DataRepository`; `VITE_DATA_MODE=demo|supabase` selecciona la implementación.
* **Estándares de Postgres / Supabase ([schema_blueprint.sql](../database/schema_blueprint.sql)):**
  * Llaves primarias `bigint generated always as identity primary key` + `slug text unique`; constraint `organizations_no_shelter_exact_geo`; trigger atómico `private.sync_verified_voucher_totals()`; vista `public.public_allies_board`.
  * Tipos: `text` con `check` constraints, `timestamptz`, `numeric(10,2)` y `boolean`.
  * Índices: B-tree en toda FK y columna RLS + índice **GIN** en `pets(vibe_tags)` + **índice parcial** en `pets(listed_at asc) WHERE status = 'available' AND moderation_status = 'approved'`.
  * **RLS habilitado en el 100% de tablas públicas**, usando siempre `(select auth.uid())` y funciones helper en esquema `private` (`security definer set search_path = ''`, verificación interna de `(select auth.uid())`, `revoke execute` de roles públicos).
* **Almacenamiento media:** Compresión WebP en navegador (máx. 1200 px, <= 250 KB) antes de subir a Supabase Storage (1 GB gratis) con ruta directa a **Cloudflare R2** (10 GB gratis, cero egress) al crecer.
* **Protección Anti-Spam (Fase 1+):** Formularios públicos de escritura (`adoption_inquiry`, `submit_pet`, `foster_apply`, `voucher_pledge`) protegidos con **Cloudflare Turnstile** y verificación server-side `siteverify` en el Worker (`success === true`, coincidencia de `action` y allowlist de `hostname` de producción).
* **Prevención de pausa Free Tier:** Cron ligero semanal en Cloudflare Workers sobre un endpoint público de salud para evitar la pausa de 7 días de Supabase Free Tier.

## Consecuencias
* **Positivas:** Migración F0 → F1 sin retrabajo de UI; aislamiento seguro de datos privados; costo base MXN 0/mes.
* **Mitigaciones:** Ejecutar pruebas automatizadas de políticas RLS por rol (`anon`, `authenticated`, `admin`) antes de abrir Fase 1.
