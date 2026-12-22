/** Four saved lineups. No progress, hero levels or match state belong to a slot. */
import { collectCards, type Gear, type Outfitters, type Profile } from './loadout'

export type FormationConfig = Omit<Gear, 'cleared'>
export type FormationEntry = FormationConfig & { slot: number }
type State = Profile & { campaign: Gear & { battle?: unknown }; formations?: FormationEntry[] }
type Engine = Omit<Outfitters, 'equipDuet'> & {
  recruit(st: Profile, seat: number, id: number): boolean
} & ({ equipDuet: Outfitters['equipDuet'] } | { duets: { equip: Outfitters['equipDuet'] } })

const slots = [1, 2, 3, 4]
const extras = ['mix', 'relic', 'reserve', 'duet'] as const
const optional = ['tactics', ...extras] as const
const fields = ['team', 'deck', ...optional]
const object = (x: unknown) => !!x && typeof x === 'object' && !Array.isArray(x)
const same = (a: FormationConfig | undefined, b: FormationConfig) => JSON.stringify(a) === JSON.stringify(b)
function writable(o: object, key: string, remove: boolean) {
  const prop = Object.getOwnPropertyDescriptor(o, key)
  if (remove) return !prop || prop.configurable
  return prop ? prop.writable : Object.isExtensible(o)
}

export function createFormation(c: Engine) {
  const kit: Outfitters = 'equipDuet' in c ? c : { ...c, equipDuet: c.duets.equip }

  // Rebuild every field against today's roster and unlocks, never a slot's own claims.
  // collectCards uses a scratch campaign and returns fresh team, mix and tactics objects.
  function rebuild(st: State, input: FormationConfig) {
    const { team, deck } = input, cleared = st.campaign?.cleared, owned = st.pool?.owned
    if (!Number.isInteger(cleared) || cleared < 0 || cleared > 30 ||
        !Array.isArray(owned) || !Array.isArray(team) || team.length !== 2 || team[0] === team[1] ||
        !Array.from(team).every(id => Number.isInteger(id) && id >= 1 && id <= 8 && owned.includes(id)) ||
        Object.values(input).some(v => v === undefined)) return null
    try {
      const made = collectCards(kit, st, { ...input, cleared }, true)
      if (!made) return null
      const p = made.local.campaign
      const config: FormationConfig = { team: p.team, deck }
      if (p.mix) config.mix = p.mix
      if (p.tactics) config.tactics = p.tactics
      if (p.relic) config.relic = p.relic
      if (p.reserve) config.reserve = p.reserve
      if (p.duet) config.duet = p.duet
      return { config, cards: made.crew }
    } catch {
      return null
    }
  }

  function current(st: State) {
    const p = st?.campaign
    if (!Array.isArray(p?.team) || p.team.length !== 2 || ('tactics' in p && !object(p.tactics))) return null
    const input: FormationConfig = { team: p.team, deck: p.deck }
    for (const k of extras) if (Object.hasOwn(p, k)) Object.assign(input, { [k]: p[k] })
    for (const id of p.team) if (p.tactics && Object.hasOwn(p.tactics, id))
      (input.tactics ??= {})[id] = p.tactics[id]!
    return rebuild(st, input)
  }

  type Pages = Map<number, NonNullable<ReturnType<typeof rebuild>>>
  function read(st: State) {
    if (!object(st)) return null
    const pages: Pages = new Map()
    if (!Object.hasOwn(st, 'formations')) return pages
    const rows = st.formations
    if (!Array.isArray(rows) || !rows.length || rows.length > slots.length) return null
    for (const row of rows) {
      if (!object(row) || !Object.hasOwn(row, 'slot') || !slots.includes(row.slot) || pages.has(row.slot) ||
          !Object.keys(row).every(k => k === 'slot' || fields.includes(k))) return null
      const { slot, ...input } = row
      const prepared = rebuild(st, input)
      if (!prepared) return null
      pages.set(slot, prepared)
    }
    return pages
  }
  function valid(st: State) { return read(st) !== null }
  function list(st: State) {
    const pages = read(st), now = current(st)?.config
    return slots.map(slot => {
      const config = pages?.get(slot)?.config ?? null
      return { slot, config, active: !!config && same(now, config) }
    })
  }
  function preview(st: State, slot: number) {
    const item = read(st)?.get(slot)
    if (!item) return null
    const { config, cards } = item
    return { slot, config, active: same(current(st)?.config, config), cards: cards.map(card => ({ ...card })) }
  }

  function save(st: State, pages: Pages) {
    const entries = slots.flatMap(slot => {
      const item = pages.get(slot)
      return item ? [{ slot, ...item.config }] : []
    })
    if (!writable(st, 'formations', !entries.length)) return false
    if (entries.length) st.formations = entries
    else delete st.formations
    return true
  }
  function store(st: State, slot: number, replace = false) {
    if (!slots.includes(slot) || typeof replace !== 'boolean' || !st?.campaign || st.campaign.battle) return false
    const pages = read(st), now = current(st)
    if (!pages || !now || (pages.has(slot) && (!replace || same(pages.get(slot)?.config, now.config)))) return false
    pages.set(slot, now)
    return save(st, pages)
  }
  function clear(st: State, slot: number) {
    if (!st?.campaign || st.campaign.battle) return false
    const pages = read(st)
    if (!pages?.delete(slot)) return false
    return save(st, pages)
  }
  function load(st: State, slot: number) {
    const p = st?.campaign
    if (!p || p.battle) return false
    const target = read(st)?.get(slot)?.config, now = current(st)
    if (!target || !now || same(now.config, target)) return false

    // Recruit on an isolated copy. Reversing the two existing seats requires no third hero.
    const local = { ...st, campaign: { ...kit.initial(), cleared: p.cleared, team: now.config.team } }
    for (const [seat, id] of target.team.entries()) {
      const team = local.campaign.team
      if (team[seat] === id) continue
      if (team[1 - seat] === id) team.reverse()
      else if (!c.recruit(local, seat, id)) return false
    }
    if (target.team.some((id, seat) => id !== local.campaign.team[seat])) return false

    // Keep the identity of the live campaign and the preferences of everyone on the bench.
    const tactics = { ...p.tactics }
    for (const id of target.team) delete tactics[id]
    Object.assign(tactics, target.tactics)
    if (Object.keys(tactics).length) target.tactics = tactics
    if (!fields.every(k => writable(p, k, !Object.hasOwn(target, k)))) return false
    for (const k of optional) if (!Object.hasOwn(target, k)) delete p[k]
    Object.assign(p, target)
    return true
  }
  return Object.freeze({ valid, list, preview, store, load, clear })
}
