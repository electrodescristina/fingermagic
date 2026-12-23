"""Offline spatial interaction acceptance. Camera observations are synthetic."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
game=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'Astra-09.2.html'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--disable-gpu'])
 p=b.new_page(viewport={'width':1280,'height':760});p.context.set_offline(True)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(22000)
 def check(s):assert p.evaluate(s),s
 def snap(k):
  if os.environ.get('CAPTURE'):p.screenshot(path=str(Path(os.environ['CAPTURE'])/(k+'.jpg')),quality=91)
 p.goto(game.resolve().as_uri());p.wait_for_function('ready')
 p.click('#quickStars');p.wait_for_timeout(1050)
 check('Orbit.active&&Orbit.access&&!Orbit.unlocked&&effects.length===3')
 snap('three')
 p.evaluate("""()=>{
   window.m=Orbit.focus.space;window.init=structuredClone(m);
   window.set=(id,n)=>{$(id).value=n;$(id).oninput()};
   window.match=(a,b)=>Rotor.basis(a).flat().every((n,i)=>Math.abs(n-Rotor.basis(b).flat()[i])<1e-6);
   window.assert=(e,n)=>{if(!e)throw Error(n)};
   for(const [i,k] of ['op','oy','oroll'].entries()){
    set(k,0);const zero=structuredClone(m);
    for(let v=-360;v<=360;v+=5){
     set(k,v); const proj=Cosmos.project(m);
     assert([...proj.X,...proj.Y,...proj.N].every(Number.isFinite),'finite');
     assert(Math.abs(Math.hypot(...proj.N)-1)<1e-6,'unit');
     const q=proj.point(0,0,Cosmos.span(m)*.43);
     assert(Cosmos.hit(m,q)<.01,'pick at '+v);
     if(v%360===0)assert(match(m,zero),'full turn '+k);
    }
    set(k,0);
   }
   set('gap',0);set('op',90);let a=Cosmos.project(m);
   assert(Cosmos.span(m)===0,'collapse');
   set('gap',200);assert(Math.abs(a.point(0,0,.86).y-a.y)>a.r*.8,'open');
   set('op',180);assert(Cosmos.project(m).N[2]<-.99,'back side');
   set('op',0);set('oy',0);set('oroll',0);
 }""")
 p.mouse.move(620,330);p.mouse.down(button='right');p.mouse.move(620+760*.58,330,steps=14);p.mouse.up(button='right')
 check("Math.abs(m.yaw-2*Math.PI)<.02&&Cosmos.project(m).N[2]>.999")
 p.evaluate("set('op',116);set('gap',170);set('oz',36);window.kept=JSON.stringify(m)")
 p.keyboard.press('q');p.evaluate('time+=40;render()')
 check("!Orbit.active&&effects.length===3&&JSON.stringify(m)===kept")
 p.evaluate("""()=>{
   for(let i=0;i<4;i++){choose(i%3);complete(pathPreset(i%3,190,W*.5,H*.45),i%3)}
   time+=35;render()
 }""")
 check("effects.length===6&&effects.every(q=>q.life===Infinity)&&JSON.stringify(m)===kept")
 p.keyboard.press('q');check("Orbit.active&&effects.length===6&&JSON.stringify(m)===kept&&$('addStar').disabled")
 p.click('#arrange');p.wait_for_timeout(1690);snap('six')
 print('PASS 3-axis full rotations at 5-degree increments, edge-on and back hits, right-button turn, spread, six persistent overlapping spells and exact placement across switches')
 p.click('#parade');p.wait_for_timeout(1520);p.click('#parade')
 check("effects.every(q=>q.space.z>=-.61&&q.space.z<=.61)")
 p.evaluate("""()=>{
   window.state=()=>JSON.stringify(effects.map(q=>q.space));
   window.six=state();
   window.t=5000;
   window.h=(i,x,y,pinch=.92,palm=.2)=>({id:i,pos:{x,y},tip:{x,y},pose:1,v:[1,1,1,1],pinch,palm,facing:i===1?-.8:.8});
   window.feed=(n,l,r)=>{for(let j=0;j<n;j++)Orbit.handle({pen:l,select:r},t+=40)};
   window.push=(scale,one=false)=>feed(1,h(1,.28,.36,.9,.19*scale),h(2,.71,.37,.9,.19*(one?1:scale)));
   for(let j=0;j<20;j++)push(1+Math.max(0,j-7)*.05,true);
   assert(!Orbit.firing,'asymmetric');
   feed(6,null,null);
   for(let j=0;j<20;j++)push(1+Math.max(0,j-7)*.018);
   assert(!Orbit.firing,'too short');
   feed(7,null,null);
   for(let j=0;j<24;j++)push(1+Math.max(0,j-7)*.046);
   assert(Orbit.firing,'deliberate');
 }""")
 p.wait_for_timeout(610);snap('launch')
 p.wait_for_function('!Orbit.firing');check("effects.length===0&&Orbit.active")
 p.click('#recall');check('state()===six')
 print('PASS six-body orbit and launch, one palm ignored, short push ignored, long push launches, exact recall')
 p.evaluate("""()=>{
  window.t+=2200; // Synthetic time also advances during the launch animation.
  $('shiftMode').click();clearStage(true);choose(1);complete(pathPreset(2,208,W*.5,H*.45),1);$('shiftMode').click();$('recenter').click();
  window.m=Orbit.focus.space;
  feed(6,h(1,.31,.31),h(2,.71,.41));feed(7,h(1,.31,.31,.12),h(2,.71,.41));
  feed(14,h(1,.31,.31,.12),h(2,.71,.21));assert(m.gap>1.8,'layer '+m.gap+' held '+Orbit.grabbed);
  feed(6,h(1,.31,.31,.12),h(2,.71,.21,.13));
  for(let j=0;j<16;j++){
   const hand=h(2,.71-j*.011,.31,.13);hand.facing=-.74;
   feed(1,h(1,.31+j*.01,.31,.12),hand)
  }
  assert(Orbit.grabbed&&Orbit.active&&!Orbit.firing,'scale guard');
  feed(10,null,null);feed(7,null,h(2,.5,.5));feed(6,null,h(2,.5,.5,.13));
  const before=m.yaw;
  for(let i=0;i<=25;i++)feed(1,null,h(2,.5+.017*i,.5,.13));
  feed(16,null,h(2,.925,.5,.13));assert(Orbit.rotating&&m.yaw-before>6.28,'right alone can pass 360');
  feed(7,null,h(2,.925,.5));assert(!Orbit.rotating,'right release');
  window.keep=state();
  window.sweep=()=>{for(const a of [.22,.22,.17,.08,-.057,-.095,-.095,-.085,-.025,.085,.16,.226,.23,.23])feed(1,h(1,.5-a,.38),h(2,.5+a,.38))};
  sweep();assert(!Orbit.active&&state()===keep,'to drawing');
  feed(18,null,null);sweep();assert(Orbit.active&&state()===keep,'to orbit')
 }""")
 print('PASS palm height layer gesture, flipping and squeezing during a two-hand scale is safe, right hand alone turns past 360, round-trip sweep retains every transform')
 p.evaluate("""()=>{
   const A={space:{...m,x:.53},e:1},B={space:{...m,x:.45},e:1};
   for(let j=0;j<30;j++)Field.attract([A,B],A,.025);
   assert(B.drift.x<0,'repel');
   B.e=2;for(let j=0;j<30;j++)Field.attract([A,B],A,.025);assert(B.drift.x>0,'pull');
   for(let j=0;j<140;j++)Field.attract([A,B],null,.025);
   assert(!B.drift&&B.space.x===.45,'restore')
 }""")
 p.click('#setup');p.uncheck('#opt-push');p.locator('#sweepSense').focus();p.keyboard.press('End');p.click('#back')
 p.reload();p.wait_for_function('ready')
 check("config.push===false&&config.sweepSense===100&&!Orbit.unlocked")
 assert not errors,errors
 print('PASS same-element repulsion, cross-element attraction, settling and persisted safety settings')
 b.close()
