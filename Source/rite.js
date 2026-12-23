// The ceremony borrows the game's own hand tracks, accepted votes and Pen events.
// All times use the scene clock, which pauses while a dialog or another tab is open.
const rite={step:'',at:0,stable:0,held:null,dust:[],fading:[],found:0,last:null,painted:false};
const insc=$('incantation'),inkCtx=insc.getContext('2d');
const riteTeaching=()=>['lift','fire','reach','pinch','trace'].includes(rite.step);
const riteLocked=()=>['reach','pinch','trace','welcome'].includes(rite.step)||(rite.step==='fire'&&rite.fireAt>=0);
const canTeach=()=>!Mentor.step&&!Orbit.active&&!Orbit.flying&&wisp.enabled&&!wisp.taught&&!demoMode&&!run&&!viewMode;
const selectSide=()=>config.single?'这只手':config.swap?'左手':'右手';
const drawSide=()=>config.single?'这只手':config.swap?'右手':'左手';
const elapsedRite=()=>time-rite.at;
const softRise=x=>{const s=clamp(x);return s*s*(3-2*s)};
// The first spell has already been released. Capture this pinch exclusively for the menu.
const wayIDs=['exploreWay','trialWay'];
const wayStar=$('wayStar');
let choice;
function resetChoice(){
 choice={filter:new I.InkFilter(),id:null,last:-Infinity,open:false,focus:'',press:null,point:null};
 wayStar.hidden=true;
 for(const id of wayIDs)$(id).classList.remove('aimed');
 $('ways').removeAttribute('data-aim');
}
function aimWay(id){
 if(choice.focus===id)return;
 choice.focus=id;
 for(const way of wayIDs)$(way).classList.toggle('aimed',way===id);
 if(id){
  $('ways').dataset.aim=id;
  sound.note(id==='exploreWay'?659.25:880,sound.now,.052,1.08,.045)
 }else $('ways').removeAttribute('data-aim')
}
function hitWay(p){
 // Keep a neutral gap so that a hand between the buttons cannot click either one.
 const boxes=wayIDs.map(id=>$(id).getBoundingClientRect());
 const mid=(boxes[0].right+boxes[1].left)/2;
 for(let i=0;i<2;i++){
  const b=boxes[i],id=wayIDs[i],pad=clamp(b.height*.7,18,44);
  const extra=choice.focus===id?9:0;
  if(i===0?p.x>mid-3:p.x<mid+3)continue;
  if(p.x>=b.left-pad-extra&&p.x<=b.right+pad+extra&&p.y>=b.top-pad-extra&&p.y<=b.bottom+pad+extra)return id
 }
 return ''
}
function showWayPoint(p,progress){
 wayStar.hidden=false;
 if(choice.focus){
  const b=$(choice.focus).getBoundingClientRect();
  p={x:b.left+b.width/2,y:b.top-4}
 }
 wayStar.style.transform='translate3d('+p.x+'px,'+p.y+'px,0)';
 wayStar.classList.toggle('locked',!!choice.focus);
 $('wayArc').style.strokeDashoffset=1-progress
}
function menuHand(r){
 // Roles follow the mirrored preview even if drawing was switched to the right.
 return config.single?r.pen:config.swap?r.select:r.pen
}
function chooseByHand(h,t){
 if(!h||t-choice.last>265||choice.id!==h.id){
  if(choice.id!=null)resetChoice();
  if(!h)return
 }
 const c=choice,limits=I.response(config);
 c.id=h.id;c.last=t;
 const high=limits.high,low=limits.low;
 if(h.pinch>=high){
  c.open=true;c.press=null;c.lastOpen=t;
  const tip=c.filter.put(h.tip,t,cam.aspect||16/9,false,config.smoothing);
  // Lift the reachable bottom edge so the wrist stays in the image. The same
  // mirrored left-hand region addresses both choices, even over the live backdrop.
  const x=config.single?(tip.x-.5)*1.12+.5:(tip.x-.31)*1.42+.5;
  c.point={x:clamp(x,.035,.965)*W,y:clamp((tip.y-.10)*1.62+.10,.06,.956)*H};
  aimWay(hitWay(c.point));
  showWayPoint(c.point,0);
  return
 }
 if(!c.open||!c.point)return;
 // Closing the fingers can lower the index appreciably. Lock the last open aim.
 if(!c.press){
  if(h.pinch>low){
   if(t-c.lastOpen>380){c.open=false;aimWay('');wayStar.hidden=true}
   return
  }
  if(!c.focus||elapsedRite()<.78){c.open=false;aimWay('');wayStar.hidden=true;return}
  c.press={id:c.focus,at:t,count:0}
 }
 if(h.pinch>(low+high)*.5){c.press=null;showWayPoint(c.point,0);return}
 const hold=clamp(146-34*limits.k,110,185);
 c.press.count++;
 const progress=clamp((t-c.press.at)/hold);
 showWayPoint(c.point,progress);
 if(progress<1||c.press.count<3)return;
 const id=c.press.id;
 // Consume this gesture until the fingers actually separate again.
 pen.reset();vote.reset();needsOpen=true;turn.reset();
 log('menu-pinch',{choice:id});
 sound.note(id==='exploreWay'?987.77:1174.66,sound.now,.113,1.68,.05);
 $(id).click()
}
resetChoice();

