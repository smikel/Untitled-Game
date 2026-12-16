const assert=require('node:assert/strict')
const {butterflySites,butterflyFlight,createButterflies}=require('../meadows/butterflies.js')
const T=require('../shared/vendor/three.min.js')
const scene=new T.Scene()
const focus={x:64,z:70}
let visible=true,dug=false,build=false
const ambience=createButterflies({
 T,world:scene,focus:()=>focus,enabled:()=>visible,ground:()=>5,seaLevel:3.7,
 solidAt:(x,y,z)=>!dug&&y<5 || build&&x>64&&x<68&&z>64&&z<69&&y<7
})
const root=scene.getObjectByName('Meadow butterflies')
assert.equal(root.children.length,3,'mobile rendering budget')
assert.equal(butterflySites(64,70)[0].key,'0,0')
assert.equal(ambience.update(2000),true)
let patch=root.children.find(p=>p.visible&&p.position.x===64.95)
assert.ok(patch,'nearest flower patch appears at the normal starting clearing')
let insect=patch.getObjectByName('Butterfly')
assert.equal(insect.visible,true)
assert.ok(patch.getObjectByName('Wildflowers'))
const initial=insect.position.clone()
ambience.update(2433)
assert.ok(insect.position.distanceTo(initial)>.05,'butterflies move while in range')
for(let i=0;i<100;i++){
 const f=butterflyFlight(i/3,i%3)
 assert.ok(Math.abs(f.x)<=.92&&Math.abs(f.z)<=.68&&f.y>.70&&f.y<1.4&&Number.isFinite(f.heading))
}
dug=true;assert.equal(ambience.update(3000),false);assert.ok(root.children.every(p=>!p.visible))
dug=false;build=true;ambience.update(3000)
assert.ok(!root.children.some(p=>p.visible&&p.position.x===64.95&&p.position.z===65.85))
build=false;focus.x+=36;ambience.update(3300)
assert.ok(root.children.every(p=>!p.visible||Math.abs(p.position.x-focus.x)<13))
visible=false;assert.equal(ambience.update(3400),false);assert.equal(root.visible,false)
console.log('Butterflies and flowers animate, recycle, and disappear from edited ground.')

// Exercise real seeded island heights and the walking entry camera at both aspect ratios.
const fs=require('node:fs'),path=require('node:path')
const src=name=>fs.readFileSync(path.join(__dirname,'..','meadows',name),'utf8')
const matter=src('matter.js')
const solid=matter.slice(matter.indexOf('function solid('),matter.indexOf('const eye='))
const original=matter.slice(matter.indexOf('function originalLevel('),matter.indexOf('// A freshly drawn ring'))
const findStarter=new Function('T','createButterflies',src('field.js') + '\n'+solid+original+`
const eye=1.55,world=new T.Scene(),cam=new T.PerspectiveCamera(70,1,.035,360)
const view={x:64,z:70}
const effect=createButterflies({T,world,focus:()=>view,ground:(x,z)=>originalLevel(x,z)-eye-.09,
 solidAt:solid,seaLevel:3.7,enabled:()=>true})
let initial,original,lastSeed
function findStarter(seed,aspect){
 if(lastSeed!==seed){
  generate(seed);lastSeed=seed
  initial=density.slice();original=kind.slice()
 }
 cam.aspect=aspect;cam.fov=70+clamp(1-aspect,0,.6)*36;cam.updateProjectionMatrix()
 cam.position.set(64,originalLevel(64,70)-.16,70)
 cam.rotation.set(-.32,0,0,'YXZ');cam.updateMatrixWorld()
 const root=world.getObjectByName('Meadow butterflies')
 for(let now=1000;now<3400;now+=80){
  effect.update(now)
  for(const patch of root.children){
   const insect=patch.getObjectByName('Butterfly')
   if(!patch.visible||!insect.visible)continue
   const p=insect.getWorldPosition(new T.Vector3()),uv=p.clone().project(cam)
   if(Math.abs(uv.x)<.85&&Math.abs(uv.y)<.85&&Math.abs(uv.z)<1)return true
  }
 }
 return false
}
return findStarter
`)(T,createButterflies)
for(const seed of [1,2098,34854])for(const aspect of [1060/640,390/844]){
 assert.equal(findStarter(seed,aspect),true,
  `Starter butterfly projects into view for seed ${seed} and aspect ${aspect}`)
}
console.log('Verified starter sightlines on generated terrain at mobile and desktop aspect ratios.')
