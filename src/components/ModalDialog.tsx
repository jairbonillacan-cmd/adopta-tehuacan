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
 * - En escritorio (>=640px): modal centrado (`fade-scale`) con `scale(0.96)` y cierre rápido (`150ms`)
 * - Portal directo a `document.body`, `overscroll-behavior: contain`, `closedby="any"` + fallback Safari/Firefox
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
  const subtitleId = useId();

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
      aria-describedby={subtitle ? subtitleId : undefined}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={`sb-dialog adopta-modal ${size === 'wide' ? 'adopta-modal--wide' : ''}`}
    >
      <div className="modal-window-container w-full">
        <div className="adopta-modal__surface modal-window p-0 gap-0">
          {/* Cabecera unificada con tirador táctil integrado sin costura en móvil */}
          <div className="border-b border-black/8 bg-paper">
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <div
                className="sb-sheet__handle m-0"
                aria-hidden="true"
                title="Desliza hacia abajo para cerrar"
              />
            </div>

            <div className="flex items-start justify-between gap-3 px-4 pb-3.5 pt-1 sm:px-5 sm:py-4">
              <div className="min-w-0 flex-1">
                <h1 id={titleId} className="break-words text-base font-medium leading-snug text-ink sm:text-lg">
                  {title}
                </h1>
                {subtitle && (
                  <p id={subtitleId} className="mt-0.5 break-words text-xs text-ink-muted sm:text-sm">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleCloseClick}
                aria-label="Cerrar ventana"
                className="style-7 for-icon rounded-full surface-container-low shrink-0"
              >
                <X className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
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
