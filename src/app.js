const view=$('view'),ctx=view.getContext('2d'),video=document.querySelector('video');
const buffer=document.createElement('canvas'),bg=buffer.getContext('2d',{alpha:false});
const backdrop=sky(view.width,view.height);
const forms={line:['星轨','M3 12h18'],pillar:['棱镜','M12 3v18'],ring:['涟漪','M12 3a9 9 0 1 0 .01 0']};

let el='fire',glyph='line',scene=null,ink=[],drawing=false,notice='',expires=0;
let live=false,loading=false,run=0,detector,tracker,stream,hands={},frame=0,fps=0,lastVideo=-1,busy=false,lastSeen='',lastSuccess=0;
const caster=new Casting(onCast,config());
const say=(s,ms=2500)=>{notice=s;expires=performance.now()+ms};
function setText(id,v){if($(id).textContent!==v)$(id).textContent=v}
function palette(){
 document.documentElement.style.setProperty('--accent',tones[el][0]);
 document.querySelectorAll('[data-element]').forEach(b=>{
  b.style.setProperty('--hue',tones[b.dataset.element][0]);
  b.classList.toggle('chosen',b.dataset.element===el&&(!live||caster.stable!==U||caster.lock!==U));
  b.disabled=live;
 });
 document.querySelectorAll('[data-form]').forEach(b=>{
  const f=b.dataset.form;
  b.classList.toggle('chosen',f===glyph&&(!live||!!scene));b.disabled=live;
  const c=b.querySelector('canvas'),g=c.getContext('2d');g.clearRect(0,0,144,144);
  sigil(g,72,72,61,el,f,0,false);
 });
}
function preview(){
 scene={el,glyph,x:view.width/2,y:view.height*.465,r:view.height*.323,start:performance.now()-500,preview:true};
 palette();log('demo',{el,glyph});
}
document.querySelectorAll('[data-element]').forEach(b=>b.onclick=()=>{el=b.dataset.element;preview()});
for(const f of glyphs){
 const b=document.createElement('button');b.dataset.form=f;
 b.innerHTML=`<canvas width="144" height="144"></canvas><span><b>${forms[f][0]}</b><small>${label[f]}</small></span><svg viewBox="0 0 24 24"><path d="${forms[f][1]}"/></svg>`;
 b.onclick=()=>{glyph=f;preview()};$('runes').append(b);
}
function cast(result){
 if(result.pred===U){say(result.reason,3000);scene=null;palette();return}
 glyph=result.pred;el=result.lock;
 const b=result.f.box,w=view.width,h=view.height;
 const r=clamp(b.size*.63,h*.20,Math.min(w,h)*.34);
 scene={x:clamp(b.x,r*1.12,w-r*1.12),y:clamp(b.y,r*1.12,h-r*1.12),r,el,glyph,start:performance.now()};
 say('施法成功 · '+label[el]+'系 '+label[glyph],1700);palette();
}
function onCast(type,d){
 log(type,d);
 if(type==='pose'){if(caster.lock===U)el=d.pred;palette()}
 if(type==='start'){el=d.lock;scene=null;expires=0;palette()}
 if(type==='finish'){
  cast(d);
  if(trial?.task==='combo')commit({pose:d.lock,glyph:d.pred,baselineGlyph:d.base,baselinePose:trial.baseStart||U,reason:d.reason,recognitionMs:d.ms,points:d.points,features:d.f});
 }
 if(type==='start'&&trial?.task==='combo')trial.baseStart=d.base;
 if(type==='cancel'){
  say(d.reason);
  if(trial?.task==='combo')commit({pose:d.lock,points:d.points,reason:d.reason});
 }
}
function cursor(e){
 const r=view.getBoundingClientRect(),s=Math.min(r.width/view.width,r.height/view.height);
 return {x:(e.clientX-r.left-r.width/2)/s+view.width/2,y:(e.clientY-r.top-r.height/2)/s+view.height/2,t:performance.now()};
}
view.onpointerdown=e=>{
 if(live||loading||e.button!==0||!e.isPrimary)return;
 view.setPointerCapture(e.pointerId);drawing=true;ink=[cursor(e)];scene=null;expires=0;
};
view.onpointermove=e=>{if(drawing&&e.isPrimary&&ink.length<3000)ink.push(cursor(e))};
view.onpointerup=e=>{
 if(!drawing||!e.isPrimary)return;
 ink.push(cursor(e));drawing=false;
 const d={...recognize(ink,Math.min(view.width,view.height),config().win),lock:el,points:ink};
 log('mouse',d);cast(d);ink=[];
};
view.onpointercancel=()=>{drawing=false;ink=[]};
function guide(){
 if(!live)return drawing?'绘制中 · 松开鼠标完成施法':'按住鼠标绘制横线、竖线或圆形';
 if(caster.state==='drawing')return hands.Right?'绘制中 · 分开右手两指施法':'请将右手移回画面';
 if(!hands.Left)return '请举起左手，做出握拳、张掌或剪刀手';
 if(caster.stable===U)return '保持左手手势，等待元素亮起';
 if(!hands.Right)return '请举起右手，先张开再捏合';
 if(!caster.armed)return '请先分开右手拇指与食指';
 return '右手捏合起笔，画完后松开';
}
let previousDraw=0;
function animate(now){
 requestAnimationFrame(animate);
 if(now-previousDraw<1000/45||!$('logs').hidden||document.hidden)return;
 previousDraw=now;
 const w=view.width,h=view.height;
 if(live&&video.readyState>=2){
  ctx.save();ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(video,0,0,w,h);ctx.restore();
  ctx.fillStyle='#070a202e';ctx.fillRect(0,0,w,h);
  if($('bones').checked)Object.values(hands).forEach(hand=>skeleton(ctx,hand));
 }else ctx.drawImage(backdrop,0,0,w,h);
 if(scene){
  const age=(now-scene.start)/1000;
  if(live&&age>4){scene=null;palette()}
  else{
   ctx.save();ctx.globalAlpha=live?clamp(4-age,0,1):1;
   sigil(ctx,scene.x,scene.y,scene.r*(1-Math.exp(-Math.max(0,age)*9)*.72),scene.el,scene.glyph,now/1000);
   ctx.restore();
  }
 }
 const path=live?caster.stroke:ink;
 if(path.length){
  ctx.save();ctx.shadowBlur=12;ctx.strokeStyle=ctx.shadowColor=tones[el][0];ctx.lineWidth=4;
  ctx.lineCap=ctx.lineJoin='round';
  const pts=smooth(path,caster.options.win);strokePath(ctx,pts.map(p=>[p.x,p.y]));
  ctx.fillStyle='#fff';star(ctx,pts.at(-1).x,pts.at(-1).y,13);ctx.restore();
 }
 const tip=now<expires?notice:guide();
 setText('hint',tip);
 setText('spell',scene?`${label[scene.el]}系 · ${forms[scene.glyph][0]}`:live&&caster.stable===U&&caster.lock===U?'等待手势':label[el]+'系 · '+(path.length?'绘制中':'待施法'));
}
function dimensions(w,h){
 view.width=w;view.height=h;
 $('stage').style.aspectRatio=String(w/h);
}
function cameraUI(){
 $('stage').classList.toggle('live',live);
 $('cam').querySelector('span').textContent=loading?'取消启动':live?'关闭摄像头':'开启摄像头';
 $('mode').textContent=loading?'正在启动':live?'摄像头识别':'鼠标练习';
 $('guide').textContent=live?'右手先张开，拇指与食指捏合起笔，松开两指施法。':'点击阵型预览，或在星空中按住鼠标左键绘制，松开即可施法。';
 $('fps').hidden=$('readings').hidden=!live;
 $('device').disabled=$('resolution').disabled=live||loading;
 palette();
}
function stop(msg){
 run++;live=false;loading=false;busy=false;abortTrial('摄像头已关闭，当前试次取消');
 detector?.close();detector=null;stream?.getTracks().forEach(a=>a.stop());video.srcObject=null;
 hands={};caster.reset();dimensions(1120,800);drawing=false;ink=[];preview();cameraUI();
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
  dimensions(buffer.width,buffer.height);
  tracker=new Tracker();caster.reset();caster.options=config();frame=fps=0;lastVideo=-1;lastSeen='';lastSuccess=performance.now();
  live=true;loading=false;scene=null;drawing=false;ink=[];expires=0;
  cameraUI();log('camera',{state:'就绪',...config(),height:buffer.height});
  let windowStart=performance.now(),count=0;
  const tick=async()=>{
   if(token!==run||!live)return;
   requestAnimationFrame(tick);
   if(busy||video.readyState<2||lastVideo===video.currentTime)return;
   busy=true;lastVideo=video.currentTime;
   const t=performance.now(),w=view.width,h=view.height;
   try{
    bg.setTransform(-1,0,0,1,w,0);bg.drawImage(video,0,0,w,h);
    const bitmap=await createImageBitmap(buffer);
    if(token!==run){bitmap.close();return}
    const result=await detector.detect(bitmap,t);if(token!==run)return;
    hands=tracker.step(result.hands,t,w,h,$('swap').checked);
    const before=caster.stable;
    caster.step(hands,t,Math.min(w,h));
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
    const found=Object.values(hands),ids=found.map(a=>a.role+' #'+a.id).sort().join(' ');
    if(lastSeen!==ids){log('tracking',ids||'未检测到双手');lastSeen=ids}
    const common={session,run,frame,ms:t,width:w,height:h,inferenceMs:ms,pipelineMs:now-t,fps,state:caster.state};
    frames.push(found.length?found.map(a=>({...common,id:a.id,role:a.role,modelSide:a.modelSide,score:a.score,cx:a.box[0],cy:a.box[1],w:a.box[2],h:a.box[3],gesture:a.pred,baseline:a.base,pinch:a.pinch})):[common]);
    if(frames.length>30000)frames.shift();
    setText('fps',`${fps||'—'} FPS · ${ms.toFixed(0)} ms`);
    setText('readings',`左手　${hands.Left?poseName[hands.Left.pred]+' '+hands.Left.state:'未入镜'}　　右手捏合比　${hands.Right?.pinch.toFixed(2)||'—'}　　状态　${caster.state}　　帧 #${frame}`);
    collect(hands,t,ms,fps);
   }catch(e){if(token===run)failure(e)}
   finally{if(token===run)busy=false}
  };
  tick();
 }catch(e){if(token===run)failure(e)}
}
$('cam').onclick=openCamera;
$('help').onclick=()=>$('manual').showModal();$('options').onclick=()=>$('prefs').showModal();
document.querySelectorAll('dialog .x').forEach(b=>b.onclick=()=>b.parentElement.close());
$('reset').onclick=()=>{ink=[];drawing=false;scene=null;expires=0;caster.cancel('手动重置');palette()};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{toast('当前窗口不支持全屏')}};
$('shot').onclick=()=>view.toBlob(b=>download('魔法阵-'+Date.now()+'.png',b,'image/png'));
for(const id of ['pinch','win','swap','device','resolution']){
 $(id).onchange=()=>{
  abortTrial('参数改变，取消本次采集');caster.cancel('参数改变');caster.options=config();
  if(id==='swap'&&tracker)tracker.slots={};
  log('config',config());palette();
 };
}
for(const b of document.querySelectorAll('nav button')){
 b.onclick=()=>{
  const p=b.dataset.page;
  if(p!=='lab'&&trial)abortTrial('离开实验室，本次采集取消');
  for(const n of document.querySelectorAll('nav button'))n.classList.toggle('active',n===b);
  $('workspace').hidden=p==='logs';$('studio').hidden=p!=='studio';$('lab').hidden=p!=='lab';$('logs').hidden=p!=='logs';
  if(p==='logs'){$('records').replaceChildren();events.slice(-300).forEach(addEventLine)}
 };
}
setInterval(()=>{
 const now=performance.now();checkTrial(now);
 if(live&&now-lastSuccess>850&&Object.keys(hands).length){
  hands={};caster.cancel('推理停顿');palette();
 }
},150);
window.addEventListener('pagehide',()=>{if(live||loading)stop()});
log('init',{version:'1.0',session,offline:true});preview();requestAnimationFrame(animate);
