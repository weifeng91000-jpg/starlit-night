// node test-runtime.mjs  ·  npm ci 后运行。只在内存中打包源文件，避免误测过期 runtime.js。
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { Script, createContext } from 'node:vm'
import { buildSync } from 'esbuild'

const source = buildSync({
  absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
  entryPoints: ['engine/runtime.ts'],
  target: 'es2020',
  format: 'iife',
  platform: 'browser',
  bundle: true,
  write: false,
  legalComments: 'none',
})
const runtime = new Script(source.outputFiles[0].text, { filename: 'engine/runtime.ts (esbuild)' })
const cache = new Map()
function load(world, ...names) {
  for (const name of names) {
    const file = name + '.js'
    if (!cache.has(file)) cache.set(file, new Script(readFileSync(new URL(file, import.meta.url), 'utf8'), { filename: file }))
    cache.get(file).runInContext(world)
  }
}
const drain = () => new Promise((resolve) => setImmediate(resolve))
const copy = (x) => JSON.parse(JSON.stringify(x))
const play = { type: 'play', index: 0 }
const pass = { type: 'pass' }
const next = { type: 'next' }
const swap = { type: 'swap', index: 0 }
const nothing = () => {}

// 只替代定时器、界面节点和图形提供者。回合控制器、规则、存档与远征事件处理器均使用项目源码。
function virtualClock() {
  const scheduled = new Map()
  let now = 0,
    serial = 0
  return {
    add(callback, delay = 0) {
      scheduled.set(++serial, { callback, time: now + delay })
      return serial
    },
    clear(id) {
      scheduled.delete(id)
    },
    count() {
      return scheduled.size
    },
    advance(ms) {
      const end = now + ms
      for (let n = 0; ; n++) {
        assert.ok(n < 2000, '定时器未收敛')
        const due = [...scheduled].sort((a, b) => a[1].time - b[1].time)[0]
        if (!due || due[1].time > end) break
        scheduled.delete(due[0])
        now = due[1].time
        due[1].callback()
      }
      now = end
    },
  }
}
function boot(t) {
  const warnings = [],
    scripts = [],
    clock = virtualClock()
  const document = {
    createElement(tag) {
      return {
        tag,
        removed: false,
        remove() {
          this.removed = true
        },
      }
    },
    head: {
      appendChild(script) {
        scripts.push(script)
      },
    },
  }
  const world = createContext({
    window: {},
    document,
    setTimeout: clock.add,
    clearTimeout: clock.clear,
    console: { log: nothing, warn: (...v) => warnings.push(v), error: (...v) => warnings.push(v) },
  })
  runtime.runInContext(world)
  load(world, 'campaign')
  // 测试结束前必须把这些异常也收回来。
  t.after(() => clock.advance(0))
  return { world, win: world.window, C: world.window.Campaign, runtime: world.window.StarRuntime, scripts, warnings, clock }
}

function encounter(t, hooks = {}) {
  const env = boot(t),
    { C, runtime } = env
  const p = C.initial()
  const battle = C.start(p, 1, [1, 2], 'dawn', [1, 2], 1)
  const frames = [],
    changes = [],
    saves = [],
    requests = [],
    errors = [],
    strikes = [],
    resumes = [],
    cancels = []
  let view = C.view(battle)
  const actor = runtime.director({
    read() {
      return view
    },
    dispatch(cmd) {
      requests.push(cmd)
      const override = hooks.dispatch?.(cmd)
      if (override !== undefined) return override
      const events = C.act(battle, cmd)
      view = C.view(battle)
      return events
    },
    commit(board) {
      hooks.commit?.(board)
      saves.push(copy(p))
    },
    animate(change, timing) {
      changes.push(change)
      frames.push(timing)
      hooks.animate?.(timing)
      return () => {
        cancels.push(timing)
        hooks.cancel?.(timing)
      }
    },
    strike(change) {
      strikes.push(change)
      hooks.strike?.(change)
    },
    resume(change) {
      resumes.push(change)
      hooks.resume?.(change)
    },
    error(error) {
      errors.push(error)
      hooks.error?.(error)
    },
  })
  t.after(() => actor.dispose())
  return {
    ...env,
    p,
    actor,
    battle,
    frames,
    changes,
    saves,
    requests,
    errors,
    strikes,
    resumes,
    cancels,
    read: () => view,
    setView(value) {
      view = value
    },
  }
}
function noisy(timing) {
  timing.end()
  timing.strike()
  timing.end()
}

