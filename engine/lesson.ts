import type { Beat, EncoreGame, Play, Choice } from './encore'
import type { Reading } from './trace'
import { cardface } from './cardface'
type Profile=Parameters<EncoreGame['list']>[0]
type Port={
  st:Profile
  game:EncoreGame
  asset(key:string):string
  sound(key:string):void
  save():void
  render(html:string):void
  hub():void
  error(text:string):void
  focus(n:number,text?:string):void
  button(cmd:string,label:string,cls?:string,extra?:string):string
  title(n:number):string
}
type Frame=NonNullable<Beat['seat']>
const status=(side:Reading)=>[
  side.last?'前'+side.last:'',side.shield?'盾 '+side.shield:'',
  side.charge?'蓄势 '+side.charge:'',side.energy===3?'满星能':'',
].filter(Boolean).join(' · ')
const shown=(o:Choice)=>`${o.boost?'强化 ':''}${o.move.name}`
const point=(v:Choice['result'])=>`${v.player.hp} : ${v.enemy.hp}`
const label=(t:number)=>t===3?'第三拍':'末拍'
export function lesson(port:Port){
  const {st,game,asset,button:bt,render,focus}=port
  let topic=0,moves:Play[]=[],state:Beat|null=null
  let picked='',boost=false,help=false,award=false
  const cmd=(action:string,label:string,cls='',attributes='')=>bt('lab'+action,label,cls,attributes)
  function launch(code:number){
    const data=game.replay(st,code)
    if(!data)return port.error('本曲需要先收录一条尾声')
    topic=code
    moves=[]
    state=data
    picked=''
    help=award=boost=false
    focus(0)
    draw()
  }
  function cast(o:Choice){
    const {result:r}=o
    const lines=[...r.player.tags,r.enemy.power===1?'敌方强化受克':''].filter(Boolean).join(' · ')
    return `<div class="cl-cast" aria-live="polite"><div><span>拍后生命　我 : 敌</span><b>${point(r)}</b>
      <small>${r.winner?r.winner==='player'?'本局胜':'本局负':r.player.energy===3?'满能进末拍':'可留盾 '+r.player.shield}</small></div>
      <p>打出 ${r.player.damage}　受到 ${r.enemy.damage}　余盾 ${r.player.shield}　蓄势 ${r.player.charge}</p>
      <small>${lines||'未触发额外效果'}</small></div>`
  }
  function select(d:Beat,f:Frame){
    const foe=f.intent
    const own=f.choices.filter(c=>!c.boost)
    const pick=own.length===1?own[0]!.move.id:picked
    const current=f.choices.find(c=>c.move.id===pick&&c.boost===boost)
    const first=d.log[0]
    const tip=first?`第三拍 · ${shown(first)} 对 ${first.intent.name}`:'用这两张牌各一次，赢下这局。强化机会一次。'
    const candidates=own.map(({move:c},i)=>{
      const intro=c.hero?port.title(c.hero):'合奏'
      const mark=c.id===pick
      const stats=`${c.element} · 攻${c.attack} 盾${c.shield}${c.heal?' 疗'+c.heal:''}`
      return cmd('pick-'+i,`<img src="${asset(cardface.art(c))}" alt=""><span>${intro}<b>${c.name}</b><small>${stats}</small></span>`,'cl-option',`aria-pressed="${mark}"`)
    }).join('')
    const able=f.choices.some(c=>c.boost)
    const stamp=able?cmd('energy',boost?'✦ 已强化':'✦ 强化','cho-sub',`aria-pressed="${boost}"`):''
    render(`<div class="cl-head"><h3>${d.topic} <small>· ${label(f.turn)}</small></h3>
       ${cmd('hint',help?'收起提示':'提示')+bt('hub','回到曲目')}</div>
       <div class="cl-match"><img src="${asset('form'+f.stage.id+'.webp')}" alt=""><div><small>${f.stage.name}　${f.stage.rule||''}</small>
       <strong>${f.enemy.energy===3?'✦ 强化 ':''}${foe.name}　${foe.element} · 牌面攻${foe.attack} / 盾${foe.shield}${foe.heal?' / 疗'+foe.heal:''}</strong></div></div>
       <div class="cl-score"><div>我 <b>${f.player.hp}</b><small>${status(f.player)}</small></div>
       <div>敌 <b>${f.enemy.hp}</b><small>${status(f.enemy)}</small></div></div>
       <p class="cho-note">${help?d.hint:tip}</p>
       <div class="cl-picks">${candidates}</div>
       ${current?cast(current):`<div class="cl-empty">选一张看本拍结果<br><small>${d.claimed?'本题已破局 · 可重复练习':'首次破局 · 契约信 × 1'}</small></div>`}
       <div class="cho-ops">${stamp}${cmd('play',f.turn===3?'出第三拍':'出最后一拍','cho-primary',current?'':'disabled')}</div>`)
  }
  function finish(d:Beat){
    const more=game.list(st,Math.floor(topic/10)).find(t=>t.code!==topic)
    const rows=d.log.map(row=>`<div class="cl-step">
      <small>${label(row.turn)} · ${shown(row)} 对 ${row.intent.name}</small>
      <strong>${point(row.result)}</strong>
      <p>${row.result.player.tags.join(' · ')||'普通交锋'}</p></div>`).join('')
    const alt=moves.length===2&&moves[0]&&moves[1]&&game.replay(st,topic,[
      {id:moves[1].id,boost:moves[0].boost},{id:moves[0].id,boost:moves[1].boost},
    ])
    const last=alt&&alt.log.at(-1)
    const switched=last&&last.intent.id!==d.log.at(-1)!.intent.id
    const swap=last?`<small>相同强化时机，调换顺序　${point(last.result)}　${alt.win?'胜':'负'}
      ${switched?' · 对方改出'+last.intent.name:''}</small>`:''
    const message=d.win?d.note:help?d.hint:'再试一次。换一下顺序，或把星能留给另一张牌。'
    render(`<div class="cl-head"><small>合奏挑战 · ${d.topic}</small>${bt('hub','回到曲目')}</div>
      <h2>${d.win?'破局成功':'差了一步'}</h2><span>${d.reason==='生命归零'?(d.win?'敌方':'我方'):(d.win?'我方':'敌方')}${d.reason}　${award?'首胜 · 契约信 +1':d.claimed?'首胜奖励已领取':'首胜可得契约信 × 1'}</span>
      ${rows}${swap}<p class="cho-note">${message}</p>
      <div class="cho-ops">${!d.win?cmd('hint',help?'收起提示':'提示','cho-sub'):''}
      ${cmd('retry','再试一次',d.win?'cho-sub':'cho-primary')}
      ${d.win&&more?cmd('open-'+more.code,'挑战 · '+more.topic,'cho-primary'):''}</div>`)
    focus(d.win?(d.log.find(v=>v.move.hero)?.move.hero||0):0)
  }
  function draw(){
    const d=state
    if(!d)return port.hub()
    if(d.seat)select(d,d.seat)
    else finish(d)
  }
  function play(){
    const f=state?.seat
    if(!f)return
    const base=f.choices.filter(c=>!c.boost)
    const pick=base.length===1?base[0]!.move.id:picked
    if(!f.choices.some(c=>c.move.id===pick&&c.boost===boost))return
    const line=[...moves,{id:pick,boost}]
    const d=game.replay(st,topic,line)
    if(!d)return
    if(d.complete){
      const receipt=game.settle(st,topic,line)
      if(!receipt)return
      award=receipt.first
      if(award)port.save()
      port.sound(d.win?'win':'hit')
    }else port.sound('magic')
    moves=line
    state=d
    boost=false
    picked=''
    draw()
  }
  function act(command:string,n:number){
    if(command==='labopen')return launch(n)
    if(!state)return
    if(command==='labretry')return launch(topic)
    if(command==='labplay')return play()
    if(command==='labhint')help=!help
    else if(command==='labpick'){
      const move=state.seat?.choices.filter(c=>!c.boost)[n]?.move
      if(!move)return
      picked=move.id
      focus(move.hero)
    }else if(command==='labenergy'&&state.seat?.choices.some(c=>c.boost))boost=!boost
    else return
    draw()
  }
  function links(pair:number) {
    const list=game.list(st,pair)
    return list.length?`<div class="cl-links"><small>合奏挑战</small>${list.map(t=>cmd('open-'+t.code,(t.claimed?'✓ ':'')+t.topic)).join('')}</div>`:''
  }
  return {act,links}
}

