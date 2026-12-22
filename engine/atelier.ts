import type { Card, Element } from './contracts'
import type { Mix } from './weave'
import { HAND } from './round'

type Move = Card & { readonly desc: string }
interface Recipe {
  id:string
  color:string
  name:string
  unlock:number
  cards:Move[]
}
interface Loadout {
  deck:string
  team:readonly number[]
  cleared:number
  mix?: Mix
  reserve?:number
  duet?:number
  relic?:number
}
interface Game {
  decks:Recipe[]
  strong: Record<Element,Element[]>
  weave: {
    make:(id:string, keep:number, sub:string, omit:number, cleared:number)=>Mix|null
    info:(id:string, mix:Mix|undefined, cleared:number)=>{sub:string; keep:number; omit:number}|null
    unlock:number
  }
  heroCards:(id:number,s:Loadout)=>Move[]
  deckCards:(deck:string,s:Loadout)=>Move[]
}
interface Target {
  name:string
  master?:boolean
  cards:Move[]
}
interface Port {
  icon:(id:string,size:number)=>string
  engraving:(card:Move)=>string
  emblem:(id:number)=>string
  button:(action:string,label:string,css:string,attrs?:string)=>string
  stats:(card:Move)=>string
  colors:Record<Element,string>
}
const pressed=(on:boolean)=>'aria-pressed="'+on+'"'
function choose(n:number,k:number) {
  if(k>n || k<0)return 0
  let ways = 1
  for(let i=1;i<=Math.min(k,n-k);i++)ways=ways*(n-i+1)/i
  return Math.round(ways)
}
// Probability for the unaltered opening hand. No RNG calls, hand peeking
// or policy assumptions. UI displays this separately from any win condition.
function opening(total:number, good:number, draws:number=HAND) {
  if(!Number.isInteger(total)||!Number.isInteger(good)||!Number.isInteger(draws)||
     draws>total||draws<2||good<2||good>total)return 0
  const all=choose(total,draws), rest=total-good
  return 1-(choose(rest,draws)+good*choose(rest,draws-1))/all
}
const percent=(p:number)=>p===1?'100%':p===0?'0%':p>.999?'>99.9%':(p*100).toFixed(1).replace(/\.0$/,'')+'%'

