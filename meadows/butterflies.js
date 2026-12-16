// Small, local flower patches and butterflies. Scenery only: no save state, targets or pets.
function butterflySites(x,z){
 const step=12,ox=64.95,oz=65.85
 const i=Math.round((x-ox)/step),j=Math.round((z-oz)/step),sites=[]
 for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
  const xx=ox+a*step,zz=oz+b*step
  sites.push({x:xx,z:zz,key:a+','+b,variant:((a+2*b)%3+3)%3,distance:Math.hypot(x-xx,z-zz)})
 }
 return sites.sort((a,b)=>a.distance-b.distance).filter(s=>s.distance<13)
}
function butterflyFlight(t,variant){
 const phase=t*1.1+2.15*variant
 const x=.91*Math.sin(phase),z=.67*Math.sin(phase*.8+.65*variant)
 return {
  x,z,y:1.05+.23*Math.sin(phase*1.7)+.09*Math.cos(phase*.6),
  heading:Math.atan2(1.001*Math.cos(phase),.5896*Math.cos(phase*.8+.65*variant)),
  // Keep the wingbeat slow enough to read on a phone, without flashes.
  flap:.15+.57*(1+Math.sin(t*22+variant))/2
 }
}
function createButterflies({T,world,focus,ground,solidAt,seaLevel,enabled}){
 const root=new T.Group()
 root.name='Meadow butterflies'
 root.visible=false
 world.add(root)
 const round=new T.SphereGeometry(1,8,5),stem=new T.CylinderGeometry(1,1,1,5)
 const outline=new T.Shape()
 outline.moveTo(0,0);outline.bezierCurveTo(.32,.48,.64,.40,.54,.10)
 outline.bezierCurveTo(.45,-.06,.39,-.03,.23,-.075)
 outline.bezierCurveTo(.47,-.11,.40,-.34,.23,-.27)
 outline.quadraticCurveTo(.09,-.23,0,0)
 const wingGeo=new T.ShapeGeometry(outline,8)
 const colors=[0xffaa2e,0x9e78f0,0xff7dad]
 const dots=[0xffef9b,0xe8dfff,0xffdf89]
 const petal=[0xffeccf,0xffb5c8,0xd3bbfb]
 const materials=new Map()
 function material(color){
  if(!materials.has(color))materials.set(color,new T.MeshLambertMaterial({color,side:T.DoubleSide}))
  return materials.get(color)
 }
 function mesh(group,color,geo,x,y,z,w,h,d){
  const m=new T.Mesh(geo,material(color))
  m.position.set(x,y,z);m.scale.set(w,h,d);group.add(m)
  return m
 }
 const pool=colors.map((color,variant)=>{
  const group=new T.Group();root.add(group)
  const flower=new T.Group()
  flower.name='Wildflowers'
  group.add(flower)
  const stems=[],petals=[],centres=[]
  for(const [x,z,h] of [[0,0,.44],[.24,-.18,.33],[-.23,.16,.29]]){
   stems.push([x,h/2,z,.019,h,.019])
   for(let i=0;i<5;i++){
    const angle=i*2*Math.PI/5
    petals.push([x+Math.cos(angle)*.08,h,z+Math.sin(angle)*.08,.068,.024,.068])
   }
   centres.push([x,h+.02,z,.055,.028,.055])
  }
  // Three flower draw calls per patch instead of drawing each little petal.
  for(const [geometry,color,parts] of [[stem,0x448741,stems],[round,petal[variant],petals],[round,0xf5b93e,centres]]){
   const bunch=new T.InstancedMesh(geometry,material(color),parts.length)
   const placement=new T.Object3D()
   parts.forEach(([x,y,z,w,h,d],i)=>{
    placement.position.set(x,y,z);placement.scale.set(w,h,d);placement.updateMatrix()
    bunch.setMatrixAt(i,placement.matrix)
   })
   bunch.computeBoundingSphere();flower.add(bunch)
  }
  const insect=new T.Group()
  insect.name='Butterfly'
  group.add(insect)
  insect.scale.setScalar(.65)
  mesh(insect,0x432b3c,round,0,.015,0,.049,.215,.055)
  mesh(insect,0x432b3c,round,0,.214,0,.065,.062,.062)
  const wings=[1,-1].map(sign=>{
   const hinge=new T.Group(),panel=new T.Group()
   insect.add(hinge);hinge.add(panel);panel.scale.x=sign
   mesh(panel,color,wingGeo,0,0,0,1,1,1)
   mesh(panel,dots[variant],round,.38,.20,0,.10,.083,.025)
   mesh(panel,dots[variant],round,.24,-.17,0,.053,.051,.021)
   return {hinge,sign}
  })
  group.visible=false
  return {group,insect,wings,variant,key:null}
 })
 function update(now){
  if(!enabled()){root.visible=false;return false}
  const {x,z}=focus(),sites=butterflySites(x,z)
  let visible=false
  for(const patch of pool){
   patch.group.visible=false
   for(const site of sites){
    if(site.variant!==patch.variant)continue
    if(patch.key!==site.key){
     patch.key=site.key
     patch.floor=ground(site.x,site.z)
    }
    const y=patch.floor
    if(!Number.isFinite(y)||y<=seaLevel||!solidAt(site.x,y-.19,site.z)||solidAt(site.x,y+.16,site.z))continue
    patch.group.position.set(site.x,y,site.z);patch.group.visible=true
    const f=butterflyFlight(now*.001,patch.variant)
    patch.insect.position.set(f.x,f.y,f.z);patch.insect.rotation.y=f.heading
    patch.insect.visible=!solidAt(site.x+f.x,y+f.y,site.z+f.z)
    for(const {hinge,sign} of patch.wings)hinge.rotation.y=f.flap*sign
    visible ||= patch.insect.visible
    break
   }
  }
  root.visible=true
  return visible
 }
 return {update}
}
if(typeof module!=='undefined'&&module.exports)module.exports={butterflySites,butterflyFlight,createButterflies}
