// Run with node test-practice.mjs. No server or browser dependencies.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'

class Element {
  children = new Map()
  classList = { toggle() {} }
  style = { setProperty() {} }
  set innerHTML(value) {
    const hadDom = !!this.html
    this.html = ''
    this.children.clear()
    if (hadDom && this.focusout) this.focusout()
    this.html = value
  }
  get innerHTML() {
    return this.html || ''
  }
  querySelector(key) {
    if (key.startsWith('[data-hp="hit-') && !(this.html || '').includes(key.slice(1, -1))) return null
    if (!this.children.has(key)) this.children.set(key, new Element())
    return this.children.get(key)
  }
  replaceChildren(child) {
    this.live = child
  }
  addEventListener(name, cb) {
    this[name] = cb
  }
  getBoundingClientRect() {
    return { left: 40, top: 50, width: 100, height: 100 }
  }
  setAttribute() {}
  append() {}
  animate() {}
  removeEventListener(name, cb) {
    if (this[name] === cb) delete this[name]
  }
  remove() {
    this.html = ''
    this.children.clear()
    if (this.focusout) this.focusout()
  }
}

let clock = 0
let counter = 0
const pending = new Map()
function later(cb, delay) {
  pending.set(++counter, { cb, time: clock + delay })
  return counter
}
function flush() {
  let loops = 0
  while (pending.size) {
    assert.ok(++loops < 256, 'animation or timer did not terminate')
    const [id, event] = [...pending].sort((a, b) => a[1].time - b[1].time)[0]
    pending.delete(id)
    clock = event.time
    event.cb(clock)
  }
}
const sandbox = {
    StarportRules:globalThis.StarportRules,
  window: {},
  document: { createElement: () => new Element() },
  performance: { now: () => clock },
  setTimeout: later,
  clearTimeout: (id) => pending.delete(id),
  requestAnimationFrame: (cb) => later(cb, 16),
  cancelAnimationFrame: (id) => pending.delete(id),
}
runInNewContext(readFileSync(new URL('practice.js', import.meta.url), 'utf8'), sandbox)

const runs = [
  ['紫弦', [1, 0, 2]],
  ['璃歌', [1, 1]],
  ['绯雪', [0, 3]],
  ['焰姬', [0, 2]],
  ['绛雪', [0, 2, 'burst']],
  ['瑶光', [0, 1, 1, 2]],
  ['夜莺', [1, 2, 0]],
  ['艾琳', ['burst', 'burst']],
]
const people = runs.map(([name], i) => ({ id: i + 1, name, skill: name, weapon: name }))
const rewards = []
const effects = []
const root = new Element()
const dispose = sandbox.window.mountPractice(root, {
  id: 1,
  people,
  asset: (name) => name,
  sfx() {},
  toast() {},
  level: () => 1,
  first: (id) => !rewards.includes(id),
  won: (id) => rewards.push(id),
  weaponFx(id, x, y) {
    assert.ok(Number.isFinite(x) && Number.isFinite(y))
    effects.push(id)
  },
})
function click(command) {
  const hp = typeof command === 'number' ? 'hit-' + command : command
  const target = root.live.querySelector('[data-hp="' + hp + '"]')
  assert.ok(!target.disabled, hp + ' is disabled')
  target.dataset = { hp }
  target.closest = () => target
  root.live.click({ target, stopPropagation() {} })
  flush()
}
function verdict() {
  return root.live.querySelector('.hp-end').innerHTML
}

// A miss-only run cannot grant the first-win reward.
for (let n = 0; n < 4; n++) click(0)
assert.match(verdict(), /再试一次/)
assert.deepEqual(rewards, [])

for (const { id, name } of people) {
  click('choose-' + id)
  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt) click('reset')
    const before = effects.length
    for (const move of runs[id - 1][1]) click(move)
    assert.match(verdict(), /试炼通过/, name)
    assert.ok(effects.length > before && effects.slice(before).every((actor) => actor === id), name)
    assert.equal(verdict().includes('首胜奖励'), attempt === 0, name)
    assert.deepEqual(
      rewards,
      people.slice(0, id).map((p) => p.id),
      name,
    )
  }
}
// Verify hover AOE preview and single-step undo before final dispose.
click('choose-2')
{
  const mid = root.live.querySelector('[data-hp="hit-1"]')
  mid.dataset = { hp: 'hit-1' }
  mid.closest = () => mid
  root.live.pointerover({ target: mid })
  assert.equal(root.live.querySelector('[data-hp="hit-1"]').querySelector('.hp-preview').textContent, '−2')
  assert.equal(root.live.querySelector('[data-hp="hit-0"]').querySelector('.hp-preview').textContent, '−1')
  assert.equal(root.live.querySelector('[data-hp="hit-2"]').querySelector('.hp-preview').textContent, '−1')
  root.live.pointerleave()
  assert.equal(root.live.querySelector('[data-hp="hit-1"]').querySelector('.hp-preview').textContent, '')
  click(0)
  assert.match(root.live.querySelector('.hp-turns').textContent, /1 \/ 3/)
  click('undo')
  assert.match(root.live.querySelector('.hp-turns').textContent, /0 \/ 3/)
  click(1)
  click(1)
  assert.match(verdict(), /试炼通过/)
}
dispose()
assert.equal(pending.size, 0)
console.log('八人武器试炼通过。未通关不领奖，八次首胜各奖励一次，重复挑战无额外奖励。')
