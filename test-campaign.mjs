// node test-campaign.mjs              规则、存档、奖励、AI 信息边界及 30 关通关回归
// node test-campaign.mjs --balance    加跑固定种子的策略与难度对照
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'

globalThis.window = {}
await import('./campaign.js')
await import('./summon.js')
const { Campaign: C, Pool } = window
delete globalThis.window

const clone = (x) => JSON.parse(JSON.stringify(x))
const starter = [1, 2]
const all = Object.values(C.heroes).map((h) => h.id)
const latest = (stageId) => C.decks.filter((d) => d.unlock < stageId).at(-1).id
const seedAt = (index) => Math.imul(index + 1, 0x9e3779b9) >>> 0
function setup(id, team = starter, deck = latest(id), seed = 1, levels) {
  const p = { ...C.initial(), cleared: id - 1 }
  const b = C.start(p, id, team, deck, all, seed, levels)
  assert.ok(b)
  return { p, b }
}
function restore(p, owned = all) {
  const saved = clone(p)
  const loaded = C.normalize(clone(saved), owned)
  assert.deepEqual(loaded, saved)
  return loaded
}
function rejected(b, action) {
  const copy = clone(b)
  assert.deepEqual(C.act(b, action), [])
  assert.deepEqual(b, copy)
}

// 固定目录，验证每一对元素恰有一方克制，且双人队不会缺少基本牌。
assert.equal(C.chapters.length, 6)
assert.equal(C.stages.length, 30)
assert.equal(C.decks.length, 7)
assert.equal(all.length, 8)
assert.equal(new Set(C.stages.map((s) => s.story)).size, 30)
for (const s of C.stages) {
  assert.equal(s.chapter, Math.ceil(s.id / 5))
  assert.equal(s.boss, s.id % 5 === 0)
  assert.equal(!!s.rule, s.boss)
  assert.equal(!!s.ending, s.boss)
  assert.equal(s.cards.length, 14)
  assert.ok(s.elements.includes(s.element))
}
for (const a of Object.keys(C.strong)) {
  assert.equal(C.strong[a].length, 2)
  for (const b of Object.keys(C.strong)) {
    assert.equal(+C.strong[a].includes(b) + +C.strong[b].includes(a), +(a !== b))
    assert.equal(!!C.link(a, b), a !== b)
  }
  assert.equal(C.link('', a), '')
}
const pool = []
for (const h of Object.values(C.heroes)) {
  assert.equal(h.cards.length, 5)
  assert.equal(h.skill, h.cards[4].name)
  assert.ok(h.cards.every((c) => c.hero === h.id && c.element === h.element))
  pool.push(...h.cards)
}
for (const d of C.decks) {
  assert.equal(d.cards.length, 4)
  pool.push(...d.cards)
}
assert.equal(new Set(pool.map((c) => c.id)).size, 68)
for (const c of pool.concat(...C.stages.map((s) => s.cards))) {
  assert.ok(C.strong[c.element] && c.name && c.desc)
  assert.ok([c.attack, c.heal, c.shield].every(Number.isInteger))
}

// 编队、套装、跳关、重入和损坏存档。
{
  const p = C.initial()
  for (const bad of [0, -1, 2, 31, 1.5, '1']) assert.equal(C.start(p, bad), null)
  for (const team of [[1, 1], [1, 3], [1], [1, 2, 3], [null, 1], null]) assert.equal(C.start(p, 1, team), null)
  for (const deck of ['nova', 'toString', '', null]) assert.equal(C.start(p, 1, starter, deck), null)
  assert.deepEqual(p, C.initial())
  const b = C.start(p, 1, starter, 'dawn', starter, 0)
  assert.deepEqual(b, setup(1, starter, 'dawn', 0).b)
  assert.equal(C.start(p, 1), null)
  assert.equal(C.finish(p), null)
  assert.equal(C.preview(b, -1), null)
  assert.equal(C.preview(b, '0'), null)
  for (const bad of [null, {}, { type: 'next' }, { type: 'play', index: 6 }, { type: 'swap', index: -1 }]) rejected(b, bad)
  assert.equal(C.normalize({ ...p, cleared: 31 }).cleared, 0)
  assert.deepEqual(C.normalize({ cleared: 4, team: [1, 4], deck: 'nova' }), { ...C.initial(), cleared: 4 })
  for (const mutate of [
    (x) => {
      x.intent = 'fake'
    },
    (x) => {
      x.team = [1, 4]
    },
    (x) => {
      x.enemy.hp = -8
    },
    (x) => {
      x.deck = 'nova'
    },
    (x) => {
      x.phase = 'done'
    },
    (x) => {
      x.player.hand.length = 0
    },
    (x) => {
      x.player.hand[0] = {}
    },
    (x) => {
      x.player.pile[1] = x.player.pile[0]
    },
    (x) => {
      x.enemy.used.push(x.enemy.pile.pop())
    },
    (x) => {
      x.round = 4
    },
  ]) {
    const damaged = clone(p)
    mutate(damaged.battle)
    assert.deepEqual(C.normalize(damaged), C.initial())
  }
  const stale = clone(b)
  C.quit(p)
  assert.equal(C.finish(p), null)
  assert.deepEqual(p, { ...C.initial(), sequence: 1 })
  assert.equal(C.normalize({ ...p, battle: stale }).battle, null)
}
assert.equal(C.bonus(starter, { 1: 2, 2: 1 }), 0)
assert.equal(C.bonus(starter, { 1: 2, 2: 2 }), 1)
assert.equal(
  C.bonus(starter, () => 40),
  2,
)

