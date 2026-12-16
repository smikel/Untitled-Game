const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1060,height:640}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:3000/meadows/')
  await p.waitForFunction(()=>ready)
  await p.locator('#view').click()
  assert.deepEqual(await p.evaluate(()=>animals.filter(a=>a.species!==panda).map(a=>animalNames[a.species])),
   ['rabbit','fox','chick','penguin','sheep','rabbit','fox','chick','penguin','sheep','squirrel','squirrel'])
  const stage=(id,distance)=>p.evaluate(([id,distance])=>{
   // Keep the real animal meshes still in a clear region for reproducible framing.
   flying=true;grounded=false;velocity=0;bodyY=20
   camera.position.set(64,20,70)
   yaw=0;pitch=0;camera.rotation.set(0,0,0,'YXZ')
   for(const a of animals){a.returnAfter=Infinity;a.model.visible=false}
   const a=animals[id]
   a.model.visible=true
   a.model.position.set(64,19.66,70-distance)
   a.model.rotation.set(0,0,0)
   draw()
  },[id,distance])
  const state=()=>p.evaluate(()=>[reserve,changed.size,stroke.size,undo.length,material,shape,radius])
  const album=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('matter-meadows-wildlife-v1'))?.best)
  const before=await state()
  await stage(0,3)
  await p.locator('#help').click()
  await p.locator('#journalBtn').click()
  assert(await p.evaluate(()=>photos.active&&!brush.visible))
  await p.mouse.move(400,300);await p.mouse.down()
  await p.mouse.move(520,300,{steps:3});await p.mouse.up()
  assert(await p.evaluate(()=>yaw!==0))
  assert.equal(await album(),undefined)
  await stage(0,3)
  // A dense band in the field must block the camera even before meshing.
  const wall=solidWall=>p.evaluate(on=>{
   for(let x=254;x<=258;x++)for(let y=77;y<=82;y++)for(let z=274;z<=276;z++)
    writeSample(index(x,y,z),on?120:-127,on?2:0)
   draw()
  },solidWall)
  await wall(true)
  await p.keyboard.press('Enter')
  assert.equal(await p.locator('#subject').innerText(),'Nothing in focus')
  assert.equal(await album(),undefined)
  await wall(false)
  await stage(0,12)
  await p.mouse.click(530,320)
  assert.equal(await album(),undefined)
  await stage(0,8)
  await p.mouse.click(530,320)
  assert.equal((await album())[0].score,1)
  await stage(0,3)
  await p.keyboard.press('Enter')
  const best=(await album())[0]
  assert.equal(best.score,3)
  assert.match(best.url,/^data:image\/jpeg;base64,/)
  await stage(0,8)
  await p.locator('#shoot').click()
  assert.deepEqual((await album())[0],best)
  for(const id of [1,2]){
   await stage(id,3)
   await p.locator('#shoot').click()
  }
  // Load a real three-slot album from before penguins and sheep. The
  // legacy stars and JPEGs must remain in the same slots after adding both.
  const legacy=(await album()).slice(0,3)
  await p.evaluate(best=>{
   localStorage.setItem('matter-meadows-wildlife-v1',JSON.stringify({seed,best}))
   photos.load()
  },legacy)
  assert.equal(await p.locator('#tally').innerText(),'3/5')
  await p.locator('#albumBtn').click()
  assert.match(await p.locator('#goal').innerText(),/Find all 5 animals.*9\/15/)
  assert.deepEqual(await p.locator('#plates img').evaluateAll(images=>images.map(img=>img.src)),legacy.map(photo=>photo.url))
  await p.locator('#closeAlbum').click()
  for(const [id,name] of [[3,'Penguin'],[4,'Sheep']]){
   await stage(id,3)
   await p.locator('#shoot').click()
   assert.match(await p.locator('#subject').innerText(),new RegExp(name+'.*★★★'))
   assert.equal((await album())[id].score,3)
  }
  assert.deepEqual((await album()).slice(0,3),legacy)
  assert.match(await p.locator('#cue').innerText(),/All 5 found/)
  await p.keyboard.press('r');await p.keyboard.press('8')
  await p.mouse.wheel(0,100)
  assert.deepEqual(await state(),before)
  await p.locator('#albumBtn').click()
  assert.match(await p.locator('#goal').innerText(),/Golden lens.*15\/15/)
  await p.waitForFunction(()=>document.querySelectorAll('#plates img').length===5&&
   [...document.querySelectorAll('#plates img')].every(img=>img.naturalWidth===480&&img.naturalHeight===360))
  for(const name of ['Fox','Penguin','Sheep']){
   const download=p.waitForEvent('download')
   await p.getByRole('button',{name:'Save '+name+' photo'}).click()
   assert.match((await download).suggestedFilename(),new RegExp('^Meadows-[0-9]+-'+name+'[.]jpg$'))
  }
  await p.locator('#closeAlbum').click()
  await p.keyboard.press('p')
  assert(await p.evaluate(()=>!photos.active))
  await p.reload();await p.waitForFunction(()=>ready)
  assert.equal(await p.locator('#found').innerText(),'5/5')
  await p.keyboard.press('j')
  assert.match(await p.locator('#goal').innerText(),/Golden lens/)
  await p.keyboard.press('Escape')
  await p.locator('#help').click()
  await p.locator('#islandSettings summary').click()
  p.once('dialog',d=>d.accept())
  await Promise.all([p.waitForEvent('load'),p.locator('#new').click()])
  await p.waitForFunction(()=>ready)
  assert.equal(await album(),undefined)
  assert.equal(await p.locator('#found').innerText(),'0/5')
  // Interpolation in the negative parts of the expanded map must mirror
  // positive coordinates (JS remainder is negative there).
  assert.deepEqual(await p.evaluate(()=>{
   function ramp(x,z,axis){
    for(let u=0;u<=1;u++)for(let w=0;w<=1;w++)for(let y=80;y<=81;y++)
     writeSample(index(x+u,y,z+w),(axis==='x'?u:w)?100:-100,2)
    return [.25,.75].map(f=>solid((x+f)/4,20,(z+f)/4))
   }
   return [ramp(-5,8,'x'),ramp(8,-5,'z')]
  }),[[false,true],[false,true]])
  assert.deepEqual(errors,[])
  console.log('Journal: drag, line of sight, range, legacy albums, all five species, best photos, export, persistence, reset and negative-coordinate collision passed')
 }finally{await b.close()}
})()
