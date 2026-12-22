/** Closing-beat lessons replay real deals. No expedition state, collection
 * bonuses, campaign sequence or hidden next intent is exposed to the player. */
import type { Card, Command } from './contracts'
import type { After, Reading } from './trace'
import { heard, duetOpen, duetCrew } from './duet'

type Profile=Parameters<typeof heard>[0]&{pool:{tickets:number};encores?:number[]}
type Scene={
  code:number;stage:number;deck:string;seed:number;prefix:[string,string];skill:string
  topic:string;hint:string;note:string
}
const scenes:readonly Scene[]=[
  {code:120,stage:25,deck:'oath',seed:82,prefix:['h22','oath2'],skill:'h13',topic:'月渡',
    hint:'让月光落在潮水前面。受伤后再调动星能。',note:'踏月回身先挡裁决。末拍合奏穿盾，连携与水系强化合计回复 6 点。'},
  {code:121,stage:19,deck:'glass',seed:16,prefix:['glass1','h24'],skill:'h23',topic:'回潮',
    hint:'上一拍是水。先接住这一击，让对手的力量原路折返。',note:'强化潮汐弦音挡 7 反 5，逼对手改出逆弦。最后用白浪守住 3 点生命优势。'},
  {code:130,stage:13,deck:'wing',seed:64,prefix:['h13','h31'],skill:'h32',topic:'铃风',
    hint:'让狐铃先响。风系强化带来的蓄势，下一拍才能用上。',note:'强化惊铃破阵、蓄势。紧接风的月牌同时触发连携与合奏，穿盾打出 19 点伤害。'},
  {code:131,stage:7,deck:'tide',seed:68,prefix:['h34','h12'],skill:'h11',topic:'弦外',
    hint:'月后再接月，换取这一拍的盾和下一箭的力量。',note:'飞花逐月接月，多 5 盾和 5 蓄势。把强化留给最后一箭。'},
  {code:230,stage:10,deck:'tide',seed:59,prefix:['h31','tide0'],skill:'h22',topic:'凝珠',
    hint:'先用水幕吃下巨浪，再借风疗伤。',note:'水幕打不穿盾，却挡住了 6 点伤害。合奏接水回复 5 点，强化多出的 2 攻刚好逆转。'},
  {code:231,stage:24,deck:'oath',seed:31,prefix:['oath0','h32'],skill:'h23',topic:'追雪',
    hint:'不要白费刚才那阵风。把星能和合奏的蓄势叠在一起。',note:'强化回雪涌泉，把 5 蓄势交给白浪。末拍回复 5 点，扛过反伤，剩 1 点生命。'},
]
const key=(n:number)=>Math.floor(n/10)
const get=(code:number)=>scenes.find(s=>s.code===code)
const available=(st:Profile,code:number)=>!!get(code)&&duetOpen(st,key(code))&&!!heard(st,key(code)).length
export function validEncores(st:Profile) {
  const list=st.encores
  return Array.isArray(list)&&list.length<=scenes.length&&new Set(list).size===list.length&&
    Array.from(list).every(n=>Number.isInteger(n)&&available(st,n))
}
type Hit={player:After;enemy:After;winner:string|null}
type Battle=object
interface Simulation {
  challenge(st:object,stage:number,level:()=>number,seed:number):Battle|null
  initial():object
  view(b:Battle):{
    stage:{id:number;name:string;rule?:string}
    phase:string;turn:number;reason:string;roundWinner:string|null
    player:Reading;enemy:Reading;intent:Card|null;hand:Card[]
  }
  preview(b:Battle,at:number,boost:boolean):Hit|null
  act(b:Battle,cmd:Command):unknown[]
}
export interface Play {id:string;boost:boolean}
export type EncoreGame=ReturnType<typeof createEncore>
export type Beat=NonNullable<ReturnType<EncoreGame['replay']>>
export type Choice={move:Card;boost:boolean;result:Hit}
interface Seat {
  turn:number;player:Reading;enemy:Reading;intent:Card
  stage:{id:number;name:string;rule?:string};choices:Choice[]
}
type Entry=Omit<Seat,'choices'>&Choice
// A two-beat lesson keeps no open board in the save. Only the receipts
// of fully resolved attempts persist. Re-submit the same line to check it.
export function createEncore(sim:Simulation) {
  const {view,act,challenge,preview}=sim
  function opening(d:Scene){
    const pair=key(d.code),team=duetCrew(pair)
    const st={
      campaign:{...sim.initial(),cleared:30,team,deck:d.deck,duet:pair},
      pool:{owned:[1,2,3]},chords:[pair*10+team[0]!],
    }
    const b=challenge(st,d.stage,()=>3,d.seed)
    if(!b)return null
    for(const id of d.prefix){
      const index=view(b).hand.findIndex(c=>c.id===id)
      if(index<0||!act(b,{type:'play',index,boost:false}).length)return null
    }
    return b
  }
  function read(b:Battle,ids:string[]):Seat|null {
    const {turn,stage,intent,phase,player,enemy,hand}=view(b)
    if(phase!=='play'||!intent)return null
    const choices:Choice[]=[]
    for(const id of ids) {
      const index=hand.findIndex(c=>c.id===id)
      if(index<0)return null
      const move=hand[index]!
      for (const boost of [false,true]){
        const result=preview(b,index,boost)
        if(result)choices.push({move,boost,result})
      }
    }
    return {turn,stage,player,enemy,intent,choices}
  }
  function replay(st:Profile,code:number,line:readonly Play[]=[]){
    const d=get(code)
    if(!d||!available(st,code)||!Array.isArray(line)||line.length>2)return null
    const b=opening(d)
    if(!b)return null
    const ids=[d.skill,'pair'+key(code)]
    // Rotate the display order so a solution cannot be identified by position.
    if(d.seed%2)ids.reverse()
    const log:Entry[]=[]
    for(const request of line){
      const seat=read(b,ids)
      if(!seat||!request)return null
      const {choices,...visible}=seat
      const chosen=choices.find(a=>a.move.id===request.id&&a.boost===request.boost)
      if(!chosen)return null
      const index=view(b).hand.findIndex(c=>c.id===request.id)
      if(!act(b,{type:'play',index,boost:request.boost}).length)return null
      ids.splice(ids.indexOf(request.id),1)
      log.push({...visible,...chosen})
    }
    const v=view(b),complete=v.phase==='round'
    const seat=complete?null:read(b,ids)
    if(!complete&&!seat)return null
    return {code,topic:d.topic,hint:d.hint,note:d.note,log,seat,reason:v.reason,stage:v.stage,
      win:complete&&v.roundWinner==='player',complete,claimed:!!st.encores?.includes(code)}
  }
  function settle(st:Profile,code:number,line:readonly Play[]) {
    const result=replay(st,code,line)
    if(!result?.complete)return null
    const first=result.win&&!result.claimed
    if(first){
      ;(st.encores??=[]).push(code)
      st.pool.tickets++
    }
    return {...result,first}
  }
  function list(st:Profile,id:number) {
    return scenes.filter(s=>key(s.code)===id&&available(st,s.code))
      .map(({code,topic})=>({code,topic,claimed:!!st.encores?.includes(code)}))
  }
  return Object.freeze({list,replay,settle})
}

