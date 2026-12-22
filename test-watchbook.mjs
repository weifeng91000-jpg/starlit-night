// node test-watchbook.mjs · 每个巡夜动作立即记账，再从正式导出文件恢复。全程使用内存进度。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('summon.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const file of ['archive.js', 'campaign.js', 'summon.js']) await import(new URL(file, game))
const { Archive: A, Campaign: C, Pool } = window
delete globalThis.window
const W = C.watchbook, R = C.relay
const clone = structuredClone
const lamps = Object.keys(R.lights)
assert.equal(lamps.length, 8)
const blank = () => ({ version: 1, nights: 0, defended: 0, perfect: 0, lamps: [] })
const levels = st => id => 1 + Math.floor(((st.xp[id] || 0) + 30 * (st.pool.copies[id] || 0)) / 100)
const results = new Set(), phases = new Set()
let saved = 0, moves = 0, films = 0, blocked = 0, bonuses = 0
let unclaimed
function profile(cleared = 30) {
  return A.read(JSON.stringify({
    v: 2, pool: { ...Pool.initial(), owned: [1, 2, 3, 4, 7], tickets: 9 },
    campaign: { ...C.initial(), cleared }, trained: { 7: 1 },
    xp: { 1: 188, 2: 200, 3: 200, 4: 200, 7: 230 }, bonds: { 1: 14, 2: 36 },
    endings: { 33: { id: 2, last: 33, venue: 32, page: 35, support: 1, flags: {}, picked: {} } },
    battles: { 2: true }, dawns: { 2: true }, cinema: [2], puzzles: [1], logbook: [31, 41],
  })).state
}
function restore(st) {
  const raw = JSON.stringify(st)
  const { state, warnings } = A.read(A.pack(st))
  assert.equal(JSON.stringify(st), raw)
  assert.deepEqual(warnings, [])
  state.campaign = C.normalize(state.campaign, state.pool.owned, state)
  assert.deepEqual(state, st)
  saved++
  return state
}
function ignored(st, run, operate) {
  const before = clone(st)
  operate?.()
  assert.equal(W.record(st, run), null)
  assert.deepEqual(st, before)
}
function start(st, seed) {
  const expected = clone(st), run = W.begin(st, levels(st), seed)
  assert.ok(run)
  expected.patrol ??= blank()
  expected.patrol.active = R.save(run)
  assert.deepEqual(st, expected)
  assert.equal(W.begin(st, levels(st), seed + 1), null)
  assert.deepEqual(st, expected)
  const ctx = { st, run, clashes: [], receipt: null }
  reload(ctx)
  return ctx
}
function reload(ctx) {
  const { run } = ctx
  phases.add(run.phase)
  const st = ctx.st = restore(ctx.st)
  const active = W.resume(st, levels(st))
  if (run.phase === 'done') {
    assert.equal(active, null)
    assert.ok(!('active' in st.patrol))
    assert.deepEqual(st.patrol.last, R.save(run))
    return
  }
  assert.ok(active)
  assert.deepEqual(R.save(active), R.save(run))
  assert.deepEqual(R.view(active), R.view(run))
  ctx.run = active
}
// 按每更实际获胜的路线灯独立计算。借用的上一更灯不计入本更收集。
function expectedReceipt(st, run) {
  const { history } = R.view(run)
  assert.equal(history.length, 3)
  const won = history.filter(h => h.winner === 'player')
  const book = st.patrol, wins = won.length
  const fresh = [...new Set(won.map(h => h.light.at(-1)))].filter(lamp => !book.lamps.includes(lamp))
  const bonus = book.lamps.length < 8 && book.lamps.length + fresh.length === 8 ? 2 : 0
  const tickets = [0, 0, 1, 2][wins] + bonus
  const xp = [0, 12, 24, 36][wins], bond = Number(wins >= 2)
  book.nights++
  book.defended += Number(wins >= 2)
  book.perfect += Number(wins === 3)
  book.lamps.push(...fresh)
  book.last = R.save(run)
  delete book.active
  st.pool.tickets += tickets
  for (const id of book.last.team) {
    if (xp) st.xp[id] = (st.xp[id] || 0) + xp
    if (bond) st.bonds[id] = (st.bonds[id] || 0) + bond
  }
  results.add(wins)
  bonuses += Number(bonus > 0)
  return { wins, tickets, xp, bond, fresh, bonus }
}
function replay(st, expected) {
  const before = clone(st)
  const movie = R.replay(st, levels(st), st.patrol.last)
  assert.equal(movie.phase, 'done')
  assert.equal(movie.steps.length, st.patrol.last.log.length)
  if (expected) {
    assert.deepEqual(movie.history, R.view(expected.run).history)
    assert.equal(movie.wins, expected.receipt.wins)
    const frames = movie.frames.flat()
    assert.equal(frames.length, expected.clashes.length)
    frames.forEach((f, i) => assert.deepEqual(C.rehearse(f, f.index, f.boost), expected.clashes[i]))
  }
  ignored(st, R.restore(st, levels(st), st.patrol.last))
  assert.deepEqual(st, before)
  films++
  return movie
}
function step(ctx, action) {
  const { st, run } = ctx
  const expected = clone(st), old = st.patrol.active
  if (run.phase === 'route') assert.ok(R.pick(run, action))
  else if (run.phase === 'result') assert.ok(R.next(run))
  else {
    assert.equal(run.phase, 'play')
    const [event] = R.act(run, action)
    assert.ok(event)
    if (action.type === 'play') ctx.clashes.push(clone(event.preview))
  }
  const receipt = W.record(st, run)
  assert.equal(run.ticket.log.length, old.log.length + 1)
  if (run.phase === 'done') {
    assert.deepEqual(receipt, expectedReceipt(expected, run))
    ctx.receipt = receipt
  } else {
    assert.equal(receipt, null)
    expected.patrol.active = R.save(run)
  }
  assert.deepEqual(st, expected)
  ignored(st, run) // 同一操作的晚到回调
  reload(ctx)
  if (run.phase === 'result' && run.watch === 2 && st.patrol.nights && R.view(run).wins === 2)
    unclaimed ??= clone(ctx.st)
  if (receipt) replay(ctx.st, ctx)
  moves++
}
function complete(ctx, n) {
  const seen = new Set(ctx.st.patrol.lamps)
  for (let i = 0; ctx.run.phase !== 'done'; ++i) {
    assert.ok(i < R.limit)
    const { phase, routes, watch, battle } = ctx.run
    if (phase === 'route') {
      const pair = routes[watch - 1], fresh = pair.findIndex(o => !seen.has(o.light))
      const side = fresh >= 0 ? fresh : (n >> watch) & 1
      seen.add(pair[side].light)
      step(ctx, side)
    } else if (phase === 'result') step(ctx)
    else {
      const action = battle.turn === 1 && C.view(battle).canSwap && n % 3 === 0
        ? { type: 'swap', index: n % 6 }
        : n === 2 ? { type: 'play', index: 0 } : C.hint(battle)
      step(ctx, action)
    }
  }
  return ctx.st
}
function gear(st, n) {
  const p = st.campaign
  p.team = [[1, 2], [1, 3], [3, 4], [2, 7]][n % 4].slice()
  const deck = ['glass', 'nova', 'wing', 'dawn'][n % 4]
  assert.ok(C.equipDeck(p, deck, n % 2 ? C.weave.make(deck, 1, 'tide', 2, p.cleared) : undefined))
  if (n % 4 === 1) assert.ok(C.equipReserve(st, 7))
  else assert.ok(C.equipRelic(st, n % 4 === 2 ? 32 : 0))
  for (const id of p.team) if (id <= 3) assert.ok(C.equip(st, id, n % 2 ? 'vow' : 'echo'))
}