// 规则单测使用指定对局截面。以下仅操作副本，不依赖特定洗牌结果。
function frame(pc, ec, { turn = 1, stage = 1, player = {}, enemy = {} } = {}) {
  const { b } = setup(stage)
  b.player.hand[0] = pc
  b.intent = ec
  b.turn = turn
  Object.assign(b.player, player)
  Object.assign(b.enemy, enemy)
  return C.preview(b, 0)
}
{
  const first = frame('h11', 'moth0')
  assert.equal(first.player.attack, 8) // 月克火
  assert.equal(first.player.damage, 7)
  assert.equal(first.player.hp, 23)
  assert.equal(first.player.charge, 3)
  const second = frame('h24', 'moth0', { turn: 2, player: { last: '月', charge: 3, hp: 23 } })
  assert.equal(second.player.heal, 3) // 先加血，不能过量治疗
  assert.equal(second.player.attack, 11)
  assert.equal(second.player.charge, 0)
  assert.equal(second.player.hp, 21)
  const reflected = frame('h21', 'mirror1')
  assert.equal(reflected.enemy.reflected, 4)
  assert.equal(reflected.player.damage, 0)
  assert.equal(reflected.player.hp, 17)
  const pierced = frame('h12', 'mirror1')
  assert.equal(pierced.enemy.reflected, 0)
  assert.equal(pierced.enemy.shield, 5)
  assert.equal(pierced.player.damage, 7)
  const linked = frame('h11', 'mirror1', { turn: 2, player: { last: '水' } })
  assert.equal(linked.player.damage, 7)
  assert.ok(linked.player.pierce)
  assert.equal(frame('h35', 'mirror1').player.attack, 16) // 风克月 + 对面出盾
  assert.equal(frame('h45', 'moth0', { turn: 4 }).player.attack, 15)
  assert.equal(frame('h55', 'moth0', { player: { charge: 4 } }).player.attack, 18)
  assert.equal(frame('h65', 'moth0').player.reflected, 5)
  assert.equal(frame('h75', 'moth0', { enemy: { hp: 20 } }).player.attack, 13)
  assert.equal(frame('h85', 'moth0', { player: { charge: 2 } }).player.attack, 11)
  assert.equal(frame('h12', 'moth2', { turn: 4, player: { hp: 16 }, enemy: { hp: 20 } }).winner, 'player')
  assert.equal(frame('h12', 'moth2', { turn: 4, player: { hp: 16 }, enemy: { hp: 20, shield: 1 } }).winner, 'enemy')
  assert.equal(frame('h12', 'moth2', { player: { hp: 6 }, enemy: { hp: 10 } }).winner, 'player') // 同时归零
  assert.equal(frame('h11', 'moth0', { turn: 3, stage: 5 }).enemy.attack, 8)
  assert.equal(frame('h11', 'shell3', { turn: 3, stage: 10, enemy: { hp: 20 } }).enemy.heal, 2)
  assert.equal(frame('h11', 'kite0', { stage: 15, player: { hp: 13 } }).enemy.attack, 12)
  assert.equal(frame('h21', 'mirror1', { stage: 20 }).enemy.reflected, 5)
  assert.equal(frame('h12', 'knight0', { stage: 25 }).enemy.shield, 8)
  assert.equal(frame('h12', 'dragon1', { stage: 30, turn: 2, enemy: { last: '月' } }).enemy.attack, 13)
}

