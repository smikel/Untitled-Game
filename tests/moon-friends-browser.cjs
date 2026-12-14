const assert=require('node:assert/strict'),path=require('node:path')
const {chromium}=require('playwright')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/space/'
const screenshotDir=process.env.MOON_FRIENDS_SCREENSHOTS
async function check(browser,width,height){
 const viewport={width,height},mobile=width<600
 const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url)
 await p.waitForFunction(()=>ready)
 const entryScript=await p.locator('script[src*=friends]').count()
 if(!entryScript){
  await p.addScriptTag({path:path.resolve(__dirname,'../space/friends.js')})
 }
 await p.evaluate(()=>{
  const art=scene.getObjectByName('Moonbloom friends')?null:MoonFriends.create(T,scene)
  const food=scene.getObjectByName('Moonbloom snack trail')?null:MoonFriends.snacks(T,scene)
  if(art||food)requestAnimationFrame(function paint(t){art?.update(t*.001);food?.update(t*.001);requestAnimationFrame(paint)})
 })
 const before=await p.evaluate(()=>{
  const g=scene.getObjectByName('Moonbloom friends')
  const positions=g.children.map(m=>m.position.toArray())
  const work=()=>g.children.map(m=>{
   const point=m.position.clone().project(camera)
   return [(point.x+1)*innerWidth/2,(1-point.y)*innerHeight/2]
  })
  return {positions,projections:work(),labels:g.children.map(m=>m.name)}
 })
 assert.equal(before.positions.length,4)
 console.log(width+'×'+height+' opening placements: '+before.projections.map((v,i)=>before.labels[i]+':'+v.map(Math.round).join(',')).join(' · '))
 assert(before.projections.filter(([x,y])=>x>8&&x<width-8&&y>95&&y<height-135).length>=3,'at least three friends need room in the launch viewport')
 if(screenshotDir)await p.screenshot({path:path.join(screenshotDir,'moon-friends-launch-'+width+'.png')})
 const snackLabels=['Strawberry doughnut','Mint star cookie','Rocket strawberry']
 for(const [i,name] of [...before.labels,...snackLabels].entries()){
  await p.evaluate(name=>{
   const g=scene.getObjectByName(name)
   position.copy(g.position).add(new T.Vector3(0,.04,7))
   velocity.set(0,0,0);yaw=0;pitch=0;orient()
  },name)
  const range=await p.evaluate(name=>{
   const friend=scene.getObjectByName(name),center=friend.position.clone().project(camera)
   return {distance:position.distanceTo(friend.position),inView:Math.abs(center.x)<.30&&Math.abs(center.y)<.30}
  },name)
  assert(range.distance<8.25&&range.distance>6.1)
  assert(range.inView)
  if(screenshotDir)await p.screenshot({path:path.join(screenshotDir,'moon-friends-'+width+'-'+i+'.png')})
 }
 assert(await p.evaluate(()=>document.documentElement.scrollWidth)<=width)
 assert.equal(await p.evaluate(()=>scene.getObjectByName('Moonbloom snack trail').children.length),6)
 assert.deepEqual(errors,[])
 await p.close()
}
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{for(const [w,h] of [[1280,720],[320,640],[390,844]])await check(browser,w,h)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
