/* ==========================================================================
   devand-ui · motion-engine.js
   Motor de Animaciones 1:1 de Stepbro + Sistema Universal de Modales
   Soporta: liquid-goo (2-blob 60Hz spring + singleton SVG auto-inyectado),
   radial-reveal / radial-origin (as() veil), origin-morph / flip-morph (FLIP),
   list-unfold (macOS alignSelected), spring-pop / fade-scale, sheet-slide,
   flow-blur / flow-in-blur (Pr stagger), view-transition, instant-kbd,
   danger-pop, toasts swipe-to-dismiss + auto-host, y cleanup() en cada init*.
   ========================================================================== */

import { renderIcon } from "./icons.js";

function makeCleanup(fn) {
  let called = false;
  const cleanup = () => {
    if (called) return;
    called = true;
    fn?.();
  };
  cleanup.destroy = cleanup;
  return cleanup;
}

const NOOP_CLEANUP = () => {};
NOOP_CLEANUP.destroy = NOOP_CLEANUP;

const MODAL_VARIANT_ALIASES = {
  "liquid-goo": "liquid-goo",
  "radial-origin": "radial-reveal",
  "radial-reveal": "radial-reveal",
  "flip-morph": "origin-morph",
  "origin-morph": "origin-morph",
  "flow-in-blur": "flow-blur",
  "flow-blur": "flow-blur",
  "fade-scale": "spring-pop",
  "spring-pop": "spring-pop",
  "list-unfold": "list-unfold",
  "sheet-slide": "sheet-slide",
  "danger-pop": "danger-pop",
  "view-transition": "view-transition",
  "instant-kbd": "instant-kbd",
};

export function normalizeModalAnimation(raw) {
  if (!raw || typeof raw !== "string") return null;
  const clean = raw.trim().replace(/^anim\./, "");
  return MODAL_VARIANT_ALIASES[clean] || clean;
}

/**
 * Inyecta una única vez (singleton) el filtro SVG #liquidModalGoo en document.body
 * para que `openModal(..., { variant: "liquid-goo" })` funcione sin markup previo.
 */
export function ensureLiquidGooFilter() {
  if (typeof document === "undefined" || !document.body) return null;
  const existing = document.getElementById("liquidModalGoo");
  if (existing) return existing;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.id = "devand-ui-liquid-goo-svg";
  svg.setAttribute("class", "liquid-goo-defs");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.cssText = "position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;";

  const defs = document.createElementNS(SVG_NS, "defs");
  const filter = document.createElementNS(SVG_NS, "filter");
  filter.id = "liquidModalGoo";
  filter.setAttribute("x", "-50%");
  filter.setAttribute("y", "-50%");
  filter.setAttribute("width", "200%");
  filter.setAttribute("height", "200%");

  const blur = document.createElementNS(SVG_NS, "feGaussianBlur");
  blur.setAttribute("in", "SourceGraphic");
  blur.setAttribute("stdDeviation", "20");

  const matrix = document.createElementNS(SVG_NS, "feColorMatrix");
  matrix.setAttribute("type", "matrix");
  matrix.setAttribute("values", "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9");

  filter.append(blur, matrix);
  defs.appendChild(filter);
  svg.appendChild(defs);
  document.body.appendChild(svg);
  return filter;
}

let tempSpeedOverride = null;

export function isReducedMotion() {
  if (typeof document === "undefined" || typeof window === "undefined") return false;
  return (
    document.documentElement.dataset.reducedMotion === "true" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function getMotionScale(overrideMultiplier = null) {
  if (isReducedMotion()) return 0;
  const raw = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--motion-scale"));
  const base = Number.isFinite(raw) && raw > 0 ? raw : 1;
  const mult = overrideMultiplier ?? tempSpeedOverride;
  return mult && Number.isFinite(mult) && mult > 0 ? base * mult : base;
}

export function setModalSpeedOverride(mult) {
  tempSpeedOverride = mult && Number.isFinite(mult) && mult > 0 ? mult : null;
}

export function getSignatureEasing() {
  return "linear(0 0%, .017 2.5%, .037 5%, .061 7.5%, .091 10%, .13 12.5%, .184 15%, .275 17.5%, .562 20%, .733 22.5%, .803 25%, .848 27.5%, .88 30%, .902 32.5%, .942 40%, .97 50%, .985 60%, .993 70%, .998 80%, 1 90%, 1 100%)";
}

/* ---------- Helper: Same-Document & Element-Scoped View Transitions ---------- */
export function runViewTransition(updateFn, { scopeEl = null, onFinished = null } = {}) {
  if (isReducedMotion()) {
    updateFn();
    onFinished?.();
    return null;
  }

  let transition = null;
  if (scopeEl && "startViewTransition" in Element.prototype) {
    transition = scopeEl.startViewTransition(updateFn);
  } else if (!scopeEl && typeof document.startViewTransition === "function") {
    transition = document.startViewTransition(updateFn);
  } else {
    updateFn();
    onFinished?.();
    return null;
  }

  transition.ready?.catch(() => {});
  transition.updateCallbackDone?.catch(() => {});
  transition.finished?.catch(() => {}).finally(() => {
    onFinished?.();
  });
  return transition;
}

/* ---------- Helper: Feature-detected Top-Layer Discrete Display Exit Probe ---------- */
let cachedDisplayTransitionSupport;
function canTransitionDisplay() {
  if (cachedDisplayTransitionSupport !== undefined) return cachedDisplayTransitionSupport;
  if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === "block";
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());
}

/* ---------- Helper: Invoker Commands Lightweight Fallback (when commandForElement missing) ---------- */
export function installInvokerCommandsFallback(rootEl = typeof document !== "undefined" ? document : null) {
  if (!rootEl || typeof HTMLButtonElement === "undefined" || "commandForElement" in HTMLButtonElement.prototype) {
    return NOOP_CLEANUP;
  }

  const controller = new AbortController();
  rootEl.addEventListener(
    "click",
    (event) => {
      const btn = event.target.closest?.("button[commandfor][command]");
      if (!btn || btn.disabled) return;
      if (btn.form && btn.type !== "button") return;

      const target = document.getElementById(btn.getAttribute("commandfor"));
      if (!target) return;
      const cmd = btn.getAttribute("command");

      if (cmd === "show-modal" && target instanceof HTMLDialogElement) {
        if (!target.open) target.showModal();
      } else if (cmd === "close" && target instanceof HTMLDialogElement) {
        closeModal(target);
      } else if (cmd === "request-close" && target instanceof HTMLDialogElement) {
        if (typeof target.requestClose === "function") target.requestClose();
        else closeModal(target);
      } else if (cmd === "toggle-popover" && typeof target.togglePopover === "function") {
        try { target.togglePopover({ source: btn }); } catch { target.togglePopover(); }
      } else if (cmd === "show-popover" && typeof target.showPopover === "function") {
        try { target.showPopover({ source: btn }); } catch { target.showPopover(); }
      } else if (cmd === "hide-popover" && typeof target.hidePopover === "function") {
        try { target.hidePopover(); } catch {}
      } else if (cmd?.startsWith("--")) {
        const ev = new Event("command", { bubbles: false, cancelable: true });
        Object.defineProperties(ev, {
          command: { value: cmd },
          source: { value: btn },
        });
        target.dispatchEvent(ev);
      }
    },
    { signal: controller.signal }
  );

  return makeCleanup(() => controller.abort());
}

/* ---------- Helper: Mutually Exclusive <details name> Fallback ---------- */
export function initDetailsNameFallback(rootEl = typeof document !== "undefined" ? document : null) {
  if (!rootEl || typeof HTMLDetailsElement === "undefined" || Object.hasOwn(HTMLDetailsElement.prototype, "name")) {
    return NOOP_CLEANUP;
  }
  const controller = new AbortController();
  rootEl.addEventListener(
    "toggle",
    (event) => {
      const details = event.target;
      if (!(details instanceof HTMLDetailsElement) || !details.open || !details.hasAttribute("name")) return;
      const name = CSS.escape(details.getAttribute("name"));
      const scope = rootEl instanceof Document || rootEl instanceof Element ? rootEl : document;
      for (const other of scope.querySelectorAll(`details[name="${name}"]`)) {
        if (other !== details) other.open = false;
      }
    },
    { capture: true, signal: controller.signal }
  );
  return makeCleanup(() => controller.abort());
}

/* ---------- Helper: Scroll-Driven Progress Fallback ---------- */
export function initScrollProgressFallback(
  rootEl = typeof document !== "undefined" ? document : null,
  { scrollerSelector = ".app-view", barSelector = ".sb-scroll-progress" } = {}
) {
  if (!rootEl || typeof CSS === "undefined" || CSS.supports("animation-timeline", "scroll()")) {
    return NOOP_CLEANUP;
  }
  const scroller = rootEl instanceof Element && rootEl.matches(scrollerSelector)
    ? rootEl
    : rootEl.querySelector?.(scrollerSelector);
  const bar = rootEl.querySelector?.(barSelector) || document.querySelector(barSelector);
  if (!scroller || !bar) return NOOP_CLEANUP;

  const controller = new AbortController();
  const update = () => {
    const scrollable = Math.max(1, scroller.scrollHeight - scroller.clientHeight);
    bar.style.setProperty("--scroll-progress", String(Math.min(1, scroller.scrollTop / scrollable)));
  };
  scroller.addEventListener("scroll", update, { passive: true, signal: controller.signal });
  update();
  return makeCleanup(() => controller.abort());
}

/* ---------- Helper: Anchor Positioning Fallback for Popovers ---------- */
export function positionPopoverFallback(triggerEl, popoverEl, { align = "start", gap = 6 } = {}) {
  if (CSS.supports("position-area: block-end")) return;
  const tr = triggerEl.getBoundingClientRect();
  const pr = popoverEl.getBoundingClientRect();
  const pw = pr.width || popoverEl.offsetWidth || 220;
  const ph = pr.height || popoverEl.offsetHeight || 160;

  let top = tr.bottom + gap;
  if (top + ph > window.innerHeight - 8 && tr.top - ph - gap >= 8) {
    top = tr.top - ph - gap;
  }
  let left = align === "end" ? tr.right - pw : tr.left;
  left = Math.max(8, Math.min(window.innerWidth - pw - 8, left));

  popoverEl.style.left = `${left}px`;
  popoverEl.style.top = `${top}px`;
}

/* ---------- 1. flowIn (Pr equivalente — usa toReversed()) ---------- */
export function flowIn(container, opts = {}) {
  const {
    target = null,
    duration = 450,
    stagger = 45,
    y = 20,
    blur = 14,
    animationStyle = 1,
    startScale = 0.9,
    reverse = false,
    delay = 0,
  } = opts;

  const items = Array.from(target ? container.querySelectorAll(target) : container.children);
  if (!items.length) return;

  const scale = getMotionScale();
  if (scale === 0) {
    items.forEach((el) => {
      el.style.opacity = "";
      el.style.transform = "";
      el.style.filter = "";
    });
    return;
  }

  const ordered = reverse ? items.toReversed() : items;
  ordered.forEach((el, idx) => {
    const startFrame =
      animationStyle === 2
        ? { opacity: 0, transform: `scale(${startScale})`, filter: `blur(${blur}px)` }
        : { opacity: 0, transform: `translateY(-${y}px)`, filter: `blur(${blur}px)` };
    const endFrame =
      animationStyle === 2
        ? { opacity: 1, transform: "scale(1)", filter: "blur(0px)" }
        : { opacity: 1, transform: "translateY(0px)", filter: "blur(0px)" };

    el.animate([startFrame, endFrame], {
      duration: Math.max(1, duration * scale),
      delay: (delay + idx * stagger) * scale,
      easing: "cubic-bezier(0.25, 0.1, 0.25, 1)",
      fill: "backwards",
    });
  });
}

/* ---------- 2. revealFromOrigin (Port 1:1 de as() de Stepbro — velo radial suave) ---------- */
const REVEAL_SPEEDS = {
  fast: { duration: 500, fadeDuration: 250 },
  normal: { duration: 700, fadeDuration: 350 },
  slow: { duration: 1050, fadeDuration: 500 },
  slower: { duration: 1500, fadeDuration: 700 },
};

const activeReveals = new WeakMap();

export function revealFromOrigin(targetEl, originEl, opts = {}) {
  if (!(targetEl instanceof HTMLElement)) return Promise.resolve();
  activeReveals.get(targetEl)?.();

  const scale = getMotionScale(opts.speedMultiplier ?? null);
  if (scale === 0) return Promise.resolve();

  const preset = REVEAL_SPEEDS[opts.speed || "normal"] || REVEAL_SPEEDS.normal;
  const duration = (opts.duration ?? preset.duration) * scale;
  const fadeDuration = (opts.fadeDuration ?? preset.fadeDuration) * scale;
  const delay = (opts.delay ?? 0) * scale;
  const overshoot = opts.overshoot ?? 2;

  const cs = getComputedStyle(targetEl);
  const bgColor =
    opts.color ||
    (cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)"
      ? cs.backgroundColor
      : "var(--md-sys-color-background)");

  const prevInlinePos = targetEl.style.position;
  const addedRel = cs.position === "static";
  if (addedRel) targetEl.style.position = "relative";

  const veil = document.createElement("div");
  veil.className = "d2-radial-veil";
  veil.setAttribute("aria-hidden", "true");
  Object.assign(veil.style, {
    position: "absolute",
    inset: "0",
    borderRadius: cs.borderRadius || "inherit",
    pointerEvents: "none",
    zIndex: "60",
    opacity: "1",
    willChange: "background, opacity",
  });
  targetEl.appendChild(veil);

  let rafId = 0;
  let cancelled = false;
  const { promise: finished, resolve: resolveFinished } = Promise.withResolvers();

  const cleanup = () => {
    if (cancelled) return;
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
    veil.remove();
    if (addedRel) targetEl.style.position = prevInlinePos;
    if (activeReveals.get(targetEl) === cleanup) activeReveals.delete(targetEl);
    resolveFinished();
  };
  activeReveals.set(targetEl, cleanup);

  const computeCenter = () => {
    const rect = targetEl.getBoundingClientRect();
    let mx = rect.width / 2;
    let my = rect.height / 2;
    if (originEl instanceof HTMLElement && originEl.isConnected) {
      const oRect = originEl.getBoundingClientRect();
      if (oRect.width > 0 || oRect.height > 0) {
        mx = oRect.left + oRect.width / 2 - rect.left;
        my = oRect.top + oRect.height / 2 - rect.top;
      }
    } else if (originEl && Number.isFinite(originEl.x) && Number.isFinite(originEl.y)) {
      mx = originEl.x - rect.left;
      my = originEl.y - rect.top;
    }
    const maxR =
      Math.max(
        Math.hypot(mx, my),
        Math.hypot(rect.width - mx, my),
        Math.hypot(mx, rect.height - my),
        Math.hypot(rect.width - mx, rect.height - my)
      ) * overshoot;
    return { mx, my, maxR };
  };

  const paint = (progressPct, opacity) => {
    const { mx, my, maxR } = computeCenter();
    veil.style.background = `radial-gradient(${maxR.toFixed(1)}px at ${mx.toFixed(1)}px ${my.toFixed(1)}px, transparent 0%, ${bgColor} ${progressPct.toFixed(2)}%)`;
    veil.style.opacity = String(Math.max(0, Math.min(1, opacity)));
  };

  paint(0, 1);

  const fadeStart = Math.max(0, duration * Math.min(1, 1 / overshoot) - 100 * scale);
  const totalEnd = Math.max(duration, fadeStart + fadeDuration);
  const startAt = performance.now() + delay;

  const tick = (now) => {
    if (cancelled || !targetEl.isConnected) {
      cleanup();
      return;
    }
    const elapsed = now - startAt;
    if (elapsed < 0) {
      paint(0, 1);
      rafId = requestAnimationFrame(tick);
      return;
    }
    const t = Math.min(1, elapsed / Math.max(1, duration));
    // power2.out exacto de Stepbro as()
    const p = (1 - (1 - t) * (1 - t)) * 100;
    let opacity = 1;
    if (elapsed >= fadeStart) {
      const ft = Math.min(1, (elapsed - fadeStart) / Math.max(1, fadeDuration));
      // power1.out
      opacity = 1 - (1 - (1 - ft) * (1 - ft));
    }
    paint(p, opacity);
    if (elapsed >= totalEnd) {
      cleanup();
    } else {
      rafId = requestAnimationFrame(tick);
    }
  };
  rafId = requestAnimationFrame(tick);
  return finished;
}

