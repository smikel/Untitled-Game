const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1060,height:640}})
p.on('pageerror',console.error)
await p.goto(process.env.GAME_URL || 'http://127.0.0.1:3000/meadows/')
await p.waitForFunction(()=>ready,null,{timeout:12000})
await p.locator('#view').click()

const slope=await p.evaluate(()=>{
 // A synthetic 1 in 5 grade isolates camera response from random vegetation.
 const prev=[]
 for(let z=270;z<290;z++)for(let x=250;x<=280;x++)for(let y=15;y<=40;y++){
  const i=index(x,y,z)
  prev.push([i,density[localIndex(i)]])
  density[localIndex(i)]=encode(23+.2*(x-256)-y)
 }
 home()
 yaw=0
 const initialY=camera.position.y
 keys.add('d')
 let maxStep=0
 for(let i=0;i<120;i++){
  const last=camera.position.y
  physics(.008)
  maxStep=Math.max(maxStep,Math.abs(last-camera.position.y))
 }
 keys.clear()
 const climb=camera.position.y-initialY
 for(const [i,v] of prev)density[localIndex(i)]=v
 home()
 return {maxStep,climb}
})
console.log('slope',slope)
assert(slope.climb>.7&&slope.maxStep<.015)
await p.mouse.move(530,320)
await p.mouse.down({button:'right'})
const start=await p.evaluate(()=>column.tip.toArray())
await p.mouse.move(690,340)
await p.waitForTimeout(950)
const end=await p.evaluate(()=>column.tip.toArray())
await p.mouse.up({button:'right'})
assert(start[0]===end[0]&&start[2]===end[2]&&end[1]>start[1])
console.log('column',start,end)
await p.keyboard.press('z')
const shaft=await p.evaluate(()=>{
 const probe=new THREE.Raycaster(new THREE.Vector3(64,14,70),new THREE.Vector3(0,-1,0))
 const waterHits=probe.intersectObject(ocean).length
 // Follow the shaft as it opens. The Walk brush can no longer edit
 // underground samples from a stationary viewpoint on the surface.
 for(let y=6;y>=-12;y--){
  bodyY=y+1.55;camera.position.y=bodyY
  brush.visible=true;brush.position.set(64,y,70);button=0;sculpt()
 }
 finish()
 let clear=true
 for(let y=6;y>=-12;y-=.1)if(solid(64,y,70))clear=false
 return {clear,waterHits,rock:solid(64,-14,70),deepCount:deep.size,hit:probe.intersectObjects([...chunks.values()])[0]?.point.y}
})
console.log(shaft)
assert(shaft.clear&&shaft.rock&&shaft.waterHits===0&&shaft.hit<-12)
await p.reload()
await p.waitForFunction(()=>ready)
const restored=await p.evaluate(()=>[deep.size,solid(64,-12,70),camera.position.y])
console.log('restored',restored)
assert(restored[0]===shaft.deepCount&&!restored[1]&&restored[2]<-10)
}finally{await b.close()}
})()