test('按实时手牌与阶段校验命令，拒绝重复换牌、空事件和终局的迟到输入', (t) => {
  const hooks = {}
  const e = encounter(t, hooks),
    d = e.actor
  d.issue(play)
  e.setView(null)
  d.attach()
  d.issue(play)
  e.setView(e.C.view(e.battle))
  d.attach()
  for (const index of [-1, 6, Infinity, NaN, 0.5, '1', null, undefined]) {
    d.issue({ type: 'play', index })
    d.issue({ type: 'swap', index })
  }
  d.issue(next)
  d.issue({ type: 'unknown' })
  assert.equal(e.requests.length, 0)
  hooks.dispatch = () => []
  d.issue(play)
  assert.equal(e.requests.length, 1)
  assert.equal(e.saves.length + e.frames.length + e.resumes.length, 0)
  delete hooks.dispatch
  const intent = e.read().intent
  d.issue(swap)
  d.issue(swap)
  assert.equal(e.read().intent.id, intent.id)
  assert.equal(e.read().canSwap, false)
  d.issue(pass)
  assert.equal(e.read().phase, 'round')
  d.issue(pass)
  d.issue(play)
  d.issue(swap)
  d.issue(next)
  d.issue(next)
  assert.equal(e.read().round, 2)
  assert.equal(e.read().canSwap, true)
  d.issue(pass)
  assert.equal(e.read().phase, 'done')
  d.detach()
  d.attach()
  for (const cmd of [play, swap, pass, next]) d.issue(cmd)
  d.finishEffect()
  assert.deepEqual(e.requests, [play, swap, pass, next, pass])
  assert.equal(e.saves.length, 4)
  assert.equal(e.resumes.length, 4)
  assert.equal(e.frames.length + e.strikes.length, 0)
})

test('双击、所有端口同步重入和乱序结束信号只提交一次，跳过前后都能继续', (t) => {
  const hooks = {}
  const e = encounter(t, hooks),
    d = e.actor
  for (const k of ['dispatch', 'commit', 'animate', 'strike', 'resume', 'cancel']) hooks[k] = () => d.issue(play)
  d.attach()
  const before = copy(e.read()),
    preview = copy(e.C.preview(e.battle, 0))
  d.issue(play)
  const first = e.frames[0]
  assert.equal(d.busy(), true)
  assert.equal(e.saves.length, 1)
  assert.deepEqual(e.saves[0], copy(e.p))
  assert.deepEqual(copy(e.changes[0].from), before)
  assert.deepEqual(copy(e.changes[0].to), copy(e.read()))
  assert.deepEqual(copy(e.changes[0].clash.preview), preview)
  for (const cmd of [play, swap, pass, next]) d.issue(cmd)
  first.strike()
  first.strike()
  d.issue(play)
  assert.equal(e.strikes.length, 1)
  assert.equal(e.resumes.length, 0)
  d.finishEffect()
  noisy(first)
  assert.equal(d.busy(), false)
  d.issue(play)
  noisy(first)
  d.attach()
  assert.equal(d.busy(), true)
  assert.equal(e.resumes.length, 1)
  d.finishEffect()
  d.finishEffect()
  noisy(e.frames[1])
  assert.equal(e.requests.length, 2)
  assert.equal(e.saves.length, 2)
  assert.equal(e.cancels.length, 2)
  assert.deepEqual(e.strikes, e.changes)
  assert.deepEqual(e.resumes, e.changes)
  assert.equal(d.busy(), false)
  assert.deepEqual(e.errors, [])
})

test('减少动态效果时，演出在返回清理函数前同步结束，仍然只结算一次', (t) => {
  const e = encounter(t, { animate: noisy, cancel: noisy })
  e.actor.attach()
  e.actor.issue(play)
  assert.equal(e.actor.busy(), false)
  for (const list of [e.requests, e.saves, e.strikes, e.resumes, e.cancels]) assert.equal(list.length, 1)
  e.actor.issue(play)
  assert.equal(e.saves.length, 2)
})

