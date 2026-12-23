const S=Sigils,I=Ink,{clamp,mix}=Ink;
const TAU=Math.PI*2,{cos,sin,PI}=Math;
const $=id=>document.getElementById(id);
const arena=$('arena'),g=arena.getContext('2d',{alpha:true});
let W=0,H=0,unit=0,dpr=1,time=0,paused=false,sceneT=0;
const effects=[],rays=[],trails=[],traces=[];
let seed=4096;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const ease=v=>1-(1-clamp(v))**3;
const stars=Array.from({length:185},()=>[rand(),rand(),rand()*TAU,rand()]);
const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
function layout(){
 const rect=arena.getBoundingClientRect();W=rect.width;H=rect.height;unit=Math.min(W,H);
 dpr=Math.min(1.7,devicePixelRatio||1,2250/W,1520/H);
 arena.width=Math.round(W*dpr);arena.height=Math.round(H*dpr);
 g.setTransform(dpr,0,0,dpr,0,0);
}
function frame(){
 const mob=W<=720&&H>W,small=H<590&&W>H;
 const top=mob?(run?195:113):small?(run?118:48):(run?162:Math.max(88,.105*H));
 const bottom=mob?H-268:H-(small?79:Math.max(148,H*.202));
 const cy=(bottom+top)*.5;
 const room=Math.max(100,bottom-top);
 const radius=Math.min((W*(mob?.39:.31)),room*.416);
 return {x:W/2,y:cy,r:radius,mob};
}
function disc(x,y,r,color,a=1){
 if(r<=0||a<=0)return;
 const old=g.globalAlpha;g.globalAlpha=old*clamp(a);
 const grad=g.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,color);grad.addColorStop(.19,color+'80');grad.addColorStop(.52,color+'25');grad.addColorStop(1,color+'00');
 g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=old
}
function star(x,y,s,color,alpha=1,halo=false){
 if(alpha<=0||s<.25)return;
 if(halo)disc(x,y,s*3,color,alpha*.66);
 g.save();g.translate(x,y);g.fillStyle=color;g.globalAlpha*=clamp(alpha);g.beginPath();
 g.moveTo(0,-s);g.lineTo(s*.12,-s*.16);g.lineTo(s*.75,0);g.lineTo(s*.12,s*.16);g.lineTo(0,s);g.lineTo(-s*.12,s*.16);g.lineTo(-s*.75,0);g.lineTo(-s*.12,-s*.16);g.fill();g.restore()
}
function ellipse(x,y,r,k,c,a,w=1,tilt=0,from=0,to=TAU){
 if(r<=0)return;
 g.save();g.globalAlpha*=clamp(a);g.strokeStyle=c;g.lineWidth=w;
 g.beginPath();g.ellipse(x,y,r,r*k,tilt,from,to);g.stroke();g.restore()
}
function line(x1,y1,x2,y2,c,w=1,a=1){
 g.save();g.globalAlpha*=clamp(a);g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.restore()
}
function stardust(t){
 g.save();g.globalCompositeOperation='lighter';
 for(const [x,y,p,f] of stars){
  const a=.5+.46*sin(p+t*(.56+f*1.42));
  if(f<.43)star(W*x,y*H*.77,1+f*6.2,'#ceeaff',a*.8);
  else{
   const X=x*W+14*sin(p+t*.35),Y=H*((y+1-(t*(.006+f*.008))%1)%1);
   const col=f<.69?'#ffbd5d':'#84caff';
   if(f>.88||f<.51)disc(X,Y,5.2,col,a*.62);
   g.globalAlpha=a*.78;g.fillStyle=col;g.fillRect(X,Y,f*2,f*2);g.globalAlpha=1
  }
 }
 const s=(t+1.4)%8.6;
 if(s<1.39&&!motion){
  const u=s/1.39,x=W*(.84-.54*u),y=H*(.025+.43*u);
  const gradient=g.createLinearGradient(x,y,x+W*.17,y-H*.135);gradient.addColorStop(0,'#a3f5ff');gradient.addColorStop(1,'#65baff00');
  line(x,y,x+.17*W,y-H*.135,gradient,1.5,sin(u*PI)*.9);star(x,y,5,'#ddfcff',sin(PI*u),true);
 }
 g.restore()
}
function inkPath(ps,e,alpha=1,width=1){
 if(!ps?.length)return;
 const path=new Path2D(),col=S.colors[e];path.moveTo(ps[0].x,ps[0].y);
 for(let i=1;i<ps.length-1;i++){
  const a=ps[i],b=ps[i+1];path.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2)
 }
 const p=ps.at(-1);path.lineTo(p.x,p.y);g.save();g.lineCap=g.lineJoin='round';g.globalCompositeOperation='lighter';
 for(const [w,a,c] of [[28,.09,0],[14,.18,4],[8,.34,1],[4,.89,2],[1.7,1,3]]){
  g.strokeStyle=col[c];g.globalAlpha=alpha*a;g.lineWidth=w*width;g.stroke(path);
 }
 for(let j=0;j<ps.length;j+=4){
  const q=ps[j];star(q.x+4*cos(j*3.13),q.y+9*sin(j*3.82+time*2),2+(j%5),col[3],alpha*.62)
 }
 g.restore()
}
function burst(x,y,r,e,n=70){
 const col=S.colors[e];
 for(let j=0;j<n;j++){
  const a=rand()*TAU,v=(.38+rand()*1.16)*r;
  rays.push({x:x/W,y:y/H,vx:v*cos(a)/W,vy:v*sin(a)/H,born:time+rand()*.21,life:.76+rand()*1.52,size:rand()**3*7+1,col:j%7===0?'#ffde89':col[j%3+1],e})
 }
}
function spray(){
 g.save();g.globalCompositeOperation='lighter';
 for(let j=rays.length-1;j>=0;j--){
  const q=rays[j],t=(time-q.born)/q.life;
  if(t>=1){rays.splice(j,1);continue}if(t<0)continue;
  const x=W*(q.x+q.vx*ease(t)),y=H*(q.y+q.vy*ease(t))+(q.e===0?-90:34)*t*t;
  const a=clamp(1-t)*.89;
  if(t<.32)line(x,y,x-q.vx*W*(.32-t)*.47,y-q.vy*H*(.32-t)*.47,q.col,q.size*.26,a);
  star(x,y,q.size*(1-t*.55),q.col,a,q.size>5);
 }
 g.restore();
}
function bridge(a,b,dt){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
 if(d<16)return;
 const u=dx/d,v=dy/d,s=.5+.5*sin(dt*2.3);
 g.save();g.globalCompositeOperation='lighter';
 const mat=g.createLinearGradient(a.x,a.y,b.x,b.y);mat.addColorStop(0,S.colors[a.e][2]);mat.addColorStop(.5,'#ffedcb');mat.addColorStop(1,S.colors[b.e][2]);
 for(let k=-1;k<=1;k++){
  g.lineWidth=k?1.15:2;g.globalAlpha=k?.59:.85;g.strokeStyle=mat;
  g.beginPath();g.moveTo(a.x,a.y);g.quadraticCurveTo((a.x+b.x)/2+v*k*d*.13,(a.y+b.y)/2-u*k*d*.13,b.x,b.y);g.stroke();
 }
 star(a.x+dx*s,a.y+dy*s,11,'#ffe6b0',.93,true);g.restore()
}
function getPos(obj){
 if(obj.space){const {x,y,r}=Cosmos.project(obj.space);return {x,y,r,e:obj.e}}
 const base=frame();
 const factor=obj.intro?1:obj.finale?1.07:obj.radius;
 const r=base.r*factor;
 const pos={x:obj.hold?base.x:clamp(obj.x*W,r*1.05,W-r*1.05),y:obj.hold?base.y:clamp(obj.y*H,r*.94+18,H-r*.89-36),r,e:obj.e};
 if(obj.celebrate!=null){
  const compact=base.mob||H<590;
  if(obj.depart==null){
   const limit=$('riteBar').getBoundingClientRect().top-(compact?103:137);
   const top=base.mob?Math.min(224,limit*.58):H<590?54:91;
   obj.display={x:W*.5,y:(top+limit)*.5,r:Math.min(W*.31,Math.max(32,(limit-top)*.438))}
  }
  // The first seal floats above the question, then returns to the original stroke.
  const blend=(motion?1:softRise((time-obj.celebrate-.22)/1.29))*
   (obj.depart==null?1:motion?0:1-softRise((time-obj.depart)/1.1));
  if(obj.display&&blend>0)for(const k of ['x','y','r'])pos[k]=mix(pos[k],obj.display[k],blend)
 }
 return pos;
}
function resonance(q,x,y,r,col,age,t){
 if(motion||age<.22||age>2.45)return;
 const life=clamp((age-.22)/2.23);
 g.save();g.translate(x,y);g.globalCompositeOperation='lighter';
 if(q.e===0){
  for(let i=0;i<24;i++){
   const ang=i*2.4,u=(life*1.38-i*.016);
   if(u<0||u>1)continue;
   const d=r*(.86+.35*u),xx=d*cos(ang)+sin(u*11+i)*r*.028,yy=d*sin(ang)-u*u*r*.49;
   g.globalAlpha=sin(PI*u)*.86;g.strokeStyle=col[2];g.lineWidth=1+i%3;g.beginPath();
   g.moveTo(xx,yy);g.quadraticCurveTo(xx+6*cos(ang+u*9),yy+8,xx+2*sin(i),yy+r*.072);g.stroke();
   star(xx,yy,5,col[3],1,true)
  }
 }else if(q.e===1){
  for(let i=0;i<3;i++){
   const u=life*1.5-i*.21;if(u<=0||u>=1)continue;
   const d=r*(.7+ease(u)*.88);ellipse(0,0,d,1,col[2],.38*(1-u),1.3);
   for(let j=0;j<9;j++){
    const a=i*1.6+j*TAU/9+u*.2,rad=1.1+3*(.5+.5*sin(i*14+j));
    ellipse(d*cos(a),d*sin(a),rad,1,col[3],.84*(1-u),1);
   }
  }
 }else if(q.e===2){
  for(let i=0;i<9;i++){
   const u=life*1.65-(i%3)*.24-i*.025;if(u<0||u>.32)continue;
   const a=i*2.4+q.phase,xx=cos(a),yy=sin(a);
   const bolt=new Path2D();bolt.moveTo(xx*r*.96,yy*r*.96);
   for(let j=1;j<=13;j++){
    const v=r*(.96+j*.048),d=r*.077*sin(i*42+j*15.17+Math.floor(u*19));
    bolt.lineTo(xx*v+yy*d,yy*v-xx*d);
   }
   for(const [w,v,c] of [[9,.24,0],[4,.42,1],[1.3,1,3]]){
    g.globalAlpha=v*(1-u/.32);g.strokeStyle=col[c];g.lineWidth=w;g.stroke(bolt)
   }
  }
 }else{
  for(let i=0;i<24;i++){
   const a=i*TAU/24+t*.12,u=life;
   const from=r*(.46+.51*u),to=r*(1+(.49+.91*(i%2))*ease(u));
   line(from*cos(a),from*sin(a),to*cos(a),to*sin(a),col[2],i%2?.7:1.4,.55*(1-u)**2);
   star(to*cos(a),to*sin(a),8*(1-u),col[3],.8*(1-u),true);
  }
 }
 g.restore()
}
function summon(q,t){
 const age=time-q.born;
 if(age<0)return;
 const {x,y,r,e}=getPos(q),col=S.colors[e];
 const pulse=motion?1:1+.012*sin(t*2.1+e);
 // Leave the sky unobstructed. Keep the seal soft behind the opening lettering.
 const a=(q.intro?1:clamp((q.life-age)/1.25))*guideExposure;
 const f=clamp(1-age/1.1);
 g.save();g.globalAlpha=a;
 g.globalCompositeOperation='lighter';
 // Project the central glow onto the terrace.
 if(q.hold){
  g.save();g.translate(x,H*.927);g.scale(1,.105);
  disc(0,0,r*1.55,col[1],.35);g.restore();
  for(let k=0;k<3;k++)ellipse(x,H*.923,r*(.54+.17*k+.055*sin(t*1.4+k)),.087,col[k+1],.4-.085*k,1.1);
 }
 if(f>0&&!motion){
  ellipse(x,y,r*(1-f*f)*1.81,1,col[2],f*.8,3*f);
  ellipse(x,y,r*(1-f*f)*1.52,1,col[1],f*.5,1);
  disc(x,y,r*(.4+f),col[1],f*f*.95);
  const l=r*1.8*f,grad=g.createLinearGradient(x-l,y,x+l,y);
  grad.addColorStop(0,col[2]+'00');grad.addColorStop(.5,col[3]);grad.addColorStop(1,col[2]+'00');
  line(x-l,y,x+l,y,grad,3*f,f);star(x,y,r*f*.7,col[3],f,true);
 }
 g.restore();
 // A translucent night-blue field is local to the luminous engraving.
 g.save();g.globalAlpha=a;
 const shade=g.createRadialGradient(x,y,r*.25,x,y,r*1.17);
 shade.addColorStop(0,'#01051865');shade.addColorStop(.78,'#03091b77');shade.addColorStop(1,'#07122900');
 g.fillStyle=shade;g.fillRect(x-r*1.2,y-r*1.2,r*2.4,r*2.4);
 g.restore();
 S.paint(g,x,y,r*pulse,e,q.form,age,motion?0:(t-q.phase),q.custom,a);
 g.save();g.globalAlpha=a*ease((age-.2)*1.7);g.globalCompositeOperation='lighter';
 for(let j=0;j<4;j++){
  const phi=j*PI/2+(motion?.12:t*.30);
  const angle=phi+PI*.244;
  const ox=x+r*1.113*cos(angle),oy=y+r*1.113*sin(angle);
  const shade=j%2?'#ffe3ab':col[2];
  ellipse(x,y,1.113*r,1,shade,.54,1,0,angle-.33,angle-.016);
  ellipse(x,y,1.116*r,1,shade,.29,2,0,angle-.18,angle-.022);
  star(ox,oy,10+4*sin(t*2+j),shade,1,true);
  star(x+r*.775*cos(phi),y+r*.775*sin(phi),6,col[3],.9,true);
 }
 for(let j=0;j<25;j++){
  const phi=j*2.4+t*(.14+.017*(j%5)),rr=r*(1.03+.23*sin(j+t*.33));
  star(x+rr*cos(phi),y+rr*sin(phi),2+j%4,j%2?col[2]:'#ffdc91',.48+.47*sin(j+t*2.6));
 }
 resonance(q,x,y,r,col,age,t);
 disc(x,y,r*.13,col[3],.51);star(x,y,r*.1,col[3],.85);
 g.restore();
}
let guideExposure=1;
function render(){
 const targetLight=rite.step==='invite'?.29+.71*softRise((elapsedRite()-4.3)/1.8):rite.step==='elements'?.24:1;
 const dt=Math.max(0,time-(render.exposureTime??time));render.exposureTime=time;
 guideExposure=motion||time===0?targetLight:mix(guideExposure,targetLight,1-Math.exp(-dt*2.2));
 const t=motion?3.1:sceneT;
 g.clearRect(0,0,W,H);
 if(cam.live&&config.real&&$('video').readyState>=2){
  const v=$('video'),a=Math.min(W/v.videoWidth,H/v.videoHeight),w=a*v.videoWidth,h=a*v.videoHeight;
  g.save();g.translate((W+w)/2,(H-h)/2);g.scale(-1,1);g.globalAlpha=.72;g.drawImage(v,0,0,w,h);g.restore();
 }
 stardust(t);Orbit.background(t);
 if(Orbit.flying){Orbit.drawRise(t);return}

 for(let i=effects.length-1;i>=0;i--)if(time-effects[i].born>effects[i].life)effects.splice(i,1);
 if(run&&!handPath()&&!demoMode)ghost();
 for(let i=1;i<effects.length;i++)if(!effects[i].space&&effects[i].bond&&effects[i].born<=time&&time-effects[i].born<2.7)bridge(getPos(effects[i-1]),getPos(effects[i]),time-effects[i].born);
 Orbit.renderObjects(t);
 spray();
 if(Orbit.active||Orbit.firing){Orbit.cursor();return}
 if(!viewMode)wander();
 for(let i=traces.length-1;i>=0;i--){
  const q=traces[i],a=1-(time-q.born)/.42;if(a>0)inkPath(q.p,q.e,a,a);else traces.splice(i,1);
 }
 const p=handPath();
 if(p&&p.length)inkPath(I.straighten(I.smooth(p),config.smoothing),lockedSchool());
 const dot=p?.at(-1)||pointerSpot();
 if(dot){
  const e=p?lockedSchool():school;const c=S.colors[e];g.save();g.globalCompositeOperation='lighter';
  disc(dot.x,dot.y,p?29:17,c[1],1);star(dot.x,dot.y,p?17:10,c[3],1);ellipse(dot.x,dot.y,p?9:13,1,c[2],.9,1.4);
  g.restore();
 }
}
