// node test-firstplay.mjs · 从空白进度走大厅、远征、召唤、私笺与三个主线结局。
// 使用真实控制器和内存存档。省去音视频、立绘及战场绘制，只操作已生成的按钮。
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createContext, Script } from 'node:vm'

const here = new URL('.', import.meta.url)
const game = existsSync(new URL('main.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
const modules = ['icons', 'archive', 'preferences', 'story', 'battle', 'summon', 'lobbyicons', 'tryst', 'practice', 'campaign',
  'runtime', 'puzzles', 'debrief', 'frontier-art', 'frontier', 'lobby', 'dispatch', 'journal', 'rehearsal', 'main']
const page = readFileSync(new URL('index.html', game), 'utf8')
const order = [...page.matchAll(/<script\s+src="([\w-]+)\.js"/g)].map(m => m[1]).filter(n => modules.includes(n))
assert.deepEqual(order.slice().sort(), modules.slice().sort(), '页面必须包含所有玩法脚本，且只加载一次')
const scripts = order.map(name => new Script(readFileSync(new URL(name + '.js', game), 'utf8'), { filename: name + '.js' }))
const key = 'starnight.scarlet.3d.v1'

// 只实现本路线实际用到的标签、属性、查询和事件冒泡。销毁后的控件不再参与后续查询。
class Element {
  constructor(tag) { this.tag = tag }
  children = []
  attrs = {}
  className = ''
  dataset = {}
  events = new Map()
  style = { setProperty() {}, removeProperty() {} }
  classList = {
    contains: c => this.className.split(/\s+/).includes(c),
    toggle: (c, yes = !this.classList.contains(c)) => {
      const classes = new Set(this.className.split(/\s+/).filter(Boolean))
      if (yes) classes.add(c)
      else classes.delete(c)
      this.className = [...classes].join(' ')
    },
    add: c => this.classList.toggle(c, true),
    remove: c => this.classList.toggle(c, false),
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v)
    if (k.startsWith('data-')) this.dataset[k.slice(5)] = String(v)
    if (k === 'class') this.className = v
    if (k === 'disabled') this.disabled = true
  }
  getAttribute(k) { return this.attrs[k] ?? null }
  removeAttribute(k) { delete this.attrs[k] }
  set innerHTML(html) {
    this.replaceChildren()
    const stack = [this]
    for (const tok of html.replace(/<svg\b(?! class="hb-stage").*?<\/svg>/gs, '').matchAll(/<\/?([\w-]+)\b((?:[^">]|"[^"]*")*)>|([^<]+)/g)) {
      const [raw, tag, attr, literal] = tok
      if (!tag) { stack.at(-1).children.push(literal); continue }
      if (raw.startsWith('</')) { assert.equal(stack.pop().tag, tag); continue }
      const el = new Element(tag)
      for (const [, k, v] of attr.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) el.setAttribute(k, v ?? '')
      stack.at(-1).appendChild(el)
      if (!raw.endsWith('/>') && !['img', 'input', 'br', 'hr'].includes(tag)) stack.push(el)
    }
    assert.equal(stack.length, 1)
  }
  get textContent() { return this.children.map(x => x.textContent ?? x).join('') }
  get firstChild() { return this.children[0] }
  get isConnected() { return this.tag === 'document' || !!this.parent?.isConnected }
  set textContent(value) { this.replaceChildren(String(value)) }
  contains(el) { return el === this || !!el?.parent && this.contains(el.parent) }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(x => x !== this); this.parent = null }
  replaceChildren(...nodes) {
    for (const n of this.children) if (n instanceof Element) n.parent = null
    this.children = []
    for (const n of nodes) this.append(n)
  }
  append(n) { if (n instanceof Element) { n.remove(); n.parent = this } this.children.push(n) }
  appendChild(n) { this.append(n); return n }
  matches(sel) {
    if (sel.includes(',')) return sel.split(',').some(s => this.matches(s.trim()))
    if (sel.includes(' ')) {
      const [parent, child] = sel.split(' ')
      return this.matches(child) && !!this.parent?.closest(parent)
    }
    if (sel.startsWith('.')) return this.classList.contains(sel.slice(1))
    if (sel.startsWith('#')) return this.attrs.id === sel.slice(1)
    if (sel.includes('[')) {
      const [, tag, name, value] = /^(\w*)\[([\w-]+)(?:="([^"]*)")?\]$/.exec(sel)
      return (!tag || this.tag === tag) && (name === 'open' ? this.open :
        value == null ? name in this.attrs : this.attrs[name] === value)
    }
    return this.tag === sel
  }
  closest(sel) { return this.matches(sel) ? this : this.parent?.closest(sel) }
  querySelectorAll(sel) {
    return this.children.flatMap(c => c instanceof Element ? [...(c.matches(sel) ? [c] : []), ...c.querySelectorAll(sel)] : [])
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] ?? null }
  addEventListener(type, fn) {
    if (!this.events.has(type)) this.events.set(type, new Set())
    this.events.get(type).add(fn)
  }
  removeEventListener(type, fn) { this.events.get(type)?.delete(fn) }
  click() {
    let stopped = false
    const event = { target: this, detail: 1, preventDefault() {}, stopPropagation() { stopped = true } }
    const chain = []
    for (let node = this; node; node = node.parent) chain.push(node)
    for (const node of chain) {
      node.onclick?.(event)
      for (const fn of node.events.get('click') || []) fn(event)
      if (stopped) break
    }
  }
  getBoundingClientRect() { return { x: 0, y: 0, left: 0, top: 0, width: 960, height: 540, bottom: 540 } }
  showModal() { this.open = true }
  close() { this.open = false }
  play() { return Promise.resolve() }
  pause() {}
  focus() {}
  animate() {}
  scrollIntoView() {}
}

function boot(saved, storage, warning = false, eclipse = false) {
  const doc = new Element('document')
  doc.createElement = tag => new Element(tag)
  doc.body = doc.appendChild(new Element('body'))
  doc.body.innerHTML = page.split('<body>')[1].split('<script')[0]
  const q = sel => doc.querySelector(sel)
  let t = 0, next = 0, random = 0.6
  const timers = new Map(), downloads = []
  const world = createContext({
    StarportRules:globalThis.StarportRules,
    document: doc,
    Blob, URL: { createObjectURL(file) { downloads.push(file); return 'blob:sample' }, revokeObjectURL() {} },
    localStorage: storage ?? {
      getItem: k => k === key ? saved : null,
      setItem(k, value) { assert.equal(k, key); saved = value },
    },
    Math: Object.assign(Object.create(Math), { random: () => random }),
    setTimeout(cb, ms = 0) { timers.set(++next, [t + ms, cb]); return next },
    clearTimeout: id => timers.delete(id),
    performance: { now: () => t },
    requestAnimationFrame: () => ++next, cancelAnimationFrame() {},
    matchMedia: () => ({ matches: true }),
    scenery: () => '', weaponFx() {},
    StarBattle: { create: () => ({ show() {}, select() {}, suspend() {}, dispose() {} }) },
  })
  world.window = world
  if (eclipse) new Script(readFileSync(new URL('crusade.js', game),'utf8'),{filename:'crusade.js'}).runInContext(world)
  for (const script of scripts) script.runInContext(world)
  const screen = mode => assert.equal(doc.body.className, 'mode-' + mode)
  screen('home')
  assert.equal(!!q('dialog[open]'), warning, '读档提示与存档状态不符')
  function flush() {
    for (let i = 0; timers.size; i++) {
      assert.ok(i < 150, '定时器未停止')
      const [id, [at, fn]] = [...timers.entries()].sort((a, b) => a[1][0] - b[1][0])[0]
      timers.delete(id)
      t = at
      fn()
    }
  }
  const buttons = () => (q('dialog[open]') || doc).querySelectorAll('button').filter(n => !n.closest('dialog') || n.closest('dialog').open)
  const press = (name, accepts, invoke = b => b.click()) => {
    const list = buttons()
    const btn = list.find(accepts)
    assert.ok(btn && !btn.disabled, name + ' 不可用 · ' + list.map(b => b.textContent.trim()).join(' / ').slice(0, 280))
    invoke(btn)
    flush()
  }
  const tap = (kind, id, value) => press(kind + '-' + id, b =>
    b.dataset[kind] === String(id) && (value === undefined || b.dataset.value === String(value)))
  function call(method, ...args) {
    const target = 'G.' + method + '(' + args.map(v => typeof v === 'string' ? "'" + v + "'" : v).join(',') + ')'
    press(target, b => b.attrs.onclick === target, () => world.G[method](...args))
  }
  return { world, q, screen, tap, call, downloads, rng: value => { random = value }, state: () => JSON.parse(world.localStorage.getItem(key)),
    reload: () => boot(saved, storage), ft: id => tap('ft', id), port: id => tap('port', id), hs: id => tap('hs', id) }
}
// 固定的是洗牌种子。走真实的提示、出牌、换牌和让局按钮，不直接提交结算。
function begin(g, stage) {
  g.screen('frontier')
  g.rng(0x9e3779b9 / 2**32)
  g.ft('start')
  assert.equal(g.state().campaign.battle.stageId, stage)
}
function step(g) {
  const b = g.state().campaign.battle
  const a = g.world.Campaign.hint(b)
  if (a.type !== 'next') g.ft('hint')
  g.ft(a.type)
  if (a.type === 'pass') g.ft('yield')
}
function win(g, stage, gain) {
  const before = g.state()
  for (let i = 0; g.state().campaign.battle; i++) {
    assert.ok(i < 18, '远征没有结束')
    step(g)
  }
  const st = g.state()
  assert.equal(st.campaign.cleared, stage)
  assert.equal(st.pool.tickets, before.pool.tickets + gain)
  assert.deepEqual(st.runs, before.runs)
  assert.deepEqual(st.letters, before.letters)
}
function firstChapter(g) {
  const owned = g.state().pool.owned.includes(3)
  for (let stage = 1; stage <= 5; stage++) {
    begin(g, stage)
    const gain = stage === 5 ? 3 : stage === 3 && owned ? 2 : 1
    win(g, stage, gain)
    if (stage === 3) assert.deepEqual(g.state().pool.owned, [1, 2, 3])
    if (stage !== 5) g.ft('advance')
  }
}
let g = boot()
g.port('date')
g.screen('tryst')
g.call('date', 1, 'field', 0)
g.call('back')
g.port('more')
g.call('info', 1, 2)
g.call('equipTech', 1, 'echo')
assert.equal(g.state().campaign.tactics[1], 'echo')
g.call('equipTech', 1, 'base')
g.call('start', 1)
g.screen('read')
g.call('skip')
g.call('prep')
g.screen('summon')
assert.equal(g.state().runs[1].phase, 'prep')
g.call('back')
g = g.reload()
g.port('frontier')
firstChapter(g)
assert.equal(g.state().pool.tickets, 8)
assert.deepEqual(g.state().xp, { 1: 250, 2: 250 })
g.ft('summon')
g.screen('summon')
g.rng(0.6)
g.hs('one')
assert.deepEqual(g.state().pool.owned, [1, 2, 3, 7])
g.hs('enlist')
g.screen('frontier')
g.ft('close')
g.ft('home')
g.screen('home')
assert.ok(g.q('[data-dress="gala"]').classList.contains('sealed'))
g.port('frontier')
g.ft('decks')
g.ft('deck-tide')
g.ft('equip')
begin(g, 6)
step(g)
g.ft('pause')
g.ft('home')
const away = g.state().campaign
assert.equal(away.battle.stageId, 6)
g = g.reload()
g.port('go')
g.screen('prep')
assert.equal(g.state().runs[1].support, 7)
const scenes = [
  { id: 1, actions: [0, 1, 0, 0, 0], pages: [7, 8, 9, 11], orbs: [0, 1], ending: 11, venue: 8 },
  { id: 2, actions: [1, 1, 0, 0], pages: [33, 35], orbs: [0], ending: 33, venue: 32 },
  { id: 3, actions: [1, 0, 0, 0], pages: [39, 41], orbs: [1], ending: 39, venue: 38 },
]
function invite(g, { id, actions, pages, orbs, ending, venue }) {
  const before = g.state(), count = before.pool.tickets
  g.call('fight')
  g.screen('battle')
  // 邀约战从开战处重进，暂停中的远征则必须保留到具体一拍。
  if (id === 1) {
    const buttons = () => g.q('#app').querySelectorAll('button[data-hb]').map(b => b.textContent)
    const opening = buttons()
    g.tap('hb', actions[0])
    assert.notDeepEqual(buttons(), opening)
    g = g.reload()
    g.port('go')
    g.screen('battle')
    assert.deepEqual(buttons(), opening)
    assert.equal(g.state().pool.tickets, count)
    assert.deepEqual(g.state().campaign, before.campaign)
  }
  for (const index of actions.slice(0,-1)) g.tap('hb', index)
  // At the victory panel the account is already complete. Recover from
  // disk before touching "继续赴约", including any outstanding expedition.
  g.screen('battle')
  const posted = g.state()
  assert.equal(posted.runs[id].phase, 'reward')
  assert.equal(posted.pool.tickets, count + 4)
  assert.equal(posted.xp[id], (before.xp[id] || 0) + 100)
  assert.equal(posted.xp[posted.runs[id].support], (before.xp[posted.runs[id].support] || 0) + 50)
  assert.equal(posted.bonds[id], (before.bonds[id] || 0) + 5)
  const reopened=g.reload()
  reopened.port('go')
  reopened.screen('reward')
  assert.deepEqual(reopened.state(),posted)
  if(id===2) g.call('back')
  else g.tap('hb',actions.at(-1))
  g.screen('film')
  assert.deepEqual(g.state(),posted)
  assert.equal(g.state().pool.tickets, count + 4)
  if (id === 1) {
    g = g.reload()
    g.port('go')
  } else g.call('back')
  g.screen('reward')
  assert.equal(g.state().pool.tickets, count + 4)
  g.call('afterWin')
  for (const page of pages) {
    g.call('skip')
    g.call('go', page)
  }
  g.call('skip')
  g.call('assist')
  for (const n of orbs) g.tap('n', n)
  g.screen('end')
  const st = g.state()
  assert.equal(st.pool.tickets, count + 9)
  assert.equal(st.runs[id].phase, 'end')
  assert.equal(st.endings[ending].venue, venue)
  assert.equal(st.xp[id], (before.xp[id] || 0) + 150)
  assert.equal(st.bonds[id], (before.bonds[id] || 0) + 20)
  assert.deepEqual(st.campaign, before.campaign)
  g.call('tokenCard', venue)
  return g
}
g = invite(g, scenes[0])
assert.equal(g.q('#panel').querySelectorAll('button').some(b => b.attrs.onclick?.startsWith('G.useToken(')), false)
g.call('frontier')
assert.deepEqual(g.state().campaign, away)
win(g, 6, 1)
g.ft('return')
assert.equal(g.world.Campaign.canReserve(g.state(), 7), false)
g.ft('decks')
g.ft('reserves')
g.ft('aid-7')
g.ft('aidtrain')
g.screen('practice')
g.call('back')
g.screen('frontier')
assert.equal(g.q('[data-ft="aid-7"]').getAttribute('aria-pressed'), 'true')
g.ft('close')
g.ft('home')
g.tap('dress', 'gala')
assert.equal(g.state().outfits[1], 'gala')

// 两位主角的第一封私笺分别写入她们自己的主线。先把璃歌停在中途，再完成绯雪的邀约。
for (const id of [2, 3]) {
  g.tap('girl', id)
  g.port('date')
  const before = g.state().bonds[id] || 0
  g.call('date', id, 'field', 0)
  g.call('date', id, 'field')
  g.call('date', id, 'field', 0)
  assert.equal(g.state().bonds[id], before + 3)
  g.call('start', id)
  assert.equal(g.state().runs[id].echo.route, 0)
  g.call('next')
  if (id === 2) g.call('back')
}
const paused = g.state().runs[2]
g.call('skip')
g.call('prep')
g = invite(g, scenes[2])
assert.deepEqual(g.state().runs[2], paused)
assert.equal(g.world.Campaign.canReserve(g.state(), 7), true)
g.call('useToken', 38, false)
g.call('close')
g.call('home')
assert.equal(g.state().campaign.relic, 38)
g.port('frontier')
g.ft('decks')
g.ft('reserves')
g.ft('aid-7')
g.ft('wearaid')
g.ft('close')
g.ft('home')
g = g.reload()
assert.equal(g.state().campaign.reserve, 7)
assert.equal(g.state().campaign.relic, undefined)
g.tap('girl', 2)
g.port('go')
assert.deepEqual(g.state().runs[2], paused)
g.call('skip')
g.call('prep')
g = invite(g, scenes[1])
g.call('useToken', 32, false)
g.call('close')
g.call('home')
const together = g.state()
assert.equal(together.campaign.relic, 32)
assert.equal(together.campaign.reserve, undefined)
assert.equal(together.xp[7], 150)
assert.equal(together.pool.tickets, 35)
for (const id of [1, 2, 3]) {
  assert.equal(together.runs[id].phase, 'end')
  assert.ok(together.letters[id + '-field-0'] && together.battles[id] && together.dawns[id])
  assert.ok(g.world.Campaign.tactics(together, id).options.every(o => o.unlocked))
}
g.port('cards')
g.hs('ten')
assert.equal(g.state().pool.draws, 11)
assert.equal(g.state().pool.tickets, 25)
assert.deepEqual(g.state().runs, together.runs)
g.call('back')
g.call('logbook')
g.tap('jr','page',0)
g.tap('jr','leaf',2)
g.tap('jr','summon',0)
g.screen('summon')
g.call('back')
g.screen('journal')
assert.match(g.q('.jr-items').textContent,/不期而遇/)
g.tap('jr','leaf',0)
g.tap('jr', 'all', 0)
assert.equal(g.state().pool.tickets, 32)
assert.deepEqual(g.state().logbook, [2, 3, 4, 5, 6, 9, 11])
g.tap('jr', 'page', 2)
g.tap('jr', 'open', 5)
g.tap('jr', 'reply', 0)
assert.ok(g.state().logbook.includes(41))
const final = g.state()
g = g.reload()
g.call('logbook')
assert.deepEqual(g.state(), final)
assert.equal(g.world.StarRuntime.journal.overview(final).ready, 0)
console.log('空白档通过。三条主线、三封私笺、远征前 6 关、首次十连、七项目标和一封战地回信，余 32 封契约信。')

// 倒过来先赴绯雪的约。主角可在未入队时进行自己的邀约，首抽抽中本人则另选支援。
g = boot()
g.tap('girl', 3)
g.port('go')
g.call('skip')
g.call('prep')
g.rng(0.1)
g.hs('one')
assert.deepEqual(g.state().pool.owned, [1, 2, 3])
assert.equal(g.state().pool.tickets, 0)
assert.equal(g.state().runs[3].support, 1)
g.hs('go')
g.screen('prep')
g.call('back')
g.port('cards')
assert.ok(g.q('[data-hs="one"]').disabled && g.q('[data-hs="ten"]').disabled)
g.hs('earn')
firstChapter(g)
assert.deepEqual(g.state().pool.owned, [1, 2, 3])
assert.equal(g.state().pool.tickets, 8)
g.ft('readpost')
g.screen('journal')
g.tap('jr', 'reply', 1)
assert.deepEqual(g.state().logbook, [42])
g.call('back')
g.call('back')
g.screen('home')
g.port('go')
g.screen('prep')
assert.equal(g.state().runs[3].support, 1)
console.log('邀约先行通过。绯雪首抽本人、默认支援、零余额入口、第 3 关补偿、首领拆信和中途续约均正常。')

// 首次邀约的支援结果页必须与随后打开的编队同义。远征卡牌的攻、盾与此处的伤害不是一套数值。
for (const [roll, hero] of [[0.01, 4], [0.6, 7]]) {
  const fresh = boot()
  fresh.port('go')
  fresh.call('skip')
  fresh.call('prep')
  fresh.rng(roll)
  fresh.hs('one')
  const tip = fresh.world.supportTips[hero]
  assert.equal(fresh.state().runs[1].support, hero)
  assert.ok(tip && fresh.q('.hs-spell').textContent.includes(tip))
  fresh.hs('go')
  fresh.screen('prep')
  assert.ok(fresh.q('.supportdesc').textContent.includes(tip))
}
console.log('首次支援通过。焰姬和夜莺在召唤结果与邀约编队显示同一套效果。')
// A skill, an invitation and a genuine return to the selected slot.
for (const from of ['map','shelf','home']){
  const fresh=boot()
  if(from==='map'){
    fresh.port('frontier')
    fresh.ft('special-1')
    fresh.ft('choice-echo')
    fresh.ft('unlockecho')
  }else{
    if(from==='home')fresh.port('more')
    else {
      fresh.port('team')
      fresh.call('info',1,0)
    }
    fresh.call('info',1,2)
    fresh.call('cardDate',1)
  }
  fresh.screen('tryst')
  fresh.call('date',1,'field',0)
  assert.equal(fresh.state().bonds[1],3)
  fresh.call('back')
  fresh.screen(from==='map'?'frontier':from==='shelf'?'gallery':'home')
  if(from==='map')fresh.ft('weartech')
  else fresh.call('equipTech',1,'echo')
  assert.equal(fresh.reload().state().campaign.tactics[1],'echo')
}
console.log('私密邀约返回牌槽通过。验证大厅、图鉴与专属战术，私笺写入即可装备。')


// 两个打开的窗口可共享存储，也可分别读写。所有文件都只作为内存 Blob 流转。
{
  const previous = key + '.before-import', rescue = key + '.unreadable', legacy = 'starnight.scarlet.motion.v1'
  function bucket(entries = {}) {
    const data = new Map(Object.entries(entries))
    return {
      data, readable: true, limit: Infinity,
      getItem(name) {
        if (!this.readable) throw Error('SecurityError')
        return data.get(name) ?? null
      },
      setItem(name, value) {
        const size = [...new Map(data).set(name,value).values()].reduce((n,v)=>n+v.length,0)
        if (size > this.limit) throw Error('QuotaExceededError')
        data.set(name,value)
      },
      removeItem(name) { data.delete(name) },
    }
  }
  function open(storage, warning = false, eclipse = false) {
    const p = boot(undefined, storage, warning, eclipse)
    const pref = id => p.tap('pref',id)
    const file = input => {
      const target = p.q('.pf-file')
      target.files = [typeof input === 'string' ? new Blob([input]) : input]
      return p.q('.pref-root').onchange({target})
    }
    const download = (id='export') => { pref(id); return p.downloads.at(-1).text() }
    const options = () => p.world.G.options(2)
    return {...p, pref, file, download, options}
  }
  const drive = bucket(), a = open(drive), b = open(drive)
  a.port('date')
  a.call('date',1,'field',0)
  const original = drive.getItem(key)
  b.tap('girl',2)
  b.options()
  assert.ok(b.q('.pf-view').textContent.includes('暂停自动保存'))
  assert.equal(drive.getItem(key),original)
  const other = await b.download()
  const archive = a.world.Archive
  assert.equal(archive.read(other).summary.featured,2)
  assert.equal(archive.read(original).summary.letters,1)

  // 导入预览与确认之间，另一页面先推进了进度。主档和备份必须一起保留。
  a.call('back')
  const c = open(drive)
  c.options()
  await c.file(other)
  a.port('frontier')
  a.ft('start')
  const newest = drive.getItem(key)
  c.pref('apply')
  assert.equal(drive.getItem(key),newest)
  assert.equal(drive.getItem(previous),null)
  assert.ok(!c.q('[data-pref="apply"]'))

  // 一次失败的自动保存后临时导入，再切人。即使空间恢复也不能替换原档。
  const short = bucket({[key]:original}), d = open(short)
  short.limit = original.length
  d.port('date')
  d.call('date',1,'field',1)
  d.call('back')
  d.options()
  assert.equal(archive.read(await d.download()).summary.letters,2)
  await d.file(other)
  d.pref('apply')
  short.limit = Infinity
  d.tap('girl',3)
  assert.equal(short.getItem(key),original)

  // 普通写入失败可以重试。未执行临时导入时，恢复空间后可保存新获得的私笺。
  const retry = bucket({[legacy]:original}), back = open(retry)
  retry.limit = 0
  back.port('date')
  back.call('date',1,'field',1)
  assert.equal(retry.getItem(key),null)
  retry.limit = Infinity
  back.call('back')
  back.tap('girl',2)
  assert.equal(archive.read(retry.getItem(key)).summary.letters,2)
  assert.equal(retry.getItem(legacy),original)

  // 只够写备份，战斗档写不下。不能丢掉上一次备份。
  const tight = bucket({[key]:original,[previous]:other}), e = open(tight)
  tight.limit = original.length + other.length + 200
  e.options()
  await e.file(newest)
  e.pref('apply')
  assert.equal(tight.getItem(key),original)
  assert.equal(tight.getItem(previous),other)
  tight.limit = Infinity
  // 先选的文件最后才读完，以后选的为准。
  let complete
  const slow = e.file({size:other.length,text:()=>new Promise(done=>{complete=done})})
  await e.file(newest)
  complete(other)
  await slow
  e.pref('apply')
  assert.equal(e.state().campaign.battle.stageId,1)
  e.options()
  e.pref('undo')
  e.pref('apply')
  assert.deepEqual(e.state().letters,JSON.parse(original).letters)

  // 无法读存储和无法解析存档是两个不同的恢复路径。
  const denied = bucket({[key]:original})
  denied.readable = false
  const f = open(denied)
  denied.readable = true
  f.tap('girl',3)
  assert.equal(denied.getItem(key),original)
  for (const bad of [original.slice(0,-1), '']) {
    const broken = bucket({[key]:bad,[legacy]:original,[previous]:other})
    const h = open(broken,true)
    await h.file('{')
    assert.equal(await h.download('raw'),bad)
    await h.file(newest)
    h.pref('apply')
    assert.equal(broken.getItem(rescue),bad)
    assert.equal(broken.getItem(previous),other)
    assert.equal(broken.getItem(legacy),original)
    h.options()
    assert.equal(await h.download('rescue'),bad)
  }
  // 模拟同源旧版双存档。读入、导入与回退都不应改动两个旧键。
  const oldRaid='starnight.scarlet.crusade.v1', eclipse='starnight.scarlet.eclipse.v1'
  const legacyRaid = JSON.stringify({v:1,starterId:8,crusadeRoster:[8],cleared:[1],squad:[8],draws:17,noUR:17,srStreak:3,
    outfits:['boudoir12.webp'],stars:{1:3},equippedRelics:{8:'garter_lace'}})
  const oldDrive=bucket({[key]:original,[oldRaid]:legacyRaid})
  const migrated=open(oldDrive,false,true)
  const copied=oldDrive.getItem(eclipse)
  assert.equal(archive.read(copied).state.crusade.stars[1],3)
  migrated.options()
  const savedFull=archive.read(await migrated.download())
  assert.equal(savedFull.summary.raid.draws,17)
  assert.equal(savedFull.state.crusade.noUR,17)
  await migrated.file(other)
  migrated.pref('apply')
  assert.equal(archive.read(oldDrive.getItem(eclipse)).summary.raid.draws,0)
  migrated.options()
  migrated.pref('undo')
  migrated.pref('apply')
  assert.equal(archive.read(oldDrive.getItem(eclipse)).state.crusade.noUR,17)
  assert.equal(oldDrive.getItem(key),original)
  assert.equal(oldDrive.getItem(oldRaid),legacyRaid)
  const stale=migrated.world.StarCrusade.loadState()
  const reopened=open(oldDrive,false,true).world.StarCrusade
  assert.equal(reopened.loadState().starterId,8)
  reopened.setWardrobe3d(1,'gala')
  stale.gifts++
  assert.equal(migrated.world.StarCrusade.saveState(stale),false)
  assert.equal(archive.read(oldDrive.getItem(eclipse)).state.crusade.wardrobe3d[1],'gala')
  console.log('星蚀同源双档合并、完整导出、旧档导入、备份恢复和跨页保护通过。')
  console.log('存档保护通过。跨页冲突、写入失败、备份回退、导入顺序与原始副本均正常。')
}
// Demonstrations can start on an account with an ongoing expedition. All
// experience, recruitments, quiz results and options must stay in the demo.
{
  const original = JSON.stringify(together)
  let current=original, writes=0
  const storage={
    getItem(k){return k===key?current:null},
    setItem(k,text){assert.equal(k,key);current=text;writes++},
  }
  const x=boot(undefined,storage)
  const rv=action=>x.tap('rv',action)
  const pref=action=>x.tap('pref',action)
  const menu=()=>{x.screen('home'); x.call('options'); pref('preview')}
  const dialog=()=>x.q('dialog[open]')
  const logo=()=>{x.screen('home'); x.call('showcase')}
  const visible=s=>assert(x.q(s),'missing visible '+s)
  menu()
  rv('recruit')
  x.screen('frontier')
  for(const a of '513+3132'){
    if(a==='+'){x.ft('next');continue}
    x.ft('card-'+(Number(a)-1))
    x.ft('play')
  }
  assert.match(x.q('.ft-view').textContent,/结契 SSR · 绯雪/)
  assert.match(x.q('.ft-view').textContent,/Lv\.2|Lv\. 2|Lv\.1.*2|升至.*2/)
  x.ft('summon')
  x.screen('summon')
  x.hs('ten')
  x.call('back')
  x.ft('showcase')
  x.call('close')
  x.call('options')
  x.tap('tab',2)
  assert(!x.q('[data-pref="export"]')&&!x.q('[data-pref="reset"]'))
  pref('preview')
  rv('lesson')
  assert.match(dialog().textContent,/末拍演练/)
  x.ft('qlearn-1')
  x.ft('qcard-1')
  x.ft('qlane-0')
  x.ft('qcast')
  assert.match(x.q('.ft-view').textContent,/守住了/)
  x.ft('showcase')
  rv('climax')
  visible('[data-ft="play"]')
  const threeBeats=boost=>{
    x.ft('card-2')
    x.ft('boost')
    x.ft('play')
    x.ft('card-3')
    x.ft('play')
    x.ft('card-2')
    if(boost)x.ft('boost')
    x.ft('play')
    assert.match(x.q('.ft-view').textContent,boost?/远征胜利/:/惜败而归/)
    assert.match(x.q('.ft-view').textContent,boost?/6 比 5/:/6 比 7/)
    if(boost){
      x.ft('homeward-11')
      x.screen('homeward')
      const hw=n=>x.tap('homeward',n)
      hw('whisper')
      hw('proof')
      assert.match(x.q('.hw-trigger').textContent,/蓄势接异色牌/)
      hw('proof')
      hw('reply-2')
      assert.match(x.q('.hw-gain').textContent,/好感 \+1.*断潮一矢/)
      hw('again')
      hw('reply-1')
      assert.doesNotMatch(x.q('.hw-gain').textContent,/好感 \+1/)
      hw('compare')
      assert.match(x.q('.hw-content').textContent,/追星连珠.*断潮一矢/s)
      hw('equip')
      hw('map')
      x.ft('special-1')
      assert.match(x.q('dialog[open]').textContent,/断潮一矢.*当前/s)
      x.ft('backtech')
    }else assert(!x.q('[data-ft="homeward-11"]'))
    x.ft('showcase')
  }
  threeBeats(false)
  rv('climax')
  threeBeats(true)
  rv('tab1')
  rv('rescue')
  x.screen('frontier')
  x.ft('stock-rescue')
  assert.match(dialog().textContent,/踏枝/)
  assert.match(dialog().textContent,/千樱吹雪/)
  x.ft('close')
  x.ft('card-0')
  x.ft('swap')
  assert.match(x.q('.ft-view').textContent,/千樱吹雪/)
  x.ft('play')
  assert.match(x.q('.ft-view').textContent,/远征胜利/)
  assert.match(x.q('.ft-view').textContent,/1 比 0/)
  x.ft('showcase')
  rv('tab0')
  rv('rewrite')
  x.screen('frontier')
  assert.match(dialog().textContent,/正式战绩\s*0 比 2/)
  const earlier=x.world.Campaign.backplay.list()
  assert.equal(earlier.length,9)
  assert.equal(earlier[0].card.name,'轻羽')
  const table=()=>x.q('.ft-view').textContent
  const origin='rp-'+earlier[0].id
  x.ft(origin)
  assert.match(table(),/同局再试/)
  x.ft('card-2')
  x.ft('play')
  assert.match(table(),/含珠/)
  x.ft('rp-undo')
  assert.match(table(),/碎镜/)
  x.ft('pile')
  assert.match(dialog().textContent,/在手 6.*已出 0.*余牌 8/)
  x.ft('close')
  x.ft('card-0')
  x.ft('play')
  assert.match(table(),/月井/)
  x.ft('rp-menu')
  x.ft(origin)
  for(const c of '32A3+D2Ca-+4B3A'){
    if(c==='+')x.ft('next')
    else if(c==='-'){x.ft('pass');x.ft('yield')}
    else{
      x.ft('card-'+('123456ABCDEFabcdef'.indexOf(c)%6))
      if(/[A-F]/.test(c))x.ft('boost')
      x.ft(/[a-f]/.test(c)?'swap':'play')
    }
  }
  assert.match(table(),/你改写了胜负/)
  assert.match(table(),/正式 0 比 2.*练习 2 比 1/)
  assert.doesNotMatch(table(),/经验 \+|首次通关|去召唤/)
  x.ft('log')
  assert.match(dialog().getAttribute('aria-label'),/练习/)
  x.ft('close')
  x.ft('rp-undo')
  x.ft('rp-back')
  assert.match(table(),/惜败而归/)
  assert.deepEqual(x.world.Campaign.backplay.list(),earlier)
  x.ft('rp-menu')
  x.ft('rp-'+earlier[3].id)
  x.ft('rp-back')
  x.ft('showcase')
  assert.equal(x.world.Campaign.backplay.list().length,0)
  rv('tab1')
  for(const [name,button] of [['harbor','qstart'],['draft','auctionpin-0'],['patrol','watchbegin'],['atlas','start']]){
    rv(name)
    x.screen('frontier')
    visible('[data-ft="'+button+'"]')
    if(name==='atlas'){
      const book=()=>x.q('dialog[open]').textContent
      x.ft('kits')
      assert.match(book(),/待存入的阵容/)
      x.ft('kit-inspect')
      assert.equal(x.q('dialog[open]').querySelectorAll('.ft-list div').length,14)
      x.ft('kit-cancel')
      x.ft('kit-save')
      assert.match(book(),/已存入阵容 Ⅰ/)
      x.ft('kit-exit')
      x.ft('roster')
      x.ft('hero-8')
      x.ft('recruit')
      x.ft('kits')
      x.ft('kit-1')
      assert.match(book(),/当前 → 切换后/)
      x.ft('kit-apply')
      assert.match(book(),/保存当前搭配吗/)
      x.ft('kit-keep')
      assert.match(book(),/已保存到 Ⅱ，已切换到阵容 Ⅰ/)
      x.ft('kit-2')
      x.ft('kit-apply')
      assert.match(book(),/已切换到阵容 Ⅱ/)
      x.ft('kit-1')
      x.ft('kit-write')
      x.ft('kit-cancel')
      assert.match(book(),/查看阵容 Ⅰ/)
      x.ft('kit-remove')
      x.ft('kit-ok')
      assert.match(book(),/已清空阵容 Ⅰ/)
      x.ft('kit-exit')
    }
    x.ft('showcase')
  }
  rv('tab2')
  rv('lead3')
  rv('return')
  x.screen('homeward')
  assert.match(x.q('.hw-text').textContent,/雪地里的两行脚印/)
  x.tap('homeward','page-32')
  x.tap('homeward','reply-1')
  assert.match(x.q('.hw-content').textContent,/护花铃/)
  x.call('back')
  rv('note')
  x.screen('tryst')
  x.call('date',3,'night',1)
  x.call('back')
  logo()
  rv('film')
  x.screen('film')
  x.call('back')
  rv('exit')
  x.screen('home')
  assert.equal(writes,0)
  assert.equal(current,original)
  x.tap('girl',1)
  x.tap('girl',2)
  assert(writes>0)
  assert.equal(x.state().featured,2)
  assert.deepEqual(x.state().pool,together.pool)
  assert.deepEqual(x.state().campaign,together.campaign)
  assert.deepEqual(x.state().letters,together.letters)
  assert.deepEqual(x.state().bonds,together.bonds)
  assert.deepEqual(x.state().xp,together.xp)
}
console.log('试演与存档隔离通过，战斗十连、双灯残局、争牌、巡夜、夜间私笺和短片全程未写入原进度。')

{
  const h = boot()
  assert.ok(h.q('.port').classList.contains('is-ensemble'), '主页默认启用 UR+SSR 星夜合照')
  assert.ok(!h.q('.port').classList.contains('is-focused'), '主页初始为纯净全景态')
  assert.equal(h.q('.ens-spots').querySelectorAll('button').length, 4, '合照包含四位女主点选热区')
  h.tap('girl', 2)
  assert.equal(h.state().featured, 2)
  h.tap('spot', 4)
  assert.ok(h.q('.port').classList.contains('is-focused'), '轻触画中女主进入推镜聚焦态')
  assert.equal(h.q('.port').dataset.scene, '4')
  assert.match(h.q('.port-copy').textContent, /UR[\s\S]*赤龙女王[\s\S]*焰姬/)
  assert.equal(h.state().featured, 2, '切换 UR 焰姬不覆盖 SSR 存档 featured 字段')
  const line0 = h.q('.port-line').textContent
  h.tap('spot', 4)
  assert.notEqual(h.q('.port-line').textContent, line0, '再次轻触当前聚焦女主推进私语台词')
  h.port('queenTouch')
  assert.ok(h.q('dialog[open]').classList.contains('queen-art-modal'), 'UR 焰姬支持六部位触碰原画')
  h.tap('qzone', 0)
  assert.match(h.q('#queen-quote').textContent, /触碰龙角根/)
  h.call('close')
  h.port('zoom')
  assert.ok(h.q('dialog[open]').classList.contains('ens-art-modal'), '合照模式放大展示群芳原画')
  h.call('close')
  h.port('unfocus')
  assert.ok(!h.q('.port').classList.contains('is-focused'), '可退回四人全景卧榻态')
  h.tap('focus', 4)
  assert.ok(h.q('.port').classList.contains('is-focused'))
  h.port('date')
  h.screen('tryst')
  h.call('queenDate', 'royal', 0)
  assert.equal(h.state().viewed[51], true)
  assert.equal(h.state().bonds[4], 4)
  h.call('back')
  h.screen('home')
  h.tap('focus', 4)
  h.port('go')
  h.screen('prep')
  assert.match(h.q('.brief').textContent, /烬铠孽龙/)
  h.call('queenFight')
  h.screen('battle')
  h.tap('hb', 0)
  h.tap('hb', 0)
  h.tap('hb', 0)
  h.tap('hb', 0)
  h.screen('film')
  h.call('back')
  h.screen('reward')
  assert.equal(h.state().viewed[55], true, '赤龙讨伐首胜解锁卸冠锁腕与动态视频')
  assert.ok(h.state().xp[4] >= 135, '讨伐与侍寝奖励经验使 UR 焰姬升级')
  h.call('queenDate', 'unveiled')
  h.screen('tryst')
  h.call('queenDate', 'unveiled', 0)
  assert.equal(h.state().viewed[53], true)
  assert.doesNotThrow(() => h.world.Archive.read(h.world.Archive.pack(h.state())))
  h.call('back')
  h.screen('home')
  h.port('viewmode')
  assert.ok(!h.q('.port').classList.contains('is-ensemble'), '可切换至单人立绘模式')
  h.port('viewmode')
  assert.ok(h.q('.port').classList.contains('is-ensemble'), '可切回星夜合照模式')
}
console.log('大厅全景推镜、UR 焰姬回合讨伐升级、双套侍寝私笺、六部位触碰与动态视频闭环通过。')

