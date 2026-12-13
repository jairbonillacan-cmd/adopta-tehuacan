# Propuesta Integral: Hub Ciudadano de Adopción y Bienestar Animal de Tehuacán

**Proyecto impulsado junto a `@adoptaunamascotita_th`** · *Plataforma Web (PWA) + Ecosistema de Redes Sociales + Red Local + Modelo Legal y Sostenible*

> [!IMPORTANT]
> **Tesis central:** Tehuacán no necesita otro refugio físico saturado ni otra página aislada en redes sociales. Lo que falta es un **Hub Digital Ciudadano, Independiente y Apartidista** que conecte a las 7 piezas que **ya existen** en la ciudad —(1) rescatistas y hogares temporales, (2) refugios aliados, (3) veterinarias privadas, (4) el nuevo Centro de Bienestar Animal (Los Bungalows), (5) asociaciones civiles (como TAC y EDA), (6) universidades (como UTT) y (7) negocios patrocinadores y comunidad difusora— conservando como protagonista la marca cálida y la inercia actual de `@adoptaunamascotita_th`.

---

## 1. Diagnóstico Real del Ecosistema en Tehuacán (Diciembre 2026)

### 1.1 La dimensión del problema local
* **Escala crítica:** En un municipio de más de 300,000 habitantes, asociaciones locales como *Ética por los Derechos de los Animales (EDA)* estiman hasta **80,000 perros en situación de calle**, y señalan que aproximadamente **solo 3 de cada 10 mascotas** reciben cuidados adecuados.
* **Focos rojos documentados:** Juntas auxiliares y zonas periféricas como **San Lorenzo Teotipilco, San Diego Chalma, Santa María Coapan** (con dispersión de jaurías tras el cierre del antiguo relleno sanitario), **Tochapa** y **La Purísima**.
* **Cuello de botella estructural:** Las campañas públicas de esterilización han sufrido pausas periódicas por falta de insumos médicos frente a la tasa reproductiva real, mientras que vecinos ya organizan redes informales de **"animales comunitarios"** y grupos de Facebook sin coordinación central.

### 1.2 La ventana de oportunidad exacta hoy
Tres factores convergen justo en el último trimestre de 2026:
1. **Octubre 2026 — Nueva infraestructura pública:** Se inauguró la primera etapa del **Centro de Bienestar Animal y Seres Sintientes** en el **Parque Urbano Metropolitano (zona Los Bungalows)**, con quirófano, consultorios veterinarios, maternidad con tapetes térmicos, recuperación/hospitalización y resguardo separado para perros y gatos.
2. **Noviembre 2026 — Relanzamiento de `@adoptaunamascotita_th`:** Tras una pausa desde octubre de 2021, la cuenta relanzó el **18–20 de noviembre de 2026** con identidad visual renovada, 4 destacadas muy bien estructuradas y publicaciones diarias (565 seguidores, 283 publicaciones). Están en el pico de energía y apertura para sumar herramientas.
3. **Ecosistema activo pero fragmentado:** Existen actores consolidados —**TAC Una Protección al Entorno A.C.** (rescate y defensa legal), **EDA** (incidencia), **Protegiendo Huellas UTT / Villa Dogtores** (voluntariado universitario en San Pablo Tepetzingo), el **IBA Puebla**, veterinarias privadas y decenas de rescatistas en Facebook— pero **no existe un portal ciudadano unificado** que concentre adopciones, jornadas, hogares temporales, vales veterinarios y comunidad.

```mermaid
flowchart TD
    Hub["Hub Ciudadano Tehuacán — Impulsado por @adoptaunamascotita_th"]

    Adop["Adoptantes — Match por rutina, cero filtro por edad"]
    Resc["Rescatistas y Hogares Temporales — Respaldados por Fondo de Alimento"]
    Ref["Refugios Aliados — Semáforo de cupo y difusión"]
    Vet["Veterinarias Privadas Aliadas — Vales directos y 1a revisión a adultos"]
    Pub["Infraestructura Pública — Centro Bienestar Los Bungalows e IBA"]
    Org["Asociaciones y Universidades — TAC, EDA, Protegiendo Huellas UTT, BUAP, ITT"]
    Com["Comunidad y Negocios Amigos — Difusores IG/FB y Patrocinadores"]

    Hub <--> Adop
    Hub <--> Resc
    Hub <--> Ref
    Hub <--> Vet
    Hub --- Pub
    Hub <--> Org
    Com -->|"Difusión viral y vales directos"| Hub
    Com -->|"Pago directo de esterilización y alimento"| Vet
    Vet -->|"Recibo transparente y atención"| Resc
    Vet -->|"Beneficio 1a revisión"| Adop
```

---

## 2. Auditoría de `@adoptaunamascotita_th` (Situación Actual)

A partir de la revisión directa de su perfil, publicaciones y las 4 historias destacadas (`cómo ayudar`, `dudas !!`, `requisitos`, `¡adoptados!`), este es su punto de partida real:

