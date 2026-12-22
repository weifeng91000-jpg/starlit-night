// node test-draft.mjs · 正式打包的争牌流程，账号仅存在内存。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('summon.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const name of ['archive', 'campaign', 'summon']) await import(new URL(name + '.js', game))
const { Archive: A, Campaign: C, Pool } = window
delete globalThis.window
const L = C.league, R = C.rival, clone = structuredClone
const ids = cards => cards.map(c => c.id)
const captains = [1, 2, 3, 4, 5, 6, 7, 8]
const team = [2, 3]
const skills = pair => pair.flatMap(id => C.heroCards(id, {}))
const stats = { paths: 0, picks: 0, saves: 0, moves: 0, frames: 0, replies: 0, rejected: 0 }
function profile() {
  return A.read(
    JSON.stringify({
      v: 2,
      pool: { ...Pool.initial(), owned: [1, 2, 3, 4, 7], tickets: 9 },
      campaign: { ...C.initial(), cleared: 5 },
      trained: { 7: 1 },
      xp: { 1: 188, 2: 199, 3: 200, 4: 300 },
      bonds: { 1: 5, 2: 7 },
    })
  ).state
}
// 用真实切磋战绩解锁，保留旧存档结构直到争牌首胜。
function unlock(s, id) {
  for (let i = 0; i < 30; i++) {
    const r = L.begin(s, id, 'spar', 100 * id + i, { team, deck: 'dawn' })
    while (r.battle.phase !== 'done') {
      assert.ok(R.act(r, C.hint(r.battle)).length)
      L.record(s, r)
    }
    if (r.battle.winner === 'player') return
  }
  assert.fail('切磋未能解锁 ' + id)
}
function reload(s) {
  const before = clone(s)
  const { state, warnings } = A.read(A.pack(s))
  assert.deepEqual(warnings, [])
  assert.deepEqual(s, before)
  state.campaign = C.normalize(state.campaign, state.pool.owned, state)
  assert.deepEqual(state, before)
  stats.saves++
  return state
}
function rejected(s, tryAction) {
  const before = clone(s)
  assert.equal(tryAction(), null)
  assert.deepEqual(s, before)
  stats.rejected++
}
function invalid(s, edit) {
  const bad = clone(s)
  edit(bad.duels)
  const json = JSON.stringify(bad), label = String(edit) + ' ' + JSON.stringify(bad.duels)
  assert.equal(L.valid(bad), false, label)
  assert.throws(() => A.read(json), /[\u4e00-\u9fff]/, label)
  assert.throws(() => A.pack(bad), /[\u4e00-\u9fff]/, label)
  assert.equal(JSON.stringify(bad), json)
  stats.rejected++
}

const pool = C.decks.flatMap(d => d.cards)
assert.equal(new Set(ids(pool)).size, 28)
assert.ok(pool.every(c => !c.hero && c.kind === '战术'))
assert.deepEqual(R.list('draft').map(f => f.captain), captains)
for (const f of R.list('draft')) {
  assert.deepEqual(f.team, R.stage(f.id, 'crown').team)
  assert.deepEqual(f.cards, skills(f.team))
  assert.ok(!f.tactics && !f.mix)
}
const root = reload(profile())
assert.equal(L.eligible(root, 1, 'draft'), false)
rejected(root, () => L.seat(root, 1, team, 2, 3))
unlock(root, 1)
assert.ok(!('draft' in root.duels))
assert.ok(L.eligible(root, 1, 'draft'))
assert.ok(!L.eligible(root, 1, 'crown'))
assert.ok(!L.eligible(root, 2, 'draft'))
assert.ok(!R.open(root, 1, 'draft', 2))
rejected(root, () => L.begin(root, 1, 'draft', 2))
rejected(root, () => L.seat(root, 2, team, 2, 3))
rejected(root, () => L.seat(root, 1, team, -1, 3))
for (const pair of [[1, 1], [1, 8], ['1', 3], [1], null])
  rejected(root, () => L.seat(root, 1, pair, 2, 3))
