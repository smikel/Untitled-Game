const {chromium}=require('playwright'),assert=require('node:assert/strict')
const url=process.env.GAME_URL||'http://127.0.0.1:3000/meadows/'
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
  for(const phone of [false,true]){
   const page=await browser.newPage({
    viewport:phone?{width:390,height:844}:{width:1060,height:640},isMobile:phone,hasTouch:phone
   })
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url)
   await page.waitForFunction(()=>ready)
   const walk=page.locator('#view')
   if(phone)await walk.tap();else await walk.click()
   function view(){
    const root=scene.getObjectByName('Meadow butterflies')
    if(!root?.visible)return
    const check=root.children.flatMap(patch=>{
     const bug=patch.getObjectByName('Butterfly')
     if(!patch.visible||!bug.visible)return []
     const point=bug.getWorldPosition(new T.Vector3()),clip=point.clone().project(sceneCamera())
     return [{x:point.x,y:point.y,z:point.z,onScreen:Math.abs(clip.x)<1&&Math.abs(clip.y)<1&&Math.abs(clip.z)<1}]
    })
    return check.find(bug=>bug.onScreen)
   }
   await page.waitForFunction(view)
   const a=await page.evaluate(view)
   await page.waitForTimeout(450)
   const b=await page.evaluate(view)
   assert.ok(a&&b&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>.03,'visible butterfly is flying')
   assert.deepEqual(errors,[])
   console.log(phone?'Narrow touch viewport':'Desktop','normal Walk entry: butterfly in view and moving')
   await page.close()
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
