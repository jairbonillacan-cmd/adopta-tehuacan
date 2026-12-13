import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from 'react';
import {
  createToastHost,
  type ToastHost,
  type ToastShowOptions,
  type ToastVariant,
} from '../../vendor/devand-ui/js/motion-engine.js';

interface ToastActionOption {
  label: string;
  onClick: () => void;
}

interface ToastContextValue {
  showToast: (
    message: string,
    variant?: ToastVariant,
    extra?: { action?: ToastActionOption; duration?: number },
  ) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

/**
 * Envuelve el ToastHost nativo de devand-ui (`popover="manual"` top-layer + swipe-to-dismiss + ariaNotify)
 * garantizando `cleanup()` determinista y soporte de acciones reversibles (Deshacer).
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const hostRef = useRef<ToastHost | null>(null);

  useEffect(() => {
    const host = createToastHost({ maxToasts: 3 });
    hostRef.current = host;
    return () => {
      host.cleanup();
      hostRef.current = null;
    };
  }, []);

  const showToast = useCallback(
    (
      message: string,
      variant: ToastVariant = 'default',
      extra?: { action?: ToastActionOption; duration?: number },
    ) => {
      const opts: ToastShowOptions = {
        message,
        variant,
        duration: extra?.duration ?? (extra?.action ? 5200 : 3400),
        action: extra?.action ?? null,
      };
      hostRef.current?.show(opts);
    },
    [],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