for (const source of [2 ** 32, '3', undefined, 3.1])
  rejected(root, () => L.seat(root, 1, team, 2, source))

// 以每次到达时的公开牌面构造期望值。座次轮换，票上每对编号始终为我方、对手。
function draft(s, id, seed, source, pair = team, checks = false) {
  const mine = skills(pair),
    theirs = skills(R.stage(id + 30, 'draft').team)
  const chosen = pair.slice(),
    history = [],
    dealt = new Set()
  let q = L.seat(s, id, chosen, seed, source),
    picks = ''
  chosen.reverse()
  assert.ok(q)
  const first = q.first
  const initial = {
    version: 1,
    captain: id,
    tier: 'draft',
    team: pair,
    deck: 'dawn',
    cleared: s.campaign.cleared,
    pool: source,
    seed: seed === s.duels.last.seed ? (seed + 1) >>> 0 : seed,
    log: '',
  }
  for (let round = 1; round <= 4; round++) {
    const { offer, taken } = q
    for (const key of ['pool', 'seed', 'picks', 'selection']) assert.ok(!(key in q))
    assert.equal(q.round, round)
    assert.equal(q.first, round % 2 ? first : !first)
    assert.equal(offer.length, 3)
    assert.ok(q.first ? taken === -1 : [0, 1, 2].includes(taken))
    assert.deepEqual(q.history, history)
    assert.deepEqual(q.player, mine)
    assert.deepEqual(q.enemy, q.first ? theirs : [...theirs, offer[taken]])
    assert.deepEqual(s.duels.picking, { ...initial, picks })
    assert.equal(L.resume(s), null)
    assert.equal(R.restore(s, s.duels.picking), null)
    for (const c of offer) {
      assert.ok(pool.some(x => x.id === c.id) && !dealt.has(c.id))
      dealt.add(c.id)
    }
    if (checks) {
      s = reload(s)
      assert.deepEqual(L.current(s), q)
      rejected(s, () => L.enter(s))
      rejected(s, () => L.begin(s, id, 'spar', 0))
      rejected(s, () => L.seat(s, id, pair, 0, 0))
      for (const bad of [-1, 3, 1.4, '1', null, undefined, taken]) rejected(s, () => L.select(s, round, bad))
      rejected(s, () => L.select(s, round - 1, 0))
      rejected(s, () => L.select(s, round + 1, 0))
    }
    const i = Number(taken === 0)
    q = L.select(s, round, i)
    const reply = Number(s.duels.picking.picks.at(-1))
    assert.ok([0, 1, 2].includes(reply) && reply !== i)
    if (taken >= 0) assert.equal(reply, taken)
    history.push({ first: round % 2 ? first : !first, own: offer[i], foe: offer[reply], out: offer[3 - i - reply] })
    mine.push(offer[i])
    theirs.push(offer[reply])
    picks += String(i) + reply
    stats.picks++
  }
  assert.equal(dealt.size, 12)
  assert.deepEqual(q.history, history)
  assert.deepEqual(q.offer, [])
  assert.deepEqual(q.selection, { player: ids(mine.slice(10)), enemy: ids(theirs.slice(10)) })
  assert.deepEqual([q.player, q.enemy], [mine, theirs])
  assert.deepEqual(s.duels.picking, { ...initial, picks })
  if (checks) {
    s = reload(s)
    rejected(s, () => L.select(s, 4, 0))
    assert.deepEqual(L.current(s), q)
  }
  return { s, q }
}
function enter({ s, q }) {
  const t = clone(s.duels.picking), r = L.enter(s), b = r.battle, v = C.view(b)
  assert.equal(b.version, 5)
  assert.equal(b.tier, 'draft')
  assert.equal(v.stage.id, t.captain + 30)
  assert.deepEqual(v.selection, q.selection)
  assert.deepEqual(v.stage.cards, q.enemy)
  assert.deepEqual(v.stage.elements, [...new Set(q.enemy.map(c => c.element))])
  assert.equal(v.stage.tier, 'draft')
  assert.deepEqual(ids(C.deckCards(b.deck, b)), q.selection.player)
  assert.deepEqual(ids(C.deckCards(v.deck, v)), q.selection.player)
  assert.deepEqual(C.deckCards(v.deck, { ...v, selection: undefined }), [])
  assert.deepEqual([v.player.shield, v.enemy.shield, v.player.energy, v.enemy.energy, b.bonus], [0, 0, 0, 0, 0])
  for (const key of ['team', 'deck']) assert.deepEqual(b[key], t[key])
  for (const key of ['tactics', 'duet', 'mix', 'reserve', 'relic']) assert.ok(!(key in b))
  for (const side of ['player', 'enemy']) {
    const x = b[side]
    assert.deepEqual(x.hand.concat(x.pile).sort(), ids(q[side]).sort())
    assert.ok(!('pile' in v[side]) && !('hand' in v[side]))
  }
  assert.ok(!('picking' in s.duels))
  assert.deepEqual(s.duels.active, t)
  assert.deepEqual(R.save(r), t)
  assert.equal(L.current(s), null)
  assert.equal(L.enter(s), null)
  assert.equal(L.seat(s, t.captain, t.team, 1, 1), null)
  assert.equal(L.select(s, 4, 0), null)
  assert.deepEqual(L.resume(s), r)
  return { s, r, q }
}