// 五种协作技的触发边界。借用同一份截面验证首领、穿盾、反伤和水连携的结算顺序。
{
  const relic = (venue) => C.relics({}).options.find((o) => o.id === venue).card
  const light = frame('r8', 'dragon0', { enemy: { charge: 1 } })
  assert.equal(light.enemy.attack, 9)
  const heavy = frame('r8', 'dragon0', { enemy: { charge: 2 } })
  assert.equal(heavy.enemy.attack, 5)
  assert.equal(heavy.player.hp, 21)
  assert.equal(heavy.player.shield, relic(8).shield) // 本拍有穿盾，减攻仍然生效
  const early = frame('r13', 'moth1', { turn: 2, stage: 5 })
  assert.equal(early.enemy.attack, 4)
  assert.equal(early.enemy.charge, 3)
  const onBeat = frame('r13', 'moth1', { turn: 3, stage: 5 })
  assert.equal(onBeat.enemy.attack, 2) // 4 + 首领 3 − 错拍 5
  assert.equal(onBeat.enemy.charge, 0)
  assert.equal(frame('r13', 'moth1', { turn: 3 }).enemy.attack, 0)
  const direct = frame('r18', 'moth0', { stage: 20, enemy: { shield: 24 } })
  assert.equal(direct.enemy.blocked, relic(18).attack + 3)
  assert.equal(direct.enemy.reflected, 2)
  assert.equal(direct.player.damage, 5)
  assert.equal(direct.enemy.hp, 21)
  assert.equal(frame('r18', 'mirror1', { enemy: { shield: 24 } }).player.damage, 0)
  const voice = frame('r32', 'mirror2', { turn: 2, player: { last: '月', hp: 22 } })
  assert.equal(voice.player.heal, 4)
  assert.equal(voice.player.shield, relic(32).heal + 3 - 4)
  assert.equal(voice.player.hp, 15) // 月克水且穿盾，新增的盾留到下一拍
  assert.equal(frame('r32', 'mirror2', { player: { hp: 16 } }).player.shield, 0)
  const ring = frame('r38', 'mirror2', { player: { shield: 4 } })
  assert.equal(ring.enemy.pierce, false)
  assert.equal(ring.enemy.blocked, 0)
  assert.equal(ring.player.blocked, relic(38).shield + 4)
  assert.equal(ring.player.attack, relic(38).attack + 3 + 5)
  assert.equal(frame('r38', 'mirror1').player.attack, relic(38).attack + 3)
  const counter = frame('r38', 'mirror1', { turn: 2, enemy: { last: '火' } })
  assert.equal(counter.enemy.pierce, false)
  assert.equal(counter.player.attack, ring.player.attack)
}

// 局间留手、置底换牌、撤退与败北，均不得生成奖励。
{
  const { p, b } = setup(1, starter, 'dawn', 11, () => 4)
  assert.equal(b.player.shield, 2)
  const old = clone(b)
  const events = C.act(b, { type: 'swap', index: 1 })
  assert.equal(events[0].from.id, old.player.hand[1])
  assert.equal(b.player.hand[1], old.player.pile[0])
  assert.equal(b.player.pile.at(-1), old.player.hand[1])
  assert.equal(b.intent, old.intent)
  assert.equal(b.turn, 1)
  rejected(b, { type: 'swap', index: 2 })
  C.act(b, { type: 'play', index: 1 })
  const held = b.player.hand.slice()
  C.act(b, { type: 'pass' })
  assert.equal(b.phase, 'round')
  assert.equal(b.enemy.wins, 1)
  assert.equal(C.preview(b, 0), null)
  rejected(b, { type: 'pass' })
  restore(p)
  C.act(b, { type: 'next' })
  assert.equal(b.player.shield, 2)
  assert.deepEqual(b.player.hand.slice(0, held.length), held)
  assert.equal(b.player.hand.length, 6)
  assert.ok(C.view(b).canSwap)
  C.act(b, { type: 'pass' })
  assert.equal(b.phase, 'done')
  rejected(b, { type: 'next' })
  restore(p)
  assert.deepEqual(C.finish(p), { stageId: 1, first: false, win: false, tickets: 0, unlocked: [] })
  assert.equal(p.cleared, 0)
  assert.equal(C.finish(p), null)
}

// 同一关的两个残局。只能用台面和手牌判断是否值得把对面的亮牌留到下一局。
for (const [seed, path, answer] of [[2, [1, 4, 2], 'play'], [6, [5, 5, 1], 'pass']]) {
  const { b } = setup(10, starter, 'tide', seed)
  for (const n of path) C.act(b, { type: 'play', index: n - 1 })
  assert.equal(b.turn, 4)
  assert.ok(b.player.hand.every((_, i) => C.preview(b, i).winner === 'enemy'))
  const swap = C.hint(b)
  assert.equal(swap.type, 'swap')
  assert.equal(swap.index, 2)
  C.act(b, swap)
  const before = clone(b)
  const choice = C.hint(b)
  assert.deepEqual(b, before)
  assert.equal(choice.type, answer)
  const hidden = clone(b)
  hidden.player.pile.reverse()
  hidden.enemy.pile.reverse()
  hidden.enemy.hand.reverse()
  hidden.seed = (hidden.seed ^ 7) >>> 0
  assert.deepEqual(C.hint(hidden), choice)
  if (answer === 'play') {
    assert.equal(choice.trade, true)
    assert.equal(choice.index, 1)
    assert.ok(choice.text.includes('吞舟'))
    assert.equal(C.view(b).hand[0].name, '潮歌回响')
  }
  const shown = b.intent
  C.act(b, choice)
  assert.equal(b.phase, 'round')
  assert.equal(b.enemy.wins, 1)
  assert.equal(b.enemy.used.length, before.enemy.used.length + Number(answer === 'play'))
  if (answer === 'play') assert.equal(b.enemy.used.at(-1), shown)
  const kept = b.player.hand.slice()
  C.act(b, { type: 'next' })
  assert.deepEqual(b.player.hand.slice(0, kept.length), kept)
  assert.equal(b.player.hand.length, kept.length + 3)
}