function begin(game:Game, p:Loadout, initial:string, enemy:Target, port:Port) {
  const { button:btn, icon, stats, colors } = port
  const { strong, weave } = game
  if (p.cleared < weave.unlock) return null
  const available=game.decks.filter(x=>x.unlock<=p.cleared)
  const primary=available.find(x=>x.id===initial)
  if (!primary)return null
  const equipped=initial===p.deck?weave.info(initial,p.mix,p.cleared):null
  const candidate=available.find(x=>x.id===equipped?.sub) || available.filter(x=>x!==primary).at(-1)
  if(!candidate)return null
  let main=primary, sub=candidate, keep=equipped?.keep ?? 0, omit=equipped?.omit ?? 2
  const own=p.team.flatMap(id=>game.heroCards(id,p))
  const old=own.concat(game.deckCards(p.deck,p))
  const amounts=new Map<Element,number>()
  for (const c of enemy.cards)amounts.set(c.element,(amounts.get(c.element)||0)+1)
  const targets=[...amounts].sort((a,b)=>b[1]-a[1])
  let target=targets[0]?.[0] ?? '月'
  const snapshot=()=>weave.make(main.id,keep,sub.id,omit,p.cleared)
  function select(action:string) {
    const arg=action.slice(1)
    if(action==='flip') {
      const prev=main
      main=sub
      sub=prev
      const prevKeep=keep
      keep=(omit+1)%3
      omit=(prevKeep+2)%3
    } else if (/^k[012]$/.test(action)) keep=+arg
    else if (/^o[012]$/.test(action)) omit=+arg
    else if (action[0]==='t' && amounts.has(arg as Element)) target=arg as Element
    else if (action[0]==='s') {
      const next=available.find(x=>x.id===arg && x!==main)
      if (next)sub=next
    }
  }
  function row(d:Recipe, c:Move,i:number) {
    const base=d===main, chosen=base?i===keep:i!==omit
    const tag=base?chosen?'留':'选':chosen?'留':'舍'
    const hint=base?'主套，保留此牌':chosen?'副套，舍去此牌':'副套，已舍去'
    return btn('mix-'+(base?'k':'o')+i,
      `<span class="mk-art">${port.engraving(c)}<i>${c.element}</i></span>
        <span class="mk-copy"><b>${c.name}</b><em>${stats(c)}</em><small>${c.desc}</small></span>
        <span class="mk-check">${chosen?icon('check',16):tag}</span>`,
      'mk-row'+(chosen?' mk-on':''),'style="--el:'+colors[c.element]+'" '+pressed(chosen)+
      ' aria-label="'+[hint,c.name,c.element,stats(c),c.desc,chosen?'已选':'未选'].join('，')+'"')
  }
  function group(d:Recipe, label:string) {
    return `<div class="mk-group" style="--kit:${d.color}">
      <div class="mk-cap"><b>${d.name}</b><span>${label}</span></div>
      ${d.cards.slice(0,3).map((c,i)=>row(d,c,i)).join('')}</div>`
  }
  function analyse(all:Move[]) {
    const vs=(c:Move)=>strong[c.element].includes(target)
    const good=all.filter(vs).length, current=old.filter(vs).length
    const elements=(Object.keys(strong) as Element[]).filter(e=>strong[e].includes(target)).join('、')
    const tabs=targets.map(([e,n])=>btn('mix-t'+e,e+' '+n,'mk-count',
        'style="--el:'+colors[e]+'" '+pressed(e===target)+' aria-label="敌方'+e+'属性 '+n+' 张，查看克制"')).join('')
    return `<section class="mk-chance">
      <div class="mk-enemy"><b>${enemy.master?'传奇 · ':''}${enemy.name}</b><span>${tabs}</span></div>
      <div class="mk-probe" aria-live="polite">
        <span>${elements}克${target}　<b>${good}</b> / ${all.length} 张</span>
        <span>起手 ${HAND} 张有至少 2 张克制牌 <em title="当前牌组">${percent(opening(old.length,current))}</em>
        ${icon('next',14)} <b class="${good>current?'mk-gain':good<current?'mk-loss':''}">${percent(opening(all.length,good))}</b></span>
      </div></section>`
  }
  function render() {
    const mix=snapshot()
    if(!mix)return ''
    const cards=game.deckCards(main.id,{...p, deck:main.id,mix})
    const last=cards[3]
    if(!last)return ''
    const emblem=last.kind==='信物' && p.relic?port.emblem(p.relic):port.engraving(last)
    const taken=main.id===p.deck && mix.every((id,i)=>p.mix?.[i]===id)
    const tabs=available.filter(d=>d!==main).map(d=>btn('mix-s'+d.id,d.name,'mk-choice',
      'style="--kit:'+d.color+'" '+pressed(sub===d)+' aria-label="副套 '+d.name+'"')).join('')
    return `<section class="mk-work">
      <nav aria-label="选择副套"><b>副套</b><div>${tabs}</div>${btn('mix-flip','主副互换','mk-flip')}</nav>
      <div class="mk-groups">${group(main,'主套 · 选一张')}${group(sub,'副套 · 点掉一张')}</div>
      <div class="mk-fixed" style="--el:${colors[last.element]}">
        <span class="mk-art">${emblem}<i>${last.element}</i></span>
        <span><small>第四格 · ${p.duet?'合奏':p.reserve?'援护':p.relic?'信物':main.name}</small>
        <b>${last.name}</b><em>${stats(last)}</em></span><small>${last.desc}</small>
      </div>
      ${analyse(own.concat(cards))}
      <footer>${btn('backmix',icon('back',16)+' 返回牌组','mk-back')}
        ${btn('wearmix',taken?'完成':'装备 '+main.name+' × '+sub.name,'ft-action ft-gold')}</footer>
    </section>`
  }
  return { render,select,snapshot,deck:()=>main.id }
}
export const atelier = Object.freeze({ begin,opening })

