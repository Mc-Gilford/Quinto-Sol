// Independently implemented adaptations of the supplied FreeFrontend examples.
// Rounded image reveal — https://codepen.io/Mamboleoo/pen/NWMgaWV
// Elastic clipped tab indicator — https://codepen.io/ainalem/pen/pXrVmQ
export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const rootStyles = getComputedStyle(document.documentElement);
const value = (name, fallback) => rootStyles.getPropertyValue(name).trim() || fallback;
export const timing = {
  image: parseFloat(value("--motion-image-duration", "760")),
  entrance: parseFloat(value("--motion-entrance-duration", "850")),
  slideHold: parseFloat(value("--motion-slide-hold", "5200")),
  roomHold: parseFloat(value("--motion-room-hold", "5800")),
  content: parseFloat(value("--motion-content-duration", "380")),
  stagger: parseFloat(value("--motion-stagger", "45")),
  ease: value("--motion-ease", "cubic-bezier(.22,.72,.22,1)"),
  elastic: value("--motion-elastic", "cubic-bezier(.2,.9,.25,1.12)"),
};
const cleanClip = "inset(0% 0% 0% 0% round 12px)";
const coveredClip = "inset(1% 1% 1% 1% round 12px)";
const supportsClip = CSS.supports("clip-path", cleanClip);

const imageReady = new WeakMap();
export function prepareImage(image) {
  if (!image) return Promise.resolve();
  if (image.complete && image.naturalWidth > 0) return Promise.resolve();
  if (imageReady.has(image)) return imageReady.get(image);
  const task = decodeImage(image); imageReady.set(image, task); return task;
}
async function decodeImage(image) {
  if (!image) return;
  image.loading = "eager";
  try { await image.decode(); } catch {
    // A smaller copy also serves as a recoverable fallback for a failed full-size image.
    if (!image.src.includes("-small.webp")) {
      image.removeAttribute("srcset");
      image.src = image.src.replace(".webp", "-small.webp");
      try { await image.decode(); } catch { /* The descriptive alt text remains available. */ }
    }
  }
}

export function reveal(element, duration = timing.content) {
  if (reducedMotion.matches || !element.animate) return;
  return element.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "translateY(0)" }], { duration, easing: timing.ease });
}

export function imageReveal(element, opening = true) {
  if (reducedMotion.matches || !element.animate) return Promise.resolve();
  const from = { opacity: 0, transform: "none", ...(supportsClip ? { clipPath: coveredClip } : {}) };
  const to = { opacity: 1, transform: "none", ...(supportsClip ? { clipPath: cleanClip } : {}) };
  return element.animate(opening ? [from, to] : [to, from], { duration: opening ? timing.image : timing.content, easing: timing.ease }).finished.catch(() => {});
}

