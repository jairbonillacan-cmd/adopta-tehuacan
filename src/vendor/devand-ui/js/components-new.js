/* ==========================================================================
   devand-ui · components-new.js
   Lógica Accesible de Componentes Nuevos + Modern Web APIs
   Todos los init*(rootEl, options) son reutilizables, desacoplados del demo
   y devuelven `cleanup()` (con alias `.destroy()`) para uso limpio en SPAs.
   ========================================================================== */

import {
  getMotionScale,
  openModal,
  closeModal,
  wireAccessibleDialog,
  setRollingNumber,
  positionPopoverFallback,
  runViewTransition,
} from "./motion-engine.js";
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

function isRootNode(val) {
  return Boolean(val && (val === document || val instanceof Element || val instanceof DocumentFragment));
}

function queryMatchesOrAll(rootEl, selector) {
  if (!rootEl) return [];
  if (rootEl instanceof Element && rootEl.matches(selector)) return [rootEl];
  return Array.from(rootEl.querySelectorAll?.(selector) || []);
}

/* ---------- 0. Focusgroup Menu Fallback (cuando focusGroup no es nativo) ---------- */
export function initFocusgroupMenuFallback(rootEl = typeof document !== "undefined" ? document : null) {
  if (!rootEl || typeof HTMLElement === "undefined" || "focusGroup" in HTMLElement.prototype) {
    return NOOP_CLEANUP;
  }

  const controller = new AbortController();
  const { signal } = controller;

  queryMatchesOrAll(rootEl, '[focusgroup~="menu"]').forEach((group) => {
    group.setAttribute("role", "menu");
    group.querySelectorAll("button:not([role])").forEach((item) => {
      item.setAttribute("role", "menuitem");
    });

    group.addEventListener(
      "keydown",
      (event) => {
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
        const items = [...group.querySelectorAll("button")]
          .filter((item) => item.closest("[focusgroup]") === group)
          .filter((item) => !item.disabled && item.getAttribute("aria-disabled") !== "true");
        if (!items.length) return;
        const current = items.indexOf(document.activeElement);
        let next = 0;
        if (event.key === "Home") next = 0;
        else if (event.key === "End") next = items.length - 1;
        else if (current < 0) next = event.key === "ArrowUp" ? items.length - 1 : 0;
        else next = (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;

        event.preventDefault();
        event.stopImmediatePropagation();
        items[next].focus({ preventScroll: true });
      },
      { capture: true, signal }
    );
  });

  return makeCleanup(() => controller.abort());
}

/* ---------- 1. Command Palette (Cmd/Ctrl + K) — 0ms teclado + IME-safe Enter ---------- */
export function initCommandPalette(rootOrCommands = document, optsOrToast = {}) {
  const isLegacyArray = Array.isArray(rootOrCommands);
  const rootEl = isLegacyArray ? document : (rootOrCommands || document);
  const opts = isLegacyArray
    ? { commands: rootOrCommands, onToast: typeof optsOrToast === "function" ? optsOrToast : optsOrToast?.onToast }
    : (optsOrToast || {});

  const commands = opts.commands || [];
  const onToast = opts.onToast;
  const bindShortcut = opts.shortcut !== false;

  const dialog =
    opts.dialog ||
    (rootEl instanceof HTMLDialogElement
      ? rootEl
      : rootEl.querySelector?.("[data-cmdk-dialog], #sb-cmdk-dialog") || document.getElementById("sb-cmdk-dialog"));
  const input =
    opts.input ||
    dialog?.querySelector?.("[data-cmdk-input], #cmdk-search-input, input[type='search'], input");
  const listEl =
    opts.list ||
    dialog?.querySelector?.("[data-cmdk-results], #cmdk-results, [role='listbox']");

  if (!dialog || !input || !listEl) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;
  const unwireDialog = wireAccessibleDialog(dialog);

  let activeIndex = 0;
  let filtered = [...commands];

  const render = () => {
    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "body-small outline-text padding-16";
      empty.textContent = opts.emptyText || "Sin coincidencias para esa búsqueda.";
      listEl.replaceChildren(empty);
      return;
    }

    const nodes = filtered.map((cmd, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cmdk-item";
      btn.setAttribute("role", "option");
      btn.setAttribute("aria-selected", idx === activeIndex ? "true" : "false");
      btn.innerHTML = `
        <span class="simple-container align-center gap-12">
          ${renderIcon(cmd.icon || "bolt", { size: 18 })}
          <span></span>
        </span>
        <span class="cmdk-kbd"></span>
      `;
      btn.querySelectorAll("span")[1].textContent = cmd.label;
      btn.querySelector(".cmdk-kbd").textContent = cmd.category || "";
      btn.addEventListener("click", () => {
        closeModal(dialog);
        cmd.action?.();
      });
      return btn;
    });
    listEl.replaceChildren(...nodes);
  };

  const openCmdk = (source = "pointer") => {
    input.value = "";
    filtered = [...commands];
    activeIndex = 0;
    render();
    openModal(dialog, { triggerSource: source });
    requestAnimationFrame(() => input.focus());
  };

  const triggers = opts.openTriggers
    ? Array.from(opts.openTriggers)
    : Array.from(document.querySelectorAll("#btn-open-cmdk, [data-open-cmdk]"));

  const seenTriggers = new Set();
  triggers.forEach((btn) => {
    if (!btn || seenTriggers.has(btn)) return;
    seenTriggers.add(btn);
    btn.addEventListener("click", () => openCmdk("pointer"), { signal });
  });

  if (bindShortcut) {
    document.addEventListener(
      "keydown",
      (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          if (dialog.open) closeModal(dialog);
          else openCmdk("keyboard");
        }
      },
      { signal }
    );
  }

  input.addEventListener(
    "input",
    () => {
      const q = input.value.trim().toLowerCase();
      filtered = commands.filter((c) => `${c.label} ${c.category || ""}`.toLowerCase().includes(q));
      activeIndex = 0;
      render();
    },
    { signal }
  );

  input.addEventListener(
    "keydown",
    (e) => {
      if (!filtered.length) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % filtered.length;
        render();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + filtered.length) % filtered.length;
        render();
      } else if (e.key === "Enter") {
        e.preventDefault();
        // IME-safe Enter (Modern Web Guidance: ime-safe-enter-submit + Safari keyCode 229)
        if (e.isComposing || e.keyCode === 229) return;
        const target = filtered[activeIndex];
        if (target) {
          closeModal(dialog);
          target.action?.();
          onToast?.(`Ejecutado: ${target.label}`, "info");
        }
      }
    },
    { signal }
  );

  return makeCleanup(() => {
    controller.abort();
    unwireDialog?.();
  });
}