function enterRite(step){
 const r=rite;
 if(r.step==='welcome'||step==='welcome'){
  resetChoice();pen.reset();vote.reset();turn.reset();turning=false;
  if(r.step==='welcome'&&cam.live)needsOpen=true
 }
 if(r.step&&r.last&&!motion){
  // Keep the original brush strokes visible while their small flecks lift away.
  if(r.last.some(a=>a.alpha>.09)){
   r.fading.push({at:time,marks:r.last,icons:r.icons||[]});r.fading=r.fading.slice(-2);
   scatterInk(r.last)
  }
 }
 if(r.held&&step!=='welcome'){
  r.held.life=Infinity;r.held.depart=time;r.held=null;
 }
 r.following=r.fading.length>0;r.icons=[];r.vSince=null;r.step=step;r.at=time;r.last=null;r.stable=0;r.id=null;r.retry=false;r.fireAt=-Infinity;r.out=false;r.open=false;
 if(step)$('stage').dataset.rite=step;else delete $('stage').dataset.rite;
 const way=step==='welcome';
 $('riteBar').hidden=!step||['invite','opening'].includes(step);
 $('ways').hidden=!way;$('skipRite').hidden=way;
 $('skipRite').firstChild.nodeValue=step==='elements'?'知道了':'跳过引导';
 if(step){
  hideWhisper();showHint('');$('spoken').textContent=wordsForRite().slice(0,2).join('。');
 }else $('spoken').textContent='';
 if(!['','invite','opening','trace'].includes(step)&&sound.ready){
  const n={lift:523.25,fire:659.25,reach:783.99,pinch:987.77,welcome:1318.5,elements:880};
  sound.note(n[step]||880,sound.now,.068,1.52,.047);
  sound.note((n[step]||880)*1.5,sound.now+.09,.023,1.27,.032)
 }
}
function leaveRite(){
 if(!rite.step)return;
 enterRite('');vote.reset();hint()
}
function markLearned(){wisp.taught=true}
function skipRite(){markLearned();leaveRite()}
function beginRite(){
 if(!canTeach())return;
 config.fixed=false;vote.reset();syncCameraUI();
 rite.found=0;enterRite('lift');
}
function reprise(){
 if(run){rite.pending=true;toast('已重启引导，回到自由绘阵后出现');return}
 if(viewMode)setImmersive(false);
 if(cam.live){if(demoMode)endDemo();beginRite()}
 else enterRite(cam.loading?'opening':'invite')
}
function retryInk(){
 enterRite('pinch');rite.retry=true
}
function startTracing(){
 if(rite.step==='welcome'||rite.step==='elements'){skipRite();return}
 if(!riteTeaching())return;
 enterRite('trace');rite.start=handPath()?.[0]||pointerSpot()||{x:W*.36,y:H*.44};
}
function riteCast(q){
 if(!riteTeaching())return;
 markLearned();rite.held=q;q.life=Infinity;q.celebrate=time;enterRite('welcome');
}
function elementChosen(e){
 const r=rite;
 if((r.step==='lift'||r.step==='fire')&&e===0)r.fireAt=time;
 if(r.step!=='elements'||e===0||elapsedRite()<(r.found?2.68:3.55)||r.found&(1<<e))return;
 r.found|=1<<e;
 enterRite('elements');
}
function riteHands(pick,h,t){
 const r=rite,k=r.step,age=elapsedRite();
 if(!riteTeaching()||k==='trace')return;
 const seen=(k==='lift'||k==='fire')?pick:h;
 if(!seen||seen.id!==r.id||t-r.lastT>320)r.stable=0;
 r.id=seen?.id;r.lastT=t;if(seen)r.stable++;
 if(k==='lift'&&r.stable>=2&&age>2.35){
  const recent=r.fireAt;enterRite('fire');if(school===0&&time-recent<.3)r.fireAt=recent
 }else if(k==='fire'&&!cleared&&age>2.72&&school===0&&r.fireAt>=0){
  vote.reset();rite.ember=time;enterRite(config.single?'pinch':'reach')
 }else if(k==='reach'&&r.stable>=2&&age>2.78)enterRite('pinch');
 else if(k==='pinch'){
  r.out=!h&&age>1.22;
  r.open=!!h&&!pen.ready&&age>.32;
 }
}
function riteTick(){
 if(!rite.step)return;
 if(rite.step==='trace'&&!manual&&pen.state!=='ink')retryInk();
 if(rite.step==='elements'&&elapsedRite()>(rite.found===6?4.65:17))leaveRite();
 if(rite.step==='welcome'&&cam.live&&elapsedRite()>2.6){
  // A deliberately held V also chooses exploration, so both hands may stay in view.
  const pick=config.single||config.swap?lastHands.pen:lastHands.select;
  if(choice.focus||choice.press||!pick||pick.pose!==2||performance.now()-pick.t>235)rite.vSince=null;
  else if(rite.vSince==null)rite.vSince=time;
  else if(time-rite.vSince>.64)exploreFurther()
 }
}
function exploreFurther(){
 markLearned();config.fixed=false;vote.reset();syncCameraUI();rite.found=0;
 if(cam.live)enterRite('elements');else leaveRite()
}
$('exploreWay').onclick=exploreFurther;
$('trialWay').onclick=()=>{markLearned();wake();setMode(true)};
$('skipRite').onclick=skipRite;
function wordsForRite(){
 const r=rite,k=r.step,s=selectSide(),p=drawSide(),a=elapsedRite(),left=config.swap&&!config.single;
 const fire='#ffc38d',frost='#abeaff',ivory='#ffe8b8';
 switch(k){
 case 'invite':return ['踏上魔法师之旅',sound.on&&!playing()?'轻触星空聆听，开启摄像头施法':'开启摄像头，让星光落在指尖',4,ivory];
 case 'opening':return ['星光正在汇聚','请允许摄像头访问，画面只留在本机',4,ivory];
 case 'lift':return [config.single?'轻轻抬起一只手':'轻轻抬起'+s,config.single?'让掌心朝向镜头，露出手腕':'掌心朝向镜头，让手腕也出现在镜像'+(left?'左侧':'右侧'),2,ivory];
 case 'fire':return [s+'握拳，唤醒火焰',cleared?'先翻回掌心，再轻轻握拳':a>5?'手腕也要入镜，握稳一瞬，等火系徽记亮起':'握紧片刻，等第一簇火光亮起',0,fire];
 case 'reach':return ['再伸出你的'+p,'火焰已醒，让'+p+'食指牵住那颗星',2,fire];
 case 'pinch':return [r.out?'让'+p+'回到星光里':r.open?'先分开拇指和食指':'轻轻捏住指尖',r.retry?'让这笔走远一些，再松开两指':r.open?'看到光点后，再把两指捏在一起':p+'拇指与食指相触，捏住别松开',r.open?2:3,fire];
 case 'trace':return ['随心画下你的星纹',p+'捏住移动，任意形状都能成阵。松开试试',-1,S.colors[school][2]];
 case 'welcome':return ['欢迎你，小魔法师',cam.live?
  (config.single?'用食指':'左手食指')+'移向选项，亮起后捏合确认':'第一道阵纹已绽放。留在星庭，还是去闯关修炼？',-1,ivory];
 case 'elements':
  if(r.found===6)return ['三种元素都听见了你','接下来，随心施展吧',-1,ivory];
  if(r.found===4)return ['紫电已醒，再唤潮汐',s+'张开手掌，唤醒水元素',2,frost];
  if(r.found===2)return ['潮汐已至，再唤紫电',s+'比个耶，唤醒雷元素',1,'#efbcff'];
  return ['还有两道星光在等你',s+'比耶唤雷，张开手掌唤水',5,ivory];
 default:return ['','',-1,ivory];
 }
}
// Each phrase is shaped with the embedded brush font. Dissolution samples actual
// opaque strokes, rather than emitting a rectangular cloud across the screen.
const glyphSheets=new Map();
function phrase(str,size,brush){
 const key=[str,size,brush].join('|');
 if(glyphSheets.has(key))return glyphSheets.get(key);
 const cv=S.cv(1,1),c=cv.getContext('2d',{willReadFrequently:true});
 const font=size+'px '+(brush?'AstraBrush, KaiTi, STKaiti, serif':'"Noto Serif CJK SC", SimSun, serif');
 c.font=font;
 const spacing=size*(brush?.09:.078),width=[...str].reduce((v,k)=>v+c.measureText(k).width+spacing,0)-spacing;
 const w=Math.ceil(width+size*.48),h=Math.ceil(size*1.57);
 cv.width=w*2;cv.height=h*2;
 c.scale(2,2);c.font=font;c.textBaseline='middle';c.fillStyle=brush?'#fffefc':'#f0f5ff';
 let x=(w-width)/2;
 for(const ch of str){c.fillText(ch,x,h*.5+size*.043);x+=c.measureText(ch).width+spacing}
 const obj={cv,c,w,h};
 if(glyphSheets.size>=26)glyphSheets.delete(glyphSheets.keys().next().value);
 glyphSheets.set(key,obj);return obj
}
function scatterInk(mark){
 const r=rite;
 for(const item of mark){
  const {pic,x,y,scale,alpha,col}=item;if(alpha<.12)continue;
  const w=pic.cv.width,h=pic.cv.height,buf=pic.c.getImageData(0,0,w,h).data;
  const step=Math.max(2,Math.round(Math.sqrt(w*h/4900)));
  for(let j=1;j<h;j+=step)for(let i=1;i<w;i+=step){
   if(buf[4*(j*w+i)+3]<67)continue;
   const s=Math.random(),z=Math.random(),d=Math.random();
   r.dust.push({x:x+(i-w/2)*scale*.5,y:y+(j-h/2)*scale*.5,
    start:time+.16+.32*(i/w),dx:85*s-23+sin(j*.34)*17,dy:-25-z*76,
    life:1.14+d*1.06,size:.51+s*1.22,clr:z<.58?'#fffdf0':col,alpha:alpha*.84,z})
  }
 }
 if(r.dust.length>2400)r.dust.splice(0,r.dust.length-2400);
}
function afterglow(c,a,opacity,up=0){
 if(opacity<.002)return;
 const w=a.pic.w*a.scale,h=a.pic.h*a.scale;
 c.save();c.globalAlpha=opacity;c.shadowColor=a.col+(a.brush?'a0':'63');
 c.shadowBlur=a.brush?14:6;
 c.drawImage(a.pic.cv,a.x-w/2,a.y-up-h/2,w,h);c.restore();
}
function drift(c){
 const r=rite;
 r.fading=r.fading.filter(entry=>time-entry.at<1.42);
 for(const entry of r.fading){
  const u=softRise((time-entry.at)/1.42);
  for(const item of entry.marks)afterglow(c,item,item.alpha*(1-u),8*u);
  for(const icon of entry.icons){
   c.save();c.globalAlpha=icon.alpha*(1-softRise((time-entry.at)/1.12));
   c.translate(icon.x,icon.y-6*u);c.rotate(icon.spin);
   oracleHand(c,0,0,icon.d*(1-.06*u),icon.code,icon.col,icon.flip,icon.ring);
   c.restore()
  }
 }
 c.save();c.globalCompositeOperation='lighter';
 let n=0;
 for(const part of r.dust){
  const age=Math.max(0,time-part.start)/part.life;
  if(age>=1)continue;
  r.dust[n++]=part;
  const u=age**1.33,v=1-age,x=part.x+u*part.dx+sin(age*6+part.dy)*u*12,y=part.y+part.dy*u;
  c.globalAlpha=part.alpha*v*softRise(age/.32);c.fillStyle=part.clr;
  const d=part.size*(.6+.85*v);
  c.fillRect(x,y,d,d);
  if(part.z<.061)gleam(c,x,y,d*3,part.clr,v)
 }
 r.dust.length=n;c.restore()
}
function gleam(c,x,y,r,col,a=1){
 c.save();c.globalAlpha*=clamp(a);c.fillStyle=col;c.translate(x,y);
 c.beginPath();c.moveTo(0,-r);
 for(let j=0;j<4;j++){c.quadraticCurveTo(r*.09,-r*.09,r,0);c.rotate(PI/2)}
 c.fill();c.restore()
}
function mist(c,x,y,w,h,col,opacity){
 c.save();c.translate(x,y);c.scale(w,h);
 const v=c.createRadialGradient(0,0,0,0,0,1);v.addColorStop(0,col);v.addColorStop(.48,col+'bb');v.addColorStop(1,col+'00');
 c.globalAlpha*=opacity;c.fillStyle=v;c.fillRect(-1,-1,2,2);c.restore()
}
// A guiding finger with a double cuff. Positive y points down to the camera button.
const guidingHand=[
 new Path2D('M43 9L43 22Q27 30 29 49L36 78Q38 86 46 83L48 110Q49 123 59 118Q63 116 63 109L64 74L80 86Q92 92 97 83Q99 78 94 73L81 60Q90 62 94 55L102 39Q105 32 97 28Q91 24 87 27Q89 18 80 16L69 13L69 9Z'),
 new Path2D('M46 83L45 53Q46 43 56 46Q62 47 63 55L64 75M81 60L69 50Q65 45 70 39L84 29M87 27L76 37M43 20Q54 25 74 18M38 9L38 3L75 3L75 10Z')
];
function oracleHand(c,x,y,d,code,col,mirror=false,ring=true){
 const s=motion?0:time;
 c.save();c.translate(x,y);c.scale(d/140,d/140);
 if(ring){
  mist(c,0,0,110,110,col,.16+.035*sin(s*1.35));
  c.save();c.rotate(s*.19);
  for(let j=0;j<4;j++){
   c.rotate(PI*.5);c.lineWidth=1.25;c.strokeStyle=col+'bd';c.beginPath();c.arc(0,0,64,.10,1.47);c.stroke();
   c.strokeStyle=col+'7c';c.beginPath();c.arc(0,0,70,.24,1.33);c.stroke();
   gleam(c,64,0,7.5,col);
   for(let k=0;k<3;k++)gleam(c,70*cos(.7+.087*k),70*sin(.7+.087*k),k===1?3:1.7,col)
  }
  c.restore()
 }
 const point=code===4;
 c.scale((mirror?-1:1)*(ring?.76:1),ring?.76:1);c.translate(-68,-64);
 c.lineCap='round';c.lineJoin='round';c.strokeStyle='#fffefa';c.lineWidth=ring?3.75:4.5;
 c.shadowColor=col;c.shadowBlur=9;c.fillStyle=col+'16';
 const paths=point?guidingHand:signs[code];c.fill(paths[0]);
 for(const path of paths)c.stroke(path);
 c.shadowBlur=0;
 if(code===2){gleam(c,68,79,14,col);gleam(c,84,70,5,'#fffdf1')}
 if(code===3)gleam(c,28,48,13+sin(s*4)*3,col);
 if(point)gleam(c,55,132,7+sin(4*s)*2,col);
 c.restore()
}
function fineRule(c,x,y,l,col,sgn){
 c.save();c.translate(x,y);c.scale(sgn,1);
 const gr=c.createLinearGradient(0,0,l,0);gr.addColorStop(0,col);gr.addColorStop(1,col+'00');
 c.fillStyle=gr;c.fillRect(5,-.46,l,1);
 gleam(c,0,0,4,col);gleam(c,l*.53,0,2.25,col,.68);c.restore()
}
function carryFlame(c,cx,cy,d,age){
 const b=$('schools').firstElementChild.querySelector('.medal').getBoundingClientRect();
 const ox=b.left+b.width*.5,oy=b.top+b.height*.5,life=clamp(age/.67);
 const point=u=>({x:mix(ox,cx,u),y:mix(oy,cy,u)-sin(u*PI)*unit*.132});
 const end=point(life);
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<47;i++){
  const u=life-i*.011;if(u<0)break;
  const pt=point(u),a=(1-i/47)*clamp((1.17-age)/.49);
  gleam(c,pt.x,pt.y,3.8*a,'#ffd17d',a);
  gleam(c,pt.x+9*sin(i*21)*i/22,pt.y+11*cos(i*3.77)*i/22,2.7*a,'#ffac48',a)
 }
 const fade=clamp((1.65-age)/1.05);
 mist(c,end.x,end.y,d*.7,d*.7,'#ff7724',.74*fade);
 gleam(c,end.x,end.y,d*.21*fade,'#ffe2aa',fade);
 if(age>.62)for(let k=0;k<34;k++){
  const t=clamp((age-.62)/(.45+.56*((k*23)%31/31))),a=k*2.4;
  const radius=d*(.23+.82*ease(t));
  gleam(c,cx+radius*cos(a),cy+radius*sin(a)-t*16,5*(1-t),'#ffda90',1-t)
 }
 c.restore()
}
function constellation(c,x,y,length,col){
 const sign=x>W*.51?-1:1;
 const drift=motion?.58:time*.43%1;
 const wave=t=>({x:x+sign*t*length,y:y-length*.21*sin(TAU*t)-length*.09*sin(PI*t)});
 c.save();c.lineWidth=1.75;c.lineCap='round';c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=10;
 c.beginPath();for(let j=0;j<=76;j++){const q=wave(j/76);c.lineTo(q.x,q.y)}
 c.setLineDash([5,8]);c.lineDashOffset=motion?0:-time*10;c.stroke();c.setLineDash([]);
 for(let j=0;j<4;j++){const p=wave(j/3);gleam(c,p.x,p.y,j===3?9:5,'#ffebc1')}
 const p=wave(drift);mist(c,p.x,p.y,24,24,col,.67);gleam(c,p.x,p.y,12,'#fffadb');
 c.restore()
}
function paintRite(){
 const c=inkCtx,r=rite,k=r.step;
 if(!k&&!r.dust.length&&!r.fading.length&&!r.painted&&!Mentor.visible)return;
 if(insc.width!==arena.width||insc.height!==arena.height){insc.width=arena.width;insc.height=arena.height}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
 r.painted=!!k||r.dust.length>0||r.fading.length>0||Mentor.visible;
 if(viewMode){r.fading=[];r.dust=[];return}
 if(!k){drift(c);Mentor.paint(c);return}
 const [title,sub,code,col]=wordsForRite(),age=elapsedRite(),mob=W<=720&&H>W,short=H<590&&!mob;
 const intro=k==='invite',last=k==='welcome',tracing=k==='trace',elements=k==='elements';
 const small=short||mob,compact=motion?(age<4.3?0:1):clamp((age-4.3)/2.58);
 const slide=intro?compact*compact*(3-2*compact):0;
 const t=motion?0:time;
 const wait=intro?0:last?.72:tracing?.07:r.following?.69:.24;
 const alpha=motion?1:intro?.45+.55*softRise(age/2.14):softRise((age-wait)/(tracing?1.25:1.65));
 const breath=sin(t*1.3)*2.5;
 const room=mob?W*.92:short?W*.49:W*.55;
 const titleSize=Math.floor(Math.min(room/(title.length*1.095),last?(small?26:41):tracing?small?22:34:mob?36:short?29:clamp(unit*.072,39,77)));
 const subSize=Math.max(11,Math.floor(Math.min((mob?W*.94:short?W*.59:W*.59)/(sub.length*1.085),mob?14:short?12:clamp(unit*.023,15,23))));
 const pic=phrase(title,titleSize,true),second=phrase(sub,subSize,false);
 const offset=last||cam.live&&!config.show?0:!intro&&cam.live&&!small?-Math.max(0,(1050-W)*.06):0;
 const cx=W*.5+offset,bar=$('riteBar').getBoundingClientRect();
 const baseY=last?bar.top-(small?72:92):tracing?(mob?H*.44:short?H*.26:H*.224):
   intro?frame().y+titleSize*.58:mob?Math.max(H*.525,Math.min(399,H*.59)):short?H*.54:H*.476;
 const camera=$('camera').getBoundingClientRect(),target=camera.left+camera.width*.51;
 const dockH=camera.top-(mob?20:short?24:36);
 const x=mix(cx,mob?W*.5:camera.left+Math.min(145,W*.16),slide),y=mix(baseY,mob?camera.top-149:short?dockH-17:dockH-16,slide);
 const scale=mix(1,Math.min(1,(mob?174:short?148:207)/pic.w),slide);
 const iconD=mob?72:short?65:clamp(unit*.14,90,144);
 const iconTop=baseY-titleSize*.83-iconD*.68;
 const rise=motion?0:8*(1-alpha);
 const centerY=y+rise;
 r.last=[];r.icons=[];
 if(!motion&&(k==='reach'||k==='pinch')&&time-r.ember<1.7)carryFlame(c,cx,iconTop,iconD,time-r.ember);
 if(tracing){
  const a=r.start;
  const len=clamp(Math.max(W-a.x,a.x)*.57,84,Math.min(W*.49,unit*.48));
  const path=handPath(),dist=path?.length?I.len(path.at(-1),a):0;
  c.save();c.globalAlpha=(.95-.72*clamp(dist/(len*.6)))*(1-clamp((age-5.6)/1.85));
  constellation(c,a.x,clamp(a.y,len*.28+14,H-len*.27-22),len,col);
  c.restore()
 }
 function letters(obj,lx,ly,z,opacity,brush){
  if(opacity<.006)return;
  const letter={pic:obj,x:lx,y:ly,scale:z,alpha:opacity,col,brush};
  afterglow(c,letter,opacity);r.last.push(letter);
 }
 const sy=centerY+titleSize*scale*.84+subSize*.68;
 const subAlpha=alpha*(1-slide);
 const hasSign=code>=0;
 const glowWidth=Math.max(pic.w*scale*1.05,second.w*(1-slide)*.86,106);
 c.save();c.globalAlpha=alpha;
 // The night sky remains visible between strokes. Only luminous accents are added.
 const zone=pic.w*scale*.65;
 c.save();c.globalCompositeOperation='lighter';
 mist(c,x,centerY,zone*1.32,titleSize*scale*1.74,col,.055+.014*sin(t*.94));
 if(!tracing)for(let j=0;j<38;j++){
  const u=(j*.618033+t*(.068+.006*(j%7)))%1;
  const radius=zone*(.54+.62*((j*773%101)/101));
  const px=x+(j%2?1:-1)*radius+sin(1.9*u+j)*12;
  const py=centerY+titleSize*scale*(1.56-u*4.27)+sin(j*12.33+t*.7)*7;
  const amp=sin(u*PI)*(.58+.38*sin(t*(1.06+j%4*.24)+j));
  const color=j%4?col:'#c2f3ff';
  if(j%5===1)mist(c,px,py,18,18,color,amp*.24*(1-slide));
  gleam(c,px,py,(j%5===1?6.7:2.8)*(.55+.64*amp),color,amp*(1-slide))
 }
 c.restore();
 if(hasSign){
  let hx=mix(cx,target+3,slide),hy=mix(iconTop+rise,dockH-6,slide)+breath;
  if(slide>0&&slide<1){hx-=sin(slide*PI)*W*.093;hy-=sin(slide*PI)*H*.05}
  const d=mix(iconD,mob?30:short?31:43,slide);
  if(elements&&code===5){
   for(const [side,type,tint] of [[-1,1,'#e4a4ff'],[1,2,'#9becff']]){
    const px=cx+side*d*.68;
    oracleHand(c,px,hy,d,type,tint,config.swap);
    r.icons.push({alpha,x:px,y:hy,d,code:type,col:tint,flip:config.swap,ring:true,spin:0})
   }
  }else{
   c.save();c.translate(hx,hy);if(intro)c.rotate(-.21*(1-slide));
   const flip=code!==4&&(k==='lift'||k==='fire'||elements?config.swap&&!config.single:!config.swap&&!config.single);
   oracleHand(c,0,0,d,code,col,flip,slide<.74);
   r.icons.push({alpha,x:hx,y:hy,d,code,col,flip,ring:slide<.74,spin:intro?-.21*(1-slide):0});
   c.restore();
   if(intro&&slide>.5){
    c.save();c.globalAlpha=clamp((slide-.5)*2);mist(c,target,camera.top-2,51,14,'#ffe1a8',.55);
    gleam(c,target,camera.top-2,7+sin(t*3)*1.4,'#fff6d3');
    for(let i=0;i<9;i++){
     const a=(i/9+t*.29)%1;
     gleam(c,target+sin(i*9+a)*48,camera.top-64*a,1.1+2*sin(a*PI),'#fffad3',sin(PI*a))
    }
    c.restore()
   }
  }
 }
 const dx=pic.w*scale*.51+7,edge=Math.min(dx*.43,Math.min(x,W-x)-dx-4);
 if(edge>16&&slide<.1)for(const side of [-1,1])fineRule(c,x+side*dx,centerY,edge,col,side);
 if(!tracing&&slide<.86){
  for(let j=0;j<16;j++){
   const u=(j*.673+t*.069)%1;
   const px=x+cos(j*12.1)*glowWidth*.57,py=centerY+titleSize*(.76-u*2.62);
   gleam(c,px,py,1.2+1.8*sin(u*PI),j%3?col:'#fff',.65*sin(u*PI)*(1-slide))
  }
 }
 c.restore();
 let dxDock=mob?0:slide*((target+34+pic.w*scale/2)-x);
 if(!mob&&short)dxDock=slide*(target+24+pic.w*scale/2-x);
 letters(pic,x+dxDock,centerY,scale,(.735+.055*slide)*alpha,true);
 letters(second,x,sy,1,.82*subAlpha,false);
 drift(c)
}
