import type { Card, Element } from './contracts'
import type { Frame, Reading, After } from './trace'
import { energy } from './energy'
import { verdict } from './round'
import { hinge } from './hinge'

interface Result {player:After;enemy:After;winner:'player'|'enemy'|null}
interface Graphics {
  icon:(id:string,size:number)=>string
  mark:(id:string,size:number)=>string
  art:(c:Card)=>string
  colors:Record<Element,string>
  stats:(c:Card)=>string
  button:(action:string,label:string,css:string,attrs?:string)=>string
}
type Project=(f:Frame,index:number,boost:boolean)=>Result|null
const escape=(s:string)=>s.replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')

// 'blocked' is credited to the defender. Reflected and direct damage are
// credited to the dealer. Pierce bypasses the shield without spending it.
function amount(a:After, other:After) {
  const extra=a.damage-a.attack+other.blocked-a.reflected
  const through=a.pierce && other.shield ? '，穿过 '+other.shield+' 盾' : ''
  return [
    '攻击 '+a.attack+through,
    other.blocked?' − 对方格挡 '+other.blocked:'',
    a.reflected?' + 反伤 '+a.reflected:'',
    extra>0?' + 直伤 '+extra:'',
    ' → 伤害 '+a.damage
  ].join('')
}
function tip(a:After,b:After) {
  if (!a.damage && b.blocked) return '敌盾挡下全部 '+b.blocked+' 点攻击'
  if (b.reflected) return '敌方格挡 '+b.blocked+'，反伤 '+b.reflected
  if (b.pierce && a.shield) return '敌攻穿过我方 '+a.shield+' 盾'
  if (a.pierce && b.shield) return '穿过敌方 '+b.shield+' 盾'
  if (a.reflected) return '我方格挡 '+a.blocked+'，反伤 '+a.reflected
  if (b.heal && b.heal>=a.damage) return '敌方先回复 '+b.heal+' 生命'
  return ''
}
function health(was:Reading,self:After,other:After) {
  return '生命 '+was.hp+(self.heal?' + 治疗 '+self.heal:'')+' − 受伤 '+other.damage+' → '+self.hp
}
function label(out:Result) {
  const {player:a,enemy:e}=out
  if (!out.winner)return '尚未分胜负'
  const margin=a.overkill===undefined?null:{player:a.overkill,enemy:e.overkill??0}
  const win=out.winner==='player'
  const result=verdict(a,e,margin)
  if(result==='同分我方胜')return result
  if(result==='生命归零')return win?'本局胜 · 敌方归零':'本局负 · 我方归零'
  return (win?'本局胜 · ':'本局负 · ')+(win?result:result.replace('领先','落后'))
}
/** A piercing blow can leave more shield on the other side even if it deals
 * more damage. At zero HP the visible damage total alone is misleading. */
function decider({player:a,enemy:b,winner}:Result) {
  if(!winner || a.hp!==b.hp)return ''
  if(a.shield!==b.shield) {
    const mine=a.shield>b.shield
    const intro=(mine?b.pierce:a.pierce)
      ?(mine?'敌方穿盾，我方剩下 '+a.shield+' 盾。':'我方穿盾，敌方剩下 '+b.shield+' 盾。'):''
    return intro+'生命相同时先比余盾，'+(mine?'我方':'敌方')+'多 '+Math.abs(a.shield-b.shield)+' 盾，拿下本局。'
  }
  if(!a.hp && a.overkill!==undefined && b.overkill!==undefined) {
    return '双方归零且余盾相同，比较超过生命的伤害。我方 '+a.overkill+'，敌方 '+b.overkill+'。'+
      (a.overkill===b.overkill?'仍然同分，判我方胜。':'')
  }
  return '生命和余盾都相同，按本场规则判我方胜。'
}
// Compute the difference from two resolved attacks. A nominal +4 attack may
// hit a shield, break a tie by overkill, or have no effect after a knockout.
function gain(base:Result, raised:Result) {
  const result=(r:Result)=>r.winner==='player'?'本局胜':r.winner==='enemy'?'本局负':'继续交锋'
  const words:string[]=[]
  if(base.winner!==raised.winner)words.push(result(base)+' → '+result(raised))
  const diff=(title:string,n:number)=>{
    if(n)words.push(title+(n>0?' +':' −')+Math.abs(n))
  }
  diff('我方生命',raised.player.hp-base.player.hp)
  diff('敌方生命',raised.enemy.hp-base.enemy.hp)
  diff('我方盾',raised.player.shield-base.player.shield)
  diff('敌方盾',raised.enemy.shield-base.enemy.shield)
  if(!raised.winner){
    diff('我方蓄势',raised.player.charge-base.player.charge)
    diff('敌方蓄势',raised.enemy.charge-base.enemy.charge)
  }
  if(!words.length)return base.winner?'两种打法均为'+result(base)+'，可保留星能':'本拍结果相同，可保留星能'
  return words.join('　')
}
function list(log:readonly string[], frames:Frame[], g:Graphics) {
  const head=frames.length?'<p class="rc-intro">点任一拍可换牌试算，结果只在复盘中显示。</p>':''
  const rows=log.map(line=>{
    const match=/^([123]) 局 ([1234]) 拍　/.exec(line)
    const index=match?frames.findIndex(f=>f.round===Number(match[1]) && f.turn===Number(match[2])):-1
    const f=frames[index]
    if(!f)return '<li>'+escape(line)+'</li>'
    return '<li class="rc-has">'+g.button('beat-'+index,
      '<b>'+f.round+' 局 '+f.turn+' 拍</b><span>'+escape(line.slice(match![0].length))+'</span><em>试算'+g.icon('next',14)+'</em>',
      'rc-beat')+'</li>'
  }).join('')
  return head+'<ul class="ft-log rc-log">'+(rows||'<li>双方尚未交锋</li>')+'</ul>'
}

