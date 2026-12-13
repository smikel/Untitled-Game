'use strict'

// Moonbloom is a stand-alone Matter Meadows experiment. No island scripts or saves.
const key = 'matter-moonbloom-v1'
const spots = [[256,141], [464,141], [152,254], [360,254], [568,254], [256,367], [464,367]]
const steps = ['Moon dust', 'Empty crater', 'Water', 'Sprout', 'Bloom']
const missions = [
  ['Dig a crater', 'Tap or drag across the moon dust.'],
  ['Pour some water', 'Tap a crater. Water flows to its neighbours.'],
  ['Plant a seed', 'Tap or drag across the blue pools.'],
  ['Shine the sun', 'Tap a sprout to open its flowers.'],
  ['Your moon is alive!', 'Seven flowers and a new little friend.']
]
const tools = [...document.querySelectorAll('[data-tool]')]
const $ = id => document.getElementById(id)
const moon = $('moon')
const beds = $('beds')
const help = document.querySelector('dialog')
const nearby = spots.map(([x, y]) => spots.map(([a,b], j) =>
  Math.hypot((x-a)/208, (y-b)/130) <= 1.01 ? j : -1).filter(j => j >= 0))
const undo = []
let tool = 0, target = 3, stroke, canSave = true
let world = load()

function fresh(seed = 0) {
  return {seed, soil: spots.map(() => 0)}
}

function load() {
  let raw
  try { raw = localStorage.getItem(key) }
  catch { canSave = false }
  if (raw) {
    try {
      const {seed, soil} = JSON.parse(raw)
      if (Number.isInteger(seed) && seed >= 0 && seed < spots.length &&
          Array.isArray(soil) && soil.length === spots.length &&
          soil.every(v => Number.isInteger(v) && v >= 0 && v < steps.length)) return {seed, soil}
    } catch { /* Ignore malformed local data, never touch any other game. */ }
  }
  return fresh()
}

function save() {
  try { localStorage.setItem(key, JSON.stringify(world)); canSave = true }
  catch { canSave = false }
}

function snapshot() {
  return {world: {seed: world.seed, soil: [...world.soil]}, tool, target}
}

function commit(before) {
  undo.push(before)
  if (undo.length > 32) undo.shift()
  save()
  render()
}

// Dust is hand-carved. Water and sunlight spread through connected patches
// of the same kind. A ring of dry terrain breaks the chain.
function apply(index, step) {
  const next = step === -1 ? 0 : step + 1
  const pending = [index]
  while (pending.length) {
    const i = pending.pop()
    if (world.soil[i] !== (step === -1 ? 1 : step)) continue
    world.soil[i] = next
    if (step === 1 || step === 3) pending.push(...nearby[i])
  }
}

// Hold the tool fixed until pointerup. A sweep can change each patch only
// once, and is one undo even when a channel fills several basins.
function start(index, fill, pointerId) {
  if (stroke || world.soil[index] === 4) return
  if (fill && world.soil[index] !== 1) return
  if (!fill && world.soil[index] !== tool) {
    target = index
    tool = world.soil[index]
    render()
    return
  }
  stroke = {before: snapshot(), step: fill ? -1 : tool, pointerId}
  visit(index)
}

function visit(index) {
  if (world.soil[index] !== (stroke.step === -1 ? 1 : stroke.step)) return
  apply(index, stroke.step)
  target = index
  renderBeds()
}

function finish() {
  if (!stroke) return
  const {before, step} = stroke
  stroke = null
  tool = step + 1
  commit(before)
}

function restore() {
  finish()
  if (!undo.length) return
  ;({world, target, tool} = undo.pop())
  save()
  render()
}

function choose(step) {
  if (stroke || !world.soil.includes(step)) return
  tool = step
  render()
}

