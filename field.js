// One byte of signed distance-like density and one material byte per sample.
// Positive density is solid. Coordinates here are in quarter metres.
const N=512,H=64,Z=N,Y=N*N,offset=[1,Y,Z],total=Y*H
const index=(x,y,z)=>x+y*Y+z*Z
const density=new Int8Array(total),kind=new Uint8Array(total)
// Negative sample indices represent solid rock down to the protected floor.
// Only exceptions to that field need storage or meshing.
const floorY=-256,deep=new Map(),deepChunks=new Set()
const valueAt=i=>i>=0?density[i]:(deep.get(i)?.[0]??127)
const materialAt=i=>i>=0?kind[i]:(deep.get(i)?.[1]??2)
function writeSample(i,d,m){
 if(i>=0){density[i]=d;kind[i]=m}
 else if(d===127&&m===2)deep.delete(i)
 else deep.set(i,[d,m])
}
const palette=['#8bc956','#b87042','#8995ad','#edaa58','#319879','#6e4234','#ffd65b','#b988e2']
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const encode=d=>clamp(Math.round(d*36),-127,127)||-1
function generate(seed){
 let state=seed
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const a=random()*6,b=random()*6
 function height(x,z){
  const u=x-256,v=z-256,r=Math.hypot(u,v)
  const valley=6*Math.sin(x*.047+a)*Math.cos(z*.052+b)+3*Math.sin(x*.097+z*.057+a)
  const ridge=16*Math.max(0,Math.sin(x*.031+b)+Math.cos(z*.034+a)-.8)
  const river=Math.max(0,1-Math.abs(u-65-24*Math.sin(z*.043+b))/19)
  return 23+clamp((r-24)/56,0,1)*(valley+ridge-18*river)-Math.max(0,r-212)*.86
 }
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const h=Math.max(4,height(x,z))
  for(let y=0;y<H;y++){
   const i=index(x,y,z),d=h-y
   density[i]=encode(d)
   kind[i]=d>7||h>36?2:d>1.4?1:h<17?3:0
  }
 }
 function stamp(cx,cy,cz,r,m,sdf){
  for(let z=Math.max(2,cz-r);z<=Math.min(N-3,cz+r);z++)
   for(let x=Math.max(2,cx-r);x<=Math.min(N-3,cx+r);x++)
    for(let y=Math.max(2,cy-r);y<=Math.min(H-3,cy+r);y++){
     const i=index(x,y,z),v=encode(sdf(x-cx,y-cy,z-cz))
     if(v>density[i]){density[i]=v;kind[i]=m}
    }
 }
 // A natural arch, cut from the same field as the island.
 function arch(x,z){
  stamp(x,Math.floor(height(x,z)),z,22,3,(x,y,z)=>4.6-Math.hypot(Math.hypot(x,Math.max(0,y))-13,z*.82)-Math.max(0,-y-5))
 }
 arch(243,236)
 for(let j=0;j<18;j++){
  const x=70+Math.floor(random()*370),z=70+Math.floor(random()*370)
  if(Math.hypot(x-256,z-265)>45)arch(x,z)
 }
 for(let j=0;j<1650;j++){
  const x=4+Math.floor(random()*504),z=4+Math.floor(random()*504)
  const y=Math.floor(height(x,z))
  if(y<16||Math.hypot(x-243,z-236)<19||Math.hypot(x-256,z-275)<21)continue
  if(j%4===0){
   const size=2+random()*5
   stamp(x,y,z,8,2,(u,v,w)=>size-Math.hypot(u,v*1.3,w))
  }else if(j%7===0){
   for(let k=-1;k<=1;k++)stamp(x+k*3,y,z+k,11,7,(u,v,w)=>Math.min(v+3,3-Math.hypot(u,v*.29,w)))
  }else{
   const h=8+Math.floor(random()*13)
   stamp(x,y+4,z,7,5,(u,v,w)=>Math.min(1.65-Math.hypot(u,w),6-Math.abs(v)))
   if(Math.sin(x*.055+a)>0){
    stamp(x,y+5,z,h,4,(u,v,w)=>Math.min(v+.4,(h-v)*.42-Math.hypot(u,w)))
   }else{
    stamp(x,y+10,z,9,j%2?6:4,(u,v,w)=>h*.38-Math.hypot(u,v,w))
   }
  }
 }
 // Flower patches and boulders in the starting meadow.
 for(let j=0;j<1900;j++){
  const x=4+Math.floor(random()*504),z=4+Math.floor(random()*504)
  if(height(x,z)<17||Math.hypot(x-256,z-275)<17)continue
  for(let k=0;k<4;k++){
   const tx=x+Math.floor(random()*8),tz=z+Math.floor(random()*8)
   stamp(tx,Math.round(height(tx,tz)),tz,2,k===1?(j%2?6:7):4,(u,v,w)=>1.12-Math.hypot(u,v*1.2,w))
  }
 }
}
const corners=[0,1,Y,Y+1,Z,Z+1,Y+Z,Y+Z+1]
const edges=[]
for(let k=0;k<8;k++)for(let d=0;d<3;d++)if(!(k&(1<<d)))edges.push([k,k|(1<<d)])
// Surface Nets: one averaged crossing per cell. An edge belongs to
// the chunk containing its lower endpoint, including at chunk seams.
function triangulate(cx,cy,cz){
 const positions=[],colors=[],cache=new Map()
 function vertex(i,x,y,z){
  if(cache.has(i))return cache.get(i)
  let u=0,v=0,w=0,count=0
  for(const [a,b] of edges){
   const p=valueAt(i+corners[a]),q=valueAt(i+corners[b])
   if((p>0)===(q>0))continue
   const t=p/(p-q)
   u+=(a&1)+((b-a)===1?t:0)
   v+=((a>>1)&1)+((b-a)===2?t:0)
   w+=(a>>2)+((b-a)===4?t:0)
   count++
  }
  const result=[(x+u/count)/4,(y+v/count)/4,(z+w/count)/4]
  cache.set(i,result)
  return result
 }
 for(let z=cz*16;z<(cz+1)*16;z++)for(let y=cy*16;y<(cy+1)*16;y++)
  for(let x=cx*16;x<(cx+1)*16;x++){
   if(!x||!z||x>=N-1||y>=H-1||z>=N-1)continue
   const i=index(x,y,z),solid=valueAt(i)>0
   for(let d=0;d<3;d++){
    const j=i+offset[d]
    if(solid===(valueAt(j)>0))continue
    const a=(d+1)%3,b=(d+2)%3
    const quad=[0,1,3,2].map(mask=>{
     const p=[x,y,z]
     if(mask&1)p[a]--
     if(mask&2)p[b]--
     return vertex(index(...p),...p)
    })
    const material=materialAt(solid?i:j)
    for(const k of solid?[0,1,2,0,2,3]:[0,2,1,0,3,2]){
     positions.push(...quad[k]);colors.push(material)
    }
   }
  }
 return {positions,colors}
}
