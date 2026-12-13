# ADR-009: Mapa Interactivo de Tehuacán y Alrededores (MapLibre GL JS + OpenFreeMap)

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0 – F3
* **Requisitos PRD:** `FR-22`, `FR-24`, `NFR-01`, `NFR-07`, `NFR-08`

## Contexto
La comunidad necesita visualizar en un mapa real de Tehuacán, sus **12 juntas auxiliares** y **municipios vecinos** (Santiago Miahuatlán, Ajalpan, Altepexi, San Gabriel Chilac, Tepanco de López, Zapotitlán, Coxcatlán) dónde habrá próximas jornadas de vacunación/esterilización, dónde ya hubo cobertura histórica (para detectar zonas sin atención > 6 meses), el Centro de Bienestar Animal (*Los Bungalows*), veterinarias aliadas y puntos de acopio — a costo MXN 0/mes y sin exponer direcciones de refugios.

## Opciones Consideradas
1. **MapLibre GL JS + OpenFreeMap (`https://tiles.openfreemap.org/styles/positron` o `liberty`) con `React.lazy`** *(Elegida)*.
2. **Google Maps Platform / Mapbox GL JS:** Requieren tarjeta de crédito, API keys y conllevan riesgo de cobros ante picos virales.
3. **Leaflet + teselas raster públicas de OSM:** No apto para tráfico intensivo sobre servidores comunitarios OSM y menor rendimiento en capas vectoriales/calor.

## Decisión
* Renderizar con **MapLibre GL JS** sobre estilos vectoriales gratuitos de **OpenFreeMap** (MXN 0, sin API key, sin tarjeta, sin límites restrictivos), configurando `setWorkerUrl` para Vite.
* Cargar el mapa en chunk diferido (`React.lazy` + `Suspense`) para proteger el presupuesto de bundle inicial (`NFR-01` < 220 KB gzip).
* Centro inicial en Tehuacán (`lng: -97.3942, lat: 18.4628`, zoom `12.2`) y tabla `map_campaigns` (`status IN ('upcoming', 'completed')`, `locality_name`, `pets_served_count`, `starts_at`) que calcula automáticamente brechas de cobertura (> 180 días sin campaña por localidad).
* **Privacidad estricta:** Solo se georreferencian con pin exacto campañas públicas, clínicas veterinarias, puntos de acopio y plazas de eventos. Refugios (`shelter`) y hogares temporales (`foster_applications`) jamás exponen coordenadas exactas.

## Consecuencias
* **Positivas:** Mapa nativo fluido a costo cero, inteligencia cívica real para dirigir jornadas en juntas auxiliares y protección total de refugios.
* **Mitigaciones:** Proveer siempre una vista alterna en **Lista filtrable por Junta Auxiliar / Municipio** para equipos sin WebGL o con conexión inestable.