/* ---------- 3. ModalHost: Stepbro 1:1 Spring Engine + 2-Blob #liquidModalGoo + NavMenu FLIP ---------- */

function makeCubicBezier(x1, y1, x2, y2) {
  const sample = (t, a, b) => (((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t + 3 * a) * t;
  const slope = (t, a, b) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const dx = sample(t, x1, x2) - x;
      const d = slope(t, x1, x2);
      if (Math.abs(d) < 1e-6) break;
      t = Math.max(0, Math.min(1, t - dx / d));
    }
    return sample(t, y1, y2);
  };
}

const EASE_OUT = makeCubicBezier(0, 0, 0.58, 1);
const EASE_IN_OUT = makeCubicBezier(0.42, 0, 0.58, 1);
const EASE_LIQUID_SIZE = makeCubicBezier(0.8, 0.3, 0.5, 0.8);

const springCfg = (cfg = {}) => ({
  type: "spring",
  stiffness: 300,
  damping: 30,
  mass: 1,
  velocity: 0,
  restSpeed: 0.01,
  restDelta: 0.01,
  ...cfg,
});

const easingCfg = (cfg = {}) => ({
  type: "easing",
  duration: 0.25,
  ease: EASE_OUT,
  ...cfg,
});

// Port 1:1 del solver físico sub-stepped 60Hz de Stepbro (ode + w0 en stepbro-tasks.pretty.js)
function createStepbroAnimator(initial, onChange) {
  const channels = {};
  for (const [k, v] of Object.entries(initial)) {
    channels[k] = { current: v, origin: v, target: v, velocity: 0, elapsed: 0, config: null, active: false };
  }
  let rafId = 0;
  let lastTs = 0;

  const stop = () => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    for (const ch of Object.values(channels)) ch.active = false;
  };

  const tick = (ts) => {
    if (!lastTs) lastTs = ts;
    const scale = Math.max(0.05, getMotionScale());
    const rawDt = Math.min(0.064, (ts - lastTs) / 1000) / scale;
    lastTs = ts;

    let anyActive = false;
    for (const [key, ch] of Object.entries(channels)) {
      if (!ch.active) continue;
      const cfg = ch.config;
      if (cfg.type === "spring") {
        const steps = Math.max(1, Math.ceil(rawDt / (1 / 60)));
        const h = rawDt / steps;
        for (let i = 0; i < steps; i++) {
          const disp = ch.current - ch.target;
          const acc = (-cfg.stiffness * disp - cfg.damping * ch.velocity) / cfg.mass;
          ch.velocity += acc * h;
          ch.current += ch.velocity * h;
        }
        if (Math.abs(ch.velocity) <= cfg.restSpeed && Math.abs(ch.target - ch.current) <= cfg.restDelta) {
          ch.current = ch.target;
          ch.velocity = 0;
          ch.active = false;
        } else {
          anyActive = true;
        }
        onChange(key, ch.current);
      } else {
        ch.elapsed += rawDt;
        const p = cfg.duration <= 0 ? 1 : Math.min(1, ch.elapsed / cfg.duration);
        const eased = cfg.ease(p);
        ch.current = ch.origin + (ch.target - ch.origin) * eased;
        if (p >= 1) {
          ch.current = ch.target;
          ch.active = false;
        } else {
          anyActive = true;
        }
        onChange(key, ch.current);
      }
    }

    if (anyActive) rafId = requestAnimationFrame(tick);
    else rafId = 0;
  };

  const animate = (targets, configs = {}) => {
    let needsFrame = false;
    for (const [k, target] of Object.entries(targets)) {
      const ch = channels[k];
      if (!ch) continue;
      const cfg = configs[k] ?? configs.default ?? null;
      if (!cfg) {
        ch.current = ch.target = ch.origin = target;
        ch.velocity = ch.elapsed = 0;
        ch.active = false;
        onChange(k, ch.current);
        continue;
      }
      if (cfg.type === "spring") {
        if (cfg.velocity) {
          const dir = cfg.direction !== undefined ? Math.sign(cfg.direction) : Math.sign(target - ch.current);
          ch.velocity = Math.abs(cfg.velocity) * (dir || 1);
        }
        ch.target = target;
        ch.config = cfg;
        ch.active = true;
        needsFrame = true;
      } else {
        ch.origin = ch.current;
        ch.target = target;
        ch.velocity = 0;
        ch.elapsed = 0;
        ch.config = cfg;
        ch.active = ch.target !== ch.current;
        if (ch.active) needsFrame = true;
        else onChange(k, ch.current);
      }
    }
    if (needsFrame && !rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
    }
  };

  return { animate, stop };
}

const modalMeta = new WeakMap();

function cleanupDialogMeta(dialogEl) {
  const meta = modalMeta.get(dialogEl);
  if (!meta) return;
  meta.stopOpen?.();
  meta.stopClose?.();
  meta.cleanupSheet?.();
  if (meta.openTimer) clearTimeout(meta.openTimer);
  if (meta.closeTimer) clearTimeout(meta.closeTimer);
  meta.gooLayer?.remove();
  if (meta.originEl && meta.originEl.isConnected) {
    meta.originEl.style.opacity = "";
  }
  const container = dialogEl.querySelector(".modal-window-container");
  const win = dialogEl.querySelector(".modal-window");
  if (container) {
    container.style.cssText = "";
    container.getAnimations().forEach((a) => a.cancel());
  }
  if (win) {
    win.style.transform = "";
    win.style.transformOrigin = "";
    win.style.filter = "";
    win.style.opacity = "";
    win.getAnimations().forEach((a) => a.cancel());
  }
  dialogEl.style.opacity = "";
  dialogEl.removeAttribute("data-liquid-closing");
  dialogEl.removeAttribute("data-modal-anim");
  modalMeta.delete(dialogEl);
}

function resolveColor(cssValue, fallback = "#ffffff") {
  const probe = document.createElement("span");
  probe.style.cssText = `position:fixed;visibility:hidden;pointer-events:none;background:${cssValue};`;
  document.body.appendChild(probe);
  const resolved = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return resolved && resolved !== "rgba(0, 0, 0, 0)" ? resolved : fallback;
}

