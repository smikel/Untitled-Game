const T=THREE,$=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),dialog=document.querySelector('dialog')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.035,110)
scene.background=new T.Color(0x9cdfea)
scene.fog=new T.Fog(0x9cdfea,9,21)
const sun=new T.DirectionalLight(0xffe4be,2.15)
sun.position.set(5,9,4)
scene.add(sun,new T.HemisphereLight(0xfffcee,0xc2c7ee,1.8))
const water=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshBasicMaterial({color:0x44bbce,transparent:true,opacity:.72,side:T.DoubleSide}))
water.rotation.x=-Math.PI/2;water.position.set(64,3.7,64);scene.add(water)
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
   for(let y=0;y<H/16;y++){
    const key=[x,y,z].join(',')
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
 const x=i%N,y=Math.floor(i/Y)%H,z=Math.floor(i/Z)
 const key=[x>>4,y>>4,z>>4].join(',')
 if(!changed.has(key))changed.set(key,new Map())
 const edits=changed.get(key)
 if(density[i]===initial[i]&&kind[i]===original[i])edits.delete(i)
 else edits.set(i,(((x&15)|((y&15)<<4)|((z&15)<<8))<<12)|((density[i]&255)<<4)|kind[i])
 pending.add(key)
 // Affected edges may be owned by a neighbouring chunk.
 for(let a=(x-1)>>4;a<=(x+1)>>4;a++)
  for(let b=(y-1)>>4;b<=(y+1)>>4;b++)
   for(let c=(z-1)>>4;c<=(z+1)>>4;c++)dirty.add([a,b,c].join(','))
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
 generate(seed);initial=density.slice();original=kind.slice()
 for(const [[x,y,z],record] of records)for(const packed of record){
  const i=index(x*16+((packed>>>12)&15),y*16+((packed>>>16)&15),z*16+((packed>>>20)&15))
  density[i]=(packed>>>4)&255;kind[i]=packed&15;storeChange(i)
 }
 pending.clear()
 try{
  const recovery=JSON.parse(localStorage.getItem(journalKey))
  if(recovery?.seed===seed){
   for(const [key,entries] of recovery.edits){
    for(const i of changed.get(key)?.keys()||[]){
     density[i]=initial[i];kind[i]=original[i]
    }
    changed.set(key,new Map());pending.add(key)
    for(const [i,packed] of entries){
     density[i]=(packed>>>4)&255;kind[i]=packed&15;storeChange(i)
    }
   }
  }
 }catch{}
 dirty.clear()

 ready=true;save();home()
}
const names=['Grass','Earth','Stone','Sand','Pine','Wood','Gold','Lilac']
const shapes=['Sphere','Cube','Cylinder']
let material=3,shape=0,radius=1,button=null,yaw=0,pitch=0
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
 while(camera.position.y>3&&!blocked(64,camera.position.y-.025,70))camera.position.y-=.025
 flying=false;velocity=0;grounded=true;lastSpace=-Infinity;mode();wake()
 yaw=.08;pitch=-.32
 camera.rotation.set(pitch,yaw,0,'YXZ');cursor.set(0,0);draw()
}
function change(i,d,m){
 if(d===density[i]&&m===kind[i])return
 if(!stroke.has(i))stroke.set(i,[density[i],kind[i]])
 density[i]=d;kind[i]=m;storeChange(i)
}
function sculpt(){
 if(!ready||button===null||!brush.visible)return
 const [a,b,c]=brush.position.clone().multiplyScalar(4).toArray(),r=radius*4
 const smooth=keys.has('q'),source=density,averages=[]
 for(let z=Math.max(2,Math.floor(c-r-1));z<=Math.min(N-3,c+r+1);z++)
  for(let y=Math.max(2,Math.floor(b-r-1));y<=Math.min(H-3,b+r+1);y++)
   for(let x=Math.max(2,Math.floor(a-r-1));x<=Math.min(N-3,a+r+1);x++){
    const u=x-a,v=y-b,w=z-c
    const dist=shape===0?Math.hypot(u,v,w):shape===1?Math.max(Math.abs(u),Math.abs(v),Math.abs(w)):Math.max(Math.hypot(u,w),Math.abs(v))
    const i=index(x,y,z),old=source[i]
    if(smooth){
     if(dist>r)continue
     const mean=offset.reduce((sum,k)=>sum+source[i+k]+source[i-k],0)/6
     averages.push([i,Math.round(mean),kind[i]])
    }else{
     const add=button===2
     // Limit the growth per pulse even with a two-metre brush.
     if(add&&Math.hypot(x/4-camera.position.x,z/4-camera.position.z)<.55&&
        y/4>camera.position.y-eye-.1&&y/4<camera.position.y+.55)continue
     const d=add?Math.max(old,Math.min(old+24,encode(r-dist))):Math.min(old,encode(dist-r))
     change(i,d,add&&d>0&&d>old?material:kind[i])
    }
   }
 for(const edit of averages)change(...edit)
 if(dirty.size){
  dirty.forEach(key=>{if(loaded.has(key))rebuild(key)});dirty.clear();status('Sculpting…');draw();wake()
 }
}
let timer
function finish(){
 clearInterval(timer);button=null
 if(stroke.size){
  undo.push(new Map(stroke));stroke.clear()
  if(undo.length>24)undo.shift()
  save();draw()
 }
}
$('undo').onclick=()=>{
 finish()
 const last=undo.pop()
 if(!last)return
 for(const [i,[d,m]] of last){density[i]=d;kind[i]=m;storeChange(i)}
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
 finish();locate(e);target();button=e.button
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
 if(x<0||y<0||z<0||x>=N-1||y>=H-1||z>=N-1)return false
 const i=index(Math.floor(x),Math.floor(y),Math.floor(z))
 const u=x%1,v=y%1,w=z%1
 const row=k=>density[k]*(1-u)+density[k+1]*u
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
function physics(dt){
 const p=camera.position
 const dir=new T.Vector3(keys.has('d')-keys.has('a'),flying?keys.has(' ')-keys.has('shift'):0,keys.has('s')-keys.has('w'))
 dir.normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw)
 dir.multiplyScalar(dt*(flying?8:4.5))
 for(const axis of ['x','z']){
  if(!dir[axis])continue
  const old=p[axis]
  p[axis]=clamp(old+dir[axis],.5,N/4-.5)
  if(blocked(p.x,p.y,p.z)){
   if(grounded&&!blocked(p.x,p.y+.3,p.z))p.y+=.3
   else p[axis]=old
  }
 }
 velocity=flying?0:Math.max(-13,velocity-gravity*dt)
 const dy=flying?dir.y:velocity*dt
 if(blocked(p.x,p.y+dy,p.z)){
  grounded=!flying&&dy<0
  velocity=0
 }else{
  p.y=Math.min(27,p.y+dy)
  grounded=false
 }
 if(p.y<1)home()
}
function move(now){
 let dt=Math.min(.1,(now-previousTime)/1000)
 previousTime=now
 while(dt>0){physics(Math.min(.008,dt));dt-=.008}
 mode();draw()
 if((!grounded&&!flying)||['w','a','s','d',' ','shift'].some(k=>keys.has(k)))requestAnimationFrame(move)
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
 if(k==='r')$('shape').click()
 if(k==='z')$('undo').click()
 if(/^[1-8]$/.test(k))$(names[+k-1]).click()
 if(k==='alt')draw()
}
onkeyup=e=>{keys.delete(e.key.toLowerCase());draw()}
onblur=()=>{keys.clear();finish()}
onpagehide=finish
onresize=()=>{
 renderer.setPixelRatio(Math.min(1,1440/innerWidth))
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();draw()
}
onresize();updateBrush();start()
