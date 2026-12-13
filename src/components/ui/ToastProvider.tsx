import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { createToastHost, type ToastHost, type ToastVariant } from '../../vendor/devand-ui/js/motion-engine.js';

interface ToastContextValue {
  showToast: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

/**
 * Envuelve el ToastHost nativo de devand-ui (`popover="manual"` top-layer + swipe-to-dismiss + ariaNotify)
 * garantizando `cleanup()` determinista al desmontar.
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

  const showToast = (message: string, variant: ToastVariant = 'default') => {
    hostRef.current?.show({ message, variant, duration: 3400 });
  };

  return <ToastContext.Provider value={{ showToast }}>{children}</ToastContext.Provider>;
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
