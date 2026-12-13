// One of the existing ten animals can follow. A companion never owns a
// terrain sample, participates in the brush ray or blocks the player.
function createCompanion(){
 const heart=new T.Group(),shape=new T.Shape()
 shape.moveTo(0,-.1)
 shape.bezierCurveTo(-.23,.045,-.075,.154,0,.067)
 shape.bezierCurveTo(.075,.154,.23,.045,0,-.1)
 const geometry=new T.ShapeGeometry(shape)
 for(const [color,scale,z] of [[0xfff8e6,1.23,0],[0xe53765,1,.004]]){
  const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color}))
  m.scale.setScalar(scale);m.position.z=z;heart.add(m)
 }
 heart.name='Companion heart';heart.visible=false;scene.add(heart)
 const height=[.88,.9,.56,.95,.9],width=[.34,.59,.28,.33,.55]
 const rim=Array.from({length:8},(_,i)=>[Math.sin(i*Math.PI/4),Math.cos(i*Math.PI/4)])
 let pet=null,goal=null,lastX=0,lastZ=0,stopped=0,retry=0
 function set(a,restore=false){
  if(pet){pet.walk=false;pet.time=1}
  pet=a;goal=null;stopped=0;retry=0
  lastX=camera.position.x;lastZ=camera.position.z
  if(pet){
   pet.walk=false;pet.returnAfter=0
   if(restore)land()
  }
  $('release').hidden=!pet
  if(pet)$('releaseLabel').textContent='Let your '+animalNames[pet.species]+' roam'
  mark()
 }
 function mark(){
  heart.visible=!!pet?.model.visible&&!drawing.active&&!stretch.active&&!photos.active&&!fishing.active
  if(!heart.visible)return
  heart.position.copy(pet.model.position)
  heart.position.y+=height[pet.species]+.2+.035*Math.sin(pet.phase)
  heart.quaternion.copy(camera.quaternion)
 }
 // Sweep in short steps on the edited field, not the unmodified height map.
 // Reject steep drops, walls, low ceilings and water instead of tunnelling.
 function floor(x,z,base){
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
 function land(){
  const c=camera.position
  for(const angle of [.29,-.29,.8,-.8,1.6,-1.6,2.4,-2.4,Math.PI]){
   const x=c.x-Math.sin(yaw+angle)*2.18,z=c.z-Math.cos(yaw+angle)*2.18
   const y=floor(x,z,bodyY-eye)
   if(y===null)continue
   let clear=true
   for(let n=1;n<24;n++){
    const f=n/24
    if(solid(c.x+(x-c.x)*f,c.y+(y+.35-c.y)*f,c.z+(z-c.z)*f)){clear=false;break}
   }
   if(!clear)continue
   pet.model.position.set(x,y,z);pet.model.visible=true;pet.base=y
   pet.heading=pet.model.rotation.y=Math.atan2(c.x-x,c.z-z)
   pet.walk=false;goal=null;retry=0
   return
  }
  pet.model.visible=false;retry=performance.now()+450
 }
 function follow(dt,now){
  if(now<retry)return
  const p=pet.model.position,c=camera.position
  const range=Math.hypot(c.x-p.x,c.z-p.z)
  const support=pet.model.visible&&range<=10?floor(p.x,p.z,pet.base):null
  if(support===null){land();return}
  pet.base=support
  // Do not orbit the player as they turn to take a picture. Pick one spot
  // just off centre each time the player stops, then look back at them.
  if(Math.hypot(lastX-c.x,lastZ-c.z)>.1){
   lastX=c.x;lastZ=c.z;stopped=now;goal=null
  }
  if(!goal&&now-stopped>350){
   const side=(p.x-c.x)*Math.cos(yaw)-(p.z-c.z)*Math.sin(yaw)>0?-.29:.29
   goal={x:c.x-2.18*Math.sin(yaw+side),z:c.z-2.18*Math.cos(yaw+side)}
  }
  const target=goal||c
  let remaining=Math.min(dt*(range>3?8:4.8),Math.hypot(target.x-p.x,target.z-p.z)-(goal?.1:1.75))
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
    if(Math.hypot(x-c.x,z-c.z)<.92)continue
    const y=floor(x,z,pet.base)
    if(y===null)continue
    p.x=x;p.z=z;pet.base=y;pet.heading=angle
    advanced=pet.walk=true
    break
   }
   if(!advanced)break
   remaining-=step
  }
  if(!pet.walk)pet.heading=Math.atan2(c.x-p.x,c.z-p.z)
  if(range<.76||(!pet.walk&&range>4.5))land()
 }
 return {set,follow,mark,get current(){return pet}}
}
