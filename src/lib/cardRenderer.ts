import type { Pet } from '../types/domain';
import { safeImageUrl } from './sanitize';

export type CardFormat = 'story_9_16' | 'square_1_1';

export interface CardRenderOptions {
  pet: Pet;
  format: CardFormat;
  allyHandle?: string;
  customBadge?: string;
}

export interface RenderedCardResult {
  dataUrl: string;
  blob: Blob | null;
  filename: string;
  width: number;
  height: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPaw(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  const toes = [
    [-18, -8, -0.35],
    [-6, -18, -0.1],
    [8, -18, 0.1],
    [20, -8, 0.35],
  ];
  for (const [tx, ty, rot] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, 6.5, 9, rot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHeartNoseLogo(ctx: CanvasRenderingContext2D, cx: number, cy: number, scale: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Heart nose
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(-6, 6, -24, -4, -24, -18);
  ctx.bezierCurveTo(-24, -28, -16, -34, -8, -34);
  ctx.bezierCurveTo(-3, -34, -1, -30, 0, -27);
  ctx.bezierCurveTo(1, -30, 3, -34, 8, -34);
  ctx.bezierCurveTo(16, -34, 24, -28, 24, -18);
  ctx.bezierCurveTo(24, -4, 6, 6, 0, 14);
  ctx.fill();

  // Smile
  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(0, 26, -12, 34, -22, 34);
  ctx.bezierCurveTo(-30, 34, -36, 30, -39, 24);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, 14);
  ctx.bezierCurveTo(0, 26, 12, 34, 22, 34);
  ctx.bezierCurveTo(30, 34, 36, 30, 39, 24);
  ctx.stroke();

  // Whiskers (monochrome ink + soft slate)
  const whiskers: Array<[number, number, number, number, string]> = [
    [-54, -12, -34, -8, '#5E5E66'],
    [-58, 2, -36, 2, '#111113'],
    [-52, 16, -34, 11, '#111113'],
    [54, -12, 34, -8, '#5E5E66'],
    [58, 2, 36, 2, '#111113'],
    [52, 16, 34, 11, '#111113'],
  ];
  for (const [x1, y1, x2, y2, col] of whiskers) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Renderiza tarjetas reales en HTML5 Canvas 2D sin IA generativa (ADR-006).
 * Evita la etiqueta "Contenido de IA" en Instagram y funciona offline.
 */
export async function renderPetSocialCard(options: CardRenderOptions): Promise<RenderedCardResult> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback safely to system fonts if FontFaceSet rejects
    }
  }

