// node test-league.mjs · 联赛只读写新建的内存账号。每次动作先记账，再用正式存档往返。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('summon.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const name of ['archive', 'campaign', 'summon']) await import(new URL(name + '.js', game))
const { Archive: A, Campaign: C, Pool } = window
delete globalThis.window
const L = C.league, R = C.rival, W = C.watchbook, P = C.relay
const clone = structuredClone
const levels = s => id => 1 + Math.floor(((s.xp[id] || 0) + 30 * (s.pool.copies[id] || 0)) / 100)
const ledger = () => ({ version: 1, spar: [], crown: [], played: 0, wins: 0 })
const stats = { moves: 0, saves: 0, films: 0, rejected: 0, late: 0 }
const commands = new Set()
function profile(cleared = 30) {
  return A.read(JSON.stringify({
    v: 2, pool: { ...Pool.initial(), owned: [1, 2, 3, 4, 7], tickets: 9 },
    campaign: { ...C.initial(), cleared }, trained: { 7: 1 },
    xp: { 1: 188, 2: 199, 3: 200, 4: 300 }, bonds: { 1: 5, 2: 7 },
    endings: { 33: { id: 2, last: 33, venue: 32, page: 35, support: 1, flags: {}, picked: {} } },
    battles: { 2: true }, dawns: { 2: true }, cinema: [2], puzzles: [1],
  })).state
}
function restore(s) {
  const before = JSON.stringify(s)
  const { state, warnings, summary } = A.read(A.pack(s))
  assert.equal(JSON.stringify(s), before)
  assert.deepEqual(warnings, [])
  assert.equal(summary.tickets, s.pool.tickets)
  assert.equal(summary.cleared, s.campaign.cleared)
  state.campaign = C.normalize(state.campaign, state.pool.owned, state)
  assert.deepEqual(state, s)
  stats.saves++
  return state
}
function ignored(s, run, command) {
  const before = clone(s)
  if (command) assert.ok(R.act(run, command).length)
  assert.equal(L.record(s, run), null)
  assert.deepEqual(s, before)
  stats.late++
}
function replay(s, completed, previews) {
  const before = clone(s), ticket = s.duels.last
  const movie = R.restore(s, ticket)
  assert.equal(movie.battle.phase, 'done')
  assert.deepEqual(R.save(movie), ticket)
  if (completed) assert.deepEqual(movie.battle, completed.battle)
  const frames = C.review(movie.battle)
  if (previews) {
    assert.equal(frames.length, previews.length)
    frames.forEach((f, i) => assert.deepEqual(C.rehearse(f, f.index, f.boost), previews[i]))
  }
  assert.deepEqual(R.act(movie, { type: 'next' }), [])
  assert.equal(C.finish({ ...s.campaign, battle: movie.battle }), null)
  ignored(s, movie)
  assert.deepEqual(s, before)
  stats.films++
  return frames
}
function refresh(ctx) {
  const old = ctx.run
  ctx.st = restore(ctx.st)
  ignored(ctx.st, old)
  ctx.run = L.resume(ctx.st)
  if (old.battle.phase === 'done') {
    assert.equal(ctx.run, null)
    replay(ctx.st, old, ctx.previews)
  } else {
    assert.deepEqual(ctx.run, old)
    assert.notEqual(ctx.run, old)
    assert.notEqual(ctx.run.ticket, ctx.st.duels.active)
  }
}
function begin(st, id, tier, seed, draft = st.campaign) {
  const expected = clone(st), run = L.begin(st, id, tier, seed, draft)
  assert.ok(run)
  const b = run.battle, t = R.save(run)
  assert.equal(t.seed, seed === expected.duels?.last?.seed ? (seed + 1) >>> 0 : seed)
  assert.equal(t.cleared, st.campaign.cleared)
  assert.deepEqual(t.team, draft.team)
  assert.deepEqual(t.mix, draft.mix)
  assert.equal(t.deck, draft.deck)
  assert.equal(b.version, 5)
  assert.equal(b.bonus, 0)
  for (const k of ['relic', 'reserve']) assert.ok(!(k in b) && !(k in t))
  expected.duels ??= ledger()
  expected.duels.active = t
  assert.equal(L.begin(st, id, tier, seed, draft), null)
  assert.deepEqual(st, expected)
  const ctx = { st, run, previews: [] }
  refresh(ctx)
  return ctx
}
// 奖励单独核算，避免用被测的 prize 生成自己的期望值。
function settle(st, run) {
  const d = st.duels, t = R.save(run), win = run.battle.winner === 'player'
  const first = win && !d[t.tier].includes(t.captain)
  const xp = !win ? 0 : !first ? 12 : t.tier === 'spar' ? 20 : 40
  const tickets = !first ? 0 : t.tier === 'spar' ? 1 : 2
  const bond = Number(first)
  d.played++
  d.wins += Number(win)
  if (first) d[t.tier].push(t.captain)
  delete d.active
  d.last = t
  st.pool.tickets += tickets
  for (const id of t.team) {
    if (xp) st.xp[id] = (st.xp[id] || 0) + xp
    if (bond) st.bonds[id] = (st.bonds[id] || 0) + bond
  }
  return { win, first, xp, tickets, bond }
}
function step(ctx, command) {
  const { st, run } = ctx, expected = clone(st)
  const old = st.duels.active.log
  const changes = R.act(run, command)
  assert.ok(changes.length)
  const second = run.battle.phase === 'done' ? L.resume(st) : null
  const receipt = L.record(st, run)
  assert.equal(run.ticket.log.length, old.length + 1)
  commands.add(command.boost ? 'boost' : command.type)
  if (command.type === 'play') ctx.previews.push(clone(changes[0].preview))
  if (run.battle.phase === 'done') {
    const result = settle(expected, run)
    assert.deepEqual(receipt, result)
    assert.deepEqual(L.prize(run.ticket.tier, result.win, result.first), result)
    ctx.receipt = receipt
  } else {
    assert.equal(receipt, null)
    expected.duels.active = R.save(run)
  }
  assert.deepEqual(st, expected)
  ignored(st, run)
  if (second) ignored(st, second, command)
  refresh(ctx)
  stats.moves++
}
function complete(ctx, policy = 'hint') {
  while (ctx.run) {
    const b = ctx.run.battle
    assert.ok(ctx.run.ticket.log.length < R.limit)
    const command = b.phase === 'round' ? { type: 'next' } :
      policy === 'pass' ? { type: 'pass' } :
      policy === 'first' ? { type: 'play', index: 0 } : C.hint(b)
    step(ctx, command)
  }
  return ctx
}
function win(st, id, tier, seed, draft) {
  // 真实洗牌和出牌。允许输掉后换种子重试，避免测试依赖某一盘固定的胜负。
  for (let n = 0; n < 40; n++) {
    const ctx = complete(begin(st, id, tier, (seed + n) >>> 0, draft))
    if (ctx.receipt.win) return ctx
    st = ctx.st
  }
  assert.fail('未取得首胜 ' + tier + ' ' + id)
}
function denied(st, ...args) {
  const old = clone(st)
  assert.equal(L.begin(st, ...args), null)
  assert.deepEqual(st, old)
}

