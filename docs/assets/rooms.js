import { PlaybackClock } from "./playback-clock.js?v=7";
import { createSwitcher, arrowTabs, reveal, prepareImage, createIndicator, reducedMotion, timing } from "./motion.js?v=7";

for (const browser of document.querySelectorAll("[data-room-browser]")) {
  const roomPanels = [...browser.querySelectorAll("[data-room-panel]")];
  const roomTabs = [...browser.querySelectorAll("[data-room-choice]")];
  const roomSwitch = createSwitcher(browser.querySelector("[data-room-stack]"), roomPanels, { room: true });
  const indicator = createIndicator(browser.querySelector(".room-tabs"), roomTabs);
  const linked = browser.hasAttribute("data-linked-reservation");
  const form = linked ? browser.closest("[data-reservation-shell]").querySelector("[data-stay-form]") : null;
  const select = form?.elements.roomtype;
  const status = browser.querySelector("[data-room-status]");

  function setBusy(value) {
    browser.setAttribute("aria-busy", String(value));
    for (const link of browser.querySelectorAll("[data-room-book]")) {
      link.setAttribute("aria-disabled", String(value));
      link.tabIndex = value ? -1 : 0;
    }
  }
  browser.addEventListener("click", event => {
    if (browser.getAttribute("aria-busy") === "true" && event.target.closest("[data-room-book]")) { event.preventDefault(); event.stopPropagation(); }
  }, true);
  let roomRequest = 0;
  async function chooseRoom(slug, animate = true) {
    const target = roomPanels.find(panel => panel.dataset.roomPanel === slug);
    if (!target) return;
    const request = ++roomRequest;
    if (select) { select.value = target.dataset.roomValue; select.dispatchEvent(new Event("bookingchange", { bubbles: true })); }
    if (animate) {
      setBusy(true);
      await prepareImage(target.querySelector("[data-room-photo]:not([hidden]) img"));
      if (request !== roomRequest) return;
      setBusy(false);
    }
    if (browser.hidden) {
      browser.hidden = false;
      if (animate) reveal(browser);
    }
    roomSwitch.select(target, animate);
    for (const tab of roomTabs) {
      const active = tab.dataset.roomChoice === slug;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    indicator.move(roomTabs.find(tab => tab.dataset.roomChoice === slug), animate);

    status.textContent = target.querySelector("h3").textContent + " seleccionada.";
    if (roomPanels.length > 1) {
      const currentURL = new URL(location.href);
      currentURL.searchParams.set("habitacion", slug);
      history.replaceState(null, "", currentURL);
    }
  }

  for (const tab of roomTabs) tab.addEventListener("click", () => chooseRoom(tab.dataset.roomChoice));
  arrowTabs(roomTabs, tab => chooseRoom(tab.dataset.roomChoice));

  if (!linked && roomPanels.length > 1) {
    const requested = new URLSearchParams(location.search).get("habitacion");
    if (requested) chooseRoom(requested, false);
  }

  if (select) {
    function syncSelection(animate) {
      const slug = select.selectedOptions[0]?.dataset.roomSlug;
      if (slug) chooseRoom(slug, animate);
      else { roomRequest++; setBusy(false); browser.hidden = true; }
    }
    select.addEventListener("change", () => syncSelection(true));
    syncSelection(false);
    for (const link of browser.querySelectorAll("[data-room-book]")) {
      link.addEventListener("click", event => {
        event.preventDefault();
        const date = form.elements.checkin;
        date.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        date.focus({ preventScroll: true });
        if (date.showPicker) {
          try { date.showPicker(); } catch { /* The date field keeps keyboard and touch input. */ }
        }
      });
    }
  }

  for (const room of roomPanels) {
    const stack = room.querySelector("[data-photo-stack]");
    const photos = [...stack.querySelectorAll("[data-room-photo]")];
    const thumbs = [...room.querySelectorAll("[data-photo-choice]")];
    const photoSwitch = createSwitcher(stack, photos, { fade: true, duration: 650 });
    let index = 0;

    let photoRequest = 0;
    let photoVisible=false,photoPaused=false,photoKeyboard=false;
    const photoClock=new PlaybackClock({duration:timing.roomHold,onComplete:()=>showPhoto(index+1)});
    photoClock.block('initial',false);
    const pausePhoto=room.querySelector('[data-room-pause]');
    function schedulePhoto(){
      photoClock.block('offscreen',!photoVisible||room.hidden);
      photoClock.block('manual',photoPaused);photoClock.block('keyboard',photoKeyboard);
      photoClock.block('reduced',reducedMotion.matches);photoClock.block('hidden',document.hidden);
      photoClock.block('dialog',!!document.querySelector('dialog[open]'));
    }
    pausePhoto?.addEventListener('click',()=>{
      photoPaused=!photoPaused;photoKeyboard=false;pausePhoto.dataset.paused=String(photoPaused);
      pausePhoto.setAttribute('aria-label',(photoPaused?'Reanudar':'Pausar')+' fotografías de la habitación');schedulePhoto();
    });
    room.addEventListener('keydown',event=>{if(event.key==='Tab'||event.key.startsWith('Arrow')){photoKeyboard=true;schedulePhoto();}});
    const held=new Set();
    room.addEventListener('pointerdown',event=>{held.add(event.pointerId);photoKeyboard=false;photoClock.block('pointer',true);schedulePhoto();},{passive:true});
    const release=event=>{if(held.delete(event.pointerId))photoClock.block('pointer',held.size>0);};
    window.addEventListener('pointerup',release,{passive:true});window.addEventListener('pointercancel',release,{passive:true});
    window.addEventListener('blur',()=>{held.clear();photoClock.block('pointer',false);photoClock.block('window',true);});
    window.addEventListener('focus',()=>photoClock.block('window',false));
    room.addEventListener('focusout',()=>requestAnimationFrame(()=>{if(!room.matches(':focus-within')){photoKeyboard=false;schedulePhoto();}}));
    document.addEventListener('visibilitychange',schedulePhoto);document.addEventListener('cct:gallery',schedulePhoto);reducedMotion.addEventListener('change',schedulePhoto);
    schedulePhoto();
    if('IntersectionObserver'in window)new IntersectionObserver(entries=>{photoVisible=entries[0].isIntersecting;schedulePhoto();},{threshold:.3}).observe(stack);
    async function showPhoto(nextIndex){
      const chosen=(nextIndex+photos.length)%photos.length;
      const request=++photoRequest;
      if(chosen===index){photoClock.block('loading',false);stack.removeAttribute('aria-busy');return;}
      photoClock.block('loading',true);stack.setAttribute('aria-busy','true');
      await prepareImage(photos[chosen].querySelector('img'));
      if(request!==photoRequest)return;
      index=chosen;stack.removeAttribute('aria-busy');photoClock.reset();
      const transition=photoSwitch.select(photos[index]);
      for(const thumb of thumbs)thumb.setAttribute('aria-pressed',String(Number(thumb.dataset.photoChoice)===index));
      room.querySelector('[data-photo-count]').textContent=String(index+1);
      await transition;
      if(request===photoRequest)photoClock.block('loading',false);
    }
    for (const thumb of thumbs) thumb.addEventListener("click", () => showPhoto(Number(thumb.dataset.photoChoice)));
    for (const step of room.querySelectorAll("[data-photo-step]")) step.addEventListener("click", () => showPhoto(index + Number(step.dataset.photoStep)));
    arrowTabs(thumbs, thumb => showPhoto(Number(thumb.dataset.photoChoice)));
    // Vertical page scrolling stays native. Horizontal touch gestures change the photograph.
    let touchStart = null;
    stack.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch") touchStart = { x: event.clientX, y: event.clientY };
    }, { passive: true });
    stack.addEventListener("pointerup", event => {
      if (!touchStart) return;
      const dx = event.clientX - touchStart.x;
      const dy = event.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) showPhoto(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
    stack.addEventListener("pointercancel", () => { touchStart = null; });
    // Warm the small, fixed gallery after a visitor starts exploring it.
    room.addEventListener("pointerenter", () => {
      for (const img of room.querySelectorAll(".room-photo img")) img.loading = "eager";
    }, { once: true });
  }
}
