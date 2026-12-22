import { ENERGY_MAX } from './energy'
import type { Cancel, Command, DirectorPort, Transition } from './contracts'

function legal(port: DirectorPort, command: Command): boolean {
  const now = port.read()
  if (!now) return false
  if ('boost' in command && (command.type !== 'play' || typeof command.boost !== 'boolean'
    || (command.boost && now.player.energy !== ENERGY_MAX))) return false
  // The web scene authorizes the order before a mutating dispatch. The
  // local rule guard remains available during startup or graphics failure.
  const allowed = typeof window === "undefined" ? undefined : window.StarBattle?.order?.(now,command)
  if (allowed !== undefined) return allowed
  if (command.type === 'next') return now.phase === 'round'
  if (now.phase !== 'play') return false
  if (command.type === 'pass') return true
  if (command.type !== 'play' && command.type !== 'swap') return false
  return Number.isInteger(command.index) && command.index >= 0 && command.index < now.hand.length
    && (command.type !== 'swap' || now.canSwap)
}

type State = 'detached'|'choose'|'interval'|'finished'|'committing'|'windup'|'recovery'|'resume'|'fault'|'disposed'
type Signal = 'route'|'issue'|'commit'|'strike'|'end'

// Only the host owns callbacks and the save transaction. Godot receives the
// current phase on each step, including when loading finishes halfway through.
export function director(port:DirectorPort) {
  let state:State='detached', serial=0, cancelling=false, issuing=false, cancel:Cancel|undefined
  function flow(event:Signal,clash=false): State {
    const phase=event==='route'?port.read()?.phase:undefined
    const result=globalThis.StarportRules?.('combat.flow',{state,event,clash,phase:phase||''})
    if(result)return result as State
    switch(event){
      case 'route': return phase==='play'?'choose':phase==='round'?'interval':phase==='done'?'finished':'detached'
      case 'issue': return state==='choose'||state==='interval'?'committing':state
      case 'commit': return clash?'windup':'resume'
      case 'strike': return state==='windup'?'recovery':state
      case 'end': return state==='windup'||state==='recovery'?'resume':state
    }
  }
  function display(action:()=>void){
    try{action()}catch(error){console.warn('战斗演出已跳过',error)}
  }
  function reset(next:State){
    serial++
    const stop=cancel
    cancel=undefined
    state=next
    finish=()=>{}
    if(stop){
      cancelling=true
      try{display(stop)}finally{cancelling=false}
    }
  }
  function present(change:Transition,key:number){
    function redraw(){
      if(serial!==key)return
      display(()=>port.resume(change))
      if(serial===key)reset(flow('route'))
    }
    function strike(){
      if(serial!==key||state!=='windup')return
      state=flow('strike')
      display(()=>port.strike(change))
    }
    function end(){
      if(serial!==key)return
      strike()
      if(serial!==key||state!=='recovery')return
      state=flow('end')
      redraw()
    }
    state=flow('commit',!!change.clash)
    if(state==='resume')return redraw()
    finish=end
    try {
      const stop=port.animate(change,{strike,end})
      if(stop && serial!==key)display(stop)
      else if(stop)cancel=stop
    } catch(error) {
      console.warn('已跳过异常演出',error)
      end()
    }
  }
  let finish=()=>{}
  function busy(){
    return cancelling || issuing || !['choose','interval','finished','detached'].includes(state)
  }
  return {
    issue(request:Command){
      if(busy() || state==='detached' || state==='finished' || !legal(port,request))return
      state=flow('issue')
      if(state!=='committing')return
      issuing=true
      const key=serial
      try {
        const from=port.read()
        const events=from?port.dispatch(request):[]
        if(!from||!events.length){
          if(serial===key)reset(flow('route'))
          return
        }
        const to=port.read()
        if(!to)throw Error('战局在提交前被清除')
        port.commit(to)
        if(serial===key)present({from,to,request,events,clash:events.find(v=>v.type==='clash')},key)
      } catch(error) {
        if(key===serial)reset('fault')
        if(port.error)display(()=>port.error!(error))
        else console.error('战斗提交失败',error)
      } finally { issuing=false }
    },
    attach(){ if(state==='detached'||!busy())reset(flow('route')) },
    detach(){ if(state!=='disposed' && state!=='fault')reset('detached') },
    finishEffect(){if(state==='windup'||state==='recovery')finish()},
    busy,status:()=>state,
    dispose(){ if(state!=='disposed')reset('disposed') },
  }
}
