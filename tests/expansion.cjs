const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1060,height:640}})
p.on('pageerror',console.error)
await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/meadows/')
await p.waitForFunction(()=>ready,null,{timeout:12000})
await p.locator('#view').click()

const clearance=await p.evaluate(()=>{
 function through(gap){
  // One empty sample between walls. Vary density to test sub-cell openings.
  for(let x=248;x<265;x++)for(let z=248;z<286;z++)for(let y=18;y<46;y++){
   const wall=z<273&&z>266&&x!==256
   writeSample(index(x,y,z),y<24||wall?90:-gap,2)
  }
  home();yaw=0
  camera.position.x+=.09
  keys.add('w')
  for(let i=0;i<145;i++)physics(.008)
  keys.clear()
  return camera.position.z
 }
 return [through(125),through(33)]
})
console.log('Gap tests',clearance)
assert(clearance[0]<66&&clearance[1]>68)
const far=await p.evaluate(()=>{
 flying=true;grounded=false;bodyY=35
 camera.position.set(-105,35,250)
 keys.add(' ');physics(.008);keys.clear()
 draw()
 // Build a supported mast across the old ceiling, outside the old map.
 for(let y=2;y<=200;y++)change(index(-420,y,1000),100,5)
 finish()
 return [camera.position.y,valueAt(index(-420,200,1000)),chunks.has('-27,12,62')]
})
console.log('Remote mast',far)
assert(far[0]>35&&far[1]===100&&far[2])
await p.reload();await p.waitForFunction(()=>ready)
assert(await p.evaluate(()=>valueAt(index(-420,200,1000))===100&&materialAt(index(-420,200,1000))===5))
console.log('Remote save passed')
}finally{await b.close()}
})()