type EndTable=Frame & {replies:Card[]}
type Followup={
  probe:(index:number,boost:boolean)=>EndTable|null
  prefer?:{id:string,boost:boolean}
}
function open(frame:Frame,position:number,count:number,project:Project,g:Graphics,followup?:Followup) {
  const {index,boost}=frame
  const initial=project(frame,index,boost)
  if(!initial)return null
  const original=initial
  let current=index, powered=boost
  let paired:EndTable|null=null, next=0, spend=false, foe=0
  function offered(last:EndTable){
    if(!followup?.prefer)return null
    const {id,boost}=followup.prefer
    const n=last.hand.findIndex(c=>c.id===id)
    if(n<0 || boost && last.player.energy!==energy.max)return null
    return last.replies.every(intent=>project({...last,intent},n,boost)?.winner==='player')?{index:n,boost}:null
  }
  function select(key:string){
    if(paired){
      if(key==='prev')paired=null
      else if(key==='spend'&&paired.player.energy===energy.max)spend=!spend
      else if(/^end\d$/.test(key)&&paired.hand[+key.slice(3)])next=+key.slice(3)
      else if(/^foe\d{1,2}$/.test(key)&&paired.replies[+key.slice(3)])foe=+key.slice(3)
      return
    }
    if(key==='follow'&&followup){
      paired=followup.probe(current,powered)
      if(!paired)return
      const option=offered(paired)
      next=option?.index??0
      spend=option?.boost??false
      foe=0
      return
    }
    if(key==='actual'){
      current=index
      powered=boost
    }else if(key==='boost' && frame.player.energy===energy.max)powered=!powered
    else if(/^[0-5]$/.test(key) && frame.hand[Number(key)])current=Number(key)
  }
  function panel(name:string,card:Card,was:Reading,a:After,b:After) {
    const metrics=['余盾 '+a.shield,'蓄势 '+a.charge,a.energy===undefined?'':'星能 '+a.energy].filter(Boolean).join('　')
    const stats=a.tags.map(t=>'<i>'+escape(t)+'</i>').join('')
    return `<div class="rc-side" style="--el:${g.colors[card.element]}">
      <b>${g.mark(card.element,18)} ${name} · ${a.spent?'✦ ':''}${card.name}</b>
      <span>${amount(a,b)}</span>
      <span>${health(was,a,b)}</span>
      <strong>${metrics}</strong>
      <div class="rc-perks">${stats}</div>
    </div>`
  }
  function summary(title:string,card:Card,o:Result) {
    return `<div class="rc-summary ${o.winner?'rc-'+o.winner:''}">
      <span>${title} · ${o.player.spent?'✦':''}${card.name}</span>
      <b>${o.player.hp} 比 ${o.enemy.hp}</b><em>${label(o)}</em>
    </div>`
  }
  function finish(last:EndTable){
    const used=frame.hand[current]!
    const card=last.hand[next]!
    const outcomes=last.replies.map(intent=>project({...last,intent},next,spend))
    const wins=outcomes.filter(o=>o?.winner==='player').length
    const foes=last.replies.map((c,n)=>{
      const win=outcomes[n]?.winner==='player'
      return g.button('try-foe'+n,
        g.mark(c.element,15)+c.name+'<b>'+(win?'胜':'负')+'</b>',
        'rc-reply '+(win?'rc-passed':'rc-failed'),
        'style="--el:'+g.colors[c.element]+'" aria-pressed="'+(n===foe)+'" aria-label="假设敌方出'+c.name+'，我方'+(win?'胜':'负')+'"')
    }).join('')
    const deck=last.hand.map((c,i)=>g.button('try-end'+i,
      `<span class="rc-art">${g.art(c)}</span><span><b>${c.name}</b><small>${c.element} ${g.stats(c)}</small></span>`,
      'rc-choice','style="--el:'+g.colors[c.element]+'" aria-pressed="'+(next===i)+'" aria-label="末拍试出 '+c.name+'"')).join('')
    const opt=last.player.energy===energy.max?g.button('try-spend',spend?'✦ 已强化':'✦ 强化试算','rc-power','aria-pressed="'+spend+'"'):''
    const intent=last.replies[foe]!,out=outcomes[foe]
    if(!out)return ''
    return `<div class="rc-body rc-ending">
      <nav>${g.button('try-prev',g.icon('back',16)+' 改第三拍','rc-step')}
        <strong>${powered?'✦ ':''}${used.name} → ${spend?'✦ ':''}${card.name}</strong></nav>
      <p>第三拍后生命 ${last.player.hp} 比 ${last.enemy.hp}。不换牌，用手里剩下的牌接招。</p>
      <div class="rc-question"><b>选择末拍出牌</b>${opt}</div>
      <div class="rc-hand">${deck}</div>
      <div class="rc-question"><b>对手可能的招式</b><span class="rc-count" aria-live="polite">能赢 ${wins} / ${outcomes.length} 种</span></div>
      <div class="rc-foes">${foes}</div>
      <div class="rc-hold" aria-live="polite">${summary('对阵',intent,out)}</div>
      ${decider(out)?'<p class="rc-tie">'+decider(out)+'</p>':''}
      <div class="rc-sides">
        ${panel('我方',card,last.player,out.player,out.enemy)}
        ${panel('敌方',intent,last.enemy,out.enemy,out.player)}
      </div>
      <footer>${g.button('log',g.icon('back',16)+' 全部战报','rc-return')}
        <span>按公开牌表列出未打完的牌种，种数不代表概率。</span></footer>
    </div>`
  }
  function render(){
    if(paired)return finish(paired)
    const out=project(frame,current,powered)
    const played=frame.hand[index],move=frame.hand[current]
    if(!out||!played||!move)return ''
    const hand=frame.hand.map((c,i)=>g.button('try-'+i,
      `<span class="rc-art">${g.art(c)}</span><span><b>${c.name}</b><small>${c.element} ${g.stats(c)}</small></span>${i===index?'<i>原</i>':''}`,
      'rc-choice','style="--el:'+g.colors[c.element]+'" aria-pressed="'+(current===i)+'" aria-label="试出 '+c.name+(i===index?'，实际出牌':'')+'"')).join('')
    const cardControls = [
      frame.player.energy===energy.max?g.button('try-boost',powered?'✦ 已强化':'✦ 强化试算','rc-power','aria-pressed="'+powered+'"'):'',
      g.button('try-actual','还原实战','rc-restore',powered===boost&&current===index?'disabled':'')
    ].join('')
    const step=(delta:number)=>g.button('beat-'+(position+delta),delta===1?'后一拍 '+g.icon('next',16):g.icon('back',16)+' 前一拍',
      'rc-step',position+delta<0||position+delta>=count?'disabled':'')
    const turnTitle='第 '+frame.round+' 局 · 第 '+frame.turn+' 拍'
    const last=!out.winner&&followup?.probe(current,powered)
    const suggestion=last&&offered(last)
    const ending=last?g.button('try-follow',
      '<span>'+(suggestion?'末拍接「'+(suggestion.boost?'强化':'')+last.hand[suggestion.index]!.name+'」，能赢全部 '+last.replies.length+' 种来招。':
       '用余下 '+last.hand.length+' 张牌，试接 '+last.replies.length+' 种来招。')+'</span><b>推演末拍 '+g.icon('next',16)+'</b>','rc-follow'):''
    return `<div class="rc-body">
      <nav>${step(-1)}<strong>${turnTitle}</strong>${step(1)}</nav>
      <div class="rc-hold">${summary('实战',played,original)}
        <div aria-live="polite">${summary('试算',move,out)}</div>
      </div>
      ${decider(out)?'<p class="rc-tie">'+decider(out)+'</p>':''}
      <div class="rc-sides">
        ${panel('我方',move,frame.player,out.player,out.enemy)}
        ${panel('敌方',frame.intent,frame.enemy,out.enemy,out.player)}
      </div>
      <div class="rc-question"><b>换一张试试</b><div>${cardControls}</div></div>
      <div class="rc-hand">${hand}</div>
      ${ending}
      <footer>${g.button('log',g.icon('back',16)+' 全部战报','rc-return')}<span>${last?'试算不改变实战结果':'仅试算这一拍，实战结果保留'}</span></footer>
    </div>`
  }
  return {select,render,get paired(){return !!paired}}
}
export const chronicle=Object.freeze({list,open,tip,amount,gain,decider,hinge})

