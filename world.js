const $=id=>document.getElementById(id), T=THREE
const canvas=document.querySelector('canvas')
if(!canvas.getContext('webgl2',{alpha:true,antialias:true})&&!canvas.getContext('webgl',{alpha:true,antialias:true})){
 $('status').textContent='3D requires WebGL. Open 2D quests above to play.'
 throw Error('WebGL unavailable')
}
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,150)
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
let seed,angle,pitch,zoom,layer=0,tool='connect',mat='Oak',path=[],historyStack=[],targets=[],faces=[]
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function mesh(group,geometry,color,pos,options={}){
 const m=new T.Mesh(geometry,new T.MeshLambertMaterial({color,flatShading:true,...options}))
 m.position.set(...pos);group.add(m);return m
}
function empty(group){
 for(const m of group.children){m.geometry.dispose();m.material.dispose()}
 group.clear()
}
function box(p,size,color){return mesh(land,new T.BoxGeometry(...size),color,p)}
function cone(p,r,h,color,n=7,top=0){
 return mesh(land,new T.CylinderGeometry(top,r,h,n),color,p)
}
function shadow(x,z,r){
 const m=mesh(land,new T.CircleGeometry(r,9),0x204937,[x,.012,z],{transparent:true,opacity:.24})
 m.rotation.x=-Math.PI/2;m.scale.y=.65
}
function tree(x,z,h){
 shadow(x,z,h*.35)
 cone([x,h*.22,z],h*.065,h*.44,0x774332)
 if(random()<.3){
  mesh(land,new T.DodecahedronGeometry(h*.34),random()<.5?0xffb229:0xf78831,[x,h*.62,z])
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
 const vertices=[],colors=[]
 function tri(a,b,c,color){
  vertices.push(...a,...b,...c)
  const rgb=new T.Color(color).multiplyScalar(.89+.2*random()).toArray()
  colors.push(...rgb,...rgb,...rgb)
 }
 for(let i=0;i<n;i++){
  const k=(i+1)%n
  tri([x,y,z],rings[0][k],rings[0][i],0x98cb57)
  for(let j=0;j<3;j++){
   const a=rings[j],b=rings[j+1],color=[0x609438,0x965f44,0x59596a][j]
   tri(a[i],a[k],b[i],color);tri(b[i],a[k],b[k],color)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals()
 mesh(land,g,0xffffff,[0,0,0],{vertexColors:true,side:T.DoubleSide})
}
function terrain(){
 empty(land);seed=data.seed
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
  if(x>0&&z>0&&(i%4||z<3))continue
  if(i<24)tree(x,z,(z>0?1:2)+random()*1.8)
  else if(i<40)mesh(land,new T.DodecahedronGeometry(.13+random()*.4),0x899191,[x,0,z])
  else box([x,.11,z],[.13,.22,.13],random()<.5?0xfff5bb:0xff7150)
 }
 for(let i=0;i<350;i++)box([random()*40-20,-1.7,random()*40-20],[.25+random(),.014,.055],0xb0edeb)
 // Fox at the edge of the clearing
 const fox=(x,y,z,w,h,d,color)=>box([x+3.85,y,z+1.5],[w,h,d],color)
 shadow(3.85,1.5,.65)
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
 batchLand()
}
// Bake static opaque scenery into a single vertex-coloured mesh per seed.
function batchLand(){
 const positions=[],colors=[]
 const point=new T.Vector3()
 for(const m of [...land.children]){
  if(m.material.transparent)continue
  m.updateMatrix()
  const g=m.geometry,{position,color}=g.attributes
  for(let i=0;i<(g.index?.count??position.count);i++){
   const k=g.index?g.index.getX(i):i
   point.fromBufferAttribute(position,k).applyMatrix4(m.matrix)
   positions.push(point.x,point.y,point.z)
   if(color)colors.push(color.getX(k),color.getY(k),color.getZ(k))
   else m.material.color.toArray(colors,colors.length)
  }
  land.remove(m);g.dispose();m.material.dispose()
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.computeVertexNormals()
 mesh(land,geometry,0xffffff,[0,0,0],{side:T.DoubleSide,vertexColors:true})
}
function beam(a,b,color,r=.055){
 const delta=vec(b).sub(vec(a))
 const m=mesh(structures,new T.CylinderGeometry(r,r,delta.length(),6),color,vec(a).lerp(vec(b),.5).toArray())
 m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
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
function rebuild(note){
 empty(structures);empty(pins);targets=[];faces=[]
 data.pieces.forEach((piece,index)=>{
  const {points,filled,mat}=piece
  if(filled){
   const g=surface(points)
   if(g){
    const glass=mat==='Glass'
    const m=mesh(structures,g,materials[mat],[0,0,0],{side:T.DoubleSide,transparent:glass,opacity:glass?.52:1,depthWrite:!glass})
    m.userData.index=index;faces.push(m)
   }
  }
  points.forEach((p,i)=>{
   if(i||filled)beam(points[(i+points.length-1)%points.length],p,0x613e2e)
  })
 })
 path.forEach((p,i)=>{if(i)beam(path[i-1],p,0xffa122,.075)})
 const active=tool==='connect'
 if(active){
  const grid=new T.GridHelper(6,6,0xfff6ca,0xffffff)
  grid.material.transparent=true;grid.material.opacity=.36
  grid.position.y=layer+.035;pins.add(grid)
  for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
   const p=[x,layer,z]
   const start=String(path[0])===String(p)
   const m=mesh(pins,new T.SphereGeometry(start?.146:.088,8,6),start?0xffab13:0xfffbe4,[x,layer+.055,z],{depthTest:!start})
   m.renderOrder=3;m.userData.p=p;targets.push(m)
  }
  path.forEach((p,i)=>{
   const m=mesh(pins,new T.SphereGeometry(.13,8,6),i?0xff8c19:0x173e42,p,{depthTest:false})
   m.renderOrder=4
  })
 }
 $('height').textContent=layer
 $('down').disabled=!layer;$('up').disabled=layer===6
 $('undo').disabled=!path.length&&!historyStack.length
 $('connect').classList.toggle('on',active);$('paint').classList.toggle('on',!active)
 for(const name in materials)$(name).classList.toggle('on',mat===name)
 let text='Tap dots to connect · Drag to orbit · Scroll to zoom'
 if(path.length){
  const p=path.at(-1),d=p.map((n,i)=>n-(path.at(-2)?.[i]??0))
  text='XYZ ('+p.join(', ')+') · Δ ('+d.join(', ')+') · '+(path.length>=3?'Tap start to fill':'Tap next dot')
 }
 $('status').textContent=note||(active?text:'Tap a panel to apply '+mat)
 draw()
}
function save(){
 try{localStorage.vectorVale3D=JSON.stringify(data)}catch{$('status').textContent='Storage unavailable · Session only'}
}
function edit(pieces,newSeed=data.seed){
 historyStack.push(data)
 if(historyStack.length>60)historyStack.shift()
 data={pieces,seed:newSeed};path=[]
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
function tap(x,y){
 const ray=new T.Raycaster()
 ray.setFromCamera({x:x/innerWidth*2-1,y:1-y/innerHeight*2},camera)
 if(tool==='paint'){
  const hit=ray.intersectObjects(faces)[0]
  if(hit)edit(data.pieces.map((p,i)=>i===hit.object.userData.index?{...p,mat}:p))
  return
 }
 let best=Infinity,p
 for(const m of targets){
  const v=m.position.clone().project(camera)
  const d=Math.hypot((v.x+1)*innerWidth/2-x,(1-v.y)*innerHeight/2-y)
  if(d<best&&d<22){best=d;p=m.userData.p}
 }
 if(!p)return
 const i=path.findIndex(q=>String(q)===String(p))
 if(i===0&&path.length>=3)return finish(true)
 if(i===path.length-1&&i>=0)return finish()
 if(i>=0)return rebuild('Return to the first dot to close the loop')
 path.push(p);rebuild()
}
function switchTool(name){
 if(path.length)finish()
 tool=name;rebuild()
}
for(const name in materials){
 const b=document.createElement('button')
 b.id=name;b.innerHTML='<i style="--m:'+materials[name]+'"></i>'+name
 b.onclick=()=>{mat=name;switchTool('paint')}
 $('undo').before(b)
}
$('connect').onclick=()=>switchTool('connect')
$('paint').onclick=()=>switchTool('paint')
$('up').onclick=()=>{layer++;rebuild()}
$('down').onclick=()=>{layer--;rebuild()}
$('undo').onclick=()=>{
 if(path.length)path.pop()
 else if(historyStack.length){
  const prev=historyStack.pop()
  const changed=data.seed!==prev.seed
  data=prev;if(changed)terrain()
 }
 rebuild();save()
}
$('clear').onclick=()=>edit([])
$('seed').onclick=()=>{if(path.length)finish();edit(data.pieces,Math.floor(Math.random()*100000))}
$('help').onclick=()=>$('help').closest('body').querySelector('dialog').showModal()
function view(){
 const size=Math.max(12,15*innerHeight/innerWidth)/zoom
 camera.top=size/2;camera.bottom=-size/2
 camera.right=size*innerWidth/innerHeight/2;camera.left=-camera.right
 camera.position.setFromSphericalCoords(50,pitch,angle)
 const focus=layer*.85+.5
 camera.position.y+=focus;camera.lookAt(0,focus,0)
 camera.updateProjectionMatrix();draw()
}
function home(){angle=.64;pitch=.93;zoom=1;view()}
$('home').onclick=home
function resize(){
 renderer.setPixelRatio(Math.min(1,1500/innerWidth))
 renderer.setSize(innerWidth,innerHeight);view()
}
let drag=false
const fingers=new Map()
function span(){
 const [a,b]=fingers.values()
 return Math.hypot(a.x-b.x,a.y-b.y)
}
function scale(n){zoom=Math.max(.5,Math.min(3,zoom*n));view()}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 if(!fingers.size)drag=false
 fingers.set(e.pointerId,e)
 if(fingers.size>1)drag=true
}
canvas.onpointermove=e=>{
 const old=fingers.get(e.pointerId)
 if(!old)return
 if(fingers.size===2){
  const prev=span();fingers.set(e.pointerId,e)
  if(prev)scale(span()/prev)
  return
 }
 const dx=e.x-old.x,dy=e.y-old.y
 if(!drag&&Math.hypot(dx,dy)<4)return
 drag=true;angle-=dx*.009;pitch=Math.max(.12,Math.min(1.52,pitch-dy*.008))
 fingers.set(e.pointerId,e);view()
}
canvas.onpointerup=e=>{fingers.delete(e.pointerId);if(!drag)tap(e.x,e.y)}
canvas.onpointercancel=e=>fingers.delete(e.pointerId)
canvas.onwheel=e=>scale(Math.exp(-e.deltaY*.001))
onkeydown=e=>{
 if(document.querySelector('dialog').open)return
 if(e.key==='Escape')finish()
 if(e.key==='+')$('up').click()
 if(e.key==='-')$('down').click()
 if(e.key==='Backspace')$('undo').click()
}
onresize=resize
terrain();home();resize();rebuild()