for (const stage of ['windup', 'recovery']) {
  test('离场和重新挂接隔离旧回调 · ' + stage, (t) => {
    const e = encounter(t, { cancel: noisy }),
      d = e.actor
    d.attach()
    d.issue(play)
    const old = e.frames[0]
    if (stage === 'recovery') old.strike()
    const count = e.strikes.length
    d.detach()
    d.detach()
    d.issue(play)
    assert.equal(e.cancels.length, 1)
    d.attach()
    d.issue(play)
    noisy(old)
    assert.equal(d.busy(), true)
    assert.equal(e.strikes.length, count)
    assert.equal(e.resumes.length, 0)
    d.dispose()
    d.dispose()
    noisy(e.frames[1])
    d.attach()
    d.issue(play)
    d.finishEffect()
    assert.equal(e.requests.length, 2)
    assert.equal(e.saves.length, 2)
    assert.equal(e.cancels.length, 2)
    assert.equal(e.strikes.length, count)
    assert.equal(e.resumes.length, 0)
  })
}
for (const action of ['detach', 'dispose']) {
  for (const stage of ['commit', 'animate', 'strike']) {
    test('回调内同步离场，停止后续表现 · ' + stage + ' / ' + action, (t) => {
      const hooks = {}
      const e = encounter(t, hooks),
        d = e.actor
      hooks[stage] = () => d[action]()
      d.attach()
      d.issue(play)
      if (e.frames[0]) noisy(e.frames[0])
      assert.equal(e.saves.length, 1)
      assert.equal(e.frames.length, stage === 'commit' ? 0 : 1)
      assert.equal(e.cancels.length, e.frames.length)
      assert.equal(e.strikes.length, stage === 'strike' ? 1 : 0)
      assert.equal(e.resumes.length, 0)
      delete hooks[stage]
      d.attach()
      d.issue(play)
      assert.equal(e.requests.length, action === 'detach' ? 2 : 1)
    })
  }
}

for (const stage of ['commit', 'strike']) {
  test('在同一回调中离场再进入，不把上一场的动作画到新页面 · ' + stage, (t) => {
    const hooks = {}
    const e = encounter(t, hooks),
      d = e.actor
    hooks[stage] = () => {
      d.detach()
      // 这里改用另一个牌序的真实界面数据，旧的命中、重绘都不应再执行。
      e.setView(sample(e.C, 91).view)
      d.attach()
    }
    d.attach()
    d.issue(play)
    if (stage === 'strike') e.frames[0].end()
    assert.equal(e.resumes.length, 0)
    assert.equal(e.frames.length, stage === 'strike' ? 1 : 0)
    assert.equal(e.cancels.length, e.frames.length)
    assert.equal(d.busy(), false)
    delete hooks[stage]
    e.setView(e.C.view(e.battle))
    d.issue(play)
    e.frames.at(-1).end()
    assert.equal(e.saves.length, 2)
    assert.equal(e.resumes.length, 1)
  })
}

for (const stage of ['animate', 'strike', 'resume', 'cancel']) {
  test('表现故障不会卡死下一拍 · ' + stage, (t) => {
    const hooks = {}
    const e = encounter(t, hooks),
      d = e.actor
    hooks[stage] = () => {
      throw new Error('模拟表现层失效')
    }
    d.attach()
    d.issue(play)
    noisy(e.frames[0])
    assert.equal(d.busy(), false)
    assert.equal(e.resumes.length, 1)
    assert.equal(e.strikes.length, 1)
    assert.equal(e.saves.length, 1)
    assert.ok(e.warnings.length)
    assert.equal(e.errors.length, 0)
    delete hooks[stage]
    d.issue(play)
    noisy(e.frames[1])
    assert.equal(e.resumes.length, 2)
    assert.equal(e.saves.length, 2)
  })
}
for (const stage of ['dispatch', 'commit']) {
  test('规则或持久化失败时禁止继续出牌，恢复到上一次成功保存 · ' + stage, (t) => {
    const hooks = {}
    const e = encounter(t, hooks),
      d = e.actor
    d.attach()
    d.issue(play)
    e.frames[0].end()
    const saved = copy(e.saves[0]),
      cause = new Error('模拟保存失败')
    hooks[stage] = () => {
      throw cause
    }
    hooks.error = () => d.issue(play)
    d.issue(play)
    assert.equal(e.errors.length, 1)
    assert.equal(e.errors[0], cause)
    assert.equal(d.status(), 'fault')
    d.detach()
    d.attach()
    d.finishEffect()
    d.issue(play)
    assert.equal(e.requests.length, 2)
    assert.equal(e.frames.length, 1)
    assert.equal(e.saves.length, 1)
    d.dispose()
    const restored = e.C.normalize(saved, [1, 2])
    assert.ok(restored.battle)
    assert.deepEqual(copy(restored), e.saves[0])
    assert.equal(copy(restored.battle).turn, 2)
  })
}

