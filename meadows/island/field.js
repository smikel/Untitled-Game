// One byte of signed distance-like density and one material byte per sample.
// Positive density is solid. Coordinates here are in quarter metres.
const N=128,H=64,Y=N,Z=N*H,offset=[1,Y,Z],total=Z*N
const index=(x,y,z)=>x+y*Y+z*Z
const density=new Int8Array(total),kind=new Uint8Array(total)
const palette=['#8bc956','#b87042','#8995ad','#edaa58','#319879','#6e4234','#ffd65b','#b988e2']
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const encode=d=>clamp(Math.round(d*36),-127,127)||-1
function generate(seed){
 let state=seed
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const a=random()*6,b=random()*6
 function height(x,z){
  const u=x-64,v=z-64,r=Math.hypot(u,v)
  const hills=5*Math.sin(x*.077+a)*Math.cos(z*.09+b)+2*Math.cos(x*.17+z*.1+a)
  return 23+clamp(r/40,0,1)*hills-Math.max(0,r-46)*.86
 }
 for(let z=0;z<N;z++)for(let x=0;x<N;x++){
  const h=height(x,z)
  for(let y=0;y<H;y++){
   const i=index(x,y,z),d=h-y
   density[i]=encode(Math.min(d,x-1.5,z-1.5,N-2.5-x,N-2.5-z,y-1.5))
   kind[i]=d>7?2:d>1.4?1:h<17?3:0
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
 stamp(51,22,44,22,3,(x,y,z)=>4.6-Math.hypot(Math.hypot(x,Math.max(0,y))-13,z*.82)-Math.max(0,-y-5))
 for(let j=0;j<65;j++){
  const angle=random()*6.28,r=28+random()*22
  const x=Math.round(64+r*Math.cos(angle)),z=Math.round(64+r*Math.sin(angle))
  const y=Math.floor(height(x,z))
  if(y<17||Math.hypot(x-51,z-44)<20||x>49&&x<79&&z>65)continue
  if(j%3===0){
   const size=2+random()*4
   stamp(x,y,z,7,2,(u,v,w)=>size-Math.hypot(u,v*1.3,w))
  }else{
   const h=9+Math.floor(random()*10)
   stamp(x,y+4,z,7,5,(u,v,w)=>Math.min(1.65-Math.hypot(u,w),6-Math.abs(v)))
   stamp(x,y+5,z,h,j%5?4:6,(u,v,w)=>Math.min(v+.4,(h-v)*.42-Math.hypot(u,w)))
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
   const p=density[i+corners[a]],q=density[i+corners[b]]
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
   if(!x||!y||!z||x>=N-1||y>=H-1||z>=N-1)continue
   const i=index(x,y,z),solid=density[i]>0
   for(let d=0;d<3;d++){
    const j=i+offset[d]
    if(solid===(density[j]>0))continue
    const a=(d+1)%3,b=(d+2)%3
    const quad=[0,1,3,2].map(mask=>{
     const p=[x,y,z]
     if(mask&1)p[a]--
     if(mask&2)p[b]--
     return vertex(index(...p),...p)
    })
    const material=kind[solid?i:j]
    for(const k of solid?[0,1,2,0,2,3]:[0,2,1,0,3,2]){
     positions.push(...quad[k]);colors.push(material)
    }
   }
  }
 return {positions,colors}
}
