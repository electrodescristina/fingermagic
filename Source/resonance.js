// The night sky is a distant backdrop. All nearer dust, floor rings and
// astrolabe fragments live at different depths in a moving pinhole camera.
const Field=(()=>{
 const gold='#ffe3a6',ice='#83ecff',violet='#dfb0ff';
 const dust=Array.from({length:228},(_,i)=>[sin(i*72.13)*2.6,cos(i*23.17)*1.72,(i*.61803)%1]);
 let cx=0,cy=0,cz=0,tx=0,ty=0,tz=0,last=0,wave=-99,launched=-99;
 function follow(x,y,z=0){tx=clamp(x-.5,-.45,.45);ty=clamp(y-.45,-.4,.4);tz=z}
 function backdrop(t,space,charge,shoot){
  const dt=clamp(time-last,0,.06);last=time;
  const rush=motion?0:shoot>=0?sin(PI*clamp(shoot/1.96)):0;
  const k=motion?0:1-Math.exp(-dt*3.3);
  cx=mix(cx,space?tx:0,k);cy=mix(cy,space?ty:0,k);cz=mix(cz,space?tz:0,k);
  const a=space?1:.47,F=unit*.93,vx=W*(.5-.038*cx),vy=H*(.443-.027*cy);
  const ex=.76*cx+.046*sin(t*.21),ey=.52*cy+.034*cos(t*.13),ez=cz*.21+charge*.12;
  const cam=(x,y,z)=>({x:vx+F*(x-ex)/z,y:vy+F*(y-ey)/z});
  g.save();g.globalCompositeOperation='lighter';
  const z0=3.16-ez;
  // Broken meridian arcs on two orbital planes, with a dark gap at the horizon.
  for(let r=0;r<2;r++){
   const P=theta=>cam((1.63+r*.54)*cos(theta),1.32*sin(theta)-.13,z0+.65*cos(theta+.8*r)+.6*r);
   g.lineWidth=.85;g.strokeStyle=r?gold:'#90bfff';g.globalAlpha=.21*a;g.beginPath();
   for(let i=0;i<=132;i++){
    const angle=i/132*TAU+t*(r?-.012:.015),p=P(angle);
    if(i%22<3||p.y>H*.76)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y)
   }
   g.stroke();g.globalAlpha=1;
   for(let i=0;i<12;i++){
    const theta=i*PI/6+t*(r?-.012:.015),p=P(theta);
    star(p.x,p.y,4+(i%3===1?4:0),r?gold:ice,.6*a,true)
   }
  }
  // Ground circles recede into the same horizon as the launched seals.
  const ground=(x,z)=>cam(x,1.245,Math.max(.54,z-ez));
  for(let i=0;i<4;i++){
   const rad=.79+i*.43;
   g.strokeStyle=i%2?gold:ice;g.globalAlpha=(.23+charge*.3)*a;g.lineWidth=.9;g.beginPath();
   for(let j=0;j<=96;j++){
    const u=j*TAU/96,p=ground(rad*cos(u),2.74+rad*sin(u));
    if(!j)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);
   }
   g.stroke();g.globalAlpha=1;
   for(let j=0;j<12;j++){
    const u=j*PI/6+t*(i%2?.053:-.075),x=rad*cos(u),z=2.74+rad*sin(u),p=ground(x,z);
    if(p.y>H)continue;
    const q=cam(x,1.14-.06*sin(t+u),Math.max(.54,z-ez));
    line(p.x,p.y,q.x,q.y,ice,.9,.23*a);star(p.x,p.y,4,gold,.6*a)
   }
  }
  for(let j=0;j<dust.length;j++){
   const [x,y,h]=dust[j],s=(h+(.009*t+Math.max(0,shoot)*.13))%1,z=.43+5.6*(1-s);
   const p=cam(x+.03*cos(t*.4+j),y,z-ez*.3);
   if(p.x<-30||p.x>W+30||p.y<-30||p.y>H+30)continue;
   const color=[gold,ice,violet,'#fff9ed'][j%4],alpha=(.46+.38*sin(1.7*t+j))*sin(PI*s)*a;
   star(p.x,p.y,1.3+4.9/z,color,alpha,j%7===0);
   if(rush>.02||charge>.03){
    const v=(.21*rush+.032*charge)/z;
    line(p.x,p.y,mix(p.x,vx,v),mix(p.y,vy,v),color,.65+1/z,.81*(rush+.51*charge))
   }
  }
  g.restore()
 }
 function ripple(){wave=time}
 function bloom(charge,shoot){
  const w=time-wave,short=shoot>=0&&shoot<1.85;
  if((w>1.45||w<0)&&!charge&&!short)return;
  const x=W*.5,y=H*.442;
  g.save();g.globalCompositeOperation='lighter';
  if(w>=0&&w<1.45&&!motion){
   const a=w/1.45;
   for(let i=0;i<3;i++)ellipse(x,y,unit*(.14+.65*(1-(1-a)**3)+i*.018),.74,i===0?ice:gold,.85*(1-a)**3,1.5+i,-.17);
   star(x,y,unit*.11,gold,.91*(1-a)**5,true)
  }
  if(charge){
   const R=unit*(.31-.17*charge);
   disc(x,y,R*1.9,ice,charge*.37);
   ellipse(x,y,R,1,gold,.76,2,0,-PI/2,TAU*charge-PI/2);
   for(let i=0;i<56;i++){
    const a=i*2.4+time*.5,f=(time*1.63+i*.382)%1;
    star(x+cos(a)*R*(1+f),y+sin(a)*R*(1+f),4,ice,charge*(1-f),true)
   }
  }
  if(short){
   const a=Math.exp(-(((shoot-1.19)/.22)**2));
   star(x,y,unit*.27,gold,a,true);disc(x,y,unit*.64,ice,a*.6);
   line(.065*W,y,.94*W,y,gold,1.9,a);
   const u=clamp((shoot-1.10)/.75);
   if(u>0)for(let j=0;j<3;j++)ellipse(x,y,unit*u*(.57+j*.174),.57,j?gold:ice,(1-u)**2,2,-.22)
  }
  g.restore()
 }
 function pose(q){
  const p=q.drift,m=q.space;
  return !p?m:{...m,x:m.x+p.x/W,y:m.y+p.y/H}
 }
 function bake(q){
  if(!q?.space||!q.drift)return;
  Object.assign(q.space,pose(q));delete q.drift
 }
 function attract(list,held,dt){
  const origin=held?.space&&Cosmos.project(held.space);
  for(const q of list){
   if(!q.space||q===held)continue;
   if(!q.drift&&!origin)continue;
   const s=q.drift??={x:0,y:0,vx:0,vy:0},p=Cosmos.project(q.space);
   let x=0,y=0;
   if(origin&&config.field&&!motion){
    const dx=origin.x-p.x,dy=origin.y-p.y,d=Math.hypot(dx,dy),R=p.r+origin.r;
    const amp=1-Cosmos.curve(.35,1.37,d/R);
    const pull=(q.e===held.e?-1:1)*amp*Math.min(.28*R,unit*.124);
    x=pull*dx/Math.max(d,32);y=pull*dy/Math.max(d,32);
    if(amp>.52&&!s.link){s.link=true;s.at=time;sound.note([493.88,659.25,783.99][q.e]||880,sound.now,.083,2.5,.086)}
    if(amp<.3)s.link=false
   }else s.link=false;
   // Damped springs act on temporary offsets only. Released neighbours
   // settle back onto their exact authored positions.
   for(let i=0;i<3;i++){
    const h=dt/3;
    s.vx+=((x-s.x)*88-12*s.vx)*h;s.vy+=((y-s.y)*88-12*s.vy)*h;
    s.x+=s.vx*h;s.y+=s.vy*h
   }
   if(!origin&&Math.hypot(s.x,s.y,s.vx,s.vy)<.16)delete q.drift
  }
 }
 function threads(list,t,held){
  if(!config.field||list.length<2)return;
  const nodes=list.filter(q=>q.space).map(q=>{
   const m=pose(q),p=Cosmos.project(m);return {q,p,c:p.point(0,0,.43*Cosmos.span(m))}
  });
  g.save();g.globalCompositeOperation='lighter';
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
   const a=nodes[i],b=nodes[j],d=Math.hypot(b.c.x-a.c.x,b.c.y-a.c.y);
   const live=held===a.q||held===b.q,eq=a.q.e===b.q.e;
   const strength=1-Cosmos.curve(.45,live?1.65:1.3,d/(a.p.r+b.p.r));
   if(d<14||strength<.01)continue;
   const wide=(live?1:.42)*strength;
   const hue=S.colors[a.q.e][2],end=S.colors[b.q.e][2];
   const beam=g.createLinearGradient(a.c.x,a.c.y,b.c.x,b.c.y);
   beam.addColorStop(0,hue);beam.addColorStop(.5,'#fff0be');beam.addColorStop(1,end);
   for(let k=-1;k<=1;k+=2){
    const position=u=>{
     const off=k*sin(u*PI)*(.084+.047*sin(t*1.9+u*TAU));
     return {x:mix(a.c.x,b.c.x,u)+(b.c.y-a.c.y)*off,y:mix(a.c.y,b.c.y,u)+(a.c.x-b.c.x)*off}
    };
    g.strokeStyle=beam;g.globalAlpha=.77*wide;g.lineWidth=1.25;g.beginPath();
    for(let n=0;n<=36;n++){const p=position(n/36);g.lineTo(p.x,p.y)}g.stroke();g.globalAlpha=1;
    for(let n=0;n<5;n++){
     const f=(t*.51+n*.2)%1,u=.5+k*(eq?f:1-f)*.5,p=position(u);
     star(p.x,p.y,6,gold,wide*sin(f*PI),true)
    }
   }
   if(!eq)star((a.c.x+b.c.x)/2,(a.c.y+b.c.y)/2,12+7*sin(t*3),gold,wide,true)
  }
  g.restore()
 }
 return {follow,backdrop,bloom,ripple,attract,bake,pose,threads}
})();
