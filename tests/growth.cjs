const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1060,height:640}})
p.on('pageerror',console.error)
await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/meadows/')
await p.waitForFunction(()=>ready,null,{timeout:12000})
await p.locator('#view').click()

await p.mouse.move(530,320)
const y=await p.evaluate(()=>brush.position.y)
await p.mouse.down({button:'right'})
await p.waitForTimeout(1300)
const rise=await p.evaluate(()=>column.tip.y)-y
console.log('Column rise',rise)
assert(rise>.1&&rise<=.401)
await p.mouse.up({button:'right'})
await p.keyboard.press('z')
await p.keyboard.press('b')
const result=await p.evaluate(()=>{
 radius=2
 button=2
 const cameraPoint=camera.position.clone()
 // Stress the guard with a large brush intersecting the player.
 for(let i=0;i<14;i++){
  brush.visible=true
  brush.position.copy(cameraPoint).add(new THREE.Vector3(0,-1.4,-1.4))
  sculpt()
 }
 let closest=Infinity
 for(const [i,[before]] of stroke){
  if(valueAt(i)<=before)continue
  const y=Math.floor(i/Y),local=i-y*Y
  const x=local%width+low,z=Math.floor(local/Z)+low
  closest=Math.min(closest,cameraPoint.distanceTo(new THREE.Vector3(x/4,y/4,z/4)))
 }
 return closest
})
console.log('Nearest changed sample',result)
assert(Number.isFinite(result)&&result>=1.5)
}finally{await b.close()}
})()
