import { createSwitcher, reducedMotion, prepareImage, timing } from './motion.js?v=7';
import { PlaybackClock } from './playback-clock.js?v=7';
for (const root of document.querySelectorAll('[data-cinema]')) {
  const frame=root.querySelector('[data-cinema-frame]');
  const shots=[...frame.querySelectorAll('[data-cinema-shot]')];
  const choices=[...root.querySelectorAll('[data-cinema-choice]')];
  const pause=root.querySelector('[data-cinema-pause]');
  const switching=createSwitcher(frame,shots,{fade:true,duration:timing.image});
  let index=0,request=0,paused=false,progress;
  function progressForSlide(){
    progress?.cancel();progress=null;
    const track=!root.hasAttribute('data-gallery')&&choices[index]?.querySelector('span');
    if(track?.animate){progress=track.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:timing.slideHold,easing:'linear',fill:'both'});progress.pause();}
  }
  const clock=new PlaybackClock({duration:timing.slideHold,onComplete:()=>show(index+1),onChange:state=>{
    root.dataset.playing=String(state.running);
    root.dataset.elapsed=String(Math.round(state.elapsed));
    if(progress){progress.currentTime=state.elapsed;if(state.running)progress.play();else progress.pause();}
  }});
  progressForSlide();
  function environment(){
    clock.block('hidden',document.hidden);
    clock.block('dialog',!!document.querySelector('dialog[open]'));
    clock.block('reduced',reducedMotion.matches);
  }
  async function show(next){
    const chosen=(next+shots.length)%shots.length;
    const version=++request;
    if(chosen===index){root.removeAttribute('aria-busy');clock.block('loading',false);return;}
    clock.block('loading',true);root.setAttribute('aria-busy','true');
    await prepareImage(shots[chosen].querySelector('img'));
    if(version!==request)return;
    root.removeAttribute('aria-busy');index=chosen;root.dataset.cinemaIndex=String(index);
    choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    root.querySelector('[data-cinema-caption]').textContent=shots[index].dataset.caption;
    root.querySelector('[data-cinema-count]').textContent=String(index+1);
    progressForSlide();clock.reset();
    await switching.select(shots[index]);
    if(version!==request)return;
    clock.block('loading',false);
    prepareImage(shots[(index+1)%shots.length].querySelector('img'));
  }
  choices.forEach((button,i)=>{
    button.addEventListener('click',()=>show(i));
    button.addEventListener('keydown',event=>{
      const positions={ArrowLeft:(i+shots.length-1)%shots.length,ArrowRight:(i+1)%shots.length,Home:0,End:shots.length-1};
      if(!(event.key in positions))return;
      event.preventDefault();clock.block('keyboard',true);show(positions[event.key]);choices[positions[event.key]].focus({preventScroll:true});
    });
  });
  root.querySelectorAll('[data-cinema-step]').forEach(button=>button.addEventListener('click',()=>show(index+Number(button.dataset.cinemaStep))));
  pause.addEventListener('click',()=>{
    paused=!paused;pause.dataset.paused=String(paused);clock.block('keyboard',false);clock.block('manual',paused);
    const label=paused?'Reanudar fotografías':'Pausar fotografías';pause.setAttribute('aria-label',label);pause.title=label;
  });
  const pointers=new Set();
  root.addEventListener('pointerdown',event=>{pointers.add(event.pointerId);clock.block('keyboard',false);clock.block('pointer',true);},{passive:true});
  function release(event){if(!pointers.delete(event.pointerId))return;clock.block('pointer',pointers.size>0);}
  window.addEventListener('pointerup',release,{passive:true});window.addEventListener('pointercancel',release,{passive:true});
  window.addEventListener('blur',()=>{pointers.clear();clock.block('pointer',false);clock.block('window',true);});
  window.addEventListener('focus',()=>clock.block('window',false));
  root.addEventListener('keydown',event=>{if(event.key==='Tab')clock.block('keyboard',true);});
  root.addEventListener('focusout',()=>requestAnimationFrame(()=>{if(!root.matches(':focus-within'))clock.block('keyboard',false);}));
  let touch;
  frame.addEventListener('pointerdown',event=>{if(event.pointerType==='touch')touch={x:event.clientX,y:event.clientY};},{passive:true});
  frame.addEventListener('pointerup',event=>{if(!touch)return;const dx=event.clientX-touch.x,dy=event.clientY-touch.y;touch=null;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)show(index+(dx<0?1:-1));},{passive:true});
  frame.addEventListener('pointercancel',()=>touch=null,{passive:true});
  document.addEventListener('cct:ready',()=>clock.block('initial',false));
  document.addEventListener('visibilitychange',environment);document.addEventListener('cct:gallery',environment);reducedMotion.addEventListener('change',environment);
  clock.block('offscreen',true);
  if('IntersectionObserver'in window)new IntersectionObserver(entries=>clock.block('offscreen',!entries[0].isIntersecting),{threshold:.2}).observe(root);else clock.block('offscreen',false);
  environment();root.dataset.cinemaIndex='0';
  if(document.documentElement.dataset.ready==='true')clock.block('initial',false);
}