assert.deepEqual([L.unlock, L.elite, L.total], [5, 10, 8])
const ids = [1, 2, 3, 4, 5, 6, 7, 8]
for (const tier of ['spar', 'crown']) assert.deepEqual(R.list(tier).map(s => s.captain), ids)
// 老档不补空账本。队长无需归队，冠军须同时满足主线和对应切磋首胜条件。
{
  const old = A.read(JSON.stringify({ v: 2, pool: Pool.initial() }))
  assert.ok(old.warnings.length && !('duels' in old.state))
  assert.deepEqual(A.read(A.pack(old.state)).state, old.state)
  const s = restore(profile(4))
  assert.ok(!('duels' in s))
  assert.equal(L.resume(s), null)
  assert.equal(L.abort(s), false)
  for (const id of ids) denied(s, id, 'spar', id)
  s.campaign.cleared = 5
  for (const id of [0, 1.5, '1', 9]) denied(s, id, 'spar', 1)
  denied(s, 1, 'other', 1)
  denied(s, 1, 'spar', -1)
  denied(s, 1, 'spar', 2 ** 32)
  denied(s, 8, 'spar', 1, { team: [1, 8], deck: 'dawn' })
  denied(s, 8, 'spar', 1, { team: [1, 2], deck: 'nova', cleared: 30 })
  denied(s, 8, 'spar', 1, { team: [1, 2], deck: 'dawn', tactics: { 1: 'vow' } })
  const lost = complete(begin(s, 8, 'spar', 0), 'pass')
  assert.equal(lost.receipt.win, false)
  assert.equal(lost.st.duels.played, 1)
  assert.deepEqual(lost.st.duels.spar, [])
  assert.deepEqual(restore(lost.st).duels.last.log, '-+-')
  const earned = win(lost.st, 8, 'spar', 321).st
  earned.campaign.cleared = 9
  denied(earned, 8, 'crown', 1)
  earned.campaign.cleared = 10
  const active = restore(earned)
  assert.equal(active.duels.last.cleared, 5)
  assert.ok(L.eligible(active, 8, 'crown'))
  denied(active, 7, 'crown', 1)
  const challenge = begin(active, 8, 'crown', 1)
  assert.ok(L.abort(challenge.st))
  assert.deepEqual(restore(challenge.st), earned)
}
// 撤回、同种子重开、两个挂载者从同一进度抢先操作。后来者不得越过当前凭证。
for (const index of [0, 1]) {
  const s = profile(), before = clone(s)
  const cmd = { type: 'play', index: 0 }
  const abandoned = L.begin(s, 3, 'spar', 42)
  assert.ok(L.abort(s))
  assert.equal(L.abort(s), false)
  assert.deepEqual(s, before)
  const opened = L.begin(s, 3, 'spar', 42)
  ignored(s, abandoned, cmd)
  ignored(s, R.restore(s, s.duels.active), cmd)
  const pair = [L.resume(s), L.resume(s)], live = pair[index], late = pair[1 - index]
  assert.deepEqual(R.act(live, { type: 'play', index: 0, boost: true }), [])
  ignored(s, live)
  assert.ok(R.act(live, cmd).length)
  assert.equal(L.record(s, live), null)
  assert.deepEqual(s.duels.active, R.save(live))
  ignored(s, opened, cmd)
  ignored(s, late, cmd)
  ignored(s, late, { type: 'pass' })
  const imported = restore(s)
  ignored(imported, live, { type: 'pass' })
  const resumed = L.resume(imported)
  assert.ok(R.act(resumed, { type: 'pass' }).length)
  assert.equal(L.record(imported, resumed), null)
  assert.ok(L.abort(imported))
  assert.deepEqual(restore(imported), before)
}
// 远征和巡夜分别暂停。独立镜像阵容只保留自己的配装，切换主线队伍不改票据和经验归属。
{
  const st = profile(), p = st.campaign
  assert.ok(C.equipReserve(st, 7))
  const watch = W.begin(st, levels(st), 71)
  assert.ok(P.pick(watch, 0))
  assert.equal(W.record(st, watch), null)
  const draft = { team: [3, 4], deck: 'glass', mix: C.weave.make('glass', 1, 'wing', 2, 30),
    tactics: { 1: 'vow', 3: 'echo' }, reserve: 7 }
  const ctx = begin(st, 3, 'spar', 31, draft)
  draft.team.reverse()
  draft.mix[0] = 'glass2'
  draft.tactics[3] = 'vow'
  assert.deepEqual(ctx.run.ticket.team, [3, 4])
  assert.deepEqual(ctx.run.ticket.tactics, { 3: 'echo' })
  assert.equal(ctx.run.ticket.mix[0], 'glass1')
  step(ctx, { type: 'swap', index: 5 })
  const ticket = clone(ctx.st.duels.active)
  assert.ok(C.equipRelic(ctx.st, 32))
  ctx.st.campaign.team = [1, 7]
  assert.ok(C.equipDeck(ctx.st.campaign, 'nova'))
  const b = C.challenge(ctx.st, 20, levels(ctx.st), 91, true)
  assert.ok(C.act(b, C.hint(b)).length)
  const baseline = clone(ctx.st.campaign), patrol = clone(ctx.st.patrol)
  refresh(ctx)
  assert.deepEqual(R.save(ctx.run), ticket)
  const done = complete(ctx).st
  assert.deepEqual(done.campaign, baseline)
  assert.deepEqual(done.patrol, patrol)
  const patrolRun = W.resume(done, levels(done))
  assert.deepEqual(P.save(patrolRun), P.save(watch))
  assert.ok(P.act(patrolRun, C.hint(patrolRun.battle)).length)
  assert.equal(W.record(done, patrolRun), null)
  const coexist = begin(done, 2, 'spar', 32)
  assert.deepEqual(coexist.run.ticket.team, [1, 7])
  assert.deepEqual(replay(coexist.st), replay(done))
  assert.ok(L.abort(coexist.st))
  assert.deepEqual(restore(coexist.st).campaign, baseline)
  while (b.phase !== 'done') {
    const a = C.hint(b)
    assert.deepEqual(C.act(coexist.st.campaign.battle, a), C.act(b, a))
  }
  assert.deepEqual(C.finish(coexist.st.campaign), C.finish({ ...baseline, battle: b }))
  restore(coexist.st)
}

