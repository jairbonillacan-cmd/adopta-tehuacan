import { Monitor, Moon, Palette, PanelLeft, Sidebar, Sun } from 'lucide-react';
import {
  PALETTE_OPTIONS,
  type AppearanceState,
  type ColorSchemePreference,
  type DesktopNavStyle,
  type DevandPaletteId,
} from '../lib/appearance';
import { ModalDialog } from './ModalDialog';

interface AppearanceModalProps {
  open: boolean;
  onClose: () => void;
  appearance: AppearanceState;
  resolvedScheme: 'light' | 'dark';
  onChangeAppearance: (patch: Partial<AppearanceState>) => void;
}

const SCHEME_OPTIONS: ReadonlyArray<{
  id: ColorSchemePreference;
  label: string;
  icon: typeof Monitor;
}> = [
  { id: 'light', label: 'Claro', icon: Sun },
  { id: 'dark', label: 'OLED', icon: Moon },
  { id: 'system', label: 'Sistema', icon: Monitor },
];

const NAV_OPTIONS: ReadonlyArray<{
  id: DesktopNavStyle;
  label: string;
  hint: string;
  icon: typeof PanelLeft;
}> = [
  { id: 'tasks', label: 'Riel Tasks', hint: 'Orbes compactos de 80 px', icon: PanelLeft },
  { id: 'classic', label: 'Barra clásica', hint: 'Lateral con etiquetas', icon: Sidebar },
];

export function AppearanceModal({
  open,
  onClose,
  appearance,
  resolvedScheme,
  onChangeAppearance,
}: AppearanceModalProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Apariencia"
      subtitle="Sistema devand-ui · Claro, OLED oscuro y acento"
    >
      <div className="space-y-5">
        {/* Modo de color */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-medium text-ink-secondary">Modo de color</h2>
            <span className="font-mono text-[11px] text-ink-muted">
              {appearance.scheme === 'system'
                ? `Sistema (${resolvedScheme === 'dark' ? 'OLED' : 'Claro'})`
                : appearance.scheme === 'dark'
                  ? 'OLED oscuro'
                  : 'Papel claro'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Modo de color">
            {SCHEME_OPTIONS.map(({ id, label, icon: Icon }) => {
              const selected = appearance.scheme === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-selected={selected}
                  onClick={() => onChangeAppearance({ scheme: id })}
                  className={`press-card flex items-center justify-center gap-2 rounded-2xl border py-2.5 text-[13px] font-medium ${
                    selected
                      ? 'border-transparent bg-action text-on-action'
                      : 'border-line bg-surface-low text-ink-secondary'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Paletas devand-ui */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
              <Palette className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
              <span>Acento</span>
            </h2>
            <span className="font-mono text-[11px] text-ink-muted">
              {PALETTE_OPTIONS.find((p) => p.id === appearance.palette)?.label}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="radiogroup" aria-label="Color de acento">
            {PALETTE_OPTIONS.map((opt) => {
              const selected = appearance.palette === opt.id;
              const swatch = resolvedScheme === 'dark' ? opt.swatchDark : opt.swatchLight;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`Acento ${opt.label}`}
                  onClick={() => onChangeAppearance({ palette: opt.id as DevandPaletteId })}
                  className={`press-card flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 ${
                    selected
                      ? 'border-accent bg-accent-soft text-ink'
                      : 'border-line bg-surface-low text-ink-secondary'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: swatch }}
                    className={`flex h-7 w-7 items-center justify-center rounded-full border border-line-strong transition-transform duration-150 ${
                      selected ? 'scale-105' : ''
                    }`}
                  >
                    {selected && (
                      <span
                        className={`h-2 w-2 rounded-full shadow-xs ${
                          opt.id === 'ink' && resolvedScheme === 'dark' ? 'bg-black' : 'bg-white'
                        }`}
                      />
                    )}
                  </span>
                  <span className="text-[11px] font-medium">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Navegación en escritorio */}
        <section className="hidden space-y-2.5 md:block">
          <h2 className="text-xs font-medium text-ink-secondary">Navegación en escritorio</h2>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Estilo de navegación">
            {NAV_OPTIONS.map(({ id, label, hint, icon: Icon }) => {
              const selected = appearance.navStyle === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  data-selected={selected}
                  onClick={() => onChangeAppearance({ navStyle: id })}
                  className={`press-card flex items-start gap-2.5 rounded-2xl border p-3 text-left ${
                    selected
                      ? 'border-transparent bg-action text-on-action'
                      : 'border-line bg-surface-low text-ink'
                  }`}
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium">{label}</span>
                    <span
                      className={`mt-0.5 block text-[11px] ${
                        selected ? 'opacity-75' : 'text-ink-muted'
                      }`}
                    >
                      {hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Referencia discreta del modo demo */}
        <div className="devand-subcard flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs text-ink-secondary">
          <div className="min-w-0">
            <span className="font-medium text-ink">Demo Fase 0</span> · Propuesta para{' '}
            <span translate="no" className="font-medium text-accent">
              @adoptaunamascotita_th
            </span>
          </div>
          <span className="devand-dot devand-dot--success" aria-hidden="true" />
        </div>
      </div>
    </ModalDialog>
  );
}