// 两组种子各自首轮候选相同、后续牌池不同。验证两种座次下，对手只依据当时可见信息取牌。
for (const [a, b] of [
  [314, 687],
  [249, 379],
]) {
  const opener = n => {
    const s = clone(root),
      q = L.seat(s, 1, team, n, n)
    const next = L.select(s, 1, Number(q.taken === 0))
    return { q, picks: s.duels.picking.picks, future: ids(next.offer) }
  }
  const x = opener(a),
    y = opener(b)
  assert.deepEqual(x.q, y.q)
  assert.equal(x.picks, y.picks)
  assert.notDeepEqual(x.future, y.future)
}
// 重放逐拍计算，收尾预演只扣除已经公开的牌。应覆盖对手争得的牌。
function replay(s, completed, expected) {
  const old = clone(s), run = R.restore(s, s.duels.last)
  assert.deepEqual(run, completed)
  const b = run.battle, frames = C.review(b)
  assert.equal(frames.length, expected.length)
  const available = ids(C.view(b).stage.cards)
  for (const [i, f] of frames.entries()) {
    assert.equal(f.tier, 'draft')
    assert.equal(f.stageId, b.stageId)
    assert.deepEqual(f.selection, b.selection)
    assert.deepEqual(C.rehearse(f, f.index, f.boost), expected[i])
    assert.ok(available.includes(f.intent.id))
    available.splice(available.indexOf(f.intent.id), 1)
    if (f.turn === 3 && !expected[i].winner) {
      const prefix = frames.slice(0, i + 1)
      const table = C.closeTable(prefix, i, f.index, f.boost)
      assert.deepEqual(ids(table.replies), available)
      assert.deepEqual(C.closeTable(frames, i, f.index, f.boost), table)
      stats.replies++
    }
    stats.frames++
  }
  assert.deepEqual(R.act(run, { type: 'next' }), [])
  assert.equal(L.record(s, run), null)
  assert.equal(C.finish({ ...s.campaign, battle: b }), null)
  assert.deepEqual(s, old)
  return frames
}
function settled(s, t, win) {
  const d = s.duels, first = win && !d.draft?.includes(t.captain)
  const xp = win ? (first ? 30 : 12) : 0, tickets = +first, bond = +first
  d.played++
  d.wins += +win
  d.last = t
  delete d.active
  if (first) (d.draft ??= []).push(t.captain)
  s.pool.tickets += tickets
  for (const id of t.team) {
    if (xp) s.xp[id] = (s.xp[id] || 0) + xp
    if (bond) s.bonds[id] = (s.bonds[id] || 0) + bond
  }
  return { win, first, xp, tickets, bond }
}
function complete(ctx, policy = 'hint', each = false) {
  let { s, r } = ctx
  const previews = []
  while (r.battle.phase !== 'done') {
    const b = r.battle, old = s.duels.active, expected = clone(s)
    const a = b.phase === 'round' ? { type: 'next' } :
      policy === 'pass' ? { type: 'pass' } : policy === 'first' ? { type: 'play', index: 0 } : C.hint(b)
    const preview = a.type === 'play' ? C.preview(b, a.index, a.boost) : null
    const events = R.act(r, a)
    assert.ok(events.length)
    if (preview) {
      assert.deepEqual(events[0].preview, preview)
      previews.push(preview)
    }
    const t = R.save(r)
    assert.ok(t.log.startsWith(old.log) && t.log.length === old.log.length + 1 && t.log.length <= R.limit)
    const done = b.phase === 'done', stale = done ? L.resume(s) : null
    // 调用方误改自己持有的临时票据，原模式、奖励与出战者仍以开局记录为准。
    if (policy === 'receipt')
      Object.assign(r.ticket, { tier: 'crown', team: [1, 4], captain: 2, pool: 0, picks: '00000000' })
    const receipt = L.record(s, r)
    if (policy === 'receipt') Object.assign(r.ticket, t)
    if (done) {
      assert.deepEqual(receipt, settled(expected, t, b.winner === 'player'))
      assert.deepEqual(receipt, L.prize('draft', receipt.win, receipt.first))
      assert.ok(R.act(stale, a).length)
      rejected(s, () => L.record(s, stale))
    } else {
      expected.duels.active = t
      assert.equal(receipt, null)
    }
    assert.deepEqual(s, expected)
    rejected(s, () => L.record(s, r))
    stats.moves++
    if (each || done) {
      s = reload(s)
      rejected(s, () => L.record(s, r))
      const live = L.resume(s)
      if (done) {
        assert.equal(live, null)
        return { s, receipt, frames: replay(s, r, previews) }
      }
      assert.deepEqual(live, r)
      r = live
    }
  }
  assert.fail('对局没有结算')
}

