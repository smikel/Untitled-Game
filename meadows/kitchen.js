// SPDX-License-Identifier: GPL-3.0-or-later
// A cooking campsite in the same editable 3D island, not a separate screen.
function createMeadowKitchen(){
 const key='matter-meadows-kitchen-v1'
 let state=newKitchenState(),tool=false,unlocked=false,target=null,mode='',station=null,selected=new Set()
 let generation=-1,dynamicStamp='',lastRender=0
 const group=new T.Group()
 group.name='Meadow Kitchen';group.visible=false;scene.add(group)
 const mats=new Map(),lowMotion=matchMedia('(prefers-reduced-motion: reduce)')
 const box=new T.BoxGeometry(1,1,1),round=new T.DodecahedronGeometry(1,0)
 const tube=new T.CylinderGeometry(1,1,1,12)
 const peak=new T.ConeGeometry(1,1,7),sphere=new T.SphereGeometry(1,13,9)
 function part(g,color,geometry,x,y,z,w,h,d,emissive=false){
  const id=color+'/'+emissive
  if(!mats.has(id))mats.set(id,new T.MeshLambertMaterial({color,flatShading:true,emissive:emissive?color:0,emissiveIntensity:.4}))
  const m=new T.Mesh(geometry,mats.get(id))
  m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m
 }
 function at(id,title,x,z,rise,make){
  const g=new T.Group();g.name=title;g.position.set(x,0,z);group.add(g)
  const item={id,title,x,z,rise,g,ground:null};make(g,item);return item
 }
 function plotMesh(g,p){
  part(g,0x67422f,box,0,.06,0,.88,.13,.72)
  for(const z of [-.39,.39])part(g,0xc78953,box,0,.11,z,1.05,.19,.105)
  for(const x of [-.485,.485])part(g,0xdca86b,box,x,.11,0,.105,.18,.72)
  p.soil=part(g,0x946245,box,0,.13,0,.82,.045,.64)
  p.plants=kitchenCrops.map((crop,i)=>{
   const q=new T.Group();q.position.y=.12;q.visible=false;g.add(q)
   const stem=part(q,0x377748,tube,0,.27,0,.045,.54,.045)
   const leaves=[]
   for(let a=0;a<5;a++){
    const t=a*2.4,dy=i===0?.23+a*.035:.19+a*.093
    const l=part(q,a%2?0x68ab47:0x3b8e4a,round,Math.sin(t)*.13,dy,Math.cos(t)*.13,.08,.048,.23)
    l.rotation.set(-.48,t,0,'YXZ');leaves.push(l)
   }
   const fruit=[]
   if(i===0){
    const h=part(q,crop.color,peak,0,.12,0,.112,.27,.112)
    h.rotation.z=Math.PI;fruit.push(h)
    fruit.push(part(q,0xfda14b,round,.012,.175,.026,.10,.052,.10))
   }else if(i===1){
    const ear=part(q,crop.color,sphere,.106,.48,0,.082,.183,.082)
    ear.rotation.z=-.4;fruit.push(ear)
    fruit.push(part(q,0xf3df7b,round,.16,.613,0,.045,.065,.045))
   }else for(const [x,y,z] of [[.095,.38,.07],[-.102,.46,.08],[.035,.56,-.075]])
    fruit.push(part(q,crop.color,sphere,x,y,z,.106,.092,.103))
   return {q,stem,leaves,fruit}
  })
 }
 const stations=[
  at('seeds','Wild seed patch',64,67.15,.53,(g,p)=>{
   part(g,0x91704d,round,0,.035,0,.46,.10,.40)
   p.stalks=[]
   for(let i=0;i<7;i++){
    const a=i*2.4,x=Math.sin(a)*.32,z=Math.cos(a)*.27,h=.40+(i%3)*.11
    part(g,0x5d8745,tube,x,h/2,z,.026,h,.026)
    p.stalks.push(part(g,[0xd9734d,0xf4d76b,0xe59a76][i%3],round,x,h,z,.092,.11,.088))
   }
  }),
  at('water','Blue spring',61.7,66.65,.38,g=>{
   part(g,0x529fa9,tube,0,.085,0,.49,.13,.49)
   part(g,0x84e4e7,tube,0,.159,0,.40,.021,.40,true)
   for(let i=0;i<9;i++){
    const t=i*2*Math.PI/9
    part(g,i%2?0xa6a99b:0x7d9b95,round,Math.cos(t)*.48,.125,Math.sin(t)*.48,.15,.14,.15)
   }
   part(g,0x54c7d0,sphere,.19,.31,-.2,.12,.12,.12,true)
  }),
  ...[61.9,64,66.1].map((x,i)=>at('bed'+i,'Garden bed '+(i+1),x,64.85,.37,plotMesh)),
  at('wood','Fallen log',67.65,66.7,.37,(g,p)=>{
   part(g,0x635044,tube,.18,.22,.15,.31,.43,.28)
   part(g,0xd6a778,tube,.18,.44,.15,.27,.036,.24)
   part(g,0x86614b,tube,.16,.462,.17,.145,.017,.135)
   p.log=new T.Group();g.add(p.log)
   for(const [x,z,rot] of [[-.22,.06,Math.PI*.41],[-.14,-.23,Math.PI*.55]]) {
    const branch=new T.Group();branch.position.set(x,.23,z);branch.rotation.z=rot
    part(branch,0x7a4d37,tube,0,0,0,.113,.66,.11)
    part(branch,0xdeb384,tube,0,-.337,0,.102,.028,.10)
    p.log.add(branch)
   }
  }),
  at('fire','Campfire ring',66.25,68.05,.36,(g,p)=>{
   part(g,0x705647,tube,0,.04,0,.46,.09,.46)
   for(let i=0;i<10;i++){
    const a=i*2*Math.PI/10
    part(g,i%2?0xa9a39d:0x777b83,round,Math.sin(a)*.48,.12,Math.cos(a)*.49,.145,.14,.137)
   }
   p.logs=new T.Group();g.add(p.logs)
   for(let i=0;i<2;i++){
    const log=part(p.logs,0x764932,tube,0,.10+i*.045,0,.077,.70,.077)
    log.rotation.set(Math.PI*.5,i*Math.PI*.48,0,'YXZ')
   }
   p.flame=new T.Group();g.add(p.flame)
   for(const [x,z,h,color] of [[.13,0,.48,0xf48131],[-.12,.06,.55,0xe9492d],[0,-.07,.68,0xffb93e],[-.018,.01,.43,0xffe17a]])
    part(p.flame,color,peak,x,h*.55,z,.16,h,.17,true)
   p.light=new T.PointLight(0xffa354,4.2,4.4,2);p.light.position.set(0,.58,0);g.add(p.light)
   p.pot=new T.Group();g.add(p.pot)
   part(p.pot,0x43545b,tube,0,.62,0,.28,.24,.28)
   part(p.pot,0xd19d5b,tube,0,.746,0,.29,.028,.29)
   for(const x of [-.31,.31])part(p.pot,0x574c42,box,x,.68,0,.10,.064,.121)
  })
 ]
 const camp=stations[0]
 function ground(s){
  const base=originalLevel(s.x,s.z)-eye
  if(base<sea+.18||solid(s.x,base+.71,s.z))return null
  // A garden prop does not float after a terrain edit. A buried spot returns
  // when restored; no crop or inventory is ever consumed by an edit.
  for(let y=base+.58;y>=base-1.15;y-=.06){
   if(solid(s.x,y,s.z)&&!solid(s.x,y+.24,s.z))return Math.max(sea+.02,y+.039)
  }
  return null
 }
 const hud=$('kitchenHud'),action=$('kitchenAction'),cue=$('kitchenCue')
 const badge=$('kitchenBadge'),panel=$('kitchenPanel')
 const controls=$('kitchenControls'),book=$('kitchenContents')
 const label=(el,value)=>{if(el.textContent!==value)el.textContent=value}
 const active=()=>tool&&ready&&!drawing.active&&!flying&&!fishing.active&&!stretch.active&&!photos.active
 function save(){
  if(!db)return false
  try{localStorage.setItem(key,JSON.stringify({seed,unlocked,state}));return true}catch{return false}
 }
 function load(){
  state=newKitchenState();tool=false;unlocked=false;generation=-1
  try{
   const raw=JSON.parse(localStorage.getItem(key))
   if(raw?.seed===seed&&raw.unlocked===true){unlocked=true;state=restoreKitchenState(raw.state)}
  }catch{}
 }
 function clear(){try{localStorage.removeItem(key)}catch{}}
 function go(){
  if(drawing.active)drawing.toggle()
  enterMeadow(64,70)
  draw()
  notice('Meadow kitchen · Wild seeds are just ahead.')
 }
 function toggle(){
  if(!ready||photos.active)return
  if(dialog.open)dialog.close()
  if(tool&&!drawing.active){leave();return}
  if(drawing.active||fishing.active||stretch.active){
   resetInput();stretch.leave()
   if(drawing.active)drawing.toggle()
  }
  tool=true;unlocked=true;save()
  if(Math.hypot(camera.position.x-64,camera.position.z-66)>14)go()
  else draw()
 }
 function leave(){
  tool=false;badge.hidden=true;if(dialog.open&&!panel.hidden)dialog.close();draw()
  forage.update()
 }
 function plotIndex(s){return Number(s.id.at(-1))}
 function status(s,now=Date.now()){
  if(!s)return {title:'Meadow kitchen',detail:'Look at the seed patch, spring, beds, wood or fire.',action:''}
  if(s.id==='seeds')return {title:s.title, detail:state.seedReady>now?'Seed heads are refilling.':'Gather all three crops to grow.',action:'Gather seeds'}
  if(s.id==='water')return {title:s.title,detail:'Refill your flask for three pours.',action:'Fill flask'}
  if(s.id==='wood')return {title:s.title,detail:state.woodReady>now?'This pile is resting.':state.woodHits?'One more chop splits it.':'Two chops split a log for firewood.',action:'Chop log'}
  if(s.id==='fire'){
   if(state.fire==='empty')return {title:s.title,detail:'Needs two pieces of firewood.',action:'Build fire'}
   if(state.fire==='ready')return {title:s.title,detail:'Wood is stacked and ready.',action:'Light fire'}
   return {title:'Lit campfire',detail:state.heat+' cooking '+(state.heat===1?'batch left.':'batches left.'),action:'Cook at fire'}
  }
  const p=state.plots[plotIndex(s)],g=kitchenStage(p,now)
  if(g==='empty')return {title:s.title,detail:'Choose which crop grows here.',action:'Plant a seed'}
  const name=kitchenCrops[p.crop].name
  if(g==='dry')return {title:name+' seed',detail:'Dry soil · One pour wakes it up.',action:'Water '+name.toLowerCase()}
  if(g==='ripe')return {title:'Ripe '+name.toLowerCase(),detail:'Ready for your pot.',action:'Harvest '+name.toLowerCase()}
  return {title:g==='sprout'?name+' sprout':name+' growing',detail:'The soil is wet. Try another bed or the fire.',action:''}
 }
 const point=new T.Vector3()
 function update(now=Date.now()){
  const current=active()
  const eyePos=sceneCamera().position
  group.visible=unlocked&&ready&&Math.hypot(eyePos.x-camp.x,eyePos.z-camp.z)<32
  hud.hidden=!current;document.body.classList.toggle('kitchen-active',current)
  label($('kitchenToggle'),tool&&!drawing.active?'Leave kitchen':'Meadow kitchen')
  $('kitchenToggle').setAttribute('aria-pressed',String(tool&&!drawing.active))
  if(group.visible){
   if(generation!==meshVersion){
    generation=meshVersion
    for(const s of stations){
     s.ground=ground(s);s.g.visible=s.ground!==null
     if(s.g.visible)s.g.position.y=s.ground
    }
   }
   const readySeeds=state.seedReady<=now,readyWood=state.woodReady<=now
   for(const m of camp.stalks)m.visible=readySeeds
   const wood=stations[5];wood.log.visible=readyWood
   wood.log.rotation.y=state.woodHits?.31:0
   for(let i=0;i<3;i++){
    const p=state.plots[i],stage=kitchenStage(p,now),bed=stations[i+2]
    bed.soil.material=matsForSoil(p?.wateredAt?0x5d493c:0x946245)
    for(const [crop,plant] of bed.plants.entries()){
     plant.q.visible=p?.crop===crop
     if(!plant.q.visible)continue
     plant.q.scale.setScalar({dry:.16,sprout:.43,leafy:.72,ripe:1}[stage])
     for(const m of plant.fruit)m.visible=stage==='ripe'
    }
   }
   const fire=stations[6]
   fire.logs.visible=state.fire!=='empty'
   fire.flame.visible=fire.pot.visible=fire.light.visible=state.fire==='lit'
   if(fire.flame.visible&&!lowMotion.matches)
    fire.flame.scale.y=1+Math.sin(now/115)*.1
  }
  if(!current){target=null;badge.hidden=true;return}
  let chosen=null,best=Infinity
  if(group.visible){
   camera.updateMatrixWorld()
   for(const s of stations)if(s.g.visible){
    point.set(s.x,s.ground+s.rise,s.z)
    const score=visibleScore(point,4.8)
    if(score<best){best=score;chosen=s}
   }
  }
  target=chosen
  const info=status(target,now)
  label($('kitchenTarget'),info.title)
  label(cue,info.detail)
  label(action,info.action?info.action+(mouse?' (E)':''):'')
  action.hidden=!info.action
  badge.hidden=!target||dialog.open
  if(!badge.hidden){
   point.set(target.x,target.ground+target.rise+.16,target.z).project(camera)
   badge.style.left=Math.max(9,Math.min(91,(point.x+1)*50))+'%'
   badge.style.top=Math.max(14,Math.min(80,(1-point.y)*50))+'%'
  }
  label($('kitchenPocket'),'💧 '+state.water+' · 🪵 '+state.wood+' · Harvest '+state.crops.reduce((a,b)=>a+b,0))
 }
 function matsForSoil(color){
  const id=color+'/false'
  if(!mats.has(id))mats.set(id,new T.MeshLambertMaterial({color,flatShading:true}))
  return mats.get(id)
 }
 function tick(){
  if(!group.visible)return
  const now=Date.now(),stamp=state.plots.map(p=>kitchenStage(p,now)).join()+ (state.seedReady>now)+(state.woodReady>now)
  if(stamp===dynamicStamp&&(state.fire!=='lit'||now-lastRender<135))return
  dynamicStamp=stamp;lastRender=now;draw()
 }
 function outcome(result){
  if(result.ok)save()
  draw();notice(result.message)
 }
 function run(which,arg,other){outcome(kitchenAction(state,which,Date.now(),arg,other))}
 function interact(){
  if(!active()||dialog.open)return
  update()
  if(!target)return notice('Look at a nearby kitchen spot. Move closer if you need to.')
  if(target.id==='seeds')return run('seeds')
  if(target.id==='water')return run('water')
  if(target.id==='wood')return run('chop')
  if(target.id==='fire'){
   if(state.fire!=='lit')return run('fire')
   if(state.crops.every(n=>!n))return notice('Harvest an ingredient before cooking.')
   return open('cook',target)
  }
  const i=plotIndex(target)
  if(state.plots[i])return run('tend',i)
  if(state.seeds.every(n=>!n))return notice('Gather seeds from the wild patch first.')
  open('plant',target)
 }
 function control(text,primary=false){
  const b=document.createElement('button');b.type='button';b.textContent=text
  if(primary)b.className='kitchen-primary'
  return b
 }
 function requireReach(s){
  point.set(s.x,s.ground+s.rise,s.z)
  return active()&&s.g.visible&&Number.isFinite(visibleScore(point,4.8))
 }
 function open(which,s=null){
  resetInput()
  if(document.pointerLockElement)document.exitPointerLock()
  mode=which;station=s;selected=new Set()
  $('guide').hidden=true;$('album').hidden=true;panel.hidden=false
  dialog.classList.remove('album')
  renderPanel();dialog.showModal();$('kitchenClose').focus();badge.hidden=true
 }
 function summary(el,text){
  const p=document.createElement('p');p.textContent=text;el.append(p);return p
 }
 function renderPanel(){
  controls.replaceChildren();book.replaceChildren()
  if(mode==='plant'){
   label($('kitchenTitle'),'Plant '+station.title.toLowerCase())
   label($('kitchenPanelNote'),'Pick one seed. You can grow a different crop in each bed.')
   kitchenCrops.forEach((crop,i)=>{
    const b=control(crop.icon+' '+crop.name+' · '+state.seeds[i])
    b.dataset.crop=i;b.disabled=!state.seeds[i];controls.append(b)
    b.onclick=()=>{
     if(!requireReach(station)){dialog.close();return notice('Move back to the bed.')}
     dialog.close();run('plant',plotIndex(station),i)
    }
   })
   return
  }
  if(mode==='cook'){
   label($('kitchenTitle'),'Cook at the campfire')
   label($('kitchenPanelNote'),'Choose one or more ingredients to try. Nothing is spent until you press Cook.')
   const line=summary(book,'')
   const cook=control('Cook',true);cook.id='kitchenCook'
   const paint=()=>{
    label(line,selected.size?'In your pot: '+[...selected].map(i=>kitchenCrops[i].name).join(', '):'Your pot is empty.')
    cook.disabled=!selected.size
    label(cook,selected.size?'Cook '+selected.size+' '+(selected.size===1?'ingredient':'ingredients'):'Cook')
   }
   kitchenCrops.forEach((crop,i)=>{
    const b=control(crop.icon+' '+crop.name+' · '+state.crops[i])
    b.dataset.ingredient=i;b.disabled=!state.crops[i];b.setAttribute('aria-pressed','false')
    b.onclick=()=>{
     if(selected.has(i))selected.delete(i);else selected.add(i)
     b.setAttribute('aria-pressed',String(selected.has(i)));paint()
    }
    controls.append(b)
   })
   book.append(cook);paint()
   cook.onclick=()=>{
    if(!requireReach(station)){dialog.close();return notice('Move back to the campfire.')}
    const r=kitchenAction(state,'cook',Date.now(),[...selected])
    if(!r.ok){label(line,r.message);return}
    save();mode='dish';station=r.dish;renderPanel()
    $('kitchenClose').focus();draw()
   }
   return
  }
  if(mode==='dish'){
   label($('kitchenTitle'),station.icon+' '+station.name)
   label($('kitchenPanelNote'),station.hint+' Saved in your dish book.')
   summary(book,'You can eat a serving later to restore up to 55 stamina.')
   const close=control('Back to the meadow',true);close.onclick=()=>dialog.close();controls.append(close)
   return
  }
  label($('kitchenTitle'),'Meadow kitchen')
  label($('kitchenPanelNote'),'Gather seeds → plant → water → harvest. Chop a log, stack and light the fire, then try a combination.')
  const campButton=control('Go to camp');campButton.onclick=()=>{dialog.close();go()};controls.append(campButton)
  summary(book,'Seeds: '+kitchenCrops.map((c,i)=>c.name+' '+state.seeds[i]).join(' · '))
  summary(book,'Produce: '+kitchenCrops.map((c,i)=>c.name+' '+state.crops[i]).join(' · '))
  summary(book,'Water '+state.water+' / 3 · Firewood '+state.wood)
  const h=document.createElement('h3');h.textContent='Dish discoveries';book.append(h)
  if(!state.seen.length)summary(book,'Nothing yet. Try two different crops in your first pot.')
  for(const d of kitchenRecipes.filter(d=>state.seen.includes(d.id))){
   const row=document.createElement('div');row.className='kitchen-book-row'
   const item=document.createElement('span');item.textContent=d.icon+' '+d.name;row.append(item)
   const servings=state.dishes[d.id]||0,b=control('Eat · '+servings);b.disabled=!servings
   b.onclick=()=>{
    const r=kitchenAction(state,'eat',Date.now(),d.id,stamina)
    if(!r.ok){label($('kitchenPanelNote'),r.message);return}
    stamina=r.stamina;save();meters();renderPanel();label($('kitchenPanelNote'),r.message)
   }
   row.append(b);book.append(row)
  }
 }
 $('kitchenToggle').onclick=toggle
 $('kitchenLeave').onclick=leave
 $('kitchenBook').onclick=()=>open('book')
 $('kitchenClose').onclick=()=>dialog.close()
 action.onclick=interact
 return {active,load,clear,update,tick,interact,leave}
}
