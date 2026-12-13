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
 * Diálogo nativo `<dialog>` mobile-first impulsado por `devand-ui` + `tasks.devand.net`:
 * - En móvil (<640px): hoja inferior (`sheet-slide`) arrastrable 1:1 con rubber-band
 * - En escritorio (>=640px): modal 32px (`fade-scale`) con scrim blur y cierre rápido (`150ms`)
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
        <div className="adopta-modal__surface modal-window gap-0 p-0">
          {/* Cabecera unificada limpia sin doble tono */}
          <div className="border-b border-line bg-pane">
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <div
                className="sb-sheet__handle m-0"
                aria-hidden="true"
                title="Desliza hacia abajo para cerrar"
              />
            </div>

            <div className="flex items-start justify-between gap-3 px-5 pb-4 pt-1.5 sm:px-6 sm:py-5">
              <div className="min-w-0 flex-1">
                <h2
                  id={titleId}
                  className="break-words text-lg font-semibold leading-snug tracking-[-0.02em] text-ink sm:text-[20px]"
                >
                  {title}
                </h2>
                {subtitle && (
                  <p id={subtitleId} className="mt-1 break-words text-xs text-ink-muted sm:text-[13px]">
                    {subtitle}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleCloseClick}
                aria-label="Cerrar ventana"
                className="devand-btn devand-btn--secondary devand-btn--icon-sm shrink-0"
              >
                <X className="h-4 w-4 text-ink-secondary" strokeWidth={1.6} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="d2-modal-scroll overflow-y-auto overscroll-contain px-5 py-4 safe-bottom sm:px-6 sm:py-5">
            {children}
          </div>
        </div>
      </div>
    </dialog>
  );

  return typeof document !== 'undefined' ? createPortal(dialogNode, document.body) : null;
}
