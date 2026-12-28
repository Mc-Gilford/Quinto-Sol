import { reveal, imageReveal, prepareImage, reducedMotion, timing } from "./motion.js?v=7";
const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
const events = document.querySelector(".nav-events");

let menuRevision = 0;
let menuAnimation;
async function toggleMenu(open, restoreFocus = false) {
  const version = ++menuRevision;
  menuAnimation?.cancel();
  menu.setAttribute("aria-expanded", String(open));
  if (open) {
    nav.dataset.open = "true";
    nav.inert = false;
    reveal(nav);
  } else {
    nav.inert = true;
    if (nav.dataset.open === "true" && !reducedMotion.matches && matchMedia("(max-width: 820px)").matches) {
      menuAnimation = nav.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-12px)" }], { duration: 230, easing: timing.ease });
      await menuAnimation.finished.catch(() => {});
    }
    if (version !== menuRevision) return;
    nav.dataset.open = "false";
    nav.inert = false;
    events.open = false;
  }
  if (restoreFocus) menu.focus();
}

let dropdownRevision = 0;
let dropdownAnimation;
const summary = events.querySelector("summary");
const dropdown = events.querySelector(".nav-dropdown");
async function setDropdown(open) {
  const version = ++dropdownRevision;
  dropdownAnimation?.cancel();
  if (open) {
    events.open = true;
    reveal(dropdown, 280);
  } else if (events.open) {
    if (!reducedMotion.matches) {
      dropdownAnimation = dropdown.animate([{ opacity: 1, transform: "translateY(0)" }, { opacity: 0, transform: "translateY(-8px)" }], { duration: 200, easing: timing.ease });
      await dropdownAnimation.finished.catch(() => {});
    }
    if (version === dropdownRevision) events.open = false;
  }
}
summary.addEventListener("click", event => { event.preventDefault(); setDropdown(!events.open); });

menu.addEventListener("click", () => toggleMenu(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", event => {
  if (events.open && !events.contains(event.target)) setDropdown(false);
  if (nav.dataset.open === "true" && !event.target.closest(".site-header")) toggleMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (events.open) {
    setDropdown(false);
    summary.focus();
  } else if (nav.dataset.open === "true") {
    toggleMenu(false, true);
  }
});
matchMedia("(max-width: 820px)").addEventListener("change", () => toggleMenu(false));

const filters = document.querySelector(".filters");
if (filters) {
  filters.hidden = false;
  const buttons = [...filters.querySelectorAll("button")];
  const cards = [...document.querySelectorAll(".experience-card")];
  const count = document.createElement("span");
  count.setAttribute("role", "status");
  count.style.alignSelf = "center";
  count.className = "filter-count";
  filters.append(count);
  for (const button of buttons) {
    button.addEventListener("click", () => {
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
      for (const card of cards) card.hidden = button.dataset.filter !== "Todos" && card.dataset.category !== button.dataset.filter;
      for (const card of cards) if (!card.hidden) reveal(card, 400);
      const visible = cards.filter(card => !card.hidden).length;
      count.textContent = visible + (visible === 1 ? " plan" : " planes");
    });
  }
}

const photoButtons = [...document.querySelectorAll(".photo-button")];
if (photoButtons.length && typeof HTMLDialogElement !== "undefined") {
  const dialog = document.createElement("dialog");
  dialog.className = "photo-dialog";
  dialog.setAttribute("aria-labelledby", "photo-caption");
  const photo = document.createElement("img");
  const caption = document.createElement("p");
  caption.id = "photo-caption";
  function button(label, text, css) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = text;
    element.className = css;
    element.setAttribute("aria-label", label);
    return element;
  }
  const close = button("Cerrar foto", "×", "dialog-close");
  const previous = button("Foto anterior", "‹", "dialog-nav dialog-prev");
  const next = button("Foto siguiente", "›", "dialog-nav");
  dialog.append(photo, caption, close, previous, next);
  document.body.append(dialog);
  let current = 0;
  let photoRequest = 0;
  let closing = false;
  async function show(index) {
    const request = ++photoRequest;
    const chosen = (index + photoButtons.length) % photoButtons.length;
    const source = photoButtons[chosen];
    const pending = new Image();
    pending.src = source.dataset.imageSrc;
    await prepareImage(pending);
    if (request !== photoRequest || closing) return;
    current = chosen;
    photo.src = pending.src;
    photo.alt = source.dataset.caption;
    caption.textContent = source.dataset.caption;
    imageReveal(photo);
  }
  async function dismiss() {
    if (closing) return;
    closing = true;
    photoRequest++;
    await imageReveal(dialog, false);
    dialog.close();
    document.dispatchEvent(new Event("cct:gallery"));
    closing = false;
  }
  close.addEventListener("click", dismiss);
  previous.addEventListener("click", () => show(current - 1));
  next.addEventListener("click", () => show(current + 1));
  dialog.addEventListener("cancel", event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener("click", event => { if (event.target === dialog) dismiss(); });
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      show(current + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });
  for (const [index, trigger] of photoButtons.entries()) trigger.addEventListener("click", async () => {
    closing = false;
    photo.src = trigger.querySelector("img").src;
    photo.alt = trigger.dataset.caption;
    caption.textContent = trigger.dataset.caption;
    dialog.showModal();
    document.dispatchEvent(new Event("cct:gallery"));
    reveal(dialog, 260);
    close.focus();
    show(index);
  });
}

