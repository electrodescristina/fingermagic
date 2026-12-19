// An original, entirely synthesized soundscape. The opening chord waits for a running audio clock.
class Chimes{
 constructor(){this.on=true;this.ready=false;this.held=null}
 init(ctx){
  if(this.ctx||!this.on)return;
  try{
   this.ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();
   const c=this.ctx,dest=this.out=c.createGain(),lim=c.createDynamicsCompressor();
   dest.gain.value=ctx?.52:0;dest.connect(lim);lim.connect(c.destination);
   const tail=this.tail=c.createDelay(),wet=c.createGain(),filter=c.createBiquadFilter();
   tail.delayTime.value=.386;wet.gain.value=.30;filter.frequency.value=2800;
   tail.connect(filter);filter.connect(wet);wet.connect(tail);wet.connect(dest);
   this.ready=true;this.offline=!!ctx;
   if(!ctx){
    const start=()=>{
     if(c.state==='running'&&!document.hidden&&this.on&&!this.started){
      this.started=true;
      dest.gain.cancelScheduledValues(c.currentTime);
      dest.gain.setValueAtTime(0,c.currentTime);
      const t=c.currentTime;
      dest.gain.linearRampToValueAtTime(.52,t+.19);
      this.note(523.25,t,.155,3.18,.15);
      this.note(783.99,t+.24,.095,3.44,.16);
      this.note(987.77,t+.58,.044,3.7,.19);
      this.ambient();
      this.id=setInterval(()=>{if(!document.hidden&&this.on&&c.state==='running')this.ambient()},7600)
     }
     syncSound()
    };
    this.onReady=start;
    c.addEventListener('statechange',start);
    start();
   }
  }catch{this.on=false}
 }
 get now(){return this.ctx?.currentTime||0}
 note(f,t,amplitude,duration,attack=.02,bend=1,type='sine',hold=0){
  if(!this.ready||!this.on||(!this.offline&&(document.hidden||this.ctx.state!=='running')))return;
  const c=this.ctx,n=c.createOscillator(),a=c.createGain();
  n.type=type;n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(Math.max(1,f*bend),t+duration);
  a.gain.setValueAtTime(.00001,t);a.gain.exponentialRampToValueAtTime(amplitude,t+attack);
  if(hold)a.gain.exponentialRampToValueAtTime(amplitude*.62,t+attack+hold);
  a.gain.exponentialRampToValueAtTime(.00001,t+duration);
  n.connect(a);a.connect(this.out);a.connect(this.tail);n.start(t);n.stop(t+duration+.02)
 }
 ambient(t=this.now){
  const root=[110,82.407,87.307,97.999][this.chord||0];this.chord=((this.chord||0)+1)%4;
  // Sustained pads with a five-note answer, audible even without an on-screen spell.
  [1,2,3,4.5].forEach((k,i)=>this.note(root*k,t+i*.18,.095/(1+i*.58),12.2,1.65,.998+i*.001,'sine',5.6));
  const melody=[[440,659.25,880,783.99,659.25],[493.88,659.25,739.99,587.33,493.88],
    [523.25,783.99,880,659.25,523.25],[392,587.33,783.99,739.99,587.33]][(this.chord+3)%4];
  melody.forEach((f,i)=>this.note(f,t+[1.02,2.38,3.95,4.77,6.17][i],.058,4.9,.19,1,'sine',.43))
 }
 select(e,t=this.now){const f=[440,587.33,659.25,880][e];this.note(f,t,.105,1.18);this.note(f*2,t+.06,.031,.82)}
 draw(e,t=this.now){this.note([146.83,220,261.63][e],t,.085,.87,.19,1.5)}
 spell(e,f,t=this.now){
  const root=[146.832,220,164.814,293.664][e],steps=[[1,2,3,4.5],[1,2,3,4,6],[1,1.5,2,3,4,4.5],[1,1.5,2,3,4]][f];
  this.note(root*.5,t,.32,2.37,.048,.5);this.note(root,t,.082,1.3,.04,2,'triangle');
  steps.forEach((n,i)=>{this.note(root*n,t+i*.086,.159/(1+i*.24),2.8,.027);this.note(root*n*2.002,t+.02+i*.086,.042,2.2,.041)});
  if(e===3)[880,1174.66,1760,1975.53,2349.32].forEach((f,j)=>this.note(f,t+.31+.15*j,.08,3.56,.08));
 }
 mute(x){
  this.on=!x;if(!x&&!this.ctx)this.init();
  if(this.ready){
   const gain=this.out.gain,v=gain.value;
   gain.cancelScheduledValues(this.now);gain.setValueAtTime(v,this.now);
   gain.setTargetAtTime(x?0:.52,this.now,x?.05:.28);
   if(!x)this.onReady?.()
  }
 }
}
