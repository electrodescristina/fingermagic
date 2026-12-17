const view=$('view'),ctx=view.getContext('2d'),video=document.querySelector('video');
const buffer=document.createElement('canvas'),bg=buffer.getContext('2d',{alpha:false});
const backdrop=sky(1400,1000);
const forms={line:'日轮',pillar:'星芒',ring:'月华',free:'织梦'};
const elEffect={fire:'火 · 每击额外伤害',water:'水 · 延缓敌人蓄力',bolt:'雷 · 命中恢复体力'};
let el='fire',glyph='line',scene=null,ink=[],drawing=false,notice='',expires=0;
let live=false,loading=false,run=0,detector,tracker,stream,hands={},frame=0,fps=0,lastVideo=-1,busy=false,lastSeen='',lastSuccess=0;
let page='studio',clock=0,paused=false,examples=true,gestureStart=null,latched=false,gestureID=null,lastPoseTime=0;
let formations=[],fightMarks=[],labMarks=[],audioCtx=null,pointerElement='fire',serial=0;
const caster=new Casting(onCast,config());
const boss=new TrialBoss(battleEvent);
const say=(s,ms=2500)=>{notice=s;expires=performance.now()+ms};
const interactive=()=>!paused&&!document.querySelector('dialog[open]')&&page!=='logs'&&(page!=='battle'||boss.phase==='active');
const marks=()=>page==='battle'?fightMarks:page==='lab'?labMarks:formations;
function setText(id,v){if($(id).textContent!==v)$(id).textContent=v}
function unlock(){
 if(!$('sound').checked)return;
 try{audioCtx??=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{})}catch{}
}
function note(freq,duration=.38,amp=.08,delay=0,type='sine'){
 if(!audioCtx||!$('sound').checked)return;
 const a=audioCtx,o=a.createOscillator(),g=a.createGain(),t=a.currentTime+delay;
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);
 g.gain.exponentialRampToValueAtTime(amp,t+.017);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+duration+.05);
}
function sound(e,combo){
 const root={fire:220,water:293.66,bolt:329.63}[e];
 note(root,.54);note(root*1.5,.67,.045,.06);if(combo)note(root*2,.79,.045,.13);
}
document.addEventListener('pointerdown',unlock);
$('sound').onchange=()=>{unlock();note(392)};
function palette(){
 document.documentElement.style.setProperty('--accent',tones[el][0]);
 document.querySelectorAll('[data-element]').forEach(b=>{
  b.style.setProperty('--hue',tones[b.dataset.element][0]);
  b.classList.toggle('chosen',b.dataset.element===el&&(!live||caster.stable!==U||caster.lock!==U));
  b.disabled=live;
 });
 document.querySelectorAll('[data-form]').forEach(b=>{
  const f=b.dataset.form;
  b.classList.toggle('chosen',f===glyph);b.disabled=live;
  const c=b.querySelector('canvas');
  if(c.dataset.rendered===el)return;
  c.dataset.rendered=el;
  const g=c.getContext('2d');g.clearRect(0,0,144,144);sigil(g,72,72,63,el,f,0,false);
 });
 setText('amount',examples?'示例':formations.length+' / 12');
 setText('battleNote',elEffect[el]+'。不同属性相交额外造成 12 点伤害。金条代表体力，停手可恢复。');
}
function preview(){
 const {width:w,height:h}=view;
 examples=true;
 scene={el,glyph,x:w*.49,y:h*.448,r:h*.312,start:clock-1,preview:true};
 palette();
}
function choose(k){
 if(live||loading)return;
 el=k;if(examples)preview();else palette();
}
document.querySelectorAll('[data-element]').forEach(b=>b.onclick=()=>choose(b.dataset.element));
for(const f of glyphs){
 const b=document.createElement('button');b.dataset.form=f;
 b.innerHTML=`<canvas width="144" height="144"></canvas><span><b>${forms[f]}</b><small>${label[f]}</small></span>`;
 b.title='试放'+forms[f];
 b.onclick=()=>{
  if(!interactive()||live)return;
  const i=formations.length%6;
  const x=view.width*[.5,.242,.764,.34,.655,.51][i],y=view.height*[.45,.58,.365,.235,.687,.47][i];
  glyph=f;examples=false;
  const s={id:++serial,el,glyph,x,y,r:view.height*(i===0?.30:.171),start:clock,spin:1,n:petals(el,f)};
  place(s);log('demo',{el,glyph});
 };
 $('runes').append(b);
}
$('petal').oninput=()=>{$('petalOut').textContent=$('petal').value};
$('petal').onchange=()=>{
 const s=formations.at(-1);if(!s)return;
 s.n=+$('petal').value;
 if(s.source)s.shape=layer(s.el,s.glyph,1,s.n,weave(s.source.points,s.source.box,s.n));
 log('board',{action:'reshape',id:s.id,n:s.n});say('重绘上一阵 · '+s.n+' 瓣',1100);
};
function touches(a,b){return a.el!==b.el&&Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r}
function place(s,points=[]){
 const list=marks(),other=list.filter(b=>touches(b,s)).at(-1);
 if(page==='battle'&&!boss.attack(s,points,view.width,view.height,!!other))return;
 if(page==='battle')s.strike=points;
 list.push(s);if(list.length>(page==='studio'?12:page==='battle'?6:1))list.shift();
 scene=s;sound(s.el,other);
 log('circle',{page,id:s.id,element:s.el,form:s.glyph,n:s.n,cx:s.x,cy:s.y,diameter:2*s.r,w:view.width,h:view.height,spin:s.spin});
 if(other)log('resonate',{page,ids:[other.id,s.id],elements:[other.el,s.el]});
 if(page!=='battle')say((other?'双阵共鸣 · ':'')+forms[s.glyph]+'　直径 '+Math.round(2*s.r)+' px',1450);
 palette();
}
function cast(result){
 let form=result.pred;
 let box=result.f.box,points=result.points;
 if(page==='lab'&&live&&box){
  const sx=view.width/buffer.width,sy=view.height/buffer.height;
  points=points.map(q=>({...q,x:q.x*sx,y:q.y*sy}));box=bounds(points);
 }
 if(form===U&&page==='studio'&&$('thread').checked&&box&&box.size>=.065*Math.min(view.width,view.height)&&points.length>=4)form='free';
 if(form===U){say(result.reason,2200);return}
 glyph=form;el=result.lock;examples=false;
 const first=points[0],last=points.at(-1);
 const n=form==='free'?+$('petal').value:petals(el,form);
 const direction=points.slice(1).reduce((sum,q,i)=>sum+(points[i].x-box.x)*(q.y-box.y)-(q.x-box.x)*(points[i].y-box.y),0);
 const spin=(form==='line'?last.x-first.x:form==='pillar'?last.y-first.y:direction)<0?-1:1;
 const angle=form==='pillar'||form==='line'?Math.atan2(last.y-first.y,last.x-first.x):Math.atan2(first.y-box.y,first.x-box.x);
 const s={id:++serial,x:box.x,y:box.y,r:box.size/2,el,glyph,n,spin,start:clock,angle,
  shape:form==='free'?layer(el,form,1,n,weave(points,box,n)):null,
  source:form==='free'?{points,box}:null};
 place(s,points);
}
function onCast(type,d){
 log(type,d);
 if(type==='pose'){if(caster.lock===U)el=d.pred;palette()}
 if(type==='start'){el=d.lock;if(page==='studio')examples=false;expires=0;palette()}
 if(type==='finish'){
  cast(d);
  if(trial?.task==='combo')commit({pose:d.lock,glyph:d.pred,baselineGlyph:d.base,baselinePose:trial.baseStart||U,reason:d.reason,recognitionMs:d.ms,points:d.points,features:d.f});
 }
 if(type==='start'&&trial?.task==='combo')trial.baseStart=d.base;
 if(type==='cancel'){
  say(d.reason);if(trial?.task==='combo')commit({pose:d.lock,points:d.points,reason:d.reason});
 }
}
function cursor(e){
 const r=view.getBoundingClientRect(),s=Math.min(r.width/view.width,r.height/view.height);
 return {x:(e.clientX-r.left-r.width/2)/s+view.width/2,y:(e.clientY-r.top-r.height/2)/s+view.height/2,t:performance.now()};
}
view.onpointerdown=e=>{
 if(!interactive()||live||loading||e.button!==0||!e.isPrimary)return;
 const p=cursor(e);
 if(p.x<0||p.x>view.width||p.y<0||p.y>view.height)return;
 view.setPointerCapture(e.pointerId);drawing=true;ink=[p];pointerElement=el;
 if(page==='studio'){examples=false;palette()}
 expires=0;
};
view.onpointermove=e=>{if(drawing&&e.isPrimary&&ink.length<1800)ink.push(cursor(e))};
view.onpointerup=e=>{
 if(!drawing||!e.isPrimary)return;
 ink.push(cursor(e));drawing=false;
 // Very fast mouse strokes can arrive as only down/up; interpolate between measured samples.
 if(ink.length<4&&dist(ink[0],ink.at(-1))>12)ink=resample(ink,6);
 const d={...recognize(ink,Math.min(view.width,view.height),config().win),lock:pointerElement,points:ink};
 log('mouse',d);if(interactive())cast(d);ink=[];
};
view.onpointercancel=()=>{drawing=false;ink=[]};
function interrupt(){
 drawing=false;ink=[];caster.reset();gestureStart=null;$('castProgress').hidden=true;
}
function pause(force=!paused){
 if(page==='lab'||page==='logs')return;
 paused=force;interrupt();$('freeze').classList.toggle('on',paused);
 $('freeze').textContent=paused?'▷':'Ⅱ';expires=0;
 log('board',{page,paused});note(paused?196:392,.25);
}
function editBoard(action){
 if(page!=='studio')return;
 interrupt();examples=false;
 if(action==='undo')formations.pop();else formations=[];
 scene=formations.at(-1)||null;palette();
 say(action==='undo'?'已撤回上一阵':'阵列已清空',950);
 log('board',{page,action,count:formations.length});
}
function checkHold(r,t){
 const id=$('holdPose').value;
 const isV=r?.pred==='bolt'||(r?.state==='1100'&&r.pinch>.56);
 const matches=id==='bolt'?isV:id==='point'&&r?.state==='1000';
 if(!r||!matches||page==='lab'||page==='logs'||document.querySelector('dialog[open]')){
  if(!r?t-lastPoseTime>350:t-lastPoseTime>180){latched=false;gestureStart=null}
  $('castProgress').hidden=true;return false;
 }
 if(r.id!==gestureID||t-lastPoseTime>400){gestureStart=null;latched=false}
 gestureID=r.id;lastPoseTime=t;
 if(latched)return true;
 gestureStart??=t;
 $('castProgress').hidden=false;$('castProgress').style.width=clamp((t-gestureStart)/7,0,100)+'%';
 if(t-gestureStart>=700){
  latched=true;gestureStart=null;$('castProgress').hidden=true;
  const action=page==='battle'?'pause':$('holdAction').value;
  log('hold',{pose:id,action});if(action==='pause')pause();else editBoard(action);
  return true;
 }
 return false;
}
$('freeze').onclick=()=>pause();$('back').onclick=()=>editBoard('undo');$('reset').onclick=()=>editBoard('clear');
document.addEventListener('keydown',e=>{
 if(e.repeat||document.querySelector('dialog[open]')||/SELECT|TEXTAREA/.test(e.target.tagName)||e.target.type==='number')return;
 if(e.code==='Space'){e.preventDefault();pause()}
 if(e.code==='KeyZ')editBoard('undo');
 if(['1','2','3'].includes(e.key))choose(poses[+e.key-1]);
});
function guide(){
 if(paused)return '空格或再次做停止手势继续';
 if(!live){
  if(page==='battle')return '鼠标拖画 · 1 火 / 2 水 / 3 雷 · 空格暂停';
  return drawing?'松开鼠标成阵':'拖动画线、画圆或随手画曲线';
 }
 if(caster.state==='drawing')return hands.Right?'绘制中 · 分开右手两指施法':'请将右手移回画面';
 if(!hands.Left)return '举起左手，做出握拳、张掌或剪刀手';
 if(caster.stable===U)return '保持左手手势，等待元素亮起';
 if(!hands.Right)return '请举起右手，先张开再捏合';
 if(!caster.armed)return '请先分开右手拇指与食指';
 return '右手捏合起笔，画完后松开';
}
function battleEvent(kind,text,extra={}){
 log('battle',{kind,text,...extra,foe:boss.foe.name,hp:boss.hp,life:boss.health,t:boss.time});
 say(text,1400);
 if(kind==='受击')note(73,.45,.12,0,'triangle');
 if(kind==='胜利'){[293,370,440,587].forEach((q,i)=>note(q,.7,.07,i*.1))}
 if(['胜利','败北'].includes(kind)){setTimeout(()=>{if(page==='battle'&&boss.phase!=='active')syncBattle()},380)}
}
function syncBattle(){
 const active=boss.phase==='active',won=boss.phase==='won',lost=boss.phase==='lost',complete=boss.phase==='complete';
 $('challenge').hidden=page!=='battle'||active;$('caption').hidden=page==='battle'&&!active;
 $('difficulty').disabled=active;
 setText('chapter',boss.foe.tag);setText('bossName',complete?'长夜已尽':won?'守关者已倒下':lost?'余火熄灭':boss.foe.name);
 setText('intro',complete?'三位守关者已被击败，月光重归此境。':won?'恢复两点生命，前往下一座遗迹。':lost?'试试红色预警时画圆，再横斩追击。':boss.foe.desc);
 setText('fight',complete?'再次远征':won?'挑战下一关':lost?'重试本关':'进入试炼');
}
$('fight').onclick=()=>{
 boss.difficulty=+$('difficulty').value;fightMarks=[];pause(false);boss.start();syncBattle();
};
function ready(i){
 fightMarks=[];pause(false);boss.select(i);syncBattle();
}
$('retry').onclick=()=>ready(boss.index);$('newGame').onclick=()=>ready(0);
function connect(a,b,t){
 const length=Math.hypot(b.x-a.x,b.y-a.y);
 if(length<8)return;
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
 const grad=ctx.createLinearGradient(0,0,length,0);
 grad.addColorStop(0,tones[a.el][0]);grad.addColorStop(.5,'#fff8f2');grad.addColorStop(1,tones[b.el][0]);
 ctx.lineWidth=1.1;ctx.strokeStyle=grad;ctx.globalAlpha=.74;
 for(const k of [-1,1]){
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(length/2,Math.sin(t*1.39)*length*.13*k,length,0);ctx.stroke();
 }
 inkStar(ctx,length*(.5+.37*Math.sin(t*1.8)),0,5);ctx.restore();
}
function renderMarks(w,h){
 if(page==='battle')fightMarks=fightMarks.filter(s=>clock-s.start<5.2);
 const list=marks();
 if(page==='studio'&&examples&&!live){
  const other=poses.filter(k=>k!==el);
  sigil(ctx,w*.20,h*.604,h*.157,other[0],'ring',-clock);
  sigil(ctx,w*.797,h*.298,h*.191,other[1],'pillar',clock);
  sigil(ctx,w*.49,h*.448,h*.312,el,glyph,clock);
 }
 if($('links').checked)for(let i=1;i<list.length;i++){
  const neighbor=list.slice(0,i).reverse().find(a=>touches(a,list[i]));
  if(neighbor)connect(neighbor,list[i],clock);
 }
 for(const s of list){
  const age=Math.max(0,clock-s.start);
  ctx.save();
  ctx.globalAlpha=page==='battle'?clamp((5.2-age)*.66,0,.64):1;
  sigil(ctx,s.x,s.y,s.r*(1-.71*Math.exp(-age*11)),s.el,s.glyph,age,true,s.n,s.shape,s.spin,s.angle);
  ctx.restore();
  if(s.strike&&age<.46){
   ctx.save();ctx.globalAlpha=Math.max(0,1-age/.46);
   ctx.strokeStyle=tones[s.el][1];ctx.shadowColor=tones[s.el][0];ctx.shadowBlur=14;
   ctx.lineWidth=7*(1-age/.46);strokePath(ctx,s.strike.map(p=>[p.x,p.y]));
   ctx.lineWidth=1.4;
   for(let i=0;i<20;i++){
    const a=i*TAU/20,r=(.5+age*2)*s.r*(1+.18*Math.sin(i*31));
    strokePath(ctx,[[s.x+r*Math.cos(a),s.y+r*Math.sin(a)],[s.x+(r+16)*Math.cos(a),s.y+(r+16)*Math.sin(a)]]);
   }
   ctx.restore();
  }
 }
}
let previousDraw=0,lastTime=0;
function animate(now){
 requestAnimationFrame(animate);
 if(now-previousDraw<1000/50||!$('logs').hidden||document.hidden)return;
 previousDraw=now;
 const dt=lastTime?Math.min(.2,(now-lastTime)/1000):0;lastTime=now;
 const battle=page==='battle',w=view.width,h=view.height;
 if(!paused&&!document.querySelector('dialog[open]')){
  clock+=dt;
  if(battle){
   const was=boss.warning;boss.tick(dt);
   if(!was&&boss.warning){note(174,.55,.08);note(220,.48,.05,.17)}
  }
 }
 if(battle)paintArena(ctx,boss,w,h,clock);
 else ctx.drawImage(backdrop,0,0,w,h);
 if(live&&video.readyState>=2){
  if($('showVideo').checked){
   ctx.save();ctx.globalAlpha=battle?.18:.68;ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(video,0,0,w,h);ctx.restore();
  }
  if($('bones').checked)Object.values(hands).forEach(hand=>skeleton(ctx,hand));
  if(hands.Right&&!paused){
   const q=hands.Right.xy[8];
   ctx.save();ctx.strokeStyle='#fff';ctx.lineWidth=2;arc(ctx,9,q.x,q.y);arc(ctx,3,q.x,q.y);ctx.restore();
  }
 }
 renderMarks(w,h);
 if(battle)battleHUD(ctx,boss,w,h,clock);
 let path=live?caster.stroke:ink;
 if(page==='lab'&&live)path=path.map(q=>({...q,x:q.x*w/buffer.width,y:q.y*h/buffer.height}));
 if(path.length){
  const pts=smooth(path,caster.options.win);
  if(page==='studio'&&$('thread').checked&&pts.length>2)liveWeave(ctx,pts,+$('petal').value,tones[el][0]);
  ctx.save();ctx.shadowBlur=10;ctx.strokeStyle=ctx.shadowColor=tones[el][0];ctx.lineWidth=3;
  ctx.lineCap=ctx.lineJoin='round';
  strokePath(ctx,pts.map(p=>[p.x,p.y]));inkStar(ctx,pts.at(-1).x,pts.at(-1).y,9);ctx.restore();
 }
 setText('hint',now<expires?notice:guide());
 const last=marks().at(-1);
 setText('spell',paused?'时 停':battle?label[el]+'系 · '+(boss.shield?'破甲':'迎战'):path.length?label[el]+'系 · 绘制中':last?label[last.el]+'系 · '+forms[last.glyph]:examples&&page==='studio'?'星 轨 织 阵':live&&caster.stable===U?'等待手势':label[el]+'系 · 待施法');
}

