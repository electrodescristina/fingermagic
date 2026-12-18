// Depends on the same geometric primitives as v2.1.
// Fit a unicursal pentagram, allowing either direction and arbitrary start angle.
function starFit(raw){
 const b=bounds(raw),d=b.size;
 if(!d||raw.length<6||dist(raw[0],raw.at(-1))>d*.47||Math.min(b.w,b.h)<.48*d)return false;
 const l=raw.slice(1).reduce((s,p,i)=>s+dist(p,raw[i]),0)/d;
 if(l<3.45||l>7.8)return false;
 const n=60,q=resample([...raw,raw[0]],n+1).slice(0,n),m=center(q);
 const ps=q.map(v=>({x:v.x-m.x,y:v.y-m.y}));
 const star=Array.from({length:6},(_,i)=>({x:Math.sin(i*4*Math.PI/5),y:-Math.cos(i*4*Math.PI/5)}));
 const template=resample(star,n+1).slice(0,n);
 const energy=a=>a.reduce((s,v)=>s+v.x*v.x+v.y*v.y,0);
 let best=0;
 for(const dir of [-1,1])for(let start=0;start<n/5;start++){
  let a=0,b=0;
  for(let j=0;j<n;j++){
   const p=ps[j],v=template[(start+dir*j+n)%n];
   a+=p.x*v.x+p.y*v.y;b+=p.y*v.x-p.x*v.y;
  }
  best=Math.max(best,a*a+b*b);
 }
 return best/(energy(ps)*energy(template))>.775;
}
// A hook is localized near the beginning. Fit the remaining points in
// stroke coordinates, so a slanted line has exactly the same test as a vertical.
function straightAfterHook(raw,h){
 if(raw.length<6)return null;
 const xy=resample(raw,65),full=bounds(raw);
 if(dist(raw[0],raw.at(-1))<.57*full.size)return null;
 for(let i=1;i<=27;i++){
  const p=xy[i],q=xy[64],span=dist(p,q);
  if(span<.14*h||span<.8*full.size)continue;
  const u=(q.x-p.x)/span,v=(q.y-p.y)/span;
  const yz=xy.map(a=>[(u*(a.x-p.x)+v*(a.y-p.y))/span,(v*(a.x-p.x)-u*(a.y-p.y))/span]);
  let peak=0,error=0,back=0;
  for(let j=i;j<=64;j++){
   const [x,y]=yz[j];peak=Math.max(peak,Math.abs(y));error+=y*y;
   if(j>i)back+=Math.max(0,yz[j-1][0]-x);
  }
  if(peak>.083||Math.sqrt(error/(65-i))>.038||back>.053)continue;
  const pre=yz.slice(0,i+1),width=Math.max(...pre.map(a=>a[1]))-Math.min(...pre.map(a=>a[1]));
  const depth=Math.max(...pre.map(a=>Math.hypot(...a)));
  // Discard only a compact loop or reversal, never erase a long first leg.
  if(depth>.34||width>.278)continue;
  if(depth>.20&&pre[0][0]<.055&&i<13)continue;
  if(i>=13 && pre[0][0]<.045 && depth>i/(64-i)*.87+.015)continue;
  return {trim:i/64,box:bounds(xy.slice(i)),reason:'略过起笔小勾'};
 }
 return null;
}
function assess(points,h,auto=false){
 const reject=(reason,box=null)=>({shape:-1,reason,box,trim:0});
 if(points.length<2)return reject('没画出足够的轨迹');
 const raw=points.filter((p,i)=>i===0||i===points.length-1||dist(p,points[i-1])>.0004*h);
 const box=bounds(raw);
 if(box.size<h*(auto ? .14 : .12)||auto&&points.length<6)return reject('笔迹太短，请画大一些',box);
 const hit=(shape,info={})=>({shape,reason:'',box,trim:0,...info});
 if(starFit(raw))return hit(2);
 const p=raw.length<4?resample(raw,6):raw;
 const result=recognize(p,h*.85,3),f=result.f;
 if(result.pred==='ring')return hit(1);
 if(f.trim)return hit(0,{box:f.box,trim:f.trim,reason:'略过起笔小勾'});
 if(f.straight>.905&&f.residual<.068)return hit(0);
 const tail=straightAfterHook(raw,h);
 if(tail)return hit(0,tail);
 if(f.straight>.775&&f.residual<.064)return hit(0);
 return reject('未认出笔迹，请画直线、圆或一笔五角星',box);
}
function readShape(points,h){return assess(points,h).shape}
function isFist(hand){
 return !!hand&&(hand.thumb==null||hand.thumb<=.91)&&(hand.state==='0000'||hand.reach?.every(n=>n<1.04));
}
function elementPose(hand){
 if(!hand)return -1;
 const s=hand.state;
 if(s==='1111')return 0;
 if(s==='1100')return 1;
 if(s==='0001'&&hand.thumb>.74)return 2;
 if(s==='1000')return 3;
 return isFist(hand)?4:-1;
}
function together(a,b){
 if(!isFist(a)||!isFist(b))return false;
 const size=h=>Math.max(dist(h.xy[0],h.xy[9]),dist(h.xy[5],h.xy[17]));
 const scale=(size(a)+size(b))/2;
 return scale>0&&dist(a.pos,b.pos)<=2.18*scale&&Math.abs(a.pos.y-b.pos.y)<scale*1.42;
}
class TwoFists{
 constructor(){this.start=null;this.last=-Infinity;this.latch=false;this.ratio=0;this.count=0;this.free=null}
 step(a,b,t){
  if(!together(a,b)){
   if(t-this.last>170){this.start=null;this.ratio=0;this.count=0}
   // Losing a hand is not evidence that a held gesture ended.
   if(this.latch){
    const released=(a&&b)||(a&&!isFist(a))||(b&&!isFist(b));
    this.free=released?(this.free??t):null;
    if(this.free!=null&&t-this.free>=260&&t-this.last>350)this.latch=false;
   }
   return false;
  }
  this.free=null;
  if(t-this.last>260){this.start=null;this.count=0}
  this.last=t;
  if(this.latch)return false;
  this.count++;this.start??=t;this.ratio=Math.min(1,(t-this.start)/550);
  if(this.ratio<1||this.count<4)return false;
  this.latch=true;this.ratio=0;return true;
 }
}

