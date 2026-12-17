const {recognize,Casting,Tracker,U}=require(process.argv[2]?require('path').resolve(process.argv[2]):'../src/core.js');
const assert=require('node:assert/strict');
const previous=!!process.argv[2];
const rows=[];
function stroke(direction,sign,radius,arc,speed){
 const pts=[];
 function add(x,y){
  const i=pts.length;
  x=x*sign+1.3*Math.sin(i*.8);y+=1.8*Math.cos(i*1.7);
  pts.push({x:300+(direction==='line'?x:y),y:220+(direction==='line'?y:x),t:40*i});
 }
 for(let j=0;j<speed;j++){
  const a=(j/speed-1)*arc*Math.PI;
  add(radius*Math.sin(a),radius*(1-Math.cos(a)));
 }
 for(let j=0;j<=23;j++)add(j*8,0);
 return pts;
}
for(const form of ['line','pillar'])for(const dir of [1,-1])
for(const r of [8,13,18,21,24])for(const turn of [.75,1,1.25,1.5])for(const n of [7,12,16]){
 const p=stroke(form,dir,r,turn,n);
 const result=recognize(p,480);
 rows.push({form,dir,r,turn,n,correct:result.pred===form,trim:!!result.f.trim});
}
console.log('Hook then line',rows.filter(r=>r.correct).length,'/',rows.length,'trimmed',rows.filter(r=>r.trim).length);
const test=(c,t,pinch,x,y=100,pred='fire',id=2,fixed=U)=>{
 const hand={id,pinch,xy:{8:{x,y}}};
 c.step({Left:pred?{id:1,pred,base:pred}:null,Right:pinch==null?null:hand},t,480,fixed);
};
let success=0,attempts=0;
for(const hz of [12,15,20,25,30,45,60])for(const flicker of [1,2,3,4]){
 const dt=1000/hz;if((flicker-1)*dt>=145)continue;
 const events=[],c=new Casting((k,d)=>events.push({k,d}));let i=0;
 for(;i<6;i++)test(c,i*dt,.98,100);
 for(let j=0;j<=24;j++,i++)test(c,i*dt,(j>=10&&j<10+flicker)?.65:.19,100+8*j);
 for(let j=0;j<20;j++,i++)test(c,i*dt,.96,310);
 const ends=events.filter(e=>e.k==='finish');
 attempts++;
 if(ends.length===1&&ends[0].d.pred==='line'&&ends[0].d.f.box.w>180)success++;
}
console.log('One complete pen stroke through brief release',success,'/',attempts);
if(previous)process.exit(0);
assert(success===attempts&&rows.filter(r=>r.correct).length>=200);
const events=[],c=new Casting((k,d)=>events.push({k,d}));
let t=0;
const feed=(p,x,pred='fire',id=2,fixed=U)=>test(c,t+=40,p,x,100,pred,id,fixed);
for(const q of ['fire',U,'fire',U,'fire'])feed(1,0,q);
assert.equal(c.stable,'fire');
for(let i=0;i<9;i++)feed(.15,i*12);
for(let j=0;j<9;j++)feed(null,0,null);
for(let i=9;i<19;i++)feed(.16,i*12,null,3);
for(let j=0;j<5;j++)feed(.98,209,'water',3);
for(let i=0;i<14;i++)feed(.13,i*15,'water',3);
for(let j=0;j<8;j++)feed(.95,210,'water',3);
assert.deepEqual(events.filter(e=>e.k==='finish').map(e=>[e.d.lock,e.d.pred]),[['fire','line'],['water','line']]);
assert.equal(events.filter(e=>e.k==='recover').length,1);
for(let i=0;i<9;i++)feed(.14,i*12,'water',3);
feed(null,0);feed(.13,476,'water',4);
assert.equal(events.at(-1).k,'cancel');
c.reset();
for(let i=0;i<22;i++)feed(i<2||i>=16?1:.19,12*i,null,3,'bolt');
assert.equal(events.at(-1).d.lock,'bolt');assert.equal(events.at(-1).d.pred,'line');
const a=new Tracker();
const hand=side=>({points:Array.from({length:21},(_,i)=>({x:.42+i*.002,y:.25+i*.008})),side,score:.96});
const before=a.step([hand('Left')],0,640,400,true);
const after=a.step([hand('Right')],60,640,400,true);
assert.equal(before.Right.id,after.Right.id);
console.log('PASS votes, same-stroke recovery, rapid restart, far hand rejection, fixed mode, left hand and side flip');

for(const dt of [250,330]){
 c.reset();events.length=0;
 for(let i=0;i<20;i++)test(c,i*dt,i<4||i>=16?.87:.22,i*12);
 assert.deepEqual(events.filter(e=>e.k==='finish').map(e=>e.d.pred),['line']);
}
console.log('PASS sustained low inference rates at 250 and 330 ms intervals');

function at(side,x){
 const h=hand(side);
 for(const p of h.points)p.x+=x-.42;
 return h;
}
for(const side of ['left','right']){
 const t=new Tracker();
 const both=[at('Right',.22),at('Left',.74)];
 const a=t.step(both,0,640,360,false,side);
 assert.equal(a.Right.pos.x<320,side==='left');
 const b=t.step([at('Right',.71),at('Left',.24)],50,640,360,false,side);
 assert.equal(a.Right.id,b.Right.id);
 const one=t.step([at('Left',side==='left'?.71:.24)],150,640,360,false,side);
 assert(!one.Right&&one.Left.id===a.Left.id);
}
for(const len of [12,108,192]){
 c.reset();events.length=0;
 for(let i=0;i<4;i++)feed(1,0);
 for(let j=0;j<=12;j++)feed(.15,j*len/12);
 for(let j=0;j<22;j++)feed(null,0);
 assert.equal(c.state,'idle');
 const finishes=events.filter(e=>e.k==='finish');
 assert.equal(finishes.length,len<70?0:1);
 if(finishes.length)assert.equal(finishes[0].d.endReason,'lost');
 for(let j=0;j<10;j++)feed(.13,180+j);
 assert.equal(c.state,'idle');
}
console.log('PASS left/right acquisition, independent of model side, no duplicate after dropout, short stroke rejected');