function dimensions(w,h){
 const factor=w/view.width;
 for(const list of [formations,labMarks,fightMarks]){
  for(const a of list){a.x*=factor;a.y*=h/view.height;a.r*=Math.min(w,h)/Math.min(view.width,view.height)}
 }
 view.width=w;view.height=h;
 $('stage').style.aspectRatio=String(w/h);
}
function cameraUI(){
 $('stage').classList.toggle('live',live);
 $('cam').querySelector('span').textContent=loading?'取消启动':live?'关闭摄像头':'开启摄像头';
 $('mode').textContent=loading?'正在启动':live?'摄像头识别':'鼠标练习';
 $('guide').textContent=live?'右手捏合绘制，分开成阵。默认右手比 V 保持 0.7 秒暂停，设置里可修改。':'按住左键画线或曲线，松开成阵。点击上方图样试放。不同元素的阵相交会产生共鸣。';
 $('fps').hidden=$('readings').hidden=!live;
 $('device').disabled=$('resolution').disabled=live||loading;
 palette();
}
function stop(msg){
 if(page==='battle'&&boss.phase==='active'&&!paused)pause(true);
 run++;live=false;loading=false;busy=false;abortTrial('摄像头已关闭，当前试次取消');
 detector?.close();detector=null;stream?.getTracks().forEach(a=>a.stop());video.srcObject=null;
 hands={};caster.reset();dimensions(1400,1000);interrupt();cameraUI();
 log('camera',msg||'关闭');
}
function failure(e){
 const msg=({NotAllowedError:'未获得摄像头权限，请在浏览器和系统设置中允许访问',NotFoundError:'没有找到摄像头',NotReadableError:'摄像头被占用，请关闭其他相机程序'})[e.name]||('启动或推理失败，请检查 WebGL 并尝试 CPU。'+e.message);
 log('error',msg);stop();toast(msg);
}
async function openCamera(){
 if(live||loading){if(page==='battle'&&boss.phase==='active')pause(true);return stop()}
 if(page==='battle'&&boss.phase==='active')pause(true);
 const token=++run;loading=true;drawing=false;ink=[];cameraUI();
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('当前环境不支持摄像头，请用 Chrome 或 Edge 打开本地文件');
  const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720},frameRate:{ideal:30}},audio:false});
  if(token!==run){s.getTracks().forEach(q=>q.stop());return}
  stream=s;video.srcObject=s;
  s.getVideoTracks()[0].onended=()=>{if(token===run){stop('摄像头断开');toast('摄像头断开')}};
  await video.play();if(token!==run)return;
  const opts=config();
  detector=new Detector(opts.device);
  try{await detector.ready}catch(e){
   if(token!==run)return;
   if(opts.device!=='GPU')throw e;
   log('error','GPU 初始化失败，回退 CPU');detector.close();$('device').value='CPU';
   detector=new Detector('CPU');await detector.ready;
  }
  if(token!==run)return;
  buffer.width=opts.width;buffer.height=Math.round(opts.width*video.videoHeight/video.videoWidth);
  dimensions(1400,Math.round(1400*buffer.height/buffer.width));
  tracker=new Tracker();caster.reset();caster.options=config();frame=fps=0;lastVideo=-1;lastSeen='';lastSuccess=performance.now();
  live=true;loading=false;scene=null;drawing=false;ink=[];expires=0;
  cameraUI();log('camera',{state:'就绪',...config(),height:buffer.height});
  let windowStart=performance.now(),count=0;
  const tick=async()=>{
   if(token!==run||!live)return;
   requestAnimationFrame(tick);
   if(busy||video.readyState<2||lastVideo===video.currentTime)return;
   busy=true;lastVideo=video.currentTime;
   const t=performance.now(),w=buffer.width,h=buffer.height;
   try{
    bg.setTransform(-1,0,0,1,w,0);bg.drawImage(video,0,0,w,h);
    const bitmap=await createImageBitmap(buffer);
    if(token!==run){bitmap.close();return}
    const result=await detector.detect(bitmap,t);if(token!==run)return;
    const raw=tracker.step(result.hands,t,w,h,$('swap').checked);
    // The lab and exported detections stay in native inference pixels.
    const sx=view.width/w,sy=view.height/h;
    hands=Object.fromEntries(Object.entries(raw).map(([k,a])=>[k,{...a,xy:a.xy.map(q=>({x:q.x*sx,y:q.y*sy})),box:a.box.map((v,i)=>v*(i%2?sy:sx))}]));
    const held=checkHold(hands.Right,t);
    const before=caster.stable;
    if(!held&&interactive())caster.step(page==='lab'?raw:hands,t,page==='lab'?Math.min(w,h):Math.min(view.width,view.height));
    if(before!==caster.stable||caster.lock===U&&caster.stable!==U&&el!==caster.stable){
     if(caster.lock===U&&caster.stable!==U)el=caster.stable;
     palette();
    }
    const now=lastSuccess=performance.now(),ms=result.ms;
    frame++;count++;
    if(now-windowStart>=1000){
     fps=+(count*1000/(now-windowStart)).toFixed(1);count=0;windowStart=now;
     log('perf',{frame,fps,ms,pipelineMs:now-t});
    }
    const found=Object.values(raw),ids=found.map(a=>a.role+' #'+a.id).sort().join(' ');
    if(lastSeen!==ids){log('tracking',ids||'未检测到双手');lastSeen=ids}
    const common={session,run,frame,ms:t,width:w,height:h,inferenceMs:ms,pipelineMs:now-t,fps,state:caster.state};
    frames.push(found.length?found.map(a=>({...common,id:a.id,role:a.role,modelSide:a.modelSide,score:a.score,cx:a.box[0],cy:a.box[1],w:a.box[2],h:a.box[3],gesture:a.pred,baseline:a.base,pinch:a.pinch})):[common]);
    if(frames.length>30000)frames.shift();
    setText('fps',`${fps||'—'} FPS · ${ms.toFixed(0)} ms`);
    setText('readings',`左手　${hands.Left?poseName[hands.Left.pred]+' '+hands.Left.state:'未入镜'}　　右手捏合比　${hands.Right?.pinch.toFixed(2)||'—'}　　状态　${caster.state}　　帧 #${frame}`);
    collect(raw,t,ms,fps);
   }catch(e){if(token===run)failure(e)}
   finally{if(token===run)busy=false}
  };
  tick();
 }catch(e){if(token===run)failure(e)}
}
$('cam').onclick=openCamera;
$('help').onclick=()=>$('manual').showModal();$('options').onclick=()=>$('prefs').showModal();
document.querySelectorAll('dialog .x').forEach(b=>b.onclick=()=>b.parentElement.close());

