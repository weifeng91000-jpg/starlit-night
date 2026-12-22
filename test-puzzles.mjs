// node test-puzzles.mjs · Independently enumerate the legal move tree in Campaign.
// No solver, snapshots or player profile are loaded by this test.
import assert from 'node:assert/strict'
globalThis.window = {}
await import('./campaign.js')
await import('./puzzles.js')
const { Campaign: C, Puzzles: P } = window
delete globalThis.window
const all = P.boards
const clone = (r) => ({ ...r, battle: structuredClone(r.battle), moves: r.moves.slice() })
let lines = 0,
  victories = 0,
  corrections = 0,
  tricky = 0
assert.equal(all.length, 18)
assert.equal(P.themes.length, 6)
assert.equal(P.open(19, 30), null)
assert.equal(P.open(1, null), null)
assert.equal(new Set(all.map((b) => b.title)).size, 18)
assert.equal(new Set(all.flatMap((b) => b.team)).size, C.heroes ? Object.keys(C.heroes).length : 0)
assert.equal(new Set(all.map((b) => b.deck)).size, C.decks.length)
function actions(v) {
  if (v.phase === 'round') return [{ type: 'next' }]
  const options = v.hand.map((c, index) => ({ type: 'play', index }))
  if (v.canSwap) options.push(...v.hand.map((c, index) => ({ type: 'swap', index })))
  if (v.canPass) options.push({ type: 'pass' })
  return options
}
for (const [i, board] of all.entries()) {
  const { id, stage, unlock, team, deck } = board
  assert.equal(id, i + 1)
  assert.equal(board.chapter, Math.floor(i / 3) + 1)
  assert.equal(unlock, Math.floor(i / 3) * 5 + 2 * (i % 3))
  assert.equal(P.open(id, unlock - 1), null)
  const root = P.open(id, unlock)
  assert.deepEqual(root, P.open(id, 30))
  assert.equal(root.battle.stageId, stage)
  assert.ok(C.normalize({ team, deck, cleared: 30, battle: root.battle }, team).battle)
  assert.equal(C.view(root.battle).phase, 'play')
  assert.equal(P.rewind(root), false)
  assert.ok(P.top(root).length > 0)
  const original = structuredClone(root.battle)
  assert.equal(P.act(root, { type: 'play', index: 999 }).length, 0)
  assert.deepEqual(root.battle, original)
  assert.equal(root.path, '')
  const winners = []
  let total = 0
  function visit(run) {
    const v = C.view(run.battle)
    if (v.phase === 'done') {
      total++
      if (v.winner !== 'player') return false
      assert.equal(P.guide(run), null)
      winners.push(run.path)
      return true
    }
    const branches = []
    for (const action of actions(v)) {
      const child = clone(run)
      assert.ok(P.act(child, action).length > 0)
      const win = visit(child)
      branches.push({ child, action, win })
    }
    assert.equal(new Set(branches.map((t) => t.child.path)).size, branches.length)
    if (!branches.some((t) => t.win)) return false
    const g = P.guide(run)
    assert.equal(g.pivot, run.path.length)
    assert.equal(g.mistake, undefined)
    assert.ok(g.name)
    const next = clone(run)
    P.act(next, g.action)
    assert.ok(branches.some((t) => t.child.path === next.path && t.win))
    for (const { child, win } of branches) {
      if (win) continue
      // Even if the player continues after the error, offer a return to
      // the first unsalvageable action rather than the final damage event.
      const wrong = child.moves.at(-1)
      while (child.battle.phase !== 'done') P.act(child, C.hint(child.battle))
      const correction = P.guide(child)
      assert.equal(correction.pivot, run.path.length)
      assert.deepEqual(correction.action, g.action)
      assert.equal(correction.mistake, wrong)
      assert.ok(P.rewind(child, correction.pivot))
      assert.equal(child.path, run.path)
      assert.deepEqual(child.battle, run.battle)
      corrections++
    }
    return true
  }
  assert.ok(visit(root))
  assert.equal(total > 1, true)
  assert.deepEqual(winners.sort(), board.lines.slice().sort(), '胜路有变化，第 ' + id + ' 题需重新校验')
  const hand = C.view(root.battle).hand
  const max = Math.max(...hand.map((c) => c.attack))
  for (const w of winners) if (+w[0]) assert.ok(hand[+w[0] - 1].attack < max, '首发最高攻捷径 ' + id)
  if (id === 13) assert.ok(winners.every((w) => w.startsWith('-+')))
  if (id === 14) assert.ok(winners.every((w) => /^[a-f]-\+/.test(w)))
  if (id === 15) assert.ok(winners.every((w) => w.startsWith('3-+')))
  const solution = clone(root)
  while (solution.battle.phase !== 'done') P.act(solution, P.guide(solution).action)
  assert.equal(solution.battle.winner, 'player')
  assert.equal(solution.path, board.lines[0])
  assert.deepEqual(solution.moves, P.example(board))
  const normal = clone(root)
  while (normal.battle.phase !== 'done') P.act(normal, C.hint(normal.battle))
  if (normal.battle.winner !== 'player') tricky++
  assert.deepEqual(root.battle, original)
  lines += total
  victories += winners.length
}
assert.equal(lines, 45377)
assert.equal(victories, 94)
assert.ok(tricky >= 10)
console.log(
  '残局通过。18 题、' +
    lines +
    ' 条完整走法、' +
    victories +
    ' 条胜路、' +
    corrections +
    ' 个错误分支均验证了退回位置。常规远征提示无法解开 ' +
    tricky +
    ' 题。',
)
