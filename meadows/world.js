const $=id=>document.getElementById(id), T=THREE
const canvas=document.querySelector('canvas')
if(!canvas.getContext('webgl2',{alpha:true,antialias:true})&&!canvas.getContext('webgl',{alpha:true,antialias:true})){
 $('status').textContent='3D requires WebGL. Open 2D quests above to play.'
 throw Error('WebGL unavailable')
}
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(70,1,.035,110)
const land=new T.Group(), structures=new T.Group(), pins=new T.Group()
const sun=new T.DirectionalLight(0xfff2dc,2.1)
sun.position.set(5,10,4)
scene.add(land,structures,pins,sun,new T.HemisphereLight(0xfffcee,0xc6daf3,1.85))
const materials={Oak:'#db9654',Slate:'#8495ad',Clay:'#ed6141',Glass:'#6ee5ed'}
const vec=p=>new T.Vector3(...p)
const starter=[]
function panel(mat,...points){starter.push({mat,points,filled:true})}
for(const z of [-3,-1]){
 panel('Oak',[-3,0,z],[0,0,z],[0,2,z],[-3,2,z])
 panel('Oak',[-3,2,z],[-1.5,3,z],[0,2,z])
}
for(const x of [-3,0]){
 panel('Glass',[x,0,-3],[x,0,-1],[x,2,-1],[x,2,-3])
 panel('Clay',[x,2,-3],[x,2,-1],[-1.5,3,-1],[-1.5,3,-3])
}
panel('Glass',[-2,1,-.98],[-1,1,-.98],[-1,1.75,-.98],[-2,1.75,-.98])
let data={seed:Math.floor(Math.random()*100000),pieces:starter}
try{data=JSON.parse(localStorage.vectorVale3D)||data}catch{}
let seed,tool='build',mat='Oak',path=[],historyStack=[],faces=[]
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function mesh(group,geometry,color,pos,options={}){
 const m=new T.Mesh(geometry,new T.MeshLambertMaterial({color,flatShading:true,...options}))
 m.position.set(...pos);group.add(m);return m
}
function empty(group){
 for(const m of group.children){m.geometry.dispose();m.material.dispose()}
 group.clear()
}
// The generator emits the same planar loops as the connect tool.
let generated=[]
const triangulations=new WeakMap()
function face(mat,...points){
 generated.push({points,mat,filled:true})
}
function strip(a,b,color){
 a.forEach((p,i)=>{
  const j=(i+1)%a.length
  face(color,p,a[j],b[j],b[i])
 })
}
function box([x,y,z],[w,h,d],color){
 const ring=v=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w/2,v,z+j*d/2])
 const a=ring(y-h/2),b=ring(y+h/2)
 strip(a,b,color);face(color,...a);face(color,...b)
}
function cone([x,y,z],r,h,color,n=7,top=0){
 const ring=(v,radius)=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n
  return [x+radius*Math.cos(a),v,z+radius*Math.sin(a)]
 })
 const a=ring(y-h/2,r)
 face(color,...a)
 if(top){
  const b=ring(y+h/2,top)
  strip(a,b,color);face(color,...b)
 }else a.forEach((p,i)=>face(color,p,a[(i+1)%n],[x,y+h/2,z]))
}
function rock(x,y,z,r,color){
 cone([x,y+r*.3,z],r,r*.8,color,6,r*.6)
 cone([x,y+r*.9,z],r*.6,r*.4,color,6)
}
function tree(x,z,h){

 cone([x,h*.22,z],h*.065,h*.44,0x774332)
 if(random()<.3){
  rock(x,h*.44,z,h*.39,random()<.5?0xffb229:0xf78831)
 }else{
  cone([x,h*.49,z],h*.34,h*.63,0x146551)
  cone([x,h*.72,z],h*.26,h*.62,0x25845a)
  cone([x,h*.92,z],h*.18,h*.5,0x49a863)
 }
}
function island(x,z,r,y){
 const n=16, rings=[[],[],[],[]]
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,d=r*(.87+.23*random())
  ;[0,-.26,-1.05,-2.6].forEach((v,j)=>{
   const radius=d*[1,1.02,.98,.8][j]
   rings[j].push([x+Math.cos(a)*radius,y+v,z+Math.sin(a)*radius])
  })
 }
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  const tint=new T.Color(0x98cb57).multiplyScalar(.9+.15*random()).getHex()
  face(tint,[x,y,z],rings[0][i],rings[0][j])
 }
 for(let i=0;i<3;i++)strip(rings[i],rings[i+1],[0x609438,0x965f44,0x59596a][i])
}
function terrain(){
 generated=[];seed=data.seed
 $('seed').textContent='New land · '+seed
 island(0,0,7.4,0)
 for(let i=0;i<16;i++){
  const a=i*2.4,d=13+random()*12,x=d*Math.cos(a),z=d*Math.sin(a),r=1+random()*3
  island(x,z,r,0)
  if(r>2.4){
   const h=2+random()*4
   cone([x,h/2,z],r*.79,h,0x758695)
   cone([x,h*.87,z],r*.21,h*.27,0xfafaff)
  }else tree(x,z,1+random()*3)
  if(r>2)tree(x+r*.6,z+r*.55,1.6)
 }
 for(let i=0;i<75;i++){
  const a=i*2.4,d=4.95+random()*1.25,x=d*Math.cos(a),z=d*Math.sin(a)
  if(x>0&&z>0)continue
  if(i<24)tree(x,z,(z>0?1:2)+random()*1.8)
  else if(i<40)rock(x,0,z,.13+random()*.4,0x899191)
  else box([x,.11,z],[.13,.22,.13],random()<.5?0xfff5bb:0xff7150)
 }
 for(let x=-40;x<40;x+=5)for(let z=-40;z<40;z+=5)
  face(0x49b8ca,[x,-1.8,z],[x+5,-1.8,z],[x+5,-1.8,z+5],[x,-1.8,z+5])
 // Fox at the edge of the clearing
 const fox=(x,y,z,w,h,d,color)=>box([x+3.85,y,z+1.5],[w,h,d],color)

 fox(0,.38,0,.53,.5,.84,0xe56123)
 fox(0,.76,.31,.68,.54,.57,0xff782a)
 fox(0,.65,.64,.43,.2,.19,0xfff3d3)
 fox(0,.73,.75,.13,.1,.08,0x302630)
 fox(0,.55,-.63,.28,.29,.7,0xff7627)
 fox(0,.55,-1,.28,.29,.22,0xfff3d3)
 for(const x of [-.21,.21]){
  fox(x,.86,.61,.075,.09,.04,0x302630)
  cone([x+3.85,1.1,1.8],.18,.34,0xe65c21,4)
  for(const z of [-.24,.24])fox(x,.12,z,.14,.24,.15,0x553231)
 }
}
function beam(a,b,color,r=.055){
 const delta=vec(b).sub(vec(a))
 const m=mesh(structures,new T.CylinderGeometry(r,r,delta.length(),6),color,vec(a).lerp(vec(b),.5).toArray())
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
 return m
}
// Project a planar loop into its own 2D basis for concave triangulation.
function surface(points){
 const base=vec(points[0]),axis=vec(points[1]).sub(base).normalize()
 const offsets=points.map(p=>vec(p).sub(base))
 const normal=offsets.map(p=>axis.clone().cross(p)).find(v=>v.length()>.001)
 if(!normal)return
 normal.normalize()
 if(offsets.some(v=>Math.abs(normal.dot(v))>.001))return
 const other=normal.cross(axis)
 const contour=offsets.map(p=>new T.Vector2(p.dot(axis),p.dot(other)))
 const triangles=T.ShapeUtils.triangulateShape(contour,[])
 if(triangles.length!==points.length-2)return
 const g=new T.BufferGeometry().setFromPoints(points.map(vec))
 g.setIndex(triangles.flat());g.computeVertexNormals()
 return g
}
function draw(){
 renderer.render(scene,camera)
}
function save(){
 try{localStorage.vectorVale3D=JSON.stringify(data)}catch{$('status').textContent='Storage unavailable · Session only'}
}
function edit(pieces,newSeed=data.seed,changes=data.changes||{}){
 historyStack.push(data)
 if(historyStack.length>60)historyStack.shift()
 data={pieces,seed:newSeed,changes:newSeed===data.seed?changes:{}};path=[]
 if(newSeed!==historyStack.at(-1).seed)terrain()
 rebuild();save()
}
function finish(filled=false){
 if(path.length<2){path=[];return rebuild()}
 if(filled){
  const test=surface(path)
  if(!test)return rebuild('Use a flat, uncrossed loop · Undo a point to adjust')
  test.dispose()
 }
 edit([...data.pieces,{points:path,filled,mat}])
}
// Triangle lookup keeps each panel editable even in a single draw call.
const ray=new T.Raycaster()
const cursor=new T.Vector2()
const marker=mesh(pins,new T.SphereGeometry(.08,10,8),0xffba29,[0,0,0],{depthTest:false})
marker.renderOrder=5
const guide=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffae26,depthTest:false,transparent:true}))
guide.renderOrder=4
pins.add(guide)
let target,hit,lift=0,basePoint,orbit=false,yaw=0,pitch=0,distance=13
const keys=new Set()
scene.background=new T.Color(0xa0dfea)
scene.fog=new T.Fog(0xa0dfea,11,37)
function rebuild(note){
 empty(land);empty(structures);faces=[]
 for(const glass of [false,true]){
  const positions=[],colors=[],lookup=[]
  function add(piece,index,natural){
   if(!piece||(piece.mat==='Glass')!==glass)return
   const {points,mat,filled}=piece
   if(filled){
    let indices=triangulations.get(points)
    if(!indices){
     const g=surface(points)
     if(!g)return
     indices=g.index.array
     triangulations.set(points,indices)
     g.dispose()
    }
    const color=new T.Color(materials[mat]??mat)
    for(const k of indices){
     positions.push(...points[k]);color.toArray(colors,colors.length)
    }
    const record={piece,index,natural}
    for(let i=0;i<indices.length;i+=3)lookup.push(record)
   }
   if(!natural&&!piece.group)points.forEach((p,i)=>{
    if(i||filled){
     const m=beam(points[(i+points.length-1)%points.length],p,filled?0x613e2e:materials[mat])
     if(!filled){
      m.userData.record={piece,index,natural}
      faces.push(m)
     }
    }
   })
  }
  generated.forEach((p,i)=>add(i in (data.changes||{})?data.changes[i]:p,i,true))
  data.pieces.forEach((p,i)=>add(p,i,false))
  if(!positions.length)continue
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const m=mesh(land,g,0xffffff,[0,0,0],{vertexColors:true,side:T.DoubleSide,transparent:glass,opacity:glass?.55:1,depthWrite:!glass})
  m.userData.lookup=lookup;faces.push(m)
 }
 path.forEach((p,i)=>{
  if(i)beam(path[i-1],p,0xff9f1c)
  mesh(structures,new T.SphereGeometry(.09,8,6),i?0xffa927:0x19464a,p)
 })
 for(const id of ['connect','paint','erase'])$(id).classList.toggle('on',id===tool)
 for(const name in materials)$(name).classList.toggle('on',name===mat)
 $('undo').disabled=!path.length&&!historyStack.length
 previewKey='';lift=0;aim()
 if(note)$('status').textContent=note
}
// A profile extruded along Z produces editable vector panels.
const profiles={
 Block:[[0,0],[1,0],[1,1],[0,1]],
 Slab:[[0,0],[1,0],[1,.5],[0,.5]],
 Ramp:[[0,0],[1,0],[1,1]],
 Wall:[[0,0],[.18,0],[.18,1],[0,1]]
}
const shapes=Object.keys(profiles)
let shape='Block',turn=0,unit=1,proposal=[],previewKey=''
const ghost=new T.Group()
scene.add(ghost)
function preview(contact){
 ghost.visible=!!contact&&tool==='build'
 if(!ghost.visible){proposal=[];previewKey='';return}
 const normal=contact.face.normal.clone()
 if(normal.dot(ray.ray.direction)>0)normal.negate()
 const direction=normal.toArray()
 const axis=direction.map(Math.abs).indexOf(Math.max(...direction.map(Math.abs)))
 const sign=Math.sign(direction[axis])
 const ring=z=>profiles[shape].map(([x,y])=>{
  let depth=z
  for(let i=0;i<turn;i++) [x,depth]=[1-depth,x]
  return [x*unit,y*unit,depth*unit]
 })
 const a=ring(0),b=ring(1)
 const all=a.concat(b)
 const min=[0,1,2].map(i=>Math.min(...all.map(p=>p[i])))
 const max=[0,1,2].map(i=>Math.max(...all.map(p=>p[i])))
 const origin=contact.point.toArray().map((v,i)=>{
  if(i===axis)return v-(sign>0?min[i]:max[i])
  const spacing=i===1&&shape==='Slab'?unit/2:unit
  return Math.floor(v/spacing)*spacing
 })
 const round=n=>Math.round(n*10000)/10000
 const key=[shape,unit,turn,mat,...origin.map(round)].join('/')
 if(key===previewKey)return
 previewKey=key
 empty(ghost)
 for(const p of all)p.forEach((v,i)=>p[i]=round(v+origin[i]))
 const loops=[a,b,...a.map((p,i)=>{
  const j=(i+1)%a.length
  return [p,a[j],b[j],b[i]]
 })]
 proposal=loops.map(points=>({points,mat,filled:true}))
 const bounds=new T.Box3().setFromPoints(all.map(vec))
 const overlaps=data.pieces.some(p=>{
  if(!p.bounds)return false
  return p.bounds[0].every((v,i)=>v<bounds.max.getComponent(i)-.001&&p.bounds[1][i]>bounds.min.getComponent(i)+.001)
 })
 for(const part of proposal){
  part.bounds=[bounds.min.toArray(),bounds.max.toArray()]
  const g=surface(part.points)
  mesh(ghost,g,overlaps?0xff4747:materials[mat],[0,0,0],{transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide})
  const line=new T.LineLoop(new T.BufferGeometry().setFromPoints(part.points.map(vec)),new T.LineBasicMaterial({color:overlaps?0xff3434:0xfff8bf,depthTest:false,transparent:true}))
  line.renderOrder=3;ghost.add(line)
 }
 if(overlaps)proposal=[]
}
function buildAction(place){
 if(!hit)return
 if(place){
  if(!proposal.length)return
  const group=Date.now()
  edit(data.pieces.concat(proposal.map(p=>({...p,group}))))
 }else if(hit.piece.group){
  edit(data.pieces.filter(p=>p.group!==hit.piece.group))
 }else{
  if(hit.natural)$('status').textContent='Scenery protected · X to erase a panel'
  else edit(data.pieces.filter((_,i)=>i!==hit.index))
 }
}
function choose(name){
 shape=name
 if(tool!=='build')switchTool('build')
 else aim()
}
function rotate(){turn=(turn+1)%4;aim()}
function size(){unit=unit===1?.5:1;$('size').textContent=unit===1?'Full':'Half';aim()}