// 让图形模块主动控制命中、结束和故障。加载和创建要按真实 Promise 时序处理。
const asset = (key) => 'assets/' + key
function graphics(hooks = {}) {
  const shows = [],
    selections = [],
    clashes = [],
    stops = [],
    releases = [],
    pauses = [],
    clients = []
  const provider = {
    version: 'test',
    create(resolve) {
      const id = clients.length
      clients.push(resolve)
      hooks.create?.()
      return {
        show(board, host) {
          shows.push({ id, board, host })
          hooks.show?.()
        },
        select(card) {
          selections.push(card)
          hooks.select?.(card)
        },
        clash(event, fast, timing) {
          clashes.push({ event, fast, timing })
          hooks.clash?.(timing)
          return () => {
            stops.push(timing)
            hooks.cancel?.()
          }
        },
        suspend() {
          pauses.push(id)
          hooks.suspend?.()
        },
        dispose() {
          releases.push(id)
          hooks.dispose?.()
        },
      }
    },
  }
  return { provider, clients, shows, selections, clashes, stops, releases, pauses }
}
function sample(C, seed = 1) {
  const b = C.start(C.initial(), 1, [1, 2], 'dawn', [1, 2], seed)
  const view = C.view(b)
  return { view, impact: C.act(b, play)[0], host: { container: {}, party: {}, enemy: {}, intent: {} } }
}
const signals = { strike: nothing, end: nothing }

test('共享延迟加载，按最新场景与手牌展示，已经离开的宿主不创建场景', async (t) => {
  const { C, runtime, win, scripts } = boot(t)
  const a = runtime.theatre(asset),
    b = runtime.theatre(asset),
    c = runtime.theatre(asset)
  const old = sample(C),
    fresh = sample(C, 2),
    g = graphics()
  a.show(old.view, old.host)
  a.select(old.view.hand[2])
  b.show(old.view, old.host)
  c.show(old.view, old.host)
  assert.equal(a.clash(old.impact, false, signals), null)
  b.dispose()
  c.suspend()
  a.suspend()
  a.show(fresh.view, fresh.host)
  a.select(fresh.view.hand[0])
  a.select(fresh.view.hand[4])
  assert.equal(scripts.length, 1)
  assert.equal(scripts[0].src, 'arena.js')
  win.StarBattle = g.provider
  scripts[0].onload()
  await drain()
  assert.ok(scripts[0].removed)
  assert.equal(g.clients.length, 1)
  assert.equal(g.clients[0]('hero.webp'), asset('hero.webp'))
  assert.equal(g.shows.length, 1)
  assert.equal(g.shows[0].host, fresh.host)
  assert.equal(g.shows[0].board, fresh.view)
  assert.deepEqual(g.selections, [fresh.view.hand[4]])
  const cancel = a.clash(fresh.impact, true, signals)
  assert.equal(g.clashes[0].event, fresh.impact)
  assert.equal(g.clashes[0].fast, true)
  cancel()
  a.suspend()
  a.select(old.view.hand[0])
  assert.equal(a.clash(old.impact, true, signals), null)
  assert.equal(g.selections.length, 1)
  assert.equal(g.clashes.length, 1)
  a.show(old.view, old.host)
  assert.equal(g.shows.length, 2)
  assert.equal(g.selections.at(-1), null)
  c.show(old.view, old.host)
  b.show(old.view, old.host)
  await drain()
  assert.equal(scripts.length, 1)
  assert.equal(g.clients.length, 2)
  assert.equal(g.shows.length, 3)
  for (const item of [a, b, c]) {
    item.dispose()
    item.dispose()
  }
  assert.deepEqual(g.releases, [0, 1])
})

test('单文件模式的惰性工厂只调用一次，多处独立战场互不释放', async (t) => {
  const { runtime, C, win, scripts } = boot(t)
  const g = graphics(),
    { view, host } = sample(C)
  let calls = 0
  win.loadBattleGraphics = () => {
    calls++
    win.StarBattle = g.provider
  }
  const first = runtime.theatre(asset),
    second = runtime.theatre(asset)
  assert.equal(calls, 0)
  first.show(view, host)
  second.show(view, host)
  await drain()
  assert.equal(calls, 1)
  assert.equal(scripts.length, 0)
  assert.equal(g.clients.length, 2)
  second.dispose()
  first.show(view, host)
  assert.equal(g.shows.length, 3)
  assert.notEqual(g.shows.at(-1).id, g.releases[0])
  first.dispose()
  assert.equal(new Set(g.releases).size, 2)
})