// 对手领先一局且手牌都输时，只有余牌全都无解才能放弃换牌。
for (const [seed, path, outs] of [[3669635488, '53Ac-+6C2', []], [76, '41Ab-+5E4+5B3', ['h14']]]) {
  const s = { campaign: { ...C.initial(), cleared: 9 }, pool: Pool.initial() }
  const b = C.challenge(s, 10, () => 3, seed)
  for (const c of path) {
    const a = c === '+' ? { type: 'next' } : c === '-' ? { type: 'pass' } :
      /[a-f]/.test(c) ? { type: 'swap', index: 'abcdef'.indexOf(c) } :
      { type: 'play', index: '123456ABCDEF'.indexOf(c) % 6, boost: /[A-F]/.test(c) }
    assert.ok(C.act(b, a).length)
  }
  const v = C.view(b)
  assert.ok(v.canSwap && v.enemy.wins && v.player.energy === 3)
  const deck = v.team.flatMap(id => C.heroCards(id, v)).concat(C.deckCards(v.deck, v))
  const hand = deck.filter(c => !b.player.used.includes(c.id))
  const safe = boost => hand.filter((_, i) => C.rehearse({ ...v, hand }, i, boost).winner !== 'enemy')
  assert.deepEqual(safe(false), [])
  assert.deepEqual(safe(true).map(c => c.id), outs)
  assert.ok(!v.hand.some(c => outs.includes(c.id)))
  const hint = C.hint(b)
  const hide = a => new Proxy(a, { get(t, k) { assert.equal(k, 'length'); return t.length } })
  b.player.pile = hide(b.player.pile)
  b.enemy.hand = hide(b.enemy.hand)
  b.enemy.pile = hide(b.enemy.pile)
  Object.defineProperty(b, 'seed', { get() { assert.fail('不能读取随机种子') } })
  assert.deepEqual(C.hint(b), hint)
  assert.equal(hint.type, outs.length ? 'swap' : 'play')
  if (!outs.length) assert.ok(hint.trade && hint.text.includes('战报'))
}

// 把未公开手牌与牌堆互换，已亮的牌和历史不变。无论如何重排，都应得出相同决策。
let privacyChecks = 0
function hiddenCards(b, action) {
  const rival = clone(b)
  const index = rival.enemy.hand.findIndex((c) => c !== b.intent)
  if (index >= 0) {
    const side = rival.enemy
    ;[side.hand[index], side.pile[0]] = [side.pile[0], side.hand[index]]
    assert.deepEqual(C.hint(rival), C.hint(b))
  }
  if (b.player.hand.length === 1) return
  const original = clone(b),
    other = clone(b),
    side = other.player
  const j = (action.index + 1) % side.hand.length
  ;[side.hand[j], side.pile[0]] = [side.pile[0], side.hand[j]]
  side.pile.reverse()
  assert.notDeepEqual(original.player.hand, side.hand)
  assert.deepEqual(C.act(original, action), C.act(other, action))
  assert.equal(other.intent, original.intent)
  assert.deepEqual(other.enemy, original.enemy)
  privacyChecks++
}
function checkedMatch(p, id, deck, seed) {
  const b = C.start(p, id, starter, deck, starter, seed)
  assert.ok(b)
  let turns = 0
  while (b.phase !== 'done') {
    assert.ok(++turns <= 17) // 3 × (4 拍 + 1 次换牌) + 2 次局间继续
    const restored = restore(p, starter).battle
    const copy = clone(b),
      view = C.view(b),
      action = C.hint(b)
    assert.equal(view.enemy.hand, undefined)
    assert.equal(view.enemy.pile, undefined)
    assert.equal(view.player.pile, undefined)
    assert.deepEqual(b, copy)
    const forecast = action.type === 'play' ? C.preview(b, action.index) : null
    if (forecast) hiddenCards(b, action)
    const events = C.act(b, action)
    assert.ok(events.length > 0)
    assert.deepEqual(C.act(restored, action), events)
    assert.deepEqual(b, restored)
    if (forecast) {
      const clash = events[0]
      assert.equal(clash.type, 'clash')
      assert.deepEqual(clash.enemy, view.intent)
      assert.deepEqual(clash.player, view.hand[action.index])
      assert.deepEqual(clash.preview, forecast)
      for (const side of ['player', 'enemy']) {
        for (const key of ['hp', 'shield', 'charge']) assert.equal(b[side][key], forecast[side][key])
        assert.ok(b[side].hp >= 0 && b[side].hp <= 26)
        assert.ok(b[side].hand.length + b[side].pile.length + b[side].used.length === 14)
      }
    }
  }
  assert.equal(C.hint(b), null)
  const paused = restore(p, starter)
  const result = C.finish(p)
  assert.deepEqual(C.finish(paused), result)
  assert.deepEqual(p, paused)
  assert.equal(C.finish(paused), null)
  assert.equal(C.finish(p), null)
  assert.equal(restore(p, starter).battle, null)
  return result
}

const progress = C.initial()
let earned = 0,
  attempts = 0
const passSeeds = [],
  unlocked = []
