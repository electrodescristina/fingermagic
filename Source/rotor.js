// Unit quaternions [w,x,y,z]. Apply drags in screen coordinates, regardless
// of the previous local orientation. No conversion through Euler angles.
const Rotor=(()=>{
 const unit4=q=>{const r=Math.hypot(...q)||1;return q.map(n=>n/r)};
 const mul=([a,b,c,d],[w,x,y,z])=>[a*w-b*x-c*y-d*z,a*x+b*w+c*z-d*y,a*y-b*z+c*w+d*x,a*z+b*y-c*x+d*w];
 const spin=(x,y,z)=>mul([cos(z/2),0,0,sin(z/2)],mul([cos(x/2),sin(x/2),0,0],[cos(y/2),0,sin(y/2),0]));
 const read=m=>m.rot||spin(m.pitch,m.yaw,m.roll);
 function basis(m){
  const [a,b,c,d]=read(m);
  return [[1-2*(c*c+d*d),2*(b*c+a*d),2*(b*d-a*c)],
          [2*(b*c-a*d),1-2*(b*b+d*d),2*(c*d+a*b)],
          [2*(b*d+a*c),2*(c*d-a*b),1-2*(b*b+c*c)]]
 }
 function turn(m,base,x=0,y=0,z=0){
  m.rot=unit4(mul(spin(x,y,z),read(base)));
  m.pitch=base.pitch+x;m.yaw=base.yaw+y;m.roll=base.roll+z
 }
 function blend(m,d,k){
  const a=read(m),b=read(d),s=a.reduce((v,x,i)=>v+x*b[i],0)<0?-1:1;
  m.rot=unit4(a.map((x,i)=>mix(x,b[i]*s,k)));
  for(const axis of ['pitch','yaw','roll'])m[axis]=mix(m[axis],d[axis],k)
 }
 return {read,turn,blend,basis}
})();
