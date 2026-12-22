/** Shared by the rule resolver and by offline import. No side can claim a
 * round before a terminal beat unless one side explicitly passes. */
type Side = { hp:number; shield:number }
type Snapshot = Side & {charge:number; hand:string[]; used:string[]; last:string}
interface Checkpoint {
  player:Snapshot
  enemy:Snapshot
  phase:string
  reason:string
  round:number
  turn:number
  bonus:number
  roundWinner:string|null
  overkill?: Margin
}
interface Margin { player:number; enemy:number }
export const HEALTH=26
export const TURNS=4
export const HAND=6
export function leading(p:Side,e:Side,extra?:Margin|null) {
  const key=p.hp-e.hp || p.shield-e.shield || (extra ? extra.player-extra.enemy : 0)
  return key>=0?'player':'enemy'
}
export function verdict(p:Side,e:Side,extra?:Margin|null) {
  if(p.hp===e.hp && p.shield===e.shield && extra && extra.player!==extra.enemy) return '溢伤领先'
  if(p.hp===e.hp) return p.shield===e.shield?'同分我方胜':'护盾领先'
  return p.hp && e.hp?'生命领先':'生命归零'
}
/** Call after the primitive shape, army size and deck recipes have been checked.
 * The live engine additionally verifies the exact element of the last card. */
export function roundConsistent(b:Checkpoint):boolean {
  const {player:a,enemy:e}=b
  const pass=b.reason==='我方让局' || b.reason==='敌方让局'
  const played=b.turn - (b.phase==='play'||pass ? 1 : 0)
  const used=a.used.length, dealt=a.hand.length+played
  if(used!==e.used.length || a.hand.length!==e.hand.length ||
    used<played || used>(b.round-1)*TURNS+played || dealt<HAND-(b.round-1) || dealt>HAND)return false
  if(!played) {
    if(a.hp!==HEALTH || e.hp!==HEALTH || a.charge || e.charge ||
      a.shield!==b.bonus || e.shield || a.last || e.last)return false
  } else if(!a.last||!e.last)return false
  if(b.phase==='play')return !!a.hp && !!e.hp && a.hand.length>TURNS-b.turn
  if(pass)return !!a.hp && !!e.hp && (b.reason==='我方让局')===(b.roundWinner==='enemy')
  return (b.turn===TURNS || !a.hp || !e.hp) &&
    b.roundWinner===leading(a,e,b.overkill) && b.reason===verdict(a,e,b.overkill)
}

