const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'
const offline=url.startsWith('file:')
async function launch(){
 return chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
}
async function prepare(p,which){
 if(!offline){
  // Select the world, never a staged animal or an injected player position.
  await p.goto(new URL('README.md',url).href)
  await p.evaluate(seed=>new Promise((resolve,reject)=>{
   const open=indexedDB.open('vale-matter-v2',1)
   open.onupgradeneeded=()=>open.result.createObjectStore('world')
   open.onerror=reject
   open.onsuccess=()=>{
    const db=open.result,tx=db.transaction('world','readwrite')
    tx.objectStore('world').put(seed,'seed')
    tx.oncomplete=()=>{db.close();resolve()}
    tx.onabort=reject
   }
  }),which)
 }
 await p.goto(url)
 await p.waitForFunction(()=>ready)
 assert.equal(await p.evaluate(()=>seed),which)
}
async function explore(b,mobile,which){
 const width=mobile?390:1060,height=mobile?844:640
 const p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 if(offline){
  await p.context().setOffline(true)
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 }
 const touch=mobile&&await p.context().newCDPSession(p)
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']()
 await prepare(p,which)
 const home=await p.evaluate(()=>[grove?.x,grove?.y,grove?.z,grove?.plants.length,grove?.group.visible,animals.length,animals.at(-1).model.visible])
 console.log({mobile,which,home})
 assert.deepEqual(home.slice(0,1),[64.5])
 assert.deepEqual(home.slice(2),[23.5,20,false,13,false])
 assert.equal(await p.locator('#found').innerText(),'0/5')
 await press('view')
 await press('pick');await press('pick')
 await press('view')
 // Pan north from home with real two-finger or middle-button gestures.
 const distance=67.25-home[2],scale=Math.max(8/width,10/height)*Math.hypot(13,4.5)/13
 const n=Math.ceil(distance/(scale*(height-(mobile?282:214))))
 const dy=distance/scale/n
 for(let i=0;i<n;i++){
  if(mobile){
   for(let j=0;j<=10;j++){
    const y=190+dy*j/10
    await touch.send('Input.dispatchTouchEvent',{type:j?'touchMove':'touchStart',touchPoints:[{x:65,y,id:0},{x:325,y,id:1}]})
   }
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }else{
   await p.mouse.move(500,107);await p.mouse.down({button:'middle'})
   await p.mouse.move(500,107+dy);await p.mouse.up({button:'middle'})
  }
 }
 await p.waitForFunction(()=>!queue.length)
 await p.waitForTimeout(500)
 assert(await p.evaluate(()=>grove.group.visible&&grove.group.children.length===2&&
  grove.group.children.every(m=>m.isInstancedMesh&&m.count>0)&&!changed.size&&!undo.length))
 await press('view')
 await p.waitForFunction(()=>!$('feed').hidden&&$('feedLabel').textContent==='Feed panda',null,{timeout:5000})
 assert.match(await p.locator('#offer').innerText(),/1 berry/)
 await press('help');await press('journalBtn')
 await p.waitForFunction(()=>$('subject').textContent.startsWith('Panda'),null,{timeout:5000})
 await press('shoot')
 assert.match(await p.locator('#cue').innerText(),/Bonus photo/)
 await press('albumBtn')
 assert.equal(await p.locator('#plates figure').count(),6)
 assert.match(await p.locator('#goal').innerText(),/Find all 5 animals.*0\/15/)
 assert.equal(await p.locator('#tally').innerText(),'0/5')
 await p.waitForFunction(()=>document.querySelector('#plates img')?.naturalWidth===480)
 assert.equal(await p.locator('#plates img').getAttribute('alt'),'Panda in Matter Meadows')
 await press('closeAlbum');await press('back')
 await press('feed')
 await p.waitForFunction(()=>companion.pets[0]?.id==='panda:0',null,{timeout:5000})
 assert.match(await p.locator('#pouch').innerText(),/1 berry.*2 mushrooms/)
 await press('help');await press('home')
 await p.waitForFunction(()=>companion.pets[0]?.model.visible&&companion.pets[0].model.position.distanceTo(camera.position)<4)
 assert(!await p.evaluate(()=>grove.group.visible))
 await p.reload();await p.waitForFunction(()=>ready)
 assert(await p.evaluate(()=>companion.pets.length===1&&companion.pets[0].id==='panda:0'&&
  grove.x===64.5&&grove.z===23.5&&!changed.size))
 await press('view');await press('help');await press('journalOpen')
 assert.equal(await p.locator('#plates img').count(),1)
 await press('closeAlbum');await press('help')
 await p.locator('[data-pet="panda:0"]')[mobile?'tap':'click']()
 await p.waitForTimeout(350)
 assert(await p.evaluate(()=>!companion.pets.length&&forage.friend(animals.at(-1))&&!animals.at(-1).model.visible))
 if(!mobile){
  // After the complete playthrough, move the test player back to the
  // clearing. Empty the bag and test wrong food and a support cut.
  await p.evaluate(()=>{enterMeadow(64,26.25);draw()})
  await p.waitForFunction(()=>animalTarget(true)?.species===panda,null,{timeout:5000})
  assert.deepEqual(await p.evaluate(()=>{
   forage.clear();forage.load();limits=true;stamina=28;recoverAfter=Infinity
   forage.update();const protectedByHud=$('eat').hidden
   eatNearby()
   forage.catchFish();forage.update();forage.feed()
   return [protectedByHud,stamina,animals.at(-1).model.visible,$('feed').hidden,forage.fish,companion.pets.length]
  }),[true,28,true,true,1,0])
  const original=await p.evaluate(()=>{
   const {x,y,z}=grove.plants[0],count=grove.group.children[0].count
   for(let h=Math.floor(4*y)-1;h<=Math.floor(4*y);h++)change(index(4*x,h,4*z),-127,0)
   rebuildDirty();finish();draw()
   return count
  })
  await p.waitForFunction(()=>!falling&&!stroke.size)
  assert(await p.evaluate(n=>grove.group.children[0].count<n,original))
  await press('undo')
  // Undo keeps empty chunk records to signal their deletion in IndexedDB.
  assert.deepEqual(await p.evaluate(()=>[grove.group.children[0].count,
   [...changed.values()].reduce((n,edits)=>n+edits.size,0),undo.length]),[original,0,0])
 }
 assert.deepEqual(errors,[])
 console.log(mobile?'Touch':'Desktop','panda discovery, bonus album, berries, pet, travel, reload and return to grove passed')
 await p.close()
}
async function placement(which,near,inhabited){
 const b=await launch()
 try{
  const p=await b.newPage()
  await prepare(p,which)
  assert.deepEqual(await p.evaluate(()=>[grove.near,grove.inhabited,animals.length,grove.group.visible]),
   [near,inhabited,inhabited?13:12,false])
  assert(await p.evaluate(()=>{
   const r=Math.hypot(grove.x-64,grove.z-64)
   return (grove.near?r>33&&r<49:r>105&&r<285)&&grove.plants.length>=14&&
    grove.plants.every(({x,y,z})=>y>sea+.3&&solid(x,y-.12,z)&&!solid(x,y+.21,z))
  }))
  await p.close()
 }finally{await b.close()}
}
;(async()=>{
 if(!offline){
  // Exercise all possible island rolls. Terrain can still reject sites.
  const fs=require('node:fs')
  const plan=Function(fs.readFileSync(require.resolve('../meadows/bamboo.js'),'utf8')+';return bambooPlan')()
  let local=0,pandas=0,both=0
  for(let seed=1;seed<=99999;seed++){
   const {near,inhabited}=plan(seed)
   local+=near;pandas+=inhabited;both+=near&&inhabited
  }
  assert.deepEqual([local,pandas,both],[10000,24998,2508])
  console.log('99999 rolls:',{local,pandas,both})
  await placement(36,true,false)
  await placement(1,false,true)
 }
 for(const mobile of [true,false]){
  const b=await launch()
  try{await explore(b,mobile,2098)}finally{await b.close()}
 }
})()
