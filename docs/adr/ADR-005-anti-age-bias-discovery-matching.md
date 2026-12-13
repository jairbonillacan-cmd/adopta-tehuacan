# ADR-005: Descubrimiento Anti-Sesgo de Edad y Emparejamiento Determinístico

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0 – F3
* **Requisitos PRD:** `FR-01`, `FR-02`, `FR-03`, `FR-04`

## Contexto
La psicología de refugios (ej. *ASPCA Meet Your Match*) y la experiencia práctica demuestran que los filtros por edad concentran casi todo el tráfico en cachorros y esconden a los perros y gatos adultos, aumentando también las devoluciones por incompatibilidad de rutina.

## Opciones Consideradas
1. **Facetas por Vibra/Rutina + Prioridad de Espera + Motor Determinístico en TypeScript** *(Elegida)*.
2. **Filtros clásicos por edad/raza:** Rechazada por reforzar la invisibilidad de adultos.
3. **Emparejamiento vía LLM en tiempo real:** Rechazada por latencia en 4G, cuotas y falta de auditabilidad.

## Decisión
* Prohibir filtros de edad en la UI y en el contrato de consultas públicas; filtrar únicamente por `species` y `vibe_tags` (`tranquilo`, `esterilizado`, `apto_depa`, `pareja_junta`, `apto_ninos`, `apto_mascotas`, `paseador`).
* Ordenamiento por defecto: bloque prioritario **"Llevan más tiempo esperando 🧡"** (`life_stage IN ('adult','senior')` y mayor `days_waiting`), seguido de intercalado equilibrado en el resto del catálogo.
* Función pura y testeable `matchPetToLifestyle(answers, pets)` en TypeScript que evalúa horas fuera de casa, espacio, actividad, convivencia y experiencia, otorgando bonificación explícita a adultos tranquilos y esterilizados cuando el adoptante trabaja largas jornadas, y devolviendo 2–3 `matchReasons` legibles.

## Consecuencias
* **Positivas:** 0 ms de latencia de red, 100% reproducible, testeable con pruebas unitarias y alineado con el impacto social del Hub.
* **Mitigaciones:** El Estudio Express guía el etiquetado de vibra con preguntas simples para evitar fichas mal clasificadas.
