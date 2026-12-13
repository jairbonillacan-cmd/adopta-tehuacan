# ADR-008: Gobernanza Multi-Actor, Privacidad de Refugios y Feature Flags por Fase

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0 – F3
* **Requisitos PRD:** `FR-10`, `FR-12`, `FR-13`, `NFR-07`

## Contexto
El Hub integrará gradualmente refugios, hogares temporales, veterinarias, negocios patrocinadores, universidades (ej. UTT *Protegiendo Huellas*), asociaciones civiles (TAC, EDA) e información pública del Centro de Bienestar Animal (Los Bungalows). Se debe evitar aparentar convenios inexistentes, proteger a los refugios contra abandonos y controlar el despliegue escalonado sin mantener ramas divergentes.

## Opciones Consideradas
1. **Modelo unificado `organizations` con `verification_status` + Semáforo de Cupo + Feature Flags por Fase** *(Elegida)*.
2. **Aplicaciones separadas para Demo y Producción:** Rechazada por duplicación y retrabajo.

## Decisión
* **Etiquetado ético obligatorio (`verification_status`):**
  * `public_directory`: Servicios e información pública ciudadana (Centro de Bienestar Animal Los Bungalows, IBA Puebla, guía de denuncia).
  * `open_invite`: Espacio demostrativo o invitación abierta para sumarse al Hub.
  * `verified_partner`: Aliado que confirmó formalmente su participación.
* **Protección física de refugios:** Separar `public_zone` (visible) de `organization_private_contacts` (RLS exclusivo admin). Al estar `capacity_status === 'red'`, la UI reemplaza obligatoriamente el CTA de ingreso por *"Apadrinar alimento / Adoptar residente"*.
* **Feature Flags (`src/config/features.ts`):** `FF_DEMO_BANNER`, `FF_FUNDS_LIVE`, `FF_SHELTER_SELF_SERVICE`, `FF_GEMINI_STUDIO_ASSIST`, `FF_POST_ADOPTION_PASSPORT` controlados por entorno/fase.

## Consecuencias
* **Positivas:** Una sola base de código soporta F0 (Demo Pitch), F1 (MVP enfocado), F2 (Red y Fondos) y F3 (Ecosistema completo) con máxima integridad ética y seguridad física para los refugios.
* **Mitigaciones:** Revisar y retirar flags ya consolidados al aprobar cada Gate de fase.
