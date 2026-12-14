// Moonbloom's small, free-floating volumes reuse the island's signed density
// and Surface Nets recipe from field.js. Unlike the island, there is no bedrock
// or falling-matter pass: an unsupported piece stays in space.
'use strict';
const MoonMatter=(()=>{
 const corners=Array.from({length:8},(_,k)=>[k&1,(k>>1)&1,k>>2]);
 const edges=[];
 for(let a=0;a<8;a++)for(let d=0;d<3;d++)if(!(a&(1<<d)))edges.push([a,a|(1<<d)]);
 const limit=9,step=.6,size=33,half=(size-1)/2,start=-half*step;
 const idx=(x,y,z)=>x+size*(y+size*z);
 const coords=i=>[i%size,Math.floor(i/size)%size,Math.floor(i/(size*size))];
 const between=(v,a,b)=>Math.max(a,Math.min(b,v));
 function create(radius,phase=0){
  if(!Number.isFinite(radius)||radius<=0||radius>=limit-1)throw RangeError('Asteroid outside volume');
  const field=new Int8Array(size**3);
  for(let z=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const a=start+x*step,b=start+y*step,c=start+z*step;
   const rough=.45*Math.sin(a*.82+b*.61-phase)+.57*Math.cos(c*.97-a*.69+phase)+.31*Math.sin(b*1.46+c*.73+phase);
   const d=radius-Math.hypot(a*.91,b*1.12,c*.93)+rough;
   field[idx(x,y,z)]=between(Math.round(d*36),-127,127)||-1;
  }
  return field;
 }
 function sculpt(field,at,radius,add){
  const change=[];
  const lo=at.map(a=>Math.max(1,Math.floor((a-radius-start)/step)));
  const hi=at.map(a=>Math.min(size-2,Math.ceil((a+radius-start)/step)));
  for(let z=lo[2];z<=hi[2];z++)for(let y=lo[1];y<=hi[1];y++)for(let x=lo[0];x<=hi[0];x++){
   const d=radius-Math.hypot(start+x*step-at[0],start+y*step-at[1],start+z*step-at[2]);
   if(d<=0)continue;
   const i=idx(x,y,z),base=field[i];
   const next=add?Math.max(base,Math.round(d*55)):Math.min(base,-Math.round(d*55));
   const clamped=between(next,-127,127)||-1;
   if(clamped!==base){change.push([i,base]);field[i]=clamped}
  }
  return change;
 }
 function surface(field){
  const positions=[],shade=[],cache=new Map();
  function sample(x,y,z){return x<0||y<0||z<0||x>=size||y>=size||z>=size?-127:field[idx(x,y,z)]}
  function vertex(x,y,z){
   const id=idx(x,y,z);
   if(cache.has(id))return cache.get(id);
   let a=0,b=0,c=0,n=0;
   for(const [i,j] of edges){
    const p=corners[i],q=corners[j],u=sample(x+p[0],y+p[1],z+p[2]),v=sample(x+q[0],y+q[1],z+q[2]);
    if((u>0)===(v>0))continue;
    const t=u/(u-v);
    a+=p[0]+(q[0]-p[0])*t;b+=p[1]+(q[1]-p[1])*t;c+=p[2]+(q[2]-p[2])*t;n++;
   }
   const v=[start+(x+a/n)*step,start+(y+b/n)*step,start+(z+c/n)*step];
   cache.set(id,v);return v;
  }
  for(let z=1;z<size-1;z++)for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){
   const here=sample(x,y,z)>0;
   for(let d=0;d<3;d++){
    const p=[x,y,z];p[d]++;
    if(here===(sample(...p)>0))continue;
    const a=(d+1)%3,b=(d+2)%3;
    const quad=[0,1,3,2].map(mask=>{
     const q=[x,y,z];if(mask&1)q[a]--;if(mask&2)q[b]--;
     return vertex(...q);
    });
    for(const k of here?[0,1,2,0,2,3]:[0,2,1,0,3,2]){
     positions.push(...quad[k]);
     shade.push(.52+.16*Math.sin(x*.39+y*.29+z*.50)+.10*Math.cos(y*.64+z*.24)+d*.07);
    }
   }
  }
  return {positions,shade};
 }
 function solid(field,p){
  const a=p.map(n=>(n-start)/step),i=a.map(Math.floor),f=a.map((n,d)=>n-i[d]);
  if(i.some(v=>v<0||v>=size-1))return false;
  let v=0;
  for(const [x,y,z] of corners)
   v+=field[idx(i[0]+x,i[1]+y,i[2]+z)]*(x?f[0]:1-f[0])*(y?f[1]:1-f[1])*(z?f[2]:1-f[2]);
  return v>0;
 }
 const revert=(field,changes)=>{for(const [i,v] of changes)field[i]=v};
 return {create,sculpt,surface,solid,revert,start,step,coords,limit};
})();
if(typeof module!=='undefined')module.exports=MoonMatter;
