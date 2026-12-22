// node test-debrief.mjs · 真实远征规则与残局，纯内存，不接触本机进度。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('campaign.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const name of ['campaign', 'puzzles', 'frontier-art']) await import(new URL(name + '.js', game))
await import('./debrief.js')
const { Campaign: C, Puzzles: P, Debrief: D } = window
delete globalThis.window
const seed = (i) => Math.imul(i + 1, 0x9e3779b9) >>> 0
const latest = (n) => C.decks.filter((d) => d.unlock < n).at(-1).id
const enter = (n, i) =>
  C.start({ ...C.initial(), cleared: n - 1 }, n, [1, 2], latest(n), [1, 2], seed(i), () => 3)
const forbid = (object, ...keys) => {
  for (const key of keys)
    Object.defineProperty(object, key, { enumerable: true, get: () => assert.fail('读取了非公开信息 ' + key) })
  return Object.freeze(object)
}
const state = (out) => [out.player.hp, out.enemy.hp, out.player.shield, out.enemy.shield]
const shown = (card) => [card.hp, card.enemyHp, card.shield, card.enemyShield]

// 第 20 关第 2 局第 2 拍。出牌前的公开画面来自实际引擎，敌方手牌和牌堆均不可访问。
const demo = enter(20, 9)
for (const c of '432+2') assert.ok(C.act(demo, c === '+' ? { type: 'next' } : { type: 'play', index: +c }).length)
const before = C.view(demo)
forbid(before.player, 'hand', 'pile', 'used')
forbid(before.enemy, 'hand', 'pile', 'used')
forbid(before, 'seed', 'stage')
const events = C.act(demo, { type: 'play', index: 3 })
const actual = structuredClone(events)
const snap = JSON.stringify(demo)
const note = D.find(before, events, 19)
assert.deepEqual([note.round, note.turn, note.intent.name, note.lesson], [2, 2, '逆弦', 11])
assert.deepEqual([note.played.name, ...shown(note.played)], ['回光', 13, 11, 3, 0])
assert.deepEqual([note.other.name, ...shown(note.other)], ['追星连珠', 17, 1, 0, 5])
assert.deepEqual([note.blocked, note.reflected], [5, 2])
assert.equal(JSON.stringify(demo), snap)
assert.deepEqual(events, actual)
assert.equal(D.find(before, [], 19), null)
assert.equal(D.find(C.view(demo), events, 19), null)
assert.equal(D.find(before, events, -1), null)
assert.deepEqual([0, 6, 7, 16, 17].map((n) => D.find(before, events, n).lesson), [1, 1, 5, 5, 11])
assert.doesNotMatch(JSON.stringify(note), /"seed"|"pile"|"hand"|"used"|"log"|"path"/)

// 结算页重载时不推断之前的手牌。弹窗重新核对题目开放，并区分首解与复习。
assert.match(D.entry(null), /data-ft="atlas"/)
assert.equal(D.panel(null, 30), '')
assert.match(D.entry(note), /data-ft="debrief".*aria-haspopup="dialog"/)
assert.doesNotMatch(D.panel(note, 16), /drill-/)
const panel = D.panel(note, 17, () => false)
for (const word of ['回光', '追星连珠', '逆弦', '映月', '反伤', P.boards[10].title])
  assert.ok(panel.includes(word))
