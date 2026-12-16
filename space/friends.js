// SPDX-License-Identifier: GPL-3.0-or-later
// Quiet, non-colliding wildlife and passing ships for the Moonbloom belt.
// No new controls, image requests, physics bodies, lights or state.
const MoonFriends=(()=>{
 function create(T,scene,snacksOnly=false){
  const root=new T.Group();root.name=snacksOnly?'Moonbloom snack trail':'Moonbloom friends';scene.add(root)
  const TAU=Math.PI*2,actors=[]
  const shell=new T.SphereGeometry(1,16,12),body=new T.SphereGeometry(1,12,8)
  const pebble=new T.IcosahedronGeometry(1,1),box=new T.BoxGeometry(1,1,1)
  const tube=new T.CylinderGeometry(1,1,1,16),cone=new T.ConeGeometry(1,1,9)
  const ring=new T.TorusGeometry(1,.08,8,40)
  const opaque=new T.MeshLambertMaterial({vertexColors:true})
  const luminous=new T.MeshBasicMaterial({vertexColors:true})
  const tint=(color,opacity)=>new T.MeshBasicMaterial({
   color,opacity,transparent:true,depthWrite:false
  })
  const visor=tint(0x8edff9,.15),glass=tint(0x7ee8df,.18)
  const matrix=new T.Object3D()
  // Each static body is a single coloured mesh. Only separate lights, visor
  // and slow whole-body motion stay independent; no per-frame allocations.
  function assemble(g){
   const data={default:[[],[],[],[]],glow:[[],[],[],[]]}
   function part(geo,color,x,y,z,w,h,d,mode='default',rx=0,ry=0,rz=0){
    matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.set(rx,ry,rz)
    matrix.updateMatrix()
    const buffer=geo.clone()
    buffer.applyMatrix4(matrix.matrix)
    const [p,n,c,indices]=data[mode],pos=buffer.attributes.position.array,nor=buffer.attributes.normal.array
    const value=new T.Color(color),base=p.length/3
    if(buffer.index)for(const i of buffer.index.array)indices.push(i+base)
    else for(let i=0;i<pos.length/3;i++)indices.push(i+base)
    for(let i=0;i<pos.length;i+=3){
     p.push(pos[i],pos[i+1],pos[i+2]);n.push(nor[i],nor[i+1],nor[i+2]);c.push(value.r,value.g,value.b)
    }
    buffer.dispose()
   }
   function finish(){
    for(const [key,[p,n,c,indices]] of Object.entries(data)){
     if(!p.length)continue
     const geo=new T.BufferGeometry()
     geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
     geo.setAttribute('normal',new T.Float32BufferAttribute(n,3))
     geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
     geo.setIndex(indices);geo.computeBoundingSphere()
     const m=new T.Mesh(geo,key==='glow'?luminous:opaque);g.add(m)
    }
   }
   return {part,finish}
  }
  function transparent(g,geometry,material,x,y,z,sx,sy,sz){
   const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(sx,sy,sz)
   g.add(m);return m
  }
  function actor(name,anchor,phase,speed,drift,scale,yaw,build){
   const g=new T.Group();g.name=name;g.scale.setScalar(scale);root.add(g)
   const lights=build(g);actors.push({g,lights,anchor,phase,speed,drift,yaw})
   return g
  }
  function saucer(g){
   const {part:p,finish}=assemble(g)
   p(tube,0x563d86,0,-.25,0,1.37,.18,1.37)
   p(body,0x9c8dec,0,-.11,0,1.71,.40,1.67)
   p(body,0xd9b6ff,0,.11,0,1.58,.31,1.58)
   p(ring,0xfdd7ec,0,.025,0,1.58,1.58,1.18,'default',Math.PI/2)
   // Piloting bubble with a recognisable, curious little alien.
   p(body,0x63529d,0,.28,0,.82,.54,.82)
   p(body,0x263e5a,0,.48,.49,.67,.37,.28)
   p(body,0x8ee7c9,0,.61,.67,.28,.22,.14)
   for(const d of [-1,1]){
    p(body,0xbdf3c2,d*.26,.68,.67,.11,.088,.075)
    p(body,0x20314a,d*.105,.627,.799,.039,.065,.037)
    p(shell,0xffffff,d*.105-.009,.649,.828,.014,.014,.014)
   }
   p(body,0x2a4f61,0,.538,.803,.072,.031,.023)
   p(tube,0x6876af,0,.86,-.18,.052,.3,.052,'default',0,0,-.29)
   p(body,0xc5fff2,.047,1.04,-.18,.114,.104,.11,'glow')
   p(body,0x8df5df,0,-.392,0,.76,.10,.76,'glow')
   finish()
   transparent(g,shell,visor,0,.51,0,.84,.61,.84)
   const w=new T.Group();g.add(w)
   const lamps=assemble(w)
   for(let i=0;i<12;i++){
    const a=i*TAU/12
    lamps.part(body,i%4===0?0xffa7d3:i%2===0?0x84f1e5:0xc7b5ff,1.56*Math.sin(a),.041,1.56*Math.cos(a),.102,.074,.102,'glow')
   }
   lamps.finish();return w
  }
  function greenhouse(g){
   const {part:p,finish}=assemble(g)
   p(body,0xf2ead6,0,-.27,0,1.38,.42,.73)
   p(body,0x2c8e91,0,-.43,0,1.18,.28,.59)
   p(box,0xe3c1a0,0,-.03,.09,1.73,.19,.77)
   // Leaves, dark soil and rose flowers visibly inside the capsule.
   p(box,0x8c605e,0,.08,.18,1.60,.13,.62)
   for(const [x,z,h,r] of [[-.58,0,.45,-.54],[-.25,.24,.36,.37],[.19,.03,.58,.21],[.47,.20,.43,-.42],[.62,-.05,.36,.56]]){
    p(tube,0x55a982,x,h/2+.095,z,.035,h,.035,'default',0,0,r*.25)
    p(body,0xafdf87,x+.09,h*.7+.15,z,.10,.052,.18,'default',-.27,r,.45)
    p(body,0x54a274,x-.07,h*.53+.16,z,.11,.065,.17,'default',.45,-r,-.4)
    p(body,0xffa3bc,x+.04,h+.12,z,.12,.066,.115)
    p(body,0xffe9a9,x+.04,h+.148,z,.052,.034,.047)
   }
   for(const x of [-1.02,1.02]){
    p(ring,0xe4f1d5,x,.23,0,.59,.58,.55,'default',0,Math.PI/2,0)
    p(tube,0x4e7695,x*1.24,-.26,0,.205,.86,.202,'default',Math.PI/2)
    p(tube,0xebad9a,x*1.24,-.26,-.46,.245,.13,.245,'default',Math.PI/2)
    p(tube,0xf0acde,x*1.24,-.26,-.545,.148,.045,.148,'glow',Math.PI/2)
   }
   for(const a of [-1,1]){
    p(tube,0xe4eee0,a*1.13,-.27,0,.05,.79,.05,'default',0,0,Math.PI/2)
    p(box,0x537aa7,a*1.62,-.26,0,.61,.075,.71,'default',0,0,a*.16)
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)
     p(box,0x7fb1d7,a*1.62+(i-1)*.174,-.19,(j-1)*.203,.146,.031,.172,'default',0,0,a*.16)
    p(body,0x71e5c8,a*1.96,-.21,.02,.082,.067,.082,'glow')
   }
   p(ring,0x3d7496,0,-.28,.67,.197,.195,.12)
   p(tube,0x9edfe9,0,-.28,.699,.142,.033,.143,'glow',Math.PI/2)
   // Two roof rails around the view of the terrarium.
   p(box,0xc1decf,0,.74,-.14,1.86,.04,.047)
   p(box,0xc1decf,0,.74,.14,1.86,.04,.047)
   finish();transparent(g,shell,glass,0,.21,0,1.13,.63,.625)
  }
  function animal(g,fox){
   const {part:p,finish}=assemble(g)
   const suit=fox?0x73c9be:0xad9be8,trim=fox?0x367e86:0x715ba8
   const fur=fox?0xde7b51:0xe0cec0,pale=fox?0xffdfbe:0xfff1e4,pink=fox?0xaf604f:0xe5a2b7
   p(body,0x6b6f94,0,.22,-.26,.39,.52,.21)
   p(body,0xc6cbef,0,.05,-.40,.30,.31,.18)
   for(const d of [-1,1]){
    p(box,0xd9e0ec,d*.31,.23,-.34,.146,.49,.156)
    p(body,0x81e9d7,d*.31,.012,-.40,.065,.071,.064,'glow')
   }
   p(body,suit,0,.15,0,.39,.50,.32)
   p(body,0xe5ecfa,0,.25,.215,.27,.34,.146)
   p(box,trim,0,.22,.352,.326,.16,.027)
   p(box,0xe5db94,-.079,.22,.375,.076,.072,.032)
   p(body,0xe4a8b9,0,.22,.375,.038,.039,.019)
   p(body,0x97e3ce,.077,.22,.375,.038,.039,.019)
   for(const d of [-1,1]){
    const angle=d*(fox?.57:.50)
    p(body,suit,d*.412,.17,.02,.143,.264,.141,'default',-.28,0,angle)
    p(body,trim,d*.521,.002,.078,.124,.096,.123,'default',-.14,0,angle)
    p(body,0xe5ecfa,d*.563,-.042,.108,.122,.137,.119)
    p(body,trim,d*.244,-.274,.062,.146,.239,.151,'default',-.56,0,d*.10)
    p(body,0xe5ecfa,d*.255,-.426,.172,.163,.144,.214)
    p(box,trim,d*.255,-.519,.191,.247,.043,.28)
   }
   p(tube,trim,0,.53,0,.51,.16,.51)
   p(tube,0xe4e7fa,0,.61,0,.544,.095,.544)
   p(body,fur,0,.909,.056,.34,.344,.292)
   for(const d of [-1,1]){
    if(fox){
     p(cone,fur,d*.238,1.213,.065,.142,.34,.137,'default',0,0,-d*.33)
     p(cone,pink,d*.257,1.234,.157,.079,.218,.066,'default',0,0,-d*.29)
     p(pebble,pale,d*.213,.789,.229,.162,.125,.13)
    }else{
     p(body,fur,d*.150,1.247,.024,.103,.245,.093,'default',0,0,-d*.26)
     p(body,pink,d*.174,1.258,.098,.059,.19,.033,'default',0,0,-d*.26)
     p(body,pale,d*.123,.847,.268,.144,.113,.089)
    }
    p(body,0x29334f,d*.125,.962,.304,.050,.061,.028)
    p(body,0xfff4e8,d*.125-.011,.984,.330,.017,.018,.012)
    p(body,0xe7a09e,d*.199,.867,.298,.052,.024,.016)
   }
   if(fox){
    p(body,pale,0,.811,.295,.149,.125,.138)
    p(body,0x25324b,0,.847,.413,.078,.044,.044)
    p(body,0x53384c,0,.761,.396,.068,.019,.019)
    // Fox tail trails behind the boots.
    p(body,0xde8759,-.33,-.145,-.354,.179,.384,.172,'default',-.67,0,-.57)
    p(body,0xf5d7b5,-.458,-.298,-.565,.147,.175,.152,'default',-.65,0,-.58)
   }else{
    p(body,0xd3889a,0,.868,.348,.048,.031,.023)
    p(body,0x67475e,0,.812,.34,.053,.016,.013)
    p(body,pale,-.04,-.164,-.445,.168,.152,.141)
   }
   // Slim blue edge with an open view of eyes, ears and snout.
   p(ring,0x5c91af,0,.937,0,.515,.553,.30)
   p(ring,0x3c688f,0,.941,-.050,.555,.588,.24,'default',0,.65,0)
   for(const d of [-1,1])p(body,0xe5dae8,d*.512,.879,-.011,.083,.098,.078)
   p(body,0xf4feff,-.338,1.250,.355,.086,.032,.024,'glow',0,0,.41)
   p(body,0xcce7ff,-.391,1.180,.365,.036,.019,.015,'glow',0,0,.32)
   finish();transparent(g,shell,visor,0,.988,0,.54,.582,.491)
  }
  function snackTrail(){
   // Won't cross the main objective; the first easy pickup teaches the rule.
   const specs=[
    ['doughnut-pink','Strawberry doughnut',[.18,.12,13.3],0],
    ['cookie-mint','Mint star cookie',[3.4,1.42,7.5],1],
    ['berry-rocket','Rocket strawberry',[-3.65,-1.35,5.1],2],
    ['doughnut-blue','Blueberry doughnut',[7.75,1.1,-.75],0],
    ['cookie-moon','Moon star cookie',[-7.38,2.45,-6.8],1],
    ['berry-comet','Comet strawberry',[5.45,-3.0,-17.8],2]
   ]
   function doughnut(g,blue){
    const {part:p,finish}=assemble(g)
    const torus=new T.TorusGeometry(.375,.144,9,28),glaze=new T.TorusGeometry(.375,.137,8,28,TAU)
    p(torus,0xd99669,0,0,-.003,1,1,1)
    p(glaze,blue?0x9a88f3:0xffa3c9,0,0,.068,1.025,1.025,.58)
    const colors=[0xffe182,0xa8f6f1,0xffc680,0xfff5e0,0xc39eff]
    for(let i=0;i<13;i++){
     const a=i*TAU/13,r=.355+.066*Math.sin(i*2.7)
     p(box,colors[i%colors.length],r*Math.cos(a),r*Math.sin(a),.158,.076,.023,.022,'default',0,0,a+i*.7)
    }
    finish();torus.dispose();glaze.dispose()
   }
   function cookie(g,mint){
    const {part:p,finish}=assemble(g)
    const shape=new T.Shape()
    for(let i=0;i<10;i++){
     const a=i*TAU/10+Math.PI/2,r=i%2?.31:.57,x=r*Math.cos(a),y=r*Math.sin(a)
     if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y)
    }
    shape.closePath()
    const cut=new T.ExtrudeGeometry(shape,{depth:.095,bevelEnabled:true,bevelSize:.038,bevelThickness:.038,bevelSegments:2,curveSegments:8})
    p(cut,0xcf9270,0,0,-.067,1,1,1)
    p(cut,mint?0x92e7cb:0xa7a5ed,0,0,.029,.87,.87,.55)
    for(let i=0;i<5;i++){
     const a=i*TAU/5+Math.PI/2
     p(body,0xffefc5,.33*Math.cos(a),.33*Math.sin(a),.112,.056,.057,.022)
    }
    p(body,0xffbfae,0,0,.114,.087,.083,.027)
    finish();cut.dispose()
   }
   function strawberry(g){
    const {part:p,finish}=assemble(g)
    p(body,0xeb697b,0,-.018,0,.39,.43,.276)
    p(body,0xc54b72,0,-.253,.04,.265,.279,.21)
    for(let i=0;i<17;i++){
     const a=i*2.40,y=.29-i*.035,r=.33*Math.sqrt(Math.max(.33,1-(y/.48)**2))
     p(body,0xffe5a7,r*Math.sin(a),y,.254*Math.cos(a),.036,.053,.029,'default',0,a,.24)
    }
    for(let i=0;i<5;i++){
     const a=i*TAU/5+.2
     p(body,i%2?0x62b66f:0x7ec882,.134*Math.sin(a),.362,.134*Math.cos(a),.10,.052,.20,'default',-.3,a,0)
    }
    p(tube,0x73b870,0,.416,0,.04,.154,.044,'default',0,0,-.28)
    finish()
   }
   const picks=specs.map(([id,label,anchor,kind],i)=>{
    const g=new T.Group();g.name=label;g.scale.setScalar(i===0?1.10:.97);root.add(g)
    if(kind===0)doughnut(g,i===3);else if(kind===1)cookie(g,i===1);else strawberry(g)
    return {id,label,g,anchor,phase:i*1.31}
   })
   function update(seconds=0){
    for(const p of picks){
     const t=seconds*.71+p.phase,a=p.anchor
     p.g.position.set(a[0]+.33*Math.sin(t*.83),a[1]+.27*Math.cos(t),a[2]+.22*Math.sin(t*.63))
     p.g.rotation.set(.22*Math.cos(t*.91),.28*Math.sin(t*.45),.35*Math.sin(t*.62))
    }
   }
   function near(position,collectedSet){
    let found=null,best=1.58**2
    for(const p of picks){
     if(!p.g.visible||collectedSet?.has(p.id))continue
     const d=position.distanceToSquared(p.g.position)
     if(d<=best){found=p;best=d}
    }
    return found?{id:found.id,label:found.label}:null
   }
   function hide(id){
    const p=picks.find(p=>p.id===id)
    if(!p)return false
    p.g.visible=false;return true
   }
   update()
   for(const geo of [shell,body,pebble,box,tube,cone,ring])geo.dispose()
   return {update,near,hide,size:picks.length,group:root}
  }
  if(snacksOnly)return snackTrail()
  actor('Little lilac saucer',[8.9,2.0,-17],.4,.32,[.91,.57,2.2],1.06,-.38,saucer)
  actor('Drifting greenhouse ship',[-10.25,-2.8,-23],2.0,.28,[1.28,.71,2.8],.99,.44,greenhouse)
  actor('Moon Rabbit',[-7.7,1.8,-12.45],4.1,.43,[.58,.8,1.4],1.14,.37,g=>animal(g,false))
  actor('Stargazer Fox',[8.5,-3.15,-11.9],1.9,.37,[.57,.66,1.3],1.11,-.36,g=>animal(g,true))
  function update(seconds=0){
   for(const a of actors){
    const t=seconds*a.speed+a.phase,d=a.drift,p=a.anchor
    a.g.position.set(p[0]+Math.sin(t)*d[0],p[1]+Math.cos(t*.76)*d[1],p[2]+Math.cos(t)*d[2])
    a.g.rotation.set(Math.cos(t)*.095,a.yaw+Math.sin(t*.83)*.34,Math.sin(t*.69)*.16)
    if(a.lights)a.lights.rotation.y=seconds*.39
   }
  }
  update()
  for(const geo of [shell,body,pebble,box,tube,cone,ring])if(geo!==shell)geo.dispose()
  return {update,group:root}
 }
 return {create,snacks:(T,scene)=>create(T,scene,true)}
})()
if(typeof module!=='undefined')module.exports=MoonFriends
