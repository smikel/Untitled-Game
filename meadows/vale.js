const $=id=>document.getElementById(id)
const canvas=$('world'), c=canvas.getContext('2d')
const ink='#193f44', cream='#fff7ce'
let W,H,s,ox,oy,mode=0,level=0
const levels=[[10,2],[9,-2],[8,4],[10,-1]]
const games=[{path:[[0,0]],v:[3,1]},{path:[[0,0]],v:[3,2]}]
const game=()=>games[mode]
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
const point=([x,y])=>[ox+x*s,oy-y*s]
function poly(color,...points){
 c.fillStyle=color;c.beginPath()
 for(const p of points)c.lineTo(...p)
 c.closePath();c.fill()
}
function dot(color,x,y,r){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()
}
function line(color,size,...points){
 c.strokeStyle=color;c.lineWidth=size;c.beginPath()
 for(const p of points)c.lineTo(...p)
 c.stroke()
}
function pine(x,y,h,a,b){
 line(a===b?a:'#50483b',h*.08,[x,y],[x,y-h*.5])
 for(let i=0;i<3;i++){
  let base=y-h*(.13+i*.21),w=h*(.29-i*.045),top=[x,base-h*.46]
  poly(a,[x-w,base],top,[x+w,base])
  poly(b,[x,base],top,[x+w,base])
 }
}
function landscape(){
 let seed=47
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const sky=c.createLinearGradient(0,0,0,H*.66)
 sky.addColorStop(0,'#72cadb');sky.addColorStop(1,'#fff0bb')
 poly(sky,[0,0],[W,0],[W,H],[0,H])
 dot('#fff6c4',W*.76,H*.32,H*.081)
 for(const [x,y] of [[.08,.27],[.25,.35],[.83,.26],[.62,.4]]){
  const a=x*W,b=y*H
  poly('#fffce2aa',...[[-65,0],[-44,-9],[-23,-9],[-6,-23],[15,-23],[32,-11],[53,-8],[74,0]].map(([u,v])=>[a+u*H/640,b+v*H/640]))
 }
 const lake=H*.68
 for(let i=0;i<8;i++){
  let x=W*i/7,y=H*[.43,.33,.47,.41,.48,.39,.45,.32][i],w=W*.23
  let top=[x,y],foot=[x-w*.26,lake],r=[x+w,lake],l=[x-w,lake]
  poly('#88babe',l,top,r);poly('#659cae',top,foot,r)
  poly('#acd1cb',top,l,[x-w*.47,lake])
  const h=(lake-y)*.27
  poly('#fff7e2',[x-w*.27,y+h],top,[x+w*.27,y+h],[x+w*.08,y+h*.7],[x-w*.03,y+h*1.18],[x-w*.1,y+h*.76])
  poly('#d1e5e0',top,[x+w*.27,y+h],[x+w*.08,y+h*.7],[x-w*.03,y+h*1.18])
 }
 for(let j=0;j<2;j++){
  for(let x=0;x<W+10;x+=6){
   let y=H*(.56+j*.078+.037*Math.sin(x/W*10+j*3))
   let color=j?'#387f82':'#559794'
   c.fillStyle=color;c.fillRect(x,y,7,lake-y+1)
   pine(x,y+6,10+rand()*24,color,color)
  }
 }
 const water=c.createLinearGradient(0,lake,0,H)
 water.addColorStop(0,'#87d7c6');water.addColorStop(1,'#185a72')
 c.fillStyle=water;c.fillRect(0,lake,W,H-lake)
 for(let i=0;i<170;i++){
  let x=rand()*W,y=lake+rand()*H*.32
  line(Math.abs(x/W-.76)<.07?'#fff6bb99':'#bcffef55',1+rand()*2,[x,y],[x+rand()*44,y])
 }
}
function cliff(x,y,d){
 const end=d>0?W:0
 poly('#514856',[end,y],[x,y],[x+d*8,y+47],[x+d*32,H],[end,H])
 for(let i=0;i<Math.abs(end-x);i+=37){
  let a=x+d*i
  poly('#79605b',[a,y],[a+d*38,y],[a+d*24,y+95+i%51])
  poly('#604f53',[a,y],[a+d*10,y+120],[a+d*24,y+95+i%51])
 }
 for(let i=0;i<6;i++)pine(x+d*(s*.85+i*36),y, s*(1.2+i%3*.66),'#287060','#164e4c')
 for(let i=0;i<Math.abs(end-x);i+=26){
  let a=x+d*i
  poly('#629038',[a,y],[a+d*30,y],[a+d*18,y+16+i%15])
 }
 line('#b4d956',9,[end,y+4],[x,y+4])
}
function fox(x,y){
 c.save();c.translate(x,y);c.scale(s/42,s/42)
 poly('#e65c23',[-5,-3],[-23,-5],[-32,-22],[-14,-17])
 poly(cream,[-32,-22],[-21,-19],[-27,-11])
 poly('#b94121',[-14,0],[-9,-23],[7,-17],[10,0])
 poly('#ff802b',[-12,-34],[0,-27],[12,-35],[14,-14],[5,-9],[-10,-16])
 poly(cream,[-10,-20],[6,-15],[15,-19],[6,-7])
 dot(ink,6,-21,2);dot(ink,13,-16,2.6)
 c.restore()
}
function state(){
 const {path,v}=game(), last=path.at(-1),goal=levels[level]
 const next=last.map((n,i)=>n+v[i])
 const win=!mode&&same(last,goal)
 const valid=!same(next,last)&&inside(next)&&(mode||Math.max(...v.map(Math.abs))<=3)
 return {path,v,last,next,goal,win,valid}
}
function inside([x,y]){
 return x>=(mode?-2:0)&&x<= (mode?12:10)&&y>=-3&&y<=4
}
function draw(){
 const {path,v,last,next,goal,win,valid}=state()
 landscape()
 if(!mode){
  cliff(ox+s*.28,oy,-1)
  let [x,y]=point(goal)
  cliff(x-s*.28,y,1)
  line(ink,4,[x,y],[x,y-s*1.5])
  poly(win?'#b8f258':'#ff5e39',[x,y-s*1.5],[x+s*.87,y-s*1.22],[x,y-s*.94])
  dot(cream,x,y-s*1.5,4)
 }
 for(let i=-2;i<=12;i++)for(let j=-3;j<=4;j++){
  if(!inside([i,j]))continue
  const [x,y]=point([i,j])
  dot('#19415166',x,y,2.5);dot('#ffffffcc',x,y,1.5)
 }
 if(mode){
  const seen=new Map()
  path.forEach((p,i)=>{
   if(seen.has(String(p)))poly('#ffbc46aa',...path.slice(seen.get(String(p)),i+1).map(point))
   seen.set(String(p),i)
  })
 }
 for(let i=1;i<path.length;i++){
  const a=point(path[i-1]),b=point(path[i])
  line(ink,10,a,b);line('#ffc252',6,a,b);dot(ink,...a,6);dot(cream,...a,3)
 }
 const a=point(last)
 if(valid&&!win){
  const b=point(next),angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  c.setLineDash([7,5]);line(ink,5,a,b);line(cream,2,a,b);c.setLineDash([])
  c.save();c.translate(...b);c.rotate(angle)
  poly(ink,[4,0],[-15,-10],[-12,0],[-15,10])
  poly('#ffbb43',[0,0],[-11,-6],[-9,0],[-11,6]);c.restore()
 }
 dot(ink,...a,7);dot(cream,...a,4)
 fox(...a)
 $('quest').classList.toggle('active',!mode)
 $('free').classList.toggle('active',!!mode)
 $('task').textContent=mode?'Close a loop to paint a shape':win?'Flag reached!  Σ = ('+goal.join(', ')+')':'0'+(level+1)+' / 04   ·   Reach the flag at ('+goal.join(', ')+')'
 $('hint').textContent=win?'You added '+(path.length-1)+' vectors.':!valid?'Choose a nonzero step inside the grid'+(mode?'':' (±3 per axis)'):'('+last.join(', ')+') + ('+v.join(', ')+') = ('+next.join(', ')+')'+(mode?'':'   ·   Max 3 per axis')
 document.querySelectorAll('output').forEach((o,i)=>o.value=v[i])
 $('build').disabled=!valid&&!win
 $('build').textContent=win?(level===3?'Sandbox':'Next →'):'Build +'
 $('undo').disabled=path.length===1
}
function aim(v){
 const {last,win}=state()
 if(win)return
 game().v=v.map((n,i)=>Math.max(mode?[-2,-3][i]-last[i]:-3,Math.min(n,mode?[12,4][i]-last[i]:3)))
 draw()
}
function resize(){
 W=canvas.width=Math.min(innerWidth,1440)
 H=canvas.height=Math.round(W*innerHeight/innerWidth)
 canvas.style.width='100vw';canvas.style.height='100dvh'
 s=Math.min(W/15,H*(innerWidth<=740?.061:.069))
 ox=W/2-5*s;oy=H*(innerWidth<=740?.51:.55)
 draw()
}
document.querySelectorAll('.step button').forEach((button,i)=>button.onclick=()=>{
 let v=game().v.slice()
 v[i>>1]+=i%2?1:-1;aim(v)
})
$('quest').onclick=()=>{mode=0;draw()}
$('free').onclick=()=>{mode=1;draw()}
$('undo').onclick=()=>{if(game().path.length>1)game().path.pop();draw()}
$('reset').onclick=()=>{games[mode]={path:[[0,0]],v:[3,1]};draw()}
$('build').onclick=()=>{
 const {win,path,next,valid}=state()
 if(win){
  if(level===3)return $('free').click()
  level++;return $('reset').click()
 }
 if(valid){
  path.push(next)
  aim(game().v.map((n,i)=>inside(next.map((x,j)=>x+(i===j?n:0)))?n:-n))
  draw()
 }
}
function target(e){
 let r=canvas.getBoundingClientRect()
 const p=[Math.round(((e.clientX-r.left)*W/r.width-ox)/s),Math.round((oy-(e.clientY-r.top)*H/r.height)/s)]
 if(inside(p))aim(p.map((n,i)=>n-state().last[i]))
}
canvas.onpointerdown=target
canvas.onpointermove=e=>{if(e.buttons)target(e)}
onkeydown=e=>{
 if(document.querySelector('dialog').open)return
 const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
 if(d)aim(game().v.map((n,i)=>n+d[i]))
 else if(e.key==='Enter')$('build').click()
 else if(e.key==='Backspace')$('undo').click()
 else return
 e.preventDefault()
}
onresize=resize
resize()
