"""Playwright integration. Blank input runs real MediaPipe. Synthetic landmarks test the game after inference."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
game=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'Astra-05.html'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--disable-gpu'])
 p=b.new_page(viewport={'width':1120,'height':720});p.context.set_offline(True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(14000)
 p.goto(game.resolve().as_uri())
 p.wait_for_function('ready')
 assert p.locator('.school').count()==3
 assert p.evaluate("""async()=>{const d=new Detector();await d.ready;const r=await d.detect(await createImageBitmap(S.cv(640,360)),42);d.close();return r.hands.length===0}""")
 print('PASS offline file and bundled MediaPipe inference on a blank frame',flush=True)
 p.click('#codex');assert p.locator('.plate').count()==9
 p.locator('.plate').nth(7).click();assert p.evaluate('school===2 && seen.size===0 && !paused')
 p.click('#help');p.click('#toOptions');p.click('#opt-single');p.click('#opt-single');p.click('#back')
 p.keyboard.press('1')
 p.mouse.move(372,320);p.mouse.down();p.mouse.move(752,320,steps=10);p.mouse.up()
 assert p.evaluate('seen.has(0) && effects.at(-1).form===0')
 p.click('#undo');assert p.evaluate('effects.length===0')
 p.keyboard.press('h');assert p.evaluate('viewMode');p.keyboard.press('h')
 with p.expect_download() as snap:p.click('#snapshot')
 assert snap.value.path().stat().st_size>8192
 print('PASS gallery, controls, horizontal drawing, undo, immersive mode, snapshot',flush=True)
 p.evaluate("""()=>{
 const camCanvas=document.createElement('canvas');camCanvas.width=640;camCanvas.height=360;
 const src=camCanvas.captureStream(30),c=camCanvas.getContext('2d');
 setInterval(()=>c.fillRect(2,2,3,3),32);navigator.mediaDevices.getUserMedia=async()=>src;
 window.sel=0;window.yTip=102;window.penUp=true;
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
  return {points:q,side:pen?'Right':'Left',score:.99};
 };
 Detector.prototype.send=async function(msg){
  if(msg.assets)return {ready:true};
  msg.bitmap.close();
  const refs=[hand(176,1,true),hand(470,sel,false)];
  return {hands:Math.random()<.5?refs:refs.reverse(),ms:1}
 }
 }""")
 p.click('#camera');p.wait_for_function('cam.live && pen.ready')
 for i in [1,0,2]:
  p.evaluate('sel='+str(i));p.wait_for_function('school==='+str(i))
 print('PASS synthetic dual-hand stream, mirrored assignment and three elements',flush=True)
 p.evaluate('penUp=false');p.wait_for_function("pen.state==='ink'")
 p.evaluate("""async()=>{sel=0;for(let i=0;i<=15;i++){yTip=102+10*i;await new Promise(r=>setTimeout(r,63))}}""")
 assert p.evaluate("school===2 && pen.state==='ink'")
 p.evaluate('penUp=true')
 p.wait_for_function("events.some(e=>e.source==='camera' && e.e===2 && e.form===1)")
 p.wait_for_function('school===0')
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
 score=p.evaluate("""()=>{
 let steps=0;
 complete(pathPreset(1,227,550,325),1);
 if(run.miss!==1)throw Error('missing retry');
 while(run&&steps<20){
  const [e,f]=target();choose(e);complete(pathPreset(f,220,550,325),e);
  if(!run.pending)throw Error('invalid step');
  time=run.pending+.02;nextQuest();steps++;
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
 p.click('#demo')
 assert p.evaluate("""()=>{
 for(let j=0;j<=210;j++){time=demoStart+j*.1;reel()}
 const a=events.filter(e=>e.source==='demo');return a.length===4&&a.at(-1).form===3;
 }""")
 p.click('#demo')
 p.evaluate("()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Blocked','NotAllowedError')}}")
 p.click('#camera');p.wait_for_function("!cam.loading && $('toast').textContent.includes('权限')")
 assert not errors,errors
 print('PASS three chapters, retry, final score 1270/1300, 10 discoveries, demo, camera denial recovery',flush=True)
 b.close()
