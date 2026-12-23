// One captured frame at a time. All coordinates presented to the tracker have already been mirrored.
const turn=new I.TurnOver();
let cleared=false,needsOpen=false,turning=false;
function dropStroke(){
 pen.reset();vote.reset();manual=null;hover=null;config.fixed=false;
 cleared=true;needsOpen=cam.live;turning=false;
 for(const el of $('schools').children){
  el.classList.remove('selected');el.setAttribute('aria-pressed','false')
 }
 if(riteTeaching())enterRite('fire');else if(rite.step)leaveRite();
 removeIntro();wisp.castAt=-100;scoreUntil=0;
 caption('星光归寂',3);syncCameraUI();hint();
 sound.note(392,sound.now,.093,.71,.03,.54);
 log('cancel-input');toast('当前笔迹和选系已取消',1450)
}
const hands=new I.Hands(),vote=new I.Vote();
let lastHands={},lastChosenAt=-Infinity;
const pen=new I.Pen((type,d)=>{
 if(type==='begin'){begin(d.school);vote.reset()}
 if(type==='end'){
  log('release',{reason:d.reason});complete(d.pts.map(mapPoint),d.school,'camera');
  lastChosenAt=performance.now();
 }
 if(type==='cancel')reject('捏住后移动稍远一些，再松开');
});
const inputCanvas=S.cv(640,360),capture=inputCanvas.getContext('2d',{alpha:false});
const edges=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]];
function syncCameraUI(){
 setText('camText',cam.loading?'取消启动':cam.live?'关闭手势':'开启摄像头');
 $('camera').classList.toggle('live',cam.live);
 $('tracking').hidden=!cam.live;
 $('mirror').hidden=!config.show;
 $('auto').hidden=cleared;setText('auto',config.fixed?'恢复手势':'锁定'+E[school]+'系');
 $('flip').hidden=config.single;
 setText('solo',config.single?'切回双手':'单手模式');
}
function resetInput(){
 Orbit.reset();
 if(rite.step==='welcome'||Orbit.waiting)resetChoice();
 hands.reset();vote.reset();pen.reset();turn.reset();turning=false;lastHands={};
 lastChosenAt=-Infinity;
}
function switchHands(){
 if(config.single)config.single=false;else config.swap=!config.swap;
 resetInput();config.fixed=false;storeConfig();syncCameraUI();if(riteTeaching())beginRite();hint();
 toast((config.swap?'右':'左')+'边画笔，'+(config.swap?'左':'右')+'边选系');
}
function mirrorView(cv,group){
 const c=cv.getContext('2d'),w=cv.width,h=cv.height,k=w/inputCanvas.width;
 c.drawImage(inputCanvas,0,0,w,h);
 c.fillStyle='#06133230';c.fillRect(0,0,w,h);
 c.lineWidth=Math.max(1.4,2.4*k);c.lineJoin='round';
 if(!config.single){
  c.strokeStyle='#fff7';c.setLineDash([4,8]);c.beginPath();c.moveTo(w/2,0);c.lineTo(w/2,h);c.stroke();c.setLineDash([]);
 }
 for(const [r,v] of Object.entries(group)){
  const col=r==='pen'?'#83fffc':'#ffe094',p=v.points;
  c.strokeStyle=col;c.fillStyle=col;
  c.beginPath();for(const strand of edges)strand.forEach((n,i)=>{const q=p[n];c[i?'lineTo':'moveTo'](q.x*w,q.y*h)});
  c.globalAlpha=.78;c.stroke();c.globalAlpha=1;
  for(const n of [4,8,12,16,20]){
   c.beginPath();c.arc(p[n].x*w,p[n].y*h,3.1*k+1,0,TAU);c.fill()
  }
  if(Orbit.active?config.single||(r==='pen')!==config.swap:r==='pen'){
   c.strokeStyle=pen.state==='ink'?'#fff':'#94fffa';c.beginPath();c.arc(v.nib.x*w,v.nib.y*h,12*k,0,TAU);c.stroke();
  }
 }

 c.font='bold '+Math.round(16*w/384)+'px sans-serif';c.textBaseline='middle';
 function tag(label,x,col){c.fillStyle='#060d21bc';c.fillRect(x,7,53*k+19,28*k+11);c.fillStyle=col;c.fillText(label,x+6,k*14+13)}
 if(!config.single){
  const who=role=>Orbit.active?((role==='pen')!==config.swap?'牵引':'旋转'):rite.step==='welcome'?((role==='pen')!==config.swap?'选择':'右手'):role==='pen'?'画笔':'选系';
  const l=r=>group[r]?.pos.x<.5;
  const lx=group.pen&&group.select?(group.pen.pos.x<group.select.pos.x?'pen':'select'):null;
  const leftRole=lx||(group.pen?(l('pen')?'pen':'select'):group.select?(l('select')?'select':'pen'):config.swap?'select':'pen');
  const rightRole=leftRole==='pen'?'select':'pen';
  tag(who(leftRole),7,leftRole==='select'?'#ffe094':'#83fffc');
  tag(who(rightRole),w-53*k-26,rightRole==='pen'?'#83fffc':'#ffe094');
 }
}
function processHands(raw,t){
 const r=lastHands=hands.step(raw,t,cam.aspect||16/9,config);
 const h=r.pen,pick=config.single?h:r.select;
 if(fit)calibrateFrame(pick,h,t);
 else if(!paused&&!document.hidden&&Orbit.handle(r,t)){if(config.show)mirrorView($('mirror'),r);return}
 else if(paused&&studio)studioFrame(pick,h,t);

 else if(!paused&&!demoMode&&!run&&!document.hidden&&rite.step==='welcome'){
  const left=menuHand(r);
  chooseByHand(left,t);
  if(config.show)mirrorView($('mirror'),r);
  if(rite.step==='welcome'){
   setText('penInfo',!left?(config.single?'请抬手':'请抬左手'):!choice.open?'先分开两指':choice.press?'捏合中':choice.focus?'捏合确认':'移动食指');
   setText('selInfo',choice.focus==='trialWay'?'星轨试炼':choice.focus?'继续探索':'选择旅途');
   $('meterVal').style.width=(choice.press?100*clamp((t-choice.press.at)/(146-34*I.response(config).k)):choice.focus?100:0)+'%';
  }
  return
 }
 else if(!paused&&!demoMode&&!run?.pending&&!document.hidden){
  const right=config.single||config.swap?h:r.select;
  const status=config.flipCancel!==false?turn.step(right,t,config.flipSense):'pass';
  turning=status==='pending'||status==='edge';
  if(status==='cancel')dropStroke()
  else if(status==='pass'&&!(cleared&&config.flipCancel&&right&&right.facing<.20)){
   if(!manual){
    const canPick=!riteLocked()&&!config.fixed&&pen.state==='idle'&&!pen.down.length&&!pen.recover.length;
    const voting=canPick&&(!config.single||t-lastChosenAt>420);
    if(voting){
     const delay=I.response(config).delay;
     const e=vote.step(pick,t,cleared?Math.max(260,delay):delay);
     if(e>=0)elementChosen(e);
     if(e>=0&&(e!==school||cleared)){
      choose(e);if(config.single)lastChosenAt=t+590;
     }
    }else vote.reset();
    if(needsOpen&&h&&h.pinch>=I.response(config).high)needsOpen=false;
    if(cleared||needsOpen||config.single&&!config.fixed&&h&&pen.state==='idle'&&h.pose===0&&h.v[0]<.32&&h.pinch<I.response(config).high){
     pen.reset();
    }else pen.step(h,t,cam.aspect||16/9,school,config);
   }
  }else{
   vote.reset();
   if(pen.state==='ink'&&h&&turning)pen.last=t;
  }
 }
 if(config.show)mirrorView($('mirror'),r);
 if(!paused&&!demoMode&&!run&&!manual){watchHands(pick,h,t);if(!turning)riteHands(pick,h,t)}
 if(turning||cleared){
  setText('penInfo',turning?'翻手中':'待选系');setText('selInfo',turning?'停住取消':'重新选系');
  $('meterVal').style.width=(turning?turn.progress*100:vote.ratio*100)+'%';return
 }
 setText('penInfo',!h?'画笔未入镜':pen.state==='ink'?(pen.up.length?'松开中':'绘制中'):!pen.ready?'请先张指':'捏合起笔');
 const frozen=riteLocked()||pen.state==='ink'||config.fixed||(config.single&&t-lastChosenAt<420);
 setText('selInfo',frozen?'已锁定 '+E[school]:!pick?'沿用 '+E[school]:pick.pose===-1?'保持 '+E[school]:POSE[pick.pose]+' · '+E[pick.pose]);
 $('meterVal').style.width=(frozen?100:vote.ratio*100)+'%';
}
function stopCamera(){
 if(rite.step&&rite.step!=='invite')leaveRite();
 config.real=false;needsOpen=false;cam.token++;cam.live=false;cam.loading=false;cam.detector?.close();cam.detector=null;
 cam.stream?.getTracks().forEach(tr=>tr.stop());cam.stream=null;$('video').srcObject=null;
 for(const cv of [$('mirror'),inputCanvas])cv.getContext('2d').clearRect(0,0,cv.width,cv.height);
 if(fit)dismiss();
 if($('opt-real'))$('opt-real').checked=false;
 resetInput();config.fixed=false;syncCameraUI();hint();if(ready)render();
}
function cameraError(e){
 const msg={NotAllowedError:'摄像头权限未开启。请允许浏览器访问摄像头，再点「开启摄像头」',NotFoundError:'没有找到摄像头，请检查设备连接',NotReadableError:'摄像头可能被占用，关闭其他使用摄像头的程序后重试',SecurityError:'请下载到本机，用新版 Edge 或 Chrome 打开'};
 stopCamera();log('camera error',{type:e.name});
 toast(msg[e.name]||'手势引擎启动失败，可下载到本机用新版 Edge 或 Chrome 打开，或先用鼠标绘制',5800)
}
async function startCamera(){
 if(!ready){wake();await sceneLoaded}
 if(cam.live||cam.loading){stopCamera();return}
 if(demoMode)endDemo();
 if(!Orbit.active)removeIntro();wake();if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){toast('请用 Edge 或 Chrome 打开下载后的文件，或通过 HTTPS 访问',5600);return}
 const token=++cam.token;cam.loading=true;if(canTeach())enterRite('opening');syncCameraUI();hint();
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},facingMode:'user',frameRate:{ideal:30}},audio:false});
  if(cam.token!==token){stream.getTracks().forEach(tr=>tr.stop());return}
  const v=$('video');cam.stream=stream;v.srcObject=stream;
  for(const tr of stream.getVideoTracks())tr.onended=()=>{if(token===cam.token){stopCamera();toast('摄像头已断开')}};
  cam.detector=new Detector('CPU');
  await Promise.all([v.play(),cam.detector.ready]);
  if(cam.token!==token)return;
  cam.live=true;cam.loading=false;wisp.cameraAt=time;wisp.touched=false;wisp.moved=false;wisp.base=null;resetInput();config.fixed=false;
  syncCameraUI();if(canTeach()&&!paused)beginRite();hint();
  if(!Orbit.active&&(!wisp.enabled||run))toast(config.single?'单手模式　·　保持手势选系，再捏合绘制':'镜像预览里，'+(config.swap?'右':'左')+'边画笔，'+(config.swap?'左':'右')+'边选系',3300);
  let prev=-1;
  const loop=async()=>{
   if(cam.token!==token)return;
   try{
    if(v.readyState>=2&&v.currentTime!==prev&&!document.hidden&&(!paused||fit||studio)&&!demoMode){
     prev=v.currentTime;
     cam.aspect=v.videoWidth/v.videoHeight;
     const w=Math.round(640*Math.min(cam.aspect,1)),h=Math.round(w/cam.aspect);
     if(inputCanvas.width!==w||inputCanvas.height!==h){inputCanvas.width=w;inputCanvas.height=h}
     for(const cv of [$('mirror'),$('fitView')])if(cv&&cv.height!==Math.round(cv.width/cam.aspect))cv.height=Math.round(cv.width/cam.aspect);
     capture.setTransform(-1,0,0,1,w,0);capture.drawImage(v,0,0,w,h);
     const t=performance.now(),img=await createImageBitmap(inputCanvas);
     if(cam.token!==token){img.close();return}
     const result=await cam.detector.detect(img,t);
     if(cam.token!==token)return;
     processHands(result.hands,t);
    }
    requestAnimationFrame(loop)
   }catch(e){if(cam.token===token){console.warn(e);cameraError(e)}}
  };
  loop();
 }catch(e){if(cam.token===token){console.warn(e);cameraError(e)}}
}
