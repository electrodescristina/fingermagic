import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import math
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1366,'height':835})
 p.context.set_offline(True)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(str(e)),print(e,flush=True)))
 p.goto(Path(sys.argv[1]).absolute().as_uri())
 p.set_default_timeout(6000)
 def snap(n):p.wait_for_timeout(450);p.screenshot(path='qa'+n+'.png',full_page=True,timeout=15000)
 def click(s):p.click(s)
 def label():return p.inner_text('#title')
 snap('first');assert label()=='生机'
 click('#seal')
 box=p.locator('#view').bounding_box()
 def draw(pts):
  for i,(x,y) in enumerate(pts):
   p.mouse.move(box['x']+box['width']/2+x,box['y']+box['height']*.45+y)
   if not i:p.mouse.down()
  p.mouse.up()
 def poly(n,f):
  return [(140*math.sin(i*math.pi*2*f/n),-140*math.cos(i*math.pi*2*f/n)) for i in range(n+1)]
 draw(poly(28,1));print(label(),flush=True);assert label()=='润泽'
 click('#elements button:nth-child(2)');draw(poly(22,1));assert label()=='生机'
 click('#elements button:nth-child(1)');draw(poly(5,2));print(label(),flush=True);assert label()=='光合'
 snap('triple')
 click('#seal');click('#clear');click('#seal');p.keyboard.press('3')
 draw([(-140,0),(-80,1),(30,0),(140,0)]);assert label()=='水炮'
 click('#clear');click('#seal');draw(poly(5,2));assert label()=='甘霖'
 click('[data-mode=geo]');snap('studio');click('#again');click('#patterns button:first-child')
 for key in ['#png','#svg','#saveCode']:
  with p.expect_download() as d:click(key)
  print(d.value.suggested_filename,d.value.path().stat().st_size,flush=True)
 click('[data-mode=book]');snap('book');click('#filters button:nth-child(2)');assert p.locator('.skill').count()==30
 click('#filters button:nth-child(3)');assert p.locator('.skill').count()==30
 click('.skill:nth-child(2)');click('#load');assert label()=='光合'
 with p.expect_download() as d:click('#logs')
 print(d.value.suggested_filename)
 for w in [391,1024]:
  p.set_viewport_size({'width':w,'height':780});assert p.evaluate('document.body.scrollWidth<=innerWidth')
 assert not errors,errors
 print('PASS')
 b.close()