// Two separate thresholds avoid toggling on every small fingertip motion.
// Both distances are normalized by the same palm span as handInfo().
const DEFAULT_PEN={down:.34,up:.57};
class PenFit {
 constructor(t){this.begin=t;this.open=[];this.closed=[];this.phase=0;this.buf=[]}
 sample(hand,t){
  if(t-this.begin>20000)return {error:'校准超时，已保留原设置'};
  const r=hand?.pinch;
  const ok=Number.isFinite(r)&&(this.phase===0?r>.56:r<.46);
  const prev=this.buf.at(-1);
  if(!ok||prev&&(prev.id!==hand.id||t-prev.t>230))this.buf=[];
  if(!ok)return {};
  this.buf.push({r,t,id:hand.id});
  const elapsed=t-this.buf[0].t;
  if(elapsed<600||this.buf.length<8)return {};
  const v=this.buf.map(b=>b.r).sort((a,b)=>a-b);
  if(v[Math.floor(v.length*.85)]-v[Math.floor(v.length*.15)]>(this.phase ? .18 : .36)){
   this.buf.shift();return {};
  }
  if(this.phase===0){this.open=v;this.phase=1;this.buf=[];return {}}
  this.closed=v;
  const estimate=calibrationThreshold(this.open,v);
  if(!estimate)return {error:'张开与捏合的距离太接近，请重试'};
  const down=clamp(estimate,.27,.45);
  const up=+clamp(this.open[Math.floor(.2*this.open.length)]*.70,down+.17,down+.28).toFixed(2);
  return {fit:{down,up}};
 }
 get progress(){return Math.min(1,this.buf.length/8,((this.buf.at(-1)?.t||0)-(this.buf[0]?.t||0))/600)}
}
// Shares the course baseline's state and math without altering its label set.
class Brush extends Casting{
 finish(h,reason,ms){
  const auto=reason==='lost',points=this.stroke,activeId=this.rid,lastSeen=this.lastRight;
  const fit=assess(points,h,auto);
  const payload={lock:this.lock,points,recovered:this.recovered,endReason:reason,fit,
   missingMs:auto?Math.round(ms):0,releaseMs:auto?0:Math.round(ms)};
  this.reset();this.armed=!auto;
  // Release has been visually confirmed. Do not require a second open gesture.
  if(!auto){this.rid=activeId;this.lastRight=lastSeen}
  if(auto&&fit.shape<0)this.emit('cancel',{...payload,reason:'画笔离开画面，'+fit.reason});
  else this.emit('finish',payload);
 }
 step(hands,t,h,fixed='2'){
  const r=hands.Right,drawing=this.state==='drawing',dt=t-this.lastRight;
  if(drawing&&dt>550){this.finish(h,'lost',dt);return}
  if(!r){
   if(dt>125)this.first=[];
   if(dt>550)this.armed=false;
   if(drawing){this.missing=true;if(this.release&&dt>100)this.release=null}
   return;
  }
  const point={x:r.xy[8].x,y:r.xy[8].y,t};
  const jump=this.lastPen?dist(point,this.lastPen)/h:0;
  const {down,up}=this.options;
  const lifted=r.pinch>=up;
  if(drawing){
   if(t-this.startTime>12000){this.cancel('单笔超过 12 秒，请分开两指重新画');return}
   if(this.missing||this.rid!==r.id||dt>240){
    if(jump>(this.rid!==r.id ? .27 : .46)){
     this.cancel('位置跳变，已取消跨手连线');return;
    }
    this.recovered++;
    this.emit('recover',{reason:'短时丢手',gapMs:Math.round(dt),jump});
   }else if(jump>.39&&dt<115&&!lifted){
    // Ignore a one-frame landmark teleport. A sustained jump is handled above.
    this.missing=true;return;
   }
  }else if(dt>550||this.rid!==r.id){this.first=[];this.armed=false}
  this.missing=false;this.lastRight=t;this.rid=r.id;this.lastPen=point;
  if(!drawing){
   if(lifted)this.armed=true;
   if(!this.armed)return;
   if(r.pinch<=down||this.first.length&&r.pinch<=down+.055)this.first.push(point);
   else this.first=[];
   this.first=this.first.filter(p=>t-p.t<=360);
   if(this.first.length>=2&&t-this.first[0].t>=28){
    this.state='drawing';this.lock=fixed;this.armed=false;
    this.stroke=this.first;this.first=[];this.startTime=this.stroke[0].t;this.recovered=0;
    this.emit('start',{lock:this.lock,id:r.id});
   }
   return;
  }
  if(lifted||this.release&&r.pinch>(down+up)*.5){
   this.release??={t,count:0};
   this.release.count++;
   const ms=t-this.release.t;
   if(this.release.count>=3&&ms>=185)this.finish(h,'release',ms);
   return;
  }
  if(this.release){
   this.recovered++;
   this.emit('recover',{reason:'短暂分指',gapMs:Math.round(t-this.release.t),frames:this.release.count});
   this.release=null;
  }
  this.stroke.push(point);
 }
}
