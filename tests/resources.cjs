const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1060,height:640}})
p.on('pageerror',console.error)
await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/meadows/')
await p.waitForFunction(()=>ready,null,{timeout:12000})
await p.locator('#view').click()
await p.locator('#remove').click()
await p.locator('#help').click()
await p.locator('#advanced summary').click()
await p.locator('#limited').click()
await p.locator('#done').click()

const amount=()=>p.evaluate(()=>reserve)
const initial=await amount()
await p.mouse.click(530,320)
assert(await amount()>initial)
await p.keyboard.press('z')
assert.equal(await amount(),initial)
await p.mouse.click(530,320,{button:'right'})
const used=await amount()
assert(used<initial)
await p.reload()
await p.waitForFunction(()=>ready)
await p.locator('#view').click()
await p.locator('#remove').click()
await p.locator('#help').click()
await p.locator('#advanced summary').click()
await p.locator('#limited').click()
await p.locator('#done').click()
assert.equal(await amount(),used)
const result=await p.evaluate(()=>{
 for(let x=250;x<264;x++)for(let z=230;z<290;z++)for(let y=15;y<=46;y++){
  const ceiling=z<273&&z>=265&&y>=29&&y<32
  writeSample(index(x,y,z),y<24||ceiling?100:-100,2)
 }
 home();yaw=0
 keys.add('w')
 for(let i=0;i<95;i++)physics(.008)
 const entered=ducked&&camera.position.z<68
 for(let i=0;i<120;i++)physics(.008)
 const exited=!ducked&&camera.position.z<65
 keys.add('shift')
 for(let i=0;i<70;i++)physics(.008)
 keys.clear()
 const afterSprint=stamina
 jump()
 const afterJump=stamina
 home()
 stamina=30
 for(const a of animals)a.model.visible=false
 const a=animals[0]
 a.model.visible=true;a.model.position.set(64,5.8,68)
 eatNearby()
 const eaten=!a.model.visible&&stamina===65
 a.returnAfter=0
 return {entered,exited,afterSprint,afterJump,eaten}
})
console.log(result)
assert(result.entered&&result.exited&&result.eaten)
assert(result.afterSprint<100&&result.afterJump===result.afterSprint-12)
await p.waitForFunction(()=>animals.some(a=>a.model.visible),null,{timeout:5000})
assert(await p.evaluate(()=>animals.filter(a=>a.model.visible).every(a=>a.model.position.clone().sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()))<0)))
await p.waitForFunction(()=>stamina>65,null,{timeout:5000})
console.log('Matter, ducking, stamina and hidden respawns passed')
}finally{await b.close()}
})()