$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{toast('当前窗口不支持全屏')}};
$('shot').onclick=()=>view.toBlob(b=>download('魔法阵-'+Date.now()+'.png',b,'image/png'));
for(const id of ['pinch','win','swap','device','resolution']){
 $(id).onchange=()=>{
  abortTrial('参数改变，取消本次采集');caster.cancel('参数改变');caster.options=config();
  if(id==='swap'&&tracker)tracker.slots={};
  log('config',config());palette();
 };
}
let studioPaused=false,battlePaused=false;
function go(p){
 if(page===p)return;
 if(page==='studio')studioPaused=paused;
 if(page==='battle')battlePaused=boss.phase==='active';
 if(p!=='lab'&&trial)abortTrial('离开实验室，本次采集取消');
 interrupt();page=p;lastTime=0;expires=0;paused=false;latched=false;
 if(page==='battle')pause(battlePaused);if(page==='studio')pause(studioPaused);
 for(const n of document.querySelectorAll('nav button'))n.classList.toggle('active',n.dataset.page===p);
 $('workspace').hidden=p==='logs';$('studio').hidden=p!=='studio'&&p!=='battle';
 $('lab').hidden=p!=='lab';$('logs').hidden=p!=='logs';
 $('freeControls').hidden=p!=='studio';$('combat').hidden=p!=='battle';
 $('back').hidden=$('reset').hidden=p!=='studio';$('freeze').hidden=p==='lab';
 $('stage').classList.toggle('fighting',p==='battle');
 if(p==='logs'){$('records').replaceChildren();events.slice(-300).forEach(addEventLine)}
 syncBattle();palette();
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>go(b.dataset.page);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&page==='battle'&&boss.phase==='active')pause(true);
 lastTime=0;
});
setInterval(()=>{
 const now=performance.now();checkTrial(now);
 if(live&&now-lastSuccess>850&&Object.keys(hands).length){
  hands={};caster.cancel('推理停顿');gestureStart=null;$('castProgress').hidden=true;palette();
 }
},150);
window.addEventListener('pagehide',()=>{if(live||loading)stop()});
log('init',{version:'2.0',session,offline:true});dimensions(1400,1000);preview();requestAnimationFrame(animate);
