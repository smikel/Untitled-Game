const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'
async function play(browser,mobile){
 const viewport=mobile?{width:390,height:844}:{width:1060,height:640}
 const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(n=>{Math.random=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)},19931)
 await p.goto(url);await p.waitForFunction(()=>ready)
 const press=id=>p.locator('#'+id)[mobile?'tap':'click']()
 const touch=mobile&&await p.context().newCDPSession(p)
 const state=()=>p.evaluate(()=>({
  x:camera.position.x,z:camera.position.z,y:bodyY,
  clear:!blocked(camera.position.x,bodyY,camera.position.z)&&!solid(...camera.position.toArray()),
  samples:[...changed.values()].reduce((sum,m)=>sum+m.size,0),strokes:undo.length,reserve
 }))
 const walk=async(key,until)=>{
  if(mobile){
   const r=await p.locator('#pad').boundingBox()
   await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width*(key==='a'?.22:.5),y:r.y+r.height*(key==='w'?.22:.5)}]})
  }else await p.keyboard.down(key)
  try{await p.waitForFunction(until,null,{timeout:9000})}
  finally{
   if(mobile)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   else await p.keyboard.up(key)
  }
  await p.waitForFunction(()=>!moving)
 }

 // Cut through the normal Walk spawn with three real Draw strokes.
 const {width,height}=viewport
 const scale=Math.max(10/height,8/width),tilt=Math.hypot(13,4.5)/13
 if(mobile)await press('remove')
 for(let n=0;n<3;n++){
  const y=height/2+((mobile?3.65:2.75)+n*.75*4.5/13)/(scale*tilt)
  if(mobile)await p.touchscreen.tap(width/2,y)
  else await p.mouse.click(width/2,y)
  await p.waitForFunction(()=>!falling&&!stroke.size)
 }
 const pit=await state()
 assert.equal(pit.strokes,3)
 await press('view')
 const rim=await state()
 assert(rim.clear&&rim.x>64.8&&rim.y>6.9,JSON.stringify(rim))
 assert(rim.samples===pit.samples&&rim.strokes===3)
 // Walk off the lip deliberately. Entering a hole is allowed; escaping
 // should not erase anything or require a keyboard, a jump or flight.
 await walk('a',()=>camera.position.x<64.15)
 const inside=await state()
 assert(inside.clear&&inside.y<6.15,JSON.stringify(inside))
 await press('help');await press('unstick')
 const safe=await state()
 assert(safe.clear&&safe.y>6.9,JSON.stringify(safe))
 assert(safe.samples===pit.samples&&safe.strokes===3&&safe.reserve===pit.reserve)
 await press('help');await press('home')
 const home=await state()
 assert(home.clear&&Math.hypot(home.x-64,home.z-(mobile?70.9:70))>.7&&home.y>6.9,JSON.stringify(home))
 await walk('w',()=>camera.position.z<68)
 assert((await state()).clear)
 for(let i=0;i<3;i++)await press('undo')
 assert.equal((await state()).samples,0)

 if(!mobile){
  // A ring of walls can seal the spawn even when its floor stays level.
  await press('view');await press('help');await press('home')
  for(let n=0;n<3;n++){
   await p.mouse.move(454,419-n*15);await p.mouse.down({button:'right'})
   for(const [x,y] of [[606,419],[606,549],[454,549],[454,419]])await p.mouse.move(x,y-n*15,{steps:3})
   await p.mouse.up({button:'right'})
  }
  await press('view');await p.keyboard.press('h')
  assert(await p.evaluate(()=>hasExit(camera.position.x,bodyY,camera.position.z)&&
   !blocked(camera.position.x,bodyY,camera.position.z)&&solid(62.8,7,70)&&!solid(64,7,70)))
  for(let i=0;i<3;i++)await press('undo')
  await p.keyboard.press('h')

  // A single downward click takes the supporting floor away. Gravity
  // must wake even when the frame timestamp precedes the click handler.
  await p.mouse.move(530,80);await p.mouse.down({button:'middle'})
  await p.mouse.move(530,535,{steps:3});await p.mouse.up({button:'middle'})
  for(let i=0;i<4;i++)await p.mouse.wheel(0,-100)
  await p.waitForFunction(()=>radius===2)
  await p.mouse.click(530,320)
  await p.waitForFunction(()=>bodyY<6.5&&grounded,null,{timeout:7000})
  await press('help');await press('unstick');await press('undo');await p.keyboard.press('h')

  // Reproduce a curved shoulder contact on a large downward dig. The
  // old controller accepted an embedded position even though a sample
  // another 42 cm lower was clear. Check every substep, not just the end.
  const hits=await p.evaluate(()=>{
   pitch=-1.55;yaw=0;camera.rotation.set(pitch,yaw,0,'YXZ')
   cursor.set(0,0);radius=2;button=0;updateBrush()
   for(let i=0;i<4;i++){target();sculpt()}
   finish();keys.add('w')
   let blockedSteps=0
   for(let i=0;i<220;i++){
    physics(.008)
    if(blocked(camera.position.x,bodyY,camera.position.z))blockedSteps++
   }
   keys.clear()
   return blockedSteps
  })
  assert.equal(hits,0)
  await press('undo')
 }

 // A shoulder just outside a raised, low doorway must slide in, duck
 // and step up, not freeze at its edge or pass through the solid jamb.
 await p.evaluate(()=>{
  for(let x=243;x<=269;x++)for(let z=249;z<=288;z++)for(let y=17;y<=43;y++){
   const under=z<273&&z>=268
   const wall=(x<=256||x>262)&&under
   const fill=wall||y<24+(under?3:0)||(under&&y>=33&&y<36)
   change(index(x,y,z),fill?100:-100,2)
  }
  rebuildDirty();finish();enterMeadow(64.05,70);draw()
 })
 await walk('w',()=>camera.position.z<66.45)
 const door=await state()
 assert(door.clear&&door.x>64.17&&door.x<65.4,JSON.stringify(door))
 assert.deepEqual(errors,[])
 console.log(mobile?'Touch':'Desktop','spawn protection, pit rescue, walking and raised doorway passed',inside.y,safe.y,door.z)
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  await play(b,true)
  await play(b,false)
 }finally{await b.close()}
})()