let account = profile(), first, pending
const initial = clone(account)
for (const tier of ['spar', 'crown']) for (const id of ids) {
  const team = [[1, 2], [1, 3], [3, 4], [2, 7]][id % 4]
  const draft = { team, deck: 'glass', tactics: { 1: 'vow', 2: 'echo', 3: 'echo' } }
  if (id % 2) draft.mix = C.weave.make('glass', 0, 'tide', 2, 30)
  const victory = win(account, id, tier, 100 * id, draft)
  assert.ok(victory.receipt.first)
  account = victory.st
  first ??= clone(account)
  assert.ok(L.eligible(account, id, 'crown'))
  assert.deepEqual(account.duels[tier], ids.slice(0, id))
}
assert.equal(account.duels.wins, 16)
assert.equal(account.pool.tickets - initial.pool.tickets, 24)
const sum = o => Object.values(o).reduce((a, b) => a + b, 0)
assert.equal(sum(account.xp) - sum(initial.xp), 960)
assert.equal(sum(account.bonds) - sum(initial.bonds), 32)
assert.deepEqual(account.campaign, initial.campaign)
const collected = clone(account)
for (const tier of ['spar', 'crown']) {
  const again = win(account, 2, tier, 999)
  assert.deepEqual(again.receipt, { win: true, first: false, xp: 12, tickets: 0, bond: 0 })
  account = again.st
}
assert.ok(L.valid(account))
assert.equal(L.abort(account), false)
assert.equal(L.resume(account), null)
assert.deepEqual(account.bonds, collected.bonds)
assert.equal(account.pool.tickets, collected.pool.tickets)
assert.equal(sum(account.xp) - sum(collected.xp), 48)
assert.ok(['play', 'swap', 'pass', 'next', 'boost'].every(k => commands.has(k)))

