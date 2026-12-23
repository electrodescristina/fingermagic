// Coordinates of movable seals are fractions of the stage. All transitions run
// on the paused scene clock. Menu confirmation and flips never reach Pen.step.
const Orbit=(()=>{
 const keyName='astra.9.orbit';
 let unlocked=false,active=false,flight=null,saved=null,parked=null;
 let selected=null,lit=null,point=null,grab=null,drag=null,pointers=new Map(),pair=null;
 try{unlocked=localStorage.getItem(keyName)==='1'}catch{}
 const easeIn=Cosmos.curve;
 const side=()=>config.single?'单手':'左手';
 const usable=()=>!run&&!flight&&!demoMode&&!viewMode&&!cam.loading&&(!rite.step||rite.step==='invite');
 const duo=new I.Conductor();
 let trialPass=false,advanced=false,launch=null,memory=[],cruise=null,tween=null;
 let charge=0,stamp=0,twirl=null,lastSense=-1,layer=null,lifted=0,lockUntil=0,roster='',pointerTurn=false;
 const access=()=>unlocked||trialPass;
 const present=()=>effects.filter(q=>!q.finale&&!q.intro);
 const full=()=>present().length>=6;
 const mobile=()=>W<730&&H>W;
 function place(q){
  memory=[];q.life=Infinity;
  const list=present(),p=getPos(q);
  if(!list.length||list.every(a=>{const b=getPos(a);return Math.hypot(p.x-b.x,p.y-b.y)>.54*(p.r+b.r)}))return;
  // Place only the new cast. Never move an existing arrangement when drawing.
  q.radius=Math.min(q.radius,list.length>3?.56:.74);
  let best=-Infinity;
  for(const x of [.50,.27,.73,.18,.82,.37,.63])for(const y of [.44,.33,.58,.265,.625]){
   const b=getPos({...q,x,y});
   const fitness=Math.min(...list.map(o=>{const c=getPos(o);return Math.hypot(b.x-c.x,b.y-c.y)/(b.r+c.r)}))-.11*Math.hypot(b.x-p.x,b.y-p.y)/unit;
   if(fitness>best){q.x=x;q.y=y;best=fitness}
  }
 }
 function sync(){
  $('stage').classList.toggle('orbiting',active);
  $('stage').classList.toggle('rising',!!flight);
  $('stage').classList.toggle('castingOut',!!launch);
  $('orbitGate').hidden=!usable()||paused||!!launch;
  $('orbitBar').hidden=!active||!!launch;
  $('sealStrip').hidden=!active||!!launch||!selected;
  $('orbitPanel').hidden=!active||!selected||!advanced||!!launch;
  $('adjustStar').setAttribute('aria-expanded',String(advanced));
  for(const id of ['arrange','parade','sendStars','adjustStar'])$(id).disabled=!selected;
  $('addStar').disabled=full();$('quickStars').hidden=active||access();
  $('resumeRun').hidden=!parked||!!run||!!flight||!!saved;
  $('recall').hidden=!memory.length||!!launch;
  setText('shiftText',active?'返回绘制':access()?'操纵星阵':'星轨初升 · 预览');
  $('shiftMode').title=active?'返回绘阵（Q）':access()?'操纵星阵（Q）':'预览初星通关演出';
  $('shiftMode').setAttribute('aria-pressed',String(active));
  $('parade').setAttribute('aria-pressed',String(!!cruise));setText('parade',cruise?'停驻':'巡游');
  if(!active)return;
  const list=present(),id=list.map(q=>q.e+'_'+q.form).join('.')+'/'+list.indexOf(selected);
  if(id===roster)return;roster=id;
  $('sealStrip').replaceChildren();
  list.forEach((q,i)=>{
   const btn=document.createElement('button');
   btn.innerHTML=svg(['fire','drop','bolt'][q.e]);btn.title=(i+1)+' · '+S.names[q.e][q.form];
   btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',q===selected?'true':'false');
   btn.style.setProperty('--hue',S.colors[q.e][2]);
   btn.onclick=()=>{reset();stop();setSelected(present()[i]);sync();sound.select(q.e)};
   $('sealStrip').append(btn)
  })
 }
 function dropMemory(){Mentor.end();memory=[];stop();charge=0;launch=null;duo.reset();selected=null;roster=''}
 function attach(q){
  if(!q.space){
   const p=getPos(q);q.space=Cosmos.model(q,p.x,p.y,p.r);q.spaceAt=time;clip(q.space)
  }
  q.space.gap??=1;q.intro=false;q.hold=false;q.life=Infinity;
  delete q.celebrate;delete q.depart;delete q.display
 }
 function seedStar(e,f){
  const q={x:.5,y:.45,radius:.89,e,form:f,born:time,phase:sceneT,life:Infinity};
  place(q);effects.push(q);attach(q);return q
 }
 function quick(){
  if(!usable()||active||manual||pen.state==='ink')return;
  wake();leaveRite();trialPass=true;removeIntro();
  const none=!present().length;
  if(none){seedStar(0,0);seedStar(1,2);seedStar(2,1)}
  toggle();if(none)arrange(true)
 }
 function awaken(){
  if(!flight?.done)return;
  const f=flight;endFlight();
  if(!f.real){
   returnPreview();leaveRite();quick();return
  }
  const list=run.earned||[f.q];
  parked={...run,level:1,step:0,pending:0,miss:0,earned:[]};
  run=null;
  $('free').classList.add('selected');$('journey').classList.remove('selected');
  $('trial').hidden=true;$('chain').hidden=false;$('undo').disabled=false;
  effects.splice(0,effects.length,...list);
  f.q.space={...f.model};f.q.hold=false;
  for(const q of list){q.life=Infinity;q.born=time;attach(q)}
  sequence=[];updateChain();toggle();arrange(false)
 }
 function setSelected(q){
  selected=q;
  if(!q){caption('静待星光',3);return}
  setText('orbitName',S.names[q.e][q.form]);sliders();caption(S.names[q.e][q.form],q.e)
 }
 const keys={oz:'z',os:'scale',op:'pitch',oy:'yaw',oroll:'roll',gap:'gap'};
 const clip=m=>{
  m.z=clamp(m.z,-.90,.85);m.scale=clamp(m.scale,.38,1.75);m.gap=clamp(m.gap??1,0,2.8);
  m.x=clamp(m.x,.085,.915);m.y=clamp(m.y,.145,.815)
 };
 const angle=k=>['pitch','yaw','roll'].includes(k);
 function sliders(){
  if(!selected?.space)return;
  for(const [id,k] of Object.entries(keys)){
   const v=angle(k)?Math.round(selected.space[k]*180/PI)%360:Math.round(selected.space[k]*100);
   if(+$(id).value!==v&&$(id)!==document.activeElement)$(id).value=v;
   setText('v'+id,v+(angle(k)?'°':'%'))
  }
 }
 for(const [id,k] of Object.entries(keys))$(id).oninput=()=>{
  if(!active||!selected||launch)return;
  reset();stop();const m=selected.space,v=Number($(id).value)/(angle(k)?180/PI:100);
  if(angle(k)){
   const delta=v-m[k];Rotor.turn(m,{...m},k==='pitch'?delta:0,k==='yaw'?delta:0,k==='roll'?delta:0);
  }else m[k]=v;
  clip(m);sliders();Mentor.observe(selected,'slider')
 };
 $('recenter').onclick=()=>{
  if(!selected)return;reset();stop();
  Object.assign(selected.space,{x:.5,y:.447,z:0,scale:1,pitch:.76,yaw:-.19,roll:0,rot:null,gap:1});sliders()
 };
 function stop(){
  tween=cruise=null;
  for(const q of effects)if(q.drift)delete q.drift
 }
 function slots(n,i){
  const portrait=mobile(),short=H<535;
  const pos=portrait?[[.28,.535],[.72,.535],[.5,.338]]:[[.223,.491],[.777,.491],[.5,.413]];
  let [x,y]=n===1?[.5,.44]:n===2?[.31+.38*i,.445]:n===3?pos[i]:
    portrait?[.266+.468*(i%2),.29+.169*Math.floor(i/2)]:[.5+((i%3)-1)*.264,.327+.245*Math.floor(i/3)];
  if(n===4&&!portrait)x=.33+.34*(i%2),y=.318+.245*Math.floor(i/2);
  const hero=n===3&&i===2;
  return {x,y,z:hero?.18:i%2?-.17:-.09,scale:n===1?1:n===2?.87:n===3?(hero?(portrait?.61:1.02):portrait?.464:.73):portrait?.40:short?.60:.59}
 }
 function arrange(instant=false,orbit=false){
  if(!active||!selected)return;reset();stop();
  const list=present();
  const frames=list.map((q,i)=>{
   const m=q.space,v=slots(list.length,i);
   const target={...m,...v,r:1};
   return {q,from:{...m},to:target}
  });
  tween={at:time,frames};
  if(orbit)cruise={at:time,frames};
  if(instant||motion){for(const f of frames)Object.assign(f.q.space,f.to);tween=null}
  sliders();sync();sound.note(587.33,sound.now,.084,1.84)
 }
 function travel(){
  const seq=cruise||tween;if(!seq)return;
  const u=motion?1:easeIn(0,1.28,time-seq.at),n=seq.frames.length;
  seq.frames.forEach(({q,from,to},i)=>{
   if(cruise){
    const a=i*TAU/n+(time-seq.at)*.328+.52;
    to.x=.5+cos(a)*(mobile()?.283:.315);to.y=.45+sin(a)*.175;
    to.z=.61*sin(a);to.scale=n>3?.54:mobile()?.54:.749;
   }
   for(const k of ['x','y','z','scale','r'])q.space[k]=mix(from[k],to[k],u)
  });
  if(u>=1)tween=null;
  sliders()
 }
 function addStar(){
  if(full()||launch||!active)return;
  reset();stop();
  const n=present().length,e=(effects.at(-1)?.e+1)%3||0,q=seedStar(e,[0,2,1][e]);
  q.space.gap=1.02;q.space.r=n>2?.59:.78;
  setSelected(q);sound.spell(e,q.form);sync()
 }
 function erase(){
  if(!active||!selected||launch)return;
  reset();stop();effects.splice(effects.indexOf(selected),1);setSelected(present().at(-1)??null);sync()
 }
 function toggle(byHand=false){
  if(flight||launch||run||demoMode||riteTeaching()||rite.step==='welcome')return;
  if(!active&&!access()){if(manual||pen.state==='ink'){toast('先完成这一笔，再预览星轨初升');return}begin(null,false);return}
  stop();leaveRite();clearInput();active=!active;config.fixed=false;cleared=true;advanced=false;roster='';
  for(const el of $('schools').children){el.classList.remove('selected');el.setAttribute('aria-pressed','false')}
  if(active){
   for(let j=effects.length-1;j>=0;j--)if(effects[j].finale||effects[j].intro||time-effects[j].born>=effects[j].life)effects.splice(j,1);
   for(const q of effects)attach(q);
   sequence=[];updateChain();setSelected(effects.at(-1)||null)
  }else{
   selected=null;caption('请重新选系',3)
  }
  Field.ripple();bell(active);Mentor.switched(active);sync();syncCameraUI();hint();log('orbit-mode',{active,byHand})
 }
 function bell(up){
  const t=sound.now;
  sound.note(238,t,.14,.18,.004,.44,'triangle');
  sound.note(1760,t,.046,.19,.003,.72);
  const chord=up?[523.25,783.99,1046.5]:[987.77,739.99,493.88];
  chord.forEach((hz,i)=>sound.note(hz,t+i*.067,.094-i*.016,2.16,.018))
 }
 function fire(){
  if(rite.step||!access()||!present().length||launch||flight||demoMode||run||paused||manual||pen.state==='ink')return;
  stop();clearInput();charge=0;advanced=false;
  const list=present();for(const q of list)attach(q);
  Mentor.launch();launch={at:time,frames:list.map(q=>({q,base:{...q.space}}))};memory=[];
  caption('群星归海',3);showHint('');sync();
  const t=sound.now;sound.note(164.81,t,.22,2.4,.08,.27,'triangle');
  sound.note(246.94,t+.08,.087,1.1,.26,4.6);
  [392,587.33,783.99,1174.66].forEach((v,i)=>sound.note(v,t+.59+i*.122,.103,2.65,.035));
  log('launch',{count:list.length})
 }
 function fly(){
  const age=time-launch.at;
  launch.frames.forEach(({q,base},i)=>{
   const m=q.space,u=clamp((age-i*.053)/1.12),jump=easeIn(.12,1,u),kick=sin(u*PI),z=jump*jump;
   m.x=mix(base.x,.5,jump)+.064*kick*sin(2.5*i+u*3.8);
   m.y=mix(base.y,.442,jump)-kick*.106;
   m.scale=base.scale*(1+.31*kick)*(1-z);m.z=base.z-2*jump;
   m.gap=base.gap*(1+.22*kick);Rotor.turn(m,base,jump*1.36,0,jump*2.05)
  });
  if(age<(motion?.18:1.96))return;
  memory=launch.frames.map(({q,base})=>{q.space=base;return q});
  launch=null;effects.length=0;selected=null;roster='';rays.length=traces.length=0;chainReset();
  charge=0;clearInput();caption('星海回响',3);Mentor.landed();sync();hint()
 }
 function recall(){
  if(!memory.length||launch||run||demoMode||flight)return;
  reset();const list=memory;memory=[];effects.splice(0,effects.length,...list);
  if(active)setSelected(list.at(-1));else caption('群星复归',3);
  Field.ripple();bell(true);sync()
 }
 $('recall').onclick=recall;$('quickStars').onclick=quick;
 $('addStar').onclick=addStar;$('eraseStar').onclick=erase;
 $('arrange').onclick=()=>arrange();$('sendStars').onclick=fire;
 $('parade').onclick=()=>{if(cruise){stop();sync()}else arrange(false,true)};
 $('adjustStar').onclick=()=>{advanced=!advanced;sync();sliders()};
 $('finishStar').onclick=()=>{advanced=false;sync()};
 function clearInput(){
  pen.reset();vote.reset();turn.reset();turning=false;needsOpen=cam.live;
  manual=null;pendingPen=null;hover=null;resetChoice();reset()
 }
 function begin(q,real){
  if(flight)return;
  wake();
  if(real){
   unlocked=true;
   try{localStorage.setItem(keyName,'1')}catch{}
   run.pending=Infinity
  }else{
   if(active||!usable()||manual||pen.state==='ink')return;
   saved={list:effects.slice(),links:sequence.slice(),ret:rite.step,at:time,school,cleared,fixed:config.fixed,lab:$('spellName').textContent};
   leaveRite();effects.length=0;sequence=[];updateChain();
   q={x:.5,y:.45,hold:true,radius:.90,e:2,form:1,born:time,phase:sceneT};
   effects.push(q);sound.spell(2,1)
  }
  if(viewMode)setImmersive(false);
  clearInput();q.life=Infinity;
  flight={at:time,q,real,mark:0,done:false};
  $('rise').hidden=false;$('riseCopy').style.opacity=0;
  $('skipRise').hidden=false;$('riseWays').hidden=true;
  setText('riseLine',real?'初星 · 试炼完成':'初星 · 觉醒预览');
  setText('riseHint','平面的星纹，在你手中舒展');
  setText('goOn',real?'继续试炼 ›':'返回星庭');
  $('toast').hidden=true;sync();log('rise',{real})
 }
 function settle(){
  if(!flight||flight.done)return;
  flight.at=time-7.5;flight.done=true;
  Cosmos.rise(flight,motion?3.1:sceneT);
  $('riseCopy').style.opacity=1;$('riseWays').hidden=false;$('skipRise').hidden=true;
  wayIDs.splice(0,2,'touchStar','goOn');resetChoice();
  setText('riseHint',cam.live?(config.single?'食指':'左手食指')+'移向选项，捏合确认':flight.real?'已解锁　·　双手交叉后挥开，切换操纵与绘制':'本次可体验多阵操纵　·　不写入通关记录');
  sound.note(1318.51,sound.now,.05,2.1,.08)
 }
 function endFlight(){
  flight=null;$('rise').hidden=true;
  resetChoice();wayIDs.splice(0,2,'exploreWay','trialWay');clearInput();sync()
 }
 function returnPreview(){
  const s=saved;if(!s)return;
  active=false;selected=null;saved=null;
  effects.splice(0,effects.length,...s.list);sequence=s.links;
  for(const q of effects){q.born+=time-s.at;q.phase+=time-s.at}
  for(const q of sequence)q.time+=time-s.at;
  updateChain();cleared=s.cleared;config.fixed=s.fixed;
  clearInput();if(!cleared)choose(s.school,'silent');syncCameraUI();caption(s.lab,s.school);
  if(s.ret==='invite'&&!cam.live)enterRite('invite');
  else if(cam.live&&canTeach()&&!hasInput)beginRite();
  sync();hint()
 }
 function keepGoing(){
  if(!flight)return;
  const real=flight.real;if(real&&flight.model)flight.q.space={...flight.model};endFlight();
  if(!real){returnPreview();return}
  run.pending=time||.001;nextQuest();hint()
 }
 function beforeMode(trial){
  if(flight||launch)return true;
  if(active){toggle();if(!trial)return true}
  if(trial&&parked&&!run){
   leaveRite();if(demoMode)endDemo();clearInput();clearStage(true);
   run=parked;parked=null;
   $('free').classList.remove('selected');$('journey').classList.add('selected');
   $('trial').hidden=false;$('chain').hidden=true;$('undo').disabled=true;
   $('toast').hidden=true;setImmersive(false);showQuest();sync();hint();return true
  }
  return false
 }
 function tick(){
  if(flight){
   const f=flight,s=time-f.at;
   if(!f.done){
    if(!motion){
     const cue=[[1.13,392],[1.89,493.88],[2.63,587.33],[3.31,783.99],[4.24,987.77],[4.36,1174.66],[5.24,1567.98]];
     while(f.mark<cue.length&&s>=cue[f.mark][0]){
      const [at,n]=cue[f.mark++];if(s-at<.32)sound.note(n,sound.now,.092,2.88,.12)
     }
     $('riseCopy').style.opacity=String(easeIn(3.5,5.4,s))
    }
    if(s>=(motion?.25:7.32))settle()
   }
  }
  const dt=clamp(time-stamp,0,.055);stamp=time;
  if(launch){fly();return}
  if(active){
   advance();travel();Field.attract(present(),grab?.q||(drag?selected:null),dt);
   if(selected&&!twirl){const m=selected.space;Field.follow(m.x,m.y,m.z)}
  }
  if(charge&&performance.now()-lastPacket>400)charge=0
 }
 function background(t){
  Field.backdrop(t,active||!!flight||!!launch||access(),charge,launch?time-launch.at:-1)
 }
 function statusHint(){
  sync();
  if(flight||launch)return true;
  if(Mentor.visible){hideWhisper();return true}
  if(charge>.08){hideWhisper();showHint('继续向前推送　·　放下双手即可取消');return true}
  if(!active){
   if(access()&&cam.live&&!run&&!rite.step&&!demoMode&&!pen.down.length&&pen.state==='idle'&&time>scoreUntil&&!turning){
    hideWhisper();showHint((cleared?'先重新选系':'捏住画线')+(config.single?'　·　Q 操纵':'　·　交叉挥开操纵')+(config.push&&!config.single&&present().length?'　·　双掌前推发射':''));return true
   }
   return false
  }
  hideWhisper();
  let s;
  if(!selected)s=memory.length?'星阵已发射　·　可召回，或返回绘制':'点「添阵」召唤，或交叉挥开回到绘制';
  else if(cruise)s='星阵巡游　·　抓住任一阵即可停驻';
  else if(twirl)s='右手横移侧转　·　上下翻转　·　松手定向';
  else if(layer)s='右掌上提拉开阵纹　·　下压收拢　·　右手捏住调大小';
  else if(grab?.two)s='双手分合缩放　·　沿连线旋转　·　松开右手继续平移';
  else if(grab)s=config.single?'平移手掌移动　·　靠近镜头拉近':'右手捏合缩放　·　右掌张开上下调层距';
  else if(cam.live)s=config.single?'捏住移动　·　点精调改变角度和层距　·　Q 切换':'左捏移动　·　右捏旋转　·　交叉挥开切换　·　双掌前推发射';
  else s=mobile()?'拖阵移动　·　拖空白翻转　·　双指缩放　·　精调层距':'拖动移动　·　右键拖动翻转　·　滚轮推拉　·　Shift ＋ 滚轮调层距';
  showHint(s);return true
 }
 function key(k,ev){
  if(launch)return k!=='m';
  if(flight){
   if(k==='m')return false;
   if(k==='escape'){if(!flight.done)settle();else keepGoing()}
   if(k==='enter'&&ev.target===document.body){if(flight.done)awaken();else settle()}
   return true
  }
  if((k==='q'&&(usable()||active))||(k==='escape'&&active&&!viewMode)){toggle();return true}
  if(!run&&!demoMode&&memory.length&&k==='z'){recall();return true}
  if((active||usable()&&access())&&k===' '&&ev.target.tagName!=='INPUT'){
   ev.preventDefault();fire();return true
  }
  if(!active)return false;
  if(k==='g')arrange();
  if(k==='p')$('parade').click();
  if(k==='a')addStar();
  if(k==='delete')erase();
  if('123456'.includes(k)&&k.length===1&&present()[+k-1]){reset();stop();setSelected(present()[+k-1]);sync()}
  return ['1','2','3','4','5','6','c','z','g','p','a','delete'].includes(k)
 }
 function renderObjects(t){
  const sorted=effects.slice().sort((a,b)=>(a.space?.z||0)-(b.space?.z||0));
  if(!launch)Field.threads(sorted,t,grab?.q||(drag?selected:null));
  for(const q of sorted){
   if(!q.space){summon(q,t);continue}
   const u=motion||q.spaceAt==null||!!launch?1:easeIn(0,.82,time-q.spaceAt);
   const m={...Field.pose(q)};
   if(u!==1){
    m.open=u;
    const start={pitch:0,yaw:0,roll:0};
    Rotor.blend(start,m,u);m.rot=start.rot
   }
   if(launch){
    if(m.scale<.022)continue;
    const c=S.colors[q.e][2],r=Cosmos.project(m).r,dx=m.x*W,dy=m.y*H;
    for(let j=0;j<18;j++){
     const phi=j*2.4+t*.39,x=dx+cos(phi)*r,y=dy+sin(phi)*r*.7;
     const p=clamp(time-launch.at-.25)*.48;
     line(x,y,x+(x-W*.5)*p,y+(y-H*.442)*p,c,j%3===1?2.2:.85,.51);
    }
   }
   Cosmos.paint(q,m,t,active&&!launch&&!viewMode?(lit===q||grab?.q===q?1:q===selected?.66:0):0,0,Mentor.opacity(q)*clamp((q.life-(time-q.born))/1.25))
  }
  Field.bloom(charge,launch?time-launch.at:-1)
 }
 function cursor(){
  if(!point||!active)return;
  const c=grab?'#fff4ca':'#b6f8ff';
  g.save();g.globalCompositeOperation='lighter';star(point.x,point.y,12,c,.97,true);
  ellipse(point.x,point.y,grab?10:17,1,c,.87,1.35);g.restore()
 }
 $('shiftMode').onclick=()=>{wake();toggle()};
 $('skipRise').onclick=settle;$('goOn').onclick=keepGoing;$('touchStar').onclick=awaken;
 $('resumeRun').onclick=()=>setMode(true);
 // Track each pinch separately. An already closed hand cannot "click through"
 // from a menu, a mode change or tracking recovery.
 const gate=()=>({id:null,last:-Infinity,open:false,held:false,n:0,start:0,filter:new I.InkFilter()});
 let left=gate(),right=gate(),lastPacket=0;
 function reset(){
  grab=null;drag=null;lit=null;point=null;pair=null;twirl=null;layer=null;duo.reset();charge=0;
  left=gate();right=gate();turn.reset();
  for(const id of pointers.keys())if(arena.hasPointerCapture(id))arena.releasePointerCapture(id);
  pointers.clear()
 }
 function targetAt(p){
  let best=null,score=Infinity;
  for(const q of effects){
   if(!q.space)continue;
   const d=Cosmos.hit(Field.pose(q),p),weight=d-.14*q.space.z;
   if(d<=1.13&&weight<=score){score=weight;best=q}
  }
  return best
 }
 function sample(s,h,t,opt){
  if((h&&s.id!==h.id)||t-s.last>265){
   Object.assign(s,gate());s.id=h?.id??null
  }
  if(!h){s.n=0;return}
  s.last=t;
  const high=h.pinch>=opt.high,low=h.pinch<=opt.low;
  if(!s.held&&high){s.open=true;s.n=0;s.aimedAt=t}
  const goingDown=!s.held&&s.open&&low,goingUp=s.held&&high;
  s.down=false;
  if(goingDown||goingUp){
   if(s.n++===0)s.start=t;
   if(s.n>=2&&t-s.start>=(goingDown?opt.down:62)){
    s.n=0;s.held=goingDown;s.down=goingDown;s.open=!goingDown
   }
  }else s.n=0;
  // Avoid using a stale target after lingering in the pinch dead zone.
  if(!s.held&&s.open&&t-s.aimedAt>450)s.open=false;
  const p=s.filter.put(h.pos,t,cam.aspect||16/9,false,config.smoothing);
  s.p={x:p.x,y:p.y,area:h.palm,facing:h.facing}
 }
 const vector=(p,q,a=1)=>{
  const x=(q.x-p.x)*a,y=q.y-p.y;
  return {len:Math.hypot(x,y),angle:Math.atan2(y,x),cx:(p.x+q.x)/2,cy:(p.y+q.y)/2}
 };
 function adjust(m,orig,ref,current){
  m.scale=orig.scale*current.len/ref.len;
  Rotor.turn(m,orig,0,0,current.angle-ref.angle)
 }
 // Apparent palm span is only a relative cue. Freeze on an edge-on palm,
 // ignore small changes and rebase when another hand joins or leaves.
 function depth(a,b){
  if(!config.orbitDepth||!a.area||!b.area||Math.abs(b.facing)<.17||Math.abs(a.facing)<.17)return null;
  const d=Math.log(b.area/a.area);
  return Math.sign(d)*Math.max(0,Math.abs(d)-.075)
 }
 function anchor(q){
  grab={q,l:left.p,id:left.id,base:{...q.space},two:false};
  turn.reset();lit=q
 }
 function moveHand(t,l,r){
  if(grab&&(!left.held||grab.id!==left.id)){grab=null;right=gate();lit=point=null;turn.reset()}
  if(!l){
   if(!grab)lit=point=null;
   return
  }
  if(!grab){
   if(left.open&&l.pinch>=I.response(config).high){
    const tip=aim.put(l.tip,t,cam.aspect||16/9,false,config.smoothing);
    point={x:clamp((tip.x-(config.single?.5:.31))*(config.single?1.12:1.42)+.5,.035,.965)*W,
           y:clamp((tip.y-.10)*1.62+.10,.06,.956)*H};
    lit=targetAt(point)
   }else if(!left.open&&!left.down){point=lit=null}
   if(!(left.down&&lit))return;
   Field.bake(lit);stop();setSelected(lit);Mentor.anchor(lit);anchor(lit);sound.note(659.25,sound.now,.065,.85);
  }
  const q=grab.q,m=q.space,a=cam.aspect||16/9;
  if(grab.two&&(!right.held||grab.rid!==right.id))anchor(q);
  if(grab.two&&!r)return;
  if(!config.single&&r&&right.down&&!grab.two){
   const ref=vector(left.p,right.p,a);
   if(ref.len>.13){
    anchor(q);Object.assign(grab,{two:true,r:right.p,rid:right.id,ref});
    sound.note(987.77,sound.now,.073,1.25)
   }
  }
  const base=grab.base,p=left.p,d=depth(grab.l,p);
  const dest={...m};
  if(grab.two){
   const v=vector(p,right.p,a),v0=grab.ref;
   if(v.len<Math.max(.105,.18*v0.len))return;
   adjust(dest,base,v0,v);
   dest.x=base.x+(v.cx-v0.cx)*1.42;dest.y=base.y+(v.cy-v0.cy)*1.62;
   const dr=depth(grab.r,right.p);
   if(dr!=null&&d!=null)Rotor.turn(dest,base,(dr-d)*1.24,0,v.angle-v0.angle)
  }else{
   dest.x=base.x+(p.x-grab.l.x)*(config.single?1.12:1.42);
   dest.y=base.y+(p.y-grab.l.y)*1.62;
   if(d!=null)dest.z=base.z+d*1.66
  }
  clip(dest);
  const dt=clamp(t-(grab.t??t-40),5,110);grab.t=t;
  const k=1-Math.exp(-dt/(34+config.smoothing*.60));
  for(const key of ['x','y','z','scale'])m[key]=mix(m[key],dest[key],k);
  if(grab.two)Rotor.blend(m,dest,k);
  clip(m);sliders();const core=Cosmos.project(m).point(0,0,.43*Cosmos.span(m));point={x:core.x,y:core.y}
 }
 const aim=new I.InkFilter();
 function advance(){
  if(!drag&&(grab||twirl||point)&&performance.now()-lastPacket>420&&cam.live)reset()
 }
 function handle(r,t){
  if(flight){if(flight.done)chooseByHand(menuHand(r),t);return true}
  if(launch)return true;
  if(drag)return true;
  if(!active&&(!access()||run||demoMode||rite.step||manual))return false;
  lastPacket=performance.now();
  const l=menuHand(r),other=config.single?null:config.swap?r.pen:r.select,limits=I.response(config);
  if(t<lockUntil)return true;
  const action=duo.step(l,other,t,cam.aspect||16/9,config,
    !!(config.single||grab||twirl||left.held||right.held||pen.state==='ink'||pen.down.length),present().length>0&&Mentor.canPush);
  charge=duo.progress;
  Mentor.crossFeedback(action,duo.cross.progress,l,other);
  if(action==='sweep'){
   toggle(true);hands.reset();lastHands={};lockUntil=t+590;
   log('cross-switch',{active});return true
  }
  if(action==='crossed'||action==='forming'){
   left=gate();right=gate();aim.reset();lit=point=null;turn.reset();turning=false;vote.reset();pen.reset();
   setText('penInfo',action==='forming'?'识别交叉':'交叉已亮');setText('selInfo','向两侧挥开');
   $('meterVal').style.width=35+65*duo.cross.progress+'%';return true
  }
  if(action==='push'){fire();lockUntil=t+750;return true}
  if(action==='charge'){
   setText('penInfo','星力汇聚');setText('selInfo',Math.round(charge*100)+'%');
   $('meterVal').style.width=charge*100+'%';return true
  }
  if(!active)return false;
  if(l&&(left.id!==l.id||t-left.last>265)){aim.reset();lit=point=null}
  sample(left,l,t,limits);sample(right,other,t,limits);
  if(twirl&&(!right.held||twirl.id!==right.id)){twirl=null;left=gate();point=lit=null}
  if(!grab&&!twirl&&other&&right.down&&selected&&!left.held){
   stop();twirl={base:{...selected.space},p:right.p,id:right.id};point=lit=null;
   sound.note(783.99,sound.now,.067,.92)
  }
  if(twirl){
   if(!other)return true;
   const m=selected.space,b=twirl.base,p=right.p;
   const dest={...m};
   Rotor.turn(dest,b,-(p.y-twirl.p.y)*TAU*1.98,(p.x-twirl.p.x)*TAU*2.47);
   Rotor.blend(m,dest,1-Math.exp(-clamp(t-(twirl.t??t-43),8,100)/52));twirl.t=t;
   sliders();Mentor.observe(selected,'turn');Field.follow(.5+(p.x-twirl.p.x),.45+(p.y-twirl.p.y),m.z);
   setText('penInfo','旋转中');setText('selInfo','松开定向');return true
  }
  moveHand(t,l,other);
  if(grab&&!grab.two&&other&&other.pinch>=limits.high&&other.pose===1&&Math.abs(other.facing)>.24){
   if(!layer||layer.id!==other.id)layer={id:other.id,at:t,base:grab.q.space.gap,y:right.p.y};
   if(t-layer.at>170){
    const m=grab.q.space,d=layer.y-right.p.y;
    m.gap=mix(m.gap,clamp(layer.base+Math.sign(d)*Math.max(0,Math.abs(d)-.027)*6.6,0,2.8),.44);
    sliders()
   }
  }else layer=null;
  if(grab)Mentor.observe(grab.q,grab.two?'scale':layer?'gap':'move');
  setText('penInfo',grab?.two?'双手操纵':grab?'已牵住':!l?(config.single?'请抬手':'请抬左手'):!left.open?'先分开两指':lit?'捏住移动':'对准星核');
  setText('selInfo',layer?'层距 '+Math.round(grab.q.space.gap*100)+'%':grab?(grab.two?'分合 · 旋转':config.single?'平移':'右手捏合'):'操纵中');
  $('meterVal').style.width=(grab?100:lit?65:0)+'%';
  return true
 }
 function basePointer(){
  const pts=[...pointers.values()];
  const ref=pts.length===2?vector(...pts):null;
  if(ref&&ref.len<8)return;
  pair=ref;drag={base:{...selected.space},start:pts[0]}
 }
 arena.addEventListener('pointerdown',ev=>{
  if(!active||launch||paused||![0,2].includes(ev.button)||pointers.size>=2)return;
  const p=xy(ev),hit=targetAt(p),q=drag?selected:hit||selected;if(!q)return;
  if(!drag)pointerTurn=ev.button===2||ev.shiftKey||!hit;
  if(!drag){reset();Field.bake(q);stop();setSelected(q);Mentor.anchor(q);lit=q;wake();sound.note(659.25,sound.now,.07,.94)}
  ev.preventDefault();arena.setPointerCapture(ev.pointerId);
  pointers.set(ev.pointerId,p);basePointer()
 });
 arena.addEventListener('pointermove',ev=>{
  if(!active||paused||grab||launch)return;
  const p=xy(ev);
  if(!drag){if(ev.pointerType==='mouse'&&!cam.live)lit=targetAt(p);return}
  if(!pointers.has(ev.pointerId))return;
  pointers.set(ev.pointerId,p);
  const m=selected.space,{base,start}=drag;
  if(pointers.size===2){
   const cur=vector(...pointers.values());
   if(!pair){basePointer();return}
   if(cur.len<8)return;
   adjust(m,base,pair,cur);m.x=base.x+(cur.cx-pair.cx)/W;m.y=base.y+(cur.cy-pair.cy)/H
  }else if(pointerTurn){
   Rotor.turn(m,base,-(p.y-start.y)*TAU/(unit*.55),(p.x-start.x)*TAU/(unit*.58));
  }else{
   m.x=base.x+(p.x-start.x)/W;m.y=base.y+(p.y-start.y)/H
  }
  clip(m);sliders();Mentor.observe(selected,pointers.size===2?'scale':pointerTurn?'turn':'move')
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])arena.addEventListener(name,ev=>{
  if(!pointers.delete(ev.pointerId))return;
  if(!pointers.size)reset();else basePointer()
 });
 arena.addEventListener('contextmenu',ev=>{if(active)ev.preventDefault()});
 arena.addEventListener('pointerleave',()=>{if(!drag&&!grab&&!cam.live)lit=null});
 arena.addEventListener('wheel',ev=>{
  if(!active||launch||paused||grab||drag)return;
  const q=targetAt(xy(ev))||selected;if(!q)return;
  ev.preventDefault();reset();stop();setSelected(q);
  const m=q.space;if(ev.shiftKey)m.gap-=Math.sign(ev.deltaY)*.145;else m.z-=clamp(ev.deltaY*(ev.deltaMode?16:1)*.00145,-.24,.24);clip(m);sliders();Mentor.observe(selected,'wheel')
 },{passive:false});
 return {get flying(){return !!flight},get active(){return active},get unlocked(){return unlocked},
  get focus(){return selected},get grabbed(){return !!grab},get waiting(){return !!flight?.done},
  lessonState:()=>({lit,point,layer,charge,grab,twirl,drag,two:!!grab?.two,cruise,opened:left.open,
    openR:right.open,hasL:left.id!=null,hasR:right.id!=null,adjust:advanced,preview:!!saved}),
  quick,recall,addStar,stop,
  get firing(){return !!launch},get rotating(){return !!twirl},get access(){return access()},
  tick,begin,toggle,beforeMode,key,background,place,full,dropMemory,renderObjects,cursor,handle,reset,hint:statusHint,drawRise:t=>Cosmos.rise(flight,t)};
})();
