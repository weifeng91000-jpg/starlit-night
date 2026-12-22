// node test-mix-archive.mjs · 自由构筑、战斗快照与无构筑旧档。无需浏览器或玩家存档。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('summon.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const file of ['archive.js', 'campaign.js', 'summon.js']) await import(new URL(file, game))
const { Archive: A, Campaign: C, Pool } = window
delete globalThis.window

const clone = x => JSON.parse(JSON.stringify(x))
const normalize = st => C.normalize(st.campaign, st.pool.owned, st)
const ids = cards => cards.map(c => c.id)
const stock = side => [...side.hand, ...side.pile, ...side.used].sort()
const recipe = () => ['wing1', 'tide0', 'tide2']
let valid = 0, blocked = 0, matches = 0, steps = 0
function profile(cleared = 10) {
  return A.read(JSON.stringify({
    v: 2, pool: { ...Pool.initial(), owned: [1, 2, 3, 7] },
    campaign: { ...C.initial(), cleared },
    trained: { 7: 1 }, bonds: { 2: 20 }, battles: { 2: true }, dawns: { 2: true },
    endings: { 33: { id: 2, last: 33, page: 35, venue: 32, support: 1, flags: {}, picked: {} } },
    logbook: [31, 41], puzzles: [1, 2],
  })).state
}
function restore(st) {
  const raw = JSON.stringify(st)
  const { state, warnings } = A.read(A.pack(st))
  assert.deepEqual(warnings, [])
  assert.equal(JSON.stringify(st), raw)
  assert.deepEqual(state, st)
  const p = normalize(state)
  assert.deepEqual(p, st.campaign)
  return p
}
function reject(st, edit) {
  const copy = clone(st)
  edit(copy.campaign, copy.campaign.battle)
  // 旧 JSON 没有文件校验值，必须直接按配牌规则拒绝。
  const raw = JSON.stringify(copy)
  assert.throws(() => A.read(raw), /[\u4e00-\u9fff]/, String(edit))
  assert.throws(() => A.pack(copy), /[\u4e00-\u9fff]/, String(edit))
  assert.equal(JSON.stringify(copy), raw)
  const cleaned = normalize(copy)
  if (copy.campaign.battle) assert.equal(cleaned.battle, null)
  else assert.ok(!('mix' in cleaned))
  blocked++
}
function refused(p, id, mix) {
  const before = clone(p)
  assert.equal(C.equipDeck(p, id, mix), false)
  assert.deepEqual(p, before, '装备失败不能清空旧构筑或部分更新主套')
}

// 从实际解锁的牌组逐一枚举。主套选 1 张，副套选 2 张，第四格单独由主套决定。
assert.equal(C.weave.unlock, 10)
for (const [cleared, count] of [[10, 108], [15, 180], [20, 270], [25, 378]]) {
  const st = profile(cleared), p = st.campaign, before = valid
  const decks = C.decks.filter(d => d.unlock <= cleared)
  for (const main of decks) for (const sub of decks) {
    if (main.id === sub.id) continue
    for (const keep of [0, 1, 2]) for (const omit of [0, 1, 2]) {
      const expected = [main.cards[keep].id, ...ids(sub.cards.slice(0, 3).filter((_, i) => i !== omit))]
      const input = C.weave.make(main.id, keep, sub.id, omit, cleared)
      assert.deepEqual(input, expected)
      assert.deepEqual(C.weave.info(main.id, input, cleared), { sub: sub.id, keep, omit })
      assert.ok(C.equipDeck(p, main.id, input))
      assert.notEqual(p.mix, input)
      assert.deepEqual(p.mix, expected)
      const restored = restore(st)
      assert.deepEqual(ids(C.deckCards(p.deck, restored)), [...expected, main.cards[3].id])
      assert.deepEqual(ids(C.deckCards(sub.id, restored)), ids(sub.cards))
      valid++
    }
  }
  assert.equal(valid - before, count)
}

{
  const locked = profile(9)
  refused(locked.campaign, 'dawn', ['dawn0', 'tide0', 'tide1'])
  refused(locked.campaign, 'wing')
  reject(locked, p => { p.mix = ['dawn0', 'tide0', 'tide1'] })
  const st = profile()
  assert.ok(C.equipDeck(st.campaign, 'wing', recipe()))
  const [a, b, c] = recipe()
  for (const mix of [
    null, false, {}, a, [], [a, b], [a, b, c, 'wing3'], [a, , c], [a, b, 2],
    [a, c, b], [a, b, b], [a, 'wing0', 'wing2'], [a, b, 'dawn2'], [a, b, 'tide3'],
    ['wing3', b, c], ['dawn1', b, c], [a, 'glass0', 'glass2'], [a, 'tide00', c],
    ['h11', b, c], [a, 'r32', c], [a, b, 'h74'], [a, 'dragon0', 'dragon2'],
  ]) {
    refused(st.campaign, 'wing', mix)
    reject(st, p => { p.mix = mix })
  }
  for (const id of ['oath', 'unknown', '', null, 5]) refused(st.campaign, id)
  refused(st.campaign, 'dawn', [a, b, c])
  refused(st.campaign, 'oath', ['oath0', b, c])
  reject(st, p => { p.deck = 'oath'; p.mix = ['oath0', b, c] })
  assert.ok(C.equipDeck(st.campaign, 'wing', undefined))
  assert.ok(!('mix' in restore(st)))
}

