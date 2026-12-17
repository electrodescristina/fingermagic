const view=$('view'),ctx=view.getContext('2d'),video=document.querySelector('video');
const buffer=document.createElement('canvas'),bg=buffer.getContext('2d',{alpha:false});
const backdrop=sky(1400,1000);
const forms={line:'日轮',pillar:'星芒',ring:'月华',free:'织梦'};
let el='fire',glyph='line',scene=null,ink=[],drawing=false,notice='',expires=0;
let live=false,loading=false,run=0,detector,tracker,stream,hands={},frame=0,fps=0,lastVideo=-1,busy=false,lastSeen='',lastSuccess=0;
let page='studio',clock=0,paused=false,examples=true,gestureStart=null,latched=false,gestureID=null,lastPoseTime=0;
let formations=[],labMarks=[],audioCtx=null,pointerElement='fire',serial=0;
const fixedMode=()=>page==='studio'&&$('fixed').checked;
const penName=()=>$('swap').checked?'左侧手':'右侧手';
const selectorName=()=>$('swap').checked?'右侧手':'左侧手';
const caster=new Casting(onCast,config());
const say=(s,ms=2500)=>{notice=s;expires=performance.now()+ms};
let calibration=null;
const interactive=()=>!calibration&&!paused&&!document.querySelector('dialog[open]')&&page!=='logs';
const marks=()=>page==='lab'?labMarks:formations;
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
  b.classList.toggle('chosen',b.dataset.element===el&&(!live||fixedMode()||caster.stable!==U||caster.lock!==U));
  b.disabled=live&&!fixedMode();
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
}
function preview(){
 const {width:w,height:h}=view;
 examples=true;
 scene={el,glyph,x:w*.49,y:h*.448,r:h*.312,start:clock-1,preview:true};
 palette();
}
function choose(k){
 if((live&&!fixedMode())||loading||caster.state==='drawing')return;
 el=k;if(live)caster.stable=k;if(examples)preview();else palette();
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
function place(s){
 const list=marks(),other=list.filter(b=>touches(b,s)).at(-1);
 s.life=+$('life').value;
 list.push(s);if(list.length>(page==='studio'?12:1))list.shift();
 scene=s;sound(s.el,other);
 log('circle',{page,id:s.id,life:s.life,element:s.el,form:s.glyph,n:s.n,cx:s.x,cy:s.y,diameter:2*s.r,w:view.width,h:view.height,spin:s.spin});
 if(other)log('resonate',{page,ids:[other.id,s.id],elements:[other.el,s.el]});
 say((other?'双阵共鸣 · ':'')+forms[s.glyph]+'　直径 '+Math.round(2*s.r)+' px',1450);
 palette();
}
function cast(result){
 let form=result.pred;
 let box=result.f.box,points=result.points,origin=result.f.tailStart;
 if(page==='lab'&&live&&box){
  const sx=view.width/buffer.width,sy=view.height/buffer.height;
  points=points.map(q=>({...q,x:q.x*sx,y:q.y*sy}));box={x:box.x*sx,y:box.y*sy,w:box.w*sx,h:box.h*sy,size:Math.max(box.w*sx,box.h*sy)};
  if(origin)origin={x:origin.x*sx,y:origin.y*sy};
 }
 if(form===U&&page==='studio'&&$('thread').checked&&box&&box.size>=.065*Math.min(view.width,view.height)&&points.length>=4)form='free';
 if(form===U){say(result.reason,2200);return}
 glyph=form;el=result.lock;examples=false;
 const first=origin||points[0],last=points.at(-1);
 const n=form==='free'?+$('petal').value:petals(el,form);
 const direction=points.slice(1).reduce((sum,q,i)=>sum+(points[i].x-box.x)*(q.y-box.y)-(q.x-box.x)*(points[i].y-box.y),0);
 const spin=(form==='line'?last.x-first.x:form==='pillar'?last.y-first.y:direction)<0?-1:1;
 const angle=form==='pillar'||form==='line'?Math.atan2(last.y-first.y,last.x-first.x):Math.atan2(first.y-box.y,first.x-box.x);
 const s={id:++serial,x:box.x,y:box.y,r:box.size/2,el,glyph,n,spin,start:clock,angle,
  shape:form==='free'?layer(el,form,1,n,weave(points,box,n)):null,
  source:form==='free'?{points,box}:null};
 place(s);
}
function onCast(type,d){
 log(type,d);
 if(type==='pose'){if(caster.lock===U)el=d.pred;palette()}
 if(type==='start'){el=d.lock;if(page==='studio')examples=false;expires=0;palette()}
 if(type==='finish'){
  cast(d);
  if(d.endReason==='lost')say('已按现有笔迹收笔 · '+forms[d.pred]+' · 分指后可再画',1900);
  if(trial?.task==='combo')commit({pose:d.lock,glyph:d.pred,baselineGlyph:d.base,baselinePose:trial.baseStart||U,reason:d.reason,recognitionMs:d.ms,endReason:d.endReason,points:d.points,features:d.f});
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
function endCalibration(message=''){
 calibration=null;$('calPanel').hidden=true;caster.reset();palette();
 if(message)toast(message);
}
$('calCancel').onclick=()=>endCalibration();
$('calibrate').onclick=()=>{
 if(!live||page!=='studio')return;
 if(paused)pause(false);
 interrupt();expires=0;latched=false;
 calibration={start:performance.now(),open:[],closed:[]};
 $('calPanel').hidden=false;
 setText('calHint',penName()+'分开拇指和食指');
 setText('calText','先保持张开，等待下一步提示');$('calTime').value=0;
};
function sampleCalibration(hand,t){
 const c=calibration;if(!c||t<c.start)return;
 const elapsed=t-c.start,closing=elapsed>=3000;
 const phaseTime=elapsed-(closing?3000:0);
 setText('calHint',penName()+(closing?'捏住拇指和食指':'分开拇指和食指'));
 setText('calText',hand?(phaseTime<1250?'准备':'保持不动')+' · '+Math.max(0,Math.ceil((3000-phaseTime)/1000))+' 秒':'请把'+penName()+'移入画面');
 $('calTime').value=phaseTime/3000;
 if(hand&&phaseTime>=1250&&phaseTime<3000)(closing?c.closed:c.open).push(hand.pinch);
 if(elapsed<6000)return;
 const threshold=calibrationThreshold(c.open,c.closed);
 log('calibrate',{hand:penName(),open:c.open.length,closed:c.closed.length,threshold});
 if(threshold==null)return endCalibration('两种姿势区分不够明显或样本太少，已保留原设置');
 const select=$('pinch');
 select.querySelector('[data-custom]')?.remove();
 const opt=new Option('个人校准 '+threshold.toFixed(2),String(threshold));
 opt.dataset.custom='1';select.add(opt);opt.selected=true;caster.options=config();
 endCalibration('已校准 · 起笔阈值 '+threshold.toFixed(2)+'，请先分开两指');
}
function interrupt(){
 if(calibration)endCalibration();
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
 if(calibration||caster.state==='drawing'||caster.first.length){
  gestureStart=null;$('castProgress').hidden=true;return false;
 }
 const id=$('holdPose').value;
 const isV=(r?.pred==='bolt'||r?.state==='1100')&&r.pinch>.53;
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
  const action=$('holdAction').value;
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
 if(paused)return '按空格继续，计时已暂停';
 if(!live)return drawing?'松开鼠标成阵':'按住左键，画横线、竖线或圆';
 const pen=penName();
 if(caster.state==='drawing'){
  if(caster.missing)return '请移回原处续画 · 超过半秒尝试收笔';
  if(caster.release)return '确认收笔中 · 保持分开';
  return '捏合绘制中 · 画完分开两指，稍停一下';
 }
 if(!fixedMode()&&caster.stable===U)return selectorName()+'握拳、张掌或比 V 选元素';
 if(!hands.Right)return '请举起'+pen+'，先张开再捏合';
 if(!caster.armed)return '请先分开'+pen+'拇指与食指';
 return pen+'捏合起笔，画完后松开';
}
function opacity(s){
 if(!s.life)return 1;
 const f=clamp((s.life-clock+s.start)/Math.min(2,s.life*.35),0,1);
 return f*f*(3-2*f);
}
function expire(list){
 for(let i=list.length-1;i>=0;i--){
  if(opacity(list[i])>0)continue;
  const [s]=list.splice(i,1);
  log('expire',{id:s.id,life:s.life});
  if(scene===s)scene=list.at(-1)||null;
 }
 if(page==='studio'&&!examples)setText('amount',list.length+' / 12');
}
function connect(a,b,t){
 const length=Math.hypot(b.x-a.x,b.y-a.y);
 if(length<8)return;
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
 const grad=ctx.createLinearGradient(0,0,length,0);
 grad.addColorStop(0,tones[a.el][0]);grad.addColorStop(.5,'#fff8f2');grad.addColorStop(1,tones[b.el][0]);
 ctx.lineWidth=1.1;ctx.strokeStyle=grad;ctx.globalAlpha=.74*Math.min(opacity(a),opacity(b));
 for(const k of [-1,1]){
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(length/2,Math.sin(t*1.39)*length*.13*k,length,0);ctx.stroke();
 }
 inkStar(ctx,length*(.5+.37*Math.sin(t*1.8)),0,5);ctx.restore();
}
function renderMarks(w,h){
 const list=marks();expire(list);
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
  ctx.globalAlpha=opacity(s);
  sigil(ctx,s.x,s.y,s.r*(1-.71*Math.exp(-age*11)),s.el,s.glyph,age,true,s.n,s.shape,s.spin,s.angle);
  ctx.restore();
 }
}
let previousDraw=0,lastTime=0;
function animate(now){
 requestAnimationFrame(animate);
 if(now-previousDraw<1000/50||!$('logs').hidden||document.hidden)return;
 previousDraw=now;
 const dt=lastTime?Math.min(.2,(now-lastTime)/1000):0;lastTime=now;
 const w=view.width,h=view.height;
 if(!paused&&!calibration&&!document.querySelector('dialog[open]'))clock+=dt;
 ctx.drawImage(backdrop,0,0,w,h);
 if(live&&video.readyState>=2){
  if($('showVideo').checked){
   ctx.save();ctx.globalAlpha=.68;ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(video,0,0,w,h);ctx.restore();
  }
  if($('bones').checked)Object.values(hands).forEach(hand=>skeleton(ctx,hand));
  if(hands.Right&&!paused){
   const q=hands.Right.xy[8];
   ctx.save();ctx.strokeStyle='#fff';ctx.lineWidth=2;arc(ctx,9,q.x,q.y);arc(ctx,3,q.x,q.y);ctx.restore();
  }
 }
 renderMarks(w,h);

 let path=live?caster.stroke:ink;
 if(page==='lab'&&live)path=path.map(q=>({...q,x:q.x*w/buffer.width,y:q.y*h/buffer.height}));
 if(path.length){
  const pts=smooth(path,caster.options.win);
  ctx.save();ctx.shadowBlur=10;ctx.strokeStyle=ctx.shadowColor=tones[el][0];ctx.lineWidth=3;
  ctx.lineCap=ctx.lineJoin='round';
  strokePath(ctx,pts.map(p=>[p.x,p.y]));inkStar(ctx,pts.at(-1).x,pts.at(-1).y,9);ctx.restore();
 }
 setText('hint',now<expires?notice:guide());
 const last=marks().at(-1);
 setText('spell',paused?'时 停':path.length?label[el]+'系 · 绘制中':last?label[last.el]+'系 · '+forms[last.glyph]:examples&&page==='studio'?'星 轨 织 阵':live&&!fixedMode()&&caster.stable===U?'等待手势':label[el]+'系 · 待施法');
}

function dimensions(w,h){
 const factor=w/view.width;
 for(const list of [formations,labMarks]){
  for(const a of list){a.x*=factor;a.y*=h/view.height;a.r*=Math.min(w,h)/Math.min(view.width,view.height)}
 }
 view.width=w;view.height=h;
 $('stage').style.aspectRatio=String(w/h);
}
function cameraUI(){
 $('stage').classList.toggle('live',live);
 $('cam').querySelector('span').textContent=loading?'取消启动':live?'关闭摄像头':'开启摄像头';
 $('mode').textContent=loading?'正在启动':live?'摄像头识别':'鼠标练习';
 const hand=penName();
 const action={pause:'暂停或继续',undo:'撤回上一阵',clear:'清空全部阵'}[$('holdAction').value];
 const pose={bolt:'比 V',point:'只伸食指',off:''}[$('holdPose').value];
 const input=fixedMode()?'点选元素，单手绘制。':selectorName()+'选元素。';
 $('guide').textContent=live?input+hand+'捏合画线，分开收笔。'+(pose?hand+pose+' 0.7 秒可'+action+'。':'停止手势已关。'):'按住左键画，松开成阵。异色阵相交会产生连线。开启自由织纹后也能画曲线。';
 $('fixedRow').hidden=!live;
 $('fps').hidden=$('readings').hidden=!live;
 $('device').disabled=$('resolution').disabled=live||loading;
 palette();
}
function stop(msg){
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
 if(live||loading)return stop();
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
  live=true;loading=false;scene=null;examples=false;drawing=false;ink=[];expires=0;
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
    const raw=tracker.step(result.hands,t,w,h,false,$('swap').checked?'left':'right');
    // The lab and exported detections stay in native inference pixels.
    const sx=view.width/w,sy=view.height/h;
    hands=Object.fromEntries(Object.entries(raw).map(([k,a])=>[k,{...a,xy:a.xy.map(q=>({x:q.x*sx,y:q.y*sy})),box:a.box.map((v,i)=>v*(i%2?sy:sx))}]));
    const held=!!calibration||checkHold(hands.Right,t);
    if(calibration)sampleCalibration(hands.Right,t);
    const before=caster.stable;
    if(!held&&interactive())caster.step(page==='lab'?raw:hands,t,page==='lab'?Math.min(w,h):Math.min(view.width,view.height),fixedMode()?el:U);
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
    const common={session,run,frame,ms:t,width:w,height:h,inferenceMs:ms,pipelineMs:now-t,fps,state:caster.state,stable:caster.stable,lock:caster.lock,pen:penName(),armed:caster.armed,
     pendingMs:caster.release?t-caster.release.t:0,lost:caster.missing,recovered:caster.recovered,points:caster.stroke.length,
     fixed:fixedMode(),page,calibrating:!!calibration,paused,threshold:caster.options.pinch};
    frames.push(found.length?found.map(a=>({...common,id:a.id,role:a.role,modelSide:a.modelSide,score:a.score,cx:a.box[0],cy:a.box[1],w:a.box[2],h:a.box[3],gesture:a.pred,baseline:a.base,pinch:a.pinch,tipX:a.xy[8].x,tipY:a.xy[8].y,pattern:a.state})):[common]);
    if(frames.length>30000)frames.shift();
    setText('fps',`${fps||'—'} FPS · ${ms.toFixed(0)} ms`);
    const ratio=hands.Right?.pinch.toFixed(2)||'—';
    const status=paused?'暂停':caster.missing?'等待重连':caster.release?'确认收笔':caster.state==='drawing'?'绘制中':caster.armed?'可起笔':'等待张开';
    setText('readings',(fixedMode()?'固定':selectorName()+'选系')+' · '+label[caster.lock===U?caster.stable:caster.lock]+'　　'+penName()+'捏合比 '+ratio+'　　'+status+'　　'+caster.stroke.length+' 点');
    collect(raw,t,ms,fps);
   }catch(e){if(token===run)failure(e)}
   finally{if(token===run)busy=false}
  };
  tick();
 }catch(e){if(token===run)failure(e)}
}
$('cam').onclick=openCamera;
for(const [trigger,dialog] of [['help','manual'],['options','prefs']]){
 $(trigger).onclick=()=>{
  if(calibration)endCalibration();
  if(caster.state==='drawing')caster.cancel('打开面板，取消当前笔迹');
  $(dialog).showModal();
 };
}
document.querySelectorAll('dialog .x').forEach(b=>b.onclick=()=>b.parentElement.close());