function runStepbroLiquidOpen(dialogEl, originEl, opts = {}) {
  const container = dialogEl.querySelector(".modal-window-container");
  const win = dialogEl.querySelector(".modal-window");
  if (!container || !win) return;
  ensureLiquidGooFilter();

  const scale = getMotionScale();
  const originRect = originEl.getBoundingClientRect();
  if (!originRect.width || !originRect.height) return;

  const targetRect = container.getBoundingClientRect();
  const targetRadius = parseFloat(getComputedStyle(win).borderRadius) || 32;
  const modalBg = getComputedStyle(win).backgroundColor;
  const modalShadow = getComputedStyle(win).boxShadow;
  const originBg = resolveColor(
    opts.originBg || "var(--md-sys-color-on-background)",
    getComputedStyle(originEl).backgroundColor || "#ffffff"
  );
  const originRadius = opts.originRadius ?? (parseFloat(getComputedStyle(originEl).borderRadius) || 64);

  const isMobileFull = window.innerWidth <= 680 && win.classList.contains("increased");
  const dirX = originRect.left + originRect.width / 2 < window.innerWidth / 2 ? 1 : -1;
  const dirY = originRect.top + originRect.height / 2 < window.innerHeight / 2 ? 1 : -1;
  const vel = 2400 * (opts.energy ?? 1);

  // Ocultar botón origen durante la vida del modal (idéntico a Stepbro L2580+)
  originEl.style.opacity = "0";

  // Capa metaball SVG #liquidModalGoo DENTRO del <dialog> top-layer para que nunca quede detrás
  const gooLayer = document.createElement("div");
  gooLayer.className = "sb-liquid-goo-layer";
  gooLayer.setAttribute("aria-hidden", "true");
  Object.assign(gooLayer.style, {
    position: "fixed",
    inset: "0",
    pointerEvents: "none",
    filter: "url(#liquidModalGoo)",
    willChange: "filter",
    zIndex: "0",
  });

  const blobOrigin = document.createElement("div");
  Object.assign(blobOrigin.style, {
    position: "fixed",
    top: `${originRect.top}px`,
    left: `${originRect.left}px`,
    width: `${originRect.width}px`,
    height: `${originRect.height}px`,
    borderRadius: `${originRadius}px`,
    background: originBg,
    pointerEvents: "none",
  });

  const blobModal = document.createElement("div");
  Object.assign(blobModal.style, {
    position: "fixed",
    top: `${originRect.top}px`,
    left: `${originRect.left}px`,
    width: `${originRect.width}px`,
    height: `${originRect.height}px`,
    borderRadius: `${originRadius}px`,
    background: originBg,
    pointerEvents: "none",
    willChange: "top, left, width, height, border-radius, background",
  });

  gooLayer.append(blobOrigin, blobModal);
  dialogEl.insertBefore(gooLayer, container);

  Object.assign(container.style, {
    position: "fixed",
    top: `${originRect.top}px`,
    left: `${originRect.left}px`,
    right: "unset",
    bottom: "unset",
    width: `${originRect.width}px`,
    height: `${originRect.height}px`,
    borderRadius: `${originRadius}px`,
    background: originBg,
    overflow: "hidden",
    zIndex: "1",
  });

  Object.assign(win.style, {
    transform: "scale(2)",
    transformOrigin: "center center",
    filter: "blur(8px)",
    opacity: "0",
  });

  blobOrigin.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 250 * scale,
    delay: 50 * scale,
    easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    fill: "forwards",
  });

  blobModal.animate([{ background: originBg }, { background: modalBg }], {
    duration: 400 * scale,
    delay: 150 * scale,
    easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    fill: "forwards",
  });

  container.animate(
    [
      { background: originBg, boxShadow: "none" },
      { background: modalBg, boxShadow: modalShadow },
    ],
    {
      duration: 400 * scale,
      delay: 150 * scale,
      easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
      fill: "forwards",
    }
  );

  win.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 400 * scale,
    delay: 150 * scale,
    easing: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    fill: "forwards",
  });

  const { animate, stop } = createStepbroAnimator(
    {
      top: originRect.top,
      left: originRect.left,
      width: originRect.width,
      height: originRect.height,
      radius: originRadius,
      contentScale: 2,
      contentBlur: 8,
    },
    (prop, val) => {
      if (prop === "top") {
        container.style.top = `${val}px`;
        blobModal.style.top = `${val}px`;
      } else if (prop === "left") {
        container.style.left = `${val}px`;
        blobModal.style.left = `${val}px`;
      } else if (prop === "width") {
        container.style.width = `${val}px`;
        blobModal.style.width = `${val}px`;
      } else if (prop === "height") {
        container.style.height = `${val}px`;
        blobModal.style.height = `${val}px`;
      } else if (prop === "radius") {
        const r = `${Math.max(0, val)}px`;
        container.style.borderRadius = r;
        blobModal.style.borderRadius = r;
      } else if (prop === "contentScale") {
        win.style.transform = `scale(${val})`;
      } else if (prop === "contentBlur") {
        win.style.filter = `blur(${Math.max(0, val)}px)`;
      }
    }
  );

  animate(
    {
      top: targetRect.top,
      left: targetRect.left,
      width: targetRect.width,
      height: targetRect.height,
      radius: targetRadius,
      contentScale: 1,
      contentBlur: 0,
    },
    {
      top: springCfg({ stiffness: 144, damping: 14, velocity: vel, direction: dirY }),
      left: springCfg({ stiffness: 144, damping: 14, velocity: vel, direction: dirX }),
      width: easingCfg({ duration: 0.3, ease: EASE_LIQUID_SIZE }),
      height: easingCfg({ duration: 0.3, ease: EASE_LIQUID_SIZE }),
      radius: easingCfg({
        duration: isMobileFull ? 1.2 : 0.7,
        ease: isMobileFull ? EASE_IN_OUT : EASE_OUT,
      }),
      contentScale: easingCfg({ duration: 0.3, ease: EASE_OUT }),
      contentBlur: easingCfg({ duration: 0.3, ease: EASE_OUT }),
    }
  );

  const settleMs = Math.max(900, Math.ceil((isMobileFull ? 1250 : 950) * scale));
  const meta = {
    liquid: true,
    originEl,
    originBg,
    originRadius,
    gooLayer,
    stopOpen: stop,
    closing: false,
    openTimer: null,
    closeTimer: null,
  };

  meta.openTimer = window.setTimeout(() => {
    if (!modalMeta.has(dialogEl) || meta.closing) return;
    stop();
    gooLayer.remove();
    meta.gooLayer = null;
    container.getAnimations().forEach((a) => a.cancel());
    win.getAnimations().forEach((a) => a.cancel());
    container.style.cssText = "";
    win.style.transform = "";
    win.style.transformOrigin = "";
    win.style.filter = "";
    win.style.opacity = "";
  }, settleMs);

  modalMeta.set(dialogEl, meta);
}

function runStepbroLiquidClose(dialogEl) {
  const meta = modalMeta.get(dialogEl);
  if (!meta || meta.closing) return false;
  const container = dialogEl.querySelector(".modal-window-container");
  const win = dialogEl.querySelector(".modal-window");
  const originEl = meta.originEl;
  const scale = getMotionScale();

  if (!container || !win || !originEl || !originEl.isConnected || scale === 0) {
    cleanupDialogMeta(dialogEl);
    return false;
  }

  const originRect = originEl.getBoundingClientRect();
  if (!originRect.width || !originRect.height) {
    cleanupDialogMeta(dialogEl);
    return false;
  }

  meta.closing = true;
  ensureLiquidGooFilter();
  dialogEl.setAttribute("data-liquid-closing", "");
  meta.stopOpen?.();
  if (meta.openTimer) clearTimeout(meta.openTimer);
  meta.gooLayer?.remove();

  const curRect = container.getBoundingClientRect();
  const curRadius = parseFloat(getComputedStyle(container).borderRadius) || parseFloat(getComputedStyle(win).borderRadius) || 32;
  const modalBg = getComputedStyle(win).backgroundColor;
  const originBg = meta.originBg || resolveColor("var(--md-sys-color-on-background)");
  const originRadius = meta.originRadius ?? 64;

  const gooLayer = document.createElement("div");
  gooLayer.className = "sb-liquid-goo-layer";
  gooLayer.setAttribute("aria-hidden", "true");
  Object.assign(gooLayer.style, {
    position: "fixed",
    inset: "0",
    pointerEvents: "none",
    filter: "url(#liquidModalGoo)",
    willChange: "filter",
    zIndex: "0",
  });

  const blobOrigin = document.createElement("div");
  Object.assign(blobOrigin.style, {
    position: "fixed",
    top: `${originRect.top}px`,
    left: `${originRect.left}px`,
    width: `${originRect.width}px`,
    height: `${originRect.height}px`,
    borderRadius: `${originRadius}px`,
    background: originBg,
    opacity: "0",
    pointerEvents: "none",
  });

  const blobModal = document.createElement("div");
  Object.assign(blobModal.style, {
    position: "fixed",
    top: `${curRect.top}px`,
    left: `${curRect.left}px`,
    width: `${curRect.width}px`,
    height: `${curRect.height}px`,
    borderRadius: `${curRadius}px`,
    background: modalBg,
    pointerEvents: "none",
    willChange: "top, left, width, height, border-radius, background",
  });

  gooLayer.append(blobOrigin, blobModal);
  dialogEl.insertBefore(gooLayer, container);
  meta.gooLayer = gooLayer;

  container.getAnimations().forEach((a) => a.cancel());
  win.getAnimations().forEach((a) => a.cancel());

  Object.assign(container.style, {
    position: "fixed",
    top: `${curRect.top}px`,
    left: `${curRect.left}px`,
    right: "unset",
    bottom: "unset",
    width: `${curRect.width}px`,
    height: `${curRect.height}px`,
    borderRadius: `${curRadius}px`,
    overflow: "hidden",
    zIndex: "1",
  });

  Object.assign(win.style, {
    transform: "scale(1)",
    transformOrigin: "center center",
    filter: "blur(0px)",
    opacity: "1",
  });

  blobOrigin.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 280 * scale,
    delay: 120 * scale,
    easing: "ease-in",
    fill: "forwards",
  });

  blobModal.animate([{ background: modalBg }, { background: originBg }], {
    duration: 280 * scale,
    easing: "ease-out",
    fill: "forwards",
  });

  container.animate([{ background: modalBg }, { background: originBg }], {
    duration: 280 * scale,
    easing: "ease-out",
    fill: "forwards",
  });

  const { animate, stop } = createStepbroAnimator(
    {
      top: curRect.top,
      left: curRect.left,
      width: curRect.width,
      height: curRect.height,
      radius: curRadius,
      contentScale: 1,
      contentBlur: 0,
      contentOpacity: 1,
    },
    (prop, val) => {
      if (prop === "top") {
        container.style.top = `${val}px`;
        blobModal.style.top = `${val}px`;
      } else if (prop === "left") {
        container.style.left = `${val}px`;
        blobModal.style.left = `${val}px`;
      } else if (prop === "width") {
        container.style.width = `${Math.max(1, val)}px`;
        blobModal.style.width = `${Math.max(1, val)}px`;
      } else if (prop === "height") {
        container.style.height = `${Math.max(1, val)}px`;
        blobModal.style.height = `${Math.max(1, val)}px`;
      } else if (prop === "radius") {
        const r = `${Math.max(0, val)}px`;
        container.style.borderRadius = r;
        blobModal.style.borderRadius = r;
      } else if (prop === "contentScale") {
        win.style.transform = `scale(${val})`;
      } else if (prop === "contentBlur") {
        win.style.filter = `blur(${Math.max(0, val)}px)`;
      } else if (prop === "contentOpacity") {
        win.style.opacity = String(Math.max(0, Math.min(1, val)));
      }
    }
  );
  meta.stopClose = stop;

  animate(
    {
      top: originRect.top,
      left: originRect.left,
      width: originRect.width,
      height: originRect.height,
      radius: originRadius,
      contentScale: 2,
      contentBlur: 8,
      contentOpacity: 0,
    },
    {
      top: springCfg({ stiffness: 130, damping: 18 }),
      left: springCfg({ stiffness: 130, damping: 18 }),
      width: easingCfg({ duration: 0.25, ease: EASE_OUT }),
      height: easingCfg({ duration: 0.25, ease: EASE_OUT }),
      radius: easingCfg({ duration: 0.25, ease: EASE_OUT }),
      contentScale: easingCfg({ duration: 0.3, ease: EASE_OUT }),
      contentBlur: easingCfg({ duration: 0.3, ease: EASE_OUT }),
      contentOpacity: springCfg({ stiffness: 137, damping: 20 }),
    }
  );

  dialogEl.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 460 * scale,
    easing: "cubic-bezier(0.55, 0.055, 0.675, 0.19)",
    fill: "forwards",
  });

  originEl.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: 280 * scale,
    delay: 180 * scale,
    easing: "ease-out",
    fill: "forwards",
  });

  meta.closeTimer = window.setTimeout(() => {
    originEl.getAnimations().forEach((a) => a.cancel());
    dialogEl.getAnimations().forEach((a) => a.cancel());
    cleanupDialogMeta(dialogEl);
    if (dialogEl.open) dialogEl.close();
  }, Math.ceil(480 * scale));

  return true;
}

