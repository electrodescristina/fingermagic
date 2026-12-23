/* Landmark interpretation does not depend on screen pixels or CSS layout. */
(function(root){
'use strict';
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n)),mix=(a,b,t)=>a+(b-a)*t;
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0));
const ramp=(a,b,x)=>clamp((x-a)/(b-a));
function center(ps){
 const c={x:0,y:0,z:0};
 for(const p of ps){c.x+=p.x;c.y+=p.y;c.z+=p.z||0}
 for(const k in c)c[k]/=ps.length;return c;
}
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
function span(p){return Math.max(len(p[0],p[9]),len(p[5],p[17])*.96,1e-6)}
function features(p){
 const base=center([0,5,9,13,17].map(i=>p[i])),scale=span(p);
 return [5,9,13,17].map(i=>{
  const [m,a,b,t]=p.slice(i,i+4);
  const straight=len(m,t)/(len(m,a)+len(a,b)+len(b,t)+1e-6);
  const radial=len(p[0],t)/(len(p[0],a)+1e-6);
  const beyond=(len(t,base)-len(a,base))/scale;
  return .36*ramp(.57,.94,straight)+.36*ramp(.92,1.23,radial)+.28*ramp(-.04,.28,beyond);
 });
}
const aims=[[0,0,0,0],[1,1,1,1],[1,1,0,0]];
const diff=(a,b)=>Math.sqrt(avg(a.map((v,i)=>(v-b[i])**2)));
// One response control changes only the post-processing of detected hands.
// Always leave a non-zero hysteresis band and at least two frames to arm a stroke.
function response(o={}){
 const k=clamp(((o.sensitivity??50)-50)/50,-1,1);
 const low=clamp((o.low??.36)+k*.094,.10,.69);
 const high=clamp((o.high??.56)+k*.040,low+.09,.94);
 return {k,low,high,delay:Math.round((o.single?350:150)*(1-.45*k)),down:Math.round(27-16*k),release:Math.round(152-50*k)};
}
function classify(v,custom,sensitivity=50){
 const ranks=aims.map((base,e)=>{
  const general=diff(v,base),personal=custom?.[e];
  const error=personal?Math.min(general+.04,.78*diff(v,personal)+.22*general):general;
  return {e,error};
 }).sort((a,b)=>a.error-b.error);
 const best=ranks[0],gap=ranks[1].error-best.error;
 const k=clamp((sensitivity-50)/50,-1,1);
 const certain=best.error<.439+.038*k&&gap>.085-.026*k;
 return {pose:certain?best.e:-1,confidence:clamp((1-best.error)*.62+gap*.7),gap};
}
function decode(hand,aspect=16/9,custom=null,sensitivity=50){
 const p=hand.points.map(q=>({x:q.x*aspect,y:q.y})),palm=span(p),c=center([0,5,9,13,17].map(i=>p[i]));
 const projected=features(p),world=hand.world?.length===21?features(hand.world):projected;
 const v=projected.map((n,i)=>mix(n,world[i],.58));
 const pos={x:c.x/aspect,y:c.y},tip=hand.points[8],thumb=hand.points[4];
 const nib={x:mix(tip.x,thumb.x,.28),y:mix(tip.y,thumb.y,.28)};
 const pinch=len(p[4],p[8])/palm;
 // Signed area of the palm in mirrored screen space. Positive for a facing right palm.
 const facing=((p[5].x-p[17].x)*(p[9].y-p[0].y)-(p[5].y-p[17].y)*(p[9].x-p[0].x))/(palm*palm);
 return {pos,tip,nib,pinch,palm,facing,v,...classify(v,custom,sensitivity),points:hand.points,side:hand.side};
}
// Associate by motion first. In the absence of a track the initial mirrored side chooses the role.
class Hands{
 constructor(){this.reset()}
 reset(){this.old={};this.next=1}
 step(raw,t,aspect,opt={}){
  let hands=raw.slice(0,2).map(h=>decode(h,aspect,opt.custom,opt.sensitivity)).filter(h=>h.palm>.031);
  const roles=['pen','select'],result={};
  const tracks=r=>this.old[r]&&t-this.old[r].t<720?this.old[r]:null;
  const dist=(p,q)=>Math.hypot((p.x-q.x)*aspect,p.y-q.y);
  // Two overlapping palm detections of one hand can otherwise fill both role slots.
  if(hands.length===2&&dist(hands[0].pos,hands[1].pos)<.44*Math.max(...hands.map(h=>h.palm)))
   hands=[hands[0].palm>hands[1].palm?hands[0]:hands[1]];
  const cost=(h,r)=>{
   const s=tracks(r);
   const left=opt.swap?r==='select':r==='pen';
   const edge=left?h.pos.x:1-h.pos.x;
   if(!s)return .26+.44*edge;
   const dt=t-s.t;
   const pred={x:s.pos.x+s.vx*Math.min(dt,80),y:s.pos.y+s.vy*Math.min(dt,80)};
   const delta=.65*dist(h.pos,pred)+.35*dist(h.pos,s.pos);
   return Math.min(delta,.92)+Math.min(.17,dt*.00029)+
    (s.side!==h.side?.145:0)+.09*Math.abs(Math.log(s.palm/h.palm))+.042*edge;
  };
  let plan=[];
  if(hands.length===2){
   const a=hands[0],b=hands[1],direct=cost(a,'pen')+cost(b,'select'),cross=cost(b,'pen')+cost(a,'select');
   plan=direct<cross?roles:[...roles].reverse();
  }else if(hands.length){
   const a=hands[0],preferred=(a.pos.x<.5)!==!!opt.swap?'pen':'select';
   let r=cost(a,'pen')<=cost(a,'select')?'pen':'select';
   if(!tracks('pen')&&!tracks('select'))r=preferred;
   // A lone selector that briefly survives occlusion must never become a pen.
   if(opt.single)r='pen';
   plan=[r];
  }
  for(const [i,role] of plan.entries()){
   const h=hands[i],s=tracks(role),same=s&&dist(s.pos,h.pos)<.56;
   const v=k=>same?mix(s['v'+k],clamp((h.pos[k]-s.pos[k])/Math.max(12,t-s.t),-.004,.004),.52):0;
   result[role]=this.old[role]={...h,t,id:same?s.id:this.next++,vx:v('x'),vy:v('y')};
  }
  return result;
 }
}
// Time-based debounce also works with fast webcams. A missing or ambiguous pose never changes element.
class Vote{
 constructor(){this.reset()}
 reset(){this.id=null;this.goal=-1;this.dwell=0;this.hits=0;this.last=-Infinity;this.ratio=0;this.until=-Infinity}
 step(h,t,delay=155){
  if(!h||h.pose<0){
   if(t-this.last>180)this.reset();
   return -1;
  }
  if(this.id!==h.id||t-this.last>335||this.goal!==h.pose){
   this.dwell=0;this.goal=h.pose;this.hits=1;this.id=h.id;
  }else{this.dwell+=Math.min(105,t-this.last)*(.74+.26*h.confidence);this.hits++}
  this.last=t;this.ratio=clamp(this.dwell/delay);
  return this.ratio>=1&&this.hits>=3?this.goal:-1;
 }
}
// Low cutoff at rest, higher cutoff while moving. One-Euro style filter, normalized units.
class InkFilter{
 reset(){this.v=null;this.vel={x:0,y:0};this.prev=null;this.outlier=null}
 constructor(){this.reset()}
 put(p,t,aspect=1,mouse=false,smoothing=50){
  if(!this.v||t-this.t>355){
   this.reset();this.t=t;this.v=this.prev={...p};return {...p,t};
  }
  const dt=clamp((t-this.t)/1000,.005,.16);
  const distance=Math.hypot((p.x-this.v.x)*aspect,p.y-this.v.y);
  if(!mouse&&distance>Math.max(.14,dt*4.8)&&!this.outlier){
   this.outlier=p;return {...this.v,t};
  }
  this.outlier=null;
  const alpha=f=>1/(1+1/(Math.PI*2*dt*f));
  for(const d of ['x','y'])this.vel[d]=mix(this.vel[d],(p[d]-this.prev[d])/dt,alpha(1.58));
  const speed=Math.hypot(aspect*this.vel.x,this.vel.y);
  const tune=clamp((smoothing-50)/50,-1,1);
  const cutoff=1.16*Math.pow(3.25,-tune)+Math.min(24,Math.max(0,speed-.041)*14*Math.pow(1.84,-tune));
  const a=mouse?alpha(28):alpha(cutoff);
  const k=mouse?a:a*ramp(.0004,.0052*(1+.56*tune),distance);
  this.v={x:mix(this.v.x,p.x,k),y:mix(this.v.y,p.y,k)};
  this.prev=p;this.t=t;
  return {...this.v,t};
 }
}
function bounds(p){
 let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
 for(const q of p){l=Math.min(l,q.x);r=Math.max(r,q.x);t=Math.min(t,q.y);b=Math.max(b,q.y)}
 return {x:(l+r)*.5,y:(t+b)*.5,w:r-l,h:b-t,s:Math.max(r-l,b-t)};
}
function resample(p,n=48){
 const cumulative=[0];for(let i=1;i<p.length;i++)cumulative.push(cumulative[i-1]+len(p[i],p[i-1]));
 let j=1;
 if(!cumulative.at(-1))return Array(n).fill(p[0]);
 return Array.from({length:n},(_,i)=>{
  const at=cumulative.at(-1)*i/(n-1);
  while(j<p.length-1&&cumulative[j]<at)j++;
  const a=p[j-1],b=p[j],t=(at-cumulative[j-1])/(cumulative[j]-cumulative[j-1]||1);
  return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)};
 });
}
const smooth=p=>p.map((q,i)=>i===0||i===p.length-1?q:{x:(p[i-1].x+q.x*2+p[i+1].x)/4,y:(p[i-1].y+q.y*2+p[i+1].y)/4});
function axes(pts){
 const c=center(pts);let xx=0,yy=0,xy=0;
 for(const p of pts){const u=p.x-c.x,v=p.y-c.y;xx+=u*u;yy+=v*v;xy+=u*v}
 const ang=.5*Math.atan2(2*xy,xx-yy),x=Math.cos(ang),y=Math.sin(ang);
 const project=p=>{const a=(p.x-c.x)*x+(p.y-c.y)*y;return {x:c.x+x*a,y:c.y+y*a}};
 const err=pts.map(p=>len(p,project(p)));
 return {c,ang,project,dev:Math.sqrt(avg(err.map(n=>n*n))),peak:Math.max(...err)};
}
function straighten(pts,smoothing=50){
 if(pts.length<5)return pts;
 const a=axes(pts),d=len(pts[0],pts.at(-1));
 if(!d)return pts;
 const blend=clamp(.88+.0039*(smoothing-50))*(1-ramp(.015,.056,a.dev/d))*ramp(0,.98,d/(bounds(pts).s||1));
 if(!blend)return pts;
 return pts.map(p=>{const q=a.project(p);return {x:mix(p.x,q.x,blend),y:mix(p.y,q.y,blend)}});
}
function analyze(points,minSize){
 if(points.length<2)return null;
 const raw=points.filter((q,i)=>i===0||i===points.length-1||len(q,points[i-1])>minSize*.016);
 const p=smooth(resample(smooth(raw),56)),box=bounds(p);
 if(!Number.isFinite(box.s)||box.s<minSize)return null;
 const closure=len(p[0],p.at(-1))/box.s;
 const path=p.slice(1).reduce((s,q,i)=>s+len(q,p[i]),0);
 if(closure<.60&&Math.min(box.w,box.h)>.36*box.s){
  const c=center(p),a=p.map(q=>Math.atan2(q.y-c.y,q.x-c.x));let sweep=0;
  for(let i=1;i<a.length;i++)sweep+=Math.atan2(Math.sin(a[i]-a[i-1]),Math.cos(a[i]-a[i-1]));
  const rs=p.map(q=>Math.hypot((q.x-box.x)/box.w,(q.y-box.y)/box.h));
  if(Math.abs(sweep)>4.55&&Math.abs(sweep)<8.1&&avg(rs.map(r=>Math.abs(r-.5)))<.115&&path<box.s*4.3)return {form:2,box,p};
 }
 if(closure>.53){
  // Try short prefixes and tails independently to tolerate the hook made as the fingers meet.
  for(const cut of [0,3,6,10,14,17])for(const tail of [0,3,6]){
   const s=p.slice(cut,p.length-tail),d=len(s[0],s.at(-1));
   if(d<box.s*.76||cut&&Math.max(...p.slice(0,cut).map(q=>len(q,s[0])))>d*.32)continue;
   const a=axes(s);
   // A genuine wave can appear to be a line if both ends are discarded.
   // Require a much straighter middle when correcting hooks at both ends.
   if(cut&&tail&&a.dev>d*.033)continue;
   if(path>1.37*d&&a.dev>d*.041)continue;
   if(a.dev<d*.052&&a.peak<d*.135&&d>.83*(1-(cut+tail)/55)*path){
    const f=Math.abs(a.ang)>Math.PI/4?1:0;
    const ends=[a.project(s[0]),a.project(s.at(-1))];
    return {form:f,box:bounds(ends),p:s,angle:a.ang,ends};
   }
  }
 }
 return {form:3,box,p};
}
class Pen{
 constructor(emit){this.emit=emit;this.reset()}
 reset(){this.filter=new InkFilter();this.path=[];this.state='idle';this.down=[];this.recover=[];this.up=[];this.ready=false;this.id=null;this.last=-Infinity;this.cursor=null;this.lost=false}
 finish(reason){
  const pts=this.path,school=this.school,old=this.id,when=this.last;
  this.reset();
  if(reason==='open'){this.ready=true;this.id=old;this.last=when}
  if(pts.length>=3)this.emit('end',{pts,school,reason});
  else this.emit('cancel',{reason:'short'});
 }
 step(h,t,aspect,school,o={}){
  const drawing=this.state==='ink';
  const {low,high,down,release}=response(o);
  if(drawing&&t-this.last>480){this.finish('lost');return}
  if(!h){
   if(t-this.last>120){this.down=[];this.recover=[]}
   if(t-this.last>160){this.up=[];this.cursor=null}
   if(!drawing&&t-this.last>400)this.ready=false;
   this.lost=drawing;return;
  }
  const gap=t-this.last,change=h.id!==this.id;
  if(drawing){
   const last=this.path.at(-1),jump=Math.hypot((h.nib.x-last.x)*aspect,h.nib.y-last.y);
   if((this.lost||change||gap>200)&&jump>(change?.24:.43)){
    this.finish('lost');return;
   }
   if(t-this.born>12500){this.finish('time');return}
  }else if(change||gap>340){this.down=[];this.recover=[];this.filter.reset();this.ready=false}
  this.lost=false;this.id=h.id;this.last=t;
  if(!drawing){
   const hover=h.pinch>high?h.tip:h.nib;
   this.cursor=this.filter.put(hover,t,aspect,false,o.smoothing);
   if(h.pinch>=high){this.ready=true;this.down=[];this.recover=[]}
   if(!this.ready){
    // A pen sometimes enters the frame mid-pinch. Recover only a coherent moving stroke,
    // never a stationary fist or a change from one detection to another.
    if(h.pinch>low||h.pose===0||!h.v||h.v[0]<.34){this.recover=[];return}
    this.recover.push({...h.nib,t});
    while(t-this.recover[0].t>500)this.recover.shift();
    const a=this.recover,b=a[0];
    if(a.length<3||t-b.t<85)return;
    const distance=(u,v)=>Math.hypot((u.x-v.x)*aspect,u.y-v.y);
    const path=a.slice(1).map((v,k)=>distance(v,a[k]));
    const delta=distance(h.nib,b);
    if(delta<.064||delta<.54*path.reduce((s,v)=>s+v,0)||Math.max(...path)>.21)return;
    this.down=a;this.recover=[];this.ready=true;
   }else if(h.pinch<=low||this.down.length&&h.pinch<=low+.065)this.down.push({...h.nib,t});else this.down=[];
   if(this.down.length>=2&&t-this.down[0].t>=down){
    this.state='ink';this.born=this.down[0].t;this.school=school;
    this.filter.reset();this.path=this.down.map(q=>this.filter.put(q,q.t,aspect,false,o.smoothing));this.down=[];
    this.cursor=this.path.at(-1);this.emit('begin',{school});
   }
  }else{
   if(h.pinch>=high||this.up.length&&h.pinch>(low+high)*.5){
    this.up.push(t);
    if(this.up.length>=3&&t-this.up[0]>=release)this.finish('open');
    return;
   }
   this.up=[];const q=this.filter.put(h.nib,t,aspect,false,o.smoothing);this.cursor=q;
   if(len(q,this.path.at(-1))>.0009)this.path.push(q);
  }
 }
}
// Arm on the palm first. An edge-on hand pauses a possible release briefly.
// Back-facing dwell must be consecutive; losing the hand never completes a flip.
class TurnOver{
 constructor(){this.reset()}
 reset(){
  this.armed=false;this.latched=false;this.progress=0;this.front=0;
  this.count=0;this.start=-1;this.edge=-1;this.last=-Infinity;this.id=null
 }
 step(h,t,sense=0){
  const speed=clamp(sense/100),hold=220-speed*152;
  if(!h||!Number.isFinite(h.facing)){
   if(this.latched&&t-this.last<=600)return 'held';
   const brief=this.armed&&(this.start>=0||this.edge>=0)&&t-this.last<205;
   if(brief&&this.edge<0)this.edge=this.last;
   this.count=this.front=this.progress=0;this.start=-1;
   if(t-this.last>600)this.reset();
   return brief?'edge':'pass'
  }
  if(this.id!==h.id||t-this.last>600)this.reset();
  if(t-this.last>205){this.start=-1;this.count=this.front=this.progress=0}
  this.last=t;this.id=h.id;
  const sign=h.facing;
  if(sign>.25-speed*.111){
   this.count=this.progress=0;this.start=this.edge=-1;
   if(++this.front>=2){this.armed=true;this.latched=false}
   return this.latched?'held':'pass'
  }
  this.front=0;
  if(this.latched)return 'held';
  if(!this.armed)return 'pass';
  if(sign>-.28+speed*.125){
   this.count=this.progress=0;this.start=-1;
   if(sign>.13){this.edge=-1;return 'pass'}
   if(this.edge<0)this.edge=t;
   return t-this.edge<245?'edge':'pass'
  }
  if(this.start<0)this.start=t;
  this.count++;this.progress=clamp((t-this.start)/hold);
  if(this.progress>=1&&this.count>=(speed>=.4?2:3)){
   this.latched=true;this.armed=false;return 'cancel'
  }
  return 'pending'
 }
}
// Runs before selection and gripping, on the mirrored, tracked hand pair.
// All distances use camera aspect and the user's own palm span.
// Two separate pieces of evidence are required: an X and a subsequent
// outward sweep. Contact, sound and a continuous track through overlap are
// unnecessary. Coordinates are mirrored, distances measured in palm spans.
class Sweep {
 constructor(){this.reset()}
 reset(){
  this.candidate=null;this.ready=null;this.neutral=null;this.freeze=0;
  this.last=-Infinity;this.progress=0;this.release=0;this.expired=false
 }
 step(l,r,t,aspect,opt,blocked){
  if(blocked||opt.single){this.reset();return ''}
  const sense=clamp((opt.sweepSense??65)/100);
  const grace=260+sense*220;
  if(t-this.last>grace)this.reset();
  if(!l||!r){
   if(this.ready&&t-this.last<=grace)return 'crossed';
   return ''
  }
  const gap=t-this.last;this.last=t;
  const {low}=response(opt);
  const open=h=>h.pinch>low+.025&&(h.v?h.v.filter(v=>v>.42).length>=3:h.pose===1);
  const a=open(l),b=open(r);
  if(!a||!b){
   // Occlusions can corrupt the finger estimate. Never accept a closed
   // hand as evidence of spread and never recycle it into a grab.
   if(this.ready&&t-this.ready.good<180)return 'crossed';
   this.reset();return ''
  }
  const s=Math.max(.045,(l.palm+r.palm)*.5);
  const [lo,hi]=l.pos.x<r.pos.x?[l,r]:[r,l];
  const x=lo.pos.x*aspect,y=hi.pos.x*aspect,sep=(y-x)/s;
  const dy=Math.abs(l.pos.y-r.pos.y)/s;
  const diag=h=>h.points?(h.points[9].x-h.points[0].x)*aspect/h.palm:0;
  const wrists=lo.points&&hi.points?Math.abs(lo.points[0].x-hi.points[0].x)*aspect/s:Infinity;
  // A visible X has two fanning fingers and close wrists. If the wrists
  // disappear, reversed palm normals or calibrated hand order also work.
  const fan=diag(lo)<-.27&&diag(hi)>.27&&wrists<1.24&&sep<2.8;
  const backOrder=lo.facing>.19&&hi.facing<-.19;
  const frontOrder=lo.facing<-.19&&hi.facing>.19;
  const signed=(l.pos.x-r.pos.x)*aspect/s;
  const n=this.neutral;
  const known=n&&t-n.t<2400&&n.a&&n.b&&n.a!==n.b&&lo.side===n.b&&hi.side===n.a;
  const tracked=n&&t-n.t<2300&&n.l===l.id&&n.r===r.id&&signed>.48-.2*sense;
  const reversed=(known||tracked)&&!frontOrder;
  const compact=backOrder&&(sep<2.2||wrists<1.56);
  const cross=(fan||reversed||compact)&&sep>.44-.22*sense&&sep<3.5&&dy<2.0;
  if(!cross&&sep>1.85&&signed<0&&dy<1.9&&!backOrder){
   this.neutral={t,a:lo.side,b:hi.side,l:l.id,r:r.id};
   this.expired=false
  }
  if(this.ready){
   const ref=this.ready;ref.good=t;
   if(cross)ref.lastX=t;
   if(t-(ref.lastX??ref.at)>2350+900*sense){
    this.ready=this.candidate=null;this.progress=0;this.expired=true;return ''
   }
   const width=ref.s*(1.98-.58*sense);
   const gain=(y-x-ref.min)/ref.s;
   this.progress=clamp(Math.min((ref.mid-x)/width,(y-ref.mid)/width));
   ref.min=Math.min(ref.min,y-x);
   const wide=x<ref.mid-width*.76&&y>ref.mid+width*.76&&y-x>width*1.68;
   // Require a real opening on *both* sides. Reversing the detection order
   // or holding crossed arms wide must not finish the gesture.
   if(!cross&&t-ref.at>90&&wide&&gain>.96-.35*sense&&dy<1.9){
    if(++this.release>=2){this.reset();return 'sweep'}
   }else this.release=0;
   return 'crossed'
  }
  if(cross&&!this.expired){
   if(!this.candidate||gap>190)this.candidate={at:t,n:0};
   const c=this.candidate;c.n++;
   if(c.n>=2&&t-c.at>=81-58*sense){
    this.ready={at:t,good:t,mid:(x+y)*.5,min:y-x,s};this.release=0;this.progress=0;
    return 'crossed'
   }
   return 'forming'
  }
  this.candidate=null;return ''
 }
}
class Conductor{
 constructor(){this.cross=new Sweep();this.reset()}
 reset(){this.cross.reset();this.prev=null;this.base=null;this.progress=0;this.last=-1;this.cool=0}
 step(l,r,t,aspect,opt,blocked,canPush){
  const {high}=response(opt);
  const opened=h=>h&&h.pinch>=high&&(h.v?h.v.filter(v=>v>.52).length>=3:h.pose===1);
  this.progress=0;
  const skip=blocked||t<this.cool||!!opt.single;
  const sweep=this.cross.step(l,r,t,aspect,opt,skip);
  if(sweep||skip||!l||!r){
   this.base=this.prev=null;
   if(sweep==='sweep')this.cool=t+620;
   return sweep
  }
  if(t-this.last>220||this.prev&&(l.id!==this.prev.l||r.id!==this.prev.r))this.base=null;
  this.last=t;
  const a=l.palm,b=r.palm,s=(a+b)/2,dx=(r.pos.x-l.pos.x)*aspect,dy=r.pos.y-l.pos.y;
  const d=Math.hypot(dx,dy),ratio=d/s,open=opened(l)&&opened(r);
  const frame={d,s,a,b,l:l.id,r:r.id,t,ratio};
  this.prev=frame;
  if(!open||!canPush||opt.push===false||ratio<1.45||Math.abs(dy)>1.55*s||
     Math.min(Math.abs(l.facing),Math.abs(r.facing))<.30){
   this.base=null;return ''
  }
  // Capture a quiet, open baseline. A simultaneous sustained increase of
  // both palm spans is required. Converging palms cannot launch a field.
  let ref=this.base;
  if(!ref||t-ref.t>2350||d/ref.d<.79||d/ref.d>1.95||a<.84*ref.a||b<.84*ref.b){
   this.base={...frame,hits:0};return ''
  }
  const x=a/ref.a,y=b/ref.b,span=Math.min(x,y);
  if(t-ref.t<185){
   if(Math.max(x,y)>1.14)this.base={...frame,hits:0};
   return ''
  }
  if(Math.max(x/y,y/x)>1.33){this.base=null;return ''}
  const goal=1.34+.20*clamp((opt.pushRange??50)/100);
  this.progress=clamp((span-1.10)/(goal-1.10));
  if(span>goal-.045)ref.hits++;else ref.hits=0;
  if(this.progress>=1&&ref.hits>=3&&t-ref.t>=395){this.reset();this.cool=t+800;return 'push'}
  return this.progress>.09?'charge':''
 }
}
const api={Sweep,Conductor,TurnOver,response,clamp,mix,len,avg,diff,aims,features,decode,classify,Hands,Vote,InkFilter,bounds,analyze,straighten,resample,smooth,Pen};
if(typeof module!=='undefined')module.exports=api;else root.Ink=api;
})(globalThis);
