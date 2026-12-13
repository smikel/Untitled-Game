// Positions are transient. Stable animal IDs keep a companion on its own
// island without storing motion, touching terrain or creating extra animals.
const animals=[]
// The first three IDs are also the slots used by older photo albums.
const penguin=3,sheep=4,panda=5
function startWildlife(){
 const fur=new Map(),round=new T.DodecahedronGeometry(1),point=new T.ConeGeometry(1,2,5)
 function part(parent,color,x,y,z,w,h,d,geometry=round){
  if(!fur.has(color))fur.set(color,new T.MeshLambertMaterial({color,flatShading:true}))
  const m=new T.Mesh(geometry,fur.get(color))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
 }
 const dark=0x302537,white=0xfff5d9
 // Related shades, not random tints. The stable island + animal index
 // also preserves the two rabbit coats used by earlier islands.
 const shades=[
  [['tan',0xc4a18a],['cream',0xefe3cf]],
  [['ginger',0xf07a2a],['rust',0xd95d31]],
  [['gold',0xffce42],['lemon',0xffe073]],
  [['navy',0x1c3048],['slate',0x394c66]],
  [['ivory',0xfff6dd],['oat',0xe4d4ba]],
  [['snow',0xfffdf5],['pearl',0xf4ede0]]
 ]
 function makePenguin(model,head,feet,navy){
  const orange=0xff8c24
  part(model,navy,0,.39,0,.27,.366,.235)
  part(model,white,0,.365,.109,.214,.29,.154)
  head.position.set(0,.681,.025)
  part(head,navy,0,0,0,.242,.223,.228)
  for(const side of [-1,1]){
   part(model,navy,.265*side,.38,-.02,.069,.247,.109).rotation.z=side*.44
   part(head,white,.077*side,-.02,.15,.116,.146,.084)
   part(head,0x131b28,.096*side,.012,.225,.031,.043,.024)
   feet.push(part(model,orange,.118*side,.05,.08,.106,.055,.159))
  }
  part(head,orange,0,-.045,.254,.095,.109,.055,point).rotation.x=Math.PI/2
 }
 function makeSheep(model,head,feet,fleece){
  const face=0x765857
  part(model,fleece,0,.452,0,.354,.292,.49)
  for(const side of [-1,1]){
   for(const z of [-.222,.222]){
    part(model,fleece,.17*side,.49,z,.203,.235,.213)
    feet.push(part(model,dark,.17*side,.163,z,.072,.176,.08))
   }
   part(head,face,.219*side,.045,.013,.123,.063,.068).rotation.z=-side*.32
   part(head,0x170f1d,.097*side,.01,.163,.038,.044,.034)
  }
  part(model,fleece,0,.514,-.458,.126,.129,.124)
  head.position.set(0,.555,.393)
  part(head,face,0,0,0,.219,.212,.206)
  part(head,fleece,0,.153,0,.224,.123,.192)
  part(head,0xf9aa97,0,-.085,.184,.084,.05,.053)
 }
 function makePanda(model,head,feet,coat){
  const ink=0x26263a
  part(model,coat,0,.43,-.08,.388,.375,.46)
  part(model,ink,0,.44,.205,.41,.357,.23)
  part(model,coat,0,.42,-.52,.092,.1,.09)
  head.position.set(0,.68,.37)
  part(head,coat,0,0,0,.42,.383,.365)
  for(const side of [-1,1]){
   part(head,ink,side*.303,.283,-.03,.135,.147,.124)
   part(head,ink,side*.167,.014,.29,.11,.15,.061).rotation.z=side*.52
   part(head,0x110f20,side*.143,.035,.346,.049,.06,.034)
   part(head,0xffffff,side*.13,.053,.376,.017,.019,.014)
   for(const z of [-.273,.218])feet.push(part(model,ink,side*.231,.164,z,.141,.185,.16))
  }
  part(head,white,0,-.099,.329,.16,.119,.101)
  part(head,ink,0,-.063,.414,.071,.045,.041)
  // A sprig of bamboo bobs at the corner of its mouth.
  part(head,0x458736,.165,-.14,.417,.171,.014,.014).rotation.z=.17
  part(head,0x8dc744,.299,-.079,.417,.11,.04,.029).rotation.z=.53
  part(head,0x429848,.274,-.155,.417,.089,.035,.023).rotation.z=-.52
 }
 function makeSmallAnimal(model,head,feet,species,coat){
  const rabbit=species===0,fox=species===1
  part(model,coat,0,.26,0,.235,.22,fox?.46:.32)
  part(model,white,0,.23,.13,.19,.15,.21)
  head.position.set(0,.45,fox?.34:.22)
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
 }
 function create(species,number){
  const [shade,coat]=shades[species][(seed+number)%2]
  const model=new T.Group(),head=new T.Group(),feet=[]
  scene.add(model);model.add(head)
  if(species===penguin)makePenguin(model,head,feet,coat)
  else if(species===sheep)makeSheep(model,head,feet,coat)
  else if(species===panda)makePanda(model,head,feet,coat)
  else makeSmallAnimal(model,head,feet,species,coat)
  return {model,head,feet,species,shade,id:animalNames[species]+':'+number,heading:Math.random()*6.28,phase:0,time:0}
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
   // Give a new player one clear encounter before the animals wander.
   const inMeadow=near&&a.species===0&&i===0
   const angle=near?yaw+(Math.random()-.5)*(inMeadow?.26:1.55):yaw+Math.PI+(Math.random()-.5)*2.3
   const r=inMeadow?3.7+Math.random()*.6:near?3+Math.random()*4:12+Math.random()*5
   const x=p.x-Math.sin(angle)*r,z=p.z-Math.cos(angle)*r
   // Replacements must be behind the camera, including when looking down.
   if(!near&&new THREE.Vector3(x-p.x,0,z-p.z).dot(camera.getWorldDirection(new THREE.Vector3()))>-.5)continue
   if(animals.some(b=>b!==a&&Math.hypot(b.model.position.x-x,b.model.position.z-z)<1.4))continue
   for(let h=16;h>=sea;h--){
    const y=ground(x,z,h)
    if(y===null||solid(x,y+1,z))continue
    // Prefer a dry shore for wandering penguins and grass for grazing
    // sheep. Allow other dry ground on islands edited by the player.
    if(a.species===penguin||a.species===sheep){
     if(y<sea)continue
     const surface=materialAt(index(Math.round(x*4),Math.floor(y*4),Math.round(z*4)))
     if(surface>=4)continue
     if(a.species===sheep){
      if(i<22&&surface!==0)continue
      // Sheep face the player first. Leave room to lower the head as well.
      const hx=x+.4*(p.x-x)/r,hz=z+.4*(p.z-z)/r
      if(solid(hx,y+.29,hz)||solid(hx,y+.56,hz))continue
     }else if(!near&&i<22&&y>sea+1)continue
    }
    if(!near){
     const delta=new THREE.Vector3(x,y+.45,z).sub(p)
     if(delta.dot(camera.getWorldDirection(new THREE.Vector3()))> -1)continue
    }
    a.model.position.set(x,y,z);a.base=y;a.model.visible=true
    a.heading=Math.atan2(p.x-x,p.z-z)
    a.model.rotation.y=a.heading
    a.time=inMeadow?6:near?1.8:0;a.walk=false
    return
   }
  }
  a.model.visible=false
 }
 // Ten ordinary animals keep their order, IDs and respawn rules.
 for(let i=0;i<2*panda;i++){
  const a=create(i%panda,Math.floor(i/panda))
  spawn(a,i<panda);animals.push(a)
 }
 grove=createBamboo(seed)
 if(grove?.inhabited){
  const a=create(panda,0)
  a.model.visible=false;animals.push(a)
 }
 // Never respawn a wild panda behind the player. It stays in its clearing
 // and looks up from its sprig when approached. Releasing it sends it home.
 function visit(a,dt){
  const p=drawing.active?drawing.focus:camera.position,{x,y,z}=grove
  const near=Math.hypot(p.x-x,p.z-z)<(drawing.active?18:21)
  a.model.visible=near&&solid(x,y-.12,z)&&!solid(x,y+.17,z)&&!solid(x,y+.72,z)
  if(!a.model.visible)return false
  a.walk=false
  a.heading=Math.atan2(p.x-x,p.z-z)
  animate(a,x,y,z,dt)
  a.head.rotation.x+=.05*Math.sin(a.phase*4)
  return true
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
   if(companion.has(a)){
    companion.follow(a,dt,now)
    if(a.model.visible)animate(a,p.x,a.base,p.z,dt)
    visible=true;continue
   }
   if(a.species===panda){if(visit(a,dt))visible=true;continue}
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
   animate(a,x,y,z,dt)
   visible=true
  }
  companion.mark()
  if(photos.active)photos.track()
  updateCall(now)
  if(visible&&!moving&&!falling&&button===null)renderer.render(scene,sceneCamera())
 }
 function animate(a,x,y,z,dt){
   const p=a.model.position
   a.base=y;a.phase+=dt*(a.walk?9:2)
   a.model.rotation.y+=Math.atan2(Math.sin(a.heading-a.model.rotation.y),Math.cos(a.heading-a.model.rotation.y))*.35
   const hop=a.walk&&a.species===0?.135*Math.abs(Math.sin(a.phase)):0
   p.set(x,y+hop,z)
   a.head.rotation.x=.11*Math.sin(a.phase)
   if(a.species===penguin)a.model.rotation.z=a.walk?.12*Math.sin(a.phase):0
   if(a.species===sheep){
    const graze=a.walk?0:.5+.5*Math.sin(a.phase)
    a.head.position.y=.555-.23*graze
    a.head.rotation.x+=.78*graze
   }
   a.feet.forEach((foot,i)=>foot.rotation.x=a.walk?.55*Math.sin(a.phase+i*Math.PI):0)
 }
 setInterval(tick,80)
}