$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{toast('当前窗口不支持全屏')}};
$('shot').onclick=()=>view.toBlob(b=>download('魔法阵-'+Date.now()+'.png',b,'image/png'));
for(const id of ['pinch','win','swap','device','resolution','fixed']){
 $(id).onchange=()=>{
  abortTrial('参数改变，取消本次采集');caster.cancel('参数改变');caster.options=config();
  if(calibration)endCalibration();
  if(id==='swap'){
   if(tracker)tracker.slots={};
   if($('pinch').selectedOptions[0]?.dataset.custom){$('pinch').value='0.32';caster.options=config()}
   $('pinch').querySelector('[data-custom]')?.remove();
  }
  log('config',{...config(),fixed:fixedMode()});cameraUI();
 };
}
for(const id of ['holdPose','holdAction','life'])$(id).onchange=()=>{
 log('config',{[id]:$(id).value});cameraUI();
};
let studioPaused=false;
function go(p){
 if(page===p)return;
 if(page==='studio')studioPaused=paused;
 if(p!=='lab'&&trial)abortTrial('离开实验室，本次采集取消');
 interrupt();page=p;lastTime=0;expires=0;paused=false;latched=false;
 if(page==='studio')pause(studioPaused);
 for(const n of document.querySelectorAll('nav button'))n.classList.toggle('active',n.dataset.page===p);
 $('workspace').hidden=p==='logs';$('studio').hidden=p!=='studio';
 $('lab').hidden=p!=='lab';$('logs').hidden=p!=='logs';
 $('freeControls').hidden=p!=='studio';
 $('back').hidden=$('reset').hidden=p!=='studio';$('freeze').hidden=p==='lab';

 if(p==='logs'){$('records').replaceChildren();events.slice(-300).forEach(addEventLine)}
 cameraUI();
}
for(const b of document.querySelectorAll('nav button'))b.onclick=()=>go(b.dataset.page);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)interrupt();
 lastTime=0;
});
setInterval(()=>{
 const now=performance.now();checkTrial(now);
 if(live&&now-lastSuccess>850&&Object.keys(hands).length){
  hands={};caster.cancel('推理停顿');gestureStart=null;$('castProgress').hidden=true;palette();
 }
},150);
window.addEventListener('pagehide',()=>{if(live||loading)stop()});
log('init',{version:'2.1',session,offline:true});dimensions(1400,1000);preview();requestAnimationFrame(animate);
