// Run against a local server, just like kitchen-browser.cjs.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const key='matter-meadows-kitchen-v1'
async function run(b,mobile){
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1060,height:700},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 const click=id=>p.locator('#'+id)[mobile?'tap':'click']()
 const pours=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.water,key)
 await p.addInitScript(()=>{let s=84;Math.random=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)})
 await p.goto(process.env.GAME_URL||'http://127.0.0.1:3000/meadows/');await p.waitForFunction(()=>ready)
 for(const id of ['help','fish','shore','stopFishing','help','kitchenToggle'])await click(id)
 const cdp=mobile&&await p.context().newCDPSession(p)
 if(mobile){
  const r=await p.locator('#pad').boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-23}]})
 }else await p.keyboard.down('w')
 try{await p.waitForFunction(()=>document.querySelector('#kitchenTarget').textContent==='Shore water',{},{timeout:10000,polling:'raf'})}
 finally{if(mobile)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await p.keyboard.up('w')}
 const world=()=>p.evaluate(()=>[reserve,changed.size,undo.length,forage.fish])
 const before=await world()
 const act=()=>mobile?click('kitchenAction'):p.keyboard.press('e')
 // Change the real field in memory between showing the prompt and pressing E.
 // Leave the camera alone: a filled bay or overhead barrier must veto the action.
 assert.equal(await p.evaluate(()=>{
  const a=camera.position.clone(),remember=[]
  function layer(y0,y1,d){
   for(let x=Math.floor(a.x*4)-16;x<=Math.ceil(a.x*4)+16;x++)
   for(let z=Math.floor(a.z*4)-16;z<=Math.ceil(a.z*4)+16;z++)
   for(let y=y0;y<=y1;y++){const i=index(x,y,z);remember.push([i,valueAt(i),materialAt(i)]);writeSample(i,d,1)}
  }
  function restore(){for(const args of remember.splice(0))writeSample(...args)}
  layer(Math.floor((sea-.3)*4),Math.ceil(sea*4),80)
  const filled=flaskShoreTarget();kitchen.interact();const rejected=document.querySelector('#kitchenTarget').textContent!=='Shore water'
  restore()
  layer(Math.ceil((sea+.4)*4),Math.ceil((sea+.4)*4)+1,80)
  const wall=flaskShoreTarget();restore()
  camera.position.y=sea-.1;const submerged=flaskShoreTarget();camera.position.copy(a)
  camera.position.set(64,sea+1,70);const bank=a.clone();a.copy(camera.position);layer(Math.floor((sea-.3)*4),Math.ceil((sea+3)*4),-80)
  const dry=flaskShoreTarget();restore();camera.position.copy(bank);draw()
  return !filled&&rejected&&!wall&&!submerged&&!dry
 }),true)
 assert.equal(await pours(),0)
 await act();assert.equal(await pours(),3);await act();assert.equal(await pours(),3)
 assert.match(await p.locator('#notice').innerText(),/already has three pours/)
 assert.deepEqual(await world(),before)
 // Use the public camp shortcut. Only the pose for the garden bed is staged;
 // the player gathers, selects a seed, plants and waters via normal controls.
 await click('kitchenBook');await p.getByRole('button',{name:'Go to camp'}).click()
 await act();await p.evaluate(()=>{
  enterMeadow(62,67)
  const x=61.9,z=64.85,dx=x-camera.position.x,dz=z-camera.position.z
  yaw=Math.atan2(-dx,-dz);pitch=Math.atan2(originalLevel(x,z)-eye+.37-camera.position.y,Math.hypot(dx,dz))
  camera.rotation.set(pitch,yaw,0,'YXZ');draw()
 })
 assert.match(await p.locator('#kitchenAction').innerText(),/Plant a seed/)
 await act();await p.locator('[data-crop="0"]')[mobile?'tap':'click']()
 await act();assert.equal(await pours(),2)
 await p.reload();await p.waitForFunction(()=>ready);assert.equal(await pours(),2)
 assert.deepEqual(errors,[]);await p.close();console.log((mobile?'Touch':'Keyboard')+': shore, refill/full, terrain vetoes, garden pour, reload; terrain and fish inventory unchanged')
}
;(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});try{await run(b,false);await run(b,true)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1})
