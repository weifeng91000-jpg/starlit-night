import type { Card, Change, Command, PublicBoard } from './contracts'

/** Only these commands have a choice attached. Two points may share a beat. */
export interface BackplayPoint {
  readonly id: number
  readonly round: number
  readonly turn: number
  readonly type: 'play' | 'swap' | 'pass'
  readonly boost: boolean
  readonly card: Card | null
  readonly intent: Card
}

// The engine owns the full position. The deck panel needs only the player's
// public discard history and the equipped skill variants, never the draw pile.
interface Match {
  version: number
  phase: string
  player: { used: string[] }
  tactics?: Record<number,string>
  master?: boolean
  closed?: boolean
  light?: unknown
  tier?: unknown
}

// Campaign boards and public DTOs are plain data. Preserve undefined fields
// across copies, including in hosts without structuredClone. In particular,
// never freeze a shared object from the live table or the card catalog.
function copy<T>(value: T, lock = true): T {
  if (value === null || typeof value !== 'object') return value
  const data = Array.isArray(value)
    ? value.map(item => copy(item, lock))
    : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item, lock)]))
  return (lock ? Object.freeze(data) : data) as T
}

function command(value: unknown): Command | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const { type, index, boost } = value as { type?: unknown; index?: unknown; boost?: unknown }
  if (boost !== undefined && (type !== 'play' || typeof boost !== 'boolean')) return null
  // The director can send a selected index with pass/next. Hints carry text.
  if (type === 'pass' || type === 'next') return { type }
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0) return null
  if (type === 'swap') return { type, index }
  return type === 'play' ? { type, index, boost: boost === true } : null
}

/** One visit, one real match and at most one active practice line. The caller
 * routes ordinary and legendary commands here, keeping scripted puzzles on
 * their own path. There is deliberately no load, save, finish or grant port. */
export function createBackplay<B extends Match, V extends PublicBoard, Hint, Preview, Frame>(engine: {
  view(b: B): V
  act(b: B, request: Command): readonly Change[]
  hint(b: B): Hint | null
  preview(b: B, index: number, boost: boolean): Preview | null
  review(b: B): readonly Frame[]
}) {
  let source: B | null = null
  let settled = false
  let serial = 0
  const tape: { point: BackplayPoint; position: B }[] = []
  let branch: { key: symbol; position: B; history: B[] } | null = null

  function clear() {
    source = null
    settled = false
    tape.length = 0
    branch = null
  }

  function play(b: B, request: unknown): readonly Change[] {
    if (source !== b) clear()
    if (!b || b.closed || b.phase === 'done' || b.light !== undefined || b.tier !== undefined ||
        !(b.version === 1 || b.version === 2 || b.version === 3) ||
        (b.version === 3 ? b.master !== true : b.master !== undefined)) return []
    const cmd = command(request)
    if (!cmd) return []
    const before = b.phase === 'play' && cmd.type !== 'next' ? copy(b) : null
    const events = engine.act(b, cmd)
    if (!events.length) return events
    source = b
    if (before && cmd.type !== 'next') {
      const { round, turn, hand, intent } = engine.view(before)
      const card = 'index' in cmd ? hand[cmd.index] : null
      if (intent && card !== undefined) {
        const point = copy({ id: ++serial, round, turn, type: cmd.type, card, intent,
          boost: cmd.type === 'play' && !!cmd.boost })
        tape.push({ point, position: before })
      }
    }
    settled = events.some(e => e.type === 'done')
    return events
  }

  function list(): BackplayPoint[] {
    return settled ? tape.map(entry => entry.point) : []
  }

  // Capture just a token in a handle. A stale control cannot read a new
  // position or keep the previous stack alive after clear() / open().
  function handle(key: symbol) {
    const current = () => branch?.key === key ? branch : null
    function issue(request: unknown): readonly Change[] {
      const line = current()
      if (!line || line.position.phase === 'done') return []
      const cmd = command(request)
      if (!cmd) return []
      const trial = copy(line.position, false)
      const events = engine.act(trial, cmd)
      if (!events.length) return []
      line.history.push(line.position)
      line.position = trial
      return copy(events)
    }
    function undo() {
      const line = current()
      const previous = line?.history.pop()
      if (!line || !previous) return false
      line.position = previous
      return true
    }
    return Object.freeze({
      view() {
        const line = current()
        return line ? copy(engine.view(line.position)) : null
      },
      deck() {
        const b = current()?.position
        return b ? copy({ used: b.player.used, ...(b.tactics ? { tactics: b.tactics } : {}) }) : null
      },
      hint() {
        const line = current()
        return line ? copy(engine.hint(line.position)) : null
      },
      preview(index: number, boost = false) {
        const line = current()
        return line ? copy(engine.preview(line.position, index, boost)) : null
      },
      review() {
        const line = current()
        return line ? copy(engine.review(line.position)) : []
      },
      issue,
      release() {
        if (current()) branch = null
      },
      canUndo: () => !!current()?.history.length,
      undo,
    })
  }

  function open(id: number) {
    const entry = settled && tape.find(row => row.point.id === id)
    if (!entry) return null
    branch = { key: Symbol(), position: entry.position, history: [] }
    return handle(branch.key)
  }
  return Object.freeze({ play, list, open, clear })
}

