// Run: node art/geometry/regression.cjs [path to the frozen 02 input.js]
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const core=fs.readFileSync(path.join(__dirname,'../../src/core.js'),'utf8');
const old=!!process.argv[2];
const input=fs.readFileSync(process.argv[2]||path.join(__dirname,'input.js'),'utf8');
const {readShape,TwoFists,Pen,PenFit}=vm.runInNewContext(core+'\n'+input+
  '\n;({readShape,TwoFists,Pen:'+(old?'Casting,PenFit:null':'Brush,PenFit')+'})',{performance});
console.log('Fivefold',old?'02':'03','| deterministic synthetic tests | not measured camera accuracy');
const scores={};
function mark(name,ok){
 const row=scores[name]??={n:0,ok:0};row.n++;row.ok+=Number(ok);
}
// Adapted from the v2.1 hook test. Every direction gets identical local jitter.
for(let a=0;a<360;a+=15)for(let r of [8,13,18,21,24])for(let turn of [.75,1,1.25,1.5])for(let n of [7,12,16]){
 const p=[];
 function add(x,y){
  const k=a/180*Math.PI;
  x+=1.3*Math.sin(p.length*.8);y+=1.8*Math.cos(p.length*1.7);
  p.push({x:300+x*Math.cos(k)-y*Math.sin(k),y:220+x*Math.sin(k)+y*Math.cos(k)});
 }
 for(let i=0;i<n;i++){const v=(i/n-1)*turn*Math.PI;add(r*Math.sin(v),r*(1-Math.cos(v)))}
 for(let j=0;j<=23;j++)add(j*8,0);
 mark(a%90===0?'hook axis':a%90===45?'hook 45':'hook other',readShape(p,480)===0);
}
for(const a of [0,.3,.7,1,1.5,2.1])for(const turn of [.3,.45,.5,.6,.75,.9,1])for(const len of [80,120,160]){
 const p=Array.from({length:41},(_,i)=>{
  const x=i<20?i*len/20:len+(i-20)*7*Math.cos(Math.PI*turn),y=i<20?0:(i-20)*7*Math.sin(Math.PI*turn);
  return {x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)};
 });
 mark('reject bend or reversal',readShape(p,480)<0);
}
function draw(points,hz,style='open',glitch=0){
 const events=[],p=new Pen((k,d)=>events.push({k,d}),{pinch:.34,down:.34,up:.57});let t=0;
 const tick=(ratio,x=70,y=190,id=1)=>{
  p.step({Right:ratio===null?null:{id,pinch:ratio,xy:{8:{x,y}}}},t+=1000/hz,480,'2');
 };
 for(let i=0;i<5;i++)tick(.95);
 points.forEach(([x,y],i)=>tick(i>=9&&i<9+glitch?(style==='gap'?null:.72):.18,x,y));
 for(let i=0;i<hz;i++)tick(style==='lost'?null:.99,...points.at(-1));
 const success=events.filter(e=>e.k==='finish');
 if(success.length!==1||events.some(q=>q.k==='cancel'))return -1;
 return readShape(success[0].d.points,480);
}
const arr=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
for(const hz of [12,15,20,24,30,45,60]){
 const line=arr(24,t=>[100+192*t,100]);
 for(let n=1;n<=10;n++){
  if((n-1)*1000/hz<180)mark('brief separation under 180 ms',draw(line,hz,'open',n)===0);
  if((n+1)*1000/hz<400)mark('reconnect under 400 ms',draw(line,hz,'gap',n)===0);
 }
 for(let angle=0;angle<360;angle+=30){
  const a=angle*Math.PI/180;
  const line=arr(25,t=>[250+180*(t-.5)*Math.cos(a),220+180*(t-.5)*Math.sin(a)]);
  const star=arr(40,t=>{
   const k=Math.floor(t*5),b=t*5-k,step=.8*Math.PI;
   const interp=f=>100*((1-b)*f(a+k*step)+b*f(a+(k+1)*step));
   return [250+interp(Math.cos),210+interp(Math.sin)];
  });
  const ring=arr(32,t=>[240+117*Math.cos(a+t*2*Math.PI),202+106*Math.sin(a+t*2*Math.PI)]);
  for(const [i,p] of [line,ring,star].entries()){
   mark('release '+['line','circle','star'][i],draw(p,hz)===i);
   mark('lost '+['line','circle','star'][i],draw(p,hz,'lost')===i);
  }
 }
 mark('reject tiny lost stroke',draw([[12,24],[11,28],[9,31],[14,34],[13,29],[15,23]],hz,'lost')===-1);
}
const fist=x=>({state:'0000',pos:{x,y:100},xy:Array.from({length:21},(_,i)=>({x,y:180-i*5}))});
for(const hz of [12,15,20,30,45,60]){
 const latch=new TwoFists();let triggered=0;
 const hold=(time,b)=>{for(let i=0;i<hz*.9;i++)triggered+=Number(latch.step(fist(190),b,time+i*1000/hz))};
 hold(0,fist(260));hold(950,null);hold(1900,fist(260));
 mark('no repeated seal on single-fist occlusion',triggered===1);
 hold(2850,fist(500));const last=triggered;hold(3800,fist(250));
 mark('intentional second seal',triggered===last+1);
}
if(!old){
 const c=new PenFit(0);let out;
 for(let i=1;i<=15;i++)out=c.sample({id:1,pinch:1.1},i*50);
 for(let i=16;i<=28;i++)out=c.sample({id:1,pinch:.17},i*50);
 assert(out.fit&&out.fit.down<=.4&&out.fit.up>=.48);
 const noisy=new PenFit(0);assert(noisy.sample(null,22000).error);
}
for(const [k,r] of Object.entries(scores))console.log(k,r.ok+'/'+r.n);
if(!old)for(const [k,r] of Object.entries(scores))assert.equal(r.ok,r.n,k);