for (const failure of ['脚本缺失', '空模块', '单文件包装异常']) {
  test('加载失败时本场继续用轻量表现，下场可以重新加载 · ' + failure, async (t) => {
    const { runtime, C, win, scripts, warnings } = boot(t)
    const { view, host, impact } = sample(C)
    const a = runtime.theatre(asset),
      b = runtime.theatre(asset)
    if (failure === '单文件包装异常')
      win.loadBattleGraphics = () => {
        throw Error('模块损坏')
      }
    a.show(view, host)
    b.show(view, host)
    if (failure !== '单文件包装异常') {
      assert.equal(scripts.length, 1)
      if (failure === '空模块') scripts[0].onload()
      else scripts[0].onerror()
      assert.ok(scripts[0].removed)
    }
    await drain()
    assert.ok(warnings.length)
    a.show(view, host)
    a.select(view.hand[0])
    assert.equal(a.clash(impact, true, signals), null)
    assert.equal(b.clash(impact, false, signals), null)
    delete win.loadBattleGraphics
    const g = graphics(),
      retry = runtime.theatre(asset)
    const count = scripts.length
    retry.show(view, host)
    assert.equal(scripts.length, count + 1)
    win.StarBattle = g.provider
    scripts.at(-1).onload()
    await drain()
    assert.equal(g.clients.length, 1)
    assert.equal(g.shows[0].host, host)
    a.dispose()
    b.dispose()
    retry.dispose()
    assert.equal(g.releases.length, 1)
  })
}
for (const hook of ['create', 'show', 'select', 'clash', 'suspend', 'dispose']) {
  test('图形故障不阻塞退出，资源只释放一次 · ' + hook, async (t) => {
    const { runtime, C, win, warnings } = boot(t)
    const { view, host, impact } = sample(C)
    const fail = () => {
      throw new Error('模拟图形故障')
    }
    // 降级过程中，释放函数本身也可能失败。
    const g = graphics({ [hook]: fail, dispose: fail })
    win.StarBattle = g.provider
    const a = runtime.theatre(asset)
    a.show(view, host)
    await drain()
    if (hook === 'clash') assert.equal(a.clash(impact, false, signals), null)
    if (hook === 'suspend') a.suspend()
    if (hook === 'dispose') a.dispose()
    a.show(view, host)
    a.select(view.hand[1])
    assert.equal(a.clash(impact, false, signals), null)
    a.dispose()
    a.dispose()
    await drain()
    assert.ok(warnings.length)
    assert.equal(g.clients.length, 1)
    assert.equal(g.releases.length, hook === 'create' ? 0 : 1)
  })
}
for (const step of ['create', 'show']) {
  test('图形组件在构造或显示时触发离场，不保留陈旧资源 · ' + step, async (t) => {
    const { runtime, C, win } = boot(t)
    const { view, host, impact } = sample(C)
    const a = runtime.theatre(asset)
    const g = graphics({ [step]: () => a.dispose() })
    win.StarBattle = g.provider
    a.show(view, host)
    await drain()
    a.dispose()
    a.select(view.hand[0])
    assert.equal(a.clash(impact, false, signals), null)
    assert.equal(g.shows.length, step === 'show' ? 1 : 0)
    assert.deepEqual(g.selections, [])
    assert.deepEqual(g.releases, [0])
  })
}

