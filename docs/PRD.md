# PRD — Adopta una Mascotita · Tehuacán (Hub Ciudadano de Adopción y Bienestar Animal)

| Campo | Valor |
| :--- | :--- |
| **Producto** | Adopta una Mascotita · Tehuacán (Hub Ciudadano Web PWA + Ecosistema IG/FB/WhatsApp) |
| **Aliado Semilla** | `@adoptaunamascotita_th` (Tehuacán, Puebla y alrededores) |
| **Versión / Estado** | v1.3 — PRD Endurecido (3 Iteraciones: UX Extremo, Triage Urgencias, SQL/Tests y GTM) |
| **Fecha** | 2026-12-12 |
| **Documentos Técnicos** | [ADRs](./adr/README.md) · [Esquema SQL](./database/schema_blueprint.sql) · [Contratos TS](./architecture/domain_contracts.ts) · [Seguridad y Pruebas](./architecture/SECURITY_AND_TEST_PLAN.md) · [Playbook GTM](./GTM_PLAYBOOK_TEHUACAN.md) |

---

## 1. Visión, Problema y Reglas Innegociables

### 1.1 Declaración del Problema
En Tehuacán, Puebla (>300,000 habitantes y hasta ~80,000 perros estimados en situación de calle según asociaciones locales como EDA), la adopción y el bienestar animal están fragmentados entre cuentas de Instagram, grupos desordenados de Facebook, rescatistas independientes saturados, clínicas veterinarias y el recién inaugurado Centro de Bienestar Animal (Los Bungalows, oct 2026).

`@adoptaunamascotita_th` relanzó con fuerza en noviembre de 2026 y tiene una identidad visual cálida y querida, pero enfrenta **cinco fricciones estructurales**:
1. **Sesgo contra mascotas adultas:** En un feed cronológico de Instagram o un catálogo con filtro por edad, los adultos esterilizados y parejas inseparables quedan sepultados detrás de cachorros.
2. **Saturación operativa por DM:** Sin catálogo vivo ni enlace en bio, responden cientos de *"¿aún disponible?"* y reciben solicitudes incompletas; además, la comunidad de Facebook y WhatsApp queda fuera si no tiene cuenta de Instagram.
3. **Barrera económica en hogares temporales y rescatistas:** Muchos ciudadanos darían hogar temporal si contaran con apoyo transparente para croquetas, vacunas y esterilización mientras la mascota encuentra hogar.
4. **Falta de puente con refugios, veterinarias, universidades y empresas:** Al no ser refugio físico, no tienen hoy un canal ordenado para conectar con refugios con cupo, clínicas veterinarias, voluntariados universitarios (como *Protegiendo Huellas UTT*) o empresas patrocinadoras locales.
5. **Difusión sin reconocimiento:** Piden *"si no puedes adoptar, ¡compárteme!"*, pero quien difunde en Instagram o Facebook no tiene herramientas rápidas ni crédito visible por su impacto.

### 1.2 Visión del Producto
Convertir la identidad y comunidad de **`@adoptaunamascotita_th`** en el **Hub Digital Ciudadano, Independiente y Apartidista de Adopción y Bienestar Animal de Tehuacán**: una Web App móvil-first (PWA) gratuita que conecta adopciones sin sesgo de edad, fondos transparentes de cero custodia, red de acogida y un motor viral de difusión en Instagram y Facebook.