/* ---------- 2. Tooltips (popover="hint" + interestfor) & Toggletips ---------- */
export function initTooltipsAndToggletips(rootEl = typeof document !== "undefined" ? document : null) {
  if (!rootEl) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;
  const timers = new Set();
  const ownedExpandedTriggers = new WeakSet();

  const normalize = (s) => (s || "").replace(/\s+/g, " ").trim().toLowerCase();
  const accessibleName = (el) => {
    const labelledBy = el.getAttribute("aria-labelledby");
    if (labelledBy) {
      return labelledBy
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent || "")
        .join(" ");
    }
    return el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || "";
  };

  // 1. Upfront ARIA wiring para todos los [interestfor] -> popover="hint"
  queryMatchesOrAll(rootEl, "[interestfor]").forEach((trigger) => {
    const targetId = trigger.getAttribute("interestfor");
    const target = targetId ? document.getElementById(targetId) : null;
    if (!target || target.getAttribute("popover") !== "hint") return;

    const triggerName = normalize(accessibleName(trigger));
    const hintText = normalize(target.textContent);
    if (triggerName && triggerName === hintText) return;

    if (!target.hasAttribute("role")) target.setAttribute("role", "tooltip");

    const opensOnActivate =
      trigger.getAttribute("popovertarget") === targetId ||
      trigger.getAttribute("commandfor") === targetId;

    if (!triggerName) {
      if (!trigger.hasAttribute("aria-labelledby")) trigger.setAttribute("aria-labelledby", targetId);
    } else if (opensOnActivate) {
      if (!trigger.hasAttribute("aria-expanded")) {
        trigger.setAttribute("aria-expanded", String(target.matches(":popover-open")));
        ownedExpandedTriggers.add(trigger);
      }
    } else if (!trigger.hasAttribute("aria-describedby")) {
      trigger.setAttribute("aria-describedby", targetId);
    }
  });

  // 2. Sincronizar aria-expanded y posicionamiento fallback en evento capturing 'toggle'
  rootEl.addEventListener(
    "toggle",
    (e) => {
      const pop = e.target;
      if (!(pop instanceof HTMLElement) || !pop.id) return;
      const isOpen = e.newState === "open";
      const triggers = document.querySelectorAll(`[interestfor="${CSS.escape(pop.id)}"]`);
      triggers.forEach((tr) => {
        if (ownedExpandedTriggers.has(tr)) {
          tr.setAttribute("aria-expanded", String(isOpen));
        }
        if (isOpen && !CSS.supports("position-area: block-start")) {
          positionPopoverFallback(tr, pop);
        }
      });
    },
    { capture: true, signal }
  );

  // 3. Probe para popover="hint": en navegadores sin soporte, cambiar toggletips a popover="auto"
  const probe = document.createElement("div");
  probe.popover = "hint";
  const supportsHint = probe.popover === "hint";
  if (!supportsHint) {
    rootEl.addEventListener(
      "beforetoggle",
      ({ target, newState }) => {
        if (!(target instanceof HTMLElement) || !target.id) return;
        const isToggletip =
          target.getAttribute("popover") === "hint" &&
          document.querySelector(`[popovertarget="${CSS.escape(target.id)}"]`);
        if (newState === "open" && isToggletip) {
          target.popover = "auto";
        }
      },
      { capture: true, signal }
    );
  }

  // 4. Fallback ligero para interestfor cuando HTMLButtonElement.prototype.interestForElement no existe
  if (typeof HTMLButtonElement !== "undefined" && !("interestForElement" in HTMLButtonElement.prototype)) {
    let lastClosedAt = 0;

    queryMatchesOrAll(rootEl, "[interestfor]").forEach((trigger) => {
      const target = document.getElementById(trigger.getAttribute("interestfor"));
      if (!target) return;

      let showTimer = null;
      let hideTimer = null;
      const isClickToggletip = trigger.hasAttribute("popovertarget");

      const clearPair = () => {
        if (showTimer) { clearTimeout(showTimer); timers.delete(showTimer); showTimer = null; }
        if (hideTimer) { clearTimeout(hideTimer); timers.delete(hideTimer); hideTimer = null; }
      };

      const show = (immediate = false) => {
        clearPair();
        const warm = immediate || Date.now() - lastClosedAt < 450;
        if (warm) target.setAttribute("data-instant", "");
        else target.removeAttribute("data-instant");
        const delay = warm ? 0 : 220 * (getMotionScale() || 0);
        showTimer = window.setTimeout(() => {
          timers.delete(showTimer);
          trigger.classList.add("interest-source");
          target.classList.add("interest-target");
          try {
            if (!target.matches(":popover-open")) {
              target.showPopover({ source: trigger });
            }
          } catch {
            try { target.showPopover(); } catch {}
          }
          positionPopoverFallback(trigger, target);
        }, delay);
        timers.add(showTimer);
      };

      const scheduleHide = () => {
        clearPair();
        hideTimer = window.setTimeout(() => {
          timers.delete(hideTimer);
          if (target.matches(":hover") || target.contains(document.activeElement)) return;
          trigger.classList.remove("interest-source");
          target.classList.remove("interest-target");
          lastClosedAt = Date.now();
          try {
            if (target.matches(":popover-open")) target.hidePopover();
          } catch {}
        }, 110);
        timers.add(hideTimer);
      };

      trigger.addEventListener("pointerenter", () => show(false), { signal });
      trigger.addEventListener("pointerleave", () => {
        if (!isClickToggletip) scheduleHide();
      }, { signal });
      trigger.addEventListener("focus", () => show(true), { signal });
      trigger.addEventListener("blur", () => {
        if (!isClickToggletip) scheduleHide();
      }, { signal });
      target.addEventListener("pointerenter", () => {
        if (hideTimer) { clearTimeout(hideTimer); timers.delete(hideTimer); hideTimer = null; }
      }, { signal });
      target.addEventListener("pointerleave", () => {
        if (!isClickToggletip) scheduleHide();
      }, { signal });
    });
  }

  return makeCleanup(() => {
    controller.abort();
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
  });
}