// 实际挂载 Frontier，保留真实的事件门控、结算和兜底计时。节点只实现控制器用到的能力。
class Element {
  children = new Map()
  listeners = new Map()
  attrs = new Map()
  style = { setProperty: nothing }
  classList = { add: nothing, remove: nothing, toggle: nothing }
  innerHTML = ''
  open = false
  addEventListener(key, fn) {
    assert.ok(!this.listeners.has(key))
    this.listeners.set(key, fn)
  }
  removeEventListener(key, fn) {
    if (this.listeners.get(key) === fn) this.listeners.delete(key)
  }
  querySelector(key) {
    if (!this.children.has(key)) this.children.set(key, new Element())
    return this.children.get(key)
  }
  querySelectorAll() {
    return []
  }
  replaceChildren() {
    this.children.clear()
  }
  setAttribute(key, value) {
    this.attrs.set(key, value)
  }
  getAttribute(key) {
    return this.attrs.get(key)
  }
  getBoundingClientRect() {
    return { left: 20, top: 30, width: 320, height: 200 }
  }
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
  }
  focus() {}
}
function frontier(t, { mode = 'arena', id = 1, cleared = id - 1 } = {}) {
  const env = boot(t),
    { world, win, C, clock } = env
  const document = Object.assign(new Element(), world.document, { querySelector: () => null })
  world.document = document
  load(world, 'icons', 'scenes', 'archive', 'summon', 'puzzles', 'frontier-art', 'frontier')
  const { Archive: A, Pool, Frontier } = win
  const graphicsHooks = {},
    g = graphics(graphicsHooks)
  if (mode === 'arena') win.StarBattle = g.provider
  win.matchMedia = () => ({ matches: mode === 'reduced' })
  let st = A.read(
    JSON.stringify({
      v: 2,
      pool: Pool.initial(),
      campaign: { ...C.initial(), cleared },
      battles: { 1: true, 2: true },
      dawns: { 1: true, 2: true },
      endings: {
        11: { id: 1, venue: 8, last: 11, page: 11, flags: {}, support: 2, picked: {} },
        33: { id: 2, venue: 32, last: 33, page: 35, flags: {}, support: 1, picked: {} },
      },
    }),
  ).state
  assert.ok(C.equip(st, 1, 'echo') && C.equip(st, 2, 'echo') && C.equipRelic(st, 8))
  const battle = C.start(
    st.campaign,
    id,
    [1, 2],
    id === 1 ? 'dawn' : 'cinder',
    st.pool.owned,
    id === 1 ? 130 : 131,
    undefined,
    st,
  )
  assert.ok(battle)
  const cast = Object.values(C.heroes),
    hooks = {}
  const saves = [],
    awards = [],
    sounds = [],
    recoveries = []
  let root, dispose
  const ctx = {
    get st() {
      return st
    },
    cast,
    level: () => 1,
    by: (n) => C.heroes[n],
    tones: Array(9).fill('#ffe'),
    asset,
    img: (n) => 'hero' + n,
    toast: nothing,
    home: nothing,
    sfx: (name) => sounds.push(name),
    save() {
      hooks.save?.()
      saves.push(A.pack(st))
    },
    win(stageId, team, receipt) {
      awards.push({ stageId, team: [...team], battle: st.campaign.battle, receipt: copy(receipt) })
      st.pool.tickets += receipt.tickets
      for (const c of receipt.newTactics || []) st.bonds[c.hero] = (st.bonds[c.hero] || 0) + 2
      hooks.win?.()
      return { xp: 0, bond: 0, bonus: '' }
    },
    recover(checkpoint) {
      hooks.recover?.()
      recoveries.push(checkpoint)
      st = A.read(checkpoint).state
      close()
    },
  }
  function close() {
    const previous = dispose
    dispose = null
    previous?.()
  }
  t.after(close)
  async function open(saved) {
    close()
    if (saved) st = A.read(saved).state
    root = new Element()
    dispose = Frontier.mount(root, ctx)
    await drain()
  }
  function click(ft) {
    const target = { dataset: { ft }, closest: () => target }
    root.listeners.get('click')({ target })
  }
  function issue(cmd) {
    if (cmd.type === 'pass') {
      click('pass')
      click('yield')
      return
    }
    if (cmd.type !== 'next') click('card-' + cmd.index)
    click(cmd.type)
  }
  function noLeaks() {
    assert.equal(document.listeners.size, 0)
    assert.equal(root.listeners.size, 0)
    assert.equal(clock.count(), 0)
  }
  // 只用正式命令算出最后一步，后面的恢复测试分别从结算前和已结束的旧存档开始。
  function finalTurn() {
    for (let n = 0; n < 24; n++) {
      const before = A.pack(st)
      const cmd = C.hint(battle)
      const events = C.act(battle, cmd)
      if (battle.phase === 'done') {
        assert.equal(battle.winner, 'player')
        assert.equal(events[0].type, 'clash')
        return { before, cmd, done: A.pack(st) }
      }
    }
    assert.fail('模拟战斗没有结束')
  }
  return {
    ...env,
    g,
    A,
    hooks,
    graphicsHooks,
    saves,
    awards,
    sounds,
    recoveries,
    open,
    close,
    click,
    issue,
    noLeaks,
    finalTurn,
    state: () => st,
    battle: () => st.campaign.battle,
  }
}
const contacts = ui => ui.sounds.filter(x => /^(?:hit|weapon[1-8])$/.test(x))
const impactSound = ({event:{player}}) => {
  const id=player.hero || player.owner
  return id?'weapon'+id:'hit'
}
for (const fast of [false, true]) {
  test('真实远征中图形帧暂停，兜底只解锁一次并拒绝迟到命中 · ' + (fast ? '快速' : '正常'), async (t) => {
    const ui = frontier(t)
    await ui.open()
    if (fast) ui.click('speed')
    const expected = copy(ui.battle())
    const events = ui.C.act(expected, play)
    ui.issue(play)
    ui.issue(play)
    assert.equal(ui.saves.length, 1)
    const first = ui.g.clashes[0]
    assert.equal(first.fast, fast)
    assert.deepEqual(copy(first.event.preview), copy(events[0].preview))
    // Trace rows are newly allocated in the engine VM. Compare complete
    // serialized states, keeping realm prototypes out of the assertion.
    assert.deepEqual(copy(ui.A.read(ui.saves[0]).state.campaign.battle), copy(expected))
    assert.deepEqual(contacts(ui), [])
    ui.clock.advance(10000)
    assert.deepEqual(contacts(ui), [impactSound(first)])
    assert.equal(ui.g.stops.length, 1)
    ui.issue(play)
    const second = ui.g.clashes[1]
    noisy(first.timing)
    ui.issue(play)
    assert.equal(ui.saves.length, 2)
    assert.deepEqual(contacts(ui), [impactSound(first)])
    second.timing.strike()
    ui.clock.advance(10000)
    noisy(second.timing)
    assert.deepEqual(contacts(ui), [impactSound(first),impactSound(second)])
    assert.equal(ui.g.stops.length, 2)
    assert.equal(ui.saves.length, 2)
    assert.equal(ui.recoveries.length, 0)
    ui.close()
    ui.noLeaks()
  })
}