// 选牌各阶段撤回均无成本，已结算的旧局仍可查看。存读、换牌及旧挂载回调彼此隔离。
for (let n = 0; n <= 4; n++) {
  let s = clone(root),
    q = L.seat(s, 1, team, 0, 0)
  for (let j = 0; j < n; j++) q = L.select(s, q.round, Number(q.taken === 0))
  s = reload(s)
  assert.equal(L.abort(s), true)
  assert.equal(L.abort(s), false)
  assert.deepEqual(reload(s), root)
}
{
  const { s, r } = enter(draft(clone(root), 1, 4, 7))
  const before = clone(r)
  for (const cmd of [
    null,
    { type: 'next' },
    { type: 'play', index: 6 },
    { type: 'play', index: 0, boost: true },
    { type: 'swap', index: 0, boost: false },
    { type: 'play', index: '0' },
  ])
    assert.deepEqual(R.act(r, cmd), [])
  assert.deepEqual(r, before)
  const detached = R.restore(s, s.duels.active)
  assert.ok(R.act(detached, { type: 'pass' }).length)
  rejected(s, () => L.record(s, detached))
  const other = L.resume(s)
  assert.ok(R.act(r, { type: 'swap', index: 5 }).length)
  assert.deepEqual(R.act(r, { type: 'swap', index: 1 }), [])
  assert.equal(L.record(s, r), null)
  assert.equal(s.duels.active.log, 'f')
  assert.deepEqual(L.resume(reload(s)), r)
  assert.ok(R.act(other, { type: 'pass' }).length)
  rejected(s, () => L.record(s, other))
  assert.ok(L.abort(s))
  assert.deepEqual(s, root)
  const reopened = enter(draft(s, 1, 4, 7))
  rejected(s, () => L.record(s, r))
  assert.equal(reopened.r.ticket.log, '')
  const loss = complete(reopened, 'pass', true)
  assert.equal(loss.receipt.win, false)
  assert.equal(loss.s.duels.last.log, '-+-')
  assert.ok(!loss.s.duels.draft)
}
const loss = complete(enter(draft(clone(root), 1, 44, 132)), 'first')
assert.equal(loss.receipt.win, false)
const plan = C.closingReview(loss.frames)
assert.ok(plan?.kind === 'closing')
const close = C.closeTable(loss.frames, plan.position, plan.index, plan.boost)
const finisher = ids(close.hand).indexOf(plan.closing.id)
assert.ok(finisher >= 0 && close.replies.length > 0)
for (const intent of close.replies) {
  const r = C.rehearse({ ...close, intent }, finisher, plan.closing.boost)
  assert.equal(r.winner, 'player')
}

