// World coordinates stay in quarter metres. Original island coordinates
// and persisted chunk keys stay stable as the bounds expand in both directions.
const low=-1024,high=1536,width=high-low,H=512,Z=width,Y=width*width
const index=(x,y,z)=>x-low+y*Y+(z-low)*Z
const offset=[1,Y,Z],floorY=-256
const density=new Int8Array(512*512*64),kind=new Uint8Array(density.length)
const deep=new Map(),extra=new Map(),deepChunks=new Set()
const heights=new Uint16Array(Y),trees=[null],canopy=new Uint16Array(Y)
// Index real trunks in 8 m patches, without changing the generator's
// random stream. Squirrels only search nearby patches when finding a tree.
const woodland=new Map()
function rememberTree(x,y,z){
 const key=(x>>5)+','+(z>>5)
 if(!woodland.has(key))woodland.set(key,[])
 woodland.get(key).push({x:x/4,y:y/4,z:z/4})
}
function localIndex(i){
 const y=Math.floor(i/Y),column=i-y*Y,x=column%width+low,z=Math.floor(column/width)+low
 return x>=0&&x<512&&z>=0&&z<512&&y>=0&&y<64?x+z*512+y*262144:-1
}
function outer(i,material){
 const y=Math.floor(i/Y),column=i-y*Y,h=heights[column]/32
 const d=h-y
 if(d>=0)return material?(d>7||h>42?2:h<17?3:d>1.4?1:0):encode(d)
 const tree=trees[canopy[column]]
 if(tree){
  const v=y-tree.base,r=Math.hypot(column%width-tree.x,Math.floor(column/width)-tree.z)
  const trunk=Math.min(1.5-r,8-v,v+2)
  const crown=Math.min(v-4,(tree.h-v)*.43-r)
  if(Math.max(trunk,crown)>d)return material?(trunk>crown?5:tree.color):encode(Math.max(trunk,crown))
 }
 return material?0:encode(d)
}
function valueAt(i){
 if(i<0)return deep.get(i)?.[0]??127
 if(i>=64*Y)return extra.get(i)?.[0]??-127
 const k=localIndex(i)
 return k>=0?density[k]:extra.get(i)?.[0]??outer(i,false)
}
function materialAt(i){
 if(i<0)return deep.get(i)?.[1]??2
 const k=localIndex(i)
 return k>=0?kind[k]:extra.get(i)?.[1]??(i>=64*Y?0:outer(i,true))
}
function baseSample(i){
 if(i<0)return [127,2]
 if(i>=64*Y)return [-127,0]
 const k=localIndex(i)
 return k>=0?[initial[k],original[k]]:[outer(i,false),outer(i,true)]
}
function writeSample(i,d,m){
 if(i<0){
  if(d===127&&m===2)deep.delete(i)
  else deep.set(i,[d,m])
  return
 }
 const k=localIndex(i)
 if(k>=0){density[k]=d;kind[k]=m;return}
 const [v,t]=baseSample(i)
 if(d===v&&m===t)extra.delete(i)
 else extra.set(i,[d,m])
}
// A compact height field describes the wider landscape. Only sculpting
// exceptions need full volumetric storage outside the original island.
function extendWorld(random,a,b){
 const size=width/8+1,grid=new Float32Array(size*size)
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
  const u=x*8+low-256,v=z*8+low-256
  const waves=Math.sin(u*.014+a)+Math.cos(v*.019+b)+.7*Math.sin((u+v)*.035)
  const hills=9*Math.sin(u*.037+b)*Math.cos(v*.034+a)
  const land=24+waves*6+hills+Math.max(0,waves-1)*10
  const shore=clamp((Math.max(Math.abs(u),Math.abs(v))-256)/48,0,1)
  grid[x+z*size]=Math.max(4,Math.min(59,4+(land-4)*shore))
 }
 for(let z=0;z<width;z++){
  const row=(z>>3)*size,t=(z&7)/8
  for(let x=0;x<width;x++){
   const i=row+(x>>3),s=(x&7)/8
   heights[x+z*width]=Math.round(32*((grid[i]*(1-s)+grid[i+1]*s)*(1-t)+(grid[i+size]*(1-s)+grid[i+size+1]*s)*t))
  }
 }
 for(let i=0;i<9500;i++){
  const x=8+Math.floor(random()*(width-16)),z=8+Math.floor(random()*(width-16))
  const base=heights[x+z*width]/32
  if(base<17||base>40)continue
  const h=12+random()*8,color=random()<.2?6:4
  const id=trees.push({x,z,base,h,color})-1
  rememberTree(x+low,Math.round(base),z+low)
  for(let u=-6;u<=6;u++)for(let v=-6;v<=6;v++){
   const r=Math.hypot(u,v)
   if(r<5.5)canopy[x+u+(z+v)*width]=id
  }
 }
}
const palette=['#8bc956','#b87042','#8995ad','#edaa58','#319879','#6e4234','#ffd65b','#b988e2']
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const encode=d=>clamp(Math.round(d*36),-127,127)||-1
function generate(seed){
 woodland.clear()
 const N=512,H=64,index=(x,y,z)=>x+y*262144+z*512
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
   rememberTree(x,y,z)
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
 extendWorld(random,a,b)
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
   if(x<=low||z<=low||x>=high-1||y>=H-1||z>=high-1)continue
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
