// node test-harbor.mjs · 双灯守港，所有账号和操作都在内存中。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('summon.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const name of ['archive', 'campaign', 'summon']) await import(new URL(name + '.js', game))
const { Archive: A, Campaign: C, Pool } = window
delete globalThis.window
const H = C.harbor,
  clone = structuredClone
const ids = cards => cards.map(c => c.id)
function account(cleared = 30) {
  return A.read(
    JSON.stringify({
      v: 2,
      pool: { ...Pool.initial(), owned: [1, 2, 3, 4, 7], tickets: 9 },
      campaign: { ...C.initial(), team: [2, 3], cleared },
      trained: { 7: 1 },
      xp: { 1: 188, 2: 199, 3: 200, 4: 300 },
      bonds: { 1: 5, 2: 7 },
      endings: { 33: { id: 2, last: 33, venue: 32, page: 35, support: 1, flags: {}, picked: {} } },
      battles: { 2: true },
      dawns: { 2: true },
      cinema: [2],
      puzzles: [1],
    })
  ).state
}
const actions = r => Array.from({ length: 8 }, (_, j) => r.preview(j % 4, Math.floor(j / 4))).filter(Boolean)
const score = side => side.towers.reduce((n, t) => n + t.hp + 14 * !!t.hp + t.shield * 0.7 + t.charge * 0.75, 0)
function best(r) {
  const ranked = actions(r).map(a => {
    const { winner, after } = a.preview
    return {
      a,
      value: winner ? { player: 1000, enemy: -1000, draw: 0 }[winner] : score(after.player) - score(after.enemy),
    }
  })
  const move = ranked.sort((a, b) => b.value - a.value)[0].a.move
  return [ids(r.view().hand).indexOf(move.card.id), move.lane]
}

