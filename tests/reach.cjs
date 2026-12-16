const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage({viewport:{width:1060,height:640}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(process.env.GAME_URL||'http://127.0.0.1:3000/meadows/')
  await p.waitForFunction(()=>ready)
  const press=id=>p.locator('#'+id).click()
  await press('view');await press('help');await p.locator('#advanced summary').click()
  await press('limited');await press('done')
  const state=()=>p.evaluate(()=>[reserve,undo.length,[...changed.values()].reduce((sum,m)=>sum+m.size,0)])
  const original=await state()
  const overhead=y=>p.evaluate(y=>{
   flying=true;grounded=false;velocity=0;bodyY=y
   camera.position.set(64,y,67.25)
   yaw=0;pitch=-Math.PI/2;camera.rotation.set(pitch,yaw,0,'YXZ');draw()
  },y)
  await p.mouse.move(530,320)
  for(let i=0;i<4;i++)await p.mouse.wheel(0,-100)
  await p.waitForFunction(()=>radius===2)
  await overhead(12)
  await p.mouse.click(530,320)
  assert.match(await p.locator('#notice').innerText(),/within 6 m/)
  assert.deepEqual(await state(),original)
  // The centre is now reachable but the 2 m radius extends past the cap.
  await overhead(11)
  await p.mouse.click(530,320)
  await p.waitForFunction(()=>!falling&&undo.length===1)
  assert.match(await p.locator('#notice').innerText(),/Edge of reach/)
  const result=await p.evaluate(()=>{
   let farthest=0
   for(const i of undo[0].samples.keys()){
    const y=Math.floor(i/Y),column=i-y*Y
    const x=column%width+low,z=Math.floor(column/Z)+low
    farthest=Math.max(farthest,camera.position.distanceTo(new THREE.Vector3(x/4,y/4,z/4)))
   }
   return {farthest,cut:!solid(64,5.5,67.25),below:solid(64,4.75,67.25)}
  })
  assert(result.cut&&result.below&&result.farthest>5.75&&result.farthest<=6)
  assert((await state())[0]>original[0])
  await press('undo');assert.deepEqual(await state(),original)

  // One open-ended trench per layer leaves a clear sightline to the bottom.
  await press('view');await press('remove')
  const screen=(layer,z)=>320+64*(z+layer*.75*4.5/13)/Math.hypot(1,4.5/13)
  for(let n=0;n<8;n++){
   await p.mouse.move(530,screen(n,0))
   await p.mouse.down()
   await p.mouse.move(530,screen(n,3))
   await p.mouse.up()
   await p.waitForFunction(()=>!falling)
  }
  const floor=await state()
  assert.equal(floor[0],original[0])
  assert.equal(floor[1],8)
  assert(await p.evaluate(()=>!solid(64,0,67.25)&&solid(64,-.5,67.25)))
  await p.mouse.click(530,screen(8,0))
  assert.match(await p.locator('#notice').innerText(),/Draw limit/)
  assert.deepEqual(await state(),floor)
  await press('undo')
  assert(await p.evaluate(()=>solid(64,0,67.25)&&undo.length===7))
  assert.deepEqual(errors,[])
  console.log('Walk reach, clipped 2 m radius, refund, Draw floor and no empty undo passed',result)
 }finally{await b.close()}
})()
