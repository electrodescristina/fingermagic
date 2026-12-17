// Node 18+. Synthetic trials are deterministic apart from timing.
const {recognize,Tracker,Casting,jitterStats,U,poses,glyphs}=require('../src/core.js');
const fs=require('node:fs'),assert=require('node:assert/strict');
let seed=20261217;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const norm=()=>Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand());
const tags=[...glyphs,U];
function synthetic(truth,index){
 const level=index%3,n=[50,26,13][level],noise=[1,3,5][level];
 const size=90+140*rand(),phase=rand()*2*Math.PI,sgn=rand()<.5?-1:1;
 const angle=(truth==='pillar'?Math.PI/2:0)+(rand()-.5)*.68;
 const extend=.88+.25*rand(),ratio=.61+.55*rand(),bias=rand()*.105;
 const path=[];
 for(let i=0;i<n;i++){
  const u=i/(n-1),v=u**1.25,theta=phase+sgn*v*extend*2*Math.PI;
  let x,y;
  if(truth==='ring'){x=.5*Math.cos(theta);y=.5*ratio*Math.sin(theta)}
  else if(truth===U){
   switch(Math.floor(index/3)%4){
    case 0:x=v;y=.92*v;break;
    case 1:x=v;y=.67*Math.abs(2*v-1);break;
    case 2:x=.5*Math.cos(v*Math.PI);y=.5*Math.sin(v*Math.PI);break;
    case 3:x=.14*v;y=.02*v;break;
   }
  }else{
   const drift=bias*Math.sin(2*Math.PI*v);
   x=sgn*v*Math.cos(angle)-drift*Math.sin(angle);
   y=sgn*v*Math.sin(angle)+drift*Math.cos(angle);
  }
  path.push({x:210+x*size+noise*norm(),y:210+y*size+noise*norm(),t:i*40});
 }
 return path;
}
const rows=[];
for(const truth of tags)for(let i=0;i<180;i++){
 const points=synthetic(truth,i),a=recognize(points,480,3);
 rows.push({truth,i,level:i%3,pred:a.pred,baseline:a.base,raw:recognize(points,480,1).pred,ms:a.ms,reason:a.reason});
}
const matrix=(key,subset=rows)=>tags.map(t=>tags.map(v=>subset.filter(r=>r.truth===t&&r[key]===v).length));
const rate=(key,a=rows)=>a.filter(r=>r[key]===r.truth).length/a.length;
const summary={seed:20261217,labels:tags,count:rows.length,accuracy:rate('pred'),baseline:rate('baseline'),raw:rate('raw'),
 matrix:matrix('pred'),baselineMatrix:matrix('baseline'),level:[0,1,2].map(i=>rate('pred',rows.filter(r=>r.level===i))),
 rejection:rows.filter(r=>r.truth!==U&&r.pred===U).length/540,
 msMean:rows.reduce((s,r)=>s+r.ms,0)/rows.length,
 msP95:rows.map(r=>r.ms).sort((a,b)=>a-b)[683]};
const fixed=Array.from({length:300},(_,i)=>({x:150+norm()*3,y:250+norm()*3,t:i*40}));
summary.jitter=[1,3,5].map(win=>({win,...jitterStats(fixed,win)}));
// Verify all 9 cast combinations, lock despite a changing left hand, and no duplicate release.
for(const el of poses)for(const form of glyphs){
 const events=[],c=new Casting((k,r)=>events.push({k,r}));
 let time=0;
 function step(pred=el,pinch=.85,p={x:0,y:0}){
  c.step({Left:{id:1,pred,base:pred},Right:{id:2,pinch,xy:{8:p}}},time+=40,480)
 }
 for(let i=0;i<4;i++)step();
 const path=synthetic(form,0);
 path.forEach((p,i)=>step(i<4?el:U,.14,p));
 for(let i=0;i<30;i++)step();
 const finals=events.filter(e=>e.k==='finish');
 assert.equal(finals.length,1);assert.equal(finals[0].r.pred,form);assert.equal(finals[0].r.lock,el);
}
const events=[],c=new Casting(k=>events.push(k));
for(let i=0;i<10;i++)c.step({Left:{id:1,pred:'water'},Right:{id:2,pinch:i<4?1:.1,xy:{8:{x:2*i,y:1}}}},i*40,480);
c.step({},460,480);assert.equal(c.state,'drawing');
c.step({},880,480);assert.equal(c.state,'idle');assert(events.includes('cancel'));assert(!events.includes('finish'));
function h(side,x){return {points:Array.from({length:21},(_,i)=>({x:x+i*.001,y:i*.02})),score:.98,side}}
const tracker=new Tracker(),a=h('Left',.28),b=h('Right',.75);
const first=tracker.step([a,b],0,640,400);
assert.equal(first.Left.id,tracker.step([b,a],60,640,400).Left.id);
assert.equal(first.Right.id,tracker.step([b],180,640,400).Right.id);
assert.notEqual(first.Right.id,tracker.step([b],880,640,400).Right.id);
assert.equal(recognize([]).pred,U);
assert.equal(recognize(Array(14).fill({x:0,y:0})).pred,U);
assert(summary.accuracy>.8);
console.log(summary);
fs.writeFileSync('results/geometry.json',JSON.stringify({summary,rows},null,2));
console.log('PASS 9 combos, lock, release, dropout, tracking, degenerate inputs and simulated stress test');
