// node test-legend-archive.mjs · 传奇挑战逐拍存读、旧对局兼容和牌框归属。只读正式脚本。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('campaign.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const file of ['archive.js', 'campaign.js', 'summon.js']) await import(new URL(file, game))
const { Archive: A, Campaign: C, Pool } = window
delete globalThis.window

const clone = x => JSON.parse(JSON.stringify(x))
const bosses = [5, 10, 15, 20, 25, 30]
const level = () => 3
const normalize = st => C.normalize(st.campaign, st.pool.owned, st)
const doubles = new Map(), loops = new Set()
let checkpoints = 0, rejected = 0, battles = 0, turns = 0, exchanges = 0
function profile(cleared = 30) {
  return A.read(JSON.stringify({
    v: 2, pool: { ...Pool.initial(), owned: [1, 2, 3, 4, 5, 6, 7, 8] },
    campaign: { ...C.initial(), cleared },
    trained: { 5: 1, 7: true }, battles: { 2: true }, dawns: { 2: true },
    endings: { 33: { id: 2, last: 33, page: 35, venue: 32, support: 1, flags: {}, picked: {} } },
    logbook: cleared >= 5 ? [1, 31, 41] : [1, 31], puzzles: [1], cinema: [2],
  })).state
}
function checkpoint(st) {
  const raw = JSON.stringify(st)
  const { state, summary, warnings } = A.read(A.pack(st))
  assert.equal(JSON.stringify(st), raw)
  assert.deepEqual(warnings, [])
  assert.deepEqual(state, st)
  assert.equal(summary.cleared, st.campaign.cleared)
  assert.equal(summary.battle, st.campaign.battle?.stageId || 0)
  assert.equal(summary.version, 2) // 存档格式和战斗版本分别演进。
  const p = normalize(state)
  assert.deepEqual(p, st.campaign)
  checkpoints++
  return p
}
// 同时喂无校验值的本地 JSON 和正式导出入口，防止只因校验值不同而通过负向测试。
function invalid(st, mutate, check = p => assert.equal(p.battle, null)) {
  const copy = clone(st)
  mutate(copy.campaign, copy.campaign.battle)
  const raw = JSON.stringify(copy)
  assert.throws(() => A.read(raw), /[\u4e00-\u9fff]/, String(mutate))
  assert.throws(() => A.pack(copy), /[\u4e00-\u9fff]/, String(mutate))
  assert.equal(JSON.stringify(copy), raw)
  check(normalize(copy))
  rejected++
}

assert.deepEqual(C.masters.map(s => s.id), bosses)
for (const id of bosses) {
  const st = profile(id - 1)
  assert.equal(C.challenge(st, id, level, 0, true), null)
  // 先在普通路线实打通关，再从刚才的结算档开启传奇。
  st.campaign.deck = C.decks.filter(d => d.unlock < id).at(-1).id
  for (let seed = 0; seed < 24 && st.campaign.cleared < id; seed++) {
    C.challenge(st, id, level, seed)
    complete(st)
  }
  assert.equal(st.campaign.cleared, id)
  st.campaign = checkpoint(st)
  assert.equal(C.wearTrim(st.campaign, id), false)
  const b = C.challenge(st, id, level, 0, true)
  assert.equal(b.version, 3)
  assert.equal(C.view(b).master, true)
  checkpoint(st)
  invalid(st, (p, b) => { b.startCleared = --p.cleared })
  for (const version of [1, 2]) {
    // 去掉版本专有字段仍然不能把传奇牌库当成普通首领牌库。
    invalid(st, (_, b) => {
      b.version = version
      delete b.master
      if (version === 1) { delete b.player.energy; delete b.enemy.energy }
    })
  }
  C.quit(st.campaign)
  assert.equal(st.campaign.trophies, undefined)
  checkpoint(st)
}
for (const id of [0, 1, 4, 6, 27, 31, '5', 5.5]) assert.equal(C.challenge(profile(), id, level, 0, true), null)
for (const flag of [1, 'true', {}, null]) assert.equal(C.challenge(profile(), 5, level, 0, flag), null)

