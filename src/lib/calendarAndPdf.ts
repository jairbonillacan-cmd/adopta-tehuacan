import { OFFICIAL_HIGHLIGHTS } from '../data/seedTehuacan';
import type { Pet } from '../types/domain';

export interface CalendarReminderInput {
  title: string;
  description: string;
  location: string;
  startsAtIso: string;
  endsAtIso?: string;
}

function toCompactUtc(iso: string): string {
  const d = new Date(iso);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

/**
 * Enlace HTTPS directo a Google Calendar: funciona sin bloqueos dentro de WebViews de Instagram y Facebook (ADR-010).
 */
export function buildGoogleCalendarUrl(input: CalendarReminderInput): string {
  const start = toCompactUtc(input.startsAtIso);
  const end = input.endsAtIso
    ? toCompactUtc(input.endsAtIso)
    : toCompactUtc(new Date(new Date(input.startsAtIso).getTime() + 2 * 60 * 60 * 1000).toISOString());

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: input.title,
    dates: `${start}/${end}`,
    details: input.description,
    location: input.location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Genera contenido RFC 5545 (.ics) para Apple Calendar / Outlook.
 */
export function buildIcsContent(input: CalendarReminderInput): string {
  const uid = `adopta-th-${Date.now()}@adopta-tehuacan.local`;
  const dtStamp = toCompactUtc(new Date().toISOString());
  const dtStart = toCompactUtc(input.startsAtIso);
  const dtEnd = input.endsAtIso
    ? toCompactUtc(input.endsAtIso)
    : toCompactUtc(new Date(new Date(input.startsAtIso).getTime() + 2 * 60 * 60 * 1000).toISOString());

  const clean = (s: string) => s.replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Adopta una Mascotita Tehuacan//Hub Ciudadano//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${clean(input.title)}`,
    `DESCRIPTION:${clean(input.description)}`,
    `LOCATION:${clean(input.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadIcsFile(input: CalendarReminderInput, filename: string): void {
  const content = buildIcsContent(input);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.ics') ? filename : `${filename}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Abre una ventana limpia lista para guardar como PDF / imprimir la Carta Compromiso Puebla (FR-25 / ADR-010).
 * 100% cliente, cero subida de INE ni datos personales a servidores.
 */
export function openAdoptionContractPrintView(pet: Pet, applicantName: string): void {
  const today = new Date().toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const safe = (v: string) =>
    v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const html = `<!doctype html>
<html lang="es-MX">
<head>
  <meta charset="utf-8" />
  <title>Carta Compromiso de Adopción — ${safe(pet.name)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #111; max-width: 720px; margin: 24px auto; padding: 24px; line-height: 1.5; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .sub { color: #57534E; font-size: 13px; margin-bottom: 18px; border-bottom: 2px solid #F58220; padding-bottom: 12px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #FFF9F5; padding: 14px; border: 1px solid #F0D6BF; border-radius: 10px; margin-bottom: 18px; font-size: 13px; }
    h2 { font-size: 14px; margin: 16px 0 8px; }
    ol { padding-left: 20px; font-size: 13px; }
    li { margin-bottom: 6px; }
    .note { font-size: 11px; color: #57534E; background: #F7F7F5; padding: 10px; border-radius: 8px; margin-top: 14px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 44px; font-size: 12px; text-align: center; }
    .line { border-top: 1px solid #111; padding-top: 6px; }
    @media print { .no-print { display: none; } body { margin: 0; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:16px;text-align:right;">
    <button onclick="window.print()" style="background:#111;color:#fff;border:0;padding:10px 16px;border-radius:8px;cursor:pointer;font-weight:600;">Guardar como PDF / Imprimir</button>
  </div>
  <h1>Carta Compromiso de Adopción Responsable</h1>
  <div class="sub">Adopta una Mascotita · Tehuacán, Puebla · Emitida el ${safe(today)}</div>
  <div class="grid">
    <div><strong>Mascotita:</strong> ${safe(pet.name)} (${pet.species === 'dog' ? 'Perro' : 'Gato'})</div>
    <div><strong>Estado de salud:</strong> ${pet.isSterilized ? 'Esterilizado' : 'Esterilización pendiente'} · ${pet.isVaccinated ? 'Vacunado' : 'Vacuna por confirmar'}</div>
    <div><strong>Adoptante:</strong> ${safe(applicantName || '____________________________')}</div>
    <div><strong>Rescatista / Origen:</strong> ${safe(pet.sourceLabel)}</div>
  </div>
  <h2>Cláusulas de Tenencia Responsable (Alineadas a la Ley de Bienestar Animal del Estado de Puebla)</h2>
  <ol>
    <li><strong>Trato digno y vida en interior:</strong> El adoptante se compromete a brindarle alimentación adecuada, agua fresca diaria, atención veterinaria preventiva/urgente y vida integrada al hogar; queda prohibido mantenerlo permanentemente en azotea, amarrado, en abandono, o destinarlo a lucro, venta o cría.</li>
    <li><strong>Identificación permanente:</strong> La mascotita portará collar y placa identificadora con teléfono actualizado del adoptante.</li>
    <li><strong>Esterilización obligatoria:</strong> ${
      pet.isSterilized
        ? 'La mascotita se entrega ya esterilizada.'
        : 'Por tratarse de un ejemplar joven, el adoptante se compromete a esterilizarlo entre el 5.º y 8.º mes de vida y enviar comprobante veterinario dentro de los 15 días posteriores.'
    }</li>
    <li><strong>Seguimiento y requisitos comunitarios:</strong> El adoptante confirma los compromisos de @adoptaunamascotita_th (${safe(OFFICIAL_HIGHLIGHTS.requisitos.join(' · '))}).</li>
    <li><strong>Devolución obligatoria por fuerza mayor:</strong> Si por causa grave el adoptante no pudiera continuar con su cuidado, se compromete a devolverla únicamente al rescatista o refugio original; queda estrictamente prohibido regalarla o abandonarla a terceros.</li>
    <li><strong>Aviso oportuno:</strong> Notificar en un plazo máximo de 24 a 72 horas al responsable en caso de extravío o fallecimiento.</li>
  </ol>
  <div class="note">
    <strong>Protección de Datos Personales (LFPDPPP 2025 — SABG):</strong> Este documento se genera únicamente en tu dispositivo. Adopta una Mascotita no almacena fotografías de INE ni comprobantes en servidores web; su exhibición se realiza directamente entre rescatista y adoptante al momento de la entrega.
  </div>
  <div class="sigs">
    <div><div class="line">Firma del Adoptante (y huella opcional)</div></div>
    <div><div class="line">Firma del Rescatista / Persona Responsable</div></div>
  </div>
</body>
</html>`;

  const w = window.open('', '_blank', 'noopener,noreferrer');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}