for (const s of C.stages) {
  const deck = latest(s.id)
  let won = false
  for (let trial = 0; trial < 24 && !won; trial++) {
    attempts++
    const seed = seedAt(trial)
    const result = checkedMatch(progress, s.id, deck, seed)
    won = result.win
    assert.equal(result.first, won)
    assert.equal(result.tickets, won ? (s.boss ? 3 : 1) : 0)
    assert.equal(progress.cleared, s.id - +!won)
    earned += result.tickets
    if (won) {
      passSeeds.push(seed)
      unlocked.push(...result.unlocked)
    }
  }
  assert.ok(won, '初始双人未能通过第 ' + s.id + ' 关')
}
assert.equal(progress.cleared, 30)
assert.equal(earned, 42)
assert.deepEqual(
  unlocked,
  C.decks.slice(1).map((d) => d.id),
)
for (const s of C.stages) {
  const result = checkedMatch(progress, s.id, latest(s.id), passSeeds[s.id - 1])
  assert.equal(result.win, true)
  assert.equal(result.first, false)
  assert.equal(result.tickets, s.boss ? 1 : 0)
  assert.deepEqual(result.unlocked, [])
  assert.equal(progress.cleared, 30)
}
assert.ok(privacyChecks > 200)
console.log('战役回归通过 · 初始双人 ' + attempts + ' 战通关 30 关，首通共 ' + earned + ' 封。已复战全部 30 关。')
console.log('每步验证存档重放和预览一致，' + privacyChecks + ' 次隐藏牌互换对照未改变敌方决策。')

// 实际召唤和升级不能改动已开战队伍。挂起时新选择的伙伴、套装、等级只对下场生效。
function playOut(b) {
  for (let n = 0; b.phase !== 'done'; n++) {
    assert.ok(n < 17)
    C.act(b, C.hint(b))
  }
  return b.winner === 'player'
}
{
  let { p, b } = setup(5, starter, 'cinder', passSeeds[4])
  const pool = Pool.initial()
  pool.tickets = 8
  const level = (id) => 1 + Math.floor(((pool.copies[id] || 0) * 30) / 100)
  C.act(b, C.hint(b))
  const before = clone(b)
  assert.equal(Pool.draw(pool, 1, () => 0.1)[0].id, 3)
  Pool.draw(pool, 7, () => 0.1)
  assert.equal(level(1), 3)
  assert.equal(pool.tickets, 0)
  p.team = [2, 3]
  p.deck = 'dawn'
  p = restore(p, pool.owned)
  assert.deepEqual(p.battle, before)
  assert.deepEqual(p.battle.team, [1, 2])
  assert.equal(p.battle.deck, 'cinder')
  assert.equal(p.battle.bonus, 0)
  assert.ok(playOut(p.battle))
  const old = clone(p.battle)
  const first = C.finish(p)
  assert.equal(first.tickets, 3)
  pool.tickets += first.tickets
  assert.equal(C.finish(p), null)
  assert.equal(C.normalize({ ...p, battle: old }, pool.owned).battle, null)
  assert.equal(C.finish({ ...p, battle: old }), null)
  p = restore(p, pool.owned)
  assert.deepEqual(p.team, [2, 3])
  assert.equal(p.deck, 'dawn')
  const again = C.start(p, 5, starter, 'cinder', pool.owned, passSeeds[4], level)
  assert.equal(again.bonus, 1)
  assert.ok(playOut(again))
  const stale = clone(again)
  const reward = C.finish(p)
  assert.equal(reward.first, false)
  assert.equal(reward.tickets, 1)
  pool.tickets += reward.tickets
  assert.equal(C.normalize({ ...p, battle: stale }, pool.owned).battle, null)
  assert.equal(C.finish({ ...p, battle: stale }), null)
  assert.equal(pool.tickets, 4)
}

// 无战役字段的旧存档、缺少序号的早期战局、已过期版本和异常 JSON。
{
  for (const raw of [undefined, null, 1, [], {}, 'abc', { team: [{}, 4] }, { cleared: -3, team: null, deck: [], battle: {} }])
    assert.deepEqual(C.normalize(raw), C.initial())
  const { p } = setup(19, [1, 3])
  delete p.sequence
  delete p.battle.sequence
  delete p.battle.startCleared
  const loaded = C.normalize(clone(p), all)
  assert.deepEqual(loaded.battle, p.battle)
  assert.equal(loaded.sequence, 0)
  assert.equal(C.normalize(clone(p), starter).battle, null)
  assert.equal(C.normalize(clone(p), null).battle, null)
  for (const mutate of [
    (b) => {
      b.version = 0
    },
    (b) => {
      b.version = 999
    },
    (b) => {
      b.sequence = 2
    },
    (b) => {
      b.startCleared = 21
    },
    (b) => {
      b.closed = true
    },
    (b) => {
      b.player.used = {}
    },
    (b) => {
      b.phase = 'obsolete'
    },
    (b) => {
      b.turn = 4
    },
    (b) => {
      b.enemy.hand[0] = {}
    },
    (b) => {
      b.log = Array(200).fill('')
    },
    (b) => {
      b.enemy.last = '__proto__'
    },
    (b) => {
      b.player.shield = -1
    },
    (b) => {
      b.reason = '我方让局'
    },
    (b) => {
      b.stageId = 20
    },
  ]) {
    const bad = clone(p)
    mutate(bad.battle)
    assert.deepEqual(C.normalize(bad, all), { ...C.initial(), cleared: 18, deck: 'glass', team: [1, 3] })
  }
}
console.log('真实卡池抽取、新伙伴、战中升级、换阵容、过期副本与损坏存档回归通过。')