// 此局前三拍对手只用技能，十张基础牌也能解释已出牌，但收尾仍须包含另外四张。
{
  const t = { ...loss.s.duels.last, pool: 19, seed: 19, picks: '02020102', log: '15C' }
  const frames = C.review(R.restore(root, t).battle), f = frames[2]
  const table = C.closeTable(frames, 2, f.index, f.boost)
  assert.equal(table.replies.length, 11)
  assert.deepEqual(ids(table.replies.slice(-4)), f.selection.enemy)
  for (const selection of [undefined, {}, { enemy: null }, { enemy: [] }, { enemy: Array(4).fill('dawn0') }]) {
    const missing = rows => rows.map(row => ({ ...row, selection }))
    assert.equal(C.closeTable(missing(frames), 2, f.index, f.boost), null)
    assert.equal(C.closingReview(missing(loss.frames)), null)
    if (selection) assert.equal(R.stage(f.stageId, 'draft', selection), undefined)
  }
}

// 开局队伍和牌池只取本次选择。临时票据的显示改动不会变成冠军账单。
const proof = complete(enter(draft(clone(root), 1, 2, 3, team, true)), 'receipt', true)
assert.deepEqual(proof.receipt, { win: true, first: true, xp: 30, tickets: 1, bond: 1 })
assert.equal(proof.s.duels.last.picks, '02010101')
assert.deepEqual(proof.s.duels.draft, [1])
{
  const s = clone(proof.s), last = s.duels.last, q = R.table(s, last).table
  const sample = draft(s, last.captain, last.seed, last.pool, last.team)
  assert.equal(s.duels.picking.seed, last.seed + 1)
  assert.deepEqual(sample.q, q)
  assert.deepEqual(R.table(s, last).table, q)
  assert.ok(L.abort(s))
  assert.deepEqual(s, proof.s)
  // 同池允许改选。轮次和候选相同，上一盘的双方牌表与战报仍能还原。
  const alt = L.seat(s, 1, team, 9, last.pool)
  const revised = L.select(s, 1, alt.taken === 2 ? 1 : 2)
  assert.notEqual(revised.history[0].own.id, q.history[0].own.id)
  assert.deepEqual(R.table(s, last).table, q)
  assert.deepEqual(C.review(R.restore(s, last).battle), proof.frames)
  assert.ok(L.abort(s))
  const max = 0xffffffff
  const ended = complete(enter(draft(s, 1, max, max)), 'pass').s
  const next = draft(ended, 1, max, max)
  assert.equal(next.s.duels.picking.seed, 0)
  assert.deepEqual(next.q, R.table(ended, ended.duels.last).table)
  assert.ok(L.abort(ended))
}
// 选牌、已备战、战斗中与上局胜利四个时间点，存入坏记录应拒绝而非回退成切磋或晨星。
const choosing = clone(root)
const offer = L.seat(choosing, 1, team, 2, 3)
L.select(choosing, 1, Number(offer.taken === 0))
const ready = draft(clone(root), 1, 2, 3).s
const active = clone(ready)
const started = L.enter(active)
R.act(started, { type: 'swap', index: 0 })
L.record(active, started)
for (const [s, key] of [
  [choosing, 'picking'],
  [ready, 'picking'],
  [active, 'active'],
  [proof.s, 'last'],
]) {
  const t = s.duels[key],
    raw = JSON.stringify(s)
  assert.deepEqual(A.read(raw).state, s)
  const packed = JSON.parse(A.pack(s))
  packed.state.duels[key].pool ^= 1
  assert.throws(() => A.read(JSON.stringify(packed)), /[\u4e00-\u9fff]/)
  const altered = String(3 - Number(t.picks[0]) - Number(t.picks[1]))
  for (const change of [
    { version: 2 }, { captain: 2 }, { tier: 'spar' }, { deck: 'tide' }, { seed: 1.1 }, { cleared: 4 },
    { team: [1, 1] }, { team: [1, 8] }, { team: ['1', 2] }, { mix: [] }, { tactics: { 2: 'echo' } },
    { reserve: 7 }, { relic: 32 }, { duet: 23 }, { selection: {} },
    { pool: null }, { pool: -1 }, { pool: 2 ** 32 }, { pool: '3' },
    { picks: 0 }, { picks: '0' }, { picks: '0000000000' }, { picks: '01a2' }, { picks: '00' },
    { picks: t.picks[0] + altered + t.picks.slice(2) },
  ]) invalid(s, d => Object.assign(d[key], change))
  for (const field of ['picks', 'pool', 'team', 'captain', 'log', 'seed']) invalid(s, d => delete d[key][field])
}
for (const edit of [
  d => (d.picking.log = '1'),
  d => (d.picking.seed = d.last.seed),
  d => (d.picking = null),
  d => (d.active = active.duels.active),
  d => (d.last.pool = 3),
  d => (d.last.picks = '01'),
])
  invalid(choosing, edit)
