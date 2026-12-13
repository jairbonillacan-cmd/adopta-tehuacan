# ADR-004: Privacy-by-Design sin Almacenamiento de INE/Comprobante (LFPDPPP)

* **Estado:** Propuesto
* **Fecha:** 2026-12-12
* **Fases:** F0 – F3
* **Requisitos PRD:** `FR-05`, `FR-11`, `NFR-05`

## Contexto
`@adoptaunamascotita_th` pide INE y comprobante de domicilio como requisito de adopción responsable. Bajo la **nueva LFPDPPP (DOF 20 de marzo de 2025)** —que abrogó la ley de 2010, extinguió al INAI y transfirió la autoridad federal a la **Secretaría Anticorrupción y Buen Gobierno (SABG)**, con multas de hasta 320,000 UMA—, almacenar copias digitales de identificaciones oficiales en un servidor web comunitario implica alto riesgo legal y de robo de identidad.

## Opciones Consideradas
1. **Pre-Solicitud Web + Verificación Documental Directa (Zero-INE Storage)** *(Elegida)*.
2. **Almacenamiento cifrado de INE en Storage con borrado programado:** Rechazada por superficie de ataque y desconfianza del adoptante.

## Decisión
* El esquema de base de datos y los formularios web **no contienen campos ni columnas** para subir o almacenar imágenes de INE, CURP o comprobantes de domicilio.
* La web captura exclusivamente la Pre-Solicitud de Compatibilidad (datos mínimos + aceptación de los 5 requisitos reales) junto con **Aviso de Privacidad Simplificado e Integral actualizado a la LFPDPPP 2025 / SABG** (jamás citar al extinto INAI) y mecanismo de **Derechos ARCO** (incluyendo oposición a decisiones automatizadas).
* La revisión de INE y domicilio se realiza directamente con el rescatista o refugio responsable en la entrevista/entrega, mostrando al adoptante una guía práctica para colocar marca de agua (*"Uso exclusivo adopción responsable — fecha"*).
* Se prohíben estructuralmente "listas negras / funas públicas" (riesgo de difamación y LFPDPPP 2025); la prevención de malos adoptantes se basa en acuerdo familiar, periodo reflexivo en Navidad/Reyes, entrevista/visita del rescatista y Carta Compromiso Puebla.
* Los registros de `adoption_inquiries` y `foster_applications` se protegen por RLS exclusivo para admins y se depuran periódicamente al cerrar el caso.

## Consecuencias
* **Positivas:** Cumplimiento sólido de LFPDPPP, cero exposición de credenciales oficiales y mayor tasa de finalización de pre-solicitudes.
* **Mitigaciones:** Se preserva intacto el filtro presencial/directo del rescatista mientras se elimina el ruido de curiosos sin compromiso.
