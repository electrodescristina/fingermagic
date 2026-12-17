// Deterministic replay using the same input recognition, rendering and game logic as the playable build.
const stepFilm=1/24, actions=[
 [0.35,1.8,'fire','line',524,477,618],
 [2.2,3.6,'water','ring',987,567,471],
 [4.0,5.54,'bolt','curve',922,261,338],
 [7.8,9.06,'fire','line',790,466,578],
 [10.6,12.22,'water','ring',846,438,427],
 [13.06,14.02,'bolt','line',710,450,530],
 [15,16,'water','pillar',815,483,520],
 [16.5,17.42,'fire','line',880,469,490],
 [18.5,19.6,'bolt','pillar',930,475,500],
 [20,21.2,'water','curve',841,372,460]
];
const movie=canvas(1280,900),film=movie.getContext('2d');
function filmFrame(i){
 const t=i/24;
 if(!i){editBoard('clear');previousDraw=0;lastTime=0}
 if(i===7*24){go('battle');$('difficulty').value='1';$('fight').click()}
 if(i===14.5*24){ready(1);$('fight').click()}
 if(i===18*24){ready(2);$('fight').click()}
 if(i===22*24){go('studio');pause(false)}
 for(const a of actions){
  if(t<a[0]||a.done)continue;
  const [start,end,e,f,x,y,size]=a;
  const progress=clamp((t-start)/(end-start),0,1);
  el=e;drawing=true;
  ink=Array.from({length:1+Math.floor(52*progress)},(_,k)=>{
   const v=k/52, q=TAU*v;
   let dx=v-.5,dy=.009*Math.sin(q*2);
   if(f==='pillar'){dx=.01*Math.sin(q*2);dy=v-.5}
   if(f==='ring'){dx=.5*Math.cos(q);dy=.49*Math.sin(q)}
   if(f==='curve'){dy=.32*Math.sin(2*q)}
   return {x:x+size*dx,y:y+size*dy,t:40*k}
  });
  if(progress===1){
   const result=recognize(ink,1000,3);
   cast({...result,lock:el,points:ink});ink=[];drawing=false;a.done=true;
  }
 }
 animate(1000+i*1000/24);
 film.drawImage(view,0,0,movie.width,movie.height);
 const title=t<2?'横线 · 日轮':t<4?'画圆 · 月华':t<7?'自由曲线 · 旋转与镜像':t<10.4?'横斩 · 击中核心':t<13?'画圆 · 反弹落击':t<14.5?'失衡追击':t<16.46?'竖线 · 击破护甲':t<18?'异色叠阵 · 共鸣':t<22?'终章 · 噬月王':'手势魔法师   /   蚀月之庭';
 const grad=film.createLinearGradient(0,740,0,900);grad.addColorStop(0,'#05061500');grad.addColorStop(1,'#050615fa');
 film.fillStyle=grad;film.fillRect(0,740,1280,160);
 film.font='600 31px "Noto Serif CJK SC",serif';film.textAlign='center';film.fillStyle='#ffdfae';film.fillText(title,640,821);
 film.font='18px "Noto Sans CJK SC",sans-serif';film.fillStyle='#bfd2f4';film.fillText('程序演示　/　模拟轨迹',640,864);
 return movie.toDataURL('image/jpeg',.94);
}
