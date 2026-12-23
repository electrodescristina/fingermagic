const E=['火','水','雷'],POSE=['握拳','张掌','比 V'],FORM=['横线','竖线','画圆','自由纹'],ICON=['fire','drop','bolt'];
const sound=new Chimes(),events=[],seen=new Set();
const prefs={sweepSense:65,orbitLesson:true,push:true,pushRange:50,flipSense:72,field:true,orbitDepth:true,flipCancel:true,sensitivity:50,smoothing:50,swap:false,single:false,real:false,low:.36,high:.56,custom:null,ink:9,fixed:false,quiet:false,show:true};
let config={...prefs};
try{
 const v=JSON.parse(localStorage.getItem('astra.8.settings')||localStorage.getItem('astra.7.settings')||localStorage.getItem('astra.6.settings')||localStorage.getItem('astra.5.settings')||'{}');Object.assign(config,v,{fixed:false,quiet:false,real:false});
 for(const x of JSON.parse(localStorage.getItem('astra.8.found')||localStorage.getItem('astra.7.found')||localStorage.getItem('astra.6.found')||localStorage.getItem('astra.5.found')||'[]'))seen.add(x);
}catch{}
sound.on=true;
function storeConfig(){
 try{localStorage.setItem('astra.8.settings',JSON.stringify({...config,quiet:false,real:false}));localStorage.setItem('astra.8.found',JSON.stringify([...seen]))}catch{}
}
const log=(event,values={})=>{events.push({t:+time.toFixed(3),event,...values});if(events.length>1200)events.shift()};
function setText(id,t){if($(id).textContent!==t)$(id).textContent=t}
function showHint(t){setText('hint',t)}
let toastId=0;
function toast(t,ms=2400){
 if($('panel').open){const note=$('panelNotice');if(note)note.textContent=t;return}
 setText('toast',t);$('toast').hidden=false;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,ms);
}
function svg(id){return '<svg aria-hidden="true"><use href="#'+id+'"/></svg>'}
const cam={live:false,loading:false,stream:null,token:0};
let school=1,run=null,demoMode=false,guide=null,manual=null,hover=null,viewMode=false,fit=null,hasInput=false,scoreUntil=0,domT=0;
let lastGesture='',sequence=[],lastAnimation=0,previousClock=null,ready=false;
const rounds=[
 [[1,2],[0,0],[2,1]],
 [[0,2],[2,0],[1,1],[1,2]],
 [[2,2],[1,0],[0,1],[0,2],[1,2],[2,2]]
];
let best=0;try{best=Number(localStorage.getItem('astra.8.best')||localStorage.getItem('astra.7.best')||localStorage.getItem('astra.6.best')||localStorage.getItem('astra.5.best'))||0}catch{}
// Playback preference and the browser's audio clock are independent.
function playing(){
 return !!(sound.on&&sound.started&&sound.ctx?.state==='running'&&!document.hidden)
}
function syncSound(){
 const active=playing(),button=$('sound'),waiting=sound.on&&!active;
 const next=active?'playing':waiting?'waiting':'muted';
 if(button.dataset.audio===next)return;
 button.dataset.audio=next;
 button.innerHTML=svg(sound.on?'soundI':'muteI');
 button.classList.toggle('active',active);
 button.setAttribute('aria-pressed',String(active));
 button.title=waiting?'声音已启用，轻触星空即可播放':active?'静音（M）':'开启音效（M）';
 button.setAttribute('aria-label',button.title);
}
function wake(){
 if(!sound.on||document.hidden)return;
 if(!sound.ready)sound.init();
 const c=sound.ctx;
 if(c?.state==='running'&&!sound.started)sound.onReady?.();
 else if(c&&['interrupted','suspended'].includes(c.state)){
  // Ask immediately. A restricted browser can leave this promise pending until a trusted action.
  if(!sound.requested||sound.started||!navigator.userActivation||navigator.userActivation.isActive){
   sound.requested=true;
   c.resume().then(()=>sound.onReady?.(),syncSound)
  }
 }
 syncSound()
}
function switchSound(startOnly=false){
 if(startOnly||sound.on&&!playing()){wake();return}
 const mute=playing();
 sound.mute(mute);config.quiet=mute;syncSound();
 if(!mute){wake();sound.select(school)}
}
function chainReset(){sequence=[];updateChain()}
function updateChain(){
 const els=sequence.map(q=>q.e);
 $('chain').innerHTML=[0,1,2].map(i=>'<i style="--el:'+S.colors[i][2]+'" class="'+(els.includes(i)?'on':'')+'"></i>').join('');
 $('chain').title='连续使用火、水、雷三系，不限顺序，唤醒「星海归一」';
}
function caption(s,e=school){
 setText('spellName',s);
 $('stage').style.setProperty('--accent',S.colors[e][2]);
}
function choose(e,by='hand'){
 if(Orbit.active||Orbit.flying||Orbit.firing||e<0||e>2||manual||pen.state==='ink')return;
 if(by==='button'){
  if(demoMode)endDemo();wake();
  if(rite.step&&rite.step!=='elements')leaveRite();
  if(cam.live){config.fixed=true;vote.reset();toast('已固定'+E[e]+'系，点「恢复手势」可自动切换',1850)}
 }
 const changed=e!==school||cleared;school=e;
 cleared=false;if(by==='button')elementChosen(e);if(by==='button'||by==='silent')turn.reset();
 if((changed||by==='button')&&(by==='hand'||by==='button'))noticeSchool(e,by);
 for(const [i,el] of [...$('schools').children].entries()){
  el.classList.toggle('selected',i===e);el.setAttribute('aria-pressed',String(i===e));
 }
 if(changed||by==='button'){
  if(by!=='silent')sound.select(e);
  log('element',{e,by});if(!demoMode)caption(E[e]+'系 · '+POSE[e]);
  if(effects.length===1&&effects[0].intro&&!demoMode)effects[0]=intro(e,2,true);
 }
 syncCameraUI();
}
function intro(e,form,animate=false){
 return {e,form,hold:true,x:.5,y:.45,radius:1,phase:sceneT,born:time-(animate?0:2.8),life:Infinity,intro:true}
}
function startScene(){
 layout();choose(1,'silent');
 effects.push(intro(1,2));caption(S.names[1][2]);
 if(canTeach())enterRite('invite');
 updateChain();wake();syncSound();hint();render();paintRite();ready=true;requestAnimationFrame(tick);
}
function hint(){
 if(Orbit.hint())return;
 if(rite.step){hideWhisper();$('signStrip').hidden=!(cam.live&&config.show&&rite.step==='elements');showHint('');return}
 if(!demoMode&&(cleared||turning||needsOpen&&cam.live)){
  hideWhisper();
  showHint(turning?'手背朝向镜头，停一瞬就能取消':!cleared?'画笔手松开两指，就能重新起笔':cam.live?'掌心回到镜头前，就能重新选系':'点一下元素徽记，重新选系');
  return
 }
 if(whisper())return;
 if(fit||demoMode||time<scoreUntil)return;
 if(run&&run.pending){showHint('本章完成　·　星轨正在展开');return}
 if(cam.live){
  if(!wisp.enabled&&!run){showHint(pen.state==='ink'?(pen.lost?'等待接回':'绘制中'):'');return}
  if(pen.state==='ink'){
   showHint(pen.lost?'手暂时离开，正在等待接回':pen.up.length?'正在收笔':'轻轻分开拇指与食指，松开成阵');return;
  }
  if(!lastHands.pen){
   const x=config.single?'请将画笔手放入镜头':(config.swap?'右侧':'左侧')+'画笔手未入镜　·　'+(config.swap?'左侧':'右侧')+'手选系';
   showHint(!config.single&&lastHands.select?x+'　·　可切单手模式':x);return;
  }
  showHint(!pen.ready?'先分开画笔手的拇指和食指':config.fixed?'已固定'+E[school]+'系　·　捏合移动，松开成阵':config.single?'保持手势选系　·　分开两指后捏合绘制':(config.swap?'右侧':'左侧')+'捏合绘制　·　'+(config.swap?'左侧':'右侧')+'手选系　·　松开成阵');
 }else if(cam.loading)showHint('正在启动本地手势识别…');
 else if(manual)showHint('松开成阵');
 else if(run)showHint('选择目标元素，照着星轨画一笔');
 else showHint('');
}
function handPath(){
 if(manual)return stylusSmooth(manual.p);
 if(demoMode&&guide)return guide.p;
 if(cam.live&&pen.state==='ink')return pen.path.map(mapPoint);
 return null;
}
function lockedSchool(){return manual?.e??(demoMode?school:pen.school??school)}
function pointerSpot(){
 if(demoMode||cleared||rite.step==='welcome')return null;
 if(cam.live&&pen.cursor&&!fit)return mapPoint(pen.cursor);

 if(hover&&time-hover.time<2.4)return hover;
 return null;
}
function mapPoint(pt){
 const a=cam.aspect||16/9;
 if(config.real){
  const hh=Math.min(H,W/a),ww=hh*a;
  return {x:(W-ww)/2+pt.x*ww,y:(H-hh)/2+pt.y*hh};
 }
 // A comfortable half-screen sweep reaches the entire center stage in two-hand mode.
 const mid=config.single?.5:config.swap?.675:.325;
 const k=config.single?1.16:1.57;
 return {x:clamp((pt.x-mid)*k+.5,.03,.97)*W,y:clamp((pt.y-.49)*1.16+.465,.04,.94)*H};
}
function removeIntro(){
 for(let j=effects.length-1;j>=0;j--)if(effects[j].intro)effects.splice(j,1);
}
function begin(e){
 if(!demoMode&&!run){startTracing();guideInkStart()}
 hasInput=true;removeIntro();scoreUntil=0;sound.draw(e);caption(E[e]+' · 绘阵');log('begin',{e})
}
function reject(why){
 if(rite.step==='trace')retryInk();
 if(!run&&!demoMode)wisp.issue=why;
 if(!effects.length)caption('凝神起笔');else caption(S.names[effects.at(-1).e][effects.at(-1).form],effects.at(-1).e);
 scoreUntil=time+1.25;showHint(why);
}
function complete(p,e,source='mouse'){
 if(Orbit.firing||Orbit.active||Orbit.flying)return;
 if(!run&&!demoMode&&Orbit.full()){toast('六座星阵已满　·　可发射或移除一座');return}
 const fit=I.analyze(p,Math.max(15,unit*(source==='camera'?.075:.049)));
 if(!fit){reject('再画大一点，让笔迹舒展开');return}
 hasInput=true;removeIntro();const {box,form}=fit;
 traces.push({p:fit.ends||I.smooth(p),e,born:time});
 const base=frame();const q={x:box.x/W,y:box.y/H,radius:clamp(.44+.62*box.s/(base.r*2),.47,1.03),e,form,phase:sceneT,born:time,life:config.ink};
 if(run){q.hold=true;q.radius=.90;q.life=2.4}
 if(source==='demo'){q.hold=guide?.center??false;q.radius=guide?.size??.76;q.life=5.9}
 if(form===3)q.custom=S.personal(fit.p,box,e);
 if(source!=='demo'){
  lastImprint={e,form,raw:I.resample(p,112),sample:fit.p,box,custom:q.custom};
  q.imprint=lastImprint;
 }
 const before=effects.at(-1);
 q.bond=!!(before&&before.e!==e&&time-before.born<6&&!before.finale);
 const keep=!run&&source!=='demo';if(keep)Orbit.place(q);
 const at=getPos(q);
 for(const v of effects){
  const a=getPos(v);const overlap=Math.hypot(at.x-a.x,at.y-a.y)<.68*(at.r+a.r);
  if(!keep&&(overlap||v.finale)||v.finale&&keep)v.life=Math.min(v.life,time-v.born+.53);
 }
 effects.push(q);if(!keep&&effects.length>6)effects.shift();
 burst(at.x,at.y,at.r,e,motion?18:67);sound.spell(e,form);
 caption(S.names[e][form],e);
 log('cast',{e,form,source,points:p.length,w:Math.round(box.w),h:Math.round(box.h)});
 if(source!=='demo'&&form<3){seen.add(e*3+form);storeConfig()}
 if(run){judge(e,form);return}
 if(source!=='demo'){noticeCast(e,form);riteCast(q)}
 if(sequence.length===3)sequence=[];
 sequence=sequence.filter(v=>time-v.time<=14&&v.e!==e);
 sequence.push({e,time,id:q});updateChain();
 if(sequence.length===3){
  supernova(source==='demo');return;
 }
 const living=effects.filter(o=>!o.finale&&!o.intro&&time-o.born<o.life-1);
 if(living.length>=2&&q.bond){
  const key=[e,before.e].sort().join('');const names={'01':'雾海流焰','02':'雷火交响','12':'惊澜雷鸣'};
  if(names[key]){caption(names[key],e);sound.note(880,sound.now+.24,.08,1.8)}
 }
 if(!demoMode){scoreUntil=time+1.7;showHint((form===3?'自由纹 · 由你的笔迹生成':E[e]+'系 · '+FORM[form])+'　｜　再汇集 '+(3-sequence.length)+' 系触发共鸣')}
}
function supernova(demo=false){
 const when=time+.83;
 if(demo)for(const q of effects)q.life=Math.min(q.life,when-q.born+1.34);
 const q={x:.5,y:.45,radius:1,hold:true,phase:sceneT+.83,born:when,life:6.8,e:3,form:0,finale:true};
 effects.push(q);
 const a=getPos(q);const n=rays.length;burst(a.x,a.y,a.r,3,motion?32:170);
 for(let k=n;k<rays.length;k++)rays[k].born+=.83;
 if(!demo)seen.add(9);storeConfig();scoreUntil=when+3.8;
 if(!demo)showHint('火、水、雷已汇集　·　三相共鸣');
}
function clearStage(soft=false){
 Orbit.dropMemory();
 manual=null;pen.reset();vote.reset();effects.length=rays.length=traces.length=0;chainReset();
 if(!soft){wisp.castAt=-100;caption('静待星光');scoreUntil=0;hint()}
}
function undo(){
 if(Orbit.active||Orbit.flying||Orbit.firing)return;
 if(rite.step==='welcome')leaveRite();
 if(demoMode){endDemo();return}
 if(!effects.length)return toast('画布上没有可撤回的阵纹');
 const q=effects.pop();
 if(q.imprint===lastImprint){
  lastImprint=effects.slice().reverse().find(v=>v.imprint)?.imprint||null;
  wisp.castAt=-100;
 }
 sequence=sequence.filter(v=>v.id!==q);
 rays.length=0;traces.length=0;updateChain();
 if(effects.length){const a=effects.at(-1);caption(S.names[a.e][a.form],a.e)}else caption('静待星光');
}
function pathPreset(form,size,x,y){
 const a=[];
 for(let i=0;i<=64;i++){
  const t=i/64,u=(t-.5)*size,w=t*TAU-PI/2;
  a.push(form===0?{x:x+u,y}:form===1?{x,y:y+u}:{x:x+.48*size*cos(w),y:y+.48*size*sin(w)});
 }return a;
}
function setMode(trial){
 if(Orbit.beforeMode(trial))return;
 leaveRite();

 if(demoMode)endDemo();
 if(run&&trial)return;
 $('toast').hidden=true;
 clearStage(true);run=trial?{level:0,step:0,score:0,miss:0,pending:0,start:time}:null;
 $('free').classList.toggle('selected',!trial);$('journey').classList.toggle('selected',trial);
 $('trial').hidden=!trial;$('chain').hidden=!!trial;$('undo').disabled=!!trial;
 setImmersive(false);scoreUntil=0;
 if(trial){showQuest();toast('按提示施法，画错可重试。无需抢时间。',2100)}
 else if(!cleared){effects.push(intro(school,2));caption(S.names[school][2],school)}
 if(!trial&&rite.pending){rite.pending=false;reprise()}
 hint();
}
function target(){return rounds[run.level][run.step]}
function showQuest(){
 const r=rounds[run.level],q=target();run.start=time;
 setText('goal',['初星','巡夜','天穹'][run.level]+'　·　'+E[q[0]]+'系 '+FORM[q[1]]);
 $('goal').style.color=S.colors[q[0]][2];
 $('steps').innerHTML=r.map((s,i)=>'<i class="'+(i<run.step?'done':i===run.step?'now':'')+'" style="background:'+(i<=run.step?S.colors[s[0]][2]:'#ffffff40')+'"></i>').join('');
 setText('task','第 '+(run.level+1)+' / 3 章　·　'+(run.step+1)+' / '+r.length+'　·　'+run.score+' 分');
 caption(POSE[q[0]]+' 选'+E[q[0]],q[0]);
}
function judge(e,f){
 if(run.pending)return;
 const q=target();
 if(q[0]!==e||q[1]!==f){
  run.miss++;scoreUntil=time+2.2;
  showHint(q[0]!==e?'当前是'+E[e]+'系，试试'+POSE[q[0]]+'选'+E[q[0]]:'刚才是'+(f===2?'圆':FORM[f])+'，请沿提示再试一次');
  return;
 }
 const points=run.miss?70:100;run.score+=points;run.miss=0;
 if(run.level===0){run.earned??=[];run.earned.push(effects.at(-1))}
 run.step++;run.pending=time+(run.step===rounds[run.level].length?3.7:1.7);
 if(run.step===rounds[run.level].length){if(run.level===0)Orbit.begin(effects.at(-1),true);else supernova(true);$('steps').innerHTML=rounds[run.level].map(()=>'<i class="done"></i>').join('')}
 else{scoreUntil=run.pending;showHint('阵纹契合　＋'+points);$('steps').children[run.step-1].className='done'}
 setText('task','第 '+(run.level+1)+' / 3 章　·　'+run.step+' / '+rounds[run.level].length+'　·　'+run.score+' 分')
}
function nextQuest(){
 if(Orbit.flying||!run||!run.pending||time<run.pending)return;
 run.pending=0;
 if(run.step===rounds[run.level].length){
  if(run.level===2){const score=run.score;setMode(false);finishJourney(score);return}
  run.level++;run.step=0;
 }
 for(const q of effects)q.life=Math.min(q.life,time-q.born+.55);
 scoreUntil=0;showQuest();
}
function ghost(){
 if(run.pending)return;
 const q=target(),b=frame(),col=S.colors[q[0]],ps=pathPreset(q[1],b.r*1.25,b.x,b.y);
 g.save();g.globalAlpha=.5;g.strokeStyle=col[2];g.setLineDash([4,10]);g.lineWidth=2;g.beginPath();ps.forEach(v=>g.lineTo(v.x,v.y));g.stroke();g.restore();
 const dot=ps[Math.min(64,Math.floor(((time-run.start)%2.84)*28))];
 star(dot.x,dot.y,13,col[3],1,true);star(ps[0].x,ps[0].y,6,col[3],.74,true)
}
const showReel=[[.4,1,2,.5,.45,1,1.55,true],[4.72,0,0,.33,.49,.74,1.13,false],[7.25,2,1,.68,.43,.78,1.2,false],[14.7,1,3,.5,.45,1,2.05,true]];
let demoIndex=0,demoStart=0;
function startDemo(){
 if(Orbit.active||Orbit.flying||Orbit.firing)return;
 leaveRite();
 if(demoMode){endDemo();return}
 if(run)setMode(false);
 $('toast').hidden=true;clearStage(true);demoMode=true;hideWhisper();demoStart=time;demoIndex=0;guide=null;
 $('demo').textContent='结束演示';caption('星轨序曲');showHint('演示中　·　拖动画布即可接手');
}
function endDemo(){
 leaveRite();
 demoMode=false;guide=null;$('demo').innerHTML=svg('playI')+'<span>演示</span>';
 clearStage();scoreUntil=0;hint();
}
function reel(){
 const t=time-demoStart,step=showReel[demoIndex];
 if(!step){if(t>21){endDemo();effects.push(intro(school,2));caption(S.names[school][2])}return}
 const [at,e,f,x,y,size,duration,center]=step;if(t<at)return;
 const a=frame();
 if(!guide){
  choose(e,'demo');begin(e);caption(E[e]+'系 · '+(f===3?'自由绘制':FORM[f]));
  let p=pathPreset(f,a.r*1.56,W*x,H*y);
  if(f===3)p=Array.from({length:96},(_,i)=>({x:a.x+(i/95-.5)*a.r*1.72,y:a.y+sin(i/95*TAU)*a.r*.42+sin(i/95*TAU*2)*a.r*.09}));
  guide={p:[],full:p,size,center};
 }
 const u=clamp((t-at)/duration);
 guide.p=guide.full.slice(0,1+Math.round((.5-.5*cos(u*PI))*(guide.full.length-1)));
 if(u>=1){complete(guide.full,e,'demo');guide=null;demoIndex++}
}
function tick(stamp){
 requestAnimationFrame(tick);
 if(document.hidden)return;
 if(paused){previewPad(stamp);return}
 if(previousClock===null){previousClock=stamp;lastAnimation=stamp;return}
 if(stamp-lastAnimation<(cam.live?20:15))return;
 const dt=Math.min(.125,Math.max(0,(stamp-lastAnimation)/1000));
 time+=dt;lastAnimation=stamp;sceneT+=dt;
 if(demoMode)reel();Orbit.tick();nextQuest();
 const q=effects.at(-1);
 if(q?.finale&&!q.shown&&time>=q.born){
  q.shown=true;caption('星海归一',3);sound.spell(3,2);
 }
 if(sequence.length&&sequence.length<3&&time-sequence[0].time>14){sequence.shift();updateChain()}
 if(sequence.length===3&&time-sequence[2].time>4)chainReset();
 riteTick();Mentor.tick();
 if(time-domT>.10){domT=time;hint();if(!cleared&&!effects.length&&!handPath()&&!run&&!demoMode&&time>scoreUntil&&hasInput)caption('静待星光')}
 render();paintRite()
}
function xy(ev){const r=arena.getBoundingClientRect();return {x:ev.clientX-r.left,y:ev.clientY-r.top,time}}
// A tap is enough to start audio. Hand over to the pen only on a real drag.
let pendingPen=null;
function takePen(id,first){
 if(demoMode)endDemo();
 if(rite.step==='invite'||rite.step==='opening'||riteTeaching())leaveRite();
 if(cleared){toast('先点一个元素，或用手势重新选系');return}
 pen.reset();manual={p:[first],e:school,id};begin(school)
}
arena.onpointerdown=ev=>{
 if(Orbit.firing||Orbit.flying||Orbit.active||ev.button!==0||!ev.isPrimary||!ready||run?.pending)return;
 wake();arena.setPointerCapture(ev.pointerId);
 pendingPen=null;
 if(demoMode||rite.step)pendingPen={id:ev.pointerId,first:xy(ev)};
 else takePen(ev.pointerId,xy(ev))
};
arena.onpointermove=ev=>{
 if(!ev.isPrimary)return;hover=xy(ev);
 if(pendingPen&&pendingPen.id===ev.pointerId&&I.len(pendingPen.first,hover)>7){
  const {id,first}=pendingPen;pendingPen=null;takePen(id,first)
 }
 if(manual&&manual.id===ev.pointerId){
  if(I.len(manual.p.at(-1),hover)>1.15)manual.p.push(hover);
  if(manual.p.length>900)manual.p=manual.p.filter((_,i)=>i%2===0);
 }
};
arena.onpointerup=ev=>{
 if(pendingPen?.id===ev.pointerId)pendingPen=null;
 if(!manual||ev.pointerId!==manual.id)return;
 const m=manual;manual=null;m.p.push(xy(ev));complete(stylusSmooth(m.p),m.e,ev.pointerType);
};
arena.onpointercancel=()=>{manual=null;pendingPen=null};arena.onpointerleave=()=>{hover=null};
function setImmersive(v){
 if(v)leaveRite();viewMode=v;$('stage').classList.toggle('immersive',v);$('restore').hidden=!v;
}
function fullscreen(){
 try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();p.catch(()=>toast('浏览器未允许全屏，可按 F11'))}
 catch{toast('当前浏览器不支持全屏，可改用沉浸模式')}
}
function download(name,blob){
 const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),8000)
}
function snapshot(){
 if(config.real&&cam.live)return toast('请先在设置里关闭实景，再保存星空画面');
 render();
 const out=S.cv(arena.width,arena.height),c=out.getContext('2d'),img=$('sky');
 const s=Math.max(out.width/img.naturalWidth,out.height/img.naturalHeight),w=img.naturalWidth*s,h=img.naturalHeight*s;
 c.drawImage(img,(out.width-w)/2,(out.height-h)/2,w,h);c.drawImage(arena,0,0);
 out.toBlob(v=>{if(v)download('星咏之庭-'+Date.now()+'.png',v)});toast('已保存纯画面')
}
