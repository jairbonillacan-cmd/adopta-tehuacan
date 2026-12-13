# ADR-003: Arquitectura Cero Custodia de Efectivo (Cumplimiento SAT)

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0, F2 – F3
* **Requisitos PRD:** `FR-07`, `FR-08`, `FR-09`, `NFR-06`

## Contexto
En México, recaudar donativos en cuentas bancarias personales sin ser Donataria Autorizada conlleva presunción de ingresos gravables (ISR), discrepancia fiscal, bloqueos bancarios y vulnerabilidad reputacional.

## Opciones Consideradas
1. **Arquitectura Cero Custodia ("Zero-Custody Vouchers & In-Kind")** *(Elegida)*.
2. **Cuenta personal o Mercado Pago personal de la administradora:** Rechazada por alto riesgo fiscal (SAT) y desconfianza ciudadana.
3. **Constituir A.C. + Donataria Autorizada desde Día 1:** Rechazada para F0–F2 por costo notarial, plazos largos y carga contable prematura.

## Decisión
* Imponer en esquema SQL (`CHECK (funding_channel IN ('vet_voucher', 'in_kind_store', 'authorized_ac'))`) y en la interfaz la imposibilidad de registrar CLABEs personales de recaudación.
* Toda cooperación genera un **folio único** vinculado a una veterinaria aliada o tienda verificada (`provider_org_id`), o redirige a la cuenta institucional de una A.C. formalmente constituida.
* **Doble Estado Anti-Fraude (`voucher_pledges`):** Todo aporte declarado por un ciudadano nace como `proof_status = 'declared'` y **jamás mueve** `covered_amount_mxn`, `allies.verified_amount_mxn` ni el feed público de prueba social hasta ser verificado (`verified_by_provider` o `verified_by_admin`).
* **Umbrales Reales por Canal:** Micro-aportes de `$30–$100` MXN se canalizan a **especie/acopio** (*Ta' Barato* / tiendas aliadas) o **Consumo con Causa**; los **Vales Directos a Veterinaria** operan por servicio completo (`$150+` MXN o abono consolidado de *Vaquita de Colonia*) para evitar saturar la contabilidad de clínicas locales.
* El cierre de cada causa (`status = 'completed'`) requiere adjuntar evidencia pública (`transparency_receipt_url`: nota veterinaria o foto de entrega en especie).
* Patrocinadores corporativos Tier 1 (empresas ESR como Peñafiel) se canalizan vía donativo en especie, voluntariado corporativo o alianza con A.C. Donataria Autorizada en Fase 3.

## Consecuencias
* **Positivas:** Riesgo fiscal nulo para las administradoras; transparencia auditable en Tehuacán; incentivo real para veterinarias y comercios locales.
* **Mitigaciones:** Fricción levemente mayor al pagar directo en clínica → flujo claro en 2 pasos (copiar folio + botón directo a WhatsApp de la clínica aliada).
