// 传奇决胜拍允许余牌必败的对手盲换，不看暗牌。
import assert from 'node:assert/strict'
globalThis.window = {}
await import('./campaign.js')
const C = window.Campaign
delete globalThis.window
const st = {
  campaign: { ...C.initial(), cleared: 30, team: [2, 4], deck: 'glass' },
  pool: { owned: [1, 2, 3, 4] },
}
const b = C.challenge(st, 20, () => 3, 88, true)
for (const c of '5e1D1+5D31+B3') {
  const a =
    c === '+'
      ? { type: 'next' }
      : c === 'e'
        ? { type: 'swap', index: 4 }
        : { type: 'play', index: '123456ABCDEF'.indexOf(c) % 6, boost: 'ABCDEF'.includes(c) }
  assert.ok(C.act(b, a).length)
}
assert.equal(b.round, 3)
assert.equal(b.turn, 3)
assert.equal(b.enemySwapped, false)
const go = { type: 'play', index: 0, boost: true }
let tested = 0
// 按公开信息决策。交换敌方未知牌堆的先后和我方暗牌，已承诺的换牌动作保持一致。
for (const reverse of [false, true])
  for (const reserve of [-1, 0, 1]) {
    const copy = structuredClone(b)
    if (reverse) copy.enemy.pile.reverse()
    if (reserve >= 0) {
      const p = copy.player
      ;[p.hand[1], p.pile[reserve]] = [p.pile[reserve], p.hand[1]]
    }
    const locked = structuredClone(copy)
    locked.enemySwapped = true
    C.act(locked, go)
    assert.equal(locked.intent, 'mirror3')
    assert.equal(C.preview(locked, 0).winner, 'player')
    const events = C.act(copy, go)
    assert.deepEqual(
      events.map((e) => e.type),
      ['clash', 'swap'],
    )
    assert.equal(events[1].side, 'enemy')
    assert.equal(copy.enemy.pile.at(-1), 'mirror3')
    assert.equal(copy.intent, reverse ? 'kite5' : 'mirror5')
    assert.equal(copy.enemySwapped, true)
    if (!reverse) assert.equal(C.preview(copy, 0).winner, 'enemy')
    tested++
  }
console.log('传奇末拍通过 · 原折射必败，' + tested + ' 种隐藏状态均先承诺换牌')
