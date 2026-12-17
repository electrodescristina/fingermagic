// A deterministic, pauseable combat clock. Geometry and damage share the same coordinate space.
const foes=[
 {name:'白枝守门人',tag:'I   /   白骨林',hp:128,period:6.5,col:'#ffbe89',shade:'#b5433e',desc:'横线穿过金色核心。红色预警时，画圆反击。'},
 {name:'暮鸦祭司',tag:'II   /   沉钟塔',hp:182,period:5.7,col:'#84edff',shade:'#386a9a',desc:'护甲能减轻横斩伤害。竖线击穿它，再用横斩追击。'},
 {name:'噬月王',tag:'III   /   空王座',hp:252,period:5.1,col:'#e1abff',shade:'#803a94',desc:'王冠会再生。切换元素叠阵，在攻势落下前画圆。'}
];
function segmentDistance(p,a,b){
 const x=b.x-a.x,y=b.y-a.y,k=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
 return Math.hypot(p.x-a.x-k*x,p.y-a.y-k*y);
}
class TrialBoss{
 constructor(notify){
  this.notify=notify;this.index=0;this.phase='ready';this.cleared=0;
  this.time=0;this.health=5;this.energy=100;this.hp=this.foe.hp;this.flash=0;this.hurt=0;
  this.stagger=0;this.shield=false;this.weaken=0;this.power=0;this.count=0;this.difficulty=1.3;
  this.delay=0;this.defense=0;this.select(0);
 }
 get foe(){return foes[this.index]}
 get frenzy(){return this.hp<this.foe.hp*.45}
 get duration(){return this.foe.period*this.difficulty*(this.frenzy?.79:1)}
 get fraction(){return clamp(this.timer/this.interval,0,1)}
 get warning(){return this.timer<=Math.min(3.2*this.difficulty,this.interval*.5)}
 select(i){
  this.index=i;this.hp=this.foe.hp;this.phase='ready';this.energy=100;
  this.time=this.flash=this.hurt=this.stagger=this.weaken=this.delay=this.defense=this.count=this.power=0;
  this.shield=i>0;this.interval=this.timer=this.duration;
 }
 start(){
  const carry=this.phase==='won'?Math.min(5,this.health+2):5;
  this.select(this.phase==='won'?this.index+1:this.phase==='complete'?0:this.index);
  this.phase='active';this.health=carry;
  this.notify('开战',this.foe.name);
 }
 target(w,h){
  const u=this.time*(this.index===2?.83:.62);
  return {x:w*(.54+(.042+this.index*.045)*Math.sin(u)),y:h*(.462+.039*Math.sin(u*1.43)),r:h*(.097-this.index*.008)};
 }
 nextAttack(){
  this.count++;this.interval=this.timer=this.duration;
  this.shield=this.index===2||this.index===1&&this.count%2===0;
 }
 tick(dt){
  if(this.phase!=='active')return;
  this.time+=dt;
  for(const k of ['hurt','flash','stagger','weaken','delay','defense'])this[k]=Math.max(0,this[k]-dt);
  if(!this.delay)this.energy=Math.min(100,this.energy+dt*19);
  if(!this.stagger)this.timer-=dt*(this.weaken?.63:1);
  if(this.timer<=0){
   if(this.defense){this.notify('格挡','挡住了落击');this.defense=0}
   else{this.health--;this.hurt=.45;this.notify('受击','生命 −1')}
   this.nextAttack();
   if(this.health<=0){this.phase='lost';this.notify('败北','余火熄灭')}
  }
 }
 attack(s,points,w,h,combo){
  if(this.phase!=='active')return false;
  const p=this.target(w,h),cost=s.glyph==='ring'?22:s.glyph==='line'?30:24;
  if(this.energy+.01<cost){this.notify('力竭','体力不足，等金条恢复');return false}
  this.energy-=cost;this.delay=.36;
  let damage=0,verb='';
  if(s.glyph==='ring'){
   if(this.warning&&!this.stagger){
    const precise=this.timer<=1.2*this.difficulty;
    damage=precise?46:28;verb=precise?'完美反击':'弹反';
    this.nextAttack();this.shield=false;this.stagger=2.7;this.energy=Math.min(100,this.energy+22);
   }else{
    this.defense=1.8;verb='护盾 1.8 秒';
    if(Math.hypot(p.x-s.x,p.y-s.y)<s.r+p.r)damage=7;
   }
  }else{
   const distance=Math.min(...points.slice(1).map((q,i)=>segmentDistance(p,q,points[i])));
   if(!(distance<=p.r*1.33)){this.notify('未命中','笔迹要穿过发光核心');return true}
   if(s.glyph==='pillar'&&this.shield){
    damage=21;verb='破甲';this.shield=false;this.stagger=1.9;this.timer=Math.max(this.timer,this.interval*.66);
   }else if(this.shield){damage=4;verb='护甲抵挡'}
   else{
    damage=s.glyph==='line'?20:15;verb=s.glyph==='line'?'横斩':'贯穿';
    if(this.stagger){damage+=12;verb='处决'}
    if(distance<p.r*.42){damage+=5;verb+=' · 精准'}
   }
  }
  if(damage>0&&!this.shield){
   if(s.el==='fire')damage+=5;
   if(s.el==='water')this.weaken=2.1;
   if(s.el==='bolt')this.energy=Math.min(100,this.energy+10);
   if(combo){damage+=12;verb+=' · 共鸣'}
  }
  if(damage){
   this.flash=.31;this.power=damage;this.hp=Math.max(0,this.hp-damage);
  }
  this.notify('施法',verb+(damage?'  −'+damage:''),{damage,combo,form:s.glyph,el:s.el});
  if(!this.hp){
   this.phase=this.index===foes.length-1?'complete':'won';this.cleared=Math.max(this.cleared,this.index+1);
   this.notify('胜利',this.foe.name);
  }
  return true;
 }
}
// Sky, ruined cathedral silhouettes and distant mountains are generated per encounter.
let landscape=null,sceneryID='';
function ruins(w,h,index){
 const key=[w,h,index].join('.');
 if(key===sceneryID)return landscape;
 const c=canvas(w,h),g=c.getContext('2d'),f=foes[index];
 let seed=932+index*12;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 g.fillStyle='#040614';g.fillRect(0,0,w,h);
 const light=g.createRadialGradient(w*.53,h*.44,2,w*.53,h*.44,h*.86);
 light.addColorStop(0,f.shade);light.addColorStop(.39,f.shade+'8d');light.addColorStop(.84,'#0d0d21');
 g.fillStyle=light;g.fillRect(0,0,w,h);
 g.save();g.translate(w*.54,h*.41);
 g.fillStyle='#100b19';g.strokeStyle=f.col;g.shadowBlur=30;g.shadowColor=f.col;
 g.lineWidth=1.7;arc(g,h*.258);g.fill();g.shadowBlur=0;
 g.globalAlpha=.45;arc(g,h*.27);arc(g,h*.28);
 copies(g,64,i=>{strokePath(g,[[.27*h,0],[(.28+(i%4===0?.036:.009))*h,0]])});
 g.restore();
 for(let layer=0;layer<4;layer++){
  const y=.52+layer*.105;
  g.fillStyle=['#20162e85','#151326bd','#0d1022','#080a16'][layer];
  g.beginPath();g.moveTo(0,h);
  for(let x=0;x<=w+18;x+=18){
   g.lineTo(x,h*(y+.084*Math.sin(5*x/w+1.5*layer)-rnd()*.06));
  }
  g.lineTo(w,h);g.closePath();g.fill();
  for(let i=0;i<21;i++){
   const x=rnd()*w;
   if(x>w*.27&&x<w*.78)continue;
   const b=h*(y+.07),a=b-h*(.17+rnd()*.35),d=h*(.013+rnd()*.023);
   g.beginPath();g.moveTo(x-d,b);g.lineTo(x-d,a+d*4);g.lineTo(x,a);g.lineTo(x+d,a+4*d);g.lineTo(x+d,b);g.fill();
   g.fillRect(x-1.22*d,a+d*4,2.44*d,h*.009);
   g.fillRect(x-1,a-13,2,30);
   for(let j=0;j<4;j++){
    g.save();g.fillStyle=f.col+'54';
    if(rnd()>.23)g.fillRect(x-d*.36,a+d*(4.7+j),2,d*.55);
    if(rnd()>.34)g.fillRect(x+d*.36,a+d*(4.7+j),2,d*.55);g.restore();
   }
  }
 }
 const shade=g.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,'#040513ee');shade.addColorStop(.21,'#04051300');shade.addColorStop(.72,'#04051300');shade.addColorStop(1,'#050615ed');
 g.fillStyle=shade;g.fillRect(0,0,w,h);
 landscape=c;sceneryID=key;return c;
}
function beast(g,enemy,p,h,time){
 const id=enemy.index,f=enemy.foe,glow=enemy.flash?'#fff8de':enemy.warning?'#ff6471':f.col;
 g.save();g.translate(p.x,p.y);g.scale(h/800,h/800);
 const dark='#080817',mid=['#482534','#1a3853','#342351'][id],pale=['#e5cbb1','#a3d2e0','#d6bdee'][id];
 const line=(a,c=glow,w=1.2)=>{g.strokeStyle=c;g.lineWidth=w;strokePath(g,a)};
 const poly=(a,c,st=dark,w=1.4)=>{g.strokeStyle=st;g.lineWidth=w;strokePath(g,a,true);g.fillStyle=c;g.fill()};
 const half=fn=>{for(const k of [-1,1]){g.save();g.scale(k,1);fn(k);g.restore()}};
 // Layered mantle, torn ribbons, armoured shoulders.
 half(k=>{
  const wave=Math.sin(time*2+k)*12;
  for(let i=0;i<12;i++){
   const x=70+13*i;
   poly([[15,-20],[x,45+i*3],[x*1.65+wave,240+25*Math.sin(i*1.4)],[x*.68,172],[x*.6+wave,295],[0,167]],i%3?dark:mid,dark);
  }
  if(id===1){
   g.save();g.rotate(.09*Math.sin(time*1.6));
   for(let i=0;i<13;i++){
    const a=i/12;
    poly([[42,46],[149,-34],[350-a*103,-195+a*366],[258-a*91,-69+a*281],[115,82]],i%2?mid:dark,'#466280');
    line([[161,1],[308-a*100,-125+a*296]],'#4f8599',.9);
   }g.restore();
  }
  for(let i=0;i<5;i++){
   const s=i*24;
   poly([[40,-28],[110+s,-3+s*.58],[155+s,-38+s],[132+s,31+s],[170+s,68+s],[102,49+s]],i%2?mid:dark,f.col+'83');
   line([[100+s,43+s],[135+s,55+s],[120+s,31+s]],glow,.9);
  }
  poly([[0,5],[84,5],[115,134],[50,223],[21,155],[0,254]],dark,mid);
  for(let j=0;j<4;j++)line([[0,152+j*23],[80-j*7,64],[45,80]],j===0?glow:mid,1.6);
  // Antlers, beak crests or a moving crown.
  g.save();g.translate(36,-67);g.rotate(.025*Math.sin(time*1.8));
  if(id===0){
   poly([[0,0],[62,-17],[132,-80],[132,-143],[113,-78],[82,-56],[72,-114],[62,-67],[67,-42],[17,-24]],mid,pale);
   line([[47,-32],[86,-62],[109,-113],[99,-155]],pale,3);
   line([[119,-74],[164,-119],[173,-167]],pale,2);
   line([[67,-64],[43,-108],[51,-145]],pale,2);
  }else if(id===1){
   for(let j=0;j<5;j++)poly([[0,4],[15,-32],[130-19*j,-63-22*j],[68-12*j,-13-19*j]],dark,glow);
  }else{
   for(let j=0;j<4;j++){
    const x=25+j*39,y=-76+11*j+8*Math.sin(time*2+j);
    poly([[0,0],[x-17,y],[x+12,y-99],[x+15,y],[x-5,y+37]],mid,pale);
    line([[x,y],[x+10,y-67]],glow,3);
   }
  }
  g.restore();
 });
 // Mirrored carved mask, separate faces for each guardian.
 half(()=>{
  const chin=[53,95,51][id];
  poly([[0,-136],[53,-118],[77,-66],[58,-15],[0,chin]],pale,pale);
  poly([[0,-133],[24,-104],[9,-32],[0,chin]],mid);
  poly([[7,-49],[71,-89],[49,-27],[19,-18]],dark);
  line([[16,-38],[51,-57],[36,-39],[16,-38]],glow,4);
  poly([[26,-19],[47,-25],[20,39],[14,17]],mid);
  if(id===2)poly([[0,-92],[13,-131],[0,-221]],pale,glow);
 });
 const pulse=Math.sin(time*3)*3;
 g.save();g.translate(0,48);g.scale(1, .9);
 g.shadowColor=glow;g.shadowBlur=16;
 poly([[0,-54],[40,0],[0,57],[-40,0]],dark,glow,2);
 poly([[0,-30],[18,0],[0,29],[-18,0]],glow,glow);
 g.strokeStyle=glow;arc(g,47+pulse);g.restore();
 g.restore();
}
function paintArena(g,b,w,h,t){
 const f=b.foe,p=b.target(w,h);
 g.drawImage(ruins(w,h,b.index),0,0);
 for(let i=0;i<65;i++){
  g.fillStyle=f.col+'96';g.fillRect((i*.618%1)*w+Math.sin(t+i)*12,(1-((.05*t+i*.37)%1))*h,1.8,2.6);
 }
 beast(g,b,{...p,y:p.y-h*.06},h,t);
}
function battleHUD(g,b,w,h,t){
 if(b.phase!=='active')return;
 const p=b.target(w,h),f=b.foe,col=b.warning&&!b.stagger?'#ff606d':f.col;
 g.save();
 const font=(txt,x,y,n,c='#ffebd6')=>{g.textAlign='center';g.font='600 '+n+'px "Noto Serif CJK SC",SimSun,serif';g.fillStyle=c;g.shadowColor='#000';g.shadowBlur=5;g.fillText(txt,x,y);g.shadowBlur=0};
 function meter(x,y,width,fraction,c){
  g.fillStyle='#060819d9';g.fillRect(x,y,width,9);
  g.fillStyle=c;g.fillRect(x+1,y+1,(width-2)*clamp(fraction,0,1),7);
 }
 font(f.name+(b.frenzy?' · 狂怒':''),w*.5,h*.071,h*.033);
 meter(w*.263,h*.095,w*.474,b.hp/f.hp,'#e86975');
 meter(w*.263,h*.095+11,w*.474,1-b.fraction,col);
 for(let j=0;j<5;j++){
  g.save();g.translate(w*.065+j*h*.032,h*.844);g.rotate(Math.PI/4);
  g.fillStyle=j<b.health?'#ff7486':'#483045';g.fillRect(-h*.009,-h*.009,h*.018,h*.018);g.restore();
 }
 meter(w*.055,h*.875,w*.21,b.energy/100,'#efcc79');
 g.save();g.translate(p.x,p.y);g.rotate(t*.48);
 g.lineWidth=2.1;g.strokeStyle=col;arc(g,p.r,0,0,-Math.PI/2,-Math.PI/2+b.fraction*TAU);
 copies(g,4,()=>{strokePath(g,[[p.r+9,-6],[p.r,0],[p.r+9,6]])});
 if(b.shield){g.lineWidth=4;g.strokeStyle='#8dccff';copies(g,6,()=>arc(g,p.r+15,0,0,.04,.96))}
 if(b.defense){g.strokeStyle='#6fffee';g.lineWidth=3;arc(g,p.r+21)}
 g.restore();
 if(b.warning&&!b.stagger){
  g.strokeStyle='#ff5b5b';g.lineWidth=2.8;
  arc(g,p.r+25+Math.min(.28*h,b.timer*h*.094),p.x,p.y);
 }
 if(b.flash)font('−'+b.power,p.x+1.32*p.r,p.y-p.r-(.31-b.flash)*105,h*.055,'#fff2ac');
 if(b.hurt){
  g.save();g.translate(p.x,p.y);g.strokeStyle='#ff6d75';g.globalAlpha=b.hurt*1.8;g.lineWidth=3;
  copies(g,12,()=>strokePath(g,[[h*(.45-b.hurt),0],[h*(.60-b.hurt),h*.022]]));
  g.restore();g.strokeStyle='rgba(255,30,60,'+b.hurt+')';g.lineWidth=h*.045;g.strokeRect(0,0,w,h)}
 font(b.stagger?'失衡 · 横斩追击':b.warning?'画圆反击   '+b.timer.toFixed(1)+' s':b.shield?'竖线破甲':'横斩核心',p.x,h*.729,h*.035,b.warning&&!b.stagger?'#ff8d91':'#fff2d4');
 g.restore();
}
