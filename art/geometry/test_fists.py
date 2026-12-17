import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1280,'height':800})
 p.context.set_offline(True)
 errors=[];p.on('pageerror',lambda e:errors.append(e))
 p.goto(Path(sys.argv[1]).absolute().as_uri())

 p.evaluate("""async src=>{
 const fist=new Image();fist.src=src;await fist.decode();
 const c=document.createElement('canvas');c.width=640;c.height=400;
 const ctx=c.getContext('2d');
 window.show=(gap=148)=>{
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#f5f5f5';ctx.fillRect(0,0,640,400);
  for(let side of [-1,1]){
   ctx.setTransform(side,0,0,1,320+gap*side/2,0);
   ctx.drawImage(fist,60,35,240,240,-88,95,176,176);
  }
 };show();
 window.teststream=c.captureStream(24);setInterval(()=>ctx.fillRect(1,1,2,2),60);
 navigator.mediaDevices.getUserMedia=async()=>teststream;
 const D=new Detector('CPU','IMAGE');await D.ready;
 for(const gap of [128,144,160,176,190,208,230]){
   show(gap);const res=await D.detect(await createImageBitmap(c),1);
   const hands=res.hands.map(h=>handInfo(h,640,400));
   window.diagnostic??=[];diagnostic.push([gap,hands.map(h=>h.state),together(...hands)]);
 }
 D.close();show(160)
 }""",'data:image/jpeg;base64,'+base64.b64encode(Path(sys.argv[2]).read_bytes()).decode())
 print(p.evaluate('diagnostic'),flush=True)
 p.evaluate('show(160)');p.click('#cam')
 p.wait_for_function("document.getElementById('cam').textContent==='关闭摄像头'",timeout=30000)
 try:
  p.wait_for_function("document.getElementById('seal').textContent==='关闭空阵'",timeout=8000)
  p.wait_for_timeout(900);assert p.inner_text('#seal')=='关闭空阵'
  print('PASS simulated two-fist opening with model and sustained-hold debounce',flush=True)
  p.evaluate('show(340)');p.wait_for_timeout(1800)
  p.click('#spells button:nth-child(2)')
  p.evaluate('show(160)')
  p.wait_for_function("document.getElementById('seal').textContent==='开阵'",timeout=9000)
  print('PASS repeated gesture sealed a skill',p.inner_text('#title'),flush=True)
 except Exception as e:
  print('INCONCLUSIVE',e,p.inner_text('#readout'),flush=True)
  raise
 p.click('#cam')
 assert not errors,errors
 b.close()