for (const log of ['A', 'aa', '+', '-+-', '-+-1', '1'.repeat(R.limit + 1)])
  invalid(active, d => (d.active.log = log))
for (const picks of ['', '02', '020101']) {
  invalid(active, d => (d.active.picks = picks))
  invalid(proof.s, d => (d.last.picks = picks))
}
for (const edit of [
  d => (d.draft = [1, 1]),
  d => (d.draft = [2]),
  d => (d.draft = ['1']),
  d => (d.draft = null),
  d => delete d.draft,
  d => (d.last.log += '+'),
  d => (d.last.log = d.last.log.slice(0, -1)),
  d => (d.last.log = ''),
])
  invalid(proof.s, edit)

// 选牌途中继续推进主线并存读。驻留的远征和巡夜独立原样保留。
{
  const s = clone(root),
    p = s.campaign,
    W = C.watchbook,
    P = C.relay,
    level = id => 1 + Math.floor(((s.xp[id] || 0) + 30 * (s.pool.copies[id] || 0)) / 100)
  const x = L.seat(s, 1, [3, 4], 7, 19)
  const q = L.select(s, 1, Number(x.taken === 0))
  p.cleared = 30
  assert.ok(C.equipReserve(s, 7))
  assert.ok(C.equipDeck(p, 'glass', C.weave.make('glass', 0, 'wing', 2, 30)))
  assert.ok(C.equip(s, 3, 'echo'))
  const patrol = W.begin(s, level, 71)
  assert.ok(P.pick(patrol, 0))
  assert.equal(W.record(s, patrol), null)
  const b = C.challenge(s, 20, level, 91, true)
  assert.ok(C.act(b, C.hint(b)).length)
  const copy = reload(s)
  let current = L.current(copy)
  assert.deepEqual(current, q)
  while (!current.selection) current = L.select(copy, current.round, Number(current.taken === 0))
  const ctx = enter({ s: copy, q: current })
  assert.equal(ctx.r.ticket.cleared, 5)
  const done = complete(ctx).s
  assert.deepEqual(done.campaign, s.campaign)
  assert.deepEqual(done.patrol, s.patrol)
  assert.deepEqual(P.save(W.resume(done, level)), P.save(patrol))
}
// 八位对手都需要先赢对应切磋，首胜仅按争牌计，复胜只领经验。
const all = clone(root)
for (const id of captains.slice(1)) unlock(all, id)
// 每位队长各取一组我先、一组敌先的固定池。每池 3×2×3×2=36 条取法，含原第三格。
const covered = new Set()
function branches(ticket, q) {
  if (q.selection) {
    assert.deepEqual(R.restore(all, ticket).battle.selection, q.selection)
    stats.paths++
    return 1
  }
  let count = 0
  for (const [i, card] of q.offer.entries()) {
    covered.add(card.id)
    const next = R.table(all, ticket, i)
    if (i === q.taken) {
      assert.equal(next, null)
      continue
    }
    const j = +next.picks.at(-1)
    assert.ok(j !== i && (q.first || j === q.taken))
    assert.equal(next.picks, ticket.picks + i + j)
    const wrong = { ...ticket, picks: ticket.picks + i + (3 - i - j) }
    assert.equal(R.table(all, wrong), null)
    assert.equal(next.table.history.at(-1).own.id, card.id)
    count += branches({ ...ticket, picks: next.picks }, next.table)
  }
  return count
}
const sources = [[16, 18], [35, 36], [48, 52], [64, 65], [81, 87], [96, 101], [113, 114], [128, 130]]
for (const id of captains)
  for (const [lead, source] of sources[id - 1].entries()) {
    const s = clone(all),
      q = L.seat(s, id, team, 73, source)
    assert.equal(q.first, !lead)
    assert.equal(branches(s.duels.picking, q), 36)
  }
