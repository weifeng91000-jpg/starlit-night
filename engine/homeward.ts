/** A successful expedition can be remembered as one of six evenings.
 * Only the actual card the player used counts. A projected play, foe card,
 * spectator replay, hypothetical answer, or ally's end-of-battle boost cannot
 * earn one. The record contains no opponent hand, seed or arbitrary text. */
import type { Card } from './contracts'
import type { Frame, After } from './trace'

type Move=Card & {desc:string}
type Outcome={player:After;enemy:After;winner:string|null}
type Act={f:Frame;c:Card&{riposte?:number};out:Outcome}
type Slot='arc'|'bay'
type Story={
  code:number;title:string;place:string;condition:string;tip:string
  match:(a:Act)=>boolean
}
export interface Crossing {
  code:number;stage:number;round:number;turn:number;move:string;answers:number[]
}
interface Save {
  homeward?:Crossing[]
  pool:{owned:number[]}
  campaign?:{cleared:number}
  bonds?:Record<number,number>
}
const scenes:readonly Story[]=[
  {code:11,title:'下一支箭',place:'望潮栈桥',condition:'让紫弦带着蓄势接异色牌',
   tip:'同一局先出「听潮」或「轻羽」，下一拍出紫弦的月牌。起手顺序很重要。',
   match:({f,c})=>f.player.charge>0&&!!f.player.last&&f.player.last!==c.element},
  {code:12,title:'借一段月光',place:'弓坊阁楼',condition:'紫弦出牌时挡下至少 3 点伤害',
   tip:'「踏月回身」能加 5 盾。等对手亮出不穿盾的重击，再接招。也可以留盾到下一拍。',
   match:({out})=>out.player.blocked>=3},
  {code:21,title:'浪尖上的名字',place:'旧船坞',condition:'璃歌同拍回复至少 3 生命并造成伤害',
   tip:'受伤后换色接璃歌的水牌。注意别让对手的盾吃掉整次攻击，回满后的溢出不计。',
   match:({out})=>out.player.heal>=3&&out.player.damage>0},
  {code:22,title:'灯还开着',place:'灯塔值班室',condition:'璃歌用带盾的牌挡下至少 4 点伤害',
   tip:'「珍珠水幕」能加 6 盾。对手的攻击要足够重，穿盾攻击无法格挡。',
   match:({out,c})=>c.shield>0&&out.player.blocked>=4},
  {code:31,title:'雪地里的两行脚印',place:'山顶初雪',condition:'用绯雪的牌赢下一局',
   tip:'不必等到决胜局。把「千樱吹雪」留在第四拍，或用枪技提早击倒对手。',
   match:({out})=>out.winner==='player'},
  {code:32,title:'她藏起的那枚铃',place:'山茶小径',condition:'用绯雪的枪技触发一次破阵',
   tip:'等敌人的出牌带盾，用「惊铃」或「千樱吹雪」反打。只有上拍留盾时无法触发。',
   match:({f,c})=>!!c.riposte&&f.intent.shield>0},
]
const byCode=(code:number)=>scenes.find(s=>s.code===code)
const lead=(code:number)=>Math.floor(code/10)
const slot=(code:number):Slot=>code%10===1?'arc':'bay'
const variant=(hero:number,k:Slot)=>hero*10+(k==='arc'?1:2)
const integer=(n:number,top:number)=>Number.isInteger(n)&&n>0&&n<=top
export const skillKey=(k:unknown): k is 'echo'|'vow'|'arc'|'bay'=>k==='echo'||k==='vow'||k==='arc'||k==='bay'
export function readHome(st:Pick<Save,'homeward'>,hero:number,key:Slot){
  return !!st.homeward?.some(a=>a.code===variant(hero,key)&&a.answers?.length)
}
function gate(st:Save,code:number){
  const progress=st.campaign?.cleared??0
  if(progress<3)return '从 1-3 胜场开始'
  if(slot(code)==='bay'&&progress<7&&!readHome(st,lead(code),'arc'))return '先回应她的追潮邀约，或从 2-2 胜场开始'
  return ''
}
export function validHome(st:Save,cards:Record<string,Card&{riposte?:number}>){
  const log=st.homeward
  if(!Array.isArray(log)||log.length>6)return false
  const seen=new Set<number>()
  for(const a of log){
    if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).length!==6||
       !byCode(a.code)||seen.has(a.code)||!integer(a.stage,st.campaign?.cleared||0)||
       !integer(a.round,3)||!integer(a.turn,4)||typeof a.move!=='string')return false
    const hero=lead(a.code),card=cards[a.move]
    if(!st.pool.owned.includes(hero)||card?.hero!==hero||(a.code===32&&!card.riposte)||
       (st.campaign?.cleared||0)<3||(slot(a.code)==='bay'&&(st.campaign?.cleared||0)<7&&
         (!seen.has(hero*10+1)||!log.find(prior=>prior.code===hero*10+1)?.answers.length))||
       (a.code===11&&a.turn===1)||(a.code===22&&!card.shield))return false
    // A new skill can appear in a subsequent encounter, never in its own
    // originating beat, nor before the earlier encounter was answered.
    if(/^s[123][ab]$/.test(a.move)){
      const previous=variant(hero,a.move.endsWith('a')?'arc':'bay')
      if(!seen.has(previous)||!log.find(row=>row.code===previous)?.answers.length)return false
    }
    if(!Array.isArray(a.answers)||a.answers.length>2||new Set(a.answers).size!==a.answers.length||
       !Array.from(a.answers).every(i=>i===1||i===2))return false
    seen.add(a.code)
  }
  return true
}
export function createHomeward(cards:Record<string,Move>,replay:(f:Frame,i:number,boost:boolean)=>Outcome|null){
  const earned=(st:Save,code:number)=>st.homeward?.find(a=>a.code===code)
  function list(st:Save,hero=0){
    return scenes.filter(s=>!hero||lead(s.code)===hero).map(s=>{
      const {code,title,place,condition,tip}=s
      const id=lead(code),key=slot(code),record=earned(st,code)
      const move=record&&cards[record.move]
      const beat=record&&move?{...record,answers:record.answers.slice(),name:move.name}:null
      const card=cards['s'+id+key[0]!]!
      return {code,title,place,condition,tip,gate:gate(st,code),hero:id,key,card,beat,open:!!beat,read:!!beat?.answers.length}
    })
  }
  function collect(st:Save,receipt:{stageId:number;win:boolean},frames:Frame[]){
    const stage=receipt.stageId
    if(!receipt.win||!integer(stage,st.campaign?.cleared||0)||!frames.length)return []
    const events:Crossing[]=[]
    for(const f of frames){
      if(f.stageId!==stage||f.light||f.tier)return []
      const c=f.hand[f.index]
      if(!c||!integer(c.hero,3)||!st.pool.owned.includes(c.hero))continue
      const out=replay(f,f.index,f.boost)
      if(!out)return []
      for(const s of scenes){
        if(c.hero!==lead(s.code)||gate(st,s.code)||earned(st,s.code)||events.some(a=>a.code===s.code))continue
        if(s.match({c,f,out}))events.push({code:s.code,stage,round:f.round,turn:f.turn,move:c.id,answers:[]})
      }
    }
    if(events.length)(st.homeward??=[]).push(...events)
    return events.map(e=>e.code)
  }
  function answer(st:Save,code:number,reply:number){
    const a=earned(st,code),id=lead(code)
    if(!a||!byCode(code)||!integer(reply,2)||!st.pool.owned.includes(id))return null
    const fresh=!a.answers.includes(reply),first=!a.answers.length
    if(first){
      const bond=(st.bonds?.[id]||0)+1
      if(!Number.isSafeInteger(bond+1))return null
      ;(st.bonds??={})[id]=bond
    }
    if(fresh)a.answers.push(reply)
    return {first,fresh}
  }
  return Object.freeze({list,collect,answer})
}
export type Homeward=ReturnType<typeof createHomeward>
export type DateCard=ReturnType<Homeward['list']>[number]

