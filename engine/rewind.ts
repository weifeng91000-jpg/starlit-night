import type { BackplayPoint } from './backplay'
import type { Element } from './contracts'

type Grade={player:{wins:number};enemy:{wins:number};winner:string;stage:{name:string}}
type Pace={turn:number;round:number}
type Art={
  btn:(cmd:string,label:string,cls:string,attr?:string)=>string
  icon:(name:string,size:number)=>string
  round:(cmd:string,name:string,label:string)=>string
  el:(e:Element,text:string,n:number)=>string
}
const tally=(g:Grade)=>g.player.wins+' 比 '+g.enemy.wins
const position=(t:Pace)=>'第 '+t.round+' 局 · 第 '+t.turn+' 拍'
const name=(t:BackplayPoint)=>t.type==='pass'?'让局':(t.type==='swap'?'换下':t.boost?'强化':'')+t.card!.name
/** Present decisions already made in this visit. Only public labels cross this
 * boundary. The campaign keeps all private snapshots in its own closure. */
export function rewind({btn,icon,round,el}:Art){
  const menu=(points:BackplayPoint[],base:Grade,here?:number,turning?:Pace)=>{
    const rows=[1,2,3].map(r=>{
      const list=points.filter(t=>t.round===r)
      if(!list.length)return ''
      const record=(t:BackplayPoint)=>{
        const key=t.type==='play'&&t.round===turning?.round&&t.turn===turning.turn
        const label=position(t)+'，原来'+name(t)+'，对手'+t.intent.name
        const art=t.card?el(t.card.element,'',18):icon('next',18)
        return btn('rp-'+t.id,`<span class="rw-action">
          <small>${t.turn} 拍</small><b>${art} ${name(t)}</b></span>
          <span class="rw-foe">对 ${el(t.intent.element,t.intent.name,14)}</span>${key?'<em>关键拍</em>':''}`,
          'rw-choice'+(key?' rw-key':''),`aria-label="${label}${key?'，关键拍':''}" aria-pressed="${t.id===here}"`)
      }
      return `<section class="rw-choices"><h3>第 ${r} 局</h3>
        <div>${list.map(record).join('')}</div></section>`
    }).join('')
    const helper=here?'选择其他起点，会重新开始练习。':'点击一次出牌、换牌或让局，回到你做决定之前。'
    return `<div class="rw-board"><div class="rw-actual"><span>${base.stage.name}</span>
      <b>正式战绩　${tally(base)}</b></div>
      <p>${helper} 起手和牌序不变，对手会根据你的新打法应战。</p>
      ${rows}
      <p class="rw-info">练习可撤回，不影响战绩和奖励。这里只保留本次进入战斗后的选择。</p>
      <footer>${here?btn('rp-back','返回正式结算','kb-link'):btn('close','返回结算','kb-link')}
        ${here?btn('close','保留当前练习','ft-action ft-gold'):btn('rp-'+points[0]!.id,icon('rewind',17)+' 从最早一拍开始','ft-action ft-gold')}</footer></div>`
  }
  function head(t:BackplayPoint,canUndo:boolean,fast:boolean){
    return `<header class="ft-head rw-head"><div>
      ${round('rp-back','back','返回正式结算')}
      ${btn('rp-menu',`<span>同局再试</span><small>从 ${t.round} 局 ${t.turn} 拍起</small>${icon('next',13)}`,'rw-trigger','aria-label="同局再试，更换起点"')}
      </div><div>
      ${btn('rp-undo',icon('rewind',17)+'<span>撤回</span>','rw-undo','aria-label="撤回一步" title="撤回上一步（Z）"'+(canUndo?'':' disabled'))}
      ${btn('speed',fast?'×2':'×1','ft-circle ft-speed','title="切换战斗速度（X）" aria-label="切换战斗速度"')}
      ${round('log','book','练习战报')}</div></header>`
  }
  const exit=()=>btn('rp-back','返回正式结算','ft-action')
  const undo=()=>btn('rp-undo',icon('rewind',16)+' 撤回','ft-action')
  function summary(base:Grade,trial:Grade,t:BackplayPoint){
    const phrase=base.winner==='player'?(trial.winner==='player'?'再次取胜':'原来的打法赢了'):
      trial.winner==='player'?'你改写了胜负':'再试一种打法'
    const body=`<div class="rw-conclusion"><span>${position(t)} · 原来${name(t)}</span>
      <b>正式 ${tally(base)} ${icon('next',15)} 练习 ${tally(trial)}</b>
      <small>仅练习 · 正式战绩和奖励保持原样</small></div>`
    return {phrase,body,controls:exit()+undo()+btn('rp-menu','换个起点','ft-action ft-gold')}
  }
  function footer(log:string,trial:boolean){
    return `<div class="rw-links">${btn('rp-menu',icon('rewind',16)+' 同局再试','ft-review rw-open','aria-label="同局再试"')}
      ${log}${trial?btn('showcase',icon('back',16)+' 返回试演','ft-review'):''}</div>`
  }
  return {menu,head,summary,footer,undo,exit}
}

