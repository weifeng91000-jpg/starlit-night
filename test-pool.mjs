import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
const { initial, draw, odds } = runInNewContext(
  readFileSync(new URL('summon.js', import.meta.url), 'utf8') + ';window.Pool',
  { window: {} },
)
const fresh = initial()
assert.deepEqual({ ...odds(fresh) }, { UR: 5, SSR: 30, SR: 65 })
assert.equal(draw(fresh, 10).length, 0)
assert.equal(draw(fresh, 1, () => 0.1)[0].id, 3)
assert.equal(fresh.tickets, 0)
assert.equal(fresh.draws, 1)
assert.equal(draw(fresh, 1).length, 0)
const test = initial()
test.tickets = 21
const rarities = draw(test, 9, () => 0.99).map((r) => r.rank)
assert.ok(rarities.every((r) => r === 'SR'))
assert.equal(test.copies[8], 8)
assert.deepEqual({ ...odds(test) }, { UR: 5, SSR: 95, SR: 0 })
assert.equal(draw(test, 1, () => 0.99)[0].rank, 'SSR')
draw(test, 9, () => 0.99)
assert.deepEqual({ ...odds(test) }, { UR: 100, SSR: 0, SR: 0 })
assert.equal(draw(test, 1, () => 0.99)[0].rank, 'UR')
assert.equal(test.noUR, 0)
assert.equal(test.srStreak, 0)
const base = initial()
base.tickets = 100
base.rates = { UR: 0, SSR: 0, SR: 100 }
const samples = draw(base, 100)
assert.equal(samples.filter((r) => r.rank === 'UR').length, 5)
assert.equal(samples.filter((r) => r.rank === 'SSR').length, 5)
assert.equal(base.history.length, 40)
assert.equal(base.draws, 100)
const alt = initial()
alt.tickets = 20
alt.rates = { UR: 25, SSR: 75, SR: 0 }
assert.equal(draw(alt, 1, () => 0.2499)[0].id, 4)
assert.equal(draw(alt, 1, () => 0.25)[0].id, 1)
assert.equal(alt.copies[1], 1)
const t = initial()
t.owned.push(4)
assert.equal(odds(t).UR, 0)
assert.notEqual(draw(t, 1, () => 0)[0].id, 4)
console.log('首抽、调整爆率、余额、重复角色、保底和重置通过')
