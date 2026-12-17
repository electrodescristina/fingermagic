async sources=>{
 const ims={},stat=[],frames=[];
 const photo=new Detector('CPU','IMAGE');await photo.ready;
 for(const [name,src] of Object.entries(sources)){
  const im=ims[name]=new Image();im.src=src;await im.decode();
  const truth={fist:'fire',victory:'bolt',left_hands:'water',right_hands:'water'}[name]||U;
  const {hands,ms}=await photo.detect(await createImageBitmap(im),0);
  const expect=name.includes('hands')?2:1;
  for(let i=0;i<Math.max(expect,hands.length);i++){
   const h=hands[i]?handInfo(hands[i],im.width,im.height):{base:'miss',pred:'miss'};
   stat.push({name,truth:i<expect?truth:'none',base:h.base,pred:h.pred,ms,state:h.state,bends:h.bends,flat:h.flat,thumb:h.thumb});
  }
 }
 photo.close();
 const track=new Tracker(),run=new Detector();await run.ready;
 const cv=document.createElement('canvas');cv.width=640;cv.height=400;const ctx=cv.getContext('2d');
 for(let i=0;i<72;i++){
  const t=i*50,gt=[];
  ctx.fillStyle='white';ctx.fillRect(0,0,640,400);
  for(let j=0;j<2;j++){
   if(j===1&&i>=34&&i<=37)continue;
   const phase=i/71*2*Math.PI;
   const x=320+(j?1:-1)*(148+57*Math.cos(phase)),y=194+(j?1:-1)*39*Math.sin(phase);
   const s=.67+.09*Math.sin(phase+j);
   // Manual source boxes: x=[59,339] and x=[381,661], y=[5,354] to wrist crease.
   const cx=j?521:199;
   ctx.drawImage(ims[j?'right_hands':'left_hands'],cx-158,0,316,382,x-158*s,y-180*s,316*s,382*s);
   gt.push({role:j?'Right':'Left',box:[x,y,280*s,350*s]});
  }
  const {hands,ms}=await run.detect(await createImageBitmap(cv),t+1);
  const pred=Object.values(track.step(hands,t,640,400)).map(({id,box,role,side})=>({id,box,role,side}));
  frames.push({i,t,gt,pred,ms});
 }
 run.close();
 return {static:stat,frames};
}
