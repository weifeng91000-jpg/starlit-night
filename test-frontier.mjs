// node test-frontier.mjs · exercise the UI's event handlers against the real rules.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
class Element {
  children = new Map()
  events = new Map()
  attrs = new Map()
  style = { setProperty() {} }
  classList = { add() {}, remove() {}, toggle() {} }
  open = false
  html = ''
  set innerHTML(html) {
    this.html = html
    assert.doesNotMatch(html, /\b(undefined|NaN)\b/)
  }
  get innerHTML() {
    return this.html
  }
  querySelector(key) {
    if (!this.children.has(key)) this.children.set(key, new Element())
    return this.children.get(key)
  }
  querySelectorAll() {
    return []
  }
  setAttribute(key, value) {
    this.attrs.set(key, value)
  }
  getAttribute(key) {
    return this.attrs.get(key)
  }
  focus(options) {
    assert.ok(options.preventScroll)
    document.activeElement = this
  }
  addEventListener(k, fn) {
    this.events.set(k, fn)
  }
  removeEventListener(k, fn) {
    assert.equal(this.events.get(k), fn)
    this.events.delete(k)
  }
  replaceChildren() {
    this.children.clear()
  }
  getBoundingClientRect() {
    return { left: 80, top: 30, width: 380, height: 160 }
  }
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
  }
}
const scheduled = new Map()
let tick = 0
const document = new Element()
document.querySelector = () => null
const effects = []
const world = {
  document,
  Math: Object.create(Math),
  window: {
    matchMedia: () => ({ matches: false }),
    weaponFx: (id, x, y) => {
      assert.ok(Number.isFinite(x + y))
      effects.push(id)
    },
  },
  setTimeout(cb, ms) {
    scheduled.set(++tick, { cb, ms })
    return tick
  },
  clearTimeout(id) {
    scheduled.delete(id)
  },
}
for (const name of ['icons', 'scenes', 'summon', 'campaign', 'runtime', 'puzzles', 'debrief', 'frontier-art', 'frontier'])
  runInNewContext(readFileSync(new URL(name + '.js', import.meta.url), 'utf8'), world, { filename: name + '.js' })
const { Campaign: C, Puzzles: P, Frontier, FrontierArt } = world.window
const cast = Object.values(C.heroes)
let st = { pool: { owned: [1, 2], tickets: 1 }, music: true },
  saved,
  exits = 0
const rewards = [],
  notices = [],
  specials = [],
  scenes = []
const ctx = {
  get st() {
    return st
  },
  cast,
  by: (id) => cast[id - 1],
  tones: Array(9).fill('#ffeeee'),
  level: () => 1,
  asset: (s) => 'assets/' + s,
  img: (id) => 'assets/asset' + id + '.webp',
  save() {
    saved = JSON.stringify(st)
  },
  scene(info) {
    scenes.push(info)
  },
  audio() {
    st.music = !st.music
    return st.music
  },
  toast(s) {
    notices.push(s)
  },
  sfx() {},
  home() {
    exits++
  },
  summon() {
    exits++
  },
  puzzleWin(id) {
    st.puzzles ??= []
    if (st.puzzles.includes(id)) return false
    st.puzzles.push(id)
    st.pool.tickets++
    ctx.save()
    return true
  },
  win(id, team, details) {
    assert.equal(st.campaign.battle, null)
    assert.equal(details.win, true)
    assert.deepEqual([...team], [...st.campaign.team])
    rewards.push(id)
    for (const card of details.newTactics || []) specials.push(card.name)
    st.pool.tickets += details.tickets
    return { xp: 10, bond: 2, bonus: '附加信物' }
  },
}
let root, dispose
function load() {
  root = new Element()
  dispose = Frontier.mount(root, ctx)
}
function stop() {
  dispose()
  assert.equal(scheduled.size, 0)
  assert.equal(document.events.size, 0)
  assert.equal(root.events.size, 0)
}
function flush(until = Infinity) {
  for (const [n, event] of [...scheduled.entries()].sort((a, b) => a[1].ms - b[1].ms)) {
    if (event.ms > until) continue
    scheduled.delete(n)
    event.cb()
  }
}
const q = (key) => root.querySelector('.ft-' + key)
const displayed = () =>
  q('modal').open ? q('modal').html : [q('view').html, q('readout').html, q('control').html,
    q('view').html.includes('class="ft-score"') ? q('score').html : ''].join(' ')