// 正常输掉与主动让出两局都只更新战绩。上局赛票仍可查看，中途退出保留旧成绩。
{
  let loss
  for (let i = 0; i < 16; i++) {
    const result = complete(begin(clone(account), 3, 'crown', 91 + i), 'first')
    if (!result.receipt.win) { loss = result; break }
  }
  assert.ok(loss)
  assert.ok(replay(loss.st).length)
  assert.equal(loss.st.duels.wins, account.duels.wins)
  assert.deepEqual(loss.st.pool, account.pool)
  assert.deepEqual(loss.st.bonds, account.bonds)
  assert.deepEqual(loss.st.xp, account.xp)
  const max = 0xffffffff
  const ended = complete(begin(loss.st, 3, 'crown', max), 'pass').st
  const baseline = clone(ended)
  const ctx = begin(ended, 3, 'crown', max)
  assert.equal(ctx.run.ticket.seed, 0)
  step(ctx, { type: 'pass' })
  step(ctx, { type: 'next' })
  pending = clone(ctx.st)
  assert.deepEqual(replay(pending), [])
  assert.ok(L.abort(ctx.st))
  ignored(ctx.st, ctx.run, { type: 'pass' })
  assert.deepEqual(restore(ctx.st), baseline)
  const imported = A.read(JSON.stringify(pending))
  assert.ok(imported.warnings.length)
  assert.deepEqual(imported.state, pending)
  const copy = { st: imported.state, run: L.resume(imported.state), previews: [] }
  step(copy, { type: 'pass' })
  assert.equal(copy.receipt.win, false)
  assert.equal(copy.st.duels.played, baseline.duels.played + 1)
  assert.deepEqual(copy.st.xp, baseline.xp)
}