assert.equal(covered.size, 28)
let account = reload(all)
for (const id of captains) {
  const pair = [
    [1, 2],
    [1, 3],
    [2, 3],
    [3, 4],
    [2, 7],
  ][id % 5]
  for (let n = 0; n < 32; n++) {
    const ctx = enter(draft(account, id, id * 61 + n, id * 13 + n, pair, n === 0))
    if (!n) {
      // 暗牌与牌堆互换一张，公开已打牌不变，对手决策不应改变。
      const a = clone(ctx.r.battle),
        b = clone(a),
        { hand, pile } = b.player
      ;[hand[2], pile[0]] = [pile[0], hand[2]]
      for (const copy of [a, b]) C.act(copy, { type: 'play', index: 0 })
      assert.deepEqual(a.enemy, b.enemy)
      assert.equal(a.intent, b.intent)
    }
    const { s, receipt } = complete(ctx)
    account = s
    if (receipt.win) {
      assert.ok(receipt.first)
      break
    }
  }
  assert.deepEqual(account.duels.draft, captains.slice(0, id))
}
assert.equal(account.pool.tickets - all.pool.tickets, 8)
assert.equal(account.duels.wins - all.duels.wins, 8)
assert.deepEqual(account.duels.crown, [])
for (let i = 0; i < 32; i++) {
  const { s, receipt } = complete(enter(draft(account, 1, 1000 + i, 3)))
  account = s
  if (receipt.win) {
    assert.deepEqual(receipt, { win: true, first: false, xp: 12, tickets: 0, bond: 0 })
    break
  }
}
assert.equal(account.duels.wins - all.duels.wins, 9)
assert.equal(account.pool.tickets - all.pool.tickets, 8)
assert.deepEqual(account.campaign, all.campaign)
console.log('争牌通过 · 8 位队长首胜、复赛、双方取牌、恢复、退场、逐拍与收尾复盘、旧存档隔离', stats)