const stats = {
  games: 0,
  actions: 0,
  previews: 0,
  saves: 0,
  rejected: 0,
  differentHands: 0,
  earlyFinish: 0,
  timedFinish: 0,
}
const seen = new Set()
let blocked
function reload(s) {
  const before = clone(s)
  const { state, warnings } = A.read(A.pack(s))
  assert.deepEqual(warnings, [])
  state.campaign = C.normalize(state.campaign, state.pool.owned, state)
  assert.deepEqual(state, before)
  assert.deepEqual(s, before)
  stats.saves++
  return state
}
function reject(s, invoke) {
  const snapshot = clone(s)
  assert.equal(invoke(), null)
  assert.deepEqual(s, snapshot)
  stats.rejected++
}
function bad(s, edit) {
  const copy = clone(s)
  edit(copy.harbor)
  const raw = JSON.stringify(copy),
    label = JSON.stringify(copy.harbor)
  assert.equal(H.valid(copy), false, label)
  assert.throws(() => A.read(raw), /[\u4e00-\u9fff]/, label)
  assert.throws(() => A.pack(copy), /[\u4e00-\u9fff]/, label)
  assert.equal(JSON.stringify(copy), raw)
  stats.rejected++
}
const sides = ['player', 'enemy']
const lanes = [0, 1]
const alive = side => side.towers.filter(t => t.hp > 0).length
function result(after) {
  const { player: p, enemy: e } = after
  if (after.beat <= H.limit && alive(p) && alive(e)) return null
  const total = (side, k) => side.towers[0][k] + side.towers[1][k]
  const diff =
    alive(p) - alive(e) ||
    total(p, 'hp') - total(e, 'hp') ||
    total(p, 'shield') - total(e, 'shield') ||
    (after.tiebreak ? after.tiebreak.player - after.tiebreak.enemy : 0)
  return diff > 0 ? 'player' : diff < 0 ? 'enemy' : 'draw'
}
function open(s, route, seed) {
  const state = clone(s),
    r = H.enter(s, route, seed)
  assert.ok(r)
  const v = r.view(),
    t = s.harbor.active
  assert.deepEqual(v.team, state.campaign.team)
  assert.equal(v.deck, state.campaign.deck)
  assert.equal(t.line, '')
  assert.equal(t.seed, seed)
  assert.equal(v.route.n, route)
  assert.equal(v.field.beat, 1)
  assert.equal(v.intent.lane, seed & 1)
  assert.ok(v.intent && !v.winner)
  assert.equal(v.hand.length, 4)
  assert.deepEqual(v.own, v.team.flatMap(id => C.heroCards(id, t)).concat(C.deckCards(v.deck, t)))
  assert.deepEqual(v.theirs, v.route.captain.cards)
  for (const side of sides) {
    const crew = side === 'player' ? v.own : v.theirs
    assert.equal(crew.length, 14)
    assert.equal(new Set(ids(crew)).size, 14)
    assert.equal(v.field[side].energy, 0)
    for (const tower of v.field[side].towers) {
      const hp = side === 'player' ? H.health : v.route.hp
      const shield = side === 'player' ? 0 : v.route.shield
      assert.deepEqual(tower, { hp, maxHp: hp, shield, charge: 0, last: '' })
    }
  }
  for (const key of ['seed', 'pile', 'enemyHand', 'ticket', 'line']) assert.ok(!(key in v))
  assert.ok(v.hand.every(c => ids(v.own).includes(c.id)))
  assert.equal(H.enter(s, route, seed), null)
  assert.deepEqual(s.campaign, state.campaign)
  return r
}
// 同路用正式单拍计算器比对；异路单独算攻击，后者无元素克制、破阵和星能压制。
function split(card, src, dst, turn, spent, hit, guard) {
  seen.add('split')
  assert.equal(guard.attack, 0)
  assert.equal(guard.damage, 0)
  assert.equal(guard.heal, 0)
  assert.equal(guard.reflected, 0)
  assert.equal(guard.blocked, hit.pierce ? 0 : Math.min(dst.shield, hit.attack))
  assert.equal(guard.shield, dst.shield - guard.blocked)
  assert.equal(hit.damage, hit.attack - guard.blocked)
  if (guard.blocked) seen.add('stored')
  if (dst.charge) seen.add('hold')
  if (card.riposte && dst.shield) seen.add('riposte')
  assert.ok(!hit.tags.some(x => /^(克制|破阵|强化受克)/.test(x)))
  const link = src.last && src.last !== card.element
  const extra = link ? { 火: 3, 风: 2, 月: 2 }[card.element] || 0 : 0
  const power = spent ? C.energy.effect(card.element, false).attack || 0 : 0
  const attack =
    card.attack +
    src.charge +
    extra +
    power +
    (turn === 4 ? card.finish || 0 : 0) +
    (dst.hp && dst.hp < dst.maxHp ? card.hunt || 0 : 0) +
    (src.charge ? card.burst || 0 : 0)
  if (!card.pair) assert.equal(hit.attack, attack)
}
function inspect(v, index, lane, action) {
  const { intent, field, hand } = v,
    card = hand[index]
  assert.deepEqual(action.field, field)
  assert.deepEqual(action.move, { card, lane })
  assert.deepEqual(action.intent, intent)
  const { after, results, winner } = action.preview
  const turn = ((field.beat - 1) % 4) + 1
  assert.equal(after.beat, field.beat + 1)
  const posted = { player: { card, lane }, enemy: intent }
  for (const who of sides) {
    const order = posted[who],
      tower = field[who].towers[order.lane]
    const spent = field[who].energy === C.energy.max
    const link = !!tower.last && tower.last !== order.card.element
    const hit = results[order.lane][who]
    const energy = C.energy.after(field[who].energy, spent, link)
    assert.equal(hit.spent, spent)
    assert.equal(after[who].energy, energy)
    if (spent) seen.add('boost-' + who)
    if (order.card.finish && field.beat === 8) seen.add('finish')
    if (tower.hp === 0) {
      seen.add('ruin')
      if (order.card.heal || order.card.element === '水') seen.add('dark-heal')
    }
  }
  if (lane === intent.lane) {
    seen.add('same')
    const side = x => {
      const t = field[x].towers[lane]
      return { ...t, maxHp: t.hp ? t.maxHp : 0, energy: field[x].energy }
    }
    const frame = { stageId: 0, turn, hand, intent: intent.card, player: side('player'), enemy: side('enemy') }
    assert.deepEqual(results[lane], C.rehearse(frame, index, field.player.energy === C.energy.max))
    assert.equal(results[1 - lane], null)
  }
  const excess = { player: 0, enemy: 0 }
  for (const i of lanes)
    for (const who of sides) {
      const other = who === 'player' ? 'enemy' : 'player'
      const own = field[who].towers[i],
        foe = field[other].towers[i]
      const r = results[i],
        post = posted[who].lane === i
      if (!r) {
        assert.deepEqual(after[who].towers[i], own)
        continue
      }
      const a = r[who],
        b = r[other]
      if (!post) split(posted[other].card, foe, own, turn, b.spent, b, a)
      const hp = own.hp ? Math.max(0, own.hp + a.heal - b.damage) : 0
      assert.equal(a.hp, hp)
      assert.equal(a.heal, own.hp ? Math.min(own.maxHp - own.hp, a.heal) : 0)
      assert.deepEqual(after[who].towers[i], {
        hp,
        maxHp: own.maxHp,
        shield: hp ? a.shield : 0,
        charge: post ? a.charge : own.charge,
        last: post ? posted[who].card.element : own.last,
      })
      if (foe.hp) excess[who] += Math.max(0, a.damage - foe.hp - b.heal)
    }
  if (!alive(after.player) && !alive(after.enemy)) {
    seen.add(lane === intent.lane ? 'both-same' : 'both-split')
    if (excess.enemy === excess.player) seen.add('drawn-excess')
    assert.deepEqual(after.tiebreak, excess)
  } else assert.ok(!('tiebreak' in after))
  assert.equal(winner, result(after))
  stats.previews++
}
function allMoves(r) {
  const v = clone(r.view()),
    list = []
  const choices = lanes.filter(i => sides.some(k => v.field[k].towers[i].hp))
  assert.equal(v.record.length, v.field.beat - 1)
  const pending = new Set(ids(v.theirs))
  for (const row of v.record) assert.ok(pending.delete(row.intent.card.id))
  assert.ok(pending.has(v.intent.card.id))
  for (const lane of lanes)
    for (let i = 0; i < 4; i++) {
      const a = r.preview(i, lane)
      if (!choices.includes(lane)) {
        assert.equal(a, null)
        seen.add('shut')
        continue
      }
      inspect(v, i, lane, a)
      list.push([i, lane])
    }
  assert.deepEqual(r.view(), v)
  return list
}

