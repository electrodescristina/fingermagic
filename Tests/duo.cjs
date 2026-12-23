// Reproducible post-inference scenarios. No recordings or user measurements.
const A=require('node:assert/strict'),I=require('../Source/input.js');
for(const hz of [12,20,30,60]){
 const dt=1000/hz;
 function run(type,settings={}){
  const detector=new I.Conductor(),events=[];
  for(let i=0;i<hz*2.2;i++){
   const t=i*dt,u=Math.min(1,Math.max(0,(t-440)/382));
   const close=['clap','pinch','blocked','disabled','low','missing'].includes(type);
   const spread=close?.42-(type==='low'?.21:.346)*u:.41;
   function hand(index){
    let palm=.207+.002*Math.sin(i*13);
    if(['push','shallow','one','off','occluded','fist','blink'].includes(type)){
     if(!index||type!=='one')palm*=1+u*(type==='shallow'?.22:.58);
     if(type==='occluded'&&u>.34&&u<.92&&index)return null;
     if(type==='blink'&&u!==.5)palm=.207
    }
    return {palm,pos:{x:.5+(index?.5:-.5)*spread,y:.39},facing:index?.78:-.78,id:index+1,
      pinch:type==='pinch'?.13:1.04,v:type==='fist'?[0,0,0,0]:[1,1,1,1]}
   }
   const ev=detector.step(hand(0),type==='missing'?null:hand(1),t,16/9,settings,type==='blocked',true);
   if(ev==='push'||ev==='sweep')events.push(ev)
  }
  return events
 }
 A.deepEqual(run('clap'),[]);A.deepEqual(run('push'),['push']);
 for(const type of ['pinch','blocked','shallow','one','fist','missing','occluded','blink','low'])A.deepEqual(run(type),[],type+' '+hz);
 A.deepEqual(run('off',{push:false}),[]);
 console.log('PASS',hz,'Hz ignore clap, long push, no repeat, pinch/scale, guard, short push, asymmetric motion, fist, missing, occlusion and opt-out')
}
const turn=new I.TurnOver();
const step=(v,t)=>turn.step({id:1,facing:v},t,72);
step(.63,0);step(.63,36);A.equal(step(-.36,70),'pending');A.equal(step(-.36,145),'pending');
A.equal(step(-.37,186),'cancel');A.equal(step(-.4,360),'held');
console.log('PASS tunable flip cancellation at default sensitivity with latch');
for(const hz of [12,20,30,60]){
 function measure(test,config={}){
  let t=0,dt=1000/hz;
  const detector=new I.Conductor(),out=[];
  function frame(a,mode){
   const hand=i=>({palm:.185,pos:{x:.5+(i?1:-1)*a,y:.4},facing:i?.76:-.76,
    v:[.92,.95,.98,.91],pinch:mode==='held'?.15:.9,id:i+1,side:i?'Right':'Left'});
   let l=hand(0),r=hand(1);
   if(mode==='fan'){
    for(const h of [l,r]){
     h.points=Array.from({length:21},()=>({x:h.pos.x,y:.4}));
     h.points[0].x=.5;h.points[9].x=h.pos.x;
    }
   }
   if(test==='swap'&&a<0){[l,r]=[r,l];l.id=1;r.id=2}
   if(mode==='missing'){l=null}
   if(mode==='rightOnly')l.pos.x=.48;
   const event=detector.step(l,r,t+=dt,16/9,config,test==='busy',true);
   if(event==='sweep'||event==='push')out.push(event)
  }
  const count=(ms,a,mode)=>{for(let i=0;i*dt<ms;i++)frame(a,mode)};
  count(310,.2);
  if(test==='slow'){count(4000,-.071);count(320,.255);return out}
  if(test==='meet'){count(250,.05);count(540,.24);return out}
  if(test==='pinch'){count(220,-.11,'held');count(370,.23);return out}
  if(test==='oneFrame'){frame(-.11);count(420,.23);return out}
  if(test==='fan')count(220,.075,'fan');else count(210,-.085);
  if(test==='stay')return out;
  if(test==='shortLoss'||test==='longLoss')count(test==='shortLoss'?148:860,.03,'missing');
  count(85,.035);
  count(490,.265,test==='oneArm'?'rightOnly':undefined);count(900,.24,test==='oneArm'?'rightOnly':undefined);
  return out
 }
 for(const test of ['meet','pinch','stay','oneFrame','busy','longLoss','oneArm'])A.deepEqual(measure(test),[],test+' '+hz);
 for(const test of ['clean','swap','shortLoss','fan','slow'])A.deepEqual(measure(test),['sweep'],test+' '+hz);
 A.deepEqual(measure('clean',{single:true}),[]);
 console.log('PASS',hz,'Hz X then sweep, fanned wrists, order reversal, four-second hold, short occlusion, stationary X, clap, pinch, single arm, lost pair and cooldown')
}
