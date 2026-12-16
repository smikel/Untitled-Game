// One small clearing per 640 m world at most. The grove has its own random
// stream so it cannot move a tree, a flower or a saved edit. Roll for the
// resident separately: an empty grove stays empty, even after a reload.
function bambooPlan(seed){
 let state=Math.imul(seed,0x9e3779b1)
 const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 return {near:random()<.1,inhabited:random()<.25,random}
}
function bambooSite(seed){
 const {near,inhabited,random}=bambooPlan(seed)
 // Require dry grass with a clear top, not a tree crown or an arch. Look
 // at the original field; digging under a grove must not relocate it.
 function grass(x,z){
  const col=index(x*4,0,z*4)
  for(let h=63;h>14;h--){
   const [d,m]=baseSample(col+h*Y)
   if(d<=0)continue
   if(m!==0)return null
   const y=(h+d/(d-baseSample(col+(h+1)*Y)[0]))/4
   return y>sea+.3?y:null
  }
  return null
 }
 const snap=v=>Math.round(v*4)/4
 for(let attempt=0;attempt<96;attempt++){
  const angle=random()*Math.PI*2,r=near?34+random()*14:106+random()*178
  const x=snap(64+Math.sin(angle)*r),z=snap(64+Math.cos(angle)*r)
  if(Math.hypot(x-64,z-70)<33)continue
  const y=grass(x,z)
  if(y===null)continue
  const clear=[[.5,0],[-.5,0],[0,.5],[0,-.5]].every(([u,v])=>{
   const side=grass(x+u,z+v)
   return side!==null&&Math.abs(side-y)<.21
  })
  if(!clear)continue
  const plants=[]
  for(let i=0;i<44;i++){
   const a=i*2.4,d=2.45+random()*3.3
   // Leave a short path into the sunny centre on the meadow-facing side.
   if(Math.cos(a-angle)<-.88)continue
   const u=snap(x+Math.sin(a)*d),v=snap(z+Math.cos(a)*d),h=grass(u,v)
   if(h===null||Math.abs(h-y)>2)continue
   plants.push({x:u,y:h,z:v})
  }
  if(plants.length>=14)return {x,y,z,plants,near,inhabited,random}
 }
 return null // No suitable site: never force a plant or animal into stone.
}
let grove
function createBamboo(seed){
 const site=bambooSite(seed)
 if(!site)return null
 const {plants,random}=site
 const group=new T.Group()
 group.name='Bamboo';group.visible=false;scene.add(group)
 // Two instanced meshes for the whole grove. Narrow jointed stems, fresh
 // shoots and fans of pointed leaves; no terrain samples or collision walls.
 const material=new T.MeshLambertMaterial({flatShading:true})
 function pool(geometry,n){
  const m=new T.InstancedMesh(geometry,material,plants.length*n)
  m.frustumCulled=false;m.count=0;group.add(m)
  return m
 }
 const stems=pool(new T.CylinderGeometry(1,1,1,7),8)
 const leaves=pool(new T.OctahedronGeometry(1),12)
 const pose=new T.Object3D()
 for(const p of plants){
  p.parts=[]
  function part(mesh,color,x,y,z,w,h,d,angle=0,tilt=0){
   pose.position.set(p.x+x,p.y+y,p.z+z)
   pose.scale.set(w,h,d);pose.rotation.set(0,angle,tilt,'YXZ')
   pose.updateMatrix()
   p.parts.push({mesh,color:new T.Color(color),matrix:pose.matrix.clone()})
  }
  const young=random()<.16,height=young?1+random():3.5+random()*3
  const width=young?.071:.094+random()*.03
  part(stems,young?0xb4d754:random()<.5?0x629b35:0x3a9044,0,height/2-.09,0,width,height+.22,width)
  for(let i=1;i<7;i++)part(stems,0xbcdb69,0,height*i/7,0,width*1.11,.048,width*1.11)
  const start=random()*Math.PI*2
  for(let j=0;j<4;j++){
   const a=start+j*2.38,scale=young?.62:1
   for(let k=-1;k<=1;k++){
    const angle=a+k*.49,r=scale*(k?.33:.51)
    part(leaves,j===3?0xb4dc47:k?0x207a4c:0x459c38,r*Math.cos(angle),height*(.52+j*.15)+.11,-r*Math.sin(angle),
     scale*(k?.5:.72),.063,.14,angle,j===3?.79:.18+k*.32)
   }
  }
 }
 let version=-1
 function update(position,range){
  group.visible=Math.hypot(position.x-site.x,position.z-site.z)<range+7
  if(!group.visible||version===meshVersion)return
  version=meshVersion
  stems.count=leaves.count=0
  for(const p of plants){
   if(!solid(p.x,p.y-.12,p.z)||solid(p.x,p.y+.21,p.z))continue
   for(const {mesh,color,matrix} of p.parts){
    mesh.setMatrixAt(mesh.count,matrix)
    mesh.setColorAt(mesh.count++,color)
   }
  }
  for(const m of [stems,leaves]){
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
 return {...site,group,update}
}