| Dimensión | Lo que YA hacen muy bien (conservar y potenciar) | Brechas críticas que resuelve el proyecto |
| :--- | :--- | :--- |
| **Posicionamiento** | Claridad total: *"Ayudamos a encontrar hogares, no somos refugio"*. No cobran por difundir y validan datos antes de publicar. | Cuando alguien encuentra un animal sin poder resguardarlo, hoy chocan con *"no tenemos instalaciones"*. Faltan vínculos con refugios con cupo y hogares temporales. |
| **Identidad visual** | Logo memorable (naricita de corazón + bigotitos), paleta blanco + durazno cálido + naranja + negro, estética sticker y tono cálido en primera persona. | Algunas tarjetas recientes activan la etiqueta **`Contenido de IA`** de Instagram (por recorte/procesamiento IA), lo cual puede restar autenticidad ante adoptantes. |
| **Canales y alcance** | Constancia en Instagram y frase bandera potente: *"No necesitas adoptar para cambiar una vida. Un simple compartido puede cambiar una vida. ♡"*. | **Cero link en la bio**; **sin presencia en Facebook** (donde ocurre gran parte de la adopción local en Tehuacán); destacadas bloqueadas para quien no tiene cuenta de IG. |
| **Operación diaria** | 5 requisitos claros (INE, comprobante, espacio/tiempo, vacunas/desparasitación, fotos periódicas) y 6 FAQ bien pensadas. | Comentarios repetitivos (*"Hola, ¿aún?"*) porque el estatus solo se edita en texto (`✨ADOPTADA✨`); copy-paste de `#gatitosenadopcion` en posts de perros; saturación por DM. |
| **Adopción de adultos** | Ya publican perros/gatos adultos esterilizados y parejas (`¡En adopción juntos!`). | En el feed compiten en desventaja contra cachorros de 2 meses y no tienen visibilidad prioritaria ni incentivos veterinarios que eliminen el miedo a adoptar un adulto. |
| **Sostenibilidad** | Tienen historial de presencia comunitaria en Tehuacán (como *Expo Naom* en 2021). | Sin esquema de fondos para comida/esterilización en espera ni vitrina de negocios patrocinadores o reconocimiento a quienes difunden. |

---

## 3. Arquitectura de la Plataforma Web (PWA Móvil-First)

Diseñada bajo la marca protagonista **"Adopta una Mascotita · Tehuacán"** (para que las administradoras sientan 100% continuidad y pertenencia) y usando **exactamente su identidad visual** (blanco `#FFFFFF`, crema/durazno `#FCEADB`, naranja cálido `#F58220`, tinta `#111111`, naricita de corazón y estilo sticker), accesible desde el link de la bio de Instagram, Facebook y WhatsApp **sin requerir cuenta ni instalar nada** (instalable como PWA en celular).

### Módulo 1: 🐾 Adoptar (Diseño Conductual Anti-Sesgo de Edad)
Basado en evidencia de psicología de refugios (como el marco *ASPCA Meet Your Match®*, que demuestra que emparejar por estilo de vida en lugar de edad reduce devoluciones y eleva adopciones de adultos):

* **Regla de oro — Cero filtros por edad:** Se elimina cualquier botón de *"Cachorro / Adulto"*. En su lugar, la exploración se organiza por **vibra y compatibilidad de rutina**:
  * `Tranquilo / de casa` · `Ya esterilizado y listo` · `Ideal para depa` · `En adopción juntos` · `Convive con niños / mascotas` · `Energía para paseos`
* **Ordenamiento con propósito:**
  * **Carrusel prioritario superior — *"Llevan más tiempo esperando 🧡"*:** Muestra primero a los adultos y casos con más días publicados para romper el sesgo de novedad.
  * **Sección *"Listos para Casa (V.I.P.)"*:** Enfoque de prestigio (nunca de lástima) resaltando **superpoderes de un adulto**: *"Personalidad 100% definida"*, *"Ya pasó la etapa destructora"*, *"Ya esterilizada/o"*, *"Menos micro-gestión si trabajas"*.
* **Quiz "Encuentra tu vibra" (4–5 preguntas en 30 s):** Evalúa horas fuera de casa, tamaño de vivienda, experiencia previa y nivel de calma buscado. Si el adoptante trabaja 8 horas y busca tranquilidad, la app le explica con empatía por qué un cachorro sería desgastante para su rutina y le presenta sus mejores *matches* adultos.
* **Incentivo veterinario pro-adultos:** Las fichas de mascotas adultas muestran el sello **"Bono Veterinaria Aliada"** (*1ª valoración médica sin costo o descuento inicial al adoptar un adulto*), atacando directamente el miedo a gastos veterinarios.
* **Pre-solicitud guiada (Wizard en 3 pasos) + Seguimiento transparente:**
  * Reemplaza el *"info"* por DM con un cuestionario empático que valida los **5 requisitos reales** de `@adoptaunamascotita_th` antes de abrir el chat con el rescatista/admin.
  * **Estatus en tiempo real** en cada tarjeta (`Disponible` · `En proceso` · `✨Adoptado✨`).
