import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = (name) => readFileSync(new URL(name, import.meta.url), 'utf8')
const cast = ['', '紫弦', '璃歌', '绯雪']
const env = vm.createContext({ setTimeout, clearTimeout })
env.StarportRules = globalThis.StarportRules
env.window = env
for (const f of ['icons.js', 'tryst.js', 'scenes.js', 'afterhours-scenes.js', 'afterhours.js']) {
  vm.runInContext(source(f), env, { filename: f })
}
const W = vm.runInContext('Wardrobe', env)
const { Afterhours } = env
let portraits = 0,
  removed = 0,
  scenes = 0
class Node {
  children = {}
  listeners = {}
  attrs = {}
  style = { setProperty() {} }
  dataset = {}
  open = false
  innerHTML = ''
  classes = new Set()
  classList = {
    add: (s) => this.classes.add(s),
    toggle: (s, v = !this.classes.has(s)) => (v ? this.classes.add(s) : this.classes.delete(s)),
    contains: (s) => this.classes.has(s),
  }
  addEventListener(type, fn) {
    assert.ok(!this.listeners[type])
    this.listeners[type] = fn
  }
  removeEventListener(type, fn) {
    assert.equal(this.listeners[type], fn)
    delete this.listeners[type]
  }
  querySelector(sel) {
    return (this.children[sel] ??= new Node())
  }
  setAttribute(k, v) {
    this.attrs[k] = v
  }
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
  }
}
env.document = new Node()
env.Companion = {
  mount(root, opts) {
    assert.equal(opts.scope, 'read')
    assert.equal(opts.name, cast[opts.id])
    assert.equal(root.querySelector('.partnerArt').innerHTML, W.picture(opts.asset, opts.id, opts.key))
    root.interact = opts.onReact
    portraits++
    return {
      say(t) {
        assert.equal(typeof t, 'string')
      },
      dispose() {
        removed++
      },
    }
  },
}
const realScene = env.afterhoursScene
for (let id = 1; id <= 3; id++)
  for (let ch = 0; ch < 4; ch++)
    for (let b = 0; b < (ch === 3 ? 3 : 1); b++) {
      const svg = realScene(id, ch, b)
      assert.match(svg, /^<svg/)
      assert.doesNotMatch(svg, /NaN|undefined|<script|<foreignObject|style=".*https?:/)
      const gradients = new Set(Array.from(svg.matchAll(/id="([^"]+)"/g), ([, v]) => v))
      for (const [, v] of svg.matchAll(/url\(#([^)]+)\)/g)) assert.ok(gradients.has(v), v)
      scenes++
    }
env.afterhoursScene = () => '<svg/>'
function start(id, st, rounds = 0, replay = null) {
  const root = new Node()
  const sounds = []
  let writes = 0,
    exits = 0,
    gallery = 0
  const dispose = Afterhours.mount(root, {
    id,
    st,
    asset: (n) => 'assets/' + n,
    by: (i) => ({ name: cast[i] }),
    tones: ['', 'a', 'b', 'c'],
    save: () => writes++,
    home: () => exits++,
    memories: () => gallery++,
    replay,
    sfx: (k) => sounds.push(k),
    chapterCount: () => rounds,
    bond: (i, n) => {
      assert.equal(i, id)
      assert.equal(n, 6)
      st.bonds[id] = (st.bonds[id] || 0) + n
    },
  })
  const page = root.querySelector('.ah-sheet'),
    diary = root.querySelector('.ah-diary')
  const run = () => st.afterhours[id].run
  function click(act, v = '') {
    const fragment = diary.open ? diary.innerHTML : root.innerHTML + page.innerHTML
    assert.ok(fragment.includes('data-ah="' + act + '" data-val="' + v + '"'), act + ' ' + v + ' missing')
    root.listeners.click({ target: { closest: () => ({ dataset: { ah: act, val: String(v) } }) } })
    assert.doesNotMatch(page.innerHTML, /NaN|undefined/)
  }
  function key(k) {
    env.document.listeners.keydown({ key: k, preventDefault() {}, target: { matches: () => false } })
  }
  function end() {
    dispose()
    assert.equal(portraits, removed)
    assert.deepEqual(root.listeners, {})
    assert.deepEqual(env.document.listeners, {})
    if (replay == null) assert.ok(writes > 0)
    else assert.equal(writes, 0)
    assert.ok(!diary.open)
  }
  return { root, page, diary, run, click, end, key, sounds, exits: () => exits, gallery: () => gallery }
}
const blank = () => ({
  v: 2,
  battles: {},
  bonds: {},
  outfits: {},
  letters: {},
  runs: { 1: { page: 9 } },
  endings: {},
  moves: {},
  lastNote: {},
})
const legacy = blank()
for (const i of [1, 2, 3]) {
  const p = Afterhours.progress(legacy, i)
  assert.equal(p.total, 3)
  assert.equal(p.seen, 0)
  assert.ok(p.title && !p.running)
  assert.equal(Afterhours.keepsakes(legacy, i).length, 0)
}
assert.ok(!legacy.afterhours)
for (const id of [1, 2, 3]) {
  const u = start(id, legacy)
  const { click, key } = u
  key('ArrowRight')
  assert.equal(u.run().line, 1)
  key('ArrowLeft')
  assert.equal(u.run().line, 0)
  click('auto')
  u.root.interact()
  assert.equal(u.root.querySelector('[data-ah="auto"]').attrs['aria-pressed'], 'false')
  click('tips')
  assert.ok(u.root.querySelector('.touch-plane').classes.has('show-spots'))
  click('focus')
  key('Escape')
  assert.equal(u.exits(), 0)
  click('skip')
  click('answer', 0)
  click('skip')
  click('try', id === 1 ? -1 : id === 2 ? 0 : 1)
  const saved = structuredClone(u.run())
  assert.deepEqual(saved.touch, [0, 0])
  u.end()
  const next = start(id, legacy)
  assert.deepEqual(structuredClone(next.run()), saved)
  next.click('try', 'help')
  next.click('skip')
  assert.match(next.page.innerHTML, /data-ah="answer" data-val="2" disabled/)
  next.click('answer', 2)
  assert.equal(next.run().chapter, 2)
  for (const n of [0, 1, 2, 0]) {
    if (next.run().done) next.click('fork')
    if (n === 2) assert.doesNotMatch(next.page.innerHTML, /data-val="2" disabled/)
    next.click('answer', n)
    next.click('skip')
    next.click('next')
    assert.ok(next.run().done)
    const p = Afterhours.progress(legacy, id)
    assert.ok(!p.running)
    assert.equal(legacy.bonds[id], p.seen * 6)
    const collected = Afterhours.keepsakes(legacy, id)
    assert.equal(collected.length, p.seen)
    assert.equal(collected.filter((x) => x.latest).length, 1)
    assert.equal(collected.find((x) => x.latest).idx, n)
  }
  assert.equal(Afterhours.progress(legacy, id).seen, 3)
  next.click('album')
  assert.ok(next.diary.open)
  next.click('watch', 2)
  const unchanged = JSON.stringify(legacy)
  next.click('next')
  next.click('skip')
  next.click('skip')
  next.click('next')
  assert.equal(unchanged, JSON.stringify(legacy))
  next.click('journal')
  next.click('jump', '0-0')
  assert.equal(next.run().chapter, 0)
  assert.equal(Afterhours.progress(legacy, id).seen, 3)
  next.click('next')
  next.click('journal')
  next.click('confirm')
  next.click('restart')
  assert.equal(next.run().line, 0)
  next.key('Escape')
  assert.equal(next.exits(), 1)
  next.end()
}
assert.deepEqual(legacy.runs, { 1: { page: 9 } })
assert.deepEqual(legacy.bonds, { 1: 18, 2: 18, 3: 18 })
const memories = [[], [11, 12, 16, 17, 21, 22], [33, 34], [39, 40]]
const flags = [[], ['灯', '曲'], ['蓝', '白'], ['断', '连']]
const mainCues = {
  11: '半截紫缎带',
  12: '寄存的两双筷子',
  16: '领舞的合影',
  17: '上次留在外套里的长手套',
  21: '从北境回来',
  22: '再没叫过你一声团长',
  33: '小生蚝',
  34: '离开盐泉',
  39: '樱花铃一响',
  40: '揉皱的小抄',
}
const branchCues = { 灯: '琥珀灯', 曲: '八音簧', 蓝: '蓝贝壳', 白: '白贝壳', 断: '两截红线', 连: '长红线' }
const personal = [
  null,
  ['你放了水', '你家窗户的尺寸', '耳坠都舍不得碰', '跳过舞的共犯', '我可认得笔迹', '安可曲'],
  ['我的许愿贝', '收了半扇祭帘', '珍珠硌出来的印子', '今晚的好运气'],
  ['还欠八句真话', '拿针绣在袖子里', '欠你的第二个吻', '山茶簪子吧'],
]
let combinations = 0
for (const id of [1, 2, 3])
  for (const [i, look] of W.keys(id).entries())
    for (const route of [0, 1])
      for (const quiet of [true, false]) {
        const st = blank()
        st.quiet = quiet
        st.battles[1] = true
        st.outfits[id] = look
        const k = memories[id][(2 * i + route) % memories[id].length]
        st.moves[id] = k
        st.endings[k] = { id, flags: { keepsake: flags[id][route] } }
        st.lastNote[id] = { look, route }
        st.letters[W.slug(id, look, route)] = true
        const { run, click, end, page, diary, root } = start(id, st, 2)
        assert.equal(run().note, look + route)
        assert.equal(run().move, k)
        assert.equal(run().flag, flags[id][route])
        assert.equal(run().look, look)
        click('next')
        root.interact()
        assert.deepEqual(structuredClone(run().touch), [0, 1])
        click('prev')
        assert.equal(run().touch, null)
        click('skip')
        click('journal')
        assert.ok(diary.innerHTML.includes(mainCues[k]))
        for (const n of memories[id]) assert.equal(diary.innerHTML.includes(mainCues[n]), n === k)
        for (const [which, snippet] of personal[id].entries()) {
          assert.equal(diary.innerHTML.includes(snippet), !quiet && which === 2 * i + route)
        }
        assert.equal(diary.innerHTML.includes('她带来了上次邀约的私笺'), quiet)
        click('close')
        click('answer', route)
        click('skip')
        root.interact()
        if (id === 1) {
          for (const n of route ? [1, 1, 1] : [-1, -1]) click('try', n)
        } else if (id === 2) {
          click('try', 'listen')
          assert.match(root.querySelector('.ah-trial').outerHTML, /ah-demo/)
          click('try', 1)
          assert.equal(run().play.wrong, 1)
          for (const n of route ? [2, 0, 1, 2] : [0, 2, 1, 0]) click('try', n)
        } else {
          // Verify that only one sender could make exactly one statement true.
          const claims = Array.from(page.innerHTML.matchAll(/<b>([赤白墨]狐)<\/b><span>([^<]+)<\/span>/g))
          const truth = ([, , words], candidate) =>
            words.includes('不') || words.includes('没') ? !words.includes(candidate) : words.includes(candidate)
          const senders = claims.filter(([, name]) => claims.filter((c) => truth(c, name)).length === 1)
          assert.equal(senders.length, 1)
          assert.equal(senders[0][1], route ? '赤狐' : '墨狐')
          click('try', 1)
          assert.ok(run().play.wrong)
          click('try', route ? 0 : 2)
        }
        assert.equal(run().chapter, 2)
        assert.ok(!run().play.help)
        click('skip')
        assert.doesNotMatch(page.innerHTML, /data-val="2" disabled/)
        click('answer', 2)
        click('skip')
        click('next')
        click('journal')
        assert.match(
          diary.innerHTML,
          [
            null,
            { field: /软木箭头放到你手心/, night: /留一点星光给你/, gala: /藏进手套/ },
            { field: /白花，别在你的胸前/, night: /我就听得见了/ },
            { field: /生个气也这么难/, night: /再准你过来哄我/ },
          ][id][look]
        )
        assert.ok(diary.innerHTML.includes('她记住了这次互动'))
        for (const f of flags[id]) assert.equal(diary.innerHTML.includes(branchCues[f]), f === run().flag)
        assert.ok(diary.innerHTML.includes(cast[id]))
        assert.ok(diary.innerHTML.includes('data-ah="jump" data-val="3-0"'))
        click('close')
        st.outfits[id] = look === 'field' ? 'night' : 'field'
        st.lastNote[id] = null
        delete st.moves[id]
        click('restart')
        click('next')
        assert.notEqual(run().look, look)
        const snapshot = JSON.stringify(st)
        click('journal')
        click('album')
        click('watch', 2)
        assert.equal(root.dataset.look, look)
        assert.ok(page.innerHTML.includes('data-ah="resume"'))
        let n = 0
        while (page.innerHTML.includes('data-ah="resume"') && n++ < 60) click('next')
        assert.ok(n > 25 && n < 60)
        assert.equal(JSON.stringify(st), snapshot)
        assert.equal(root.dataset.look, st.outfits[id])
        assert.equal(st.bonds[id], 6)
        end()
        combinations++
      }
// A real save boundary goes through JSON, and the other two slots may be busy.
let state = JSON.parse(JSON.stringify(legacy))
state.battles[1] = true
const allLines = new Set(),
  allGifts = new Set()
for (const id of [1, 2, 3]) {
  for (const look of W.keys(id)) {
    state.outfits[id] = look
    const before = JSON.stringify(state)
    const rows = Afterhours.keepsakes(state, id)
    assert.equal(rows.length, 3)
    for (const x of rows) {
      assert.deepEqual(Object.keys(x), ['idx', 'name', 'title', 'line', 'latest'])
      assert.ok(x.line.length <= 21 && !/[「」]/.test(x.line))
      allLines.add(x.line)
      allGifts.add(x.name)
    }
    assert.equal(JSON.stringify(state), before)
  }
  state.outfits[id] = 'night'
  state.lastNote[id] = { look: 'night', route: 0 }
  state.letters[W.slug(id, 'night', 0)] = true
  state.moves[id] = memories[id][0]
  state.endings[state.moves[id]] = { id, flags: { v: flags[id][0] } }
  state.quiet = false
  const game = start(id, state)
  game.click('journal')
  game.click('confirm')
  if (game.diary.open) game.click('restart')
  game.click('skip')
  const first = game.page.innerHTML
  game.end()
  state = JSON.parse(JSON.stringify(state))
  state.outfits[id] = 'field'
  state.lastNote[id] = { look: 'field', route: 1 }
  state.letters[W.slug(id, 'field', 1)] = true
  state.moves[id] = memories[id][1]
  state.endings[state.moves[id]] = { id, flags: { v: flags[id][1] } }
  state.quiet = true
  const resumed = start(id, state)
  assert.equal(resumed.page.innerHTML, first)
  assert.equal(resumed.run().look, 'night')
  assert.equal(resumed.run().note, 'night0')
  assert.equal(resumed.run().move, memories[id][0])
  assert.equal(resumed.run().flag, flags[id][0])
  resumed.click('journal')
  assert.match(resumed.diary.innerHTML, /上次邀约的私笺/)
  assert.doesNotMatch(resumed.diary.innerHTML, /耳坠都舍不得碰|珍珠硌出来的印子|欠你的第二个吻/)
  resumed.click('close')
  resumed.click('answer', 1)
  resumed.click('skip')
  resumed.click('try', id === 1 ? 1 : id === 2 ? 2 : 1)
  resumed.end()
}
assert.equal(allLines.size, 21)
assert.equal(allGifts.size, 9)
for (const id of [1, 2, 3]) {
  const before = JSON.stringify(state)
  for (const { idx, title } of Afterhours.keepsakes(state, id)) {
    const watch = start(id, state, 0, idx)
    assert.ok(watch.page.innerHTML.includes(title))
    assert.match(watch.page.innerHTML, /返回长廊/)
    watch.root.interact()
    if (idx === 0) watch.key('Escape')
    if (idx === 1) watch.click('home')
    if (idx === 2) {
      watch.click('journal')
      watch.click('jump', '0-0')
      watch.click('skip')
      watch.click('skip')
      watch.click('next')
    }
    assert.equal(watch.exits(), 0)
    assert.equal(watch.gallery(), 1)
    watch.end()
    assert.equal(JSON.stringify(state), before)
  }
  const comeback = start(id, state)
  assert.equal(comeback.run().chapter, 1)
  assert.equal(comeback.run().look, 'night')
  assert.equal(comeback.run().play[id === 3 ? 'wrong' : 'step'], id === 3 ? 2 : 1)
  comeback.click('journal')
  comeback.click('confirm')
  comeback.click('restart')
  assert.equal(comeback.run().look, 'field')
  assert.equal(comeback.run().note, 'field1')
  assert.equal(comeback.run().move, memories[id][1])
  assert.equal(comeback.run().flag, flags[id][1])
  comeback.end()
}
// The common mixer now owns the sound level. Its visual cues always remain available.
for (let route = 0; route < 2; route++) {
  const game = start(2, blank())
  game.click('skip')
  game.click('answer', route)
  game.click('skip')
  game.click('try', 'listen')
  assert.equal(game.sounds.at(-1), 'tideDemo' + route)
  assert.match(game.root.querySelector('.ah-trial').outerHTML, /ah-demo/)
  game.click('try', 0)
  assert.equal(game.sounds.at(-1), 'tide0')
  game.key('d')
  assert.equal(game.sounds.at(-1), 'tideDemo' + route)
  game.end()
  assert.equal(game.sounds.at(-1), 'tideStop')
}
// Keyboard controls in Act-2 mini-games rotate the star dial instead of rewinding dialogue.
{
  const dial = start(1, blank())
  dial.click('skip')
  dial.key('1')
  assert.equal(dial.run().chapter, 1)
  dial.click('skip')
  const lineAtPuzzle = dial.run().line
  dial.key('ArrowLeft')
  assert.equal(dial.run().chapter, 1)
  assert.equal(dial.run().line, lineAtPuzzle, 'ArrowLeft rotates star dial without leaving puzzle')
  assert.equal(dial.run().play.step, 7)
  dial.key('ArrowRight')
  assert.equal(dial.run().play.step, 0)
  dial.key('Backspace')
  assert.equal(dial.run().line, lineAtPuzzle - 1, 'Backspace still rewinds one line from puzzle')
  dial.end()
}
console.log('已测 9 件纪念品、21 条换装回应、长廊只读回放及三人并行中途换衣、切换舒缓模式、重开刷新与跨角色续读。')
console.log(
  '夜间邀约通过。3 位角色、9 个结局、' +
    combinations +
    ' 种装扮与私笺/舒缓模式组合、' +
    scenes +
    ' 个场景状态、触碰回响与撤销、小游戏与协助、存档恢复、回溯、独立重温、两类解锁、奖励去重。'
)