export function createSwitcher(container, panels, { image = false, room = false, fade = false, exclusive = false, duration = timing.image } = {}) {
  let active = panels.find(panel => !panel.hidden) ?? panels[0];
  let animations = [];
  let revision = 0;
  function settle(target) {
    for (const panel of panels) {
      panel.hidden = panel !== target;
      panel.inert = panel !== target;
      panel.setAttribute("aria-hidden", String(panel !== target));
      panel.classList.remove("is-leaving");
      panel.querySelector(".room-information")?.classList.remove("transition-concealed");
    }
    container.classList.remove("is-switching");
    container.style.removeProperty("height");
    container.style.removeProperty("overflow");
  }
  async function select(target, animate = true) {
    if (!target || target === active) return;
    const previous = panels.find(panel => !panel.hidden && !panel.classList.contains("is-leaving")) ?? active;
    const version = ++revision;
    for (const animation of animations) animation.cancel();
    animations = [];
    settle(previous);
    active = target;
    if (target === previous) { settle(target); return; }
    if (!animate || reducedMotion.matches || !target.animate) {
      settle(target);
      return;
    }
    const run = (element, frames, ms = duration, delay = 0) => {
      const animation = element.animate(frames, { duration: ms, delay, easing: timing.ease, fill: "both" });
      animations.push(animation);
      return animation;
    };
    try {
      previous.inert = true;
      previous.setAttribute("aria-hidden", "true");
      const startHeight = container.getBoundingClientRect().height;
      container.style.height = startHeight + "px";
      container.style.overflow = "clip";
      container.classList.add("is-switching");

      // Form panels transition in sequence, with only one live form visible at every instant.
      if (exclusive) {
        const exit = run(previous, [{ opacity: 1 }, { opacity: 0 }], 120);
        await exit.finished.catch(() => {});
        if (version !== revision) return;
        previous.hidden = true;
      } else {
        previous.classList.add("is-leaving");
        if (room) previous.querySelector(".room-information")?.classList.add("transition-concealed");
        const exit = run(previous, [{ opacity: 1 }, { opacity: fade ? 1 : 0 }], fade ? duration : Math.min(420, duration * .65));
        exit.finished.then(() => { if (version === revision) previous.hidden = true; }).catch(() => {});
      }

      target.hidden = false;
      target.inert = false;
      target.setAttribute("aria-hidden", "false");
      const endHeight = target.getBoundingClientRect().height;
      if (room) {
        run(target.querySelector(".room-visual"), [
          { opacity: 0, transform: "none", ...(supportsClip ? { clipPath: coveredClip } : {}) },
          { opacity: 1, transform: "none", ...(supportsClip ? { clipPath: cleanClip } : {}) },
        ]);
        [...target.querySelector(".room-information").children].forEach((child, index) => {
          run(child, [{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "translateY(0)" }], timing.content, Math.min(index, 6) * 30 + 40);
        });
      } else {
        const from = { opacity: 0, transform: image ? "scale(1.025)" : fade ? "none" : "translateY(8px)" };
        const to = { opacity: 1, transform: image ? "scale(1)" : fade ? "none" : "translateY(0)" };
        if (image && supportsClip) { from.clipPath = coveredClip; to.clipPath = cleanClip; }
        run(target, [from, to], exclusive ? 240 : duration);
      }
      if (Math.abs(endHeight - startHeight) > 1) {
        run(container, [{ height: startHeight + "px" }, { height: endHeight + "px" }], 300);
      }
      await Promise.allSettled(animations.map(animation => animation.finished));
    } finally {
      if (version === revision) {
        settle(target);
        for (const animation of animations) animation.cancel();
        animations = [];
      }
    }
  }
  reducedMotion.addEventListener("change", () => {
    if (!reducedMotion.matches) return;
    revision++;
    for (const animation of animations) animation.cancel();
    animations = [];
    settle(active);
  });
  return { select, current: () => active };
}

// Elastic clipping adapts the direction-aware masked tab technique from the supplied reference.
export function createIndicator(list, buttons) {
  if (!list || !buttons.length) return { move() {} };
  const indicator = document.createElement("span");
  indicator.className = "motion-tab-indicator";
  indicator.setAttribute("aria-hidden", "true");
  list.classList.add("motion-tablist");
  list.prepend(indicator);
  let active = buttons.find(button => button.getAttribute("aria-selected") === "true" || button.getAttribute("aria-pressed") === "true") ?? buttons[0];
  let last = null;
  let animation;
  function move(button = active, animate = true) {
    active = button;
    const bounds = list.getBoundingClientRect();
    const rect = button.getBoundingClientRect();
    if (!bounds.width || !rect.width) return;
    const next = { x: rect.left - bounds.left, y: rect.top - bounds.top, width: rect.width, height: rect.height };
    const clip = box => "inset(" + box.y + "px " + Math.max(0, bounds.width - box.x - box.width) + "px " + Math.max(0, bounds.height - box.y - box.height) + "px " + box.x + "px round 10px)";
    const previous = last;
    animation?.cancel();
    indicator.style.clipPath = clip(next);
    if (animate && previous && !reducedMotion.matches && indicator.animate) {
      const direction = next.x >= previous.x ? 1 : -1;
      const stretch = { ...next, x: Math.max(0, next.x - (direction < 0 ? 5 : 0)), width: next.width + 5 };
      animation = indicator.animate([
        { clipPath: clip(previous), offset: 0 },
        { clipPath: clip(stretch), offset: .76 },
        { clipPath: clip(next), offset: 1 },
      ], { duration: 540, easing: timing.elastic });
    }
    last = next;
  }
  if ("ResizeObserver" in window) new ResizeObserver(() => move(active, false)).observe(list);
  document.fonts?.ready.then(() => move(active, false));
  requestAnimationFrame(() => move(active, false));
  return { move };
}

export function arrowTabs(buttons, choose) {
  for (const [index, button] of buttons.entries()) button.addEventListener("keydown", event => {
    const positions = { ArrowLeft: (index + buttons.length - 1) % buttons.length, ArrowRight: (index + 1) % buttons.length, Home: 0, End: buttons.length - 1 };
    if (!(event.key in positions)) return;
    event.preventDefault();
    const next = buttons[positions[event.key]];
    choose(next);
    next.focus({ preventScroll: true });
  });
}