function render() {
  const {soil} = world
  const count = soil.filter(v => v === 4).length
  const done = count === spots.length
  if (done) tool = 4
  else if (tool === 4 || !soil.includes(tool)) tool = Math.max(...soil.filter(v => v < 4))
  if (soil[target] !== tool) target = soil.indexOf(tool)

  $('score').textContent = count + ' / ' + spots.length
  $('goal').textContent = missions[tool][0]
  $('hint').textContent = missions[tool][1]
  $('undo').disabled = !undo.length
  $('again').hidden = !done
  document.querySelector('.dock').hidden = done
  $('storage').textContent = canSave ? 'Your garden saves on this device.' : 'Storage unavailable. Play lasts until you leave.'
  tools.forEach((b, i) => {
    b.setAttribute('aria-pressed', tool === i)
    b.disabled = !soil.includes(i)
  })
  renderBeds()
}

function renderBeds() {
  const {soil} = world
  const life = soil.filter(v => v === 4).length / spots.length
  $('green').setAttribute('opacity', life * .95)
  $('air').setAttribute('opacity', life)
  $('grass-tufts').style.opacity = life
  $('friend').style.display = life === 1 ? '' : 'none'
  let paths = ''
  soil.forEach((step,i) => {
    const bed = beds.children[i]
    const [x,y] = spots[i]
    const previous = Number(bed.dataset.soil)
    if (step !== previous) {
      bed.dataset.soil = step
      bed.setAttribute('aria-label', 'Patch ' + (i + 1) + ': ' + steps[step])
      const art = bed.firstElementChild
      art.innerHTML = patch(step, (world.seed + i) % spots.length)
      if (step > previous) {
        art.firstElementChild.classList.add('changed')
        sparkle(x, y, step)
      }
    }
    bed.classList.toggle('eligible', step === tool && tool < 4)
    bed.classList.toggle('target', i === target && tool < 4)
    for (const j of nearby[i]) {
      if (j <= i || Math.min(soil[j],step) < 1) continue
      const hue = Math.min(soil[j],step) === 1 ? '#8d83c7' :
        Math.max(step,soil[j]) >= 3 ? '#5dc99f' : '#4ee9f3'
      paths += `<path d="M${x} ${y}L${spots[j].join(' ')}" stroke="${hue}" stroke-width="14"/>`
    }
  })
  $('paths').innerHTML = paths
}

function patch(stage, kind) {
  const pebbles = `translate(${(kind%3-1)*8} ${kind%2 ? -2 : 3}) rotate(${kind*6-18}) scale(${kind%2 ? -.9 : 1} 1)`
  const inner = [
    `<ellipse rx="87" ry="50" fill="url(#patch)"/>
     <g transform="${pebbles}">
     <ellipse rx="18" ry="9" cx="-32" cy="-8" fill="#9491cb"/>
     <ellipse rx="17" ry="7" cx="-32" cy="-6" fill="#aba7df"/>
     <ellipse rx="9" ry="5" cx="16" cy="18" fill="#9d95d3"/>
     <use href="#rock" transform="translate(35 -12) scale(.66)"/>
     <use href="#rock" transform="translate(49 -2) scale(.3)"/></g>`,
    `<ellipse rx="84" ry="49" fill="url(#hole)"/>
     <ellipse rx="65" ry="30" cy="14" fill="#766fba"/>
     <use href="#rock" transform="translate(-37 24) scale(.55)"/>
     <use href="#rock" transform="translate(20 12) scale(.33)"/>
     <use href="#rock" transform="translate(36 9) scale(.52)"/>
     <use href="#rock" transform="translate(-65 -30) scale(1.1)"/>
     <use href="#rock" transform="translate(71 29) scale(.85)"/>`,
    `<ellipse rx="87" ry="51" fill="#505ca1"/>
     <ellipse rx="86" ry="48" cy="3" fill="url(#blue)"/>
     <ellipse rx="60" ry="33" cy="3" stroke="#b4ffff" stroke-width="2" fill="none" class="ripple"/>
     <path d="M-64 11Q-39 6 -21 9M18 -14Q46 -23 62 -16M30 22H54" stroke="#cdffff" stroke-width="4" fill="none" stroke-linecap="round"/>
     <use href="#star" transform="translate(-37 -17) scale(10)" fill="white"/>`,
    `<ellipse rx="91" ry="53" fill="#1d857f"/>
     <ellipse rx="91" ry="51" cy="-6" fill="url(#meadow)"/>
     <use href="#grass" transform="translate(-54 11) scale(.73)"/>
     <use href="#grass" transform="translate(46 -21) scale(.68)"/>
     <ellipse rx="37" ry="11" fill="#178579" opacity=".44"/>`
  ]
  const growth = stage === 3
    ? '<use href="#plant" x="-40" y="-68" width="80" height="80"/>' :
    stage === 4 ? flower(kind) : ''
  return `<g><ellipse rx="92" ry="55" cy="6" fill="#5a57a6" opacity=".45"/>
    <ellipse rx="92" ry="55" fill="#ece7ff"/>${inner[Math.min(stage,3)]}${growth}</g>`
}

