import {
  crossing, fleet, openLane, outcome, LIMIT, type Lane, type Field, type Course, type Preview
} from './crossing'
import {declare} from './harbormaster'
import {type Gear, type Profile, type Outfitters, collectCards, freezeGear} from './loadout'
import type {Card} from './contracts'
import type {createRival} from './rival'

const formations=[
  [3,'spar',10,'白帆初试','穿盾枪能越过余盾。她若守在东塔，可尝试发兵西塔。',1,24,0],
  [5,'spar',10,'点灯人','留意红莲的蓄势。灵枪和火印还在同一路时，防住后续爆发。',2,26,0],
  [7,'crown',15,'雨中客','夜莺会追击受损的塔。先用水牌修满灯火，下一拍就不怕追击。',3,27,2],
  [2,'crown',20,'珍珠堤','璃歌和艾琳会轮换治疗与加盾。用月牌连携穿盾，盯紧受损的塔。',4,27,2],
  [1,'crown',25,'断弦潮','用火或光迎击夜莺，留风牌挡紫弦的月箭。试试「星陨」的风火组合。',4,27,1],
  [4,'crown',30,'尽头的火','提防第 4、8 拍的终击。月牌接在异色牌后能穿盾，避开瑶光的反伤。',4,27,1],
] as const
const HOME=26, HAND=4
type Ticket=Gear & {version:1;route:number;seed:number;line:string}
type Log={cleared:number[];active?:Ticket;last?:Ticket}
type State=Profile & {harbor?:Log;xp:Record<number,number>;bonds:Record<number,number>;pool:{tickets:number}}
type Prize={win:boolean;first:boolean;tickets:number;xp:number;bond:number}
interface Decks {
  player:Card[];enemy:Card[]
  ownList:Card[];foeList:readonly Card[]
}
export interface Passage {
  field:Field
  move:Course
  intent:Course
  preview:Preview
}
type Engine=Outfitters&{
  resolve:Parameters<typeof crossing>[0]
  rival:ReturnType<typeof createRival>
}
const noExtra=(o:object,fields:readonly string[])=>!!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>fields.includes(k))
const integer=(x:number,a:number,b:number)=>Number.isInteger(x)&&x>=a&&x<=b
const allowed='version route seed cleared team deck mix tactics reserve relic duet line'.split(' ')
// Freeze only the public snapshot of an accepted move. Simulated replies in
// declare() never pay this cost. Keep the shared campaign card catalogue alone.
function protect<T extends object>(data:T):T {
  if(!Object.isFrozen(data)){
    for(const x of Object.values(data))if(x && typeof x==='object')protect(x)
    Object.freeze(data)
  }
  return data
}
const faces=(cards:readonly Card[])=>cards.map(card=>Object.freeze({...card}))
const signature=(t:Ticket)=>JSON.stringify({...t,line:''})
function receipt(t:Ticket,line:string):Ticket {
  return {...t,line,team:t.team.slice(),...(t.mix?{mix:t.mix.slice()}:{}),
    ...(t.tactics?{tactics:{...t.tactics}}:{})}
}
function shuffle(cards:readonly Card[],seed:number){
  const pile=cards.slice()
  for(let i=pile.length-1;i>0;i--){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const j=Math.floor(seed*(i+1)/4294967296)
    ;[pile[i],pile[j]]=[pile[j]!,pile[i]!]
  }
  return pile
}

/** The ledger stores an initial configuration and at most eight 0..7 codes
 * (hand index and lane). Never accept caller-supplied HP, winners or rewards. */