export function openNavMenu(dialogEl, originEl) {
  if (!(dialogEl instanceof HTMLDialogElement)) return;
  cleanupDialogMeta(dialogEl);

  const container = dialogEl.querySelector(".modal-window-container");
  const win = dialogEl.querySelector(".modal-window");
  if (!container || !win) return;

  dialogEl.removeAttribute("data-closing");
  if (!dialogEl.open) dialogEl.showModal();

  // Posicionamiento absoluto anclado al botón origen (exacto Stepbro NavMenu)
  const originRect = originEl instanceof HTMLElement ? originEl.getBoundingClientRect() : null;
  const menuW = Math.min(240, window.innerWidth - 24);
  const menuH = win.offsetHeight || 310;
  const pad = 12;

  let left = pad;
  let top = window.innerHeight - menuH - pad;
  let isBottom = true;

  if (originRect && originRect.width > 0) {
    const centerX = originRect.left + originRect.width / 2;
    const centerY = originRect.top + originRect.height / 2;
    isBottom = centerY > window.innerHeight / 2;

    if (centerX > window.innerWidth / 2) {
      left = originRect.right - menuW;
    } else {
      left = originRect.left;
    }
    if (isBottom) {
      top = originRect.bottom - menuH;
    } else {
      top = originRect.top;
    }
  }

  left = Math.max(pad, Math.min(window.innerWidth - menuW - pad, left));
  top = Math.max(pad, Math.min(window.innerHeight - menuH - pad, top));

  Object.assign(container.style, {
    position: "fixed",
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
    width: `${Math.round(menuW)}px`,
    margin: "0",
  });

  const scale = getMotionScale();
  if (scale > 0 && originRect && originRect.width > 0) {
    const targetRect = container.getBoundingClientRect();
    const dx = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2);
    const dy = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2);
    const sx = Math.max(0.22, originRect.width / Math.max(targetRect.width, 1));
    const sy = Math.max(0.18, originRect.height / Math.max(targetRect.height, 1));

    container.animate(
      [
        {
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
          borderRadius: "64px",
          opacity: 0.35,
        },
        {
          transform: "translate(0px, 0px) scale(1, 1)",
          borderRadius: "32px",
          opacity: 1,
        },
      ],
      { duration: 640 * scale, easing: getSignatureEasing(), fill: "both" }
    );

    win.animate(
      [
        { opacity: 0, filter: "blur(8px)" },
        { opacity: 1, filter: "blur(0px)" },
      ],
      { duration: 540 * scale, easing: getSignatureEasing(), fill: "both" }
    );

    // Stagger inverso exacto de NavMenu en Stepbro (10-shell-nav-and-settings.js L1544-L1553)
    flowIn(win, {
      target: "[data-flow-item]",
      animationStyle: 2,
      startScale: 0.9,
      duration: 350,
      stagger: 40,
      blur: 4,
      reverse: isBottom,
      delay: 100,
    });
  }

  modalMeta.set(dialogEl, { navMenu: true, originEl });
}

