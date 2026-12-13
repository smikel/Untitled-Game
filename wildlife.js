// Wildlife is transient. Animals sample the edited field without modifying it.
const animals=[]
function startWildlife(){
 const fur=new Map(),round=new T.DodecahedronGeometry(1),point=new T.ConeGeometry(1,2,5)
 function part(parent,color,x,y,z,w,h,d,geometry=round){
  if(!fur.has(color))fur.set(color,new T.MeshLambertMaterial({color,flatShading:true}))
  const m=new T.Mesh(geometry,fur.get(color))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
 }
 function create(species){
  const model=new T.Group()
  scene.add(model)
  const rabbit=species===0,fox=species===1
  const coat=rabbit?(Math.random()<.5?0xefe3cf:0xc4a18a):fox?0xf07a2a:0xffce42
  const dark=0x302537,white=0xfff5d9
  const feet=[]
  part(model,coat,0,.26,0,.235,.22,fox?.46:.32)
  part(model,white,0,.23,.13,.19,.15,.21)
  const head=new T.Group()
  model.add(head);head.position.set(0,.45,fox?.34:.22)
  part(head,coat,0,0,0,.23,.21,.21)
  for(const side of [-1,1]){
   part(head,dark,.115*side,.025,.166,.036,.045,.035)
   if(rabbit||fox){
    const ear=part(head,coat,.115*side,.196,0,.08,rabbit?.22:.145,.082,rabbit?round:point)
    ear.rotation.z=-side*.21
    if(rabbit)part(head,0xf9ac9a,.132*side,.25,.06,.039,.116,.025).rotation.z=-side*.21
   }else part(model,0xee972d,.183*side,.27,0,.085,.145,.20)
   for(const z of (fox?[-.23,.23]:[0])){
    feet.push(part(model,fox?dark:rabbit?white:0xe77724,.115*side,.091,z,.065,.108,.11))
   }
  }
  part(head,fox?white:rabbit?0xf1a09a:0xf57922,0,-.055,.205,.105,.064,fox?.119:.082)
  if(fox)part(head,dark,0,-.026,.305,.046,.038,.039)
  const tail=part(model,fox?coat:white,0,.31,fox?-.49:-.27,.123,.125,fox?.32:.106)
  if(fox){
   tail.rotation.x=.4
   part(model,white,0,.416,-.74,.104,.107,.13).rotation.x=.4
  }
  model.scale.setScalar(fox?1.1:rabbit?.86:.7)
  return {model,head,feet,species,heading:Math.random()*6.28,phase:0,time:0}
 }
 // Search from above the feet, rejecting cliffs, submerged ground and walls.
 function ground(x,z,y){
  if(x<low/4+1||z<low/4+1||x>high/4-1||z>high/4-1||solid(x,y+.42,z)||solid(x,y+.7,z))return null
  for(let h=y+.36;h>=y-.7;h-=.075)if(solid(x,h,z))return h<sea-.08?null:h+.035
  return null
 }
 function spawn(a,near){
  const p=camera.position
  for(let i=0;i<35;i++){
   const angle=near?yaw+(Math.random()-.5)*1.55:yaw+Math.PI+(Math.random()-.5)*2.3
   const r=near?3+Math.random()*4:12+Math.random()*5
   const x=p.x-Math.sin(angle)*r,z=p.z-Math.cos(angle)*r
   // Replacements must be behind the camera, including when looking down.
   if(!near&&new THREE.Vector3(x-p.x,0,z-p.z).dot(camera.getWorldDirection(new THREE.Vector3()))>-.5)continue
   if(animals.some(b=>b!==a&&Math.hypot(b.model.position.x-x,b.model.position.z-z)<1.4))continue
   for(let h=16;h>=sea;h--){
    const y=ground(x,z,h)
    if(y===null||solid(x,y+1,z))continue
    if(!near){
     const delta=new THREE.Vector3(x,y+.45,z).sub(p)
     if(delta.dot(camera.getWorldDirection(new THREE.Vector3()))> -1)continue
    }
    a.model.position.set(x,y,z);a.base=y;a.model.visible=true
    a.heading=Math.atan2(p.x-x,p.z-z)
    a.model.rotation.y=a.heading
    a.time=near?1.8:0;a.walk=false
    return
   }
  }
  a.model.visible=false
 }
 for(let i=0;i<10;i++){
  const a=create(i<3?i:Math.floor(Math.random()*3))
  spawn(a,i<3);animals.push(a)
 }
 let last=performance.now()
 nextCall=last+2500
 function tick(){
  const now=performance.now(),dt=Math.min(.16,(now-last)/1000)
  last=now
  if(document.hidden||dialog.open||camera.position.y<sea-1)return
  let visible=false
  for(const a of animals){
   if(a.returnAfter>now)continue
   const p=a.model.position
   const dx=p.x-camera.position.x,dz=p.z-camera.position.z
   const range=Math.hypot(dx,dz)
   if(!a.model.visible||range>Math.max(22,scene.fog.far+1)){
    spawn(a,false)
    if(!a.model.visible)a.returnAfter=now+1000
    continue
   }
   a.time-=dt
   if(range<2.1){
    a.heading=Math.atan2(dx,dz);a.time=1;a.walk=true
   }else if(a.time<=0){
    a.walk=!a.walk;a.time=.7+Math.random()*2.7
    a.heading+=(Math.random()-.5)*3.5
   }
   const speed=a.walk?(range<2.1?2: .65):0
   const x=p.x+Math.sin(a.heading)*speed*dt,z=p.z+Math.cos(a.heading)*speed*dt
   const y=ground(x,z,a.base)
   if(y===null){
    a.heading+=2.4
    if(ground(p.x,p.z,a.base)===null)spawn(a,false)
    continue
   }
   a.base=y;a.phase+=dt*(a.walk?9:2)
   a.model.rotation.y+=Math.atan2(Math.sin(a.heading-a.model.rotation.y),Math.cos(a.heading-a.model.rotation.y))*.35
   const hop=a.walk&&a.species===0?.135*Math.abs(Math.sin(a.phase)):0
   p.set(x,y+hop,z)
   a.head.rotation.x=.11*Math.sin(a.phase)
   a.feet.forEach((foot,i)=>foot.rotation.x=a.walk?.55*Math.sin(a.phase+i*Math.PI):0)
   visible=true
  }
  if(photos.active)photos.track()
  updateCall(now)
  if(visible&&!moving&&!falling&&button===null)renderer.render(scene,sceneCamera())
 }
 setInterval(tick,80)
}