/* ---------- 3. Nuevos Botones (Split, Async Morph, Hold-to-Confirm, Icon-Swap, FAB Morph) ---------- */
export function initNewButtons(rootOrToast = document, opts = {}) {
  const isLegacyFn = typeof rootOrToast === "function";
  const rootEl = isLegacyFn ? document : (rootOrToast || document);
  const onToast = isLegacyFn ? rootOrToast : opts.onToast;

  const controller = new AbortController();
  const { signal } = controller;
  const timers = new Set();
  const rafs = new Set();

  const schedule = (fn, ms) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!signal.aborted) fn();
    }, ms);
    timers.add(id);
    return id;
  };

  // Split Button
  queryMatchesOrAll(rootEl, ".btn-split").forEach((split) => {
    const main = split.querySelector(".btn-split__main");
    const toggle = split.querySelector(".btn-split__toggle");
    const menuId = toggle?.getAttribute("commandfor");
    const menu = (menuId && document.getElementById(menuId)) || split.querySelector(".btn-split__menu");

    main?.addEventListener(
      "click",
      () => {
        opts.onSplitAction?.(split);
        onToast?.("Acción primaria de Split Button ejecutada", "success");
      },
      { signal }
    );
    if (toggle && menu) {
      menu.addEventListener(
        "toggle",
        (e) => {
          const open = e.newState === "open";
          toggle.setAttribute("aria-expanded", String(open));
          if (open) positionPopoverFallback(toggle, menu, { align: "end" });
        },
        { signal }
      );
      menu.querySelectorAll(".btn-split__option").forEach((opt) => {
        opt.addEventListener(
          "click",
          () => {
            try { menu.hidePopover(); } catch {}
            toggle.focus();
            opts.onSplitOption?.(opt.textContent.trim(), opt);
            onToast?.(`Split opción: ${opt.textContent.trim()}`, "info");
          },
          { signal }
        );
      });
    }
  });

  // Async Morph Button
  queryMatchesOrAll(rootEl, ".btn-async").forEach((btn) => {
    const defaultLabel = btn.dataset.idleLabel || btn.textContent.trim();
    btn.addEventListener(
      "click",
      () => {
        if (btn.dataset.state === "loading") return;
        btn.dataset.state = "loading";
        btn.innerHTML = '<span class="btn-async__spinner" aria-hidden="true"></span><span>Guardando…</span>';
        const scale = getMotionScale() || 1;
        schedule(() => {
          btn.dataset.state = "success";
          btn.innerHTML = `${renderIcon("check", { size: 16, filled: true })}<span>¡Guardado!</span>`;
          opts.onAsyncComplete?.(btn);
          schedule(() => {
            btn.dataset.state = "idle";
            btn.textContent = defaultLabel;
          }, 1400 * scale);
        }, 950 * scale);
      },
      { signal }
    );
  });

  // Hold-to-Confirm Destructive (Pointer + Teclado Space/Enter accesible)
  queryMatchesOrAll(rootEl, ".btn-hold-confirm").forEach((btn) => {
    let rafId = null;
    let startAt = 0;
    const labelSpan = btn.querySelector(".btn-hold-confirm__label");
    const idleText = labelSpan?.textContent || "Mantén 1s para borrar";

    const reset = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafs.delete(rafId);
        rafId = null;
      }
      btn.classList.remove("is-holding");
      btn.style.setProperty("--hold-pct", "0%");
    };
    const startHold = () => {
      if (btn.classList.contains("is-confirmed") || rafId) return;
      startAt = performance.now();
      btn.classList.add("is-holding");
      const duration = (opts.holdDuration ?? 900) * Math.max(0.5, getMotionScale() || 0.5);
      const tick = (now) => {
        rafs.delete(rafId);
        if (signal.aborted) return;
        const p = Math.min(1, (now - startAt) / duration);
        btn.style.setProperty("--hold-pct", `${(p * 100).toFixed(1)}%`);
        if (p >= 1) {
          rafId = null;
          btn.classList.remove("is-holding");
          btn.classList.add("is-confirmed");
          if (labelSpan) labelSpan.textContent = btn.dataset.confirmedLabel || "Elemento eliminado (demo)";
          opts.onHoldConfirm?.(btn);
          onToast?.("Hold-to-confirm completado sin accidente", "error");
          schedule(() => {
            btn.classList.remove("is-confirmed");
            if (labelSpan) labelSpan.textContent = idleText;
            reset();
          }, 1600);
          return;
        }
        rafId = requestAnimationFrame(tick);
        rafs.add(rafId);
      };
      rafId = requestAnimationFrame(tick);
      rafs.add(rafId);
    };

    btn.addEventListener("pointerdown", startHold, { signal });
    btn.addEventListener("pointerup", reset, { signal });
    btn.addEventListener("pointerleave", reset, { signal });
    btn.addEventListener("pointercancel", reset, { signal });
    btn.addEventListener(
      "keydown",
      (e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      },
      { signal }
    );
    btn.addEventListener(
      "keyup",
      (e) => {
        if (e.key === " " || e.key === "Enter") reset();
      },
      { signal }
    );
    btn.addEventListener("blur", reset, { signal });
  });

  // Icon-Swap Button
  queryMatchesOrAll(rootEl, ".btn-icon-swap").forEach((btn) => {
    const txtEl = btn.querySelector(".swap-label");
    const baseTxt = txtEl?.textContent.trim() || "Copiar token";
    const setSwapIcon = (name) => {
      const cur = btn.querySelector(".swap-icon");
      if (cur) cur.outerHTML = renderIcon(name, { size: 18, className: "swap-icon" });
    };
    btn.addEventListener(
      "click",
      () => {
        btn.classList.add("is-swapping");
        schedule(() => {
          setSwapIcon("check");
          if (txtEl) txtEl.textContent = btn.dataset.swappedLabel || "Copiado";
          btn.classList.remove("is-swapping");
          opts.onIconSwap?.(btn);
          onToast?.("Token copiado", "success");
          schedule(() => {
            btn.classList.add("is-swapping");
            schedule(() => {
              setSwapIcon("content_copy");
              if (txtEl) txtEl.textContent = baseTxt;
              btn.classList.remove("is-swapping");
            }, 120);
          }, 1300);
        }, 120);
      },
      { signal }
    );
  });

  // Plus-to-Menu Morph FAB
  queryMatchesOrAll(rootEl, ".fab-morph").forEach((fab) => {
    const trigger = fab.querySelector(".fab-morph__trigger");
    trigger?.addEventListener(
      "click",
      () => {
        const open = fab.classList.toggle("is-open");
        trigger.setAttribute("aria-expanded", String(open));
      },
      { signal }
    );
    fab.querySelectorAll(".fab-morph__item").forEach((item) => {
      item.addEventListener(
        "click",
        () => {
          fab.classList.remove("is-open");
          trigger?.setAttribute("aria-expanded", "false");
          trigger?.focus();
          opts.onFabAction?.(item.textContent.trim(), item);
          onToast?.(`FAB acción: ${item.textContent.trim()}`, "info");
        },
        { signal }
      );
    });
  });

  return makeCleanup(() => {
    controller.abort();
    timers.forEach((id) => clearTimeout(id));
    timers.clear();
    rafs.forEach((id) => cancelAnimationFrame(id));
    rafs.clear();
  });
}

