# ADR-007: Límites Responsables de Gemini API (Privacidad, Costo y Fallback)

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F1 – F3
* **Requisitos PRD:** `FR-18`, `NFR-05`, `NFR-08`

## Contexto
Gemini API puede ahorrar tiempo a las administradoras redactando historias variadas, guiones de Reels de 10 s y bloques de hashtags correctos por especie. Sin embargo, el plan gratuito de Google AI Studio contempla que los prompts pueden revisarse para mejorar modelos y tiene cuotas estrictas por minuto/día.

## Opciones Consideradas
1. **Proxy autenticado en Cloudflare Worker (`POST /api/studio/assist`) exclusivo para atributos públicos del animal + Human-in-the-Loop + Fallback local determinístico** *(Elegida)*.
2. **Llamada directa desde navegador:** Rechazada por exposición de API key.
3. **Enviar formularios de adoptantes a Gemini Free Tier:** Rechazada por violar privacidad (LFPDPPP y condiciones de Free Tier).

## Decisión
* El Worker valida con esquema estricto únicamente campos públicos del animal (`species`, `name`, `sex`, `life_stage`, `vibe_tags`, `health_notes`, `is_bonded_pair`, `public_zone`), rechazando cualquier dato personal (PII).
* Clave guardada como **Wrangler secret**; acceso restringido a administradoras autenticadas con cuota diaria conservadora (modelos ligeros Flash/Hydrogen en Free Tier o Tier 1 desde USD 5 prepago si se requiere garantía contractual de no entrenamiento).
* Ante HTTP `429`, error de red o feature flag desactivado, el Estudio Express cae silenciosamente a plantillas determinísticas locales en español con hashtags correctos por especie.
* Toda salida es editable y requiere confirmación humana antes de publicar.

## Consecuencias
* **Positivas:** Cero fuga de PII, publicación nunca bloqueada por cuotas de IA y voz consistente con `@adoptaunamascotita_th`.
* **Mitigaciones:** System prompt acotado a tono cálido, sobrio y local de Tehuacán sin exageraciones ni clichés.
