// node test-replay.mjs · 从实际远征逐拍记录基准，独立比对回看和所有可选牌的假设预演。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('campaign.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const file of ['campaign.js', 'archive.js', 'summon.js']) await import(new URL(file, game))
const { Campaign: C, Archive: A, Pool } = window
delete globalThis.window
const clone = structuredClone
const normalize = st => C.normalize(st.campaign, st.pool.owned, st)
const marks = new Set()
let matches = 0, plays = 0, forecasts = 0, reads = 0, rejected = 0
function profile(cleared = 30) {
  return A.read(JSON.stringify({
    v: 2, pool: { ...Pool.initial(), owned: [1, 2, 3, 7], tickets: 13 },
    campaign: { ...C.initial(), cleared }, trained: { 7: 1 },
    battles: { 2: true }, dawns: { 2: true }, logbook: [1, 31], puzzles: [1],
    endings: { 33: { id: 2, venue: 32, last: 33, page: 35, support: 1, flags: {}, picked: {} } },
  })).state
}
function restore(st) {
  const { state, warnings } = A.read(A.pack(st))
  assert.deepEqual(warnings, [])
  state.campaign = normalize(state)
  assert.deepEqual(state, st)
  reads++
  return state
}
function panel({ hp, maxHp, charge, shield, last, energy }) {
  return { hp, maxHp, charge, shield, last, ...(energy === undefined ? {} : { energy }) }
}
function sample(b, action) {
  const { round, turn, stageId, master, hand, intent, player, enemy } = C.view(b)
  const { index, boost = false } = action
  const frame = clone({ round, turn, stageId, ...(master ? { master } : {}), index, boost,
    hand, intent, player: panel(player), enemy: panel(enemy) })
  const trace = { round, turn, boost, hand: hand.map(card => card.id) }
  const options = hand.map((_, i) => [C.preview(b, i), C.preview(b, i, true)])
  plays++
  forecasts += options.flat().filter(Boolean).length
  if (player.energy === 3) marks.add(boost ? 'spend' : 'keep')
  if (enemy.energy === 3) marks.add('enemy')
  if (master) marks.add('boss' + stageId)
  if (hand.some(c => c.venue)) marks.add('relic')
  if (hand.some(c => c.hero === 7)) marks.add('reserve')
  if (hand.some(c => c.kind === '结契')) marks.add('tactic')
  return { frame, trace, options }
}

// 比对时不调用 preview。只用当时记录的结果，防止从当前牌面、后续抽牌或下一拍意图推测过去。
function inspect(st, log) {
  const b = st.campaign.battle
  assert.deepEqual(b.trace || [], log.map(entry => entry.trace))
  assert.equal(b.player.used.length, log.length)
  const random = Math.random
  Math.random = () => assert.fail('复盘不应消耗随机数')
  try {
    const frames = C.review(b)
    assert.equal(frames.length, log.length)
    const fog = clone(b)
    fog.seed = (fog.seed ^ 7) >>> 0
    fog.player.pile.reverse()
    fog.enemy.pile.reverse()
    fog.enemy.hand.reverse()
    if (fog.intent) fog.intent = fog.enemy.hand.find(id => id !== fog.intent) || fog.intent
    assert.deepEqual(C.review(fog), frames, '未出牌和未来抽牌顺序不应影响回看')
    for (const [n, real] of log.entries()) {
      const row = frames[n]
      for (const key in real.frame) assert.deepEqual(row[key], real.frame[key], '回看数据不同 · ' + key)
      for (const field of ['seed', 'pile', 'trace', 'battle']) assert.ok(!(field in row))
      assert.ok(!('hand' in row.enemy || 'pile' in row.enemy || 'pile' in row.player))
      if (b.phase === 'play' && n < frames.length - 1) continue
      for (const [i, [plain, boosted]] of real.options.entries()) {
        assert.deepEqual(C.rehearse(row, i), plain)
        assert.deepEqual(C.rehearse(row, i, true), boosted)
      }
      assert.deepEqual(C.rehearse(row, row.index, row.boost), real.options[row.index][Number(row.boost)])
      assert.equal(C.rehearse(row), null)
      assert.equal(C.rehearse(row, row.hand.length), null)
      assert.equal(C.rehearse(row, row.index, 'true'), null)
    }
    // 改变预演选择或修改显示用的副本，都不能改写真实牌面、原始手牌或下一次回看的内容。
    if (frames.length && b.phase === 'done') {
      const copy = C.review(b).at(-1)
      Reflect.set(copy.player, 'hp', -1)
      Reflect.set(copy.enemy, 'last', '假')
      Reflect.set(copy.hand[0], 'name', '假')
      Reflect.set(copy.intent, 'name', '假')
      Reflect.set(copy.hand, 0, null)
      assert.deepEqual(C.review(b), frames)
    }
  } finally {
    Math.random = random
  }
}