// 按本步之前的账本独立核算，所有其他模式的状态均应原样保留。
function apply(s, r, move) {
  const [i, lane] = move,
    old = clone(r.view()),
    expected = clone(s)
  const t = expected.harbor.active
  const p = r.preview(i, lane)
  assert.ok(p)
  const turn = r.play(s, i, lane)
  assert.deepEqual(turn.action, p)
  t.line += String(i + lane * 4)
  const v = r.view(),
    won = p.preview.winner
  assert.equal(v.winner, won)
  assert.deepEqual(v.field, p.preview.after)
  assert.deepEqual(v.record, [...old.record, p])
  assert.equal(!!v.intent, !won)
  assert.equal(v.hand.length, 4)
  assert.deepEqual(
    v.hand.slice(0, 3),
    old.hand.filter((_, k) => k !== i)
  )
  assert.ok(v.hand.every(c => ids(v.own).includes(c.id) && !v.record.some(x => x.move.card.id === c.id)))
  if (won) {
    const log = expected.harbor
    const win = won === 'player',
      first = win && !log.cleared.includes(t.route)
    const xp = first ? 45 : win ? 12 : 0,
      tickets = first ? 2 : 0,
      bond = +first
    assert.deepEqual(turn.prize, { win, first, xp, tickets, bond })
    delete log.active
    log.last = t
    if (first) log.cleared.push(t.route)
    expected.pool.tickets += tickets
    for (const id of t.team) {
      if (xp) expected.xp[id] = (expected.xp[id] || 0) + xp
      if (bond) expected.bonds[id] = (expected.bonds[id] || 0) + bond
    }
  } else assert.equal(turn.prize, null)
  assert.deepEqual(s, expected)
  stats.actions++
  return turn
}
function play(s, r, mode = 'best', each = false) {
  let turn, stale
  while (r.view().intent) {
    const legal = allMoves(r)
    if (!blocked && legal.length === 4) {
      const lane = 1 - legal[0][1]
      reject(s, () => r.play(s, 0, lane))
      blocked = { s: clone(s), extra: String(lane * 4) }
    }
    const move = mode === 'best' ? best(r) : legal[0]
    if (each) stale = H.resume(s)
    turn = apply(s, r, move)
    if (each) {
      reject(s, () => stale.play(s, ...move))
      s = reload(s)
      const v = r.view()
      if (v.intent) {
        reject(s, () => r.play(s, ...best(r)))
        r = H.resume(s)
        assert.deepEqual(r.view(), v)
      }
    }
  }
  stats.games++
  for (const i of lanes) assert.equal(r.preview(0, i), null)
  const end = clone(s)
  assert.equal(r.play(s, 0, 0), null)
  assert.equal(H.resume(s), null)
  assert.equal(H.leave(s), false)
  assert.deepEqual(H.log(s), r.view())
  assert.deepEqual(s, end)
  assert.ok(s.harbor.last.line.length <= H.limit)
  return { s, prize: turn.prize, winner: r.view().winner }
}
// 不钉死胜局种子，允许后续调整路线强度。
function sample(s, route, target) {
  for (let seed = 1; seed <= 128; seed++) {
    const copy = clone(s),
      r = H.enter(copy, route, seed)
    while (r.view().intent) r.play(copy, ...best(r))
    if (r.view().winner === target) return seed
  }
  assert.fail('未找到验证样本 ' + route + ' ' + target)
}
assert.equal(H.limit, 8)
assert.equal(H.routes.length, 6)
const states = H.routes.map(t => t.gate)
assert.deepEqual(states, [10, 10, 15, 20, 25, 30])
assert.equal(H.valid(null), false)
const fresh = reload(account())
assert.ok(!('harbor' in fresh))
for (const n of [0, 7, 1.5, '1']) reject(fresh, () => H.enter(fresh, n, 0))
for (const seed of [-1, 2 ** 32, 0.5, '1', undefined]) reject(fresh, () => H.enter(fresh, 1, seed))
for (const route of H.routes) {
  const s = account(route.gate - 1)
  reject(s, () => H.enter(s, route.n, 1))
  s.campaign.cleared = route.gate
  const r = open(s, route.n, 0xffffffff)
  assert.deepEqual(H.resume(reload(s)).view(), r.view())
  assert.ok(H.leave(s))
  reject(s, () => r.play(s, ...best(r)))
  assert.equal(H.leave(s), false)
  assert.deepEqual(reload(s).harbor, { cleared: [] })
}
// 敌方应对只取决于场面和我方公开牌表。倒置我方上阵顺序会改变我方起手，公开牌表不变。
for (const { n, captain } of H.routes)
  for (let seed = 0, total = captain.cards.some(c => c.finish) ? 24 : 10; seed < total; seed++) {
    const a = account(),
      b = clone(a)
    b.campaign.team.reverse()
    const left = H.enter(a, n, seed),
      right = H.enter(b, n, seed)
    assert.deepEqual(ids(left.view().own).sort(), ids(right.view().own).sort())
    while (left.view().intent) {
      const l = left.view(),
        r = right.view()
      assert.deepEqual(l.field, r.field)
      assert.deepEqual(l.intent, r.intent)
      const mine = ids(l.hand),
        other = ids(r.hand)
      if (mine.some(k => !other.includes(k))) {
        stats.differentHands++
        // 留终击属于 AI 自身的策略，实际出牌时机也不应暴露玩家的暗手。
        if (l.intent.card.finish) stats[l.field.beat % 4 ? 'earlyFinish' : 'timedFinish']++
      }
      const same = mine.find(k => other.includes(k))
      if (!same) break
      const lane = l.intent.lane
      assert.deepEqual(left.play(a, mine.indexOf(same), lane), right.play(b, other.indexOf(same), lane))
    }
  }
