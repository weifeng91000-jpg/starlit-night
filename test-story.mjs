// Node-only, no browser or external dependencies. Exercises the actual story,
// battle, tickets and cooperation handlers via a small, in-memory DOM substitute.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
const src = (name) => readFileSync(new URL(name + '.js', import.meta.url), 'utf8')
class Node {
  nodes = new Map()
  classList = {
    data: new Set(),
    add(k) {
      this.data.add(k)
    },
    remove(k) {
      this.data.delete(k)
    },
    contains(k) {
      return this.data.has(k)
    },
    toggle(k, v = !this.contains(k)) {
      if (v) this.add(k)
      else this.remove(k)
    },
  }
  style = { setProperty() {}, removeProperty() {} }
  dataset = {}
  attrs = {}
  open = false
  innerHTML = ''
  textContent = ''
  querySelector(k) {
    if (!this.nodes.has(k)) this.nodes.set(k, new Node())
    return this.nodes.get(k)
  }
  querySelectorAll() {
    return []
  }
  get firstChild() {
    return this.querySelector('child')
  }
  getBoundingClientRect() {
    return { x: 0, y: 0, left: 0, top: 0, width: 960, height: 440 }
  }
  setAttribute(k, v) {
    this.attrs[k] = v
  }
  replaceChildren(node) {
    this.nodes.set('child', node)
  }
  contains() {
    return false
  }
  appendChild(n) {
    this.nodes.set('child', n)
  }
  append() {}
  addEventListener(k, f) {
    this['on' + k] = f
  }
  remove() {}
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
  }
  animate() {}
  pause() {}
  play() {
    return Promise.resolve()
  }
}
const doc = new Node()
doc.removeEventListener = () => {}
doc.body = new Node()
doc.createElement = () => new Node()
const qs = (k) => doc.querySelector(k)
const effects = []
let backup
let saved,
  summon,
  frame,
  clock = 0,
  tid = 0