/* ---------- 4. Switch Nativo (<input type="checkbox" switch>) & Magnetic Snap Slider ---------- */
export function initSwitchesAndSliders(rootEl = typeof document !== "undefined" ? document : null, opts = {}) {
  if (!rootEl) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;
  let activeDragAbort = null;

  const supportsNativeSwitch = typeof HTMLInputElement !== "undefined" && "switch" in HTMLInputElement.prototype;
  queryMatchesOrAll(rootEl, 'input[type="checkbox"][switch].sb-switch__input').forEach((input) => {
    if (!supportsNativeSwitch) {
      input.classList.add("sb-switch-fallback");
      input.setAttribute("role", "switch");
    }
  });

  const snapPoints = opts.snapPoints || [0, 25, 50, 75, 100];
  queryMatchesOrAll(rootEl, ".sb-slider").forEach((slider) => {
    const track = slider.querySelector(".sb-slider__track-wrap");
    const valLabel = slider.querySelector("[data-slider-val]");
    if (!track) return;

    const setValue = (pct) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      const snapped = snapPoints.find((sp) => Math.abs(sp - clamped) <= 3) ?? clamped;
      slider.style.setProperty("--slider-pct", `${snapped}%`);
      track.setAttribute("aria-valuenow", String(snapped));
      if (valLabel) valLabel.textContent = `${snapped}%`;
      opts.onChange?.(snapped, slider);
    };

    const handlePointer = (e) => {
      const r = track.getBoundingClientRect();
      setValue(((e.clientX - r.left) / Math.max(r.width, 1)) * 100);
    };

    track.addEventListener(
      "pointerdown",
      (e) => {
        handlePointer(e);
        activeDragAbort?.abort();
        activeDragAbort = new AbortController();
        const onMove = (ev) => handlePointer(ev);
        const onUp = () => {
          activeDragAbort?.abort();
          activeDragAbort = null;
        };
        window.addEventListener("pointermove", onMove, { signal: activeDragAbort.signal });
        window.addEventListener("pointerup", onUp, { signal: activeDragAbort.signal });
        window.addEventListener("pointercancel", onUp, { signal: activeDragAbort.signal });
      },
      { signal }
    );

    track.addEventListener(
      "keydown",
      (e) => {
        const cur = Number(track.getAttribute("aria-valuenow") || 50);
        if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); setValue(cur + 5); }
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); setValue(cur - 5); }
        else if (e.key === "Home") { e.preventDefault(); setValue(0); }
        else if (e.key === "End") { e.preventDefault(); setValue(100); }
      },
      { signal }
    );
  });

  return makeCleanup(() => {
    activeDragAbort?.abort();
    controller.abort();
  });
}