// 分开检查有校验值的导出包、旧式原始 JSON、账本和再次导出。失败不得改写传入进度。
function invalid(st, edit) {
  const copy = clone(st)
  edit(copy.duels, copy)
  const raw = JSON.stringify(copy), why = String(edit)
  assert.equal(L.valid(copy), false, why)
  assert.throws(() => A.read(raw), /[\u4e00-\u9fff]/, why)
  assert.throws(() => A.pack(copy), /[\u4e00-\u9fff]/, why)
  assert.equal(JSON.stringify(copy), raw)
  stats.rejected++
}
const fresh = begin(profile(5), 1, 'spar', 123).st
assert.equal(L.valid(null), false)
for (const edit of [
  (_, st) => delete st.campaign, (_, st) => delete st.pool, (_, st) => st.campaign.cleared = 4, d => d.version = 2,
  d => d.extra = true, d => delete d.active, d => d.active = null, d => d.last = null,
  d => d.played = 1, d => d.wins = 1, d => d.spar = [1], d => d.crown = [1],
  d => d.spar = null, d => delete d.crown, d => d.wins = -1, d => d.played = .5,
]) invalid(fresh, edit)
for (const fields of [
  { captain: 9 }, { captain: '1' }, { tier: 'crown' }, { tier: 'rank' }, { version: 2 },
  { seed: -1 }, { seed: 2 ** 32 }, { seed: '123' }, { cleared: 4 }, { cleared: 6 },
  { team: [1, 8] }, { team: [1, 1] }, { team: ['1', 2] }, { deck: 'nova' },
  { mix: ['dawn0', 'tide0', 'tide2'] }, { relic: 32 }, { reserve: 7 }, { bonus: 1 },
  { tactics: { 1: 'vow' } }, { tactics: { 3: 'echo' } }, { tactics: { 1: 'base' } },
  { battle: {} }, { prize: 2 }, { enemy: {} }, { winner: 'player' },
]) invalid(fresh, d => Object.assign(d.active, fields))
for (const log of [1, '0', 'Z', 'aa', 'A', '+', '--', '-+-', '-+-1', '1'.repeat(R.limit + 1)])
  invalid(fresh, d => { d.active.log = log })
for (const edit of [
  d => d.spar = [], d => d.spar = [2], d => d.spar = [1, 1], d => d.spar = ['1'],
  d => { d.crown = [2]; d.wins = d.played = 2 }, d => d.wins = 0, d => d.wins = d.played + 1,
  d => delete d.last, d => d.last.log += '+', d => d.last.log = d.last.log.slice(0, -1),
  d => d.last.mix.reverse(), d => { Object.assign(d, ledger(), { active: d.last }); delete d.last },
]) invalid(first, edit)
for (const edit of [
  d => d.last.seed = d.active.seed, d => d.last.log = '', d => d.last.log += '1',
  d => d.active.cleared = 9, d => d.last.cleared = 9, d => d.crown[0] = 9,
  d => { d.wins = d.played }, d => { d.wins = 15 }, d => d.crown.push(1),
]) invalid(pending, edit)
const file = JSON.parse(A.pack(pending))
file.state.duels.active.log = ''
assert.throws(() => A.read(JSON.stringify(file)), /[\u4e00-\u9fff]/)
assert.deepEqual(restore(pending).duels, pending.duels)
console.log('镜像联赛记账通过 · 16 场首胜获 24 信，复胜仅发经验，存读、共存与旧回调隔离', stats)
