const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'

async function play(browser,mobile){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1060,height:640},isMobile:mobile,hasTouch:mobile})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']()
 const text=id=>p.locator('#'+id).innerText()
 const record=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('matter-meadows-picnic-v1')))
 // Put one real animal in clear view. Don't depend on where it wandered.
 const face=async id=>{
  const seen=await p.evaluate(id=>{
   home()
   for(const a of animals)if(!companion.has(a)){
    a.model.visible=a.id===id
    a.returnAfter=a.model.visible?0:Infinity
    if(!a.model.visible)continue
    a.walk=false;a.time=60;a.heading=a.model.rotation.y=0
    a.base=5.75;a.model.position.set(64,5.75,66)
   }
   draw();forage.update()
   return animalTarget(true)?.id
  },id)
  assert.equal(seen,id)
 }
 await p.addInitScript(n=>{Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)},mobile?456:21)
 await p.goto(url);await p.waitForFunction(()=>ready)
 await press('view')
 for(const [id,name] of [['penguin:0','Penguins'],['fox:0','Foxes']]){
  await face(id)
  assert(await p.locator('#feed').isHidden())
  assert.equal(await text('pouch'),name+' love fish! More → Go fishing')
  if(!mobile){
   await p.keyboard.press('t')
   assert.equal(await text('notice'),await text('pouch'))
  }
  assert.equal(await record(),null)
 }
 await press('pick');await press('pick')
 // Ordinary snacks still work without fishing. fishing.cjs covers the cast
 // and reel; here we use that same successful catch path to fill the pouch.
 assert.match(await text('offer'),/1 berry/)
 await p.evaluate(()=>{for(let i=0;i<3;i++)forage.catchFish()})
 const pets=[]
 for(const species of ['fox','penguin']){
  const id=species+':0'
  await face(id)
  assert.equal(await text('feedLabel'),'Feed '+species)
  assert.equal(await text('offer'),'1 fish · '+(pets.length?'Second pet':'Make pet'))
  if(mobile)await press('feed')
  else await p.keyboard.press('t')
  pets.push(id)
  assert.match(await text('notice'),new RegExp('shared a fish! Your '+species+' will follow'))
  const saved=await record()
  assert.deepEqual(saved.bag,[2,2,3-pets.length])
  assert.deepEqual(saved.friends,pets)
  assert.deepEqual(saved.pets,pets)
  // Repeating without a new target cannot spend another fish.
  if(pets.length===1){
   assert(await p.locator('#feed').isHidden())
   await p.keyboard.press('t')
   assert.deepEqual(await record(),saved)
  }
 }
 await face('fox:1')
 assert.equal(await text('feedLabel'),'2 pets already')
 const full=await record()
 await press('feed')
 assert(await p.evaluate(()=>dialog.open))
 assert.deepEqual(await record(),full)
 await p.reload();await p.waitForFunction(()=>ready)
 assert.deepEqual(await p.evaluate(()=>[forage.fish,companion.pets.map(a=>a.id)]),[1,pets])
 assert.deepEqual(errors,[])
 await p.close()
 console.log(mobile?'Touch':'Desktop','fish hints, fox and penguin feeding, snack priority, full slots and reload passed')
}

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{await play(browser,true);await play(browser,false)}finally{await browser.close()}
})()
