'use strict';
const T=THREE,$=id=>document.getElementById(id),canvas=$('flight'),M=MoonMatter;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.075,580);
scene.background=new T.Color(0x090d23);
scene.fog=new T.FogExp2(0x0a1127,.0047);
let renderer;
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
}catch{
 $('task').textContent='WebGL is unavailable';$('guide').textContent='Open Moonbloom in a browser with hardware acceleration enabled.';throw new Error('WebGL is unavailable for flight.');
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.55));
renderer.outputEncoding=T.sRGBEncoding;
const sun=new T.DirectionalLight(0xffdfaa,2.2);sun.position.set(-25,32,18);
scene.add(sun,new T.HemisphereLight(0xc1d9ff,0x574b98,1.37));
const v=(x,y,z)=>new T.Vector3(x,y,z);
const random=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
const rand=random(619312);
const mesh=(geo,material,p,group=scene)=>{const m=new T.Mesh(geo,material);if(p)m.position.copy(p);group.add(m);return m};
const basic=(color,opt={})=>new T.MeshBasicMaterial({color,...opt});
const soft=(color,opt={})=>new T.MeshLambertMaterial({color,flatShading:true,...opt});
const mat=(color,opt={})=>new T.MeshStandardMaterial({color,flatShading:true,roughness:.85,...opt});
function labelLine(g,pts,color,opacity=.6){
 const line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color,transparent:true,opacity}));
 g.add(line);return line;
}
// Deep field with real parallax, quiet colour, and a visible destination planet.
const stars=[];
const starColors=[];
for(let i=0;i<2100;i++){
 const a=rand()*Math.PI*2,dy=rand()*2-1,r=145+rand()*350,k=Math.sqrt(1-dy*dy);
 stars.push(r*k*Math.cos(a),r*dy,r*k*Math.sin(a));
 const t=.46+rand()*.54;
 starColors.push(t*.94,t*(.97+.1*rand()),t*(.94+.14*rand()));
}
const starGeo=new T.BufferGeometry();
starGeo.setAttribute('position',new T.Float32BufferAttribute(stars,3));
starGeo.setAttribute('color',new T.Float32BufferAttribute(starColors,3));
const starField=new T.Points(starGeo,new T.PointsMaterial({color:0xaecfff,vertexColors:true,size:.58,sizeAttenuation:true,fog:false}));
scene.add(starField);
const planet=new T.Group();planet.position.set(53,34,-136);planet.rotation.set(.37,-.04,-.28);scene.add(planet);
const planetGeo=new T.SphereGeometry(22,56,30),pPos=planetGeo.attributes.position,pColors=[];
const colors=[0x564d91,0x9080b5,0x847cae,0xa18aaf,0x705d9d,0x6f7cb4].map(x=>new T.Color(x));
for(let i=0;i<pPos.count;i++){
 const a=pPos.getY(i)/4.8+Math.sin(pPos.getZ(i)*.16)*.26;
 const index=Math.floor((a+9)*1.37)%colors.length;
 const c=colors[index].clone().lerp(colors[(index+1)%colors.length],.24+.22*Math.sin(a*5));
 pColors.push(c.r,c.g,c.b);
}
planetGeo.setAttribute('color',new T.Float32BufferAttribute(pColors,3));
mesh(planetGeo,soft(0xffffff,{vertexColors:true,fog:false}),null,planet);
mesh(new T.SphereGeometry(22.75,42,25),basic(0x92a4f1,{transparent:true,opacity:.12,side:T.BackSide,depthWrite:false,fog:false}),null,planet);
for(const [a,b,c,o] of [[27,29,0xbcc2e8,.32],[29.5,34,0x6677ae,.43],[34.4,35.5,0xefc393,.46],[36,39.4,0xa898cb,.31],[40,42.6,0x7889bb,.4]]){
 const ring=mesh(new T.RingGeometry(a,b,100,1),basic(c,{side:T.DoubleSide,transparent:true,opacity:o,depthWrite:false,fog:false}),null,planet);
 ring.rotation.x=Math.PI/2;
}
mesh(new T.IcosahedronGeometry(9,4),soft(0x596494,{fog:false}),v(-69,27,-146));
for(let i=0;i<28;i++){
 const x=(rand()-.5)*150,y=(rand()-.5)*69,z=-55-rand()*116;
 if(Math.hypot(x,y)<20)continue;
 const rock=mesh(new T.IcosahedronGeometry(.6+rand()*2.5,0),soft(rand()<.45?0x5c5885:0x586783),v(x,y,z));
 rock.rotation.set(rand()*2,rand()*3,rand()*4);rock.scale.set(1.1+rand(),.5+rand()*.3,.75+rand()*.5);
}
// Main playable terrain is sculptable volumetric matter, not scenery collision boxes.
const bodies=[];
function rebuild(b){
 const {positions,shade}=M.surface(b.field);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const vertexColors=[],a=new T.Color(b.dark),light=new T.Color(b.light);
 for(let i=0;i<shade.length;i++){
  const c=a.clone().lerp(light,shade[i]);vertexColors.push(c.r,c.g,c.b);
 }
 g.setAttribute('color',new T.Float32BufferAttribute(vertexColors,3));
 g.computeVertexNormals();g.computeBoundingSphere();
 if(b.mesh)b.mesh.geometry.dispose();
 else b.mesh=mesh(g,soft(0xffffff,{vertexColors:true,side:T.DoubleSide}),b.pos);
 b.mesh.geometry=g;
}
function rock(id,pos,r,phase,dark,light){
 const b={id,pos,field:M.create(r,phase),changed:new Set(),dark,light};
 bodies.push(b);rebuild(b);return b;
}
const seedRock=rock('amber',v(1,5,-11),3.8,3,0x453448,0xce8c83);
const ice=rock('ice',v(-19,-7,-34),5.5,8,0x283c66,0x8ab6d0);
const garden=rock('garden',v(18,3,-57),6.2,4,0x3c3563,0xa29bd7);
rock('violet',v(20,-13,-26),4.3,2,0x392e63,0x896fbc);
rock('sienna',v(-15,15,-58),4.6,7,0x46364b,0xa65e8c);
rock('slate',v(-45,11,-29),5.7,6,0x283653,0x758cb6);
const origin=v(0,0,20);
const launch=new T.Group();launch.position.set(0,0,25);scene.add(launch);
mesh(new T.TorusGeometry(5.8,.27,8,56),mat(0xa6bdd7),null,launch);
for(let i=0;i<8;i++){
 const a=Math.PI*2*i/8,r=5.8;
 mesh(new T.BoxGeometry(.32,.48,.65),basic(i%2?0x6efdde:0xffd683),v(Math.cos(a)*r,Math.sin(a)*r,0),launch).rotation.z=a;
}
const seedPoint=v(0,6.9,-6.7),icePoint=v(-19,-7.3,-30),plantPoint=v(16,5,-49.2);
const beacons=[];
function orbitMarker(point,color){
 const root=new T.Group();root.position.copy(point);scene.add(root);
 const center=mesh(new T.OctahedronGeometry(.46),mat(color,{emissive:color,emissiveIntensity:.48}),null,root);
 const ring=mesh(new T.TorusGeometry(.85,.025,6,32),basic(color,{transparent:true,opacity:.8}),null,root);
 const outer=mesh(new T.TorusGeometry(1.07,.02,5,36),basic(color,{transparent:true,opacity:.37}),null,root);
 outer.rotation.x=Math.PI/2;
 beacons.push({root,center,ring,outer});
 return root;
}
const seedOrb=orbitMarker(seedPoint,0xffc274);
const iceOrb=orbitMarker(icePoint.clone().add(v(0,.1,1.65)),0x8ce9ff);
const gardenOrb=orbitMarker(plantPoint,0xc3ff91);
const pod=new T.Group();pod.position.copy(plantPoint);pod.rotation.x=.52;scene.add(pod);
mesh(new T.CylinderGeometry(1.07,.79,.38,12),soft(0xa890ac),v(0,-.04,0),pod);
mesh(new T.CylinderGeometry(.92,.9,.10,16),soft(0x3e3765),v(0,.19,0),pod);
const bloomGroup=new T.Group();bloomGroup.position.set(0,.19,0);pod.add(bloomGroup);
for(const [x,z,h,col] of [[0,0,2.05,0xffb5e0],[.52,.33,1.43,0xffdaac],[-.54,.31,1.54,0xd0b6ff]]){
 mesh(new T.CylinderGeometry(.035,.075,h,7),soft(0x4acb98),v(x,h*.5,z),bloomGroup);
 for(let j=0;j<5;j++){
  const a=j*Math.PI*2/5;
  const petal=mesh(new T.SphereGeometry(.36,12,7),mat(col,{emissive:col,emissiveIntensity:.5}),v(x+Math.cos(a)*.43,h,z+Math.sin(a)*.43),bloomGroup);
  petal.scale.set(1.2,.22,.72);petal.rotation.y=-a;
 }
 mesh(new T.SphereGeometry(.25,12,8),mat(0xffe390,{emissive:0xffad67,emissiveIntensity:1}),v(x,h+.12,z),bloomGroup);
 for(const s of [-1,1]){
  const leaf=mesh(new T.SphereGeometry(.34,10,6),soft(0x65dba6),v(x+s*.24,h*.44,z),bloomGroup);
  leaf.scale.set(1.3,.13,.65);leaf.rotation.z=s*.43;
 }
}
const bloomLight=new T.PointLight(0xffbfa1,1.7,9);
bloomLight.position.set(0,1.3,0);bloomGroup.add(bloomLight);
const stems=new T.Group();garden.mesh.add(stems); // Surface preview permits a small permanent garden patch.
for(let i=0;i<12;i++){
 const x=rand()*4-3,y=rand()*2+1.3,z=rand()*.7+4;
 const leaf=mesh(new T.IcosahedronGeometry(.13+rand()*.2,0),basic(i%3?0xabecc8:0xffb8db),v(x,y,z),stems);
 leaf.scale.y=1.8;
}
const saveKey='matter-moonbloom-flight-v1';
let progress=0,previous=[];
try{
 const saved=JSON.parse(localStorage.getItem(saveKey));
 if(saved?.v===1){
  if(Number.isInteger(saved.progress)&&saved.progress>=0&&saved.progress<=3)progress=saved.progress;
  if(Array.isArray(saved.edits))for(const [id,pairs] of saved.edits){
   const b=bodies.find(o=>o.id===id);
   if(!b||!Array.isArray(pairs))continue;
   for(const pair of pairs.slice(0,b.field.length)){
    if(!Array.isArray(pair))continue;
    const [i,val]=pair;
    if(Number.isInteger(i)&&i>=0&&i<b.field.length&&Number.isInteger(val)&&val>=-127&&val<=127){b.field[i]=val;b.changed.add(i)}
   }
   rebuild(b);
  }
 }
}catch{}
function save(){
 try{localStorage.setItem(saveKey,JSON.stringify({v:1,progress,edits:bodies.filter(b=>b.changed.size).map(b=>[b.id,[...b.changed].map(i=>[i,b.field[i]])])}))}catch{}
}
const legs=[
 {point:seedPoint,guide:'Follow the gold beacon to a seed capsule.',task:'Recover the Moonbloom seed',label:'Take seed',within:3.1},
 {point:icePoint,guide:'Find the ice seam. Aim at it and sculpt a piece free.',task:'Cut ice from the blue asteroid',label:'Aim and cut',within:6.4},
 {point:plantPoint,guide:'Take the seed and ice to the lighted garden dock.',task:'Start a garden in the dark',label:'Plant Moonbloom',within:3.4},
 {point:plantPoint,guide:'You planted a Moonbloom. Explore and sculpt the belt.',task:'Moonbloom is growing',label:'Garden planted',within:0}
];
const position=origin.clone(),velocity=v(0,0,0),want=v(0,0,0),forward=v(0,0,-1),right=v(1,0,0),next=v(0,0,0);
let yaw=0,pitch=0,ready=false,adding=false,near=false,hit=null,bloomStarted=progress===3?-100:0,now=0,noticeUntil=0;
const keys=new Set(),held=new Map(),stick={x:0,y:0,id:null},drag={x:0,y:0,id:null};
const ray=new T.Raycaster();ray.far=8;const center=new T.Vector2(0,0);
const locate=v(0,0,0);
function orient(){camera.rotation.set(pitch,yaw,0,'YXZ');camera.position.copy(position);camera.updateMatrixWorld();camera.getWorldDirection(forward)}
function changeLook(dx,dy){
 yaw=(yaw-dx*.005+Math.PI*4)%(Math.PI*2);
 pitch=Math.max(-1.25,Math.min(1.25,pitch-dy*.005));
}
function bodyBlocks(p){
 for(const b of bodies)if(p.distanceToSquared(b.pos)<M.limit**2){
  const l=p.clone().sub(b.pos).toArray();
  if(M.solid(b.field,l))return true;
  for(const [x,y,z] of [[.33,0,0],[-.33,0,0],[0,.33,0],[0,-.33,0],[0,0,.33],[0,0,-.33]])
   if(M.solid(b.field,[l[0]+x,l[1]+y,l[2]+z]))return true;
 }
 return false;
}
function thrust(dt){
 const control=k=>keys.has(k)||[...held.values()].includes(k);
 const speed=control('e')?22:10.6;
 const x=Number(control('d'))-Number(control('a'))+stick.x;
 const z=Number(control('w'))-Number(control('s'))+stick.y;
 const y=Number(control(' '))-Number(control('shift'));
 if(keys.has('arrowleft'))yaw+=dt*1.78;
 if(keys.has('arrowright'))yaw-=dt*1.78;
 if(keys.has('arrowup'))pitch=Math.min(1.25,pitch+dt*1.55);
 if(keys.has('arrowdown'))pitch=Math.max(-1.25,pitch-dt*1.55);
 orient();
 right.set(Math.cos(yaw),0,-Math.sin(yaw));
 want.copy(forward).multiplyScalar(z).addScaledVector(right,x);
 want.y+=y;
 if(want.lengthSq()>1)want.normalize();
 want.multiplyScalar(speed);
 velocity.lerp(want,1-Math.exp(-dt*(want.lengthSq()>0?7.2:7.9)));
 const bound=91;
 for(const axis of ['x','y','z']){
  if(Math.abs(velocity[axis])<.01)continue;
  next.copy(position);
  next[axis]=T.MathUtils.clamp(next[axis]+velocity[axis]*dt,-bound,bound);
  if(!bodyBlocks(next))position.copy(next);else velocity[axis]=0;
 }
}
function say(s){if($('detail').textContent!==s){$('detail').textContent=s;noticeUntil=now+4.8}}
function cargo(){
 for(const [i,key] of ['seedTag','iceTag','gardenTag'].entries()){
  $(key).dataset.have=String(progress>i);
  $(key).textContent=(progress>i?'◆ ':'◇ ')+['Seed','Ice','Bloom'][i];
 }
 const leg=legs[progress];
 $('leg').textContent=progress<3?'FLIGHT LOG · 0'+(progress+1)+' / 03':'FLIGHT LOG · COMPLETE';
 $('task').textContent=leg.task;$('guide').textContent=leg.guide;
 seedOrb.visible=progress===0;iceOrb.visible=progress===1;gardenOrb.visible=progress===2;
 bloomGroup.visible=progress===3;stems.visible=progress===3;
}
cargo();
function reach(){
 const leg=legs[progress],distance=position.distanceTo(leg.point);
 near=distance<leg.within;
 ray.setFromCamera(center,camera);
 hit=ray.intersectObjects(bodies.map(b=>b.mesh),false)[0]??null;
 const rock=hit&&bodies.find(b=>b.mesh===hit.object);
 const iceAim=rock===ice&&hit.point.distanceTo(icePoint)<4.3;
 $('cut').disabled=!hit;$('undo').disabled=!previous.length;
 const can=progress===1?near&&iceAim:near;
 $('interact').disabled=!can;
 $('interact').textContent=progress===1&&can?'Cut the ice':near||progress===3?leg.label:'Fly to beacon';
 $('range').textContent=(progress===0?'Seed':progress===1?'Ice':'Garden')+' · '+Math.ceil(distance)+' m';
 const w=$('waypoint');w.hidden=progress===3;
 if(progress<3){
  const look=locate.copy(leg.point).sub(position),back=look.dot(forward)<=.03;
  locate.copy(leg.point).project(camera);
  let x=locate.x,y=locate.y;
  if(back){x=-x||.85;y=-y||.15}
  const needsEdge=back||Math.abs(x)>.77||Math.abs(y)>.64;
  w.dataset.edge=String(needsEdge);
  const limX=innerWidth<600?.61:.76,loY=innerHeight>520?-.49:-.48;
  w.style.left=(((T.MathUtils.clamp(x,-limX,limX)+1)*.5)*innerWidth)+'px';
  w.style.top=(((1-T.MathUtils.clamp(y,loY,.56))*.5)*innerHeight)+'px';
 }
 if(near&&progress===1&&!iceAim)say('Aim the crosshair at the pale ice seam.');
 else if($('detail').textContent==='Aim the crosshair at the pale ice seam.')say('');
}
function advance(){
 progress++;cargo();save();
 if(progress===1)say('Seed in cargo. The blue ice seam is the next stop.');
 if(progress===2)say('Ice in cargo. Follow the beacon to the garden dock.');
 if(progress===3){bloomStarted=now;say('Garden planted.');$('win').hidden=false;}
}
function sculpt(add=adding){
 if(!hit){say('Get closer and aim at a rock to sculpt it.');return}
 const b=bodies.find(o=>o.mesh===hit.object);
 const world=hit.point.clone(),p=world.clone().sub(b.pos);
 const seam=b===ice&&progress===1&&world.distanceTo(icePoint)<4.3&&position.distanceTo(icePoint)<legs[1].within;
 if(add)p.addScaledVector(hit.face.normal,.21);
 if(add&&position.distanceTo(p.clone().add(b.pos))<1.9){say('Back away before adding matter here.');return}
 const changes=M.sculpt(b.field,p.toArray(),add?1.1:1.4,add);
 if(!changes.length){say('No matter changed there. Try another point.');return}
 const earned=!add&&seam;
 previous.push({b,changes,progress,reward:earned});
 if(previous.length>22)previous.shift();
 for(const [i] of changes)b.changed.add(i);
 rebuild(b);
 if(earned)advance();else{save();say(add?'Added asteroid matter.':'Cut asteroid matter.')}
}
function useBeacon(){
 if(!near){say('Fly in close to the beacon first.');return;}
 if(progress===1){if($('interact').disabled){say('Aim the crosshair at the pale ice seam.');return;}sculpt(false);}
 else if(progress<3)advance();
}
function undo(){
 const last=previous.at(-1);
 if(!last)return;
 if(last.reward&&progress>last.progress+1){say('The ice has already been planted. Later cuts can still be undone.');return}
 previous.pop();
 M.revert(last.b.field,last.changes);
 if(bodyBlocks(position)){// Avoid restoring solids around the pilot.
  position.copy(origin);velocity.set(0,0,0);
 }
 if(last.reward)progress=last.progress;
 rebuild(last.b);cargo();save();say('Restored the last brush.');
}
function toggleSculpt(){
 adding=!adding;
 $('sculptMode').setAttribute('aria-pressed',String(adding));
 $('sculptMode').innerHTML=adding?'<span aria-hidden="true">+</span> Add':'<span aria-hidden="true">−</span> Cut';
}
function home(){
 position.copy(origin);velocity.set(0,0,0);yaw=0;pitch=0;
 say('Back at launch. Cargo and sculpted matter are unchanged.');
}
$('home').onclick=home;$('stay').onclick=()=>{$('win').hidden=true;canvas.focus()};
$('interact').onclick=useBeacon;$('cut').onclick=()=>sculpt();$('undo').onclick=undo;
$('sculptMode').onclick=toggleSculpt;
const dialog=$('controls');
function clearInput(){keys.clear();held.clear();stick.id=null;stick.x=stick.y=0;drag.id=null;paintStick()}
$('help').onclick=()=>{clearInput();if(document.pointerLockElement)document.exitPointerLock();dialog.showModal()};
dialog.addEventListener('close',()=>canvas.focus());
function key(e){
 const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey||e.altKey||dialog.open)return;
 if((e.target instanceof HTMLButtonElement)&&(k===' '||k==='enter'))return;
 if(['w','a','s','d',' ','shift','e','arrowleft','arrowright','arrowup','arrowdown'].includes(k)){e.preventDefault();keys.add(k);return}
 if(e.repeat)return;
 if(k==='x')useBeacon();
 else if(k==='c')sculpt();
 else if(k==='b')toggleSculpt();
 else if(k==='z')undo();
 else if(k==='h')home();
 else if(k==='f'){try{const result=canvas.requestPointerLock();result?.catch(()=>say('Mouse look blocked. Drag the view instead.'))}catch{say('Mouse look blocked. Drag the view instead.')}}
 else return;
 e.preventDefault();
}
window.addEventListener('keydown',key);window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput()});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(drag.id!==null||e.button!==0)return;
 canvas.focus({preventScroll:true});drag.id=e.pointerId;drag.x=e.clientX;drag.y=e.clientY;canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(document.pointerLockElement===canvas){changeLook(e.movementX,e.movementY);return}
 if(drag.id!==e.pointerId)return;
 changeLook(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(evt,e=>{if(e.pointerId===drag.id)drag.id=null});
const pad=$('stick');
function paintStick(){
 pad.style.setProperty('--dx',stick.x*25+'px');pad.style.setProperty('--dy',-stick.y*25+'px');
}
function positionStick(e){
 const r=pad.getBoundingClientRect();
 let x=(e.clientX-r.left-r.width*.5)/(r.width*.32),y=(r.top+r.height*.5-e.clientY)/(r.height*.32);
 const m=Math.max(1,Math.hypot(x,y));stick.x=x/m;stick.y=y/m;paintStick();
}
pad.addEventListener('pointerdown',e=>{if(stick.id!==null)return;stick.id=e.pointerId;pad.setPointerCapture(e.pointerId);positionStick(e)});
pad.addEventListener('pointermove',e=>{if(e.pointerId===stick.id)positionStick(e)});
for(const evt of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(evt,e=>{
 if(e.pointerId!==stick.id)return;stick.id=null;stick.x=stick.y=0;paintStick();
});
// Touch taps immediately after a view drag can lack a compatibility click
// on Chrome's mobile pointer pipeline. Accept a small same-button touch tap,
// then discard only its later native click, not keyboard or mouse activation.
for(const b of document.querySelectorAll('button:not(#rise):not(#fall):not(#boost)')){
 let start=null,tappedAt=-Infinity;
 b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')start={id:e.pointerId,x:e.clientX,y:e.clientY};});
 b.addEventListener('pointercancel',()=>{start=null});
 b.addEventListener('pointerup',e=>{
  const old=start;start=null;
  if(e.pointerType!=='touch'||!old||old.id!==e.pointerId||Math.hypot(e.clientX-old.x,e.clientY-old.y)>13||b.disabled)return;
  tappedAt=performance.now();b.click();
 });
 b.addEventListener('click',e=>{
  if(e.isTrusted&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)&&performance.now()-tappedAt<450){e.preventDefault();e.stopImmediatePropagation();}
 },true);
}
for(const [id,k] of [['rise',' '],['fall','shift'],['boost','e']]){
 const b=$(id);
 b.addEventListener('pointerdown',e=>{e.preventDefault();held.set(e.pointerId,k);b.setPointerCapture(e.pointerId)});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(evt,e=>held.delete(e.pointerId));
}
function resize(){
 renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
let last=0,uiAt=0;
function tick(t){
 now=t*.001;
 const dt=Math.min(.055,last?now-last:.016);
 last=now;
 if(!dialog.open)thrust(dt);
 orient();
 if(t>=uiAt){if(now>noticeUntil)say('');reach();uiAt=t+66;}
 for(const b of beacons){
  b.center.rotation.set(now*.46,now*.67,0);
  b.ring.rotation.y=now*.65;b.outer.rotation.z=now*.46;
 }
 if(progress===3){
  const f=Math.min(1,Math.max(.03,(now-bloomStarted)*.62));
  bloomGroup.scale.setScalar(f);
 }
 renderer.render(scene,camera);ready=true;requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
