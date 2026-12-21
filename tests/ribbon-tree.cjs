const {chromium}=require('playwright'),assert=require('node:assert/strict')
async function run(b,touch){
 const width=touch?390:1060,height=touch?844:700,p=await b.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch})
 const click=id=>p.locator('#'+id)[touch?'tap':'click']()
 const key='matter-meadows-kitchen-v1'
 const record=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k))?.state,key)
 const bag=()=>p.locator('#kitchenBook').click()
 const kitchen=async()=>{await click('help');await click('kitchenToggle')}
 const act=()=>touch?click('kitchenAction'):p.keyboard.press('e')
 const canvas=()=>touch?p.touchscreen.tap(width/2,height/2):p.mouse.click(width/2,height/2)
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{let s=84;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)})
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:3000/meadows/');await p.waitForFunction(()=>ready)
 await kitchen();await bag();await p.getByRole('button',{name:'Find ribbon tree'}).click()
 assert.equal(await p.locator('#kitchenTarget').innerText(),'Ribbon tree')
 assert.equal(await p.locator('#kitchenAction').isVisible(),false)
 const cut=async()=>{
  let strokes=0
  while((await p.locator('#kitchenTarget').innerText())!=='Cut ribbon tree'&&strokes<5){
   await click('kitchenLeave');if(touch)await click('remove')
   await canvas();strokes++;await kitchen()
  }
  assert.equal(await p.locator('#kitchenTarget').innerText(),'Cut ribbon tree')
  return strokes
 }
 const strokes=await cut();assert.equal((await record()).wood,0)
 // Undo before collecting invalidates the pickup. Then cut again.
 await click('kitchenLeave')
 for(let i=0;i<strokes;i++)await click('undo')
 await kitchen();assert.equal(await p.locator('#kitchenTarget').innerText(),'Ribbon tree')
 await cut()
 await act();assert.equal((await record()).wood,2);assert.equal((await record()).treeWoodTaken,true)
 await click('kitchenLeave');await click('undo');if(touch)await click('remove');await canvas();await kitchen()
 assert.notEqual(await p.locator('#kitchenTarget').innerText(),'Cut ribbon tree');assert.equal((await record()).wood,2)
 // Return to camp with this wood and use it to build the actual campfire.
 await bag();await p.getByRole('button',{name:'Go to camp'}).click()
 await p.evaluate(()=>{enterMeadow(66.25,70.25);yaw=0;pitch=Math.atan2(originalLevel(66.25,68.05)-eye+.36-camera.position.y,2.2);camera.rotation.set(pitch,yaw,0,'YXZ');draw()})
 assert.match(await p.locator('#kitchenAction').innerText(),/Build fire/);await act();assert.equal((await record()).fire,'ready');assert.equal((await record()).wood,0)
 await p.reload();await p.waitForFunction(()=>ready);await kitchen();await bag()
 assert.equal(await p.getByRole('button',{name:'Find ribbon tree'}).count(),0)
 assert.equal((await record()).wood,0);assert.equal((await record()).treeWoodTaken,true)
 assert.deepEqual(errors,[]);await p.close();console.log((touch?'Touch':'Mouse/keyboard')+': real marked tree, cut, Undo, gather once, recut protected, campfire and reload passed')
}
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});try{await run(b,false);await run(b,true)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
