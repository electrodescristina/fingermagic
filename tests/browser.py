"""End-to-end browser test. Run model.py first for the six cached test photos."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,os,math
root=Path.cwd()
src={p.stem:'data:image/jpeg;base64,'+base64.b64encode(p.read_bytes()).decode() for p in Path('tests/cache').glob('*.jpg')}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1366,'height':850})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'手势魔法师.html').as_uri())
 p.context.set_offline(True)
 def js(s):return p.evaluate(s)
 def click(s):p.locator(s).click(timeout=8000)
 def wait(s,t=15000):p.wait_for_function(s,timeout=t)
 try:
  for e in ['fire','water','bolt']:
   for f in ['line','pillar','ring']:
    js(f"""()=>{{document.querySelector('[data-element={e}]').click();document.querySelector('[data-form={f}]').click()}}""")
    assert js('scene.el+"-"+scene.glyph')==e+'-'+f
  js("""()=>{for(let form of glyphs){
   let pts=Array.from({length:29},(_,i)=>form==='ring'?[390+115*Math.cos(Math.PI*i/14),320+115*Math.sin(Math.PI*i/14)]:form==='line'?[250+i*12,300]:[350,155+i*12]);
   const box=view.getBoundingClientRect();
   for(const [i,[x,y]] of pts.entries()){
    let a={clientX:box.left+x,clientY:box.top+y,button:0,isPrimary:true,pointerId:1};
    if(!i){view.setPointerCapture=()=>{};view.onpointerdown(a)}
    else if(i===pts.length-1)view.onpointerup(a);else view.onpointermove(a)
   }
   if(scene?.glyph!==form)throw Error(form);
  }}""")
  assert js('trials.length')==0
  print('nine previews and three pointer gestures passed',flush=True)
  js("""()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('blocked','NotAllowedError')}}""")
  click('#cam');wait("events.some(e=>e.type==='error')&&!loading")
  print('camera denial passed',flush=True)
  p.evaluate("""async sources=>{
   const imgs={}; for(const [k,v] of Object.entries(sources)){
    const im=imgs[k]=new Image();im.src=v;await im.decode();
   }
   const canvas=document.createElement('canvas');canvas.width=640;canvas.height=400;
   const g=canvas.getContext('2d');g.setTransform(-1,0,0,1,640,0);
   window.poseAt=(fist=false,x=415)=>{
    if(window.leftTest)g.setTransform(1,0,0,1,0,0);
    g.fillStyle='white';g.fillRect(0,0,640,400);
    g.drawImage(imgs.left_hands,0,0,360,382,10,28,290,308);
    if(fist)g.drawImage(imgs.fist,60,35,240,240,x-115,74,225,225);
    else g.drawImage(imgs.right_hands,360,0,360,382,x-137,28,277,294);
   }; poseAt(); window.mock=canvas.captureStream(25);
   setInterval(()=>canvas.getContext('2d').fillRect(0,0,1,1),45);
   navigator.mediaDevices.getUserMedia=async()=>mock;
  }""",src)
  if os.getenv('PEN_LEFT'):
   js("()=>{window.leftTest=true;poseAt()}")
  else:
   p.uncheck('#swap')
  click('#cam');wait('live&&frame>5')
  print('camera',js('readings.textContent'),flush=True)
  click('[data-page="lab"]')
  p.select_option('#task','static');p.select_option('#expectPose','water');click('#arm');wait('trials.length===1')
  assert js('trials[0].pose')=='water'
  p.select_option('#task','combo');click('#arm');wait("caster.armed && caster.stable==='water'")
  js('poseAt(true,380)');wait("caster.state==='drawing'",5000)
  for x in range(385,531,12):
   js(f'poseAt(true,{x});window.ff=frame');wait('frame>ff')
  js('poseAt(false,500)');wait('trials.length===2')
  print('cast',js('[trials[1].pose,trials[1].glyph,trials[1].reason]'),flush=True)
  assert js("trials[1].glyph==='line'&&trials[1].pose==='water'")
  p.select_option('#task','still');click('#arm');wait('trials.length===3')
  assert js('trials[2].rawPx!=null')
  click('#arm');click('#miss');assert js('trials.length')==4
  click('#report');assert js("paper.innerText.includes('静态分类') && paper.innerText.includes('双手组合')")
  pdf=p.pdf(format='A4')
  assert len(pdf)>7000
  if os.getenv('TEST_PDF'):Path(os.environ['TEST_PDF']).write_bytes(pdf)
  p.keyboard.press('Escape');click('#cam')
  for selector in ['#json','#csv','[data-page=logs]','#frames','#events']:
   if selector.startswith('['):click(selector);continue
   with p.expect_download() as d:click(selector)
   assert d.value.path().stat().st_size>100
   print(d.value.suggested_filename,d.value.path().stat().st_size,flush=True)
  assert not errors,errors
  print('PASS offline browser, synthetic camera, trial recording, report & exports')
 except Exception as e:
  print(errors,js('events.slice(-10)'),js('trials.map(t=>[t.pose,t.glyph,t.reason])'))
  raise
 finally:b.close()