// 暂离后从已保存的一拍撤退，构筑仍可继续使用，但撤退前的战局副本已经失效。
{
  const st = profile()
  assert.ok(C.equipDeck(st.campaign, 'wing', recipe()))
  const b = C.challenge(st, 10, () => 3, 8, true)
  C.act(b, { type: 'play', index: 0 })
  st.campaign = restore(st)
  C.quit(st.campaign)
  assert.deepEqual(restore(st).mix, recipe())
  reject(st, p => { p.battle = clone(b) })
}

// 旧档无构筑时仍按开战时的套组恢复，允许缺省开战进度，保留旧快照和当前牌组的差异。
for (const [id, master] of [[2, false], [11, false], [10, true]]) {
  const st = profile(), p = st.campaign
  p.deck = 'wing'
  const b = C.challenge(st, id, () => 3, 5, master)
  p.deck = 'dawn'
  if (b.version === 1) delete b.startCleared
  const legacy = restore(st)
  assert.equal(legacy.battle.deck, 'wing')
  assert.ok(!('mix' in legacy || 'mix' in legacy.battle))
  reject(st, p => { p.mix = ['dawn1', 'tide0', 'tide2'] })
  C.quit(p)
  restore(st)
}

function replace(b, from, to) {
  const cards = [b.player.hand, b.player.pile, b.player.used].find(a => a.includes(from))
  assert.ok(cards)
  cards[cards.indexOf(from)] = to
}
function challenge(id, cleared, version, fourth, seed) {
  const st = profile(cleared), p = st.campaign
  Object.assign(p, { trophies: [5], trim: 5 })
  assert.ok(C.equipDeck(p, 'wing', recipe()))
  assert.ok(C.equip(st, 1, 'echo') && C.equip(st, 2, 'vow'))
  if (fourth === 'r32') assert.ok(C.equipRelic(st, 32))
  if (fourth === 'h74') assert.ok(C.equipReserve(st, 7))
  const b = C.challenge(st, id, () => 3, seed, version === 3)
  assert.equal(b.version, version)
  assert.deepEqual(b.mix, p.mix)
  assert.notEqual(b.mix, p.mix, '开战快照不能借用可编辑的数组')
  const view = C.view(b)
  assert.deepEqual(view.mix, b.mix)
  assert.notEqual(view.mix, b.mix)
  refused(p, 'wing')
  refused(p, 'dawn')
  refused(p, 'wing', recipe())
  refused(p, 'dawn', ['dawn0', 'tide0', 'tide1'])
  const expected = [...p.team.flatMap(hero => ids(C.heroCards(hero, p))), ...recipe(), fourth].sort()
  const opponent = ids(C.view(b).stage.cards).sort()
  assert.deepEqual(stock(b.player), expected)
  assert.deepEqual(stock(b.enemy), opponent)
  if (seed === 0) {
    // 单改当前配置或战斗配置都不合法。两处一起改也必须重新核对实际的 14 张牌。
    for (const edit of [
      (p, b) => delete b.mix, p => delete p.mix, (_, b) => delete b.startCleared,
      p => { p.mix[0] = 'wing0' }, (_, b) => { b.mix[0] = 'wing0' },
      p => { p.deck = 'dawn'; p.mix[0] = 'dawn0' },
      (p, b) => { p.mix[0] = b.mix[0] = 'wing0' },
      (p, b) => { p.mix = b.mix = ['wing1', 'tide2', 'tide0'] },
      (p, b) => { delete p.mix; delete b.mix },
      (_, b) => { replace(b, 'tide0', 'wing0') },
      (_, b) => { replace(b, fourth, 'tide3') },
      (_, b) => { b.enemy.pile[0] = 'tide0' },
    ]) reject(st, edit)
  }
  for (let i = 0; b.phase !== 'done'; i++) {
    assert.ok(i < 17)
    const restored = restore(st).battle
    assert.deepEqual(C.view(restored), C.view(b))
    assert.deepEqual(C.hint(restored), C.hint(b))
    const action = i === 0 ? { type: 'swap', index: 0 } : C.hint(b)
    if (action.type === 'play') assert.deepEqual(C.preview(restored, action.index, action.boost), C.preview(b, action.index, action.boost))
    const events = C.act(b, action)
    assert.ok(events.length)
    assert.deepEqual(C.act(restored, action), events)
    assert.deepEqual(restored, b)
    assert.deepEqual(stock(b.player), expected)
    assert.deepEqual(stock(b.enemy), opponent)
    steps++
  }
  const done = restore(st)
  assert.deepEqual(C.finish(done), C.finish(p))
  assert.deepEqual(done, p)
  assert.equal(C.finish(p), null)
  assert.deepEqual(restore(st).mix, recipe())
  assert.equal(p.trim, 5)
  assert.ok(C.equipDeck(p, 'dawn'))
  assert.ok(!('mix' in restore(st)))
  assert.deepEqual(ids(C.deckCards('dawn', p)), ['dawn0', 'dawn1', 'dawn2', fourth === 'wing3' ? 'dawn3' : fourth])
  matches++
}
// v1 为解锁后重打教程，v2 包含下一关首通，v3 覆盖传奇场地。主套第四张、信物、援护分别走完。
for (const [id, cleared, version] of [[1, 10, 1], [11, 10, 2], [10, 10, 3], [30, 30, 3]]) {
  for (const fourth of ['wing3', 'r32', 'h74']) {
    for (const seed of [0, 0x9e3779b9]) challenge(id, cleared, version, fourth, seed)
  }
}
console.log(`构筑存档通过 · ${valid} 种解锁组合，${matches} 场对战，${steps} 次逐步存读，拒绝 ${blocked} 份异常存档`)
