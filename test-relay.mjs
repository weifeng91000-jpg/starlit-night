// node test-relay.mjs · 用与游戏相同的生成包，覆盖八条路线和相邻两更的灯规。
import assert from 'node:assert/strict'
globalThis.window = {}
await import('./campaign.js')
const C = window.Campaign,
  R = C.relay
delete globalThis.window

const level = () => 3
const state = () => ({ campaign: { ...C.initial(), cleared: 15, deck: 'glass' }, pool: { owned: [1, 2, 3] } })
const st = state()
const blank = R.save(R.open(st, level, 0))
assert.equal(R.limit, 20)
assert.equal(R.open({ ...st, campaign: { ...st.campaign, cleared: 14, deck: 'wing' } }, level, 1), null)
for (const log of ['1', 'L+', 'LL', 'RaA', 'Raa', 'R!', 'L0', 'L12345', 'L'.repeat(R.limit + 1)]) {
  assert.equal(R.restore(st, level, { ...blank, log }), null, log)
}
for (const extra of [
  { version: 0 },
  { seed: -1 },
  { cleared: 16 },
  { winner: 'player' },
  { team: [1, 1] },
  { mix: ['glass2', 'wing0', 'wing0'] },
]) {
  assert.equal(R.restore(st, level, { ...blank, ...extra }), null)
}

const seen = { player: new Set(), enemy: new Set() }
let swaps = 0,
  plays = 0,
  boosts = 0,
  restores = 0
// 不带信物，去掉灯规复算同一帧。盾量还原到格挡前，避免把对手新增的攻击误算进加盾量。
function checkLights(frame, expected) {
  const { index, boost } = frame
  assert.deepEqual(C.rehearse(frame, index, boost), expected)
  const dark = C.rehearse({ ...frame, light: undefined }, index, boost)
  for (const side of ['player', 'enemy']) {
    const x = expected[side],
      base = dark[side]
    assert.deepEqual(
      x.lit,
      frame.light.filter((id) => x.tags.includes(R.lights[id].tag)),
    )
    x.lit.forEach((id) => seen[side].add(id))
    const on = (id) => Number(x.lit.includes(id))
    assert.equal(x.attack - base.attack, 2 * on('edge') + 3 * on('ember') + 2 * on('star'))
    assert.equal(
      x.shield + x.blocked - base.shield - base.blocked,
      2 * on('bow') + 3 * on('echo') + 2 * on('moon'),
    )
    assert.equal(x.charge - base.charge, 2 * on('tide'))
    assert.equal(x.reflect - base.reflect, 2 * on('guard'))
  }
}
function resume(st, run) {
  const ticket = JSON.parse(JSON.stringify(R.save(run)))
  assert.ok(ticket.log.length <= R.limit)
  const restored = R.restore(st, level, ticket)
  assert.ok(restored)
  assert.deepEqual(R.view(restored), R.view(run))
  restores++
  return restored
}

const nights = 24
for (let i = 0; i < nights; i++) {
  const st = state(),
    p = st.campaign
  p.team = [
    [1, 2],
    [1, 3],
    [2, 3],
  ][i % 3]
  if (i % 2) {
    p.cleared = 30
    assert.ok(C.equipDeck(p, 'nova', C.weave.make('nova', i % 3, 'glass', (i + 1) % 3, 30)))
  }
  let run = R.open(st, level, 555 + i),
    last
  const previews = []
  for (let w = 0; w < 3; w++) {
    const pair = R.view(run).routes[w],
      side = (i >> w) & 1
    assert.notEqual(pair[0].light, pair[1].light)
    assert.notEqual(pair[0].stage.chapter, pair[1].stage.chapter)
    const { light, stage } = pair[side]
    assert.ok(stage.id <= p.cleared && stage.cards.length === 14 && stage.boss === (w === 2))
    const b = R.pick(run, side)
    assert.deepEqual(C.view(b).light, last ? [last, light] : [light])
    last = light
    assert.equal(C.view(b).canPass, false)
    assert.deepEqual(R.act(run, { type: 'pass' }), [])
    assert.deepEqual(R.act(run, { type: 'play', index: 0, boost: true }), [])
    const before = C.view(b),
      swap = { type: 'swap', index: i % 6 }
    assert.equal(R.act(run, swap)[0].type, 'swap')
    const after = C.view(b)
    assert.equal(after.intent.id, before.intent.id)
    assert.equal(after.turn, before.turn)
    assert.equal(after.hand.length, before.hand.length)
    assert.notEqual(after.hand[swap.index].id, before.hand[swap.index].id)
    assert.equal(after.canSwap, false)
    assert.deepEqual(R.act(run, swap), [])
    swaps++
    run = resume(st, run)
    let turns = 0
    while (run.phase === 'play') {
      assert.ok(++turns <= 4)
      const a = C.hint(run.battle)
      assert.equal(a.type, 'play')
      const preview = C.preview(run.battle, a.index, !!a.boost)
      const [event] = R.act(run, a)
      assert.deepEqual(event.preview, preview)
      previews.push(preview)
      plays++
      if (a.boost) boosts++
      if (turns === 1) run = resume(st, run)
    }
    assert.equal(run.phase, w === 2 ? 'done' : 'result')
    run = resume(st, run)
    if (w < 2) assert.ok(R.next(run))
  }
  const ticket = R.save(run),
    movie = R.replay(st, level, ticket)
  assert.equal(movie.steps.length, ticket.log.length)
  assert.equal(movie.steps.filter((step) => step.action?.type === 'swap').length, 3)
  assert.equal(movie.won, movie.wins >= 2)
  assert.deepEqual(movie.history, R.view(run).history)
  const frames = movie.frames.flat()
  assert.equal(frames.length, previews.length)
  frames.forEach((f, j) => checkLights(f, previews[j]))
  assert.equal(C.rehearse({ ...frames[0], light: ['bad'] }, 0), null)
  assert.equal(R.restore(st, level, { ...ticket, log: ticket.log + '+' }), null)
}
for (const hits of Object.values(seen)) assert.deepEqual(hits, new Set(Object.keys(R.lights)))
assert.ok(boosts > 0)
console.log('巡夜通过', { nights, plays, swaps, boosts, restores })
