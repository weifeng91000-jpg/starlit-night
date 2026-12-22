/** A hand of independent previews. Every row starts from the same intent,
 * revealed cards and public totals. The projection never has a private deck. */
import type { Card, Element } from './contracts'
import type { Reading, After, Frame } from './trace'
import { chronicle } from './chronicle'
import { energy } from './energy'
import { verdict } from './round'
type Side=Reading&{wins:number}
type Position=Pick<Frame,'stageId'|'player'|'enemy'|'intent'|'round'|'tier'|'master'|'turn'|'light'|'hand'>&{
  phase:string;player:Side;enemy:Side
}
type Result={player:After;enemy:After;winner:'player'|'enemy'|null}
type Project=(frame:Frame,index:number,boost:boolean)=>Result|null
type Label={title:string;banner:string;mood:'won'|'lost'|'open'}
type Option=Label&{
  card:Card
  index:number
  boost:boolean
  out:Result
  bank:boolean
}
type Render={
  button:(action:string,label:string,css:string,attrs?:string)=>string
  icon:(name:string,n:number)=>string
  colors:Record<Element,string>
  art:(card:Card)=>string
  progress?:(index:number,boost:boolean)=>string
  stockLink?:string
}
const score=(r:Result):Label=>{
  const {player:a,enemy:b,winner}=r
  if(!winner){
    const d=a.hp-b.hp
    const title=d===0?'生命持平':d>0?'领先 '+d:'落后 '+(-d)
    return {title,banner:title,mood:'open'}
  }
  const win=winner==='player'
  const margin=a.overkill===undefined?null:{player:a.overkill,enemy:b.overkill??0}
  const reason=verdict(a,b,margin)
  const title=win?'本局胜':'本局负'
  return {title,banner:title+' · '+(reason==='生命归零'?(win?'敌方归零':'我方归零'):
    win?reason:reason.replace('领先','落后')),mood:win?'won':'lost'}
}
function options(board:Position,project:Project,hand=board.hand) {
  if(board.phase!=='play'||!hand.length||!board.intent)return null
  const {stageId,player,enemy,round,turn,intent,master,light,tier}=board
  const frame:Frame={stageId,round,turn,player,enemy,hand,intent,index:-1,boost:false,
    ...(master?{master}:{}),...(tier?{tier}:{}),...(light?{light}:{})}
  const modes=player.energy===energy.max?[false,true]:[false]
  const rows:Option[][]=[]
  for (const boost of modes){
    const list:Option[]=[]
    for(const [index,card] of hand.entries()){
      const out=project(frame,index,boost)
      if(!out)return null
      // Mark an actual saving only if winning at normal strength secures
      // this round and another round will really draw on the retained energy.
      const normal=boost?rows[0]![index]!.out:out
      const bank=modes.length>1&&!light&&!player.wins&&normal.winner==='player'
      list.push({...score(out),index,boost,out,card,bank})
    }
    rows.push(list)
  }
  return rows
}
const escape=(s:string)=>s.replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
const name=(o:Option)=>(o.boost?'强化':'')+o.card.name
function difference(base:Option,now:Option) {
  if(base===now)return ''
  const a=base.out,b=now.out
  const changes:string[]=[]
  function diff(title:string,delta:number) {
    if(delta)changes.push(title+(delta>0?' +':' −')+Math.abs(delta))
  }
  if(a.winner!==b.winner)changes.push(base.title+' → '+now.title)
  diff('我方生命',b.player.hp-a.player.hp)
  diff('敌方生命',b.enemy.hp-a.enemy.hp)
  diff('我盾',b.player.shield-a.player.shield)
  diff('敌盾',b.enemy.shield-a.enemy.shield)
  if(!a.winner&&!b.winner){
    diff('我方蓄势',b.player.charge-a.player.charge)
    diff('敌方蓄势',b.enemy.charge-a.enemy.charge)
  }
  if(a.player.energy!==undefined){
    diff('我方星能',b.player.energy!-a.player.energy)
    diff('敌方星能',b.enemy.energy!-a.enemy.energy!)
  }
  if(a.player.overkill!==undefined&&b.player.overkill!==undefined&&!a.player.hp&&!a.enemy.hp&&!b.player.hp&&!b.enemy.hp){
    diff('我方溢伤',b.player.overkill-a.player.overkill)
    diff('敌方溢伤',b.enemy.overkill!-a.enemy.overkill!)
  }
  return changes.join(' · ')||'拍后数值相同'
}
function explain(choice:Option) {
  const {out,bank}=choice
  if(bank&&(!choice.boost||out.winner==='player'))return '普通出牌即胜，能把满星能留给下局。'
  const decider=chronicle.decider(out)
  if(decider)return decider
  const {player:a,enemy:b}=out
  const note=[chronicle.tip(a,b),a.heal?'治疗 '+a.heal:'',...a.tags.slice(0,3)].filter(Boolean)
  return note.join(' · ') || (choice.banner===choice.title?'本拍伤害已计入治疗与格挡。':choice.banner)
}
function begin(board:Position,index:number,charged:boolean,project:Project){
  const preview=options(board,project)
  if(!preview)return null
  const rows=preview
  let mode=charged&&rows[1]?1:0
  let inspected=rows[mode]![index]??rows[mode]![0]!
  let pinned=inspected
  const actions={
    pick(n:number){
      if(Number.isInteger(n)&&rows[mode]?.[n])inspected=rows[mode]![n]!
    },
    strength(n:number){
      if(n!==0&&n!==1||!rows[n])return
      mode=n
      inspected=rows[mode]![inspected.index]!
    },
    pin(){pinned=inspected},
  }
  function render(g:Render){
    const {button:btn,icon}=g
    const power=board.player.energy!==undefined
    const all=rows[mode]!
    const modeSwitch=rows[1]?`<div class="hc-power">${['普通','强化'].map((s,i)=>btn('cmode-'+i,(i?'✦ ':'')+s,'',`aria-pressed="${mode===i}"`)).join('')}</div>`:''
    const values=(k:'hp'|'shield'|'charge'|'energy',o:Option)=>
      `<span class="hc-values"><b>${o.out.player[k]}</b><i>/</i><b>${o.out.enemy[k]}</b></span>`
    const table=all.map(o=>{
      const {card,bank,index:i,out,mood}=o
      const pin=pinned===o
      const label=(o.bank&&!o.boost?'可留能 · ':'')+o.banner
      const pair=(field:'hp'|'shield'|'charge'|'energy')=>out.player[field]+' 比 '+out.enemy[field]
      const spoken=`对照第${i+1}张 ${name(o)}，生命${pair('hp')}，护盾${pair('shield')}，蓄势${pair('charge')}${power?'，星能'+pair('energy'):''}，${label}${pin?'，基准':''}`
      return btn('cpick-'+i,`<span class="hc-title">${g.art(card)}
          <span><strong><i>${card.element}</i>${card.name}</strong>
          <small>伤 ${out.player.damage}　受 ${out.enemy.damage}</small></span></span>
          ${values('hp',o)}${values('shield',o)}${values('charge',o)}${power?values('energy',o):''}
          <span class="hc-eval ${mood}">${o.title}${bank&&!o.boost?'<small>可留能</small>':''}</span>`,
          'hc-row'+(pin?' hc-pinned':''),`aria-label="${spoken}" aria-pressed="${inspected===o}" style="--h:${g.colors[card.element]}"`)
    }).join('')
    const foe=board.intent
    const delta=difference(pinned,inspected)
    const note=explain(inspected)
    const progress=g.progress?.(inspected.index,inspected.boost)
    const pair=`<b class="hc-ours">我</b> / <b class="hc-theirs">敌</b>`
    return `<section class="hc${power?' hc-stars':''}"><div class="hc-summary">
      <div>第 ${board.turn} 拍　<span style="color:${g.colors[foe.element]}">${board.enemy.energy===energy.max?'✦ ':''}${foe.element} · ${foe.name}</span></div>
      ${modeSwitch}</div>
      <div class="hc-head hc-row"><span>拍后　${pair}</span><span>生命</span><span>余盾</span><span>蓄势</span>${power?'<span>星能</span>':''}<span>本局</span></div>
      <div class="hc-body">${table}</div>
      <div class="hc-lens" aria-live="polite">
        <div><span>${delta?'对比 '+name(pinned):'当前基准'} <b>${name(inspected)}</b></span><strong class="${inspected.mood}">${inspected.banner}</strong></div>
        <div class="hc-delta">${escape(delta||'点其他手牌，对照这一拍的得失。')}</div>
        <div class="hc-tip">${escape(note)}</div>
        ${progress?'<div class="hc-seal">'+escape(progress)+'</div>':''}
      </div>
      <div class="hc-actions">${btn('cpin',icon('pin',16)+(pinned===inspected?'已设基准':'设为基准'),'ft-tool',pinned===inspected?'disabled':'')}
        ${g.stockLink||'<span>只选牌，回战场后出牌</span>'}
        ${btn('cuse','选用'+name(inspected),'ft-action ft-gold')}</div>
    </section>`
  }
  return {actions,render,
    isCurrent(value:unknown){return value===board},
    pick(){return {index:inspected.index,boost:inspected.boost,id:inspected.card.id}},
  }
}
// A list of what-ifs, not a draw prediction. The caller passes the public
// roster in printed order and the IDs that were actually played. We never
// accept a table, seed, draw pile or an opponent's hand.
type Inventory=Position&{canSwap:boolean;player:Side&{remaining:number}}
function stock(board:Inventory,roster:readonly Card[],used:readonly string[],
               strong:Record<Element,readonly Element[]>,project:Project) {
  if(!board.canSwap||board.phase!=='play'||!board.intent||!board.hand.length||
     !board.player.remaining||roster.length!==14)return null
  const catalog=new Set(roster.map(c=>c.id))
  if(catalog.size!==14)return null
  for(const id of [...used,...board.hand.map(c=>c.id)])if(!catalog.delete(id))return null
  if(catalog.size!==board.player.remaining)return null
  const cards=roster.filter(c=>catalog.has(c.id))
  const out=options(board,project,cards)
  const held=options(board,project)
  if(!out||!held)return null
  const moves=out[0]!.map((a,i)=>{
    const b=out[1]?.[i]
    const counter=strong[a.card.element].includes(board.intent.element)
    const link=!!board.player.last&&board.player.last!==a.card.element
    const mark=a.mood==='won'?'win':b?.mood==='won'?'power':
      a.mood==='lost'&&(!b||b.mood==='lost')?'loss':'open'
    return {a,b,counter,link,mark} as const
  })
  const wins=moves.filter(x=>x.mark==='win'||x.mark==='power').length
  const heldWins=held[0]!.filter((o,i)=>o.mood==='won'||held[1]?.[i]?.mood==='won').length
  return {moves,wins,heldWins,counters:moves.filter(x=>x.counter).length,links:moves.filter(x=>x.link).length}
}
function renderStock(x:NonNullable<ReturnType<typeof stock>>,board:Inventory,g:Render){
  const powered=x.moves[0]?.b!==undefined
  const stat=(o:Option)=>`<span class="hc-values"><b>${o.out.player.hp}</b><i>/</i><b>${o.out.enemy.hp}</b></span>`
  const note=x.heldWins?'手里已有 '+x.heldWins+' 张能赢下本局。':
    x.wins?'手牌本拍无法取胜，余牌中有 '+x.wins+' 张可胜。':
    x.moves.every(m=>m.mark==='loss')?'这些余牌都无法挽回本局。':'看看哪几张能改善局面。'
  const label={win:'本局胜',power:'强化胜',loss:'本局负',open:'继续'}
  const html=x.moves.map(({a,b,counter,link,mark})=>{
    const tags=[counter?'克制':'',link?'连携':''].filter(Boolean).join(' · ')
    return `<div class="st-line"><span class="st-name" style="color:${g.colors[a.card.element]}">${g.art(a.card)}
      <span>${a.card.name}${tags?'<small>'+tags+'</small>':''}</span></span>
      ${stat(a)}${b?stat(b):''}<span class="st-${mark}">${label[mark]}</span></div>`
  }).join('')
  return `<section class="hc st-list${powered?' st-charged':''}">
    <div class="hc-summary"><div>对阵 ${board.intent.name}</div><span>余 ${x.moves.length} 张　克制 ${x.counters}　连携 ${x.links}</span></div>
    <p class="st-lesson">${note}</p>
    <div class="st-line st-head"><span>拍后　我 / 敌</span><span>普通生命</span>${powered?'<span>强化生命</span>':''}<span>结果</span></div>
    ${html}
    <small>假设换到并立刻打出这张牌。按牌表列出，可能包含此前换到牌底的牌，不代表抽取顺序或概率。${powered?'标注「强化胜」时需用满星能。':''}</small>
  </section>`
}
export const compare=Object.freeze({begin,options,difference,score,stock,renderStock})

