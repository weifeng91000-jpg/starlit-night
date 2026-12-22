// node test-relics.mjs                五件主线信物的规则、牌库、读档和隔离
// node test-relics.mjs --balance 256  加跑同关、同队、同种子的信物胜率对照
import assert from 'node:assert/strict'
import { performance } from 'node:perf_hooks'
globalThis.window = {}
for (const module of ['campaign', 'archive', 'summon', 'puzzles']) await import('./' + module + '.js')
const { Campaign: C, Archive: A, Pool, Puzzles: P } = window
delete globalThis.window
const clone = (x) => JSON.parse(JSON.stringify(x))
const all = Object.values(C.heroes).map((h) => h.id)
const teams = all.flatMap((i) => all.filter((j) => i < j).map((j) => [i, j]))
const routes = [
  [8, 1, 11, 12],
  [13, 1, 16, 17],
  [18, 1, 21, 22],
  [32, 2, 33, 34],
  [38, 3, 39, 40],
]
const ids = [0, ...routes.map(([v]) => v)]
const latest = (id) => C.decks.filter((d) => d.unlock < id).at(-1).id
const seedAt = (i) => Math.imul(i + 1, 0x9e3779b9) >>> 0
function story() {
  const st = {
    v: 2,
    campaign: { ...C.initial(), cleared: 30 },
    pool: { ...Pool.initial(), owned: all.slice() },
    moves: { 1: 11, 2: 34, 3: 39 },
    endings: {},
    battles: {},
    dawns: {},
  }
  for (const [venue, id, a, b] of routes) {
    st.battles[id] = st.dawns[id] = true
    for (const last of [a, b]) {
      const page = id === 2 ? 35 : id === 3 ? 41 : last === 22 ? 25 : last
      st.endings[last] = { id, last, venue, page, support: id === 1 ? 2 : 1, flags: {}, picked: {} }
    }
  }
  return A.read(JSON.stringify(st)).state
}
function begin(st, id, team = [1, 2], seed = 0, deck = latest(id)) {
  const b = C.start(st.campaign, id, team, deck, st.pool.owned, seed, undefined, st)
  assert.ok(b)
  return b
}
function stock(side) {
  return [...side.hand, ...side.pile, ...side.used]
}