function click(ft, wait = true) {
  const fragment = displayed().split('data-ft="' + ft + '"')[1]
  assert.ok(fragment != null, 'expected visible button ' + ft)
  assert.ok(!fragment.split('>')[0].includes('disabled'), 'button disabled ' + ft)
  const target = { dataset: { ft }, closest: () => target }
  document.activeElement = target
  root.events.get('click')({ target })
  if (wait) flush()
}
function key(key) {
  document.events.get('keydown')({ key, target: {}, preventDefault() {} })
}
function restart() {
  stop()
  st = JSON.parse(saved)
  load()
}
load()
assert.match(displayed(), /雾港残灯/)
function testSparring(s){
  const before=JSON.stringify(st)
  const board=C.sparring(s.id)
  assert.ok(board)
  if(s.boss)click('lineupguide')
  click('spar')
  assert.ok(displayed().includes(board.topic))
  assert.ok(!displayed().includes(board.why))
  for(const c of [...board.hand,...board.foes])assert.ok(displayed().includes(c.name))
  for(const i of [0,1]){
    click('spar-'+i)
    const route=board.routes[i]
    assert.ok(displayed().includes(board.why))
    assert.ok(displayed().includes(route.p+' 比 '+route.e))
    assert.ok(displayed().includes('data-ft="spar-'+i+'" aria-pressed="true"'))
  }
  click('spar-reset')
  assert.ok(!displayed().includes(board.why))
  click('close')
  assert.equal(JSON.stringify(st),before)
}
testSparring(C.stages[0])
for (let ch = 1; ch <= 6; ch++) {
  click('chapter-' + ch)
  assert.match(displayed(), new RegExp(C.chapters[ch - 1].name))
  const sites = world.window.StarRuntime.islands[ch - 1]
  assert.equal(sites.length, 5)
  assert.ok(q('view').html.includes('assets/isle' + ch + '.webp'))
  assert.equal((q('view').html.match(/data-ft="node-/g) || []).length, 5)
  const chart = readFileSync('assets/isle' + ch + '.webp')
  assert.equal(chart.toString('ascii', 8, 12), 'WEBP')
  assert.ok(chart.length < 155 * 1024)
  for (const s of C.stages.filter((s) => s.chapter === ch)) {
    click('node-' + s.id)
    assert.match(displayed(), new RegExp(s.name))
    const [x,y,landmark] = sites[(s.id - 1) % 5]
    assert.ok(x>6 && x<94 && y>9 && y<86)
    const selected = q('view').html
    assert.ok(selected.includes('data-ft="node-' + s.id + '" aria-pressed="true"'))
    assert.ok(selected.includes('title="' + landmark + ' · ' + s.name + '" style="left:' + x + '%;top:' + y + '%"'))
    assert.ok(selected.includes('assets/form' + s.id + '.webp'))
    assert.equal(readFileSync('assets/form' + s.id + '.webp').toString('ascii',8,12), 'WEBP')
    assert.doesNotMatch(q('view').html, /data-ft="lineupguide"/)
    click('brief')
    assert.ok(displayed().includes(s.story))
    click('close')
    const art = FrontierArt.foe(s)
    const local = [...art.matchAll(/ id="([^"]+)"/g)].map((r) => r[1])
    assert.equal(new Set(local).size, local.length)
    for (const [, ref] of art.matchAll(/url\(#([^)]+)\)/g)) assert.ok(local.includes(ref))
  }
}
click('return')
click('rules')
assert.match(displayed(), /连携/)
assert.match(displayed(), /让局也会让敌人保住亮出的牌/)
click('close')
click('decks')
click('deck-nova')
assert.match(displayed(), /解锁/)
click('close')
click('roster')
q('modal').scrollTop = 45
click('hero-3')
assert.equal(q('modal').scrollTop, 45)
assert.equal(document.activeElement, q('modal').querySelector('[data-ft="hero-3"]'))
assert.match(displayed(), /1-3/)
click('close')
click('audio')
assert.equal(st.music, false)
click('start')
assert.equal(scenes.at(-1).battle, true)
assert.equal(st.campaign.battle.round, 1)
click('intent')
assert.match(displayed(), /点手牌上方的伤害数字/)
click('close')
click('pile')
const openingPile = displayed()
assert.match(openingPile, /余牌顺序未知/)
assert.equal(openingPile.match(/ft-held/g).length, 6)
assert.equal(openingPile.match(/ft-stock/g).length, 8)
assert.doesNotMatch(openingPile, /ft-used|残局牌序/)
click('stock-pile')
const poolForecast=displayed()
assert.match(poolForecast,/余牌试算/)
assert.match(poolForecast,/不代表抽取顺序或概率/)
click('pile')
assert.equal(displayed(),openingPile)
click('close')
st.campaign.battle.player.pile.reverse()
click('pile')
assert.equal(displayed(), openingPile)
click('stock-pile')
assert.equal(displayed(),poolForecast)
st.campaign.battle.player.pile.reverse()
click('close')
click('card-0')
click('detail')
assert.match(displayed(), /拍末生命/)
{
  const original=JSON.stringify(st)
  click('compare')
  assert.equal((displayed().match(/data-ft="cpick-/g)||[]).length,6)
  click('cpick-3')
  assert.match(displayed(), /对比 /)
  click('cpin')
  assert.match(displayed(), /已设基准/)
  click('close')
  assert.ok(q('readout').html.includes(C.view(st.campaign.battle).hand[0].name))
  key('c')
  click('cpick-1')
  const compareSaved=displayed()
  click('stock-hand')
  assert.match(displayed(),/回到手牌对照/)
  click('cback')
  assert.equal(displayed(),compareSaved)
  click('cuse')
  assert.ok(q('readout').html.includes(C.view(st.campaign.battle).hand[1].name))
  assert.equal(original,JSON.stringify(st))
  click('card-0')
}
const before = st.campaign.battle.intent
click('swap')
assert.equal(st.campaign.battle.intent, before)
assert.match(notices.at(-1), /换下.*抽到/)
assert.doesNotMatch(q('readout').html, /换下/)
assert.ok(q('readout').html.includes(C.view(st.campaign.battle).hand[0].name))
click('pause')
click('home')
assert.equal(exits, 1)
restart()
assert.equal(scenes.at(-1).battle, true)
click('pass')
assert.match(displayed(), /6 → 6 张/)
assert.match(displayed(), /少摸 3 张/)
assert.ok(displayed().includes(C.view(st.campaign.battle).intent.name))
assert.doesNotMatch(displayed(), /带入下一局的星能/)
click('yield')
assert.equal(st.campaign.battle.phase, 'round')
assert.match(q('view').html, /我方让局/)
assert.doesNotMatch(q('view').html, /生命各|同分我方胜|双方归零/)
restart()
click('next')
click('pass')
assert.match(displayed(), /本场战斗将会落败/)
assert.doesNotMatch(displayed(), /下局手牌/)
click('yield')
assert.equal(st.campaign.battle, null)
assert.match(displayed(), /惜败/)
assert.equal(rewards.length, 0)
click('retry')
click('pause')
click('retreat')
click('quit')
assert.equal(st.campaign.battle, null)
assert.equal(scenes.at(-1).battle, false)
// Pointer capture can be lost when iOS switches apps. A cancelled gesture
// must leave the turn intact, and releasing above the table commits once.
click('start')
function drag(kind, {primary=true,miss=false,side=false}={}) {
  const target = new Element()
  target.dataset = { ft: 'card-0' }
  target.setPointerCapture = () => { if(miss)throw Error('pointer no longer active') }
  target.closest = () => target
  const event = { button: 0, isPrimary:primary, pointerId: 1, clientX: 150, clientY: 550, target }
  root.events.get('pointerdown')(event)
  event.clientY = 370
  root.events.get('pointermove')(event)
  if(side){event.clientX+=240;event.clientY=460}
  root.events.get(kind)({ ...event, type: kind })
}
drag('pointerup',{miss:true})
key('Escape')
assert.ok(q('modal').open)
click('close')
drag('pointerup',{primary:false})
drag('pointerup',{side:true})
drag('lostpointercapture')
drag('pointercancel')
assert.equal(st.campaign.battle.turn, 1)
drag('pointerup')
assert.equal(st.campaign.battle.turn, 2)
click('play', false)
assert.equal(st.campaign.battle.turn, 2)
restart()
click('pause')
click('retreat')
click('quit')
// A deterministic first battle, including reloads during active animation.
function begin(id, seed) {
  C.start(st.campaign, id, st.campaign.team, st.campaign.deck, st.pool.owned, seed, ctx.level, st)
  ctx.save()
  restart()
}
let tiedPreviews = 0
function optimal(reload = false) {
  for (let steps = 0; st.campaign.battle; steps++) {
    assert.ok(steps < 22)
    const b = st.campaign.battle,
      h = C.hint(b)
    if (h.type === 'next') click('next')
    else if (h.type === 'pass') {
      click('pass')
      click('yield')
    } else {
      click('hint')
      if (h.type === 'play') {
        key(String(h.index + 1))
        const out = C.preview(b, h.index, !!h.boost)
        const tied = out.winner && out.player.hp === out.enemy.hp
        if(out.winner){
          assert.ok(q('control').html.includes(out.winner==='player'?'ft-take':'ft-lose'))
          assert.match(q('control').html, /aria-description=/)
        }else assert.doesNotMatch(q('control').html,/ft-outcome/)
        if (tied) {
          tiedPreviews++
          const note = out.player.hp ? '生命各 ' + out.player.hp : '双方归零'
          assert.ok(q('readout').html.includes(note))
          assert.ok(q('control').html.includes(note))
          assert.ok(q('readout').html.includes('盾 ' + out.player.shield + ' 比 ' + out.enemy.shield))
          click('detail')
          assert.ok(displayed().includes(note))
          click('close')
        } else assert.doesNotMatch(q('readout').html, /ft-tie/)
        click('play', false)
        for (const side of ['player','enemy']) {
          assert.equal(b[side].hp,out[side].hp)
          assert.equal(b[side].shield,out[side].shield)
          assert.equal(b[side].energy,out[side].energy)
        }
        if (reload && b.phase === 'play') restart()
        else flush()
        if (tied) assert.ok(q('view').html.includes('盾 ' + out.player.shield + ' 比 ' + out.enemy.shield))
      } else click('swap')
    }
  }
}
begin(1, 1)
click('hint')
click('play', false)
flush(350)
assert.match(q('score').html, /--before:100%;--flash:var\(--red\)/)
flush()
click('hint')
assert.match(q('readout').html, /蓄势\+2 · 克制\+3 · 映月连携 攻\+2穿盾/)
optimal(true)
assert.ok(rewards.includes(1))
assert.equal(st.pool.tickets, 2)
assert.match(displayed(), /附加信物/)
assert.match(displayed(), /赤羽/)
click('log')
click('close')
click('advance')
assert.match(displayed(), /金须灰蛾/)
st.pool.owned.push(3)
click('roster')
click('team-1')
click('hero-3')
click('recruit')
assert.deepEqual([...st.campaign.team], [1, 3])
click('decks')
click('deck-cinder')
click('equip')
assert.equal(st.campaign.deck, 'cinder')
begin(1, 2)
optimal()
assert.equal(st.pool.tickets, 2)
assert.ok(effects.length)
key('Escape')
// Replaying a cleared encounter returns to that pin so a missed seal can
// be tried again. Advancing the campaign is an explicit separate action.
assert.ok(q('view').html.includes('data-ft="node-1" aria-pressed="true"'))
click('node-2')
assert.ok(q('view').html.includes('data-ft="node-2" aria-pressed="true"'))
// Run an entire expedition through rendered controls. Use fixed seeds but
// allow retries so tuning a boss does not rely on a single initial hand.
function playThrough(firstAction) {
  for (let seed = 1; seed <= 40; seed++) {
    world.Math.random = () => seed / 4294967296
    click(seed === 1 ? firstAction : 'retry')
    const current = C.stages[st.campaign.battle.stageId - 1]
    assert.equal(st.campaign.battle.version, current.id >= 4 ? 2 : 1)
    assert.equal(scenes.at(-1).boss, current.boss)
    assert.equal(scenes.at(-1).chapter, current.chapter)
    optimal()
    if (displayed().includes('附加信物')) return
  }
  assert.fail('failed to win in 40 deals')
}
for (const stage of C.stages.slice(1)) {
  const prior = st.pool.tickets
  testSparring(stage)
  if (stage.boss) {
    const save = JSON.stringify(st)
    const map = q('view').html
    click('lineupguide')
    assert.ok(displayed().includes(stage.name))
    assert.match(displayed(), /仅供参考/)
    assert.doesNotMatch(displayed(), /胜率|data-ft="start"|data-ft="recruit"|data-ft="equip"/)
    if (stage.id === 20) assert.match(displayed(), /紫弦.*绯雪.*折光/s)
    if (stage.id === 25) assert.match(displayed(), /许愿潮音.*山茶破阵/)
    click('close')
    assert.equal(JSON.stringify(st), save)
    assert.equal(q('view').html, map)
  }
  playThrough('start')
  assert.equal(st.campaign.cleared, stage.id)
  assert.equal(st.pool.tickets, prior + stage.tickets)
  if (stage.boss) assert.ok(displayed().includes(stage.ending))
  const kit = C.decks.find((d) => d.unlock === stage.id)
  if (kit) {
    click('deck-' + kit.id)
    click('equip')
    assert.equal(st.campaign.deck, kit.id)
  }
  if (stage.id < C.stages.length) click('advance')
}
assert.equal(st.pool.tickets, 43)
assert.ok(tiedPreviews > 0)
assert.match(displayed(), /星港重明/)
playThrough('retry')
assert.equal(st.pool.tickets, 44)
assert.equal(st.campaign.cleared, 30)
stop()
// The hint explains spending a low-value card versus saving a full hand.
for (const [seed, path, explanation] of [[2, [1, 4, 2], /耗掉敌方「吞舟」/], [6, [5, 5, 1], /建议让局/]]) {
  st = { pool: { owned: [1, 2, 3], tickets: 1 }, campaign: { ...C.initial(), cleared: 9 } }
  const b = C.start(st.campaign, 10, [1, 2], 'tide', st.pool.owned, seed)
  for (const n of path) C.act(b, { type: 'play', index: n - 1 })
  load()
  click('hint')
  assert.match(q('readout').html, /保留强牌/)
  assert.match(q('view').querySelector('[data-ft="swap"]').getAttribute('aria-label'),/建议换牌，换下/)
  click('swap')
  const saved = JSON.stringify(st)
  click('hint')
  assert.match(q('readout').html, explanation)
  if (seed===6) assert.match(q('view').querySelector('[data-ft="pass"]').getAttribute('aria-label'),/建议让局/)
  assert.equal(JSON.stringify(st), saved)
  stop()
}
st = {
  pool: { owned: [1, 2, 3], tickets: 1 },
  campaign: { ...C.initial(), cleared: 24, deck: 'oath', relic: 38 },
  endings: { 39: { id: 3, venue: 38 } },
}
load()
click('lineupguide')
assert.match(displayed(), /红线铃铛无法触发/)
assert.equal(st.campaign.relic, 38)
stop()
// Candidate handoff from the roster or the summon results is always a
// preview. It cannot mutate a live match, and either seat can be replaced.
st = { pool: { owned: [1, 2, 3], tickets: 1 }, music: true }
ctx.candidate = '3'
load()
assert.match(displayed(), /替换璃歌/)
click('team-0')
assert.match(displayed(), /替换紫弦/)
assert.deepEqual([...st.campaign.team], [1, 2])
click('recruit')
assert.deepEqual([...st.campaign.team], [3, 2])
click('start')
ctx.candidate = 1
restart()
assert.ok(!q('modal').open)
assert.match(notices.at(-1), /锁定/)
assert.deepEqual([...st.campaign.battle.team], [3, 2])
click('pause')
click('retreat')
click('quit')
assert.match(displayed(), /换上紫弦/)
click('close')
stop()
// Each protagonist can replace exactly one skill. Verify unlocks from
// the story, saved choices and a reward for actual use, only once.
st = { pool: { owned: [1, 2], tickets: 1 }, music: true, letters: { '1-field-0': true }, bonds: { 2: 12 } }
ctx.candidate = 3
load()
assert.ok(!q('modal').open)
delete ctx.candidate
click('roster')
click('adjust-1')
click('choice-vow')
assert.match(displayed(), /好感达到 12/)
assert.doesNotMatch(displayed(), /data-ft="weartech"/)
click('choice-echo')
click('weartech')
assert.equal(st.campaign.tactics[1], 'echo')
assert.match(displayed(), /叩窗鸣镝/)
click('close')
click('special-1')
click('techhero-2')
click('choice-vow')
click('weartech')
assert.equal(st.campaign.tactics[2], 'vow')
restart()
assert.match(displayed(), /叩窗鸣镝 · 银螺回声/)
for (let attempt = 0; attempt < 2; attempt++) {
  begin(1, 5)
  assert.ok(!C.equip(st, 1, 'base'))
  click('pile')
  assert.match(displayed(), /银螺回声/)
  assert.doesNotMatch(displayed(), /摇篮曲/)
  click('close')
  optimal(true)
  assert.deepEqual(specials, ['银螺回声'])
}
key('Escape')
click('roster')
click('hero-2')
click('adjust-2')
assert.match(displayed(), /已领取/)
click('choice-base')
click('weartech')
assert.equal(C.tactics(st, 2).selected, 'base')
assert.match(displayed(), /摇篮曲/)
stop()
// Resolve once for every weapon. The animation is selected by hero ID,
// not by the element shared by several members of the roster.
for (const { id } of cast) {
  st = {
    pool: { owned: cast.map((u) => u.id), tickets: 1 },
    campaign: { ...C.initial(), team: [id, id === 1 ? 2 : 1] },
  }
  load()
  world.Math.random = () => 1 / 4294967296
  click('start')
  const i = C.view(st.campaign.battle).hand.findIndex((c) => c.hero === id)
  assert.ok(i >= 0)
  click('card-' + i)
  const count = effects.length
  click('play')
  assert.equal(effects.length, count + 1)
  assert.equal(effects.at(-1), id)
  click('speed')
  click('card-0')
  click('play', false)
  assert.equal(effects.length, count + 1)
  assert.match(q('effects').html, /ft-spell/)
  flush(505)
  assert.equal(scheduled.size, 0)
  stop()
}
world.window.matchMedia = () => ({ matches: true })
st = { pool: { owned: [1, 2], tickets: 1 } }
load()
click('start')
const count = effects.length
click('card-0')
click('play', false)
assert.equal(scheduled.size, 0)
assert.equal(st.campaign.battle.turn, 2)
assert.equal(effects.length, count)
stop()

// Story keepsakes replace the fourth public card of every deck, without
// changing which ending is active. A pending deep link waits for a live
// battle to end, and a borrowed puzzle party never inherits its loadout.
st = { pool: { owned: [1, 2], tickets: 1 } }
load()
click('decks')
click('relics')
click('relic-8')
assert.match(displayed(), /镜潮灯舟任一主线结局/)
assert.match(displayed(), /data-ft="wearrelic" disabled/)
for (const id of [8, 13, 18, 32, 38]) {
  const file = 'assets/relic' + id + '.webp'
  assert.equal(readFileSync(new URL(file, import.meta.url)).toString('ascii', 8, 12), 'WEBP')
  assert.ok(displayed().includes('href="' + file + '"/>'))
}
// If the browser cannot decode one WebP, only its image is removed. The SVG
// drawing under it stays intact, and unrelated illustrations are untouched.
let removed = 0
const brokenArt = root.querySelector('.ft').events.get('error')
brokenArt({ target: { matches: (selector) => selector === '.ft-emblem > image', remove() { removed++ } } })
brokenArt({ target: { matches: () => false, remove: assert.fail } })
assert.equal(removed, 1)
assert.match(displayed(), /relic8\.webp"\/><g><path/)
click('backrelic')
click('close')
stop()
const endings = [[11, 1, 8], [16, 1, 13], [21, 1, 18], [33, 2, 32], [39, 3, 38]]
const remember = { 1: 11, 2: 33, 3: 39 }
st = {
  pool: { owned: [1, 2, 3], tickets: 1 },
  campaign: { ...C.initial(), cleared: 5 },
  battles: { 1: true, 2: true, 3: true },
  dawns: { 1: true, 2: true, 3: true },
  moves: { ...remember },
  endings: Object.fromEntries(endings.map(([last, id, venue]) => [
    last, { id, venue, page: last, last, flags: {}, picked: {}, support: id === 1 ? 2 : 1 },
  ])),
}
ctx.relic = 8
const localAsset = ctx.asset
ctx.asset = (key) => key.startsWith('relic') ? 'blob:null/' + key : localAsset(key)
load()
assert.match(displayed(), /当前回忆/)
assert.match(displayed(), /灯舟绳结/)
assert.match(displayed(), /ft-heirloom[^]*?href="blob:null\/relic8\.webp"/)
assert.equal(st.campaign.relic, undefined)
click('wearrelic')
assert.equal(st.campaign.relic, 8)
assert.ok(!q('modal').open)
assert.match(displayed(), /ft-kit[^]*?href="blob:null\/relic8\.webp"/)
click('node-6')
assert.ok(!q('modal').open)
delete ctx.relic
click('decks')
for (const name of ['cinder', 'nova', 'dawn']) {
  click('deck-' + name)
  assert.match(displayed(), /灯舟绳结/)
  assert.ok(!displayed().includes(C.decks.find(d => d.id === name).cards[3].name))
}
for(const [, , id] of endings.slice(1)) {
  const o = C.relics(st).options.find(x => x.id === id)
  click('relics')
  click('relic-' + id)
  assert.ok(displayed().includes(o.story) && displayed().includes(o.card.desc))
  click('wearrelic')
  assert.equal(st.campaign.relic, id)
  assert.deepEqual(st.moves, remember)
  assert.ok(displayed().includes(o.name))
  assert.equal(displayed().split('href="blob:null/relic' + id + '.webp"').length - 1, 2)
}
click('close')
world.Math.random = () => 4 / 4294967296
click('start')
assert.equal(st.campaign.battle.relic, 38)
assert.match(displayed(), /绯雪的信物 · 红线铃铛/)
assert.match(displayed(), /ft-keepsake[^]*?href="blob:null\/relic38\.webp"/)
click('card-5')
assert.match(q('readout').html, /绯雪 · 红线铃铛/)
click('pile')
assert.match(displayed(), /红线铃铛/)
assert.match(displayed(), /ft-inventory[^]*?href="blob:null\/relic38\.webp"/)
assert.doesNotMatch(displayed(), /晨曦/)
click('close')
click('pause')
click('atlas')
click('puzzle-1')
click('pile')
assert.doesNotMatch(displayed(), /红线铃铛/)
assert.doesNotMatch(displayed(), /relic38\.webp/)
click('close')
click('atlas')
click('leaveatlas')
ctx.relic = 13
restart()
assert.ok(!q('modal').open)
assert.equal(st.campaign.battle.relic, 38)
assert.match(notices.at(-1), /牌组已锁定/)
click('card-5')
click('play')
assert.ok(st.campaign.battle.player.used.includes('r38'))
click('pile')
assert.match(displayed(), /在手 5.*已出 1.*余牌 8/)
assert.equal(displayed().match(/ft-used/g).length, 1)
assert.match(displayed(), /红线铃铛<\/b>[^]*?ft-used/)
click('close')
click('pause')
click('retreat')
click('quit')
assert.match(displayed(), /蔷薇舞厅/)
assert.equal(st.campaign.relic, 38)
click('relic-0')
click('wearrelic')
assert.equal(st.campaign.relic, undefined)
assert.deepEqual(st.moves, remember)
ctx.asset = localAsset
delete ctx.relic
stop()

// The borrowed card shares a single real slot with the keepsake. Preview
// another deck, trade both ways, then field its owner as an active fighter.
const drawn=(random)=>{
  const pool=world.window.Pool.initial()
  pool.tickets=random.length/2
  world.window.Pool.draw(pool,pool.tickets,()=>random.shift())
  return pool
}
st.pool=drawn([.1,0, .8,.1, .8,.3, .8,.61, .8,.9, .8,.61])
st.xp={6:100,7:73}
assert.equal(st.pool.copies[7],1)
st.trained={8:1}
ctx.aid=7
load()
assert.match(displayed(),/影袭/)
assert.match(displayed(),/Lv.2/)
click('wearaid')
delete ctx.aid
assert.equal(st.campaign.reserve,7)
click('decks')
click('deck-tide')
click('reserves')
click('aid-5')
assert.match(displayed(),/试炼/)
assert.match(displayed(),/data-ft="wearaid"[^>]*disabled/)
click('aid-6')
assert.match(displayed(),/夜莺援护/)
click('wearaid')
assert.equal(st.campaign.reserve,6)
assert.match(displayed(),/满镜/)
click('relics')
click('relic-8')
assert.match(displayed(),/撤下瑶光的援护/)
click('wearrelic')
assert.equal(st.campaign.reserve,undefined)
assert.equal(st.campaign.relic,8)
click('reserves')
click('aid-8')
assert.match(displayed(),/灯舟绳结/)
assert.match(displayed(),/黎明重斩/)
click('wearaid')
assert.equal(st.campaign.reserve,8)
assert.equal(st.campaign.relic,undefined)
click('close')
click('roster')
click('hero-8')
assert.match(displayed(),/会撤下她的援护牌/)
click('recruit')
assert.equal(st.campaign.reserve,undefined)
assert.ok(st.campaign.team.includes(8))
click('roster')
click('hero-7')
click('lend-7')
click('wearaid')
assert.equal(st.campaign.reserve,7)
click('close')
begin(6,12)
assert.equal(st.campaign.battle.reserve,7)
click('pile')
assert.match(displayed(),/含主线信物|夜莺援护/)
assert.match(displayed(),/影袭/)
assert.equal(displayed().match(/ft-held|ft-stock|ft-used/g).length,14)
click('close')
click('pause')
click('retreat')
click('quit')
stop()

// The borrowed party and its active battle are intentionally absent from
// the campaign save. Exercise both entry points with the regular party.
function followPath(path) {
  for (const code of path) {
    if (code === '+') {
      click('next')
      continue
    }
    click('hint')
    click('reveal')
    if (code === '-') {
      assert.match(q('readout').html, /让局/)
      click('pass')
      click('yield')
    } else if (+code) click('play')
    else {
      assert.match(q('readout').html, /换下/)
      click('swap')
    }
  }
  assert.match(displayed(), /星盘已解/)
}
const ordinaryWins = rewards.length
world.window.matchMedia = () => ({ matches: false })
st = { pool: { owned: [1, 2], tickets: 1 }, music: true }
load()
const fresh = JSON.stringify(st.campaign)
click('atlas')
assert.match(displayed(), /星盘残局/)
assert.match(displayed(), /通关 1-2 解锁/)
assert.match(displayed(), /data-ft="puzzle-2" disabled/)
click('atlas-6')
assert.match(displayed(), /星夜终式/)
click('atlas-1')
click('pmanual')
click('close')
click('puzzle-1')
click('brief')
assert.match(displayed(), /首次解出/)
assert.doesNotMatch(displayed(), /首通/)
click('close')
click('pile')
assert.match(displayed(), /残局牌序/)
assert.doesNotMatch(displayed(), /余牌顺序未知/)
assert.equal(displayed().match(/ft-held|ft-stock|ft-used/g).length, 14)
click('close')
const lethal = P.open(1, 0).battle
const arrow = C.view(lethal).hand.findIndex((c) => c.name === '追星连珠')
click('card-' + arrow)
assert.match(q('readout').html, /双方归零 · 盾 0 比 [1-9]\d* · 敌方胜/)
click('detail')
assert.match(displayed(), /双方归零 · 盾 0 比 [1-9]\d* · 敌方胜/)
assert.match(displayed(), /生命相同时先比余盾，敌方多 [1-9]\d* 盾/)
click('close')
click('play')
assert.match(q('view').html, /双方归零 · 盾 0 比 [1-9]\d* · 敌方胜/)
assert.match(displayed(), /从这一步起/)
assert.equal(st.pool.tickets, 1)
click('correct')
click('hint')
click('reveal')
click('play', false)
assert.equal(st.pool.tickets, 2)
assert.equal(JSON.stringify(st.campaign), fresh)
restart()
assert.ok(displayed().includes('星夜远征') && !q('modal').open)
click('atlas')
click('puzzle-1')
followPath(P.boards[0].lines[0])
assert.match(displayed(), /首解奖励已领取/)
assert.equal(st.pool.tickets, 2)
click('example')
assert.ok(displayed().includes(P.boards[0].lesson))
click('close')
key('Escape')
key('Escape')
assert.equal(JSON.stringify(st.campaign), fresh)
assert.deepEqual(st.pool.owned, [1, 2])
stop()

// All 18 puzzles can be completed alongside one paused ordinary campaign
// match. Verify that each attempt survives a branch, undo and replay.
st = { pool: { owned: [1, 2], tickets: 1 }, campaign: { ...C.initial(), cleared: 30 } }
load()
click('start')
click('card-0')
const previewBefore = q('readout').html
const liveBattle = JSON.stringify(st.campaign)
click('pause')
click('atlas')
click('puzzle-1')
for (const b of P.boards) {
  assert.ok(displayed().includes(b.title))
  if (b.id === 3) {
    click('card-0')
    click('swap')
    click('undo')
  }
  if (b.id === 13) {
    click('pass')
    click('yield')
    assert.match(displayed(), /下一局抽到/)
    click('undo')
  }
  if (b.id === 17) {
    click('card-0')
    click('play')
    click('hint')
    click('correct')
    click('pmanual')
    click('puzzle-17')
  }
  followPath(b.lines[0])
  assert.match(displayed(), /首次解出/)
  if (b.id === 5) assert.match(q('view').html, /生命各 2 · 盾 3 比 1 · 我方胜/)
  if (b.id === 6) assert.match(q('view').html, /生命各 6 · 盾 0 比 0 · 同分我方胜/)
  // Replay all other legal solutions manually. The report must agree with
  // this particular run, even when the reference line used different cards.
  for (const path of b.lines.slice(1)) {
    click('puzzle-' + b.id)
    const run = P.open(b.id, 30)
    for (const code of path) {
      const action = code === '-' ? { type: 'pass' } : code === '+' ? { type: 'next' } :
        +code ? { type: 'play', index: +code - 1 } : { type: 'swap', index: 'abcdef'.indexOf(code) }
      P.act(run, action)
      if (action.index != null) click('card-' + action.index)
      click(action.type)
      if (code === '-') click('yield')
    }
    const last = run.moves.at(-1)
    const effect = last.clash.preview.player
    const win = q('view').html
    assert.match(win, /星盘已解/)
    assert.match(win, /首解奖励已领取/)
    assert.ok(win.includes('第 ' + last.turn + ' 拍 · ' + last.name))
    assert.ok(win.includes('造成 ' + effect.damage + ' 点伤害'))
    for (const tag of effect.tags) assert.ok(win.includes(tag))
    assert.ok(!win.includes(b.lesson))
  }
  assert.equal(st.pool.tickets, b.id + 1)
  assert.equal(JSON.stringify(st.campaign), liveBattle)
  assert.deepEqual(st.pool.owned, [1, 2])
  if (b.id < 18) click('puzzle-' + (b.id + 1))
}
assert.deepEqual(
  st.puzzles,
  Array.from({ length: 18 }, (_, i) => i + 1),
)
assert.equal(rewards.length, ordinaryWins)
click('atlas')
click('leaveatlas')
assert.equal(q('readout').html, previewBefore)
assert.equal(JSON.stringify(st.campaign), liveBattle)
assert.equal(scenes.at(-1).battle, true)
assert.equal(scenes.at(-1).chapter, 6)
click('pass')
click('yield')
const intermission = JSON.stringify(st.campaign)
click('pause')
click('atlas')
click('atlas-2')
click('puzzle-5')
click('atlas')
click('leaveatlas')
assert.equal(JSON.stringify(st.campaign), intermission)
click('next')
assert.equal(st.campaign.battle.round, 2)
stop()
console.log(
  '远征界面通过。30 关首通共 42 封信，首领复战再领 1 封。已验证编队、专属战术、五件信物、牌库状态、八人武器、换牌让局、拖牌、减少动态效果、重载及结算。18 题残局、94 条胜路复盘均保留原有战斗与局间进度。',
)
// Compare a real lost turn with a legal hand, then enter that lesson.
// This uses the pre-energy legacy fight so its already-saved sequence remains reproducible.
ctx.level=()=>3
for(const [roll,path,lesson] of [[10,'432+2331+2211',11],[1,'0220+3000',0]]){
  st={pool:{owned:[1,2],tickets:2},campaign:{...C.initial(),cleared:19,deck:'glass'}}
  load()
  begin(20,Math.imul(roll,0x9e3779b9)>>>0)
  for(const step of path) {
    if(step==='+')click('next')
    else {click('card-'+step);click('play')}
  }
  assert.equal(st.campaign.battle,null)
  assert.equal(st.pool.tickets,2)
  assert.match(displayed(),/惜败而归/)
  if(lesson){
    click('debrief')
    assert.match(displayed(),/回光/)
    assert.match(displayed(),/追星连珠/)
    click('drill-11')
    assert.match(displayed(),/ft-pit|pz-/)
    click('atlas')
    click('leaveatlas')
    assert.match(displayed(),/蚀月镜灵/)
  }else assert.doesNotMatch(displayed(),/data-ft="debrief"/)
  stop()
}
console.log('援护借牌、替代信物、上阵撤回、牌库位置及实战失利复盘跳转通过。')
// A real progression receipt shows each level change and extra affinity.
// Exiting the result through the new mailbox cannot pay the boss again.
const growth = world.window.StarRuntime.progression
let received=0
ctx.win=(id,team,decision)=>growth.expedition(st,team,decision,C.stages[id-1].boss)
ctx.letters=number=>received=number
st={pool:drawn([.1,0,.1,0,.1,0]),xp:{1:10,2:191},bonds:{},campaign:{...C.initial(),cleared:4}}
load()
let pass=0
for(;pass<32 && !received;pass++){
  begin(5,pass+1)
  optimal()
  if(st.campaign.cleared===4)continue
  assert.deepEqual(st.xp,{1:80,2:261})
  assert.equal(st.pool.tickets,3)
  assert.equal(displayed().match(/ft-level-up/g).length,2)
  assert.match(displayed(),/Lv.1 → 2/)
  assert.match(displayed(),/Lv.2 → 3/)
  assert.match(displayed(),/40 \/ 100/)
  assert.match(displayed(),/61 \/ 100/)
  assert.match(displayed(),/解锁伙伴援护/)
  click('readpost')
  assert.equal(st.pool.tickets,3)
}
assert.equal(received,5)
stop()
for(const duplicate of [true,false]) {
  st={pool:{owned:duplicate?[1,2,3]:[1,2],copies:{2:3},tickets:0},xp:{},bonds:{}}
  const gain=growth.expedition(st,[1,2],{win:true,stageId:3,first:true,tickets:1,newTactics:[{hero:1,name:'叩窗鸣镝'}]},false)
  assert.equal(st.pool.tickets,duplicate?2:1)
  assert.deepEqual(st.pool.owned,[1,2,3])
  assert.equal(gain.growth[1].to,135)
  assert.equal(gain.growth[0].bond,4)
  assert.equal(gain.growth[1].bond,2)
  const old=JSON.stringify(st)
  assert.throws(()=>growth.expedition(st,[1,1],{win:true,first:false,tickets:0,stageId:3},false))
  assert.equal(JSON.stringify(st),old)
}
console.log('真实结算与直接拆信、补发契约信、升级、重复伙伴及结契牌初胜通过。')
// Preview only spends energy once "play" commits. The battle snapshot can
// survive a visit to a prescribed puzzle, a cancelled drag and a reload.
for (const seed of [1,3]) {
  st={pool:drawn([.1,0,.1,0,.1,0]),xp:{},bonds:{},campaign:{...C.initial(),cleared:3}}
  load()
  click('energy')
  assert.match(displayed(),/被克制时/)
  click('close')
  world.Math.random=()=>seed/4294967296
  click('start')
  let b=st.campaign.battle
  assert.equal(b.version,2)
  assert.doesNotMatch(q('control').html,/data-ft="boost"/)
  click('card-0')
  click('play')
  const other=C.view(b).hand.findIndex(c=>c.element!==b.player.last)
  click('card-'+other)
  click('play')
  assert.equal(b.player.energy,3)
  assert.match(q('score').html,/必强化/)
  click('intent')
  assert.match(displayed(),/敌方强化/)
  click('close')
  click('boost')
  click('card-0')
  assert.match(q('control').html,/强化出牌/)
  click('pass')
  assert.match(displayed(),/带入下一局的星能/)
  assert.match(displayed(),/4 → 6 张/)
  click('close')
  click('detail')
  assert.match(displayed(),/普通.*强化/s)
  const prior=JSON.stringify(b)
  assert.match(displayed(),/改为普通/)
  click('flipboost')
  assert.doesNotMatch(q('control').html,/强化出牌/)
  click('detail')
  assert.match(displayed(),/改为强化/)
  click('flipboost')
  assert.match(q('control').html,/强化出牌/)
  assert.equal(JSON.stringify(b),prior)
  click('card-1')
  assert.doesNotMatch(q('control').html,/强化出牌/)
  key('b')
  assert.match(q('control').html,/强化出牌/)
  click('pause')
  click('atlas')
  click('puzzle-1')
  assert.doesNotMatch(q('control').html,/强化出牌/)
  click('atlas')
  click('leaveatlas')
  assert.match(q('control').html,/强化出牌/)
  restart()
  b=st.campaign.battle
  assert.equal(b.player.energy,3)
  assert.doesNotMatch(q('control').html,/强化出牌/)
  const h=C.hint(b)
  assert.equal(h.type,'play')
  click('hint')
  assert.equal(!!h.boost,q('control').html.includes('强化出牌'))
  const next=C.preview(b,h.index,!!h.boost)
  click('play',false)
  assert.equal(b.player.energy,next.player.energy)
  assert.equal(b.enemy.energy,next.enemy.energy)
  click('play',false)
  assert.equal(b.player.used.length,3)
  flush()
  stop()
}
console.log('星能双向预览、快捷键、切卡、暂离残局、还原、保留和强化出牌验证通过。')
// Use the actual controls and a separate new profile. Changing the battle frame
// is cosmetic. Repeated wins pay exactly one regular boss reward each.
st={pool:drawn([.1,0,.1,0,.1,0]),xp:{1:213,2:230},bonds:{},campaign:{...C.initial(),cleared:5}}
load()
click('legends')
assert.match(displayed(),/引火入灯/)
assert.match(displayed(),/首胜解锁牌框/)
assert.match(displayed(),/牌框 0 \/ 6/)
assert.ok(displayed().split('data-ft="legend-10"')[1].split('>')[0].includes('disabled'))
click('mscout-5')
assert.match(displayed(),/14 张/)
click('legend-5')
click('mteam-5')
assert.match(displayed(),/普通复战/)
assert.match(displayed(),/传奇挑战/)
click('legend-5')
const lettersBefore=st.pool.tickets
for (let i=1;!st.campaign.trophies?.includes(5);i++) {
  assert.ok(i<=50)
  world.Math.random=()=>i/4294967296
  click(i===1?'master-5':'retry')
  assert.equal(st.campaign.battle.version,3)
  assert.match(displayed(),/蓄势穿盾/)
  click('brief')
  assert.match(displayed(),/蓄势出牌/)
  click('close')
  click('rules')
  assert.match(displayed(),/超出生命的伤害/)
  click('close')
  optimal(true)
}
assert.equal(st.campaign.cleared,5)
assert.equal(st.pool.tickets,lettersBefore+1)
assert.match(displayed(),/传奇凯旋/)
assert.match(displayed(),/新牌框 · 灯火金翅/)
click('legend-5')
click('trim-5')
assert.equal(st.campaign.trim,5)
assert.match(displayed(),/使用中/)
click('close')
click('retry')
assert.equal(st.campaign.battle.version,3)
assert.equal(q('view').html.match(/class="lt-foil"/g).length,6)
click('card-0')
click('pause')
click('atlas')
click('puzzle-1')
assert.doesNotMatch(q('view').html,/class="lt-foil"/)
click('atlas')
click('leaveatlas')
assert.equal(q('view').html.match(/class="lt-foil"/g).length,6)
assert.equal(st.campaign.battle.master,true)
restart()
optimal()
assert.equal(st.pool.tickets,lettersBefore+1+(displayed().includes('传奇凯旋')?1:0))
assert.equal(st.campaign.trophies.length,1)
assert.doesNotMatch(displayed(),/新牌框/)
click(displayed().includes('传奇凯旋')?'return':'map')
click('legends')
click('trim-0')
assert.equal(st.campaign.trim,undefined)
stop()
console.log('传奇情报、改编队、传奇与普通分离、首次领取牌框、续局、残局隔离、复战与卸下通过。')

// Compare the probability printed by the workbench with every possible
// six-card opening hand. No policy-dependent play or first-swap bias.
{
  const opening=world.window.StarRuntime.atelier.opening
  const samples=new Array(15).fill(0)
  let total=0
  function deal(next, drawn, second) {
    if(drawn===6){
      total++
      for(let n=second+1;n<=14;n++)samples[n]++
      return
    }
    for(let i=next;i<=14-(6-drawn);i++)deal(i+1,drawn+1,drawn===1?i:second)
  }
  deal(0,0,0)
  assert.equal(total,3003)
  samples.forEach((wins,n)=>assert.ok(Math.abs(opening(14,n)-wins/total)<1e-11))
  st={pool:drawn([.1,0,.1,0,.1,0]),xp:{1:220,2:209},bonds:{},campaign:{...C.initial(),cleared:9}}
  load()
  click('decks')
  assert.doesNotMatch(displayed(),/data-ft="compose-/)
  assert.match(displayed(),/通关 2-5 后/)
  click('close')
  for(let seed=1;st.campaign.cleared<10;seed++) {
    assert.ok(seed<=40)
    world.Math.random=()=>seed/4294967296
    click(seed===1?'start':'retry')
    optimal()
  }
  assert.equal(st.campaign.cleared,10)
  const before=JSON.stringify(st.campaign)
  click('compose-dawn')
  assert.match(displayed(),/起手 6 张有至少 2 张克制牌/)
  click('mix-k2')
  click('mix-o1')
  click('mix-stide')
  click('mix-flip')
  click('backmix')
  assert.equal(JSON.stringify(st.campaign),before)
  click('deck-wing')
  click('compose-wing')
  click('mix-k1')
  click('mix-stide')
  click('mix-o1')
  const recipeBeforeFlip=displayed()
  click('mix-flip')
  click('mix-flip')
  assert.equal(displayed(),recipeBeforeFlip)
  assert.equal(JSON.stringify(st.campaign),before)
  click('wearmix')
  const mixed=['wing1','tide0','tide2']
  const checkMix=copy=>assert.deepEqual(Array.from(copy),mixed)
  checkMix(st.campaign.mix)
  click('return')
  click('decks')
  assert.match(displayed(),/逐猎×潮镜/)
  assert.match(displayed(),/恢复逐猎原组/)
  click('close')
  click('legends')
  click('mastermix')
  assert.match(displayed(),/传奇 · 溺歌蚌母/)
  click('mix-t水')
  click('wearmix')
  click('master-10')
  checkMix(st.campaign.battle.mix)
  click('pile')
  assert.match(displayed(),/逐猎×潮镜/)
  for(const name of ['光矢','映海','潮墙','鹰落'])assert.ok(displayed().includes(name))
  click('close')
  restart()
  checkMix(st.campaign.battle.mix)
  click('pause')
  click('atlas')
  click('puzzle-1')
  click('pile')
  assert.doesNotMatch(displayed(),/逐猎×潮镜/)
  click('close')
  click('atlas')
  click('leaveatlas')
  checkMix(st.campaign.battle.mix)
  click('pause')
  click('retreat')
  click('quit')
  click('decks')
  click('plain')
  assert.equal(st.campaign.deck,'wing')
  assert.equal(st.campaign.mix,undefined)
  stop()
}
console.log('自组战术解锁、取消、换副套、装备、传奇、读档、还原及全部 3003 种起手统计验证通过。')
// Use public controls to revisit a powered strike after reload, explore a
// healer instead, then complete the real round and compare the saved board.
{
  st={pool:drawn([.1,0,.1,0,.1,0]),xp:{1:245,2:240},bonds:{},campaign:{...C.initial(),cleared:5}}
  load()
  world.Math.random=()=>17/4294967296
  click('legends')
  click('master-5')
  const move=(index,boost=false)=>{
    click('card-'+index)
    if(boost)click('boost')
    click('play')
  }
  move(2)
  move(4)
  move(2,true)
  restart()
  const raw=JSON.stringify(st),stored=saved
  const before=displayed()
  click('log')
  assert.match(displayed(),/试算/)
  click('beat-2')
  assert.match(displayed(),/✦弦月穿心/)
  assert.match(displayed(),/5 比 3/)
  assert.match(displayed(),/攻击 20，穿过 3 盾 → 伤害 20/)
  click('try-1')
  assert.match(displayed(),/试算 · ✦潮歌回响/)
  assert.match(displayed(),/17 比 14/)
  assert.match(displayed(),/治疗 10/)
  click('try-boost')
  assert.doesNotMatch(displayed(),/试算 · ✦/)
  click('try-actual')
  assert.match(displayed(),/试算 · ✦弦月穿心/)
  click('beat-1')
  assert.match(displayed(),/穿过 5 盾/)
  assert.doesNotMatch(displayed(),/data-ft="try-boost"/)
  click('log')
  click('close')
  assert.equal(displayed(),before)
  assert.equal(JSON.stringify(st),raw)
  assert.equal(saved,stored)
  move(1)
  assert.match(displayed(),/生命 7 比 4/)
  click('next')
  optimal()
  const finish=JSON.stringify(st)
  click('log')
  click('beat-0')
  assert.match(displayed(),/珍珠水幕/)
  click('try-1')
  click('close')
  assert.equal(JSON.stringify(st),finish)
  stop()
}
console.log('战报逐拍换牌、切换强化、还原、跨局、重开及结算后只读试算通过。')
// Independent player-facing controls for night watches. Resume via the same
// path a real page reload takes. Only the local seed fixture is deterministic.
{
  const C=world.window.Campaign, R=C.relay, W=C.watchbook
  st={pool:{owned:[1,2,3],copies:{},tickets:1},music:true,xp:{1:200,2:200},bonds:{},
      campaign:{...C.initial(),cleared:14,deck:'glass'}}
  const previous=ctx.level
  ctx.level=()=>3
  world.Math.random=()=>555/4294967296
  load()
  assert.doesNotMatch(displayed(),/data-ft="watchhall"/)
  stop()
  st.campaign.cleared=15
  const initial=JSON.stringify(st.campaign)
  load()
  click('watchhall')
  assert.equal((displayed().match(/data-ft="watchinfo-/g)||[]).length,8)
  click('watchinfo-edge')
  assert.match(displayed(),/无盾牌迎战带盾牌/)
  click('close')
  click('watchrules')
  assert.match(displayed(),/走完三更/)
  click('close')
  click('watchbegin')
  click('watchnextinfo-1')
  assert.match(displayed(),/预看|实战牌组 14 张/)
  click('close')
  click('watchscout-0')
  assert.doesNotMatch(displayed(),/undefined|× NaN/)
  click('close')
  const original=rewards.length
  for(let n=0;n<3;n++){
    click('watchpick-1')
    assert.match(q('score').html,/已胜 [0-2] 更/)
    assert.equal((q('view').html.match(/data-lamp=/g)||[]).length, n===0?1:2)
    click('energy')
    assert.match(displayed(),/巡夜中每更从零开始/)
    assert.doesNotMatch(displayed(),/带到下一局/)
    click('close')
    assert.match(q('control').html,/data-ft="watchactive"/)
    assert.doesNotMatch(q('control').html,/data-ft="pass"/)
    click('watchactive')
    if(n)assert.match(displayed(),/沿用/)
    click('close')
    click('rules')
    assert.match(displayed(),/巡夜手册/)
    click('close')
    click('hint')
    if(n===0){
      const first=saved
      click('pause')
      click('watchhall')
      assert.match(displayed(),/继续交锋/)
      assert.equal(saved,first)
      restart()
      click('watchhall')
      click('watchbegin')
      assert.match(displayed(),/巡夜/)
    }
    let stageMoves=0
    for(;;){
      const live=W.resume(st,ctx.level)
      if(!live||live.phase!=='play')break
      assert.equal(live.watch,n+1)
      assert.ok(++stageMoves<=5)
      const m=C.hint(live.battle)
      click('hint')
      if(m.type==='play')assert.equal(!!m.boost,q('control').html.includes('强化出牌'))
      click(m.type)
      assert.equal(saved,JSON.stringify(st))
    }
    assert.equal(JSON.stringify(st.campaign),initial)
    assert.equal(rewards.length,original)
    assert.equal((q('view').html.match(/class="sw-(wick|ash)"/g)||[]).length,n===2?3:1)
    const s=saved
    click('watchframe-'+n)
    click('beat-0')
    const actual=+displayed().match(/data-ft="try-(\d+)"[^>]*aria-pressed="true"/)?.[1]
    click('try-'+(actual===0?1:0))
    click('try-actual')
    click('log')
    click('close')
    assert.equal(saved,s)
    if(n<2){
      assert.equal(st.pool.tickets,1)
      click('watchadvance')
    }
  }
  assert.equal(st.patrol.nights,1)
  assert.equal(st.patrol.defended,1)
  assert.equal(st.pool.tickets,2)
  assert.ok(!st.patrol.active)
  assert.match(displayed(),/星港无恙/)
  const settled=saved
  click('watchhall')
  click('watchhistory')
  click('watchframe-1')
  click('beat-0')
  click('close')
  assert.equal(saved,settled)
  click('watchbegin')
  click('watchpick-0')
  click('pause')
  click('watchhall')
  click('watchabort')
  click('watchstop')
  assert.equal(st.pool.tickets,2)
  assert.equal(st.patrol.nights,1)
  assert.ok(!st.patrol.active)
  click('watchmap')
  assert.match(displayed(),/星夜远征/)
  stop()
  ctx.level=previous
}
console.log('三更巡夜界面通过。双路预看、灯规沿用、暂离恢复、提示出牌、三战结算、上夜重放和主动放弃均未改写远征进度。')

// Compose, pin either partner, undo, then enter a new match. Never mutate
// the active fight, award state, old report, master flag or equipped gift.
{
  ctx.level=()=>3
  const purse=()=>JSON.stringify([st.pool,st.xp,st.bonds])
  for(const master of [false,true]){
    st={pool:{owned:[1,2,3,4,5,6,7,8],tickets:4},xp:{},bonds:{},campaign:{...C.initial(),cleared:master?25:24}}
    load()
    const wallet=purse()
    const original=JSON.stringify(st)
    if(master){
      click('legends')
      click('master-25')
    } else {
      click('lineupguide')
      assert.match(displayed(),/赤龙天陨/)
      click('counsel')
      assert.match(displayed(),/首拍示例/)
      click('pinhero-0')
      click('pinhero-1')
      for(const name of ['紫弦','璃歌'])assert.ok(displayed().includes('aria-pressed="true" aria-label="保留'+name+'"'))
      click('pickkit')
      assert.match(displayed(),/选择用于推演的牌组/)
      assert.doesNotMatch(displayed(),/星陨/)
      click('specify-6')
      assert.match(displayed(),/锁定牌组/)
      assert.doesNotMatch(displayed(),/data-ft="adopt"/)
      click('pickkit')
      click('specify-1')
      assert.match(displayed(),/圣誓/)
      assert.equal(JSON.stringify(st),original)
      click('adopt')
      assert.deepEqual([...st.campaign.team],[1,2])
      assert.notEqual(st.campaign.deck,'dawn')
      click('restorekit')
      assert.equal(JSON.stringify(st),original)
      click('close')
      click('start')
    }
    for(let round=1;round<=2;round++){
      click('card-0')
      click('play')
      click('pass')
      click('yield')
      if(round===1)click('next')
    }
    const report=JSON.stringify(st)
    click('counsel')
    assert.match(displayed(),/对手打出|没有更有利/)
    click('close')
    assert.equal(JSON.stringify(st),report)
    click('counsel')
    click('adopt')
    const changed=JSON.stringify(st.campaign.team)
    assert.notEqual(changed,JSON.stringify([1,2]))
    click('restorekit')
    assert.equal(JSON.stringify(st),report)
    click('adopt')
    click('fightnow')
    assert.equal(st.campaign.battle.stageId,25)
    assert.equal(!!st.campaign.battle.master,master)
    assert.equal(JSON.stringify(st.campaign.battle.team),changed)
    assert.equal(purse(),wallet)
    // Archive integration supplies omitted defaults for the rest of the profile.
    assert.deepEqual(JSON.parse(saved).campaign,JSON.parse(JSON.stringify(st.campaign)))
    restart()
    assert.equal(st.campaign.battle.stageId,25)
    assert.equal(!!st.campaign.battle.master,master)
    assert.equal(JSON.stringify(st.campaign.battle.team),changed)
    stop()
  }
}
console.log('配队推演界面通过。首领提示、败局、锁位、无损撤销、真实出战和传奇重试已核对。')

// Exact public sequence. One clash each for the two lines, no reward even
// when the alternate winning line is selected in the last-two-turn viewer.
{
  st={pool:{owned:[1,2,3],tickets:2},campaign:{...C.initial(),cleared:9,deck:'tide'}}
  ctx.level=()=>3
  const clash=C.challenge(st,10,ctx.level,3048968101)
  assert.equal(st.campaign.battle,clash)
  for(const c of '63A+4D2a-+3Ed'){
    const step=c==='+'?{type:'next'}:c==='-'?{type:'pass'}:/[a-f]/.test(c)?{type:'swap',index:'abcdef'.indexOf(c)}:
      {type:'play',index:'123456ABCDEF'.indexOf(c)%6,boost:/[A-F]/.test(c)}
    assert.ok(C.act(clash,step).length)
  }
  load()
  click('card-3')
  click('play')
  click('card-1')
  click('boost')
  assert.match(q('control').html,/输掉本局/)
  click('play')
  assert.match(displayed(),/听潮.*追星连珠/)
  const before=JSON.stringify(st)
  click('turning')
  assert.match(displayed(),/末拍接「追星连珠」/)
  click('close')
  assert.equal(JSON.stringify(st),before)
  assert.equal(st.pool.tickets,2)
  stop()
}
console.log('收尾试算从败局直达末拍，预览及试算不影响奖励或进度。')

// A command line from public play puts the very same card in two different
// endgames. Clicking a tower, trying another attack and reading the log must
// never record a move or grant a reward. Reloading can resume from either lane.
for(const [team,deck,route,seed,line,slot,outcome,enemy] of [
  [[1,2],'dawn',6,72,'2073753',0,'总灯火 22 比 5','满镜'],
  [[1,2],'dawn',5,37,'100674',2,'双塔同灭 · 溢伤 5 比 3',''],
  [[6,8],'tide',6,4,'4717706',3,'总灯火 7 比 6','赤龙天陨'],
]){
  st={pool:{owned:[1,2,3,4,5,6,7,8],tickets:2},campaign:{...C.initial(),cleared:30,team,deck},xp:{},bonds:{}}
  const run=C.harbor.enter(st,route,seed)
  for(const c of line)assert(run.play(st,Number(c)%4,c>=4?1:0))
  ctx.save()
  const ref=saved
  load()
  click('duelhall')
  click('qhome')
  assert.match(displayed(),/继续守港/)
  click('qstart')
  click('qhelp')
  assert.match(displayed(),/零盾开局/)
  click('close')
  click('qfoe')
  assert.ok(displayed().includes(enemy))
  assert.match(displayed(),/同路用/)
  click('close')
  click('qcard-'+slot)
  click('qlane-0')
  assert.match(displayed(),/落败/)
  assert.match(displayed(),/胜利/)
  key('ArrowRight')
  click('qprobe')
  assert.match(displayed(),/敌东塔|敌西塔/)
  click('close')
  assert.equal(saved,ref)
  restart()
  click('duelhall')
  click('qhome')
  click('qstart')
  key(String(slot+1))
  key('ArrowRight')
  click('qcast',false)
  assert.equal(st.pool.tickets,4)
  assert.equal(st.xp[team[1]],45)
  assert.equal(st.bonds[team[0]],1)
  assert.ifError(st.harbor.active)
  assert.equal(st.harbor.last.line,line+String(slot+4))
  flush()
  assert.match(displayed(),/守港成功/)
  assert.ok(displayed().includes(outcome),displayed().slice(-990))
  click('qlog')
  click('qread-'+line.length)
  assert.match(displayed(),/守港结算/)
  click('qlog')
  click('close')
  click('qhome')
  click('qstart')
  click('qcard-0')
  click('qcast',false)
  stop()
  assert.equal(st.pool.tickets,4)
}
console.log('双灯守港 · 分路余盾、溢伤与末拍终击可预览、重载、结算和回看，离开停止动画。')

{
  st={pool:{owned:[1,2],tickets:0},campaign:{...C.initial(),cleared:10},xp:{},bonds:{}}
  const live=C.harbor.enter(st,1,1)
  live.play(st,1,0)
  load()
  click('duelhall')
  click('qhome')
  ctx.save()
  const before=JSON.stringify(st),checkpoint=saved
  click('qschool')
  assert.match(displayed(),/只有一种赢法/)
  click('qlearn-6')
  click('qcard-3')
  assert.match(displayed(),/一线余光/)
  assert.doesNotMatch(displayed(),/总灯火 7 比 6|落败|胜利|本拍试算/)
  click('qlane-0')
  click('qcast')
  assert.match(displayed(),/再想一手/)
  click('qsolution')
  assert.match(displayed(),/光转水先治/)
  click('qlearn-6')
  click('qtip')
  click('qreveal')
  click('qcard-3')
  click('qlane-1')
  assert.match(displayed(),/总灯火 7 比 6/)
  click('qcast')
  assert.match(displayed(),/试算通过/)
  click('qschool')
  for(const [i,code] of [1,3,4,1,5,7].entries()){
    click('qlearn-'+(i+1))
    click('qcard-'+(code%4))
    click('qlane-'+(code>>2))
    click('qcast')
    assert.match(displayed(),/守住了/)
    click('qschool')
    assert.equal(displayed().split('独立解出').length,i+2)
  }
  click('close')
  click('qhome')
  assert.equal(JSON.stringify(st),before)
  assert.equal(saved,checkpoint)
  click('qstart')
  assert.match(displayed(),/2 \/ 8 拍/)
  assert.equal(st.harbor.active.line,'1')
  stop()
}
console.log('末拍演练 · 六题、错答、解法、开启试算与独立解出，借队不影响原有守港。')

{
  st={pool:{owned:[1,2,3],tickets:1},campaign:{...C.initial(),cleared:19,team:[1,3],deck:'tide'},xp:{},bonds:{}}
  load()
  click('chapter-4')
  click('node-20')
  const savedTeam=JSON.stringify(st)
  assert.match(displayed(),/☆ 需调牌/)
  assert.match(displayed(),/data-ft="start"/)
  click('seals')
  assert.match(displayed(),/只有 3 种元素/)
  assert.match(displayed(),/仍可正常挑战/)
  assert.match(displayed(),/预览晨星，共 4 种元素/)
  click('deck-dawn')
  assert.equal(JSON.stringify(st),savedTeam)
  click('equip')
  assert.equal(st.campaign.deck,'dawn')
  assert.match(displayed(),/全场打出 4 种元素/)
  assert.doesNotMatch(displayed(),/需调牌/)
  click('seals')
  assert.doesNotMatch(displayed(),/拿不到本关星印/)
  click('close')
  click('start')
  assert.equal(st.campaign.battle.stageId,20)
  stop()
}
console.log('可选星印 · 4-5 三色不足提醒，换组即消失，通关入口保留')

{
  const previous=ctx.level
  ctx.level=()=>1
  st={v:2,pool:{...world.window.Pool.initial(),owned:[1,2,3],tickets:0},campaign:{...C.initial(),cleared:15,team:[1,2],deck:'cinder'},xp:{},bonds:{}}
  load()
  // Puzzle atlas arrow navigation, numeric launch, speed toggle, and Z undo
  click('atlas')
  key('ArrowRight')
  assert.match(displayed(),/潮汐攻守/)
  key('ArrowLeft')
  assert.match(displayed(),/灯下辨色/)
  key('2')
  assert.match(displayed(),/两色潮痕/)
  key('x')
  assert.equal(q('speed').textContent,'×2')
  key('1')
  key('Enter')
  flush()
  assert.match(displayed(),/×2/)
  assert.doesNotMatch(displayed(),/data-ft="undo"[^>]*disabled/)
  key('z')
  assert.match(displayed(),/data-ft="undo"[^>]*disabled/)
  key('Escape')
  key('Escape')
  // Night patrol keyboard launch & route 1 selection
  click('watchhall')
  key('Enter')
  assert.match(displayed(),/港湾巡查/)
  key('1')
  assert.ok(st.patrol?.active)
  stop()
  ctx.level=previous
}
console.log('残局选章与 Z 键撤回、X 键倍速及巡夜键盘出发选路验证通过。')


