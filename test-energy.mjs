// node test-energy.mjs · 仅依赖编译后的 campaign.js，直接用正式出战、出牌与读档入口。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const local = new URL('./campaign.js', import.meta.url)
globalThis.window = {}
await import(existsSync(local) ? local : new URL('../../outputs/scarlet-3d/campaign.js', import.meta.url))
const C = window.Campaign
delete globalThis.window

const clone = obj => JSON.parse(JSON.stringify(obj))
const sides = ['player', 'enemy']
const beats = { 水: '火光', 火: '光风', 光: '风月', 风: '月水', 月: '水火' }
const stats = new Set()
const mark = key => stats.add(key)
const seedAt = i => Math.imul(i + 1, 0x9e3779b9) >>> 0
const level = () => 3
const profile = (cleared, team = [1, 2], deck = 'dawn') => ({
  campaign: { ...C.initial(), cleared, team, deck },
  pool: { owned: [1, 2, 3, 4, 5, 6, 7, 8] },
  bonds: { 1: 20, 2: 20, 3: 20 },
  trained: { 4: true, 5: true, 6: true, 7: true, 8: true },
  endings: { 11: { id: 1, venue: 8 }, 16: { id: 1, venue: 13 }, 21: { id: 1, venue: 18 },
    33: { id: 2, venue: 32 }, 39: { id: 3, venue: 38 } },
})
function restore(st) {
  const copy = clone(st)
  const p = C.normalize(copy.campaign, copy.pool.owned, copy)
  assert.deepEqual(p, st.campaign, '读档必须保留本场快照')
  return p.battle
}
function reject(b, action) {
  const before = clone(b)
  assert.deepEqual(C.act(b, action), [])
  assert.deepEqual(b, before)
}

// 旧版存档和固定残局入口均继续按 v1 打完，教程关不显示星能。禁止给旧档加字段后混用新规则。
assert.equal(C.energy.unlock, 4)
assert.equal(C.energy.max, 3)
assert.equal(C.challenge(profile(2), 4, level, 0), null)
for (const id of [1, 2, 3, 4, 30]) {
  const old = profile(id - 1), current = profile(id - 1)
  const v1 = C.start(old.campaign, id, [1, 2], 'dawn', old.pool.owned, 0, level, old)
  const b = C.challenge(current, id, level, 0)
  assert.equal(v1.version, 1)
  if (id <= 3) assert.deepEqual(b, v1)
  else {
    assert.equal(b.version, 2)
    assert.deepEqual([b.player.energy, b.enemy.energy], [0, 0])
    assert.deepEqual(b.player.hand, v1.player.hand)
    assert.deepEqual(b.enemy.hand, v1.enemy.hand)
  }
  const invalid = clone(old.campaign)
  invalid.battle.player.energy = 0
  invalid.battle.enemy.energy = 0
  if (id <= 3) invalid.battle.version = 2
  assert.equal(C.normalize(invalid, old.pool.owned, old).battle, null)
  for (let n = 0; v1.phase !== 'done'; ++n) {
    assert.ok(n < 17)
    for (const side of sides) assert.ok(!('energy' in C.view(v1)[side]))
    const restored = restore(old)
    assert.equal(C.preview(v1, 0, true), null)
    reject(v1, { type: 'play', index: 0, boost: true })
    const move = C.hint(v1)
    assert.ok(!('boost' in move))
    const events = C.act(v1, move)
    assert.deepEqual(C.act(restored, move), events)
    assert.deepEqual(restored, v1)
    if (move.type === 'play') for (const side of sides) {
      const out = events[0].preview[side]
      assert.ok(!('spent' in out || 'power' in out || 'energy' in out))
    }
  }
}

