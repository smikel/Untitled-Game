// Use fresh browser contexts only. No server or development hooks required.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const {resolve} = require('node:path')
const entry = process.env.MOON_URL || pathToFileURL(resolve(__dirname,'../space/index.html')).href
const key = 'matter-moonbloom-v1'

async function run(browser, width, height, touch) {
  const p = await browser.newPage({
    viewport:{width,height}, hasTouch:touch, isMobile:touch,
    reducedMotion: 'reduce'
  })
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  // Record reads too. A normal/panda save should never be consulted.
  await p.addInitScript(() => {
    window.accesses = []
    for (const op of ['getItem','setItem','removeItem','clear']) {
      const fn = Storage.prototype[op]
      Storage.prototype[op] = function(...args) {
        window.accesses.push(args[0])
        return fn.apply(this,args)
      }
    }
    indexedDB.open = () => window.accesses.push('IndexedDB')
  })
  await p.goto(entry)
  const press = selector => p.locator(selector)[touch ? 'tap' : 'click']({timeout:3000})
  const patch = i => press(`[data-bed="${i}"] .hit`)
  const state = () => p.evaluate(() => [...document.querySelectorAll('[data-bed]')].map(el => el.dataset.soil).join(''))
  const score = () => p.locator('#score').textContent()
  const check = async expected => assert.equal(await state(),expected)
  const point = async i => {
    const r = await p.locator('.hit').nth(i).boundingBox()
    return {x:r.x+r.width/2,y:r.y+r.height/2}
  }
  async function sweep(indices) {
    const points = await Promise.all(indices.map(point))
    if (touch) {
      const cdp = await p.context().newCDPSession(p)
      const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', {type,touchPoints})
      await send('touchStart',[points.shift()])
      for (const pos of points) await send('touchMove',[pos])
      await send('touchEnd',[])
      await cdp.detach()
    } else {
      await p.mouse.move(points[0].x,points[0].y)
      await p.mouse.down()
      for (const pos of points.slice(1)) await p.mouse.move(pos.x,pos.y,{steps:6})
      await p.mouse.up()
    }
  }
  async function layout() {
    const invalid = await p.evaluate(() => {
      const selectors = '.hit, header button, .dock button, #again'
      return [...document.querySelectorAll(selectors)].filter(el => {
        const r = el.getBoundingClientRect()
        return r.width && (r.width < 44 || r.height < 44 || r.x < 0 || r.y < 0 ||
               r.right > innerWidth + .1 || r.bottom > innerHeight + .1)
      }).map(el => el.outerHTML.slice(0,120))
    })
    assert.deepEqual(invalid,[],`${width}px: controls or beds cropped / below 44px`)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await layout()
  await check('0000000')
  await press('#help')
  assert(await p.locator('dialog').isVisible())
  await press('#close')
  assert(await p.locator('#undo').isDisabled())
  await patch(3)
  await check('0001000')
  assert.equal(await p.locator('h1').textContent(),'Pour some water')
  await layout()
  if (!touch) {
    const {x,y} = await point(3)
    await p.mouse.click(x,y,{button:'right'})
    await check('0000000')
    await press('#undo')
    await check('0001000')
    await p.keyboard.press('Control+z')
    await check('0000000')
    await p.locator('[data-bed="3"]').focus()
    await p.keyboard.press('Enter')
    await check('0001000')
    await p.keyboard.press('Space')
  } else await patch(3)
  await check('0002000')
  await patch(3)
  await check('0003000')
  await patch(3)
  await check('0004000')
  assert.equal(await score(),'1 / 7')
  await patch(3)
  await check('0004000')
  assert(await p.evaluate(key => accesses.every(k => k === key), key))
  await p.reload()
  await check('0004000')
  await patch(0)
  await press('[data-tool="0"]')
  await patch(6) // The flower at centre keeps these craters separate.
  await patch(0)
  await check('2004001')
  await press('#undo')
  await check('1004001')
  await press('#undo')
  await press('#undo')
  await check('0004000')
  const ring = [0,1,4,6,5,2,0] // Return over the first patch, still one layer.
  await sweep(ring)
  await check('1114111')
  await press('#undo')
  await check('0004000')
  await sweep(ring)
  await patch(6)
  await check('2224222')
  await sweep(ring)
  await check('3334333')
  await patch(2)
  await check('4444444')
  assert.equal(await score(),'7 / 7')
  assert(await p.locator('#friend').isVisible())
  await layout()
  await press('#again')
  await check('0000000')
  await press('#undo')
  await check('4444444')
  assert(await p.evaluate(key => accesses.every(k => k === key), key))
  await p.reload()
  await check('4444444')
  await press('#again')
  await check('0000000')
  if (!touch) {
    await p.evaluate(key => localStorage.setItem(key,'{"seed":1,"soil":[-1,2]}'),key)
    await p.reload()
    await check('0000000')
    await p.addInitScript(() => {
      Object.defineProperty(window,'localStorage',{get(){throw Error('No storage')}})
    })
    await p.reload()
    await patch(3)
    await check('0001000')
    await press('#help')
    assert.match(await p.locator('#storage').innerText(),/unavailable/)
  }
  assert.deepEqual(errors,[])
  await p.close()
  console.log(`Moonbloom ${width}×${height} ${touch ? 'touch' : 'mouse + keyboard'} passed`)
}

;(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {
    for (const size of [[1366,768,false],[320,568,true],[390,844,true],[568,320,true],[844,390,true]]) {
      await run(browser,...size)
    }
  } finally { await browser.close() }
})().catch(err => {console.error(err);process.exitCode = 1})
