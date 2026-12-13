# Playbook Go-To-Market y Continuidad — Adopta una Mascotita · Tehuacán

**De código a adopción real en la ciudad (Diciembre 2026 → Marzo 2027)**
Documentos vinculados: [PRD.md](./PRD.md) · [ADRs](./adr/README.md) · [Esquema SQL](./database/schema_blueprint.sql) · [Seguridad y Pruebas](./architecture/SECURITY_AND_TEST_PLAN.md)

---

## 1. Acercamiento a `@adoptaunamascotita_th` (Pitch de 20 Minutos)
* **Principio:** Llegar con la **Demo Fase 0 viva en su celular** (su logo, colores y 4 destacadas reales) como regalo co-diseñable, sin presionar ni proponer cambiar su identidad.
* **Agenda:** (0–3 min) Escuchar su mayor cuello de botella actual; (3–10 min) Mostrar en vivo `Adoptar` sin filtro de edad, `Estudio Express` sin etiqueta `Contenido de IA` y el `Mapa de Tehuacán` + tarjeta Story 9:16; (10–15 min) Explicar costo MXN 0/mes, Cero Custodia SAT y Zero-INE LFPDPPP 2025/SABG; (15–20 min) Proponer piloto ligero solo de Fase 1 por 2 semanas.
* **Objeciones clave cubiertas:**
  1. *Costo:* MXN 0/mes en Workers Static Assets + Supabase Free + OpenFreeMap.
  2. *Control:* Su marca es protagonista y nada se publica sin `moderation_status = 'approved'`.
  3. *Tiempo:* Reduce carga real (Estudio Express + Meta Business Suite 1×2 IG/FB + triage de urgencias).
  4. *Dinero/desconfianza:* Cero efectivo en cuentas personales; solo vales directos verificados y especie con recibo.
  5. *Continuidad:* Código MIT documentado + rotación de servicio social de Sistemas (ITT / UTT).

## 2. Guiones por Tipo de Aliado (Fase 2–3)
* **Veterinarias Privadas (meta: 2–3 en F2):** Niveles en especie (*Consultorio Amigo*: 2 revisiones/mes + 1ª consulta gratis a adultos; *Escudo de Salud*: 4 vacunas/mes; *Quirófano Solidario*: 1–2 esterilizaciones + vales consolidados `$150+` MXN). Retorno: adoptantes convertidos en clientes de 10–15 años + presencia en Mapa y tarjetas.
* **Comercio Ancla y Local (Tier 2–3):** *Ta' Barato* (acopio *"Dona 1 kg al pagar"* y mayoreo), *MineraliA* (lote mensual de vales o dije con causa), *Plaza Terraza / Terrazzo / Cafés pet-friendly* (*Consumo con Causa* y sede de *Domingo de Adultos V.I.P.*), *El Paseo / Bazares (Expo Naom)* (módulo bimestral familiar).
* **Corporativos ESR Tier 1 (Fase 3 con métricas):** *Grupo Peñafiel* (ESR +18 años), *Huevo El Calvario*, *PATSA* — entrar vía voluntariado corporativo, Croquetón interno, apoyo en especie para juntas auxiliares o donativo deducible canalizado por A.C. Donataria Autorizada aliada.
* **Refugios Aliados:** Promesa de privacidad total (cero dirección exacta en SQL/UI), control directo del Semáforo 🟢🟡🔴 y difusión gratuita de sus adultos.
* **Universidades y A.C. (Fase 3):** *UTT (Protegiendo Huellas / Villa Dogtores)*, *BUAP*, *ITT*, *UVP*, *CEUNI* (Reto Croquetón + servicio social en Sistemas/Comunicación/Salud) y *TAC A.C. / EDA / Tehuacán Salvaje / Sweet Help* como red ciudadana neutral.

## 3. Plan Anti-"Bus Factor = 1"
1. Cuentas compartidas del proyecto (GitHub org, Cloudflare, Supabase) con `RUNBOOK.md`.
2. Stack estándar y testeado (`Vitest`, `Playwright`, GitHub Actions CI/CD).
3. Convenio de servicio social rotativo con estudiantes de Sistemas del **ITT / TecNM Tehuacán y UTT** desde Fase 2–3.
4. Operación autónoma de bajo mantenimiento (MXN 0/mes) incluso en periodos de baja actividad técnica.

## 4. Calendario Táctico (Dic 2026 → Mar 2027)
* **13–23 Dic 2026 (Sem 1–2):** Construir y desplegar **Fase 0 Demo** (incluyendo **Modo Temporada Responsable Navidad/Reyes**) y presentar a `@adoptaunamascotita_th`.
* **Enero 2027 (Sem 3–6):** Lanzar **Fase 1 MVP** (Supabase + Workers `HTMLRewriter` + Turnstile + Meta Business Suite IG/FB + Canal WhatsApp) sincronizado con el **Festival de la Bendición de los Animales** (*Parque Jardín Guadalupe*) y regreso a clases universitarias.
* **Febrero 2027 (Sem 7–10):** Cerrar 2–3 veterinarias, 3–5 negocios amigos y 2 refugios → activar **Fase 2** (Vales anti-fraude, *Pijamada con un Adulto*, 1er *Domingo de Adultos V.I.P.* y piloto *Vaquita de Colonia*).
* **Marzo 2027 (Sem 11–14):** Invitar formalmente a universidades y A.C. → lanzar **1er Reto Croquetón Universitario**, activar **Pasaporte Post-Adopción completo** y preparar carpeta de métricas para corporativos Tier 1.
