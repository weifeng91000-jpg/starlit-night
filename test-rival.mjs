// Node 22+。只加载游戏自己的生成包，不需要网络、浏览器、真实存档或账号。
import assert from 'node:assert/strict'
globalThis.window = {}
await import('./campaign.js')
const C = window.Campaign,
  R = C.rival
delete globalThis.window

function profile() {
  const p = { ...C.initial(), team: [1, 3], cleared: 30, deck: 'nova', tactics: { 1: 'vow', 2: 'echo', 3: 'echo' } }
  p.mix = C.weave.make('nova', 1, 'glass', 0, p.cleared)
  return {
    campaign: p,
    pool: { owned: [1, 2, 3, 4, 5, 6, 7, 8] },
    trained: { 4: 1 },
    endings: { 11: { id: 1, venue: 8 } },
  }
}
const snapshot = (x) => JSON.parse(JSON.stringify(x))
const tiers = ['spar', 'crown']
let plays = 0,
  matches = 0,
  reads = 0,
  swaps = 0,
  raises = 0,
  rests = 0,
  ties = 0,
  hidden = 0,
  invalid = 0
assert.equal(R.limit, 17)
assert.deepEqual(R.list(), R.list('spar'))
assert.deepEqual(R.list('unknown'), [])
for (const tier of tiers) {
  const entries = R.list(tier)
  assert.equal(entries.length, 8)
  assert.deepEqual(
    entries.map((s) => s.captain),
    [1, 2, 3, 4, 5, 6, 7, 8],
  )
  const elements = new Set()
  for (const s of entries) {
    assert.equal(s.id, 30 + s.captain)
    assert.equal(R.stage(s.id, tier), s)
    assert.equal(s.tier, tier)
    assert.equal(s.boss, false)
    assert.equal(s.master, undefined)
    assert.equal(s.team[0], s.captain)
    assert.equal(new Set(s.team).size, 2)
    assert.ok(s.team.every((id) => C.heroes[id]))
    assert.equal(s.element, C.heroes[s.captain].element)
    assert.ok(s.title && s.tip && s.rule === R.rule)
    assert.equal(s.cards.length, 14)
    assert.equal(new Set(s.cards.map((m) => m.id)).size, 14)
    const copy = profile()
    copy.campaign = { ...C.initial(), team: s.team.slice(), cleared: 30 }
    assert.ok(C.equipDeck(copy.campaign, s.deck, s.mix))
    for (const [id, key] of Object.entries(s.tactics || {})) assert.ok(C.equip(copy, +id, key))
    const canonical = s.team.flatMap((id) => C.heroCards(id, copy.campaign)).concat(C.deckCards(s.deck, copy.campaign))
    assert.deepEqual(s.cards, canonical)
    for (const card of s.cards) elements.add(card.element)
    if (tier === 'crown') {
      const easy = R.stage(s.id, 'spar')
      assert.notEqual(easy.team[1], s.team[1])
      assert.notDeepEqual(easy.cards.slice(-4), s.cards.slice(-4))
    }
    for (const seed of [1, 12, 87]) {
      const st = profile()
      if (seed === 1) assert.ok(C.equipRelic(st, 8))
      if (seed === 12) assert.ok(C.equipReserve(st, 4))
      assert.ok(C.challenge(st, 20, () => 3, 56, true))
      const original = structuredClone(st)
      let r = R.open(st, s.captain, tier, seed)
      assert.ok(r)
      matches++
      const outcomes = []
      for (let n = 0; r.battle.phase !== 'done'; n++) {
        assert.ok(n < R.limit)
        const b = r.battle,
          v = C.view(b)
        assert.equal(b.version, 5)
        assert.equal(v.stage, s)
        assert.equal(v.master, undefined)
        assert.equal(v.light, undefined)
        assert.equal(v.bonus, 0)
        assert.equal(b.reserve, undefined)
        assert.equal(b.relic, undefined)
        assert.deepEqual(b.mix, st.campaign.mix)
        assert.deepEqual(b.tactics, { 1: 'vow', 3: 'echo' })
        assert.ok(!('hand' in v.enemy) && !('pile' in v.enemy) && !('seed' in v))
        if (v.turn === 1) {
          assert.equal(v.player.shield, 0)
          assert.equal(v.enemy.shield, 0)
        }
        const a =
          v.phase === 'round'
            ? { type: 'next' }
            : seed === 12 && v.canSwap
              ? { type: 'swap', index: 0 }
              : seed === 87 && v.round === 1 && v.turn === 2
                ? { type: 'pass' }
                : C.hint(b)
        const before = structuredClone(b)
        const expected = a.type === 'play' ? C.preview(b, a.index, a.boost) : null
        const events = R.act(r, a)
        assert.ok(events.length)
        if (a.type === 'play') {
          assert.deepEqual(events[0].preview, expected)
          assert.equal(expected.enemy.spent, v.enemy.energy === 3)
          outcomes.push(expected)
          plays++
          if (a.boost) raises++
          if (!expected.player.hp && !expected.enemy.hp) {
            assert.deepEqual(b.overkill, { player: expected.player.overkill, enemy: expected.enemy.overkill })
            ties++
          }
          if (before.player.hand.length > 1 && before.player.pile.length) {
            const p = before.player,
              i = (a.index + 1) % p.hand.length
            ;[p.hand[i], p.pile[0]] = [p.pile[0], p.hand[i]]
            p.pile.reverse()
            before.seed = (before.seed ^ 0xf00d) >>> 0
            assert.ok(C.act(before, a).length)
            assert.deepEqual(before.enemy, b.enemy)
            assert.equal(before.intent, b.intent)
            hidden++
          }
        }
        if (a.type === 'pass') rests++
        if (a.type === 'swap') swaps++
        const ticket = snapshot(R.save(r))
        assert.equal(ticket.log.length, n + 1)
        assert.ok(!('hand' in ticket) && !('enemy' in ticket) && !('battle' in ticket))
        const resumed = R.restore(st, ticket)
        assert.ok(resumed)
        assert.deepEqual(resumed.battle, b)
        assert.deepEqual(R.save(resumed), ticket)
        reads++
        r = resumed
      }
      const frames = C.review(r.battle)
      assert.equal(frames.length, outcomes.length)
      for (const [i, f] of frames.entries()) {
        assert.equal(f.tier, tier)
        assert.equal(R.stage(f.stageId, f.tier), s)
        assert.equal(f.master, undefined)
        assert.deepEqual(C.rehearse(f, f.index, f.boost), outcomes[i])
      }
      const p = { ...st.campaign, battle: r.battle }
      assert.equal(C.finish(p), null)
      assert.equal(C.normalize(p, st.pool.owned, st).battle, null)
      assert.deepEqual(st, original)
      const end = R.save(r)
      assert.deepEqual(R.act(r, { type: 'next' }), [])
      assert.deepEqual(R.save(r), end)
      assert.equal(R.restore(st, { ...end, log: end.log + '1' }), null)
    }
  }
  assert.equal(elements.size, 5)
}
const st = profile()
const r = R.open(st, 5, 'crown', 32)
assert.ok(r)
const blank = R.save(r)
for (const extra of [
  { version: 0 },
  { version: 2 },
  { captain: 0 },
  { captain: 9 },
  { captain: '3' },
  { tier: 'easy' },
  { seed: 1.5 },
  { seed: 2 ** 32 },
  { team: [1, 1] },
  { team: [1, 9] },
  { team: [1, 3, 2] },
  { deck: 'bad' },
  { cleared: 31 },
  { reserve: 4 },
  { relic: 8 },
  { bonus: 2 },
  { winner: 'player' },
  { tactics: { 1: 'rare' } },
  { tactics: { 2: 'echo' } },
  { tactics: { '01': 'vow' } },
  { tactics: {} },
  { mix: ['nova0', 'glass1', 'glass1'] },
  { mix: ['nova2', 'nova0', 'nova1'] },
  { log: '+' },
  { log: 'a1a' },
  { log: 'A' },
  { log: 'aA' },
  { log: 'x' },
  { log: '++' },
  { log: '7' },
  { log: '--' },
  { log: null },
  { log: 'a'.repeat(18) },
]) {
  assert.equal(R.restore(st, { ...blank, ...extra }), null, JSON.stringify(extra))
  invalid++
}
for (const x of [null, {}, undefined, [], false, 0]) assert.equal(R.restore(st, x), null)
for (const a of [
  { type: 'play', index: -1 },
  { type: 'play', index: 0, boost: true },
  { type: 'swap', index: 6 },
  { type: 'next' },
]) {
  assert.deepEqual(R.act(r, a), [])
  assert.deepEqual(R.save(r), blank)
}
assert.equal(R.open(st, 0), null)
assert.equal(R.open(st, 5, 'unknown'), null)
assert.equal(R.open(st, 1, 'spar', -1), null)
st.campaign = { ...C.initial(), cleared: 30 }
assert.deepEqual(R.restore(st, blank).battle, r.battle)
st.pool.owned = [1, 2]
assert.equal(R.restore(st, blank), null)
assert.equal(
  C.challenge(st, 31, () => 2, 1),
  null,
)
assert.equal(C.stages.length, 30)
for (const n of [plays, matches, swaps, raises, reads, rests, ties, hidden, invalid]) assert.ok(n)
console.log('镜像对战通过', { matches, plays, reads, swaps, raises, rests, ties, hidden, invalid })
