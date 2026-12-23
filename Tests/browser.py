"""Playwright integration. Blank input runs real MediaPipe. Synthetic landmarks test the game after inference."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
game=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'Astra-09.2.html'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--disable-gpu'])
 p=b.new_page(viewport={'width':1120,'height':720});p.context.set_offline(True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(22500)
 p.goto(game.resolve().as_uri())
 p.wait_for_function('ready')
 assert p.locator('.school').count()==3
 assert p.evaluate("!cam.live&&!cam.loading&&!run&&!panel.open&&wisp.enabled&&!demoMode&&rite.step==='invite'")
 p.wait_for_function("time>.65")
 assert p.evaluate("""()=>!demoMode&&effects.length===1&&effects[0].intro&&!seen.size&&!lastImprint&&rite.step==='invite'
 &&document.fonts.check('44px AstraBrush','魔法师')&&$('sound').querySelector('use').getAttribute('href')==='#soundI'""")
 print('PASS opening seal and invitation, speaker, no automatic demo, camera, discovery or last stroke',flush=True)
 p.click('#help');p.click('#learn')
 assert p.locator('#learn').get_attribute('aria-checked')=='false'
 p.click('#close')
 assert p.evaluate("$('whisper').hidden")
 p.click('#setup')
 for k,num in [('sensitivity',83),('smoothing',91)]:
  p.locator('#'+k).evaluate("(el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))}",num)
 assert p.evaluate("config.sensitivity===83 && config.smoothing===91 && I.response(config).delay<150")
 p.click('#close');p.reload();p.wait_for_function('ready')
 assert p.evaluate("wisp.enabled && !demoMode && rite.step==='invite' && config.sensitivity===83 && config.smoothing===91")
 p.click('#setup');p.click('#padReset');p.click('#close')
 assert p.evaluate("config.sensitivity===50&&config.smoothing===50")
 print('PASS manual demo only, guidance switch, slider effects, persistence and reset',flush=True)
 assert p.evaluate("""async()=>{const d=new Detector();await d.ready;const r=await d.detect(await createImageBitmap(S.cv(640,360)),42);d.close();return r.hands.length===0}""")
 print('PASS offline file and bundled MediaPipe inference on a blank frame',flush=True)
 p.click('#codex');assert p.locator('.plate').count()==9
 p.locator('.plate').nth(7).click();assert p.evaluate('school===2 && seen.size===0 && !paused')
 p.click('#help');p.click('#toOptions');p.click('#opt-single');p.click('#opt-single');p.click('#back')
 p.keyboard.press('1')
 p.mouse.move(372,320);p.mouse.down();p.mouse.move(752,320,steps=10);p.mouse.up()
 assert p.evaluate('seen.has(0) && effects.at(-1).form===0')
 p.click('#help');p.click('#againGuide')
 assert p.evaluate("wisp.enabled&&!paused&&wisp.draws===0&&seen.has(0)&&effects.at(-1).form===0&&school===0")
 print('PASS restarting guidance preserves the active sigil, school and discoveries',flush=True)
 p.click('#undo');assert p.evaluate('effects.length===0')
 p.keyboard.press('h');assert p.evaluate('viewMode');p.keyboard.press('h')
 with p.expect_download() as snap:p.click('#snapshot')
 assert snap.value.path().stat().st_size>8192
 print('PASS gallery, controls, horizontal drawing, undo, immersive mode, snapshot',flush=True)
 p.evaluate("""()=>{
 const camCanvas=document.createElement('canvas');camCanvas.width=640;camCanvas.height=360;
 const src=camCanvas.captureStream(30),c=camCanvas.getContext('2d');
 setInterval(()=>c.fillRect(2,2,3,3),32);navigator.mediaDevices.getUserMedia=async()=>src;
 window.leftOn=false;window.rightOn=false;window.backFacing=false;window.sel=1;window.penX=176;window.yTip=102;window.penUp=true;
 window.hand=(x,ord,pen)=>{
  const bits=['0000','1111','1100'][ord];
  const point=(u,v)=>({x:(x+u)/640,y:v/360});
  const q=Array.from({length:21},()=>point(0,202));
  q[0]=point(0,248);q[4]=point(-20,190);
  for(let i=0;i<4;i++){
   const u=i*20-30,off=5+i*4,up=bits[i]==='1';
   q[off]=point(u,168);q[off+1]=point(u,133);
   q[off+2]=point(u+(up?0:12),up?105:162);
   q[off+3]=point(u+(up?0:8),up?78:205);
  }
  if(pen){q[8]=point(0,yTip);q[4]=point(penUp?81:12,yTip)}
  if(!pen && window.backFacing)for(const pt of q)pt.x=2*x/640-pt.x;
  return {points:q,side:pen?'Right':'Left',score:.99};
 };
 Detector.prototype.send=async function(msg){
  if(msg.assets)return {ready:true};
  msg.bitmap.close();
  const refs=[];if(leftOn)refs.push(hand(penX,1,true));if(rightOn)refs.push(hand(470,sel,false));
  return {hands:Math.random()<.5?refs:refs.reverse(),ms:1}
 }
 }""")
 p.click('#camera')
 p.wait_for_function("cam.live && rite.step==='lift' && !demoMode")
 p.wait_for_timeout(920)
 assert p.evaluate("rite.step==='lift' && !!rite.last")
 p.evaluate("rightOn=true");p.wait_for_function("rite.step==='fire'")
 p.wait_for_function("rite.dust.length>0")
 p.evaluate('sel=0');p.wait_for_function("rite.step==='reach' && school===0")
 p.evaluate('sel=1;leftOn=true');p.wait_for_function("rite.step==='pinch' && pen.ready")
 assert p.evaluate('school===0')
 p.evaluate('penUp=false');p.wait_for_function("rite.step==='trace' && pen.state==='ink'")
 p.evaluate('penUp=true');p.wait_for_function("rite.step==='pinch' && rite.retry")
 assert p.evaluate("!lastImprint && school===0")
 p.evaluate('penUp=false');p.wait_for_function("rite.step==='trace' && pen.state==='ink'")
 p.evaluate('backFacing=true');p.wait_for_function("cleared && rite.step==='fire' && !lastImprint")
 p.evaluate('penUp=true;sel=0;backFacing=false')
 p.wait_for_function("rite.step==='pinch'&&pen.ready&&school===0")
 print('PASS right hand, fist, fire lock, left hand, pinch, short stroke retry and flip during tutorial',flush=True)
 def finish_rite():
  p.evaluate('penUp=false');p.wait_for_function("rite.step==='trace' && pen.state==='ink'")
  p.evaluate("""async()=>{for(let j=0;j<13;j++){yTip=102+11*j;await new Promise(r=>setTimeout(r,76))}}""")
  p.evaluate('penUp=true')
  p.wait_for_function("rite.step==='welcome'&&lastImprint?.e===0&&!$('ways').hidden")
  assert p.evaluate("wisp.taught && rite.held===effects.at(-1) && !run")
 finish_rite()
 def point_to(button):
  p.evaluate("""id=>{const b=$(id).getBoundingClientRect();
   penX=640*(.31+((b.left+b.width*.5)/W-.5)/1.42);
   yTip=360*(.10+((b.top+b.height*.5)/H-.10)/1.62)}""",button)
  p.wait_for_function("choice.focus==='"+button+"'&&elapsedRite()>2.5&&!wayStar.hidden")
  assert p.locator('#'+button).evaluate("b=>b.classList.contains('aimed')")
  if os.getenv('CAPTURE'):p.screenshot(path=str(Path(os.environ['CAPTURE'])/(button+'.jpg')),quality=88)
 def pinch_way(button):
  count=p.evaluate("events.filter(e=>e.event==='cast').length")
  p.evaluate('penUp=false;yTip+=28')
  p.wait_for_function("rite.step!=='welcome'")
  p.wait_for_timeout(420)
  assert p.evaluate("pen.state==='idle' && needsOpen && wayStar.hidden && events.filter(e=>e.event==='cast').length==="+str(count))
  assert p.evaluate("events.at(-1).choice==='"+button+"'||events.some(e=>e.event==='menu-pinch'&&e.choice==='"+button+"')")
  p.evaluate('penUp=true;penX=176;yTip=102')
  p.wait_for_function("!needsOpen&&pen.ready")
 point_to('exploreWay');pinch_way('exploreWay')
 assert p.evaluate("rite.step==='elements'&&!run")
 p.evaluate('sel=2')
 p.wait_for_function("rite.step==='elements'&&school===2&&rite.found===4")
 p.evaluate('sel=1')
 p.wait_for_function('rite.found===6&&school===1')
 old=p.evaluate('seen.size')
 p.evaluate('sel=0;yTip=102')
 p.click('#help');p.click('#againGuide')
 p.wait_for_function("rite.step==='pinch'&&pen.ready&&school===0")
 assert p.evaluate('seen.size')==old
 finish_rite()
 point_to('trialWay');pinch_way('trialWay');assert p.evaluate("run.level===0&&run.score===0&&!rite.step")
 p.click('#free')
 p.evaluate("sel=0;yTip=102")
 p.wait_for_function("cam.live && pen.ready && school===0")
 print('PASS left-hand aiming, two pinch choices and release lock, free exploration of lightning and water, replay while live and trial branch',flush=True)
 p.evaluate("events.length=0")
 for i in [1,0,2]:
  p.evaluate('sel='+str(i));p.wait_for_function('school==='+str(i))
 print('PASS synthetic dual-hand stream, mirrored assignment and three elements',flush=True)
 p.evaluate('penUp=false');p.wait_for_function("pen.state==='ink'")
 p.evaluate("""async()=>{sel=0;for(let i=0;i<=15;i++){yTip=102+10*i;await new Promise(r=>setTimeout(r,63))}}""")
 assert p.evaluate("school===2 && pen.state==='ink'")
 p.evaluate('penUp=true')
 p.wait_for_function("events.some(e=>e.source==='camera' && e.e===2 && e.form===1)")
 p.wait_for_function('school===0')
 p.evaluate('penUp=false');p.wait_for_function("pen.state==='ink'")
 p.evaluate('yTip=136');p.wait_for_timeout(310)
 assert p.evaluate("pen.path.length>2")
 p.evaluate('backFacing=true');p.wait_for_function('turning||cleared')
 p.evaluate('penUp=true')
 p.wait_for_function("cleared && pen.state==='idle'")
 p.wait_for_timeout(370)
 assert p.evaluate('''cleared && !document.querySelector('.school.selected') && !pen.path.length &&
  events.filter(e=>e.event==='cancel-input').length===1 &&
  events.filter(e=>e.event==='cast').length===1 &&
  lastImprint.e===2 && lastImprint.form===1 && effects.at(-1).imprint===lastImprint''')
 p.evaluate('backFacing=false');p.wait_for_function('!cleared&&school===0&&pen.ready')
 p.evaluate('backFacing=true');p.wait_for_function('cleared')
 p.evaluate('backFacing=false');p.wait_for_function('!cleared&&school===0&&pen.ready')
 assert p.evaluate("events.filter(e=>e.event==='cancel-input').length===2 && events.filter(e=>e.event==='cast').length===1")
 print('PASS mirrored right hand cancels mid-stroke and while idle, release race, no repeated cancel, reselect',flush=True)
 p.click('#auto');p.evaluate('sel=1');p.wait_for_timeout(600);assert p.evaluate('school===0')
 p.click('#auto');p.wait_for_function('school===1')
 p.click('#flip');p.wait_for_function('lastHands.pen?.pos.x>.5')
 p.click('#flip');p.wait_for_function('lastHands.pen?.pos.x<.5')
 print('PASS element lock on stroke, forced lock, unlock, role swap, release as vertical lightning',flush=True)
 p.evaluate('sel=0;yTip=102');p.click('#setup');p.click('#adjust')
 for n in range(1,5):
  p.wait_for_function('fit?.step==='+str(n))
  if n<3:p.evaluate('sel='+str(n))
 p.evaluate('penUp=false')
 p.wait_for_function('!!config.custom&&!paused')
 assert p.evaluate('config.low<config.high && config.low>.15')
 p.click('#camera');assert p.evaluate("!cam.live&&!cam.stream&&!$('video').srcObject")
 print('PASS five-step synthetic calibration and camera shutdown',flush=True)
 assert p.evaluate('''()=>{
  config.single=true;resetInput();penUp=true;
  let t=1000;
  const feed=(h,n)=>{for(let i=0;i<n;i++)processHands([h],t+=40)};
  feed(hand(320,0,false),17);
  if(school!==0||pen.state!=='idle')return false;
  feed(hand(320,1,true),5);penUp=false;
  for(let j=0;j<13;j++){yTip=90+j*12;feed(hand(320,1,true),1)}
  if(school!==0||pen.state!=='ink')return false;
  penUp=true;feed(hand(320,1,true),7);
  config.single=false;resetInput();return events.some(e=>e.source==='camera' && e.e===0 && e.form===1);
 }''')
 print('PASS single-hand fire selection, brief opening, pinch and release',flush=True)
 p.click('#journey')
 assert p.evaluate("""()=>{
  const state={...config},initial=events.filter(x=>x.event==='cast').length;
  const counts=()=>events.filter(x=>x.event==='cancel-input').length;
  const mirror=(h,x)=>({...h,points:h.points.map(p=>({...p,x:2*x/640-p.x}))});
  let t=8000;
  cam.live=true;
  for(const mode of ['swapped','single','disabled']){
   config.swap=mode!=='single';config.single=mode==='single';config.flipCancel=mode!=='disabled';
   config.fixed=true;resetInput();choose(1,'silent');
   const feed=(back,n)=>{
    for(let j=0;j<n;j++){
     const a=hand(470,1,true),b=hand(176,1,false);
     const right=back?mirror(a,470):a;
     processHands(config.single?[right]:[b,right],t+=42);
    }
   };
   const cur=counts();penUp=true;yTip=84;feed(false,10);
   penUp=false;feed(false,5);
   for(let k=0;k<8;k++){yTip=113+k*14;feed(false,1)}
   if(pen.state!=='ink')throw Error('pen '+mode);
   feed(true,12);
   if(mode==='disabled'){
    if(counts()!==cur||cleared||pen.state!=='ink')throw Error('disabled');
   }else{
    if(counts()!==cur+1||!cleared||pen.state!=='idle'||!needsOpen)throw Error('flip '+mode);
    feed(false,24);
    if(pen.state!=='idle')throw Error('held pinch restarted');
    penUp=true;feed(false,21);
    // At y=211 the synthetic index is still folded. In single mode the other
    // three raised fingers alone are not a selection. Show a full open palm.
    if(mode==='single'){
     if(!cleared||lastHands.pen.pose!==-1)throw Error('unknown gesture selected');
     yTip=78;feed(false,21);
    }
    if(cleared||needsOpen||!pen.ready)throw Error('re-arm '+mode);
   }
  }
  cam.live=false;config=state;resetInput();syncCameraUI();
  return run.miss===0&&run.score===0&&run.step===0&&events.filter(x=>x.event==='cast').length===initial;
 }""")
 print('PASS cancellation in trials, swapped roles, single right hand, held pinch and opt-out',flush=True)
 score=p.evaluate("""()=>{
 let steps=0;
 complete(pathPreset(1,227,550,325),1);
 if(run.miss!==1)throw Error('missing retry');
 while(run&&steps<20){
  const [e,f]=target();choose(e);complete(pathPreset(f,220,550,325),e);
  if(!run.pending)throw Error('invalid step');
  if(Orbit.flying){$('skipRise').click();$('goOn').click()}
  else{time=run.pending+.02;nextQuest()}
  steps++;
 }
 if(steps!==13||!panel.open||!$('content').textContent.includes('1270'))throw Error('score');
 return steps;
 }""")
 assert score==13
 p.click('#leave')
 assert p.evaluate("""()=>{
 for(let i=0;i<3;i++)complete(pathPreset(i,176,520,330),i);
 return seen.size===10&&effects.at(-1).finale;
 }""")
 p.evaluate("events.length=0")
 p.click('#demo')
 assert p.evaluate("""()=>{
 for(let j=0;j<=210;j++){time=demoStart+j*.1;reel()}
 const a=events.filter(e=>e.source==='demo');return a.length===4&&a.at(-1).form===3;
 }""")
 p.click('#demo')
 p.evaluate("()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Blocked','NotAllowedError')}}")
 p.click('#camera');p.wait_for_function("!cam.loading && $('toast').textContent.includes('权限')")
 p.keyboard.press('1')
 p.mouse.move(365,362);p.mouse.down();p.mouse.move(695,362,steps=10);p.mouse.up()
 assert p.evaluate('lastImprint.form===0')
 p.mouse.move(335,382);p.mouse.down();p.mouse.move(521,295,steps=4);p.keyboard.press("Escape");p.mouse.up()
 assert p.evaluate('cleared&&!manual&&lastImprint.form===0')
 p.keyboard.press('3');p.click('#inspect');p.click('#playInk')
 for idx in [2,0,1]:
  p.locator('#parts button').nth(idx).click()
  assert p.locator('#parts button').nth(idx).get_attribute('aria-pressed')=='true'
 p.locator('#seekInk').evaluate("(el,n)=>{el.value=n;el.dispatchEvent(new Event('input'))}",327)
 assert p.evaluate("$('playInk').textContent==='播放' && $('elapsed').textContent.startsWith('3.3')")
 p.click('#replayInk')
 assert p.evaluate("$('playInk').textContent==='暂停' && +$('seekInk').value<110")
 p.click('#artHelp');p.click('#aboutSpell');p.click('#tryArt')
 print('PASS camera denied, pointer draw, Escape, chapter jump, scrub, replay, help link',flush=True)
 assert p.evaluate("""()=>{
  const cv=S.cv(940,510),c=cv.getContext('2d');
  let total=0;
  for(let e=0;e<3;e++)for(let f=0;f<4;f++){
   const a=f===3?Array.from({length:96},(_,j)=>({x:5*j,y:sin(j*TAU/95)*120})):pathPreset(f,240,0,0);
   const q=I.analyze(a,10);
   if(q.form!==f)throw Error('shape '+e+','+f);
   const r={e,form:f,raw:a,sample:q.p,box:q.box,custom:f===3?S.personal(q.p,q.box,e):null};
   const m=unfolding(cv,r);
   if(m.seed.length!==112||m.n!==S.repeats[e][f])throw Error('seed');
   let frames=new Set();
   for(const t of [1.14,1.91,3.3,4.6,6.2,8.2]){
    m.draw(t);
    const pix=c.getImageData(228,4,484,502).data;
    let code=0;for(let i=0;i<pix.length;i+=16)code=(code*31+pix[i])|0;
    frames.add(code);
   }
   if(frames.size!==6)throw Error('no animation '+e+','+f);
   total++;
  }
  return total===12;
 }""")
 print('PASS 3 elements x 4 patterns with 6 distinct frames per transformation',flush=True)
 p.reload();p.wait_for_function('ready')
 assert p.evaluate("!demoMode && !wisp.taught && rite.step==='invite' && !cam.live")
 p.click('#help');p.click('#againGuide');assert p.evaluate("rite.step==='invite'")
 p.mouse.move(350,310);p.mouse.down();p.mouse.move(700,311,steps=10);p.mouse.up()
 assert p.evaluate("!demoMode&&!rite.step&&!cam.live&&lastImprint.form===0")
 print('PASS next visit restores the invitation after completion, mouse drag takes over',flush=True)
 assert not errors,errors
 print('PASS three chapters, retry, final score 1270/1300, 10 discoveries, demo, camera denial recovery',flush=True)
 b.close()
