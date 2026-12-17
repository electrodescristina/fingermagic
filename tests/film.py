import subprocess,os,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader','--disable-accelerated-2d-canvas'])
 p=b.new_page()
 p.add_init_script('window.requestAnimationFrame=()=>0')
 p.goto(Path('手势魔法师.html').absolute().as_uri())
 p.add_script_tag(content=Path('tests/film.js').read_text(encoding='utf8'))
 proc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','image2pipe','-framerate','24','-i','-','-c:v','libx264','-crf','17','-preset','fast','-threads','3','-pix_fmt','yuv420p','-movflags','+faststart','GestureMage-v2.mp4'],stdin=subprocess.PIPE)
 for i in range(24*24):
  image=p.evaluate('i=>filmFrame(i)',i)
  proc.stdin.write(base64.b64decode(image.split(',')[1]))
  if i%120==0:print(i,flush=True)
 proc.stdin.close();assert not proc.wait()
 print(p.evaluate("events.filter(e=>e.type==='battle').map(e=>e.detail.text)"))
 b.close()
