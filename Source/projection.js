// V9. World Z is positive towards the viewer. The four transparent texture planes
// use a weak-perspective camera at each centre. The orbital curves use pinhole projection.
const Cosmos=(()=>{
 const dim=z=>1/(1-.32*z);
 const curve=(a,b,t)=>softRise((t-a)/(b-a));
 const square=(x,y)=>x*x+y*y;
 function model(q,x,y,r,tilt=.76){
  return {x:x/W,y:y/H,r:r/frame().r,z:0,scale:1,pitch:tilt,yaw:-.19,roll:0,gap:1,open:1}
 }
 function project(m){
  const r=frame().r*m.r*m.scale*dim(m.z),x=W*m.x,y=H*m.y;
  const [X,Y,N]=Rotor.basis(m);
  const depth=(s)=>1/(1-s*.112*dim(m.z));
  const point=(i,j,k)=>{
   const z=X[2]*i+Y[2]*j+N[2]*k,F=depth(z)*r;
   return {x:x+F*(X[0]*i+Y[0]*j+N[0]*k),y:y+F*(X[1]*i+Y[1]*j+N[1]*k),z}
  };
  return {x,y,r,X,Y,N,point,depth}
 }
 const heights=[-.33,.042,.43,-.54];
 const span=m=>(m.gap??1)*m.open;
 function hit(m,p){
  const {x,y,r,X,Y,N,point,depth}=project(m);
  // Invert the screen ellipse even when looking at its back. At grazing
  // angles pick a capsule along its collapsed diameter instead.
  let best=Math.hypot(p.x-x,p.y-y)/Math.max(27,r*.36);
  for(const i of [0,1,2,3]){
   const c=point(0,0,heights[i]*span(m)),d=r*depth(c.z)*[1,.81,.39,1.04][i];
   const dx=p.x-c.x,dy=p.y-c.y;
   const a=Math.hypot(N[0],N[1])||1;
   const u=a===1&&N[0]===0&&N[1]===0?1:N[0]/a,v=N[1]/a;
   const dist=Math.hypot((dx*v-dy*u)/d,(dx*u+dy*v)/Math.max(22,d*Math.abs(N[2])));
   best=Math.min(best,dist,Math.hypot(dx,dy)/Math.max(20,.31*d));
  }
  return best
 }
 const connect=(p,q,col,w,a)=>line(p.x,p.y,q.x,q.y,col,w,a);
 function halo(P,t,i,col,amp,front){
  const R=i?1.25:1.35,w=i?-.36:.28,ph=i?1.4:-.7;
  const orbit=a=>P.point(R*cos(a),R*sin(a)*.83,.31*sin(a*1+ph)+.11*cos(a));
  g.save();g.strokeStyle=col;g.lineWidth=i?.78:1.05;
  g.globalAlpha=amp*(front?.67:.35);g.beginPath();
  let visible=false;
  for(let n=0;n<=108;n++){
   const p=orbit(n*TAU/108);
   if((p.z>0)!==front){visible=false;continue}
   if(visible)g.lineTo(p.x,p.y);else g.moveTo(p.x,p.y);visible=true
  }
  g.stroke();
  for(let j=0;j<3;j++){
   const a=t*w+ph+j*TAU/3,head=orbit(a);
   if((head.z>0)!==front)continue;
   g.globalAlpha=amp;
   for(let k=1;k<=14;k++){
    const at=a-k*w*.082;
    connect(orbit(at),orbit(at+w*.084),col,1.9-k*.09,.85*(1-k/15))
   }
   star(head.x,head.y,(i?5:8)*(front?1.13:.77),col,.92,true);
  }
  g.restore();
 }
 function paint(q,m,t,focus=0,flash=0,opacity=1){
  const P=project(m),{x,y,r,point,X,Y,depth}=P,C=S.colors[q.e],o=clamp(m.open),h=span(m);
  const angle=motion?0:t-q.phase,base=clamp(opacity);
  const hue=C[2],warm='#ffe8b5';
  g.save();g.globalCompositeOperation='lighter';g.globalAlpha=base;
  if(o>.02){
   g.save();g.translate(x,H*.916);g.scale(1,.12);disc(0,0,r*1.48,C[0],.40*o);
   ellipse(0,0,r*.98,1,hue,.48*o,4);ellipse(0,0,r*1.1,1,warm,.29*o,4);g.restore();
  }
  disc(x,y,r*1.37,C[0],.36);disc(x,y,r*.58,C[1],.28);
  const planes=heights;
  if(o>.01){
   halo(P,angle,0,hue,o*base,false);halo(P,angle,1,warm,o*base,false);
   for(let i=0;i<12;i++){
    const a=i*PI/6+.058*angle,xx=.948*cos(a),yy=.948*sin(a);
    const lo=point(xx,yy,planes[3]*h),hi=point(.78*xx,.78*yy,.39*h);
    connect(lo,hi,hue,.86,o*.47);
    const f=motion?.5:(t*.25+i*.381)%1;
    star(mix(lo.x,hi.x,f),mix(lo.y,hi.y,f),4,warm,.87*o*sin(f*PI));
    star(hi.x,hi.y,4,hue,.92*o);
   }
   const p=point(0,0,-.54*h),u=point(0,0,.60*h);
   for(const [width,a] of [[.115,.07],[.032,.34],[.006,.96]])connect(p,u,hue,r*width,a*o)
  }
  const skim=1-curve(.008,.36,Math.abs(P.N[2]));
  for(const k of (P.N[2]<0?[2,1,0,3]:[3,0,1,2])){

   const z=planes[k]*h,origin=point(0,0,z),D=depth(origin.z)*r*1024/430;
   const s=[.058,-.101,.17,-.042][k]*angle;
   // A luminous rim remains legible when a plane turns perfectly edge-on.
   if(skim>.002){
    const rad=[1,.78,.36,1.03][k],rn=r*rad*depth(origin.z),c=k%2?hue:warm;
    const phi=Math.atan2(-P.N[0],P.N[1]);
    const dx=cos(phi)*rn,dy=sin(phi)*rn;
    const l={x:origin.x-dx,y:origin.y-dy},u={x:origin.x+dx,y:origin.y+dy};
    for(const [w,a] of [[12,.09],[5,.19],[1.5,.88]])connect(l,u,c,w,a*skim);
    star(l.x,l.y,6,c,skim,true);star(u.x,u.y,6,c,skim,true);
    for(let j=0;j<9;j++){
     const a=cos(angle*.3+j*.698+k);
     star(origin.x+a*dx,origin.y+a*dy,3+(j%4),j%2?C[3]:c,.8*skim)
    }
   }
   if(Math.abs(P.N[2])<.001)continue;
   g.save();g.translate(origin.x,origin.y);
   g.transform(X[0],X[1],Y[0],Y[1],0,0);
   g.rotate(s);
   const layer=S.get(q.e,q.form,k,q.custom);
   g.globalAlpha=base*(k===1?.99:.93);
   g.drawImage(layer,-D/2,-D/2,D,D);
   if(k===0&&o>.1){
    g.globalAlpha=.21*base*o;
    g.drawImage(layer,-D*.475,-D*.475,D*.95,D*.95)
   }
   g.restore()
  }
  if(o>.01){
   halo(P,angle,0,hue,base*o,true);halo(P,angle,1,warm,base*o,true);
   for(let j=0;j<62;j++){
    const a=j*2.4+angle*.115,rr=.53+.71*(.5+.5*sin(j*41.23));
    const p=point(rr*cos(a),rr*sin(a),o*.57*sin(t*.61+j));
    star(p.x,p.y,1.3+(j%6)*.62,j%3?hue:warm,(.60+.36*sin(j+t*1.2))*o)
   }
  }
  const heart=point(0,0,.43*h);
  if(o>.08){
   const tail=point(0,0,-.54*h);
   star(tail.x,tail.y,6+.018*r,hue,.76*o,true);
   for(let j=0;j<4;j++){
    const f=motion?j/4:(angle*.44+j*.25)%1;
    star(mix(tail.x,heart.x,f),mix(tail.y,heart.y,f),5+sin(f*PI)*4,warm,sin(f*PI)*o,true)
   }
  }
  disc(heart.x,heart.y,r*(.23+flash*.56+focus*.13),hue,.74);
  star(heart.x,heart.y,r*(.107+flash*.38+focus*.046),C[3],.99,true);
  if(focus>.001){
   const rad=clamp(.19*r,15,48);
   for(let j=0;j<4;j++){
    const a=j*PI/2-angle*.35;
    ellipse(heart.x,heart.y,rad,1,warm,focus,1.65,0,a+.23,a+1.29);
    star(heart.x+rad*cos(a),heart.y+rad*sin(a),6,warm,focus)
   }
  }
  g.restore();return P
 }
 function rise(f,t){
  const q=f.q,age=time-f.at,s=motion?7.2:age,F=frame(),A=curve(.97,2.4,s);
  const origin=getPos(q),short=H<590&&W>H,portrait=W<=720&&H>=W;
  const radius=Math.min(unit*(short?.294:.304),W*(portrait?.317:.37));
  const y=H*(short?.387:portrait?.405:.426),y0=origin.y;
  const m=model(q,mix(origin.x,W*.5,A),mix(y0,y,A),mix(origin.r,radius,A),0);
  const unfold=curve(1.05,3.92,s),land=curve(4.36,7.28,s);
  m.pitch=1.178*unfold-.34*land;
  m.yaw=.43*curve(1,3.42,s)-.67*curve(3.38,6.92,s);
  m.roll=-.23*curve(1.43,3.48,s)+.29*land;
  m.open=1.43*curve(1.68,4.74,s)-.43*land;
  m.z=-.31*unfold+.38*land;
  const flare=motion?0:Math.exp(-(((s-4.24)/.43)**2)),C=S.colors[q.e];
  f.model=m;
  if(s<1.05){summon(q,t);return}
  g.save();g.globalCompositeOperation='lighter';
  if(!motion){
   for(let j=0;j<122;j++){
    const h=(s*.119+j*.618)%1,ang=j*7.3+t*.15,v=sin(h*PI);
    const u=W*.5+cos(ang)*(1.52-.71*v)*radius,py=y+(1-2*h)*radius*.99;
    star(u,py,(2+j%4)*v,j%3?C[2]:'#ffdaa6',.74*A*v,true)
   }
   if(flare>.01){
    const R=radius*(.38+1.67*curve(3.7,5.42,s));
    ellipse(W*.5,y,R,.27,C[2],flare,2.3);
    disc(W*.5,y,R*1.45,C[1],flare*.63);
    line(W*.5-R,y,W*.5+R,y,C[3],2.2,flare)
   }
  }
  g.restore();
  paint(q,m,t,0,flare);
 }
 return {paint,project,model,hit,rise,dim,curve,span}
})();