// One bubble at a time. Project the animal's head into the HUD and
// sample the field along the sightline to avoid calls through walls.
const calls=[['sniff sniff','squeak!','snuffle..'],['growl..','yip!','woof!'],['tweet','chirp!','peep peep']]
let caller=null,previousCaller=null,nextCall=Infinity,expires=0
function callPosition(a){
 if(!a.model.visible||drawing.active)return null
 const head=a.head.getWorldPosition(new THREE.Vector3())
 const distance=head.distanceTo(camera.position)
 if(distance>10)return null
 const point=head.clone()
 point.y+=[.5,.54,.26][a.species]
 point.project(camera)
 if(Math.abs(point.x)>.89||Math.abs(point.y)>.65||Math.abs(point.z)>1)return null
 const p=new THREE.Vector3()
 for(let t=.15;t<distance;t+=.18){
  p.lerpVectors(camera.position,head,t/distance)
  if(solid(p.x,p.y,p.z))return null
 }
 return point
}
function updateCall(now){
 const bubble=$('call')
 if(!caller&&now>=nextCall){
  const nearby=animals.filter(callPosition)
  const choices=nearby.length>1?nearby.filter(a=>a!==previousCaller):nearby
  caller=choices[Math.floor(Math.random()*choices.length)]
  nextCall=now+1000
  if(caller){
   previousCaller=caller
   const options=calls[caller.species].filter(call=>call!==bubble.textContent)
   bubble.textContent=options[Math.floor(Math.random()*options.length)]
   expires=now+2400
   nextCall=now+5000+Math.random()*4500
  }
 }
 if(!caller)return
 const point=now<expires&&callPosition(caller)
 if(!point){bubble.hidden=true;caller=null;return}
 bubble.style.left=(point.x+1)*50+'%'
 bubble.style.top=(1-point.y)*50+'%'
 bubble.hidden=false
}

function eatNearby(){
 if(stamina>=100){status('Stamina full');return}
 let chosen=null,best=Infinity
 const forward=camera.getWorldDirection(new THREE.Vector3())
 for(const a of animals){
  if(!a.model.visible)continue
  const delta=a.head.getWorldPosition(new THREE.Vector3()).sub(camera.position)
  const distance=delta.length()
  if(distance>3.5||distance>=best||delta.normalize().dot(forward)<.83)continue
  const probe=new THREE.Vector3()
  let clear=true
  for(let t=.1;t<distance;t+=.1){
   probe.copy(camera.position).addScaledVector(delta,t)
   if(solid(probe.x,probe.y,probe.z)){clear=false;break}
  }
  if(clear){chosen=a;best=distance}
 }
 if(!chosen){status('Face a closer animal');return}
 chosen.model.visible=false
 chosen.returnAfter=performance.now()+20000
 stamina=Math.min(100,stamina+35);exhausted=false
 meters();status('Stamina restored');draw()
}
