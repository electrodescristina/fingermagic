// Deterministic, synthetic geometry regression tests. No footage, no model inference in this file.
const A=require('node:assert/strict'), I=require('../Source/input.js');
const ratio=16/9;
let seed=8919;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
function hand(x,ord,angle=0,side='Left',noise=0){
 const bits=['0000','1111','1100','1000'][ord];
 const c=Math.cos(angle),s=Math.sin(angle);
 const point=(u,v)=>({x:(x+c*u-s*(v-180)+noise*(rnd()-.5))/640,y:(180+s*u+c*(v-180)+noise*(rnd()-.5))/360});
 const q=Array.from({length:21},()=>point(0,202));
 q[0]=point(0,248);q[4]=point(-20,190);
 for(let i=0;i<4;i++){
  const u=i*20-30,k=5+i*4,up=bits[i]==='1';
  q[k]=point(u,168);q[k+1]=point(u,133);
  q[k+2]=point(u+(up?0:12),up?105:162);
  q[k+3]=point(u+(up?0:8),up?78:205);
 }
 return {points:q,side,score:.99}
}
for(let ord=0;ord<4;ord++)for(let n=0;n<36;n++){
 const a=I.decode(hand(418,ord,n*Math.PI/18,'Left',5),ratio);
 A.equal(a.pose,ord===3?-1:ord);
}
console.log('PASS three poses and an unknown across 36 in-plane rotations, with coordinate noise');
const h=new I.Hands(),v=new I.Vote();
for(let n=0;n<18;n++){
 let raw=[hand(155+n*4,1,0,'Right'),hand(500-n*4,n>=12?0:2)];
 if(n%2)raw.reverse();
 let r=h.step(raw,35*n,ratio);
 A(r.pen.pos.x<.5&&r.select.pos.x>.5);let e=v.step(r.select,n*35);
 if(n===10)A.equal(e,2);
 if(n===12||n===13)A.equal(e,-1);
 if(n===17)A.equal(e,0);
}
let r=h.step([hand(432,1)],654,ratio);
A.equal(r.pen,undefined);A(r.select);
h.reset();A(h.step([hand(430,2)],9,ratio,{swap:true}).pen);
h.reset();A(h.step([hand(430,2)],9,ratio,{single:true}).pen);
h.reset();A.equal(h.step([hand(430,2),hand(431,2)],9,ratio).pen,undefined);
console.log('PASS reversed detection order, vote, brief disappearance, mirrored swap, single mode and duplicate rejection');
const rms=p=>Math.sqrt(I.avg(p.map(q=>q*q)));
let raw=[],filtered=[],kf=new I.InkFilter();
for(let n=0;n<780;n++){
 const x=.5+(rnd()-.5)*.009,y=.5+(rnd()-.5)*.016;
 const q=kf.put({x,y},n*1000/30,ratio);
 if(n>=30){raw.push(Math.hypot((x-.5)*1280,(y-.5)*720));filtered.push(Math.hypot((q.x-.5)*1280,(q.y-.5)*720))}
}
console.log('Synthetic still-point RMS, 1280x720, 30 Hz, 750 samples:',rms(raw).toFixed(3),'px ->',rms(filtered).toFixed(3),'px, reduction',((1-rms(filtered)/rms(raw))*100).toFixed(1)+'%');
A(rms(filtered)<rms(raw)*.65);
const out=kf.put({x:.094,y:.29},780*1000/30,ratio);A(Math.abs(out.x-.5)<.02);
let tests=0;
for(const hz of [12,20,30,60])for(let mode=0;mode<3;mode++)for(let n=0;n<60;n++){
 const F=new I.InkFilter(),points=[],direction=n%2?1:-1;
 const r=100+rnd()*75,theta=rnd()*6.28,v=(rnd()-.5)*.36;
 for(let i=0;i<=hz;i++){
  const a=direction*i/hz,b=(a-.5*direction)*2;
  let dx=mode===2?Math.cos(theta+Math.PI*2*a):b*(mode===0?1:v),dy=mode===2?Math.sin(theta+Math.PI*2*a)*.8:b*(mode===1?1:v);
  let s=F.put({x:.4+(dx*r+8*(rnd()-.5))/1280,y:.5+(dy*r+8*(rnd()-.5))/720},i*1000/hz,ratio);
  points.push({x:s.x*1280,y:s.y*720})
 }
 const result=I.analyze(points,48);A.equal(result?.form,mode,JSON.stringify([hz,mode,n]));tests++;
}
A.equal(I.analyze([{x:10,y:10},{x:12,y:12}],35),null);
const wave=Array.from({length:60},(_,j)=>({x:j*5,y:Math.sin(j/59*Math.PI*2)*80}));
A.equal(I.analyze(wave,35).form,3);
console.log('PASS',tests,'noisy horizontal / vertical / circular paths at 12, 20, 30 and 60 Hz, free path and too-short rejection');
for(const scenario of ['open','lost']){
 const events=[],pen=new I.Pen((name,data)=>events.push({name,...data}));
 const put=(i,pinch,e=0)=>pen.step(pinch===null?null:{id:2,nib:{x:.24+i*.012,y:.51},tip:{x:.24+i*.012,y:.51},pinch},i*40,ratio,e);
 put(0,.16);put(1,.16);A.equal(pen.state,'idle');
 put(2,.7);put(3,.28,2);put(4,.24,2);put(5,.34);put(6,.65);put(7,.32);
 put(8,null);put(9,null);put(10,.22);put(11,.2);
 for(let j=12;j<28;j++)put(j,scenario==='open'?.66:null);
 A.deepEqual(events.map(e=>e.name),['begin','end']);A.equal(events[1].school,2);
 A.equal(events[1].reason,scenario);A.equal(pen.state,'idle')
}
console.log('PASS missing frames, locked element, pinch hysteresis, automatic cast on release / long loss');
{
 const events=[],pen=new I.Pen((name,data)=>events.push(name));
 function feed(t,x,pose){pen.step({id:1,nib:{x,y:.3},tip:{x,y:.3},pinch:.14,v:[.6,.5,.5,.5],pose},t,ratio,0)}
 for(let i=0;i<15;i++)feed(i*40,.28,1);
 for(let i=15;i<30;i++)feed(i*40,.28+i*.003,0);
 A.equal(events.length,0);
 for(let i=0;i<6;i++)feed(1200+i*65,.32+i*.024,1);
 A.deepEqual(events,['begin']);A.equal(pen.path.length,6);
 console.log('PASS mid-pinch reacquisition, no auto-cast from stationary pinch or fist')
}
const responses=[0,50,100].map(sensitivity=>I.response({sensitivity}));
A.equal(responses[1].low,.36);A.equal(responses[1].high,.56);
for(const a of responses)A(a.high-a.low>=.089);
A(responses[0].delay>responses[1].delay&&responses[1].delay>responses[2].delay);
A(responses[0].low<responses[1].low&&responses[1].low<responses[2].low);
const quick=[0,50,100].map(sensitivity=>{
 const pen=new I.Pen(()=>{});
 for(let j=0;j<10;j++)pen.step({id:1,pinch:j===0?.9:.40,nib:{x:.3,y:.5},tip:{x:.3,y:.5}},j*30,ratio,1,{sensitivity});
 return pen.state
});
A.deepEqual(quick,['idle','idle','ink']);
const shakes=[0,50,100].map(smoothing=>{
 const f=new I.InkFilter(),d=[];
 for(let i=0;i<330;i++){
  const q=f.put({x:.5+.004*Math.sin(i*2.58),y:.5+.006*Math.sin(i*2.05)},i*1000/30,ratio,false,smoothing);
  if(i>=30)d.push(Math.hypot((q.x-.5)*1280,(q.y-.5)*720))
 }
 return rms(d)
});
A(shakes[0]>shakes[1]&&shakes[1]>shakes[2]);
console.log('PASS 0/50/100 independent sensitivity, pinch onset, smoothing. Synthetic oscillation RMS in px:',shakes.map(d=>d.toFixed(3)).join(' / '));

