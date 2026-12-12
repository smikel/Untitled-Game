const T=THREE,$=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),dialog=document.querySelector('dialog')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.035,110)
scene.background=new T.Color(0x9cdfea)
scene.fog=new T.Fog(0x9cdfea,12,36)
const sun=new T.DirectionalLight(0xffe4be,2.15)
sun.position.set(5,9,4)
scene.add(sun,new T.HemisphereLight(0xfffcee,0xc2c7ee,1.8))
const water=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshBasicMaterial({color:0x44bbce,transparent:true,opacity:.72,side:T.DoubleSide}))
water.rotation.x=-Math.PI/2;water.position.set(16,3.7,16);scene.add(water)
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
let db,seed,initial,original,ready=false
const changed=new Map(),pending=new Set(),undo=[],stroke=new Map()
function status(text){$('saved').textContent='Island '+seed+' · '+text}
function storeChange(i){
 const x=i%N,y=Math.floor(i/Y)%H,z=Math.floor(i/Z)
 const key=[x>>4,y>>4,z>>4].join(',')
 if(!changed.has(key))changed.set(key,new Map())
 const edits=changed.get(key)
 if(density[i]===initial[i]&&kind[i]===original[i])edits.delete(i)
 else edits.set(i,(i<<12)|((density[i]&255)<<4)|kind[i])
 pending.add(key)
 // Affected edges may be owned by a neighbouring chunk.
 for(let a=(x-1)>>4;a<=(x+1)>>4;a++)
  for(let b=(y-1)>>4;b<=(y+1)>>4;b++)
   for(let c=(z-1)>>4;c<=(z+1)>>4;c++)dirty.add([a,b,c].join(','))
}
function save(){
 if(!db)return status('Session only')
 const tx=db.transaction('world','readwrite'),store=tx.objectStore('world')
 const batch=[...pending]
 pending.clear()
 store.put(seed,'seed')
 for(const key of batch){
  const edits=changed.get(key)
  if(edits.size)store.put(Uint32Array.from(edits.values()),key)
  else store.delete(key)
 }
 tx.oncomplete=()=>{if(!pending.size)status('Saved locally')}
 tx.onabort=()=>{batch.forEach(k=>pending.add(k));status('Save failed')}
}
async function start(){
 const records=[]
 try{
  db=await new Promise((resolve,reject)=>{
   const request=indexedDB.open('vale-matter-v1',1)
   request.onupgradeneeded=()=>request.result.createObjectStore('world')
   request.onsuccess=()=>resolve(request.result)
   request.onerror=reject
  })
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('world')
   const req=tx.objectStore('world').openCursor()
   req.onsuccess=()=>{
    const c=req.result
    if(c){if(c.key==='seed')seed=c.value;else records.push(c.value);c.continue()}
   }
   tx.oncomplete=resolve;tx.onabort=reject
  })
 }catch{db=null}
 seed??=Math.floor(Math.random()*99999)+1
 generate(seed);initial=density.slice();original=kind.slice()
 for(const record of records)for(const packed of record){
  const i=packed>>>12
  density[i]=(packed>>>4)&255;kind[i]=packed&15;storeChange(i)
 }
 pending.clear();dirty.clear()
 for(let x=0;x<8;x++)for(let y=0;y<4;y++)for(let z=0;z<8;z++)rebuild([x,y,z].join(','))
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
 const hit=ray.intersectObjects([...chunks.values()],false)[0]
 brush.visible=!!hit
 if(!hit)return
 brush.position.copy(hit.point)
 if(keys.has('alt'))brush.position.multiplyScalar(2).round().multiplyScalar(.5)
}
function draw(){
 if(!ready)return
 target()
 $('aim').style.display=document.pointerLockElement?'block':'none'
 $('undo').disabled=!undo.length
 renderer.render(scene,camera)
}
function home(){
 camera.position.set(16,8.8,23)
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
 const smooth=keys.has('shift'),source=smooth?density.slice():density
 for(let z=Math.max(2,Math.floor(c-r-1));z<=Math.min(N-3,c+r+1);z++)
  for(let y=Math.max(2,Math.floor(b-r-1));y<=Math.min(H-3,b+r+1);y++)
   for(let x=Math.max(2,Math.floor(a-r-1));x<=Math.min(N-3,a+r+1);x++){
    const u=x-a,v=y-b,w=z-c
    const dist=shape===0?Math.hypot(u,v,w):shape===1?Math.max(Math.abs(u),Math.abs(v),Math.abs(w)):Math.max(Math.hypot(u,w),Math.abs(v))
    const i=index(x,y,z),old=source[i]
    if(smooth){
     if(dist>r)continue
     const mean=offset.reduce((sum,k)=>sum+source[i+k]+source[i-k],0)/6
     change(i,Math.round(mean),kind[i])
    }else{
     const add=button===2
     const d=add?Math.max(old,encode(r-dist)):Math.min(old,encode(dist-r))
     change(i,d,add&&d>0&&d>old?material:kind[i])
    }
   }
 if(dirty.size){
  dirty.forEach(rebuild);dirty.clear();status('Sculpting…');draw()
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
 dirty.forEach(rebuild);dirty.clear();save();draw()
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
 sculpt();timer=setInterval(sculpt,120)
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
 tx.oncomplete=()=>location.reload()
}
let moving=false,then
function move(now){
 const dir=new T.Vector3(keys.has('d')-keys.has('a'),keys.has(' ')-keys.has('e'),keys.has('s')-keys.has('w'))
 if(!dir.lengthSq()){moving=false;return}
 dir.normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw)
 camera.position.addScaledVector(dir,Math.min(.06,(now-then)/1000)*5)
 then=now;draw();requestAnimationFrame(move)
}
onkeydown=e=>{
 if(dialog.open||e.repeat||!ready)return
 const k=e.key.toLowerCase()
 if(k===' '||k==='alt'||k==='z')e.preventDefault()
 keys.add(k)
 if(!moving){moving=true;then=performance.now();requestAnimationFrame(move)}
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