// 只认收录的十个主线结局。私笺、好感、看过对应页面和通关远征都不能代替。
{
  const st = story()
  const allEndings = st.endings
  st.endings = {}
  st.bonds = { 1: 100, 2: 90, 3: 100 }
  st.letters = { '1-field-0': true, '2-night-1': true }
  const snapshot = clone(st)
  const listing = C.relics(st)
  assert.deepEqual(st, snapshot)
  assert.equal(listing.slot, 3)
  assert.equal(listing.selected, 0)
  assert.equal(listing.options[0].card, listing.base)
  assert.deepEqual(
    listing.options.map((o) => o.id),
    ids,
  )
  assert.deepEqual(
    listing.options.map((o) => o.unlocked),
    [true, false, false, false, false, false],
  )
  for (const o of listing.options) {
    assert.ok(Number.isInteger(o.hero))
    for (const field of ['name', 'place', 'skill', 'story', 'requirement']) assert.equal(typeof o[field], 'string')
    assert.equal(o.current, false)
    if (!o.id) continue
    assert.equal(o.card.kind, '信物')
    assert.equal(o.card.owner, o.hero)
    assert.equal(o.card.hero, 0)
    assert.equal(o.card.venue, o.id)
    assert.ok(o.requirement.includes(o.place) && o.requirement.includes(C.heroes[o.hero].name))
    assert.equal(o.story, '')
    assert.ok(o.skill && o.card.desc)
    assert.ok(!C.equipRelic(st, o.id))
  }
  assert.equal(new Set(listing.options.slice(1).map((o) => o.card.element)).size, 5)
  const memories = new Map()
  for (const [venue, hero, a, b] of routes) {
    for (const last of [a, b]) {
      st.endings = { [last]: allEndings[last] }
      st.moves = {}
      const fallback = C.relics(st).options.find((o) => o.id === venue)
      assert.ok(fallback.story && !fallback.current)
      memories.set(last, fallback.story)
      st.moves = { [hero]: last }
      const { options } = C.relics(st)
      assert.deepEqual(
        options.filter((o) => o.unlocked).map((o) => o.id),
        [0, venue],
      )
      assert.deepEqual(
        options.filter((o) => o.current).map((o) => o.id),
        [venue],
      )
      const p = st.campaign
      assert.ok(C.equipRelic(st, venue))
      assert.equal(p, st.campaign)
      assert.equal(p.relic, venue)
      assert.equal(C.relics(st).selected, venue)
      st.endings = allEndings
      assert.equal(C.relics(st).options.find((o) => o.id === venue).story, memories.get(last))
      const before = clone(st)
      assert.ok(C.equipRelic(st, venue))
      assert.deepEqual(st, before)
      assert.ok(C.equipRelic(st, 0))
      assert.ok(!Object.hasOwn(p, 'relic'))
    }
  }
  assert.equal(new Set(memories.values()).size, 10)
  for (const bad of [{ id: 1, venue: 13 }, { id: 2, venue: 8 }, { id: 1, venue: 8, last: 12 }, true, null]) {
    st.endings = { 11: bad }
    assert.ok(!C.equipRelic(st, 8) && !C.equipRelic(st, 13))
  }
  st.endings = allEndings
  for (const id of [1, 42, '8', 'toString', {}, null, NaN, false, undefined]) {
    assert.equal(C.equipRelic(st, id), false)
    assert.ok(!Object.hasOwn(C.normalize({ ...st.campaign, relic: id }, all), 'relic'))
  }
  const starter = story()
  starter.pool.owned = [1, 2]
  assert.ok(C.equipRelic(starter, 38)) // 支线主角未正式入队，已经收录的结局仍然有效
  assert.ok(begin(starter, 1))
  assert.equal(starter.campaign.battle.relic, 38)
  C.quit(starter.campaign)
  starter.endings = {}
  assert.equal(C.relics(starter).selected, 0)
  assert.equal(C.start(starter.campaign, 1, [1, 2], 'dawn', [1, 2], 1, undefined, starter), null)
  assert.equal(starter.campaign.battle, null)
  assert.ok(C.equipRelic(starter, 0))
}

// 全部 28 支队伍、82 种技能搭配、7 个套装、五种信物与不佩戴。个人专属牌也要保留各自槽位。
{
  const st = story()
  const original = clone(C.decks)
  const storyBefore = clone(st.endings)
  const skills = (id) => (id <= 3 ? ['base', 'echo', 'vow'] : [null])
  const builds = teams.flatMap(([a, b]) => skills(a).flatMap((left) => skills(b).map((right) => ({ team: [a, b], left, right }))))
  assert.equal(builds.length, 82)
  let checks = 0
  for (const { team, left, right } of builds)
    for (const d of C.decks)
      for (const id of ids) {
        const p = st.campaign
        if (left) assert.ok(C.equip(st, team[0], left))
        if (right) assert.ok(C.equip(st, team[1], right))
        assert.ok(C.equipRelic(st, id))
        const { slot, base, selected, options } = C.relics(st, d.id)
        assert.equal(selected, id)
        assert.equal(base, d.cards[3])
        const pack = C.deckCards(d.id, p)
        assert.deepEqual(pack.slice(0, 3), d.cards.slice(0, 3))
        assert.equal(pack[slot], options.find((o) => o.id === id).card)
        const b = begin(st, 30, team, seedAt(checks), d.id)
        assert.equal(b.relic, id || undefined)
        assert.equal(C.view(b).relic, id || undefined)
        assert.deepEqual(C.deckCards(d.id, b), pack)
        const expected = [...team.flatMap((hero) => C.heroCards(hero, b)), ...pack].map((c) => c.id)
        assert.deepEqual(stock(b.player).sort(), expected.sort())
        assert.equal(new Set(expected).size, 14)
        assert.equal(expected.includes(d.id + '3'), !id)
        assert.deepEqual(C.normalize(clone(p), all), p)
        assert.equal(C.equipRelic(st, 0), false)
        assert.equal(C.equipRelic(st, 13), false)
        C.quit(p)
        assert.equal(C.finish(p), null)
        checks++
      }
  assert.equal(checks, 3444)
  assert.deepEqual(st.endings, storyBefore)
  assert.deepEqual(C.decks, original)
  console.log('五个场景的十条解锁路径、原牌及信物共', checks, '种队伍与套组组合通过。')
}

