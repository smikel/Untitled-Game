// The radius recorded on the last painted frame is also the radius graded on
// input. A target works the same whether reached by mouse, tap or keyboard.
const fishingSpecies=[
 {id:'perch',name:'Amber Perch',body:0xffa436,fin:0xf97538,tail:0xffcb5e,form:[.39,.25,.18],tailSize:[.19,.16,.08]},
 {id:'dart',name:'Silver Dart',body:0xa5dfea,fin:0x4e9aaf,tail:0xc3f7fd,form:[.59,.15,.12],tailSize:[.24,.19,.07]},
 {id:'carp',name:'Moss Carp',body:0x72ab5d,fin:0x4f7135,tail:0xe1c870,form:[.43,.32,.22],tailSize:[.14,.11,.12]},
 {id:'bluefin',name:'Indigo Bluefin',body:0x584ad8,fin:0xa382f0,tail:0x32bee1,form:[.46,.20,.15],tailSize:[.23,.24,.08]}
]
const fishingGrades=['Nice','Great','Perfect']
function fishingTimingAt(elapsed,slow=false){
 const period=slow?3400:2650
 const progress=(Math.max(0,elapsed)%period)/period
 return 2.05-1.58*progress
}
function fishingGrade(radius,slow=false){
 const error=Math.abs(radius-1),fuzz=1e-9
 const [perfect,great,nice]=slow?[.082,.14,.22]:[.067,.115,.18]
 return error<=perfect+fuzz?3:error<=great+fuzz?2:error<=nice+fuzz?1:0
}
function fishingReadLog(value,worldSeed){
 const entries={}
 if(value?.seed!==worldSeed||!value.entries||typeof value.entries!=='object')return entries
 for(const {id} of fishingSpecies){
  const item=value.entries[id]
  if(Number.isSafeInteger(item?.count)&&item.count>0&&[1,2,3].includes(item.best)){
   entries[id]={count:Math.min(item.count,9999),best:item.best}
  }
 }
 return entries
}
if(typeof module!=='undefined'&&module.exports)module.exports={fishingTimingAt,fishingGrade,fishingReadLog,fishingSpecies}

// Only consider triangles of the original clipped water mesh, then check the
// editable terrain again at interaction time. A dry excavation is not water.
function reachableCoastalWater(from,to,reach){
  const distance=from.distanceTo(to)
  if(from.y<sea+.15||distance>reach||solid(to.x,sea-.2,to.z))return false
  const probe=new T.Vector3()
  for(let d=0;d<distance;d+=.1){
   probe.lerpVectors(to,from,d/distance)
   if(solid(probe.x,probe.y,probe.z))return false
  }
  return true
 }
