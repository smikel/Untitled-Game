const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=new URL(process.env.GAME_URL||'http://127.0.0.1:3000/');
const meadow=new URL('meadows/',root);
const space=new URL('space/',root);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  for(const mobile of [false,true]){
   const context=await browser.newContext(mobile?{viewport:{width:360,height:800},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:850}});
   const page=await context.newPage(), errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.url().startsWith(root.origin)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
   await page.goto(root.href);
   await page.getByRole('heading',{name:'Choose your world'}).waitFor();
   assert.equal(await page.locator('.game').count(),2);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const enterMeadows=page.getByRole('link',{name:/Matter Meadows/});
   if(mobile)await enterMeadows.tap();
   else {await page.keyboard.press('Tab');assert(await enterMeadows.evaluate(link=>document.activeElement===link));await page.keyboard.press('Enter');}
   await page.waitForURL(meadow.href);
   await page.waitForFunction(()=>typeof ready==='boolean'&&ready,undefined,{timeout:30000});
   await page.getByRole('button',{name:'More',exact:true}).click();
   await page.getByRole('link',{name:'Back to game picker'}).click();
   await page.waitForURL(root.href);
   const enterSpace=page.getByRole('link',{name:/Moonbloom 3D/});
   if(mobile)await enterSpace.tap();else await enterSpace.click();
   await page.waitForURL(space.href);
   await page.waitForFunction(()=>typeof ready==='boolean'&&ready,undefined,{timeout:30000});
   await page.getByRole('link',{name:'Back to game picker'}).click();
   await page.waitForURL(root.href);
   assert.deepEqual(errors,[]);
   console.log((mobile?'Touch':'Keyboard')+': picker → Meadows → picker → Moonbloom → picker');
   await context.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});