assert.ok(stats.differentHands >= 40 && stats.timedFinish && stats.earlyFinish)
const winning = sample(fresh, 1, 'player')
let finished
{
  let s = clone(fresh)
  for (const { n } of H.routes) {
    const seed = n === 1 ? winning : sample(s, n, 'player')
    const result = play(s, open(s, n, seed), 'best', n === 1 || n === 6)
    assert.ok(result.prize.first)
    s = reload(result.s)
    if (n === 1) finished = clone(s)
  }
  assert.deepEqual(s.harbor.cleared, [1, 2, 3, 4, 5, 6])
  assert.equal(s.pool.tickets - fresh.pool.tickets, 12)
  const replay = play(s, open(s, 1, winning))
  assert.deepEqual(replay.prize, { win: true, first: false, tickets: 0, xp: 12, bond: 0 })
  const seed = sample(s, 6, 'enemy')
  const loss = play(s, open(s, 6, seed))
  assert.equal(loss.winner, 'enemy')
  assert.equal(loss.prize.xp, 0)
  assert.deepEqual(reload(s).harbor.cleared, [1, 2, 3, 4, 5, 6])
}
for (const { n } of H.routes)
  for (let seed = 0; seed < 4; seed++) {
    const s = account()
    if (n === 6) s.campaign.team = [4, 1]
    play(s, open(s, n, seed), seed % 2 ? 'best' : 'left')
  }