function attachDialogSheetDrag(dialogEl, container) {
  let pointerId = null;
  let startY = 0;
  let lastY = 0;
  let lastT = 0;
  let velocity = 0;
  let dy = 0;

  const onDown = (e) => {
    if (pointerId !== null) return;
    if (e.target.closest("input, textarea, select, button, a, [data-no-drag]")) return;
    const scroller = e.target.closest(".d2-modal-scroll, .modal-window");
    if (scroller && scroller.scrollTop > 0) return;
    pointerId = e.pointerId;
    startY = lastY = e.clientY;
    lastT = performance.now();
    velocity = 0;
    dy = 0;
    try {
      container.setPointerCapture(pointerId);
    } catch {}
    container.style.transition = "none";
  };

  const onMove = (e) => {
    if (e.pointerId !== pointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    velocity = (e.clientY - lastY) / dt;
    lastY = e.clientY;
    lastT = now;
    const raw = e.clientY - startY;
    dy = raw < 0 ? -Math.sqrt(-raw) * 2.8 : raw;
    container.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0)`;
  };

  const onUp = (e) => {
    if (e.pointerId !== pointerId) return;
    try {
      container.releasePointerCapture(pointerId);
    } catch {}
    pointerId = null;
    if (dy > 90 || (dy > 24 && velocity > 0.35)) {
      closeModal(dialogEl);
    } else {
      container.style.transition = "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)";
      container.style.transform = "translate3d(0, 0, 0)";
      window.setTimeout(() => {
        if (container.isConnected) container.style.transition = "";
      }, 300);
    }
  };

  container.addEventListener("pointerdown", onDown);
  container.addEventListener("pointermove", onMove);
  container.addEventListener("pointerup", onUp);
  container.addEventListener("pointercancel", onUp);

  return () => {
    container.removeEventListener("pointerdown", onDown);
    container.removeEventListener("pointermove", onMove);
    container.removeEventListener("pointerup", onUp);
    container.removeEventListener("pointercancel", onUp);
  };
}

export function openModal(dialogEl, opts = {}) {
  if (!(dialogEl instanceof HTMLDialogElement)) return;
  cleanupDialogMeta(dialogEl);

  dialogEl.removeAttribute("data-closing");

  const requestedAnim = normalizeModalAnimation(opts.variant || opts.animation);
  const animation =
    requestedAnim || (opts.liquid ? "liquid-goo" : opts.originEl ? "origin-morph" : "spring-pop");
  const effectiveTriggerSource = animation === "instant-kbd" ? "keyboard" : opts.triggerSource;

  if (effectiveTriggerSource) dialogEl.dataset.trigger = effectiveTriggerSource;
  else dialogEl.removeAttribute("data-trigger");

  dialogEl.dataset.modalAnim = animation;

  const win = dialogEl.querySelector(".modal-window");
  const container = dialogEl.querySelector(".modal-window-container") || win;
  if (win && opts.translucent !== undefined) {
    win.classList.toggle("style-translucent", !!opts.translucent);
  }

  const speedMult = opts.speedMultiplier ?? null;
  const scale = getMotionScale(speedMult);
  const originEl = opts.originEl instanceof HTMLElement && opts.originEl.isConnected ? opts.originEl : null;

  if (animation === "view-transition" && scale > 0) {
    runViewTransition(() => {
      if (!dialogEl.open) dialogEl.showModal();
    });
    modalMeta.set(dialogEl, { animation, originEl, speedMult });
    return;
  }

  if (!dialogEl.open) dialogEl.showModal();

  if (animation === "sheet-slide" && container) {
    const cleanupSheet = attachDialogSheetDrag(dialogEl, container);
    modalMeta.set(dialogEl, { animation, originEl, cleanupSheet, speedMult });
    if (scale > 0) {
      container.animate(
        [
          { transform: "translate3d(0, 100%, 0)", opacity: 0.65 },
          { transform: "translate3d(0, 0, 0)", opacity: 1 },
        ],
        { duration: 340 * scale, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );
    }
    return;
  }

  if (scale === 0 || effectiveTriggerSource === "keyboard") {
    modalMeta.set(dialogEl, { animation, originEl, speedMult });
    return;
  }

  // 1. Liquid Goo (2-Blob 60Hz spring — full energy 1.0 o danger-pop 0.3)
  if (animation === "liquid-goo" || animation === "danger-pop") {
    ensureLiquidGooFilter();
    if (originEl && dialogEl.querySelector(".modal-window-container")) {
      const energy = opts.energy ?? (animation === "danger-pop" ? 0.3 : 1);
      const originBg =
        opts.originBg ||
        (animation === "danger-pop" ? "var(--md-sys-color-error-container)" : "var(--md-sys-color-on-background)");
      setModalSpeedOverride(speedMult);
      runStepbroLiquidOpen(dialogEl, originEl, { ...opts, energy, originBg });
      setModalSpeedOverride(null);
      const meta = modalMeta.get(dialogEl);
      if (meta) {
        meta.animation = animation;
        meta.speedMult = speedMult;
      }
      return;
    }
  }

  // 2. Radial Reveal (Stepbro SupportModal / PrettyCalendar / PrettyTime / CreateTask)
  if (animation === "radial-reveal" && win && container) {
    if (originEl) {
      const originRect = originEl.getBoundingClientRect();
      const targetRect = container.getBoundingClientRect();
      const dx = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2);
      const dy = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2);
      const sx = Math.max(0.24, Math.min(0.85, originRect.width / Math.max(targetRect.width, 1)));
      const sy = Math.max(0.24, Math.min(0.85, originRect.height / Math.max(targetRect.height, 1)));
      container.animate(
        [
          { opacity: 0.35, transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: "64px" },
          { opacity: 1, transform: "translate(0px, 0px) scale(1, 1)", borderRadius: getComputedStyle(win).borderRadius || "32px" },
        ],
        { duration: 640 * scale, easing: getSignatureEasing(), fill: "both" }
      );
    } else {
      container.animate(
        [
          { opacity: 0, transform: "scale(0.95)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 360 * scale, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );
    }
    revealFromOrigin(win, originEl, {
      speed: opts.revealSpeed || "normal",
      delay: 70,
      overshoot: 2,
      speedMultiplier: speedMult,
    });
    modalMeta.set(dialogEl, { animation, originEl, speedMult });
    return;
  }

  // 3. List Unfold (Stepbro PrettySelect / SelectMenu macOS-style alignSelected + anchorContent)
  if (animation === "list-unfold" && win && container) {
    const pad = 12;
    if (originEl) {
      const oRect = originEl.getBoundingClientRect();
      const tRect = container.getBoundingClientRect();
      const w = Math.min(Math.max(oRect.width, tRect.width || 300), window.innerWidth - pad * 2);
      const h = Math.min(tRect.height || 360, window.innerHeight - pad * 2);
      let left = oRect.left + oRect.width / 2 - w / 2;
      left = Math.max(pad, Math.min(window.innerWidth - w - pad, left));
      let top = oRect.top - 8;
      const selectedEl = win.querySelector('[aria-selected="true"]');
      if (selectedEl) {
        const sOffset = selectedEl.offsetTop;
        top = oRect.top - sOffset;
      }
      top = Math.max(pad, Math.min(window.innerHeight - h - pad, top));
      Object.assign(container.style, {
        position: "fixed",
        left: `${Math.round(left)}px`,
        top: `${Math.round(top)}px`,
        width: `${Math.round(w)}px`,
        margin: "0",
        overflow: "hidden",
      });
      const originPctY = Math.max(0, Math.min(100, ((oRect.top - top + oRect.height / 2) / Math.max(h, 1)) * 100));
      container.style.transformOrigin = `50% ${originPctY.toFixed(1)}%`;
      container.animate(
        [
          { opacity: 0.4, transform: "scaleY(0.26) scaleX(0.96)", borderRadius: "24px" },
          { opacity: 1, transform: "scaleY(1) scaleX(1)", borderRadius: getComputedStyle(win).borderRadius || "28px" },
        ],
        { duration: 380 * scale, easing: getSignatureEasing(), fill: "both" }
      );
      flowIn(win, {
        target: "[data-flow-item], .d2-select-opt",
        animationStyle: 2,
        startScale: 0.96,
        duration: 240 * (speedMult || 1),
        stagger: 22 * (speedMult || 1),
        blur: 3,
        delay: 30,
      });
    } else {
      container.animate(
        [
          { opacity: 0, transform: "scaleY(0.84) translateY(-8px)" },
          { opacity: 1, transform: "scaleY(1) translateY(0)" },
        ],
        { duration: 260 * scale, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" }
      );
    }
    modalMeta.set(dialogEl, { animation, originEl, speedMult });
    return;
  }

  // 4. Flow Blur (Stepbro Pr() flowSoft + staggered children)
  if (animation === "flow-blur" && win && container) {
    container.animate(
      [
        { opacity: 0, transform: "translateY(10px) scale(0.95)", filter: "blur(10px)" },
        { opacity: 1, transform: "translateY(0) scale(1)", filter: "blur(0px)" },
      ],
      { duration: 340 * scale, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)", fill: "both" }
    );
    flowIn(win, {
      target: "[data-flow-item], .d2-modal-flow-row, .nav-menu-item",
      animationStyle: 2,
      startScale: 0.92,
      duration: 340 * (speedMult || 1),
      stagger: 38 * (speedMult || 1),
      blur: 5,
      reverse: !!opts.reverseFlow,
      delay: 70,
    });
    modalMeta.set(dialogEl, { animation, originEl, speedMult });
    return;
  }

  // 5. Origin Morph (Stepbro shared-element FLIP)
  if (animation === "origin-morph" && win && container && originEl) {
    const originRect = originEl.getBoundingClientRect();
    const targetRect = container.getBoundingClientRect();
    const dx = originRect.left + originRect.width / 2 - (targetRect.left + targetRect.width / 2);
    const dy = originRect.top + originRect.height / 2 - (targetRect.top + targetRect.height / 2);
    const sx = Math.max(0.18, originRect.width / Math.max(targetRect.width, 1));
    const sy = Math.max(0.18, originRect.height / Math.max(targetRect.height, 1));

    container.animate(
      [
        { opacity: 0.2, transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, borderRadius: "48px" },
        { opacity: 1, transform: "translate(0px, 0px) scale(1, 1)", borderRadius: getComputedStyle(win).borderRadius || "32px" },
      ],
      { duration: 620 * scale, easing: getSignatureEasing(), fill: "both" }
    );
    win.animate(
      [
        { opacity: 0, filter: "blur(8px)" },
        { opacity: 1, filter: "blur(0px)" },
      ],
      { duration: 480 * scale, easing: getSignatureEasing(), fill: "both" }
    );
    modalMeta.set(dialogEl, { animation, originEl, speedMult });
    return;
  }

  // 6. Crisp Ease-Out Modal Open (Emil Kowalski / transitions-polish: no bouncy overshoot)
  if (container) {
    container.animate(
      [
        { opacity: 0, transform: "scale(0.96) translateY(6px)" },
        { opacity: 1, transform: "scale(1) translateY(0)" },
      ],
      {
        duration: 240 * scale,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        fill: "both",
      }
    );
    modalMeta.set(dialogEl, { animation, originEl, speedMult });
  }
}

export async function closeModal(dialogEl) {
  if (!(dialogEl instanceof HTMLDialogElement) || !dialogEl.open) return;

  const meta = modalMeta.get(dialogEl);
  const scale = getMotionScale(meta?.speedMult ?? null);

  if (meta?.liquid) {
    setModalSpeedOverride(meta.speedMult ?? null);
    const handled = runStepbroLiquidClose(dialogEl);
    setModalSpeedOverride(null);
    if (handled) return;
  }

  const container = dialogEl.querySelector(".modal-window-container") || dialogEl.querySelector(".modal-window");

  // Sheet Slide asymmetric close (iOS drawer curve, snappy 180ms)
  if (meta?.animation === "sheet-slide" && container && scale > 0) {
    const anim = container.animate(
      [
        { transform: container.style.transform || "translate3d(0, 0, 0)", opacity: 1 },
        { transform: "translate3d(0, 100%, 0)", opacity: 0.5 },
      ],
      { duration: 180 * scale, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" }
    );
    await anim.finished.catch(() => {});
    cleanupDialogMeta(dialogEl);
    if (dialogEl.open) dialogEl.close();
    return;
  }

  // Centered modal asymmetric fast exit (150ms --duration-quick)
  if ((meta?.animation === "spring-pop" || meta?.animation === "fade-scale") && container && scale > 0) {
    const anim = container.animate(
      [
        { opacity: 1, transform: "scale(1) translateY(0)" },
        { opacity: 0, transform: "scale(0.97) translateY(4px)" },
      ],
      { duration: 150 * scale, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
    );
    await anim.finished.catch(() => {});
    cleanupDialogMeta(dialogEl);
    if (dialogEl.open) dialogEl.close();
    return;
  }

  // Origin-morph / list-unfold fast asymmetric reverse exit
  if (
    (meta?.animation === "origin-morph" || meta?.animation === "list-unfold" || meta?.animation === "radial-reveal") &&
    container &&
    scale > 0
  ) {
    const anim = container.animate(
      [
        { opacity: 1, transform: "scale(1)", filter: "blur(0px)" },
        {
          opacity: 0,
          transform: meta.animation === "list-unfold" ? "scaleY(0.86) scaleX(0.98)" : "scale(0.94)",
          filter: "blur(6px)",
        },
      ],
      { duration: 165 * scale, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "forwards" }
    );
    await anim.finished.catch(() => {});
    cleanupDialogMeta(dialogEl);
    if (dialogEl.open) dialogEl.close();
    return;
  }

  // En navegadores con soporte nativo de overlay + display discrete transition (Chrome/Edge),
  // dialog.close() anima suavemente la salida sin setTimeout ni data-closing.
  if (supportsTopLayerExit() || scale === 0 || dialogEl.dataset.trigger === "keyboard") {
    cleanupDialogMeta(dialogEl);
    dialogEl.close();
    return;
  }

  // Fallback para Firefox / Safari (animate-to-from-top-layer)
  dialogEl.setAttribute("data-closing", "");
  const animations = dialogEl.getAnimations({ subtree: true });
  if (animations.length > 0) {
    await Promise.race([
      Promise.allSettled(animations.map((a) => a.finished)),
      new Promise((r) => setTimeout(r, 800)),
    ]);
  }
  if (!dialogEl.hasAttribute("data-closing")) return;
  dialogEl.removeAttribute("data-closing");
  cleanupDialogMeta(dialogEl);
  if (dialogEl.open) dialogEl.close();
}

const wiredDialogCleanups = new WeakMap();

export function wireAccessibleDialog(dialogEl) {
  if (!dialogEl) return NOOP_CLEANUP;
  if (dialogEl.dataset.wired === "true" && wiredDialogCleanups.has(dialogEl)) {
    return wiredDialogCleanups.get(dialogEl);
  }
  dialogEl.dataset.wired = "true";
  const controller = new AbortController();
  const { signal } = controller;

  // Limpiar estado y returnValue en cada cierre (Modern Web Guidance: dialog)
  dialogEl.addEventListener(
    "close",
    () => {
      cleanupDialogMeta(dialogEl);
      dialogEl.removeAttribute("data-closing");
      dialogEl.returnValue = "";
    },
    { signal }
  );

  // Interceptar Escape y command="close" cuando hay animación líquida activa o navegador sin salida top-layer nativa
  dialogEl.addEventListener(
    "cancel",
    (e) => {
      const meta = modalMeta.get(dialogEl);
      if (meta?.liquid || !supportsTopLayerExit()) {
        e.preventDefault();
        closeModal(dialogEl);
      }
    },
    { signal }
  );
  dialogEl.addEventListener(
    "command",
    (e) => {
      if (e.command === "close" || e.command === "request-close") {
        const meta = modalMeta.get(dialogEl);
        if (meta?.liquid || !supportsTopLayerExit()) {
          e.preventDefault();
          closeModal(dialogEl);
        }
      }
    },
    { signal }
  );

  // Clic en backdrop para diálogos de escenario completo (.sb-dialog--stage)
  if (dialogEl.classList.contains("sb-dialog--stage")) {
    let pressedBackdrop = false;
    dialogEl.addEventListener(
      "pointerdown",
      (e) => {
        pressedBackdrop = e.target === dialogEl;
      },
      { signal }
    );
    dialogEl.addEventListener(
      "pointerup",
      (e) => {
        if (pressedBackdrop && e.target === dialogEl) closeModal(dialogEl);
        pressedBackdrop = false;
      },
      { signal }
    );
  }

  // Fallback de closedby="any" estrictamente cuando HTMLDialogElement.prototype.closedBy no existe
  if (!("closedBy" in HTMLDialogElement.prototype) && dialogEl.getAttribute("closedby") === "any") {
    const outside = (e) => {
      const r = dialogEl.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialogEl.addEventListener(
      "pointerdown",
      (e) => {
        pressedOutside = outside(e);
      },
      { signal }
    );
    dialogEl.addEventListener(
      "pointerup",
      (e) => {
        if (pressedOutside && outside(e)) closeModal(dialogEl);
        pressedOutside = false;
      },
      { signal }
    );
  }

  const cleanup = makeCleanup(() => {
    controller.abort();
    cleanupDialogMeta(dialogEl);
    delete dialogEl.dataset.wired;
    wiredDialogCleanups.delete(dialogEl);
  });
  wiredDialogCleanups.set(dialogEl, cleanup);
  return cleanup;
}

/* ---------- 4. ToastHost (sbt-layer popover="manual" + ariaNotify + auto-mount + cleanup) ---------- */
const TOAST_ICONS = {
  default: "notifications",
  success: "check_circle",
  error: "error",
  warning: "warning",
  info: "info",
};

export function createToastHost(opts = {}) {
  const container = opts.container || (typeof document !== "undefined" ? document.body : null);
  const maxToasts = opts.maxToasts ?? 3;
  let createdDom = false;

  let layer = opts.layer || document.getElementById("sb-toast-layer");
  let stack = opts.stack || document.getElementById("sb-toast-stack");
  let announcer = opts.announcer || document.getElementById("sb-toast-announcer");

  if (!layer && container) {
    createdDom = true;
    layer = document.createElement("div");
    layer.id = "sb-toast-layer";
    layer.className = "sbt-layer";
    layer.setAttribute("popover", "manual");
    layer.setAttribute("role", "region");
    layer.setAttribute("aria-label", "Notificaciones");
    stack = document.createElement("div");
    stack.id = "sb-toast-stack";
    stack.className = "sbt-stack";
    layer.appendChild(stack);
    container.appendChild(layer);
  }
  if (!announcer && container) {
    announcer = document.createElement("div");
    announcer.id = "sb-toast-announcer";
    announcer.className = "sr-only";
    announcer.setAttribute("role", "status");
    announcer.setAttribute("aria-live", "polite");
    announcer.setAttribute("aria-atomic", "true");
    container.appendChild(announcer);
  }

  if (!layer || !stack) {
    return { show() { return { dismiss() {} }; }, clear() {}, cleanup: NOOP_CLEANUP, destroy: NOOP_CLEANUP };
  }

  const controller = new AbortController();
  const { signal } = controller;
  const queued = [];
  const activeDismissers = new Set();

  function hasOpenModal() {
    return Boolean(document.querySelector("dialog:modal"));
  }

  // Cuando se cierra cualquier modal, drenar notificaciones pendientes (persistent-toast-notifications)
  document.addEventListener(
    "close",
    (e) => {
      if (e.target instanceof HTMLDialogElement && queued.length && !hasOpenModal()) {
        const pending = queued.splice(0, queued.length);
        pending.forEach((item) => show(item));
      }
    },
    { capture: true, signal }
  );

  function syncPopover() {
    const count = stack.children.length;
    try {
      if (count > 0 && !layer.matches(":popover-open")) layer.showPopover();
      else if (count === 0 && layer.matches(":popover-open")) layer.hidePopover();
    } catch {
      // Fallback si Popover API no está disponible
    }
  }

  function show(showOpts = {}) {
    if (signal.aborted) return { dismiss() {} };
    const { message, variant = "default", duration = 4200, icon, action = null } =
      typeof showOpts === "string" ? { message: showOpts } : showOpts;
    if (hasOpenModal()) {
      queued.push({ message, variant, duration, icon, action });
      return { dismiss() {} };
    }

    while (stack.children.length >= maxToasts) {
      stack.firstElementChild?.remove();
    }

    const priorFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const toast = document.createElement("div");
    toast.className = "sbt-toast";
    const safeVariant = Object.hasOwn(TOAST_ICONS, variant) ? variant : "default";
    const iconName = icon || TOAST_ICONS[safeVariant] || "notifications";

    const parseSvgNode = (markup) => {
      try {
        const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
        const svg = doc.documentElement;
        if (svg && svg.nodeName.toLowerCase() === "svg") {
          return document.importNode(svg, true);
        }
      } catch {}
      return null;
    };

    const shell = document.createElement("div");
    shell.className = `sbt-shell sbt-variant-${safeVariant}`;

    const body = document.createElement("div");
    body.className = "sbt-body";

    const content = document.createElement("div");
    content.className = "sbt-content";

    const iconNode = parseSvgNode(renderIcon(iconName, { size: 18, filled: true, className: "sbt-icon" }));
    if (iconNode) content.appendChild(iconNode);

    const messageEl = document.createElement("span");
    messageEl.className = "sbt-message";
    messageEl.textContent = String(message ?? "");
    content.appendChild(messageEl);
    body.appendChild(content);

    if (action) {
      const actionBtn = document.createElement("button");
      actionBtn.className = "sbt-action";
      actionBtn.type = "button";
      actionBtn.textContent = action.label || "Deshacer";
      actionBtn.addEventListener("click", () => {
        action.onClick?.();
        dismiss(true);
      });
      body.appendChild(actionBtn);
    }

    const closeBtn = document.createElement("button");
    closeBtn.className = "sbt-close";
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Cerrar notificación");
    const closeSvg = parseSvgNode(renderIcon("close", { size: 16 }));
    if (closeSvg) closeBtn.appendChild(closeSvg);
    body.appendChild(closeBtn);

    shell.appendChild(body);
    toast.appendChild(shell);
    stack.appendChild(toast);
    syncPopover();

    // Anuncio accesible: solo texto visible (ariaNotify + fallback live region)
    if (typeof navigator.ariaNotify === "function") {
      navigator.ariaNotify(message);
    } else if (announcer) {
      announcer.textContent = "";
      requestAnimationFrame(() => {
        if (!signal.aborted) announcer.textContent = message;
      });
    }

    const scale = getMotionScale();
    if (scale > 0) {
      toast.animate(
        [
          { opacity: 0, transform: "translateY(14px) scale(0.92)", filter: "blur(6px)" },
          { opacity: 1, transform: "translateY(0) scale(1)", filter: "blur(0px)" },
        ],
        { duration: 280 * scale, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
      );
    }

    let timer = null;
    let remaining = duration * Math.max(1, scale || 1);
    let startedAt = 0;

    const pauseTimer = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      remaining = Math.max(400, remaining - (performance.now() - startedAt));
    };

    const scheduleTimer = () => {
      if (duration <= 0 || document.hidden || signal.aborted) return;
      clearTimeout(timer);
      startedAt = performance.now();
      timer = window.setTimeout(() => {
        if (toast.contains(document.activeElement)) return;
        dismiss(false);
      }, remaining);
    };

    const onVisibility = () => {
      if (document.hidden) pauseTimer();
      else scheduleTimer();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const dismiss = (manual = false, swipeOffset = 0) => {
      if (!toast.isConnected) return;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      activeDismissers.delete(forceRemove);

      const hadFocus = manual && toast.contains(document.activeElement);
      const nextSibling = toast.nextElementSibling || toast.previousElementSibling;

      const finish = () => {
        toast.remove();
        syncPopover();
        if (hadFocus) {
          const nextBtn = nextSibling?.querySelector(".sbt-close");
          if (nextBtn instanceof HTMLElement) nextBtn.focus();
          else if (priorFocus && document.contains(priorFocus)) priorFocus.focus();
        }
      };

      const s = getMotionScale();
      if (s === 0) {
        finish();
        return;
      }
      const exitFrames = swipeOffset
        ? [
            { opacity: 1, transform: `translate3d(${swipeOffset}px, 0, 0)` },
            { opacity: 0, transform: `translate3d(${swipeOffset + 120}px, 0, 0)` },
          ]
        : [
            { opacity: 1, transform: "translateY(0) scale(1)" },
            { opacity: 0, transform: "translateY(10px) scale(0.95)" },
          ];
      const exit = toast.animate(exitFrames, {
        duration: 180 * s,
        easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        fill: "forwards",
      });
      exit.finished.catch(() => {}).finally(finish);
    };

    const forceRemove = () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      toast.remove();
      syncPopover();
    };
    activeDismissers.add(forceRemove);

    // Swipe-right-to-dismiss con velocity threshold y rubber-band a la izquierda
    let ptrId = null;
    let startX = 0;
    let lastX = 0;
    let lastTs = 0;
    let velX = 0;
    let dx = 0;
    toast.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      ptrId = e.pointerId;
      startX = lastX = e.clientX;
      lastTs = performance.now();
      velX = 0;
      dx = 0;
      pauseTimer();
      try {
        toast.setPointerCapture(ptrId);
      } catch {}
      toast.style.transition = "none";
    });
    toast.addEventListener("pointermove", (e) => {
      if (e.pointerId !== ptrId) return;
      const now = performance.now();
      const dt = Math.max(1, now - lastTs);
      velX = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastTs = now;
      const raw = e.clientX - startX;
      dx = raw < 0 ? -Math.sqrt(-raw) * 2.2 : raw;
      const op = Math.max(0.25, 1 - Math.max(0, dx) / 180);
      toast.style.transform = `translate3d(${dx.toFixed(1)}px, 0, 0)`;
      toast.style.opacity = String(op);
    });
    const endSwipe = (e) => {
      if (e.pointerId !== ptrId) return;
      try {
        toast.releasePointerCapture(ptrId);
      } catch {}
      ptrId = null;
      if (dx > 72 || (dx > 20 && velX > 0.11)) {
        dismiss(true, dx);
      } else {
        toast.style.transition = "transform 220ms cubic-bezier(0.23, 1, 0.32, 1), opacity 220ms ease";
        toast.style.transform = "";
        toast.style.opacity = "";
        scheduleTimer();
      }
    };
    toast.addEventListener("pointerup", endSwipe);
    toast.addEventListener("pointercancel", endSwipe);

    toast.addEventListener("mouseenter", pauseTimer);
    toast.addEventListener("mouseleave", scheduleTimer);
    toast.addEventListener("focusin", pauseTimer);
    toast.addEventListener("focusout", scheduleTimer);
    toast.querySelector(".sbt-close").addEventListener("click", () => dismiss(true));
    scheduleTimer();
    return { dismiss: () => dismiss(false) };
  }

  const clear = () => {
    queued.length = 0;
    for (const fn of [...activeDismissers]) fn();
    activeDismissers.clear();
  };

  const cleanup = makeCleanup(() => {
    clear();
    controller.abort();
    if (createdDom) {
      layer?.remove();
      announcer?.remove();
    }
  });

  return { show, clear, cleanup, destroy: cleanup };
}

/* ---------- 5. PrettyTabs (CSS Anchor Positioning nativo + fallback JS translate3d + cleanup) ---------- */
export function initPrettyTabs(rootEl, opts = {}) {
  if (!rootEl) return NOOP_CLEANUP;
  const tabRoots = rootEl.matches?.(".pretty-tabs")
    ? [rootEl]
    : Array.from(rootEl.querySelectorAll?.(".pretty-tabs") || []);
  if (!tabRoots.length) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;
  const observers = [];
  const usesCssAnchor =
    CSS.supports("anchor-scope: --active-tab") && CSS.supports("position-anchor: --active-tab");

  tabRoots.forEach((root) => {
    const indicator = root.querySelector(".pretty-tabs__indicator");
    const tabs = Array.from(root.querySelectorAll(".pretty-tabs__tab"));
    if (!indicator || !tabs.length) return;

    const updateIndicatorFallback = (activeTab, instant = false) => {
      if (usesCssAnchor || !activeTab) return;
      if (instant) indicator.style.transition = "none";
      indicator.style.width = `${activeTab.offsetWidth}px`;
      indicator.style.height = `${activeTab.offsetHeight}px`;
      indicator.style.transform = `translate3d(${activeTab.offsetLeft}px, ${activeTab.offsetTop}px, 0)`;
      if (instant) {
        indicator.getBoundingClientRect();
        indicator.style.transition = "";
      }
    };

    const selectTab = (tab) => {
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
        t.tabIndex = active ? 0 : -1;
      });
      updateIndicatorFallback(tab);
      const val = tab.dataset.value || tab.textContent.trim();
      opts.onChange?.(val, tab);
      root.dispatchEvent(new CustomEvent("tabs:change", { detail: { value: val } }));
    };

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => selectTab(tab), { signal });
      tab.addEventListener(
        "keydown",
        (e) => {
          const vertical = root.classList.contains("orientation-vertical");
          const nextKey = vertical ? "ArrowDown" : "ArrowRight";
          const prevKey = vertical ? "ArrowUp" : "ArrowLeft";
          let nextIdx = -1;
          if (e.key === nextKey) nextIdx = (idx + 1) % tabs.length;
          else if (e.key === prevKey) nextIdx = (idx - 1 + tabs.length) % tabs.length;
          else if (e.key === "Home") nextIdx = 0;
          else if (e.key === "End") nextIdx = tabs.length - 1;
          if (nextIdx >= 0) {
            e.preventDefault();
            tabs[nextIdx].focus();
            selectTab(tabs[nextIdx]);
          }
        },
        { signal }
      );
    });

    if (!usesCssAnchor) {
      const current = tabs.find((t) => t.classList.contains("active") || t.getAttribute("aria-selected") === "true") || tabs[0];
      requestAnimationFrame(() => {
        if (!signal.aborted) updateIndicatorFallback(current, true);
      });
      const ro = new ResizeObserver(() => {
        const active = tabs.find((t) => t.classList.contains("active")) || tabs[0];
        updateIndicatorFallback(active, true);
      });
      ro.observe(root);
      observers.push(ro);
    }
  });

  return makeCleanup(() => {
    controller.abort();
    observers.forEach((ro) => ro.disconnect());
  });
}

/* ---------- 6. PrettyChoice ---------- */
export function initPrettyChoice(rootEl, opts = {}) {
  if (!rootEl) return NOOP_CLEANUP;
  const groups = rootEl.querySelectorAll?.(".pretty-choice").length ? [rootEl] : [];
  if (!groups.length) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;

  const choices = Array.from(rootEl.querySelectorAll(".pretty-choice"));
  choices.forEach((btn, idx) => {
    btn.tabIndex = btn.getAttribute("aria-checked") === "true" ? 0 : -1;
    const activate = (target) => {
      choices.forEach((c) => {
        const selected = c === target;
        c.classList.toggle("is-selected", selected);
        c.setAttribute("aria-checked", selected ? "true" : "false");
        c.tabIndex = selected ? 0 : -1;
      });
      opts.onChange?.(target.dataset.value, target);
      rootEl.dispatchEvent(new CustomEvent("choice:change", { detail: { value: target.dataset.value } }));
    };
    btn.addEventListener("click", () => activate(btn), { signal });
    btn.addEventListener(
      "keydown",
      (e) => {
        let nextIdx = -1;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIdx = (idx + 1) % choices.length;
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") nextIdx = (idx - 1 + choices.length) % choices.length;
        if (nextIdx >= 0) {
          e.preventDefault();
          choices[nextIdx].focus();
          activate(choices[nextIdx]);
        }
      },
      { signal }
    );
  });

  return makeCleanup(() => controller.abort());
}

/* ---------- 7. PrettySelect (Popover Top-Layer + CSS Anchor Positioning + Fallback) ---------- */
export function initPrettySelect(rootEl, opts = {}) {
  if (!rootEl) return NOOP_CLEANUP;
  const selects = rootEl.matches?.(".pretty-select")
    ? [rootEl]
    : Array.from(rootEl.querySelectorAll?.(".pretty-select") || []);
  if (!selects.length) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;

  selects.forEach((root) => {
    const trigger = root.querySelector(".pretty-select__trigger");
    const labelEl = root.querySelector(".pretty-select__label");
    const dotEl = root.querySelector(".pretty-select__dot");
    const menuId = trigger?.getAttribute("commandfor");
    const menu = (menuId && document.getElementById(menuId)) || root.querySelector(".pretty-select__menu");
    const options = Array.from(menu?.querySelectorAll('.option[role="option"]') || []);
    if (!trigger || !menu || !options.length) return;

    menu.addEventListener(
      "toggle",
      (e) => {
        const isOpen = e.newState === "open";
        root.dataset.open = isOpen ? "true" : "false";
        trigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
        if (isOpen) {
          positionPopoverFallback(trigger, menu);
          const activeOpt = options.find((o) => o.getAttribute("aria-selected") === "true") || options[0];
          activeOpt?.focus({ preventScroll: true });
        }
      },
      { signal }
    );

    const selectOption = (opt) => {
      options.forEach((o) => o.setAttribute("aria-selected", o === opt ? "true" : "false"));
      if (labelEl) labelEl.textContent = opt.dataset.label || opt.textContent.trim();
      if (dotEl && opt.dataset.color) dotEl.style.background = opt.dataset.color;
      try { menu.hidePopover(); } catch {}
      trigger.focus();
      opts.onChange?.(opt.dataset.value, opt);
      root.dispatchEvent(new CustomEvent("select:change", { detail: { value: opt.dataset.value } }));
    };

    options.forEach((opt, idx) => {
      opt.addEventListener("click", () => selectOption(opt), { signal });
      opt.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            options[(idx + 1) % options.length].focus();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            options[(idx - 1 + options.length) % options.length].focus();
          } else if (e.key === "Home") {
            e.preventDefault();
            options[0].focus();
          } else if (e.key === "End") {
            e.preventDefault();
            options[options.length - 1].focus();
          } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectOption(opt);
          } else if (e.key === "Escape") {
            try { menu.hidePopover(); } catch {}
            trigger.focus();
          }
        },
        { signal }
      );
    });
  });

  return makeCleanup(() => controller.abort());
}

/* ---------- 7b. PrettyCalendar & PrettyTime (Anchored Popovers + Fallback + cleanup) ---------- */
export function initAnchoredPickers(rootOrCb = document, opts = {}) {
  const isLegacyFn = typeof rootOrCb === "function";
  const rootEl = isLegacyFn ? document : (rootOrCb || document);
  const onToast = isLegacyFn ? rootOrCb : opts.onToast;
  const controller = new AbortController();
  const { signal } = controller;

  const calTrigger =
    opts.calendarTrigger ||
    rootEl.querySelector?.("[data-pretty-calendar-trigger], #btn-pretty-calendar") ||
    document.getElementById("btn-pretty-calendar");
  const calPopId = calTrigger?.getAttribute("commandfor") || calTrigger?.getAttribute("popovertarget");
  const calPop =
    opts.calendarPopover ||
    (calPopId ? document.getElementById(calPopId) : null) ||
    rootEl.querySelector?.("#sb-pretty-calendar-pop");
  const calLabel =
    opts.calendarLabel ||
    calTrigger?.querySelector?.("[data-picker-label], #pretty-calendar-label") ||
    document.getElementById("pretty-calendar-label");

  if (calTrigger && calPop) {
    calPop.addEventListener(
      "toggle",
      (e) => {
        const open = e.newState === "open";
        calTrigger.setAttribute("aria-expanded", String(open));
        if (open) positionPopoverFallback(calTrigger, calPop);
      },
      { signal }
    );
    const days = Array.from(calPop.querySelectorAll(".pretty-cal-day"));
    days.forEach((day) => {
      day.addEventListener(
        "click",
        () => {
          days.forEach((d) => d.setAttribute("aria-pressed", d === day ? "true" : "false"));
          if (calLabel) calLabel.textContent = `${day.dataset.date}`;
          try { calPop.hidePopover(); } catch {}
          calTrigger.focus();
          opts.onDateSelect?.(day.dataset.date);
          onToast?.(`Fecha elegida: ${day.dataset.date}`, "info");
        },
        { signal }
      );
    });
  }

  const timeTrigger =
    opts.timeTrigger ||
    rootEl.querySelector?.("[data-pretty-time-trigger], #btn-pretty-time") ||
    document.getElementById("btn-pretty-time");
  const timePopId = timeTrigger?.getAttribute("commandfor") || timeTrigger?.getAttribute("popovertarget");
  const timePop =
    opts.timePopover ||
    (timePopId ? document.getElementById(timePopId) : null) ||
    rootEl.querySelector?.("#sb-pretty-time-pop");
  const timeLabel =
    opts.timeLabel ||
    timeTrigger?.querySelector?.("[data-picker-label], #pretty-time-label") ||
    document.getElementById("pretty-time-label");

  if (timeTrigger && timePop) {
    timePop.addEventListener(
      "toggle",
      (e) => {
        const open = e.newState === "open";
        timeTrigger.setAttribute("aria-expanded", String(open));
        if (open) positionPopoverFallback(timeTrigger, timePop);
      },
      { signal }
    );
    const slots = Array.from(timePop.querySelectorAll(".pretty-time-slot"));
    slots.forEach((slot) => {
      slot.addEventListener(
        "click",
        () => {
          slots.forEach((s) => s.setAttribute("aria-pressed", s === slot ? "true" : "false"));
          if (timeLabel) timeLabel.textContent = slot.textContent.trim();
          try { timePop.hidePopover(); } catch {}
          timeTrigger.focus();
          opts.onTimeSelect?.(slot.textContent.trim());
          onToast?.(`Hora elegida: ${slot.textContent.trim()}`, "info");
        },
        { signal }
      );
    });
  }

  return makeCleanup(() => controller.abort());
}

/* ---------- 8. SlotText (caracter por caracter — atomic replaceChildren) ---------- */
const segmenter = typeof Intl?.Segmenter === "function"
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;

function splitGraphemes(text) {
  return segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);
}

export function setSlotText(container, text, direction = "up") {
  const prevChars = splitGraphemes(container.dataset.text || "");
  const nextChars = splitGraphemes(text);
  container.dataset.text = text;

  const scale = getMotionScale();
  const dirFactor = direction === "up" ? 1 : -1;
  const slots = [];
  const facesToAnimate = [];

  nextChars.forEach((ch, idx) => {
    const slot = document.createElement("span");
    slot.className = "char-slot";
    const safeChar = ch === " " ? "\u00A0" : ch;

    const sizer = document.createElement("span");
    sizer.className = "char-sizer";
    sizer.textContent = safeChar;

    const face = document.createElement("span");
    face.className = "char-face";
    face.textContent = safeChar;

    slot.append(sizer, face);
    slots.push(slot);

    if (scale > 0 && prevChars[idx] !== ch) {
      facesToAnimate.push({ face, idx });
    }
  });

  container.replaceChildren(...slots);

  facesToAnimate.forEach(({ face, idx }) => {
    face.animate(
      [
        { transform: `translateY(${dirFactor * 95}%)`, opacity: 0, filter: "blur(3px)" },
        { transform: "translateY(0%)", opacity: 1, filter: "blur(0px)" },
      ],
      {
        duration: 180 * scale,
        delay: Math.min(idx * 20, 260) * scale,
        easing: "cubic-bezier(0.34, 1.4, 0.64, 1)",
        fill: "backwards",
      }
    );
  });
}

/* ---------- 9. RollingNumber (Odómetro — atomic replaceChildren) ---------- */
export function setRollingNumber(container, nextValue) {
  const prevValue = Number(container.dataset.value ?? nextValue);
  const direction = nextValue >= prevValue ? 1 : -1;
  container.dataset.value = String(nextValue);

  const chars = String(nextValue).split("");
  const prevChars = String(prevValue).split("");
  const scale = getMotionScale();
  const cols = [];
  const facesToAnimate = [];

  chars.forEach((ch, i) => {
    const col = document.createElement("span");
    col.className = "rolling-digit-col";
    const sizer = document.createElement("span");
    sizer.className = "rolling-digit-sizer";
    sizer.textContent = ch;
    const face = document.createElement("span");
    face.className = "rolling-digit-face";
    face.textContent = ch;
    col.append(sizer, face);
    cols.push(col);

    if (scale > 0 && prevChars[i] !== ch) {
      facesToAnimate.push(face);
    }
  });

  container.replaceChildren(...cols);

  facesToAnimate.forEach((face) => {
    face.animate(
      [
        { transform: `translateY(${direction * 100}%)`, opacity: 0, filter: "blur(4px)" },
        { transform: "translateY(0%)", opacity: 1, filter: "blur(0px)" },
      ],
      {
        duration: 380 * scale,
        easing: "cubic-bezier(.22, 1, .36, 1)",
        fill: "backwards",
      }
    );
  });
}

/* ---------- 10. Kanban useDragReorder (Clon flotante + inclinación física + cleanup) ---------- */
export function initKanbanDrag(boardEl, cbOrOpts = {}) {
  if (!boardEl) return NOOP_CLEANUP;
  const onMoveCallback = typeof cbOrOpts === "function" ? cbOrOpts : cbOrOpts?.onMove;
  const controller = new AbortController();
  const { signal } = controller;
  let dragState = null;
  let activeDragAbort = null;

  const endDragVisuals = () => {
    activeDragAbort?.abort();
    activeDragAbort = null;
    if (!dragState) return;
    const { placeholder, floating, columns } = dragState;
    placeholder.classList.remove("is-placeholder");
    floating?.remove();
    boardEl.classList.remove("is-dragging");
    columns.forEach((col) => col.classList.remove("is-drop-target"));
    dragState = null;
  };

  boardEl.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
      if (e.target.closest("button.task-card-check")) return;
      const card = e.target.closest(".task-card");
      if (!card || !boardEl.contains(card)) return;

      const rect = card.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const columns = Array.from(boardEl.querySelectorAll(".board-column"));
      activeDragAbort?.abort();
      activeDragAbort = new AbortController();

      const onMove = (ev) => {
        const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
        if (!dragState && dist < 5) return;

        if (!dragState) {
          const floating = document.createElement("div");
          floating.className = "task-card-floating";
          floating.style.width = `${rect.width}px`;
          floating.style.setProperty("--lift", "1");
          const clonedCard = card.cloneNode(true);
          clonedCard.style.viewTransitionName = "none";
          floating.appendChild(clonedCard);
          document.body.appendChild(floating);

          card.classList.add("is-placeholder");
          boardEl.classList.add("is-dragging");
          dragState = {
            card,
            placeholder: card,
            floating,
            offsetX: startX - rect.left,
            offsetY: startY - rect.top,
            lastX: ev.clientX,
            tilt: 0,
            columns,
          };
        }

        const vx = ev.clientX - dragState.lastX;
        dragState.lastX = ev.clientX;
        dragState.tilt = Math.max(-5, Math.min(5, dragState.tilt * 0.72 + vx * 0.35));

        const x = ev.clientX - dragState.offsetX;
        const y = ev.clientY - dragState.offsetY;
        dragState.floating.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${dragState.tilt.toFixed(2)}deg) scale(1.02)`;

        let hoveredCol = null;
        for (const col of dragState.columns) {
          const cr = col.getBoundingClientRect();
          const inside = ev.clientX >= cr.left && ev.clientX <= cr.right && ev.clientY >= cr.top && ev.clientY <= cr.bottom;
          col.classList.toggle("is-drop-target", inside);
          if (inside) hoveredCol = col;
        }

        if (hoveredCol) {
          const list = hoveredCol.querySelector(".board-column-cards");
          const siblings = Array.from(list.querySelectorAll(".task-card:not(.is-placeholder)"));
          const afterEl = siblings.find((sib) => {
            const sr = sib.getBoundingClientRect();
            return ev.clientY < sr.top + sr.height / 2;
          });
          if (afterEl) list.insertBefore(dragState.card, afterEl);
          else list.appendChild(dragState.card);
        }
      };

      const onUp = () => {
        if (dragState) {
          const colName = dragState.card.closest(".board-column")?.dataset.col || "";
          const title = dragState.card.querySelector(".task-card-title")?.textContent?.trim() || "";
          endDragVisuals();
          onMoveCallback?.({ title, column: colName });
        } else {
          endDragVisuals();
        }
      };

      window.addEventListener("pointermove", onMove, { signal: activeDragAbort.signal });
      window.addEventListener("pointerup", onUp, { signal: activeDragAbort.signal });
      window.addEventListener("pointercancel", onUp, { signal: activeDragAbort.signal });
    },
    { signal }
  );

  return makeCleanup(() => {
    endDragVisuals();
    controller.abort();
  });
}

