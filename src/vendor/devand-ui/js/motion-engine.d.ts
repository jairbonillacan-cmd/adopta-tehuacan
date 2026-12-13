export type CleanupFn = (() => void) & { destroy: () => void };

export type ModalAnimationVariant =
  | 'liquid-goo'
  | 'radial-origin'
  | 'radial-reveal'
  | 'flip-morph'
  | 'origin-morph'
  | 'flow-in-blur'
  | 'flow-blur'
  | 'fade-scale'
  | 'spring-pop'
  | 'list-unfold'
  | 'sheet-slide'
  | 'danger-pop'
  | 'view-transition'
  | 'instant-kbd';

export type ToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick?: () => void;
}

export interface ToastShowOptions {
  message: string;
  variant?: ToastVariant;
  duration?: number;
  icon?: string;
  action?: ToastAction | null;
}

export interface ToastHost {
  show: (opts: string | ToastShowOptions) => { dismiss: () => void };
  clear: () => void;
  cleanup: CleanupFn;
  destroy: CleanupFn;
}

export function isReducedMotion(): boolean;
export function getMotionScale(overrideMultiplier?: number | null): number;
export function runViewTransition(
  updateFn: () => void,
  opts?: { scopeEl?: Element | null; onFinished?: () => void },
): ViewTransition | null;
export function openModal(
  dialogEl: HTMLDialogElement,
  opts?: {
    variant?: ModalAnimationVariant;
    animation?: ModalAnimationVariant;
    originEl?: HTMLElement | null;
    triggerSource?: 'pointer' | 'keyboard';
    translucent?: boolean;
    speedMultiplier?: number | null;
  },
): void;
export function closeModal(dialogEl: HTMLDialogElement): Promise<void>;
export function wireAccessibleDialog(dialogEl: HTMLDialogElement | null): CleanupFn;
export function createToastHost(opts?: {
  container?: HTMLElement | null;
  maxToasts?: number;
}): ToastHost;
export function initPrettyTabs(
  rootEl: Document | Element | null,
  opts?: { onChange?: (value: string, tab: HTMLElement) => void },
): CleanupFn;
export function initDetailsNameFallback(rootEl?: Document | Element | null): CleanupFn;
export function installInvokerCommandsFallback(rootEl?: Document | Element | null): CleanupFn;
