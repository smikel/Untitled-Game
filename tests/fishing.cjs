const {chromium}=require('playwright'),assert=require('node:assert/strict')
const {fishingTimingAt,fishingGrade,fishingReadLog,fishingSpecies}=require('../meadows/fishing.js')
assert.equal(fishingTimingAt(0),2.05)
assert.equal(fishingTimingAt(2650),2.05)
assert.equal(fishingTimingAt(1700,true),2.05-1.58*.5)
assert(fishingTimingAt(2400)<fishingTimingAt(100))
assert.equal(fishingTimingAt(-10),2.05)
for(const direction of [-1,1]){
 for(const [e,q] of [[0,3],[.067,3],[.068,2],[.115,2],[.116,1],[.18,1],[.181,0]]){
  assert.equal(fishingGrade(1+direction*e),q)
 }
 assert.equal(fishingGrade(1+direction*.20,true),1)
}
assert.deepEqual(fishingReadLog({seed:8,entries:{perch:{count:4,best:3},dart:{count:-1,best:3}}},8),{perch:{count:4,best:3}})
assert.deepEqual(fishingReadLog({seed:8,entries:{perch:{count:4,best:3}}},5),{})
assert.equal(new Set(fishingSpecies.map(f=>f.name)).size,4)

async function goFishing(browser,mobile){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1060,height:640},isMobile:mobile,hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']()
 const fishCount=()=>p.evaluate(()=>forage.fish)
 const world=()=>p.evaluate(()=>[reserve,changed.size,stroke.size,undo.length,stamina])
 const shape=()=>p.evaluate(()=>{
  const marker=scene.getObjectByName('Fishing spot')
  const pos=marker.position.clone().project(camera)
  const ray=new THREE.Raycaster(marker.position.clone().add(new THREE.Vector3(0,1,0)),new THREE.Vector3(0,-1,0),0,1.01)
  return {
   inView:marker.visible&&Math.abs(pos.x)<.9&&Math.abs(pos.y)<.9&&Math.abs(pos.z)<1,
   overWater:ray.intersectObjects(ocean.children,false).length>0,
   float:marker.getObjectByName('Float').visible,fish:marker.getObjectByName('Catch').visible
  }
 })
 const waiting=()=>p.waitForFunction(()=>$('cast').textContent==='Reel in!'&&!$('cast').disabled&&!$('fishTiming').hidden)
 const aimFor=want=>p.waitForFunction(want=>{
  if($('fishTiming').hidden)return false
  const rings=scene.getObjectByName('Fishing spot').getObjectByName('Lure rings')
  const r=rings.getObjectByName('Shrinking ring').scale.x
  if(want==='miss')return r>1.6
  if(want==='strike')return r>1.065&&r<1.172
  return Math.abs(r-1)<.045
 },want)
 const reel=async (want,pinned=false)=>{
  // Live input can miss a narrow grade between frames on a busy CI host.
  // Keep a real keyboard/touch catch, and run the exact-grade comparison
  // through the cast button on the animation frame that paints its ring.
  if(pinned)return p.evaluate(want=>new Promise((resolve,reject)=>{
   const deadline=performance.now()+10000
   const inspect=()=>{
    const rings=scene.getObjectByName('Lure rings')
    const radius=rings.getObjectByName('Shrinking ring').scale.x
    const error=Math.abs(radius-1)
    if((want==='great'?error>.078&&error<.106:error<.035)&&$('fishTiming').dataset.phase==='reel'){
     $('cast').click();resolve();return
    }
    if(performance.now()>deadline)return reject(new Error('No painted '+want+' ring frame'))
    requestAnimationFrame(inspect)
   }
   inspect()
  }),want)
  await aimFor(want)
  if(mobile)await p.touchscreen.tap(195,422)
  else await p.keyboard.press('Enter')
 }
 // Repeatable fresh island and wildlife, using the normal generator.
 await p.addInitScript(seed=>{
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 },mobile?19931:68)
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:3000/meadows/')
 await p.waitForFunction(()=>ready)
 assert.equal(await p.locator('#fishingHud').isVisible(),false)
 assert.equal(await fishCount(),0)
 const before=await world()
 await press('help');await press('fish')
 assert(await p.evaluate(()=>fishing.active&&!drawing.active&&!brush.visible))
 assert.equal(await p.locator('footer').isVisible(),false)
 // Start inland. The shore shortcut must land the player next to real
 // generated water without making a pond or changing the terrain.
 await press('cast')
 assert.match(await p.locator('#fishNote').innerText(),/water/i)
 assert.equal(await fishCount(),0)
 await press('shore')
 assert(await p.evaluate(()=>grounded&&!blocked(camera.position.x,camera.position.y,camera.position.z)))
 if(mobile)await p.touchscreen.tap(195,422)
 else await p.keyboard.press('Space')
 assert.equal(await p.locator('#cast').isDisabled(),true)
 assert.deepEqual(await shape(),{inView:true,overWater:true,float:true,fish:false})
 // Early input must neither take the bait nor reset the cast.
 if(mobile)await p.touchscreen.tap(195,422)
 else await p.keyboard.press('Enter')
 assert.equal(await fishCount(),0)
 await waiting()
 assert.match(await p.locator('#fishNote').innerText(),/bite/i)
 await reel('miss')
 assert.equal(await fishCount(),0)
 assert.match(await p.locator('#fishNote').innerText(),/Not quite/)
 // Waiting doesn't lose the fish, and a later correct press succeeds.
 if(!mobile)await p.waitForTimeout(4300)
 else await p.waitForTimeout(350)
 assert.equal(await p.locator('#cast').innerText(),'Reel in!')
 await reel('strike')
 if(!(await fishCount())){await p.waitForTimeout(380);await reel('strike')}
 assert.equal(await fishCount(),1)
 const firstLabel=await p.locator('#fishNote').innerText()
 assert.match(firstLabel,/^(Nice|Great|Perfect) Amber Perch!.*1 held/)
 const firstQuality=firstLabel.split(' ')[0]
 assert.deepEqual(await shape(),{inView:true,overWater:true,float:false,fish:true})
 assert.deepEqual(await world(),before)
 assert.equal(await p.locator('#fishTiming').isVisible(),false)
 await press('fishLogBtn')
 assert((await p.locator('#fishLog').innerText()).includes('1 caught · Best: '+firstQuality))
 await press('fishLogBtn')
 await p.waitForTimeout(350)
 await press('cast')
 assert.equal(await p.locator('#cast').isDisabled(),true)
 if(mobile)await press('stopFishing')
 else await p.keyboard.press('Escape')
 await p.waitForTimeout(1750)
 assert(await p.evaluate(()=>!fishing.active&&$('fishingHud').hidden&&!scene.getObjectByName('Fishing spot').visible))
 assert.equal(await fishCount(),1)
 if(!mobile){
  await press('help');await press('fish');await press('cast');await waiting()
  // Leaving the shore before reeling must not mint an unreachable fish.
  await p.evaluate(()=>{enterMeadow(64,70);draw()})
  await press('cast')
  assert.match(await p.locator('#fishNote').innerText(),/closer/i)
  assert.equal(await fishCount(),1)
  await press('shore');await press('cast');await waiting()
  for(let i=0;i<3;i++){
   await reel('miss')
   if(i<2)await p.waitForTimeout(340)
  }
  assert.match(await p.locator('#fishNote').innerText(),/slipped away/)
  assert.equal(await fishCount(),1)
  await p.waitForTimeout(350);await press('cast')
  await press('view')
  assert(await p.evaluate(()=>drawing.active&&!fishing.active&&$('fishingHud').hidden))
 }
 await p.reload();await p.waitForFunction(()=>ready)
 assert.equal(await fishCount(),1)
 assert.equal(await p.locator('#fishingHud').isVisible(),false)
 if(mobile){
  if(await p.evaluate(()=>drawing.active))await press('view')
  // Keep the genuinely reeled fish from above. Only place a real fox in a
  // known clear position so this check doesn't depend on where it roamed.
  const seen=await p.evaluate(()=>{
   home()
   for(const a of animals){
    a.model.visible=a.id==='fox:0';a.returnAfter=a.model.visible?0:Infinity
    if(a.model.visible){a.walk=false;a.time=60;a.heading=a.model.rotation.y=0;a.base=5.75;a.model.position.set(64,5.75,66)}
   }
   draw();forage.update()
   return animalTarget(true)?.id
  })
  assert.equal(seen,'fox:0')
  assert.match(await p.locator('#offer').innerText(),/1 fish/)
  await press('feed')
  assert.equal(await fishCount(),0)
  assert(await p.evaluate(()=>companion.pets.some(a=>a.id==='fox:0')))
  await p.reload();await p.waitForFunction(()=>ready)
  assert.deepEqual(await p.evaluate(()=>[forage.fish,companion.pets.map(a=>a.id)]),[0,['fox:0']])
 }else{
  await press('help');await press('fish');await press('shore');await press('cast');await waiting()
  const secondQuality=firstQuality==='Great'?'Perfect':'Great'
  await reel(secondQuality.toLowerCase(),true)
  assert.equal(await fishCount(),2)
  assert((await p.locator('#fishNote').innerText()).startsWith(secondQuality+' Silver Dart! · 2 held'))
  await press('fishLogBtn')
  assert.match(await p.locator('#fishLog').innerText(),new RegExp('Silver Dart[\\s\\S]*Best: '+secondQuality))
  await press('stopFishing');await p.reload();await p.waitForFunction(()=>ready)
  await press('help');await press('fish');await press('fishLogBtn')
  assert.match(await p.locator('#fishLog').innerText(),new RegExp('Silver Dart[\\s\\S]*Best: '+secondQuality))
  await press('stopFishing')
  await p.evaluate(()=>{for(let n=2;n<9;n++)forage.catchFish()})
  await press('help');await press('fish');await press('shore')
  await p.mouse.click(530,320);await waiting()
  await reel('perfect',true)
  assert.equal(await fishCount(),9)
  assert.match(await p.locator('#fishNote').innerText(),/full/i)
 }
 assert.deepEqual(errors,[])
 await p.close()
 console.log((mobile?'Touch':'Desktop')+': real shore, cast, timing, misses, cancellation, pouch and persistence passed')
}

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  await goFishing(b,false)
  await goFishing(b,true)
 }finally{await b.close()}
})()
