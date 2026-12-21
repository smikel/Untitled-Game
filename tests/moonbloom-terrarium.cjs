const assert=require('node:assert/strict'),{chromium}=require('playwright');
const start=process.env.GAME_URL||'http://127.0.0.1:3000/';
async function run(browser,touch){
 const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:320,height:640}:{width:1060,height:700}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 const click=id=>p.locator('#'+id)[touch?'tap':'click']();
 const text=()=>p.locator('#terrariumStatus').innerText();
 const snapshots=()=>p.evaluate(()=>({pos:terrarium.pos.toArray(),relative:position.clone().sub(terrarium.pos).toArray(),progress,edits:terrarium.changed.size,bloom:terrariumBloom.visible}));
 await p.goto(start);
 const link=p.getByRole('link',{name:/moonbloom/i});
 await link.first()[touch?'tap':'click']();
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);
 assert.match(await text(),/Remove rock/);
 await click('terrariumDock');
 const a=await snapshots();
 await p.waitForFunction(a=>terrarium.pos.distanceTo(new THREE.Vector3(...a))>.2,a.pos);
 assert.ok((await snapshots()).relative.every((x,i)=>Math.abs(x-a.relative[i])<.0001));
 if(touch)await click('remove');else await p.keyboard.press('c');
 assert.match(await text(),/Add soil/);
 assert.ok((await snapshots()).edits>0);
 if(touch)await click('undo');else await p.keyboard.press('z');
 assert.match(await text(),/Remove rock/);
 if(touch)await click('remove');else await p.keyboard.press('c');
 await click('terrariumDock');
 if(touch)await click('add');else {await p.keyboard.press('b');await p.keyboard.press('c');}
 assert.match(await text(),/blooming/);assert.equal((await snapshots()).bloom,true);
 if(touch)await click('undo');else await p.keyboard.press('z');
 assert.match(await text(),/Add soil/);assert.equal((await snapshots()).bloom,false);
 if(touch)await click('add');else await p.keyboard.press('c');
 await click('home');
 const actual=await snapshots();assert.equal(actual.progress,0);
 assert.equal(actual.bloom,true);
 await p.reload();await p.waitForFunction(()=>typeof ready!=='undefined'&&ready);
 assert.equal((await snapshots()).bloom,true);assert.equal((await snapshots()).edits,actual.edits);
 assert.deepEqual(errors,[]);
 console.log((touch?'320px touch':'Keyboard')+' actual picker, match orbit, cut, add, bloom, undo, home, reload passed');
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});try{await run(b,false);await run(b,true)}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
