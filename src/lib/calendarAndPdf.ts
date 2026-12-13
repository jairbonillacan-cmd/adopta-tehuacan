import { OFFICIAL_HIGHLIGHTS } from '../data/seedTehuacan';
import type { Pet } from '../types/domain';
import { formatLocalDate, sanitizeText } from './sanitize';

export interface CalendarReminderInput {
  title: string;
  description: string;
  location: string;
  startsAtIso: string;
  endsAtIso?: string;
}

function parseSafeDate(iso: string): Date {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return new Date();
  }
  return d;
}

function toCompactUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function sanitizeFilename(raw: string, ext: string): string {
  const base = raw
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return `${base || 'recordatorio-adopta-th'}.${ext}`;
}

/**
 * Enlace HTTPS directo a Google Calendar: funciona sin bloqueos dentro de WebViews de Instagram y Facebook (ADR-010).
 */
export function buildGoogleCalendarUrl(input: CalendarReminderInput): string {
  const startDate = parseSafeDate(input.startsAtIso);
  const endDate = input.endsAtIso
    ? parseSafeDate(input.endsAtIso)
    : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: sanitizeText(input.title, 160),
    dates: `${toCompactUtc(startDate)}/${toCompactUtc(endDate)}`,
    details: sanitizeText(input.description, 500),
    location: sanitizeText(input.location, 160),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Genera contenido RFC 5545 (.ics) correctamente escapado para Apple Calendar / Outlook.
 */
export function buildIcsContent(input: CalendarReminderInput): string {
  const randomSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : String(Date.now());
  const uid = `adopta-th-${randomSuffix}@adopta-tehuacan.local`;
  const startDate = parseSafeDate(input.startsAtIso);
  const endDate = input.endsAtIso
    ? parseSafeDate(input.endsAtIso)
    : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Adopta una Mascotita Tehuacan//Hub Ciudadano//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toCompactUtc(new Date())}`,
    `DTSTART:${toCompactUtc(startDate)}`,
    `DTEND:${toCompactUtc(endDate)}`,
    `SUMMARY:${escapeIcsText(sanitizeText(input.title, 160))}`,
    `DESCRIPTION:${escapeIcsText(sanitizeText(input.description, 500))}`,
    `LOCATION:${escapeIcsText(sanitizeText(input.location, 160))}`,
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
  a.download = sanitizeFilename(filename.replace(/\.ics$/i, ''), 'ics');
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function escapeHtml(v: string): string {
  return v
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Construye el HTML declarativo (cero scripts inline, cero `onclick`) de la Carta Compromiso Puebla (FR-25 / ADR-010).
 */
export function buildAdoptionContractHtml(pet: Pet, applicantName: string): string {
  const today = formatLocalDate(new Date().toISOString(), 'long');
  const safeApplicant = sanitizeText(applicantName, 80) || '____________________________';

  return `<!doctype html>
<html lang="es-MX">
<head>
  <meta charset="utf-8" />
  <title>Carta Compromiso de Adopción — ${escapeHtml(pet.name)}</title>
  <style>
    @page { margin: 16mm; }
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #111113; max-width: 720px; margin: 0 auto; padding: 16px; line-height: 1.5; }
    h1 { font-size: 20px; margin: 0 0 4px; letter-spacing: -0.02em; }
    .sub { color: #5E5E66; font-size: 13px; margin-bottom: 18px; border-bottom: 1.5px solid #111113; padding-bottom: 12px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #F6F6F8; padding: 14px; border: 1px solid #E6E6EB; border-radius: 14px; margin-bottom: 18px; font-size: 13px; }
    h2 { font-size: 14px; margin: 16px 0 8px; }
    ol { padding-left: 20px; font-size: 13px; }
    li { margin-bottom: 6px; }
    .note { font-size: 11px; color: #48484F; background: #F6F6F8; border: 1px solid #E6E6EB; padding: 10px 12px; border-radius: 12px; margin-top: 14px; }
    .sigs { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; margin-top: 44px; font-size: 12px; text-align: center; }
    .line { border-top: 1px solid #111113; padding-top: 6px; }
  </style>
</head>
<body>
  <h1>Carta Compromiso de Adopción Responsable</h1>
  <div class="sub">Adopta una Mascotita · Tehuacán, Puebla · Emitida el ${escapeHtml(today)}</div>
  <div class="grid">
    <div><strong>Mascotita:</strong> ${escapeHtml(pet.name)} (${pet.species === 'dog' ? 'Perro' : 'Gato'})</div>
    <div><strong>Estado de salud:</strong> ${pet.isSterilized ? 'Esterilizado' : 'Esterilización pendiente'} · ${pet.isVaccinated ? 'Vacunado' : 'Vacuna por confirmar'}</div>
    <div><strong>Adoptante:</strong> ${escapeHtml(safeApplicant)}</div>
    <div><strong>Rescatista / Origen:</strong> ${escapeHtml(pet.sourceLabel)}</div>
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
    <li><strong>Seguimiento y requisitos comunitarios:</strong> El adoptante confirma los compromisos de @adoptaunamascotita_th (${escapeHtml(OFFICIAL_HIGHLIGHTS.requisitos.join(' · '))}).</li>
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
}

/**
 * Imprime / guarda como PDF la Carta Compromiso 100% en cliente sin `document.write`, sin JS inline
 * y sin abrir pestañas `about:blank` bloqueadas por `noopener` (CSP-safe).
 */
export function openAdoptionContractPrintView(pet: Pet, applicantName: string): boolean {
  if (typeof document === 'undefined') return false;
  const html = buildAdoptionContractHtml(pet, applicantName);

  const iframe = document.createElement('iframe');
  iframe.title = `Carta Compromiso de Adopción — ${pet.name}`;
  iframe.setAttribute('aria-hidden', 'true');
  iframe.setAttribute('sandbox', 'allow-modals allow-same-origin');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';

  const cleanup = () => {
    window.setTimeout(() => iframe.remove(), 1200);
  };

  iframe.addEventListener(
    'load',
    () => {
      const win = iframe.contentWindow;
      if (!win) {
        cleanup();
        return;
      }
      win.addEventListener('afterprint', cleanup, { once: true });
      try {
        win.focus();
        win.print();
      } catch {
        // Fallback: descarga archivo HTML listo para imprimir/guardar como PDF
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = sanitizeFilename(`carta-compromiso-${pet.slug}`, 'html');
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      }
      window.setTimeout(cleanup, 60_000);
    },
    { once: true },
  );

  iframe.srcdoc = html;
  document.body.appendChild(iframe);
  return true;
}