function choose(b, mode) {
  if (b.phase !== 'play') return { type: 'next' }
  const swap = mode <= 2 ? b.turn === 1 : mode === 3 && b.turn === 2
  if (swap && C.view(b).canSwap) return { type: 'swap', index: 0 }
  // 首局无交锋、整局空过、打一拍再让局。覆盖两局之间先换牌再让局、下一局又换一次的合法情况。
  if ((mode === 0 && b.round === 1) || (mode === 1 && b.round === 2 && b.player.wins) ||
      (mode === 2 && b.round === 1 && b.turn === 2)) return { type: 'pass' }
  const a = C.hint(b)
  if (mode >= 4 && a.type === 'play' && b.player.energy === 3) return { ...a, boost: mode === 4 }
  return a
}
function battle(id, master, mode) {
  let st = profile()
  const p = st.campaign
  if (mode !== 0) {
    assert.ok(C.equipDeck(p, 'wing', ['wing1', 'tide0', 'tide2']))
    assert.ok(C.equip(st, 1, 'echo') && C.equip(st, 2, 'vow'))
    assert.ok(mode % 2 ? C.equipRelic(st, 32) : C.equipReserve(st, 7))
  }
  const seed = Math.imul(id + 31 * mode, 0x9e3779b9) >>> 0
  const opening = C.challenge(st, id, () => 3, seed, master)
  assert.equal(opening.version, master ? 3 : id < 4 ? 1 : 2)
  // 对照档只执行同一串正式动作，从不做回看、预演、提示或存读。
  const control = clone(st), log = []
  for (let step = 0; ; step++) {
    assert.ok(step <= 17)
    st = restore(st)
    const b = st.campaign.battle
    inspect(st, log)
    assert.deepEqual(st, control)
    if (b.phase === 'done') break
    const action = choose(b, mode)
    if (action.type === 'play') log.push(sample(b, action))
    const events = C.act(b, action)
    assert.ok(events.length)
    assert.deepEqual(C.act(control.campaign.battle, clone(action)), events)
    assert.deepEqual(st, control)
    if (action.type === 'play') {
      const { options, frame } = log.at(-1)
      assert.deepEqual(events[0].preview, options[frame.index][Number(frame.boost)])
      assert.equal(events[0].player.id, frame.hand[frame.index].id)
      if (frame.round === 2 && log.length === 1) marks.add('openingPass')
      if (frame.round === 3 && log.at(-2)?.frame.round === 1) marks.add('emptyRound')
    }
    for (const e of events) if (e.type === 'swap' || e.type === 'pass') marks.add(e.side + e.type)
  }
  assert.deepEqual(C.finish(st.campaign), C.finish(control.campaign))
  assert.deepEqual(st, control)
  assert.equal(C.finish(st.campaign), null)
  matches++
}
for (const [id, master] of [[1, false], [4, false], [30, false], ...C.masters.map(m => [m.id, true])]) {
  for (let mode = 0; mode < 6; mode++) battle(id, master, mode)
}
for (const label of ['playerswap', 'playerpass', 'enemyswap', 'enemypass', 'openingPass', 'emptyRound',
  'spend', 'keep', 'enemy', 'relic', 'reserve', 'tactic', ...C.masters.map(m => 'boss' + m.id)]) assert.ok(marks.has(label), label)

// 没有交锋就没有历史。第一次出牌前的旧档可以开始记录，已经出过牌的旧档不能补造当时的手牌。
{
  const st = profile()
  const b = C.challenge(st, 4, () => 3, 7)
  for (const type of ['swap', 'pass', 'next', 'pass']) {
    assert.ok(C.act(b, { type, index: 0 }).length)
    assert.ok(!('trace' in b))
    assert.deepEqual(C.review(restore(st).campaign.battle), [])
  }
  assert.equal(b.phase, 'done')
}
for (const [id, master] of [[1, false], [4, false], [30, true]]) {
  let st = profile()
  C.challenge(st, id, () => 3, 1, master)
  delete st.campaign.battle.trace
  st = restore(st)
  const b = st.campaign.battle
  C.act(b, { type: 'play', index: 0 })
  assert.equal(C.review(b).length, 1)
  delete b.trace
  for (let i = 0; ; i++) {
    assert.ok(i < 18)
    st = restore(st)
    const old = st.campaign.battle
    assert.ok(!('trace' in old))
    assert.deepEqual(C.review(old), [])
    if (old.phase === 'done') break
    C.act(old, C.hint(old))
  }
}

