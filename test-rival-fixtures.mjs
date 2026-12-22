// 同一对手和同一发牌种子的三类翻盘，另验最长合法票据。只依赖 campaign.js。
import assert from 'node:assert/strict'
globalThis.window = {}
await import('./campaign.js')
const C = window.Campaign,
  R = C.rival
delete globalThis.window
const st = { campaign: { ...C.initial(), cleared: 30 }, pool: { owned: [1, 2, 3] } }
const fight = { version: 1, captain: 5, tier: 'crown', seed: 4118993494, cleared: 30 }
for (const [team, deck, log, score] of [
  [[1, 2], 'dawn', '14C+45B1', '0-2'],
  [[1, 2], 'oath', '14C+45C+1C1C', '2-1'],
  [[2, 3], 'nova', '13D3+E1C+43C1', '1-2'],
  [[1, 2], 'nova', '14C+45A+2E4', '2-1'],
  [[1, 2], 'nova', '61C+6E+5C2', '1-2'],
]) {
  const ticket = { ...fight, team, deck, log }
  const r = R.restore(st, ticket)
  assert.deepEqual(R.save(r), ticket)
  assert.equal(r.battle.phase, 'done')
  assert.equal(r.battle.player.wins + '-' + r.battle.enemy.wins, score)
}
const max = { ...fight, captain: 2, seed: 7, team: [1, 2], deck: 'glass', log: 'a6312+a4312+a1211' }
assert.equal(max.log.length, R.limit)
for (let n = 0; n <= R.limit; n++) {
  const ticket = { ...max, log: max.log.slice(0, n) }
  assert.deepEqual(R.save(R.restore(st, ticket)), ticket)
}
assert.equal(R.restore(st, { ...max, log: max.log + '1' }), null)
console.log('五场固定对照与最长票据 18 个前缀通过')
