// node test-reserve.mjs                       验证角色、编队、规则、公平性和残局隔离
// node test-reserve.mjs --archive             接入正式存档后加跑导入导出与非法数据
// node test-reserve.mjs --balance 192         加跑首领与 28 支队伍的配对模拟
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const here = new URL('./', import.meta.url)
const game = existsSync(new URL('puzzles.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
const archive = new URL('../reserve-save/archive.js', here)
globalThis.window = {}
await import('./campaign.js')
await import(game !== here && existsSync(archive) ? archive : new URL('archive.js', game))
for (const file of ['summon.js', 'puzzles.js']) await import(new URL(file, game))
const { Campaign: C, Pool, Archive: A, Puzzles: P } = window
const all = [1, 2, 3, 4, 5, 6, 7, 8],
  donors = [4, 5, 6, 7, 8]
const ids = [0, ...donors]
const teams = all.flatMap((i) => all.filter((j) => i < j).map((j) => [i, j]))
const clone = (o) => JSON.parse(JSON.stringify(o))
const seed = (i) => Math.imul(i + 1, 0x9e3779b9) >>> 0
const latest = (n) => C.decks.filter((d) => d.unlock < n).at(-1).id
const stock = (s) => [...s.hand, ...s.pile, ...s.used].sort()
const level = () => 3
function profile(cleared = 30, team = [1, 2]) {
  return {
    v: 2,
    pool: { ...Pool.initial(), owned: all.slice() },
    campaign: { ...C.initial(), team: team.slice(), cleared },
    trained: { 4: 1, 5: true, 6: 1, 7: true, 8: 1 },
    xp: {},
    bonds: {},
    battles: { 1: true },
    dawns: { 1: true },
    endings: { 11: { id: 1, page: 11, venue: 8, last: 11, support: 2, flags: {}, picked: {} } },
  }
}
function begin(st, n = 20, i = 0, engine = C) {
  const p = st.campaign
  const b = engine.start(p, n, p.team, p.deck, st.pool.owned, seed(i), level, st)
  assert.ok(b)
  return b
}
function duel(b) {
  let moves = 0
  while (b.phase !== 'done') {
    assert.ok(C.act(b, C.hint(b)).length && ++moves <= 17)
  }
  return Number(b.winner === 'player')
}

// 固定 3 级原技、最新可用套牌、公开提示。三组试验使用互不重叠的种子。
function balance(count) {
  assert.ok(Number.isSafeInteger(count) && count > 0)
  let total = 0
  function series(n, team, id, start, N) {
    const st = profile(n - 1, team),
      p = st.campaign
    p.deck = latest(n)
    assert.ok(id < 0 ? C.equipRelic(st, -id) : C.equipReserve(st, id))
    total += N
    const wins = Array.from({ length: N }, (_, i) => {
      const victory = duel(begin(st, n, i + start))
      C.quit(p)
      return victory
    })
    return wins
  }
  const sum = (a) => a.reduce((s, n) => s + n, 0)
  const pct = (n, N) => ((100 * n) / N).toFixed(1)
  const diff = (a, b) => a.filter((w, i) => w && !b[i]).length
  const heading = ['原组', ...donors.map((id) => C.heroes[id].name)]
  console.log('紫弦和璃歌，各 512 场，胜场/负转胜/胜转负', ...heading, '灯舟绳结')
  for (const n of [10, 15, 20, 25, 30]) {
    const row = [...ids, -8].map((id) => series(n, [1, 2], id, 256, 512))
    console.log(n, ...row.map((a) => [sum(a), diff(a, row[0]), diff(row[0], a)].join('/')))
  }
  console.log('每组', count, '场，21 支合法队伍各自对照，胜率差为百分点')
  for (const n of [10, 15, 20, 25, 30]) {
    const results = teams.map((team) => {
      const wins = ids.map((id) => (team.includes(id) ? null : sum(series(n, team, id, 1280, count))))
      return { team: team.join(''), wins }
    })
    for (const [k, id] of ids.entries()) {
      if (!id) continue
      const legal = results.filter((r) => r.wins[k] !== null)
      assert.equal(legal.length, 21)
      const swing = (r) => r.wins[k] - r.wins[0]
      legal.sort((a, b) => swing(a) - swing(b))
      const label = (r) => r.team + ' ' + r.wins[0] + '→' + r.wins[k]
      const rate = (j) => pct(sum(legal.map((r) => r.wins[j])), legal.length * count)
      console.log(
        n,
        heading[k],
        rate(0) + '→' + rate(k),
        pct(sum(legal.map(swing)), legal.length * count),
        '提升队数',
        legal.filter((r) => swing(r) > 0).length,
        '最好',
        label(legal.at(-1)),
        '最差',
        label(legal[0]),
      )
    }
    const both = results.filter((r) => r.wins[1] !== null && r.wins[2] !== null)
    const gap = (r) => r.wins[1] - r.wins[2]
    both.sort((a, b) => gap(a) - gap(b))
    console.log(
      '两张火牌差异最大的队伍，原/焰/绛',
      ...[both[0], both.at(-1)].map((r) => r.team + ' ' + r.wins.slice(0, 3).join('/')),
    )
  }
  console.log('另一组 1024 场复测，原组/焰姬/绛雪/瑶光/夜莺/艾琳')
  for (const [n, ...team] of [
    [10, 2, 5],
    [15, 1, 6],
    [15, 3, 7],
    [20, 2, 5],
    [20, 2, 7],
    [25, 1, 6],
    [25, 2, 6],
    [25, 6, 7],
    [30, 2, 6],
  ]) {
    console.log(
      n,
      team.join(''),
      ...ids.map((id) => (team.includes(id) ? '-' : sum(series(n, team, id, 1280 + count, 1024)))),
    )
  }
  console.log('模拟结束', total, '场')
}
if (process.argv.includes('--balance')) balance(Number(process.argv[process.argv.indexOf('--balance') + 1]))

// 清单与预览不能改动原牌，4 到 8 编号借原技能，同编号的 8 号信物仍是另一张。
const baseDecks = clone(C.decks)
const baseHeroes = clone(C.heroes)
for (const deck of C.decks) {
  const st = profile(),
    original = clone(st)
  const menu = C.reserves(st, deck.id)
  assert.deepEqual(st, original)
  assert.equal(menu.slot, 3)
  assert.equal(menu.base, deck.cards[3])
  assert.equal(menu.selected, 0)
  assert.deepEqual(
    menu.options.map((o) => o.id),
    ids,
  )
  assert.deepEqual(
    menu.options.slice(1).map((o) => o.card.id),
    ['h44', 'h54', 'h62', 'h74', 'h84'],
  )
  for (const o of menu.options) {
    assert.ok(o.available && o.unlocked && !o.active)
    if (!o.id) {
      assert.equal(o.card, menu.base)
      continue
    }
    assert.equal(o.card, C.reserveCard(o.id))
    assert.equal(o.hero, o.card.hero)
    assert.ok(o.owned && o.trained && o.level === 1 && o.requirement)
    assert.equal(o.name, C.heroes[o.id].name)
    assert.equal(o.card.kind, '技能')
    assert.ok(C.heroes[o.id].cards.includes(o.card))
  }
}
for (const id of donors) {
  const st = profile(4),
    p = st.campaign
  const option = () => C.reserves(st).options.find((o) => o.id === id)
  assert.equal(C.canReserve(st, id), false)
  p.cleared = 5
  assert.ok(C.canReserve(st, id))
  for (const [trained, xp, copies, unlocked] of [
    [false, 99, 0, false],
    [0, 69, 1, false],
    [0, 70, 1, true],
    [0, 0, 4, true],
    [0, 100, 0, true],
    [true, 0, 0, true],
    [1, 0, 0, true],
    ['1', 0, 0, false],
    [2, 0, 0, false],
    [0, '100', 0, false],
    [0, 0, '4', false],
  ]) {
    st.trained[id] = trained
    st.xp[id] = xp
    st.pool.copies[id] = copies
    assert.equal(option().unlocked, unlocked)
    assert.equal(C.canReserve(st, id), unlocked)
    assert.equal(C.equipReserve(st, id), unlocked)
    if (unlocked) assert.equal(p.reserve, id)
    assert.ok(C.equipReserve(st, 0))
  }
  st.trained[id] = 1
  st.xp[id] = 100
  st.pool.copies[id] = 0
  st.pool.owned = all.filter((n) => n !== id)
  assert.ok(!option().owned && !option().unlocked && !C.equipReserve(st, id))
  st.pool.owned = all.slice()
  assert.ok(C.equipRelic(st, 8))
  assert.equal(C.deckCards(p.deck, p)[3].id, 'r8')
  assert.ok(C.equipReserve(st, id))
  assert.equal(p.reserve, id)
  assert.equal(C.reserves(st).selected, id)
  assert.ok(!('relic' in p))
  const before = clone(st)
  assert.ok(!C.equipRelic(st, 38))
  assert.deepEqual(st, before)
  assert.ok(C.equipRelic(st, 8))
  assert.equal(p.relic, 8)
  assert.ok(!('reserve' in p))
  assert.ok(C.equipReserve(st, 0))
  assert.ok(!('reserve' in p || 'relic' in p))
  assert.ok(C.equipReserve(st, id) && C.equipRelic(st, 0))
  assert.equal(C.deckCards(p.deck, p), C.decks[0].cards)
  p.team = [id, 1]
  assert.ok(option().unlocked && option().active && !option().available)
  assert.ok(!C.equipReserve(st, id))
  assert.ok(C.canReserve(st, id, [1, 2]))
  assert.ok(!C.canReserve(st, id, [1, 1]))
}
for (const id of [
  1,
  2,
  3,
  9,
  -1,
  '4',
  4.5,
  'toString',
  'constructor',
  false,
  true,
  NaN,
  null,
  undefined,
  [],
  {},
]) {
  const st = profile()
  assert.ok(C.equipRelic(st, 8))
  const before = clone(st)
  assert.equal(C.reserveCard(id), null)
  assert.ok(!C.canReserve(st, id) && !C.equipReserve(st, id))
  assert.deepEqual(st, before)
}
assert.equal(C.reserveCard(0), null)
assert.equal(C.equipReserve({}, 0), false)
assert.equal(C.canReserve(undefined, 4), false)
assert.equal(C.reserves(null).selected, 0)

// 对每支队伍穷举能装备的结契技能、七套战术、五个援护，确保没有重复技能 ID。
const variants = (id) => (id < 4 ? ['base', 'echo', 'vow'] : ['base'])
let combinations = 0,
  rejected = 0
for (const team of teams)
  for (const a of variants(team[0]))
    for (const b of variants(team[1])) {
      const st = profile(30, team),
        p = st.campaign
      if (team[0] < 4) assert.ok(C.equip(st, team[0], a))
      if (team[1] < 4) assert.ok(C.equip(st, team[1], b))
      for (const deck of C.decks)
        for (const id of ids) {
          p.deck = deck.id
          if (team.includes(id)) {
            const old = clone(p)
            assert.ok(!C.equipReserve(st, id))
            assert.deepEqual(p, old)
            rejected++
            continue
          }
          assert.ok(C.equipReserve(st, id))
          const snapshot = clone(p)
          const current = begin(st, 30, combinations++)
          assert.deepEqual(C.normalize(clone(p), all, st), p)
          assert.deepEqual(C.normalize(clone(p), all), p)
          const v = C.view(current)
          assert.deepEqual(v.team, team)
          assert.equal(v.reserve, id || undefined)
          if (!id) for (const state of [p, current, v]) assert.ok(!('reserve' in state))
          const extra = C.deckCards(deck.id, current)
          assert.equal(extra.length, 4)
          assert.deepEqual(extra.slice(0, 3), deck.cards.slice(0, 3))
          assert.equal(extra[3], C.reserveCard(id) || deck.cards[3])
          const recipe = team
            .flatMap((hero) => C.heroCards(hero, current))
            .concat(extra)
            .map((c) => c.id)
          assert.equal(recipe.length, 14)
          assert.equal(new Set(recipe).size, 14)
          assert.deepEqual(stock(current.player), recipe.sort())
          assert.deepEqual(stock(current.enemy), C.stages[29].cards.map((c) => c.id).sort())
          const frozen = clone(p)
          assert.ok(!C.equipReserve(st, 0) && !C.equipReserve(st, 4) && !C.equipRelic(st, 8))
          assert.deepEqual(p, frozen)
          C.quit(p)
          assert.deepEqual(p, { ...snapshot, sequence: snapshot.sequence + 1 })
        }
    }
assert.equal(combinations, 2989)
assert.equal(rejected, 455)
console.log('编队、技能和套牌已验证', combinations, '组，拦截上阵冲突', rejected, '组')

// 不允许伪造等级、队伍、援护牌或叠加信物。失败不能改动原队、旧牌和序号。
function blocked(st, team = st.campaign.team, owned = st.pool.owned, full = st) {
  const p = st.campaign,
    copy = structuredClone(st)
  assert.equal(
    C.start(p, 1, team, p.deck, owned, 1, () => 99, full),
    null,
  )
  assert.deepEqual(st, copy)
}
for (const id of [null, 0, -1, 1, 3, '7', 5.1, true, {}, [], 9, 'constructor', NaN]) {
  const st = profile()
  st.campaign.reserve = id
  blocked(st)
  assert.ok(!('reserve' in C.normalize(st.campaign, all, st)))
}
for (const id of donors) {
  const st = profile(),
    p = st.campaign
  assert.ok(C.equipReserve(st, id))
  blocked(st, [1, id])
  blocked(
    st,
    p.team,
    all.filter((n) => n !== id),
  )
  blocked(st, p.team, all, null)
  assert.equal(
    C.start(p, 1, p.team, p.deck, all, 1, () => 99),
    null,
  )
  p.relic = 8
  blocked(st)
  const cleaned = C.normalize(p, all, st)
  assert.equal(cleaned.relic, 8)
  assert.ok(!('reserve' in cleaned))
  delete p.relic
  p.cleared = 4
  blocked(st)
  assert.ok(!('reserve' in C.normalize(p, all)))
  p.cleared = 5
  st.trained[id] = false
  blocked(st)
  assert.ok(!('reserve' in C.normalize(p, all, st)))
  st.xp[id] = 100
  assert.ok(C.canReserve(st, id))
  const b = begin(st, 6)
  const old = clone(p)
  for (const damage of [
    (s) => {
      delete s.campaign.battle.reserve
    },
    (s) => {
      s.campaign.battle.reserve = 0
    },
    (s) => {
      s.campaign.battle.reserve = '5'
    },
    (s) => {
      s.campaign.battle.reserve = 1
    },
    (s) => {
      s.campaign.battle.reserve = id === 4 ? 8 : 4
    },
    (s) => {
      s.campaign.battle.relic = 8
    },
    (s) => {
      s.campaign.battle.team = [id, 1]
    },
    (s) => {
      s.campaign.battle.player.pile[0] = s.campaign.battle.player.hand[0]
    },
    (s) => {
      s.campaign.battle.player.pile.push('h11')
    },
    (s) => {
      s.campaign.battle.player.pile.pop()
    },
    (s) => {
      s.pool.owned = all.filter((i) => i !== id)
    },
    (s) => {
      s.xp[id] = 99
    },
  ]) {
    const bad = clone(st)
    damage(bad)
    assert.equal(C.normalize(bad.campaign, bad.pool.owned, bad).battle, null)
    if (process.argv.includes('--archive')) assert.throws(() => A.read(JSON.stringify(bad)))
  }
  const valid = clone(st)
  valid.campaign.team = [1, id]
  const restored = C.normalize(valid.campaign, all, valid)
  assert.ok(!('reserve' in restored))
  assert.deepEqual(restored.battle, b)
  assert.deepEqual(p, old)
  C.quit(p)
  assert.equal(C.normalize(old, all, st).battle.reserve, id)
  p.team = [id, 2]
  assert.equal(C.deckCards(p.deck, p), C.decks[0].cards)
  assert.ok(!('reserve' in C.normalize(p, all, st)))
  assert.ok(C.equipReserve(st, 0))
  assert.equal(new Set(stock(begin(st, 6).player)).size, 14)
}

if (process.argv.includes('--archive')) {
  for (const id of donors) {
    const st = profile(5),
      p = st.campaign
    const roundTrip = () => assert.deepEqual(A.read(A.pack(st)).state.campaign, p)
    roundTrip()
    assert.ok(C.equipReserve(st, id))
    roundTrip()
    for (const damage of [
      (s) => {
        s.campaign.reserve = '4'
      },
      (s) => {
        s.campaign.reserve = 0
      },
      (s) => {
        s.campaign.relic = 8
      },
      (s) => {
        s.campaign.team = [id, 2]
      },
      (s) => {
        s.campaign.cleared = 4
      },
      (s) => {
        s.trained[id] = false
      },
      (s) => {
        s.pool.owned = all.filter((i) => i !== id)
      },
    ]) {
      const bad = clone(st)
      damage(bad)
      assert.throws(() => A.pack(bad))
      assert.throws(() => A.read(JSON.stringify(bad)))
    }
    st.trained[id] = false
    st.xp[id] = 100
    const b = begin(st, 6, id)
    roundTrip()
    while (b.phase !== 'done') {
      assert.ok(C.act(b, C.hint(b)).length)
      roundTrip()
    }
    C.finish(p)
    roundTrip()
  }
  console.log('援护存档与异常数据通过')
}

// 只在内存里给 AI 和提示的入口加读取检查。允许知道剩余张数，禁止看底牌、对方手牌和种子。
// 先决定换牌，再允许换牌函数抽一张。用未插桩代码逐拍比对事件和最终快照。
function guardedEngine() {
  let plans = 0,
    hints = 0,
    swaps = 0
  const conceal = (list) =>
    new Proxy(list, {
      get(a, k) {
        if (k === 'length') return a.length
        assert.fail('读取了隐藏牌 ' + String(k))
      },
    })
  function guard(b, me) {
    if (me === 'enemy') plans++
    else hints++
    const side = (k) =>
      new Proxy(b[k], {
        get(s, key) {
          if (key === 'pile' || (k !== me && key === 'hand')) return conceal(s[key])
          return s[key]
        },
      })
    const player = side('player'),
      enemy = side('enemy')
    return new Proxy(b, {
      get(state, key) {
        assert.notEqual(key, 'seed')
        return key === 'player' ? player : key === 'enemy' ? enemy : state[key]
      },
    })
  }
  const source = readFileSync(new URL('campaign.js', here), 'utf8')
    .replace('function plan(b, events) {', "function plan(raw, events) { const b=__testConcealDraws(raw,'enemy')")
    .replace('swap(b.enemy, action.index)', '__testCheckSwap(raw,action,swap)')
    .replace('function hint(b) {', "function hint(raw) { const b=__testConcealDraws(raw,'player')")
  const w = {}
  Function(
    'window',
    '__testConcealDraws',
    '__testCheckSwap',
    source,
  )(w, guard, (b, action, swap) => {
    assert.ok(b.enemySwapped && action.type === 'swap')
    swaps++
    swap(b.enemy, action.index)
  })
  return {
    engine: w.Campaign,
    report() {
      assert.ok(plans && hints && swaps)
      console.log('隐藏信息读取检查通过', { plans, hints, swaps })
    },
  }
}
const { engine, report } = guardedEngine()
for (const id of donors)
  for (const stage of C.stages)
    for (let i = 0; i < 4; i++) {
      const st = profile(Math.max(5, stage.id - 1))
      st.campaign.deck = latest(stage.id)
      assert.ok(C.equipReserve(st, id))
      const test = begin(clone(st), stage.id, i, engine)
      const b = begin(st, stage.id, i)
      while (b.phase !== 'done') {
        const action = C.hint(b)
        assert.deepEqual(engine.hint(test), action)
        assert.deepEqual(engine.act(test, action), C.act(b, action))
      }
      assert.deepEqual(test, b)
    }
report()

// 结算只记两位主战的结契牌。首胜、复战、让局、撤退及断点重载都只结算一次。
for (const id of donors) {
  let wonWithSupport = 0,
    paid = 0,
    losses = 0
  for (let i = 0; i < 24; i++) {
    const st = profile(9),
      p = st.campaign
    p.deck = latest(10)
    assert.ok(C.equipReserve(st, id) && C.equip(st, 1, 'echo') && C.equip(st, 2, 'echo'))
    const before = clone(st)
    const b = begin(st, 10, i)
    while (b.phase !== 'done') {
      const restored = C.normalize(clone(p), all, st).battle
      assert.deepEqual(restored, b)
      const action = C.hint(b)
      assert.deepEqual(C.act(restored, action), C.act(b, action))
      assert.deepEqual(restored, b)
    }
    assert.deepEqual(C.normalize(clone(p), all, st).battle, b)
    const result = C.finish(p)
    assert.equal(C.finish(p), null)
    assert.equal(p.reserve, id)
    assert.deepEqual(b.team, [1, 2])
    assert.deepEqual({ ...st, campaign: before.campaign }, before)
    const expected = b.player.used.filter((k) => ['s1e', 's2e'].includes(k) && result.win)
    assert.deepEqual(result.newTactics?.map((c) => c.id) || [], expected)
    assert.deepEqual(p.earned || [], expected)
    if (result.win) {
      assert.ok(result.first && result.tickets === 3 && p.cleared === 10)
      assert.deepEqual(
        result.unlocked,
        C.decks.filter((d) => d.unlock === 10).map((d) => d.id),
      )
      if (b.player.used.includes(C.reserveCard(id).id)) wonWithSupport++
      paid += expected.length
      const rematch = begin(st, 10, i)
      assert.equal(duel(rematch), 1)
      const again = C.finish(p)
      assert.ok(!again.first && again.tickets === 1 && !again.newTactics)
    } else {
      losses++
      assert.ok(!result.first && !result.tickets && p.cleared === 9 && !p.earned)
    }
  }
  assert.ok(wonWithSupport && paid && losses)
  const st = profile(),
    p = st.campaign
  assert.ok(C.equipReserve(st, id))
  const b = C.start(p, 1, p.team, p.deck, all, 1, (k) => (k === id ? 99 : 1), st)
  assert.equal(b.bonus, 0)
  C.quit(p)
  assert.equal(C.finish(p), null)
  assert.ok(!C.normalize({ ...p, battle: b }, all, st).battle)
  const forced = begin(st, 1)
  for (const type of ['pass', 'next', 'pass']) assert.ok(C.act(forced, { type }).length)
  assert.deepEqual(C.finish(p), { stageId: 1, first: false, win: false, tickets: 0, unlocked: [] })
}

// 同时开着正式战斗和星盘残局。所有残局始终使用自己的原生配方。
{
  const st = profile()
  assert.ok(C.equipReserve(st, 7))
  begin(st, 30)
  const unchanged = clone(st)
  for (const board of P.boards) {
    const run = P.open(board.id, 30)
    assert.ok(!('reserve' in run.battle))
    const v = C.view(run.battle)
    assert.equal(C.deckCards(v.deck, run.battle), C.decks.find((d) => d.id === v.deck).cards)
    while (run.battle.phase !== 'done') assert.ok(P.act(run, P.guide(run).action).length)
    assert.equal(run.battle.winner, 'player')
  }
  assert.deepEqual(st, unchanged)
}
assert.deepEqual(C.heroes, baseHeroes)
assert.deepEqual(C.decks, baseDecks)
delete globalThis.window
console.log('援护规则、奖励、断点恢复与 18 题隔离通过')
