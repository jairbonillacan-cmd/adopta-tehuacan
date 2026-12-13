import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { closeModal, openModal, wireAccessibleDialog } from '../vendor/devand-ui/js/motion-engine.js';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  size?: 'default' | 'wide';
}

/**
 * Diálogo nativo `<dialog>` mobile-first impulsado por `devand-ui` + Modern Web Guidance + Emil Kowalski:
 * - En móvil (<640px): hoja inferior (`sheet-slide`) arrastrable 1:1 con rubber-band, umbral de velocidad y cierre asimétrico
 * - En escritorio (>=640px): modal centrado (`fade-scale`) con `scale(0.95)` y cierre rápido
 * - Cero bloqueo de scroll en `body`, `overscroll-behavior: contain` en `:modal` y `::backdrop`, `closedby="any"` + fallback Safari/Firefox
 */
export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'default',
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    const unwireDialog = wireAccessibleDialog(dialog);

    const handleClose = () => {
      onCloseRef.current();
    };
    dialog.addEventListener('close', handleClose);

    return () => {
      dialog.removeEventListener('close', handleClose);
      unwireDialog();
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const isMobileViewport = window.matchMedia('(max-width: 639px)').matches;

    if (open && !dialog.open) {
      openModal(dialog, {
        variant: isMobileViewport ? 'sheet-slide' : 'fade-scale',
      });
    } else if (!open && dialog.open) {
      void closeModal(dialog);
    }
  }, [open]);

  const handleCloseClick = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) {
      void closeModal(dialog);
    } else {
      onClose();
    }
  };

  const dialogNode = (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={`sb-dialog adopta-modal ${size === 'wide' ? 'adopta-modal--wide' : ''}`}
    >
      <div className="modal-window-container w-full">
        <div className="adopta-modal__surface modal-window p-0 gap-0">
          {/* Tirador arrastrable visible únicamente en móvil (<640px) */}
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <div
              className="sb-sheet__handle m-0"
              aria-hidden="true"
              title="Desliza hacia abajo para cerrar"
            />
          </div>

          <div className="flex items-start justify-between gap-3 border-b border-black/8 bg-paper px-4 py-3.5 sm:px-5 sm:py-4">
            <div className="min-w-0">
              <h1 id={titleId} className="text-base font-medium leading-snug text-ink sm:text-lg">
                {title}
              </h1>
              {subtitle && <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={handleCloseClick}
              aria-label="Cerrar ventana"
              className="style-7 for-icon rounded-full surface-container-low shrink-0"
            >
              <X className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} />
            </button>
          </div>

          <div className="d2-modal-scroll overflow-y-auto overscroll-contain px-4 py-4 safe-bottom sm:px-5">
            {children}
          </div>
        </div>
      </div>
    </dialog>
  );

  return typeof document !== 'undefined' ? createPortal(dialogNode, document.body) : null;
}