// 比较隐藏牌互换前后的事件。敌方能参考公开选装，但不能因此获知信物在手还是在牌堆。
{
  let hidden = 0,
    changedPlans = 0,
    steps = 0
  const used = new Set()
  for (const venue of ids.slice(1))
    for (const stage of [5, 10, 15, 20, 25, 30])
      for (const team of [
        [1, 2],
        [4, 8],
      ]) {
        const st = story()
        const seed = seedAt(stage + team[0])
        const base = begin(story(), stage, team, seed)
        assert.ok(C.equipRelic(st, venue))
        const b = begin(st, stage, team, seed)
        if (b.intent !== base.intent || b.enemySwapped !== base.enemySwapped) changedPlans++
        // 「以此夜继续」只影响当前提示，不会重选或修改已经洗好的牌。
        st.moves[1] = 21
        assert.equal(C.relics(st).selected, venue)
        assert.equal(C.relics(st).options.find((o) => o.id === 18).current, true)
        while (b.phase !== 'done') {
          const loaded = A.read(A.pack(st)).state
          const restored = C.normalize(loaded.campaign, loaded.pool.owned).battle
          assert.deepEqual(restored, b)
          const action = C.hint(b)
          assert.deepEqual(C.hint(restored), action)
          const forecast = action.type === 'play' ? C.preview(b, action.index) : null
          let hiddenCopy
          if (forecast && b.player.hand.length >= 2) {
            hiddenCopy = clone(b)
            const s = hiddenCopy.player
            const card = 'r' + venue
            const from = s.hand.indexOf(card),
              to = s.pile.indexOf(card)
            const i = from !== -1 && from !== action.index ? from : (action.index + 1) % s.hand.length
            const j = to !== -1 ? to : 0
            if (from === i || to >= 0) hidden++
            ;[s.hand[i], s.pile[j]] = [s.pile[j], s.hand[i]]
            assert.notDeepEqual(s.hand, b.player.hand)
          }
          const events = C.act(b, action)
          assert.deepEqual(C.act(restored, action), events)
          assert.deepEqual(restored, b)
          if (forecast) {
            const clash = events[0]
            assert.deepEqual(clash.preview, forecast)
            if (clash.player.kind === '信物') used.add(clash.player.venue)
            for (const side of ['player', 'enemy'])
              for (const field of ['hp', 'shield', 'charge']) assert.equal(forecast[side][field], b[side][field])
          }
          if (hiddenCopy) {
            assert.deepEqual(C.act(hiddenCopy, action), events)
            assert.deepEqual(hiddenCopy.enemy, b.enemy)
            assert.equal(hiddenCopy.intent, b.intent)
          }
          assert.equal(C.equipRelic(st, 0), false)
          steps++
        }
        const receipt = C.finish(st.campaign)
        assert.ok(!receipt.newTactics)
        assert.equal(C.finish(st.campaign), null)
        assert.equal(st.campaign.relic, venue)
      }
  assert.deepEqual(
    [...used].sort((a, b) => a - b),
    ids.slice(1),
  )
  assert.ok(changedPlans > 0 && hidden > 0)
  console.log(
    '实战与读档逐步核验',
    steps,
    '次。互换信物位置',
    hidden,
    '次不影响敌方决策。公开装备改变了',
    changedPlans,
    '次开场意图或换牌。',
  )
}

