// A separate stress set. Noise, point count, speed, shape and reporting gaps vary.
// These cases are artificial, not recorded participant trajectories.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const old=!!process.argv[2],core=fs.readFileSync(path.join(__dirname,'../../src/core.js'),'utf8');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'input.js'),'utf8');
const {readShape,Pen}=vm.runInNewContext(core+'\n'+src+'\n;({readShape,Pen:'+(old?'Casting':'Brush')+'})',{performance});
let seed=67831;
const rnd=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const jitter=()=>rnd()+rnd()+rnd()-1.5;
console.log('Fivefold',old?'02':'03','| synthetic stress set | seed',seed,'| no human data');
console.log('target: output line, circle, pentagram, rejected or no single complete stroke');
for(let shape=0;shape<3;shape++){
 const row=[0,0,0,0];
 for(let i=0;i<240;i++){
  const hz=14+20*rnd(),n=Math.round(19+40*rnd()),a=rnd()*6.283;
  const k=100+100*rnd(),noise=2+4*rnd(),turn=1.3+2*rnd(),r=k*(.03+.10*rnd());
  const aspect=.73+.44*rnd(),speed=.74+rnd()*.58;
  const omit=5+Math.round(rnd()*(n-10)),gap=i%4===0?2+Math.floor(rnd()*3):0;
  const results=[];
  const pen=new Pen((name,d)=>{if(name==='finish')results.push(readShape(d.points,420));if(name==='cancel')results.push(-1)},{pinch:.34,down:.34,up:.57});
  let t=0,last=[0,0];
  const feed=(ratio,xy=last)=>{
   last=xy;pen.step({Right:ratio==null?null:{id:2,pinch:ratio,xy:{8:{x:xy[0],y:xy[1]}}}},t+=1000/hz,420,'2');
  };
  for(let j=0;j<5;j++)feed(1,[200,160]);
  for(let j=0;j<=n;j++){
   const u=Math.pow(j/n,speed);
   let x,y;
   if(shape===0){
    const v=(u-.22)/.78;
    if(v<0){const b=(u/.22-1)*turn;x=r*Math.sin(b);y=r*(1-Math.cos(b))}
    else{x=k*v;y=k*.024*Math.sin(v*4.1)}
   }else if(shape===1){
    const b=2*Math.PI*u;x=k*.5*Math.cos(b);y=k*aspect*.5*Math.sin(b);
   }else{
    const f=u*5,v=Math.floor(f),m=f-v,step=4*Math.PI/5;
    const coord=fn=>k*.53*((1-m)*fn(v*step)+m*fn((v+1)*step));
    x=coord(Math.cos);y=aspect*coord(Math.sin);
   }
   const q=[240+x*Math.cos(a)-y*Math.sin(a)+jitter()*noise,210+x*Math.sin(a)+y*Math.cos(a)+jitter()*noise];
   feed(j>=omit&&j<omit+gap?null:.18+.13*jitter(),q);
  }
  for(let j=0;j<36;j++)feed(i%3===0?null:1);
  const v=results.length===1?results[0]:-1;
  row[v===-1?3:v]++;
 }
 console.log(['line','circle','star'][shape],row.join(' '),'| match',row[shape]+'/240');
}