// 满能后来一次换牌、让局、暂停、恢复。只靠正常出牌积能，首次满能可能在第二拍或第三拍。
{
  const st = profile(3)
  const b = C.challenge(st, 4, level, 0)
  for (const value of [-1, 0.1, 1, 4, null, '0', undefined]) {
    const bad = clone(st.campaign)
    bad.battle.enemy.energy = value
    assert.equal(C.normalize(bad, st.pool.owned, st).battle, null)
  }
  for (const boost of [true, 1, 'true', null]) {
    assert.equal(C.preview(b, 0, boost), null)
    reject(b, { type: 'play', index: 0, boost })
  }
  for (let i = 0; b.player.energy < 3; i++) {
    assert.ok(i < 3 && b.phase === 'play')
    const j = C.view(b).hand.findIndex(c => c.element !== b.player.last)
    C.act(b, { type: 'play', index: Math.max(0, j) })
  }
  assert.equal(b.phase, 'play')
  const energies = () => sides.map(side => b[side].energy)
  const full = energies(), intent = b.intent
  for (const type of ['pass', 'next', 'swap']) reject(b, { type, index: 0, boost: true })
  assert.equal(C.act(b, { type: 'swap', index: 0 })[0].type, 'swap')
  assert.equal(b.intent, intent)
  assert.deepEqual(energies(), full)
  assert.equal(C.act(b, { type: 'pass' })[0].type, 'pass')
  assert.equal(b.phase, 'round')
  assert.deepEqual(energies(), full)
  const copy = restore(st)
  assert.deepEqual(C.act(copy, C.hint(copy)), C.act(b, { type: 'next' }))
  assert.deepEqual(copy, b)
  assert.deepEqual(energies(), full)
  assert.equal(b.player.last, '')
  assert.equal(C.preview(b, 0, true).player.energy, 1)
  assert.equal(C.preview(b, 0).player.energy, 3)
  assert.equal(C.act(b, { type: 'play', index: 0, boost: true })[0].preview.player.spent, true)
  assert.equal(b.player.energy, 1)
  restore(st)
}

// 独立核算强化值，数组依次为受克和正常。用挡下的伤害加剩余盾还原拍初总盾，不能只看血条。
const effects = {
  月: [{ attack: 1 }, { attack: 2, pierce: true }],
  火: [{ attack: 2 }, { attack: 4 }],
  水: [{ heal: 2 }, { heal: 3 }],
  风: [{ attack: 1, charge: 1 }, { attack: 2, charge: 2 }],
  光: [{ shield: 2, reflect: 1 }, { shield: 3, reflect: 2 }],
}
for (const [el, choices] of Object.entries(effects)) {
  assert.deepEqual(new Set(C.strong[el]), new Set(beats[el]))
  for (const [index, expected] of choices.entries()) {
    const { label, ...values } = C.energy.effect(el, index === 0)
    assert.ok(label)
    assert.deepEqual(values, expected)
  }
}
function expected(b, side, card, other, spend) {
  const mine = b[side], foe = side === 'player' ? b.enemy : b.player
  const boss = side === 'enemy' ? b.stageId : 0
  const el = card.element, link = !!mine.last && mine.last !== el
  const power = !spend ? 0 : beats[other.element].includes(el) ? 1 : 2
  const plus = effects[el][power - 1] || {}
  const chain = link ? el : ''
  const energy = Math.min(3, (spend ? 0 : mine.energy) + (link ? 2 : 1))
  const base = card.heal + (chain === '水' ? 3 : 0) + (boss === 10 && b.turn >= 3 ? 2 : 0)
  const missing = mine.maxHp - mine.hp
  const heal = Math.min(missing, base + (plus.heal || 0))
  const extra = (card.venue === 32 ? base : Math.min(base, missing)) + (plus.heal || 0) - heal
  const shield = mine.shield + card.shield + (plus.shield || 0) + extra +
    (chain === '光' ? 3 : 0) + (boss === 25 && b.turn % 2 ? 2 : 0)
  const reflect = (card.reflect || 0) + (plus.reflect || 0) + (boss === 20 ? 2 : 0)
  const charge = (card.charge || 0) + (plus.charge || 0) + Number(chain === '风')
  const pierce = !!card.pierce || chain === '月' || !!plus.pierce
  const strong = beats[el].includes(other.element)
  const attack = card.attack + mine.charge + (strong ? 3 : 0) + (plus.attack || 0) +
    ({ 火: 3, 风: 2, 月: 2 }[chain] || 0) + (foe.hp < foe.maxHp && card.hunt || 0) +
    (mine.charge && card.burst || 0) + (other.shield && card.riposte || 0) + (b.turn === 4 && card.finish || 0) +
    (boss === 5 && b.turn === 3 ? 3 : 0) + (boss === 15 && foe.hp <= 13 ? 3 : 0) + (boss === 30 && link ? 2 : 0)
  if (spend) {
    mark(side + el + power)
    mark('元素' + el + other.element)
    if (side === 'player') {
      if (card.kind === '结契' || card.venue) mark(card.id)
      if (card.hero) mark((card.hero === b.reserve ? '援护' : '角色') + card.hero)
    }
    if (el === '月' && !card.pierce && !link) mark('月穿盾' + power)
    if (el === '水' && card.venue !== 32) mark(!extra ? '水无溢出' : extra < plus.heal ? '水部分溢出' : '水全溢出')
  }
  return { attack, shield, charge, pierce, heal, reflect, energy, power, spent: spend }
}
function check(b, card, foe, boost, result) {
  const p = expected(b, 'player', card, foe, boost)
  const e = expected(b, 'enemy', foe, card, b.enemy.energy === 3)
  if (card.venue === 8 && e.attack >= 10) e.attack -= 5
  if (card.venue === 13 && b.turn === 3) { e.attack = Math.max(0, e.attack - 5); e.charge = 0 }
  if (card.venue === 38 && e.pierce) { e.pierce = false; p.attack += 5 }
  const direct = card.venue === 18 && beats[card.element].includes(foe.element) ? 5 : 0
  for (const [side, ours, theirs] of [['player', p, e], ['enemy', e, p]]) {
    const q = result[side]
    const blocked = theirs.pierce ? 0 : Math.min(theirs.attack, ours.shield)
    const reflected = Math.min(blocked, ours.reflect)
    const target = {
      ...ours, blocked, reflected,
      hp: Math.max(0, b[side].hp + ours.heal - result[side === 'player' ? 'enemy' : 'player'].damage),
      damage: ours.attack + reflected - (ours.pierce ? 0 : Math.min(ours.attack, theirs.shield)) + (side === 'player' ? direct : 0),
    }
    for (const key in target) {
      const value = key === 'shield' ? q.shield + q.blocked : q[key]
      if (value !== target[key]) assert.equal(value, target[key],
        '第 ' + b.stageId + ' 关第 ' + b.round + ' 局第 ' + b.turn + ' 拍 ' + card.id + '/' + foe.id + ' ' + side + '.' + key)
    }
    if (ours.spent) {
      const el = side === 'player' ? card.element : foe.element
      assert.ok(q.tags.some(s => s.includes(C.energy.effect(el, ours.power === 1).label)))
    }
  }
  const { player, enemy } = result
  const end = !player.hp || !enemy.hp || b.turn === 4
  const lead = player.hp - enemy.hp || player.shield - enemy.shield
  assert.equal(result.winner, end ? (lead >= 0 ? 'player' : 'enemy') : null)
}

