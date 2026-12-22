// node test-dispatch.mjs          六章首通、回信顺序、记忆和存档边界
// node test-dispatch.mjs --read   加印正文、两种回信及前信的三种衔接
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const source = (path) => fs.readFileSync(new URL(path, import.meta.url), 'utf8')
// Keep the text function in a separate context without window, game data or a DOM.
const dispatch = vm.runInNewContext(source('dispatch.js') + '\ndispatch')
const env = vm.createContext({})
env.window = env
for (const file of ['campaign', 'summon', 'tryst', 'archive']) vm.runInContext(source(file + '.js'), env)
const { Campaign: C, Archive: A, Pool } = env
const W = vm.runInContext('Wardrobe', env)
const plain = (x) => JSON.parse(JSON.stringify(x))
const stages = plain(C.stages.filter((s) => s.boss).map((s) => s.id))
const keys = (s) => [41 + 2 * (s / 5 - 1), 42 + 2 * (s / 5 - 1)]
const first = { 20: 10, 25: 15, 30: 5 }
const fresh = () => plain(A.read(JSON.stringify({ v: 2, pool: Pool.initial() })).state)
const save = (st) => plain(A.read(A.pack(st)).state)
const read = (st, n) => plain(dispatch(st, n))
assert.deepEqual(stages, [5, 10, 15, 20, 25, 30])
assert.deepEqual(
  stages.map((s) => read(null, s).id),
  [1, 2, 3, 2, 3, 1],
)
for (const n of [null, true, 0, -5, 1, 4, '5', 5.1, 22, 31, 35, NaN, Infinity]) assert.equal(dispatch({}, n), null)
const seen = new Set()
let longest = 0,
  longestLabel = 0,
  longestReply = 0
function check(st, s) {
  const before = JSON.stringify(st)
  const item = read(st, s)
  assert.equal(JSON.stringify(st), before)
  assert.equal(item.stage, s)
  assert.equal(item.senderName, C.heroes[item.id].name)
  assert.ok(item.body.length >= 3 && item.body.length <= 4)
  assert.equal(item.choices.length, 2)
  const all = [item.title, ...item.body]
  longest = Math.max(longest, item.body.join('').length)
  for (const { label, response } of item.choices) {
    assert.equal(response.length, 2)
    all.push(label, ...response)
    longestLabel = Math.max(longestLabel, label.length)
    longestReply = Math.max(longestReply, response.join('').length)
  }
  assert.equal(new Set(all).size, all.length)
  for (const line of all) {
    assert.ok(typeof line === 'string' && line.trim())
    assert.doesNotMatch(line, /[<>\r\n]|undefined|null|SSR|充值|好感度|解锁|首通|任务奖励/)
    assert.equal(line.split('「').length, line.split('」').length)
  }
  seen.add(JSON.stringify(item))
  return item
}
for (const s of stages) {
  const original = check({}, s)
  const copy = dispatch({}, s)
  copy.body.pop()
  copy.choices[0].response.length = 0
  assert.deepEqual(read({}, s), original)
  if (!first[s]) continue
  const [a, b] = keys(first[s])
  const variants = [[], [a], [b]].map((logbook) => check({ logbook }, s))
  assert.equal(new Set(variants.map((v) => v.body.join(''))).size, 3)
  for (const key of keys(s)) {
    for (const [i, earlier] of [a, b].entries()) {
      assert.deepEqual(read({ logbook: [earlier, 22, key] }, s), variants[i + 1])
      assert.deepEqual(read({ logbook: [key, 22, earlier] }, s), original)
    }
  }
}

// 从初始队伍实战走到第六章，同时验证首领胜利和正式结算之间不可提前回信。
const initial = fresh()
const reject = (state, logbook) => {
  const invalid = { ...state, logbook }
  assert.throws(() => A.pack(invalid), /回信/)
  assert.throws(() => A.read(JSON.stringify(invalid)), /回信/)
}
for (const s of stages) for (const key of keys(s)) reject(initial, [key])
const p = C.initial()
initial.campaign = p
let seed = 0
const spine = []
for (const { id, boss } of C.stages) {
  const deck = C.decks.filter((d) => d.unlock < id).at(-1)
  const pair = keys(id)
  let result
  if (boss) for (const key of pair) reject(initial, [...spine, key])
  for (let attempt = 0; attempt < 64 && !result?.win; attempt++) {
    const battle = C.start(p, id, p.team, deck.id, initial.pool.owned, ++seed)
    assert.ok(battle)
    let steps = 0
    while (battle.phase !== 'done') {
      assert.ok(++steps <= 17)
      C.act(battle, C.hint(battle))
    }
    if (boss && battle.winner === 'player') {
      assert.equal(save(initial).campaign.cleared, id - 1)
      for (const key of pair) reject(initial, [...spine, key])
    }
    result = C.finish(p)
    assert.equal(C.finish(p), null)
    initial.pool.tickets += result.tickets
  }
  assert.ok(result.first && result.win && p.cleared === id)
  if (!boss) continue
  reject(initial, [...spine, ...pair])
  reject(initial, [...pair].reverse())
  for (const key of pair) {
    const logbook = [...spine, key]
    const snapshot = save({ ...initial, logbook })
    assert.deepEqual(snapshot.logbook, logbook)
    assert.deepEqual(save({ ...snapshot, logbook: [...logbook, key] }), snapshot)
    assert.deepEqual(read(snapshot, id), read({ logbook: spine }, id))
  }
  spine.push(pair[0])
}
assert.equal(p.cleared, 30)
const completed = save(initial)