// 展示对象可安全用于排版或预览；无论冻结还是副本，任何编辑都不能变成下一拍的输入。
{
  const s = account(),
    r = open(s, 1, winning)
  const start = clone(r.view())
  const v = r.view(),
    a = r.preview(0, v.intent.lane)
  Reflect.set(v.hand[0], 'attack', 999)
  Reflect.set(v.route.captain.cards[0], 'charge', 999)
  Reflect.set(v.intent, 'lane', 1 - v.intent.lane)
  Reflect.set(a.intent.card, 'attack', 999)
  Reflect.set(a.field.player.towers[0], 'hp', 0)
  Reflect.set(a.preview.after.enemy.towers[1], 'hp', 0)
  Reflect.set(v.team, 0, 4)
  Reflect.set(v.own, 0, null)
  Reflect.set(v.theirs, 0, null)
  assert.deepEqual(r.view(), start)
  assert.deepEqual(H.resume(s).view(), start)
  const old = s.harbor.active
  const action = apply(s, r, best(r)).action,
    after = clone(r.view())
  Reflect.set(old.team, 0, 4)
  Reflect.set(action.preview.after.enemy.towers[0], 'hp', 0)
  Reflect.set(action.move, 'lane', 1 - action.move.lane)
  Reflect.set(action.preview.results[action.intent.lane].enemy, 'damage', 999)
  Reflect.set(r.view().record[0].field, 'beat', 7)
  assert.deepEqual(r.view(), after)
  assert.deepEqual(H.resume(s).view(), after)
  for (const [i, lane] of [
    [-1, 0],
    [4, 0],
    [1.5, 1],
    ['0', 1],
    [0, 2],
    [0, -1],
    [0, '1'],
    [0, null],
    [0, undefined],
  ]) {
    assert.equal(r.preview(i, lane), null)
    reject(s, () => r.play(s, i, lane))
  }
  assert.deepEqual(r.view(), after)
  reject(s, () => r.play({ ...s }, ...best(r)))
}
// 已消费或已放弃的旧票即使被缓存重新装回，也不能使原回调重放，不得重复结算。
{
  const s = account(),
    r = open(s, 1, winning)
  while (!r.preview(...best(r)).preview.winner) apply(s, r, best(r))
  const final = best(r),
    contender = H.resume(s),
    cached = { ...s.harbor, cleared: s.harbor.cleared.slice() }
  assert.ok(apply(s, r, final).prize.first)
  const closed = s.harbor
  reject(s, () => contender.play(s, ...final))
  s.harbor = cached
  reject(s, () => contender.play(s, ...final))
  assert.equal(H.resume(s), null)
  s.harbor = closed
  assert.deepEqual(reload(s), finished)
  const abandoned = open(s, 1, winning),
    old = s.harbor.active
  assert.ok(H.leave(s))
  s.harbor.active = old
  reject(s, () => abandoned.play(s, ...best(abandoned)))
  assert.equal(H.resume(s), null)
  assert.ok(H.leave(s))
  const retry = open(s, 1, winning)
  reject(s, () => abandoned.play(s, ...best(abandoned)))
  assert.ok(retry.play(s, ...best(retry)))
}
// 从存档恢复后保留库中票据引用。原地误改种子、奖项归属或清关记录时也不得前进。
{
  const copy = account(),
    draft = open(copy, 1, winning)
  while (!draft.preview(...best(draft)).preview.winner) apply(copy, draft, best(draft))
  for (const edit of [
    t => (t.route = 6),
    t => t.seed++,
    t => t.team.reverse(),
    t => (t.deck = 'tide'),
    t => (t.line = ''),
    t => (t.reserve = 7),
    t => (t.mix = []),
    t => (t.tactics = { 2: 'echo' }),
    (_, log) => log.cleared.push(1),
  ]) {
    const s = clone(copy),
      r = H.resume(s),
      v = clone(r.view())
    edit(s.harbor.active, s.harbor)
    reject(s, () => r.play(s, ...best(r)))
    assert.deepEqual(r.view(), v)
  }
  const s = clone(finished),
    replay = open(s, 1, winning)
  while (!replay.preview(...best(replay)).preview.winner) apply(s, replay, best(replay))
  s.harbor.cleared.length = 0
  reject(s, () => replay.play(s, ...best(replay)))
}

