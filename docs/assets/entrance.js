import { prepareImage, reducedMotion, timing } from './motion.js?v=7';
const root = document.documentElement;
const curtain = document.querySelector('.entrance');
const surfaces = [...document.querySelectorAll('main,.site-header,.site-footer')];
if (root.hasAttribute('data-loading')) {
  surfaces.forEach(el => el.inert = true);
  curtain?.setAttribute('role','dialog');
  curtain?.setAttribute('aria-modal','true');
  document.addEventListener('keydown', event => {
    if (root.hasAttribute('data-loading') && event.key === 'Tab') {
      event.preventDefault(); document.querySelector('[data-skip-entrance]')?.focus();
    }
  });
}
let finished = false;
let introStarted = false;
function intro() {
  if (introStarted) return;
  introStarted = true;
  if (!reducedMotion.matches) {
    document.querySelectorAll('[data-intro]').forEach((el,i) => el.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'translateY(0)'}],{duration:700,delay:i*85,easing:timing.ease,fill:'backwards'}));
    const frame = document.querySelector('.cinema-hero [data-cinema-frame]');
    frame?.animate([{clipPath:'inset(4% 3% 4% 3% round 28px)'},{clipPath:'inset(0% 0% 0% 0% round 0px)'}],{duration:1100,easing:timing.ease});
  }
}
async function finish() {
  if (finished) return;
  finished = true;
  try { sessionStorage.setItem('qs-arrived1','true'); } catch {}
  if (root.hasAttribute('data-loading') && curtain?.animate && !reducedMotion.matches) {
    root.dataset.loading = 'leaving';
    await curtain.animate([{transform:'translateY(0)'},{transform:'translateY(-100%)'}],{duration:timing.entrance,easing:'cubic-bezier(.76,0,.24,1)',fill:'both'}).finished.catch(()=>{});
  }
  delete root.dataset.loading;
  surfaces.forEach(el => el.inert = false);
  root.dataset.ready = 'true';
  document.dispatchEvent(new Event('cct:ready'));
  intro();
}
document.querySelector('[data-skip-entrance]')?.addEventListener('click',finish);
document.addEventListener('cct:ready',intro,{once:true});
const essentials = Promise.allSettled([document.fonts.ready, prepareImage(document.querySelector('[data-cinema-shot]:not([hidden]) img'))]);
if (root.hasAttribute('data-loading')) await Promise.race([Promise.all([essentials,new Promise(resolve=>setTimeout(resolve,700))]),new Promise(resolve=>setTimeout(resolve,4000))]);
else await Promise.race([essentials,new Promise(resolve=>setTimeout(resolve,1200))]);
finish();
// Keep the fixed navigation readable as soon as the visitor starts scrolling.
if (document.querySelector('.cinema-hero')) {
  let headerFrame=0;
  function updateHeader(){headerFrame=0;document.body.classList.toggle('past-hero',scrollY>32);}
  addEventListener('scroll',()=>{if(!headerFrame)headerFrame=requestAnimationFrame(updateHeader);},{passive:true});
  updateHeader();
}