* **Pasaporte Post-Adopción (Gamificación del Requisito #5):**
  * Convierte su requisito *"enviarnos fotos periódicas"* en una experiencia positiva: recordatorios amables al **mes 1, mes 3 y mes 6** para subir una foto feliz y registrar vacunas → otorga insignias, desbloquea descuentos en negocios/veterinarias aliadas y alimenta automáticamente la galería **`¡Adoptados!`**.

---

### Módulo 2: 💛 Fondos y Patrocinadores ("Mientras encuentran hogar")
Diseñado para financiar **alimento de hogares temporales** y **esterilizaciones en espera** sin necesidad de ser refugio y **sin riesgos fiscales**:

* **Dos fondos con metas micro-transparentes:**
  1. **Fondo de Esterilización en Espera:** Metas concretas por mascotita basadas en costos reales de Tehuacán (referencia de mercado: gatos \$350–\$700 MXN; perros chicos \$450–\$800 MXN; medianos/grandes \$800–\$1,500+ MXN — negociables con tarifa solidaria en veterinarias aliadas).
  2. **Fondo de Alimento para Hogares Temporales:** Metas por kilos/costales (*"4 de 6 kg apadrinados para el hogar temporal de Canela"*).
* **Micro-cooperaciones tangibles sin ahogar la contabilidad veterinaria:**
  * `$30–$100 MXN` → **Apoyo en especie / Acopio** (*Ta' Barato* / tiendas aliadas: 1–2 kg de croquetas, desparasitante) o **Consumo con Causa** en cafés/restaurantes aliados (el local consolida 1 solo pago).
  * `$150–$500+ MXN` (servicio completo o abono consolidado de *Vaquita de Colonia*) → **Vale Directo con Folio en Veterinaria Aliada** (evita saturar a las clínicas locales con decenas de micro-SPEIs de \$30).
* **Sello de Transparencia Anti-Fraude (Doble Estado):** Declarar un aporte (`declared`) jamás mueve la barra pública ni el perfil hasta ser confirmado por la veterinaria o administradora (`verified`), cerrando cada meta con foto obligatoria de la nota médica o entrega del costal.
* **Vitrina de "Negocios Amigos de Tehuacán" (Patrocinadores Locales):**
  * Cafeterías, veterinarias, estéticas caninas, tiendas de mascotas, restaurantes *pet-friendly* y bazares locales (como el ecosistema de *Expo Naom*).
  * **Paquetes sencillos de patrocinio directo:**
    * *Patrocinador de Costal* (compra directa de 1 costal/mes en tienda aliada).
    * *Patrocinador de Esterilización* (paga 1 vale/mes directo en clínica aliada).
    * *Anfitrión de Jornada / Punto de Acopio* (presta espacio para difusión o recibe alimento en especie).
  * **Contraprestación real para el negocio:** Logo en el Hub, mención en tarjetas *"Esterilización impulsada por [Negocio]"*, aparición en las Stories que comparte la comunidad y cupón para adoptantes (tráfico real a su local).

---

### Módulo 3: 🏛️ Red Tehuacán (El Hub de 6 Actores)
Resuelve el límite de no tener instalaciones propias conectando la infraestructura real de la ciudad:

| Actor en el Hub | Función dentro de la plataforma | Regla de operación y salvaguarda |
| :--- | :--- | :--- |
| **Refugios Aliados** | Directorio con **Semáforo de Cupo en vivo** (🟢 *Con lugar* · 🟡 *Solo urgencias / con alimento* · 🔴 *Saturado*), ficha de necesidades y publicación de sus residentes en el catálogo compartido. | **Privacidad anti-abandono:** Nunca se publica dirección exacta; solo zona aproximada (*Tehuacán Centro, San Lorenzo, Ajalpan*). En 🔴, el botón cambia automáticamente a *"Apadrinar alimento / Adoptar un residente"*. |
| **Hogares Temporales y "Pijamadas con un Adulto"** | Registro de ciudadanos para acogida de 2–4 semanas **más programa "Pijamada / Paseo de Fin de Semana (1–2 noches)"** (evidencia *Maddie's Fund* / ASU-Virginia Tech: multiplica por **> 14x** la adopción de perros adultos gracias a fotos relajadas y reportes reales de conducta). | Respaldados por el **Fondo de Alimento y Esterilización**, con checklist de seguridad y datos de contacto privados (RLS exclusivo admin). |
| **Veterinarias Privadas Aliadas** | Directorio de clínicas con **vales directos con folio**, tarifa solidaria para rescatistas verificados, urgencias 24 h y **bono de 1ª revisión para adoptantes de adultos**. | Reciben pago directo de patrocinadores/padrinos por servicio prestado y emiten comprobante/nota verificable. |
| **Centro de Bienestar Animal (Los Bungalows) y Salud Pública** | Ficha informativa pública (Parque Urbano Metropolitano / Los Bungalows: quirófano, consultorios, maternidad, hospitalización) + **Calendario Ciudadano de Jornadas Gratuitas** (Ayuntamiento y Jurisdicción Sanitaria). | **Independencia estricta:** Contenido 100% informativo, ciudadano y apartidista, sin depender de administraciones municipales. |
| **Asociaciones Civiles (TAC A.C., EDA y protectoras)** | Espacio abierto para publicar campañas y adopciones conjuntas + módulo **Ruta ante Maltrato Animal en Puebla**. | Guía práctica en 3 pasos: (1) evidencia foto/video original; (2) vía administrativa ante **Bienestar Animal Municipal / IBA Puebla** (datos reservados, no totalmente anónima); (3) vía penal ante **FGE Puebla (Unidad de Delitos contra los Animales)** para crueldad grave (penas de prisión según Código Penal estatal). |
| **Redes Universitarias (UTT, BUAP, ITT, UVP, CEUNI)** | Espacio para voluntariados estudiantiles (como *Protegiendo Huellas UTT / Villa Dogtores*), colectas de croquetas en campus, brigadas de difusión y vinculación de **servicio social** (veterinaria, salud, gestión, sistemas). | Los estudiantes suman horas/acciones y obtienen su insignia **🎓 Voluntario Universitario** en su perfil comunitario. |

> [!WARNING]
> **Regla ética indispensable para la Demo:** Mientras no exista convenio firmado con TAC A.C., UTT, EDA o el Ayuntamiento, las fichas institucionales deben mostrarse claramente etiquetadas como **"Directorio Informativo Público de Tehuacán"** o **"Espacio abierto — Invitar a sumarse al Hub"**. Jamás atribuir alianzas aún no formalizadas.

---

### Módulo 4: 🌟 Comunidad y Pasaporte de Aliado (Motor Viral IG ↔ FB)
Convierte a los seguidores que **no pueden adoptar** en el ejército de difusión más activo de Tehuacán:

* **Pasaporte de Aliado con Prueba Social Opt-In (3 niveles)** (vinculado a su `@usuario` de Instagram o nombre en Facebook):
  * **Control de visibilidad elegido por cada persona:** (1) **Impacto + Monto (Opt-In voluntario)** para motivar con prueba social positiva; (2) **Solo Impacto (Default)** mostrando logros tangibles sin pesos; (3) **Discreto / Anónimo** sumando al total colectivo en privado. Jamás se usa prueba social negativa.
  * **Niveles con propósito:** *Difusor Local* → *Padrino de Patitas* → *Puente de Hogar* → *Héroe de Tehuacán*.
  * **Insignias estilo sticker:** 📣 *Altavoz de Tehuacán*, 🧡 *Team Adultos*, ✂️ *Pro-Esterilización*, 🥣 *Padrino de Croquetas*, 🏡 *Hogar Temporal*, 🌙 *Anfitrión Pijamada*, 🎓 *Voluntario Universitario*, 🐾 *Adoptante Responsable*.
* **Generador de Tarjetas Virales compatible con navegadores internos de IG/FB (pipeline 3 capas):**
  * Desde cualquier mascotita o causa, renderiza PNG en **9:16** y **1:1** vía HTML5 Canvas local con firma personal (`Difundido con 🧡 por @tu_usuario`) y enlace rastreable (`?ref=tu_usuario`). Para evitar que el WebView de Instagram/Facebook bloquee la descarga, usa **(1) Web Share API (`navigator.share`)** → **(2) `<img>` Base64 para "Mantener presionado y Guardar en Fotos"** → **(3) descarga directa en escritorio**.
* **Mapa Interactivo de Tehuacán, 12 Juntas Auxiliares y Municipios Vecinos (`MapLibre GL JS + OpenFreeMap`, \$0):**
  * 4 capas filtrables: 🟢 **Próximas Jornadas** (vacunación/esterilización de Jurisdicción Sanitaria No. 10, Los Bungalows y A.C., con **Google Calendar + `.ics`**); 🟠 **Historial de Cobertura** detectando automáticamente **zonas sin campaña reciente (> 6 meses)**; 🏥 **Salud y Acopio**; 🎉 **Eventos Pet-Friendly** — **jamás pines exactos de refugios ni hogares temporales**.
* **"Vaquita de Colonia" (Animales Comunitarios CER) + Carta Compromiso PDF + Cartilla de Vacunas:**
  * Vecinos pueden organizar la esterilización de su perrito comunitario vía Vale Directo en Veterinaria; al concretar adopciones se genera una **Carta Compromiso PDF** con cláusulas válidas en Puebla (no azotea/amarre, esterilización en cachorros, devolución obligatoria al rescatista si hay fuerza mayor, aviso 24–72 h); y cualquier tutor de Tehuacán puede usar la **Cartilla Digital local** todo el año.
* **Muro Colectivo Mensual + Galería `¡Adoptados!`:** Celebra metas grupales de toda la ciudad (*"Entre 42 aliados y 4 Negocios Amigos logramos 6 esterilizaciones y 9 adopciones este mes"*).

---

### Módulo 5: 🎨 Estudio Express (Para Admins) + Info sin Login
* **Estudio Express de Fichas (20 segundos):** Quienes administran `@adoptaunamascotita_th` suben una foto real + 4 datos y la app:
  1. Compone la tarjeta oficial estilo sticker en **HTML5 Canvas local** (con opción horizontal, vertical y Story 9:16) **sin usar IA generativa sobre el animal**, evitando la etiqueta `Contenido de IA` en Instagram.
  2. Genera automáticamente el copy para Instagram y Facebook con los **hashtags correctos según especie** (eliminando el error recurrente de `#gatitosenadopcion` en perros).
  3. Publica la ficha en el catálogo web al mismo tiempo y permite cambiarla a `✨ADOPTADO✨` en un clic.
* **Info pública y formularios ordenados:** Convierte sus 4 destacadas (`Requisitos`, `Dudas frecuentes`, `Cómo ayudar`, `¡Adoptados!`) en páginas navegables para cualquiera (incluso sin cuenta de IG) + formulario guiado **"Quiero dar una mascotita en adopción"** que exige foto nítida, ubicación, salud, temperamento y contacto desde el inicio.

---

## 4. Estrategia Integral de Redes Sociales (Omnicanal)

En ciudades medias mexicanas como Tehuacán, depender solo de Instagram deja fuera a más de la mitad de los adoptantes potenciales y patrocinadores locales. La estrategia integra **4 canales con roles distintos** conectados al Hub:

| Canal | Audiencia principal en Tehuacán | Rol estratégico | Formato ganador (Algoritmo 2026) |
| :--- | :--- | :--- | :--- |
| **Instagram** (`@adoptaunamascotita_th`) | Jóvenes, universitarios (UTT, BUAP, ITT, UVP), difusores activos y marcas locales modernas. | **Descubrimiento, identidad de marca y difusión viral por Stories/DMs.** | **Reels cortos (7–15 s)** con video real del animal (optimizados para **Sends/Compartidos por DM**, la señal orgánica #1 de Meta) + Stories con sticker de link al Hub + *"Comenta ADOPTAR/HOGAR"* para detonar velocidad de comentarios. |
| **Facebook** *(Página nueva oficial + Grupos locales)* | Familias, adoptantes adultos (clave para adoptar **mascotas adultas**), dueños de negocios patrocinadores, rescatistas y refugios locales. | **Conversión hiperlocal, adopciones rápidas, captación de hogares temporales y patrocinadores.** | Posts nativos claros con 3 fotos reales + link al Hub, **Facebook Reels** reciclados de IG, y publicación cruzada ordenada en grupos comunitarios de Tehuacán (*Adopción perros y gatos Tehuacán*, colonias y juntas auxiliares). |
| **Canal de WhatsApp** (*Alertas Adopta Tehuacán*) | Comunidad más comprometida (aliados, hogares temporales, voluntarios, veterinarias). | **Alcance directo sin algoritmo para urgencias y jornadas.** | Máximo 2–3 mensajes/semana: (1) Urgencia de hogar temporal; (2) Fechas de esterilización gratuita en *Los Bungalows* / Jurisdicción Sanitaria; (3) Mascotita adulta que lleva +30 días esperando. |
| **TikTok** *(Opcional en Fase 2)* | Jóvenes y alcance regional Puebla–Tehuacán. | **Alcance orgánico extra con cero esfuerzo adicional.** | Reutilizar exactamente los mismos Reels de 7–15 s con historias de transformación y mitos de adoptar adultos. |

```mermaid
flowchart LR
    Admin["Estudio Express — 1 carga genera Web, Tarjeta IG/FB y Copy"]
    Web["Hub Web — Link en Bio y Catálogo"]
    IG["Instagram — Reels 7-15s, Stories y Sends DM"]
    FB["Facebook — Página oficial y Grupos de Tehuacán"]
    WA["Canal WhatsApp — Alertas y Jornadas"]
    Aliado["Aliado Comunidad — Descarga tarjeta con su @ y link ref"]

    Admin --> Web
    Admin --> IG
    Admin --> FB
    Admin --> WA
    IG -->|"Link en bio y DM"| Web
    FB -->|"Link directo"| Web
    WA -->|"Aviso directo"| Web
    Web --> Aliado
    Aliado -->|"Comparte en su Story y FB"| IG
    Aliado -->|"Comparte en grupos locales"| FB
```

### Parrilla Semanal Sostenible y Modelo Anti-Burnout (<= 3–4 h/semana)
Para que las administradoras de `@adoptaunamascotita_th` **ahorren tiempo real** en lugar de duplicar trabajo:
* **Publicación 1×2 vía Meta Business Suite:** Subir 1 sola vez el contenido y publicarlo simultáneamente en **Instagram + Página de Facebook** (complementado con 1 copia rápida a grupos locales) + **Open Graph dinámico (`HTMLRewriter`)** para que cada link compartido muestre la foto real de la mascota en WhatsApp y Facebook.
* **Delegación progresiva (Fase 2–3):** Los refugios actualizan su propio semáforo, las veterinarias confirman sus vales en 1 clic y estudiantes de **servicio social universitario** (UTT, BUAP, ITT, UVP) apoyan la actualización quincenal del Mapa y la Comunidad.
* **4 piezas semanales de alto impacto:**
1. **Lunes — "Lleva esperando su oportunidad" (Reel 10 s + Post FB):** Protagonismo exclusivo a una **mascota adulta o pareja inseparable**, mostrando su calma o personalidad real en video (nunca foto estática con pena) + CTA: *"Envíaselo a alguien en Tehuacán que busque un compañero tranquilo"*.
2. **Miércoles — "Vitrina de Causa / Negocio Amigo" (Carrusel / Story + FB):** Avance de una esterilización en espera o costal de croquetas + agradecimiento visible al Negocio Amigo / Veterinaria Aliada + recibo transparente de la meta anterior cumplida.
3. **Viernes — "Catálogo del Fin de Semana + Quiz + Mapa" (Stories interactivas + Grupo FB):** 3 mascotitas disponibles con enlace directo al Quiz *"Encuentra tu vibra"* + aviso de próximas jornadas gratuitas del Mapa.
4. **Domingo — "¡Final Feliz!" (Story + Post compartido):** Foto real enviada por un adoptante desde su **Pasaporte Post-Adopción** + contador comunitario semanal agradeciendo a los aliados que difundieron.

---

## 5. Blindaje Legal, Fiscal y de Privacidad (México / Puebla)

Este es el pilar que protege a las administradoras de `@adoptaunamascotita_th` y da confianza total a veterinarias, empresas y asociaciones:

### 5.1 Blindaje Fiscal ante el SAT — Modelo "Cero Custodia de Efectivo"
Recaudar donativos en una **cuenta bancaria personal** sin ser Donataria Autorizada expone a la persona física a presunción de ingresos gravables (ISR), discrepancia fiscal, bloqueos bancarios por alertas de prevención de lavado y acusaciones de fraude (Art. 90 LISR y criterios SAT).

**Regla estricta del Hub: la plataforma y sus administradoras NUNCA reciben dinero en cuentas personales.** Todas las cooperaciones operan por 3 vías limpias:
1. **Vales directos en Veterinaria Aliada:** El padrino o patrocinador transfiere **directamente a la cuenta bancaria/terminal de la clínica veterinaria** usando el folio del caso (ej. `VALE-CANELA-014`). La clínica factura/emite nota por servicio veterinario y sube constancia al Hub.
2. **Apoyo directo en especie (Croquetas / Insumos):** Compra directa en tienda/veterinaria aliada o lista de deseos con entrega documentada al hogar temporal o refugio aliado.
3. **Canalización directa a A.C. formalmente constituidas:** Cuando un caso pertenece a una asociación civil (como TAC A.C. u otras A.C. locales), el enlace apunta a su cuenta institucional moral (permitiendo recibo deducible si es Donataria Autorizada).

### 5.2 Blindaje de Datos Personales (Nueva LFPDPPP 2025 — SABG) — Manejo Seguro de INE y Comprobantes
`@adoptaunamascotita_th` solicita INE y comprobante de domicilio como filtro de adopción responsable. Con la **nueva LFPDPPP (DOF 20 de marzo de 2025)** —donde el INAI dejó de existir y la autoridad federal es la **Secretaría Anticorrupción y Buen Gobierno (SABG)**, con sanciones de hasta 320,000 UMA—, almacenar fotografías de INE en una base de datos web comunitaria crea una responsabilidad legal grave y riesgo crítico de robo de identidad.

**Regla Privacy-by-Design del Hub:**
* La web **jamás pide subir ni almacena fotos de INE o comprobantes de domicilio**.
* En la web solo se captura la pre-solicitud de compatibilidad junto con un **Aviso de Privacidad Simplificado e Integral actualizado a la LFPDPPP 2025 / SABG** (jamás referencias obsoletas al INAI), incluyendo **Derechos ARCO** (con oposición explícita a decisiones automatizadas sin intervención humana).
* La verificación de INE y domicilio se realiza **directamente en persona o por canal directo con el rescatista/refugio responsable** al concretar la entrevista/entrega, ofreciendo al adoptante una guía práctica para colocar marca de agua (*"Uso exclusivo adopción responsable — fecha"*).

### 5.3 Blindaje Operativo y Ético
* **Cero direcciones exactas de refugios u hogares temporales** para prevenir abandonos en la puerta.
* **Política explícita contra uso político o rifas/regalos de animales vivos** (alineada a la Ley de Bienestar Animal del Estado de Puebla).

---

## 6. Mapa de Patrocinadores, Veterinarias en Especie y Eventos en Tehuacán

Para que los fondos de alimento, curaciones y esterilización en espera funcionen de verdad sin depender solo de micro-cooperaciones ciudadanas, la clave es **segmentar qué pedirle a cada tipo de aliado** según su naturaleza y lo que realmente le conviene dar.

### 6.1 Veterinarias como Patrocinadoras en Especie (Alto impacto, bajo costo para la clínica)
A una clínica veterinaria le cuesta mucho menos donar **servicios/insumos a costo** que dinero en efectivo, y a cambio obtiene **adoptantes nuevos que se convierten en clientes recurrentes**:

| Nivel de Veterinaria Aliada | Qué aporta al Hub (en especie) | Qué gana la Veterinaria |
| :--- | :--- | :--- |
| **🩺 Nivel 1 — Consultorio Amigo** | 2 revisiones médicas o curaciones básicas al mes para rescatados en espera + **1ª valoración gratis al adoptar una mascota adulta**. | Flujo directo de nuevos clientes adoptantes responsables + ficha destacada con mapa y WhatsApp en el Hub. |
| **💉 Nivel 2 — Escudo de Salud** | 4 vacunas o desparasitaciones al mes (o kit preventivo a precio de costo para hogares temporales). | Crédito visible en cada ficha y tarjeta viral (*"Vacunado gracias a Veterinaria [Nombre]"*) en IG y Facebook. |
| **✂️ Nivel 3 — Quirófano Solidario** | 1–2 esterilizaciones donadas al mes + tarifa preferencial de rescate para **Vales Directos** pagados por comunidad y patrocinadores. | Recibe directamente el pago de los vales comunitarios (con orden y volumen constante) + liderazgo reputacional en Tehuacán. |

### 6.2 Mapa de Empresas Target en Tehuacán (Por Nivel y Propuesta de Valor)

No todas las empresas se abordan igual: una multinacional con Distintivo ESR tiene reglas corporativas distintas a un supermercado local o una terraza juvenil.

| Nivel / Tipo | Empresas Target Reales en Tehuacán | Cómo entrar (Qué pedirles que SÍ pueden dar) | Regla clave de acercamiento |
| :--- | :--- | :--- | :--- |
| **Tier 1 — Corporativos e Industria Local** | **Grupo Peñafiel** *(Planta San Nicolás Tetitzintla / Museo Hidromineral — Distintivo ESR CEMEFI +18 años)* · **Huevo El Calvario** · **PATSA (Grupo Romero)** | **En especie, voluntariado y eventos:** hidratación para ferias, campañas de **Croquetón interno con empleados**, voluntariado corporativo en jornadas en juntas auxiliares (*San Lorenzo, Coapan, San Diego Chalma*), o donativos formales canalizados vía **A.C. Donataria Autorizada** aliada. | *Regla de oro:* Empresas ESR como Peñafiel **no pueden donar dinero a cuentas personales**; requieren recibo deducible (vía alianza con una A.C. formal) o patrocinio en especie/voluntariado con métricas claras de impacto. |
| **Tier 2 — Empresas Regionales y Comercio Ancla** | **MineraliA** *(Parque Industrial Tehuacán, Av. del Agave #109)* · **Ta' Barato** *(Supermercado, 3 Sur #312 Col. Centro)* · **Centro Comercial El Paseo Tehuacán** *(Calz. Adolfo López Mateos)* | **MineraliA:** Patrocinio directo de un lote mensual de vales de esterilización o colección/dije edición especial con causa. **Ta' Barato:** **Punto de Acopio ("Dona 1 kg de croquetas al pagar")** en caja + venta de costales a precio mayoreo para hogares temporales. **El Paseo:** Permiso de módulo/explanada exterior para **Adopta Fest de fin de semana** (tráfico familiar). | Decisión mucho más ágil que un corporativo global; buscan buena reputación directa en la ciudad y tráfico a sus puntos de venta. |
| **Tier 3 — Plazas, Restaurantes, Cafés y Bazares** | **Plaza Terraza** *(Av. Independencia Pte. #1608)* · **Terrazzo** *(bar-restaurante)* · Cafeterías *pet-friendly* (Centro / El Riego / San Lorenzo) · Bazares locales (*Expo Naom / El Patio de las Columnas*) · Estéticas caninas y tiendas de mascotas | **"Tarde o Domingo con Causa"** (% de ventas de un platillo/bebida convertido directo a 1 vale de esterilización), sede de pasarelas de adopción de adultos tranquilos, o cupones para el **Pasaporte Post-Adopción**. | Ganan clientes nuevos de comunidad joven/familiar y contenido orgánico en Instagram y Facebook gracias a las tarjetas compartibles del Hub. |

### 6.3 Estrategia de Eventos (Presenciales + Digitales) en Tehuacán
Combinar presencia física en lugares concurridos con la plataforma web multiplica adopciones de adultos (la gente se enamora al convivir con un perrito adulto tranquilo en persona) y atrae patrocinadores:

1. **Enero — Sincronización con el *Festival de la Bendición de los Animales* (Parque Jardín Guadalupe):** Tradicionalmente organizado por **TAC A.C.** junto con otros colectivos locales (como *Tehuacán Salvaje* y *Sweet Help*). Es el evento *pet-friendly* más grande de la ciudad; el Hub puede sumar cobertura digital, calendario y difusión de adopciones.
2. **Bimestral — "Domingo de Adultos V.I.P." (Pasarela sin jaulas):** En terrazas o plazas aliadas (*Plaza Terraza*, bazares estilo *Expo Naom / El Patio de las Columnas* o áreas exteriores autorizadas de *El Paseo*). Participan mascotas adultas socializadas con paliacate *"Busco Familia"* y **código QR en el collar** que abre directo su ficha y pre-solicitud en el Hub, junto con un módulo de **Croquetón** (*Ta' Barato* / tiendas aliadas) y valoración rápida por una Veterinaria Aliada.
3. **Mensual — "Consumo con Causa" en restaurantes y cafés (*Terrazzo* / cafeterías locales):** Un día al mes donde un producto especial (ej. *"Café/Hamburguesa Patita"*) paga directamente 1–2 vales de esterilización en veterinaria aliada, mostrando en vivo la meta en el Hub y generando Stories etiquetando al local.
4. **Semestral — "Reto Croquetón Universitario y Empresarial":** Competencia amistosa entre campus (**UTT / Protegiendo Huellas**, **BUAP**, **ITT**, **UVP**) y equipos de trabajo (**Peñafiel, MineraliA, El Calvario, PATSA**) con marcador público en tiempo real en el Hub para abastecer a hogares temporales y refugios aliados en temporada de lluvias o frío.
5. **Digital (cero costo logístico) — "Maratón 48 h por Los Invisibles":** Una vez al mes en IG, FB y Canal de WhatsApp, toda la comunidad se concentra en difundir únicamente a las **5 mascotas adultas** que llevan más tiempo esperando, desbloqueando una insignia sticker edición especial para quienes compartan su tarjeta.

---

## 7. Arquitectura Técnica, Uso Inteligente de IA y Costos (\$0/mes en MVP)

### 7.1 Stack Técnico Recomendado (Costo \$0/mes en operación inicial)

| Capa | Tecnología recomendada | Límite del Plan Gratuito (2026) | Notas operativas y escalamiento |
| :--- | :--- | :--- | :--- |
| **Frontend (PWA) + API Edge** | React + TypeScript + Vite + Tailwind en **Cloudflare Workers con Static Assets** (`wrangler.jsonc`) | **Ancho de banda estático ilimitado** · **100,000 peticiones/día** en Worker (10 ms CPU/petición) | Estándar actual de Cloudflare (en lugar de Pages clásico). Incluye **`HTMLRewriter`** para Open Graph dinámico en WhatsApp/FB y **observabilidad/traces** habilitados. |
| **Protección Anti-Spam** | **Cloudflare Turnstile** *(Fase 1+)* | Plan gratuito gestionado | Protege formularios públicos (`Dar en adopción`, `Pre-solicitud`, `Vales`, `Hogar Temporal`) con verificación server-side `siteverify`. |
| **Mapa Interactivo** | **MapLibre GL JS + OpenFreeMap** *(carga diferida `React.lazy`)* | **\$0 / sin API key / sin tarjeta** | Mapa vectorial nativo de Tehuacán, 12 juntas auxiliares y municipios vecinos sin riesgo de facturación por tráfico viral. |
| **Base de datos y Auth** | **Supabase** (PostgreSQL + Auth + RLS optimizado) | **500 MB DB** · hasta 50,000 MAUs · 1 GB Storage | Patrón `DataRepository` (`LocalDemoRepository` F0 → `SupabaseRepository` F1+). Cron semanal evita pausa tras 7 días de inactividad; fotos WebP <= 250 KB (+ **Cloudflare R2** 10 GB gratis al escalar). |
| **Tarjetas IG/FB y PDF** | **HTML5 Canvas** (exportación 3 capas compatible con WebView IG/FB) + PDF/`.ics` cliente | **\$0 / ilimitado** | Funciona dentro de Instagram/Facebook móviles (Web Share API + `<img>` Base64 + fallback), sin saturar Workers y **sin etiqueta `Contenido de IA`**. |
| **IA Asistiva** | **Gemini API** (modelos ligeros Flash / Hydrogen en Free Tier o Tier 1 desde \$5 USD prepago) | Cuotas gratuitas por minuto/día en Google AI Studio | Proxy seguro en Worker **solo para atributos públicos de mascotas** (jamás PII en Free Tier) con fallback determinístico local. |
| **Dominio propio** | Ej. `adoptatehuacan.org` o `.com` *(opcional en Fase 1)* | ~\$220–\$350 MXN/año (`.org`/`.com`; `.mx` ~\$700 MXN/año) | En la Demo (Fase 0) se usa subdominio gratuito `*.workers.dev` (\$0). |

### 7.2 Dónde SÍ y dónde NO usar IA (Gemini)
* **SÍ aporta valor real:**
  1. Redactar historias empáticas y variadas para cada mascota a partir de 4 datos sueltos (evitando que todos los posts digan exactamente lo mismo).
  2. Generar automáticamente el bloque de **5 hashtags locales correctos** según especie y perfil (perro/gato, adulto, Tehuacán).
  3. Sugerir guiones de Reels de 10 segundos y textos diferenciados para Instagram vs. Grupos de Facebook.
  4. Explicar de forma cálida el resultado del Quiz de compatibilidad (*por qué esta mascotita adulta encaja con tu rutina*).
* **NO usar IA aquí:**
  1. **Nunca alterar ni generar con IA las fotos de las mascotas** (rompe la confianza y dispara etiquetas de IA en Meta).
  2. **Nunca delegar a un bot la aprobación de una adopción:** la entrevista y decisión final siempre pertenecen al rescatista/refugio humano.

---

## 8. Plan de Acercamiento y Hoja de Ruta (12 Semanas)

### 8.1 Cómo acercarse a `@adoptaunamascotita_th` (Sin presionar ni invadir)
Quienes llevan cuentas de rescate trabajan por amor y suelen desconfiar de desconocidos que "llegan a decirles qué hacer". La mejor entrada es **mostrar respeto por su marca y llegar con valor ya construido**:

1. **Llegar con la Demo funcional personalizada** con su propio logo, colores y 4 destacadas ya integradas (marcando claramente los datos de ejemplo y sin asumir acuerdos institucionales).
2. **Mensaje breve y empático por DM:**
   > *"Hola! Admiro muchísimo el trabajo que retomaron para las mascotitas de Tehuacán 🐾 Soy desarrollador aquí en la zona y armé sin costo ni compromiso un prototipo de app web hecho a la medida de @adoptaunamascotita_th (con su estética, catálogo sin filtro de edad para ayudar a los adultos, estudio rápido para hacer sus tarjetas sin que les salga 'Contenido de IA', y una idea de comunidad/patrocinadores locales). Si gustan se los mando para que lo vean en su cel; si les sirve se los regalo y lo ajustamos a como ustedes trabajan. ¡Gracias por todo lo que hacen!"*
3. **Co-diseñar con ellas:** Dejar que decidan qué módulos activar primero (incluso si al inicio solo quieren el Catálogo + Estudio Express, y luego abrir Fondos y Red Tehuacán).

### 8.2 Hoja de Ruta por Fases

| Fase | Horizonte | Entregables concretos | Meta clave de validación |
| :--- | :--- | :--- | :--- |
| **Fase 0 — Demo y Acercamiento** | Semanas 1–2 | Prototipo interactivo completo (los 5 módulos navegables, Mapa de Tehuacán, Prueba Social Opt-In y generador real de tarjetas 9:16/1:1 compatible con WebView IG/FB) desplegado gratis en Cloudflare Workers Static Assets (`*.workers.dev`). | Presentar demo a `@adoptaunamascotita_th` y alinear prioridades reales con ellas. |
| **Fase 1 — MVP Vivo ("Link en Bio" + FB)** | Semanas 3–4 | Catálogo vivo en Supabase (sin filtro de edad, prioridad a adultos), Estudio Express para admins, pre-solicitud a DM/WhatsApp, apertura de **Página de Facebook** + **Canal de WhatsApp** y tarjetas de difusión con crédito `@usuario`. | 100% de las fichas activas en la web; reducción de preguntas *"¿aún disponible?"*; primeros 30 aliados generando tarjetas en IG/FB. |
| **Fase 2 — Motor de Sostenibilidad y Acogida** | Semanas 5–8 | Activación de **Vales Directos** con primeras 2–3 veterinarias aliadas de Tehuacán, incorporación de 3–5 **Negocios Amigos** patrocinadores, bono de 1ª revisión para adoptantes de adultos, registro de primeros **Hogares Temporales** y **Refugios con Semáforo 🟢🟡🔴**. | Primeras 5 esterilizaciones y 5 costales cubiertos por vía 100% transparente (cero efectivo en cuenta personal). |
| **Fase 3 — Consolidación del Hub Tehuacán** | Semanas 9–12+ | Invitación formal a colectivos universitarios (**Protegiendo Huellas UTT**, BUAP, ITT, UVP), asociaciones civiles (**TAC A.C.**, **EDA**) y sincronización del **Calendario Ciudadano de Jornadas** del Centro de Bienestar Animal (*Los Bungalows*) + activación del **Pasaporte Post-Adopción**. | Red activa multi-actor funcionando de manera autosostenible con seguimiento fotográfico mensual. |

---

## 9. Métricas de Impacto (KPIs) y Gestión de Riesgos

### 9.1 KPIs que realmente importan (vs. métricas de vanidad)
* **Tasa de adopción de mascotas adultas:** % de adopciones totales correspondientes a perros/gatos > 1 año y reducción de días promedio en espera.
* **Tasa de difusión orgánica:** Compartidos/Sends por publicación en IG + clics rastreados desde tarjetas de Aliados (`?ref=`).
* **Impacto de fondos transparentes:** Número de esterilizaciones (vales redimidos) y kilos de alimento entregados a hogares temporales/refugios con recibo publicado.
* **Retención post-adopción:** % de adoptantes que suben su foto de seguimiento al mes 1 y mes 3 en el Pasaporte Post-Adopción.
* **Cero incidentes de cumplimiento:** 0 pesos recaudados en cuentas personales; 0 fotos de INE almacenadas en servidores web.

### 9.2 Matriz de Riesgos y Mitigaciones

| Riesgo | Impacto | Mitigación diseñada en esta propuesta |
| :--- | :--- | :--- |
| **Burnout de las administradoras** | Alto — el proyecto muere si exige más trabajo manual. | El **Estudio Express** les *ahorra* tiempo (1 carga → web + tarjeta IG/FB + copy) y el pre-filtro elimina mensajes improductivos. |
| **Desconfianza comunitaria por dinero** | Alto — cualquier duda mata las cooperaciones en una ciudad chica. | **Modelo Cero Custodia** (pago directo en veterinaria/tienda con folio y foto de recibo obligatorio). |
| **Abandono de animales en refugios listados** | Crítico — los refugios se darían de baja de inmediato. | Solo zona aproximada (sin dirección pública) + **Semáforo 🟢🟡🔴** controlado por el propio refugio. |
| **Fricción con instituciones o política local** | Medio — cambios de gobierno o desconfianza de A.C. | Hub estrictamente **ciudadano y apartidista**; datos municipales mostrados como servicio público informativo. |
| **Poca adopción de la web si todo sigue en DM** | Medio — los usuarios no salen de Instagram. | Tarjetas compartibles irresistibles, botón directo desde bio/Stories/FB y automatización de respuesta *"Comenta ADOPTAR"* con enlace directo. |

---

### Siguiente paso recomendado
Si apruebas esta propuesta integral, el paso inmediato más inteligente es **construir la Fase 0 (la Demo Interactiva Completa)** aquí en tu proyecto `Adopta` —con los 5 módulos funcionando en navegador móvil/escritorio, la estética real de `@adoptaunamascotita_th`, casos realistas de Tehuacán, el generador descargable real de tarjetas 9:16 y 1:1, y las etiquetas transparentes de directorio público— para que puedas probarla en tu celular y llevarla lista a `@adoptaunamascotita_th`.
