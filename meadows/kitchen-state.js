// SPDX-License-Identifier: GPL-3.0-or-later
// Local, deterministic rules. The renderer never spends pocket items itself.
const kitchenCrops=[
 {name:'Carrot',seed:'carrot',icon:'🥕',color:0xed7c32,duration:8500},
 {name:'Corn',seed:'corn',icon:'🌽',color:0xffcc54,duration:11000},
 {name:'Tomato',seed:'tomato',icon:'🍅',color:0xe34d42,duration:9500}
]
const kitchenRecipes=[
 {id:'broth',key:'0,1',name:'Golden Garden Broth',icon:'🥣',hint:'Carrot sweetness and mellow corn.'},
 {id:'stew',key:'0,2',name:'Sunset Stew',icon:'🍲',hint:'Earthy carrot, bright tomato.'},
 {id:'skillet',key:'1,2',name:'Ember Corn Skillet',icon:'🍳',hint:'Charred corn with juicy tomato.'},
 {id:'feast',key:'0,1,2',name:'Meadow Harvest Pot',icon:'🫕',hint:'All three garden flavours in one pot.'},
 {id:'sampler',key:null,name:'Campfire Tasting Bowl',icon:'🔥',hint:'A single flavour. Next time, try pairing two crops.'}
]
const KITCHEN_LIMIT=9,KITCHEN_PLOTS=3
function newKitchenState(){
 return {seeds:[0,0,0],crops:[0,0,0],water:0,wood:0,woodHits:0,woodReady:0,seedReady:0,treeWoodTaken:false,
  plots:[null,null,null],fire:'empty',heat:0,dishes:{},seen:[]}
}
function restoreKitchenState(raw){
 const base=newKitchenState()
 if(!raw||typeof raw!=='object')return base
 const safe=(n,max=KITCHEN_LIMIT)=>Number.isInteger(n)?Math.min(max,Math.max(0,n)):0
 base.treeWoodTaken=raw.treeWoodTaken===true
 const date=n=>Number.isSafeInteger(n)&&n>0?n:0
 for(const key of ['seeds','crops'])if(Array.isArray(raw[key]))base[key]=base[key].map((_,i)=>safe(raw[key][i]))
 for(const key of ['wood','water','woodHits','heat'])base[key]=safe(raw[key],{wood:KITCHEN_LIMIT,water:3,woodHits:1,heat:3}[key])
 for(const key of ['woodReady','seedReady'])base[key]=date(raw[key])
 if(['ready','lit'].includes(raw.fire))base.fire=raw.fire
 if(base.fire==='lit'&&!base.heat)base.fire='ready'
 if(base.fire!=='lit')base.heat=0
 if(Array.isArray(raw.plots))base.plots=base.plots.map((_,i)=>{
  const p=raw.plots[i]
  return p&&Number.isInteger(p.crop)&&kitchenCrops[p.crop]?{crop:p.crop,wateredAt:date(p.wateredAt)}:null
 })
 if(raw.dishes&&typeof raw.dishes==='object')for(const d of kitchenRecipes){
  const n=safe(raw.dishes[d.id])
  if(n)base.dishes[d.id]=n
 }
 if(Array.isArray(raw.seen))base.seen=kitchenRecipes.filter(d=>raw.seen.includes(d.id)).map(d=>d.id)
 return base
}
function kitchenStage(plot,now){
 if(!plot)return 'empty'
 if(!plot.wateredAt)return 'dry'
 const elapsed=now-plot.wateredAt,total=kitchenCrops[plot.crop].duration
 return elapsed>=total?'ripe':elapsed>=total*.45?'leafy':'sprout'
}
function kitchenAction(state,action,now=Date.now(),arg,other){
 const fail=message=>({ok:false,message})
 const done=message=>({ok:true,message})
 if(action==='seeds'){
  if(now<state.seedReady)return fail('Let the seed heads fill out. Try the spring or the wood pile meanwhile.')
  if(state.seeds.every(n=>n>=KITCHEN_LIMIT))return fail('Your seed pouch is full.')
  state.seeds=state.seeds.map(n=>Math.min(KITCHEN_LIMIT,n+2))
  state.seedReady=now+9000
  return done('Gathered carrot, corn and tomato seeds.')
 }
 if(action==='water'){
  if(state.water>=3)return fail('Your flask already has three pours.')
  state.water=3
  return done('Flask filled. One pour wakes up one seed.')
 }
 if(action==='treeWood'){
  if(state.treeWoodTaken)return fail('You already gathered wood from this tree.')
  if(state.wood>KITCHEN_LIMIT-2)return fail('Make room for two pieces of firewood first.')
  state.wood+=2;state.treeWoodTaken=true
  return done('Gathered two firewood from the marked tree. Build a campfire with them!')
 }
 if(action==='chop'){
  if(now<state.woodReady)return fail('That pile is resting. Try the garden while you wait.')
  if(state.wood>=KITCHEN_LIMIT-1)return fail('Use some firewood before chopping another log.')
  if(!state.woodHits){state.woodHits=1;return done('Crack! Chop once more to split the log.')}
  state.woodHits=0;state.wood+=2;state.woodReady=now+12000
  return done('Split the fallen log. You have two more pieces of firewood.')
 }
 if(action==='plant'||action==='tend'){
  if(!Number.isInteger(arg)||arg<0||arg>=KITCHEN_PLOTS)return fail('Choose a garden bed.')
  const plot=state.plots[arg],stage=kitchenStage(plot,now)
  if(action==='plant'){
   if(plot)return fail('This bed already has a plant.')
   if(!Number.isInteger(other)||!kitchenCrops[other]||!state.seeds[other])return fail('Gather seeds from the seed patch first.')
   state.seeds[other]--;state.plots[arg]={crop:other,wateredAt:0}
   return done(kitchenCrops[other].name+' planted. Give it one pour of water.')
  }
  if(stage==='empty')return fail('Choose a seed to plant here.')
  const crop=kitchenCrops[plot.crop]
  if(stage==='dry'){
   if(!state.water)return fail('The flask is empty. Refill it at the blue spring.')
   state.water--;plot.wateredAt=now
   return done(crop.name+' watered. Watch it sprout while you prepare the fire.')
  }
  if(stage!=='ripe')return fail(crop.name+' is growing. Try another bed or chop wood.')
  if(state.crops[plot.crop]>=KITCHEN_LIMIT)return fail('Your produce pouch is full. Cook some before harvesting.')
  state.crops[plot.crop]++;state.plots[arg]=null
  return done('Harvested '+crop.name.toLowerCase()+'. The bed is ready to plant again.')
 }
 if(action==='fire'){
  if(state.fire==='lit')return fail('The fire is ready for your pot.')
  if(state.fire==='empty'){
   if(state.wood<2)return fail('Chop a fallen log to get two pieces of firewood.')
   state.wood-=2;state.fire='ready'
   return done('Firewood stacked. Light the fire when you are ready.')
  }
  // The first stack already paid upfront. After it burns out, state is "empty".
  if(!state.heat)state.heat=3
  state.fire='lit'
  return done('Fire lit. Three pots can cook before it needs fresh wood.')
 }
 if(action==='cook'){
  if(state.fire!=='lit'||state.heat<1)return fail('Build and light the fire before cooking.')
  if(!Array.isArray(arg)||!arg.length||arg.length>3||new Set(arg).size!==arg.length||
    !arg.every(i=>Number.isInteger(i)&&kitchenCrops[i]&&state.crops[i]>0))return fail('Choose ingredients you have harvested.')
  const key=[...arg].sort().join(','),dish=kitchenRecipes.find(d=>d.key===key)||kitchenRecipes.at(-1)
  if((state.dishes[dish.id]||0)>=KITCHEN_LIMIT)return fail('Eat a serving before making more of this dish.')
  for(const i of arg)state.crops[i]--
  state.dishes[dish.id]=(state.dishes[dish.id]||0)+1
  const discovered=!state.seen.includes(dish.id)
  if(discovered)state.seen.push(dish.id)
  if(--state.heat===0)state.fire='empty'
  return {...done(dish.name+'! '+dish.hint),dish,discovered}
 }
 if(action==='eat'){
  const dish=kitchenRecipes.find(d=>d.id===arg)
  if(!dish||!state.dishes[dish.id])return fail('No serving of that dish left.')
  if(!(other<100))return fail('Stamina is full. Save this serving for later.')
  if(--state.dishes[dish.id]===0)delete state.dishes[dish.id]
  return {...done('Ate '+dish.name+'.'),stamina:Math.min(100,other+55)}
 }
 return fail('Choose a kitchen action.')
}
if(typeof module!=='undefined')module.exports={kitchenCrops,kitchenRecipes,newKitchenState,restoreKitchenState,kitchenAction,kitchenStage}
