const T=THREE,$=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),dialog=document.querySelector('dialog')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.035,110)
scene.background=new T.Color(0x9cdfea)
scene.fog=new T.Fog(0x9cdfea,9,21)
const sun=new T.DirectionalLight(0xffe4be,2.15)
sun.position.set(5,9,4)
scene.add(sun,new T.HemisphereLight(0xfffcee,0xc2c7ee,1.8))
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
  const i=index(Math.min(x,N-1),14,Math.min(z,N-1))
  return [x/4,z/4,density[i]*.2+density[i+Y]*.8]
 }
 for(let z=0;z<N;z+=4)for(let x=0;x<N;x+=4){
  const a=point(x,z),b=point(x+4,z),c=point(x+4,z+4),d=point(x,z+4)
  clip([a,b,c]);clip([a,c,d])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 const water=new T.Mesh(g,new T.MeshBasicMaterial({color:0x44bbce,transparent:true,opacity:.72,side:T.DoubleSide}))
 scene.add(water)
 return water
}
let ocean
const terrainMat=new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide})
const rgb=palette.map(c=>new T.Color(c).toArray())
const chunks=new Map(),dirty=new Set()
function rebuild(key){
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
 chunks.set(key,mesh);scene.add(mesh)
}
// Keep only a moving disc of nearby chunk meshes in GPU memory.
const loaded=new Set()
let region=''
function stream(){
 const cx=Math.floor(camera.position.x/4),cz=Math.floor(camera.position.z/4)
 if(region===cx+','+cz)return
 region=cx+','+cz
 const keep=new Set()
 for(let x=Math.max(0,cx-6);x<=Math.min(N/16-1,cx+6);x++)
  for(let z=Math.max(0,cz-6);z<=Math.min(N/16-1,cz+6);z++){
   if(Math.hypot(x-cx,z-cz)>6.6)continue
   for(let y=floorY/16;y<H/16;y++){
    const key=[x,y,z].join(',')
    if(y<0&&!deepChunks.has(key))continue
    keep.add(key)
    if(!loaded.has(key)){loaded.add(key);rebuild(key)}
   }
  }
 for(const key of loaded)if(!keep.has(key)){
  const m=chunks.get(key)
  if(m){scene.remove(m);m.geometry.dispose();chunks.delete(key)}
  loaded.delete(key)
 }
}
let revision=0
const uncommitted=new Set()
const journalKey="vale-v2-uncommitted"
let db,seed,initial,original,ready=false
const changed=new Map(),pending=new Set(),undo=[],stroke=new Map()
function status(text){$('saved').textContent='Island '+seed+' · '+text}
function storeChange(i){
 const y=Math.floor(i/Y),local=i-y*Y,x=local%N,z=Math.floor(local/Z)
 const key=[x>>4,y>>4,z>>4].join(',')
 if(!changed.has(key))changed.set(key,new Map())
 const edits=changed.get(key)
 if(i<0?!deep.has(i):density[i]===initial[i]&&kind[i]===original[i])edits.delete(i)
 else edits.set(i,(((x&15)|((y&15)<<4)|((z&15)<<8))<<12)|((valueAt(i)&255)<<4)|materialAt(i))
 pending.add(key)
 // Affected edges may be owned by a neighbouring chunk.
 for(let a=(x-1)>>4;a<=(x+1)>>4;a++)
  for(let b=(y-1)>>4;b<=(y+1)>>4;b++)
   for(let c=(z-1)>>4;c<=(z+1)>>4;c++){
    const id=[a,b,c].join(',')
    dirty.add(id)
    if(b<0&&!deepChunks.has(id)){deepChunks.add(id);region=''}
   }
}
function save(){
 if(!db)return status('Session only')
 // Keep a short-lived recovery record until the asynchronous write commits.
 const id=++revision
 try{
  for(const key of pending)uncommitted.add(key)
  if(uncommitted.size){
   localStorage.setItem(journalKey,JSON.stringify({seed,edits:[...uncommitted].map(key=>[key,[...(changed.get(key)||[])]])}))
  }
 }catch{}
 const tx=db.transaction('world','readwrite'),store=tx.objectStore('world')
 const batch=[...pending]
 pending.clear()
 store.put(seed,'seed')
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
    if(c){if(c.key==='seed')seed=c.value;else records.push([c.key.split(',').map(Number),c.value]);c.continue()}
   }
   tx.oncomplete=resolve;tx.onabort=reject
  })
 }catch{db=null}
 seed??=Math.floor(Math.random()*99999)+1
 generate(seed);ocean=coastline();initial=density.slice();original=kind.slice()
 for(const [[x,y,z],record] of records)for(const packed of record){
  const i=index(x*16+((packed>>>12)&15),y*16+((packed>>>16)&15),z*16+((packed>>>20)&15))
  writeSample(i,(packed<<20)>>24,packed&15);storeChange(i)
 }
 pending.clear()
 try{
  const recovery=JSON.parse(localStorage.getItem(journalKey))
  if(recovery?.seed===seed){
   for(const [key,entries] of recovery.edits){
    for(const i of changed.get(key)?.keys()||[]){
     writeSample(i,initial[i]??127,original[i]??2)
    }
    changed.set(key,new Map());pending.add(key)
    for(const [i,packed] of entries){
     writeSample(i,(packed<<20)>>24,packed&15);storeChange(i)
    }
   }
  }
 }catch{}
 dirty.clear()

 ready=true;save();home();startWildlife()
}
const names=['Grass','Earth','Stone','Sand','Pine','Wood','Gold','Lilac']
const shapes=['Sphere','Cube','Cylinder']
let material=3,shape=0,radius=1,button=null,yaw=0,pitch=0
let vertical=true,column=null
$('axis').onclick=()=>{
 finish()
 vertical=!vertical
 $('axis').textContent=vertical?'↑ Vertical':'Surface'
 $('hint').textContent=vertical?'Hold right to grow straight up · B switches mode':'Right adds at cursor · B switches mode'
}
const keys=new Set(),cursor=new T.Vector2(),ray=new T.Raycaster()
const brush=new T.Mesh(undefined,new T.MeshBasicMaterial({transparent:true,opacity:.55,depthWrite:false}))
scene.add(brush)
function updateBrush(){
 brush.geometry.dispose()
 brush.geometry=[()=>new T.IcosahedronGeometry(1,1),()=>new T.BoxGeometry(2,2,2),()=>new T.CylinderGeometry(1,1,2,16)][shape]()
 brush.scale.setScalar(radius)
 brush.material.color.set(palette[material])
 $('shape').textContent=shapes[shape]
 $('radius').textContent=radius+' m'
 names.forEach((n,i)=>$(n).classList.toggle('active',i===material))
 draw()
}
names.forEach((n,i)=>{
 const b=document.createElement('button')
 b.id=n;b.innerHTML='<i style="--color:'+palette[i]+'"></i>'+(i+1)+' '+n
 b.onclick=()=>{material=i;updateBrush()}
 $('shape').before(b)
})
$('radius').onclick=()=>{radius=radius>=2?.5:radius+.25;updateBrush()}
$('shape').onclick=()=>{shape=(shape+1)%3;updateBrush()}
function target(){
 camera.updateMatrixWorld()
 if(column){
  brush.visible=true
  brush.position.copy(column.tip)
  return
 }
 ray.setFromCamera(cursor,camera)
 ray.far=15
 const hit=ray.intersectObjects([...chunks.values()],false)[0]
 brush.visible=!!hit
 if(!hit)return
 brush.position.copy(hit.point)
 if(keys.has('alt'))brush.position.multiplyScalar(2).round().multiplyScalar(.5)
}
function draw(){
 if(!ready)return
 stream();target()
 for(const m of chunks.values()){
  const sphere=m.geometry.boundingSphere
  m.visible=camera.position.distanceTo(sphere.center)<19+sphere.radius
 }
 $('aim').style.display=document.pointerLockElement?'block':'none'
 $('undo').disabled=!undo.length
 renderer.render(scene,camera)
}
function home(){
 camera.position.set(64,15,70)
 while(camera.position.y<18&&blocked(64,camera.position.y,70))camera.position.y+=.25
 while(camera.position.y>floorY/4+eye&&!blocked(64,camera.position.y-.025,70))camera.position.y-=.025
 bodyY=camera.position.y;flying=false;velocity=0;grounded=true;lastSpace=-Infinity;mode();wake()
 yaw=.08;pitch=-.32
 camera.rotation.set(pitch,yaw,0,'YXZ');cursor.set(0,0);draw()
}
function change(i,d,m){
 if(d===valueAt(i)&&m===materialAt(i))return
 if(!stroke.has(i))stroke.set(i,[valueAt(i),materialAt(i)])
 writeSample(i,d,m);storeChange(i)
}
function sculpt(){
 if(!ready||button===null||!brush.visible)return
 if(column){
  if(column.tip.y>=(H-3)/4)return
  column.tip.y=Math.min((H-3)/4,column.tip.y+.25)
  brush.position.copy(column.tip)
 }
 const [a,b,c]=brush.position.clone().multiplyScalar(4).toArray(),r=radius*4
 const smooth=keys.has('q'),averages=[]
 for(let z=Math.max(2,Math.floor(c-r-1));z<=Math.min(N-3,c+r+1);z++)
  for(let y=Math.max(floorY+2,Math.floor((column?column.bottom:b)-r-1));y<=Math.min(H-3,b+r+1);y++)
   for(let x=Math.max(2,Math.floor(a-r-1));x<=Math.min(N-3,a+r+1);x++){
    const u=x-a,v=column?y-clamp(y,column.bottom,b):y-b,w=z-c
    const dist=shape===0?Math.hypot(u,v,w):shape===1?Math.max(Math.abs(u),Math.abs(v),Math.abs(w)):Math.max(Math.hypot(u,w),Math.abs(v))
    const i=index(x,y,z),old=valueAt(i)
    if(smooth){
     if(dist>r)continue
     const mean=offset.reduce((sum,k)=>sum+valueAt(i+k)+valueAt(i-k),0)/6
     averages.push([i,Math.round(mean),materialAt(i)])
    }else{
     const add=button===2
     // Limit the growth per pulse even with a two-metre brush.
     if(add&&Math.hypot(x/4-camera.position.x,z/4-camera.position.z)<.55&&
        y/4>camera.position.y-eye-.1&&y/4<camera.position.y+.55)continue
     // Limit the first stamp to a shallow cap. Each pulse lifts the same
     // footprint, independent of which face the cursor now intersects.
     const fill=column?encode(Math.min(r-dist,b-y)):Math.min(old+24,encode(r-dist))
     const d=add?Math.max(old,fill):Math.min(old,encode(dist-r))
     change(i,d,add&&d>0&&d>old?material:materialAt(i))
    }
   }
 for(const edit of averages)change(...edit)
 if(dirty.size){
  dirty.forEach(key=>{if(loaded.has(key))rebuild(key)});dirty.clear();status('Sculpting…');draw();wake()
 }
}
let timer
function finish(){
 clearInterval(timer);button=null;column=null
 if(falling)return advanceFall(true)
 if(stroke.size)settle()
}
function commitStroke(){
 if(stroke.size){
  undo.push(new Map(stroke));stroke.clear()
  if(undo.length>24)undo.shift()
  save();draw()
 }
}
$('undo').onclick=()=>{
 finish();advanceFall(true)
 const last=undo.pop()
 if(!last)return
 for(const [i,[d,m]] of last){writeSample(i,d,m);storeChange(i)}
 dirty.forEach(key=>{if(loaded.has(key))rebuild(key)});dirty.clear();save();draw();wake()
}
function locate(e){
 if(document.pointerLockElement)cursor.set(0,0)
 else cursor.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 e.preventDefault()
 if(!ready)return
 if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId)
 if(e.button!==0&&e.button!==2)return
 finish();advanceFall(true);locate(e);target();button=e.button
 if(button===2&&vertical&&!keys.has('q')&&brush.visible){
  column={tip:brush.position.clone(),bottom:brush.position.y*4}
 }
 sculpt();timer=setTimeout(()=>{sculpt();timer=setInterval(sculpt,210)},420)
}
canvas.onpointermove=e=>{
 if(document.pointerLockElement||keys.has('l')||e.buttons&4){
  yaw-=e.movementX*.003;pitch=clamp(pitch-e.movementY*.003,-1.55,1.55)
  camera.rotation.set(pitch,yaw,0,'YXZ')
 }
 locate(e);draw()
}
onpointerup=onpointercancel=finish
canvas.onwheel=e=>{e.preventDefault();radius=clamp(radius-Math.sign(e.deltaY)*.25,.25,2);updateBrush()}
$('look').onclick=()=>{
 if(document.pointerLockElement)document.exitPointerLock()
 else canvas.requestPointerLock?.()?.catch(()=>{})
}
document.onpointerlockerror=()=>{$('hint').textContent='Hold L to look · WASD to fly'}
document.onpointerlockchange=()=>{
 finish();cursor.set(0,0);draw()
 $('look').textContent=document.pointerLockElement?'Esc · Release':'F · Mouse look'
}
$('home').onclick=home
$('help').onclick=()=>{keys.clear();finish();dialog.showModal()}
$('new').onclick=()=>{
 if(!ready||!confirm('Replace this island and all its sculpting changes?'))return
 if(!db)return location.reload()
 const tx=db.transaction('world','readwrite')
 tx.objectStore('world').clear()
 tx.oncomplete=()=>{try{localStorage.removeItem(journalKey)}catch{};location.reload()}
}
// Sample the editable field directly so newly sculpted tunnels and ledges
// take effect immediately, independent of the render distance.
function solid(x,y,z){
 x*=4;y*=4;z*=4
 if(y<=floorY)return true
 if(x<0||z<0||x>=N-1||y>=H-1||z>=N-1)return false
 const i=index(Math.floor(x),Math.floor(y),Math.floor(z))
 const u=x%1,v=y-Math.floor(y),w=z%1
 const row=k=>valueAt(k)*(1-u)+valueAt(k+1)*u
 const plane=k=>row(k)*(1-v)+row(k+Y)*v
 return plane(i)*(1-w)+plane(i+Z)*w>0
}
const eye=1.55
function blocked(x,y,z){
 for(const [dx,dz] of [[0,0],[.2,0],[-.2,0],[0,.2],[0,-.2]]){
  for(let h=0;h<=1.76;h+=.22)if(solid(x+dx,y-eye+h,z+dz))return true
 }
 return false
}
let bodyY=0
let flying=false,grounded=false,velocity=0,lastSpace=-Infinity,gravity=16
let moving=false,previousTime
function mode(){
 $('flight').textContent=flying?'Flying · Shift ↓':grounded?'Walking · Space jumps':'Airborne'
}
function wake(){
 if(!moving&&ready){moving=true;previousTime=performance.now();requestAnimationFrame(move)}
}
function jump(){
 const now=performance.now()
 if(now-lastSpace<340){
  flying=!flying;grounded=false;velocity=0;lastSpace=-Infinity
 }else{
  lastSpace=now
  if(grounded&&!flying){velocity=6.5;grounded=false}
 }
 mode();wake()
}
// Keep collision height independent of eye smoothing. Resolve the smallest
// step that clears a slope instead of always adding a full step.
function groundBetween(x,z,low,high){
 for(let i=0;i<7;i++){
  const mid=(low+high)*.5
  if(blocked(x,mid,z))low=mid
  else high=mid
 }
 return high
}
// Scan upward in small increments so a low ceiling cannot be skipped.
function stepUp(x,z,fromX,fromZ){
 // Probe beyond the interpolated lip so a tall wall cannot be climbed
 // as a sequence of tiny steps across a single grid cell.
 const dx=Math.sign(x-fromX)*.24,dz=Math.sign(z-fromZ)*.24
 if(solid(x+dx*1.75,bodyY-eye+.82,z+dz*1.75))return false
 for(let n=1;n<=8;n++){
  const y=bodyY+n*.1
  if(blocked(fromX,y,fromZ))break
  if(!blocked(x,y,z)){
   bodyY=groundBetween(x,z,y-.1,y)
   return true
  }
 }
 return false
}
function physics(dt){
 const p=camera.position
 const dir=new T.Vector3(keys.has('d')-keys.has('a'),flying?keys.has(' ')-keys.has('shift'):0,keys.has('s')-keys.has('w'))
 dir.normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw)
 dir.multiplyScalar(dt*(flying?8:4.5))
 const before=bodyY
 for(const axis of ['x','z']){
  if(!dir[axis])continue
  const old=p[axis]
  p[axis]=clamp(old+dir[axis],.5,(N-1)/4-.5)
  if(blocked(p.x,bodyY,p.z)){
   const climbed=grounded&&stepUp(p.x,p.z,axis==='x'?old:p.x,axis==='z'?old:p.z)
   if(!climbed)p[axis]=old
  }
 }
 velocity=flying?0:Math.max(-13,velocity-gravity*dt)
 const dy=flying?dir.y:velocity*dt
 const follow=grounded&&!flying&&velocity<=0
 const below=bodyY+(follow?-.42:dy)
 if((follow||dy<0)&&blocked(p.x,below,p.z)){
  bodyY=groundBetween(p.x,p.z,below,bodyY)
  grounded=!flying
  velocity=0
 }else if(dy>0&&blocked(p.x,bodyY+dy,p.z)){
  velocity=0
 }else{
  bodyY=Math.min(27,bodyY+dy)
  grounded=false
 }
 if(!grounded)p.y+=bodyY-before
 p.y+=(bodyY-p.y)*(1-Math.exp(-dt*14))
 if(Math.abs(p.y-bodyY)<.002)p.y=bodyY
 if(bodyY<floorY/4)home()
}
function move(now){
 let dt=Math.min(.1,(now-previousTime)/1000)
 previousTime=now
 while(dt>0){physics(Math.min(.008,dt));dt-=.008}
 mode();draw()
 if(camera.position.y!==bodyY||(!grounded&&!flying)||['w','a','s','d',' ','shift'].some(k=>keys.has(k)))requestAnimationFrame(move)
 else moving=false
}
$('gravity').onclick=()=>{
 gravity=gravity===16?6:gravity===6?26:16
 $('gravity').textContent='Gravity · '+(gravity===16?'Normal':gravity===6?'Low':'High')
}
onkeydown=e=>{
 if(dialog.open||e.repeat||!ready)return
 const k=e.key.toLowerCase()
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
onkeyup=e=>{keys.delete(e.key.toLowerCase());draw()}
onblur=()=>{keys.clear();finish()}
onpagehide=()=>{finish();advanceFall(true)}
onresize=()=>{
 renderer.setPixelRatio(Math.min(1,1440/innerWidth))
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();draw()
}
onresize();updateBrush();start()