const timers = new Map()
function flush() {
  let count = 0
  while (timers.size) {
    assert.ok(count++ < 128, 'timer loop')
    const [key, [at, f]] = [...timers].sort((a, b) => a[1][0] - b[1][0])[0]
    timers.delete(key)
    clock = at
    f()
  }
}
const sandbox = {
  document: doc,
  icon: () => '',
  crest: '',
  scenery: (k) => '<svg data-demo="' + k + '"></svg>',
  weaponFx: (who, ...coord) => {
    assert.ok(who >= 1 && who <= 8)
    assert.ok(coord.every(Number.isFinite))
    effects.push(who)
  },
  localStorage: {
    getItem: (key) => key.endsWith('.before-import') ? backup : saved,
    setItem: (key, v) => {
      if (key.endsWith('.before-import')) return backup = v
      assert.equal(key, 'starnight.scarlet.3d.v1')
      saved = v
    },
  },
  performance: { now: () => clock },
  Math: Object.assign(Object.create(Math), { random: () => 0.1 }),
  setTimeout: (f, ms = 0) => {
    timers.set(++tid, [clock + ms, f])
    return tid
  },
  clearTimeout: (id) => timers.delete(id),
  requestAnimationFrame: (f) => ((frame = f), 1),
  cancelAnimationFrame: () => (frame = null),
}
sandbox.StarportRules = globalThis.StarportRules
sandbox.window = sandbox
const load = (name) => runInNewContext(src(name), sandbox, { filename: name + '.js' })
load('lobbyicons')
load('score')
load('archive')
load('campaign')
load('preferences')
load('tryst')
load('lobby')
load('story')
load('battle')
load('summon')
const script = runInNewContext('SCRIPT', sandbox)
sandbox.Pool.mount = (_, opts) => {
  summon = opts
  return () => {}
}
load('runtime')
load('main')
const G = sandbox.G
const state = () => JSON.parse(saved)
const view = (name) => assert.equal(doc.body.className, 'mode-' + name)
const replies = () => qs('#replies').innerHTML
function skipTo(command) {
  view('read')
  G.skip()
  assert.ok(replies().includes(command), command + ' unavailable: ' + replies().slice(0, 220))
}
function battleTap(action) {
  const root = qs('#app').firstChild.firstChild
  const actions = root.querySelector('.hb-actions').innerHTML
  if (action !== 'aid')
    assert.ok(
      actions.includes('data-hb="' + action + '"'),
      'Missing battle control ' + action + ' in ' + actions.slice(0, 250),
    )
  root.onclick({
    target: {
      closest: (k) =>
        action === 'aid' ? k === '.hb-aid' : k === '[data-hb]' ? { dataset: { hb: String(action) } } : null,
    },
  })
  flush()
}
function start(id, buttons, expect) {
  G.restart(id)
  skipTo('G.prep()')
  G.prep()
  if (summon?.pool.draws === 0) {
    view('summon')
    const result = sandbox.Pool.draw(summon.pool, 1, () => 0.01)
    assert.equal(result.length, 1)
    summon.afterDraw(result)
    summon.proceed()
  }
  const tickets = state().pool.tickets,
    first = !state().battles[id]
  view('prep')
  G.fight()
  view('battle')
  for (const act of buttons) {
    if (act === 'perfect') {
      assert.ok(frame)
      frame(clock + 1750)
    } else battleTap(act)
  }
  if (first) {
    view('film')
    qs('video').onended()
  }
  view('reward')
  assert.equal(state().pool.tickets, tickets + (first ? 4 : 0))
  assert.deepEqual(state().runs[id].flags, expect)
  G.afterWin()
  view('read')
}
function go(page) {
  skipTo('G.go(' + page + ')')
  G.go(page)
  view('read')
}
function micro(i) {
  skipTo('G.smallChoice(' + i + ')')
  G.smallChoice(i)
  assert.equal(replies(), '')
}
const lesson = { 8: [0, 1], 13: [1], 18: [0, 1], 32: [0], 38: [1] }
function finish(id, k, viewOnly = false) {
  const before = state(),
    v = viewOnly ? before.endings[k].venue : before.runs[id].venue
  skipTo('G.assist()')
  G.assist()
  view('assist')
  for (const num of lesson[v]) {
    const target = new Node()
    target.dataset.n = num
    target.closest = () => target
    qs('#lesson').onclick({ target })
  }
  flush()
  view('end')
  const st = state()
  if (viewOnly) return assert.deepEqual(st, before)
  assert.equal(st.runs[id].phase, 'end')
  assert.equal(st.runs[id].last, k)
  assert.equal(st.pool.tickets, before.pool.tickets + (before.dawns[id] ? 0 : 5))
  assert.equal(st.xp[id], (before.xp[id] || 0) + (before.endings[k] ? 0 : 50))
  assert.equal(st.bonds[id], (before.bonds[id] || 0) + (before.endings[k] ? 0 : 15))
  assert.equal(st.endings[k].venue, v)
  assert.equal(st.endings[k].id, id)
}
function ensureFlag(id, page, tag, excluded) {
  const lines = script[page].lines
  const textFor = (k) => lines.find((x) => x.startsWith(k + '|')).split('|')[1]
  G.skip()
  const played = state()
    .runs[id].history.map((x) => x[1])
    .concat(qs('.said').textContent)
  assert.ok(played.includes(textFor(tag)), tag + ' not seen at page ' + page)
  assert.ok(!played.includes(textFor(excluded)), excluded + ' should be hidden at page ' + page)
}
// Main campaign, audiovisual actions, all branch points and rewards.
start(1, ['aid', 0, 1, 0, 0, 0], { item: '灯' })
go(7)
go(8)
ensureFlag(1, 8, '灯', '曲')
go(9)
go(11)
finish(1, 11)
assert.equal(state().pool.tickets, 9)
G.revisit(8)
go(10)
go(12)
finish(1, 12)
start(1, [1, 1, 1, 0, 0, 0], { item: '曲' })
go(7)
go(13)
ensureFlag(1, 13, '曲', '灯')
go(14)
micro(0)
go(16)
finish(1, 16)
G.revisit(13)
go(15)
micro(1)
go(17)
finish(1, 17)
start(1, [0, 0, 'perfect', 0, 0, 0], { item: '灯' })
go(7)
go(18)
go(19)
go(21)
finish(1, 21)
G.revisit(18)
go(20)
go(22)
go(23)
micro(1)
go(24)
finish(1, 22)
G.revisit(22)
go(25)
finish(1, 22)
const afterAll = state()
assert.equal(afterAll.pool.tickets, 9)
assert.equal(afterAll.bonds[1], 95)
assert.equal(afterAll.xp[1], 400)
start(2, [1, 'aid', 1, 0, 0], { shell: '蓝', protect: '护琴' })
ensureFlag(2, 32, '蓝', '白')
ensureFlag(2, 32, '护琴', '护她')
go(33)
go(35)
ensureFlag(2, 35, '舞台', '盐泉')
finish(2, 33)
start(2, [0, 0, 0, 0, 0], { shell: '白', protect: '护她' })
ensureFlag(2, 32, '白', '蓝')
ensureFlag(2, 32, '护她', '护琴')
go(34)
micro(0)
go(35)
ensureFlag(2, 35, '盐泉', '舞台')
finish(2, 34)
start(3, [1, 'aid', 0, 0, 0], { first: '右', rope: '断' })
assert.match(qs('.said').textContent, /面具/)
ensureFlag(3, 38, '断', '连')
go(39)
go(41)
ensureFlag(3, 41, '烟花', '月见')
finish(3, 39)
start(3, [0, 0, 1, 0, 1, 0, 0], { first: '左', rope: '连' })
assert.match(qs('.said').textContent, /胡须/)
ensureFlag(3, 38, '连', '断')
go(40)
micro(1)
go(41)
ensureFlag(3, 41, '月见', '烟花')
finish(3, 40)
assert.equal(state().pool.tickets, 27)
assert.equal(Object.keys(state().endings).length, 10)
assert.ok([1, 2, 3, 4].every((id) => effects.includes(id)))
G.memories(1)
view('mem')
const beforeWatch = state()
G.watch(11)
finish(1, 11, true)
assert.deepEqual(state(), beforeWatch)
assert.equal(state().pool.tickets, 27)
G.home()
G.quiet()
G.close()
G.revisit(22)
assert.ok(!replies().includes('G.go(23)'))
go(25)
finish(1, 22)
G.revisit(32)
go(34)
go(35)
finish(2, 34)
G.revisit(38)
go(40)
go(41)
finish(3, 40)
assert.equal(state().pool.tickets, 27)
// Reaction missed: the tutorial must always expose a recovery action and no
// repeatable route should award a second set of tickets.
start(1, [1, 0, 0, 0, 0, 0, 0], { item: '曲' })
start(1, [0, 0, 1, 2, 0, 0, 0], { item: '灯' })
start(2, [2, 0, 0, 0, 0], { shell: '白', protect: '护她' })
start(3, [2, 1, 1, 1, 0, 0], { first: '右', rope: '断' })
assert.equal(state().pool.tickets, 27)
console.log(
  '通过：三条邀约、首抽和三场战斗分支、道具联动、快进与小选择、五种协作技、十个结局、回看防重复发奖和舒缓模式。',
)
// The lead and companion use different dispatch paths. Trigger every companion,
// including a delayed fire seal and a reflected hit after a wrong shell.
for (let id = 1; id <= 8; id++) {
  const before = effects.length
  let lead = id === 2 ? 3 : 2
  G.restart(lead)
  skipTo('G.prep()')
  G.prep()
  if (!summon.pool.owned.includes(id)) summon.pool.owned.push(id)
  G.partner(id)
  G.fight()
  battleTap('aid')
  assert.deepEqual(effects.slice(before), [id])
  for (const button of lead === 2 ? [0, 0, 0, 0, 0] : [1, 0, 0, 0]) battleTap(button)
  view('reward')
  assert.equal(effects.slice(before).filter((who) => who === id).length, [5, 6].includes(id) ? 2 : 1)
}
console.log('八位伙伴支援、红莲引爆及月镜反击通过。')

