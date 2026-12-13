const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/'
const picnic='matter-meadows-picnic-v1'
async function play(browser,mobile){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']()
 const visible=id=>p.locator('#'+id).isVisible()
 const note=()=>p.locator('#notice').innerText()
 const record=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),picnic)
 const count=async()=>(await record()).bag.reduce((n,x)=>n+x,0)
 const pet=()=>p.evaluate(()=>companion.current?.id)
 const reload=async()=>{await p.reload();await p.waitForFunction(()=>ready)}
 const world=()=>p.evaluate(()=>[reserve,changed.size,stroke.size,undo.length])
 const heart=()=>p.evaluate(()=>scene.getObjectByName('Companion heart').visible)
 // Reproducible normal island. No staged positions, bag injections or
 // synthetic hunger on the first gather, adoption, walk or save/reload.
 await p.addInitScript(n=>{Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)},mobile?456:21)
 await p.goto(url);await p.waitForFunction(()=>ready)
 const before=await world()
 assert.equal(await record(),null)
 assert(!await visible('foraging')&&!await visible('release'))
 await press('view')
 await p.waitForFunction(()=>!$('pick').hidden)
 assert(!await visible('feed')&&!await visible('eat'))
 assert(await p.evaluate(()=>{
  const food=scene.getObjectByName('Forage')
  // Both pickup meshes, not just their labels, really start in view.
  return food.visible&&['berries','mushrooms'].every(name=>food.children.some(m=>
   m.name===name&&m.visible&&Number.isFinite(visibleScore(m.position.clone().add(new THREE.Vector3(0,.3,0)),4.5))))
 }))
 if(!mobile){
  await p.keyboard.press('t')
  assert.match(await note(),/berries/)
  assert.equal(await pet(),undefined)
 }
 const picked=[]
 for(let i=0;i<2;i++){
  const label=await p.locator('#pickLabel').innerText()
  picked.push(label)
  if(mobile)await press('pick')
  else await p.keyboard.press('x')
  assert.match(await note(),/Picked 2/)
  assert.equal(await count(),2*(i+1))
 }
 assert.deepEqual(picked.sort(),['Pick berries','Pick mushrooms'])
 assert(!await visible('pick'))
 await p.waitForFunction(()=>!$('feed').hidden)
 assert.match(await p.locator('#offer').innerText(),/1 berry.*Make pet/)
 if(mobile)await press('feed')
 else await p.keyboard.press('t')
 const id=await pet()
 assert(id&&await heart())
 assert.match(await note(),new RegExp('Your '+id.split(':')[0]+' will follow'))
 assert.equal(await count(),3)
 assert.deepEqual(await world(),before)
 await p.waitForFunction(()=>!companion.current.walk&&companion.current.model.visible)
 const [start,petZ]=await p.evaluate(()=>[camera.position.z,companion.current.model.position.z])
 const touch=mobile&&await p.context().newCDPSession(p)
 if(mobile){
  const r=await p.locator('#pad').boundingBox()
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+50,y:r.y+78}]})
 }else await p.keyboard.down('s')
 await p.waitForFunction(z=>camera.position.z>z+3.2,start,{timeout:9000})
 if(mobile)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 else await p.keyboard.up('s')
 await p.waitForFunction(z=>{
  const q=companion.current.model.position,c=camera.position
  return q.z>z+1.8&&Math.hypot(c.x-q.x,c.z-q.z)<2.55&&companion.current.model.visible
 },petZ,{timeout:7000})
 assert.equal(await pet(),id)
 assert.deepEqual(await world(),before)
 await press('view')
 assert(!await visible('foraging')&&!await heart())
 await reload()
 assert.equal(await pet(),id)
 assert.equal(await count(),3)
 assert.deepEqual(await world(),before)
 assert(!await visible('foraging')&&!await heart())
 await press('view')
 await p.waitForFunction(()=>companion.current.model.visible&&scene.getObjectByName('Companion heart').visible)
 if(mobile){
  await press('help')
  assert.match(await p.locator('#releaseLabel').innerText(),new RegExp(id.split(':')[0]))
  await press('release')
  assert.match(await note(),/free to roam/)
  assert.equal(await pet(),undefined)
  assert((await record()).friends.includes(id))
  assert(!await heart())
  assert.deepEqual(errors,[])
  console.log('Touch: pick both foods, feed, walk, follow, reload and release passed')
  await p.close();return
 }

 // Sculpt over the actual companion and then undo it. It must find safe
 // ground but never own any terrain samples, block edits, or spend food.
 await p.evaluate(()=>{
  const q=companion.current.model.position,x=Math.round(q.x*4),z=Math.round(q.z*4)
  for(let i=x-2;i<=x+2;i++)for(let j=z-2;j<=z+2;j++)
   for(let h=23;h<=31;h++)change(index(i,h,j),110,6)
  rebuildDirty();finish();draw()
 })
 await p.waitForFunction(()=>{
  const q=companion.current.model.position
  return companion.current.model.visible&&!solid(q.x,q.y+.3,q.z)&&solid(q.x,q.y-.25,q.z)
 })
 assert.equal(await pet(),id)
 await press('undo')
 assert.equal((await world())[3],0)
 assert.equal(await count(),3)
 // Companions remain photographable; the heart is not burned into photos.
 await p.keyboard.press('p')
 assert(!await visible('foraging')&&!await heart())
 await p.evaluate(()=>{
  const head=companion.current.head.getWorldPosition(new THREE.Vector3())
  camera.lookAt(head);draw()
 })
 await press('shoot')
 assert(await p.evaluate(()=>JSON.parse(localStorage.getItem('matter-meadows-wildlife-v1')).best[companion.current.species]?.score>0))
 await press('back')
 await p.keyboard.press('h')

 // Controlled secondary interactions: clear target, blocked target,
 // every species as a pet, switching and protection of current/former pets.
 const stage=async index=>p.evaluate(index=>{
  home()
  for(const a of animals)if(a!==companion.current){a.model.visible=false;a.returnAfter=Infinity}
  const a=animals[index]
  a.model.visible=true;a.returnAfter=0;a.walk=false;a.time=60
  a.heading=a.model.rotation.y=0
  a.base=5.75;a.model.position.set(64,5.75,66)
  draw();forage.update()
 },index)
 const other=id==='fox:0'?2:1
 await stage(other)
 await p.evaluate(()=>{
  for(let x=244;x<=268;x++)for(let y=23;y<=33;y++)change(index(x,y,269),110,6)
  rebuildDirty();finish();draw();forage.update()
 })
 await p.keyboard.press('t')
 assert.equal(await count(),3)
 assert.equal(await pet(),id)
 await press('undo')
 // Other food sources include catches (the real cast/reel loop is
 // covered separately by fishing.cjs). Penguins prefer a fish if held.
 await p.evaluate(()=>{forage.catchFish();forage.catchFish()})
 for(const i of [other,3,4,0,2]){
  await stage(i)
  await p.waitForFunction(i=>animalTarget()===animals[i]&&!$('feed').hidden,i)
  if(i===3)assert.match(await p.locator('#offer').innerText(),/fish/)
  assert.match(await p.locator('#offer').innerText(),/Swap pet/)
  const n=await count()
  await press('feed')
  assert.equal(await count(),n-1)
  assert(await p.evaluate(i=>companion.current===animals[i]&&animals.length===10,i))
 }
 assert.equal(await count(),0)
 assert.equal(await pet(),'chick:0')
 await press('help');await p.locator('#advanced summary').click()
 await press('limited');await press('done')
 for(const i of [2,4]){
  await stage(i)
  await p.evaluate(()=>{stamina=25;recoverAfter=performance.now()+60000;meters();forage.update()})
  await p.keyboard.press('g')
  assert.match(await note(),/Friends are safe/)
  assert(await p.evaluate(i=>animals[i].model.visible&&stamina===25,i))
  assert(!await visible('eat'))
 }
 // A held fish is eaten instead of a visible animal.
 await p.evaluate(()=>{forage.catchFish();forage.update()})
 await press('eat')
 assert.match(await note(),/Ate fish.*\+35 stamina/)
 assert.equal(await count(),0)
 assert.equal(await pet(),'chick:0')
 await press('help');await press('release')
 await reload()
 assert.equal(await pet(),undefined)
 assert((await record()).friends.includes('chick:0'))
 assert.equal(await p.locator('#found').innerText(),'1/5')
 // Ignore untrusted food counts, missing pet identities and other islands.
 await p.evaluate(key=>{
  localStorage.setItem(key,JSON.stringify({seed,bag:[-7,3.5,99],friends:['unknown'],pet:'unknown'}))
  forage.load()
 },picnic)
 assert.equal(await pet(),undefined)
 assert.equal(await p.evaluate(()=>forage.fish),9)
 await p.evaluate(key=>{
  localStorage.setItem(key,JSON.stringify({seed:seed+1,bag:[1,2,3],friends:['fox:0'],pet:'fox:0'}))
  forage.load()
 },picnic)
 assert.equal(await pet(),undefined)
 assert.equal(await p.evaluate(()=>forage.fish),0)
 await press('help');await p.locator('#islandSettings summary').click()
 p.once('dialog',d=>d.accept())
 await Promise.all([p.waitForEvent('load'),press('new')])
 await p.waitForFunction(()=>ready)
 assert.equal(await record(),null)
 assert.equal(await pet(),undefined)
 assert.deepEqual(errors,[])
 console.log('Desktop: gathering, companions, collision, photo, all species, food, protection, save compatibility and island reset passed')
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  await play(browser,true)
  await play(browser,false)
 }finally{await browser.close()}
})()
