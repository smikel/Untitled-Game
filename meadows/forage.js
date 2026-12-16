// A small pocket, not another resource meter. Only saved identities and food
// counts matter; the patches themselves are local scenery, never terrain.
function createForage(){
 const key='matter-meadows-picnic-v1',limit=9
 const single=['berry','mushroom','fish'],plural=['berries','mushrooms','fish']
 const bag=[0,0,0],friends=new Set(),picked=new Set()
 const plants=new T.Group(),patches=[]
 plants.name='Forage';scene.add(plants);plants.visible=false
 const round=new T.DodecahedronGeometry(1)
 const cap=new T.SphereGeometry(1,9,5,0,Math.PI*2,0,Math.PI*.54)
 const colors=new Map()
 function part(parent,color,x,y,z,w,h,d,geo=round){
  if(!colors.has(color))colors.set(color,new T.MeshLambertMaterial({color,flatShading:true}))
  const m=new T.Mesh(geo,colors.get(color))
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
  return m
 }
 const berries=new T.Group(),mushrooms=new T.Group()
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,x=Math.sin(a),z=Math.cos(a)
  const leaf=part(berries,i%2?0x208350:0x36944f,.17*x,.2,.17*z,.13,.14,.26)
  leaf.rotation.set(-.48,a,0,'YXZ')
  part(berries,0xe91f52,.2*x,.4+.05*(i%2),.2*z,.126,.133,.126)
 }
 part(berries,0xf53460,0,.51,0,.14,.14,.14)
 part(berries,0x228550,.065,.65,0,.125,.046,.069).rotation.z=.48
 for(const [x,z,size] of [[-.09,-.03,1],[.2,.14,.69]]){
  const m=new T.Group()
  part(m,0xffe4be,0,.185,0,.107,.234,.107)
  part(m,0x9152e2,0,.32,0,.257,.194,.257,cap)
  part(m,0xffedc9,0,.507,0,.064,.017,.064)
  for(let i=0;i<5;i++){
   const a=i*2*Math.PI/5
   part(m,0xffedc9,.182*Math.cos(a),.447,.182*Math.sin(a),.044,.036,.044)
  }
  m.scale.setScalar(size);m.position.set(x,0,z);mushrooms.add(m)
 }
 // Reuse a bounded pool; put both foods in the first view of the meadow.
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)for(const type of [0,1]){
  const m=(type?mushrooms:berries).clone()
  m.name=plural[type];plants.add(m);patches.push({m,i,j,type})
 }
 function playing(){
  return ready&&!drawing.active&&!stretch.active&&!photos.active&&!fishing.active
 }
 function showPlants(){plants.visible=playing()}
 function patchTarget(){
  const c=camera.position
  const cx=Math.round((c.x-64)/9),cz=Math.round((c.z-68)/9)
  let best=Infinity,target=null
  for(const patch of patches){
   const {m,i,j,type}=patch
   const x=64+(cx+i)*9+(type?1.01:-1.09),z=67+(cz+j)*9+(type?0:.17)
   const key=x+','+z,distance=Math.hypot(c.x-x,c.z-z)
   // No refill timer. Leave a patch behind to let it grow back.
   if(distance>7)picked.delete(key)
   m.visible=false
   if(distance>10||picked.has(key)||x<low/4+1||z<low/4+1||x>high/4-1||z>high/4-1)continue
   if(patch.key!==key){
    patch.key=key
    const col=index(Math.round(x*4),0,Math.round(z*4))
    let h=0
    while(h<64&&baseSample(col+h*Y)[0]>0)h++
    const below=baseSample(col+(h-1)*Y)[0],above=baseSample(col+h*Y)[0]
    patch.y=(h-1+below/(below-above))/4
   }
   const y=patch.y
   if(!Number.isFinite(y)||y<sea||!solid(x,y-.14,z)||solid(x,y+.14,z)||solid(x,y+.46,z))continue
   m.position.set(x,y-.035,z);m.visible=true
   if(distance>4.5||bag[type]>=limit)continue
   const score=visibleScore(new T.Vector3(x,y+.3,z),4.5)
   if(score<best){best=score;target=patch}
  }
  return target
 }
 function save(){
  if(!db)return false
  try{
   localStorage.setItem(key,JSON.stringify({seed,bag,friends:[...friends],pets:companion.pets.map(a=>a.id)}))
   return true
  }catch{return false}
 }
 function clear(){
  try{localStorage.removeItem(key)}catch{}
 }
 function load(){
  bag.fill(0);friends.clear();picked.clear()
  let data
  try{data=db&&JSON.parse(localStorage.getItem(key))}catch{}
  if(data?.seed!==seed||!Array.isArray(data.bag)||!Array.isArray(data.friends))data=null
  if(data){
   bag.forEach((_,i)=>{if(Number.isInteger(data.bag[i]))bag[i]=clamp(data.bag[i],0,limit)})
   for(const a of animals)if(data.friends.includes(a.id))friends.add(a.id)
  }
  // Older records hold a single "pet". Only restore known friends on
  // this island, in adoption order. Duplicate or excess entries are safe.
  const ids=Array.isArray(data?.pets)?data.pets:[data?.pet]
  const roster=animals.filter(a=>friend(a)&&ids.includes(a.id))
  roster.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id))
  companion.restore(roster)
  if(data?.pet&&!Array.isArray(data.pets)&&roster.length)save()
  showPets();update()
 }
 const friend=a=>friends.has(a.id)
 const amount=i=>bag[i]+' '+(bag[i]===1?single[i]:plural[i])
 const berryHint=a=>(a.species===panda?'Pandas':'Squirrels')+' like berries'
 const fishHint=a=>(a.species===penguin?'Penguins':'Foxes')+' love fish! More → Go fishing'
 function first(a){
  if(berryEater(a))return bag[0]?0:-1
  return prefersFish(a)&&bag[2]?2:bag.findIndex(n=>n>0)
 }
 function label(id,text){
  if($(id).textContent!==text)$(id).textContent=text
 }
 function update(){
  const contents=bag.map((count,i)=>count?amount(i):null).filter(Boolean).join(' · ')
  $('foodStored').hidden=!contents;label('foodStored',contents)
  showPlants()
  if(!plants.visible){$('foraging').hidden=true;return}
  const a=animalTarget(),patch=patchTarget()
  // A friend in the foreground should not block the next adoption.
  // Eating still targets the nearest animal, including its protection.
  const target=companion.has(a)?animalTarget(true):a
  const food=first(target),canFeed=target&&food>=0
  $('foraging').hidden=!(a||patch||food>=0&&stamina<100)
  $('pick').hidden=!patch
  $('feed').hidden=!canFeed
  if(patch)label('pickLabel','Pick '+plural[patch.type])
  if(canFeed){
   const full=companion.full
   label('feedLabel',full?'2 pets already':'Feed '+animalNames[target.species])
   label('offer',full?'See pets in More':'1 '+single[food]+(companion.pets.length?' · Second pet':' · Make pet'))
  }
  let prompt=contents
  if(target&&!companion.full&&food<0){
   if(berryEater(target))prompt=berryHint(target)
   else if(prefersFish(target))prompt=fishHint(target)
   else if(!patch)prompt='Find berries or mushrooms to make a pet'
  }
  $('pouch').hidden=!prompt;label('pouch',prompt)
  // Keep eating in a different corner. Never turn a friend into a meal.
  const wild=metered()&&a&&!berryEater(a)&&!friend(a)
  const meal=first()
  $('eat').hidden=stamina>=100||meal<0&&!wild
  label('eatLabel',meal>=0?'Eat '+single[meal]:wild?'Eat '+animalNames[a.species]:'Eat')
 }
 function result(message){
  const saved=save()
  update();draw()
  notice(message+(saved?'':' · Session only'))
 }
 function pick(){
  if(!playing()||dialog.open)return
  camera.updateMatrixWorld()
  const patch=patchTarget()
  if(!patch)return notice('Walk closer to berries or mushrooms')
  const n=Math.min(2,limit-bag[patch.type])
  bag[patch.type]+=n;picked.add(patch.key)
  result('Picked '+n+' '+(n===1?single[patch.type]:plural[patch.type])+' · '+amount(patch.type)+' held')
 }
 function feed(){
  if(!playing()||dialog.open)return
  if(companion.full)return showPanel(false)
  const a=animalTarget(true)
  if(!a)return notice(animalTarget()?'Already your pet!':'Face an animal within '+eatRange+' m')
  const food=first(a)
  if(food<0){
   if(berryEater(a))return notice(berryHint(a)+'! Look for a pink bush.')
   return notice(prefersFish(a)?fishHint(a):'Pick berries or mushrooms, or catch a fish')
  }
  if(!companion.add(a))return
  bag[food]--;friends.add(a.id);showPets()
  result('♥ '+(food===2?'You shared a fish! ':'')+'Your '+animalNames[a.species]+' will follow you!')
 }
 function showPets(){
  const list=$('petList'),pets=companion.pets
  list.hidden=!pets.length;list.replaceChildren()
  if(companion.full){
   const hint=document.createElement('p')
   hint.textContent='Two pets can follow. Let one roam to make room.'
   list.append(hint)
  }
  for(const a of pets){
   const button=document.createElement('button')
   button.dataset.pet=a.id
   button.style.setProperty('--heart',companion.color(a))
   button.textContent='Let the '+a.shade+' '+animalNames[a.species]+' roam'
   button.onclick=()=>release(a)
   list.append(button)
  }
 }
 function release(a){
  if(!companion.has(a))return
  dialog.close();companion.remove(a);showPets()
  if(a.species===panda){a.model.visible=false;return result('Your panda went back to the bamboo')}
  result('Your '+a.shade+' '+animalNames[a.species]+' is free to roam')
 }
 function eat(){
  const food=first()
  if(food<0)return null
  bag[food]--;save()
  return single[food]
 }
 function catchFish(){
  if(bag[2]>=limit)return 'Fish pouch full · '+limit+' held'
  bag[2]++
  return save()?bag[2]:'Fish caught! · '+bag[2]+' held this session'
 }
 return {load,clear,showPlants,update,pick,feed,eat,friend,catchFish,
  get fish(){return bag[2]}}
}
