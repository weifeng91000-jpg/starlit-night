import type {createRival,Tier,Ticket} from './rival'
import type {progression} from './progression'

type Arena=ReturnType<typeof createRival>
export type Duel=NonNullable<ReturnType<Arena['open']>>
type State=Parameters<Arena['open']>[0] & Parameters<typeof progression.xp>[0] & {duels?:Ledger}
interface Ledger {
  version:1
  spar:number[]
  crown:number[]
  draft?:number[]
  played:number
  wins:number
  active?:Ticket
  picking?:Ticket
  last?:Ticket
}
export interface Prize {
  win:boolean; first:boolean; xp:number; tickets:number; bond:number
}
const fresh=():Ledger=>({version:1,spar:[],crown:[],played:0,wins:0})
const fields=new Set([...Object.keys(fresh()),'active','last','draft','picking'])
const counter=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER-1

/** The invitation references a private two-seat table. Neither the draft nor
 * resuming a saved table changes the player's expedition or patrol loadout. */
export function createLeague(R:Arena) {
  const unlock=5, elite=10, total=R.list().length
  const leases=new WeakMap<Duel,Ticket>()
  function eligible(st:State,id:number,tier:Tier) {
    return !!st?.campaign && Number.isInteger(id)&&id>=1&&id<=total &&
      (tier==='spar'?st.campaign.cleared>=unlock:
       (tier==='draft'||tier==='crown')&&st.campaign.cleared>=(tier==='draft'?unlock:elite)&&!!st.duels?.spar?.includes?.(id))
  }
  function restore(st:State,ticket:Ticket) {
    if(!ticket || ticket.cleared<(ticket.tier==='crown'?elite:unlock) ||
       !eligible(st,ticket.captain,ticket.tier))return null
    return R.restore(st,ticket)
  }
  function resume(st:State) {
    const ticket=st.duels?.active
    if(!ticket||st.duels?.picking)return null
    const run=restore(st,ticket)
    if(run&&run.battle.phase!=='done'){
      leases.set(run,ticket)
      return run
    }
    return null
  }
  function begin(st:State,captain:number,tier:Tier,seed:number,draft=st.campaign){
    if(st.duels?.active||st.duels?.picking||tier==='draft'||!eligible(st,captain,tier))return null
    if(seed===st.duels?.last?.seed)seed=(seed+1)>>>0
    const run=R.open({...st,campaign:{...draft,cleared:st.campaign.cleared}},captain,tier,seed)
    if(!run)return null
    const d=st.duels??=fresh()
    d.active=R.save(run)
    leases.set(run,d.active)
    return run
  }
  function seat(st:State,captain:number,team:number[],seed:number,pool:number) {
    const d=st.duels
    if(!d||d.picking||d.active||!eligible(st,captain,'draft')||!Array.isArray(team))return null
    if(seed===d.last?.seed)seed=(seed+1)>>>0
    const t:Ticket={version:1,captain,tier:'draft',team:[...team],deck:'dawn',cleared:st.campaign.cleared,
      pool,seed,log:'',picks:''}
    const q=R.table(st,t)
    if(!q)return null
    d.picking=t
    return q.table
  }
  function current(st:State){
    const t=st?.duels?.picking
    if(!t||t.log!==''||t.cleared<unlock||st.duels?.active||t.seed===st.duels?.last?.seed||
       !eligible(st,t.captain,'draft'))return null
    return R.table(st,t)?.table??null
  }
  function select(st:State,round:number,index:number) {
    const d=st.duels,t=d?.picking
    if(!d||!t||!Number.isInteger(index)||current(st)?.round!==round)return null
    const q=R.table(st,t,index)
    if(!q)return null
    d.picking={...t,picks:q.picks}
    return q.table
  }
  function enter(st:State) {
    const d=st.duels,t=d?.picking
    if(!d||!t||!current(st)?.selection)return null
    const run=restore(st,t)
    if(!run)return null
    d.active=t
    delete d.picking
    leases.set(run,t)
    return run
  }
  function abort(st:State) {
    if(!st.duels?.active&&!st.duels?.picking)return false
    delete st.duels.active
    delete st.duels.picking
    if(!st.duels.played)delete st.duels
    return true
  }
  function prize(tier:Tier,win:boolean,first:boolean):Prize {
    const result=globalThis.StarportRules?.('journey.event',{kind:tier,win,first}) as Prize|undefined
    if(result)return result
    if(!win)return {win:false,first:false,xp:0,tickets:0,bond:0}
    return {win,first,xp:first?(tier==='crown'?40:tier==='draft'?30:20):12,tickets:first?(tier==='crown'?2:1):0,bond:first?1:0}
  }
  function record(st:State,run:Duel):Prize|null {
    const d=st.duels, previous=d?.active
    if(!d||!previous||leases.get(run)!==previous)return null
    const {log,seed}=run.ticket
    if(seed!==previous.seed||typeof log!=='string'||log.length!==previous.log.length+1||!log.startsWith(previous.log))return null
    // Only the action log may advance. Use the seats, seed, tier and picks
    // bound to this lease, even if a view has since edited its own ticket.
    const t={...previous,log}
    if(run.battle.phase!=='done'){
      d.active=t
      leases.set(run,t)
      return null
    }
    delete d.active
    d.last=t
    d.played++
    const result=prize(t.tier,run.battle.winner==='player',!d[t.tier]?.includes(t.captain))
    if(result.first)(d[t.tier]??=[]).push(t.captain)
    if(result.win){
      d.wins++
      st.pool.tickets+=result.tickets
      for(const id of t.team){
        st.xp[id]=(st.xp[id]||0)+result.xp
        if(result.bond)st.bonds[id]=(st.bonds[id]||0)+result.bond
      }
    }
    return result
  }
  function valid(st:State) {
    const d=st?.duels
    if(!d||!st.campaign||!st.pool||st.campaign.cleared<unlock||d.version!==1||Object.keys(d).some(k=>!fields.has(k))||
       !counter(d.played)||!counter(d.wins)||d.wins>d.played||
       (!d.active&&!d.last))return false
    for(const type of ['spar','crown','draft'] as const){
      if(type==='draft'&&!Object.hasOwn(d,type))continue
      const list=d[type]
      if(!Array.isArray(list)||list.length>total||new Set(list).size!==list.length||
         !list.every(id=>eligible(st,id,type)))return false
    }
    const cleared=d.spar.length+d.crown.length+(d.draft?.length||0)
    if(cleared>d.wins || (!!cleared!==!!d.wins))return false
    if(Object.hasOwn(d,'picking')&&!current(st))return false
    if(Object.hasOwn(d,'active')){
      const live=restore(st,d.active!)
      if(!live||live.battle.phase==='done'||live.ticket.seed===d.last?.seed)return false
    }
    if(!d.played)return !Object.hasOwn(d,'last')
    const t=d.last
    if(!t)return false
    const last=restore(st,t)
    if(!last||last.battle.phase!=='done')return false
    if(last.battle.winner==='player')return !!d.wins&&!!d[t.tier]?.includes(t.captain)
    return d.wins<d.played
  }
  return Object.freeze({unlock,elite,total,eligible,begin,seat,current,select,enter,abort,record,resume,valid,prize})
}