/* ---------- 11. AgentLens (Alt+Drag espacial o modo toggle + cleanup) ---------- */
export function initAgentLens(zoneEl, { requireAlt = () => true, onCapture } = {}) {
  if (!zoneEl) return NOOP_CLEANUP;
  const controller = new AbortController();
  const { signal } = controller;
  const chipsContainer = zoneEl.querySelector("[data-lens-chips]");
  const clearBtn = zoneEl.querySelector("[data-lens-clear]");
  let activeBox = null;
  let activeDragAbort = null;

  const updateSelection = (selectedEls) => {
    const allEntities = Array.from(zoneEl.querySelectorAll("[data-entity]"));
    allEntities.forEach((el) => el.classList.toggle("is-lens-selected", selectedEls.includes(el)));
    if (chipsContainer) {
      if (selectedEls.length) {
        const chips = selectedEls.map((el) => {
          const span = document.createElement("span");
          span.className = "status-chip";
          span.dataset.tone = "primary";
          span.textContent = el.dataset.label;
          return span;
        });
        chipsContainer.replaceChildren(...chips);
      } else {
        const hint = document.createElement("span");
        hint.className = "body-small outline-text";
        hint.textContent = "Arrastra manteniendo Alt (o activa el modo libre) sobre las tarjetas";
        chipsContainer.replaceChildren(hint);
      }
    }
    onCapture?.(selectedEls.map((el) => el.dataset.label));
  };

  clearBtn?.addEventListener("click", () => updateSelection([]), { signal });

  zoneEl.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.target.closest("button, input, label")) return;
      if (requireAlt() && !e.altKey) return;

      const startX = e.clientX;
      const startY = e.clientY;
      activeBox?.remove();
      activeDragAbort?.abort();
      activeDragAbort = new AbortController();

      const box = document.createElement("div");
      box.className = "agent-lens-box";
      document.body.appendChild(box);
      activeBox = box;

      const onMove = (ev) => {
        const left = Math.min(startX, ev.clientX);
        const top = Math.min(startY, ev.clientY);
        const width = Math.abs(ev.clientX - startX);
        const height = Math.abs(ev.clientY - startY);
        box.style.transform = `translate3d(${left}px, ${top}px, 0)`;
        box.style.width = `${width}px`;
        box.style.height = `${height}px`;

        const bRect = { left, top, right: left + width, bottom: top + height };
        const entities = Array.from(zoneEl.querySelectorAll("[data-entity]"));
        const hits = entities.filter((ent) => {
          const er = ent.getBoundingClientRect();
          return !(er.right < bRect.left || er.left > bRect.right || er.bottom < bRect.top || er.top > bRect.bottom);
        });
        updateSelection(hits);
      };

      const onUp = () => {
        activeDragAbort?.abort();
        activeDragAbort = null;
        box.remove();
        if (activeBox === box) activeBox = null;
      };

      window.addEventListener("pointermove", onMove, { signal: activeDragAbort.signal });
      window.addEventListener("pointerup", onUp, { signal: activeDragAbort.signal });
      window.addEventListener("pointercancel", onUp, { signal: activeDragAbort.signal });
    },
    { signal }
  );

  return makeCleanup(() => {
    activeDragAbort?.abort();
    activeBox?.remove();
    controller.abort();
  });
}

