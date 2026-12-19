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
 <div class="guide">${svg('camI')}<p><b>让双手入镜</b><br>点「开启摄像头」，看右上角的镜像。让两手分居左右，掌心朝镜头，整只手到手腕都要看得见。设置里可以交换两手或改为单手。</p></div>
 <div class="guide">${svg('fire')}<p><b>选系手稍停一下</b><br>握拳选火，张掌选水，伸出食指和中指比 V 选雷。看到左边的徽记点亮就选好了，放下这只手也能继续。</p></div>
 <div class="guide">${svg('drop')}<p><b>画笔手先张指，再捏住</b><br>拇指食指先分开，再捏合。看到亮点就移动手，画横线、竖线或圆。分开两指，稍停即可成阵。画到一半不会换系。</p></div>
 <div class="guide">${svg('undoI')}<p><b>想换一笔？</b><br>右手掌心先入镜，再把手背转向镜头，停约四分之一秒。正在画的线与选系会消失，已成形的阵保留。翻回掌心重新选系，画笔手张开再捏合。键盘可按 Esc。</p></div>
 <div class="guide">${svg('bolt')}<p><b>让三颗星同时点亮</b><br>自由绘阵时，在 14 秒内用齐火、水、雷，顺序不限。也可以画不规则曲线，它会成为法阵的花纹。星轨试炼里按提示过关，画错了随时重试。</p></div>
 <p>键盘 1 / 2 / 3 或点徽记选系，按住鼠标或手指拖动也能画。H 隐藏界面，F 全屏，M 声音，Z 撤回，C 清空。演示和预览不计入收集。</p>
 <div class="btns"><button id="toOptions">手势设置</button><button id="watch">看演示</button><button class="major" id="practice">开始试炼</button></div>`);
  const sync=()=>{
  $('learn').setAttribute('aria-checked',String(wisp.enabled));
  setText('learnDesc',wisp.enabled?'每次打开都会出现引导。跟着星光学会第一笔，也能随时跳过。完成后用左手食指移向选项，亮起时捏合确认。单手模式用当前这只手，也可以直接点击。':'本次引导已关闭，下次打开会恢复。重新体验只重置提示，不影响画布、图鉴和校准。');
 };
 sync();
 $('learn').onclick=()=>{setWisps(!wisp.enabled);if(wisp.enabled)reprise();sync()};
 $('againGuide').onclick=()=>{setWisps(true);dismiss();reprise()};
 $('aboutSpell').onclick=reveal;
 $('toOptions').onclick=options;
 $('watch').onclick=()=>{dismiss();wake();if(!demoMode)startDemo()};
 $('practice').onclick=()=>{dismiss();wake();setMode(true)}
}
function options(){
 const toggle=(id,text)=>'<label class="option">'+text+'<input type="checkbox" id="opt-'+id+'" '+(config[id]?'checked':'')+'></label>';
 popup(`<h1>手势与画面</h1>
 <div id="tuning"></div><h2>镜像与分工</h2>
 <p>起笔前，两手各放在镜像的一边。</p>
 ${toggle('single','单手选系和绘制')}
 ${config.single?'<p>手势保持约半秒。握拳选火后，伸出食指和拇指，分开再捏合。也可点左侧徽记锁定元素。</p>':toggle('swap','交换双手，让右边画、左边选')}
 ${toggle('flipCancel','右手翻到手背，取消当前选系和笔迹')}
 ${toggle('show','显示镜像小窗')}
 ${toggle('real','实景背景（仅本次摄像头开启期间）')}
 <label class="option">自由绘阵保留时间<select id="life">${[6,9,15,30].map(v=>'<option value="'+v+'" '+(v===config.ink?'selected':'')+'>'+v+' 秒</option>').join('')}</select></label>
 <h2>个人校准</h2>
 <p>${config.custom?'当前使用你的手型数据。':'当前使用通用手型。'}选系困难或捏合误触时，可录入三种手势和两指间距。</p>
 <p>摄像头仅用于本机实时识别。校准只在此浏览器保存手指伸展程度和捏合阈值。关闭手势即可停止取景。</p>
 <div class="btns"><button id="resetOptions">恢复默认</button><button id="adjust">${cam.live?'开始校准':'开启手势并校准'}</button><button class="major" id="back">返回游戏</button></div>`);
 setupPad();
 for(const id of ['single','swap','flipCancel','real','show']){
  const el=$('opt-'+id);if(!el)continue;
  el.onchange=()=>{
   config[id]=el.checked;
   if(id==='single'||id==='swap'){config.fixed=false;if(riteTeaching())beginRite()}
   storeConfig();syncCameraUI();if(id==='single')options()
  };
 }
 $('life').onchange=()=>{config.ink=Number($('life').value);storeConfig()};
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
   dismiss();wake();leaveRite();if(demoMode)endDemo();if(run)setMode(false);clearStage();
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
$('free').onclick=()=>{if(rite.step)skipRite();if(run||demoMode)setMode(false)};
$('journey').onclick=()=>{wake();setMode(true)};
$('demo').onclick=()=>{wake();startDemo()};
$('hide').onclick=()=>setImmersive(true);$('restore').onclick=()=>setImmersive(false);
// The audio clock can start between pointerdown and click. Honor the intent at press time.
let startingScore=false;
$('sound').onpointerdown=()=>{startingScore=sound.on&&!playing();if(startingScore)wake()};
$('sound').onpointercancel=()=>{startingScore=false};
$('sound').onclick=ev=>{const start=ev.detail!==0&&startingScore;startingScore=false;switchSound(start)};$('full').onclick=fullscreen;
$('undo').onclick=undo;
$('clear').onclick=()=>{leaveRite();if(demoMode)endDemo();clearStage();if(run&&!run.pending)showQuest()};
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
window.addEventListener('resize',()=>{if(rite.step==='welcome')resetChoice();layout();if(ready)render()});
document.addEventListener('visibilitychange',()=>{
 previousClock=null;lastAnimation=performance.now();manual=null;pendingPen=null;resetInput();
 if(document.hidden){if(sound.ready)sound.ctx.suspend().catch(()=>{});syncSound()}else if(ready&&sound.on)wake()
});
window.addEventListener('pageshow',()=>{if(ready)wake()});
window.addEventListener('pagehide',stopCamera);
// Music does not wait for the art, fonts or camera engine.
wake();
const sceneLoaded=Promise.all([document.fonts.load('44px AstraBrush','魔法师').catch(()=>{}),S.preload(),$('sky').decode().catch(()=>{})]).then(startScene);
