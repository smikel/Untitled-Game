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

// Entering Walk changes the streamed chunk centre. Compare complete meshes.
const state=async()=>{
 await p.waitForFunction(()=>!scheduled&&queue.length===0)
 return p.evaluate(()=>[seed,Array.from(chunks.values()).reduce((n,m)=>n+m.geometry.attributes.position.count,0),kind.reduce((a,b)=>Math.imul(a,31)+b|0,0),Array.from(changed.values()).reduce((sum,m)=>sum+m.size,0),density.reduce((a,b)=>a+b,0),density.reduce((a,b)=>Math.imul(a,31)+b|0,0)])
}
let a=await state();console.log(a)
await p.mouse.click(530,320)
let c=await state();console.log(c);assert(c[4]<a[4])
await p.keyboard.press('z');assert.deepEqual(await state(),a)
await p.keyboard.press('r');await p.keyboard.press('8')
await p.mouse.click(530,320,{button:'right'})
let d=await state();console.log(d);assert(d[4]>a[4])
await p.reload();await p.waitForFunction(()=>ready)
await p.locator('#view').click()
await p.locator('#remove').click()
assert.deepEqual(await state(),d)
// Use the protected clearing seam. At z=64 a naturally generated
// boulder (e.g. seed 36136) can already fill an entire quadrant.
const counts=()=>p.evaluate(()=>['15,1,16','15,1,17','16,1,16','16,1,17'].map(key=>changed.get(key)?.size||0))
const prior=await counts()
await p.evaluate(()=>{
 brush.position.set(64,6,68)
 brush.visible=true
 button=2
 sculpt();finish()
})
const boundary=await state()
assert((await counts()).every((n,i)=>n>prior[i]))
await p.reload();await p.waitForFunction(()=>ready)
await p.locator('#view').click()
await p.locator('#remove').click()
assert.deepEqual(await state(),boundary)
const result=await p.evaluate(()=>{
 home()
 const y=camera.position.y
 jump()
 for(let i=0;i<40;i++)physics(.008)
 const peak=camera.position.y
 for(let i=0;i<150;i++)physics(.008)
 const landed=grounded
 lastSpace=-Infinity;jump();jump()
 keys.add(' ')
 for(let i=0;i<80;i++)physics(.008)
 const high=camera.position.y
 keys.clear();keys.add('shift')
 for(let i=0;i<30;i++)physics(.008)
 const descended=camera.position.y<high&&flying
 keys.clear();jump();jump()
 for(let i=0;i<200;i++)physics(.008)
 return {peak,y,landed,descended,exited:!flying&&grounded,triangles:renderer.info.render.triangles}
})
console.log(result)
assert(result.peak>result.y+.8&&result.landed&&result.descended&&result.exited)
await p.keyboard.press('f');await p.waitForTimeout(150)
assert(await p.evaluate(()=>!!document.pointerLockElement)); console.log('Matter tests passed')
}finally{await b.close()}
})()
