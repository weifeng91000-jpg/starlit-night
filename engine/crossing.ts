import type { Card, Element } from './contracts'
import { TURNS } from './round'
import { ENERGY_MAX } from './energy'

/** Both sides assign one card simultaneously. Towers retain their own shields,
 * charge and element between deployments. Only the three energy pips travel. */
export const LIMIT=TURNS*2
export const LANES=[0,1] as const
export type Lane=0|1
export type Course={lane:Lane;card:Card}
export type Beacon={hp:number;maxHp:number;shield:number;charge:number;last:Element|''}
type Squadron={towers:[Beacon,Beacon];energy:number}
export interface Field {
  beat:number
  player:Squadron
  enemy:Squadron
  tiebreak?:{player:number;enemy:number}
}
interface Result {
  attack:number;blocked:number;heal:number;reflected:number;pierce:boolean;damage:number
  hp:number;shield:number;charge:number;energy:number;tags:string[]|null
}
type Pair={player:Result;enemy:Result}
type Prepared=Beacon&{energy:number}
type Solve=(a:Prepared,b:Prepared,mine:Card,theirs:Card,turn:number,stage:number,detail:boolean,boost:boolean)=>Pair
type Winner='player'|'enemy'|'draw'|null
export interface Preview {
  after:Field
  results:[Pair|null,Pair|null]
  winner:Winner
}
export function fleet(hp:number,shield=0):Squadron {
  const tower=():Beacon=>({hp,maxHp:hp,shield,charge:0,last:''})
  return {energy:0,towers:[tower(),tower()]}
}
export function live(s:Squadron){return (s.towers[0].hp?1:0)+(s.towers[1].hp?1:0)}
export function light(s:Squadron){return s.towers[0].hp+s.towers[1].hp}
export function guard(s:Squadron){return s.towers[0].shield+s.towers[1].shield}
export function outcome(s:Field):Winner {
  const {player:a,enemy:b}=s
  if(s.beat<=LIMIT && light(a) && light(b))return null
  const score=live(a)-live(b)||light(a)-light(b)||guard(a)-guard(b)||
    (s.tiebreak?s.tiebreak.player-s.tiebreak.enemy:0)
  return score>0?'player':score<0?'enemy':'draw'
}
export function openLane(s:Field,i:Lane){
  return !!(s.player.towers[i].hp||s.enemy.towers[i].hp)
}
// A vacant post has stored guard but no strike, affinity, energy or proc.
// Matching the incoming element neutralises both counter and weakened boost.
function vacant(vs:Card):Card{
  return {id:'',element:vs.element,name:'留守',kind:'',hero:0,attack:0,shield:0,heal:0}
}
function deploy(s:Squadron,i:Lane,posted:boolean):Prepared{
  const t=s.towers[i]
  return {hp:t.hp,maxHp:t.hp?t.maxHp:0,shield:t.shield,
    last:posted?t.last:'',charge:posted?t.charge:0,energy:posted?s.energy:0}
}
function retain(s:Squadron,i:Lane,c:Card,r:Result) {
  const old=s.towers[i]
  // An extinguished tower still supports an attack. Its fire cannot be
  // rekindled. Unused guard on a ruin must never score in a tiebreak.
  const hp=old.hp?r.hp:0
  s.towers[i]={hp,maxHp:old.maxHp,shield:hp?r.shield:0,
    charge:c.id?r.charge:old.charge,last:c.id?c.element:old.last}
  if(c.id)s.energy=r.energy
}
function copy(s:Squadron):Squadron{
  return {towers:[s.towers[0],s.towers[1]],energy:s.energy}
}
export function crossing(solve:Solve) {
  return function resolve(s:Field,a:Course,b:Course,detail=true):Preview{
    const after:Field={beat:s.beat+1,player:copy(s.player),enemy:copy(s.enemy)}
    const results:Preview['results']=[null,null]
    for(const i of LANES){
      if(i!==a.lane&&i!==b.lane)continue
      const pc=i===a.lane?a.card:vacant(b.card)
      const ec=i===b.lane?b.card:vacant(a.card)
      const me=deploy(s.player,i,!!pc.id),them=deploy(s.enemy,i,!!ec.id)
      const t=solve(me,them,pc,ec,1+(s.beat-1)%TURNS,0,detail,me.energy===ENERGY_MAX)
      retain(after.player,i,pc,t.player)
      retain(after.enemy,i,ec,t.enemy)
      results[i]=t
    }
    // Simultaneous extinction can happen across separate lanes. Count only
    // this exchange, against lit beacons, after healing and mitigation.
    if(!light(after.player)&&!light(after.enemy)){
      const excess=after.tiebreak={player:0,enemy:0}
      for(const i of LANES){
        const r=results[i]
        if(!r)continue
        const a=s.player.towers[i].hp,b=s.enemy.towers[i].hp
        if(b)excess.player+=Math.max(0,r.player.damage-b-r.enemy.heal)
        if(a)excess.enemy+=Math.max(0,r.enemy.damage-a-r.player.heal)
      }
    }
    const verdict=detail?globalThis.StarportRules?.('combat.harbor',after) as {winner:Winner}|undefined:undefined
    return {after,results,winner:verdict?verdict.winner:outcome(after)}
  }
}
export type Exchange=ReturnType<typeof crossing>