// 每封三种状态，所有组合各跑正序和逆序，补回旧信不改动已回过的第二封。
const combinations = 3 ** stages.length
for (let n = 0; n < combinations * 2; n++) {
  const logbook = [1, 30, 64]
  for (const [i, s] of stages.entries()) {
    const digit = Math.floor(n / 3 ** i) % 3
    if (digit) logbook.push(keys(s)[digit - 1])
  }
  if (n >= combinations) logbook.reverse()
  const state = { ...completed, logbook }
  const before = JSON.stringify(state)
  const restored = save(state)
  assert.deepEqual(restored.logbook, logbook)
  for (const s of stages) {
    const prior = first[s]
    const relevant = []
    if (prior)
      for (const tag of logbook) {
        if (keys(s).includes(tag)) break
        if (keys(prior).includes(tag)) relevant.push(tag)
      }
    assert.deepEqual(check(restored, s), read({ logbook: relevant }, s))
  }
  assert.equal(JSON.stringify(state), before)
  assert.deepEqual(restored, state)
}
const story = [
  [1, 8, 11],
  [1, 8, 12],
  [1, 13, 16],
  [1, 13, 17],
  [1, 18, 21],
  [1, 18, 22, 24],
  [1, 18, 22, 25],
  [2, 32, 33, 35],
  [2, 32, 34, 35],
  [3, 38, 39, 41],
  [3, 38, 40, 41],
]
for (const [id, venue, last, page = last] of story) {
  const st = fresh()
  st.dawns[id] = st.battles[id] = true
  st.moves[id] = last
  st.endings[last] = { id, venue, last, page, support: 0, flags: {}, picked: {} }
  const state = save(st)
  for (const s of stages) {
    const baseline = read({}, s)
    const actual = check(state, s)
    if (s > 15 && baseline.id === id) {
      assert.notDeepEqual(actual.choices, baseline.choices)
      assert.deepEqual(actual.body, baseline.body)
      assert.deepEqual(read({ endings: state.endings }, s), actual)
      assert.deepEqual(read({ moves: st.moves }, s), baseline)
      assert.deepEqual(read({ endings: { [last]: { id: (id % 3) + 1 } }, moves: st.moves }, s), baseline)
    } else assert.deepEqual(actual, baseline)
  }
}
for (const id of [1, 2, 3]) {
  const collected = {}
  for (const look of W.keys(id)) for (const path of [0, 1]) collected[W.slug(id, look, path)] = true
  for (const look of W.keys(id))
    for (const path of [0, 1]) {
      let recalled = 0
      const state = fresh()
      state.letters[W.slug(id, look, path)] = true
      const restored = save(state)
      const lastNote = { [id]: { look, route: path } }
      for (const s of stages) {
        const baseline = read({}, s)
        const actual = check(restored, s)
        if (actual.id !== id) assert.deepEqual(actual, baseline)
        assert.deepEqual(read({ lastNote }, s), baseline)
        assert.deepEqual(read({ letters: collected, lastNote }, s), actual)
        if (JSON.stringify(actual) !== JSON.stringify(baseline)) ++recalled
      }
      assert.equal(recalled, 1, W.slug(id, look, path))
    }
  for (const b of [0, 1, 2]) {
    let nightEchoes = 0
    const scene = {
      v: 1,
      look: 'field',
      note: '',
      move: 0,
      flag: '',
      chapter: 3,
      line: 0,
      a: 0,
      b,
      play: { step: 0, wrong: 0, help: false },
      done: false,
    }
    const state = fresh()
    state.afterhours = { [id]: { album: { [b]: scene }, latest: b } }
    const restored = save(state)
    const album = Object.fromEntries([0, 1, 2].map((k) => [k, { ...scene, b: k }]))
    for (const s of stages) {
      const baseline = read({}, s)
      const actual = check(restored, s)
      if (actual.id !== id) assert.deepEqual(actual, baseline)
      assert.deepEqual(read({ afterhours: { [id]: { album: {}, run: scene } } }, s), baseline)
      assert.deepEqual(read({ afterhours: { [id]: { album, latest: b } } }, s), actual)
      if (JSON.stringify(actual) !== JSON.stringify(baseline)) ++nightEchoes
    }
    assert.equal(nightEchoes, 1, 'afterhours ' + id + '-' + b)
  }
}
// Six originals, two distinct echoes for each second letter, then the separate
// recalls. All 33 individual memories have an identifiable line of their own.
assert.equal(seen.size, 6 + 3 * 2 + 10 + 14 + 9)
assert.ok(longest <= 115 && longestLabel <= 18 && longestReply <= 60)
console.log('30 关实战首通、提前回信及双选拒绝、12 个回信编号、729 种回复组合及逆序补信通过。')
console.log('已检查 10 个主线结局、14 封私笺、9 个夜游结局。捕获不同信件', seen.size, '种。')
console.log('正文、选项、回应最长分别为', longest, longestLabel, longestReply, '字（含标点）。')
if (process.argv.includes('--read'))
  for (const s of stages) {
    const { title, body, senderName, choices } = read({}, s)
    console.log('\n第' + s + '关 · ' + senderName + '《' + title + '》\n' + body.join('\n'))
    if (first[s])
      for (const key of keys(first[s])) {
        const extra = read({ logbook: [key] }, s).body.find((line) => !body.includes(line))
        console.log('  先前回信 ' + key + '  ' + extra)
      }
    choices.forEach((item, i) =>
      console.log('  ' + keys(s)[i] + '  ' + item.label + '\n    ' + item.response.join('\n    ')),
    )
  }
