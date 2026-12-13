// Two existing animals can follow. Each has its own marker, route and
// recovery timer. Neither modifies the terrain nor blocks the player.
function createCompanion(){
 const shape=new T.Shape()
 shape.moveTo(0,-.1)
 shape.bezierCurveTo(-.23,.045,-.075,.154,0,.067)
 shape.bezierCurveTo(.075,.154,.23,.045,0,-.1)
 const geometry=new T.ShapeGeometry(shape)
 function slot(side,color){
  const heart=new T.Group()
  for(const [ink,scale,z] of [[0xfff8e6,1.23,0],[color,1,.004]]){
   const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color:ink}))
   m.scale.setScalar(scale);m.position.z=z;heart.add(m)
  }
  heart.name='Companion heart';heart.visible=false;scene.add(heart)
  return {side,color,heart,pet:null}
 }
 const slots=[slot(1,'#e53765'),slot(-1,'#8651da')]
 const height=[.88,.9,.56,.95,.9,1.12,.84],width=[.34,.59,.28,.33,.55,.72,.53]
 const rim=Array.from({length:8},(_,i)=>[Math.sin(i*Math.PI/4),Math.cos(i*Math.PI/4)])
 const find=pet=>pet&&slots.find(s=>s.pet===pet)
 function add(pet,restore=false){
  const s=slots.find(s=>!s.pet)
  if(!s||!pet||find(pet))return false
  Object.assign(s,{pet,goal:null,lastX:camera.position.x,lastZ:camera.position.z,stopped:0,retry:0})
  pet.walk=false;pet.returnAfter=0
  if(restore)land(s)
  mark();return true
 }
 function remove(pet){
  const s=find(pet)
  if(!s)return
  pet.walk=false;pet.time=1
  s.pet=null;s.heart.visible=false
 }
 function restore(pets){
  for(const s of slots)if(s.pet)remove(s.pet)
  for(const a of pets)if(a)add(a,true)
 }
 function mark(){
  const playing=!drawing.active&&!stretch.active&&!photos.active&&!fishing.active
  for(const {pet,heart} of slots){
   heart.visible=playing&&!!pet?.model.visible
   if(!heart.visible)continue
   heart.position.copy(pet.model.position)
   heart.position.y+=height[pet.species]+.2+.035*Math.sin(pet.phase)
   heart.quaternion.copy(camera.quaternion)
  }
 }
 // Keep a gap between the animals, but allow them to separate if the
 // player adopted two wild animals standing close together.
 function crowded(pet,x,z,walking=false){
  const other=slots.find(s=>s.pet&&s.pet!==pet)?.pet
  if(!other?.model.visible)return false
  const q=other.model.position,p=pet.model.position,d=Math.hypot(x-q.x,z-q.z)
  return d<width[pet.species]+width[other.species]+.08&&
   (!walking||d<=Math.hypot(p.x-q.x,p.z-q.z))
 }
 // Sweep in short steps on the edited field, not the unmodified height map.
 // Reject steep drops, walls, low ceilings and water instead of tunnelling.
 function floor(pet,x,z,base){
  if(x<low/4+1||z<low/4+1||x>high/4-1||z>high/4-1||solid(x,base+.38,z))return null
  let y=base+.38
  while(y>base-.68&&!solid(x,y,z))y-=.06
  if(y<=base-.68||y<sea-.04)return null
  y+=.04
  const r=width[pet.species],top=height[pet.species]
  for(let h=.16;h<top+.18;h+=.18){
   const level=y+Math.min(h,top)
   if(solid(x,level,z))return null
   for(const [dx,dz] of rim)if(solid(x+dx*r,level,z+dz*r))return null
  }
  return y
 }
 // Rejoin on the player's side of obstructions after fast travel, a
 // collapse or a change made under the pet. If nowhere fits, wait safely.
 function land(s){
  const {pet,side}=s,c=camera.position
  for(const angle of [.35,-.35,.85,-.85,1.6,-1.6,2.4,-2.4,Math.PI]){
   const x=c.x-Math.sin(yaw+side*angle)*2.18,z=c.z-Math.cos(yaw+side*angle)*2.18
   if(crowded(pet,x,z))continue
   const y=floor(pet,x,z,bodyY-eye)
   if(y===null)continue
   let clear=true
   for(let n=1;n<24;n++){
    const f=n/24
    if(solid(c.x+(x-c.x)*f,c.y+(y+.35-c.y)*f,c.z+(z-c.z)*f)){clear=false;break}
   }
   if(!clear)continue
   pet.model.position.set(x,y,z);pet.model.visible=true;pet.base=y
   pet.heading=pet.model.rotation.y=Math.atan2(c.x-x,c.z-z)
   pet.walk=false;s.goal=null;s.retry=0
   return
  }
  pet.model.visible=false;s.retry=performance.now()+450
 }
 function follow(pet,dt,now){
  const s=find(pet)
  if(now<s.retry)return
  const p=pet.model.position,c=camera.position
  const range=Math.hypot(c.x-p.x,c.z-p.z)
  const support=pet.model.visible&&range<=10?floor(pet,p.x,p.z,pet.base):null
  if(support===null){land(s);return}
  pet.base=support
  // Left and right resting spots stay fixed while the player turns to
  // take a picture. Moving again lets both companions catch up.
  if(Math.hypot(s.lastX-c.x,s.lastZ-c.z)>.1){
   s.lastX=c.x;s.lastZ=c.z;s.stopped=now;s.goal=null
  }
  if(!s.goal&&now-s.stopped>350){
   const angle=yaw+s.side*.35
   s.goal={x:c.x-2.18*Math.sin(angle),z:c.z-2.18*Math.cos(angle)}
  }
  const target=s.goal||c
  let remaining=Math.min(dt*(range>3?8:4.8),Math.hypot(target.x-p.x,target.z-p.z)-(s.goal?.1:1.75))
  pet.walk=false
  // Stop at a half-centimetre tolerance. A floating-point residue at
  // the target must not keep the pet walking in place indefinitely.
  while(remaining>.005){
   const step=Math.min(.11,remaining)
   const heading=Math.atan2(target.x-p.x,target.z-p.z)
   let advanced=false
   for(const turn of [0,.68,-.68,1.26,-1.26]){
    const angle=heading+turn
    const x=p.x+step*Math.sin(angle),z=p.z+step*Math.cos(angle)
    if(Math.hypot(x-c.x,z-c.z)<.92||crowded(pet,x,z,true))continue
    const y=floor(pet,x,z,pet.base)
    if(y===null)continue
    p.x=x;p.z=z;pet.base=y;pet.heading=angle
    advanced=pet.walk=true
    break
   }
   if(!advanced)break
   remaining-=step
  }
  if(!pet.walk)pet.heading=Math.atan2(c.x-p.x,c.z-p.z)
  if(range<.76||(!pet.walk&&range>4.5))land(s)
 }
 return {add,remove,restore,follow,mark,has:pet=>!!find(pet),color:pet=>find(pet).color,
  get pets(){return slots.map(s=>s.pet).filter(Boolean)},get full(){return slots.every(s=>s.pet)}}
}
