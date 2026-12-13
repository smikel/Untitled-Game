// A freehand stroke lifts or cuts one layer. Keep the first contact plane
// fixed: a fast swipe, a slow swipe and drawing back over the same line
// all leave the same height. No shapes or paths are stored in the world.
function createDrawing(){
 const view=new T.OrthographicCamera(-1,1,1,-1,.05,180)
 const focus=new T.Vector3(64,5.75,67.25)
 const rise=13,back=4.5,tilt=Math.hypot(rise,back)/rise
 const line=new T.Raycaster(),pen=new T.Vector2()
 const ring=new T.Mesh(new T.RingGeometry(.87,1,48),
  new T.MeshBasicMaterial({transparent:true,opacity:.95,depthTest:false,depthWrite:false}))
 ring.rotation.x=-Math.PI/2
 ring.renderOrder=2;ring.visible=false;scene.add(ring)
 let active=true,zoom=1,scale,frame=0,path=null,pan=null
 const points=new Map()
 const radius=.625,layer=3 // radius in metres, layer in quarter-metre samples
 // Draw is an overhead surface tool. Measure from each original column,
 // not a moving camera position, so panning cannot reset excavation depth.
 function drawFloor(x,z){
  const i=index(x,0,z)
  let ground=0
  while(ground<64&&baseSample(i+ground*Y)[0]>0)ground++
  return ground-24 // six metres below the original continuous ground
 }

 function resize(){
  scale=Math.max(10/innerHeight,8/innerWidth)*zoom
  view.right=scale*innerWidth/2;view.left=-view.right
  view.top=scale*innerHeight/2;view.bottom=-view.top
  view.updateProjectionMatrix()
  view.position.set(focus.x,focus.y+rise,focus.z+back)
  view.lookAt(focus);view.updateMatrixWorld()
 }
 function recenter(x=64,z=67.25){
  focus.x=clamp(x,low/4+1,high/4-1)
  focus.z=clamp(z,low/4+1,high/4-1)
  // Follow high builds and deep excavations without tilting the drawing plane.
  const i=index(Math.round(focus.x*4),0,Math.round(focus.z*4))
  let y=H-1
  while(y>floorY&&valueAt(i+y*Y)<=0)y--
  if(Math.abs((y+1)/4-focus.y)>7)focus.y=(y+1)/4
  resize();refreshLight()
 }
 function home(){
  release()
  zoom=1;focus.y=5.75;recenter();draw()
 }
 function toggle(){
  if(!ready||photos.active)return
  keys.clear();release();finish();advanceFall(true)
  if(document.pointerLockElement)document.exitPointerLock()
  active=!active
  document.body.classList.toggle('walking',!active)
  $('viewLabel').textContent=active?'Walk':'Draw'
  $('view').setAttribute('aria-label',active?'Walk':'Draw')
  if(active){
   // A short walk shouldn't move the drawing to somewhere unexpected.
   if(Math.hypot(camera.position.x-focus.x,camera.position.z-focus.z)>4)
    recenter(camera.position.x,camera.position.z)
  }else enterMeadow(focus.x,focus.z+(innerWidth<innerHeight?3.65:2.75))
  clearNotice();refreshLight();hint();meters();draw()
 }
 function cast(e){
  pen.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2)
  line.setFromCamera(pen,view)
 }
 function mark(point,add){
  ring.visible=!!point
  if(!point)return
  ring.position.copy(point);ring.scale.setScalar(radius)
  ring.material.color.set(add?0xfbfcdc:0xff624b)
 }
 function hit(e){
  cast(e)
  return line.intersectObjects([...chunks.values()],false)[0]?.point
 }

 // Distance to the entire last input segment, not just the events at its
 // ends. Shared samples take a min/max, so a bend never acquires a bump.
 function sweep(end){
  const a=path.last,b=end,r=radius*4
  const x0=4*a.x,z0=4*a.z,x1=4*b.x,z1=4*b.z
  const dx=x1-x0,dz=z1-z0,length2=dx*dx+dz*dz
  const bottom=path.y-(path.add?2:layer),top=path.y+(path.add?layer:2)
  const minX=Math.max(low+2,Math.floor(Math.min(x0,x1)-r-1))
  const maxX=Math.min(high-3,Math.ceil(Math.max(x0,x1)+r+1))
  const minZ=Math.max(low+2,Math.floor(Math.min(z0,z1)-r-1))
  const maxZ=Math.min(high-3,Math.ceil(Math.max(z0,z1)+r+1))
  for(let z=minZ;z<=maxZ;z++)for(let x=minX;x<=maxX;x++){
   const t=length2?clamp(((x-x0)*dx+(z-z0)*dz)/length2,0,1):0
   const edge=r-Math.hypot(x-x0-dx*t,z-z0-dz*t)
   if(edge< -1)continue
   const floor=path.add?floorY+2:drawFloor(x,z)
   if(!path.add&&edge>0&&bottom<floor)path.limited=true
   if(!path.add&&path.y<=floor)continue
   for(let y=Math.max(bottom-1,floor);y<=Math.min(top+1,H-3);y++){
    const i=index(x,y,z),before=valueAt(i)
    const d=Math.min(edge,top-y,y-bottom)
    const after=path.add?Math.max(before,encode(d)):Math.min(before,encode(-d))
    if(after!==before)change(i,after,path.add&&before<=0&&after>0?material:materialAt(i))
   }
  }
  path.last=end;path.started=true
  if(dirty.size&&!frame)frame=requestAnimationFrame(refresh)
 }
 function refresh(){
  frame=0
  rebuildDirty();draw()
 }
 function trace(e){
  cast(e)
  const t=(path.y/4-line.ray.origin.y)/line.ray.direction.y
  const end=line.ray.at(t,new T.Vector3())
  mark(end,path.add)
  sweep(end)
 }
 function stop(){
  if(!path)return
  const previous=path
  path=null;ring.visible=false
  if(frame){cancelAnimationFrame(frame);frame=0}
  if(previous.limited)notice('Draw limit · Walk closer to dig deeper')
  if(stroke.size){
   $('hint').hidden=true
   if(Math.abs(previous.y/4-focus.y)>7)recenter(previous.last.x,previous.last.z)
   rebuildDirty();finish()
  }
  draw()
 }
 function release(){
  points.clear();pan=null;ring.visible=false
  stop()
 }
 function fingers(){
  const [a,b=a]=points.values()
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,
   distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 }
 function down(e){
  if(!points.size){finish();advanceFall(true)}
  points.set(e.pointerId,e)
  if(points.size>1||e.button===1||(e.pointerType==='mouse'&&keys.has(' '))){
   stop();ring.visible=false;pan=fingers();draw()
   return
  }
  if(e.button!==0&&e.button!==2)return
  const point=hit(e)
  if(!point)return
  const y=Math.round(point.y*4)
  path={last:point,y,add:brushAction(e)===2,started:false,x:e.clientX,z:e.clientY}
  mark(point,path.add)
  // Wait through the first few pixels of a touch. Two-finger navigation
  // should never stamp a dot or consume an undo slot.
  if(e.pointerType==='mouse')sweep(point)
  else draw()
 }
 function move(e){
  if(!points.has(e.pointerId)){
   if(!points.size&&e.pointerType==='mouse'){
    mark(hit(e),true);draw()
   }
   return
  }
  points.set(e.pointerId,e)
  if(pan){
   if(points.size===1&&e.pointerType!=='mouse')return
   const next=fingers()
   zoom=clamp(zoom*pan.distance/next.distance,.55,1.5)
   recenter(focus.x+(pan.x-next.x)*scale,focus.z+(pan.y-next.y)*scale*tilt)
   pan=next;draw()
  }else if(path&&(path.started||Math.hypot(e.clientX-path.x,e.clientY-path.z)>5))trace(e)
 }
 function up(e){
  if(!points.delete(e.pointerId))return
  if(path&&e.type==='pointerup'){
   if(!path.started&&Math.hypot(e.clientX-path.x,e.clientY-path.z)<=5)sweep(path.last)
   else trace(e)
  }
  stop()
  if(pan)pan=points.size?fingers():null
 }
 function wheel(e){
  if(!points.size){
   zoom=clamp(zoom*Math.exp(e.deltaY*.001),.55,1.5)
   ring.visible=false;resize();draw()
  }
 }
 function leave(){
  if(!points.size&&ring.visible){ring.visible=false;draw()}
 }
 return {view,focus,resize,home,toggle,down,move,up,wheel,leave,release,get active(){return active}}
}
