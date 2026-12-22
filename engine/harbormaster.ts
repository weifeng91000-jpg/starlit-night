import {LANES,openLane,live,light,guard,LIMIT,type Field,type Course,type Exchange,type Preview} from './crossing'
import type { Card } from './contracts'
import { TURNS } from './round'

type CaptainCard=Card&{readonly finish?:number}

/** A declaration is fixed before the player selects anything. Its inputs are
 * the captain's own hand and the public, unplayed portion of the other list.
 * For each possible card the player may pick either open lane after seeing us.
 * Integrating over possible four-card hands never needs an actual draw order. */
function worth(side:Field['player'],remain:number){
  const [a,b]=side.towers
  const prep=remain?Math.min(1,remain*.55):0
  const cover=remain?Math.min(1,remain*.65):.16
  const energy=side.energy===3?2.4:side.energy*.61
  const stock=Math.max(a.charge,b.charge)+.36*Math.min(a.charge,b.charge)
  const risk=Math.min(a.hp,b.hp)
  return light(side)+(remain<2?18:10)*live(side)+cover*.58*Math.min(guard(side),12)+
    prep*(stock*.85+energy+(+!!a.last + +!!b.last)*.8) + (risk&&risk<=8?-.33*(9-risk):0)
}
export function evaluate(move:Preview){
  const {after:s,winner:w}=move
  if(w)return w==='draw'?0:w==='enemy'?400:-400
  const remain=LIMIT+1-s.beat
  return worth(s.enemy,remain)-worth(s.player,remain)
}
// Sorted best replies are sampled without replacement. P(first=r) equals
// C(n-r-1,k-1)/C(n,k) for a zero-based rank r. Update by a short recurrence.
function estimate(scores:number[],size:number) {
  scores.sort((a,b)=>a-b)
  const n=scores.length,k=Math.min(n,size)
  let chance=k/n,sum=0
  for(let i=0;i<=n-k;i++){
    sum+=chance*scores[i]!
    if(i<n-k)chance*=(n-i-k)/(n-i-1)
  }
  return sum
}
export function declare(s:Field,hand:readonly CaptainCard[],unplayed:readonly Card[],resolve:Exchange,depth:number):Course {
  let best:Course|undefined, high=-Infinity
  const lanes=LANES.filter(i=>openLane(s,i))
  for(const card of hand)for(const lane of lanes){
    const move={card,lane}
    // A broken target can still be worth defending. Judge that choice through
    // the identical simultaneous exchange used by the player preview.
    const responses=unplayed.map(answer=>{
      let bestReply=Infinity
      for(const i of lanes){
        const value=evaluate(resolve(s,{card:answer,lane:i},move,false))
        if(value<bestReply)bestReply=value
      }
      return bestReply
    })
    // A finisher is worth keeping for the end of a four-beat phrase.
    // A strong immediate reply can still outweigh this small reserve value.
    const keep=s.beat%TURNS?(card.finish??0)*.5:0
    const score=estimate(responses,depth)-keep
    if(!best||score>high){best=move;high=score}
  }
  if(!best)throw Error('没有可用航道')
  return best
}

