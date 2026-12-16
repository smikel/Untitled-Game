const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'
async function check(browser,mobile){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1060,height:640},hasTouch:mobile,isMobile:mobile})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url);await p.waitForFunction(()=>ready)
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']()
 const note=()=>p.locator('#notice').innerText()
 const meals=()=>p.evaluate(()=>animals.filter(a=>!a.model.visible&&a.returnAfter>performance.now()+15000).length)
 await p.keyboard.press('g')
 assert.match(await note(),/Walk/)
 await press('view')
 await p.keyboard.press('g')
 assert.match(await note(),/full/)
 assert.equal(await meals(),0)

 // The first meal in free play uses a real patch and the movement loop.
 // No test-only hunger value or direct calls to eatNearby are needed.
 await press('pick')
 assert.match(await note(),/Picked 2 (berries|mushrooms)/)
 if(mobile){
  const touch=await p.context().newCDPSession(p)
  const r=await p.locator('#pad').boundingBox()
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+3}]})
  await p.waitForFunction(()=>stamina<99)
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }else await p.keyboard.press('Space')
 await p.waitForFunction(()=>!$('eat').hidden&&$('eatLabel').textContent!=='Eat')
 const before=await p.evaluate(()=>stamina)
 assert(before<100)
 if(mobile)await press('eat')
 else await p.keyboard.press('g')
 assert.match(await note(),/Ate (berry|mushroom).*\+\d+ stamina.*100%/)
 assert.equal(await p.evaluate(()=>stamina),100)
 assert.equal(await meals(),0)
 if(mobile){
  assert(await p.locator('#mass').isHidden()&&await p.locator('#energy').isHidden())
  assert(await p.locator('#resources').isHidden())
 }else{
  assert(await p.locator('#mass').isVisible()&&await p.locator('#energy').isVisible())
 }
 assert.match(await p.locator('#amount').textContent(),/Free/)
 assert.equal(await p.locator('#points').textContent(),'100%')
 await p.keyboard.press('g')
 assert.equal(await meals(),0)
 assert.match(await note(),/full/)
 if(mobile){
  assert.deepEqual(errors,[])
  console.log('Touch pad sprint and Eat passed')
  return p.close()
 }
 // Finish the second snack before testing the optional challenge.
 await p.waitForFunction(()=>grounded&&performance.now()-lastSpace>350)
 await p.keyboard.press('Space')
 await p.waitForFunction(()=>stamina<100)
 await p.keyboard.press('g')
 assert.match(await note(),/Ate (berry|mushroom)/)
 await p.waitForFunction(()=>grounded)
 await press('view')
 // The toolbar never overrides the physical mouse buttons. Panning and
 // right clicks outside the canvas should not edit anything.
 assert.deepEqual(await p.evaluate(()=>['help','add'].map(id=>$(id).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true})))
  .concat(canvas.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true})))),[true,true,false])
 await p.mouse.move(530,320);await p.keyboard.down('Space')
 await p.mouse.down();await p.mouse.move(590,320);await p.mouse.up()
 await p.keyboard.up('Space')
 assert(await p.evaluate(()=>!undo.length&&drawing.focus.x!==64))
 await press('help');await press('home')
 await press('add');await p.mouse.click(530,320)
 assert(await p.evaluate(()=>!solid(64,5.6,67.25)&&undo.length===1))
 await press('undo')
 await press('remove');await p.mouse.click(530,320,{button:'right'})
 assert(await p.evaluate(()=>solid(64,6.1,67.25)&&undo.length===1))
 await press('undo')
 await press('view')
 const mass=()=>p.evaluate(()=>density.reduce((sum,d)=>sum+d,0))
 const initial=await mass()
 for(const limited of [false,true]){
  if(limited){
   await press('help');await p.locator('#advanced summary').click()
   await press('limited');await press('done')
   assert.match(await p.locator('#amount').innerText(),/m³/)
  }
  await press('add');await p.mouse.click(530,320)
  assert(await mass()<initial)
  await press('undo')
  await press('remove');await p.mouse.click(530,320,{button:'right'})
  assert(await mass()>initial)
  await press('undo')
  assert.equal(await mass(),initial)
 }

 // Controlled edge cases: one animal 4.6 m away, initially behind a wall.
 await p.evaluate(()=>{
  home()
  for(const a of animals){a.returnAfter=Infinity;a.model.visible=false}
  const fox=animals[1]
  fox.model.visible=true;fox.returnAfter=0;fox.time=60;fox.walk=false
  fox.base=5.75;fox.model.position.set(64,fox.base,65.4)
  stamina=10;exhausted=true;recoverAfter=performance.now()+60000
  for(let x=251;x<=261;x++)for(let y=23;y<=34;y++)change(index(x,y,271),100,6)
  rebuildDirty();finish();meters();draw()
 })
 await p.keyboard.press('g')
 assert.match(await note(),/clear view/)
 assert(await p.evaluate(()=>stamina===10&&animals[1].model.visible))
 await p.keyboard.press('z')
 await p.waitForFunction(()=>$('eatLabel').textContent==='Eat fox')
 await p.keyboard.press('p');await p.keyboard.press('g');await p.keyboard.press('p')
 await p.keyboard.press('v');await p.keyboard.press('g');await p.keyboard.press('v')
 assert(await p.evaluate(()=>stamina===10&&animals[1].model.visible))
 await press('eat')
 assert.match(await note(),/Ate wild fox.*\+35 stamina.*45%/)
 assert(await p.evaluate(()=>stamina===45&&!exhausted&&!animals[1].model.visible))
 await p.keyboard.press('g')
 assert.match(await note(),/clear view/)
 assert.equal(await p.evaluate(()=>stamina),45)
 assert.deepEqual(errors,[])
 console.log('Draw, free Walk and limited Walk mouse buttons, context menus, G, full, blocked, recovery and no double use passed')
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  await check(b,false)
  await check(b,true)
 }finally{await b.close()}
})()