// 第一局撤回后，连同空账本一起清掉。相同种子、相同操作前缀甚至相同配置都不能复活旧回调。
for (const changed of [false, true]) {
  const st = profile(), empty = clone(st)
  const old = W.begin(st, levels(st), 42)
  assert.ok(R.pick(old, 0))
  W.record(st, old)
  assert.equal(W.abort(st), true)
  assert.equal(W.abort(st), false)
  assert.deepEqual(st, empty)
  if (changed) st.campaign.team = [3, 4]
  const fresh = W.begin(st, levels(st), 42)
  assert.ok(R.pick(fresh, 0))
  W.record(st, fresh)
  ignored(st, old, () => assert.equal(R.act(old, { type: 'play', index: 0 })[0].type, 'clash'))
  assert.deepEqual(st.patrol.active, R.save(fresh))
  assert.deepEqual(R.view(W.resume(restore(st), levels(st))), R.view(fresh))
}
// 两个挂载者从同一个断点恢复。先到的操作生效，另一位即使刚好超前一拍也不能覆盖。
for (const winner of [0, 1]) {
  const st = profile()
  const run = W.begin(st, levels(st), 77)
  const unbound = R.restore(st, levels(st), R.save(run))
  ignored(st, unbound, () => assert.ok(R.pick(unbound, 0)))
  const resumes = [W.resume(st, levels(st)), W.resume(st, levels(st))]
  const current = resumes[winner], late = resumes[1 - winner]
  assert.ok(R.pick(current, 1))
  W.record(st, current)
  ignored(st, late, () => assert.ok(R.pick(late, 1)))
  ignored(st, late, () => assert.equal(R.act(late, { type: 'play', index: 1 })[0].type, 'clash'))
  ignored(st, run, () => assert.ok(R.pick(run, 0)))
  ignored(st, current, () => assert.deepEqual(R.act(current, { type: 'pass' }), []))
  assert.deepEqual(st.patrol.active, R.save(current))
  assert.equal(R.act(current, { type: 'play', index: 0 })[0].type, 'clash')
  W.record(st, current)
  assert.equal(restore(st).patrol.active.log, 'R1')
}

