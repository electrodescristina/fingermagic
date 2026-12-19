"""Run the built page under two Chromium autoplay policies. Check real Web Audio samples."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
source = Path(__file__).resolve().parents[1] / 'Astra-08.html'
with sync_playwright() as pw:
 for policy in ['no-user-gesture-required','document-user-activation-required']:
  browser = pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu','--disable-features=MediaEngagementBypassAutoplayPolicies,PreloadMediaEngagementData','--autoplay-policy='+policy])
  page = browser.new_page(viewport={'width':960,'height':630})
  page.set_default_timeout(18000)
  page.route('**/*',lambda r:r.fulfill(path=source,content_type='text/html') if r.request.resource_type=='document' else r.abort())
  page.add_init_script("""localStorage.setItem('astra.8.settings', JSON.stringify({quiet:true,smoothing:64}));
  addEventListener('load',()=>{
   const check=setInterval(()=>{
    if(!ready)return;
    clearInterval(check);
    window.testNode=sound.ctx.createAnalyser();sound.out.connect(testNode);
    window.level=()=>{const data=new Float32Array(testNode.fftSize);testNode.getFloatTimeDomainData(data);return Math.max(...data.map(Math.abs))};
    setTimeout(()=>console.log('initial',sound.ctx.state,sound.on,!!sound.started,level()===0,navigator.userActivation.hasBeenActive),780);
   },100)
  })""")
  # Capture initial state in the page. Browser automation evaluate() may grant transient activation.
  with page.expect_console_message(predicate=lambda m:m.text.startswith('initial ')) as observed:
   page.goto('https://synthetic.test/play')
  state=observed.value.text
  print(state,flush=True)
  if policy=='document-user-activation-required':
   assert state=='initial suspended true false true false'
   page.click('#help')
  else:
   assert state.startswith('initial running true true ') and state.endswith(' false')
  assert page.evaluate("sound.on && sound.ready && config.smoothing===64 && $('sound').getAttribute('aria-pressed')==='true' && !cam.live")
  page.wait_for_function("sound.ctx.state==='running' && sound.started && level()>.0001")
  if policy=='document-user-activation-required':page.click('#close')
  page.keyboard.press('m')
  page.wait_for_function("!sound.on && sound.out.gain.value<.0001 && level()<.0002")
  page.click('#sound')
  page.wait_for_function("sound.on && level()>.0001")
  print('PASS',policy,'ambient signal, mute and resume',flush=True)
  browser.close()
