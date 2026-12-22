/** A four-round public draft. Each pair in the receipt is a player's choice
 * followed by the captain's, in the original three-card display coordinates.
 * Future offers, both random streams and both hands stay out of the policy. */
import type { Card } from './contracts'
export type Selection = { readonly player: readonly string[]; readonly enemy: readonly string[] }
export type Choose = (offer: readonly Card[], mine: readonly Card[], theirs: readonly Card[]) => number
interface Pick { first:boolean; own:Card; foe:Card; out:Card }
export interface Table {
  readonly round:number
  readonly first:boolean
  readonly taken:number
  readonly offer:readonly Card[]
  readonly player:readonly Card[]
  readonly enemy:readonly Card[]
  readonly history:readonly Pick[]
  readonly selection?:Selection
}
function mix(...parts:number[]) {
  let h = 0x811c9dc5
  for (const k of parts) {
    h = Math.imul(h ^ k, 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 16), 0xc2b2ae35)
    h ^= h >>> 13
  }
  return h >>> 0
}
export function drawTable(
  pool:readonly Card[], choose:Choose, root:number, player:Card[], enemy:Card[], picks:string,
  next?:number
): { table:Table; picks:string } | null {
  if (player.length!==10 || enemy.length!==10 || pool.length<12 || typeof picks!=='string' ||
      picks.length>8 || picks.length%2 || /[^012]/.test(picks) ||
      (next!==undefined && (picks.length===8 || !Number.isInteger(next) || next<0 || next>2))) return null
  const bag=pool.slice(), history:Pick[]=[]
  const lead=mix(root,2,0) & 1
  for (let r=0;r<4;r++) {
    const first=r%2===lead
    for(let i=r*3;i<(r+1)*3;i++){
      const j=i+Math.floor(mix(root,1,i)/4294967296*(bag.length-i))
      ;[bag[i],bag[j]]=[bag[j]!,bag[i]!]
    }
    const offer=bag.slice(r*3,r*3+3)
    let taken=first?-1:choose(offer,enemy.slice(),player.slice())
    if (!first) enemy.push(offer[taken]!)
    const saved=r*2<picks.length
    const index=saved?Number(picks[r*2]):next
    if (index===undefined) return {picks,table:{round:r+1,first,offer,taken,player,enemy,history}}
    if (index===taken) return null
    player.push(offer[index]!)
    if(first){
      const available=offer.filter((_,i)=>i!==index)
      const reply=available[choose(available,enemy.slice(),player.slice())]!
      enemy.push(reply)
      taken=offer.indexOf(reply)
    }
    if (saved) {
      if(Number(picks[r*2+1])!==taken) return null
    } else {
      picks+=String(index)+taken
      next=undefined
    }
    history.push({first,own:offer[index]!,foe:offer[taken]!,out:offer[3-index-taken]!})
  }
  const tactics=(list:Card[])=>Object.freeze(list.slice(10).map(c=>c.id))
  const selection=Object.freeze({player:tactics(player),enemy:tactics(enemy)})
  return {picks,table:{round:4,first:history[3]!.first,offer:[],taken:-1,player,enemy,history,selection}}
}
