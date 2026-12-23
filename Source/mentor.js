// Spatial onboarding shares the ink glyphs, dust, guides and scene clock of
// the first-cast rite. Only real transform deltas and mode changes count.
const Mentor=(()=>{
 const order=['move','turn','scale','gap','weave','back','send'];
 const drill=['weave','back'];
 let switchOnly=false,observed='',stable='',sampleAt=0;
 const ice='#92ebff',gold='#ffdc96',lilac='#ddbeff';
 const bar=$('mentorBar'),stage=$('stage');
 let bySlider=false;
 let step='',visited=false,at=0,lastDevice='',q=null,base=null,marks=[],level=0,completeAt=null;
 let crossAt=-5,signalAt=-5,spread=0,lit=false,returning=false,skips=0,manualDevice='';
 const crossed=()=>time-crossAt<.41;
 const active=()=>!!step;
 const visible=()=>!Orbit.firing&&!Orbit.flying&&(active()||crossed())&&!rite.step&&!run&&!demoMode;
 const device=()=>cam.live?(config.single?'solo':'hands'):(manualDevice||(navigator.maxTouchPoints>0&&!matchMedia('(hover:hover)').matches?'touch':'mouse'));
 const anchor=target=>{
  q=target;base=q?.space?{...q.space}:null;level=0
 };
 function dissolve(){
  if(!motion&&marks.length){
   scatterInk(marks.slice(0,1));rite.fading.push({at:time-.14,marks,icons:[]})
  }
  marks=[]
 }
 function chrome(){
  bar.hidden=!step||Orbit.firing;
  stage.classList.toggle('learningOrbit',!!step);
  stage.classList.toggle('weaving',crossed());
  if(!step)return;
  const path=switchOnly?drill:order;
  const i=path.indexOf(step),done=step==='done';
  setText('lessonName',switchOnly?'交腕换境':'星引之契');
  setText('lessonCount',done?'✧':(i+1)+' / '+path.length);
  $('passLesson').hidden=done||switchOnly;setText('exitLesson',done?'回到星域':'结束引导');
  $('lessonTrack').innerHTML=path.map((k,j)=>'<i class="'+(done||j<i?'past':i===j?'here':'')+'"></i>').join('')
 }
 function enter(next,quiet=false){
  if(step)dissolve();
  step=next;at=time;observed=stable='';bySlider=false;completeAt=null;anchor(Orbit.focus);
  chrome();log('lesson',{step});
  if(!quiet)sound.note([523.25,587.33,659.25,783.99,880,987.77,1174.66,1318.51][Math.max(0,order.indexOf(step))],sound.now,.067,1.6,.09)
 }
 function start(quick=false){
  if(!Orbit.active||Orbit.firing)return;
  switchOnly=quick;visited=true;skips=0;lastDevice=device();enter(quick?'weave':'move',true);
  hideWhisper()
 }
 function end(){
  if(step)dissolve();
  step='';returning=false;completeAt=null;level=0;crossAt=-5;lit=false;
  q=base=null;setText('lessonVoice','');chrome()
 }
 function replay(quick=false){
  if(Orbit.flying||Orbit.firing||demoMode||run)return;
  wake();end();visited=true;
  if(viewMode)setImmersive(false);
  if(rite.step)leaveRite();
  if(!Orbit.active)Orbit.quick();
  if(!Orbit.active)return;
  Orbit.stop();Orbit.reset();
  if(!Orbit.focus){Orbit.recall();if(!Orbit.focus)Orbit.addStar()}
  if(Orbit.lessonState().adjust)$('finishStar').click();
  start(quick)
 }
 function switched(on){
  crossAt=-5;lit=false;stage.classList.remove('weaving');
  if(!on&&step==='weave'){enter('back',true);return}
  if(on&&step==='back'){enter(switchOnly?'done':'send',true);return}
  if(!on){end();return}
  if(!visited&&config.orbitLesson!==false)start()
 }
 function advance(skip=false){
  if(!step||Orbit.firing)return;
  if(skip)skips++;
  if(step==='back'&&skip){end();return}
  if(step==='weave'&&skip){enter('send');return}
  const idx=order.indexOf(step);
  if(idx===-1){end();return}
  enter(order[idx+1]||'done')
 }
 function observe(target,operation){
  if(!step||completeAt!=null||!target?.space||!Orbit.active)return;
  if(target!==q||!base){anchor(target);return}
  const m=target.space;
  let delta=0;
  if(step==='move'&&(operation==='move'||operation==='gap')){
   delta=Math.hypot((m.x-base.x)*W,(m.y-base.y)*H)/clamp(unit*.072,22,62)
  }else if(step==='turn'&&['turn','slider'].includes(operation)){
   const b=Rotor.read(base),d=Rotor.read(m);
   delta=2*Math.acos(clamp(Math.abs(b.reduce((n,x,i)=>n+x*d[i],0))))/.44
  }else if(step==='scale'&&['scale','slider'].includes(operation)){
   delta=Math.abs(Math.log(m.scale/base.scale))/.12
  }else if(step==='gap'&&['gap','wheel','slider'].includes(operation)){
   delta=Math.abs(m.gap-base.gap)/.24
  }else return;
  level=clamp(delta);
  if(level>=1){
   completeAt=time;bySlider=operation==='slider';
   sound.note(1174.66,sound.now,.055,1.25,.06);
   sound.note(1567.98,sound.now+.13,.035,1.32,.08)
  }
 }
 function launch(){
  if(step==='send'){returning=true;bar.hidden=true;dissolve()}
  else if(step)end()
 }
 function landed(){
  if(!returning)return;
  returning=false;Orbit.recall();enter('done')
 }
 function crossFeedback(action,p,l,r){
  if(step==='weave'||step==='back'){
   const open=h=>h.pinch>I.response(config).low+.025&&(h.v?h.v.filter(v=>v>.42).length>=3:h.pose===1);
   const view=!l&&!r?'none':!l||!r?'one':!open(l)||!open(r)?'folded':'both';
   if(view!==observed){observed=view;sampleAt=time}
   else if(time-sampleAt>.53)stable=view
  }
  if(action==='crossed'){
   if(!lit){sound.note(880,sound.now,.093,1.23,.058);signalAt=time}
   lit=true;crossAt=time;spread=p;stage.classList.add('weaving')
  }else{
   lit=false;crossAt=-5;stage.classList.remove('weaving')
  }
 }
 function tick(){
  if(!crossed()&&stage.classList.contains('weaving')){stage.classList.remove('weaving');lit=false}
  if(!step||returning||Orbit.firing)return;
  if(rite.step||demoMode||run||Orbit.flying||(!Orbit.active&&step!=='back')){end();return}
  if(viewMode)return;
  if(lastDevice!==device()){
   const from=lastDevice;lastDevice=device();
   if(!switchOnly&&(from==='mouse'||from==='touch')&&cam.live&&Orbit.active&&step!=='done')enter('move',true);
   else{anchor(Orbit.focus);at=time}
  }
  const m=Orbit.lessonState();
  if(m.cruise){end();return}
  if(Orbit.active&&Orbit.focus!==q)anchor(Orbit.focus);
  if(completeAt!=null&&time-completeAt>.66){
   if(bySlider&&m.adjust&&!$('orbitPanel').matches(':active'))$('finishStar').click();
   advance()
  }
  if(step==='done'&&time-at>5.1)end()
 }
 function words(){
  const m=Orbit.lessonState(),a=time-at,mode=device(),mobile=mode==='touch',hands=mode==='hands',solo=mode==='solo';
  const left=solo?'这只手':'左手',busy=m.grab||m.twirl;
  if(crossed())return ['交叉已亮，向两侧挥开','手掌张开，左手向左、右手向右','open'];
  if(!step)return ['','',''];
  if(step==='done'&&switchOnly)return ['换境自如','交叉，等金色 X 亮起，再向两侧挥开','done'];
  if(step==='done')return [skips?'星域任你探索':'星辰已听见你',skips?'问号里可以随时重温御阵引导':'星阵已经归来。试试让两道阵靠近吧','done'];
  if(!Orbit.focus&&step!=='back')return ['先唤一颗星','点下方「添阵」，再跟着星光练习','empty'];
  if(completeAt!=null)return [['星辰随你而行','星盘已翻转','星环回应了你','层光已绽开'][order.indexOf(step)],hands?'很好，慢慢松开双手':'很好，松开，看看星阵的变化','ok'];
  if(step==='weave'||step==='back'){
   const to=step==='weave'?'绘制':'操纵';
   if(!cam.live&&switchOnly)return ['交叉，向两侧挥开','点「开启摄像头」跟练，或按 Q 体验换境','cross'];
   if(!hands)return [step==='weave'?'回到绘制':'重返星域','点上方「'+(step==='weave'?'返回绘制':'操纵星阵')+'」'+(mobile?'':'，或按 Q'),'switch'];
   if(busy)return ['先松开两只手','张开双掌，露出手腕，再换境','release'];
   if(a>3){
    if(stable==='one')return ['只看见一只手','双腕交叉，两掌稍微错开，让指尖和手腕都入镜','cross'];
    if(stable==='none')return ['让双手一起入镜','张掌朝向镜头，胸前交叉手腕，等金色 X 亮起','cross'];
    if(stable==='folded')return ['打开两只手掌','手指放松伸直，手腕在胸前交叉，指尖斜向两侧','cross']
   }
   return [step==='weave'?'手腕交叉成 X':'再交叉一次，回到星域',
    a>7?'掌心朝镜头，指尖斜向两侧，交叉略停。也可按 Q':'双掌朝向镜头，交叉略停，金色 X 亮起后挥开','cross']
  }
  if(step==='send'){
   if(!hands||!config.push)return ['发射群星','点下方「发射」，练习时星阵会自动归来','send'];
   if(busy)return ['先松开双手','双掌分开朝向镜头，在胸前停一拍','release'];
   if(m.charge>.075)return ['继续向前推送','蓄力 '+Math.round(m.charge*100)+'%　·　放下手可取消','send'];
   return ['从胸前，推向星海',a>8?'保持掌心朝前，两手一起靠近镜头。也可点「发射」':'双掌分开，胸前停一拍再向前推。星阵会自动归来','send']
  }
  if(step==='move'){
   if(m.grab)return ['捏住别松，向旁边移','让星阵跟着手掌走一小段','drag'];
   if(m.twirl)return ['换到左手','先松开右手，再用左手指向星阵','aim'];
   if(hands||solo){
    if(!m.hasL)return [solo?'抬起一只手':'抬起你的'+left,'分开拇指与食指，让指尖的光点出现','aim'];
    if(!m.opened)return ['先把两指分开',left+'拇指和食指张开，光点会再次出现','aim'];
    if(m.lit)return ['星辰已亮，轻轻捏住',left+'拇指与食指捏合，保持捏住并移动','pinch'];
    return ['让光点落进星阵','移动'+left+'食指，把光点带到发亮的阵纹上','aim']
   }
   return ['牵住一颗星',mobile?'用手指拖动星阵，或点「开启摄像头」跟练':'按住星阵拖动　·　想用双手，点左下角「开启摄像头」','drag']
  }
  if(step==='turn'){
   if(hands){
    if(m.grab)return ['先松开左手','等星阵停稳，接下来只用右手','release'];
    if(m.twirl)return ['转动星盘','保持右手捏合，上下或左右移动手掌','turn'];
    return ['只用右手，翻转星盘',!m.openR?'左手放松。右手先分开拇指和食指':'右手捏住两指，上下或左右移动','turn']
   }
   return ['翻转星盘',solo?'点「精调」，滑动「翻转」或「侧转」':mobile?'在星阵旁的空白处滑动，翻到背面看看':'按住鼠标右键拖动，或在空白处拖动','turn']
  }
  if(step==='scale'){
   if(hands){
    if(m.twirl)return ['先松开右手','接下来，从左手捏住一道阵开始','release'];
    if(m.two)return ['让星环舒展','保持双手捏合，向两侧拉开或靠拢','scale'];
    return m.grab?['右手也捏住','左手别松，右手先张指再捏合，两手拉开','scale']:['先用左手捏住星阵','左手食指对准星阵，捏合后保持不动','pinch']
   }
   return ['让星环舒展',mobile?'两指按住星阵，向外拉开或向内合拢':'点下方「精调」，滑动「大小」','scale']
  }
  if(hands){
   if(m.two)return ['左手别松，张开右掌','把右掌朝向镜头，在原处停一拍','gap'];
   if(!m.grab)return ['左手先牵住星阵','先松开右手，再用左手对准星阵捏住','pinch'];
   return m.layer?['提起右掌，拉开层光','左手继续捏住，右手上提或下压','gap']:['让右掌朝向镜头','左手继续捏住，右手五指张开，略停片刻','gap']
  }
  return ['拉开四层光纹',mobile||solo?'点下方「精调」，滑动「层距」':'按住 Shift 滚动滚轮，或用「精调」里的层距','gap']
 }
 $('passLesson').onclick=()=>advance(true);
 $('exitLesson').onclick=()=>{end();hint()};
 arena.addEventListener('pointerdown',ev=>{manualDevice=ev.pointerType==='touch'?'touch':'mouse'});
 // Retain each phrase as a sampled texture so it can dissolve into the
 // same warm particles used when the novice first lights the fire rune.
 const spark=(c,x,y,s,col)=>{mist(c,x,y,s*2.4,s*2.4,col,.41);gleam(c,x,y,s,col,.96)};
 function arrow(c,x,y,dx,dy,col,a,dotted=true){
  const length=Math.hypot(dx,dy);
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));c.strokeStyle=col;c.lineWidth=1.6;c.lineCap='round';
  if(dotted)c.setLineDash([3,6]);c.beginPath();c.moveTo(0,0);c.lineTo(length,0);c.stroke();c.setLineDash([]);
  c.beginPath();c.moveTo(length-7,-5);c.lineTo(length,0);c.lineTo(length-7,5);c.stroke();
  spark(c,a*length,0,6,col);c.restore()
 }
 function diagram(c,cx,cy,d,kind,t){
  const cycle=t%4.36;
  const u=kind==='cross'?(motion?0:softRise((cycle-1.52)/1.36)*(1-softRise((cycle-3.72)/.6))):motion?.82:softRise((t%3.32-.74)/1.48);
  const on=kind==='open',tint=on?gold:ice;
  c.save();c.translate(cx,cy);
  if(kind==='cross'||on){
   const spreadOut=on?Math.max(spread,.10+.86*softRise((time-signalAt)/.91)):u;
   if(kind==='cross'&&cycle>3.41&&!motion)c.globalAlpha*=.15+.85*(1-softRise((cycle-3.41)/.30)+softRise((cycle-4.04)/.32));
   // The forearms stay on the player's side. Opposite hands pass above
   // them, with the wrists lit at the actual crossing, then sweep apart.
   for(const sign of [-1,1]){
    const col=sign===-1?ice:gold,theta=sign*mix(-.62,.20,spreadOut);
    const x=sign*d*mix(-.64,1.44,spreadOut),y=-d*(.54-.23*spreadOut+.09*sin(PI*spreadOut));
    const wristX=x-Math.sin(theta)*d*.30,wristY=y+Math.cos(theta)*d*.31;
    const elbowX=sign*d*.71,elbowY=d*.66;
    for(const w of [7,1.9]){
     c.strokeStyle=col+(w>3?'37':'df');c.lineWidth=w;c.beginPath();
     c.moveTo(elbowX,elbowY);c.lineTo(wristX,wristY);c.stroke()
    }
    c.save();c.translate(x,y);c.rotate(theta);oracleHand(c,0,0,d,2,col,sign<0,false);c.restore();
    arrow(c,sign*d*.62,d*.11,sign*d*1.01,-d*.13,col,u)
   }
   c.save();c.rotate(.7854);c.lineWidth=on?3:1.65;c.strokeStyle=on?'#fff1b6':'#e7fcff';
   for(let i=0;i<2;i++){c.beginPath();c.moveTo(-d*.228,0);c.lineTo(d*.228,0);c.stroke();c.rotate(PI/2)}
   c.restore();spark(c,0,0,d*(on?.176:.09),tint)
  }else if(kind==='send'||kind==='scale'||kind==='gap'){
   for(const sign of [-1,1]){
    const col=sign<0?ice:gold,send=kind==='send',scale=kind==='scale';
    const x=sign*d*(scale?.47+u*.57:.66),y=!send&&!scale&&sign>0?d*(.29-u*.65):0;
    oracleHand(c,x,y,d*(send?.71+u*.40:.83),send||(!scale&&sign>0)?2:3,col,sign<0,false);
    if(scale)arrow(c,sign*d*.34,d*.40,sign*d*.82,0,col,u);
    if(kind==='gap'&&sign>0)arrow(c,d*1.19,d*.44,0,-d*.99,col,u)
   }
   if(kind==='send'){c.save();c.strokeStyle=gold;c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,d*(.85+u*.46),d*(.37+u*.35),0,0,TAU);c.stroke();c.restore()}
  }else if(kind==='turn'){
   oracleHand(c,(u-.5)*d*.99,0,d*.83,3,gold,false,false);
   arrow(c,-d*.74,d*.32,1.45*d,0,gold,u)
  }else{
   const n=kind==='drag'?u-.5:0;
   oracleHand(c,n*d,0,d*.89,['drag','pinch'].includes(kind)?3:2,ice,true,false);
   if(kind==='drag')arrow(c,-d*.78,d*.39,d*1.59,0,ice,u)
  }
  c.restore()
 }
 function paint(c){
  if(!visible()||viewMode)return;
  const [title,sub,icon]=words(),age=time-at,mob=W<=720&&H>W,short=H<545&&!mob;
  const x=W*.5,t=motion?1.77:time,wide=icon==='cross'||icon==='open',duo=wide||['send','scale','gap'].includes(icon);
  const u=motion?.65:(t*.56)%1,phase=motion?1.42:time-at;
  const state=Orbit.lessonState();
  const handMode=device()==='hands'||device()==='solo';
  const bottom=Orbit.active?$('orbitBar').getBoundingClientRect().top:H-(short?43:mob?64:78);
  const Y=bottom-(mob?67:short?48:77),showDemo=(handMode||wide)&&!['ok','done','switch','empty'].includes(icon);
  const strength=motion||crossed()?1:softRise((age+.03)/1.14);
  const width=mob?W*.935:W*.80;
  const fs=Math.floor(Math.min((mob?W*.82:W*.65)/(title.length*1.115),short?22:mob?28:clamp(unit*.049,29,46)));
  const ss=Math.min(short?13:mob?14:clamp(unit*.023,15,21),Math.floor(width/(sub.length*1.085)));
  const pic=phrase(title,fs,true),under=phrase(sub,Math.max(11,ss),false);
  const tint=wide?gold:step==='turn'?lilac:ice;
  const z=motion?0:sin(time*1.35)*1.4;
  const ink=Y+z,sy=ink+fs*.78+Math.max(11,ss)*.72;
  const op=(.50+.46*strength);
  c.save();
  if(q&&q.space&&['move','scale','gap'].includes(step)&&!wide&&!state.grab&&!state.drag&&completeAt==null&&!state.adjust){
   const model=Field.pose(state.lit||q),p=Cosmos.project(model);
   const pt=p.point(0,0,.43*Cosmos.span(model));
   const tx=clamp(pt.x,42,W-42),ty=clamp(pt.y,73,H*.64);
   const rad=clamp(unit*.053,20,44)+6*sin(u*TAU);
   c.save();c.strokeStyle=state.lit?'#fff6b9':'#e0feff';c.lineWidth=1.8;c.shadowColor=ice;c.shadowBlur=10;
   c.beginPath();c.arc(tx,ty,rad,0,TAU);c.setLineDash([2,6]);c.stroke();c.setLineDash([]);
   for(let j=0;j<4;j++){
    const th=j*PI*.5+t*.48;spark(c,tx+rad*cos(th),ty+rad*sin(th),6,gold)
   }
   c.restore();
   if(icon==='drag'&&!state.lit)arrow(c,tx+rad,ty,Math.min(unit*.12,W-tx-rad-10),0,'#ffedb7',u)
  }
  if(showDemo){
   const big=wide||icon==='send';
   const d=big?clamp(unit*.15,54,122):clamp(unit*.116,48,91);
   const center=big||mob;
   const dx=center?x:Math.min(W-d*1.38,x+Math.max(Math.max(pic.w,under.w)*.5+d*(duo?1.45:.96),W*.23));
   const y=big?H*(mob?.46:.435):mob?ink-79:dx<x+under.w*.5+d*(duo?1.35:.92)?ink-d*.79:ink-4;
   c.save();c.globalAlpha=.92;diagram(c,dx,y,d,icon,phase);c.restore();
   if(wide&&crossed()){
    const f=clamp((time-signalAt)/1.05);
    if(!motion)mist(c,x,y,d*1.09,d*.83,gold,.42*(1-f))
   }
  }
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=op;
  mist(c,x,ink,pic.w*.9,fs*1.24,tint,.095);
  for(let j=0;j<17;j++){
   const a=(t*.16+j*.618)%1;
   const r=(pic.w*.5+18+(j%5)*7);
   gleam(c,x+(j%2?1:-1)*r,ink+(a-.5)*fs*2,2.8+j%3,tint,sin(a*PI)*.87)
  }
  c.restore();
  const limited=mob?.93*W:W*.91;
  marks=[{pic,x,y:ink,scale:Math.min(1,limited/pic.w),alpha:op*.86,col:tint,brush:true},
         {pic:under,x,y:sy,scale:Math.min(1,limited/under.w),alpha:op,col:'#9dcbff',brush:false}];
  for(const m of marks)afterglow(c,m,m.alpha);
  if(level>0&&level<1&&!wide){
   const r=clamp(unit*.098,46,84),y=sy+ss;
   c.strokeStyle=gold;c.lineWidth=1;c.beginPath();c.moveTo(x-r,y);c.lineTo(x-r+2*r*level,y);c.stroke();
   spark(c,x-r+2*r*level,y,4,gold)
  }
  c.restore();
  setText('lessonVoice',title+'。'+sub)
 }
 return {switched,launch,landed,crossFeedback,tick,paint,replay,end,anchor,observe,
  rearm:()=>{visited=false},get step(){return step},get visible(){return visible()},
  get canPush(){return !step||step==='send'},get armed(){return crossed()},
  opacity(obj){
   if(!visible()||viewMode)return 1;
   if(crossed()||['weave','back','send'].includes(step))return .26;
   if(!step||step==='done')return 1;
   return (obj===Orbit.focus||obj===Orbit.lessonState().lit) ? .91 : .49
  }}
})();
