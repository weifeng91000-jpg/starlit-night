/** 巡夜只编排路线、单局和操作记录。实际出牌、提示、复盘和配装校验复用远征。 */
import type { Change, Command, Opponent, PublicBoard } from './contracts'
import type { Frame } from './trace'
import { lights, canLight, type Light, type Move } from './light'
import { TURNS } from './round'

import { type Gear, type Profile, type Outfitters, collectCards, freezeGear } from './loadout'
type Levels = Record<number, number> | ((id: number) => number)
type Battle = {
  stageId: number
  phase: 'play' | 'done'
  winner: 'player' | 'enemy' | null
  turn: number
  reason: string
  light: Light[]
}
type Stage = Opponent & { cards: Move[]; rule: string }
type Engine = Outfitters & {
  bonus(team:number[], levels:Levels):number
  patrol: Stage[]
  supply(st: Profile, stage: number, shield: number, seed: number, light: Light[], ticketVersion: Ticket['version']): Battle | null
  act(b: Battle, a: Command): Change[]
  view(b: Battle): PublicBoard
  review(b: Battle): Frame[]
}
type Phase = 'route' | 'play' | 'result' | 'done'
type Side = 0 | 1
export type Ticket = Gear & { version: 1 | 2; seed: number; bonus: number; log: string }
type Choice = { stage: Stage; light: Light }
export type RelayStep =
  | { type: 'pick'; watch: number; side: Side; after: PublicBoard }
  | { type: 'next'; watch: number }
  | { type: 'act'; watch: number; before: PublicBoard; action: Command; events: Change[]; after: PublicBoard }
type Run = {
  phase: Phase
  watch: number
  battle: Battle | null
  path: { side: Side; b: Battle }[]
  routes: Choice[][]
  ticket: Ticket
  deal: (id: number, seed: number, active: Light[]) => Battle | null
}
const unlock = 15
const watches = 3
const limit = watches * (1 + TURNS + 1) + watches - 1 // 每更一选路、四出牌、一次换牌，两次继续。
const allowed = 'version seed bonus cleared team deck mix tactics reserve relic duet log'.split(' ')
const integer = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max
const record = (o: unknown) => !!o && typeof o === 'object' && !Array.isArray(o)
const keys = Object.keys(lights) as Light[]

