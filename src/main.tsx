import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastProvider } from './components/ui/ToastProvider';
import { applyAppearanceToDocument, loadAppearance } from './lib/appearance';
import { App } from './App';
import './index.css';

// Aplicar esquema y paleta guardada antes del primer render (CSP estricta sin inline script)
applyAppearanceToDocument(loadAppearance());

if (import.meta.env.DEV && typeof PerformanceObserver !== 'undefined') {
  try {
    let clsValue = 0;
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean };
        if (!shift.hadRecentInput && typeof shift.value === 'number') {
          clsValue += shift.value;
          document.documentElement.dataset.cls = clsValue.toFixed(4);
        }
      }
    });
    observer.observe({ type: 'layout-shift', buffered: true });
    document.documentElement.dataset.cls = '0.0000';
  } catch {
    // Browser does not support layout-shift observer
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <App />
    </ToastProvider>
  </StrictMode>,
);
