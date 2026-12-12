// Only components beside a cut or a new deposit can have lost support.
// Search face-connected samples, short-circuiting on a path to bedrock.
const neighbours=[-Y,1,-1,Z,-Z,Y]
function looseMatter(){
 const anchored=new Set(),loose=new Set()
 function inspect(start){
  if(valueAt(start)<=0||anchored.has(start)||loose.has(start))return
  const group=new Set([start])
  let supported=false
  search:for(const i of group){
   // Untouched columns below sea level are solid all the way down.
   let below=i
   while(below>=floorY*Y+Y&&valueAt(below-Y)>0){
    if(below<0&&!deep.size)break
    below-=Y
   }
   if(below<floorY*Y+Y||(below<0&&!deep.size)||group.size>32000){
    supported=true;break
   }
   for(const delta of neighbours){
    const j=i+delta
    if(anchored.has(j)){supported=true;break search}
    if(valueAt(j)>0)group.add(j)
   }
  }
  const destination=supported?anchored:loose
  for(const i of group)destination.add(i)
 }
 for(const [i,[before]] of stroke){
  if(before>0&&valueAt(i)<=0)for(const d of neighbours)inspect(i+d)
  else if(before<=0&&valueAt(i)>0)inspect(i)
 }
 return loose
}

// Bottom contacts stop a connected piece as a unit. Independent pieces
// can travel different distances, including when stacked over each other.
function fallStep(loose){
 const stopped=new Set()
 for(const i of loose)if(!loose.has(i-Y)&&valueAt(i-Y)>0)stopped.add(i)
 for(const i of stopped)for(const d of neighbours)if(loose.has(i+d))stopped.add(i+d)
 for(const i of stopped)loose.delete(i)
 const samples=[]
 for(const i of loose)samples.push([i,valueAt(i),materialAt(i)])
 for(const [i] of samples)change(i,-36,2)
 loose.clear()
 for(const [i,d,m] of samples){
  change(i-Y,d,m)
  loose.add(i-Y)
 }
}
let falling=null
function flushFall(){
 dirty.forEach(key=>{if(loaded.has(key))rebuild(key)})
 dirty.clear()
 // A falling object may land on the player. Recover above it.
 if(blocked(camera.position.x,bodyY,camera.position.z)){
  while(bodyY<H/4+2&&blocked(camera.position.x,bodyY,camera.position.z))bodyY+=.125
  camera.position.y=bodyY
 }
 draw();wake()
}
function advanceFall(immediate=false){
 if(!falling)return
 const f=falling
 clearTimeout(f.timer)
 const elapsed=(performance.now()-f.start)/1000
 const target=immediate?Infinity:Math.floor(2*gravity*elapsed*elapsed)
 while(f.loose.size&&f.steps<target){fallStep(f.loose);f.steps++}
 if(dirty.size)flushFall()
 if(f.loose.size){
  f.timer=setTimeout(advanceFall,65)
 }else{
  falling=null;commitStroke()
 }
}
function settle(){
 const loose=looseMatter()
 if(!loose.size)return commitStroke()
 falling={loose,start:performance.now(),steps:0}
 status('Falling…')
 advanceFall()
}