// A shallow freehand wave must retain both crests after camera filtering.
{
 const ink=new I.InkFilter();
 const path=Array.from({length:34},(_,i)=>{
  const w=i/33,t=w*Math.PI*2,pt=ink.put({x:.23+.19*w,y:.415+.09*Math.sin(t)+.015*Math.sin(t*2)},i*50,16/9);
  return {x:pt.x*1152*1.57,y:pt.y*648*1.16}
 });
 A.equal(I.analyze(path,49).form,3);
 console.log('PASS preserving shallow waves during line endpoint correction')
}

// Facing sign is invariant to in-plane rotation. Start with the palm, not a back-only detection.
{
 const t=new I.TurnOver();
 const observe=(id,facing,ms)=>t.step({id,facing},ms);
 for(let n=0;n<36;n++){
  const source=hand(420,n%3,n*Math.PI/18,'Left',4);
  A(I.decode(source,ratio).facing>.25);
  source.points.forEach(pt=>pt.x=1-pt.x);
  A(I.decode(source,ratio).facing<-.28);
 }
 for(let j=0;j<10;j++)A.equal(observe(7,-.76,j*40),'pass');
 for(const at of [400,445])A.equal(observe(7,.69,at),'pass');
 A.equal(observe(7,.02,490),'edge');
 A.equal(observe(7,-.39,526),'pending');
 A.equal(observe(7,-.41,610),'pending');
 A.equal(observe(7,.53,655),'pass');
 A.equal(observe(7,-.62,780),'pending');
 A.equal(t.step(null,845),'edge');
 for(const at of [890,980,1050,1100])A.equal(observe(7,-.47,at),'pending');
 A.equal(observe(7,-.48,1110),'cancel');
 for(const at of [1160,1230,1330])A.equal(observe(7,-.70,at),'held');
 A.equal(observe(7,.48,1380),'held');
 A.equal(observe(7,.63,1440),'pass');
 A.equal(observe(8,-.62,1510),'pass');
 for(const at of [1700,1750])A.equal(observe(8,.68,at),'pass');
 A.equal(observe(8,-.66,1820),'pending');
 A.equal(observe(8,-.66,2120),'pending');
 A.equal(observe(8,-.66,2780),'pass');
 console.log('PASS palm orientation, brief reversal, frame loss, sustained 220 ms flip, latch and track change');
}