// Lobby selection can change independently of every active campaign slot.
G.home()
const harbor = qs('#app').querySelector('.port')
const pressPort = (dataset) => harbor.onclick({ target: { closest: () => ({ dataset }) } })
const oldRuns = state().runs
for (const id of [1, 3, 2]) {
  pressPort({ girl: '' + id })
  assert.equal(state().featured, id)
  assert.equal(harbor.dataset.scene, '' + id)
  const words = harbor.querySelector('.port-line').innerHTML
  pressPort({ port: 'talk' })
  assert.notEqual(harbor.querySelector('.port-line').innerHTML, words)
}
assert.deepEqual(state().runs, oldRuns)
assert.match(harbor.querySelector('.port-start').innerHTML, /继续邀约/)
pressPort({ port: 'go' })
view(oldRuns[2].phase)
G.afterWin()
G.next()
const secondLine = state().runs[2].pos
assert.equal(secondLine, 1)
G.home()
pressPort({ girl: '1' })
pressPort({ girl: '2' })
pressPort({ port: 'go' })
view('read')
assert.equal(state().runs[2].page, 32)
assert.equal(state().runs[2].pos, secondLine)
assert.equal(state().pool.tickets, 27)
console.log('三位大厅角色切换、文字互动、邀约存档与契约信余额通过。')

