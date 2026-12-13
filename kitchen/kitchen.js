'use strict';

(() => {
  const $ = id => document.getElementById(id)
  const art = KitchenArt
  const key = 'matter-kitchen-v1'
  const names = { doughnut:'Doughnut', pizza:'Pizza', ice:'Ice cream' }
  const foods = Object.keys(names)
  const labels = {
    ring:'Circle', star:'Star', heart:'Heart', berry:'Berry', choc:'Choc', vanilla:'Vanilla', mint:'Mint',
    sprinkle:'Sprinkles', sauce:'Spread sauce', cheese:'Shake cheese', tomato:'Tomato', basil:'Basil',
    mushroom:'Mushroom', slice:'Slice', cherry:'Cherry', wafer:'Wafer', strawberry:'Strawberry',
    undo:'Undo', serve:'Serve', again:'Make again', book:'My picnic'
  }
  const seasonings = ['tomato','basil','mushroom']
  const plate = $('plate')
  const book = document.querySelector('dialog')
  const nav = document.querySelector('nav')
  const maxSprinkles = 8, maxToppings = 12

  // A short list of moves for each recipe is both its drawing and its undo
  // history. Replaying a list also lets us check a saved game before using it.
  function stage(id, moves) {
    const served = moves.at(-1)?.[0] === 'serve'
    const steps = served ? moves.slice(0,-1) : moves
    const actions = steps.map(m => m[0])
    let recipe, prompt, tools, tap, serve = false, slice = false
    if (id === 'doughnut') {
      const [hole,glaze] = actions
      const sprinkles = steps.slice(2).map(m => m.slice(1))
      recipe = {hole,glaze,sprinkles}
      if (!hole) {
        prompt = 'Pick a doughnut cutter!'
        tools = ['ring','star','heart']
      } else if (!glaze) {
        prompt = 'Choose your icing!'
        tools = ['berry','choc','vanilla']
      } else {
        serve = sprinkles.length > 0
        tools = sprinkles.length < maxSprinkles ? ['sprinkle'] : []
        prompt = !serve ? 'Tap to add sprinkles!' : tools.length ? 'More sprinkles or serve?' : 'Ready to serve!'
      }
    } else if (id === 'pizza') {
      const extras = steps.filter(m => seasonings.includes(m[0]))
      const angle = steps.find(m => m[0] === 'slice')?.[1]
      recipe = {sauce:actions.includes('sauce'),cheese:actions.includes('cheese'),extras,angle}
      if (!recipe.sauce) {
        prompt = 'Tap to spread sauce!'
        tools = ['sauce']
      } else if (!recipe.cheese) {
        prompt = 'Add the cheese!'
        tools = ['cheese']
      } else if (angle !== undefined) {
        prompt = 'Four slices to share!'
        tools = []
        serve = true
      } else {
        slice = extras.length > 0
        tools = extras.length < maxToppings ? seasonings : []
        tap = tools.length ? extras.at(-1)?.[0] || 'tomato' : 'slice'
        prompt = !slice ? 'Pick your toppings!' : tools.length ? 'Add more or swipe to slice!' : 'Swipe to slice!'
      }
    } else {
      recipe = {scoops:actions.slice(0,3),finish:actions[3]}
      if (recipe.scoops.length < 3) {
        prompt = ['Pick your first scoop!','Add a second scoop!','One more scoop!'][recipe.scoops.length]
        tools = ['berry','choc','mint']
        tap = tools[recipe.scoops.length]
      } else {
        serve = !!recipe.finish
        prompt = serve ? 'What a tall treat!' : 'Pick a topper!'
        tools = serve ? [] : ['cherry','wafer','strawberry']
      }
    }
    if(served) return {recipe,served,tools:[],prompt:'Picnic packed!'}
    return {recipe,prompt,tools,tap:tap || tools[0],serve,slice}
  }

  function allowed(step, move) {
    if (step.served || !Array.isArray(move)) return false
    const [name,x,y] = move
    if (name === 'serve') return step.serve && move.length === 1
    if (name === 'slice') return step.slice && move.length === 2 && Number.isInteger(x) && Math.abs(x) <= 180
    if (!step.tools.includes(name)) return false
    if (name === 'sprinkle' || seasonings.includes(name)) {
      if (move.length !== 3 || !Number.isInteger(x) || !Number.isInteger(y)) return false
      const r = Math.hypot(x,y)
      return r <= 70 && (name !== 'sprinkle' || r >= 47)
    }
    return move.length === 1
  }
  function validMoves(id, moves, picnic=false) {
    const list = []
    if (!Array.isArray(moves) || moves.length > maxToppings+4) return []
    for (const move of moves) {
      if (!allowed(stage(id,list),move)) return []
      list.push(move)
    }
    if (picnic && !stage(id,list).served) return []
    return list
  }
  function load() {
    const game = {active:'doughnut',drafts:{},picnic:{}}
    let data
    try {
      const raw = localStorage.getItem(key)
      if (raw?.length < 8192) data = JSON.parse(raw)
    } catch (e) {
      if (!(e instanceof SyntaxError)) $('storage').hidden = false
    }
    if (foods.includes(data?.active)) game.active = data.active
    for (const id of foods) {
      game.drafts[id] = validMoves(id,data?.drafts?.[id])
      game.picnic[id] = validMoves(id,data?.picnic?.[id],true)
      if (stage(id,game.drafts[id]).served) game.picnic[id] = game.drafts[id].slice()
    }
    return game
  }
  function save() {
    try {
      localStorage.setItem(key,JSON.stringify(game))
      $('storage').hidden = true
    } catch { $('storage').hidden = false }
  }
  const game = load()
  const moves = () => game.drafts[game.active]
  const current = () => stage(game.active,moves())
  const total = () => foods.filter(id => game.picnic[id].length).length
  const next = () => foods.find(id => !game.picnic[id].length)
  function place(index, point, sprinkle) {
    const radius = point && Math.hypot(...point)
    if (radius && radius > (sprinkle ? 34 : 9)) {
      const r = Math.min(67,Math.max(sprinkle ? 49 : 0,radius))
      return point.map(n => Math.round(n*r/radius))
    }
    const angle = Math.PI*((index%6)*60-72+(index>=6?30:0))/180
    const r = sprinkle ? 64 : index < 6 ? 56 : 27
    return [Math.round(Math.cos(angle)*r),Math.round(Math.sin(angle)*r)]
  }
  function play(name,point,angle=45) {
    const step = current()
    const id = game.active
    if (name === 'book') return openBook()
    if (name === 'undo' && !step.served) {
      moves().pop()
    } else if (name === 'again' && step.served) {
      game.drafts[id] = []
    } else if (foods.includes(name)) {
      game.active = name
    } else {
      let move = [name]
      if (name === 'slice') move.push(angle)
      if (name === 'sprinkle' || seasonings.includes(name)) {
        move.push(...place(moves().length-2,point,name==='sprinkle'))
      }
      if (!allowed(step,move)) return
      moves().push(move)
      if (name === 'serve') game.picnic[id] = moves().slice()
    }
    save()
    paint()
    if (name === 'serve' || name === 'sprinkle') scatter(name === 'serve')
  }

  function scatter(large) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cloud = $('particles')
    cloud.replaceChildren()
    const count = large ? 30 : 9
    for (let i=0;i<count;i++) {
      const confetti = document.createElement('i')
      const angle = i*2*Math.PI/count
      const reach = (90+i%4*14)*(large?1:.7)
      const dx = Math.cos(angle), dy = Math.sin(angle)
      confetti.style.cssText = `top:${48+dy*21}%;left:${48+dx*21}%;--x:${dx*reach}px;--y:${dy*reach}px;--c:${art.dots[i%6]}`
      confetti.onanimationend = () => confetti.remove()
      cloud.append(confetti)
    }
  }
  function button(name,wide=false,primary=false) {
    const picture = foods.includes(name) ? art.example(name) : art.icon(name)
    const label = foods.includes(name) ? `Make ${names[name].toLowerCase()}` : labels[name]
    return `<button type="button" data-pick="${name}" class="${wide?'wide':''} ${primary?'primary':''}">${picture}${label}</button>`
  }
  function paint() {
    const active = document.activeElement
    const keyboard = active?.matches('button:focus-visible')
    const zone = active?.parentElement
    const previous = active?.dataset.pick
    const step = current()
    const count = total()
    $('book').innerHTML = `${art.icon('book')}${count}/3`
    $('book').setAttribute('aria-label',`My picnic: ${count} of 3 treats served`)
    nav.innerHTML = foods.map(id=>`<button type="button" aria-pressed="${id===game.active}" data-pick="${id}">
      ${art.example(id)}${names[id]}${game.picnic[id].length?art.icon('check').replace('<svg ','<svg class="done" '):''}</button>`).join('')
    $('baker').innerHTML = art.fox(step.served||step.serve)
    $('prompt').textContent = step.served && count===3 ? 'Picnic complete!' : step.prompt
    $('dish').innerHTML = art.dish(game.active,step.recipe,step.served)
    $('dish').firstChild.classList.add('pop')
    plate.toggleAttribute('data-cut',!!step.slice)
    plate.setAttribute('aria-disabled',String(!step.tap))
    plate.tabIndex = step.tap ? 0 : -1
    plate.setAttribute('aria-label',step.tap ? `${names[game.active]}: ${labels[step.tap]}` : `Finished ${names[game.active].toLowerCase()}`)
    $('tools').innerHTML = step.served ? button(next()||'book',true,true) :
      step.tools.length ? step.tools.map(name=>button(name,step.tools.length===1)).join('') :
      button(step.serve?'serve':'slice',true,true)
    $('actions').innerHTML = step.served ? button('again') :
      (moves().length ? button('undo') : '')+
      (step.tools.length && (step.slice||step.serve) ? button(step.slice?'slice':'serve',false,true) : '')
    // Keep keyboard play on the current tool. When a step replaces it,
    // go straight to the first available choice instead of losing focus.
    if (keyboard && (!active.isConnected || (active === plate && !step.tap))) {
      const target = zone?.querySelector(`[data-pick="${previous}"]`) || $('tools').querySelector('button')
      target?.focus({preventScroll:true})
    }
  }
  function openBook() {
    $('collection').innerHTML = foods.map(id=>{
      const finished = stage(id,game.picnic[id])
      const image = finished.served ? art.dish(id,finished.recipe,true) : art.example(id)
      return `<button type="button" data-pick="${id}" class="${finished.served?'':'empty'}">${image}${names[id]}</button>`
    }).join('')
    $('book-help').textContent = total() === 3 ? 'All three! A feast for friends.' : 'Serve each treat to fill your picnic.'
    book.showModal()
  }

  $('book').onclick = openBook
  for (const zone of [nav,$('tools'),$('actions'),$('collection')]) {
    zone.onclick = event => {
      const name = event.target.closest('button')?.dataset.pick
      if (!name) return
      if(book.open) book.close()
      play(name)
    }
  }
  let start = null
  plate.onpointerdown = event => {
    if (!event.isPrimary || event.button !== 0) return
    if (!current().slice) return
    start = [event.clientX,event.clientY]
    plate.setPointerCapture(event.pointerId)
  }
  function swipe(event) {
    if (!start || !event.isPrimary || !current().slice) return
    const dx = event.clientX-start[0], dy = event.clientY-start[1]
    if (Math.hypot(dx,dy) >= plate.clientWidth*.17) return Math.round(Math.atan2(dy,dx)*180/Math.PI)
  }
  plate.onpointermove = event => {
    const angle = swipe(event)
    plate.toggleAttribute('data-swiping',angle !== undefined)
    if (angle !== undefined) plate.style.setProperty('--angle',angle+'deg')
  }
  function cancelSwipe() {
    start = null
    plate.removeAttribute('data-swiping')
  }
  plate.onpointercancel = cancelSwipe
  // A finger swipe may never dispatch "click". Handle it on release;
  // once the pizza has been cut any subsequent click is a no-op.
  plate.onpointerup = event => {
    const angle = swipe(event)
    cancelSwipe()
    if (angle !== undefined) play('slice',null,angle)
  }
  plate.onclick = event => {
    const step = current()
    const rect = plate.getBoundingClientRect()
    if (!step.tap) return
    const point = event.detail ? [(event.clientX-rect.left)*320/rect.width-160,(event.clientY-rect.top)*320/rect.height-160] : null
    play(step.tap,point)
  }
  $('view').innerHTML = art.scenery()
  $('props').innerHTML = art.props()
  paint()
})()
