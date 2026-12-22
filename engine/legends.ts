import type { Card, Opponent } from './contracts'
import { trophies } from './trophies'
import { mixUnlock } from './weave'

interface Master extends Opponent {
  title:string
  field:string
  tip:string
  cards:readonly Card[]
}
interface Journey { cleared:number; trophies?:readonly number[]; trim?:number }
type Components={
  asset:(name:string)=>string
  label:(id:number)=>string
  icon:(id:string,size:number)=>string
  mark:(id:string,size:number)=>string
  portrait:(master:Master)=>string
  button:(action:string,label:string,css:string,attrs?:string)=>string
}
interface Context extends Components {
  current:Master
  stages:readonly Master[]
  journey:Journey
  squad:string
  rule:string
}
const roman=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ']
const tie='同血先比余盾。双方归零且余盾相同，再比超出生命的伤害。仍相同则你赢。'
const esc=(t:string)=>t.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
function book({ current:s, stages, journey:p, label, icon, mark, portrait, button, asset, squad, rule }:Context) {
  const f=trophies.describe(s.id)
  if(!f || s.id>p.cleared)return ''
  const owned=p.trophies?.includes(s.id), equipped=s.id===p.trim
  const turns = stages.map(leader=>{
    const locked = p.cleared<leader.id, taken=p.trophies?.includes(leader.id)
    const text=locked?label(leader.id)+' 后':taken?'已攻克':'可挑战'
    return button('legend-'+leader.id,
      `<b>${roman[leader.chapter]}</b><i>${locked?icon('lock',16):taken?icon('check',16):mark('crown',17)}</i><small>${text}</small>`,
      'lt-tab','aria-pressed="'+(leader.id===s.id)+'" aria-label="'+
      (locked?'主线 '+label(leader.id)+' 通过后开放':'传奇 '+leader.name+' '+text)+'"'+(locked?' disabled':''))
  }).join('')
  const trophy=button('trim-'+(equipped?0:s.id),equipped?'卸下牌框':owned?'装备牌框':'首胜解锁牌框',
      'lt-wear',owned?'':'disabled')
  return `<section class="lt-page" style="${trophies.tint(s.id)}">
    <nav class="lt-path" aria-label="传奇首领">${turns}</nav>
    <div class="lt-body">
      <div class="lt-col">
        <div class="lt-card" aria-hidden="true">
          <i>${mark('crown',26)}</i><div class="lt-creature">${portrait(s)}<div class="lt-scene"><img src="${esc(asset('foe'+s.id+'.webp'))}" alt="" draggable="false"></div></div>
          <strong>${f.title}</strong><small>${equipped?'使用中':owned?'已收藏':'牌框预览'}</small>${trophies.frame(s.id)}
        </div>
        ${trophy}
      </div>
      <div class="lt-guidance">
        <div class="lt-status">${s.name}　·　${owned?'传奇复战':'传奇首胜'} <em>牌框 ${p.trophies?.length||0} / 6</em></div>
        <h3>${s.title}</h3>
        <div class="lt-power"><b>双方规则</b>${s.field}</div>
        <p><strong>首领特性</strong>　${rule}</p>
        <p class="lt-suggest">${s.tip}</p>
        ${button('mscout-'+s.id,icon('cards',17)+' 敌方牌组 · '+s.cards.length+' 张 '+icon('next',14),'lt-deck')}
        ${p.cleared>=mixUnlock?button('mastermix','自组战术 '+icon('next',14),'lt-deck mk-legend'):''}
        <p class="lt-tie">${tie}</p>
      </div>
    </div>
    ${owned ? `<p class="lt-message">${f.memory}</p>`:''}
    <footer>
      <div><b>${esc(squad)}</b><small>胜利得契约信 × 1　首胜另赠「${f.title}」牌框</small></div>
      <div class="lt-buttons">${button('mteam-'+s.id,'调整阵容','ft-action')}${button('master-'+s.id,mark('crown',21)+' 挑战传奇','ft-action ft-gold')}</div>
    </footer>
  </section>`
}
/** Extra margin belongs to the side dealing the damage, never the victim. */
type Panel={ hp:number; shield:number; overkill?:number }
function tiebreak(out:{
  player:Panel;enemy:Panel;reason?:string;winner?:string|null;roundWinner?:string|null;
  overkill?:{player:number;enemy:number}
}) {
  const {player:a,enemy:b,reason}=out, win=out.roundWinner||out.winner
  if(!win || a.hp!==b.hp || reason?.includes('让局'))return ''
  const hp=a.hp ? '生命各 '+a.hp : '双方归零'
  const result=win==='player'?'我方胜':'敌方胜'
  const pa=out.overkill?.player??a.overkill, pb=out.overkill?.enemy??b.overkill
  const shields=a.shield===b.shield
  if(shields && !a.hp && pa!==undefined && pb!==undefined)
    return `双方归零 · 盾各 ${a.shield} · 溢伤 ${pa} 比 ${pb} · ${pa===pb?'同分我方胜':result}`
  return `${hp} · 盾 ${a.shield} 比 ${b.shield} · ${shields?'同分我方胜':result}`
}
export const legends=Object.freeze({book,tiebreak,tie})

