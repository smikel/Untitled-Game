// Small calibrated flight physics; units are local game metres and seconds.
'use strict';
const MoonOrbit=(()=>{
 const well=Object.freeze({center:Object.freeze([-33,10,3]),mu:1060,soft:3.6,fadeStart:36,fadeEnd:54,max:10.5});
 const scale=(v,s)=>v.map(x=>x*s),add=(p,v)=>p.map((x,i)=>x+v[i]);
 const subtract=(p,v)=>p.map((x,i)=>x-v[i]);
 const dot=(v,w)=>v.reduce((s,x,i)=>s+x*w[i],0);
 const norm=v=>Math.hypot(...v);
 const normal=v=>norm(v)>1e-9?scale(v,1/norm(v)):[0,0,0];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 function pull(position){
  const r=subtract(well.center,position),d=norm(r);
  if(d<1e-8||d>=well.fadeEnd)return [0,0,0];
  const x=Math.max(0,(d-well.fadeStart)/(well.fadeEnd-well.fadeStart));
  const fade=1-x*x*(3-2*x);
  return scale(r,Math.min(well.max/d,well.mu/(d*d+well.soft**2)**1.5)*fade);
 }
 function velocityVerlet(position,velocity,thrust,dt){
  const a=add(pull(position),thrust);
  const p=add(add(position,scale(velocity,dt)),scale(a,.5*dt**2));
  const b=add(pull(p),thrust);
  return {position:p,velocity:add(velocity,scale(add(a,b),.5*dt))};
 }
 function circularSpeed(radius){
  const p=add(well.center,[radius,0,0]);
  return Math.sqrt(radius*norm(pull(p)));
 }
 function insertOrbit(position){
  const radial=subtract(position,well.center),r=norm(radial);
  if(r<10||r>15.2)return null;
  const u=normal(radial),up=Math.abs(dot(u,[0,1,0]))>.91?[1,0,0]:[0,1,0];
  return scale(normal(cross(up,u)),circularSpeed(r));
 }
 function beltPath(radius,incline,node){
  const u=[Math.cos(node),0,Math.sin(node)];
  const w=[-Math.sin(node)*Math.cos(incline),Math.sin(incline),Math.cos(node)*Math.cos(incline)];
  const advance=circularSpeed(radius)/radius;
  return Object.freeze({radius,advance,sample:phase=>add(well.center,scale(add(scale(u,Math.cos(phase)),scale(w,Math.sin(phase))),radius))});
 }
 return {well,pull,velocityVerlet,circularSpeed,insertOrbit,beltPath,norm,subtract,dot};
})();
if(typeof module!=='undefined')module.exports=MoonOrbit;
