/** Adapter for the optional three-watch route. The regular campaign's
 * team, active battle, puzzle and selected stage remain outside the run. */
import { lanterns } from './lanterns'
import type { createWatchbook, Receipt } from './watchbook'
import type { createRelay } from './relay'
import type { Light } from './light'
import type { Command } from './contracts'

type Journal=ReturnType<typeof createWatchbook>
type Relay=ReturnType<typeof createRelay>
type Run=NonNullable<ReturnType<Relay['open']>>
type Page='watchhall'|'watchroute'|'watchafter'
interface Port extends ParametersPort {
  state:Parameters<Journal['begin']>[0]
  levels:Parameters<Journal['begin']>[1]
  book:Journal
  relay:Relay
  open:(page:Page,markup:string)=>void
  play:(b:NonNullable<Run['battle']>)=>void
  report:(b:NonNullable<Run['battle']>)=>void
  map:()=>void
  pop:(title:string,body:string,style?:string)=>void
  save:()=>void
  error:(message:string)=>void
  sound:(key:string)=>void
}
type ParametersPort=Parameters<typeof lanterns.create>[0]

export function watches(p:Port) {
  const {state:st,levels,book:W,relay:R,pop,button:btn}=p
  const screen=lanterns.create(p)
  let run:Run|null=null
  let archive:Run|null=null
  let receipt:Receipt|undefined
  function hall() {
    if(st.campaign.cleared<R.unlock)return
    run=null
    archive=null
    receipt=undefined
    const saved=W.resume(st,levels)
    p.open('watchhall',screen.hall(st.patrol,saved?.ticket||st.campaign,saved?R.view(saved):null))
  }
  function map() {
    run=null
    archive=null
    receipt=undefined
    p.map()
  }
  function show() {
    if(!run)return hall()
    const j=R.view(run)
    archive=null
    if(j.phase==='route')p.open('watchroute',screen.route(j,st.patrol?.lamps||[]))
    else if(j.phase==='play'&&run.battle)p.play(run.battle)
    else {
      p.open('watchafter',screen.result(j,receipt))
      p.sound(j.phase==='done'?(j.won?'win':'hit'):j.history.at(-1)?.winner==='player'?'win':'hit')
    }
  }
  function begin() {
    if(run)return
    run=st.patrol?.active?W.resume(st,levels):W.begin(st,levels,Math.floor(Math.random()*4294967296))
    if(!run)return p.error('请先到远征地图检查双人阵容和牌组')
    p.save()
    show()
  }
  function record() {
    if(!run)return
    const award=W.record(st,run)
    if(award)receipt=award
  }
  function pick(id:string) {
    if(!run || (id!=='0'&&id!=='1') || !R.pick(run,id==='0'?0:1))return
    record()
    p.save()
    p.sound('magic')
    show()
  }
  function advance() {
    if(!run || !R.next(run))return
    record()
    p.save()
    show()
  }
  function scout(index:number,future=false) {
    if(!run)return
    const j=R.view(run)
    const pair=j.routes[j.watch-(future?0:1)]
    const choice=pair?.[index]
    if(!choice)return
    const inherited=future?undefined:j.history[j.watch-2]?.light.at(-1)
    pop((future?'预看 · ':'巡夜敌情 · ')+choice.stage.name,screen.scout(choice,inherited),'wide')
  }
  function current() {
    if(!run)return
    const side=run.path.at(-1)?.side
    if(side!==undefined)scout(side)
  }
  function info(k:Light) {
    if(Object.hasOwn(R.lights,k))pop(R.lights[k].name,screen.info(k,st.patrol?.lamps||[]))
  }
  function rules() {
    const active=run?.battle?.light
    const effects=active?'<div class="sw-rules">'+active.map(k=>screen.rule(k,'生效中')).join('')+'</div>':''
    pop('巡夜手册',effects+screen.rules())
  }
  function pause() {
    if(!run)return
    pop('暂离巡夜',`<p>${lanterns.watchTitle(run.watch)}　·　${R.view(run).wins} 胜。回灯藏或大厅都会保留进度。</p>
      <div class="ft-choices">${btn('home','回大厅','ft-action')}${btn('watchhall','回灯藏','ft-action')}
        ${btn('close','继续巡夜','ft-action ft-gold')}</div>`)
  }
  function abortDialog() {
    if(!st.patrol?.active)return
    pop('放弃本夜？',`<p>已完成的几更也不会结算。本夜的经验、新灯和契约信都会放弃，之前的收藏不受影响。</p>
        <div class="ft-choices">${btn('watchstop','放弃本夜','ft-action')}${btn('close','保留进度','ft-action ft-gold')}</div>`)
  }
  function history() {
    if(!st.patrol?.last)return
    archive=R.restore(st,levels,st.patrol.last)
    if(!archive)return
    const j=R.view(archive)
    pop('上夜回看',`<p>${archive.ticket.team.map(p.name).join(' · ')}　${p.deck(archive.ticket)}　${j.wins} 胜</p>${screen.histories(j)}`,'wide')
  }
  function frame(i:string) {
    const entry=(archive||run)?.path[+i]
    if(entry && entry.b.phase==='done')p.report(entry.b)
  }
  const commands={
    watchhall:hall,watchmap:map,watchbegin:begin,watchpick:pick,watchadvance:advance,
    watchrules:rules,watchinfo:info,watchscout:(i:string)=>scout(+i),watchnextinfo:(i:string)=>scout(+i,true),
    watchactive:current,watchabort:abortDialog,watchhistory:history,watchframe:frame,
    watchstop(){if(W.abort(st)){p.save();hall()}},
  }
  return {
    commands,show,record,pause,rules,hall,map,current,
    inBattle:()=>!!run?.battle,
    battle:()=>run?.battle,
    issue:(cmd:Command)=>run?R.act(run,cmd):[],
    banner:()=>run?.battle?screen.band(run.battle.light):'',
    title:()=>run?lanterns.watchTitle(run.watch):'',
    score:(who:'player'|'enemy')=>run?.path.filter(({b})=>b.winner===who).length??0,
  }
}

