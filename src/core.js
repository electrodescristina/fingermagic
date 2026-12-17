// Geometry is in pixels, or in 3-D metric coordinates for finger angles.
const U='unknown', poses=['fire','water','bolt'], glyphs=['line','pillar','ring'];
const label={fire:'火',water:'水',bolt:'雷',line:'横线',pillar:'竖线',ring:'圆形',unknown:'未知',miss:'漏检'};
const poseName={fire:'握拳',water:'张掌',bolt:'剪刀手',unknown:'其他',miss:'漏检'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), sq=x=>x*x;
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
const rms=a=>Math.sqrt(mean(a.map(sq)));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
const center=p=>({x:mean(p.map(q=>q.x)),y:mean(p.map(q=>q.y)),z:mean(p.map(q=>q.z||0))});
function angle(a,b,c){
 const u=dist(a,b),v=dist(c,b);
 return Math.acos(clamp((u*u+v*v-sq(dist(a,c)))/(2*u*v||1),-1,1))*180/Math.PI;
}
const match=s=>({'0000':'fire','1111':'water','1100':'bolt'}[s]||U);
function predictPose({bends,flat,thumb,reach},minAngle=155,maxThumb=.74,fold=1.05){
 const state=bends.map((v,i)=>(v>minAngle&&reach[i]>1.09)||(flat[i]>158&&reach[i]>1.18)?'1':v<125||reach[i]<fold?'0':'?').join('');
 let pred=match(state);
 if((pred==='fire'&&thumb>maxThumb)||(pred==='water'&&thumb<.53)||(pred==='bolt'&&thumb>1.12))pred=U;
 return {pred,state};
}
function classify(h){
 const p=h.world?.length===21?h.world:h.xy;
 const m=[5,9,13,17], palm=center([0,...m].map(i=>p[i]));
 const scale=Math.max(dist(p[0],p[9]),dist(p[5],p[17]),1e-5);
 const thumb=dist(p[4],palm)/scale;
 const bends=m.map(i=>angle(p[i],p[i+1],p[i+2]));
 const reach=m.map(i=>dist(p[i+3],p[0])/Math.max(1e-5,dist(p[i+1],p[0])));
 const flat=m.map(i=>angle(h.xy[i],h.xy[i+1],h.xy[i+2]));
 const base=match(m.map(i=>+(h.xy[i+3].y<h.xy[i+1].y)).join(''));
 const {state,pred}=predictPose({bends,flat,thumb,reach});
 const q=h.xy;
 const pinch=dist(q[4],q[8])/Math.max(1,dist(q[0],q[9]),dist(q[5],q[17]));
 return {pred,base,bends,flat,reach,state,thumb,pinch};
}
function handInfo(h,w,height,swap=false){
 const xy=h.points.map(p=>({x:p.x*w,y:p.y*height}));
 const axis=(key,max)=>{const v=xy.map(q=>q[key]);return [clamp(Math.min(...v),0,max),clamp(Math.max(...v),0,max)]};
 let [x0,x1]=axis('x',w),[y0,y1]=axis('y',height);
 const pad=.065*Math.max(x1-x0,y1-y0);
 x0=Math.max(0,x0-pad);x1=Math.min(w,x1+pad);y0=Math.max(0,y0-pad);y1=Math.min(height,y1+pad);
 const pos=center([0,5,9,13,17].map(i=>xy[i]));
 const side=swap?(h.side==='Left'?'Right':'Left'):h.side;
 const info={...h,xy,pos,modelSide:h.side,side,box:[(x0+x1)/2,(y0+y1)/2,x1-x0,y1-y0]};
 return {...info,...classify(info)};
}
// Two role slots, but every newly acquired physical track receives a new ID.
class Tracker{
 constructor(){this.slots={};this.next=1}
 step(hands,t,w,height,swap=false){
  const data=hands.map(h=>handInfo(h,w,height,swap));
  const valid=s=>this.slots[s]&&t-this.slots[s].t<420;
  const cost=(h,s)=>{
   const side=h.side===s?0:0.15+0.15*h.score;
   return side+(valid(s)?Math.min(.65,dist(h.pos,this.slots[s].pos)/w):.19);
  };
  const a=['Left','Right'],b=['Right','Left'];
  const score=arr=>data.reduce((sum,h,i)=>sum+cost(h,arr[i]),0);
  const roles=score(a)<=score(b)?a:b;
  const result={};
  data.forEach((h,i)=>{
   const s=roles[i],prev=this.slots[s];
   const id=valid(s)&&dist(h.pos,prev.pos)<w*.42?prev.id:this.next++;
   this.slots[s]=result[s]={...h,t,id,role:s};
  });
  return result;
 }
}
function smooth(p,n=3){
 return p.map((v,i)=>({...center(p.slice(Math.max(0,i+1-n),i+1)),t:v.t}));
}
function resample(p,n=40){
 let s=[0];
 for(let i=1;i<p.length;i++)s.push(s[i-1]+dist(p[i],p[i-1]));
 let j=1;
 return Array.from({length:n},(_,i)=>{
   const u=s.at(-1)*i/(n-1);
   while(j<p.length-1&&s[j]<u)j++;
   const a=p[j-1],b=p[j],k=(u-s[j-1])/(s[j]-s[j-1]||1);
   return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k};
 });
}
function bounds(p){
 const x=p.map(q=>q.x),y=p.map(q=>q.y);
 const l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y);
 return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t,size:Math.max(r-l,b-t)};
}
function recognize(raw,shortSide=480,win=3){
 const start=performance.now();
 let pred=U,base=U,reason='轨迹太短，请画大一些',f={n:raw.length};
 const end=()=>({pred,base,reason:pred===U?reason:'',f,ms:performance.now()-start});
 if(raw.length<4)return end();
 const box=bounds(raw),gap=dist(raw[0],raw.at(-1));
 f.box=box;
 if(box.size<.14*shortSide)return end();
 base=gap<.44*box.size?'ring':box.w>box.h?'line':'pillar';
 // Centered moving average for the completed stroke, keep endpoints.
 const k=Math.floor(win/2);
 const clean=raw.map((v,i)=>i&&i<raw.length-1?center(raw.slice(Math.max(0,i-k),i+k+1)):v);
 const a=resample(clean),c=center(a),scale=box.size;
 const p=a.map(v=>({x:(v.x-c.x)/scale,y:(v.y-c.y)/scale}));
 const xx=mean(p.map(v=>v.x*v.x)),yy=mean(p.map(v=>v.y*v.y)),xy=mean(p.map(v=>v.x*v.y));
 const theta=.5*Math.atan2(2*xy,xx-yy);
 const residual=rms(p.map(v=>v.y*Math.cos(theta)-v.x*Math.sin(theta)));
 const deg=Math.abs(theta)*180/Math.PI;
 const length=p.slice(1).reduce((s,v,i)=>s+dist(v,p[i]),0);
 const closure=gap/scale,straight=closure/(length||1);
 Object.assign(f,{deg,residual,closure,straight,length});
 if(residual<.087&&straight>.76){
  pred=deg<=24?'line':deg>=66?'pillar':U;
  reason='斜线暂不支持，请画平或画直';return end();
 }
 reason='请画直线，或将圆形首尾闭合';
 const det=xx*yy-xy*xy;
 if(det<1e-6||closure>.54||raw.length<8)return end();
 // Solve the 2 x 2 centered Kåsa normal equations.
 const u=mean(p.map(v=>v.x*(v.x*v.x+v.y*v.y)))/2;
 const v=mean(p.map(v=>v.y*(v.x*v.x+v.y*v.y)))/2;
 const o={x:(u*yy-v*xy)/det,y:(v*xx-u*xy)/det};
 const radii=p.map(q=>dist(q,o)),r=mean(radii);
 const err=rms(radii.map(x=>x-r))/(r||1);
 const phase=p.map(q=>Math.atan2(q.y-o.y,q.x-o.x));
 let sweep=0;
 for(let i=1;i<phase.length;i++){
  const d=phase[i]-phase[i-1];sweep+=Math.atan2(Math.sin(d),Math.cos(d));
 }
 const turn=Math.abs(sweep)/(2*Math.PI);
 Object.assign(f,{radius:r*scale,circleError:err,turn});
 if(err<.205&&turn>.79&&turn<1.27&&length<4.35&&Math.min(box.w,box.h)/scale>.57)pred='ring';
 else reason='请画一圈，尽量圆一些';
 return end();
}
function jitterStats(points,win=3){
 const filtered=smooth(points,win);
 const jitter=p=>{const c=center(p);return rms(p.map(q=>dist(c,q)))};
 const skip=win-1;
 return {rawPx:jitter(points.slice(skip)),smoothPx:jitter(filtered.slice(skip)),
  lagMs:mean(points.slice(skip).map((v,i)=>v.t-mean(points.slice(i,i+win).map(q=>q.t))))};
}
class Casting{
 constructor(emit,settings={}){this.emit=emit;this.options=settings;this.reset()}
 reset(){
  this.stable=U;this.lastGood=-1e9;this.lastRight=-1e9;this.lastLeft=-1e9;
  this.streak=0;this.prev=U;this.open=0;this.closed=0;this.state='idle';
  this.stroke=[];this.lock=U;this.lid=this.rid=null;this.armed=false;
 }
 cancel(reason){
  const active=this.state==='drawing',lock=this.lock,points=this.stroke;
  this.reset();
  if(active)this.emit('cancel',{reason,lock,points});
 }
 step(hands,t,shortSide){
  const l=hands.Left,r=hands.Right;
  if(t-this.lastLeft>380||(l&&l.id!==this.lid)){this.stable=U;this.streak=0}
  if(l){
   this.lid=l.id;this.lastLeft=t;
   this.streak=l.pred===this.prev?this.streak+1:1;this.prev=l.pred;
   if(this.streak>=3&&l.pred!==U){
    if(this.stable!==l.pred)this.emit('pose',{pred:l.pred});
    this.stable=l.pred;this.lastGood=t;
   }
  }
  if(t-this.lastGood>380)this.stable=U;
  if(t-this.lastRight>380||(r&&r.id!==this.rid)){
   if(this.state==='drawing'){this.cancel('右手跟踪中断，请重新起笔');return}
   this.armed=false;this.open=this.closed=0;
  }
  if(!r)return;
  this.lastRight=t;this.rid=r.id;
  const pinch=this.options.pinch??.32;
  const down=r.pinch<pinch,up=r.pinch>pinch+.17;
  this.open=up?this.open+1:0;this.closed=down?this.closed+1:0;
  const point={x:r.xy[8].x,y:r.xy[8].y,t};
  if(this.closed===1)this.first=point;
  if(this.state==='show'&&t-this.endTime>480)this.state='idle';
  if(this.state==='idle'){
   if(up)this.armed=true;

   if(this.armed&&this.closed>=2&&this.stable!==U){
    this.state='drawing';this.lock=this.stable;this.armed=false;
    this.stroke=[this.first,point];this.startTime=t;
    this.emit('start',{lock:this.lock,base:l?.base||U});
   }
  }else if(this.state==='drawing'){
   if(t-this.startTime>8000){this.cancel('绘制超过 8 秒，请重新起笔');return}
   if(!up)this.stroke.push(point);
   if(this.open>=2){
    const result=recognize(this.stroke,shortSide,this.options.win);
    this.state='show';this.endTime=t;this.armed=true;
    this.emit('finish',{...result,lock:this.lock,points:this.stroke});
    this.stroke=[];this.lock=U;
   }
  }
 }
}
if(typeof module!=='undefined')module.exports={predictPose,recognize,Tracker,Casting,jitterStats,handInfo,label,U,poses,glyphs,smooth};