// 正在远征时进入借牌残局。追溯全部十八道示范路线后，原局面和进度应一字不变。
{
  const st = story()
  C.equipRelic(st, 32)
  begin(st, 15, [4, 8], 99)
  const original = A.pack(st)
  for (const board of P.boards) {
    const run = P.open(board.id, 30)
    assert.ok(!Object.hasOwn(run.battle, 'relic'))
    assert.ok(!stock(run.battle.player).some((id) => id.startsWith('r')))
    while (run.battle.phase !== 'done') assert.ok(P.act(run, P.guide(run).action).length)
    assert.equal(run.battle.winner, 'player')
  }
  assert.equal(A.pack(st), original)
}

function balance(samples) {
  assert.ok(Number.isInteger(samples) && samples >= 1 && samples <= 2048)
  const t = performance.now()
  const stages = [5, 10, 15, 20, 25, 28, 29, 30]
  const st = story()
  const options = C.relics(st).options
  const wins = ids.map(() => 0),
    used = ids.map(() => 0),
    effects = ids.map(() => 0)
  const pos = ids.map(() => 0),
    neg = ids.map(() => 0)
  const pct = (wins, n) => +((100 * wins) / n).toFixed(2)
  const winRates = (counts, n) => counts.map((w) => pct(w, n)).join('  ')
  const group = Array.from({ length: 3 }, () => ids.map(() => 0))
  console.log('关卡  ' + options.map((o) => o.name).join('  '))
  for (const stage of stages) {
    const stageWins = ids.map(() => 0)
    for (const team of teams) {
      const ssr = team.filter((id) => id <= 3).length
      const records = ids.map(() => 0)
      for (const [j, relic] of ids.entries()) {
        assert.ok(C.equipRelic(st, relic))
        for (let k = 0; k < samples; k++) {
          const b = begin(st, stage, team, seedAt(k))
          while (b.phase !== 'done') {
            const events = C.act(b, C.hint(b))
            const hit = events[0]
            if (hit.type === 'clash' && hit.player.venue) {
              used[j]++
              if (hit.preview.player.tags.some((tag) => tag.startsWith(options[j].skill))) effects[j]++
            }
          }
          if (C.finish(st.campaign).win) records[j]++
        }
        group[ssr][j] += records[j]
        wins[j] += records[j]
        stageWins[j] += records[j]
        if (records[j] > records[0]) pos[j]++
        if (records[j] < records[0]) neg[j]++
      }
    }
    console.log(String(stage).padStart(2, ' '), winRates(stageWins, samples * teams.length))
  }
  const runs = stages.length * teams.length * samples
  console.log('平均', winRates(wins, runs))
  for (const n of [0, 1, 2]) {
    const size = teams.filter((t) => t.filter((id) => id <= 3).length === n).length
    console.log('含 ' + n + ' 位 SSR', winRates(group[n], samples * stages.length * size))
  }
  console.log('优于原组牌的关卡队伍组合数', pos.join('  '))
  console.log('低于原组牌的关卡队伍组合数', neg.join('  '))
  console.log('实际打出次数', used.join('  '))
  console.log('触发协作技次数', effects.join('  '))
  console.log('胜场数', wins.join('  '))
  console.log('共', runs * ids.length, '战，每种配置', runs, '战，用时', Math.round(performance.now() - t), '毫秒。')
  if (samples >= 64)
    for (let j = 1; j < ids.length; j++) {
      assert.ok(pos[j] && neg[j] && effects[j])
      assert.ok(Math.abs(wins[j] - wins[0]) / runs < 0.05)
    }
}
const opt = process.argv.indexOf('--balance')
if (opt >= 0) balance(Number(process.argv[opt + 1] ?? 128))