  const isStory = options.format === 'story_9_16';
  const width = 1080;
  const height = isStory ? 1920 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D no disponible en este navegador');
  }

  // Clean monochrome gallery card background
  ctx.fillStyle = '#F6F6F8';
  ctx.fillRect(0, 0, width, height);

  // Subtle neutral paw marks in corners
  drawPaw(ctx, 96, 110, 1.4, '#E4E4E9');
  drawPaw(ctx, width - 96, 110, 1.4, '#E4E4E9');
  drawPaw(ctx, 96, height - 110, 1.25, '#E4E4E9');
  drawPaw(ctx, width - 96, height - 110, 1.25, '#E4E4E9');

  // Top brand emblem
  const logoY = isStory ? 135 : 88;
  drawHeartNoseLogo(ctx, width / 2, logoY, isStory ? 0.95 : 0.72);
  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.font = `700 ${isStory ? 26 : 21}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText('ADOPTA UNA MASCOTITA · TEHUACÁN', width / 2, logoY + (isStory ? 66 : 52));

  // Sticker photo card frame
  const photoSize = isStory ? 740 : 490;
  const photoX = (width - photoSize) / 2;
  const photoY = isStory ? 260 : 170;

  ctx.save();
  ctx.shadowColor = 'rgba(17, 17, 17, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, photoX - 18, photoY - 18, photoSize + 36, photoSize + 36, 42);
  ctx.fill();
  ctx.restore();

  try {
    const img = await loadImage(safeImageUrl(options.pet.photoUrl));
    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, photoSize, photoSize, 28);
    ctx.clip();
    const scale = Math.max(photoSize / img.width, photoSize / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    ctx.drawImage(img, photoX + (photoSize - drawW) / 2, photoY + (photoSize - drawH) / 2, drawW, drawH);
    ctx.restore();
  } catch {
    ctx.fillStyle = '#EAEAEF';
    drawRoundedRect(ctx, photoX, photoY, photoSize, photoSize, 28);
    ctx.fill();
  }

  // Drawn monochrome ink heart near sticker corner
  ctx.save();
  ctx.translate(photoX + photoSize - 10, photoY + 46);
  ctx.rotate(0.18);
  ctx.strokeStyle = '#111113';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.bezierCurveTo(-24, 0, -26, -24, -10, -24);
  ctx.bezierCurveTo(-2, -24, 0, -16, 0, -13);
  ctx.bezierCurveTo(0, -16, 2, -24, 10, -24);
  ctx.bezierCurveTo(26, -24, 24, 0, 0, 18);
  ctx.stroke();
  ctx.restore();

  // Headline
  const titleY = photoY + photoSize + (isStory ? 115 : 82);
  ctx.fillStyle = '#111111';
  ctx.font = `700 ${isStory ? 84 : 62}px "Caveat", cursive, system-ui`;
  const headline = options.pet.isBondedPair ? '¡En adopción juntos!' : '¡En adopción!';
  ctx.fillText(headline, width / 2, titleY);

  // Monochrome ink underline swoosh
  ctx.strokeStyle = '#111113';
  ctx.lineWidth = isStory ? 8 : 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(width / 2 - (isStory ? 190 : 140), titleY + 18);
  ctx.quadraticCurveTo(width / 2, titleY + 4, width / 2 + (isStory ? 190 : 140), titleY + 18);
  ctx.stroke();

  // Pet name + zone (clamped maxWidth so extreme names never bleed past card margins)
  ctx.fillStyle = '#111111';
  ctx.font = `700 ${isStory ? 44 : 32}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText(
    `${options.pet.name} · ${options.pet.publicZone}`,
    width / 2,
    titleY + (isStory ? 82 : 60),
    width - 140,
  );

  // 3 clean attribute pills
  const pills = [
    options.pet.sex === 'female' ? 'Hembra' : options.pet.sex === 'male' ? 'Macho' : 'Pareja',
    options.pet.isSterilized ? 'Esterilizado' : 'Sano',
    options.pet.adultSuperpowers[0] ?? options.pet.ageDisplay,
  ];
  const pillY = titleY + (isStory ? 124 : 84);
  const pillH = isStory ? 62 : 48;
  const gap = 18;
  const totalPillW = width - 140;
  const pillW = (totalPillW - gap * 2) / 3;

  pills.forEach((label, idx) => {
    const px = 70 + idx * (pillW + gap);
    ctx.fillStyle = '#EAEAEF';
    drawRoundedRect(ctx, px, pillY, pillW, pillH, 999);
    ctx.fill();
    ctx.fillStyle = '#111113';
    ctx.font = `600 ${isStory ? 24 : 19}px "DM Sans", system-ui, sans-serif`;
    const clipped = label.length > 22 ? `${label.slice(0, 21)}…` : label;
    ctx.fillText(clipped, px + pillW / 2, pillY + pillH / 2 + (isStory ? 9 : 7), pillW - 24);
  });

  // Superpower / custom badge line
  if (isStory) {
    const noteY = pillY + 135;
    ctx.fillStyle = '#57534E';
    ctx.font = '500 28px "DM Sans", system-ui, sans-serif';
    const noteText =
      options.customBadge ??
      (options.pet.lifeStage !== 'young'
        ? 'Adopción responsable en Tehuacán · Compañero adulto listo para casa'
        : 'Adopción responsable en Tehuacán · Sin costo por adoptar');
    ctx.fillText(noteText, width / 2, noteY, width - 140);
  }

  // Bottom CTA pill
  const ctaY = isStory ? height - 300 : height - 122;
  const ctaH = isStory ? 92 : 68;
  ctx.fillStyle = '#111113';
  drawRoundedRect(ctx, 110, ctaY, width - 220, ctaH, 999);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 ${isStory ? 30 : 23}px "DM Sans", system-ui, sans-serif`;
  ctx.fillText(
    '@adoptaunamascotita_th · Escríbenos o abre el enlace',
    width / 2,
    ctaY + ctaH / 2 + (isStory ? 11 : 8),
    width - 260,
  );

  // Ally credit line (opt-in attribution)
  if (options.allyHandle) {
    const cleanHandle = options.allyHandle.startsWith('@') ? options.allyHandle : `@${options.allyHandle}`;
    ctx.fillStyle = '#48484F';
    ctx.font = `600 ${isStory ? 28 : 20}px "DM Sans", system-ui, sans-serif`;
    ctx.fillText(
      `Difundido por ${cleanHandle} · Tehuacán, Puebla`,
      width / 2,
      ctaY + ctaH + (isStory ? 62 : 34),
      width - 140,
    );
  }

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  const filename = `adopta-th-${options.pet.slug}-${isStory ? 'story' : 'facebook'}.png`;

  return { dataUrl, blob, filename, width, height };
}

export function isMetaInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Instagram|FBAN|FBAV/i.test(navigator.userAgent);
}

/**
 * Pipeline de exportación en 3 capas compatible con WebViews de Instagram/Facebook (ADR-006).
 */
export async function shareOrDownloadCard(
  rendered: RenderedCardResult,
  shareText: string,
): Promise<'shared' | 'downloaded' | 'longpress_required'> {
  if (rendered.blob && typeof navigator !== 'undefined' && 'canShare' in navigator) {
    try {
      const file = new File([rendered.blob], rendered.filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Adopta una Mascotita · Tehuacán',
          text: shareText,
        });
        return 'shared';
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }

  if (isMetaInAppBrowser()) {
    return 'longpress_required';
  }

  const a = document.createElement('a');
  a.href = rendered.dataUrl;
  a.download = rendered.filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  return 'downloaded';
}