{
  const locked = profile(14), before = clone(locked)
  assert.equal(W.begin(locked, levels(locked), 0), null)
  assert.deepEqual(locked, before)
  assert.equal(W.resume(locked, levels(locked)), null)
  assert.ok(!('patrol' in restore(locked)))
}
// 三更期间原远征仍可暂停。巡夜获得经验后，普通战斗继续使用开战时的等级盾与意图。
{
  const st = profile(15)
  assert.ok(C.equipDeck(st.campaign, 'glass'))
  const b = C.challenge(st, 16, levels(st), 7)
  C.act(b, { type: 'play', index: 0 })
  const baseline = clone(st.campaign)
  const ctx = start(st, 0xffffffff)
  const done = complete(ctx, 0)
  assert.deepEqual(done.campaign, baseline)
  for (let n = 0; b.phase !== 'done'; ++n) {
    assert.ok(n < 17)
    const a = C.hint(b)
    assert.deepEqual(C.act(done.campaign.battle, a), C.act(b, a))
  }
  assert.deepEqual(C.finish(done.campaign), C.finish(st.campaign))
  const oldFilm = replay(restore(done))
  const prior = clone(done)
  const again = W.begin(done, levels(done), 0xffffffff)
  assert.equal(again.ticket.seed, 0)
  assert.deepEqual(replay(done), oldFilm)
  assert.ok(W.abort(done))
  assert.deepEqual(restore(done), prior)
}
// 巡夜暂停后，普通战役换队、换装备、出战；旧巡夜仍由出发时的队伍领经验。
{
  const st = profile()
  gear(st, 1)
  const ctx = start(st, 91)
  step(ctx, 1)
  step(ctx, { type: 'play', index: 0 })
  const before = clone(ctx.st.patrol.active)
  gear(ctx.st, 2)
  const b = C.challenge(ctx.st, 20, levels(ctx.st), 41, true)
  C.act(b, C.hint(b))
  const ordinary = clone(ctx.st.campaign)
  reload(ctx)
  assert.deepEqual(R.save(ctx.run), before)
  assert.deepEqual(complete(ctx, 1).campaign, ordinary)
  assert.deepEqual(ctx.st.patrol.last.team, [1, 3])
  assert.equal(ctx.st.patrol.last.reserve, 7)
  assert.equal(ctx.st.campaign.relic, 32)
}

