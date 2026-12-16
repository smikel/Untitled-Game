// Build spans in the editable density field. The translucent guide is just
// a preview: walking, digging, collapse, saving and undo all use real matter.
function createStretchTool(){
 const maxRun=12,thickness=.75,lip=.375,cap=.15
 const control=$('stretch'),hint=$('hint')
 let active=false,anchor=null,end=null,plan=null,oldHint,oldHidden
 const deck=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({
  transparent:true,opacity:.6,depthWrite:false
 }))
 deck.matrixAutoUpdate=false
 deck.add(new T.LineSegments(new T.EdgesGeometry(deck.geometry),
  new T.LineBasicMaterial({color:0xfff6cf})))
 const pin=new T.Mesh(new T.IcosahedronGeometry(.14,1),new T.MeshBasicMaterial({color:0xfff6cf}))
 const tip=pin.clone()
 pin.visible=tip.visible=deck.visible=false
 scene.add(pin,tip,deck)

 function reset(){
  anchor=end=plan=null
  pin.visible=tip.visible=deck.visible=false
 }
 function leave(){
  if(!active)return
  reset();active=false
  control.setAttribute('aria-pressed','false')
  document.body.classList.remove('stretching')
  updateSelection()
  $('shape').disabled=false
  $('radius').textContent=radius+' m'
  hint.textContent=oldHint;hint.hidden=oldHidden
 }
 function toggle(){
  if(!ready||photos.active)return
  resetInput();advanceFall(true)
  if(active)leave()
  else{
   oldHint=hint.textContent;oldHidden=hint.hidden;hint.hidden=false;active=true
   control.setAttribute('aria-pressed','true')
   document.body.classList.add('stretching')
   updateSelection()
   $('shape').disabled=true
  }
  draw()
 }
 control.onclick=()=>{dialog.close();toggle()}
 function cancel(){
  if(anchor)reset()
  else leave()
  draw()
 }
 function preview(point){
  end=point;plan=null;deck.visible=false
  tip.visible=!!point
  if(point)tip.position.copy(point)
  $('radius').textContent=(2*radius)+' m wide'
  if(!anchor){
   hint.textContent='Stretch · Pick a starting point'
   return
  }
  if(!point){
   hint.textContent='Pick the other end · Cancel to start over'
   return
  }
  const dx=point.x-anchor.x,dz=point.z-anchor.z
  const rise=point.y-anchor.y,run=Math.hypot(dx,dz)
  if(run<1||run>maxRun||Math.abs(rise)>run*.5){
   hint.textContent=run<1?'Pick a point at least 1 m away':
    run>maxRun?'Too far · Maximum span 12 m':'Too steep · Allow 2 m of run per metre of rise'
   return
  }
  const u=dx/run,v=dz/run,slope=rise/run
  const length=run+2*lip
  // Shear along the span to match the ramp, keeping the ends vertical.
  deck.matrix.set(
   2*radius*v,0,u*length,(anchor.x+point.x)/2,
   0,thickness,slope*length,(anchor.y+point.y)/2+cap-thickness/2,
   -2*radius*u,0,v*length,(anchor.z+point.z)/2,
   0,0,0,1)
  deck.matrixWorldNeedsUpdate=true
  deck.visible=true
  const candidate=sampleDeck(anchor,point,u,v,run,slope)
  deck.material.color.set(candidate.error?'#ef5350':palette[material])
  const span=run.toFixed(1)+' m · '
  if(candidate.error)hint.textContent=span+candidate.error
  else{
   plan=candidate
   const price=metered()?' · '+(plan.cost/volumeUnit).toFixed(2)+' m³':''
   hint.textContent=span+names[material]+price+' · Tap to stretch'
  }
 }
 // The preview and placement use the same sample list and balance. Intersect
 // the horizontal footprint first, then visit just a thin vertical band.
 function sampleDeck(a,b,u,v,run,slope){
  const margin=radius+lip+.25
  const x0=Math.floor((Math.min(a.x,b.x)-margin)*4),x1=Math.ceil((Math.max(a.x,b.x)+margin)*4)
  const z0=Math.floor((Math.min(a.z,b.z)-margin)*4),z1=Math.ceil((Math.max(a.z,b.z)+margin)*4)
  const edits=[]
  let cost=0,startContact=false,endContact=false,added=false
  for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const dx=x/4-a.x,dz=z/4-a.z
   const along=dx*u+dz*v,across=dx*v-dz*u
   const edge=Math.min(radius-Math.abs(across),along+lip,run+lip-along)
   if(edge<-.25)continue
   const top=a.y+slope*along+cap
   for(let y=Math.ceil((top-thickness-.25)*4);y<=Math.floor((top+.25)*4);y++){
    const dist=Math.min(edge,top-y/4,y/4-top+thickness)
    if(x<low+2||x>high-3||z<low+2||z>high-3||y<floorY+2||y>H-3){
     if(dist>0)return {error:'Too close to the world edge'}
     continue
    }
    const i=index(x,y,z),old=valueAt(i)
    if(old>0){
     if(dist>0&&along<=lip)startContact=true
     if(dist>0&&along>=run-lip)endContact=true
     continue
    }
    const d=encode(dist*4)
    if(d<=old)continue
    if(d>0){
     const horizontal=Math.hypot(x/4-camera.position.x,z/4-camera.position.z)
     if(!drawing.active&&(Math.hypot(horizontal,y/4-camera.position.y)<eyeClearance+.25||
       (horizontal<.55&&y/4>bodyY-eye-.1&&y/4<bodyY+.55)))
      return {error:'Step back from the span'}
     added=true
    }
    cost+=clamp(d,-18,18)-clamp(old,-18,18)
    edits.push([i,d,d>0?material:materialAt(i)])
   }
  }
  if(!startContact||!endContact)return {error:'Anchor both ends on solid ground'}
  if(!added)return {error:'Already filled · Try a gap'}
  if(metered()&&cost>reserve)return {error:'Need '+((cost-reserve)/volumeUnit).toFixed(2)+' m³ more · Narrow or dig'}
  return {edits,cost}
 }
 function pick(mouseButton){
  if(mouseButton===2){cancel();return}
  if(!end)return
  if(!anchor){
   anchor=end.clone()
   pin.position.copy(anchor);pin.visible=true
   draw();return
  }
  if(!plan)return
  const {edits,cost}=plan
  reset()
  applySculptEdits(edits,cost)
  finish()
 }
 return {preview,pick,leave,cancel,toggle,get active(){return active},get anchored(){return !!anchor}}
}
