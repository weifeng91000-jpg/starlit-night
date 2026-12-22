// node test-bestiary.mjs · Verify the public recipe and real Frontier integration offline.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
class Element {
  children = new Map()
  events = new Map()
  attrs = new Map()
  style = { setProperty() {} }
  classList = { add() {}, remove() {}, toggle() {} }
  html = ''
  hidden = false
  open = false
  scrollTop = 0
  set innerHTML(s) {
    assert.doesNotMatch(s, /\b(undefined|NaN)\b/)
    this.children.clear()
    this.html = s
  }
  get innerHTML() {
    return this.html
  }
  replaceChildren() {
    this.innerHTML = ''
  }
  querySelector(selector) {
    if (!this.children.has(selector)) {
      const child = new Element()
      if (selector.startsWith('[data-bf=')) {
        const attrs = this.html.split(selector.slice(1, -1))[1]?.split('>')[0]
        assert.ok(attrs !== undefined, selector)
        child.disabled = attrs.includes('disabled')
      }
      this.children.set(selector, child)
    }
    return this.children.get(selector)
  }
  querySelectorAll() {
    return []
  }
  setAttribute(k, v) {
    this.attrs.set(k, v)
  }
  getAttribute(k) {
    return this.attrs.get(k)
  }
  focus(options) {
    assert.ok(options.preventScroll)
    document.activeElement = this
  }
  addEventListener(k, fn) {
    assert.ok(!this.events.has(k))
    this.events.set(k, fn)
  }
  removeEventListener(k, fn) {
    assert.equal(this.events.get(k), fn)
    this.events.delete(k)
  }
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
    this.events.get('close')?.()
  }
}
const document = new Element()
const world = { window: { matchMedia: () => ({ matches: true }) }, document, setTimeout, clearTimeout }
for (const name of ['icons', 'scenes', 'campaign', 'runtime', 'puzzles', 'frontier-art', 'bestiary', 'frontier']) {
  runInNewContext(readFileSync(new URL(name + '.js', import.meta.url), 'utf8'), world, { filename: name + '.js' })
}
const { Bestiary, Campaign: C, Frontier, Puzzles: P } = world.window
const plain = (s) =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, '')
    .trim()
const press = (node, key, attr = 'bf') => {
  const target = { dataset: { [attr]: key }, closest: () => target }
  node.events.get('click')({ target })
}
const actorLog = []
const actor = {
  mount(target, id, ready) {
    const record = { target, id, ready, poses: [], closed: 0 }
    actorLog.push(record)
    return {
      play(name) {
        record.poses.push(name)
      },
      dispose() {
        record.closed++
      },
    }
  },
}

// Cover all 30 enemies using public definitions alone. Disable every engine
// function, so attempting to construct a fresh battle or reading a hand fails.
const before = JSON.stringify(C.stages)
world.window.Campaign = { stages: C.stages, chapters: C.chapters, strong: C.strong }
const host = new Element()
const click = (key) => press(host, key)
const dispose = Bestiary.mount(host, { stageId: 1, cleared: 30, actor })
const delayed = [],
  poses = ['attack', 'hurt', 'idle']