// 首战容错。各张开场牌都强制试一次，再按公开提示出牌；单列误按让局的情况。
{
  const seeds = 256
  let openers = 0,
    yielded = 0
  for (let i = 0; i < seeds; i++) {
    const { b } = setup(1, starter, 'dawn', seedAt(i))
    for (let j = 0; j < 6; j++) {
      const attempt = clone(b)
      C.act(attempt, { type: 'play', index: j })
      openers += playOut(attempt)
    }
    C.act(b, { type: 'pass' })
    yielded += playOut(b)
  }
  assert.ok(openers >= seeds * 6 * 0.99)
  assert.ok(yielded >= seeds * 0.97)
  console.log(
    '教学关首拍六选一再依提示胜 ' + openers + '/' + seeds * 6 + ' 场，先让一局再依提示胜 ' + yielded + '/' + seeds + ' 场。',
  )
}

// 专属战术的解锁按角色判断。回忆和誓约互不依赖，远征本身也能解开两张。
const pactState = () => ({
  campaign: C.initial(),
  pool: { owned: all },
  bonds: { 1: 12, 2: 12, 3: 12 },
  dawns: { 1: true, 2: true, 3: true },
})
{
  const st = { campaign: C.initial(), pool: Pool.initial() }
  const unlocked = (id) => C.tactics(st, id).options.map((o) => o.unlocked)
  for (const id of [1, 2, 3]) {
    assert.deepEqual(unlocked(id), [true, false, false])
    assert.equal(C.equip(st, id, 'echo'), false)
    assert.equal(C.equip(st, id, 'vow'), false)
  }
  for (const id of [4, 5, 6, 7, 8, 99]) {
    assert.equal(C.tactics(st, id), null)
    assert.equal(C.equip(st, id, 'echo'), false)
  }
  st.letters = { '1-field-1': true, '2-night-0': false }
  assert.deepEqual(unlocked(1), [true, true, false])
  assert.deepEqual(unlocked(2), [true, false, false])
  st.afterhours = { 2: { run: { done: false }, album: { 2: { done: false } } } }
  assert.deepEqual(unlocked(2), [true, true, false])
  st.endings = { 39: { id: 3 } }
  assert.deepEqual(unlocked(3), [true, true, false])
  assert.equal(C.equip(st, 3, 'echo'), false) // 已见结局，但伙伴尚未正式结契
  st.letters = {}
  st.afterhours = {}
  st.endings = {}
  st.bonds = { 1: 11, 2: 12 }
  assert.deepEqual(unlocked(1), [true, false, false])
  assert.deepEqual(unlocked(2), [true, false, true])
  for (const [n, expected] of [
    [4, [true, false, false]],
    [5, [true, true, false]],
    [14, [true, true, false]],
    [15, [true, true, true]],
  ]) {
    st.campaign.cleared = n
    assert.deepEqual(unlocked(1), expected)
  }
  const p = st.campaign
  assert.equal(C.equip(st, 1, 'unknown'), false)
  assert.equal(C.equip(st, 1, 'vow'), true)
  assert.equal(st.campaign, p)
  assert.equal(C.equip(st, 1, 'base'), true)
  assert.deepEqual(p, { ...C.initial(), cleared: 15 })
  const malformed = C.normalize(
    { ...p, tactics: { 1: 'echo', 2: 'bogus', 3: 'echo', 4: 'vow' }, earned: ['s1e', 's1e', 'bad', 'h14', null] },
    starter,
  )
  assert.deepEqual(malformed.tactics, { 1: 'echo' })
  assert.deepEqual(malformed.earned, ['s1e'])
}

