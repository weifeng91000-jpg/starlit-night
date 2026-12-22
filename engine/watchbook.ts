import type { Ticket, createRelay } from './relay'
import type { Light } from './light'
import { progression } from './progression'

type Relay=ReturnType<typeof createRelay>
type Run=NonNullable<ReturnType<Relay['open']>>
type Levels=Parameters<Relay['open']>[1]
type State=Parameters<Relay['open']>[0] & Parameters<typeof progression.xp>[0] & { patrol?:Book }
interface Book {
  version:1
  nights:number
  defended:number
  perfect:number
  lamps:Light[]
  active?:Ticket
  last?:Ticket
}
export interface Receipt {
  wins:number
  tickets:number
  xp:number
  bond:number
  fresh:Light[]
  bonus:number
}
const initial=():Book=>({version:1,nights:0,defended:0,perfect:0,lamps:[]})
const fields=new Set([...Object.keys(initial()),'active','last'])
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER-1

/** The game owns settlement. The route simulation itself never issues rewards.
 * The durable state contains at most two input histories, no speculative boards.
 */
export function createWatchbook(R:Relay) {
  const size=Object.keys(R.lights).length
  // The saved ticket, not the seed, identifies the current checkpoint.
  // An abandoned run or a lagging UI cannot play into a newer session, even
  // if the restart uses identical gear, seed and command history.
  const current=new WeakMap<Run,Ticket>()
  function resume(st:State,levels:Levels) {
    const ticket=st.patrol?.active
    if(!ticket)return null
    const run=R.restore(st,levels,ticket)
    if(run)current.set(run,ticket)
    return run
  }
  function begin(st:State,levels:Levels,seed:number) {
    if(st.patrol?.active)return null
    if(st.patrol?.last?.seed===seed)seed=(seed+1)>>>0
    const run=R.open(st,levels,seed)
    if(!run)return null
    const book=st.patrol??=initial()
    book.active=R.save(run)
    current.set(run,book.active)
    return run
  }
  function abort(st:State) {
    if(!st.patrol?.active)return false
    delete st.patrol.active
    if(!st.patrol.nights)delete st.patrol
    return true
  }
  function lit(run:Run):Light[] {
    return [...new Set(run.path.filter(({b})=>b.winner==='player').map(({b})=>b.light.at(-1)!))]
  }
  // Commit once, synchronously, before the hit animation. Rendering, replaying
  // and reopening a finished watch only read the last ticket.
  function record(st:State,run:Run):Receipt|null {
    const book=st.patrol
    if(!book?.active || current.get(run)!==book.active)return null
    const ticket=R.save(run), previous=book.active
    if(previous.seed!==ticket.seed || previous.log.length+1!==ticket.log.length ||
       !ticket.log.startsWith(previous.log))return null
    if(run.phase!=='done'){
      book.active=ticket
      current.set(run,ticket)
      return null
    }
    const {wins}=R.view(run)
    const fresh=lit(run).filter(id=>!book.lamps.includes(id))
    const reward=globalThis.StarportRules?.('journey.patrol',{
      wins,fresh:fresh.length,lamps:book.lamps.length,total:size,
    }) as Pick<Receipt,'bonus'|'tickets'|'xp'|'bond'>|undefined
    const bonus=reward?.bonus ?? (fresh.length && book.lamps.length+fresh.length===size ? 2 : 0)
    const tickets=reward?.tickets ?? Math.max(0,wins-1)+bonus
    const xp=reward?.xp ?? wins*12,bond=reward?.bond ?? (wins>=2?1:0)
    delete book.active
    book.last=ticket
    book.lamps.push(...fresh)
    book.nights++
    if(wins>=2)book.defended++
    if(wins===3)book.perfect++
    st.pool.tickets+=tickets
    for(const id of ticket.team){
      if(xp)st.xp[id]=(st.xp[id]||0)+xp
      if(bond)st.bonds[id]=(st.bonds[id]||0)+bond
    }
    return {wins,tickets,xp,bond,fresh,bonus}
  }
  function valid(st:State):boolean {
    const d=st.patrol
    if(!d || d.version!==1 || Object.keys(d).some(k=>!fields.has(k)) ||
       ![d.nights,d.defended,d.perfect].every(count) ||
       d.nights<d.defended || d.defended<d.perfect ||
       !Array.isArray(d.lamps) || d.lamps.length>size || new Set(d.lamps).size!==d.lamps.length ||
       d.lamps.some(id=>typeof id!=='string' || !Object.hasOwn(R.lights,id)) ||
       d.lamps.length>d.nights+d.defended+d.perfect || (!d.last && !d.active) ||
       (d.defended && !d.lamps.length))return false
    const levels=(id:number)=>progression.rank(progression.xp(st,id))
    if(Object.hasOwn(d,'active')){
      const live=R.restore(st,levels,d.active!)
      if(!live || live.phase==='done' || live.ticket.seed===d.last?.seed)return false
    }
    if(!d.nights)return !Object.hasOwn(d,'last')
    if(!d.last)return false
    const prior=R.restore(st,levels,d.last)
    if(!prior || prior.phase!=='done')return false
    const {wins}=R.view(prior)
    const previous=d.defended-Number(wins>=2)
    const perfect=d.perfect-Number(wins===3)
    if(perfect<0 || previous<perfect || previous>=d.nights)return false
    const found=lit(prior)
    return found.every(id=>d.lamps.includes(id)) && d.lamps.length-found.length<=d.nights-1+previous+perfect
  }
  return Object.freeze({begin,resume,abort,record,valid})
}