/* ---------- 5. Semantic Skeleton (aria-busy="true") + Badges + Stepper/Progress ---------- */
export function initSkeletonBadgesStepper(rootEl = typeof document !== "undefined" ? document : null, opts = {}) {
  if (!rootEl) return NOOP_CLEANUP;
  const controller = new AbortController();
  const { signal } = controller;

  const skelBox = opts.skeletonBox || rootEl.querySelector?.("[data-skeleton-box], #demo-skeleton-box");
  const skelBtn = opts.skeletonToggle || rootEl.querySelector?.("[data-skeleton-toggle], #btn-toggle-skeleton");
  const skelStatus = opts.skeletonStatus || rootEl.querySelector?.("[data-skeleton-status], #demo-skeleton-status");
  if (skelBox && skelBtn) {
    let lastMsg = "";
    const announceStatus = (msg) => {
      if (!skelStatus) return;
      if (!msg) { skelStatus.textContent = ""; return; }
      const out = msg === lastMsg ? `${msg}\u00A0` : msg;
      lastMsg = out;
      skelStatus.textContent = out;
    };

    const applyBusy = (busy) => {
      skelBox.setAttribute("aria-busy", busy ? "true" : "false");
      skelBox.inert = busy;
      if (busy) {
        skelBox.setAttribute("aria-hidden", "true");
        skelBox.classList.remove("is-loaded");
        skelBtn.textContent = "Completar carga (Reveal)";
        announceStatus("Cargando tarjeta de sprint…");
      } else {
        skelBox.removeAttribute("aria-hidden");
        skelBox.classList.add("is-loaded");
        skelBtn.textContent = "Activar Skeleton (aria-busy)";
        announceStatus("");
      }
    };

    applyBusy(true);
    skelBtn.addEventListener(
      "click",
      () => {
        applyBusy(skelBox.getAttribute("aria-busy") !== "true");
      },
      { signal }
    );
  }

  // Notification Badge counter
  const badgeVal = opts.badgeValue || rootEl.querySelector?.("[data-badge-value], #demo-badge-num");
  const badgePill = opts.badgePill || rootEl.querySelector?.("[data-badge-pill], #demo-badge-pill");
  const badgePlus = opts.badgePlus || rootEl.querySelector?.("[data-badge-plus], #btn-badge-plus");
  const badgeMinus = opts.badgeMinus || rootEl.querySelector?.("[data-badge-minus], #btn-badge-minus");
  if (badgeVal && badgePill) {
    let count = Number(badgeVal.dataset.value ?? badgeVal.textContent ?? 4) || 4;
    const updateBadge = (delta) => {
      count = Math.max(0, Math.min(99, count + delta));
      setRollingNumber(badgeVal, count);
      if (getMotionScale() > 0) {
        badgePill.animate(
          [{ transform: "scale(0.82)" }, { transform: "scale(1.12)", offset: 0.45 }, { transform: "scale(1)" }],
          { duration: 360 * getMotionScale(), easing: "ease-out" }
        );
      }
    };
    badgePlus?.addEventListener("click", () => updateBadge(1), { signal });
    badgeMinus?.addEventListener("click", () => updateBadge(-1), { signal });
  }

  // Interactive Stepper + Progress bars
  const stepperRoot = opts.stepper || rootEl.querySelector?.("[data-stepper], #demo-stepper");
  const steps = stepperRoot ? Array.from(stepperRoot.querySelectorAll(".sb-step")) : [];
  const linearBar = opts.linearBar || rootEl.querySelector?.("[data-linear-progress], #demo-linear-progress");
  const ringVal = opts.ringVal || rootEl.querySelector?.("[data-ring-progress], #demo-ring-progress");
  const ringText = opts.ringText || rootEl.querySelector?.("[data-ring-text], #demo-ring-text");

  if (steps.length) {
    const updateStep = (idx) => {
      steps.forEach((s, i) => {
        s.classList.toggle("is-done", i < idx);
        s.classList.toggle("is-current", i === idx);
        if (i === idx) s.setAttribute("aria-current", "step");
        else s.removeAttribute("aria-current");
      });
      const pct = Math.round(((idx + 1) / Math.max(steps.length, 1)) * 100);
      if (linearBar) linearBar.style.inlineSize = `${pct}%`;
      if (ringVal) {
        const c = 125.66;
        ringVal.style.strokeDasharray = `${c}`;
        ringVal.style.strokeDashoffset = `${c * (1 - pct / 100)}`;
      }
      if (ringText) ringText.textContent = `${pct}%`;
      opts.onStepChange?.(idx, pct);
    };
    steps.forEach((s, idx) => s.addEventListener("click", () => updateStep(idx), { signal }));
    updateStep(opts.initialStep ?? 1);
  }

  return makeCleanup(() => controller.abort());
}