function aim(){
 camera.updateMatrixWorld()
 ray.setFromCamera(cursor,camera)
 const contact=ray.intersectObjects(faces,false)[0]
 hit=contact?.object.userData.record||contact?.object.userData.lookup?.[contact.faceIndex]
 preview(contact)
 for(const name of shapes)$(name).classList.toggle('on',tool==='build'&&shape===name)
 const connecting=tool==='connect'
 marker.visible=connecting
 guide.visible=connecting||!!hit
 if(tool==='build'){
  guide.visible=false
  const hint=!contact?'Aim at a surface':!proposal.length?'Occupied · aim at an edge':'Right click places · Left removes'
  $('status').textContent=shape+' · '+mat+'  |  '+hint
 }else if(connecting){
  if(!lift){
   const pos=contact?.point||ray.ray.at(4,new T.Vector3())
   basePoint=pos.toArray().map(Math.round)
   // Prefer actual vertices (including fractional heights) over grid rounding.
   const candidates=[...path,...(hit?.piece.points||[]),...data.pieces.flatMap(p=>p.points)]
   let best=Infinity
   for(const p of candidates){
    if(!path.includes(p)&&contact&&vec(p).distanceTo(camera.position)>contact.distance+.35)continue
    const projection=vec(p).project(camera)
    if(projection.z>1||projection.z<0)continue
    const d=Math.hypot((projection.x-cursor.x)*innerWidth/2,(projection.y-cursor.y)*innerHeight/2)
    if(d<18&&d<best){best=d;basePoint=p}
   }
  }
  target=[...basePoint];target[1]+=lift
  marker.position.copy(vec(target))
  marker.scale.setScalar(Math.max(.4,camera.position.distanceTo(marker.position)*.13))
  const points=[path.at(-1)||basePoint,target]
  if(lift)points.push(basePoint)
  guide.geometry.dispose()
  guide.geometry=new T.BufferGeometry().setFromPoints(points.map(vec))
  const fmt=p=>p.map(x=>+x.toFixed(2)).join(', ')
  const delta=path.length?' · Δ '+fmt(vec(target).sub(vec(path.at(-1))).toArray()):''
  $('status').textContent='XYZ '+fmt(target)+delta+' · Wheel lifts point'
 }else{
  if(hit){
   const pts=hit.piece.points
   guide.geometry.dispose()
   guide.geometry=new T.BufferGeometry().setFromPoints((hit.piece.filled?[...pts,pts[0]]:pts).map(vec))
  }
  $('status').textContent=tool==='paint'?'Paint panel · '+mat:'Remove panel'
 }
 draw()
}
function use(){
 if(tool==='connect'){
  const i=path.findIndex(p=>vec(p).distanceToSquared(vec(target))<1e-10)
  if(i===0&&path.length>=3)return finish(true)
  if(i===path.length-1&&i>=0)return finish()
  if(i>=0)return rebuild('Click the first point to close the loop')
  path.push(target);rebuild()
 }else if(hit){
  const {piece,index,natural}=hit
  const value=tool==='paint'?{...piece,mat}:null
  if(natural)edit(data.pieces,data.seed,{...data.changes,[index]:value})
  else edit(data.pieces.map((p,i)=>i===index?value:p).filter(Boolean))
 }
}
function switchTool(name){
 if(path.length)finish()
 tool=name;rebuild()
}
for(const name in materials){
 const b=document.createElement('button')
 b.id=name;b.innerHTML='<i style="--m:'+materials[name]+'"></i>'+name
 b.onclick=()=>{mat=name;for(const id in materials)$(id).classList.toggle('on',id===mat);aim()}
 $('undo').before(b)
}
for(const name of shapes)$(name).onclick=()=>choose(name)
$('rotate').onclick=rotate
$('size').onclick=size
$('connect').onclick=()=>switchTool('connect')
$('paint').onclick=()=>switchTool('paint')
$('erase').onclick=()=>switchTool('erase')
$('undo').onclick=()=>{
 if(path.length)path.pop()
 else if(historyStack.length){
  const prev=historyStack.pop()
  if(prev.seed!==data.seed){data=prev;terrain()}else data=prev
 }
 rebuild();save()
}
$('clear').onclick=()=>edit([])
$('seed').onclick=()=>{if(path.length)finish();edit(data.pieces,Math.floor(Math.random()*100000))}
const dialog=document.querySelector('dialog')
$('help').onclick=()=>{document.exitPointerLock?.();keys.clear();dialog.showModal()}
function view(){
 if(orbit){
  camera.position.setFromSphericalCoords(distance,Math.PI/2+pitch,yaw)
  camera.position.y+=1
 }
 camera.rotation.set(pitch,yaw,0,'YXZ')
 aim()
}
function home(){
 lift=0;cursor.set(0,0)
 yaw=orbit?.64:.33;pitch=orbit?-.64:-.43;distance=13
 camera.position.set(2.6,1.85,5.3)
 $('mode').textContent=orbit?'First person':'Overview'
 $('lock').hidden=orbit
 $('instructions').textContent=orbit?'Drag to orbit · Shift + wheel zooms':'WASD move · Space / Shift fly · Drag to look · F mouse look'
 view()
}
$('mode').onclick=()=>{document.exitPointerLock?.();orbit=!orbit;home()}
$('home').onclick=home
function lock(){
 if(document.pointerLockElement)return document.exitPointerLock()
 if(!orbit)canvas.requestPointerLock?.()?.catch(()=>{})
}
$('lock').onclick=lock
document.onpointerlockchange=()=>{
 $('cross').hidden=!document.pointerLockElement
 press=null
 keys.clear();cursor.set(0,0)
 $('lock').textContent=document.pointerLockElement?'Release':'Mouse look'
 $('instructions').textContent=document.pointerLockElement?'WASD move · Space / Shift fly · Wheel shape · Q material · Esc release':'WASD move · Drag to look · F mouse look'
 aim()
}
document.onpointerlockerror=()=>{$('instructions').textContent='Drag to look · Click to build · WASD move'}
let press
function locate(e){
 if(document.pointerLockElement)cursor.set(0,0)
 else cursor.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
}
canvas.onpointerdown=e=>{
 if(e.button===2){
  locate(e);aim()
  if(tool==='build')buildAction(true)
  else if(tool==='connect')finish()
  else use()
  return
 }
 if(e.button!==0)return
 if(document.pointerLockElement){tool==='build'?buildAction(false):use();return}
 canvas.setPointerCapture(e.pointerId)
 press={x:e.clientX,y:e.clientY,drag:false}
}
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointermove=e=>{
 locate(e)
 if(document.pointerLockElement||press){
  let dx=e.movementX,dy=e.movementY
  if(press){
   dx=e.clientX-press.x;dy=e.clientY-press.y
   if(!press.drag&&Math.hypot(dx,dy)<4)return
   press={x:e.clientX,y:e.clientY,drag:true}
  }
  yaw-=dx*.004
  pitch=T.MathUtils.clamp(pitch-dy*.004,-1.54,orbit?-.05:1.54)
  view()
 }else aim()
}
canvas.onpointerup=e=>{
 const tap=press&&!press.drag
 press=null
 if(tap){locate(e);aim();tool==='build'?buildAction(e.pointerType==='touch'):use()}
}
canvas.onpointercancel=()=>press=null
canvas.onwheel=e=>{
 e.preventDefault()
 if(orbit&&e.shiftKey){
  distance=T.MathUtils.clamp(distance*Math.exp(e.deltaY*.001),3,35);view()
 }else if(tool==='build'){
  choose(shapes[(shapes.indexOf(shape)+Math.sign(e.deltaY)+4)%4])
 }else if(tool==='connect'){
  locate(e)
  if(!lift)aim()
  lift=T.MathUtils.clamp(lift-Math.sign(e.deltaY),-30,30)
  aim()
 }
}
let moving=false,previous
function move(now){
 if(!keys.size||orbit){moving=false;return}
 const step=Math.min(.05,(now-previous)/1000)*4
 previous=now
 const dir=new T.Vector3(keys.has('d')-keys.has('a'),keys.has(' ')-keys.has('shift'),keys.has('s')-keys.has('w'))
 dir.normalize().applyAxisAngle(new T.Vector3(0,1,0),yaw)
 camera.position.addScaledVector(dir,step)
 view();requestAnimationFrame(move)
}
onkeydown=e=>{
 if(dialog.open||e.altKey||e.metaKey)return
 const k=e.key.toLowerCase()
 if(['w','a','s','d',' ','shift'].includes(k)&&!orbit){
  e.preventDefault();keys.add(k)
  if(!moving){moving=true;previous=performance.now();requestAnimationFrame(move)}
  return
 }
 if(e.repeat)return
 if(k==='f')lock()
 if(k==='c')switchTool('connect')
 if(k==='x')switchTool('erase')
 if(k==='r')rotate()
 if(k==='g')size()
 if(k==='h')home()
 if(k==='5')switchTool('connect')
 if(k==='6')switchTool('paint')
 if(k==='q'){
  const names=Object.keys(materials)
  $(names[(names.indexOf(mat)+1)%names.length]).click()
 }
 if(k==='v')$('mode').click()
 if((k==='escape'||k==='enter')&&tool==='connect')finish()
 if(k==='backspace'||(e.ctrlKey&&k==='z')){e.preventDefault();$('undo').click()}
 if(/^[1-4]$/.test(k))choose(shapes[+k-1])
}
onkeyup=e=>keys.delete(e.key.toLowerCase())
onblur=()=>{keys.clear();press=null}
onresize=()=>{
 renderer.setPixelRatio(Math.min(1,1500/innerWidth))
 renderer.setSize(innerWidth,innerHeight)
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();view()
}
terrain();home();onresize();rebuild()
