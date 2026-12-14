const {chromium}=require('playwright'),assert=require('node:assert/strict');
const Matter=require('../space/matter.js');
const Orbit=require('../space/orbit.js');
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
const checkOrbit=()=>{
 const C=Orbit.well.center,p=[C[0],C[1],C[2]+12.5];
 const v=Orbit.insertOrbit(p);assert(v&&Orbit.norm(v)>5);
 assert(Math.abs(Orbit.dot(v,Orbit.subtract(p,C)))<1e-8);
 let x={position:p,velocity:v},min=Infinity,max=0;
 for(let i=0;i<60*120;i++){
  x=Orbit.velocityVerlet(x.position,x.velocity,[0,0,0],1/120);
  const r=Orbit.norm(Orbit.subtract(x.position,C));min=Math.min(min,r);max=Math.max(max,r);
 }
 assert(max-min<.002,'a full multi-period orbit keeps radius with no user thrust');
 const falling=Orbit.velocityVerlet(p,[0,0,0],[0,0,0],1/120);
 assert(falling.position[2]<p[2]&&falling.velocity[2]<0);
 const distant=[80,80,80];assert.deepEqual(Orbit.pull(distant),[0,0,0]);
 assert.deepEqual(Orbit.pull(C),[0,0,0]);
 const a=Orbit.beltPath(18,.23,.16),b=Orbit.beltPath(29,.58,-.15);
 assert(a.advance>b.advance);
 for(const ring of [a,b])for(const phase of [0,.25,1.6,3.1,4.9])
  assert(Math.abs(Orbit.norm(Orbit.subtract(ring.sample(phase),C))-ring.radius)<1e-8);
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
 assert.equal(await p.evaluate(()=>friends?.group.children.length),4);
 assert.equal(await p.evaluate(()=>snacks?.size),6);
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
 try{await p.waitForFunction(([n,target,pos])=>pos?position.getComponent(n)>target-.45:position.getComponent(n)<target+.45,[n,target,pos],{timeout:15000});}
 catch(e){console.error('Flight segment blocked:',axis,target,await read(p));throw e;}
 finally{await p.keyboard.up(key);}
 await p.waitForFunction(()=>velocity.length()<.55,{timeout:3000});
}
async function desktop(browser){
 const {p,errors}=await open(browser,{width:1150,height:740},false);
 assert.match(await p.locator('#interact').innerText(),/Take seed · /);
 await p.keyboard.press('x');assert.match(await p.locator('#detail').innerText(),/Fly within 4.5 m/);
 const initial=await read(p);
 await p.mouse.move(620,368);await p.mouse.down();await p.mouse.move(663,402,{steps:5});await p.mouse.up();
 let a=await read(p);assert.notEqual(a.yaw,initial.yaw);assert.notEqual(a.pitch,initial.pitch);
 await p.keyboard.press('h');
 await travel(p,'z',-4.7);
 a=await read(p);assert(Math.abs(a.where[1])<.1&&a.where[2]<-4);
 await p.waitForFunction(()=>$('interact').dataset.near==='true');
 await p.keyboard.press('x');assert.match(await p.locator('#task').innerText(),/Cut ice/);
 assert.match(await p.locator('#seedTag').innerText(),/◆ Seed/);
 assert.match(await p.locator('#snackTag').innerText(),/Snacks 1 \/ 6/);
 // Navigate across open space before descending and approaching the exposed seam.
 await travel(p,'x',-19);await travel(p,'y',-7.3);await travel(p,'z',-24.9);
 await p.waitForFunction(()=>$('interact').textContent==='Remove ice'&&!$('interact').disabled,{timeout:6500});
 const rockBefore=await p.evaluate(()=>ice.mesh.geometry.attributes.position.count);
 await p.keyboard.press('x');
 assert.match(await p.locator('#task').innerText(),/Start a garden/);
 assert.notEqual(await p.evaluate(()=>ice.mesh.geometry.attributes.position.count),rockBefore);
 await p.keyboard.press('z');assert.match(await p.locator('#task').innerText(),/Cut ice/);
 await p.waitForFunction(()=>$('interact').textContent==='Remove ice'&&!$('interact').disabled,{timeout:6500});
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
 await travel(p,'z',11.5);
 assert.equal(await p.evaluate(()=>snackIds.size),1,'a saved snack cannot be collected again');
 const beforeLoop=await p.evaluate(()=>JSON.parse(localStorage.getItem(saveKey)));
 await p.getByRole('button',{name:'Outer Reach'}).click();
 await p.locator('#gateMarker').waitFor({state:'visible'});
 await travel(p,'x',33);await travel(p,'y',4);
 for(let i=1;i<=2;i++){
  await p.keyboard.down('w');await p.keyboard.down('e');
  try{await p.waitForFunction(n=>loops===n,i,{timeout:22000});}
  finally{await p.keyboard.up('e');await p.keyboard.up('w');}
  await p.waitForFunction(()=>position.distanceTo(origin)<1.2);
  if(i===1){await travel(p,'x',33);await travel(p,'y',4);}
 }
 assert.deepEqual(await p.evaluate(()=>{const {loops,...other}=JSON.parse(localStorage.getItem(saveKey));return other}),Object.fromEntries(Object.entries(beforeLoop).filter(([k])=>k!=='loops')));
 assert.deepEqual(errors,[]);
 await p.close();console.log('Desktop: WebGL, mouse look, independent 3D axes, straight-flight seed pickup → visible cut → undo → ice → plant → reload, fly-through snack, and two Outer Reach return loops.');
}
async function atlasPass(browser){
 const {p,errors}=await open(browser,{width:1150,height:740},false);
 const belt0=await p.evaluate(()=>moving[0].body.mesh.position.toArray());
 await p.waitForFunction(coords=>moving[0].body.mesh.position.distanceTo(new T.Vector3(...coords))>.4,belt0);
 await travel(p,'z',38);await travel(p,'x',-33);await travel(p,'y',10);await travel(p,'z',15);
 const before=await p.evaluate(()=>position.distanceTo(atlasCenter));
 assert(before>10&&before<15.2);
 await p.getByRole('button',{name:'Assist on'}).click();
 await p.waitForFunction(d=>position.distanceTo(atlasCenter)<d-.35,before,{timeout:5000});
 await p.getByRole('button',{name:'Enter orbit'}).click();
 const orbitStart=await p.evaluate(()=>({p:position.toArray(),d:position.distanceTo(atlasCenter)}));
 await p.waitForFunction(a=>position.distanceTo(new T.Vector3(...a))>3,orbitStart.p,{timeout:7000});
 const flow=await p.evaluate(()=>({d:position.distanceTo(atlasCenter),speed:velocity.length(),inOrbit}));
 assert(flow.inOrbit&&flow.speed>2&&Math.abs(flow.d-orbitStart.d)<.055);
 await p.getByRole('button',{name:'Drift on'}).click();
 await p.waitForFunction(()=>velocity.length()<.3);
 await travel(p,'x',-33);await travel(p,'y',10);await travel(p,'z',14.6);
 await p.waitForFunction(()=>hit?.object===atlas.mesh);
 const checksum=()=>p.evaluate(()=>Array.from(atlas.field.reduce((a,f,i)=>{a[0]+=f;a[1]+=f*(i+1);return a},new Float64Array(2))));
 const stock=await checksum();
 await p.locator('#remove').click();
 const cut=await checksum();assert.notDeepEqual(stock,cut);
 await p.locator('#add').click();
 assert.notDeepEqual(await checksum(),cut);
 await p.getByRole('button',{name:'Undo',exact:true}).click();assert.deepEqual(await checksum(),cut);
 await p.reload();await p.waitForFunction(()=>typeof ready==='boolean'&&ready);
 assert.deepEqual(await checksum(),cut);
 // Engine-level assertion: a local edit rides a belt body's actual translated mesh.
 assert.equal(await p.evaluate(()=>{
  const {body}=moving[0],before=body.mesh.position.clone();
  const changes=M.sculpt(body.field,[0,0,1.3],.7,false);rebuild(body);
  const after=M.surface(body.field).positions.length;
  moveBelt(simTime+2);
  return changes.length>0&&body.mesh.geometry.attributes.position.count===after/3&&body.mesh.position.distanceTo(before)>1;
 }),true);
 assert.deepEqual(errors,[]);
 await p.close();console.log('Atlas: moving belt, measured gravity pull, tangential free orbit, braking, explicit Remove/Add/Undo and edited asteroid reload.');
}
async function oldSave(browser){
 const p=await browser.newPage({viewport:{width:920,height:640}});
 await p.addInitScript(()=>{
  localStorage.setItem('matter-moonbloom-flight-v1',JSON.stringify({v:1,progress:1,edits:[['amber',[[816,81]]]]}));
  localStorage.setItem('matter-moonbloom-v1','legacy-sentinel');
 });
 await p.goto(new URL('space/',base).href);await p.waitForFunction(()=>typeof ready==='boolean'&&ready);
 assert.equal(await p.evaluate(()=>seedRock.field[816]),81);
 assert.equal(await p.evaluate(()=>progress),1);
 assert.match(await p.locator('#snackTag').innerText(),/Snacks 0 \/ 6/);
 assert.equal(await p.evaluate(()=>localStorage.getItem('matter-moonbloom-v1')),'legacy-sentinel');
 await p.close();console.log('Compatible v1 mission and matter save without snacks loaded unchanged.');
}
async function touch(browser,viewport){
 const {p,errors}=await open(browser,viewport,true);
 assert.equal(await p.evaluate(()=>{
  const mark=$('waypoint').getBoundingClientRect(),brief=document.querySelector('.brief').getBoundingClientRect();
  return mark.left<brief.right&&mark.right>brief.left&&mark.top<brief.bottom&&mark.bottom>brief.top;
 }),false,'the gold marker stays visible outside briefing at launch');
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
 if(viewport.width===390){
  const f=await p.locator('#stick').boundingBox();
  await touch(f.x+f.width*.5,f.y+5,()=>$('interact').dataset.near==='true');
  await p.getByRole('button',{name:'Take seed',exact:true}).tap();
  await p.waitForFunction(()=>$('seedTag').dataset.have==='true');
  assert.match(await p.locator('#snackTag').innerText(),/Snacks 1 \/ 6/);
 }
 assert.deepEqual(errors,[]);
 await p.close();console.log('Touch '+viewport.width+'×'+viewport.height+': flight pad, ascend, descend, swipe look, help, return to origin and on-screen controls.');
}
(async()=>{
 checkField();checkOrbit();
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
 try{
  if(!process.env.MOON_ONLY||process.env.MOON_ONLY==='desktop')await desktop(browser);
  if(!process.env.MOON_ONLY||process.env.MOON_ONLY==='atlas')await atlasPass(browser);
  if(!process.env.MOON_ONLY||process.env.MOON_ONLY==='migration')await oldSave(browser);
  if(!process.env.MOON_ONLY||process.env.MOON_ONLY==='touch'){await touch(browser,{width:390,height:844});await touch(browser,{width:320,height:640});}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