let kinds = 0
for (const stage of C.stages) {
  const { id, cards } = stage
  const a = actorLog.at(-1)
  assert.equal(a.id, id)
  assert.match(host.html, /class="ft-foe/)
  assert.ok(host.html.includes(stage.name) && host.html.includes(stage.tip) && host.html.includes(stage.rule))
  assert.ok(host.html.includes('整副 14 张'))
  const preview = host.querySelector('.bf-ink')
  assert.equal(preview.hidden, false)
  if (id % 2) {
    a.ready()
    assert.equal(preview.hidden, true)
  } else delayed.push([a, preview])
  for (const name of poses) click(name)
  assert.deepEqual(a.poses, ['idle', ...poses])
  const tiles = [...host.html.matchAll(/data-bf="card-(\d+)"[^>]*>(.*?)<\/button>/gs)]
  kinds += tiles.length
  assert.equal(tiles.length, new Set(cards.map((c) => c.id)).size)
  assert.equal(cards[12].id, cards[13].id)
  const seen = new Set()
  let total = 0
  for (const [, index, html] of tiles) {
    const name = html.match(/<b>([^<]+)/)[1]
    const c = cards.find((c) => c.name === name)
    assert.ok(c && !seen.has(name))
    seen.add(name)
    const qty = +html.match(/×(\d+)/)[1]
    total += qty
    assert.equal(qty, cards.filter((m) => m.id === c.id).length)
    assert.equal(html.includes('主招'), c.id === cards[13].id)
    assert.equal(index === '0', c.id === cards[13].id)
    assert.ok(html.includes('攻 ' + c.attack))
    if (c.shield) assert.ok(html.includes('盾 ' + c.shield))
    if (c.heal) assert.ok(html.includes('疗 ' + c.heal))
    click('card-' + index)
    const detail = host.querySelector('.bf-info').html
    const vs = Object.keys(C.strong)
      .filter((a) => C.strong[a].includes(c.element))
      .join('')
    assert.ok(detail.includes(c.desc) && detail.includes(name))
    assert.ok(plain(detail).includes('用' + vs + '克制' + c.element + '攻+3'))
    assert.equal(host.querySelector('[data-bf="card-' + index + '"]').getAttribute('aria-pressed'), 'true')
    assert.equal(a.closed, 0)
  }
  assert.equal(total, 14)
  click('next')
  assert.equal(a.closed, +(id < 30))
}
assert.equal(actorLog.length, 30)
for (const [a, preview] of delayed.slice(0, -1)) {
  a.ready()
  assert.equal(preview.hidden, false)
}
click('chapter-2')
assert.equal(actorLog.at(-1).id, 6)
host.events.get('keydown')({ key: 'ArrowLeft', preventDefault() {} })
assert.equal(actorLog.at(-1).id, 5)
dispose()
dispose()
assert.ok(actorLog.every((a) => a.closed === 1))
assert.equal(host.events.size, 0)
assert.equal(JSON.stringify(C.stages), before)

const locked = new Element()
Bestiary.mount(locked, { cleared: 0, stageId: 2 })()
assert.equal(locked.html, '')
const first = Bestiary.mount(host, { cleared: 0, stageId: 1 })
assert.match(host.html, /data-bf="next"[^>]* disabled/)
assert.match(host.html, /data-bf="chapter-2"[^>]* disabled/)
for (const k of ['next', 'prev', 'chapter-6', 'attack', 'hurt']) click(k)
assert.ok(host.html.includes(C.stages[0].name))
assert.ok(!host.html.includes(C.stages[1].name))
first()
for (const faulty of [
  {
    mount() {
      throw Error('atlas unavailable')
    },
  },
  {
    mount(_, id, ready) {
      ready()
      return {
        play() {
          throw Error('renderer unavailable')
        },
        dispose() {},
      }
    },
  },
]) {
  const quit = Bestiary.mount(host, { stageId: 7, cleared: 6, actor: faulty })
  click('attack')
  assert.equal(host.querySelector('.bf-ink').hidden, false)
  quit()
}

// Open from the map, every regular fight and every puzzle. Changing the
// inspected opponent must leave the original opponent, selection and save intact.
world.window.Campaign = C
const cast = Object.values(C.heroes)
function setup(st) {
  const root = new Element()
  const end = Frontier.mount(root, {
    st,
    actor,
    cast,
    by: (id) => cast[id - 1],
    tones: Array(9).fill('#ffffee'),
    level: () => 1,
    asset: (x) => x,
    img: (id) => 'asset' + id,
    sfx() {},
    toast() {},
    save: assert.fail,
    win: assert.fail,
    puzzleWin: assert.fail,
  })
  const modal = root.querySelector('.ft-modal')
  const view = root.querySelector('.ft-view')
  const ft = (key) => press(root, key, 'ft')
  function visit(id) {
    const save = JSON.stringify(st)
    const screen = () => [
      view.html,
      root.querySelector('.ft-readout').html,
      root.querySelector('.ft-control').html,
    ]
    const previous = screen()
    assert.ok(view.html.includes('data-ft="brief"'))
    ft('brief')
    assert.ok(modal.html.includes(C.stages[id - 1].name))
    modal.scrollTop = 83
    ft('bestiary')
    assert.equal(modal.getAttribute('aria-label'), '敌情图鉴')
    const panel = modal.querySelector('.bf-host')
    assert.equal(actorLog.at(-1).id, id)
    press(panel, 'attack')
    press(panel, 'card-1')
    press(panel, 'chapter-1')
    assert.equal(actorLog.at(-1).id, 1)
    press(panel, 'return')
    assert.equal(modal.scrollTop, 83)
    assert.ok(modal.html.includes(C.stages[id - 1].name))
    assert.equal(panel.events.size, 0)
    ft('bestiary')
    assert.equal(actorLog.at(-1).id, id)
    if (id % 2) modal.close()
    else ft('close')
    assert.equal(modal.open, false)
    assert.equal(actorLog.at(-1).closed, 1)
    assert.deepEqual(screen(), previous)
    assert.equal(JSON.stringify(st), save)
  }
  return { ft, modal, visit, end }
}
const profile = (n) => ({
  music: true,
  pool: { owned: [1, 2], tickets: 9 },
  campaign: { ...C.initial(), cleared: n },
})
{
  const { ft, modal, visit, end } = setup(profile(0))
  visit(1)
  ft('node-2')
  ft('brief')
  assert.match(modal.html, /data-ft="bestiary" disabled/)
  ft('bestiary')
  assert.notEqual(modal.getAttribute('aria-label'), '敌情图鉴')
  ft('close')
  ft('node-1')
  ft('brief')
  ft('bestiary')
  end()
  assert.equal(actorLog.at(-1).closed, 1)
}
for (const s of C.stages) {
  const st = profile(s.id - 1)
  assert.ok(C.start(st.campaign, s.id, [1, 2], 'dawn', [1, 2], 33))
  const { ft, visit, end } = setup(st)
  ft('card-0')
  visit(s.id)
  end()
}
for (const board of P.boards) {
  const st = profile(board.unlock)
  const { ft, visit, end } = setup(st)
  ft('atlas-' + board.chapter)
  ft('puzzle-' + board.id)
  ft('card-0')
  visit(board.stage)
  end()
}
assert.equal(document.events.size, 0)
assert.ok(actorLog.every((a) => a.closed === 1))
console.log(
  '敌情图鉴通过。30 关共 ' +
    kinds +
    ' 组招式，逐张验证 420 张牌、主招、克制与张数。30 场战斗、18 题残局无损返回，关闭与迟到的立绘回调均通过。',
)
