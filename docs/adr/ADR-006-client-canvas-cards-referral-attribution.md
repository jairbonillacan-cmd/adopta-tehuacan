# ADR-006: Generador de Tarjetas Virales en HTML5 Canvas Cliente y Atribución `?ref=`

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0 – F3
* **Requisitos PRD:** `FR-14`, `FR-15`, `FR-17`, `NFR-08`

## Contexto
El algoritmo de Instagram prioriza compartidos por DM (*Sends*) y Facebook sigue dominando adopciones locales en Tehuacán. Además, varias tarjetas recientes de `@adoptaunamascotita_th` activaron la etiqueta `Contenido de IA` de Instagram. Se requieren tarjetas nítidas en **9:16** y **1:1** a costo MXN 0 y sin alterar las fotos reales con IA.

## Opciones Consideradas
1. **Renderizado 100% cliente con HTML5 Canvas API + Atribución ligera `?ref=`** *(Elegida)*.
2. **Renderizado en servidor (Puppeteer / Cloudinary):** Excede el límite de 10 ms CPU en Cloudflare Workers Free o genera costos mensuales.
3. **Generación de tarjetas con IA de imagen:** Activa `Contenido de IA` en Meta y distorsiona al animal real.

## Decisión
* Módulo puro `src/lib/cardRenderer.ts` sobre **HTML5 Canvas 2D** que espera `document.fonts.ready`, carga la fotografía real (`crossOrigin = 'anonymous'`), dibuja el marco oficial estilo sticker (logo naricita de corazón, huellitas durazno, atributos y pie personal `Difundido con 🧡 por @handle`) y exporta PNG en **`1080×1920`** (IG Story/WhatsApp) y **`1080×1080`** (Facebook/Feed) usando un **pipeline en 3 capas antifallo para WebViews de IG/FB**:
  1. **Capa 1 (Móvil):** `navigator.share({ files: [pngFile] })` (Web Share API → hoja nativa de iOS/Android).
  2. **Capa 2 (Fallback infalible en Instagram/Facebook WebView):** Renderizar `<img src="data:image/png;base64,...">` visible con `-webkit-touch-callout: default` e instrucción *"Mantén presionada la imagen y elige Guardar en Fotos"* (evitando `blob:` URLs bloqueadas en WKWebView).
  3. **Capa 3 (Escritorio/navegadores nativos):** `<a download="tarjeta.png">` estándar + aviso opcional al detectar UA `Instagram|FBAN|FBAV`.
* Atribución `?ref=<handle>`: en F0 persiste localmente en `localStorage`; en F1+ registra eventos vía `POST /api/ref` en Cloudflare Worker con validación estricta de formato, deduplicación por sesión (`sessionStorage`) y límite de tasa simple.

## Consecuencias
* **Positivas:** Costo cero de servidor, funciona offline en la Demo, descarga < 1.5 s y 0% riesgo de etiqueta `Contenido de IA`.
* **Mitigaciones:** Configurar cabeceras CORS correctas en Storage/R2 para habilitar `crossOrigin = 'anonymous'` en Canvas sin tainted canvas.
