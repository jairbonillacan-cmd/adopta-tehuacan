import { useEffect, useState } from 'react';
import { Check, Copy, Download, Share2, Smartphone } from 'lucide-react';
import {
  isMetaInAppBrowser,
  renderPetSocialCard,
  shareOrDownloadCard,
  type CardFormat,
  type RenderedCardResult,
} from '../lib/cardRenderer';
import { buildFacebookGroupCopy } from '../lib/hashtagsAndCopy';
import type { AllyProfile, Pet } from '../types/domain';
import { ModalDialog } from './ModalDialog';
import { SegmentedTabs } from './ui/SegmentedTabs';
import { useToast } from './ui/ToastProvider';

interface ShareCardModalProps {
  pet: Pet | null;
  ally: AllyProfile;
  onClose: () => void;
  onCardShared: (pet: Pet) => void;
}

const FORMAT_OPTIONS = [
  { value: 'story_9_16', label: 'Historia 9:16' },
  { value: 'square_1_1', label: 'Post 1:1' },
] as const;

export function ShareCardModal({ pet, ally, onClose, onCardShared }: ShareCardModalProps) {
  const { showToast } = useToast();
  const [format, setFormat] = useState<CardFormat>('story_9_16');
  // Derivado con override explícito del usuario (cero desincronización con ally.visibilityMode)
  const [creditOverride, setCreditOverride] = useState<boolean | null>(null);
  const [rendered, setRendered] = useState<RenderedCardResult | null>(null);
  const [rendering, setRendering] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<'fb' | 'link' | null>(null);

  const includeCredit = creditOverride ?? ally.visibilityMode !== 'anonymous';
  const inMetaWebView = isMetaInAppBrowser();

  useEffect(() => {
    if (!pet) return undefined;
    let cancelled = false;
    setRendering(true);
    setStatusMessage('');

    renderPetSocialCard({
      pet,
      format,
      allyHandle: includeCredit ? ally.handle : undefined,
    })
      .then((res) => {
        if (!cancelled) {
          setRendered(res);
          setRendering(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRendering(false);
          setStatusMessage('No se pudo renderizar la vista previa en este navegador.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pet, format, includeCredit, ally.handle]);

  if (!pet) return null;

  const cleanHandle = ally.handle.replace(/^@/, '');
  const refUrl = `${window.location.origin}/#mascota=${pet.slug}?ref=${encodeURIComponent(cleanHandle)}`;
  const fbText = buildFacebookGroupCopy(pet, includeCredit ? ally.handle : undefined);

  const handleExport = async () => {
    if (!rendered) return;
    const outcome = await shareOrDownloadCard(
      rendered,
      `Ayúdame a encontrar hogar para ${pet.name} en Tehuacán: ${refUrl}`,
    );
    onCardShared(pet);
    if (outcome === 'shared') {
      setStatusMessage('Hoja de compartir abierta. Se sumó 1 difusión a tu perfil.');
      showToast('Difusión sumada a tu perfil', 'success');
    } else if (outcome === 'downloaded') {
      setStatusMessage('Imagen guardada en PNG sin etiqueta de IA. Se sumó 1 difusión a tu perfil.');
      showToast('Tarjeta PNG guardada', 'success');
    } else {
      setStatusMessage(
        'Dentro de Instagram o Facebook móvil, mantén presionada la imagen de arriba y elige "Guardar en Fotos".',
      );
    }
  };

  const handleCopyText = async (text: string, type: 'fb' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(type);
      onCardShared(pet);
      showToast(type === 'fb' ? 'Texto para Facebook copiado' : 'Enlace personal copiado', 'success');
      setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      setStatusMessage('Copia manualmente el texto seleccionándolo.');
    }
  };

  return (
    <ModalDialog
      open={Boolean(pet)}
      onClose={onClose}
      title={`Tarjeta para difundir a ${pet.name}`}
      subtitle="Renderizada localmente sobre foto real — cero etiqueta de IA en Instagram"
      size="wide"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <SegmentedTabs
            ariaLabel="Formato de tarjeta"
            options={FORMAT_OPTIONS}
            value={format}
            onChange={setFormat}
          />

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ink-secondary">
            <input
              type="checkbox"
              checked={includeCredit}
              onChange={(e) => setCreditOverride(e.target.checked)}
              className="h-4 w-4 accent-brand"
            />
            <span>Firmar como @{cleanHandle}</span>
          </label>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-black/8 bg-paper p-3.5">
          {rendering || !rendered ? (
            <div className="flex h-64 w-full items-center justify-center text-sm text-ink-muted">
              Generando tarjeta en alta resolución...
            </div>
          ) : (
            <img
              src={rendered.dataUrl}
              alt={`Tarjeta de adopción de ${pet.name}`}
              className={`webview-save-img rounded-xl border border-black/8 shadow-xs ${
                format === 'story_9_16' ? 'max-h-[380px] w-auto' : 'max-h-[310px] w-auto'
              }`}
            />
          )}
          <p className="mt-2.5 flex items-center gap-1.5 text-center text-xs text-ink-muted">
            <Smartphone className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
            <span>
              {inMetaWebView
                ? 'Mantén presionada la imagen y toca "Guardar en Fotos".'
                : 'En celular también puedes mantener presionada la imagen o usar Compartir.'}
            </span>
          </p>
        </div>

        {statusMessage && (
          <p className="rounded-xl bg-peach-50 px-3 py-2 text-xs font-medium text-brand-ink">
            {statusMessage}
          </p>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            disabled={!rendered}
            onClick={handleExport}
            className="style-7 primary-container on-primary-container-text slim rounded-xl"
          >
            {'canShare' in navigator ? (
              <Share2 className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Download className="h-4 w-4" strokeWidth={1.5} />
            )}
            <span>Guardar / Compartir</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopyText(fbText, 'fb')}
            className="style-7 surface-container-low slim rounded-xl text-ink"
          >
            {copiedTarget === 'fb' ? (
              <Check className="h-4 w-4 text-emerald-700" strokeWidth={1.75} />
            ) : (
              <Copy className="h-4 w-4" strokeWidth={1.5} />
            )}
            <span>{copiedTarget === 'fb' ? 'Copiado' : 'Texto Facebook'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopyText(refUrl, 'link')}
            className="style-7 surface-container slim rounded-xl text-ink"
          >
            {copiedTarget === 'link' ? (
              <Check className="h-4 w-4 text-emerald-700" strokeWidth={1.75} />
            ) : (
              <Copy className="h-4 w-4" strokeWidth={1.5} />
            )}
            <span>{copiedTarget === 'link' ? 'Copiado' : 'Copiar enlace'}</span>
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
