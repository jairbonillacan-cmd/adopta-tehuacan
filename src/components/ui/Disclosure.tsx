import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { initDetailsNameFallback } from '../../vendor/devand-ui/js/motion-engine.js';

interface DisclosureProps {
  summary: ReactNode;
  children: ReactNode;
  groupName?: string;
  defaultOpen?: boolean;
  className?: string;
}

/**
 * Acordeón semántico nativo basado en `comp.pretty-details` de devand-ui:
 * - `::details-content` + `interpolate-size: allow-keywords` + `contain: layout`
 * - Exclusión mutua con atributo `name` + fallback `initDetailsNameFallback`
 */
export function Disclosure({
  summary,
  children,
  groupName,
  defaultOpen = false,
  className = '',
}: DisclosureProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const parent = detailsRef.current?.parentElement ?? document;
    const cleanup = initDetailsNameFallback(parent);
    return () => cleanup();
  }, [groupName]);

  return (
    <details
      ref={detailsRef}
      name={groupName}
      open={defaultOpen}
      className={`pretty-details ${className}`}
    >
      <summary>
        <span className="min-w-0 flex-1 text-left">{summary}</span>
        <ChevronDown
          className="pretty-details__chevron h-4 w-4 shrink-0 text-ink-muted"
          strokeWidth={1.5}
          aria-hidden="true"
        />
      </summary>
      <div className="pretty-details__panel">{children}</div>
    </details>
  );
}
