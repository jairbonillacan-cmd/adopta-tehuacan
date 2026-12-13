# ADR-010: Prueba Social Opt-In (3 Niveles), Open Graph Dinámico (`HTMLRewriter`) y Retención Cliente

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0 – F3
* **Requisitos PRD:** `FR-14`, `FR-21`, `FR-25`, `NFR-01`, `NFR-05`

## Contexto
Se identificaron tres multiplicadores clave de impacto y retención:
1. Mostrar contribuciones reales activa la prueba social positiva y atrae más apoyos, pero obligar visibilidad pública espanta a colaboradores discretos o con micro-aportes.
2. En una SPA, compartir `/m/:slug` en WhatsApp o Grupos de Facebook muestra una vista previa genérica si no se inyectan meta tags Open Graph por mascota.
3. Ofrecer utilidades prácticas (Carta Compromiso PDF y recordatorio de vacunas `.ics`) retiene a la comunidad todo el año.

## Opciones Consideradas
1. **Selector Opt-In de 3 niveles + Cloudflare Workers `HTMLRewriter` para OG dinámicos + Utilidades 100% cliente (PDF / `.ics`)** *(Elegida)*.
2. **Ranking público obligatorio por monto:** Rechazada porque desincentiva micro-aportes y aliena donadores discretos.
3. **Migrar toda la app a SSR completo solo por OG tags:** Rechazada por sobrecosto frente a `HTMLRewriter` en el Worker existente.

## Decisión
* **Prueba Social Opt-In (`allies.visibility_mode`):** Tres modos configurables en 1 clic — `impact_only` (default), `impact_and_amount` (opt-in voluntario mostrando total en vales/especie) y `anonymous`. Prohibida la prueba social negativa.
* **Open Graph Dinámico con `HTMLRewriter` (Fase 1+):** El Cloudflare Worker intercepta rutas `/m/:slug` y `/causa/:slug` cuando detecta crawlers sociales (`facebookexternalhit`, `WhatsApp`, `Twitterbot`, `TelegramBot`), obtiene metadatos públicos de la ficha y reescribe `og:title`, `og:description`, `og:image` y `og:url` sobre `env.ASSETS.fetch(...)`. Se documenta regla WAF para no bloquear estos crawlers con Bot Fight Mode.
* **Utilidades cliente (MXN 0, cero PII en servidor y compatibles con WebView):** Generación local de **Carta Compromiso de Adopción Puebla (PDF)** con los 5 requisitos reales de `@adoptaunamascotita_th` + 4 cláusulas clave válidas en Puebla (interior/no azotea/amarre/cría + placa, esterilización en cachorros 5.º–8.º mes con nota <= 15 días, devolución obligatoria al rescatista por fuerza mayor, aviso 24–72 h); y **recordatorios de calendario duales** (**Google Calendar** por enlace HTTPS directo para WebViews IG/FB + **`.ics`** para Apple/Outlook).

## Consecuencias
* **Positivas:** Optimiza tanto a colaboradores motivados por reconocimiento como a los discretos; multiplica clics en WhatsApp y grupos de Facebook al mostrar la foto real de cada mascota; retiene a tutores de Tehuacán los 365 días del año.
* **Mitigaciones:** Versionar URLs de imagen al actualizar fotos y validar previsualizaciones con Meta Sharing Debugger en el lanzamiento de Fase 1.