function flower(kind) {
  const tones = ['#ff779a', '#ffba4f', '#c98fff', '#fff9e2', '#88faff', '#ff8cd8', '#ff8861']
  const colour = tones[kind]
  const height = 57 + (kind % 3) * 5
  let petals = ''
  const n = [6,9,5,8,5,7,6][kind]
  for (let k = 0; k < n; k++) {
    petals += `<g transform="rotate(${360*k/n})">
      <ellipse cy="-18" rx="${n > 6 ? 8 : 11}" ry="15" fill="${colour}"/>
      <ellipse cy="-24" rx="3" ry="5" fill="white" opacity=".42"/></g>`
  }
  return `<g class="flower">
    <path d="M0 0Q-12 -20 0 -${height}" fill="none" stroke="#158466" stroke-width="8" stroke-linecap="round"/>
    <use href="#leaf" transform="translate(-3 -6) rotate(12) scale(.78)"/>
    <use href="#leaf" transform="translate(-3 -15) scale(-.85 .85)"/>
    <g transform="translate(0 -${height})">
      ${petals}
      <circle r="14" fill="#cb7750"/><circle cy="-2" r="13" fill="url(#gold)"/>
      <circle cx="-4" cy="-5" r="3" fill="#fffece"/>
    </g>
    <use href="#star" class="twinkle" transform="translate(-41 -45) scale(6)" fill="#ffffcc"/>
    <use href="#petals" x="26" y="6" width="25" height="25" color="${colour}"/>
  </g>`
}

function sparkle(x,y,stage) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const colours = ['','#ecd5ff','#94faff','#cfff79','#ffe780']
  let sparks = ''
  for (let i = 0; i < 10; i++) {
    const a = Math.PI * i / 5
    sparks += `<use href="#star" fill="${i%2 ? colours[stage] : 'white'}"
      transform="translate(${98*Math.sin(a)} ${72*Math.cos(a)}) scale(${6+i%4})"/>`
  }
  $('effects').insertAdjacentHTML('beforeend', `<g transform="translate(${x} ${y-18})"><g class="burst">${sparks}</g></g>`)
  const fx = $('effects').lastElementChild
  setTimeout(() => fx.remove(), 650)
}

