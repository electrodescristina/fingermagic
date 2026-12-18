const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const M=require('./magic.js'),G=require('./geometry.js'),W=require('./weave.js');
let count=0,same=0;
function recurse(ss){
 if(ss.length){
  const r=M.resolve(ss);
  assert(r&&r.title&&r.text);count++;
  if(ss.every((v,i)=>v.form===ss[0].form&&(!i||ss[i-1].el<v.el)))same++;
  for(const p of W.build(ss))for(const [x,y] of p.pts)assert(Math.hypot(x,y)<243);
 }
 if(ss.length<3)for(let el=0;el<5;el++)for(let form=0;form<3;form++)
  if(!ss.some(s=>s.el===el))recurse([...ss,{el,form}]);
}
recurse([]);assert.equal(count,1815);assert.equal(same,75);
assert.equal(new Set(Object.values(M.book).flatMap(row=>row.slice(0,3))).size,75);
const r=new M.Ritual();assert(r.add(1,0));r.open();assert(!r.add(2,1,{}));assert(!r.add(1,1));
assert.equal(M.resolve(r.spells).title,'生机');assert(r.add(2,2));assert(!r.add(0,2));assert(r.add(3,2));
assert.equal(r.seal().title,'光合');assert(!r.active);
for(let i=0;i<9;i++)for(const density of [0,1,2])for(const spread of [0,.5,1])for(const shape of [0,.5,1]){
 const paths=W.simple({...G.preset(i),shape,spread,density});
 for(const p of paths)for(const [x,y] of p.pts)assert(Math.hypot(x,y)<=240);
}
console.log('PASS 75 titles / 1815 sequences / cap, duplicate, seal / 243 geometry configurations');
const {readShape,elementPose,TwoFists}=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/core.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'input.js'),'utf8')+'\n;({readShape,elementPose,TwoFists})',{performance});
for(const [i,state] of ['1111','1100','0001','1000','0000'].entries())assert.equal(elementPose({state,thumb:i===4 ? .53 : .96}),i);
assert.equal(elementPose({state:'0000',thumb:1.05}),-1,'extended thumb must not select earth');
assert.equal(elementPose({state:'0001',thumb:.54}),-1,'pinky without thumb must not select water');
const fist=(x,y=260)=>({state:'0000',pos:{x,y},xy:Array.from({length:21},(_,i)=>({x,y:y+i*5}))});
const latch=new TwoFists();let events=0;
for(let i=0;i<80;i++)if(latch.step(fist(195),fist(i<10||i>=35&&i<45?384:275),i*60))events++;
assert.equal(events,2);
console.log('PASS five pose codes and two-fist hold / release / repeat');
const arr=(n,fn)=>Array.from({length:n},(_,j)=>fn(j/(n-1)));
let seed=37;const noise=()=>((seed=seed*16807%2147483647)/2147483647-.5)*5;
for(let shape=0;shape<3;shape++){
 let ok=0;
 for(let i=0;i<100;i++){
  const a=i/7,f=1+i%3,dir=i%2?-1:1;
  const point=v=>[Math.cos(v)*117,Math.sin(v)*103];
  const pts=arr(24+8*f,t=>{
   const m=t*5,b=Math.floor(m),s=m-b,step=dir*Math.PI*.8;
   const [x,y]=point(a+b*step),[X,Y]=point(a+(b+1)*step);
   const [u,v]=shape===0?[(t-.5)*241*Math.cos(a),(t-.5)*241*Math.sin(a)]:shape===1?point(a+t*2*Math.PI):[x+(X-x)*s,y+(Y-y)*s];
   return {x:u+240+noise(),y:v+180+noise()};
  });
  if(readShape(pts,420)===shape)ok++;
 }
 console.log('Synthetic',shape,ok,'/ 100');assert(ok>=95);
}