// 唯一的换序实验。对手的暗牌不影响提示或预览，我方未出的牌不影响敌方下一步计划。
let fairness = 0, clashes = 0, matches = 0
function privacy(b, action, hint) {
  const hidden = clone(b)
  const e = hidden.enemy, p = hidden.player
  const j = e.hand.findIndex(id => id !== b.intent && id !== e.pile[0])
  if (j < 0 || !e.pile.length || !p.pile.length || p.hand.length < 2) return
  ;[e.hand[j], e.pile[0]] = [e.pile[0], e.hand[j]]
  p.pile.reverse()
  assert.deepEqual(C.view(hidden), C.view(b))
  assert.deepEqual(C.hint(hidden), hint)
  assert.deepEqual(C.preview(hidden, action.index, action.boost), C.preview(b, action.index, action.boost))
  const a = clone(b), z = clone(b), i = (action.index + 1) % p.hand.length
  ;[z.player.hand[i], z.player.pile[0]] = [z.player.pile[0], z.player.hand[i]]
  assert.deepEqual(C.act(a, action), C.act(z, action))
  assert.equal(a.intent, z.intent)
  assert.deepEqual(a.enemy, z.enemy)
  if (a.phase === 'play') fairness++
}
function play(st, id, seed, mode) {
  const p = st.campaign
  const b = C.challenge(st, id, level, seed)
  assert.equal(b.version, 2)
  const list = [...b.team.flatMap(h => C.heroCards(h, p)), ...C.deckCards(p.deck, p)]
  assert.deepEqual([...b.player.hand, ...b.player.pile].sort(), list.map(c => c.id).sort())
  assert.equal(C.challenge(st, id, level, seed + 1), null)
  for (let n = 0; b.phase !== 'done'; ++n) {
    assert.ok(n < 17)
    const saved = restore(st), view = C.view(b), hint = C.hint(b)
    for (const side of sides) assert.equal(view[side].energy, b[side].energy)
    let action = hint, forecast
    if (b.phase === 'play') {
      const full = b.player.energy === 3
      assert.ok(!hint.boost || (full && hint.type === 'play'))
      if (full && hint.type === 'play') {
        const normal = C.preview(b, hint.index)
        const raised = C.preview(b, hint.index, true)
        if (normal.winner === 'player' && !hint.boost) mark('留能胜局')
        if (normal.winner !== 'player' && raised.winner === 'player' && hint.boost) mark('强化翻赢')
      }
      // 留能、用满即放、跟随提示三种合法打法，均只看当前手牌。
      if (mode) action = { type: 'play', index: n % view.hand.length, boost: mode === 1 && full }
      if (mode === 2 && full && b.player.last && b.player.last !== '水' && b.player.hp > b.player.maxHp - 8) {
        const index = view.hand.findIndex(c => c.venue === 32)
        if (index >= 0) action = { type: 'play', index, boost: true }
      }
      for (const [i, card] of view.hand.entries()) {
        const normal = C.preview(b, i)
        const raised = C.preview(b, i, true)
        assert.equal(!!raised, full)
        check(b, card, view.intent, false, normal)
        if (full) check(b, card, view.intent, true, raised)
        if (action.type === 'play' && action.index === i) forecast = action.boost ? raised : normal
      }
      if (forecast && !forecast.winner && (full || b.enemy.energy === 3)) privacy(b, action, hint)
    }
    assert.deepEqual(b, saved, '提示、预览和查询不能改变牌序或星能')
    const events = C.act(b, action)
    assert.ok(events.length > 0)
    assert.deepEqual(C.act(saved, action), events)
    assert.deepEqual(saved, b)
    if (action.type === 'play') {
      clashes++
      assert.equal(events[0].type, 'clash')
      assert.equal(events[0].enemy.id, view.intent.id)
      assert.equal(events[0].player.id, view.hand[action.index].id)
      assert.deepEqual(events[0].preview, forecast)
      if (mode === 2 && action.boost) mark('票根连携溢出' + forecast.player.power)
      for (const side of sides) {
        for (const key of ['hp', 'shield', 'charge', 'energy']) assert.equal(b[side][key], forecast[side][key])
        if (forecast[side].spent) mark('实战' + side + forecast[side].power)
      }
      if (forecast.winner) assert.equal(b.roundWinner, forecast.winner)
    } else for (const side of sides) assert.equal(b[side].energy, view[side].energy)
  }
  const ended = restore(st)
  assert.equal(C.hint(b), null)
  assert.equal(C.preview(b, 0), null)
  reject(b, { type: 'play', index: 0 })
  const result = C.finish(p)
  assert.equal(result.tickets, ended.winner === 'player' ? C.stages[id - 1].tickets : 0)
  const used = list.filter(c => c.kind === '结契' && ended.player.used.includes(c.id)).map(c => c.id)
  assert.deepEqual((p.earned || []).slice().sort(), result.win ? used.sort() : [])
  assert.equal(C.finish(p), null)
  assert.equal(C.normalize({ ...p, battle: ended }, st.pool.owned, st).battle, null)
  matches++
}