for (const team of [
  [1, 2],
  [1, 3],
  [2, 3],
]) {
  const st = pactState(),
    p = st.campaign
  for (const key of ['echo', 'vow']) {
    const expected = []
    for (const id of team) {
      assert.equal(C.equip(st, id, key), true)
      const spec = C.tactics(st, id),
        option = spec.options.find((o) => o.id === key)
      assert.equal(spec.selected, key)
      assert.equal(spec.slot, 3)
      assert.equal(spec.base.id, 'h' + id + '4')
      assert.equal(option.earned, false)
      const actual = C.heroCards(id, p)
      assert.equal(actual.length, 5)
      assert.equal(actual[3].kind, '结契')
      assert.equal(actual[3].element, C.heroes[id].element)
      assert.equal(actual[3], option.card)
      for (const k of [0, 1, 2, 4]) assert.equal(actual[k], C.heroes[id].cards[k])
      expected.push(actual[3].id)
    }
    const begin = (seed) => C.start(p, 1, team, 'dawn', all, seed, undefined, st)
    const b = begin(130)
    assert.equal(C.equip(st, team[0], 'base'), false)
    assert.notEqual(p.tactics, b.tactics)
    const list = b.player.hand.concat(b.player.pile)
    assert.equal(new Set(list).size, 14)
    assert.ok(expected.every((id) => list.includes(id)))
    assert.ok(team.every((id) => !list.includes('h' + id + '4')))
    const wrong = clone(p)
    delete wrong.battle.tactics
    assert.equal(C.normalize(wrong, all).battle, null)
    while (b.phase !== 'done') {
      const backup = restore(p).battle
      const h = C.hint(b)
      if (h.type === 'play') hiddenCards(b, h)
      assert.deepEqual(C.act(b, h), C.act(backup, h))
    }
    assert.ok(b.winner === 'player')
    const preAward = clone(b)
    const first = C.finish(p)
    assert.deepEqual(first.newTactics.map((c) => c.id).sort(), expected.sort())
    assert.equal(C.normalize({ ...p, battle: preAward }, all).battle, null)
    assert.equal(C.finish(p), null)
    for (const id of team) assert.ok(C.tactics(st, id).options.find((o) => o.id === key).earned)
    assert.ok(playOut(begin(130)))
    assert.equal(C.finish(p).newTactics, undefined)
    restore(p)
  }
  assert.equal(p.earned.length, 4)
}
{
  const st = pactState(),
    p = st.campaign
  assert.ok(C.equip(st, 1, 'echo'))
  assert.ok(C.equip(st, 2, 'echo'))
  assert.ok(C.equip(st, 3, 'echo'))
  const b = C.start(p, 1, starter, 'dawn', all, 2, undefined, st)
  assert.deepEqual(b.tactics, { 1: 'echo', 2: 'echo' })
  assert.ok(playOut(b))
  assert.equal(C.finish(p).newTactics, undefined) // 装备但未打出
  const lost = C.start(p, 1, starter, 'dawn', all, 130, undefined, st)
  while (lost.phase !== 'done' && !lost.player.used.some((id) => id.startsWith('s'))) C.act(lost, C.hint(lost))
  assert.equal(lost.phase, 'play')
  for (const type of ['pass', 'next', 'pass']) C.act(lost, { type })
  assert.equal(lost.winner, 'enemy')
  assert.equal(C.finish(p).newTactics, undefined)
  assert.equal(p.earned, undefined)
}
console.log('三位 SSR 六张专属牌通过。覆盖解锁条件、替换单槽、战中快照、打出后首胜领奖、失利及重复挑战。')

if (process.argv.includes('--balance')) {
  const samples = Number(process.argv[process.argv.indexOf('--balance') + 1] || 256)
  assert.ok(Number.isSafeInteger(samples) && samples >= 1 && samples <= 10000)
  const modes = ['random', 'attack', 'dawn', 'forced', 'hint', 'counter', 'randomIntent']
  const combos = [
    [1, 2],
    [1, 3],
    [2, 3],
    [1, 3],
    [2, 3],
    [2, 3],
  ]
  const counts = { playerPass: 0, enemyPass: 0, playerSwap: 0, enemySwap: 0, clashes: 0 }
  function simulate(stage, seed, mode) {
    const team = mode === 'counter' ? combos[stage.chapter - 1] : starter
    const deck = mode === 'dawn' ? 'dawn' : latest(stage.id)
    const { b } = setup(stage.id, team, deck, seed)
    let r = seed ^ 0x89127a2
    function sample(n) {
      r = (Math.imul(r, 1664525) + 1013904223) >>> 0
      return Math.floor((r / 4294967296) * n)
    }
    if (mode === 'hint' && b.enemySwapped) counts.enemySwap++
    while (b.phase !== 'done') {
      let action = b.phase === 'round' ? { type: 'next' } : null
      if (!action) {
        // 对照组只替换敌方已选的亮牌，随机牌仍取自它的合法手牌。保留换牌、让局和首领规则。
        if (mode === 'randomIntent') b.intent = b.enemy.hand[sample(b.enemy.hand.length)]
        if (mode === 'random') action = { type: 'play', index: sample(b.player.hand.length) }
        else if (mode === 'attack') {
          const attacks = C.view(b).hand.map((c) => c.attack)
          action = { type: 'play', index: attacks.indexOf(Math.max(...attacks)) }
        } else action = C.hint(b)
        if (mode === 'forced' && action.type !== 'play') {
          const scores = b.player.hand.map((_, i) => {
            const { player, enemy } = C.preview(b, i)
            return player.hp - enemy.hp + (player.shield - enemy.shield) * 0.5
          })
          action = { type: 'play', index: scores.indexOf(Math.max(...scores)) }
        }
      }
      const events = C.act(b, action)
      if (mode === 'hint') {
        for (const e of events) {
          if (e.type === 'clash') counts.clashes++
          if (e.type === 'swap') counts[e.side + 'Swap']++
          if (e.type === 'pass') counts[e.side + 'Pass']++
        }
      }
    }
    return +(b.winner === 'player')
  }

  const t0 = performance.now()
  const rows = []
  console.log('逐关玩家胜率 %，每组 ' + samples + ' 场。所有种子在各组间共用。')
  console.log('关卡\t套装\t随机出牌\t最高攻\t初始牌组\t禁换让\t策略\t换将\t敌乱出')
  for (const stage of C.stages) {
    const row = {}
    for (const mode of modes) {
      let wins = 0
      for (let i = 0; i < samples; i++) wins += simulate(stage, seedAt(i), mode)
      row[mode] = (wins / samples) * 100
    }
    rows.push(row)
    console.log([stage.id, latest(stage.id), ...modes.map((m) => row[m].toFixed(1))].join('\t'))
  }
  const elapsed = performance.now() - t0
  const battles = C.stages.length * samples * modes.length
  const late = rows.slice(14)
  const avg = (mode) => late.reduce((v, row) => v + row[mode], 0) / late.length
  console.log(['15~30', '平均', ...modes.map((m) => avg(m).toFixed(1))].join('\t'))
  console.log('策略组换牌、让局与交锋数', counts)
  console.log(
    battles + ' 场，总耗时 ' + (elapsed / 1000).toFixed(2) + ' 秒，平均每场 ' + (elapsed / battles).toFixed(3) + ' 毫秒',
  )
  if (samples >= 200) {
    assert.ok(rows[0].hint > 95)
    assert.ok(rows.every((row) => row.hint >= 18))
    assert.ok(avg('hint') > avg('attack') + 30)
    assert.ok(avg('hint') > avg('dawn') + 15)
    assert.ok(avg('randomIntent') > avg('hint') + 10)
    assert.ok(Object.values(counts).every((v) => v > 0))
  }
}

