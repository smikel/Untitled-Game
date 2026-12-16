const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1060,height:640}})
p.on('pageerror',console.error)
await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/meadows/')
await p.waitForFunction(()=>ready,null,{timeout:12000})
await p.locator('#view').click()

assert.equal(await p.locator('a').count(),0)
await p.screenshot({path:'/tmp/animals.jpg'})
const phase=await p.evaluate(()=>animals.map(a=>a.phase))
assert.equal(phase.length,await p.evaluate(()=>grove?.inhabited?13:12))
await p.waitForTimeout(500)
assert(await p.evaluate(prev=>animals.some((a,i)=>a.phase!==prev[i]),phase))
const climb=await p.evaluate(()=>{
 // A 75 cm ledge followed by a two-metre wall.
 for(let x=250;x<=285;x++)for(let z=275;z<=285;z++)for(let y=16;y<=43;y++)
  writeSample(index(x,y,z),encode((x<261?23:x<272?26:34)-y),2)
 home();yaw=0
 const start=bodyY
 keys.add('d')
 for(let i=0;i<180;i++)physics(.008)
 keys.clear()
 return [bodyY-start,camera.position.x]
})
console.log('step height and stop',climb)
assert(climb[0]>.72&&climb[0]<.78&&climb[1]>66&&climb[1]<68)
await p.evaluate(()=>{
 // A purple roof on one post. Cutting just the post must drop the roof.
 for(let x=250;x<=260;x++)for(let z=261;z<=271;z++){
  for(let y=20;y<=47;y++)writeSample(index(x,y,z),y<24?100:-100,2)
  if(x>252&&x<258&&z>263&&z<269)writeSample(index(x,38,z),90,7)
 }
 for(let y=24;y<38;y++)writeSample(index(255,y,266),90,5)
 for(let y=24;y<38;y++)change(index(255,y,266),-100,2)
 finish()
})
await p.waitForFunction(()=>falling===null)
assert(await p.evaluate(()=>valueAt(index(255,38,266))<0&&materialAt(index(255,24,266))===7))
await p.keyboard.press('z')
assert(await p.evaluate(()=>materialAt(index(255,38,266))===7&&materialAt(index(255,24,266))===5))
console.log('Wildlife, step, wall, collapse and undo passed')
}finally{await b.close()}
})()