/* ---------- 6. Sortable & Responsive Data Table (command="--sort", Intl.Collator, moveBefore, Scoped VT) ---------- */
export function initSortableTable(tableOrRoot = typeof document !== "undefined" ? document : null, opts = {}) {
  if (!tableOrRoot) return NOOP_CLEANUP;
  const table =
    tableOrRoot instanceof HTMLTableElement
      ? tableOrRoot
      : tableOrRoot.querySelector?.("#demo-sortable-table, table.sb-table");
  if (!table) return NOOP_CLEANUP;
  const tbody = table.tBodies[0];
  if (!tbody) return NOOP_CLEANUP;

  const statusEl =
    opts.statusEl ||
    table.closest(".sb-table-wrap")?.querySelector("[role='status']") ||
    document.getElementById("demo-table-status");

  const controller = new AbortController();
  const { signal } = controller;
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

  const reorderRows = (orderedRows) => {
    const move = Object.hasOwn(Element.prototype, "moveBefore")
      ? (row) => tbody.moveBefore(row, null)
      : (row) => tbody.append(row);
    for (const row of orderedRows) move(row);
  };

  const sortBy = (button) => {
    const th = button?.closest("th");
    if (!th) return;
    const direction = th.getAttribute("aria-sort") === "ascending" ? "descending" : "ascending";

    for (const header of table.tHead.rows[0].cells) header.removeAttribute("aria-sort");
    th.setAttribute("aria-sort", direction);

    const colIdx = th.cellIndex;
    const type = th.dataset.type || "string";
    const factor = direction === "ascending" ? 1 : -1;
    const rows = Array.from(tbody.rows);
    const valOf = (row) => row.cells[colIdx]?.dataset.val ?? row.cells[colIdx]?.textContent.trim() ?? "";

    rows.sort((a, b) =>
      factor * (type === "number" ? Number(valOf(a)) - Number(valOf(b)) : collator.compare(valOf(a), valOf(b)))
    );

    runViewTransition(() => reorderRows(rows), { scopeEl: table });
    opts.onSort?.({ column: colIdx, direction });

    if (statusEl) {
      const colName = button.querySelector(".sb-sort-label")?.textContent.trim() || button.textContent.trim();
      const dirLabel = direction === "ascending" ? "ascendente" : "descendente";
      statusEl.textContent = `Tabla ordenada por ${colName}, ${dirLabel}, ${rows.length} filas`;
    }
  };

  table.addEventListener(
    "command",
    (event) => {
      if (event.command === "--sort") sortBy(event.source);
    },
    { signal }
  );

  tbody.querySelectorAll('input[type="checkbox"]').forEach((chk) => {
    chk.addEventListener(
      "change",
      () => {
        chk.closest("tr")?.setAttribute("aria-selected", chk.checked ? "true" : "false");
      },
      { signal }
    );
  });

  return makeCleanup(() => controller.abort());
}

/* ---------- 7. Context Menu (cursor anchor + showPopover({ source }) + commandfor + fallback) ---------- */
export function initContextMenu(rootOrToast = document, opts = {}) {
  const isLegacyFn = typeof rootOrToast === "function";
  const rootEl = isLegacyFn ? document : (rootOrToast || document);
  const onToast = isLegacyFn ? rootOrToast : opts.onToast;

  const zone =
    opts.zone ||
    (isRootNode(rootEl) && rootEl !== document && !rootEl.querySelector?.("#demo-context-zone")
      ? rootEl
      : rootEl.querySelector?.("[data-context-zone], #demo-context-zone"));
  const menu =
    opts.menu ||
    rootEl.querySelector?.("[data-context-menu], #sb-context-menu") ||
    document.getElementById("sb-context-menu");
  const anchor =
    opts.anchor ||
    rootEl.querySelector?.("[data-context-anchor], #sb-context-cursor-anchor") ||
    document.getElementById("sb-context-cursor-anchor");
  const triggerBtn =
    opts.trigger ||
    rootEl.querySelector?.("[data-context-trigger], #btn-open-context-menu") ||
    document.getElementById("btn-open-context-menu");

  if (!zone || !menu) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;
  const supportsAnchor = CSS.supports("position-area: block-end");

  menu.addEventListener(
    "beforetoggle",
    (event) => {
      if (event.newState === "open") {
        const srcTag = event.source?.tagName?.toLowerCase() || "";
        menu.dataset.source = srcTag;
      }
    },
    { signal }
  );

  menu.addEventListener(
    "toggle",
    (event) => {
      const open = event.newState === "open";
      triggerBtn?.setAttribute("aria-expanded", String(open));
      if (open && !supportsAnchor && menu.dataset.source === "button" && triggerBtn) {
        positionPopoverFallback(triggerBtn, menu, { align: "end" });
      }
    },
    { signal }
  );

  const openAtCursor = (x, y) => {
    if (supportsAnchor && anchor) {
      anchor.style.left = `${x}px`;
      anchor.style.top = `${y}px`;
      try {
        menu.showPopover({ source: anchor });
      } catch {
        menu.showPopover();
      }
    } else {
      menu.showPopover();
      const mw = menu.offsetWidth || 216;
      const mh = menu.offsetHeight || 180;
      menu.style.left = `${Math.max(8, Math.min(window.innerWidth - mw - 8, x))}px`;
      menu.style.top = `${Math.max(8, Math.min(window.innerHeight - mh - 8, y))}px`;
    }
    menu.querySelector(".sb-context-menu__item")?.focus({ preventScroll: true });
  };

  zone.addEventListener(
    "contextmenu",
    (e) => {
      e.preventDefault();
      openAtCursor(e.clientX, e.clientY);
    },
    { signal }
  );

  menu.querySelectorAll(".sb-context-menu__item").forEach((item) => {
    item.addEventListener(
      "click",
      () => {
        try { menu.hidePopover(); } catch {}
        opts.onSelect?.(item.textContent.trim(), item);
        onToast?.(`Menú contextual: ${item.textContent.trim()}`, "info");
      },
      { signal }
    );
  });

  return makeCleanup(() => controller.abort());
}