function invalid(st, edit) {
  const copy = clone(st), b = copy.campaign.battle
  edit(b, b.trace)
  const raw = JSON.stringify(copy)
  assert.throws(() => A.read(raw), /[\u4e00-\u9fff]/, String(edit))
  assert.throws(() => A.pack(copy), /[\u4e00-\u9fff]/, String(edit))
  assert.equal(normalize(copy).battle, null, String(edit))
  assert.deepEqual(C.review(b), [], String(edit))
  assert.equal(JSON.stringify(copy), raw)
  rejected++
}
{
  const st = profile(3), b = C.challenge(st, 4, () => 3, 0)
  const first = C.view(b).hand
  const i = first.findIndex(c => first.filter(other => other.element === c.element).length > 1)
  C.act(b, { type: 'play', index: i })
  // 本局没有换牌，不能把未抽到的牌放进上一拍的手牌。
  invalid(st, (b, t) => { t[0].hand[(i + 1) % 6] = b.player.pile[0] })
  const row = C.review(b)[0]
  for (const num of [-1, 0.5, '0', NaN, null]) assert.equal(C.rehearse(row, num), null)
  for (const card of [null, { id: '伪造' }]) {
    const bad = clone(row)
    bad.hand[(i + 1) % 6] = card
    assert.equal(C.rehearse(bad, i), null)
  }
  const j = C.view(b).hand.findIndex(c => c.element === first[i].element)
  C.act(b, { type: 'play', index: j })
  assert.equal(b.player.energy, 2)
  assert.equal(C.preview(b, 0, true), null)
  C.act(b, { type: 'play', index: 0 })
  assert.equal(C.review(restore(st).campaign.battle).length, 3)
  for (const edit of [
    b => b.trace = null, b => b.trace = {}, b => b.trace = [], (_, t) => t.pop(),
    (_, t) => t.push(clone(t[2])), (_, t) => t.reverse(), (_, t) => t[0] = null,
    (_, t) => delete t[0].hand, (_, t) => delete t[0].boost, (_, t) => t[0].extra = 1,
    (_, t) => t[0].turn = 0, (_, t) => t[1].turn = 1, (_, t) => t[2].turn = 5,
    (_, t) => t[0].round = 0, (_, t) => t[1].round = 2, (_, t) => t[2].round = '1',
    (_, t) => t[2].boost = true, (_, t) => t[0].boost = true, (_, t) => t[1].boost = 0,
    (_, t) => t[1].hand = null, (_, t) => t[0].hand.pop(), (_, t) => t[1].hand.push('h11'),
    (_, t) => t[0].hand[0] = t[0].hand[1], (_, t) => t[1].hand[0] = 'h74',
    (_, t) => t[0].hand[0] = '无效牌', (b, t) => t[1].hand[0] = b.enemy.used[0],
    (b, t) => t[1].hand[1] = b.player.used[0], (b, t) => t[0].hand[i] = b.player.pile[0],
    (_, t) => t[1].hand.reverse(),
    b => b.player.energy = b.player.energy % 3 + 1, b => b.enemy.energy = b.enemy.energy % 3 + 1,
  ]) invalid(st, edit)
}

// 传奇回环可能抹平是否强化的能量差。若改动导致算出的血盾和现场不同，只停止展示，战斗仍可继续。
function mirrorCheck() {
  for (let seed = 0; seed < 16; seed++) {
    const st = profile()
    const b = C.challenge(st, 30, () => 3, seed, true)
    for (let i = 0; b.phase !== 'done'; i++) {
      assert.ok(i < 17)
      const idx = C.view(b).hand.findIndex((card, index) => {
        if (b.phase !== 'play' || b.player.energy !== 3 || card.element !== b.enemy.last) return false
        const plain = C.preview(b, index), raised = C.preview(b, index, true)
        return !plain.winner && !raised.winner && ['player', 'enemy'].some(side =>
          ['hp', 'shield', 'charge'].some(k => plain[side][k] !== raised[side][k]))
      })
      if (idx < 0) { C.act(b, C.hint(b)); continue }
      C.act(b, { type: 'play', index: idx, boost: true })
      assert.equal(b.player.energy, 3)
      assert.equal(C.review(b).length, b.trace.length)
      const copy = clone(st)
      copy.campaign.battle.trace.at(-1).boost = false
      // 结构有效，读档时仅移除与真实战况不符的历史。即使下一拍双方血盾又恰好相同，也不能恢复这段记录。
      assert.deepEqual(C.review(copy.campaign.battle), [])
      const archived = A.read(A.pack(copy)).state
      const p = normalize(archived)
      assert.deepEqual(archived, copy)
      const expected = clone(st.campaign)
      delete expected.battle.trace
      assert.deepEqual(p, expected)
      for (let n = 0; ; n++) {
        assert.ok(n < 18)
        assert.ok(!('trace' in p.battle))
        assert.deepEqual(C.review(p.battle), [])
        restore({ ...st, campaign: p })
        if (b.phase === 'done') break
        const action = C.hint(b)
        assert.deepEqual(C.act(p.battle, action), C.act(b, action))
      }
      assert.deepEqual(C.finish(p), C.finish(st.campaign))
      assert.deepEqual(p, st.campaign)
      return
    }
  }
  assert.fail('未覆盖强化回环后面板不一致的情况')
}
mirrorCheck()
console.log(`交锋回看通过 · ${matches} 场 ${plays} 拍，${forecasts} 个合法预演，${reads} 次存读，拒绝 ${rejected} 份错误记录`)