### 1.3 Seis Reglas Innegociables (Guardrails)
1. **Cero filtros por edad:** Nunca exponer filtros tipo *"Cachorro / Adulto"*. La exploración es por estilo de vida, energía, compatibilidad y tiempo en espera ([ADR-005](./adr/ADR-005-anti-age-bias-discovery-matching.md)).
2. **Cero custodia de efectivo en cuentas personales (SAT):** La plataforma y sus administradoras jamás reciben donativos en cuentas personales. Toda cooperación fluye por **vales directos en veterinaria aliada**, **compra directa en especie** o **redirección a A.C. formalmente constituida** ([ADR-003](./adr/ADR-003-zero-custody-funding-sat-compliance.md)).
3. **Cero almacenamiento web de INE o comprobantes de domicilio (Nueva LFPDPPP 2025 / SABG):** La web captura únicamente la pre-solicitud de compatibilidad con Aviso de Privacidad actualizado ante la **Secretaría Anticorrupción y Buen Gobierno (SABG)** (cero referencias al extinto INAI); la verificación documental ocurre directo con el rescatista/refugio responsable ([ADR-004](./adr/ADR-004-privacy-by-design-lfpdppp-ine.md)).
4. **Cero direcciones públicas de refugios u hogares temporales:** Solo zona aproximada y **Semáforo de Cupo 🟢🟡🔴** para impedir abandonos en la puerta ([ADR-008](./adr/ADR-008-multi-actor-hub-governance-feature-flags.md)).
5. **Cero fotos de mascotas alteradas con IA generativa:** Las tarjetas se componen localmente en Canvas sobre fotografías reales auténticas, evitando la etiqueta `Contenido de IA` de Instagram ([ADR-006](./adr/ADR-006-client-canvas-cards-referral-attribution.md) y [ADR-007](./adr/ADR-007-responsible-gemini-ai-boundaries.md)).
6. **Transparencia institucional y costo base MXN 0/mes:** En demo y producción se distingue explícitamente `Directorio Informativo Público` de `Aliado Verificado`, y la infraestructura base opera a costo cero en Fase 0 y Fase 1 ([ADR-001](./adr/ADR-001-frontend-pwa-cloudflare-workers.md), [ADR-002](./adr/ADR-002-data-adapter-supabase-postgres-r2.md), [ADR-008](./adr/ADR-008-multi-actor-hub-governance-feature-flags.md)).

---

## 2. Objetivos y Métricas de Éxito (KPIs)

| Objetivo | KPI Principal | Meta Fase 1 (MVP 30 días) | Meta Fase 2–3 (90 días) | Guardrail |
| :--- | :--- | :--- | :--- | :--- |
| **Impulsar adopción de adultos** | % de adopciones de mascotas > 1 año y días promedio de espera | >= 35% adopciones adultas; -20% tiempo de espera | >= 45% adopciones adultas; -35% tiempo de espera | Tasa de devoluciones < 5% |
| **Reducir fricción operativa** | Tiempo para publicar una ficha (Web + IG/FB) y % de pre-solicitudes completas | < 2 min por ficha; >= 70% con 5 requisitos revisados | < 90 s por ficha; >= 85% completas | Horas admin/semana <= 4 h |
| **Activar motor viral IG/FB** | Tarjetas generadas y visitas rastreadas por `?ref=` | >= 30 aliados activos; >= 60 tarjetas descargadas | >= 150 aliados; >= 30% tráfico vía `?ref=` | 0 posts con etiqueta `Contenido de IA` |
| **Sostener espera sin custodia** | Vales veterinarios redimidos y kg de croquetas entregados con recibo | Preparación comercial en F1 | >= 10 esterilizaciones/mes y >= 100 kg/mes con 100% evidencia | MXN 0 recaudados en cuentas personales |
| **Seguimiento post-adopción** | % de adoptantes que registran foto al mes 1 en Pasaporte | N/A (piloto en F2) | >= 60% al mes 1; >= 40% al mes 3 | 0 incidentes LFPDPPP |

---

## 3. Personas de Usuario y Jobs-to-be-Done

