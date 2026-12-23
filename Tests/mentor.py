"""Verify the live lesson against game transforms, using synthetic decoded hands."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
game=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'Astra-09.2.html'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu'])
 p=b.new_page(viewport={'width':1280,'height':760});p.context.set_offline(True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(11800)
 run=p.evaluate
 def check(s):assert run(s),s
 def step(k):
  try:p.wait_for_function("Mentor.step==='"+k+"'")
  except Exception:
   print(run("[Mentor.step,$('lessonVoice').textContent,Orbit.grabbed,Orbit.rotating,Orbit.focus?.space,events.slice(-4)]"),errors[:1]);raise
 p.goto(game.resolve().as_uri());p.wait_for_function('ready')
 p.click('#quickStars');step('move')
 check('Orbit.active&&Orbit.access&&!Orbit.unlocked&&effects.length===3')
 p.wait_for_function("$('lessonVoice').textContent.includes('拖动')")
 run("""()=>{
  cam.live=true;syncCameraUI();Mentor.tick();
  window.state=()=>JSON.stringify(effects.map(q=>q.space));
  window.t=5000;
  window.h=(i,x,y,pinch=.92,palm=.2)=>({id:i,pos:{x,y},tip:{x,y},pose:1,v:[1,1,1,1],pinch,palm,facing:i===1?-.8:.8});
  window.L=(...a)=>h(1,...a);window.R=(...a)=>h(2,...a);
  window.feed=(n,l,r)=>{for(let j=0;j<n;j++)Orbit.handle({pen:l,select:r},t+=40)};
  window.cross=()=>{for(const a of [.22,.22,.17,.08,-.057,-.095,-.095,-.085])feed(1,L(.5-a,.38),R(.5+a,.38))};
  window.openX=()=>{for(const a of [-.025,.085,.16,.226,.23,.23])feed(1,L(.5-a,.38),R(.5+a,.38))};
  window.push=()=>{for(let j=0;j<24;j++){let s=1+Math.max(0,j-7)*.046;feed(1,L(.28,.36,.9,.19*s),R(.71,.37,.9,.19*s))}};
  feed(8,null,null);push();feed(8,null,null);
 }""")
 p.wait_for_function("$('lessonVoice').textContent.includes('抬起你的左手')")
 check("!Orbit.firing&&Mentor.step==='move'")
 run("feed(6,L(.31,.29),null);feed(5,L(.31,.29,.1),null);feed(5,L(.31,.29),null);feed(5,null,null)")
 p.wait_for_timeout(950);check("!Orbit.grabbed&&Mentor.step==='move'")
 print("PASS automatic start, input-specific hint, no false progress on idle or stationary pinch, no premature launch")
 run("feed(6,L(.31,.29),null);feed(5,L(.31,.29,.1),null);feed(15,L(.38,.32,.1),null);feed(6,L(.38,.32),null)")
 step('turn')
 run("feed(6,null,R(.67,.3));feed(6,null,R(.67,.3,.1));feed(15,null,R(.76,.4,.1));feed(7,null,R(.76,.4))")
 step('scale')
 print("PASS left-hand translation and right-hand rotation advance on distinct transform changes")
 run("$('recenter').click();feed(6,L(.31,.31),R(.66,.31));feed(5,L(.31,.31,.12),R(.66,.31));feed(7,L(.31,.31,.12),R(.66,.31,.1));feed(15,L(.24,.31,.12),R(.76,.31,.10));feed(9,null,null)")
 step('gap')
 run("$('recenter').click();feed(6,L(.31,.31),R(.71,.41));feed(7,L(.31,.31,.12),R(.71,.41));feed(14,L(.31,.31,.12),R(.71,.21));feed(9,null,null)")
 step('weave')
 print("PASS two pinches scale, one pinch plus an open palm moves the layers")
 run("window.keep=state();cross()")
 check("Orbit.active&&Mentor.armed&&Mentor.step==='weave'")
 run("feed(3,null,null);openX()");step('back')
 check("!Orbit.active&&keep===state()")
 run("feed(20,null,null);cross();openX()");step('send')
 check("Orbit.active&&keep===state()")
 print("PASS gold X, temporary tracking loss, open both directions, round trip retains layout")
 run("feed(18,null,null);push()");check("Orbit.firing")
 step('done');check("Orbit.active&&!Orbit.firing&&state()===keep")
 print("PASS final practice push and automatic restoration of every spell")
 if p.is_visible('#exitLesson'):p.click('#exitLesson')
 p.click('#help');p.click('#replayLesson');step('move')
 p.click('#passLesson');step('turn');p.click('#exitLesson')
 check("!Mentor.step&&state()===keep")
 p.click('#help');p.click('#autoLesson');p.click('#close')
 p.reload();p.wait_for_function('ready');p.click('#quickStars')
 check("config.orbitLesson===false&&!Mentor.step&&Orbit.active")
 p.click('#help');p.click('#replayLesson');step('move')
 run("cam.live=true;config.single=true;syncCameraUI();Mentor.tick()");p.click('#passLesson')
 p.wait_for_function("$('lessonVoice').textContent.includes('精调')")
 print('PASS skip, exit, persisted opt-out, manual replay, single-hand guidance')
 for w,h in [(1280,760),(390,844),(360,640),(800,390)]:
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(340)
  check("""['passLesson','exitLesson','shiftMode','adjustStar','camera','sendStars'].every(id=>{const e=$(id),b=e.getBoundingClientRect();
   return b.left>=0&&b.bottom<=H&&e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))})""")
 print('PASS lesson and game controls reachable at four viewport sizes')
 p.set_viewport_size({'width':1280,'height':760})
 p.reload();p.wait_for_function('ready')
 p.click('#help');p.click('#replayLesson');step('move')
 run("$('recenter').click()")
 p.mouse.move(640,340);p.mouse.down();p.mouse.move(712,350,steps=6);p.mouse.up();step('turn')
 p.mouse.move(714,351);p.mouse.down(button='right');p.mouse.move(828,329,steps=6);p.mouse.up(button='right');step('scale')
 p.click('#adjustStar');p.locator('#os').focus();p.keyboard.press('End');step('gap')
 if not p.is_visible('#gap'):p.click('#adjustStar')
 p.locator('#gap').focus();p.keyboard.press('End');step('weave')
 p.keyboard.press('q');step('back');p.click('#shiftMode');step('send');p.click('#sendStars');step('done')
 check("!Orbit.unlocked&&effects.length===3")
 assert not errors,errors
 print('PASS mouse-only lesson, sliders, Q and button alternatives from drawing, no progress modification')
 # Start the shipped camera pipeline against an offline generated stream. The
 # worker really runs on this frame, which contains no hands. Inject decoded
 # hands separately only after stopping the stream.
 run("""()=>{
  navigator.mediaDevices.getUserMedia=async()=>{
   const c=document.createElement('canvas');c.width=640;c.height=360;
   const g=c.getContext('2d');g.fillStyle='#078cd1';
   const draw=()=>g.fillRect(0,0,640,360);draw();setInterval(draw,80);return c.captureStream(12)
  };
 }""")
 p.click('#help');p.click('#replayLesson');step('move');p.click('#camera')
 p.wait_for_function("cam.live&&!rite.step&&Mentor.step==='move'&&$('lessonVoice').textContent.includes('左手')",timeout=28000)
 p.wait_for_function("$('mirror').getContext('2d').getImageData(8,70,1,1).data[2]>140")
 check('!config.real&&Orbit.active')
 p.click('#help');p.click('#replaySweep');step('weave')
 p.wait_for_function("$('lessonVoice').textContent.includes('一起入镜')",timeout=24000)
 check("$('lessonCount').textContent==='1 / 2'&&!rite.step&&$('passLesson').hidden")
 p.click('#camera');p.wait_for_function('!cam.live')
 print('PASS built-in detector on a synthetic camera stream, no drawing-rite overlap, no-hands tip in isolated practice')
 run("""()=>{
  cam.live=true;syncCameraUI();Mentor.tick();window.keep=JSON.stringify(effects.map(q=>q.space));
  window.t=30000;window.tickHand=a=>{
   const f=i=>({id:i+1,pos:{x:.5+(i?1:-1)*a,y:.38},tip:{x:.5+(i?1:-1)*a,y:.3},
      pose:1,v:[1,1,1,1],pinch:.91,palm:.19,facing:i?.78:-.78});
   Orbit.handle({pen:f(0),select:a===null?null:f(1)},t+=40)
  };
  window.doX=()=>{for(let j=0;j<20;j++)tickHand(.225);
    for(let a of [.17,.085,-.06,-.09,-.09,-.09,-.035,.07,.16,.216,.23,.23])tickHand(a)};
  tickHand(null)
 }""")
 p.wait_for_timeout(1150);run('tickHand(null)')
 p.wait_for_function("$('lessonVoice').textContent.includes('只看见一只手')")
 run('doX()');step('back');check("$('lessonCount').textContent==='2 / 2'")
 run('doX()');step('done')
 check("Orbit.active&&!Orbit.firing&&keep===JSON.stringify(effects.map(q=>q.space))")
 assert not errors,errors
 print('PASS one-hand troubleshooting, two X sweeps finish isolated practice with no launch or displacement')
 b.close()