/* ---------- 8. 3D Hover Tilt Card (mouse-only + 60fps spring-damped RAF + cleanup) ---------- */
export function initTiltCard(rootEl = typeof document !== "undefined" ? document : null) {
  if (!rootEl) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;
  const cards = queryMatchesOrAll(rootEl, ".sb-tilt-card");
  const activeRafs = new Map();

  cards.forEach((card) => {
    let curRx = 0;
    let curRy = 0;
    let targetRx = 0;
    let targetRy = 0;

    const tick = () => {
      if (signal.aborted) return;
      curRx += (targetRx - curRx) * 0.16;
      curRy += (targetRy - curRy) * 0.16;
      card.style.transform = `perspective(800px) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
      if (Math.abs(targetRx - curRx) > 0.02 || Math.abs(targetRy - curRy) > 0.02) {
        activeRafs.set(card, requestAnimationFrame(tick));
      } else {
        activeRafs.delete(card);
        if (targetRx === 0 && targetRy === 0) card.style.transform = "";
      }
    };

    const ensureLoop = () => {
      if (!activeRafs.has(card)) activeRafs.set(card, requestAnimationFrame(tick));
    };

    card.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse" || getMotionScale() === 0) return;
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        targetRx = (0.5 - py) * 10;
        targetRy = (px - 0.5) * 10;
        card.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
        card.style.setProperty("--glare-opacity", "1");
        ensureLoop();
      },
      { signal }
    );

    card.addEventListener(
      "pointerleave",
      () => {
        targetRx = 0;
        targetRy = 0;
        card.style.setProperty("--glare-opacity", "0");
        ensureLoop();
      },
      { signal }
    );
  });

  return makeCleanup(() => {
    controller.abort();
    activeRafs.forEach((id, card) => {
      cancelAnimationFrame(id);
      card.style.transform = "";
    });
    activeRafs.clear();
  });
}

/* ---------- 9. AI Thinking + Streaming Word Reveal (replaceChildren + cleanup) ---------- */
export function initAiStreamingDemo(rootEl = typeof document !== "undefined" ? document : null, opts = {}) {
  if (!rootEl) return NOOP_CLEANUP;
  const out = opts.output || rootEl.querySelector?.("[data-ai-stream-output], #demo-ai-stream-output");
  const btn = opts.trigger || rootEl.querySelector?.("[data-ai-stream-run], #btn-ai-stream-run");
  if (!out || !btn) return NOOP_CLEANUP;

  const controller = new AbortController();
  const text =
    opts.text ||
    "Prioriza las 3 subtareas con vencimiento hoy, archiva el sprint anterior y mantén el enfoque en el módulo modular.";
  const words = text.split(" ");
  let timer = null;

  const start = () => {
    clearInterval(timer);
    out.replaceChildren();
    let idx = 0;
    const stepMs = Math.max(30, (opts.wordDelayMs ?? 75) * (getMotionScale() || 0.2));
    timer = window.setInterval(() => {
      if (idx >= words.length) {
        clearInterval(timer);
        timer = null;
        return;
      }
      const span = document.createElement("span");
      span.className = "sb-stream-word";
      span.textContent = `${words[idx]} `;
      out.appendChild(span);
      idx++;
    }, stepMs);
  };

  btn.addEventListener("click", start, { signal: controller.signal });
  out.textContent = words.join(" ");

  return makeCleanup(() => {
    clearInterval(timer);
    controller.abort();
  });
}

/* ---------- 10. Draggable Bottom Sheet (setPointerCapture + rubber-band + velocity flick + cleanup) ---------- */
export function initBottomSheet(sheetOrRoot = typeof document !== "undefined" ? document : null) {
  if (!sheetOrRoot) return NOOP_CLEANUP;
  const sheet =
    sheetOrRoot instanceof HTMLDialogElement
      ? sheetOrRoot
      : sheetOrRoot.querySelector?.("#sb-bottom-sheet, dialog.sb-sheet");
  const handle = sheet?.querySelector(".sb-sheet__handle");
  if (!sheet) return NOOP_CLEANUP;

  const controller = new AbortController();
  const { signal } = controller;
  const unwire = wireAccessibleDialog(sheet);

  let activePtr = null;
  let startY = 0;
  let lastY = 0;
  let lastT = 0;
  let velocity = 0;
  let deltaY = 0;

  handle?.addEventListener(
    "pointerdown",
    (e) => {
      if (activePtr !== null) return;
      activePtr = e.pointerId;
      startY = lastY = e.clientY;
      lastT = performance.now();
      velocity = 0;
      deltaY = 0;
      try {
        handle.setPointerCapture(activePtr);
      } catch {}
      sheet.style.transition = "none";
    },
    { signal }
  );

  handle?.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerId !== activePtr) return;
      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      velocity = (e.clientY - lastY) / dt;
      lastY = e.clientY;
      lastT = now;
      const raw = e.clientY - startY;
      deltaY = raw < 0 ? -Math.sqrt(-raw) * 2.8 : raw;
      sheet.style.transform = `translate3d(0, ${deltaY.toFixed(1)}px, 0)`;
    },
    { signal }
  );

  const endDrag = (e) => {
    if (e.pointerId !== activePtr) return;
    try {
      handle.releasePointerCapture(activePtr);
    } catch {}
    activePtr = null;
    sheet.style.transition = "";
    sheet.style.transform = "";
    if (deltaY > 90 || (deltaY > 24 && velocity > 0.35)) {
      closeModal(sheet);
    }
  };

  handle?.addEventListener("pointerup", endDrag, { signal });
  handle?.addEventListener("pointercancel", endDrag, { signal });

  return makeCleanup(() => {
    controller.abort();
    unwire?.();
  });
}

/* ---------- 11. Banner Stack ---------- */
export function initBannerStack(rootEl = typeof document !== "undefined" ? document : null, opts = {}) {
  if (!rootEl) return NOOP_CLEANUP;
  const stack = opts.stack || rootEl.querySelector?.("[data-banner-stack], #demo-banner-stack, .sb-banner-stack");
  const toggleBtn = opts.toggle || rootEl.querySelector?.("[data-banner-toggle], #btn-toggle-banners");
  if (!stack || !toggleBtn) return NOOP_CLEANUP;

  const controller = new AbortController();
  toggleBtn.addEventListener(
    "click",
    () => {
      const collapsed = stack.classList.toggle("is-collapsed");
      toggleBtn.setAttribute("aria-expanded", String(!collapsed));
      const count = stack.querySelectorAll(".sb-banner").length || 3;
      toggleBtn.textContent = collapsed ? `Expandir pila (${count})` : "Colapsar pila";
    },
    { signal: controller.signal }
  );

  return makeCleanup(() => controller.abort());
}

/* ---------- 12. Validación Accesible (:user-invalid + aria-invalid + data-error) & Auto-Grow Fallback ---------- */
export function initAccessibleForms(rootOrToast = document, opts = {}) {
  const isLegacyFn = typeof rootOrToast === "function";
  const rootEl = isLegacyFn ? document : (rootOrToast || document);
  const onToast = isLegacyFn ? rootOrToast : opts.onToast;

  const controller = new AbortController();
  const { signal } = controller;

  // Fallback CSS Grid mirror únicamente si field-sizing: content no está soportado
  if (typeof CSS !== "undefined" && !CSS.supports("field-sizing", "content")) {
    queryMatchesOrAll(rootEl, ".growable-textarea > textarea.sb-autogrow").forEach((ta) => {
      const sync = () => { ta.parentElement.dataset.replicatedValue = ta.value; };
      ta.addEventListener("input", sync, { signal });
      sync();
    });
  }

  const form =
    opts.form ||
    (rootEl instanceof HTMLFormElement
      ? rootEl
      : rootEl.querySelector?.("#demo-validated-form, form[data-devand-validate], form"));
  if (!form) return makeCleanup(() => controller.abort());

  const announcer =
    opts.announcer ||
    form.querySelector?.("[role='alert'], [role='status']") ||
    document.getElementById("sb-form-announcer");
  let announceTimer = null;
  let announcedField = null;
  const flagged = new WeakSet();
  const announced = new WeakSet();
  const supportsUserInvalid = typeof CSS !== "undefined" && CSS.supports("selector(:user-invalid)");
  const dirtyMap = new WeakMap();

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  };

  const announceError = (el) => {
    if (!announcer || !el.dataset.error) return;
    const errorEl = document.getElementById(el.dataset.error);
    if (!errorEl) return;
    const label = el.labels?.[0]?.textContent?.trim();
    clearTimeout(announceTimer);
    announcer.textContent = "";
    announcedField = el;
    announceTimer = window.setTimeout(() => {
      if (signal.aborted) return;
      announcer.textContent = `${label ? `${label}: ` : ""}${errorEl.textContent.replace(/\s+/g, " ").trim()}`;
    }, 500);
  };

  const syncAria = (el, shouldAnnounce = false) => {
    if (!el.matches?.("input, select, textarea")) return;
    const invalid = supportsUserInvalid
      ? el.matches(":user-invalid")
      : el.classList.contains("user-invalid-fallback");

    if (invalid) {
      if (shouldAnnounce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute("aria-invalid", "true");
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el && announcer) {
        clearTimeout(announceTimer);
        announcer.textContent = "";
      }
    }
  };

  form.querySelectorAll("input, select, textarea").forEach((el) => syncAria(el));

  const updateFallback = (el) => {
    if (supportsUserInvalid || !el.checkValidity) return;
    const valid = el.validity.valid;
    el.classList.toggle("user-invalid-fallback", !valid);
    el.classList.toggle("user-valid-fallback", valid);
  };

  form.addEventListener(
    "blur",
    (e) => {
      const el = e.target;
      if (!supportsUserInvalid && el.checkValidity) {
        const st = dirtyMap.get(el) || { interacted: false, blurred: false };
        st.blurred = true;
        dirtyMap.set(el, st);
        if (st.interacted) updateFallback(el);
      }
      syncAria(el, true);
    },
    { capture: true, signal }
  );

  form.addEventListener(
    "input",
    (e) => {
      const el = e.target;
      if (!supportsUserInvalid && el.checkValidity) {
        const st = dirtyMap.get(el) || { interacted: false, blurred: false };
        st.interacted = true;
        dirtyMap.set(el, st);
        if (st.blurred) updateFallback(el);
      }
      if (el.hasAttribute("aria-invalid")) syncAria(el);
    },
    { signal }
  );

  form.addEventListener(
    "invalid",
    (e) => {
      const el = e.target;
      if (!supportsUserInvalid) {
        dirtyMap.set(el, { interacted: true, blurred: true });
        updateFallback(el);
      }
      announced.add(el);
      syncAria(el);
    },
    { capture: true, signal }
  );

  form.addEventListener(
    "submit",
    (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        const firstBad = form.querySelector(":invalid");
        firstBad?.focus();
        onToast?.("Revisa los campos marcados antes de enviar", "error");
        return;
      }
      opts.onSubmit?.(new FormData(form), form);
      onToast?.("Formulario validado y listo (Constraint Validation + :user-valid)", "success");
    },
    { signal }
  );

  form.addEventListener(
    "reset",
    () => {
      window.setTimeout(() => {
        if (signal.aborted) return;
        Array.from(form.elements).forEach((el) => {
          el.classList.remove("user-invalid-fallback", "user-valid-fallback");
          syncAria(el);
        });
      });
    },
    { signal }
  );

  return makeCleanup(() => {
    clearTimeout(announceTimer);
    controller.abort();
  });
}
