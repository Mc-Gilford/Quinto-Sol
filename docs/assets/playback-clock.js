// One elapsed clock. Pausing never resets its progress.
export class PlaybackClock {
  constructor({duration,onComplete,onChange=()=>{},now=()=>performance.now(),setTimer=(fn,ms)=>setTimeout(fn,ms),clearTimer=id=>clearTimeout(id)}) {
    Object.assign(this,{duration,onComplete,onChange,now,setTimer,clearTimer});
    this.elapsed=0;this.startedAt=null;this.timer=null;this.blockers=new Set(['initial']);
  }
  snapshot(){const elapsed=Math.min(this.duration,this.elapsed+(this.startedAt===null?0:this.now()-this.startedAt));return {elapsed,remaining:this.duration-elapsed,running:this.startedAt!==null};}
  stop(){if(this.startedAt!==null)this.elapsed=this.snapshot().elapsed;this.startedAt=null;if(this.timer!==null)this.clearTimer(this.timer);this.timer=null;}
  sync(){
    if(!this.blockers.size&&this.elapsed<this.duration){
      this.startedAt=this.now();this.timer=this.setTimer(()=>{
        this.elapsed=this.duration;this.startedAt=null;this.timer=null;this.onChange(this.snapshot());this.onComplete();
      },this.duration-this.elapsed);
    }
    this.onChange(this.snapshot());
  }
  block(reason,value){if(this.blockers.has(reason)===value)return;this.stop();if(value)this.blockers.add(reason);else this.blockers.delete(reason);this.sync();}
  reset(){this.stop();this.elapsed=0;this.sync();}
  destroy(){this.stop();this.blockers.add('destroyed');}
}