// 结契、合奏、信物、援护、混组分别锁定。中途改远征上阵人选与配装不影响供牌、经验或战报。
for (const gear of ['relic', 'reserve', 'duet']) {
  let s = account()
  assert.ok(C.equipDeck(s.campaign, 'glass', C.weave.make('glass', 0, 'wing', 2, 30)))
  assert.ok(C.equip(s, 2, 'vow'))
  if (gear === 'relic') assert.ok(C.equipRelic(s, 32))
  if (gear === 'reserve') assert.ok(C.equipReserve(s, 7))
  if (gear === 'duet') {
    assert.ok(C.duets.remember(s, 23, 2))
    assert.ok(C.duets.equip(s, 23))
  }
  const run = open(s, 2, 14),
    t = s.harbor.active
  assert.ok(t[gear])
  assert.ok(t.mix && t.tactics)
  const line = clone(run.view())
  s.campaign = { ...C.initial(), cleared: 30, team: [1, 4] }
  const st = reload(s),
    live = H.resume(st)
  assert.deepEqual(live.view(), line)
  const outdated = st.harbor.active
  apply(st, live, best(live))
  Reflect.set(outdated.tactics, 2, 'echo')
  Reflect.set(outdated.mix, 0, 'dawn1')
  assert.deepEqual(H.resume(st).view(), live.view())
  const outcome = play(st, live)
  assert.deepEqual(H.log(reload(outcome.s)).own, line.own)
}
// 可以同时暂停主线传奇、巡夜、牌会与守港。四种模式的进度相互独立。
{
  const s = account(),
    levels = id => 1 + Math.floor(((s.xp[id] || 0) + 30 * (s.pool.copies[id] || 0)) / 100)
  const duel = C.league.begin(s, 4, 'spar', 50)
  assert.ok(C.rival.act(duel, C.hint(duel.battle)).length)
  C.league.record(s, duel)
  const watch = C.watchbook.begin(s, levels, 71)
  assert.ok(C.relay.pick(watch, 0))
  C.watchbook.record(s, watch)
  const b = C.challenge(s, 20, levels, 91, true)
  assert.ok(C.act(b, C.hint(b)).length)
  const snapshot = clone(s)
  const result = play(s, open(s, 1, winning))
  const done = reload(result.s)
  for (const key of ['campaign', 'patrol', 'duels']) assert.deepEqual(done[key], snapshot[key])
  assert.deepEqual(C.league.resume(done).battle, duel.battle)
  assert.deepEqual(C.watchbook.resume(done, levels).battle, watch.battle)
}

