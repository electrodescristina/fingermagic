const panel=$('panel');
function popup(html){
 pendingPen=null;
 studio=null;fit=null;paused=true;manual=null;resetInput();
 $('toast').hidden=true;
 $('panel').classList.remove('explaining');
 $('content').innerHTML=html+'<p id="panelNotice" role="status"></p>';
 if(!panel.open)panel.showModal();
 $('scroll').scrollTop=0;
}
function dismiss(){
 studio=null;fit=null;panel.close();$('panel').classList.remove('explaining');paused=false;resetInput();
 lastAnimation=performance.now();previousClock=null;
 if(cam.live&&rite.step==='opening'&&canTeach())beginRite();
 hint()
}
panel.oncancel=ev=>{ev.preventDefault();dismiss()};
panel.onclick=ev=>{if(ev.target===panel)dismiss()};
$('close').onclick=dismiss;
function displayHelp(){
 popup(`<h1>星庭手札</h1>
 <section class="mentor">
  <div class="switchTop"><label for="learn">初焰之契 · 新手引导</label><button type="button" role="switch" id="learn" aria-checked="${wisp.enabled}" aria-label="初焰之契 · 新手引导"><span></span></button></div>
  <p id="learnDesc"></p>
  <div class="mentorBtns"><button id="againGuide">重新体验引导</button><button id="aboutSpell">看一笔成阵</button></div>
 </section>
 <section class="mentor">
  <div class="switchTop"><label for="autoLesson">星引之契 · 御阵引导</label><button type="button" role="switch" id="autoLesson" aria-checked="${config.orbitLesson!==false}" aria-label="自动御阵引导"><span></span></button></div>
  <p id="autoLessonDesc">${config.orbitLesson===false?'自动引导已关闭。仍可手动重温。':'每次打开游戏，首次进入星域时自动引导。移动、旋转、展层和换境都能跟着练。'}</p>
  <div class="mentorBtns"><button id="replayLesson" ${run||demoMode||Orbit.firing?'disabled':''}>重温御阵引导</button><button id="replaySweep" ${run||demoMode||Orbit.firing?'disabled':''}>只练换境</button></div>
  ${run||demoMode?'<p>返回自由绘阵后可重温。</p>':''}
 </section>
 <div class="guide">${svg('camI')}<p><b>让双手入镜</b><br>点「开启摄像头」，看右上角的镜像。让两手分居左右，掌心朝镜头，整只手到手腕都要看得见。设置里可以交换两手或改为单手。</p></div>
 <div class="guide">${svg('fire')}<p><b>选系手稍停一下</b><br>握拳选火，张掌选水，伸出食指和中指比 V 选雷。看到左边的徽记点亮就选好了，放下这只手也能继续。</p></div>
 <div class="guide">${svg('drop')}<p><b>画笔手先张指，再捏住</b><br>拇指食指先分开，再捏合。看到亮点就移动手，画横线、竖线或圆。分开两指，稍停即可成阵。画到一半不会换系。</p></div>
 <h2>星轨初升</h2>
 <p>完成「初星」三道试炼，最后的雷阵将从平面升起。通关时选择操纵，之后可在本页接着挑战第二章。「直入星域」可在本页提前体验，不会写入通关。</p>
 ${!run&&!Orbit.active&&!demoMode&&!viewMode&&!cam.loading&&(!rite.step||rite.step==='invite')?'<div class="btns"><button id="reviewOrbit">重看星轨初升</button></div>':''}
 <h2>万象星域</h2>
 <p><b>交叉挥开 · 换境</b>　进入过星域或通过初星后，在自由绘阵中松开捏合，手掌朝向镜头，手腕在胸前交叉成 X，指尖斜向两边。金色 X 亮起后，向两侧挥开。听到上行和弦就进入操纵，下行和弦代表回到绘制。双手不用相碰，交叉后稍停，等到提示亮起再分开。也可按 Q 或点顶部按钮。</p>
 <p><b>左手牵引，右手翻转</b>　左手食指瞄准星阵，捏住平移，靠近镜头可拉近。松开左手，单独捏住右手，上下左右移动可将选中的阵翻到背面。松手定向，再捏可接着转。点左侧徽记也能选阵。</p>
 <p><b>展层与缩放</b>　左手捏住时，右掌张开略停。右掌上提拉开各层，下压收拢。右手改为捏合，两手分合调整大小，连线方向控制自转，前后错开调整倾角。先松右手，左手能继续移动。</p>
 <p><b>群星归海</b>　放开两手，双掌分开、朝向镜头停一拍，然后一起明显向前推。金色圆环蓄满，所有阵会向远方发射。放下手可以中止蓄力，发射后点「召回星阵」或按 Z 可复原。新绘制或添加阵会结束召回。</p>
 <p><b>驻留与共鸣</b>　最多保留六道阵，切回绘制后保留姿态与层距。拖近时同系排斥、异系相吸，松手后邻阵回到原位。列阵自动整理，巡游让群星绕行，抓住任一阵就能停下。</p>
 <p><b>键鼠与触屏</b>　拖动移动，右键或拖动空白处自由翻转，滚轮调远近，Shift 加滚轮调层距。双指缩放和旋转。精调可通过滑杆调整三轴、远近、大小和层距。操纵时数字 1–6 选阵，A 添阵，G 列阵，P 巡游，空格发射。</p>
 <div class="guide">${svg('undoI')}<p><b>只想撤销？</b><br>绘制中按 Esc，或将右手从掌心翻到手背并略停，取消笔迹和选系，保留已成形的阵。</p></div>
 <div class="guide">${svg('bolt')}<p><b>让三颗星同时点亮</b><br>自由绘阵时，在 14 秒内用齐火、水、雷，顺序不限。也可以画不规则曲线，它会成为法阵的花纹。星轨试炼里按提示过关，画错了随时重试。</p></div>
 <p>键盘 1 / 2 / 3 或点徽记选系，按住鼠标或手指拖动也能画。H 隐藏界面，F 全屏，M 声音，Z 撤回，C 清空。演示和预览不计入收集。</p>
 <div class="btns"><button id="toOptions">手势设置</button><button id="watch">看演示</button><button class="major" id="practice">开始试炼</button></div>`);
  const sync=()=>{
  $('learn').setAttribute('aria-checked',String(wisp.enabled));
  setText('learnDesc',wisp.enabled?'每次打开都会出现引导。跟着星光学会第一笔，也能随时跳过。完成后用左手食指移向选项，亮起时捏合确认。单手模式用当前这只手，也可以直接点击。':'本次引导已关闭，下次打开会恢复。重新体验只重置提示，不影响画布、图鉴和校准。');
 };
 sync();
 $('learn').onclick=()=>{if(Orbit.active)Orbit.toggle();setWisps(!wisp.enabled);if(wisp.enabled)reprise();sync()};
 $('autoLesson').onclick=()=>{
  config.orbitLesson=config.orbitLesson===false;storeConfig();
  $('autoLesson').setAttribute('aria-checked',String(config.orbitLesson));
  setText('autoLessonDesc',config.orbitLesson?'首次进入星域时会自动引导。也可直接点下方按钮重温。':'自动引导已关闭。仍可手动重温。');
  if(!config.orbitLesson)Mentor.end();else Mentor.rearm()
 };
 $('replayLesson').onclick=()=>{dismiss();Mentor.replay()};
 $('replaySweep').onclick=()=>{dismiss();Mentor.replay(true)};
 $('againGuide').onclick=()=>{if(Orbit.active)Orbit.toggle();setWisps(true);dismiss();reprise()};
 if($('reviewOrbit'))$('reviewOrbit').onclick=()=>{dismiss();Orbit.begin(null,false)};
 $('aboutSpell').onclick=reveal;
 $('toOptions').onclick=options;
 $('watch').onclick=()=>{if(Orbit.active)Orbit.toggle();dismiss();wake();if(!demoMode)startDemo()};
 $('practice').onclick=()=>{dismiss();wake();setMode(true)}
}
function options(){
 const toggle=(id,text)=>'<label class="option">'+text+'<input type="checkbox" id="opt-'+id+'" '+(config[id]?'checked':'')+'></label>';
 popup(`<h1>手势与画面</h1>
 <div id="tuning"></div><h2>镜像与分工</h2>
 <p>起笔前，两手各放在镜像的一边。</p>
 ${toggle('single','单手选系和绘制')}
 ${config.single?'<p>手势保持约半秒。握拳选火后，伸出食指和拇指，分开再捏合。也可点左侧徽记锁定元素。</p>':toggle('swap','交换双手，让右边画、左边选')}
 ${toggle('flipCancel','绘制中右手翻到手背撤销当前笔迹与选系')}
 ${toggle('orbitDepth','用掌部大小估计阵纹远近与倾角')}
 <p>单手捏住后，将手掌靠近镜头，阵纹随之靠近。手掌转动也会影响判断。若远近不稳，可关闭此项，使用滚轮或滑杆。</p>
 ${toggle('show','显示镜像小窗')}
 ${toggle('real','实景背景（仅本次摄像头开启期间）')}
 <h2>星域手势</h2>
 ${toggle('field','阵间引力与星光连线')}
 ${toggle('push','双掌长距离前推发射')}
 ${[['sweepSense','交叉挥开灵敏度'],['flipSense','翻手撤销灵敏度'],['pushRange','发射所需推距']].map(([id,label])=>'<label class="option">'+label+'<span><input type="range" id="'+id+'" min="0" max="100" value="'+config[id]+'"><output id="'+id+'Value">'+config[id]+'</output></span></label>').join('')}
 <p>向右调高灵敏度，会更容易识别交叉挥开或翻手撤销。推距越高，双掌需要越靠近镜头才能发射。操纵时翻转右手不会切换模式。</p>
 <h2>个人校准</h2>
 <p>${config.custom?'当前使用你的手型数据。':'当前使用通用手型。'}选系困难或捏合误触时，可录入三种手势和两指间距。</p>
 <p>摄像头仅用于本机实时识别。校准只在此浏览器保存手指伸展程度和捏合阈值。关闭手势即可停止取景。</p>
 <div class="btns"><button id="resetOptions">恢复默认</button><button id="adjust">${cam.live?'开始校准':'开启手势并校准'}</button><button class="major" id="back">返回游戏</button></div>`);
 setupPad();
 for(const id of ['single','swap','flipCancel','field','push','orbitDepth','real','show']){
  const el=$('opt-'+id);if(!el)continue;
  el.onchange=()=>{
   config[id]=el.checked;
   if(id==='single'||id==='swap'){config.fixed=false;if(riteTeaching())beginRite()}
   storeConfig();syncCameraUI();if(id==='single')options()
  };
 }
 for(const id of ['sweepSense','flipSense','pushRange'])$(id).oninput=()=>{
  config[id]=Number($(id).value);setText(id+'Value',String(config[id]));storeConfig()
 };
 $('resetOptions').onclick=()=>{config={...prefs,quiet:config.quiet};storeConfig();syncCameraUI();options()};
 $('adjust').onclick=async()=>{
  const button=$('adjust');
  if(cam.loading)return toast('手势引擎正在启动，请稍等');
  if(!cam.live){button.disabled=true;button.textContent='等待摄像头…';await startCamera()}
  if(!button.isConnected||!panel.open)return;
  if(cam.live){if(demoMode)endDemo();beginFit()}
  else{button.disabled=false;button.textContent='重试校准'}
 };
 $('back').onclick=dismiss;
}
function beginFit(){
 popup(`<h1>星纹校准</h1><p id="fitStep"></p><canvas id="fitView" width="640" height="360"></canvas><div id="fitBar"><i></i></div><p id="fitTip"></p><div class="btns"><button id="redo">重新开始</button><button id="abort">取消校准</button></div>`);
 fit={step:0,sets:[],samples:[],next:0};
 $('redo').onclick=beginFit;$('abort').onclick=options;
 fitLabel()
}
function fitLabel(){
 const n=fit.step;
 const side=config.single?'同一只手':n<3?(config.swap?'左侧':'右侧')+'选系手':(config.swap?'右侧':'左侧')+'画笔手';
 setText('fitStep',(n+1)+' / 5　'+side+' · '+['轻轻握拳','张开手掌','只伸出食指和中指，比 V','分开食指与拇指','捏合食指与拇指，像握一支笔'][n]);
 setText('fitTip','掌心朝镜头，保持约一秒。');
 $('fitBar').firstChild.style.width='0%';
}
function calibrateFrame(pick,h,t){
 mirrorView($('fitView'),lastHands);
 const f=fit,n=f.step,s=n<3?pick:h;
 if(t<f.next)return;
 let tip='';
 if(!s)tip='没有看到这只手，请检查小窗中的左右分工。';
 else if(s.palm<.068)tip='把手靠近镜头一些。';
 else if(n<3&&(I.diff(s.v,I.aims[n])>.49||I.aims.some((a,i)=>i!==n&&I.diff(s.v,a)<I.diff(s.v,I.aims[n])+.025)))tip='调整成「'+POSE[n]+'」，让四根手指都清晰可见。';
 else if(n===3&&s.pinch<.58)tip='再张开一点，露出两个指尖。';
 else if(n===4&&s.pinch>Math.min(.55,f.sets[3]-.24))tip='让拇指和食指的指尖碰在一起。';
 const a=f.samples,old=a.at(-1);
 if(tip||old&&(old.id!==s.id||t-old.t>270))a.length=0;
 if(!tip)a.push({t,id:s.id,v:s.v,pinch:s.pinch});
 setText('fitTip',tip||'保持不动，正在采集…');
 const u=a.length?Math.min(1,a.length/7,(t-a[0].t)/685):0;
 $('fitBar').firstChild.style.width=u*100+'%';
 if(u<1)return;
 const med=vals=>vals.sort((a,b)=>a-b)[Math.floor(vals.length/2)];
 f.sets.push(n<3?[0,1,2,3].map(i=>med(a.map(o=>o.v[i]))):med(a.map(o=>o.pinch)));
 f.samples=[];f.next=t+430;f.step++;
 if(f.step<5){fitLabel();return}
 const [fire,water,bolt,open,pinch]=f.sets;
 config.custom=[fire,water,bolt];
 config.low=clamp(pinch+.23*(open-pinch),Math.max(.18,pinch+.055),.61);
 config.high=clamp(pinch+.56*(open-pinch),config.low+.105,.86);
 config.fixed=false;storeConfig();syncCameraUI();dismiss();toast('校准完成　·　试着画一个圆',3100)
}
function gallery(){
 popup(`<h1>星图册</h1>
 <p>已点亮 ${seen.size} / 10　·　点击阵纹可在庭中预览。<br>三种元素各有横、竖、圆三式。另有自由纹，形状由你亲手绘制。</p>
 <div id="gallery"></div>
 <h2>${seen.has(9)?'✦ ':''}星海归一</h2><p>在自由绘阵中，14 秒内用齐火、水、雷。重复同一元素会刷新它的时间。</p>
 <div class="btns"><button id="how">玩法说明</button><button id="seeInside">阵纹原理</button><button id="return" class="major">返回</button></div>`);
 for(let j=0;j<9;j++){
  const e=Math.floor(j/3),f=j%3;
  const btn=document.createElement('button');btn.className='plate';btn.style.setProperty('--el',S.colors[e][2]);
  btn.innerHTML='<canvas width="252" height="252"></canvas><strong>'+S.names[e][f]+'</strong><small>'+(seen.has(j)?'✦ ':'')+E[e]+' · '+FORM[f]+'</small>';
  $('gallery').append(btn);S.paint(btn.firstChild.getContext('2d'),126,126,102,e,f,2,0,null,1);
  btn.onclick=()=>{
   dismiss();wake();if(Orbit.active)Orbit.toggle();leaveRite();if(demoMode)endDemo();if(run)setMode(false);clearStage();
   choose(e,'silent');effects.push(intro(e,f,true));caption(S.names[e][f],e);sound.spell(e,f);
   toast('预览　·　'+POSE[e]+'，'+FORM[f],1600)
  }
 }
 $('seeInside').onclick=reveal;$('how').onclick=displayHelp;$('return').onclick=dismiss
}
function finishJourney(score){
 best=Math.max(score,best);
 try{localStorage.setItem('astra.8.best',String(best))}catch{}
 popup(`<h1>星轨试炼 · 终章</h1>
 <p>十三道星轨全部点亮。你已经学会了九式星纹。</p>
 <h2>本次 ${score} / 1300 分　·　最佳 ${best} 分</h2>
 <p>首次契合得 100 分，重试后完成得 70 分。回到庭中，试着在 14 秒内用齐火、水、雷，唤醒「星海归一」。</p><div class="btns"><button id="again">再试一次</button><button id="leave" class="major">自由绘阵</button></div>`);
 $('again').onclick=()=>{dismiss();setMode(true)};$('leave').onclick=dismiss;
}
for(let i=0;i<3;i++){
 const b=document.createElement('button');b.className='school';b.style.setProperty('--el',S.colors[i][2]);
 b.innerHTML='<span class="medal">'+svg(ICON[i])+'</span><span class="copy"><b>'+E[i]+'<kbd>'+String(i+1)+'</kbd></b><small>'+POSE[i]+'</small></span>';
 b.onclick=()=>choose(i,'button');b.setAttribute('aria-label',E[i]+'系，'+POSE[i]);$('schools').append(b)
}
$('auto').onclick=()=>{
 if(riteTeaching())leaveRite();config.fixed=!config.fixed;vote.reset();syncCameraUI();
 toast(config.fixed?'锁定'+E[school]+'系，点元素图标可更换':'已恢复手势选系')
};
$('solo').onclick=()=>{
 config.single=!config.single;config.fixed=false;resetInput();storeConfig();syncCameraUI();if(riteTeaching())beginRite();hint();
 toast(config.single?'一只手保持手势选系，再捏合移动':'双手模式 · 选系和画笔分开操作');
};
$('flip').onclick=switchHands;$('camera').onclick=startCamera;
$('inspect').onclick=reveal;$('setup').onclick=options;$('help').onclick=displayHelp;$('codex').onclick=gallery;
$('free').onclick=()=>{if(rite.step)skipRite();if(Orbit.active||run||demoMode)setMode(false)};
$('journey').onclick=()=>{wake();setMode(true)};
$('demo').onclick=()=>{wake();startDemo()};
$('hide').onclick=()=>setImmersive(true);$('restore').onclick=()=>setImmersive(false);
// The audio clock can start between pointerdown and click. Honor the intent at press time.
let startingScore=false;
$('sound').onpointerdown=()=>{startingScore=sound.on&&!playing();if(startingScore)wake()};
$('sound').onpointercancel=()=>{startingScore=false};
$('sound').onclick=ev=>{const start=ev.detail!==0&&startingScore;startingScore=false;switchSound(start)};$('full').onclick=fullscreen;
$('undo').onclick=undo;
$('clear').onclick=()=>{if(Orbit.active||Orbit.flying||Orbit.firing)return;leaveRite();if(demoMode)endDemo();clearStage();if(run&&!run.pending)showQuest()};
$('snapshot').onclick=snapshot;
// Some browsers defer Web Audio until an input event. An ordinary first interaction
// can start the score. A deliberate mute always wins.
function unlockScore(ev){
 if(!sound.on||playing()||ev.target?.closest?.('#sound')||ev.key?.toLowerCase()==='m')return;
 wake()
}
for(const name of ['pointerdown','pointerup','touchend','keydown','click']){
 document.addEventListener(name,unlockScore,{capture:true,passive:true})
}
window.addEventListener('keydown',ev=>{
 if(panel.open||ev.ctrlKey||ev.altKey||ev.metaKey||ev.repeat||!ready)return;
 const k=ev.key.toLowerCase();
 if(Orbit.key(k,ev))return;

 if(k==='escape'&&!demoMode&&(manual||cam.live&&(!viewMode||pen.state==='ink'))){dropStroke();return}
 if('123'.includes(k)&&k.length===1)choose(+k-1,'button');
 else if(k==='h')setImmersive(!viewMode);
 else if(k==='escape'){if(viewMode)setImmersive(false);else if(demoMode)endDemo()}
 else if(k==='f')fullscreen();
 else if(k==='m')switchSound();
 else if(k==='z'&&!run)undo();
 else if(k==='c')$('clear').click();
 else if(k==='?')displayHelp()
});
window.addEventListener('resize',()=>{if(rite.step==='welcome'||Orbit.waiting)resetChoice();layout();if(ready)render()});
document.addEventListener('visibilitychange',()=>{
 previousClock=null;lastAnimation=performance.now();manual=null;pendingPen=null;resetInput();
 if(document.hidden){if(sound.ready)sound.ctx.suspend().catch(()=>{});syncSound()}else if(ready&&sound.on)wake()
});
window.addEventListener('pageshow',()=>{if(ready)wake()});
window.addEventListener('pagehide',stopCamera);
// Music does not wait for the art, fonts or camera engine.
wake();
const sceneLoaded=Promise.all([document.fonts.load('44px AstraBrush','魔法师').catch(()=>{}),S.preload(),$('sky').decode().catch(()=>{})]).then(startScene);
