import { HAND, HEALTH, TURNS } from './round'
import { energy } from './energy'
import type { Card, Element, Outcome } from './contracts'
import type { Selection } from './draft'
import type { Tier } from './rival'
import { validLights, type Light } from './light'
interface Step {
  round:number
  turn:number
  boost:boolean
  hand:string[]
}
type Exposed = {
  round:number
  turn:number
  stageId:number
  version:number
  tier?:Tier
  selection?:Selection
  swapped:boolean
  master?:boolean
  light?:Light[]
  bonus:number
  trace?:Step[]
  phase:string
  reason:string
  player:Reading & {hand:string[]; used:string[]}
  enemy:Reading & {used:string[]}
}
export interface Reading {
  hp:number
  maxHp:number
  shield:number
  charge:number
  last:Element|''
  energy?:number
}
export type Frame={
  round:number
  turn:number
  stageId:number
  tier?:Tier
  selection?:Selection
  master?:boolean
  light?:Light[]
  hand:Card[]
  intent:Card
  player:Reading
  enemy:Reading
  index:number
  boost:boolean
}
export type After=Outcome & { hp:number; shield:number; charge:number; attack:number; pierce:boolean }
type Calc=(table:{
  phase:string; stageId:number; turn:number; master:boolean
  light?:Light[]
  player:Reading & {hand:string[]};enemy:Reading;intent:string
},index:number, boost:boolean)=>{player:After;enemy:After; winner:string|null}|null

/** Save only the six or fewer cards the player could see. Opposing moves
 * are read from the public discard pile. Skipped rounds consume no frames. */
export function remember(b:Exposed,boost:boolean) {
  if(!b.trace){
    if (b.player.used.length)return // cannot infer old mid-battle hands
    b.trace=[]
  }
  b.trace.push({round:b.round,turn:b.turn,boost,hand:b.player.hand.slice()})
}

/** An imported history is display-only. Validate against the already verified
 * roster, not the order of the current draw pile or the enemy's hidden hand. */
export function validTrace(b:Exposed, roster:readonly string[], catalog:Record<string,Card>):boolean {
  if(!Object.hasOwn(b,'trace'))return true
  if(!Array.isArray(b.trace)||b.trace.length===0||b.trace.length!==b.player.used.length||
     b.trace.length!==b.enemy.used.length || b.trace.length>3*TURNS)return false
  const available=new Set(roster)
  let round=0, turn=0, count=HAND, swaps=0
  let ours=0, theirs=0, last='', rival=''
  let rest:string[]=[]
  for(const [i,row] of b.trace.entries()){
    if(!row || typeof row!=='object' || Array.isArray(row) || Object.keys(row).length!==4 ||
      !Number.isInteger(row.round)||row.round<1||row.round<round||row.round>b.round||
      !Number.isInteger(row.turn)||row.turn<1||row.turn>TURNS||
      typeof row.boost!=='boolean'||(row.boost && (b.version===1 || i<2))||!Array.isArray(row.hand))return false
    if(row.round!==round){
      const delta=row.round-round
      count=Math.min(HAND,count+3*delta)
      turn=0
      swaps=0
      last=rival=''
      // Unspent cards survive a round. A swap is possible both directly
      // before a pass and after the next draw, so do not infer hidden draws.
      rest=[]
      round=row.round
    }
    const card=b.player.used[i]
    if(!card || ++turn!==row.turn || row.hand.length!==count || new Set(row.hand).size!==count ||
      !row.hand.includes(card) || !row.hand.every(x=>typeof x==='string'&&available.has(x)))return false
    for(const [j,held] of rest.entries()) if(row.hand[j]!==held && ++swaps>1)return false
    if (b.version>=2) {
      const own=catalog[card]?.element
      const foe=catalog[b.enemy.used[i]||'']?.element
      if (!own || !foe || (row.boost && ours!==energy.max))return false
      const loop=b.master && b.stageId===30
      ours=loop && own===rival ? energy.max : energy.after(ours,row.boost,!!last && own!==last)
      theirs=loop && foe===last ? energy.max : energy.after(theirs,theirs===energy.max,!!rival && foe!==rival)
      last=own
      rival=foe
    }
    available.delete(card)
    rest=row.hand.filter(x=>x!==card)
    count--
  }
  const pass=b.reason==='我方让局'||b.reason==='敌方让局'
  const inRound=b.turn-((b.phase==='play'||pass)?1:0)
  if((round===b.round?turn:0)!==inRound)return false
  if(round===b.round){
    for(const [j,held] of rest.entries())if(b.player.hand[j]!==held)swaps++
    if(swaps>(b.swapped?1:0))return false
  }
  if(b.version>=2 && (ours!==b.player.energy||theirs!==b.enemy.energy))return false
  return Math.min(HAND,count+3*(b.round-round))===b.player.hand.length
}