| ID | Persona | Contexto en Tehuacán | Job-to-be-Done Principal | Dolor Actual |
| :--- | :--- | :--- | :--- | :--- |
| **P1** | **Administradora (`@adoptaunamascotita_th`)** | Gestiona la cuenta desde celular en tiempo libre. | Publicar fichas rápido en web/IG/FB, filtrar adoptantes serios y marcar `✨ADOPTADO✨` sin agotarse. | Diseñar a mano, responder *"¿aún?"* y errores de copy-paste (`#gatitosenadopcion` en perros). |
| **P2** | **Adoptante Local** | Joven en depa, familia o adulto mayor en Tehuacán desde IG, FB o WhatsApp. | Encontrar una mascota compatible con su rutina y conocer requisitos exactos. | No sabe disponibilidad real, teme gastos veterinarios iniciales de adultos y fricción por DM. |
| **P3** | **Aliado Difusor (IG/FB)** | Seguidor que ama a los animales pero no puede adoptar hoy. | Ayudar compartiendo casos o aportando vales pequeños y ver el impacto real. | Comparte sin saber si ayudó ni contar con tarjetas listas para Stories/Facebook. |
| **P4** | **Rescatista / Hogar Temporal** | Ciudadano que rescató un animal o puede alojarlo 2–4 semanas. | Dar visibilidad ordenada y recibir apoyo de croquetas/vacunas/esterilización en espera. | Carga solo con gastos veterinarios y alimento; manda datos dispersos por DM. |
| **P5** | **Refugio Aliado** | Albergue independiente o rescatista con varios animales en resguardo. | Difundir residentes adultos, recibir alimento y controlar cupo sin sufrir abandonos en puerta. | Saturación crónica y miedo a exponer dirección exacta. |
| **P6** | **Veterinaria Privada Aliada** | Clínica local en Tehuacán. | Atraer adoptantes responsables como clientes nuevos y apoyar con servicios/vales ordenados. | Desorden al fiar rescates sin folio; poca visibilidad entre adoptantes jóvenes. |
| **P7** | **Negocio Amigo / Empresa** | Tier 1 (Peñafiel, El Calvario, PATSA), Tier 2 (MineraliA, Ta' Barato, El Paseo), Tier 3 (Plaza Terraza, Terrazzo, cafés, bazares). | Apoyar una causa local verificable con reputación o tráfico al negocio. | Desconfianza al efectivo informal; empresas ESR requieren especie/voluntariado o A.C. formal. |
| **P8** | **Voluntario Universitario / A.C.** | Estudiantes (UTT *Protegiendo Huellas*, BUAP, ITT, UVP) y A.C. (TAC, EDA, Tehuacán Salvaje, Sweet Help). | Coordinar colectas, campañas, servicio social y canalizar denuncias bajo Ley de Bienestar Animal de Puebla. | Esfuerzos aislados sin calendario ni catálogo compartido de ciudad. |

---

## 4. Identidad Visual y Lineamientos UX

* **Marca protagonista:** **"Adopta una Mascotita · Tehuacán"** (*Hub Ciudadano de Adopción y Bienestar Animal*).
* **Tokens visuales fieles a `@adoptaunamascotita_th`:**
  * Lienzo `#FFFFFF`, superficie cálida `#FFF9F5`, durazno `#FCEADB` / `#F7D7BC`, acento naranja `#F58220` (hover `#DC6B0C`, texto accesible sobre blanco `#C25700`), tinta `#111111`, texto secundario `#57534E`, estados semánticos (`#15803D`, `#B45309`, `#B91C1C`).
  * Logo vectorial naricita de corazón + boca curva + 3 bigotes por lado, huellitas durazno sutiles y tarjetas de mascota estilo sticker con foto real auténtica.
* **Navegación (5 pestañas fijas) + Acceso de Urgencia:** `Adoptar`, `Fondos`, `Red`, `Comunidad`, `Estudio/Info` (bottom-bar táctil >= 44×44 px en móvil; top-nav limpia en escritorio) + acceso rápido en cabecera **"¿Urgencia?"** (`FR-26`).
* **Lenguaje 100% Ciudadano en UI:** Cero jerga técnica (`PWA`, `RLS`, `CER`, `Opt-In`, `WebView`) en pantallas públicas; siempre español cercano de Tehuacán.

---

## 5. Requisitos Funcionales (`FR-01` a `FR-26`)

### Módulo A — Adoptar (Pro-Adultos)
* **`FR-01` Catálogo sin filtro por edad (`F0`, `F1`):** Filtros únicamente por especie (`Todos`, `Perros`, `Gatos`) y vibra/rutina (`Tranquilo / de casa`, `Ya esterilizado`, `Ideal para depa`, `En adopción juntos`, `Apto con niños/mascotas`, `Activo para paseos`). *CA:* Cero controles por edad; filtrado < 100 ms; fallback amigable si 0 resultados.
* **`FR-02` Prioridad a adultos, superpoderes, pelaje oscuro y necesidades especiales (`F0`, `F1`):** Bloque superior fijo *"Llevan más tiempo esperando 🧡"* (`days_waiting >= 14` o `life_stage IN ('adult','senior')`), etiquetas de ventajas reales, enlace opcional a video corto/Reel (< 15 s), badge digno *"Cuidado especial (rutina clara) 💛"* y **Sello Anti-Estafas** visible (*"Nunca cobramos por adoptar ni pedimos depósitos a cuentas personales"*).
* **`FR-03` Estatus en tiempo real y parejas (`F0`, `F1`):** Estados `Disponible`, `En proceso`, `✨Adoptado✨`, zona general, origen y soporte nativo `is_bonded_pair` (`¡En adopción juntos!`). *CA:* Al marcar adoptado desaparece botón de solicitud y pasa a galería de éxitos.
* **`FR-04` Quiz determinístico "Encuentra tu vibra" (`F0`, `F1`):** 5 preguntas (vivienda, horas fuera, actividad, convivencia, experiencia) → Top 3 matches con % y 2–3 razones claras; > 6 h fuera prioriza adultos tranquilos con nota empática.
* **`FR-05` Pre-solicitud Wizard con 5 requisitos, autosave y Temporada Responsable (`F0`, `F1`):** 3 pasos con **autoguardado local** (resiste recarga de WebView IG/FB), pregunta *"¿Todos en casa están de acuerdo?"*, checklist de los 5 requisitos reales + Aviso LFPDPPP 2025/SABG + aviso reflexivo de 24–48 h en **Temporada Navidad/Reyes/14-Feb** → mensaje estructurado para WhatsApp o IG DM. *CA:* Cero inputs de INE/comprobante; restaura borrador si recarga la pestaña.
* **`FR-06` Pasaporte Post-Adopción (`F0 vista previa`, `F2 piloto`, `F3 producción`):** Seguimiento al mes 1, 3 y 6 (foto + vacunas) con aprobación admin → alimenta `¡Adoptados!` y desbloquea cupones en veterinarias/negocios aliados.

### Módulo B — Fondos y Patrocinadores (Cero Custodia)
* **`FR-07` Causas de Alimento y Esterilización en Espera con Umbrales Reales (`F0`, `F2`):** Metas transparentes por caso ruteando `$30–$100` MXN a **especie/acopio** (*Ta' Barato* / tiendas aliadas) o **Consumo con Causa**, y `$150+` MXN (servicio completo o abono consolidado) a **Vales Directos en Veterinaria Aliada** (evita saturar la contabilidad clínica con micro-SPEIs).
* **`FR-08` Vales Directos con Folio, Doble Estado Anti-Fraude y Sello de Transparencia (`F0`, `F2`):** Folio único (`VALE-...`), protección **Cloudflare Turnstile** en F2+, doble estado (`declared` jamás mueve barra pública ni perfil hasta `verified_by_provider`/`verified_by_admin`) y publicación obligatoria de nota veterinaria o foto de entrega al cerrar la meta.
* **`FR-09` Veterinarias en Especie y Negocios Amigos (`F0`, `F2`):** Vitrina de Veterinarias Patrocinadoras (Nivel 1 Consultorio Amigo / Nivel 2 Escudo de Salud / Nivel 3 Quirófano Solidario) y Empresas/Negocios de Tehuacán (Tier 1 ESR / Tier 2 Ancla / Tier 3 Plazas y Cafés) + formulario *"Quiero sumar mi clínica o negocio"*.

### Módulo C — Red Tehuacán y Eventos
* **`FR-10` Refugios Aliados con Semáforo de Cupo (`F0`, `F2`):** Semáforo en vivo (`green`, `yellow`, `red`), solo `public_zone` (cero dirección exacta), necesidades urgentes y formulario *"Inscribir mi refugio"*. *CA:* En `red`, el CTA cambia obligatoriamente a *"Apadrinar alimento / Adoptar residente"*.
* **`FR-11` Red de Hogares Temporales (`F0`, `F1 captación`, `F2 producción`):** Registro de hogares temporales respaldados por Fondo de Alimento/Esterilización. *CA:* Datos de contacto privados solo visibles a admins (RLS).
* **`FR-12` Directorio de Veterinarias Privadas Aliadas (`F0`, `F2`):** Filtrable por vales directos, tarifa solidaria, `urgencias_24h` y `adult_adoption_bonus`.
* **`FR-13` Directorio Público, Universidades, Eventos y Ruta de Denuncia (`F0`, `F1 info`, `F3 activo`):** Ficha informativa del *Centro de Bienestar Animal (Los Bungalows)*, calendario de jornadas gratuitas y eventos (*Festival de la Bendición de los Animales*, *Domingo de Adultos V.I.P.*, *Consumo con Causa*, *Croquetón*), Asociaciones Civiles (TAC, EDA, Tehuacán Salvaje, Sweet Help), guía de denuncia en Puebla (evidencia original → Bienestar Animal / IBA Puebla → FGE) y Redes Universitarias (UTT *Protegiendo Huellas*, BUAP, ITT, UVP, CEUNI). *CA:* Badge obligatorio `Directorio Informativo Público` o `Espacio Abierto` para entidades sin convenio firmado.

### Módulo D — Comunidad y Motor Viral IG/FB
* **`FR-14` Pasaporte de Aliado, Insignias Sticker y Prueba Social Opt-In (`F0`, `F1`, `F2`):** Perfil por `@usuario` IG o nombre FB, niveles de impacto, insignias (*Altavoz*, *Team Adultos*, *Pro-Esterilización*, *Padrino de Croquetas*, *Hogar Temporal*, *Anfitrión Pijamada*, *Voluntario Universitario*) y selector de visibilidad en 3 modos (`impact_and_amount` opt-in voluntario, `impact_only` default, `anonymous`). *CA:* Cambio de visibilidad en 1 clic; feed de prueba social positiva en causas respetando la preferencia y sin mensajes de prueba social negativa.
* **`FR-15` Generador de Tarjetas Virales PNG (9:16 y 1:1) Compatible con WebView IG/FB + `?ref=` (`F0`, `F1`):** Render cliente en HTML5 Canvas con foto real, branding oficial y firma `Difundido con 🧡 por @usuario` + enlace `?ref=`. *CA:* Pipeline 3 capas (`navigator.share({ files })` → `<img src="data:image/png;base64,...">` con `-webkit-touch-callout: default` para "Mantener presionado" en WebViews IG/FB → `<a download>` en escritorio) en < 1.5 s sin IA generativa.
* **`FR-16` Muro Colectivo y Galería `¡Adoptados!` (`F0`, `F1`):** Marcador comunitario mensual y galería de adopciones exitosas (con cinta transparente de *"Datos de demostración"* en F0).

### Módulo E — Estudio Express e Info Pública
* **`FR-17` Estudio Express de Fichas (`F0`, `F1 Auth Admin`):** Carga de foto real + atributos → tarjeta descargable estilo sticker en Canvas local (sin etiqueta `Contenido de IA`) + copy IG (5 hashtags correctos por especie, cero `#gatitosenadopcion` en perros) + copy Grupos Facebook + publicación web y cambio a `✨ADOPTADO✨` en 1 clic + compresión WebP <= 250 KB.
* **`FR-18` Asistencia Opcional Gemini API (`F1 flag`, `F2`):** Mejora de historia y guion de Reel 10 s enviando solo atributos públicos del animal, editable por humano y con fallback determinístico local.
* **`FR-19` Destacadas Públicas sin Login (`F0`, `F1`):** Transcripción fiel y navegable de `Requisitos`, `Dudas frecuentes`, `Cómo ayudar` y `¡Adoptados!`.
* **`FR-20` Formulario "Dar en Adopción" con Moderación (`F0`, `F1`):** Captura ordenada para rescatistas ciudadanos con publicación bloqueada hasta `moderation_status = 'approved'` por admin.

### Módulo F — Mapa de Tehuacán, Retención e Innovaciones de Alto Impacto
* **`FR-21` Control Granular de Prueba Social Opt-In y Feed Positivo (`F0`, `F1`, `F2`):** Selector explícito (`impact_and_amount`, `impact_only`, `anonymous`) + stream de impulso positivo en causas. *CA:* Default `impact_only`; activar monto es 100% opt-in.
* **`FR-22` Mapa Interactivo de Tehuacán, 12 Juntas Auxiliares y Municipios Vecinos (`F0`, `F1`, `F2–F3`):** Mapa vectorial gratuito (**MapLibre GL JS + OpenFreeMap**, `React.lazy`, [ADR-009](./adr/ADR-009-interactive-map-tehuacan-openfreemap.md)) cubriendo Tehuacán, sus 12 juntas auxiliares y municipios vecinos (Jurisdicción Sanitaria No. 10: Miahuatlán, Ajalpan, Altepexi, Chilac, Tepanco, Zapotitlán, Coxcatlán) con 4 capas: (1) Próximas jornadas con doble botón **Google Calendar + `.ics`**, (2) Historial de cobertura + alerta de zonas > 6 meses sin campaña, (3) Los Bungalows / Veterinarias Aliadas / Acopio, (4) Eventos Pet-Friendly. *CA:* Cero pines exactos de refugios u hogares temporales; vista alterna en lista filtrable.
* **`FR-23` Programa "Pijamada con un Adulto / Paseo de Fin de Semana" (`F0 vista previa`, `F2`):** Estancias cortas de 1–2 noches o paseos de 2 h (evidencia Maddie's Fund: >14x adopción de adultos) con checklist de seguridad y envío de fotos/reseña conductual a la ficha.
* **`FR-24` "Vaquita de Colonia" para Animales Comunitarios CER (`F2 piloto`, `F3`):** Micro-causas vecinales de esterilización/vacunación vía Vale Directo en Veterinaria Aliada (cero efectivo personal) + registro en el Mapa de Cobertura.
* **`FR-25` Carta Compromiso Puebla (PDF Cliente) y Cartilla Digital de Vacunas (`F1 PDF`, `F2–F3 Cartilla`):** PDF cliente con los 5 requisitos reales + 4 cláusulas válidas en Puebla (interior/no azotea/amarre/cría + placa, esterilización en cachorros 5.º–8.º mes, devolución obligatoria al rescatista por fuerza mayor, aviso 24–72 h) + Cartilla local con recordatorios **Google Calendar + `.ics`** para retención todo el año.
* **`FR-26` Triage de Urgencias en 1 Toque ("¿Animalito herido o en peligro?") (`F0`, `F1`):** Modal rápido con 3 rutas: (1) Herido/Atropellado ahora → Clínicas 24 h + Los Bungalows + primeros auxilios seguros; (2) Maltrato activo → Ruta Puebla (Bienestar Animal / IBA / FGE / TAC); (3) Sano en calle → Dar en adopción / Hogar Temporal / Refugio verde. *CA:* <= 2 toques desde cualquier vista, disponible sin login.

---

## 6. Requisitos No Funcionales (`NFR-01` a `NFR-10`)

* **`NFR-01` Rendimiento:** LCP < 2.5 s, INP < 200 ms, CLS < 0.05 en 4G móvil; bundle inicial < 220 KB gzip.
* **`NFR-02` PWA:** `manifest.webmanifest`, `100dvh`, compatible con navegadores embebidos de IG/FB/WhatsApp.
* **`NFR-03` Accesibilidad:** WCAG 2.1 AA (contraste >= 4.5:1, navegación por teclado, `prefers-reduced-motion`).
* **`NFR-04` Seguridad, RLS y Anti-Spam:** RLS obligatorio en 100% de tablas Supabase usando `(select auth.uid())`, helpers en esquema `private`, cero secretos en cliente y **Cloudflare Turnstile** con verificación `siteverify` (`success`, `action`, `hostname`) en formularios públicos desde F1+.
* **`NFR-05` Privacidad (Nueva LFPDPPP 2025 / SABG):** Aviso Simplificado + Integral actualizado a la LFPDPPP (DOF 20 marzo 2025) ante la **Secretaría Anticorrupción y Buen Gobierno (SABG)** (sin referencias al extinto INAI) + Derechos ARCO; cero almacenamiento de INE/comprobante.
* **`NFR-06` Cumplimiento Fiscal (SAT):** Prohibición estructural de CLABEs personales; solo `vet_voucher`, `in_kind_store` o `authorized_ac`.
* **`NFR-07` Privacidad de Refugios:** Separación de `public_zone` y tabla privada de contacto; cero direcciones exactas expuestas.
* **`NFR-08` Costo Base:** MXN 0/mes en F0 y F1 sobre Cloudflare Workers Static Assets + Supabase Free Tier + Canvas cliente.
* **`NFR-09` Observabilidad:** `observability.enabled: true` y `observability.traces.enabled: true` en `wrangler.jsonc` con logs JSON estructurados.
* **`NFR-10` Portabilidad:** Interfaz `DataRepository` desacoplada para cambiar `LocalDemoRepository` (F0) → `SupabaseRepository` (F1+) sin reescribir la UI.

---

## 7. Fuera de Alcance (Anti-Goals)
1. Pasarela de pagos o custodia de dinero en cuentas personales.
2. Subida/almacenamiento web de INE o comprobantes de domicilio.
3. Filtros por edad cronológica o raza "de moda".
4. Chat interno en tiempo real tipo WhatsApp.
5. Apps nativas separadas (iOS/Android) en Fases 0–3.
6. Retoque o generación con IA de fotografías de animales.
7. Rifas/regalos de animales vivos o rankings obligatorios por monto donado (mostrar el monto contribuido es estrictamente opt-in voluntario).
8. Módulo de Mascotas Extraviadas en Fases 0–2 (evaluado únicamente como capa opcional Post-Fase 3 con auto-expiración a 14 días cuando existan moderadores voluntarios dedicados).
9. Listas negras públicas ("funas") de adoptantes (riesgo legal de difamación y LFPDPPP 2025).

---

## 8. Definición del MVP por Fases y Gates de Salida

| Fase | Horizonte | Alcance Principal | Criterio de Salida (Go/No-Go Gate) |
| :--- | :--- | :--- | :--- |
| **Fase 0 — Demo Pitch** | Semanas 1–2 | 5 módulos navegables sobre `LocalDemoRepository`, branding real de `@adoptaunamascotita_th`, generador PNG real 9:16 y 1:1, Prueba Social Opt-In (`FR-21`), Mapa Interactivo de Tehuacán y 12 juntas auxiliares (`FR-22`), 4 destacadas reales, etiquetas éticas de directorio público, despliegue gratis en Cloudflare Workers Static Assets (`*.workers.dev`). | Aprobación y co-diseño con `@adoptaunamascotita_th` para activar Fase 1. |
| **Fase 1 — MVP Vivo ("Link en Bio" + FB)** | Semanas 3–4 | Migración a `SupabaseRepository` (Postgres + RLS + Auth Admin + Turnstile + WebP), catálogo pro-adultos (`FR-01`–`FR-05`), Estudio Express (`FR-17`), tarjetas WebView-safe + tracking `?ref=` (`FR-15`), Prueba Social Opt-In (`FR-21`), Mapa de Jornadas/Salud (`FR-22`), Carta Compromiso PDF Puebla (`FR-25`), Open Graph dinámico `HTMLRewriter` (`ADR-010`), info pública y dar en adopción (`FR-19`, `FR-20`), publicación 1×2 vía Meta Business Suite (IG + Página FB) y Canal de WhatsApp. | 100% de fichas activas publicadas desde Estudio durante 2 semanas (<= 4 h/semana admin), LCP < 2.5 s, >= 30 tarjetas compartidas, >= 1 adopción adulta facilitada. |
| **Fase 2 — Red de Acogida, Vets y Fondos** | Semanas 5–8 | Activación de Vales Directos anti-fraude y Fondos (`FR-07`, `FR-08`) con 2–3 Veterinarias Aliadas (especie + bono adultos + confirmación self-service) y 3–5 Negocios Amigos (*Ta' Barato*, cafés, terrazas), Refugios con Semáforo self-service 🟢🟡🔴 (`FR-10`), Hogares Temporales (`FR-11`), Pijamada con un Adulto (`FR-23`), piloto Vaquita de Colonia CER (`FR-24`), Historial/Brechas en Mapa (`FR-22`), Cartilla dual Google Calendar/`.ics` (`FR-25`), piloto Gemini (`FR-18`), Pasaporte Post-Adopción (`FR-06`) y primeros voluntarios de servicio social universitario. | >= 5 vales veterinarios y >= 5 entregas de alimento cerrados con 100% evidencia pública y MXN 0 en cuentas personales; >= 2 refugios operando semáforo. |
| **Fase 3 — Hub Completo Tehuacán** | Semanas 9–12+ | Integración verificada de redes universitarias (*Protegiendo Huellas UTT*, BUAP, ITT, UVP), asociaciones civiles (TAC A.C., EDA — habilitando patrocinadores corporativos ESR Tier 1 como *Peñafiel, El Calvario, PATSA*), Vaquita de Colonia completa (`FR-24`), Pasaporte Post-Adopción con cupones, Mapa extendido a municipios vecinos (Jurisdicción 10) y calendario sincronizado de *Los Bungalows* y eventos anuales. | Operación multi-actor autosostenible, seguimiento post-adopción >= 60% al mes 1 y 0 incidentes legales/privacidad. |