let account = profile(), first, pending, collected = 0
for (let n = 0; n < 20; n++) {
  gear(account, n)
  const ctx = start(account, n)
  if (n === 1) pending = clone(ctx.st)
  account = complete(ctx, n)
  if (n === 0) first = clone(account)
  if (account.patrol.lamps.length === lamps.length) collected++
  if (collected >= 2 && results.size === 4) break
}
assert.deepEqual(new Set(account.patrol.lamps), new Set(lamps))
assert.equal(first.patrol.last.bonus, 1)
assert.equal(C.bonus(first.patrol.last.team, levels(first)), 2, '结算后队伍应当升级，旧回放仍沿用出发时的一层盾')
assert.equal(replay(first).frames[0][0].player.shield, first.patrol.last.bonus)
assert.ok(collected >= 2, '集齐八盏后的下一夜也必须完成')
assert.equal(bonuses, 1)
assert.deepEqual(results, new Set([0, 1, 2, 3]))
assert.deepEqual(phases, new Set(['route', 'play', 'result', 'done']))
assert.equal(W.abort(account), false)
assert.equal(W.resume(account, levels(account)), null)
assert.equal(W.valid(account), true)

// 前两更已胜仍未结算。撤回仅删除本次输入记录，旧灯藏、上一夜回放和账户余额全都保留。
assert.ok(unclaimed)
{
  const old = W.resume(unclaimed, levels(unclaimed))
  const expected = clone(unclaimed)
  delete expected.patrol.active
  assert.ok(W.abort(unclaimed))
  assert.deepEqual(restore(unclaimed), expected)
  ignored(unclaimed, old, () => assert.ok(R.next(old)))
  assert.deepEqual(replay(unclaimed), replay(expected))
}

// 原始 JSON 不带文件校验值。账本校验、直接导入与正式导出各自拒绝异常，且不能覆盖现存进度。
function corrupt(st, edit, reason = String(edit)) {
  const copy = clone(st)
  edit(copy.patrol, copy)
  const raw = JSON.stringify(copy)
  assert.equal(W.valid(copy), false, reason)
  assert.throws(() => A.read(raw), /[\u4e00-\u9fff]/, reason)
  assert.throws(() => A.pack(copy), /[\u4e00-\u9fff]/, reason)
  assert.equal(JSON.stringify(copy), raw)
  blocked++
}
const open = start(profile(15), 23).st
for (const edit of [
  d => d.version = 2, d => d.nights = -1, d => d.defended = 1, d => d.perfect = 1,
  d => d.nights = 0.5, d => d.nights = 1, d => d.lamps = ['moon'], d => d.bonus = 2,
  d => delete d.active, d => d.active = null, d => d.last = null, (_, s) => delete s.campaign,
]) corrupt(open, edit)
for (const bad of [
  { version: 0 }, { seed: -1 }, { seed: 2 ** 32 }, { seed: '23' }, { cleared: 14 }, { cleared: 16 },
  { bonus: 2 }, { team: [1, 1] }, { team: [1, 6] }, { team: ['1', 2] }, { deck: 'nova' },
  { mix: ['dawn0', 'tide2', 'tide0'] }, { reserve: 6 }, { relic: 13 }, { reserve: 7, relic: 32 },
  { tactics: { 1: 'base' } }, { tactics: { 3: 'echo' } }, { history: [] }, { wins: 3 },
]) corrupt(open, d => Object.assign(d.active, bad), JSON.stringify(bad))
corrupt(open, (d, s) => { s.xp[4] = 99; d.active.reserve = 4 })
for (const log of [1, '1', 'R+', 'RL', 'Raa', 'LC', 'L0', 'R!', 'L'.repeat(R.limit + 1)])
  corrupt(open, d => { d.active.log = log })
corrupt(first, d => { Object.assign(d, blank(), { active: d.last }); delete d.last })
corrupt(pending, d => { d.active.seed = d.last.seed })
corrupt(pending, d => { d.active.relic = 32 })
corrupt(pending, d => { d.last.log = d.last.log.slice(0, -1) })
for (const edit of [
  d => delete d.last, d => d.last.log += '+', d => d.last.reward = 2,
  d => d.lamps = ['unknown'], d => d.lamps = ['moon', 'moon'], d => d.lamps = [],
  d => d.defended = d.nights + 1, d => d.perfect = d.defended + 1, d => d.lamps.push('moon'),
]) corrupt(account, edit)
corrupt(first, d => { d.lamps = [] })
console.log(`巡夜记账通过 · ${account.patrol.nights} 夜集齐八盏并验证复战，${moves} 步，${saved} 次存读，${films} 次复盘，拒绝 ${blocked} 份异常存档`)