// Verify a complete wardrobe independently of the main storyline.
const closet = runInNewContext('Wardrobe', sandbox)
G.reset()
assert.equal(closet.current(state(), 1), 'field')
assert.equal(G.wear(1, 'gala'), false)
G.close()
G.date(1, 'gala', 0)
assert.deepEqual(state().letters, {})
G.date(1, 'night', 1)
view('tryst')
assert.equal(state().bonds[1], 3)
const echo = closet.catalog[1].night.choices[1][4]
G.start(1)
assert.equal(qs('.said').textContent, echo)
G.next()
const pos = state().runs[1].pos
G.home()
G.date(1, 'field', 0)
G.start(1)
assert.equal(state().runs[1].pos, pos)
assert.equal(state().runs[1].echo.route, 1)
G.wear(1, 'night')
start(1, ['aid', 0, 1, 0, 0, 0], { item: '灯' })
assert.equal(closet.current(state(), 1), 'night')
assert.ok(closet.available(state(), 1, 'gala'))
go(7)
assert.match(qs('#app').innerHTML, /rendezvous.png/)
G.home()
const oldJobs = state().runs
for (const id of [1, 2, 3]) {
  for (const key of closet.keys(id)) {
    assert.equal(G.wear(id, key), true)
    assert.equal(state().outfits[id], key)
    const scene = closet.catalog[id][key]
    G.date(id, key)
    assert.ok(qs('#app').innerHTML.includes(scene.question))
    for (const route of [0, 1]) {
      G.date(id, key, route)
      assert.ok(qs('#app').innerHTML.includes(scene.choices[route][3]))
      const bond = state().bonds[id]
      G.date(id, key, route)
      assert.equal(state().bonds[id], bond)
      G.memories(id)
      assert.ok(qs('#app').innerHTML.includes(scene.choices[route][3]))
      const before = state()
      G.date(id, key, route, true)
      assert.deepEqual(state(), before)
    }
    assert.equal(closet.count(state(), id, key), 2)
  }
}
assert.deepEqual(state().runs, oldJobs)
assert.equal(Object.keys(state().letters).length, 14)
assert.equal(state().bonds[1], 23)
assert.equal(state().bonds[2], 12)
assert.equal(state().bonds[3], 12)
console.log('三人七套装扮、十四个回应、私笺回放、首胜解锁、主线呼应、独立存档及防重复奖励通过。')
// 在独立内存档里重放十个结局，保留三人的未完成邀约。beforeWatch 为上述正式路线的十结局存档。
{
  const untouched = saved
  const doc2 = new Node()
  doc2.body = new Node()
  doc2.createElement = () => new Node()
  doc2.removeEventListener = () => {}
  const find = (key) => doc2.querySelector(key)
  const queue = new Map()
  let raw = JSON.stringify(beforeWatch), serial = 0
  const context = {
    document: doc2,
    icon: sandbox.icon, scenery: sandbox.scenery, crest: sandbox.crest, weaponFx() {},
    performance: { now: () => 0 },
    localStorage: {
      getItem: () => raw,
      setItem: (_, text) => { raw = text },
    },
    setTimeout: (f) => (queue.set(++serial, f), serial),
    clearTimeout: (id) => queue.delete(id),
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
  }
  context.StarportRules = globalThis.StarportRules
  context.window = context
  for (const module of ['lobbyicons','score','archive','campaign','preferences','tryst','lobby','story','battle','summon','runtime','main'])
    runInNewContext(src(module), context, { filename: module + '.js' })
  const { G: ui, Archive: A } = context
  const snapshot = () => JSON.parse(JSON.stringify(A.read(A.pack(JSON.parse(raw))).state))
  const advance = (page) => { ui.skip(); ui.go(page) }
  const answer = (n) => { ui.skip(); ui.smallChoice(n) }
  const endScene = (k) => {
    if (k === 33 || k === 34) advance(35)
    if (k === 39 || k === 40) advance(41)
    ui.skip()
    assert.ok(find('#replies').innerHTML.includes('G.assist()'))
    ui.assist()
    for (const n of lesson[beforeWatch.endings[k].venue]) {
      const target = new Node()
      target.dataset.n = n
      target.closest = () => target
      find('#lesson').onclick({ target })
    }
    let limit = 100
    while (queue.size) {
      assert.ok(--limit > 0)
      const [id, fn] = queue.entries().next().value
      queue.delete(id)
      fn()
    }
    assert.equal(doc2.body.className, 'mode-end')
  }
  // 依次选出在舒缓模式会被替换的三个分支，再给三人各留一个新断点。
  ui.revisit(22)
  advance(23)
  answer(0)
  advance(24)
  endScene(22)
  ui.revisit(38)
  advance(40)
  answer(0)
  endScene(40)
  ui.revisit(13)
  advance(14)
  answer(1)
  ui.next()
  ui.revisit(32)
  advance(34)
  answer(1)
  ui.revisit(38)
  advance(40)
  answer(1)
  const initial = snapshot()
  assert.equal(initial.endings[22].page, 24)
  assert.equal(initial.endings[34].picked[34], 0)
  assert.equal(initial.endings[40].picked[40], 0)
  for (const quiet of [false, true]) {
    ui.home()
    if (quiet) { ui.quiet(); ui.close() }
    for (const k of Object.keys(initial.endings).map(Number)) {
      const id = initial.endings[k].id
      ui.memories(id)
      const before = snapshot()
      assert.equal(before.quiet, quiet)
      ui.watch(k)
      assert.equal(doc2.body.className, 'mode-read')
      assert.deepEqual(snapshot(), before)
      ui.back()
      assert.equal(doc2.body.className, 'mode-mem')
      assert.deepEqual(snapshot(), before)
      ui.watch(k)
      endScene(k)
      assert.deepEqual(snapshot(), before, '回看意外改档 ' + k + ' / 舒缓 ' + quiet)
      if (before.moves[id] !== k) {
        assert.ok(find('#app').innerHTML.includes('G.keep()'))
        ui.keep()
        before.moves[id] = k
        assert.deepEqual(snapshot(), before)
      }
      ui.back()
      assert.equal(doc2.body.className, 'mode-mem')
      ui.start(id)
      assert.equal(doc2.body.className, 'mode-read')
      assert.deepEqual(snapshot().runs[id], before.runs[id])
    }
  }
  // 舒缓设置只改变未完成邀约的显示，不代答未读到的选择，也不覆盖已经选过的答案。
  const resumeWith = (id, quiet) => {
    ui.home()
    if (snapshot().quiet !== quiet) { ui.quiet(); ui.close() }
    ui.start(id)
  }
  for (const [id, venue, k] of [[2, 32, 34], [3, 38, 40]]) {
    ui.home()
    if (snapshot().quiet) { ui.quiet(); ui.close() }
    ui.revisit(venue)
    advance(k)
    resumeWith(id, true)
    assert.equal(snapshot().runs[id].picked[k], undefined)
    resumeWith(id, false)
    answer(0)
    const reply = find('.said').textContent
    resumeWith(id, true)
    assert.notEqual(find('.said').textContent, reply)
    assert.equal(snapshot().runs[id].picked[k], 0)
    resumeWith(id, false)
    assert.equal(find('.said').textContent, reply)
    assert.equal(snapshot().runs[id].picked[k], 0)
  }
  assert.equal(saved, untouched)
  console.log('十条结局 × 两种舒缓设置的中途返回、完整回看、指定记忆与在读断点均通过。')
}