function start(shield:number,stars:boolean,energy=0):Reading {
  return {hp:HEALTH,maxHp:HEALTH,shield,charge:0,last:'',...(stars?{energy}:{})}
}
function after(out:After, last:Element): Reading {
  return {hp:out.hp,maxHp:HEALTH,shield:out.shield,charge:out.charge,last,
    ...(out.energy===undefined?{}:{energy:out.energy})}
}
// Replay is strictly a public one-beat calculation. There is no transition
// to a simulated next enemy hand, no random source, and no reward callback.
export function playback(
  cards:Record<string,Card>, calc:Calc, roster:(b:Exposed)=>Card[]
) {
  const lookup=(id:string)=>Object.hasOwn(cards,id)?cards[id]:undefined
  function rehearse(frame:Frame,index:number,boost=false) {
    if (!frame || !Array.isArray(frame.hand) || !Number.isInteger(index) || !frame.hand[index] ||
        (frame.light!==undefined && !validLights(frame.light)) ||
        frame.hand.some(c=>!c || !lookup(c.id)) ||
        !lookup(frame.hand[index].id) || !frame.intent || !lookup(frame.intent.id) ||
        typeof boost!=='boolean' || !frame.player || !frame.enemy)return null
    return calc({
      phase:'play',stageId:frame.stageId,turn:frame.turn,master:!!frame.master,
      ...(frame.light?{light:frame.light.slice()}:{}),
      player:{...frame.player,hand:frame.hand.map(x=>x.id)},enemy:{...frame.enemy},intent:frame.intent.id,
    },index,boost)
  }
  function review(b:Exposed):Frame[] {
    if(!b?.trace || (b.light!==undefined && !validLights(b.light)) || !validTrace(b,roster(b).map(x=>x.id),cards))return []
    const frames:Frame[]=[]
    let round=0, player=start(b.bonus,b.version>=2), enemy=start(0,b.version>=2)
    for(const [i,row] of b.trace.entries()){
      if(row.round!==round){
        player=start(b.bonus,b.version>=2,player.energy)
        enemy=start(0,b.version>=2,enemy.energy)
        round=row.round
      }
      const played=b.player.used[i], foe=b.enemy.used[i]
      const intent=foe && lookup(foe)
      if (!intent||!played)return []
      const frame:Frame={
        ...row,stageId:b.stageId,...(b.master?{master:true}:{}),player,enemy,
        ...(b.version===5&&b.tier?{tier:b.tier}:{}),
        ...(b.version===5&&b.selection?{selection:b.selection}:{}),
        ...(b.light?{light:b.light.slice()}:{}),
        intent:{...intent},hand:row.hand.map(id=>({...cards[id]!})),index:row.hand.indexOf(played),
      }
      const result=rehearse(frame,frame.index,row.boost)
      if(!result || (result.winner && b.trace[i+1]?.round===round))return []
      frames.push(frame)
      player=after(result.player,cards[played]!.element)
      enemy=after(result.enemy,intent.element)
    }
    const same=(a:Reading,b:Reading)=>a.hp===b.hp && a.shield===b.shield &&
      a.charge===b.charge && a.last===b.last && a.energy===b.energy
    if(round===b.round && (!same(player,b.player)||!same(enemy,b.enemy)))return []
    return frames
  }
  return {review,rehearse}
}
