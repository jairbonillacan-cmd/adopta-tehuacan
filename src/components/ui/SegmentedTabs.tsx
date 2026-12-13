import { useEffect, useRef, type ReactNode } from 'react';
import { initPrettyTabs } from '../../vendor/devand-ui/js/motion-engine.js';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: ReactNode;
}

interface SegmentedTabsProps<T extends string> {
  ariaLabel: string;
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Selector segmentado basado en `comp.pretty-tabs` de devand-ui + `tasks.devand.net`:
 * - Píldora deslizante con CSS Anchor Positioning + fallback `translate3d`
 * - Soporta contadores mono opcionales (como `Todas 6`, `Perros 4`, `Gatos 2`)
 */
export function SegmentedTabs<T extends string>({
  ariaLabel,
  options,
  value,
  onChange,
  size = 'sm',
  className = '',
}: SegmentedTabsProps<T>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const cleanup = initPrettyTabs(root, {
      onChange: (nextVal) => {
        onChangeRef.current(nextVal as T);
      },
    });
    return () => cleanup();
  }, [options.length]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (CSS.supports('anchor-scope: --active-tab') && CSS.supports('position-anchor: --active-tab')) {
      return;
    }
    const indicator = root.querySelector<HTMLElement>('.pretty-tabs__indicator');
    const activeTab = root.querySelector<HTMLElement>(`.pretty-tabs__tab[data-value="${CSS.escape(value)}"]`);
    if (indicator && activeTab) {
      indicator.style.width = `${activeTab.offsetWidth}px`;
      indicator.style.height = `${activeTab.offsetHeight}px`;
      indicator.style.transform = `translate3d(${activeTab.offsetLeft}px, ${activeTab.offsetTop}px, 0)`;
    }
  }, [value]);

  return (
    <div
      ref={rootRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`pretty-tabs orientation-horizontal ${size === 'sm' ? 'size-sm' : ''} ${className}`}
    >
      <div className="pretty-tabs__indicator" aria-hidden="true" />
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            data-value={opt.value}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={`pretty-tabs__tab ${selected ? 'active' : ''}`}
          >
            {opt.icon}
            <span>{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className={`font-mono tabular-nums inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  selected
                    ? 'bg-accent-soft text-accent'
                    : 'bg-surface-high/70 text-ink-muted'
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
