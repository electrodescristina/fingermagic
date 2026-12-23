"""V9 interaction and unlock checks. Run with Playwright Chromium, wholly offline."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys
game=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'Astra-09.2.html'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu'])
 p=b.new_page(viewport={'width':1180,'height':720},has_touch=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(23000)
 p.context.set_offline(True);p.goto(game.absolute().as_uri());p.wait_for_function('ready')
 def snap(k):
  if os.environ.get('CAPTURE'):p.screenshot(path=str(Path(os.environ['CAPTURE'])/(k+'.jpg')),quality=88)
 def check(expr):
  assert p.evaluate(expr),expr
 p.click('#shiftMode');p.wait_for_function('Orbit.waiting')
 snap('reveal')
 p.click('#touchStar');check("Orbit.active&&!Orbit.unlocked&&Orbit.focus.e===2")
 x,y,z=p.evaluate("(()=>{const m=Orbit.focus.space;return [m.x*W,m.y*H,m.z]})()")
 p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+176,y+46,steps=6);p.mouse.up()
 check('Orbit.focus.space.x>.62&&Orbit.focus.space.y>.47&&!manual&&!lastImprint')
 p.mouse.wheel(0,-125);p.wait_for_function('Orbit.focus.space.z>'+str(z+.05))
 p.click('#adjustStar');p.click('#recenter');check('Orbit.focus.space.x===.5&&Orbit.focus.space.z===0')
 p.locator('#op').focus();p.keyboard.press('End');check('Orbit.focus.space.pitch>1.30')
 p.click('#recenter')
 client=p.context.new_cdp_session(p)
 def touch(action,points):
  client.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=[dict(id=i,x=x,y=y) for i,(x,y) in enumerate(points)]))
 touch('Start',[(531,322)])
 touch('Start',[(531,322),(658,322)])
 touch('Move',[(513,285),(681,359)])
 touch('End',[])
 check('Orbit.focus.space.scale>1.2&&Orbit.focus.space.roll>.25')
 p.click('#shiftMode');check("!Orbit.unlocked&&!Orbit.active&&effects.length===3&&!localStorage.getItem('astra.9.orbit')")
 print('PASS opening preview, full animation, mouse drag, wheel, slider, reset, two-touch scale/rotate and preview isolation')
 p.click('#journey')
 p.evaluate("""()=>{for(let i=0;i<3;i++){
  let [e,f]=target();choose(e);complete(pathPreset(f,210,550,320),e);
  if(i<2){time=run.pending+.2;nextQuest()}
 }}""")
 check('Orbit.flying&&Orbit.unlocked&&run.score===300&&effects.at(-1).imprint===lastImprint')
 p.click('#skipRise')
 p.evaluate("""()=>{
  const box=$('touchStar').getBoundingClientRect();
  const x=((box.left+box.width/2)/W-.5)/1.42+.31,y=((box.top+box.height/2)/H-.10)/1.62+.10;
  for(let j=0;j<14;j++)Orbit.handle({pen:{id:91,tip:{x,y},pos:{x,y},pinch:j<4?1:.1,palm:.19,facing:-.8}},j*45+1000)
 }""")
 check('Orbit.active&&!Orbit.grabbed&&!Orbit.flying&&!run&&Orbit.focus.imprint===lastImprint&&effects.length===3')
 p.click('#resumeRun');check('run.level===1&&run.step===0&&run.score===300&&!Orbit.active')
 p.reload();p.wait_for_function("ready");check("Orbit.unlocked&&!Orbit.active")
 p.click('#help');p.click('#reviewOrbit');p.click('#skipRise');p.click('#goOn')
 check("Orbit.unlocked&&!Orbit.flying&&!Orbit.active&&document.querySelector('.school.selected')!==null")
 print('PASS chapter I last stroke retained, skip, hand menu, no click-through, 300 points resume, persisted unlock')
 # Synthetic MediaPipe output, through tracking, classification, turnover and pen.
 p.evaluate("""()=>{
  leaveRite();clearStage(true);choose(1);complete(pathPreset(2,230,W*.5,H*.43),1);
  window.make=(x,pen,pinch,back=false)=>{
   const pt=(u,v)=>({x:(x+u)/640,y:v/360}),q=Array.from({length:21},()=>pt(0,202));
   q[0]=pt(0,248);q[4]=pt(-20,190);
   for(let i=0;i<4;i++)for(let j=0;j<4;j++)q[5+i*4+j]=pt(20*i-30,[168,133,105,78][j]);
   if(pen){q[8]=pt(0,109);q[4]=pt(pinch?9:81,109)}
   if(back)for(const p of q)p.x=2*x/640-p.x;
   return {points:q,side:pen?'Right':'Left',score:.99}
  };
  let t=1000;
  window.sim=(n,pinch,back,x=198)=>{for(let j=0;j<n;j++)processHands([make(x,true,pinch),make(471,false,false,back)],t+=40)};
  sim(11,false,false);sim(6,true,false)
 }""")
 check("pen.state==='ink'")
 p.evaluate("sim(17,true,true,231)")
 check("!Orbit.active&&cleared&&!Orbit.grabbed&&pen.state==='idle'&&effects.length===1&&events.filter(e=>e.event==='cast').length===1")
 p.evaluate("sim(8,true,false);sim(13,true,true)")
 check("!Orbit.active&&cleared&&effects.length===1&&pen.state==='idle'")
 print('PASS right-hand flip cancels an unfinished stroke, sustained back never repeats, palm re-arm, open before re-grab')
 p.evaluate('''()=>{
  for(const gap of [320,320,320,270,182,109,62,-57,-96,-111,-111,-108,-57,61,128,210,274,308,320])processHands([make(320-gap/2,true,false),make(320+gap/2,false,false)],window.ct=(window.ct||3200)+40)
 }''')
 check("Orbit.active&&events.filter(e=>e.event==='orbit-mode'&&e.byHand).length===1")
 print('PASS crossed hands sweeping apart toggle only once via real tracking pipeline')
 p.click('#adjustStar');p.click('#recenter')
 p.evaluate("""()=>{
  let t=5000;
  window.pointHand=(x,y,pinch,palm=.2,id=1)=>({id,palm,facing:id===1?-.72:.74,pinch,tip:{x,y},pos:{x,y}});
  window.feed=(n,l,r)=>{for(let j=0;j<n;j++)Orbit.handle(config.swap?{pen:r,select:l}:{pen:l,select:r},t+=40)};
  window.L=(...a)=>pointHand(...a);window.R=(x,y,pinch,size)=>pointHand(x,y,pinch,size,2);
  window.m=Orbit.focus.space;
  feed(6,L(.31,.31,.9),R(.66,.31,.9));feed(5,L(.31,.31,.16),R(.66,.31,.9))
 }""")
 check('Orbit.grabbed&&Math.abs(m.x-.5)<.01')
 p.evaluate("feed(14,L(.39,.34,.12,.27),R(.66,.31,.9))")
 check("m.x>.593&&m.z>.25&&m.y>.48&&Orbit.grabbed")
 p.evaluate("window.at=JSON.stringify(m);feed(3,null,R(.66,.31,.9))");check("JSON.stringify(m)===at&&Orbit.grabbed")
 p.evaluate("feed(6,L(.39,.34,.13,.27),R(.66,.31,.15));feed(15,L(.32,.29,.11,.23),R(.74,.5,.1,.28))")
 check("Orbit.grabbed&&m.scale>1.36&&m.roll>.29&&m.pitch>.9")
 p.evaluate("window.prev={...m};feed(9,L(.32,.29,.11,.23),R(.74,.5,.93,.28))")
 check("Orbit.grabbed&&Math.hypot(m.x-prev.x,m.y-prev.y)<.02")
 p.evaluate("feed(9,null,null);feed(8,L(.15,.19,.11),null)")
 check("!Orbit.grabbed&&Math.hypot(m.x-prev.x,m.y-prev.y)<.02")
 p.click('#recenter');p.click('#setup');p.uncheck('#opt-orbitDepth');p.click('#back')
 p.evaluate("""()=>{config.swap=true;feed(5,L(.31,.31,.9),null);feed(5,L(.31,.31,.12),null);
 feed(15,L(.4,.36,.1,.34),null)}""")
 check("Orbit.grabbed&&m.z===0&&m.x>.59")
 p.evaluate('feed(1,L(.4,.36,.1,.34,89),null)');check('!Orbit.grabbed')
 p.evaluate("config.swap=false;config.single=true;Orbit.reset()");p.click('#recenter')
 p.evaluate('feed(5,L(.5,.31,.9),null);feed(4,L(.5,.31,.12),null);feed(12,L(.63,.29,.1),null)')
 check("Orbit.grabbed&&m.x>.61&&pen.state==='idle'")
 print('PASS single and dual grab, translation, depth on/off, tilt, scale, rotation, dropout, ID change, swap and single-hand control')
 p.keyboard.press('q');check("!Orbit.active&&!Orbit.grabbed")
 p.evaluate('config.single=false;config.swap=false;leaveRite();clearStage(true);choose(1);complete(pathPreset(0,142,.26*W,H*.49),0);complete(pathPreset(1,142,.72*W,H*.45),2)')
 p.keyboard.press('q');check('Orbit.active&&effects.length===2')
 p.mouse.move(307,353);p.mouse.down();p.mouse.move(430,347,steps=4);p.mouse.up()
 check("Orbit.focus.e===0&&effects[0].space.x>.34&&effects[1].space.x>.71")
 p.click('#free');check("!Orbit.active&&effects.length===2&&effects[0].space.x>.34")
 p.keyboard.press('q')
 print("PASS drag one of two existing sigils and retain both after returning to draw")
 p.evaluate('cam.live=true;syncCameraUI()')
 for w,h in [(1180,720),(390,844),(360,640),(800,390)]:
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(380)
  snap('controls'+str(w))
  check("""['shiftMode','adjustStar','camera','sendStars'].every(id=>{const b=$(id).getBoundingClientRect();
    return b.left>=0&&b.bottom<=H&&$(id).contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))})""")
 assert not errors,errors
 print('PASS camera HUD access at four sizes, no uncaught errors')
 b.close()