export function createHarbor(c:Engine){
  const solve=crossing(c.resolve)
  const spent=new WeakSet<Ticket>()
  const routes=formations.map(([id,tier,gate,name,tip,depth,hp,shield],index)=>{
    const source=c.rival.list(tier).find(o=>o.captain===id)!
    const captain=Object.freeze({...source,cards:Object.freeze(faces(source.cards))})
    return Object.freeze({n:index+1,gate,name,tip,depth,hp,shield,captain})
  })
  Object.freeze(routes)
  const eligible=(st:State,n:number)=>integer(n,1,routes.length)&&
    integer(st.campaign?.cleared,routes[n-1]!.gate,30)
  function deal(st:State,t:Ticket){
    if(!noExtra(t,allowed)||t.version!==1||!eligible(st,t.route)||!integer(t.seed,0,0xffffffff)||
       typeof t.line!=='string'||t.line.length>LIMIT||/[^0-7]/.test(t.line)||
       !integer(t.cleared,routes[t.route-1]!.gate,st.campaign.cleared)||
       !Array.isArray(t.team)||t.team.length!==2||t.team[0]===t.team[1]||
       !Array.isArray(st.pool?.owned)||!Array.from(t.team).every(id=>integer(id,1,8)&&st.pool.owned.includes(id)))return null
    const list=collectCards(c,st,t,true)
    if(!list)return null
    const route=routes[t.route-1]!, ownList=faces(list.crew)
    const pack:Decks={
      player:shuffle(ownList,t.seed),enemy:shuffle(route.captain.cards,t.seed^0xd5bc0791),
      ownList,foeList:route.captain.cards
    }
    let field:Field=protect({beat:1,player:fleet(HOME),enemy:fleet(route.hp,route.shield)})
    const record:Passage[]=[]
    const choose=()=>declare(field,pack.enemy.slice(0,HAND),pack.ownList.filter(a=>
      !record.some(o=>o.move.card.id===a.id)),solve,route.depth)
    // Only the opening lanes are identical. Use one seed bit to break that
    // tie without changing the declared card or consuming another draw.
    let intent:Course|null=Object.freeze<Course>({...choose(),lane:(t.seed&1)?1:0})
    const original=receipt(t,''), key=signature(t), cleared=st.harbor?.cleared?.includes?.(t.route)??false
    let ticket=t,line=''
    function preview(index:number,lane:Lane){
      if(!intent||!integer(index,0,HAND-1)||(lane!==0&&lane!==1)||!openLane(field,lane))return null
      const move={card:pack.player[index]!,lane}
      return {field,move,intent,preview:solve(field,move,intent)}
    }
    function advance(code:number){
      const action=preview(code%HAND,code>=HAND?1:0)
      if(!action)return null
      record.push(protect(action))
      line+=code
      pack.player.splice(code%HAND,1)
      pack.enemy.splice(pack.enemy.indexOf(action.intent.card),1)
      field=action.preview.after
      intent=action.preview.winner?null:Object.freeze(choose())
      return action
    }
    for(const ch of ticket.line)if(!advance(Number(ch)))return null
    function view(){
      return {route,team:original.team.slice(),deck:original.deck,hand:pack.player.slice(0,HAND),
        own:pack.ownList.slice(),theirs:pack.foeList.slice(),record:record.slice(),field,intent,winner:outcome(field)}
    }
    function play(state:State,index:number,lane:Lane){
      const log=state.harbor
      if(state!==st||!log||log.active!==ticket||spent.has(ticket)||ticket.line!==line||
         !integer(index,0,HAND-1)||(lane!==0&&lane!==1)||!Array.isArray(log.cleared)||
         log.cleared.includes(route.n)!==cleared||signature(ticket)!==key)return null
      const action=advance(index+lane*HAND)
      if(!action)return null
      spent.add(ticket)
      ticket=receipt(original,line)
      let prize:Prize|null=null
      if(intent)log.active=ticket
      else{
        const win=action.preview.winner==='player'
        const first=win&&!cleared
        prize=(globalThis.StarportRules?.('journey.event',{kind:'harbor',win,first}) as Prize|undefined)
          ?? {win,first,xp:first?45:win?12:0,bond:first?1:0,tickets:first?2:0}
        delete log.active
        log.last=ticket
        if(first)log.cleared.push(ticket.route)
        if(win){
          state.pool.tickets+=prize.tickets
          for(const id of ticket.team){
            state.xp[id]=(state.xp[id]||0)+prize.xp
            if(first)state.bonds[id]=(state.bonds[id]||0)+prize.bond
          }
        }
      }
      return {action,prize}
    }
    return {view,preview,play}
  }
  function valid(st:State){
    const log=st?.harbor
    if(!log||!noExtra(log,['cleared','last','active'])||!Array.isArray(log.cleared)||
      log.cleared.length>routes.length||new Set(log.cleared).size!==log.cleared.length||
      !Array.from(log.cleared).every(id=>eligible(st,id)))return false
    if(log.active!==undefined && !deal(st,log.active)?.view().intent)return false
    if(log.last!==undefined){
      const result=deal(st,log.last)?.view().winner
      if(!result||(result==='player'&&!log.cleared.includes(log.last.route)))return false
    }
    return true
  }
  function enter(st:State,route:number,seed:number){
    const p=st.campaign
    if(st.harbor?.active||!p||!eligible(st,route)||!Array.isArray(p.team))return null
    const t:Ticket={version:1,route,seed,cleared:p.cleared,deck:p.deck,team:p.team.slice(),line:''}
    freezeGear(p,t)
    const run=deal(st,t)
    if(!run)return null
    ;(st.harbor??={cleared:[]}).active=t
    return run
  }
  function leave(st:State){
    if(!st.harbor?.active)return false
    spent.add(st.harbor.active)
    delete st.harbor.active
    return true
  }
  function resume(st:State){
    const t=st.harbor?.active
    const run=t&&!spent.has(t)?deal(st,t):null
    return run?.view().intent?run:null
  }
  function log(st:State){
    const report=st.harbor?.last&&deal(st,st.harbor.last)?.view()
    return report?.winner?report:null
  }
  return Object.freeze({routes,limit:LIMIT,health:HOME,enter,resume,leave,log,valid})
}
export type Harbor=ReturnType<typeof createHarbor>
export type Cruise=NonNullable<ReturnType<Harbor['enter']>>
export type Soundings=ReturnType<Cruise['view']>

