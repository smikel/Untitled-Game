const {chromium}=require('playwright'),assert=require('node:assert/strict');
const Matter=require('../space/matter.js');
const base=process.env.GAME_URL||'http://127.0.0.1:8349/';
const checkField=()=>{
 const f=Matter.create(5.5,8),before=Matter.surface(f);
 assert(Matter.solid(f,[0,0,0]));
 assert(before.positions.length>4000);
 assert(before.positions.every(Number.isFinite)&&before.shade.every(Number.isFinite));
 const changes=Matter.sculpt(f,[0,0,0],1.4,false);
 assert(changes.length>10&&!Matter.solid(f,[0,0,0]));
 const after=Matter.surface(f);
 assert.notEqual(before.positions.length,after.positions.length);
 Matter.revert(f,changes);assert.deepEqual(Matter.surface(f),before);
 const add=Matter.sculpt(f,[0,0,6.4],1.1,true);
 assert(add.length>0&&Matter.solid(f,[0,0,6.4]));
 Matter.revert(f,add);assert.deepEqual(Matter.surface(f),before);
};
async function open(browser,viewport,mobile){
 const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('matter-moonbloom-v1','sentinel-old-space')});
 await p.goto(new URL('space/',base).href);
 await p.waitForFunction(()=>window.ready||typeof ready==='boolean'&&ready,{timeout:30000});
 assert.match(await p.locator('#task').innerText(),/Recover/);
 assert(await p.locator('canvas').isVisible());
 if(process.env.MOON_OPEN_SHOT&&!mobile)await p.screenshot({path:process.env.MOON_OPEN_SHOT});
 return {p,errors};
}
const read=p=>p.evaluate(()=>({where:position.toArray(),yaw,pitch,progress,prior:previous.length}));
async function travel(p,axis,target){
 const {where}=await read(p),n=['x','y','z'].indexOf(axis),from=where[n];
 if(Math.abs(target-from)<.55)return;
 const pos=target>from;
 const key={x:pos?'d':'a',y:pos?'Space':'Shift',z:pos?'s':'w'}[axis];
 await p.keyboard.down(key);
 try{await p.waitForFunction(([n,target,pos])=>pos?position.getComponent(n)>target-.45:position.getComponent(n)<target+.45,[n,target,pos],{timeout:6500});}
 finally{await p.keyboard.up(key);}
 await p.waitForFunction(()=>velocity.length()<.55,{timeout:3000});
}
async function desktop(browser){
 const {p,errors}=await open(browser,{width:1150,height:740},false);
 assert(await p.locator('#interact').isDisabled());
 await p.keyboard.press('x');assert.match(await p.locator('#detail').innerText(),/close/);
 const initial=await read(p);
 await p.mouse.move(620,368);await p.mouse.down();await p.mouse.move(663,402,{steps:5});await p.mouse.up();
 let a=await read(p);assert.notEqual(a.yaw,initial.yaw);assert.notEqual(a.pitch,initial.pitch);
 await p.keyboard.press('h');
 await travel(p,'y',6.9);await travel(p,'z',-4.6);
 a=await read(p);assert(a.where[1]>6&&a.where[2]<-4);
 await p.keyboard.press('x');assert.match(await p.locator('#task').innerText(),/Cut ice/);
 // Navigate across open space before descending and approaching the exposed seam.
 await travel(p,'x',-19);await travel(p,'y',-7.3);await travel(p,'z',-24.9);
 await p.waitForFunction(()=>$('interact').textContent==='Cut the ice'&&!$('interact').disabled,{timeout:6500});
 const rockBefore=await p.evaluate(()=>ice.mesh.geometry.attributes.position.count);
 await p.keyboard.press('x');
 assert.match(await p.locator('#task').innerText(),/Start a garden/);
 assert.notEqual(await p.evaluate(()=>ice.mesh.geometry.attributes.position.count),rockBefore);
 await p.keyboard.press('z');assert.match(await p.locator('#task').innerText(),/Cut ice/);
 await p.waitForFunction(()=>$('interact').textContent==='Cut the ice'&&!$('interact').disabled,{timeout:6500});
 await p.keyboard.press('x');
 await travel(p,'x',16);await travel(p,'y',5);await travel(p,'z',-46.8);
 await p.waitForFunction(()=>$('interact').textContent==='Plant Moonbloom'&&!$('interact').disabled,{timeout:6500});
 await p.locator('#interact').click();
 assert.match(await p.locator('#win strong').innerText(),/garden in the dark/);
 assert.equal((await read(p)).progress,3);
 if(process.env.MOON_SHOT){await p.waitForFunction(()=>now-bloomStarted>1.63&&bloomGroup.scale.x>.96);await p.screenshot({path:process.env.MOON_SHOT});}
 await p.getByRole('button',{name:'Keep exploring'}).click();
 await p.reload();await p.waitForFunction(()=>typeof ready==='boolean'&&ready);
 assert.match(await p.locator('#task').innerText(),/growing/);
 assert.equal(await p.evaluate(()=>localStorage.getItem('matter-moonbloom-v1')),'sentinel-old-space');
 assert.equal(await p.evaluate(()=>bloomGroup.visible),true);
 assert.deepEqual(errors,[]);
 await p.close();console.log('Desktop: WebGL, mouse look, independent 3D axes, seed → visible voxel cut → undo → ice → plant → bloom → reload.');
}
async function touch(browser,viewport){
 const {p,errors}=await open(browser,viewport,true);
 const input=await p.context().newCDPSession(p);
 const touch=async (x,y,predicate)=>{
  await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  await p.waitForFunction(predicate,undefined,{timeout:5000});
  await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 };
 const pad=await p.locator('#stick').boundingBox();
 await touch(pad.x+pad.width/2,pad.y+8,()=>position.z<17);
 const b=await p.locator('#rise').boundingBox();await touch(b.x+b.width/2,b.y+b.height/2,()=>position.y>2);
 const d=await p.locator('#fall').boundingBox();await touch(d.x+d.width/2,d.y+d.height/2,()=>position.y<1.2);
 await input.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:185,y:430}]});
 await input.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:225,y:470}]});
 await input.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert.notEqual((await read(p)).yaw,0);
 await p.locator('#help').tap();await p.getByRole('dialog').waitFor({state:'visible',timeout:3500});
 await p.getByRole('button',{name:'Back to flight'}).tap();
 await p.locator('#home').tap();await p.waitForFunction(()=>position.distanceTo(origin)<.01);
 assert(await p.evaluate(()=>[...document.querySelectorAll('footer button')].every(e=>{const r=e.getBoundingClientRect();return r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth})));
 assert.deepEqual(errors,[]);
 await p.close();console.log('Touch '+viewport.width+'×'+viewport.height+': flight pad, ascend, descend, swipe look, help, return to origin and on-screen controls.');
}
(async()=>{
 checkField();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{await desktop(browser);await touch(browser,{width:390,height:844});await touch(browser,{width:320,height:640});}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
