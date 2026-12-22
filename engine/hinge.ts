/** One concrete comparison after a match. We have no knowledge of future
 * draws. A change is only called a round win if *this beat* would end it. */
import {energy} from './energy'
import type {Frame,After} from './trace'
type Outcome={player:After;enemy:After;winner:string|null}
type Project=(f:Frame,index:number,boost:boolean)=>Outcome|null
type Direction='win'|'save'|'lead'|'held'|'energy'
export interface Hinge {
  position:number
  round:number
  turn:number
  index:number
  boost:boolean
  kind:Direction
  text:string
}
const balance=(o:Outcome)=>o.player.hp-o.enemy.hp
function sign(n:number){return n>0?'+'+n:String(n)}
function equalWinner(a:Outcome,b:Outcome){
  return a.winner==='player'&&b.winner==='player'
}
function compare(actual:Outcome,other:Outcome,success:boolean):[Direction,number]|null{
  if(success){
    if(actual.winner!=='player')return null
    if(other.winner==='enemy')return ['held',500+balance(actual)-balance(other)]
    if(actual.player.spent&&equalWinner(actual,other)&&!other.player.spent &&
       (other.player.energy??0)>(actual.player.energy??0))return ['energy',160]
    return null
  }
  if(actual.winner==='player'||other.winner==='enemy')return null
  const gap=balance(other)-balance(actual)
  if(other.winner==='player')return ['win',(actual.winner==='enemy'?900:680)+gap]
  if(actual.winner==='enemy')return ['save',430+gap]
  if(gap>=5)return ['lead',gap]
  return null
}
function summary(kind:Direction,frame:Frame,index:number,boost:boolean,actual:Outcome,other:Outcome){
  const alt=(boost?'强化':'')+frame.hand[index]!.name
  const real=(frame.boost?'强化':'')+frame.hand[frame.index]!.name
  const use=index===frame.index?boost?'改用强化':'保留星能':'改出「'+alt+'」'
  if(kind==='energy')return '这一拍不强化也能拿下本局，能多留 '+((other.player.energy??0)-(actual.player.energy??0))+' 点星能。'
  if(kind==='win')return use+'，能在这一拍赢下本局。'
  if(kind==='save')return use+'，能带着 '+other.player.hp+' 点生命打到下一拍。'
  if(kind==='held')return '实战「'+real+'」取胜。'+use+'，这一局就会输。'
  return use+'，拍末生命差从 '+sign(balance(actual))+' 变为 '+sign(balance(other))+'。'
}
export function hinge(frames:readonly Frame[],success:boolean,project:Project):Hinge|null{
  let best:Hinge|null=null, highest=-Infinity
  const resolved=frames.map(f=>project(f,f.index,f.boost))
  // Neither side's pass has a frame. A non-terminal last play proves no
  // outcome, so never turn it into a loss by exclusion (or second-guess a pass).
  const target=success?'player':'enemy'
  const decided=new Set<number>()
  for(const [i,f] of frames.entries()){
    if(frames[i+1]?.round!==f.round && resolved[i]?.winner===target)decided.add(f.round)
  }
  for(const [position,f] of frames.entries()){
    const original=resolved[position]
    if(!original||!f.hand[f.index]||!decided.has(f.round))continue
    for(const [i,c] of f.hand.entries()){
      for(const boost of f.player.energy===energy.max?[false,true]:[false]){
        if(i===f.index&&boost===f.boost)continue
        const alt=project(f,i,boost)
        if(!alt)continue
        const compareResult=compare(original,alt,success)
        if(!compareResult)continue
        const [kind,score]=compareResult
        if(kind==='energy'&&(i!==f.index||f.round===frames.at(-1)!.round))continue
        // When our move won, compare it with a tempting high attack, or
        // a different use of the very same card. Prefer late equal cases.
        const rank=score+.4*position+(f.index===i?16:0)+(success?c.attack:boost?-2:0)
        if(rank<=highest)continue
        best={position,round:f.round,turn:f.turn,index:i,boost,kind,text:summary(kind,f,i,boost,original,alt)}
        highest=rank
      }
    }
  }
  return best
}