// 缺损战局不能拿来结算。退出会推进序号，旧副本即使牌表仍然完整也不能再接上。
{
  const st = profile(), p = st.campaign
  const b = C.challenge(st, 30, level, 0, true)
  for (const edit of [
    b => delete b.master, b => b.master = false, b => b.master = 1, b => b.version = 4,
    b => b.stageId = 29, b => b.sequence++, b => b.turn++, b => b.enemy.shield++,
    b => b.player.last = '水', b => b.player.hp--, b => b.player.charge++,
    b => b.overkill = { player: 0, enemy: 0 }, b => b.intent = 'h11',
    b => b.enemy.pile[0] = 'h12', b => b.player.pile[0] = b.player.hand[0],
  ]) invalid(st, (_, b) => edit(b))
  for (const side of ['player', 'enemy']) {
    for (const value of [undefined, null, '0', -1, 1, 4]) invalid(st, (_, b) => { b[side].energy = value })
  }
  invalid(st, (_, b) => { b.trim = 30 }, q => assert.equal(q.trim, undefined))
  invalid(st, (_, b) => { b.trophies = [30] }, q => assert.equal(q.trophies, undefined))
  C.act(b, { type: 'play', index: 0 })
  invalid(st, (_, b) => { b.enemy.energy = 3 })
  invalid(st, (_, b) => { b.player.last = '' })
  const wrong = clone(st)
  wrong.campaign.battle.player.last = b.player.last === '月' ? '火' : '月'
  assert.equal(normalize(wrong).battle, null)
  const live = checkpoint(st).battle
  C.quit(p)
  invalid(st, p => { p.battle = live })
  assert.equal(C.finish(p), null)
  assert.equal(p.trim, undefined)
  assert.equal(p.trophies, undefined)
}

{
  const st = profile(15), p = st.campaign
  invalid(st, p => { p.trim = 5 }, q => assert.deepEqual(q, p))
  for (const trophies of [null, '15', {}, [0], [5, 5], [10, 15, 20], [10, '5'], [11], [-5], [5.5]]) {
    invalid(st, p => { p.trophies = trophies }, q => assert.equal(q.trim, undefined))
  }
  assert.equal(C.wearTrim({ ...p, trophies: '15' }, 5), false)
  assert.equal(C.wearTrim({ ...p, trophies: [20] }, 20), false)
  p.trophies = [15, 5]
  for (const id of [10, 20, '5', 1, 2.5, -1, null, true]) {
    assert.equal(C.wearTrim(p, id), false)
    invalid(st, p => { p.trim = id }, q => assert.deepEqual(q, p))
  }
  assert.ok(C.wearTrim(p, 5))
  checkpoint(st)
  assert.ok(C.wearTrim(p, 0))
  assert.ok(!('trim' in p))
  invalid(st, p => { p.trim = 0 }, q => assert.deepEqual(q, p))
  assert.deepEqual(normalize({ ...st, campaign: { ...p, trophies: [15, 15, 0, 20, '5', 5] } }), p)
}