function eachCoastalPoint(from,reach,visit){
  const point=new T.Vector3()
  for(const tile of ocean.children){
   if(tile.geometry.boundingSphere.distanceToPoint(from)>reach)continue
   const v=tile.geometry.attributes.position.array
   for(let i=0;i<v.length;i+=9){
    point.set((v[i]+v[i+3]+v[i+6])/3,sea,(v[i+2]+v[i+5]+v[i+8])/3)
    if(point.distanceToSquared(from)<=reach*reach)visit(point)
   }
  }
}
function flaskShoreTarget(inView=true){
 const from=camera.position,range=3.4
 if(from.y<sea+.15)return null
 let target=null,best=Infinity
 eachCoastalPoint(from,range,p=>{
  const score=inView?visibleScore(p,range):p.distanceTo(from)
  if(score<best&&reachableCoastalWater(from,p,range)){
   best=score;target={id:'shoreWater',title:'Shore water',x:p.x,z:p.z,ground:sea,rise:0}
  }
 })
 return target
}
function createFishing(){
 const hud=$('fishingHud'),note=$('fishNote'),cast=$('cast'),shore=$('shore')
 const timing=$('fishTiming'),callout=$('fishCue'),logBtn=$('fishLogBtn'),logBody=$('fishLog')
 const slow=matchMedia('(prefers-reduced-motion: reduce)')
 const logKey='matter-meadows-catches-v1'
 let paintedRadius=2.05,paintedGrade=0,misses=0,casts=0,lockUntil=0,entries={},nextSpecies=0,pickedSpecies=0
 function loadLog(){
  try{entries=fishingReadLog(JSON.parse(localStorage.getItem(logKey)),seed)}catch{}
  nextSpecies=Object.values(entries).reduce((n,item)=>n+item.count,0)%fishingSpecies.length
 }
 function recordFish(id,grade){
  const previous=entries[id]||{count:0,best:0}
  entries[id]={count:Math.min(9999,previous.count+1),best:Math.max(previous.best,grade)}
  try{localStorage.setItem(logKey,JSON.stringify({seed,entries}))}catch{}
 }
 function renderLog(){
  logBtn.textContent='Log '+Object.keys(entries).length+'/'+fishingSpecies.length
  logBody.replaceChildren()
  for(const species of fishingSpecies){
   const item=entries[species.id],li=document.createElement('li')
   const name=document.createElement('strong'),data=document.createElement('span')
   name.textContent=item?species.name:'Undiscovered fish'
   data.textContent=item?item.count+' caught · Best: '+fishingGrades[item.best-1]:'Try another cast'
   li.append(name,data);logBody.append(li)
  }
 }
 function closeLog(){
  logBody.hidden=true;logBtn.setAttribute('aria-expanded','false')
 }
 logBtn.onclick=()=>{
  if(!logBody.hidden)return closeLog()
  renderLog();logBody.hidden=false;logBtn.setAttribute('aria-expanded','true')
 }
 // The world's global Space/Enter shortcuts must not steal the log button.
 logBtn.addEventListener('keydown',e=>{
  if(e.key===' '||e.key==='Enter')e.stopPropagation()
 })
 const reach=7
 const rim=Array.from({length:8},(_,i)=>[.76*Math.sin(i*Math.PI/4),.76*Math.cos(i*Math.PI/4)])
 let state='off',spot=null,biteTimer,frame

 function waterNear(from){
  // Prefer the water in front, but don't require precise aim on small screens.
  const ideal=new T.Vector3(from.x-3.5*Math.sin(yaw),sea,from.z-3.5*Math.cos(yaw))
  let best=null,score=Infinity
  eachCoastalPoint(from,reach,point=>{
    const d=Math.hypot(point.x-from.x,point.z-from.z)
    if(d<1.25||d>reach)return
    let cost=point.distanceTo(ideal)+Math.abs(d-3.5)
    if(cost>=score)return
    // Leave room for the splash, without ruling out a narrow stream.
    if(rim.some(([x,z])=>solid(point.x+x,sea,point.z+z)))cost+=reach
    if(cost<score&&reachableCoastalWater(from,point,reach)){best=point.clone();score=cost}
  })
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
 const tailGeo=new T.ConeGeometry(1,2,4)
 const speciesModels=fishingSpecies.map(({id,body,fin,tail,form:[w,h,d],tailSize})=>{
  const model=new T.Group();model.name=id
  part(model,body,0,0,0,w,h,d)
  const caudal=part(model,tail,-w*.99,0,0,...tailSize,tailGeo)
  caudal.rotation.z=-Math.PI/2
  part(model,fin,-w*.12,h*.77,0,w*.34,h*.44,d*.31)
  for(const side of [-1,1]){
   part(model,0xfff8dc,w*.53,h*.19,d*.72*side,.066,.066,.031)
   part(model,0x243553,w*.57,h*.19,d*.88*side,.033,.036,.018)
   part(model,fin,-w*.03,-h*.17,d*.82*side,w*.32,h*.26,.032)
  }
  if(id==='carp')for(const side of [-1,1]){
   part(model,tail,w*.08,h*.25,d*.86*side,.06,.068,.032)
   part(model,tail,-w*.25,-h*.23,d*.85*side,.058,.065,.032)
  }
  fish.add(model);return model
 })
 // Both circles are in the world at the float. Billboarding keeps the ring
 // round and readable from a shallow bank or small phone viewport.
 const rings=new T.Group();rings.name='Lure rings';rings.position.y=.22
 function ringWithOutline(name,color){
  const pair=new T.Group();pair.name=name
  const edge=new T.Mesh(new T.RingGeometry(.438,.512,64),new T.MeshBasicMaterial({
   color:0x142d35,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }))
  const line=new T.Mesh(new T.RingGeometry(.454,.496,64),new T.MeshBasicMaterial({
   color,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }))
  line.position.z=.007;line.renderOrder=3;edge.renderOrder=2;pair.add(edge,line)
  return {pair,line}
 }
 const targetRing=ringWithOutline('Target ring',0xffffff)
 const movingRing=ringWithOutline('Shrinking ring',0xffd87c)
 movingRing.pair.position.z=.016;movingRing.pair.children[0].renderOrder=4
 movingRing.line.renderOrder=5
 rings.add(targetRing.pair,movingRing.pair)
 marker.add(float,fish,rings);marker.visible=false;scene.add(marker)

 function show(next,text,needWater=false){
  state=next
  note.textContent=text
  cast.textContent=state==='waiting'?'Waiting…':state==='bite'?'Reel in!':state==='caught'||state==='escaped'?'Cast again':'Cast'
  cast.disabled=state==='waiting'
  shore.hidden=!needWater
  timing.hidden=state!=='bite'
  timing.dataset.phase='waiting'
  if(state==='waiting'||state==='bite')closeLog()
  logBtn.hidden=state==='waiting'||state==='bite'
  rings.visible=state==='bite'
  marker.visible=state==='waiting'||state==='bite'||state==='caught'
  float.visible=state!=='caught'
  float.position.y=state==='bite'?-.085:0
  ripple.scale.setScalar(state==='bite'?1.85:1)
  fish.visible=state==='caught'
  fish.position.y=.45
  cancelAnimationFrame(frame)
  if(state==='bite'){
   const start=performance.now()
   let lastRendered=-Infinity,lastGrade=-1,announced=false
   function paint(at){
    paintedRadius=fishingTimingAt(at-start,slow.matches)
    paintedGrade=fishingGrade(paintedRadius,slow.matches)
    rings.quaternion.copy(camera.quaternion)
    movingRing.pair.scale.setScalar(paintedRadius)
    if(paintedGrade!==lastGrade){
     timing.dataset.phase=paintedGrade?'reel':'waiting'
     timing.textContent=paintedGrade?'Reel now!':'Match the rings'
     movingRing.line.material.color.setHex(paintedGrade?0x91ffbf:0xffd87c)
     if(paintedGrade&&!announced){callout.textContent='Reel now';announced=true}
     lastGrade=paintedGrade
    }
   }
   callout.textContent=''
   paint(start)
   function shrink(now){
    if(state!=='bite')return
    if(now-lastRendered>=25){
     paint(now);renderer.render(scene,camera);lastRendered=now
    }
    frame=requestAnimationFrame(shrink)
   }
   frame=requestAnimationFrame(shrink)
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
   if(!reachableCoastalWater(camera.position,spot,reach))show('ready','Move closer to open water',true)
   else if(!paintedGrade){
    lockUntil=performance.now()+300
    misses++
    if(misses>=3)show('escaped','The fish slipped away. Cast again!')
    else note.textContent='Not quite! Watch the rings and try again.'
   }else{
    lockUntil=performance.now()+300
    face(spot);fish.rotation.y=yaw
    const before=forage.fish,count=forage.catchFish()
    if(forage.fish===before)show('ready',String(count))
    else{
     const species=fishingSpecies[pickedSpecies],grade=paintedGrade
     recordFish(species.id,grade);renderLog()
     speciesModels.forEach((model,i)=>{model.visible=i===pickedSpecies})
     fish.scale.setScalar(grade===3?1.16:grade===2?1.07:1)
     const stored=typeof count==='number'
     show('caught',fishingGrades[grade-1]+' '+species.name+'! · '+forage.fish+' held'+(stored?'':' this session'))
    }
   }
  }else{
   spot=waterNear(camera.position)
   if(!spot)show('ready','Walk to blue water or tap To shore',true)
   else{
    face(spot);marker.position.copy(spot);misses=0;casts++
    pickedSpecies=nextSpecies;nextSpecies=(nextSpecies+1)%fishingSpecies.length
    show('waiting','Watch the float…')
    biteTimer=setTimeout(()=>{
     show('bite','A bite! Reel when the shrinking ring meets the target.')
     draw()
    },1600)
   }
  }
  draw()
 }
 function leave(){
  if(state==='off')return
  clearTimeout(biteTimer);cancelAnimationFrame(frame)
  state='off';spot=null;marker.visible=false;hud.hidden=true;timing.hidden=true;lockUntil=0;closeLog();callout.textContent=''
  document.body.classList.remove('fishing')
  $('fish').setAttribute('aria-pressed','false')
  draw()
 }
 function toggle(){
  if(state!=='off')return leave()
  if(!ready||drawing.active||photos.active||stretch.active||dialog.open)return
  document.body.classList.add('fishing')
  hud.hidden=false;$('fish').setAttribute('aria-pressed','true')
  if(!casts)loadLog();renderLog()
  const nearby=waterNear(camera.position)
  show('ready',nearby?'Tap Cast to fish':'Walk to blue water or tap To shore',!nearby)
  draw()
 }
 return {toggle,leave,castOrReel,get active(){return state!=='off'}}
}
