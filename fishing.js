// A bite stays available until three mistimed presses. Use the most recently
// painted marker position rather than an invisible, newer position.
function fishingTimingAt(elapsed,slow=false){
 const half=slow?3000:2100,phase=Math.max(0,elapsed)%(half*2)/half
 const position=phase<1?phase:2-phase
 return slow?Math.round(position*16)/16:position
}
function fishingInZone(position,zone){
 return position>=zone[0]&&position<=zone[1]
}
if(typeof module!=='undefined'&&module.exports)module.exports={fishingTimingAt,fishingInZone}

function createFishing(){
 const hud=$('fishingHud'),note=$('fishNote'),cast=$('cast'),shore=$('shore')
 const timing=$('fishTiming'),pointer=$('fishMarker'),zoneEl=$('fishZone')
 const slow=matchMedia('(prefers-reduced-motion: reduce)')
 const zones=[[.52,.89],[.18,.48],[.56,.86],[.27,.57]]
 let zone=zones[0],start=0,position=0,misses=0,casts=0,lockUntil=0
 const reach=7
 const rim=Array.from({length:8},(_,i)=>[.76*Math.sin(i*Math.PI/4),.76*Math.cos(i*Math.PI/4)])
 let state='off',spot=null,biteTimer,frame

 // The coast is clipped once, before edits. Start with real water triangles,
 // then check the current field too: neither a dry hole nor a filled-in bay works.
 function reachable(from,to){
  const distance=from.distanceTo(to)
  if(from.y<sea+.15||distance>reach||solid(to.x,sea-.2,to.z))return false
  const probe=new T.Vector3()
  for(let d=0;d<distance;d+=.1){
   probe.lerpVectors(to,from,d/distance)
   if(solid(probe.x,probe.y,probe.z))return false
  }
  return true
 }
 function waterNear(from){
  // Prefer the water in front, but don't require precise aim on small screens.
  const ideal=new T.Vector3(from.x-3.5*Math.sin(yaw),sea,from.z-3.5*Math.cos(yaw))
  const point=new T.Vector3()
  let best=null,score=Infinity
  for(const tile of ocean.children){
   if(tile.geometry.boundingSphere.distanceToPoint(from)>reach)continue
   const v=tile.geometry.attributes.position.array
   for(let i=0;i<v.length;i+=9){
    point.set((v[i]+v[i+3]+v[i+6])/3,sea,(v[i+2]+v[i+5]+v[i+8])/3)
    const d=Math.hypot(point.x-from.x,point.z-from.z)
    if(d<1.25||d>reach)continue
    let cost=point.distanceTo(ideal)+Math.abs(d-3.5)
    if(cost>=score)continue
    // Leave room for the splash, without ruling out a narrow stream.
    if(rim.some(([x,z])=>solid(point.x+x,sea,point.z+z)))cost+=reach
    if(cost<score&&reachable(from,point)){best=point.clone();score=cost}
   }
  }
  return best
 }
 function face(point){
  const delta=point.clone().sub(camera.position)
  yaw=Math.atan2(-delta.x,-delta.z)
  pitch=Math.atan2(delta.y+.2,Math.hypot(delta.x,delta.z))
  camera.rotation.set(pitch,yaw,0,'YXZ')
 }
 // An explicit shortcut for young players, not an automatic teleport. Look
 // for an open, dry bank with a castable spot before moving the player.
 function toShore(){
  if(state!=='ready'||dialog.open)return
  const from=new T.Vector3()
  for(let r=2;r<=64;r+=.5)for(let n=0;n<32;n++){
   const angle=n*Math.PI/16,x=64+Math.cos(angle)*r,z=64+Math.sin(angle)*r
   if(!solid(x,sea+.25,z)||solid(x,sea+1.2,z))continue
   let y=sea+1.2
   while(y>sea&&!solid(x,y,z))y-=.1
   from.set(x,y+eye+.1,z)
   let open=true
   for(let h=from.y;h<=Math.max(15,drawing.focus.y+3);h+=.5){
    if(blocked(x,h,z,false)){open=false;break}
   }
   if(!open)continue
   const target=waterNear(from)
   if(!target)continue
   resetInput(true);enterMeadow(x,z);face(target)
   show('ready','At the shore · Tap Cast')
   draw();return
  }
  note.textContent='No clear bank here · Try walking to blue water'
 }
 shore.onclick=toShore

 // Small reusable, local meshes. Inactive fishing has no render loop.
 const marker=new T.Group(),float=new T.Group(),fish=new T.Group()
 marker.name='Fishing spot';float.name='Float';fish.name='Catch'
 const round=new T.DodecahedronGeometry(1)
 function part(parent,color,x,y,z,w,h,d,geometry=round){
  const m=new T.Mesh(geometry,new T.MeshLambertMaterial({color,flatShading:true,side:T.DoubleSide}))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
 }
 part(float,0xfff9dc,0,.055,0,.125,.12,.125)
 part(float,0xf54223,0,.163,0,.098,.105,.098)
 part(float,0xffcf2a,0,.265,0,.032,.099,.032)
 const ripple=part(marker,0xfffedc,0,.018,0,1,1,1,new T.RingGeometry(.285,.32,32))
 ripple.rotation.x=-Math.PI/2
 part(fish,0xff9626,0,0,0,.405,.245,.18)
 part(fish,0xffc52e,-.402,0,0,.208,.155,.12,new T.ConeGeometry(1,2,4)).rotation.z=-Math.PI/2
 part(fish,0xee6324,-.045,.18,0,.134,.104,.044)
 for(const side of [-1,1]){
  part(fish,0xfff8dc,.188,.045,.138*side,.074,.074,.035)
  part(fish,0x243553,.201,.046,.167*side,.04,.044,.021)
  part(fish,0xee6324,-.065,-.045,.16*side,.115,.065,.031)
 }
 marker.add(float,fish);marker.visible=false;scene.add(marker)

 function show(next,text,needWater=false){
  state=next
  note.textContent=text
  cast.textContent=state==='waiting'?'Waiting…':state==='bite'?'Reel in!':state==='caught'||state==='escaped'?'Cast again':'Cast'
  cast.disabled=state==='waiting'
  shore.hidden=!needWater
  timing.hidden=state!=='bite'
  marker.visible=state==='waiting'||state==='bite'||state==='caught'
  float.visible=state!=='caught'
  float.position.y=state==='bite'?-.085:0
  ripple.scale.setScalar(state==='bite'?1.85:1)
  fish.visible=state==='caught'
  fish.position.y=.45
  cancelAnimationFrame(frame)
  if(state==='bite'){
   start=performance.now()
   const normal=zones[(casts-1)%zones.length]
   zone=slow.matches?[Math.max(.12,normal[0]-.04),Math.min(.92,normal[1]+.04)]:normal
   zoneEl.style.setProperty('--zone-start',zone[0]*100+'%')
   zoneEl.style.setProperty('--zone-width',(zone[1]-zone[0])*100+'%')
   function paint(at){
    position=fishingTimingAt(at-start,slow.matches)
    pointer.style.setProperty('--fish-pos',position*100+'%')
    timing.dataset.inZone=String(fishingInZone(position,zone))
   }
   paint(start)
   function sweep(now){
    if(state!=='bite')return
    paint(now)
    frame=requestAnimationFrame(sweep)
   }
   frame=requestAnimationFrame(sweep)
  }else if(state==='caught'&&!slow.matches){
   const caughtAt=performance.now()
   function hop(now){
    const t=clamp((now-caughtAt)/600,0,1)
    fish.position.y=.45+.37*Math.sin(t*Math.PI)
    renderer.render(scene,camera)
    if(t<1)frame=requestAnimationFrame(hop)
   }
   frame=requestAnimationFrame(hop)
  }
 }
 function castOrReel(){
  if(state==='off'||state==='waiting'||dialog.open||performance.now()<lockUntil)return
  if(state==='bite'){
   if(!reachable(camera.position,spot))show('ready','Move closer to open water',true)
   else if(!fishingInZone(position,zone)){
    lockUntil=performance.now()+300
    misses++
    if(misses>=3)show('escaped','The fish slipped away. Cast again!')
    else note.textContent='Not quite! Reel when the dot reaches the striped zone.'
   }else{
    lockUntil=performance.now()+300
    face(spot);fish.rotation.y=yaw
    const count=forage.catchFish()
    show('caught',typeof count==='number'?'Fish caught! · '+count+' held':count)
   }
  }else{
   spot=waterNear(camera.position)
   if(!spot)show('ready','Walk to blue water or tap To shore',true)
   else{
    face(spot);marker.position.copy(spot);misses=0;casts++
    show('waiting','Watch the float…')
    biteTimer=setTimeout(()=>{
     show('bite','A bite! Reel when the dot is in the striped zone.')
     draw()
    },1600)
   }
  }
  draw()
 }
 function leave(){
  if(state==='off')return
  clearTimeout(biteTimer);cancelAnimationFrame(frame)
  state='off';spot=null;marker.visible=false;hud.hidden=true;timing.hidden=true;lockUntil=0
  document.body.classList.remove('fishing')
  $('fish').setAttribute('aria-pressed','false')
  draw()
 }
 function toggle(){
  if(state!=='off')return leave()
  if(!ready||drawing.active||photos.active||stretch.active||dialog.open)return
  document.body.classList.add('fishing')
  hud.hidden=false;$('fish').setAttribute('aria-pressed','true')
  const nearby=waterNear(camera.position)
  show('ready',nearby?'Tap Cast to fish':'Walk to blue water or tap To shore',!nearby)
  draw()
 }
 return {toggle,leave,castOrReel,get active(){return state!=='off'}}
}
