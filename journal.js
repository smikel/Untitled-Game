// An optional, local-only wildlife challenge. A frame is taken from the
// game's WebGL canvas. No device camera, screen capture or upload is used.
const photos=(()=>{
 const species=animalNames.map(name=>name[0].toUpperCase()+name.slice(1))
 // The rare visitor is a surprise, not a missing slot on ordinary islands.
 const total=panda,maxStars=3*total
 const storageKey='matter-meadows-wildlife-v1'
 const plateWidth=480
 const el=id=>document.getElementById(id)
 let best=[],active=false,drag=null,temporary=false,messageUntil=0,returnToDraw=false
 const found=()=>best.slice(0,total).filter(Boolean).length
 const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n)
 function tally(){
  el('found').textContent=el('tally').textContent=found()+'/'+total
 }
 function load(){
  best=Array(total).fill(null)
  temporary=!db
  try{
   const record=db&&JSON.parse(localStorage.getItem(storageKey))
   if(record?.seed===seed&&Array.isArray(record.best)){
    // Albums made before penguins and sheep keep their original slots.
    for(const [i,photo] of record.best.slice(0,species.length).entries()){
     if([1,2,3].includes(photo?.score)&&typeof photo.url==='string'&&
        photo.url.startsWith('data:image/jpeg;base64,'))best[i]=photo
    }
   }
  }catch{temporary=true}
  tally()
  el('journalBtn').disabled=false
 }
 function saveBest(){
  if(!db)return
  try{
   localStorage.setItem(storageKey,JSON.stringify({seed,best}))
   temporary=false
  }catch{temporary=true}
 }
 function clear(){
  try{localStorage.removeItem(storageKey)}catch{}
 }
 function toggle(){
  if(!ready||dialog.open)return
  resetInput();advanceFall(true);stretch.leave();drag=null
  if(!active){
   returnToDraw=drawing.active
   if(returnToDraw)drawing.toggle()
  }
  active=!active
  messageUntil=0
  document.body.classList.toggle('framing',active)
  el('cameraHud').hidden=!active
  if(!active&&returnToDraw)drawing.toggle()
  cursor.set(0,0)
  draw()
 }
 function down(e){
  if(e.button===2){toggle();return}
  if(e.button!==0||drag)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
 }
 function panning(e){
  if(document.pointerLockElement)return true
  if(!drag||drag.id!==e.pointerId)return false
  if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true
  return drag.moved
 }
 function up(e){
  if(!drag||e.pointerId!==drag.id)return
  const snap=!drag.moved&&e.type==='pointerup'
  drag=null
  if(snap)capture()
 }
 // Screen positions are relative to the actual crop, not the entire viewport.
 // Check the head sightline against the edited terrain, including new walls.
 function subject(rect){
  let choice
  const probe=new THREE.Vector3()
  for(const a of animals){
   if(!a.model.visible)continue
   const head=a.head.getWorldPosition(new THREE.Vector3())
   const distance=head.distanceTo(camera.position)
   if(distance>10||distance<.2)continue
   const point=head.clone().lerp(a.model.position,.22).project(camera)
   if(Math.abs(point.z)>1)continue
   const x=point.x*innerWidth/rect.width,y=point.y*innerHeight/rect.height
   const offset=Math.hypot(x,y)
   if(Math.abs(x)>.86||Math.abs(y)>.82||(choice&&offset>=choice.offset))continue
   let clear=true
   for(let t=.1;t<distance;t+=.1){
    probe.lerpVectors(camera.position,head,t/distance)
    if(solid(probe.x,probe.y,probe.z)){clear=false;break}
   }
   if(!clear)continue
   const score=distance>6?1:distance<=4.5&&offset<=.32?3:2
   choice={id:a.species,x,y,offset,score,distance}
  }
  return choice
 }
 function track(){
  const target=subject(el('finder').getBoundingClientRect())
  const focus=el('focus')
  focus.hidden=!target
  if(target){
   focus.style.left=(1+target.x)*50+'%'
   focus.style.top=(1-target.y)*50+'%'
  }
  if(performance.now()<messageUntil)return
  el('subject').textContent=target?
   species[target.id]+'  ·  '+stars(target.score)+'  ·  '+target.distance.toFixed(1)+' m':
   found()<total?'Find a '+animalNames[best.indexOf(null)]:'Frame an animal'
  el('cue').textContent=!target?'Drag to aim · Frame an animal within 10 m':
   target.distance>4.5?'Move closer for more stars':
   target.score<3?'Centre the animal for three stars':'Perfect framing · Click or press Enter'
 }
 function note(title,subtitle){
  el('subject').textContent=title
  el('cue').textContent=subtitle
  messageUntil=performance.now()+1750
 }
 function capture(){
  if(!active||dialog.open)return
  const frame=el('finder').getBoundingClientRect()
  const target=subject(frame)
  if(!target){note('Nothing in focus','Drag to aim · Get a clear view within 10 m');return}
  const {id,score}=target
  if(best[id]?.score>=score){
   note(species[id]+'  ·  '+stars(score),'Kept your best shot  ·  '+stars(best[id].score))
   return
  }
  // Copy synchronously after render. WebGL's drawing buffer is not preserved.
  const plate=document.createElement('canvas')
  plate.width=plateWidth;plate.height=plateWidth*3/4
  const sx=canvas.width/innerWidth,sy=canvas.height/innerHeight
  renderer.render(scene,camera)
  plate.getContext('2d').drawImage(canvas,frame.left*sx,frame.top*sy,
   frame.width*sx,frame.height*sy,0,0,plate.width,plate.height)
  best[id]={score,url:plate.toDataURL('image/jpeg',.86)}
  saveBest();tally()
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   el('finder').animate([{backgroundColor:'#fff9'},{backgroundColor:'transparent'}],220)
  }
  note(species[id]+'  ·  '+stars(score),temporary?'Photo kept for this session':
   id===panda?'Bonus photo! Open your album':
   found()===total?'All '+total+' found! Open your album':'Added to journal  ·  '+found()+' of '+total+' found')
 }
 function renderAlbum(){
  const score=best.slice(0,total).reduce((sum,photo)=>sum+(photo?.score||0),0)
  el('goal').textContent=(score===maxStars?'Golden lens':found()===total?'All '+total+' found!':
   'Find all '+total+' animals')+'  ·  '+score+'/'+maxStars+' stars'
  el('photoStorage').textContent=temporary?'Session only. Download the photos you want to keep.':
   'Best shots stay in this browser until you replace the island.'
  const plates=el('plates')
  plates.replaceChildren()
  species.forEach((name,i)=>{
   const photo=best[i]
   if(i===panda&&!photo)return
   const figure=document.createElement('figure')
   const picture=document.createElement(photo?'img':'div')
   if(photo){picture.alt=name+' in Matter Meadows';picture.src=photo.url}
   else{picture.className='empty';picture.textContent='Not found'}
   const label=document.createElement('figcaption')
   label.textContent=name+' '+stars(photo?.score||0)+(i===panda?' · Bonus':'')
   figure.append(picture,label)
   if(photo){
    const download=document.createElement('button')
    download.textContent='Save JPG'
    download.setAttribute('aria-label','Save '+name+' photo')
    download.onclick=()=>{
     const link=document.createElement('a')
     link.href=photo.url;link.download='Meadows-'+seed+'-'+name+'.jpg'
     link.click()
    }
    figure.append(download)
   }
   plates.append(figure)
  })
 }
 el('journalBtn').onclick=()=>{dialog.close();toggle()}
 el('back').onclick=toggle
 el('shoot').onclick=capture
 el('albumBtn').onclick=()=>showPanel(true)
 el('closeAlbum').onclick=()=>dialog.close()
 return {load,clear,toggle,down,panning,up,track,capture,renderAlbum,
  cancel(){drag=null},get active(){return active}}
})()
