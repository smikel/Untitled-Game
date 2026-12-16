const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'
async function check(browser,touch){
 const viewport=touch?{width:390,height:844}:{width:1280,height:640}
 const p=await browser.newPage({viewport,hasTouch:touch,isMobile:touch})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url);await p.waitForFunction(()=>ready)
 await p.locator('#view')[touch?'tap':'click']()
 // A one-sample-thick corner in the real sculpting field, not a separate
 // test collider. Both faces are lilac so a clipped view is detectable.
 await p.evaluate(()=>{
  for(let x=240;x<=275;x++)for(let z=268;z<=291;z++)for(let y=23;y<=40;y++){
   const d=Math.min(x<=262?Math.abs(z-272):99,z>=272?Math.abs(x-262):99)
   if(d<=1)change(index(x,y,z),d? -18:18,7)
  }
  rebuildDirty();finish();draw()
 })
 const api=touch&&await p.context().newCDPSession(p)
 const send=(type,x,y)=>api.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 async function walk(key,until){
  if(touch){
   const pad=await p.locator('#pad').boundingBox()
   await send('touchStart',pad.x+pad.width*(key==='w'?.5:.78),pad.y+pad.height*(key==='w'?.22:.5))
  }else await p.keyboard.down(key)
  await p.waitForFunction(until,undefined,{timeout:8000})
  await p.waitForTimeout(420)
  if(touch)await send('touchEnd')
  else await p.keyboard.up(key)
  await p.waitForFunction(()=>!moving)
 }
 async function turn(dx,dy){
  const x=viewport.width/2,y=viewport.height/2
  if(touch){
   await send('touchStart',x,y);await send('touchMove',x+dx,y+dy);await send('touchEnd')
  }else{
   await p.mouse.move(x,y);await p.mouse.down({button:'middle'})
   await p.mouse.move(x+dx,y+dy,{steps:3});await p.mouse.up({button:'middle'})
  }
 }
 async function checkView(){
  const result=await p.evaluate(()=>{
   // Measure the rendered surface independently of the collider. Even the
   // farthest corner of the near plane has to fit in the clear space.
   const center=camera.position,tri=new T.Triangle(),point=new T.Vector3()
   let clearance=Infinity
   for(const mesh of chunks.values()){
    if(mesh.geometry.boundingSphere.distanceToPoint(center)>1)continue
    const a=mesh.geometry.attributes.position
    for(let i=0;i<a.count;i+=3){
     tri.a.fromBufferAttribute(a,i);tri.b.fromBufferAttribute(a,i+1);tri.c.fromBufferAttribute(a,i+2)
     tri.closestPointToPoint(center,point)
     clearance=Math.min(clearance,point.distanceTo(center))
    }
   }
   const near=new T.Vector3(1,1,-1).unproject(camera).distanceTo(center)
   renderer.render(scene,camera)
   const gl=renderer.getContext(),pixel=new Uint8Array(4)
   gl.readPixels(Math.floor(canvas.width/2),Math.floor(canvas.height/2),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   return {near,clearance,x:center.x,z:center.z,yaw,pitch,rgb:[...pixel]}
  })
  assert(result.clearance>result.near&&result.clearance<.32,JSON.stringify(result))
  assert(result.rgb[0]>result.rgb[1]+10&&result.rgb[2]>result.rgb[1]+15,JSON.stringify(result))
  return result
 }
 await walk('w',()=>camera.position.z<68.44)
 const front=await checkView()
 assert(front.z>68.1)
 await walk('d',()=>camera.position.x>65.06)
 const corner=await checkView()
 assert(corner.x<65.4)
 await turn(touch?140:280,touch?-115:-230)
 const raised=await checkView()
 assert(raised.yaw<-.5&&raised.pitch>.1)
 await turn(touch?-72:-144,touch?181:362)
 const lowered=await checkView()
 assert(lowered.pitch<-.4)
 if(touch){
  await p.setViewportSize({width:844,height:390})
  await p.waitForFunction(()=>camera.aspect>2)
  await checkView()
 }
 console.log(touch?'Touch':'Desktop','thin wall, corner, yaw, pitch and colour passed',raised)
 if(!touch){
  // Undo a cut after stepping into it: the restored wall must not trap
  // the player or leave the camera on the far side of the wall surface.
  await p.evaluate(()=>{
   for(let x=254;x<=258;x++)for(let y=23;y<=40;y++)change(index(x,y,272),-127,0)
   rebuildDirty();finish()
   home();keys.add('w')
   for(let i=0;i<55;i++)physics(.008)
   keys.clear();draw()
  })
  assert(await p.evaluate(()=>Math.abs(camera.position.z-68)<.1))
  await p.keyboard.press('z')
  // Return to the last valid step on the approach side, not the roof.
  assert(await p.evaluate(()=>!blocked(camera.position.x,bodyY,camera.position.z)&&
   camera.position.z>68.12&&camera.position.z<68.8&&camera.position.y<8))
  // Reproduce the old smoothing fault: the torso ducks in time but the
  // camera used to stay inside the low lip for eight consecutive substeps.
  const low=await p.evaluate(()=>{
   for(let x=250;x<264;x++)for(let z=230;z<290;z++)for(let y=15;y<=46;y++){
    const ceiling=z<273&&z>=265&&y>=29&&y<32
    change(index(x,y,z),y<24||ceiling?100:-28,2)
   }
   rebuildDirty();home();yaw=0;keys.add('w');keys.add('shift')
   let hits=0,duck=false
   for(let i=0;i<120;i++){
    physics(.008)
    if(solid(...camera.position.toArray()))hits++
    if(ducked)duck=true
   }
   keys.clear()
   return {hits,duck,z:camera.position.z}
  })
  assert(low.hits===0&&low.duck&&low.z<67,JSON.stringify(low))
  console.log('Undo recovery and sprint into overhang passed',low)
 }
 assert.deepEqual(errors,[])
 await p.close()
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  await check(b,false)
  await check(b,true)
 }finally{await b.close()}
})()