test('图形尚未到达时使用轻量表现，页面重载后继续同一战局，只给新页面挂载', async (t) => {
  const ui = frontier(t, { mode: 'slow' })
  await ui.open()
  ui.issue(play)
  const checkpoint = ui.saves[0]
  assert.equal(ui.scripts.length, 1)
  assert.equal(ui.g.clashes.length, 0)
  ui.close()
  ui.noLeaks()
  await ui.open(checkpoint)
  assert.equal(ui.scripts.length, 1)
  ui.click('card-1')
  ui.win.StarBattle = ui.g.provider
  ui.scripts[0].onload()
  await drain()
  assert.equal(ui.g.clients.length, 1)
  const board = ui.g.shows[0].board
  assert.deepEqual(copy(board), copy(ui.C.view(ui.battle())))
  assert.equal(ui.g.selections.at(-1).id, board.hand[1].id)
  for (const key of ['seed', 'sequence', 'campaign', 'pool', 'pile', 'used', 'tactics']) {
    assert.ok(!(key in board))
    assert.ok(!(key in board.enemy))
    assert.ok(!(key in board.player))
  }
  assert.ok(!('hand' in board.enemy))
  ui.click('play')
  assert.equal(ui.g.clashes.length, 1)
  ui.close()
  noisy(ui.g.clashes[0].timing)
  ui.clock.advance(10000)
  assert.equal(ui.saves.length, 2)
  ui.noLeaks()
})

test('已让局的存档直接从局间恢复，下一局只补一次，连让两局无奖励', async (t) => {
  const ui = frontier(t)
  await ui.open()
  ui.issue(pass)
  assert.equal(ui.battle().phase, 'round')
  const expected = copy(ui.battle())
  ui.C.act(expected, next)
  await ui.open(ui.saves.at(-1))
  ui.issue(next)
  ui.issue(next)
  assert.deepEqual(copy(ui.battle()), copy(expected))
  ui.issue(pass)
  assert.equal(ui.battle(), null)
  assert.equal(ui.saves.length, 3)
  assert.equal(ui.awards.length, 0)
  await ui.open(ui.saves.at(-1))
  assert.equal(ui.awards.length, 0)
  ui.close()
  ui.noLeaks()
})

test('图形在命中后抛错，切换轻量演出后旧回调与新计时器不能重放命中', async (t) => {
  const ui = frontier(t)
  ui.graphicsHooks.clash = (timing) => {
    timing.strike()
    throw new Error('动画中断')
  }
  await ui.open()
  ui.issue(play)
  const old = ui.g.clashes[0].timing
  assert.equal(ui.g.releases.length, 1)
  assert.equal(ui.saves.length, 1)
  ui.clock.advance(10000)
  ui.issue(play)
  noisy(old)
  ui.clock.advance(10000)
  assert.equal(ui.g.clashes.length, 1)
  assert.equal(contacts(ui).length, 2)
  assert.equal(ui.saves.length, 2)
  ui.close()
  ui.noLeaks()
})

test('已经扣除生命并移出手牌后规则异常，恢复牌序、意图和生命并能继续', async (t) => {
  const ui = frontier(t)
  await ui.open()
  const before = ui.A.pack(ui.state()),
    expected = copy(ui.battle())
  ui.C.act(expected, play)
  // The director now records decision points around the compiled rules. Inject
  // the fault at that dispatch boundary, after a real exchange was recorded.
  const route = ui.C.backplay
  let changed
  ui.C.backplay = { ...route, play(battle, cmd) {
    route.play(battle, cmd)
    changed = copy(battle)
    throw new Error('中断结算')
  }}
  ui.issue(play)
  assert.deepEqual(changed, copy(expected))
  assert.equal(ui.saves.length + ui.awards.length + ui.g.clashes.length, 0)
  assert.equal(ui.recoveries.length, 1)
  assert.deepEqual(copy(ui.state()), copy(ui.A.read(before).state))
  ui.noLeaks()
  ui.C.backplay = route
  await ui.open(ui.recoveries[0])
  ui.issue(play)
  assert.deepEqual(copy(ui.battle()), copy(expected))
  assert.equal(ui.saves.length, 1)
  ui.close()
  ui.noLeaks()
})

