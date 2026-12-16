const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'
const key='matter-meadows-kitchen-v1'
const sites={seed:[64,67.15,.53],water:[61.7,66.65,.38],bed0:[61.9,64.85,.37],bed1:[64,64.85,.37],bed2:[66.1,64.85,.37],wood:[67.65,66.7,.37],fire:[66.25,68.05,.36]}
async function play(browser,mobile){
 const width=mobile?390:1060,height=mobile?844:700
 const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const click=sel=>p.locator(sel)[mobile?'tap':'click']()
 const record=()=>p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)
 const waitState=async(path,value)=>{
  try{
   await p.waitForFunction(([key,path,value])=>{
    const object=JSON.parse(localStorage.getItem(key)||'null')
    return path.reduce((a,k)=>a?.[k],object?.state)===value
   },[key,path,value],{timeout:10000})
  }catch(e){
   console.error(await p.locator('#kitchenTarget').innerText(),await p.locator('#notice').innerText(),await record())
   throw e
  }
 }
 await p.addInitScript(()=>{let s=84;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)})
 await p.goto(url);await p.waitForFunction(()=>ready)
 assert.equal(await record(),null)
 await click('#help');await click('#kitchenToggle')
 assert(await p.locator('#kitchenHud').isVisible())
 assert.equal(await p.locator('#kitchenTarget').innerText(),'Wild seed patch')
 const cdp=mobile?await p.context().newCDPSession(p):null
 const swipe=async(dx,dy)=>{
  const x=width/2,y=height/2
  if(cdp){
   const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
   await send('touchStart',[{x,y}])
   await send('touchMove',[{x:x+dx,y:y+dy}])
   await send('touchEnd',[])
  }else{
   await p.mouse.move(x,y);await p.mouse.down({button:'middle'})
   await p.mouse.move(x+dx,y+dy);await p.mouse.up({button:'middle'})
  }
 }
 const aim=async id=>{
  for(let i=0;i<14;i++){
   // Read head pose; drive the game's real touch/middle-mouse look.
   const [dyaw,dpitch]=await p.evaluate(([x,z,rise])=>{
    const dx=x-camera.position.x,dz=z-camera.position.z
    let y=originalLevel(x,z)-eye+.58
    while(y>=0&&(!solid(x,y,z)||solid(x,y+.24,z)))y-=.06
    const radians=Math.atan2(-dx,-dz)-yaw
    return [Math.atan2(Math.sin(radians),Math.cos(radians)),
     Math.atan2(y+.039+rise-camera.position.y,Math.hypot(dx,dz))-pitch]
   },sites[id])
   if(Math.hypot(dyaw,dpitch)<.088)break
   const gain=mobile?.006:.003
   await swipe(Math.round(Math.min(125,Math.max(-125,-dyaw/gain))),
    Math.round(Math.min(106,Math.max(-106,-dpitch/gain))))
  }
 }
 const act=async label=>{
  if(mobile)await p.waitForTimeout(160)
  await p.waitForFunction(label=>!document.getElementById('kitchenAction').hidden&&document.getElementById('kitchenAction').textContent.includes(label),label)
  if(mobile)await click('#kitchenAction')
  else await p.keyboard.press('e')
 }
 await act('Gather seeds')
 assert.deepEqual((await record()).state.seeds,[2,2,2])
 const from=await p.evaluate(()=>camera.position.z)
 if(cdp){
  const b=await p.locator('#pad').boundingBox(),x=b.x+b.width*.5,y=b.y+b.height*.5
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-25}]})
  await p.waitForFunction(n=>camera.position.z<n-1.55,from)
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }else{
  await p.keyboard.down('w');await p.waitForFunction(n=>camera.position.z<n-1.55,from);await p.keyboard.up('w')
 }
 assert((await p.evaluate(()=>camera.position.z))<from-1.5)
 await aim('water');await act('Fill flask');await waitState(['water'],3)
 async function plant(bed,crop,word){
  await aim(bed);await act('Plant a seed')
  await click('#kitchenControls [data-crop="'+crop+'"]')
  await act('Water '+word)
  assert.equal((await record()).state.plots[Number(bed.at(-1))].crop,crop)
 }
 await plant('bed0',0,'carrot')
 await plant('bed1',1,'corn')
 await plant('bed2',2,'tomato')
 await aim('wood');await act('Chop log');await act('Chop log')
 assert.equal((await record()).state.wood,2)
 await aim('fire');await act('Build fire');await act('Light fire')
 const fire=(await record()).state
 assert.equal(fire.fire,'lit');assert.equal(fire.heat,3);assert.equal(fire.wood,0)
 if(process.env.MEADOW_COOKING_SCREENSHOT&&!mobile)await p.screenshot({path:process.env.MEADOW_COOKING_SCREENSHOT})
 for(const [i,word] of ['carrot','corn','tomato'].entries()){
  await aim('bed'+i);await act('Harvest '+word)
 }
 assert.deepEqual((await record()).state.crops,[1,1,1])
 await aim('fire');await act('Cook at fire')
 await click('[data-ingredient="1"]');await click('[data-ingredient="0"]')
 await click('#kitchenClose')
 assert.deepEqual((await record()).state.crops,[1,1,1])
 await act('Cook at fire')
 await click('[data-ingredient="1"]');await click('[data-ingredient="0"]')
 await click('#kitchenCook')
 assert.match(await p.locator('#kitchenTitle').innerText(),/Golden Garden Broth/)
 await click('#kitchenClose')
 assert.deepEqual((await record()).state.crops,[0,0,1])
 await aim('bed0');await act('Plant a seed');await click('#kitchenControls [data-crop="0"]')
 await aim('water');await act('Fill flask')
 await aim('bed0');await act('Water carrot');await act('Harvest carrot')
 await aim('fire');await act('Cook at fire');await click('[data-ingredient="2"]');await click('[data-ingredient="0"]')
 await click('#kitchenCook')
 assert.match(await p.locator('#kitchenTitle').innerText(),/Sunset Stew/)
 await click('#kitchenClose')
 assert.deepEqual((await record()).state.seen,['broth','stew'])
 await click('#kitchenBook')
 assert.match(await p.locator('#kitchenContents').innerText(),/Golden Garden Broth.*Sunset Stew/s)
 await click('#kitchenClose')
 await p.reload();await p.waitForFunction(()=>ready)
 assert(await p.locator('#kitchenHud').isHidden())
 assert.deepEqual((await record()).state.seen,['broth','stew'])
 await click('#help');await click('#kitchenToggle');await click('#kitchenBook')
 assert.match(await p.locator('#kitchenContents').innerText(),/Golden Garden Broth.*Sunset Stew/s)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
 await click('#kitchenClose');await click('#add')
 assert(await p.locator('#kitchenHud').isHidden())
 assert(await p.locator('#add').isVisible())
 assert.deepEqual(errors,[])
 await p.close()
 console.log(mobile?'Touch':'Desktop','gathering to two dishes, cancel, local reload and ordinary tools passed')
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  if(process.env.KITCHEN_BROWSER_ONLY!=='touch')await play(browser,false)
  if(process.env.KITCHEN_BROWSER_ONLY!=='desktop')await play(browser,true)
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