function verifyClash(before, q, pc, b) {
  const { player: a, enemy: e, intent: ec } = before
  const { player: x, enemy: y } = q
  turns++
  for (const side of ['player', 'enemy']) {
    for (const k of ['hp', 'shield', 'charge']) assert.equal(b[side][k], q[side][k])
    if (b.version >= 2) assert.equal(b[side].energy, q[side].energy)
    else assert.ok(!('energy' in b[side]))
  }
  if (b.version !== 3) {
    assert.ok(!('overkill' in b || 'overkill' in x || 'overkill' in y))
    return
  }
  if (b.stageId === 30) {
    for (const [side, card, result, last] of [['player', pc, x, e.last], ['enemy', ec, y, a.last]]) {
      const s = before[side]
      const follow = last === card.element
      const earn = s.last && s.last !== card.element ? 2 : 1
      const after = Math.min(3, (result.spent ? 0 : s.energy) + earn)
      assert.equal(result.energy, follow ? 3 : after)
      if (follow && result.spent) loops.add(side)
    }
  }
  if (b.stageId === 20) {
    // 出牌前已有的盾也参与互换，反伤仍取原主的上限。
    function total(s, card, result) {
      const link = s.last && s.last !== card.element
      const boost = result.power ? result.power + 1 : 0
      let amount = s.shield + card.shield
      if (card.element === '光') amount += boost + (link ? 3 : 0)
      if (card.element === '水') {
        const excess = card.heal + (link ? 3 : 0) + boost - result.heal
        amount += card.venue === 32 ? excess : Math.min(boost, excess)
      }
      return amount
    }
    const mine = total(a, pc, x), theirs = total(e, ec, y)
    const same = pc.element === ec.element
    if (same && mine !== theirs) exchanges++
    assert.equal(x.shield + x.blocked, same ? theirs : mine)
    assert.equal(y.shield + y.blocked, same ? mine : theirs)
    assert.equal(x.reflect, (pc.reflect || 0) + (pc.element === '光' ? x.power : 0))
    assert.equal(y.reflect, (ec.reflect || 0) + (ec.element === '光' ? y.power : 0) + 2)
  }
  const player = Math.max(0, x.damage - e.hp - y.heal), enemy = Math.max(0, y.damage - a.hp - x.heal)
  assert.equal(x.overkill, player)
  assert.equal(y.overkill, enemy)
  if (x.hp || y.hp) return assert.ok(!('overkill' in b))
  const margin = x.shield - y.shield || player - enemy
  assert.deepEqual(b.overkill, { player, enemy })
  assert.deepEqual(C.view(b).overkill, b.overkill)
  assert.equal(b.roundWinner, margin >= 0 ? 'player' : 'enemy')
  assert.equal(b.reason, x.shield !== y.shield ? '护盾领先' : margin ? '溢伤领先' : '同分我方胜')
}
function step(st, action) {
  const b = st.campaign.battle, restored = checkpoint(st).battle
  const v = C.view(b)
  assert.deepEqual(C.view(restored), v)
  assert.deepEqual(C.hint(restored), C.hint(b))
  const q = action.type === 'play' ? C.preview(b, action.index, action.boost) : null
  if (q) assert.deepEqual(C.preview(restored, action.index, action.boost), q)
  const events = C.act(b, action)
  assert.ok(events.length)
  assert.deepEqual(C.act(restored, action), events)
  assert.deepEqual(restored, b)
  if (q) {
    assert.deepEqual(events[0].preview, q)
    verifyClash(v, q, v.hand[action.index], b)
    if (b.overkill) {
      const key = b.player.shield !== b.enemy.shield ? 'shield' :
        b.overkill.player === b.overkill.enemy ? 'tie' : b.roundWinner
      if (!doubles.has(key)) doubles.set(key, clone(st))
    }
  } else {
    assert.ok(!('overkill' in b))
    for (const side of ['player', 'enemy']) assert.equal(b[side].energy, v[side].energy)
  }
}

// 每局在结算前另存，再从两份独立副本各结算一次，验证恢复不会提前发奖。
function complete(st, concede = false) {
  const p = st.campaign, b = p.battle, id = b.stageId
  const cleared = p.cleared, prior = [...p.trophies || []], trim = p.trim
  assert.equal(C.finish(p), null)
  for (let i = 0; b.phase !== 'done'; i++) {
    assert.ok(i < 17)
    step(st, concede && b.phase === 'play' ? { type: 'pass' } : C.hint(b))
  }
  const loaded = checkpoint(st), old = clone(b)
  assert.deepEqual(p.trophies || [], prior)
  const result = C.finish(p)
  assert.deepEqual(C.finish(loaded), result)
  assert.deepEqual(loaded, p)
  const won = old.winner === 'player', awarded = old.version === 3 && won && !prior.includes(id)
  assert.equal(result.win, won)
  const first = won && id === cleared + 1
  assert.equal(result.tickets, first ? 3 : won ? 1 : 0)
  assert.equal(result.first, first)
  assert.equal(!!result.master, old.version === 3)
  assert.equal(result.trophy, awarded ? id : undefined)
  assert.deepEqual(p.trophies || [], awarded ? [...prior, id] : prior)
  assert.equal(p.trim, trim)
  assert.equal(p.cleared, first ? id : cleared)
  assert.equal(p.battle, null)
  assert.equal(p.sequence, (old.sequence || 0) + 1)
  assert.equal(C.finish(p), null)
  const stale = { ...p, battle: old }
  assert.equal(C.finish(stale), null)
  checkpoint(st)
  battles++
  return won
}

// 旧残局、普通首领在升级之后保持原版规则。早期存档的三处序号信息都可以缺失。
for (const version of [1, 2]) {
  const st = profile(), p = st.campaign
  const b = version === 1 ? C.start(p, 30, p.team, p.deck, st.pool.owned, 91, level, st) : C.challenge(st, 30, level, 91)
  assert.equal(b.version, version)
  invalid(st, (_, b) => { b.master = true })
  invalid(st, (_, b) => { b.overkill = { player: 1, enemy: 0 } })
  if (version === 1) {
    delete p.sequence
    delete b.sequence
    delete b.startCleared
    const old = A.read(A.pack(st)).state
    assert.deepEqual(old, st)
    st.campaign = normalize(old)
    assert.equal(st.campaign.sequence, 0)
    invalid(st, (_, b) => { b.player.energy = 0 })
  } else {
    invalid(st, (_, b) => { delete b.player.energy })
    invalid(st, (_, b) => { b.version = 3; b.master = true })
  }
  complete(st)
  assert.equal(st.campaign.trophies, undefined)
  assert.equal(C.wearTrim(st.campaign, 30), false)
}