// 从当前预演寻找真实例子，不依赖具体血量和奖励航线。保留终击牌至第八拍；
// 其他场次优先消耗两方灯火，覆盖同路双灭、分路双灭及溢伤完全相同的平局。
function witness(kind) {
  const finish = kind === 'finish'
  for (const n of [1, 2, 3, 4, 5, 6])
    for (let seed = 0; seed < 48; seed++) {
      const s = account()
      if (finish) s.campaign.team = [2, 4]
      const r = H.enter(s, n, seed)
      while (r.view().intent) {
        const v = r.view(),
          moves = actions(r)
        const wanted = moves.find(({ move, intent, preview: out }) => {
          if (finish) return v.field.beat === H.limit && move.card.finish
          if (!out.after.tiebreak) return false
          if (kind === 'draw') return out.winner === 'draw'
          return out.winner !== 'draw' && (move.lane === intent.lane) === (kind === 'same')
        })
        const value = a => {
          if (a.preview.winner) return -1000
          const hp = sides.flatMap(k => a.preview.after[k].towers).reduce((sum, t) => sum + t.hp + 3 * !!t.hp, 0)
          if (finish) return hp - 10 * !!a.move.card.finish
          return -hp - (kind === 'split' && a.move.lane === a.intent.lane ? 20 : 0)
        }
        const step = wanted || moves.sort((a, b) => value(b) - value(a))[0]
        const i = ids(v.hand).indexOf(step.move.card.id)
        if (wanted) {
          inspect(v, i, step.move.lane, step)
          const turn = apply(s, r, [i, step.move.lane])
          if (kind === 'draw')
            assert.deepEqual(turn.prize, { win: false, first: false, bond: 0, tickets: 0, xp: 0 })
          if (finish)
            assert.ok(turn.action.preview.results[step.move.lane].player.tags.some(t => t.startsWith('终击')))
          assert.deepEqual(H.log(reload(s)), r.view())
          return
        }
        assert.ok(r.play(s, i, step.move.lane))
      }
    }
  assert.fail('未覆盖 ' + kind)
}
for (const kind of ['same', 'split', 'draw', 'finish']) witness(kind)
for (const name of [
  'same',
  'split',
  'stored',
  'riposte',
  'boost-player',
  'boost-enemy',
  'hold',
  'ruin',
  'shut',
  'dark-heal',
  'both-same',
  'both-split',
  'drawn-excess',
  'finish',
])
  assert.ok(seen.has(name), '未覆盖 ' + name)

// 错误存档要在校验、读取原始 JSON、再次导出三处拒绝。不要用 checksum 代替业务结构测试。
{
  const s = account(10),
    r = open(s, 1, 2)
  apply(s, r, best(r))
  assert.ok(H.valid(s))
  assert.deepEqual(A.read(JSON.stringify(s)).state, s)
  const file = JSON.parse(A.pack(s))
  file.state.harbor.active.line = ''
  assert.throws(() => A.read(JSON.stringify(file)), /[\u4e00-\u9fff]/)
  for (const edit of [
    log => delete log.cleared,
    log => (log.extra = 0),
    log => (log.active = null),
    log => (log.cleared = [1, 1]),
    log => (log.cleared = [3]),
    log => (log.cleared = ['1']),
    log => (log.cleared = null),
    log => (log.last = log.active),
  ])
    bad(s, edit)
  for (const change of [
    { route: 0 },
    { route: 1.1 },
    { route: 7 },
    { route: 3 },
    { seed: -1 },
    { seed: 2 ** 32 },
    { seed: '2' },
    { version: 2 },
    { cleared: 9 },
    { cleared: 11 },
    { team: [2] },
    { team: [1, 8] },
    { team: [2, 2] },
    { team: ['1', 2] },
    { deck: 'nova' },
    { mix: [] },
    { tactics: { 2: 'vow' } },
    { tactics: { 1: 'echo' } },
    { tactics: {} },
    { relic: 8 },
    { reserve: 2 },
    { reserve: 7, relic: 32 },
    { duet: 12 },
    { duet: 23 },
    { field: {} },
    { intent: {} },
    { winner: 'player' },
    { prize: 2 },
    { line: 0 },
    { line: '8' },
    { line: '-1' },
    { line: 'a' },
    { line: '1'.repeat(H.limit + 1) },
  ])
    bad(s, log => Object.assign(log.active, change))
  for (const key of ['route', 'team', 'version', 'line', 'seed', 'deck', 'cleared'])
    bad(s, log => delete log.active[key])
  bad(blocked.s, log => (log.active.line += blocked.extra))
  bad(finished, log => (log.cleared = []))
  bad(finished, log => (log.active = log.last))
  bad(finished, log => (log.last.line = log.last.line.slice(0, -1)))
  bad(finished, log => (log.last.line += '1'))
  bad(finished, log => (log.last.seed = null))
  const premature = clone(s)
  premature.harbor.last = premature.harbor.active
  assert.equal(H.log(premature), null)
  const completed = clone(finished)
  completed.harbor.active = completed.harbor.last
  assert.equal(H.resume(completed), null)
}
console.log('双灯守港通过 · 六线首胜、复战、分路交锋、双灭溢伤、缓存失效、存档及暗牌隔离', stats)
