export type ColorSchemePreference = 'light' | 'dark' | 'system';
export type DevandPaletteId = 'ink' | 'cedar' | 'graphite' | 'emerald' | 'cobalt' | 'violet';
export type DesktopNavStyle = 'tasks' | 'classic';

export interface AppearanceState {
  scheme: ColorSchemePreference;
  palette: DevandPaletteId;
  navStyle: DesktopNavStyle;
}

export interface PaletteOption {
  id: DevandPaletteId;
  label: string;
  swatchDark: string;
  swatchLight: string;
}

export const PALETTE_OPTIONS: ReadonlyArray<PaletteOption> = [
  { id: 'ink', label: 'Negro', swatchDark: '#FFFFFF', swatchLight: '#111113' },
  { id: 'cedar', label: 'Terracota', swatchDark: '#E07A47', swatchLight: '#B8470F' },
  { id: 'graphite', label: 'Grafito', swatchDark: '#9BA3B4', swatchLight: '#4B4E57' },
  { id: 'emerald', label: 'Esmeralda', swatchDark: '#43C77A', swatchLight: '#0E7440' },
  { id: 'cobalt', label: 'Cobalto', swatchDark: '#609BFF', swatchLight: '#1D56C4' },
  { id: 'violet', label: 'Violeta', swatchDark: '#B46DF0', swatchLight: '#7C32BA' },
];

const STORAGE_KEY = 'adopta_th_appearance_v2';
const VALID_SCHEMES = new Set<ColorSchemePreference>(['light', 'dark', 'system']);
const VALID_PALETTES = new Set<DevandPaletteId>(PALETTE_OPTIONS.map((p) => p.id));
const VALID_NAV_STYLES = new Set<DesktopNavStyle>(['tasks', 'classic']);

/**
 * Tema predefinido: Claro con acento negro monocromo y riel compacto Tasks (devand-ui).
 */
export const DEFAULT_APPEARANCE: AppearanceState = {
  scheme: 'light',
  palette: 'ink',
  navStyle: 'tasks',
};

export function sanitizeAppearance(raw: unknown): AppearanceState {
  if (!raw || typeof raw !== 'object') return DEFAULT_APPEARANCE;
  const obj = raw as Record<string, unknown>;
  const scheme =
    typeof obj.scheme === 'string' && VALID_SCHEMES.has(obj.scheme as ColorSchemePreference)
      ? (obj.scheme as ColorSchemePreference)
      : DEFAULT_APPEARANCE.scheme;
  const palette =
    typeof obj.palette === 'string' && VALID_PALETTES.has(obj.palette as DevandPaletteId)
      ? (obj.palette as DevandPaletteId)
      : DEFAULT_APPEARANCE.palette;
  const navStyle =
    typeof obj.navStyle === 'string' && VALID_NAV_STYLES.has(obj.navStyle as DesktopNavStyle)
      ? (obj.navStyle as DesktopNavStyle)
      : DEFAULT_APPEARANCE.navStyle;

  return { scheme, palette, navStyle };
}

export function loadAppearance(): AppearanceState {
  if (typeof window === 'undefined') return DEFAULT_APPEARANCE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    return sanitizeAppearance(JSON.parse(raw));
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function saveAppearance(state: AppearanceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage restriction in private/WebView modes
  }
}

export function resolveEffectiveScheme(scheme: ColorSchemePreference): 'light' | 'dark' {
  if (scheme === 'light' || scheme === 'dark') return scheme;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export function applyAppearanceToDocument(state: AppearanceState): 'light' | 'dark' {
  const resolved = resolveEffectiveScheme(state.scheme);
  if (typeof document === 'undefined') return resolved;

  const root = document.documentElement;
  root.dataset.scheme = state.scheme;
  root.dataset.theme = resolved;
  root.dataset.palette = state.palette;
  root.dataset.navStyle = state.navStyle;

  const csMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (csMeta) {
    csMeta.content = state.scheme === 'system' ? 'light dark' : state.scheme;
  }

  const lightThemeMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][media="(prefers-color-scheme: light)"]',
  );
  const darkThemeMeta = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"][media="(prefers-color-scheme: dark)"]',
  );
  const lightCanvas = '#f6f6f8';
  const darkCanvas = '#000000';

  if (lightThemeMeta && darkThemeMeta) {
    if (state.scheme === 'light') {
      lightThemeMeta.content = lightCanvas;
      darkThemeMeta.content = lightCanvas;
    } else if (state.scheme === 'dark') {
      lightThemeMeta.content = darkCanvas;
      darkThemeMeta.content = darkCanvas;
    } else {
      lightThemeMeta.content = lightCanvas;
      darkThemeMeta.content = darkCanvas;
    }
  }

  return resolved;
}
