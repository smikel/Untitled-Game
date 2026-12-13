'use strict';

// A reusable set of hand-drawn SVG ingredients. Each picture has its centre
// at (0,0), so the same recipe fits a plate, button or picnic book.
const KitchenArt = (() => {
  const ink = '#582b26', brown = '#9d522c', white = '#fff9e3'
  const colours = { berry:'#ff86ae', choc:'#9d5445', vanilla:'#ffedb3', mint:'#85e1c5' }
  const dots = ['#ff5b8c', '#fef3b1', '#40d8be', '#b58aff', '#ffd333', '#fffdfa']
  const svg = (body, box = '-160 -160 320 320') =>
    `<svg viewBox="${box}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg"><g stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`
  const group = (body,x=0,y=0,s=1,r=0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${body}</g>`
  const path = (d,fill='none',stroke=ink,w=3) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
  const oval = (x,y,rx,ry,fill,stroke='none',w=3) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
  const dot = (x,y,r,fill,stroke,w) => oval(x,y,r,r,fill,stroke,w)
  const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
  function at(r,degrees) {
    const rad = degrees * Math.PI/180
    return [Math.round(r*Math.cos(rad)), Math.round(r*Math.sin(rad))]
  }
  function ring(r) {
    return `M${-r} 0a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 ${-r*2} 0Z`
  }
  function wave(r,n,depth) {
    return 'M'+at(r,0)+' '+repeat(n,i=>`Q${at(r+depth,i*360/n+90/n)} ${at(r,i*360/n+180/n)} Q${at(r-depth,i*360/n+270/n)} ${at(r,(i+1)*360/n)}`)+'Z'
  }
  const star = 'M0 -38L11 -13L38 -10L18 9L23 36L0 22L-23 36L-18 9L-38 -10L-11 -13Z'
  const heart = 'M0 34C-13 25 -39 5 -39 -12C-39 -36 -12 -42 0 -24C12 -42 39 -36 39 -12C39 5 13 25 0 34Z'
  const shine = (x,y,s=1) => group(path('M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11Z','#fffdd0','#9a6329',1.7),x,y,s)
  const leaf = (x,y,r=0,s=1) => group(
    path('M0 16Q-29 -2 0 -28Q25 -2 0 16Z','#77bd61','#2e6843',2.6)+
    path('M0 16L-1 -14M0 7L-7 0M0 1L7 -7','none','#2e6843',2.2),x,y,s,r)
  const twigs = (x,y,s,r) => group(path('M0 0Q18 -57 66 -91','none','#457347',5)+
    repeat(5,i=>leaf([11,34,32,58,66][i],[-38,-34,-68,-62,-93][i],[-19,75,3,70,34][i],.9)),x,y,s,r)
  const flower = (x,y,r=0,s=1) => group(
    repeat(6,i=>group(oval(0,-14,9,14,white,'#cc8b40',1.8),0,0,1,i*60))+
    dot(0,0,10,'#ffcc49','#9c561e',2),x,y,s,r)
  const fruit = (x=0,y=0,s=1,r=0) => group(
    path('M-22 3Q-32 -26 -3 -23Q30 -26 22 4Q-1 51 -22 3Z','#fa6366',ink,3.5)+
    path('M-20 -12Q-21 -22 -5 -22L3 -30L6 -23L21 -19L11 -14L3 -16L-2 -7L-8 -16Z','#7fc772',ink,2.5)+
    repeat(6,i=>oval((i%3-1)*(i>2?7:12),i>2?8:-3,1.7,3.1,'#ffdf8e')),x,y,s,r)
  const cherry = () => path('M-1 4Q-5 -23 18 -32','none','#46613d',4)+leaf(12,-23,65,.52)+
    dot(0,4,18,'#e63c55',ink,3.3)+oval(-6,-2,5,4,'#ffdfd3')
  const fox = (happy=false) => svg(
    path('M-38 -6L-48 -32Q-51 -40 -41 -38L-16 -26M38 -6L48 -32Q51 -40 41 -38L16 -26','#f9904d')+
    path('M-37 -15L-42 -31L-26 -23M37 -15L42 -31L26 -23','#ffb4af','none')+
    path('M-30 -25Q-20 -39 17 -31Q32 -27 42 -5L50 4L43 5L48 12Q36 28 0 29Q-36 28 -48 12L-43 5L-50 4L-42 -5Z','#f79048')+
    path('M-45 12Q-17 2 0 14Q17 2 45 12Q14 41 -32 21Q-40 18 -45 12Z',white,'none')+
    group(path('M-19 -3Q-38 -9 -30 -23Q-27 -31 -15 -29Q-3 -47 12 -35Q18 -30 19 -26Q33 -29 34 -16Q36 -5 20 -3L19 5Q0 2 -18 5Z',white)+
      path('M-18 -2Q0 -5 20 -2M-6 -3L-8 -12M6 -3L9 -12','none','#cc9978',2),0,-26,.97,-7)+
    (happy?path('M-25 0Q-19 -9 -13 0M13 0Q19 -9 25 0','none',ink,3.5):
      repeat(2,i=>oval(i?19:-19,0,3.4,5,ink)+dot(i?18:-20,-2,1.2,white)))+
    oval(-29,7,6,3.5,'#f46962')+oval(29,7,6,3.5,'#f46962')+
    path('M-4 8Q-6 4 0 4Q6 4 4 8L0 11Z',ink)+path('M-9 13Q-4 18 0 11Q4 18 9 13','none',ink,2.3)+
    (happy?shine(36,-21,.75)+shine(-34,-19,.8):''),'-54 -66 108 100')
  function scenery(){
    const cloud = (x,y,s) => group(path('M-87 0Q-94 -23 -59 -23Q-42 -61 -6 -42Q36 -74 55 -23Q91 -26 94 0Z','#fffbed','none'),x,y,s)
    const tree = (x,y,s) => group(path('M-5 0L-7 -70L7 -70L5 0Z','#98634a','#664539',2)+
      path('M-22 -25Q-58 -42 -34 -70Q-35 -103 -15 -107Q-3 -136 16 -108Q44 -91 35 -72Q55 -27 14 -20Z','#57a678','#397b54',3)+
      path('M-17 -50Q-33 -72 -6 -100','none','#92cc80',8),x,y,s)
    return svg(cloud(102,67,1.14)+cloud(410,44,.56)+cloud(992,79,.95)+cloud(1270,48,.6)+
      path('M-5 178Q160 34 338 121T635 127Q787 34 927 129Q1181 12 1405 160V221H-5Z','#a7d876','#6da760',3)+
      path('M-20 130Q121 66 304 172T700 167T1011 163Q1300 31 1420 109V221H-20Z','#7ec17b','#609c5e',3)+
      tree(48,225,1.52)+tree(131,223,1.05)+tree(236,218,.65)+tree(1115,218,1.23)+tree(1194,212,.7)+tree(1346,212,1.45)+
      path('M-12 189Q190 119 347 186T711 180T1047 179Q1338 106 1412 184V225H-12Z','#a4d45e','#6b9e47',3)+
      repeat(18,i=>flower(i*85,184+i%4*6,i*17,.35+(i%3)*.06))+
      twigs(0,39,1.15,135)+twigs(1380,0,1.8,-92),
      '0 0 1400 212').replace('<svg ','<svg preserveAspectRatio="none" ')
  }
  function props(){
    const rollingPin = group(
      oval(5,13,157,30,'#a653343d')+
      path('M-100 -10H-135Q-161 -24 -161 1Q-161 24 -135 10H-100M100 -10H135Q161 -24 161 1Q161 24 135 10H100','#aa6339',ink,4)+
      path('M-101 -32Q-120 -12 -101 32H98Q118 0 98 -32Z','#e9a867',ink,4)+
      path('M-95 -20H72M-81 9H-10','none','#ffcf91',6)+
      path('M-95 23H94M83 -31Q99 4 83 31','none','#bc713b',4),-435,-95,.93,-36)
    const bowl = group(oval(3,15,109,104,'#a653343d')+dot(0,0,105,'#71c5c3',ink,4)+
      dot(0,-4,96,'#fff7cb',ink,3)+dot(0,-4,86,'#a3dace','#508983',3)+
      repeat(9,i=>fruit(...at(59,40*i),1.24,i*77))+fruit(8,-20,1.48,-27)+fruit(-13,22,1.3,43)+
      leaf(35,18,43,.8)+leaf(34,45,120,.7),421,78,.93,-13)
    return svg(rollingPin + bowl + twigs(-579,-207,1.25,132)+twigs(508,-113,1.28,4)+
      twigs(-323,281,1.2,-77)+fruit(-390,95,1.33,-21)+fruit(-453,137,.91,24)+
      fruit(486,-115,1.25,25)+leaf(511,-143,37,1.1)+flower(-580,66,-4,1.55)+
      flower(-460,277,33,1.4)+flower(542,215,7,1.48)+flower(349,-187,7,1.12)+
      repeat(20,i=>group(path('M0 0L0 10','none',dots[i%5],6), (i%2?1:-1)*(328+i*31%262),i*119%276+36,1,i*73)),
    '-620 -248 1240 680')
  }
  const plate = oval(0,9,151,150,'#994d3845')+dot(0,4,150,'#89c9be',ink,3.5)+
    dot(0,-2,150,'#fff9de',ink,3.5)+dot(0,-2,142,'#a1e2d2','#308574',2)+dot(0,-2,127,'#fff9de','#308574',2)+
    dot(0,0,116,'#ffedbf','none')+dot(0,4,114,white)+
    repeat(36,i=>group(i%3===0?path('M0 -4L4 0L0 4L-4 0Z',white,'none'):dot(0,0,2.8,white),...at(135,i*10),1,i*10))
  const holes = { ring:ring(31), star, heart }
  function doughnut(recipe) {
    const {hole,glaze,sprinkles=[]} = recipe
    const cut = (outside,fill,stroke,w) => `<g fill-rule="evenodd">${path(outside+(holes[hole]||''),fill,stroke,w)}</g>`
    const dough = oval(0,10,108,106,'#d9a567')+dot(0,3,106,'#db7c35',ink,4)+
      cut(ring(104),'#ffbb55',ink,3.8)+
      path('M-93 -3A93 93 0 0 1 -4 -93','none','#ffda85',11)+
      path('M-93 38 Q-29 134 77 63','none','#efa043',6)+
      repeat(32,i=>oval(...at(51+i*11%47,i*83),2.25,1.8,'#b46027'))
    const opening = hole ? path(holes[hole],'#ad5728',ink,3.5)+group(path(holes[hole],white,ink,2.5),0,3,.84) :
      '<g class="hint" stroke-dasharray="7 7">'+dot(0,0,34,'#ffdfa0',brown,3)+'</g>'
    const icing = glaze ? group(cut(wave(90,11,13),colours[glaze],ink,3.6)+
      path('M-74 -16Q-75 -48 -43 -59M-31 -65L-22 -68','none','#fff9dc9e',8)+
      path('M71 16Q65 49 44 56','none','#7c342942',8),0,-3) : ''
    const spr = sprinkles.map(([x,y],n)=> repeat(9,i=>{
      const [a,b] = at(i*4,(i*137+n*37)%360)
      const radius = Math.hypot(x+a,y+b)
      const q = Math.min(84,Math.max(49,radius))/(radius||1)
      return group(i%4===3?dot(0,0,4,dots[(i+n)%6],ink,1.4):
        path('M-5 0L5 0','none',ink,8)+path('M-5 0L5 0','none',dots[(i+n)%6],5.5),
      (x+a)*q,(y+b)*q,1,i*61+n*44)
    })).join('')
    return dough+icing+opening+spr
  }
  const tomato = dot(0,0,20,'#ee5544',ink,2.5)+dot(0,0,15,'#ff7963','#ad3229',2)+
    repeat(5,i=>group(oval(0,10,2.4,4,'#ffd57c'),0,0,1,i*72))
  const mushroom = path('M-8 -5Q-8 10 -13 16Q0 21 13 16Q8 10 8 -5Z','#ffe4b2')+
    path('M-19 4C-25 -28 25 -28 19 4Z','#bf7756')+path('M-11 -5Q-9 -10 -3 -11','none','#ffd491',4)
  const toppings = { tomato, basil:leaf(0,4,28,1), mushroom }
  function pizza({sauce, cheese, extras=[], angle}) {
    const crust = oval(0,8,108,106,'#d9a567') + dot(0,3,107,'#bf6431',ink,4) + dot(0,-1,106,'#ffb965',ink,3) +
      repeat(39,i=>group(oval(0,0,3+i%4,1.9,'#bd672d'),...at(95+i%6,i*137),1,i*137+90))
    const spread = sauce ? path(wave(89,12,6),'#ed5440','#a93a28',3)+
      path('M-68 -21A70 68 0 1 1 -29 61A52 50 0 1 1 42 21Q-10 70 -24 8Q-31 -25 4 -14','none','#ff9171',10) : ''
    const melt = cheese ? path(wave(80,9,15),'#ffdd6c','#ca6a2e',2.5)+
      repeat(23,i=>oval(...at(15+i*7%57,i*103),4+i%5,3+i%4,i%2?'#ffb64b':'#fff4a5')) : ''
    const garnishes = extras.map(([name,x,y],i)=>group(toppings[name],x,y,.91,i*97)).join('')
    const cuts = angle === undefined ? '' : repeat(2,i => group(
      path('M-108 0H108','none',ink,12)+path('M-111 0H111','none',white,7),0,0,1,angle+i*90))
    return crust+spread+melt+garnishes+cuts
  }
  const scoop = colour => path('M-51 9Q-57 -42 -6 -46Q46 -51 51 4Q68 21 50 27Q42 29 35 24Q15 39 1 27Q-19 39 -35 25Q-58 37 -56 17Z',colours[colour],ink,3.3)+
    path('M-37 -9Q-31 -26 -14 -31','none','#fffdf6b5',8)+
    path('M-44 15Q-40 9 -31 14M26 -28Q38 -20 38 -9','none','#6127263f',4)+
    repeat(7,i=>group(oval(0,0,4.2,2.8,colour==='mint'||colour==='choc'?'#68392b':'#fffdf2'),...at(11+i*7%29,i*137),1,i*53))
  const stick = group(path('M-7 -24L7 -24V24H-7Z','#ffcc70',ink,2.6)+
    repeat(3,i=>path(`M-6 ${-12+15*i}l12 -8`,'none','#ad5e38',6)),0,0,1,25)
  const finishes = { cherry:cherry(), wafer:stick, strawberry:fruit() }
  function ice({scoops=[],finish}) {
    const y = -48 + scoops.length*25
    const waffle = path('M-48 0L-6 106Q0 116 6 106L48 0Z','#fcba63',ink,3.5)+
      repeat(5,i=>repeat(2,j=>group(path(`M${(32-8*i)*(j?1:-1)} ${32+i*18}l${(j?-1:1)*(48-i*9)} ${-31+i*6}`,'none','#c0773e',2.5))))+
      path('M-52 -2L-49 11H49L52 -2Z','#ffd480',ink,3.5)
    const stack = scoops.map((colour,i)=>group(scoop(colour), i===1?-5:i===2?4:0,-13-i*44,1-i*.07,i===1?-6:1)).join('')
    const top = finish ? group(finishes[finish],finish==='wafer'?32:5,finish==='wafer'?-149:-151,.86,-9):''
    const hint = !scoops.length ? '<g class="hint" stroke-dasharray="6 7">'+dot(0,-35,42,'#ffe2de','#ca8871',3)+'</g>' : ''
    return oval(0,y+115,62,8,'#c6964863')+group(waffle+stack+top+hint,0,y,.88)
  }
  const render = { doughnut, pizza, ice }
  const examples = {
    doughnut:{hole:'ring',glaze:'berry',sprinkles:[[66,-11],[-10,63],[-60,-10],[-5,-67]]},
    pizza:{sauce:true,cheese:true,extras:['tomato','basil','mushroom','tomato','basil','tomato','basil'].map((v,i)=>[v,...at(i===6?0:55,i*60)])},
    ice:{scoops:['mint','berry'],finish:undefined}
  }
  const tools = {
    ...toppings,...finishes,
    sauce: group(pizza({sauce:true}),0,0,.21),
    cheese: group(pizza({sauce:true,cheese:true}),0,0,.21),
    slice: group(pizza({...examples.pizza,angle:45}),0,0,.21),
    sprinkle: repeat(7,i=>group(path('M-5 0H5','none',ink,8)+path('M-5 0H5','none',dots[i%6],5),...at(i===6?0:17,i*60),1,i*103)),
    undo:path('M-11 -13L-23 -1L-11 11M-21 -1H7Q22 -1 22 14','none',ink,6),
    serve: path(heart,'#ff96a3',white,4),
    check: dot(0,0,28,'#136f57',white,3)+path('M-11 0L-3 8L13 -10','none',white,6),
    book: path('M-23 0Q-23 -7 0 -6Q23 -7 23 0L17 19H-17Z','#d28548',ink,3.5)+
      path('M-16 -2Q0 -40 16 -2M-21 2H21M-12 9H12','none',ink,3.5)+group(path(heart,'#fe8381',ink,6),0,-4,.33),
    again: path('M18 -11A21 21 0 1 0 20 8M4 -11H19V-25','none',ink,5)
  }
  function icon(id) {
    if(holes[id]) return svg(path(holes[id],id==='star'?'#ffce58':id==='heart'?'#ff9ca6':'#94dfcf',ink,5),'-47 -47 94 94')
    if(colours[id]) return svg(scoop(id),'-63 -68 126 126')
    if(id==='serve') return svg(tools.serve,'-50 -50 100 100')
    if(id==='cherry') return svg(cherry(),'-35 -40 70 70')
    return svg(tools[id],'-32 -32 64 64')
  }
  function dish(id,recipe,served=false) {
    const sparkle = served ? repeat(8,i=>shine(...at(111,22.5+i*45),1+i%2*.45)) : ''
    return svg(plate + render[id](recipe) + sparkle)
  }
  const example = id => svg(group(render[id](examples[id]),0,id==='ice'?-3:0,1,id==='ice'?14:-9),'-122 -122 244 244')
  return {scenery,props,fox,icon,dish,example,dots}
})()
