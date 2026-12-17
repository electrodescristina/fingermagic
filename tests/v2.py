"""Offline browser integration. Synthetic inputs, no physical camera required."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROME'),args=['--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':1366,'height':854})
    page.add_init_script('window.requestAnimationFrame=()=>0')
    page.goto(Path('手势魔法师.html').absolute().as_uri())
    page.context.set_offline(True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def js(q):return page.evaluate(q)
    js("""()=>{
      window.assertOK=(v,msg)=>{if(!v)throw Error(msg)};
      window.draw=(pts,element='fire')=>{
       el=element;
       const result=recognize(pts,Math.min(view.width,view.height),3);
       cast({...result,points:pts,lock:el});
      };
      window.stroke=(x,y,len,vertical=false)=>Array.from({length:24},(_,i)=>({x:x+(vertical?0:(i/23-.5)*len),y:y+(vertical?(i/23-.5)*len:0),t:i*40}));
      window.circleAt=(x,y,r)=>Array.from({length:33},(_,i)=>({x:x+r*Math.cos(i*Math.PI/16),y:y+r*Math.sin(i*Math.PI/16),t:i*30}));
      draw(stroke(194,370,360));draw(stroke(290,355,210,true),'water');draw(circleAt(1000,356,190),'bolt');
      assertOK(formations.length===3,'3 marks');
      assertOK(formations[0].r===180&&formations[0].x===194&&formations[0].y===370,'size/location');
      assertOK(formations[1].r===105&&formations[2].r===190,'scale');
      assertOK(events.some(e=>e.type==='resonate'),'overlap');
      draw(stroke(410,660,310).reverse());
      assertOK(formations[3].spin===-1,'direction');
      draw(stroke(417,400,411).map((a,i)=>({...a,y:a.y+103*Math.sin(i*.4)})),'water');
      assertOK(formations[4].shape&&formations[4].glyph==='free','custom');
      $('petal').value=13;$('petal').onchange();assertOK(formations[4].n===13&&formations[0].n===8,'reshape last');
      animate(700);animate(790);
      window.vSign={id:1,pred:'bolt',state:'1100',pinch:1};
      for(let t=0;t<=1000;t+=50)checkHold(vSign,t);
      assertOK(paused,'V pause');const prev=clock;animate(900);assertOK(prev===clock,'freeze time');
      for(let t=1050;t<2000;t+=50)checkHold(vSign,t);
      assertOK(paused,'debounce');checkHold(null,2500);
      for(let t=2600;t<=3400;t+=100)checkHold(vSign,t);
      assertOK(!paused,'resume');
      $('holdAction').value='undo';checkHold(null,4000);
      for(let t=4050;t<=5000;t+=50)checkHold(vSign,t);
      assertOK(formations.length===4,'undo');
      for(let i=0;i<12;i++)draw(stroke(520,400+i*10,380));
      assertOK(formations.length===12,'cap');editBoard('clear');assertOK(!formations.length,'clear');
      go('lab');draw(stroke(610,480,300).map((a,i)=>({...a,y:a.y+122*Math.sin(i*.4)})));
      assertOK(!labMarks.length,'lab rejects unknown');
    }""")
    print('PASS stroke size, position, multiple, resonance, spin, free weave, resize, pause/hold, undo, cap, reset, strict lab',flush=True)
    js("""()=>{
     go('battle');$('fight').click();
     for(let j=0;j<3;j++){
      assertOK(boss.index===j&&boss.phase==='active','active');
      const strike=(vertical=false,e='fire')=>{const p=boss.target(view.width,view.height);draw(stroke(p.x,p.y,357,vertical),e)};
      draw(stroke(220,344,245));assertOK(boss.hp===boss.foe.hp,'miss');
      for(let i=0;i<20;i++)boss.tick(.1);
      if(j>0){strike(true);assertOK(!boss.shield&&boss.stagger>0,'armour')}
      for(let i=0;i<220&&!boss.warning;i++)boss.tick(.1);
      const before=boss.hp;
      draw(circleAt(410,453,144),'water');assertOK(boss.hp<before&&boss.stagger>0,'counter');
      for(let k=0;k<20&&boss.phase==='active';k++){
       strike(boss.shield,k%2?'fire':'bolt');
       for(let i=0;i<13;i++)boss.tick(.1);
      }
      assertOK(boss.phase===(j===2?'complete':'won'),'boss win '+j);
      syncBattle();$('fight').click();
     }
     assertOK(boss.index===0,'restart');
     pause(true);let hp=boss.health;animate(2000);assertOK(hp===boss.health,'pause fight');
     pause(false);for(let i=0;i<600;i++)boss.tick(.1);assertOK(boss.phase==='lost','lose');
     syncBattle();$('fight').click();assertOK(boss.health===5,'retry');
     go('studio');go('battle');assertOK(paused,'autopause');go('studio');
    }""")
    print('PASS 3 battles, telegraph counter, armour, precise damage, win, loss, retry, paused combat')
    for w,h in [(1366,768),(1024,768),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert js('document.body.scrollWidth<=innerWidth+1'),(w,js('document.body.scrollWidth'))
    assert not errors,errors
    print('PASS desktop & narrow viewports')
    b.close()
