import type { Card } from './contracts'
import type { Frame, After, Reading } from './trace'
import { energy } from './energy'
import { TURNS } from './round'

type Result = { player: After; enemy: After; winner: string | null }
type Project = (f: Frame, index: number, boost: boolean) => Result | null
type Move = { index: number; boost: boolean }
type Step = Move & { result: Result }
const moves = (f: Frame): Move[] =>
  f.hand.flatMap((_, index) =>
    f.player.energy === energy.max
      ? [
          { index, boost: false },
          { index, boost: true },
        ]
      : [{ index, boost: false }]
  )
function after(side: Reading, out: After, last: Card['element']): Reading {
  return {
    maxHp: side.maxHp,
    hp: out.hp,
    shield: out.shield,
    charge: out.charge,
    last,
    ...(out.energy === undefined ? {} : { energy: out.energy }),
  }
}

// A public upper bound. Remove one copy per revealed play and one copy of
// this beat's intent. Swapped cards are still possible, so never remove them.
function possible(recipe: readonly Card[], seen: readonly string[], intent: Card) {
  const left = recipe.slice()
  for (const id of [...seen, intent.id]) {
    const i = left.findIndex((c) => c.id === id)
    if (i < 0) return []
    left.splice(i, 1)
  }
  return [...new Map(left.map((c) => [c.id, c])).values()]
}

function finishFrame(f: Frame, a: Step): Frame {
  return {
    ...f,
    turn: TURNS,
    hand: f.hand.filter((_, i) => i !== a.index),
    player: after(f.player, a.result.player, f.hand[a.index]!.element),
    enemy: after(f.enemy, a.result.enemy, f.intent.element),
    // This is a hypothetical hand. No actual fourth play is available yet.
    index: -1,
    boost: false,
  }
}

// Passing can end a round early or skip it entirely, but it never skips a
// beat within a round. Only inspect the public prefix through the chosen beat.
function continuous(frames: readonly Frame[], at: number) {
  const end = frames[at]
  if (!end || !Number.isInteger(at)) return false
  for (let i = 0; i <= at; i++) {
    const f = frames[i], prev = frames[i - 1]
    if (!f?.intent || f.stageId !== end.stageId || f.tier !== end.tier || f.master !== end.master ||
        !Number.isInteger(f.round) || (prev && f.round < prev.round) ||
        f.turn !== (prev && prev.round === f.round ? prev.turn + 1 : 1)) return false
  }
  return true
}

/** Public what-if table. It neither observes fourth-turn swaps nor reuses the
 * next actual intent. A different third move may induce an entirely new reply. */
export function replyTable(frames: readonly Frame[], at: number, recipe: readonly Card[], project: Project,
                           index: number, boost: boolean) {
  const f = frames[at]
  if (!f || f.turn !== TURNS - 1 || !Number.isInteger(index) || !f.hand[index] || f.hand.length < 2 ||
      (boost && f.player.energy !== energy.max) || !continuous(frames, at)) return null
  const base = project(f,index,boost)
  if (!base || base.winner) return null
  const seen = frames.slice(0,at).map(frame=>frame.intent.id)
  const replies = possible(recipe,seen,f.intent)
  if (!replies.length) return null
  const next = finishFrame(f,{index,boost,result:base})
  return { ...next, intent: replies[0]!, replies }
}

// Only the penultimate beat has one known hand and exactly one reply left.
// Compare against every legal public card, never a guessed future intent.
export function closing(f: Frame, recipe: readonly Card[], seen: readonly string[], project: Project) {
  if (f.turn !== TURNS - 1 || f.hand.length < 2) return null
  const replies = possible(recipe, seen, f.intent)
  if (!replies.length) return null
  const options: Step[] = []
  for (const a of moves(f)) {
    const result = project(f, a.index, a.boost)
    if (!result || result.winner === 'player') return null
    if (!result.winner) options.push({ ...a, result })
  }
  const original = options.find((a) => a.index === f.index && a.boost === f.boost)
  if (!original || options.length < 2) return null
  function prepare(a: Step) {
    const next = finishFrame(f, a)
    const wins = (intent: Card, m: Move) => project({ ...next, intent }, m.index, m.boost)?.winner === 'player'
    return { hand: next.hand, answers: moves(next), wins }
  }
  // If the original play can already answer each reply, keep it.
  const base = prepare(original)
  if (replies.every((c) => base.answers.some((m) => base.wins(c, m)))) return null
  const rank = (a: Step) =>
    (a.index === f.index ? 100 : 0) + a.result.player.hp - a.result.enemy.hp + (a.result.player.energy ?? 0)
  for (const a of options.sort((x, y) => rank(y) - rank(x))) {
    if (a === original) continue
    // A new suggestion must work with ONE fixed card and boost state.
    const { hand, answers, wins } = prepare(a)
    const m = answers.find((m) => replies.every((c) => wins(c, m)))
    if (!m) continue
    const move = f.hand[a.index]!,
      finish = hand[m.index]!
    const start = (a.boost ? '强化' : '先出') + '「' + move.name + '」'
    const keep = !a.boost && f.player.energy === energy.max
    const reason = keep ? '留能' : a.result.player.charge ? '蓄势' + a.result.player.charge : ''
    const title = '「' + finish.name + '」'
    const end = m.boost
      ? '强化' + title
      : a.result.player.energy === energy.max
        ? title + '无需强化'
        : '出' + title
    return {
      index: a.index,
      boost: a.boost,
      closing: { id: finish.id, boost: m.boost },
      text: start + reason + '，末拍' + end,
    }
  }
  return null
}

// Completed battles only. A direct fix on the fourth beat takes priority.
export function lastPair(frames: readonly Frame[], recipe: readonly Card[], project: Project) {
  const last = frames.at(-1),
    prev = frames.at(-2)
  if (
    !last ||
    !prev ||
    last.turn !== TURNS ||
    prev.turn !== TURNS - 1 ||
    last.round !== prev.round ||
    !continuous(frames, frames.length - 1)
  )
    return null
  if (
    project(last, last.index, last.boost)?.winner !== 'enemy' ||
    moves(last).some((m) => project(last, m.index, m.boost)?.winner === 'player')
  )
    return null
  const plan = closing(
    prev,
    recipe,
    frames.slice(0, -2).map((f) => f.intent.id),
    project
  )
  return (
    plan && {
      ...plan,
      kind: 'closing',
      position: frames.length - 2,
      round: prev.round,
      turn: prev.turn,
      text: plan.text + '。按公开牌表，对手末拍换招也能赢下本局。',
    }
  )
}