// 不固定胜负或某一拍的敌牌。每个首领轮换合法编队，满足覆盖条件即可停止。
const st = profile(), p = st.campaign
const other = clone(st)
delete other.campaign
const order = [30, 20, 10, 25, 5, 15]
const crews = [[1, 2], [3, 4], [2, 5], [6, 7], [4, 8], [1, 5], [2, 8], [3, 7]]
for (const id of order) {
  assert.equal(C.wearTrim(p, id), false)
  C.challenge(st, id, level, 0, true)
  assert.equal(complete(st, true), false)
  assert.equal(C.wearTrim(p, id), false)
  let awarded = false
  for (let n = 0; n < 48; ++n) {
    p.team = crews[n % crews.length].slice()
    p.deck = ['nova', 'oath', 'glass', 'dawn'][n % 4]
    for (const hero of p.team) if (hero <= 3) assert.ok(C.equip(st, hero, n % 2 ? 'vow' : 'echo'))
    if (n % 3 === 1) assert.ok(C.equipReserve(st, p.team.includes(7) ? 5 : 7))
    else assert.ok(C.equipRelic(st, n % 3 ? 32 : 0))
    const seed = Math.imul(n + 1, 0x9e3779b9) >>> 0
    const b = C.challenge(st, id, level, seed, true)
    assert.equal(b.master, true)
    assert.equal(C.wearTrim(p, 0), false)
    assert.equal(C.wearTrim(p, id), false)
    assert.equal(C.challenge(st, id, level, seed, false), null)
    const opening = clone(b)
    if (complete(st) && !awarded) {
      awarded = true
      assert.ok(C.wearTrim(p, id))
      assert.equal(checkpoint(st).trim, id)
      // 牌框不左右牌序、意图或结算。再次击败仍可得信，只授予一枚奖章。
      const replay = C.challenge(st, id, level, seed, true)
      assert.deepEqual(replay, { ...opening, sequence: p.sequence })
      assert.ok(complete(st))
    }
    const special = id === 30 ? loops.size === 2 : id === 20 ? exchanges > 0 : id === order.at(-1) ? doubles.size === 4 : true
    if (n >= 11 && awarded && special) break
  }
  assert.ok(awarded, '第 ' + id + ' 关未覆盖传奇首胜')
}
assert.deepEqual(p.trophies, order)
assert.ok(C.wearTrim(p, 20))
assert.equal(C.challenge(st, 20, level, 0).version, 2)
complete(st)
assert.deepEqual(p.trophies, order)
assert.equal(p.trim, 20)
for (const id of [0, ...bosses, 0]) {
  assert.ok(C.wearTrim(p, id))
  assert.equal(checkpoint(st).trim, id || undefined)
}
assert.deepEqual(loops, new Set(['player', 'enemy']))
assert.deepEqual(st, { ...other, campaign: p })
assert.ok(exchanges > 0)
assert.deepEqual(new Set(doubles.keys()), new Set(['shield', 'tie', 'player', 'enemy']))

for (const [kind, saved] of doubles) {
  const original = checkpoint(saved).battle
  invalid(saved, (_, b) => { delete b.overkill })
  invalid(saved, (_, b) => { b.overkill.extra = 0 })
  invalid(saved, (_, b) => { b.reason = '生命归零' })
  invalid(saved, (_, b) => { b.version = 2; delete b.master })
  for (const value of [null, 0.5, -1, 61, '1', undefined]) invalid(saved, (_, b) => { b.overkill.player = value })
  if (kind === 'player' || kind === 'enemy') invalid(saved, (_, b) => {
    b.overkill = { player: b.overkill.enemy, enemy: b.overkill.player }
  })
  if (original.phase === 'round') {
    step(saved, { type: 'next' })
    assert.ok(!('overkill' in checkpoint(saved).battle))
  }
}
console.log('传奇存档回归通过 ·', battles, '场', turns, '拍', checkpoints, '个存读断点，拒绝', rejected, '份异常档案')
console.log('六枚牌框、旧版兼容、双方满能回环、四种双归零判定及', exchanges, '次不等额护盾互换均通过')
