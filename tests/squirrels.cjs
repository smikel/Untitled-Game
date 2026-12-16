const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'
async function play(b,mobile){
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1060,height:640},hasTouch:mobile,isMobile:mobile})
 p.setDefaultTimeout(8000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']()
 const touch=mobile&&await p.context().newCDPSession(p)
 async function look(left,down=0){
  if(mobile){
   for(const [type,x,y] of [['touchStart',215,355],['touchMove',215-left,355+down],['touchEnd',0,0]])
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
   // Let Chromium finish the swipe before the next, separate tap.
   await p.waitForTimeout(650)
  }else{
   await p.mouse.move(530,320);await p.mouse.down({button:'middle'})
   await p.mouse.move(530-left,320+down);await p.mouse.up({button:'middle'})
  }
 }
 async function afterSwipe(id){
  await press(id)
  if(!mobile)return
  // A fast synthetic swipe can suppress the next click. Retry once only
  // when nothing happened and the same action is still available.
  await p.waitForTimeout(220)
  if(id==='feed'&&await p.evaluate(()=>!companion.pets.length&&animalTarget()?.id==='squirrel:0'&&
    !$('feed').hidden&&$('feedLabel').textContent==='Feed squirrel'))await press('feed')
  if(id==='help'&&!await p.evaluate(()=>dialog.open))await press('help')
 }
 const reload=async()=>{await p.reload();await p.waitForFunction(()=>ready)}
 // Fresh test context. Pick the island, not the animals, camera or food.
 await p.addInitScript(n=>{Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)},mobile?456:21)
 await p.goto(url);await p.waitForFunction(()=>ready)
 if(await p.evaluate(()=>seed!==2098)){
  await p.evaluate(()=>new Promise((resolve,reject)=>{
   const tx=db.transaction('world','readwrite')
   tx.objectStore('world').put(2098,'seed')
   tx.oncomplete=()=>resolve();tx.onabort=reject
  }))
  await reload()
 }
 const coats=()=>p.evaluate(()=>animals.filter(a=>a.species===squirrel).map(a=>[a.id,a.shade,
  a.model.children.find(m=>m.isMesh).material.color.getHex()]))
 const initial=await coats()
 assert.deepEqual(initial.map(a=>a[1]),['chestnut','grey'])
 assert.notEqual(initial[0][2],initial[1][2])
 assert(await p.evaluate(()=>animals.filter(a=>a.species===squirrel).every(a=>{
  if(!a.model.visible||!a.tree)return false
  const {x,y,z}=a.tree,i=index(x*4,y*4,z*4),pos=a.model.position
  return materialAt(i+3*Y)===5&&[4,6].includes(materialAt(i+10*Y))&&pos.y>=sea&&
   Math.hypot(x-pos.x,z-pos.z)<2.7
 })))
 await press('view');await press('pick');await press('pick')
 // The chestnut squirrel is beside a pine, left of the orange arch.
 await look(mobile?89:207)
 await p.waitForFunction(()=>animalTarget()?.id==='squirrel:0'&&$('feedLabel').textContent==='Feed squirrel',null,{timeout:5000})
 assert.match(await p.locator('#offer').innerText(),/1 berry/)
 await afterSwipe('feed')
 await p.waitForFunction(()=>companion.pets[0]?.id==='squirrel:0',null,{timeout:5000})
 assert.match(await p.locator('#pouch').innerText(),/1 berry.*2 mushrooms/)
 await p.waitForFunction(()=>!companion.pets[0].walk&&companion.pets[0].model.position.distanceTo(camera.position)<3)
 // Turn towards the pet in the left resting slot.
 await look(mobile?58:117,mobile?25:50)
 await afterSwipe('help');await press('journalBtn')
 await p.waitForFunction(()=>$('subject').textContent.startsWith('Squirrel'),null,{timeout:5000})
 await press('shoot')
 assert.match(await p.locator('#cue').innerText(),/Bonus photo/)
 assert.equal(await p.locator('#tally').innerText(),'0/5')
 await reload()
 assert.deepEqual(await coats(),initial)
 assert(await p.evaluate(()=>companion.pets[0]?.id==='squirrel:0'&&!changed.size))
 await press('view');await press('help');await press('journalOpen')
 assert.equal(await p.locator('#plates img[alt="Squirrel in Matter Meadows"]').count(),1)
 assert.match(await p.locator('#goal').innerText(),/0\/15/)
 await press('closeAlbum');await press('help')
 await p.locator('[data-pet="squirrel:0"]')[mobile?'tap':'click']()
 assert(await p.evaluate(()=>!companion.pets.length&&forage.friend(animals.find(a=>a.id==='squirrel:0'))))
 assert.deepEqual(errors,[])
 console.log(mobile?'Touch':'Desktop','both coat shades, wooded sites, berry adoption, pet, bonus photo, reload and release passed')
 await p.close()
}
;(async()=>{
 for(const mobile of [true,false]){
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
  try{await play(b,mobile)}finally{await b.close()}
 }
})()