/* ---------- 12. StickyNote (6 swatches, arrastre físico + fold + cleanup) ---------- */
export function initStickyDemo(canvasEl, opts = {}) {
  if (!canvasEl) return NOOP_CLEANUP;
  const frame = canvasEl.querySelector(".sticky-note-frame");
  const note = canvasEl.querySelector(".sticky-note");
  const adhesive = canvasEl.querySelector(".sticky-note-adhesive");
  const corner = canvasEl.querySelector(".sticky-note-corner");
  const swatches = Array.from(canvasEl.querySelectorAll(".sticky-note-swatch"));
  if (!frame || !note) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;
  let activeDragAbort = null;

  swatches.forEach((btn) => {
    btn.addEventListener(
      "click",
      () => {
        const color = btn.dataset.stickyColor;
        note.dataset.stickyColor = color;
        swatches.forEach((s) => s.setAttribute("aria-pressed", s === btn ? "true" : "false"));
        opts.onColorChange?.(color);
      },
      { signal }
    );
  });

  corner?.addEventListener(
    "click",
    () => {
      const folded = note.classList.toggle("is-folded");
      corner.setAttribute("aria-pressed", folded ? "true" : "false");
      opts.onFoldChange?.(folded);
    },
    { signal }
  );

  let posX = opts.initialX ?? 12;
  let posY = opts.initialY ?? 12;
  frame.style.transform = `translate3d(${posX}px, ${posY}px, 0)`;

  adhesive?.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const startX = e.clientX - posX;
      const startY = e.clientY - posY;
      let lastX = e.clientX;
      const cRect = canvasEl.getBoundingClientRect();
      activeDragAbort?.abort();
      activeDragAbort = new AbortController();

      const onMove = (ev) => {
        const vx = ev.clientX - lastX;
        lastX = ev.clientX;
        const tilt = Math.max(-5, Math.min(5, vx * 0.35));
        posX = Math.max(0, Math.min(Math.max(0, cRect.width - frame.offsetWidth - 24), ev.clientX - startX));
        posY = Math.max(0, Math.min(Math.max(0, cRect.height - frame.offsetHeight - 24), ev.clientY - startY));
        frame.style.transform = `translate3d(${posX}px, ${posY}px, 0) rotate(${tilt.toFixed(2)}deg) scale(1.02)`;
      };
      const onUp = () => {
        activeDragAbort?.abort();
        activeDragAbort = null;
        frame.style.transform = `translate3d(${posX}px, ${posY}px, 0) rotate(0deg)`;
      };
      window.addEventListener("pointermove", onMove, { signal: activeDragAbort.signal });
      window.addEventListener("pointerup", onUp, { signal: activeDragAbort.signal });
      window.addEventListener("pointercancel", onUp, { signal: activeDragAbort.signal });
    },
    { signal }
  );

  return makeCleanup(() => {
    activeDragAbort?.abort();
    controller.abort();
  });
}
