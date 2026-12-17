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
function readShape(points,h){
 if(points.length<2)return -1;
 const box=bounds(points);
 if(box.size<h*.12)return -1;
 if(starFit(points))return 2;
 const p=points.length<4?resample(points,6):points;
 const guess=recognize(p,h,3);
 if(guess.pred==='ring')return 1;
 if(guess.pred==='line'||guess.pred==='pillar'||(guess.f.straight>.81&&guess.f.residual<.077))return 0;
 return -1;
}
function isFist(hand){
 return !!hand&&(hand.state==='0000'||hand.reach.every(n=>n<1.04));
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
 constructor(){this.start=null;this.last=-Infinity;this.latch=false;this.ratio=0;this.count=0}
 step(a,b,t){
  if(!together(a,b)){
   if(t-this.last>170){this.start=null;this.ratio=0;this.count=0}
   if(t-this.last>360&&(a||b)&&(!isFist(a)||!isFist(b)||!together(a,b)))this.latch=false;
   return false;
  }
  if(t-this.last>260){this.start=null;this.count=0}
  this.last=t;
  if(this.latch)return false;
  this.count++;this.start??=t;this.ratio=Math.min(1,(t-this.start)/550);
  if(this.ratio<1||this.count<4)return false;
  this.latch=true;this.ratio=0;return true;
 }
}
