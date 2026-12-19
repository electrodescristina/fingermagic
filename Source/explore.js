// The guide observes the game. No lesson state intercepts a selection, a stroke or a score.
let lastImprint=null;
const wispKey='astra.8.guidance';
const newGuide=enabled=>({enabled,taught:false,draws:0,moved:false,touched:false,switched:false,types:[],inspected:false,
 origin:time,chosenAt:-100,castAt:-100,cameraAt:time,base:null,issue:'',penHint:false});
let wisp=newGuide(true);
try{
 const v=JSON.parse(localStorage.getItem(wispKey)||'null');
 if(v)Object.assign(wisp,{enabled:!!v.enabled,taught:!!v.taught,draws:v.draws||0,types:v.types||[],inspected:!!v.inspected,switched:!!v.switched});
}catch{}
function saveWisp(){
 const {enabled,taught,draws,types,inspected,switched}=wisp;
 try{localStorage.setItem(wispKey,JSON.stringify({enabled,taught,draws,types,inspected,switched}))}catch{}
}
function setWisps(v){
 leaveRite();rite.pending=false;wisp=newGuide(v);saveWisp();hideWhisper();if(!run&&!demoMode){scoreUntil=0;hint()}
}
function hideWhisper(){
 $('whisper').hidden=true;$('hint').hidden=false;$('signStrip').hidden=true;
 $('inspect').classList.remove('twinkle')
}
function noticeSchool(e,by){
 if(!wisp.enabled||demoMode||run)return;
 wisp.chosenAt=time;wisp.switched=true;wisp.issue='';saveWisp()
}
function noticeCast(e,form){
 if(!wisp.enabled)return;
 wisp.draws++;wisp.castAt=time;wisp.form=form;wisp.issue='';wisp.touched=true;
 if(!wisp.types.includes(form))wisp.types.push(form);saveWisp();whisper()
}
function guideInkStart(){
 wisp.issue='';wisp.touched=true;wisp.inkAt=time;whisper()
}
function watchHands(pick,h,t){
 if(!wisp.enabled)return;
 if(pick&&pick.pose>=0)wisp.touched=true;
 if(h&&pen.cursor&&pen.ready){
  if(!wisp.base)wisp.base=pen.cursor;
  if(I.len(wisp.base,pen.cursor)>.053)wisp.moved=true;
 }else wisp.base=null;
}
function whisper(){
 const w=wisp,age=time-w.origin,after=time-w.castAt;
 const active=!rite.step&&w.enabled&&!run&&!demoMode&&!fit&&!cleared&&!turning&&!viewMode&&!cam.loading;
 const early=w.draws<4,penLive=cam.live&&pen.state==='ink',writing=manual||penLive;
 if(!active||(!early&&after>6&&(!cam.live||time-w.cameraAt>16))){
  hideWhisper();return false
 }
 let words='',action=false;
 if(writing){
  if(penLive&&pen.lost)words='星线还在，回到原处就能接上。';
  else if(penLive&&config.flipCancel&&time-w.inkAt>1.4)
   words='想换一笔？右手翻到手背，停一瞬就能撤掉。';
  else words=penLive?'两指一松，星光就会沿着这条线绽开。':'松开时，这条线会长成什么？';
 }else if(w.issue&&time<scoreUntil)words=w.issue;
 else if(sequence.length===3&&after<4.6){hideWhisper();return false}
 else if(after<7&&lastImprint&&w.chosenAt<=w.castAt){
  action=!w.inspected||w.form===3;
  if(action)words=w.form===3?'刚才的弯折，藏在每一瓣里。':'你画的那一笔，去了哪里？';
  else if(sequence.length===2)words='已有两颗星发亮。还差'+E[[0,1,2].find(i=>!sequence.some(x=>x.e===i))]+'系就能共鸣。';
  else words='换个元素再画一笔，会有什么不同？'
 }else if(cam.live){
  const penSide=config.single?'这只手':config.swap?'右手':'左手',other=config.single?'单手':config.swap?'左手':'右手';
  if(w.chosenAt>time-2.3)words=E[school]+'系亮了。'+penSide+'食指能带着这束光走。';
  else if(!lastHands.pen&&!lastHands.select)words=config.single?'一只手也能施法。握拳、张掌、比 V，光会随之变色。':'镜像里，'+other+'能让星光变色，'+penSide+'能牵着它走。';
  else if(!lastHands.pen)words=E[school]+'系已点亮。'+penSide+'入镜，指尖就有一颗星。';
  else if(!pen.ready||needsOpen)words=penSide+'的拇指和食指分开时，星光会落在指尖。';
  else if(!w.moved&&time-w.cameraAt<8)words='轻轻移动食指，看看哪颗星跟着你。捏住就能留下光。';
  else if(!w.switched&&time-w.cameraAt>10&&!config.fixed)words=other+'握拳是火，张掌是水，比 V 会唤醒紫电。';
  else words=config.flipCancel&&w.draws>0?'捏住两指绘阵，右手翻到手背可取消。':'拇指和食指一碰，指尖经过的地方就会留下光。';
 }else if(w.chosenAt>time-4){
  words=E[school]+'系回应了你。按住画一笔，看看它的样子。';
 }else if(!w.draws){
  words=age<7?'按住划过星空，或点「开启摄像头」让指尖发光。':age<15?'横线、圆、随手的弯曲，都能唤醒不同的阵纹。':'点一下元素徽记，星光会变色。按住拖动就能画。';
 }else if(w.draws===1&&!w.switched)words='同一笔，换成'+(school===0?'水':'火')+'系会开出另一种花。';
 else if(!w.types.includes(3))words='如果画一条波浪，星光会记住每个弯。';
 else words='三颗菱星，三种元素。14 秒内用齐，看看天穹会怎样回应。';
 $('hint').hidden=true;$('whisper').hidden=false;
 $('signStrip').hidden=!(cam.live&&config.show);
 setText('wispText',words);
 $('follow').hidden=!action;
 $('inspect').classList.toggle('twinkle',action);
 return true
}
function wander(){
 if(rite.step||motion||run||demoMode||!wisp.enabled||wisp.draws||cam.live||manual||cam.loading||cleared||paused)return;
 const elapsed=time-wisp.origin;
 if(elapsed<1.2||elapsed>10||!effects.some(o=>o.intro))return;
 const u=(elapsed-1.2)%5/2.9;
 if(u>1)return;
 const {x,y,r,mob}=frame(),a=sin(PI*u);
 g.save();g.globalCompositeOperation='lighter';
 const d=mob?.84:1.35;
 for(let i=30;i>=0;i--){
  const t=clamp(u-i*.007),xx=x+(t*2-1)*d*r,yy=y+r*(.21*sin(t*TAU)-.12);
  star(xx,yy,i?3*(1-i/31):13,S.colors[school][i===0?3:2],a*(1-i/31),i===0)
 }
 g.restore()
}
$('follow').onclick=()=>reveal();
const signs=[
 [new Path2D('M44 122L42 108Q24 94 24 77L24 61Q23 52 33 50L33 42Q34 29 46 33Q50 34 52 39Q54 25 66 29Q73 30 74 39Q80 27 90 34Q95 37 95 47Q106 39 113 50Q117 55 114 74Q113 94 98 108L97 122Z'),
 new Path2D('M33 50L59 50Q78 52 68 65Q63 70 45 69M52 39V50M74 39V57Q76 70 87 66Q95 64 95 53V46M95 56Q94 74 107 71L114 67M45 69Q61 78 62 94M68 65Q80 75 96 77M46 110Q65 115 86 110')],
 [new Path2D('M48 122L47 109Q29 91 30 74Q30 66 43 61L28 24Q24 11 35 10Q41 10 44 18L62 55L74 15Q78 3 87 8Q93 12 90 21L80 56Q92 50 97 61Q108 55 112 67Q115 89 98 108L97 122Z'),
 new Path2D('M43 61L61 57Q72 55 73 65Q74 75 51 80Q65 85 65 98M80 56L76 71Q76 82 87 81Q94 81 97 61M95 74Q95 87 109 83M48 109Q68 114 86 109M53 78Q60 76 64 71')],
 [new Path2D('M52 125L50 112Q39 105 30 88L12 69Q7 60 16 57Q22 55 39 68L32 26Q31 15 41 15Q48 15 49 25L55 55L56 13Q57 2 67 5Q73 7 73 16L74 53L80 19Q82 10 90 12Q98 14 96 23L91 59L104 36Q110 27 117 33Q121 37 117 45L104 77Q104 97 91 111L91 125Z'),new Path2D('M39 68Q57 76 60 94M61 67Q76 62 88 67M52 111Q68 115 85 111')],
 [new Path2D('M48 124L46 111Q32 98 27 80L15 53Q13 43 24 42Q29 42 33 52L43 70Q49 76 55 65L57 55Q57 40 37 37L25 40Q14 40 16 31Q20 21 38 20Q55 18 68 34L77 14Q82 4 90 10Q95 13 92 22L82 49L99 29Q106 21 112 27Q117 32 111 40L96 62L110 54Q119 50 122 57Q124 63 117 69L103 83Q100 102 88 111L88 124Z'),new Path2D('M43 70Q58 78 59 94M68 34L66 51M47 111Q64 115 83 111')]
];
function drawSignStrip(){
 if($('signStrip').childElementCount)return;
 ['握拳 · 火','比 V · 雷','张掌 · 水','捏合绘制'].forEach((label,i)=>{
  const entry=document.createElement('span'),cv=S.cv(148,140),ctx=cv.getContext('2d'),col=S.colors[[0,2,1,3][i]][2];
  ctx.lineWidth=7;ctx.lineCap=ctx.lineJoin='round';ctx.strokeStyle=col;
  for(const p of signs[i])ctx.stroke(p);
  entry.style.color=col;entry.append(cv,label);$('signStrip').append(entry)
 })
}
drawSignStrip()