function scenery() {
  // The same stars stay put through a resize or reload.
  let seed = 1973
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  let stars = '', specks = '', grass = ''
  for (let i = 0; i < 195; i++) {
    const x = random()*100 + '%', y = random()*100 + '%'
    stars += i%9 === 0
      ? `<svg x="${x}" y="${y}" width="13" height="13"><use href="#star" transform="translate(6 6) scale(5)" fill="#e8f9ff" class="twinkle" style="animation-delay:-${random()*3}s"/></svg>`
      : `<circle cx="${x}" cy="${y}" r="${.5+random()}" opacity="${random()*.72+.15}" fill="#fff"/>`
  }
  for (let i = 0; i < 225; i++) {
    const r = 1 + random() * 4
    specks += `<ellipse rx="${r}" ry="${r*.58}" cx="${random()*720}" cy="${random()*460}" fill="${i%2 ? '#6f60ac' : 'white'}" opacity=".34"/>`
  }
  for (const [x,y] of [[48,236],[142,175],[224,84],[378,170],[490,85],[641,195],[656,319],[575,360],[397,430],[299,450],[164,406],[87,318],[238,307],[472,304]]) {
    grass += `<use href="#grass" transform="translate(${x} ${y}) scale(${.7+random()*.5})"/>`
  }
  document.querySelector('.sky').innerHTML = stars
  $('dust-specks').innerHTML = specks
  $('grass-tufts').innerHTML = grass
  moon.insertAdjacentHTML('beforeend', `<g id="friend" transform="translate(371 64)" pointer-events="none" aria-hidden="true">
    <g class="flower">
      <ellipse cx="-24" cy="-12" rx="16" ry="27" transform="rotate(-35 -24 -12)" fill="#fff1a5"/>
      <ellipse cx="24" cy="-12" rx="16" ry="27" transform="rotate(35 24 -12)" fill="#fff1a5"/>
      <ellipse cx="-21" cy="11" rx="14" ry="16" fill="#ff98bb"/><ellipse cx="21" cy="11" rx="14" ry="16" fill="#ff98bb"/>
      <path d="M-10 -20L-15 -34M10 -20L15 -34" stroke="#492358" stroke-width="4"/>
      <ellipse rx="16" ry="22" fill="#492358"/>
      <path d="M-6 -6V-2M6 -6V-2" stroke="white" stroke-width="4" stroke-linecap="round"/>
      <path d="M-4 6Q0 11 4 6" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>
    </g>
  </g>`)
}

scenery()
spots.forEach(([x,y], i) => {
  beds.insertAdjacentHTML('beforeend', `<g transform="translate(${x} ${y})" role="button" tabindex="0" data-bed="${i}"><g aria-hidden="true"></g><ellipse class="hit" rx="92" ry="55"/></g>`)
})
render()

const at = el => Number(el?.closest('[data-bed]')?.dataset.bed)
beds.addEventListener('pointerdown', e => {
  if (!e.isPrimary || (e.button !== 0 && e.button !== 2)) return
  const index = at(e.target)
  if (Number.isNaN(index)) return
  e.preventDefault()
  beds.setPointerCapture(e.pointerId)
  start(index, e.button === 2, e.pointerId)
})
beds.addEventListener('pointermove', e => {
  if (stroke && e.pointerId === stroke.pointerId) visit(at(document.elementFromPoint(e.clientX, e.clientY)))
})
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  beds.addEventListener(name, e => {
    if (stroke && stroke.pointerId === e.pointerId) finish()
  })
}
beds.addEventListener('contextmenu', e => e.preventDefault())
window.addEventListener('pagehide', finish)
window.addEventListener('blur', finish)

function activate(index) {
  if (stroke || Number.isNaN(index)) return
  start(index, false, null)
  finish()
}
beds.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    if (!e.repeat) activate(at(e.target))
  }
})
beds.addEventListener('click', e => {
  if (e.detail === 0) activate(at(e.target))
})
document.addEventListener('keydown', e => {
  if (help.open || e.repeat || e.altKey) return
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    restore()
  } else if (/^[1-4]$/.test(e.key)) choose(Number(e.key)-1)
})
tools.forEach((button, i) => button.addEventListener('click', () => choose(i)))
$('undo').addEventListener('click', restore)
$('help').addEventListener('click', () => { finish(); help.showModal() })
$('close').addEventListener('click', () => help.close())
$('again').addEventListener('click', () => {
  const before = snapshot()
  world = fresh((world.seed + 1) % spots.length)
  target = 3
  tool = 0
  commit(before)
})
