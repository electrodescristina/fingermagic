"""Offline browser test. The second half injects synthetic landmarks, not measured live performance."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys,math,json,csv,io
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1366,'height':835})
 p.context.set_offline(True)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print(e,flush=True)))
 p.goto(Path(sys.argv[1]).absolute().as_uri())
 p.set_default_timeout(15000)
 click=p.click
 def wait(s,t):p.wait_for_function("([s,t])=>document.querySelector(s).textContent===t",arg=[s,t])
 def csvfile(s):
  with p.expect_download() as d:click(s)
  return list(csv.reader(io.StringIO(d.value.path().read_text(encoding='utf-8-sig'))))
 click('[data-mode=practice]')
 wait('#target','竖线')
 p.wait_for_timeout(950);p.screenshot(path='guide.png',full_page=True)
 box=p.locator('#view').bounding_box()
 def draw(pts):
  for i,(x,y) in enumerate(pts):
   p.mouse.move(box['x']+box['width']/2+x,box['y']+box['height']*.45+y)
   if not i:p.mouse.down()
  p.mouse.up()
 for pts in [[(0,-110),(0,110)],[(-15,-96),(-10,-105),(0,-112),(3,-92),(2,-20),(1,120)],[(-145,0),(145,0)],[(-82,82),(82,-82)]]:
  draw(pts)
 for n,f in [(36,1),(5,2)]:
  draw([(117*math.sin(i*math.pi*2*f/n),-117*math.cos(i*math.pi*2*f/n)) for i in range(n+1)])
 wait('#count','6');wait('#accuracy','100%')
 click('#retry');wait('#count','5')
 draw([(-100,0),(100,0)])
 wait('#accuracy','83%');assert len(csvfile('#scores'))==7
 p.screenshot(path='trial.png',full_page=True)
 for width in [390,960,1280]:
  p.set_viewport_size({'width':width,'height':800})
  assert p.evaluate('document.body.scrollWidth<=innerWidth')
 print('PASS 6 mouse prompts + undo + wrong class + scores + layout',flush=True)
 p.evaluate("""()=>{
 const cv=document.createElement('canvas');cv.width=640;cv.height=360;
 window.dummy=cv.captureStream(25);let c=cv.getContext('2d');
 setInterval(()=>c.fillRect(2,2,2,2),40);navigator.mediaDevices.getUserMedia=async()=>dummy;
 window.pinch=1.2;window.curY=92;window.hideHand=false;
 Detector.prototype.send=async function(msg){
  if(msg.assets)return {ready:true};
  msg.bitmap.close();
  const pts=Array.from({length:21},(_,j)=>({x:(190+(j%5)*5)/640,y:190/360}));
  pts[0]={x:200/640,y:240/360};pts[9]={x:200/640,y:160/360};
  pts[8]={x:200/640,y:curY/360};pts[4]={x:(200+pinch*80)/640,y:curY/360};
  return {hands:hideHand?[]:[{points:pts,side:'Right',score:.98}],ms:7}
 }
 }""")
 click('#skeleton');click('#calibrate')
 wait('#calPrompt','拇指与食指轻捏，保持不动')
 p.evaluate('pinch=.18')
 p.wait_for_selector('#calBox',state='hidden')
 assert p.inner_text('#dLabel')!='落笔 ≤ 0.34'
 wait('#count','0');wait('#source','摄像头 · 单手')
 p.evaluate('pinch=1.1')
 p.wait_for_function("document.querySelector('#readout').textContent.includes('捏合起笔')")
 p.evaluate('pinch=.16')
 p.wait_for_function("document.querySelector('#readout').textContent.includes('正在画')")
 p.evaluate("""async()=>{for(let j=0;j<16;j++){curY=95+j*11;await new Promise(r=>setTimeout(r,64))}}""")
 p.evaluate('pinch=1.09')
 wait('#count','1');wait('#accuracy','100%')
 click('#miss');wait('#accuracy','50%')
 rows=csvfile('#scores')
 assert len(rows)==9 and rows[1][1]=='camera' and rows[2][7]=='1' and rows[3][1]=='mouse'
 with p.expect_download() as report:click('#report')
 body=report.value.path().read_text(encoding='utf-8')
 assert '50.0%' in body and '83.3%' in body and body.count('<table>')==2 and '<script' not in body
 print('PASS report separates two confusion matrices and counts manually indicated misses',flush=True)
 p.evaluate("hideHand=true")
 p.wait_for_function("document.querySelector('#readout').textContent.includes('未入镜')")
 frames=csvfile('#frames')
 assert len(frames)>10 and all(len(r)==len(frames[0]) for r in frames) and any(r[8]=='1' for r in frames) and any(not r[8] for r in frames[1:])
 click('[data-mode=mix]');wait('#cam','关闭摄像头')
 click('[data-mode=practice]');wait('#count','2')
 click('#swap');wait('#dLabel','落笔 ≤ 0.34')
 click('#swap');assert p.inner_text('#dLabel')!='落笔 ≤ 0.34'
 click('#resetFit');wait('#dLabel','落笔 ≤ 0.34')
 click('#cam');wait('#count','6')
 assert not errors,errors
 print('PASS simulated landmarks / side-specific calibration / stroke / manual miss / frames with ID and missing / camera continuity and input separation',flush=True)
 b.close()