const heroes = Object.values(C.heroes).map(h => h.id)
const pairs = heroes.flatMap(i => heroes.filter(j => j > i).map(j => [i, j]))
for (let n = 0; n < 27 * 6; ++n) {
  const stage = 4 + n % 27, team = pairs[n % pairs.length]
  const decks = C.decks.filter(d => d.unlock < stage)
  const st = profile(stage - 1, team, decks[n % decks.length].id)
  for (const id of team) if (id <= 3) assert.ok(C.equip(st, id, Math.floor(n / pairs.length) % 2 ? 'echo' : 'vow'))
  const donors = C.reserves(st).options.filter(o => o.id && o.available)
  if (n % 11 < 5 || !donors.length) assert.ok(C.equipRelic(st, [8, 13, 18, 32, 38][n % 5]))
  else if (n % 11 < 10) assert.ok(C.equipReserve(st, donors[n % donors.length].id))
  play(st, stage, seedAt(n), Math.floor(n / 27) % 3)
}
// 原组牌 + 银螺票根。分别遇到光牌与克水的风牌，连携和强化合计治疗 11 或 10 点。
for (const seed of [2, 5]) {
  const st = profile(4)
  assert.ok(C.equipRelic(st, 32))
  play(st, 5, seed, 2)
}

// 以实测覆盖为准。所有预览牌来自真实手牌，每次结算只打其中一张。
const covered = key => assert.ok(stats.has(key), '没有命中用例 · ' + key)
for (const el of Object.keys(beats)) {
  for (const other of Object.keys(beats)) covered('元素' + el + other)
  for (const side of sides) for (const power of [1, 2]) {
    covered(side + el + power)
    covered('实战' + side + power)
  }
}
for (const hero of heroes) covered('角色' + hero)
for (const id of [4, 5, 6, 7, 8]) covered('援护' + id)
for (const tag of ['r8', 'r13', 'r18', 'r32', 'r38', 's1e', 's1v', 's2e', 's2v', 's3e', 's3v',
  '留能胜局', '强化翻赢', '月穿盾1', '月穿盾2', '水全溢出', '水部分溢出', '水无溢出', '票根连携溢出1', '票根连携溢出2']) covered(tag)
assert.ok(fairness > 0)
console.log('星能回归通过 ·', matches, '场', clashes, '拍', fairness, '次双方暗牌隔离 · 25 种元素对阵及新旧断点')
