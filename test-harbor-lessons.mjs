// node test-harbor-lessons.mjs · 只用内存中的独立队伍，逐题打完所有末拍分支。
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

const here = new URL('.', import.meta.url)
const game = existsSync(new URL('campaign.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
const lessons = JSON.parse(readFileSync(new URL('lessons.json', here), 'utf8'))
globalThis.window = {}
await import(new URL('campaign.js', game))
const C = window.Campaign, H = C.harbor
delete globalThis.window

// 代码 0–3 从左到右派西路，4–7 同序派东路。结局各列为己西、己东、敌西、敌东。
const expected = [
  [1, '踏月回身', [2, 9, 0, 19]],
  [3, '红莲焚心', [0, 11, 5, 0]],
  [4, '轻羽', [0, 12, 11, 0]],
  [1, '千樱吹雪', [0, 1, 0, 0]],
  [5, '赤龙天陨', [0, 0, 0, 0]],
  [7, '潮墙', [0, 7, 6, 0]],
]
assert.deepEqual(lessons.map(l => l.n), [1, 2, 3, 4, 5, 6])

function setUp(l) {
  const st = {
    campaign: { ...C.initial(), cleared: H.routes[l.n - 1].gate, team: l.team.slice(), deck: l.deck },
    pool: { owned: [...new Set([1, 2, 3, ...l.team])], tickets: 0 },
    xp: {}, bonds: {},
  }
  const run = H.enter(st, l.n, l.seed)
  assert(run, l.title)
  assert.match(l.line, /^[0-7]{7}$/)
  for (const code of l.line) {
    const step = run.play(st, code % 4, code >> 2)
    assert(step && !step.prize, `${l.title} · 前缀中途结束或走了封闭航道`)
  }
  assert.equal(st.harbor.active.line, l.line)
  assert.equal(run.view().field.beat, 8)
  assert.equal(run.view().winner, null)
  return { saved: JSON.stringify(st), run }
}

// 核对答案涉及的机制和数字，避免调数后文字仍指向同一张牌却已经解释错了。
function verifyReason(n, options, win) {
  const { field, preview: { after, results: [west, east] } } = options[win]
  if (n === 1) {
    assert.deepEqual([west.enemy.attack, west.player.blocked, west.enemy.damage], [9, 5, 4])
  } else if (n === 2) {
    const tower = field.player.towers[0]
    assert.deepEqual([tower.hp, tower.last, tower.charge], [0, '风', 2])
    assert.deepEqual([west.player.attack, west.enemy.blocked, west.player.damage], [19, 6, 13])
  } else if (n === 3) {
    assert.deepEqual([east.player.attack, east.player.blocked, east.enemy.power, east.enemy.heal], [12, 1, 1, 7])
    const other = options[7].preview.after
    assert.equal(other.player.towers[1].hp, other.enemy.towers[0].hp)
    assert(other.enemy.towers[0].shield > other.player.towers[1].shield)
  } else if (n === 4) {
    assert.equal(field.player.towers[0].last, '月')
    assert.deepEqual([west.player.attack, west.player.pierce, west.enemy.blocked], [11, true, 0])
    assert.equal(options[3].preview.after.enemy.towers[0].hp, 1)
  } else if (n === 5) {
    assert.deepEqual([east.player.attack, west.enemy.attack], [22, 12])
    assert.deepEqual(after.tiebreak, { player: 12, enemy: 4 })
  } else {
    assert.equal(options[win].intent.card.name, '赤龙天陨')
    assert.deepEqual([east.player.heal, east.player.blocked, east.enemy.attack], [3, 11, 18])
    const other = options[4].preview.after
    assert.deepEqual([other.player.towers[1].hp, other.enemy.towers[0].hp, other.enemy.towers[0].shield], [6, 6, 17])
  }
}

for (const l of lessons) {
  const [win, card, hp] = expected[l.n - 1]
  assert(l.answer.includes(card) && !l.clue.includes(card) && !l.title.includes(card))
  const { saved, run } = setUp(l)
  const before = structuredClone(run.view())
  const options = Array.from({ length: 8 }, (_, i) => run.preview(i % 4, i >> 2))
  assert.deepEqual(run.view(), before)
  for (const [code, option] of options.entries()) {
    const label = `${l.n} · ${l.title} · 代码 ${code}`
    assert(option, label)
    const expectedWinner = code === win ? 'player' : 'enemy'
    assert.equal(option.preview.winner, expectedWinner, label)
    const isolated = JSON.parse(saved)
    const resumed = H.resume(isolated)
    assert.deepEqual(resumed.view(), before, label)
    const result = resumed.play(isolated, code % 4, code >> 2)
    assert.deepEqual(result.action, option, label)
    assert.equal(result.prize.win, code === win, label)
    assert.equal(resumed.view().winner, expectedWinner, label)
    assert.deepEqual(H.log(isolated), resumed.view(), label)
    assert.equal(isolated.harbor.last.line, l.line + code, label)
  }
  const move = options[win].move, { player, enemy } = options[win].preview.after
  assert.equal(move.card.name, card)
  assert.equal(move.lane, win >> 2)
  assert.deepEqual([...player.towers, ...enemy.towers].map(t => t.hp), hp)
  verifyReason(l.n, options, win)
  console.log(`${l.n} · ${l.title} · ${card}往${'西东'[move.lane]} · 唯一胜招编号 ${win}`)
}
console.log('双灯守港六题通过，48 种选择的预览、实战结算与回放一致。')