for (const mode of ['arena', 'hit', 'missing', 'reduced', 'completed']) {
  test('末拍重载，奖信与专属牌首胜一并保存且不可重领 · ' + mode, async (t) => {
    const ui = frontier(t, { mode: mode === 'hit' ? 'arena' : mode })
    const { before, cmd, done } = ui.finalTurn()
    const oldTickets = ui.state().pool.tickets
    await ui.open(mode === 'completed' ? done : before)
    if (mode !== 'completed') {
      if (mode === 'missing') {
        ui.scripts[0].onerror()
        await drain()
      }
      ui.hooks.win = () => ui.click('play')
      ui.issue(cmd)
      if (mode === 'hit') ui.g.clashes[0].timing.strike()
    }
    assert.equal(ui.saves.length, 1)
    assert.equal(ui.awards.length, 1)
    assert.equal(ui.awards[0].battle, null)
    assert.equal(ui.awards[0].receipt.tickets, 1)
    assert.deepEqual(ui.awards[0].receipt.newTactics.map((c) => c.id).sort(), ['s1e', 's2e'])
    const checkpoint = ui.saves[0]
    const saved = ui.A.read(checkpoint).state
    assert.equal(saved.campaign.battle, null)
    assert.equal(saved.campaign.cleared, 1)
    assert.equal(saved.campaign.relic, 8)
    assert.equal(saved.pool.tickets, oldTickets + 1)
    assert.deepEqual(copy(saved.bonds), { 1: 2, 2: 2 })
    const oldFrame = ui.g.clashes[0]
    assert.equal(!!oldFrame, ['arena', 'hit'].includes(mode))
    if (mode === 'reduced') assert.equal(ui.scripts.length, 0)
    ui.close()
    ui.noLeaks()
    await ui.open(checkpoint)
    if (oldFrame) noisy(oldFrame.timing)
    ui.clock.advance(20000)
    assert.equal(ui.saves.length, 1)
    assert.equal(ui.awards.length, 1)
    assert.equal(ui.A.pack(ui.state()), checkpoint)
    assert.equal(ui.C.finish(ui.state().campaign), null)
    const stale = copy(saved)
    stale.campaign.battle = ui.A.read(done).state.campaign.battle
    assert.throws(() => ui.A.read(JSON.stringify(stale)))
    ui.close()
    ui.noLeaks()
  })
}
for (const cleared of [4, 5]) {
  test('首领胜利先保存，连续结束与兜底定时器不重复领奖 · ' + (cleared === 4 ? '首通' : '复战'), async (t) => {
    const ui = frontier(t, { id: 5, cleared })
    const { before, cmd } = ui.finalTurn()
    await ui.open(before)
    const tickets = ui.state().pool.tickets
    ui.issue(cmd)
    const grant = cleared === 4 ? 3 : 1
    assert.equal(ui.state().pool.tickets, tickets + grant)
    assert.equal(ui.saves.length, 1)
    const effect = ui.g.clashes[0].timing
    noisy(effect)
    noisy(effect)
    ui.clock.advance(20000)
    assert.equal(ui.awards.length, 1)
    assert.equal(ui.awards[0].receipt.tickets, grant)
    await ui.open(ui.saves[0])
    assert.equal(ui.state().pool.tickets, tickets + grant)
    assert.equal(ui.awards.length, 1)
    ui.close()
    ui.noLeaks()
  })
}
for (const resumed of [false, true])
  for (const stage of ['win', 'save']) {
    test('结算抛错，回退快照后只领取一次 · ' + (resumed ? '读入旧终局' : '打出末拍') + ' / ' + stage, async (t) => {
      const ui = frontier(t)
      const { before, cmd, done } = ui.finalTurn()
      const tickets = ui.state().pool.tickets
      ui.hooks[stage] = () => {
        throw new Error('模拟结算中断')
      }
      ui.hooks.recover = ui.noLeaks
      const original = resumed ? done : before
      await ui.open(original)
      if (!resumed) ui.issue(cmd)
      assert.equal(ui.recoveries.length, 1)
      assert.equal(ui.saves.length, 0)
      assert.equal(ui.g.clashes.length, 0)
      assert.equal(ui.state().pool.tickets, tickets)
      assert.deepEqual(copy(ui.state()), copy(ui.A.read(original).state))
      ui.noLeaks()
      delete ui.hooks[stage]
      await ui.open(ui.recoveries[0])
      if (!resumed) ui.issue(cmd)
      assert.equal(ui.saves.length, 1)
      assert.equal(ui.state().pool.tickets, tickets + 1)
      assert.deepEqual(copy(ui.state().bonds), { 1: 2, 2: 2 })
      ui.close()
      ui.noLeaks()
    })
  }
