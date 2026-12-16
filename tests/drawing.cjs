const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'
async function play(browser,mobile){
 const viewport=mobile?{width:390,height:844}:{width:1366,height:768}
 const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url)
 await p.waitForFunction(()=>ready)
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']()
 const {width,height}=viewport
 assert.equal(await p.locator('#add').getAttribute('aria-pressed'),String(mobile))
 for(const id of ['add','remove','undo','view','help']){
  const r=await p.locator('#'+id).boundingBox()
  assert(r.width>=44&&r.height>=44&&r.x>=0&&r.x+r.width<=width&&r.y>=0&&r.y+r.height<=height)
 }
 for(const id of ['resources','mass','energy'])assert.equal(await p.locator('#'+id).isVisible(),!mobile)
 assert.match(await p.locator('#amount').textContent(),/Free/)
 for(const id of ['stretch','colors','journalBtn','advanced'])
  assert.equal(await p.locator('#'+id).isVisible(),false)

 // Only screen inputs from the default camera. Path coordinates are
 // metres from the middle of the clearing, projected to CSS pixels.
 const scale=Math.max(10/height,8/width)
 const at=([x,z],n=0)=>[Math.round(width/2+x/scale),Math.round(height/2+(z-4.5/13*.75*n)/Math.hypot(1,4.5/13)/scale)]
 const touchAPI=mobile&&await p.context().newCDPSession(p)
 const send=(type,pts)=>touchAPI.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))})
 const stroke=async(path,n=0)=>{
  const [start,...rest]=path.map(pt=>at(pt,n))
  if(mobile){
   await send('touchStart',[start])
   for(const point of rest)await send('touchMove',[point])
   await send('touchEnd',[])
  }else{
   await p.mouse.move(...start);await p.mouse.down({button:'right'})
   for(const point of rest)await p.mouse.move(...point)
   await p.mouse.up({button:'right'})
  }
  await p.waitForFunction(()=>!falling&&!stroke.size)
 }
 const floor=[[-1.8,1.35],[1.8,1.35],[1.8,.45],[-1.8,.45],[-1.8,-.45],[1.8,-.45],[1.8,-1.35],[-1.8,-1.35]]
 const wall=[[-1.25,1.35],[-1.8,1.35],[-1.8,-1.35],[1.8,-1.35],[1.8,1.35],[1.25,1.35]]

 const tap=async(point,n=0)=>{
  if(mobile)await p.touchscreen.tap(...at(point,n))
  else await p.mouse.click(...at(point,n))
  await p.waitForFunction(()=>!falling&&!stroke.size)
 }
 const state=()=>p.evaluate(()=>({
  floors:[-1,0,1].every(z=>[-1,0,1].every(x=>solid(64+x,6.15,67.25+z))),
  walls:[6.8,7.5,8.4].map(y=>[solid(64,y,65.9),solid(62.2,y,67.25),solid(65.8,y,67.25)]),
  doorway:!solid(64,6.8,68.6)&&!solid(64,8.4,68.6),
  count:undo.length,reserve,
  samples:[...changed.values()].reduce((sum,m)=>sum+m.size,0)
 }))
 const baseline=await state()
 // A two-finger gesture or middle drag must never mark terrain.
 if(mobile){
  await send('touchStart',[[110,330],[250,330]])
  await send('touchMove',[[125,350],[295,350]])
  await send('touchEnd',[])
 }else{
  await p.mouse.move(450,350);await p.mouse.down({button:'middle'})
  await p.mouse.move(520,350);await p.mouse.up({button:'middle'})
 }
 assert.notEqual(await p.evaluate(()=>drawing.focus.x),64)
 assert.deepEqual(await state(),baseline)
 await press('help');await press('home')
 await press('help');await press('journalBtn')
 assert(await p.evaluate(()=>photos.active))
 await press('back')
 assert(await p.evaluate(()=>drawing.active&&!photos.active))
 assert.deepEqual(await state(),baseline)

 // Optional two-point Stretch is editable matter, including on a touch screen.
 await press('remove');await tap([0,0])
 const hole=await state()
 assert(hole.count===1&&await p.evaluate(()=>!solid(64,5.65,67.25)))
 await press('help');await press('stretch')
 await tap([-1.5,0]);await tap([1.5,0])
 assert(await p.evaluate(()=>solid(64,5.65,67.25)&&undo.length===2))
 await press('add');await press('undo')
 assert.deepEqual(await state(),hole)
 await press('undo')
 assert.deepEqual(await state(),baseline)

 // Fill the floor in one zigzag. Trace open walls three times, leaving a gate.
 await stroke(floor)
 assert((await state()).floors)
 for(let layer=1;layer<=3;layer++){
  await stroke(wall,layer)
  const current=await state()
  assert.equal(current.count,layer+1)
  assert.deepEqual(current.walls[layer-1],[true,true,true])
  assert(current.doorway)
  assert.equal(current.reserve,baseline.reserve)
 }
 const fort=await state()
 await press('remove')
 await tap([0,-1.35],4)
 assert.equal((await state()).walls[2][0],false)
 await press('undo')
 assert.deepEqual(await state(),fort)
 await press('add')
 await p.waitForFunction(()=>!localStorage.getItem(journalKey))
 await p.reload();await p.waitForFunction(()=>ready)
 assert.deepEqual(await state(),{...fort,count:0})

 // Enter on foot. No camera teleport or test-only changes to the field.
 await press('view')
 const before=await p.evaluate(()=>bodyY)
 if(mobile){
  const r=await p.locator('#pad').boundingBox()
  await send('touchStart',[[r.x+r.width/2,r.y+r.height*.23]])
 }else await p.keyboard.down('w')
 await p.waitForFunction(()=>camera.position.z<67.65,undefined,{timeout:8000})
 if(mobile)await send('touchEnd',[])
 else await p.keyboard.up('w')
 const inside=await p.evaluate(()=>({z:camera.position.z,y:bodyY}))
 // Portrait starts slightly farther back, where the hillside can vary.
 assert(inside.z>66.3&&inside.y>before&&Math.abs(inside.y-8.05)<.04)
 if(mobile){
  await send('touchStart',[[160,340]])
  await send('touchMove',[[290,340]])
  await send('touchEnd',[])
  assert(await p.evaluate(()=>Math.abs(yaw)>.4))
  assert.equal((await state()).count,0)
 }
 await press('view')
 assert(await p.evaluate(()=>drawing.active))
 assert.deepEqual(errors,[])
 console.log(mobile?'Touch 390×844':'Desktop 1366×768','navigation, camera, Stretch, floor, 3 wall layers, remove, undo, save and walk passed',inside)
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  await play(b,true)
  await play(b,false)
 }finally{await b.close()}
})()
