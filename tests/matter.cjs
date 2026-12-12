const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1060,height:640}})
p.on('pageerror',console.error)
await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/')
await p.waitForFunction(()=>ready,null,{timeout:4000})

const state=()=>p.evaluate(()=>[seed,Array.from(chunks.values()).reduce((n,m)=>n+m.geometry.attributes.position.count,0),kind.reduce((a,b)=>Math.imul(a,31)+b|0,0),Array.from(changed.values()).reduce((sum,m)=>sum+m.size,0),density.reduce((a,b)=>a+b,0),density.reduce((a,b)=>Math.imul(a,31)+b|0,0)])
let a=await state();console.log(a)
await p.mouse.click(530,320)
let c=await state();console.log(c);assert(c[4]<a[4])
await p.keyboard.press('z');assert.deepEqual(await state(),a)
await p.keyboard.press('r');await p.keyboard.press('8')
await p.mouse.click(530,320,{button:'right'})
let d=await state();console.log(d);assert(d[4]>a[4])
await p.reload();await p.waitForFunction(()=>ready)
assert.deepEqual(await state(),d)
await p.evaluate(()=>{
 brush.position.set(16,6,16)
 brush.visible=true
 button=2
 sculpt();finish()
})
const boundary=await state()
assert(await p.evaluate(()=>['3,1,3','3,1,4','4,1,3','4,1,4'].every(key=>changed.has(key))))
await p.reload();await p.waitForFunction(()=>ready)
assert.deepEqual(await state(),boundary)
await p.keyboard.press('f');await p.waitForTimeout(150)
assert(await p.evaluate(()=>!!document.pointerLockElement)); console.log('Matter tests passed')
}finally{await b.close()}
})()