// One bubble at a time. Project the animal's head into the HUD and
// sample the field along the sightline to avoid calls through walls.
const calls=[['sniff sniff','squeak!','snuffle..'],['growl..','yip!','woof!'],['tweet','chirp!','peep peep'],
 ['honk!','honk honk','awk!'],['baa!','baaa','baa baa'],['crunch!','munch munch','chomp!']]
let caller=null,previousCaller=null,nextCall=Infinity,expires=0
function callPosition(a){
 if(!a.model.visible||drawing.active||companion.has(a))return null
 const head=a.head.getWorldPosition(new THREE.Vector3())
 const distance=head.distanceTo(camera.position)
 if(distance>10)return null
 const point=head.clone()
 point.y+=[.5,.54,.26,.36,.59,.63][a.species]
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

const animalNames=['rabbit','fox','chick','penguin','sheep','panda'],eatRange=6
let noticeTimer
function clearNotice(){
 clearTimeout(noticeTimer)
 $('notice').hidden=true
}
function notice(text){
 clearNotice()
 $('notice').textContent=text
 $('notice').hidden=false
 noticeTimer=setTimeout(clearNotice,2400)
}
// Score visible animals and food in the actual viewport. A wall blocks
// interaction even before a pending terrain remesh has reached the screen.
function visibleScore(point,range){
 const distance=point.distanceTo(camera.position)
 if(distance>range||distance<.1)return Infinity
 const screen=point.clone().project(camera)
 if(Math.abs(screen.x)>1||Math.abs(screen.y)>1||Math.abs(screen.z)>1)return Infinity
 const probe=new T.Vector3()
 for(let t=.08;t<distance;t+=.1){
  probe.lerpVectors(camera.position,point,t/distance)
  if(solid(probe.x,probe.y,probe.z))return Infinity
 }
 return Math.hypot(screen.x,screen.y)+distance*.08
}
function animalTarget(skipPets=false){
 camera.updateMatrixWorld()
 let chosen=null,best=Infinity
 for(const a of animals){
  if(!a.model.visible||a.returnAfter>performance.now()||skipPets&&companion.has(a))continue
  const score=visibleScore(a.head.getWorldPosition(new T.Vector3()),eatRange)
  if(score<best){chosen=a;best=score}
 }
 return chosen
}
function eatNearby(){
 if(photos.active||stretch.active||fishing.active||dialog.open)return
 if(drawing.active)return notice('Choose Walk to eat after a run or jump.')
 if(stamina>=100)return notice('Stamina full · No need to eat')
 const before=Math.floor(stamina)
 let meal=forage.eat()
 if(!meal){
  if(!metered())return notice('Pick berries or mushrooms, or catch a fish')
  const chosen=animalTarget()
  if(!chosen)return notice('Get a clear view of an animal within '+eatRange+' m')
  if(chosen.species===panda)return notice('Pandas are safe! Try picking berries.')
  if(forage.friend(chosen))return notice('Friends are safe! Find berries or mushrooms.')
  meal='wild '+animalNames[chosen.species]
  chosen.model.visible=false
  chosen.returnAfter=performance.now()+20000
 }
 stamina=Math.min(100,stamina+35);exhausted=false
 meters();forage.update()
 notice('Ate '+meal+' · +'+(Math.floor(stamina)-before)+' stamina · '+Math.floor(stamina)+'%')
 draw()
}