// 固定种子和分离的洗牌流。同一更选另一条路不会重抽我方起手。
function word(seed: number, i: number) {
  let x = (seed + Math.imul(i + 1, 0x9e3779b9)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}
function routes(patrol: Stage[], seed: number, cleared: number, crew: Move[]) {
  let cursor = 0
  const pick = <T>(list: T[]) => list[word(seed, cursor++) % list.length]!
  const chapters = Array.from({ length: Math.floor(cleared / 5) }, (_, i) => i + 1)
  const result: Choice[][] = []
  let recent: Light[] = []
  for (let w = 0; w < watches; w++) {
    const pair: Choice[] = []
    for (let k = 0; k < 2; k++) {
      const chapter = pick(chapters.filter((n) => n !== pair[0]?.stage.chapter))
      const stage = patrol[chapter * 5 - 3 + w]!
      const eligible = keys.filter((id) => !recent.includes(id) && id !== pair[0]?.light)
      const useful = eligible.filter((id) => canLight(id, crew, stage.cards) && canLight(id, stage.cards, crew))
      const light = pick(useful.length ? useful : eligible)
      pair.push({ stage, light })
    }
    recent = pair.map((x) => x.light)
    result.push(pair)
  }
  return result
}
function copy(t: Ticket): Ticket {
  return {
    ...t,
    team: t.team.slice(),
    ...(t.mix ? { mix: t.mix.slice() } : {}),
    ...(t.tactics ? { tactics: { ...t.tactics } } : {}),
  }
}

export function createRelay(C: Engine) {
  function create(st: Profile, levels: Levels, input: Ticket): Run | null {
    const max = st?.campaign?.cleared
    if (
      !record(input) ||
      Object.keys(input).some((k) => !allowed.includes(k)) ||
      (input.version !== 1 && input.version !== 2) ||
      !integer(max, unlock, C.patrol.length) ||
      !integer(input.cleared, unlock, max) ||
      !integer(input.seed, 0, 0xffffffff) ||
      typeof input.log !== 'string' ||
      input.log.length > limit ||
      !Array.isArray(input.team) ||
      input.team.length !== 2 ||
      !Array.isArray(st.pool?.owned) ||
      input.team[0] === input.team[1] ||
      !Array.from(input.team).every((id) => integer(id, 1, 8) && st.pool.owned.includes(id)) ||
      !integer(input.bonus, 0, C.bonus(input.team, levels))
    )
      return null
    const result=collectCards(C,st,input,input.version>=2)
    if(!result)return null
    const {local,crew}=result,cleared=input.cleared
    const ticket = copy({ ...input, log: '' })
    return {
      ticket,
      phase: 'route',
      watch: 1,
      battle: null,
      path: [],
      routes: routes(C.patrol, input.seed, cleared, crew),
      deal: (id, seed, active) => C.supply(local, id, ticket.bonus, seed, active, ticket.version),
    }
  }
  function open(st: Profile, levels: Levels, seed: number) {
    const p = st?.campaign
    if (!Array.isArray(p?.team) || p.team.length !== 2) return null
    const t: Ticket = {
      version: 2,
      seed,
      cleared: p.cleared,
      team: p.team,
      deck: p.deck,
      bonus: C.bonus(p.team, levels),
      log: '',
    }
    freezeGear(p,t)
    return create(st, levels, t)
  }
  function pick(run: Run, side: Side) {
    if (run.phase !== 'route' || (side !== 0 && side !== 1)) return null
    const choice = run.routes[run.watch - 1]![side]!
    const previous = run.path.at(-1)?.b.light.at(-1)
    const active = previous ? [previous, choice.light] : [choice.light]
    const b = run.deal(choice.stage.id, word(run.ticket.seed, 100 + run.watch), active)
    if (!b) return null
    run.phase = 'play'
    run.battle = b
    run.path.push({ side, b })
    run.ticket.log += side ? 'R' : 'L'
    return b
  }
  function act(run: Run, a: Command) {
    const b = run.battle
    if (run.phase !== 'play' || !b || (a?.type !== 'play' && a?.type !== 'swap')) return []
    const events = C.act(b, a)
    if (!events.length) return events
    const alphabet = a.type === 'swap' ? 'abcdef' : a.boost ? 'ABCDEF' : '123456'
    run.ticket.log += alphabet[a.index]!
    if (b.phase === 'done') run.phase = run.watch === watches ? 'done' : 'result'
    return events
  }
  function next(run: Run) {
    if (run.phase !== 'result') return false
    run.phase = 'route'
    run.watch++
    run.ticket.log += '+'
    run.battle = null
    return true
  }
  function view(run: Run) {
    const history = run.path.map(({ side, b }) => ({
      side,
      stageId: b.stageId,
      light: b.light.slice(),
      turn: b.turn,
      winner: b.winner,
      reason: b.reason,
    }))
    const wins = history.filter((s) => s.winner === 'player').length
    return {
      phase: run.phase,
      watch: run.watch,
      wins,
      history,
      won: run.phase === 'done' ? wins >= 2 : null,
      routes: run.routes.map((pair) => pair.map((c) => ({ ...c }))),
      battle: run.battle ? C.view(run.battle) : null,
    }
  }
  function save(run: Run) {
    return copy(run.ticket)
  }
  function decode(c: string): Command | null {
    if (/[1-6]/.test(c)) return { type: 'play', index: +c - 1 }
    if (/[a-f]/.test(c)) return { type: 'swap', index: 'abcdef'.indexOf(c) }
    if (/[A-F]/.test(c)) return { type: 'play', index: 'ABCDEF'.indexOf(c), boost: true }
    return null
  }
  function walk(st: Profile, levels: Levels, ticket: Ticket, steps?: RelayStep[]) {
    const r = create(st, levels, ticket)
    if (!r) return null
    for (const c of ticket.log) {
      if (c === 'L' || c === 'R') {
        const side = c === 'L' ? 0 : 1
        const b = pick(r, side)
        if (!b) return null
        steps?.push({ type: 'pick', watch: r.watch, side, after: C.view(b) })
      } else if (c === '+') {
        if (!next(r)) return null
        steps?.push({ type: 'next', watch: r.watch })
      } else {
        const action = decode(c),
          b = r.battle
        if (!action || !b) return null
        const before = steps ? C.view(b) : null
        const events = act(r, action)
        if (!events.length) return null
        if (before) steps?.push({ type: 'act', watch: r.watch, action, before, events, after: C.view(b) })
      }
    }
    return r
  }
  function restore(st: Profile, levels: Levels, ticket: Ticket) {
    return walk(st, levels, ticket)
  }
  function replay(st: Profile, levels: Levels, ticket: Ticket) {
    const steps: RelayStep[] = []
    const r = walk(st, levels, ticket, steps)
    if (!r) return null
    return { ...view(r), steps, frames: r.path.map((x) => C.review(x.b)) }
  }
  return Object.freeze({ unlock, limit, lights, open, pick, act, next, view, save, restore, replay })
}