// 在实际的装备、开战和出牌 API 上比较所有双人构筑。选手均为 1 级，不加等级盾。
if (process.argv.includes('--tactics')) {
  const samples = Number(process.argv[process.argv.indexOf('--tactics') + 1] || 128)
  assert.ok(Number.isSafeInteger(samples) && samples >= 1 && samples <= 10000)
  const stages = [10, 15, 20, 25, 28, 29, 30]
  const rates = (ids) => (ids.length ? ids.reduce((a, b) => a + b, 0) / ids.length : 0)
  const options = (id) => (id <= 3 ? ['base', 'echo', 'vow'] : ['base'])
  const teams = [[], [], []],
    singles = new Map()
  const start = performance.now()
  let count = 0
  console.log('专属牌对照 · 每关每队每种配法 ' + samples + ' 场，关卡 ' + stages.join('/'))
  for (const i of all)
    for (const j of all)
      if (i < j) {
        const group = +(i <= 3) + +(j <= 3)
        const variants = []
        for (const a of options(i))
          for (const b of options(j)) {
            const st = pactState(),
              p = st.campaign
            if (a !== 'base') assert.ok(C.equip(st, i, a))
            if (b !== 'base') assert.ok(C.equip(st, j, b))
            const scores = []
            for (const stageId of stages) {
              p.cleared = stageId - 1
              let wins = 0
              for (let n = 0; n < samples; n++) {
                const battle = C.start(p, stageId, [i, j], latest(stageId), all, seedAt(n), undefined, st)
                wins += playOut(battle)
                C.finish(p)
                count++
              }
              scores.push((wins * 100) / samples)
            }
            variants.push({ keys: [a, b], mean: rates(scores), scores })
            // 观察单张替换时，队友一律保留原技。
            for (const [id, key, ally] of [
              [i, a, b],
              [j, b, a],
            ]) {
              if (id > 3 || ally !== 'base') continue
              const k = id + '-' + key
              if (!singles.has(k)) singles.set(k, [])
              singles.get(k).push(...scores)
            }
          }
        const original = variants[0],
          best = variants.reduce((x, y) => (y.mean > x.mean ? y : x))
        teams[group].push({ team: [i, j], base: original.mean, best: best.mean })
        console.log(
          i + '' + j,
          original.mean.toFixed(1),
          best.mean.toFixed(1),
          best.keys.join('/'),
          best.scores.map((x) => x.toFixed(1)).join('/'),
        )
      }
  for (const id of [1, 2, 3]) {
    const [base, echo, vow] = options(id).map((k) => singles.get(id + '-' + k))
    console.log(C.heroes[id].name, '原技/回忆/誓约', [base, echo, vow].map((xs) => rates(xs).toFixed(1)).join(' / '))
    if (samples >= 128)
      for (const xs of [echo, vow]) {
        assert.ok(Math.abs(rates(xs) - rates(base)) < 6)
        assert.ok(xs.some((s, i) => s > base[i]) && xs.some((s, i) => s < base[i]))
      }
  }
  const bestByGroup = teams.map((group, n) => {
    const base = rates(group.map((x) => x.base)),
      best = rates(group.map((x) => x.best))
    console.log(n + ' 位 SSR · ' + group.length + ' 队，原技 ' + base.toFixed(1) + '，各队固定最佳方案 ' + best.toFixed(1))
    return best
  })
  assert.equal(count, stages.length * samples * 82)
  if (samples >= 128) {
    assert.ok(bestByGroup[0] >= bestByGroup[2] - 5)
    assert.ok(teams[0].some((t) => t.best > 85))
  }
  console.log('专属牌对照通过 · ' + count + ' 场，' + ((performance.now() - start) / 1000).toFixed(2) + ' 秒。')
}
