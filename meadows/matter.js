const T=THREE,$=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),dialog=document.querySelector('dialog')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.035,360)
scene.background=new T.Color(0x9cdfea)
scene.fog=new T.Fog(0x9cdfea,9,21)
const sun=new T.DirectionalLight(0xffe4be,2.15)
sun.position.set(5,9,4)
scene.add(sun,sun.target,new T.HemisphereLight(0xfffcee,0xc2c7ee,1.8))
// A cached terrain shadow gives the overhead view a sense of height.
// Don't render another depth pass on hover, during a stroke or for wildlife.
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
sun.castShadow=true
sun.shadow.mapSize.set(768,768)
Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,far:50})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.04
sun.shadow.bias=-.0002
function refreshLight(){
 renderer.shadowMap.enabled=sun.castShadow=drawing.active
 if(!drawing.active)return
 sun.target.position.copy(drawing.focus)
 sun.position.copy(drawing.focus).add(new T.Vector3(10,18,8))
 renderer.shadowMap.needsUpdate=true
}
// Clip the ocean to the original sea-level contour. Digging a shaft
// inland never creates water. Interpolate the shoreline within each triangle.
const sea=3.7
function coastline(){
 const vertices=[]
 function clip(tri){
  const poly=[]
  for(let i=0;i<3;i++){
   const [x,z,h]=tri[i], [u,v,k]=tri[(i+1)%3]
   if(h<0)poly.push([x,sea,z])
   if((h<0)!==(k<0)){
    const t=h/(h-k)
    poly.push([x+t*(u-x),sea,z+t*(v-z)])
   }
  }
  for(let j=2;j<poly.length;j++)vertices.push(...poly[0],...poly[j-1],...poly[j])
 }
 function point(x,z){
  const i=index(Math.min(x,high-1),14,Math.min(z,high-1))
  return [x/4,z/4,valueAt(i)*.2+valueAt(i+Y)*.8]
 }
 const water=new T.Group()
 const material=new T.MeshBasicMaterial({color:0x44bbce,transparent:true,opacity:.72,side:T.DoubleSide})
 // Cull distant water tiles along with terrain at walking height.
 for(let v=low;v<high;v+=128)for(let u=low;u<high;u+=128){
  vertices.length=0
  for(let z=v;z<v+128;z+=8)for(let x=u;x<u+128;x+=8){
   const a=point(x,z),b=point(x+8,z),c=point(x+8,z+8),d=point(x,z+8)
   clip([a,b,c]);clip([a,c,d])
  }
  if(!vertices.length)continue
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.computeBoundingSphere()
  water.add(new T.Mesh(g,material))
 }
 scene.add(water)
 return water
}
// A coarse relief map keeps the ground visible in high flight.
let horizon
function makeHorizon(){
 const g=new T.PlaneGeometry(width/4,width/4,160,160)
 g.rotateX(-Math.PI/2);g.translate(64,0,64)
 const pos=g.attributes.position,colors=new Float32Array(pos.count*3)
 for(let i=0;i<pos.count;i++){
  const x=Math.min(high-1,Math.round(pos.getX(i)*4))
  const z=Math.min(high-1,Math.round(pos.getZ(i)*4))
  let h=heights[index(x,0,z)]/32
  if(x>=0&&x<512&&z>=0&&z<512){
   h=0
   while(h<63&&valueAt(index(x,h+1,z))>0)h++
  }
  pos.setY(i,h/4-.32)
  colors.set(rgb[h>42?2:h<18?3:0],3*i)
 }
 g.setAttribute('color',new T.BufferAttribute(colors,3))
 g.computeVertexNormals()
 const m=new T.Mesh(g,terrainMat)
 scene.add(m)
 return m
}
let ocean
const terrainMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
const rgb=palette.map(c=>new T.Color(c).toArray())
const chunks=new Map(),dirty=new Set()
let meshVersion=0
function rebuild(key){
 meshVersion++
 const [x,y,z]=key.split(',').map(Number)
 const old=chunks.get(key)
 if(old){scene.remove(old);old.geometry.dispose();chunks.delete(key)}
 const {positions,colors}=triangulate(x,y,z)
 if(!positions.length)return
 const g=new T.BufferGeometry(),values=new Float32Array(positions.length)
 colors.forEach((m,i)=>values.set(rgb[m],3*i))
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('color',new T.BufferAttribute(values,3))
 g.computeVertexNormals();g.computeBoundingSphere()
 const mesh=new T.Mesh(g,terrainMat)
 mesh.castShadow=mesh.receiveShadow=true
 chunks.set(key,mesh);scene.add(mesh)
}
// Mesh nearby terrain immediately. Process incoming perimeter chunks
// in small time slices, dropping obsolete requests when the camera moves.
const loaded=new Set()
let region='',queue=[],scheduled=false
function drain(){
 const end=performance.now()+4
 while(queue.length&&performance.now()<end){
  const key=queue.pop()
  if(!loaded.has(key)){loaded.add(key);rebuild(key)}
 }
 scheduled=queue.length>0
 if(scheduled)requestAnimationFrame(drain)
 else if(!moving){refreshLight();draw()}
}
function stream(){
 const center=drawing.active?drawing.focus:camera.position
 const cx=Math.floor(center.x/4),cz=Math.floor(center.z/4)
 if(region===cx+','+cz)return
 const first=!loaded.size
 region=cx+','+cz
 const keep=new Set()
 queue=[]
 for(let x=Math.max(low/16,cx-6);x<=Math.min(high/16-1,cx+6);x++)
  for(let z=Math.max(low/16,cz-6);z<=Math.min(high/16-1,cz+6);z++){
   const distance=Math.hypot(x-cx,z-cz)
   if(distance>6.6)continue
   function include(key){
    keep.add(key)
    if(loaded.has(key))return
    if(first||distance<3){loaded.add(key);rebuild(key)}
    else queue.push(key)
   }
   for(let y=0;y<4;y++)include([x,y,z].join(','))
  }
 for(const key of deepChunks){
  const [x,,z]=key.split(',').map(Number)
  if(Math.hypot(x-cx,z-cz)>6.6)continue
  keep.add(key)
  if(!loaded.has(key)){loaded.add(key);rebuild(key)}
 }
 for(const key of loaded)if(!keep.has(key)){
  const m=chunks.get(key)
  if(m){scene.remove(m);m.geometry.dispose();chunks.delete(key);meshVersion++}
  loaded.delete(key)
 }
 if(queue.length&&!scheduled){scheduled=true;requestAnimationFrame(drain)}
}
let revision=0
const uncommitted=new Set()
const journalKey="vale-v2-uncommitted"
// 64 samples per cubic metre. Partial surface samples count proportionally.
const volumeUnit=64*36
let reserve=50*volumeUnit,strokeBalance=null
let stamina=100,recoverAfter=0,exhausted=false
function meters(){
 const volume=reserve/volumeUnit
 const free=!metered()
 $('mass').max=free?100:Math.max(100,Math.ceil(volume/100)*100)
 $('mass').value=free?100:volume
 $('amount').textContent=free?'∞ Free':volume.toFixed(2)+' m³'
 $('mass').setAttribute('aria-valuetext',free?'Unlimited':$('amount').textContent)
 $('energy').value=stamina
 $('points').textContent=Math.floor(stamina)+'%'
 $('resources').dataset.limited=String(!free)
 $('resources').dataset.tired=String(stamina<100)
 $('resources').hidden=false
 if(stamina>=100||stretch.active||photos.active||drawing.active||fishing.active)$('eat').hidden=true
}
function spend(cost){
 if(drawing.active||photos.active)return
 if(stamina>=100)clearNotice()
 stamina=Math.max(0,stamina-cost)
 recoverAfter=performance.now()+1500
 if(!stamina)exhausted=true
}
setInterval(()=>{
 if(!ready||document.hidden||dialog.open)return
 if(performance.now()>recoverAfter)stamina=Math.min(100,stamina+.5)
 if(stamina>=15)exhausted=false
 meters();forage.update();kitchen.tick()
},100)
let db,seed,initial,original,ready=false
const changed=new Map(),pending=new Set(),undo=[],stroke=new Map()
function status(text){
 $('saved').textContent='Island '+seed+' · '+text
 if(text==='Session only'||text==='Save failed'||text==='Saved locally'){
  $('saveAlert').hidden=text==='Saved locally'
  $('saveAlert').textContent=text
 }
}
function storeChange(i){
 const y=Math.floor(i/Y),local=i-y*Y,x=local%width+low,z=Math.floor(local/Z)+low
 const key=[x>>4,y>>4,z>>4].join(',')
 if(!changed.has(key))changed.set(key,new Map())
 const edits=changed.get(key)
 const [d,m]=baseSample(i)
 if(valueAt(i)===d&&materialAt(i)===m)edits.delete(i)
 else edits.set(i,(((x&15)|((y&15)<<4)|((z&15)<<8))<<12)|((valueAt(i)&255)<<4)|materialAt(i))
 pending.add(key)
 // Affected edges may be owned by a neighbouring chunk.
 for(let a=(x-1)>>4;a<=(x+1)>>4;a++)
  for(let b=(y-1)>>4;b<=(y+1)>>4;b++)
   for(let c=(z-1)>>4;c<=(z+1)>>4;c++){
    const id=[a,b,c].join(',')
    dirty.add(id)
    if((b<0||b>=4)&&!deepChunks.has(id)){deepChunks.add(id);region=''}
   }
}
function save(){
 if(!db)return status('Session only')
 // Keep a short-lived recovery record until the asynchronous write commits.
 const id=++revision
 try{
  for(const key of pending)uncommitted.add(key)
  if(uncommitted.size){
   localStorage.setItem(journalKey,JSON.stringify({seed,reserve,edits:[...uncommitted].map(key=>[key,[...(changed.get(key)||[])]])}))
  }
 }catch{}
 const tx=db.transaction('world','readwrite'),store=tx.objectStore('world')
 const batch=[...pending]
 pending.clear()
 store.put(seed,'seed')
 store.put(reserve,'reserve')
 for(const key of batch){
  const edits=changed.get(key)
  if(edits.size)store.put(Uint32Array.from(edits.values()),key)
  else store.delete(key)
 }
 tx.oncomplete=()=>{
  if(id!==revision)return
  uncommitted.clear()
  try{localStorage.removeItem(journalKey)}catch{}
  if(!pending.size)status('Saved locally')
 }
 tx.commit?.()
 tx.onabort=()=>{batch.forEach(k=>pending.add(k));status('Save failed')}
}
async function start(){
 const records=[]
 try{
  db=await new Promise((resolve,reject)=>{
   const request=indexedDB.open('vale-matter-v2',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('world')
   request.onsuccess=()=>resolve(request.result)
   request.onerror=reject
  })
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('world')
   const req=tx.objectStore('world').openCursor()
   req.onsuccess=()=>{
    const c=req.result
    if(c){if(c.key==='seed')seed=c.value;else if(c.key==='reserve')reserve=c.value;else records.push([c.key.split(',').map(Number),c.value]);c.continue()}
   }
   tx.oncomplete=resolve;tx.onabort=reject
  })
 }catch{db=null}
 seed??=Math.floor(Math.random()*99999)+1
 generate(seed);ocean=coastline();horizon=makeHorizon();initial=density.slice();original=kind.slice()
 for(const [[x,y,z],record] of records)for(const packed of record){
  const i=index(x*16+((packed>>>12)&15),y*16+((packed>>>16)&15),z*16+((packed>>>20)&15))
  writeSample(i,(packed<<20)>>24,packed&15);storeChange(i)
 }
 pending.clear()
 try{
  const recovery=JSON.parse(localStorage.getItem(journalKey))
  if(recovery?.seed===seed){
   reserve=recovery.reserve??reserve
   for(const [key,entries] of recovery.edits){
    for(const i of changed.get(key)?.keys()||[]){
     writeSample(i,...baseSample(i))
    }
    changed.set(key,new Map());pending.add(key)
    const [x,y,z]=key.split(',').map(Number)
    for(const [,packed] of entries){
     const i=index(x*16+((packed>>>12)&15),y*16+((packed>>>16)&15),z*16+((packed>>>20)&15))
     writeSample(i,(packed<<20)>>24,packed&15);storeChange(i)
    }
   }
  }
 }catch{}
 dirty.clear()

 ready=true;photos.load();meters();save();drawing.home();home(true)
 for(const id of ['view','help','stretch','fish','kitchenToggle'])$(id).disabled=false
 updateSelection();hint()
}
const names=['Grass','Earth','Stone','Sand','Pine','Wood','Gold','Lilac']
const shapes=['Sphere','Cube','Cylinder']
let material=3,shape=0,radius=1,button=null,yaw=0,pitch=0
let vertical=true,column=null,selected=2,limits=false
const metered=()=>limits&&!drawing.active
// Mouse actions never depend on the touch toolbar. Switch the legends when
// a hybrid device goes from a fingertip or pen to a physical mouse.
const brushAction=e=>e.pointerType==='mouse'?e.button:selected
let mouse=matchMedia('(pointer: fine)').matches
document.body.classList.toggle('mouse',mouse)
document.addEventListener('pointerdown',e=>{
 const wasMouse=mouse
 mouse=e.pointerType==='mouse'
 if(mouse===wasMouse)return
 document.body.classList.toggle('mouse',mouse)
 updateSelection()
 if(ready&&!stretch.active&&!photos.active)hint()
},true)
function hint(){
 $('hint').hidden=false
 if(mouse){
  $('hint').textContent=drawing.active?'Left removes · Right adds · Middle drag moves':'WASD to walk · F to look · Left removes · Right adds'
 }else $('hint').textContent=drawing.active?
  selected===2?'Drag to draw. Trace again to grow.':'Drag to take a layer away.':
  'Drag to look · Tap to sculpt'
}
function updateSelection(pressed=null){
 const current=mouse?pressed:selected
 $('add').setAttribute('aria-pressed',current===2&&!stretch.active)
 $('remove').setAttribute('aria-pressed',current===0&&!stretch.active)
}
function choose(action){
 if(kitchen.active())kitchen.leave()
 drawing.release();finish();stretch.leave()
 selected=action;updateSelection();hint();draw()
 if(mouse)$('hint').textContent=action===2?'Right-click or drag to add':'Left-click or drag to remove'
}
$('add').onclick=()=>choose(2)
$('remove').onclick=()=>choose(0)
$('eat').onclick=eatNearby
$('limited').onclick=()=>{
 limits=!limits
 if(!limits){stamina=100;exhausted=false}
 $('limited').setAttribute('aria-pressed',limits)
 $('limited').textContent='Resource limits: '+(limits?'on':'off')
 clearNotice();meters();draw()
}
$('axis').onclick=()=>{
 finish();stretch.leave()
 vertical=!vertical
 $('axis').textContent=vertical?'↑ Vertical':'Surface'
 hint()
}
const keys=new Set(),cursor=new T.Vector2(),ray=new T.Raycaster()
const brush=new T.Mesh(undefined,new T.MeshBasicMaterial({transparent:true,opacity:.55,depthWrite:false}))
scene.add(brush)
const drawing=createDrawing()
const stretch=createStretchTool()
const companion=createCompanion()
const forage=createForage()
const fishing=createFishing()
const kitchen=createMeadowKitchen()
const butterflies=typeof createButterflies==='function'&&createButterflies({
 T,world:scene,focus:()=>drawing.active?drawing.focus:camera.position,
 ground:(x,z)=>x<=low/4+1||z<=low/4+1||x>=high/4-1||z>=high/4-1?null:originalLevel(x,z)-eye-.09,
 solidAt:solid,seaLevel:sea,enabled:()=>ready&&!document.hidden
})
$('pick').onclick=forage.pick
$('feed').onclick=forage.feed
$('fish').onclick=()=>{
 dialog.close();resetInput();stretch.leave()
 if(drawing.active)drawing.toggle()
 fishing.toggle();meters();draw()
}
$('cast').onclick=()=>fishing.castOrReel()
$('stopFishing').onclick=()=>{fishing.leave();draw()}
const sceneCamera=()=>drawing.active?drawing.view:camera
$('view').onclick=()=>{resetInput();stretch.leave();drawing.toggle()}
function updateBrush(){
 brush.geometry.dispose()
 brush.geometry=[()=>new T.IcosahedronGeometry(1,1),()=>new T.BoxGeometry(2,2,2),()=>new T.CylinderGeometry(1,1,2,16)][shape]()
 brush.scale.setScalar(radius)
 brush.material.color.set(palette[material])
 $('shape').textContent=shapes[shape]
 $('radius').textContent=radius+' m'
 names.forEach((n,i)=>{
  $(n).classList.toggle('active',i===material)
  $(n).setAttribute('aria-pressed',i===material)
 })
 draw()
}
names.forEach((n,i)=>{
 const b=document.createElement('button')
 b.id=n;b.innerHTML='<i style="--color:'+palette[i]+'"></i>'+n
 b.onclick=()=>{material=i;updateBrush();if(dialog.open)dialog.close()}
 $('colors').append(b)
})
$('radius').onclick=()=>{radius=radius>=2?.5:radius+.25;updateBrush()}
$('shape').onclick=()=>{shape=(shape+1)%3;updateBrush()}
function target(){
 if(drawing.active&&!stretch.active){brush.visible=false;return}
 sceneCamera().updateMatrixWorld()
 if(photos.active){brush.visible=false;photos.track();return}
 if(fishing.active||kitchen.active()){brush.visible=false;return}
 if(column){
  brush.visible=true
  brush.position.copy(column.tip)
  return
 }
 ray.setFromCamera(cursor,sceneCamera())
 ray.far=drawing.active?120:15
 const hit=ray.intersectObjects([...chunks.values()],false)[0]
 const hovering=mouse&&(document.pointerLockElement||canvas.matches(':hover'))
 brush.visible=!!hit&&!stretch.active&&(button!==null||hovering)
 if(!hit){if(stretch.active)stretch.preview(null);return}
 brush.position.copy(hit.point)
 if(keys.has('alt'))brush.position.multiplyScalar(2).round().multiplyScalar(.5)
 if(stretch.active)stretch.preview(brush.position)
}
function draw(){
 if(!ready)return
 stream();target()
 const altitude=drawing.active?0:clamp((camera.position.y-13)/17,0,1)
 scene.fog.near=9+altitude*(camera.position.y+15)
 scene.fog.far=21+altitude*(camera.position.y+100)
 if(drawing.active){scene.fog.near=16;scene.fog.far=28}
 horizon.visible=altitude>0
 function cull(m){
  const sphere=m.geometry.boundingSphere
  m.visible=sceneCamera().position.distanceTo(sphere.center)<scene.fog.far+sphere.radius
 }
 chunks.forEach(cull)
 ocean.children.forEach(cull)
 grove?.update(sceneCamera().position,scene.fog.far)
 $('aim').hidden=!document.pointerLockElement
 $('undo').disabled=!undo.length&&!falling&&!stroke.size&&!stretch.anchored
 $('undoLabel').textContent=stretch.anchored?'Cancel':'Undo'
 if(caller)updateCall(performance.now())
 companion.mark()
 forage.showPlants();kitchen.update()
 butterflies?.update?.(performance.now())
 renderer.render(scene,sceneCamera())
}
function home(firstFrame=false){
 stretch.leave()
 if(firstFrame!==true&&drawing.active)return drawing.home()
 enterMeadow(64,70)
 if(firstFrame===true){startWildlife();forage.load();kitchen.load()}
 draw()
}
function enterMeadow(x,z){
 ducked=false;duckUntil=0
 x=clamp(x,low/4+.5,(high-1)/4-.5)
 z=clamp(z,low/4+.5,(high-1)/4-.5)
 camera.position.set(x,Math.max(15,drawing.focus.y+3),z)
 while(camera.position.y<H/4+2&&blocked(x,camera.position.y,z))camera.position.y+=.25
 while(camera.position.y>floorY/4+eye&&!blocked(x,camera.position.y-.025,z))camera.position.y-=.025
 // Draw can put a deep shaft directly below the Walk or home spawn.
 // Prefer the lip over dropping back into the same hole on every return.
 const floor=originalLevel(x,z)
 if(!drawing.active&&(camera.position.y<floor-1.25||!hasExit(x,camera.position.y,z))){
  const rim=clearLanding(x,z,floor-1)
  if(rim)camera.position.copy(rim)
 }
 settlePlayer(camera.position)
 mode();wake()
 yaw=0;pitch=-.32
 camera.rotation.set(pitch,yaw,0,'YXZ');cursor.set(0,0)
}
function change(i,d,m){
 if(d===valueAt(i)&&m===materialAt(i))return
 if(!stroke.has(i))stroke.set(i,[valueAt(i),materialAt(i)])
 writeSample(i,d,m);storeChange(i)
}
// Addition advances 10 cm per pulse. A tap gets one pulse before repeat.
const addStep=.10,addPeriod=400,eyeClearance=1.5,digReach=6
const tooFar='Move closer · Dig within '+digReach+' m'
function sculpt(){
 if(!ready||button===null)return
 const cutting=button===0||keys.has('q')
 if(cutting&&(!brush.visible||camera.position.distanceTo(brush.position)>digReach)){
  notice(tooFar);return
 }
 if(!brush.visible)return
 if(column){
  if(column.tip.y>=(H-3)/4)return
  column.tip.y=Math.min((H-3)/4,column.tip.y+addStep)
  brush.position.copy(column.tip)
 }
 const [a,b,c]=brush.position.clone().multiplyScalar(4).toArray(),r=radius*4
 const smooth=keys.has('q'),editsToApply=[]
 let cost=0,clipped=false
 for(let z=Math.max(low+2,Math.floor(c-r-1));z<=Math.min(high-3,c+r+1);z++)
  for(let y=Math.max(floorY+2,Math.floor(b-r-2));y<=Math.min(H-3,b+r+1);y++)
   for(let x=Math.max(low+2,Math.floor(a-r-1));x<=Math.min(high-3,a+r+1);x++){
    const u=x-a,v=column?y-clamp(y,column.bottom,b):y-b,w=z-c
    const dist=shape===0?Math.hypot(u,v,w):shape===1?Math.max(Math.abs(u),Math.abs(v),Math.abs(w)):Math.max(Math.hypot(u,w),Math.abs(v))
    // Checking only the centre lets a big brush reach past the limit.
    // Clip actual density changes before refunding matter or tracking undo.
    const outOfReach=cutting&&Math.hypot(x/4-camera.position.x,y/4-camera.position.y,z/4-camera.position.z)>digReach
    const i=index(x,y,z),old=valueAt(i)
    if(smooth){
     if(dist>r)continue
     if(outOfReach){clipped=true;continue}
     const mean=offset.reduce((sum,k)=>sum+valueAt(i+k)+valueAt(i-k),0)/6
     editsToApply.push([i,Math.round(mean),materialAt(i)])
    }else{
     const add=button===2
     // Keep the brush edge out of the view, even with the largest radius.
     if(add&&Math.hypot(x/4-camera.position.x,y/4-camera.position.y,z/4-camera.position.z)<eyeClearance+.25)continue
     if(add&&Math.hypot(x/4-camera.position.x,z/4-camera.position.z)<.55&&
        y/4>camera.position.y-eye-.1&&y/4<camera.position.y+.55)continue
     // Limit the first stamp to a shallow cap. Each pulse lifts the same
     // footprint, independent of which face the cursor now intersects.
     const fill=column?encode(Math.min(r-dist,b-y)):Math.min(old+encode(addStep*4),encode(r-dist))
     const d=add?Math.max(old,fill):Math.min(old,encode(dist-r))
     if(d!==old){
      if(outOfReach){clipped=true;continue}
      cost+=clamp(d,-18,18)-clamp(old,-18,18)
      editsToApply.push([i,d,add&&d>0?material:materialAt(i)])
     }
    }
   }
 if(clipped)notice('Edge of reach · Move closer to dig farther')
 applySculptEdits(editsToApply,cost)
}
function applySculptEdits(editsToApply,cost){
 // Apply a whole pulse or none, so an empty meter never leaves half a shape.
 if(metered()&&cost>reserve){
  clearInterval(timer)
  $('hint').hidden=false;$('hint').textContent='Dig to refill matter'
  return
 }
 if(editsToApply.length){
  strokeBalance??=reserve
  if(metered())reserve-=cost
  meters()
 }
 for(const edit of editsToApply)change(...edit)
 if(dirty.size){
  rebuildDirty();recoverPlayer();status('Sculpting…');draw();wake()
 }
}
function rebuildDirty(){
 dirty.forEach(key=>{if(loaded.has(key))rebuild(key)})
 dirty.clear()
}
let timer
function finish(){
 const touchBrush=button!==null&&matchMedia('(pointer: coarse)').matches
 clearInterval(timer);button=null;column=null
 if(touchBrush)brush.visible=false
 if(falling)return advanceFall(true)
 if(stroke.size)settle()
 else strokeBalance=null
}
function commitStroke(){
 if(stroke.size){
  undo.push({samples:new Map(stroke),balance:strokeBalance??reserve})
  strokeBalance=null;stroke.clear()
  if(undo.length>24)undo.shift()
  refreshLight();save();draw()
 }
}
$('undo').onclick=()=>{
 if(stretch.anchored){stretch.cancel();return}
 drawing.release()
 finish();advanceFall(true)
 const last=undo.pop()
 if(!last)return
 reserve=last.balance;meters()
 for(const [i,[d,m]] of last.samples){writeSample(i,d,m);storeChange(i)}
 rebuildDirty();recoverPlayer();refreshLight();save();draw();wake()
}
function locate(e){
 if(document.pointerLockElement)cursor.set(0,0)
 else cursor.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerleave=()=>{
 drawing.leave()
 if(!drawing.active&&!document.pointerLockElement&&button===null&&brush.visible)draw()
}
let touch=null,aimStart=null
function beginBrush(e){
 finish();advanceFall(true);locate(e)
 button=brushAction(e);target()
 if(button===2&&vertical&&!keys.has('q')&&brush.visible){
  column={tip:brush.position.clone(),bottom:brush.position.y*4}
 }
 const adding=button===2&&!keys.has('q')
 sculpt()
 timer=setTimeout(()=>{
  sculpt()
  timer=setInterval(sculpt,adding?addPeriod:210)
 },adding?600:420)
}
canvas.onpointerdown=e=>{
 e.preventDefault()
 if(!ready)return
 if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId)
 if(e.pointerType==='touch')aimStart={x:e.clientX,y:e.clientY,id:e.pointerId}
 if(photos.active){photos.down(e);return}
 if(fishing.active&&e.pointerType!=='touch'){
  if(e.button===0)fishing.castOrReel()
  return
 }
 if(stretch.active){
  finish();advanceFall(true);locate(e);target();stretch.pick(e.button);return
 }
 if(mouse&&!keys.has(' ')&&!fishing.active)updateSelection(e.button)
 if(drawing.active){drawing.down(e);return}
 if(e.button!==0&&e.button!==2)return
 if(e.pointerType==='touch'){
  if(!touch)touch={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
  return
 }
 if(kitchen.active()){if(e.button===0)kitchen.interact();return}
 beginBrush(e)
}
canvas.onpointermove=e=>{
 if(drawing.active&&!stretch.active){drawing.move(e);return}
 if(photos.active&&!photos.panning(e))return
 const turning=touch&&touch.id===e.pointerId
 if(turning&&!touch.moved&&Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>5)touch.moved=true
 if(photos.active||turning&&touch.moved||document.pointerLockElement||keys.has('l')||e.buttons&4){
  const finger=aimStart?.id===e.pointerId
  const dx=finger?(e.clientX-aimStart.x)*.006:e.movementX*.003
  const dy=finger?(e.clientY-aimStart.y)*.006:e.movementY*.003
  if(finger){aimStart.x=e.clientX;aimStart.y=e.clientY}
  yaw-=dx;pitch=clamp(pitch-dy,-1.55,1.55)
  camera.rotation.set(pitch,yaw,0,'YXZ')
 }
 locate(e);draw()
}
onpointerup=onpointercancel=e=>{
 if(mouse)updateSelection()
 if(aimStart?.id===e.pointerId)aimStart=null
 if(photos.active)return photos.up(e)
 if(drawing.active&&!stretch.active)return drawing.up(e)
 if(touch&&touch.id===e.pointerId){
  if(!touch.moved&&e.type==='pointerup'){
   if(fishing.active)fishing.castOrReel()
   else if(kitchen.active())kitchen.interact()
   else beginBrush(e)
  }
  touch=null
 }
 finish()
}
canvas.onwheel=e=>{
 e.preventDefault()
 if(photos.active||fishing.active)return
 if(drawing.active&&!stretch.active)return drawing.wheel(e)
 radius=clamp(radius-Math.sign(e.deltaY)*.25,.25,2);updateBrush()
}
$('look').onclick=()=>{
 if(dialog.open)dialog.close()
 if(document.pointerLockElement)document.exitPointerLock()
 else canvas.requestPointerLock?.()?.catch(()=>{})
}
document.onpointerlockerror=()=>{$('hint').textContent='Hold L to look · WASD to fly'}
document.onpointerlockchange=()=>{
 finish();cursor.set(0,0);draw()
 $('look').textContent=document.pointerLockElement?'Esc · Release':'F · Mouse look'
}
$('home').onclick=()=>{dialog.close();home()}
$('unstick').onclick=()=>{
 dialog.close();resetInput();stretch.leave();advanceFall(true)
 const p=camera.position
 const point=clearLanding(p.x,p.z,originalLevel(p.x,p.z)-1,10)
 if(!point){notice('Try Back home or Undo');return}
 settlePlayer(point);mode();wake();draw()
 notice('Back on open ground')
}
$('done').onclick=()=>dialog.close()
$('journalOpen').onclick=()=>{dialog.close();showPanel(true)}
function showPanel(album){
 resetInput()
 if(document.pointerLockElement)document.exitPointerLock()
 $('kitchenPanel').hidden=true
 $('guide').hidden=album
 $('album').hidden=!album
 dialog.classList.toggle('album',album)
 if(album)photos.renderAlbum()
 dialog.showModal()
}
$('help').onclick=()=>showPanel(false)
$('new').onclick=()=>{
 if(!ready||!confirm('Replace this island, its sculpting, food, pets, wildlife photos and kitchen progress?'))return
 if(!db)return location.reload()
 const tx=db.transaction('world','readwrite')
 tx.objectStore('world').clear()
 tx.oncomplete=()=>{photos.clear();forage.clear();kitchen.clear();try{localStorage.removeItem(journalKey)}catch{};location.reload()}
}
// Sample the editable field directly so newly sculpted tunnels and ledges
// take effect immediately, independent of the render distance.
function solid(x,y,z){
 x*=4;y*=4;z*=4
 if(y<=floorY)return true
 if(x<low||z<low||x>=high-1||y>=H-1||z>=high-1)return false
 const i=index(Math.floor(x),Math.floor(y),Math.floor(z))
 // Remainder is negative west/north of zero; interpolation always needs [0,1).
 const u=x-Math.floor(x),v=y-Math.floor(y),w=z-Math.floor(z)
 const row=k=>valueAt(k)*(1-u)+valueAt(k+1)*u
 const plane=k=>row(k)*(1-v)+row(k+Y)*v
 return plane(i)*(1-w)+plane(i+Z)*w>0
}
const eye=1.55
// Rounded feet and head let the player slip past tapering rock and foliage.
let ducked=false,duckUntil=0
const footprint=[[.11,0],[-.11,0],[0,.11],[0,-.11]]
const viewHeight=()=>bodyY-(ducked?.58:0)
// Keep a small clear ball around the lens. The terrain's Surface Nets mesh
// rounds corners differently from the field used by the body collider.
// Only inspect triangles touching the current quarter-metre cell; reuse
// that shortlist across physics substeps and camera rotations.
const lensRadius=.045
const lensBlocked=(()=>{
 const point=new T.Vector3(),nearest=new T.Vector3(),tri=new T.Triangle()
 let cell=null,version=-1
 const nearby=[]
 function collect(x,y,z){
  nearby.length=0
  const minX=x/4-lensRadius,maxX=(x+1)/4+lensRadius
  const minY=y/4-lensRadius,maxY=(y+1)/4+lensRadius
  const minZ=z/4-lensRadius,maxZ=(z+1)/4+lensRadius
  // Edge ownership can put a face one sample outside its chunk.
  for(let u=(x-2)>>4;u<=(x+2)>>4;u++)
   for(let v=(y-2)>>4;v<=(y+2)>>4;v++)
    for(let w=(z-2)>>4;w<=(z+2)>>4;w++){
     const a=chunks.get(u+','+v+','+w)?.geometry.attributes.position.array
     if(!a)continue
     for(let i=0;i<a.length;i+=9){
      if(Math.min(a[i],a[i+3],a[i+6])>maxX||Math.max(a[i],a[i+3],a[i+6])<minX||
       Math.min(a[i+1],a[i+4],a[i+7])>maxY||Math.max(a[i+1],a[i+4],a[i+7])<minY||
       Math.min(a[i+2],a[i+5],a[i+8])>maxZ||Math.max(a[i+2],a[i+5],a[i+8])<minZ)continue
      nearby.push([a,i])
     }
    }
 }
 return (x,y,z)=>{
  if(solid(x,y,z))return true
  const u=Math.floor(x*4),v=Math.floor(y*4),w=Math.floor(z*4)
  const key=index(u,v,w)
  if(cell!==key||version!==meshVersion){
   collect(u,v,w);cell=key;version=meshVersion
  }
  point.set(x,y,z)
  for(const [a,i] of nearby){
   tri.a.fromArray(a,i);tri.b.fromArray(a,i+3);tri.c.fromArray(a,i+6)
   tri.closestPointToPoint(point,nearest)
   if(nearest.distanceToSquared(point)<lensRadius*lensRadius)return true
  }
  return false
 }
})()
// A low overhang can catch the smoothed camera after the body has already
// ducked. Shorten only the unsafe part of that smoothing offset.
function clearViewHeight(p){
 const goal=viewHeight()
 if(Math.abs(p.y-goal)<.002)return goal
 if(!lensBlocked(p.x,p.y,p.z))return p.y
 let clear=goal,blocked=p.y
 for(let n=0;n<7;n++){
  const mid=(clear+blocked)*.5
  if(lensBlocked(p.x,mid,p.z))blocked=mid
  else clear=mid
 }
 return clear
}
// Keep a short trail of actual grounded steps. If undo or a collapse
// embeds the player, prefer the side they came from, not the roof above.
const footsteps=[]
let stalled=0
function rememberStep(){
 if(!grounded||flying)return
 const p=camera.position,last=footsteps.at(-1)
 if(last&&Math.hypot(p.x-last.x,bodyY-last.y,p.z-last.z)<.19)return
 footsteps.push({x:p.x,y:bodyY,z:p.z,compact:ducked})
 if(footsteps.length>18)footsteps.shift()
}
function settlePlayer(point,compact=false){
 bodyY=point.y;ducked=compact;duckUntil=compact?.35:0
 camera.position.set(point.x,viewHeight(),point.z)
 flying=false;velocity=0;grounded=true;lastSpace=-Infinity
 footsteps.length=0;stalled=0;rememberStep()
}
function recoverPlayer(){
 if(drawing.active)return
 const p=camera.position
 if(!blocked(p.x,bodyY,p.z)){p.y=clearViewHeight(p);return}
 if(!ducked&&!blocked(p.x,bodyY,p.z,true)){
  ducked=true;duckUntil=.35;p.y=viewHeight();return
 }
 for(let i=footsteps.length-1;i>=0;i--){
  const step=footsteps[i]
  if(Math.hypot(step.x-p.x,step.y-bodyY,step.z-p.z)>2.5)break
  if(blocked(step.x,step.y,step.z,step.compact)||!blocked(step.x,step.y-.22,step.z,step.compact))continue
  settlePlayer(step,step.compact)
  notice('Stepped back to clear space')
  return
 }
 // No prior footing survives, e.g. the player restored a whole hill.
 while(bodyY<H/4+2&&blocked(p.x,bodyY,p.z))bodyY+=.125
 p.y=viewHeight();velocity=0
}
function originalLevel(x,z){
 const i=index(Math.round(x*4),0,Math.round(z*4))
 let y=0
 while(y<64&&baseSample(i+y*Y)[0]>0)y++
 return y/4+eye
}
// A freshly drawn ring can seal the spawn without changing its floor.
function hasExit(x,y,z){
 for(let n=0;n<12;n++){
  const dx=Math.cos(n*Math.PI/6),dz=Math.sin(n*Math.PI/6)
  let distance=.18
  while(distance<1.9&&!solid(x+dx*distance,y-eye+1.04,z+dz*distance))distance+=.125
  if(distance>=1.9)return true
 }
 return false
}
// Only on an explicit rescue or when choosing a new Walk spawn. Seek
// dry, supported ground with headroom and space for more than one step.
// Ordinary movement never calls this search to get past a wall.
function clearLanding(x,z,minimum,reach=3){
 let fallback=null
 for(const radius of [1.25,1.75,2.5,3,4,6,8,10]){
  if(radius>reach)break
  for(let n=0;n<12;n++){
   const angle=n*Math.PI/6
   const u=Math.round((x+Math.cos(angle)*radius)*4),v=Math.round((z+Math.sin(angle)*radius)*4)
   if(u<low+6||v<low+6||u>=high-6||v>=high-6)continue
   const i=index(u,0,v)
   let h=H-1
   while(h>=0&&valueAt(i+h*Y)<=0)h--
   const tx=u/4,tz=v/4,above=(h+1)/4+eye+.25
   if(above<minimum||above<sea+eye+.25||blocked(tx,above,tz,false))continue
   const upper=groundBetween(tx,tz,above-.62,above,false)
   if(upper<minimum||!solid(tx,upper-eye-.18,tz))continue
   let ways=0
   for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
    if([.35,.75].every(d=>!blocked(tx+d*dx,upper+.2,tz+d*dz,false)&&
       solid(tx+d*dx,upper-eye-.4,tz+d*dz)))ways++
   }
   if(ways<2||!hasExit(tx,upper,tz))continue
   const point=new T.Vector3(tx,upper,tz)
   if(upper<originalLevel(tx,tz)+1)return point
   fallback??=point
  }
 }
 return fallback
}
function blocked(x,y,z,compact=ducked){
 for(let n=0;n<=8;n++){
  const h=y-eye+n*(compact?.135:.21)
  if(solid(x,h,z))return true
  const taper=(n===0||n===8?.5:1)*(compact&&n>0?.78:1)
  for(const [dx,dz] of footprint){
   if(solid(x+dx*taper,h,z+dz*taper))return true
  }
 }
 return lensBlocked(x,y-(compact?.58:0),z)
}
// When a lip catches one shoulder, look just to either side for clearance.
// Move toward an opening at walking speed, never teleport across a wall.
function guideThrough(p,dir,dt){
 const length=Math.hypot(dir.x,dir.z)
 if(!length)return
 const x=dir.x/length,z=dir.z/length
 for(let n=1;n<=9;n++)for(const side of [1,-1]){
  const reach=n*.04*side
  const tx=p.x-z*reach,tz=p.z+x*reach
  if(blocked(tx,bodyY,tz))continue
  // The opening may have a raised sill as well as a low lintel. A
  // shoulder probe at foot height alone rejects every such opening.
  const nx=tx+x*.12,nz=tz+z*.12
  if(blocked(nx,bodyY,nz)&&(!grounded||solid(nx,bodyY-eye+1.06,nz)||
     blocked(nx,bodyY,nz,true)&&stepHeight(nx,nz,tx,tz,true)===null))continue
  const slide=side*Math.min(n*.04,dt*3)
  const nextX=p.x-z*slide,nextZ=p.z+x*slide
  if(!blocked(nextX,bodyY,nextZ)){
   p.x=nextX;p.z=nextZ;return
  }
 }
}
let bodyY=0
let flying=false,grounded=false,velocity=0,lastSpace=-Infinity,gravity=16
let moving=false,previousTime
function mode(){
 $('flight').textContent=flying?'Flying · Shift ↓':ducked?'Ducking':grounded?'Walking · Space jumps':'Airborne'
}
function wake(){
 if(!drawing.active&&!moving&&ready){moving=true;previousTime=performance.now();requestAnimationFrame(move)}
}
function jump(){
 const now=performance.now()
 if(now-lastSpace<340){
  flying=!flying;grounded=false;velocity=0;lastSpace=-Infinity
 }else{
  lastSpace=now
  if(grounded&&!flying&&(!metered()||stamina>=12)){velocity=6.5;grounded=false;spend(12)}
 }
 mode();wake()
}
// Keep collision height independent of eye smoothing. Resolve the smallest
// step that clears a slope instead of always adding a full step.
function groundBetween(x,z,low,high,compact=ducked){
 for(let i=0;i<7;i++){
  const mid=(low+high)*.5
  if(blocked(x,mid,z,compact))low=mid
  else high=mid
 }
 return high
}
// Scan upward in small increments so a low ceiling cannot be skipped.
function stepHeight(x,z,fromX,fromZ,compact){
 // Probe beyond the interpolated lip so a tall wall cannot be climbed
 // as a sequence of tiny steps across a single grid cell.
 const dx=Math.sign(x-fromX)*.24,dz=Math.sign(z-fromZ)*.24
 if(solid(x+dx*1.75,bodyY-eye+1.06,z+dz*1.75))return null
 for(let n=1;n<=10;n++){
  const y=bodyY+n*.1
  if(blocked(fromX,y,fromZ,compact))break
  if(!blocked(x,y,z,compact))return groundBetween(x,z,y-.1,y,compact)
 }
 return null
}
function stepUp(x,z,fromX,fromZ){
 const next=stepHeight(x,z,fromX,fromZ,ducked)
 if(next===null)return false
 bodyY=next
 return true
}
function physics(dt){
 const p=camera.position
 const dir=new T.Vector3(keys.has('d')-keys.has('a'),flying?keys.has(' ')-keys.has('shift'):0,keys.has('s')-keys.has('w'))
 dir.normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw)
 const sprint=!flying&&(keys.has('shift')||padSprint)&&(!metered()||!exhausted)&&!ducked
 dir.multiplyScalar(dt*(padId===null?1:.55)*(flying?(keys.has('e')?22:9):ducked?2.8:sprint?7:4.5))
 duckUntil=Math.max(0,duckUntil-dt)
 if(keys.has('c')&&!blocked(p.x,bodyY,p.z,true))ducked=true
 else if(ducked&&!duckUntil&&!blocked(p.x,bodyY,p.z,false))ducked=false
 const before=bodyY,startX=p.x,startZ=p.z
 for(const axis of ['x','z']){
  if(!dir[axis])continue
  const old=p[axis]
  p[axis]=clamp(old+dir[axis],low/4+.5,(high-1)/4-.5)
  if(blocked(p.x,bodyY,p.z)){
   const fromX=axis==='x'?old:p.x,fromZ=axis==='z'?old:p.z
   if(!ducked&&!blocked(p.x,bodyY,p.z,true)){
    ducked=true;duckUntil=.35
   }else if(!grounded||!stepUp(p.x,p.z,fromX,fromZ)){
    // A raised threshold under an overhang can require both motions.
    const standing=!ducked
    if(standing&&grounded)ducked=true
    if(standing&&grounded&&stepUp(p.x,p.z,fromX,fromZ))duckUntil=.35
    else {ducked=!standing;p[axis]=old}
   }
  }
 }
 if(p.x===startX&&p.z===startZ)guideThrough(p,dir,dt)
 if(sprint&&grounded&&Math.hypot(p.x-startX,p.z-startZ)>.0001)spend(16*dt)
 velocity=flying?0:Math.max(-13,velocity-gravity*dt)
 const dy=flying?dir.y:velocity*dt
 const follow=grounded&&!flying&&velocity<=0
 // A curved cavity can touch the shoulder for only a few millimetres.
 // Test the actual descent before the longer terrain-following probe;
 // a clear point 42 cm below does not guarantee the next step is clear.
 const below=bodyY+dy
 const lands=dy<0&&blocked(p.x,below,p.z)
 if(lands||follow&&blocked(p.x,bodyY-.42,p.z)){
  bodyY=groundBetween(p.x,p.z,lands?below:bodyY-.42,bodyY)
  grounded=!flying
  velocity=0
 }else if(dy>0&&blocked(p.x,bodyY+dy,p.z)){
  velocity=0
 }else{
  bodyY=Math.min(H/4+12,bodyY+dy)
  grounded=false
 }
 if(!grounded)p.y+=bodyY-before
 p.y+=(viewHeight()-p.y)*(1-Math.exp(-dt*14))
 p.y=clearViewHeight(p)
 rememberStep()
 if(grounded&&p.x===startX&&p.z===startZ&&(dir.x||dir.z)){
  if(stalled<1.2&&stalled+dt>=1.2&&bodyY<originalLevel(p.x,p.z)-1.25)
   notice('Stuck? Choose More → Get unstuck')
  stalled+=dt
 }else stalled=0
 if(bodyY<floorY/4)home()
}
function move(now){
 if(drawing.active){moving=false;return}
 // A frame timestamp can precede an edit that just woke physics. Still
 // check support once so a cut beneath the feet starts a fall immediately.
 let dt=clamp((now-previousTime)/1000,.001,.1)
 previousTime=now
 while(dt>0){physics(Math.min(.008,dt));dt-=.008}
 mode();meters();draw()
 if(camera.position.y!==viewHeight()||duckUntil>0||(!grounded&&!flying)||['w','a','s','d',' ','shift'].some(k=>keys.has(k)))requestAnimationFrame(move)
 else moving=false
}
$('gravity').onclick=()=>{
 gravity=gravity===16?6:gravity===6?26:16
 $('gravity').textContent='Gravity · '+(gravity===16?'Normal':gravity===6?'Low':'High')
}
onkeydown=e=>{
 if(dialog.open||e.repeat||!ready)return
 const k=e.key.toLowerCase()
 if(k==='p'){photos.toggle();return}
 if(k==='j'){showPanel(true);return}
 if(photos.active){
  if(k==='enter'){e.preventDefault();photos.capture();return}
  if(k==='escape'&&!document.pointerLockElement){photos.toggle();return}
  if(!['w','a','s','d','f','h','c','e',' ','shift'].includes(k))return
 }
 if(fishing.active){
  if(k==='escape'){fishing.leave();draw();return}
  if(k==='enter'||k===' '){e.preventDefault();fishing.castOrReel();return}
  if(k==='h')fishing.leave()
  else if(!['w','a','s','d','l','f','v','c','shift'].includes(k))return
 }
 if(k==='e'&&kitchen.active()){e.preventDefault();kitchen.interact();return}
 if(k==='v'){stretch.toggle();return}
 if(k==='escape'&&stretch.active){stretch.cancel();return}
 if(k==='g'&&!stretch.active){eatNearby();return}
 if(k==='x'&&!stretch.active&&!drawing.active){forage.pick();return}
 if(k==='t'&&!stretch.active&&!drawing.active){forage.feed();return}
 if(drawing.active&&k===' '){e.preventDefault();keys.add(k);return}
 if(drawing.active&&!['alt','z','h'].includes(k)&&!/^[1-8]$/.test(k))return
 if(k===' '||k==='alt'||k==='z')e.preventDefault()
 keys.add(k)
 if(k===' ')jump()
 wake()
 if(k==='f')$('look').click()
 if(k==='h')home()
 if(k==='b')$('axis').click()
 if(k==='r')$('shape').click()
 if(k==='z')$('undo').click()
 if(/^[1-8]$/.test(k))$(names[+k-1]).click()
 if(k==='alt')draw()
}
onkeyup=e=>{keys.delete(e.key.toLowerCase());if(e.key.toLowerCase()==='c')wake();draw()}
const pad=$('pad')
let padId=null,padSprint=false
function stopPad(){
 if(padId===null)return
 padId=null;padSprint=false
 pad.firstElementChild.style.transform=''
 for(const k of ['w','a','s','d'])keys.delete(k)
}
pad.onpointerdown=e=>{
 if(padId!==null)return
 padId=e.pointerId;pad.setPointerCapture(padId);pad.onpointermove(e)
}
pad.onpointermove=e=>{
 if(e.pointerId!==padId)return
 const box=pad.getBoundingClientRect()
 const dx=e.clientX-box.left-box.width/2,dy=e.clientY-box.top-box.height/2
 const travel=Math.hypot(dx,dy)
 padSprint=travel>=box.width*.44
 const f=26/Math.max(26,travel)
 pad.firstElementChild.style.transform='translate('+dx*f+'px,'+dy*f+'px)'
 for(const [key,delta] of [['w',-dy],['s',dy],['a',-dx],['d',dx]]){
  if(delta>8)keys.add(key)
  else keys.delete(key)
 }
 wake()
}
pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
 if(e.pointerId===padId)stopPad()
}
function resetInput(keepFishing=false){
 stopPad();keys.clear();aimStart=touch=null;drawing.release();photos.cancel()
 if(keepFishing!==true)fishing.leave()
 finish();updateSelection();clearNotice()
}
onblur=resetInput
onpagehide=()=>{resetInput();advanceFall(true)}
onresize=()=>{
 drawing.release();drawing.resize()
 renderer.setPixelRatio(Math.min(1,1440/innerWidth))
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight
 // Keep the entrance in view on narrow portrait screens.
 camera.fov=70+clamp(1-camera.aspect,0,.6)*36
 // All four near-plane corners must stay inside the clear ball, even
 // when a phone is rotated or a wide monitor increases horizontal FOV.
 const tangent=Math.tan(camera.fov*Math.PI/360)
 camera.near=Math.min(.035,(lensRadius-.005)/Math.hypot(1,tangent,camera.aspect*tangent))
 camera.updateProjectionMatrix();draw()
}
onresize();updateBrush();start()
