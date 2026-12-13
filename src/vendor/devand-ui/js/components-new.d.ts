import type { CleanupFn, ToastVariant } from './motion-engine.js';

export function initBottomSheet(sheetOrRoot?: HTMLDialogElement | Element | Document | null): CleanupFn;
export function initAccessibleForms(
  rootEl?: Element | Document | null,
  opts?: {
    form?: HTMLFormElement | null;
    onToast?: (msg: string, variant?: ToastVariant) => void;
    onSubmit?: (data: FormData, form: HTMLFormElement) => void;
  },
): CleanupFn;
export function initTooltipsAndToggletips(rootEl?: Element | Document | null): CleanupFn;