for (const action of ['close', 'drill-11']) assert.ok(panel.includes('data-ft="' + action + '"'))
assert.match(D.panel(note, 17, (id) => id === 11), /复习/)
assert.equal((panel.match(/scope="row"/g) || []).length, 4)
assert.equal((panel.match(/scope="col"/g) || []).length, 3)
assert.doesNotMatch(panel, /必胜|唯一解|胜率|undefined|NaN|onclick|data-ft="(?:play|puzzle|swap|yield)"/)
const edited = structuredClone(note)
edited.other.name = '<img src=x onerror=1>'
assert.doesNotMatch(D.panel(edited, 30), /<img/)
assert.match(D.panel(edited, 30), /&#60;img/)

// 交叉核对全部 30 关与 7 牌组。每张备选牌都必须当时在手，并且与出牌前完整预览一致。
// 借助旁路副本验证复盘不会改变出牌结果、敌人意图、牌序、结算或奖励。
const lessons = new Set(), kits = new Set(), venues = new Set(), partners = new Set()
let compared = 0, counters = 0, piercing = 0, swings = 0, losses = 0, matches = 0
const all = Object.keys(C.heroes).map(Number)
const endings = {
  11: { id: 1, venue: 8 }, 16: { id: 1, venue: 13 }, 21: { id: 1, venue: 18 },
  33: { id: 2, venue: 32 }, 39: { id: 3, venue: 38 },
}
for (let n = 1; n <= C.stages.length; n++) {
  for (let i = 0; i < 12; i++) {
    const p = { ...C.initial(), cleared: n - 1 }
    const st = { campaign: p, pool: { owned: all }, endings }
    const team = [1 + i % 8, 1 + (i + 3) % 8]
    for (const id of team) {
      partners.add(id)
      if (id < 4) assert.ok(C.equip(st, id, i % 2 && n > 15 ? 'vow' : 'echo'))
    }
    const venue = [0, 8, 13, 18, 32, 38][i % 6]
    if (venue) assert.ok(C.equipRelic(st, venue))
    const b = C.start(p, n, team, latest(n), all, seed(i), () => 3, st)
    const bare = structuredClone(p)
    kits.add(b.deck)
    if (b.relic) venues.add(b.relic)
    matches++
    let first = null, steps = 0
    while (b.phase !== 'done') {
      assert.ok(++steps <= 17)
      const v = C.view(b)
      const request = v.phase === 'round' ? { type: 'next' }
        : i === 0 && v.turn === 1 ? { type: 'pass' }
        : i === 1 && v.canSwap ? { type: 'swap', index: 0 }
        : i === 2 ? C.hint(b)
        : { type: 'play', index: (i + steps) % v.hand.length }
      const ev = C.act(b, request)
      assert.ok(ev.length)
      const item = D.find(v, ev, p.cleared)
      if (request.type !== 'play') assert.equal(item, null)
      if (item) {
        const other = v.hand.findIndex((c) => c.name === item.other.name && c.element === item.other.element)
        assert.ok(other >= 0 && other !== request.index)
        const x = C.preview(bare.battle, request.index), y = C.preview(bare.battle, other)
        assert.deepEqual(shown(item.played), state(x))
        assert.deepEqual(shown(item.other), state(y))
        assert.notEqual(x.winner, 'player')
        assert.notEqual(y.winner, 'enemy')
        if (y.winner === 'player' && x.winner === 'enemy') swings++
        else assert.ok(y.player.hp - y.enemy.hp >= x.player.hp - x.enemy.hp + 3)
        if (item.pierce) {
          assert.ok(x.enemy.blocked && !x.player.pierce && y.player.pierce && !y.enemy.reflected)
          piercing++
        } else {
          assert.ok(!x.player.tags.includes('克制 +3') && y.player.tags.includes('克制 +3'))
          counters++
        }
        const lesson = P.boards[item.lesson - 1]
        assert.ok(lesson.unlock <= p.cleared)
        if (!lessons.has(lesson.id)) assert.ok(P.open(lesson.id, p.cleared))
        lessons.add(lesson.id)
        first ??= item
        compared++
      }
      assert.deepEqual(C.act(bare.battle, request), ev)
    }
    if (first && b.winner === 'enemy') losses++
    assert.deepEqual(p, bare)
    assert.deepEqual(C.finish(p), C.finish(bare))
    assert.equal(C.finish(p), null)
    assert.deepEqual(p, bare)
  }
}
assert.deepEqual([...lessons].sort((a, b) => a - b), [1, 2, 5, 11])
assert.deepEqual([partners.size, kits.size, venues.size], [8, 7, 5])
assert.ok(counters && piercing && losses && swings)
console.log('单拍复盘通过', { matches, compared, counters, piercing, swings, losses })
