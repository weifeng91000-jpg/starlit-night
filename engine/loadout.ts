/** Rebuild a secondary mode's starting deck through the same equipment
 * functions used by the campaign. Invoking this never writes to that campaign. */
import type { Move } from './light'
import { skillKey } from './homeward'

export type Gear = {
  team: number[]
  deck: string
  cleared: number
  mix?: string[]
  tactics?: Record<string, string>
  relic?: number
  reserve?: number
  duet?: number
}
export type Profile = { campaign: Gear; pool: { owned: number[] } }

export type Outfitters = {
  initial(): Gear
  equipDeck(p: Gear, id: string, mix?: string[]): boolean
  equip(st: Profile, id: number, key: string): boolean
  equipReserve(st: Profile, id: number): boolean
  equipRelic(st: Profile, id: number): boolean
  equipDuet(st:Profile,id:number):boolean
  heroCards(id: number, p: Gear): Move[]
  deckCards(id: string, p: Gear): Move[]
}
const record=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v)
export function freezeGear(p:Gear,t:Gear) {
  if (p.mix) t.mix = p.mix.slice()
  if (p.reserve) t.reserve = p.reserve
  if (p.duet) t.duet=p.duet
  if (p.relic) t.relic = p.relic
  for (const id of p.team) {
    const skill = p.tactics?.[id]
    if (skill) (t.tactics ??= {})[id] = skill
  }
}
export function collectCards(C:Outfitters,st:Profile,input:Gear,allowDuet:boolean) {
  const { team, deck, cleared, mix, tactics, relic, reserve, duet } = input
  const p = { ...C.initial(), team: team.slice(), cleared },
    local = { ...st, campaign: p }
  if (!C.equipDeck(p, deck, mix)) return null
  if (tactics !== undefined) {
    if (!record(tactics) || !Object.keys(tactics).length || Object.keys(tactics).length > 2) return null
    for (const [id, key] of Object.entries(tactics)) {
      if (
        String(+id) !== id ||
        !team.includes(+id) ||
        !skillKey(key) ||
        !C.equip(local, +id, key)
      )
        return null
    }
  }
  if (relic !== undefined && (!relic || reserve !== undefined || !C.equipRelic(local, relic))) return null
  if (reserve !== undefined && (!reserve || !C.equipReserve(local, reserve))) return null
  if (duet !== undefined && (!duet || !allowDuet || reserve!==undefined || relic!==undefined || !C.equipDuet(local,duet))) return null
  const crew = p.team.flatMap((id) => C.heroCards(id, p)).concat(C.deckCards(deck, p))
  if (crew.length !== 14 || new Set(crew.map((c) => c.id)).size !== 14) return null
  return {crew,local}
}
