/** The controller owns the current selection. These renderers only consume a
 * public snapshot, with the exact same exchange passed to the tooltip, number
 * display and impact animation. No timers, model mutations or DOM queries. */
import { type Harbor,type Soundings,type Passage } from './harbor'
import { type Field,type Lane,type Course,type Beacon,LANES,light,live,guard,openLane } from './crossing'
import {cardface,symbolKey} from './cardface'
import type {Card,Element} from './contracts'
import {ENERGY_MAX,energy as effects} from './energy'
import type {Lesson} from './harbor-practice'

type Side='enemy'|'player'
type Printed=Card&{desc?:string;owner?:number}
export interface Painter {
  name:(id:number)=>string
  asset:(src:string)=>string
  img:(id:number)=>string
  colors:Record<Element,string>
  icon:(key:string,n:number)=>string
  button:(command:string,body:string,style?:string,extra?:string)=>string
  stats:(card:Card)=>string
  strong:Record<Element,readonly Element[]>
  link:(prev:Element|'',next:Element)=>string
}
export const coast=(i:Lane)=>i===0?'西':'东'
const pip=(e:number)=>'<span class="qt-fire" aria-label="星能 '+e+'/3">'+[1,2,3].map(t=>'<i class="'+(t<=e?'lit':'')+'"></i>').join('')+'</span>'
const names=(i:Side)=>i==='enemy'?'敌':'我'
const other=(i:Side)=>i==='enemy'?'player':'enemy'
const sign=(n:number)=>n>0?'+'+n:String(n)
const held=(yes:boolean)=>'aria-pressed="'+yes+'"'
function diff(a:number,b:number){
  return a===b?String(a):a+'<em>→</em><b class="'+(a>b?'qt-low':'qt-high')+'">'+b+'</b>'
}
function energy(s:Field,side:Side){
  const n=s[side].energy
  return '<small class="qt-en">'+n+'/3</small>'+pip(n)+(n===ENERGY_MAX?'<em>强化</em>':'')
}
export function ruling(s:Field) {
  const a=s.player,b=s.enemy
  if(s.tiebreak)return '双塔同灭 · 溢伤 '+s.tiebreak.player+' 比 '+s.tiebreak.enemy
  if(live(a)!==live(b))return '亮塔 '+live(a)+' 比 '+live(b)
  if(light(a)!==light(b))return '总灯火 '+light(a)+' 比 '+light(b)
  if(guard(a)!==guard(b))return '余盾 '+guard(a)+' 比 '+guard(b)
  return '两方同分'
}
export function chart(p:Painter) {
  const {button:btn,asset,icon,colors,name}=p
  const hero=(id:number)=>'<span class="qt-portrait"><img alt="" draggable="false" style="'+cardface.focus(id)+'" src="'+p.img(id)+'"></span>'
  const pair=(ids:readonly number[])=>ids.map(id=>hero(id)).join('')
  const owner=(c:Printed)=>c.hero||c.owner?name(c.hero||c.owner!):c.kind
  const face=(c:Printed)=>owner(c)+' · '+c.name
  const src=(c:Card)=>asset(symbolKey(c)+'.webp')
  const token=(c:Card)=>'<img class="qt-token" draggable="false" alt="" src="'+src(c)+'">'
  const element=(c:Card)=>'<i class="qt-el" style="--tone:'+colors[c.element]+'">'+c.element+'</i>'
  const detail=(c:Printed)=>(c.desc||'直接攻击').replace('第 4 拍','第 4、8 拍').replace('第 3 拍','第 3、7 拍')
  const print=(c:Card,k:number,selected:number)=>btn('qcard-'+k,`
     <span class="qt-skill">${token(c)}${element(c)}<em>${owner(c)}</em></span>
     <strong>${c.name}</strong>
     <span>${p.stats(c)}</span>
     <small>${cardface.cue(c)}</small>`,'qt-card',
     `aria-label="手牌 ${k+1} ${face(c)} ${c.element} ${p.stats(c)} ${detail(c)}" style="--tone:${colors[c.element]}" ${held(k===selected)}`)

  function building(t:Beacon,side:Side,i:Lane,after:Beacon,impact:boolean){
    const type=side==='enemy'?'sun':'star'
    const remaining=after.hp>0
    const status=(after.shield?'盾'+after.shield+' ':'')+
      (after.charge?'蓄'+after.charge+' ':'')+(after.last?'上'+after.last:'')
    const change=after.hp-t.hp
    const caption=t.hp?(remaining?diff(t.hp,after.hp):t.hp+' → 熄灭'):'已熄灭'
    return `<span class="qt-building qt-${type} ${!t.hp?'qt-dark':''} ${impact&&change?'qt-pulse':''}">
      <img alt="" draggable="false" src="${asset('twin-'+type+(t.hp?'':'-out')+'.webp')}">
      <span class="qt-meter"><span>${names(side)}${coast(i)}<strong>${caption}</strong></span>
        <i><i style="width:${100*t.hp/t.maxHp}%"></i><b style="width:${100*after.hp/after.maxHp}%"></b></i>
        ${status?'<small>'+status+'</small>':''}</span>
      ${impact&&change?'<strong class="qt-hit">'+sign(change)+'</strong>':''}
    </span>`
  }
  function banner(c:Card,side:Side){
    return `<span class="qt-flag qt-${side}" style="--tone:${colors[c.element]}">${token(c)}<b>${c.name}</b></span>`
  }
  function columns(s:Field,intent:Course|null,lane:Lane,move:Passage|null,impact=false,blind=false){
    const after=blind?s:move?.preview.after??s
    const zones=LANES.map(i=>{
      const occupied=intent?.lane===i,closed=!openLane(s,i)
      const a=s.player.towers[i].hp,b=s.enemy.towers[i].hp
      const note=closed?'已熄灭':!intent?'':!b?'守塔':!a?'反攻':occupied?'迎战':'侧攻'
      const info=coast(i)+'路，'+note+'，我方灯火 '+a+'，敌方灯火 '+b+(occupied?'，敌方派出'+intent.card.name:'')
      const bay=`${building(s.enemy.towers[i],'enemy',i,after.enemy.towers[i],impact)}
        <span class="qt-sail">
         ${occupied?banner(intent.card,'enemy'):''}
         <span class="qt-place">${coast(i)}路<i>${note}</i></span>
         ${move?.move.lane===i?banner(move.move.card,'player'):''}
        </span>
        ${building(s.player.towers[i],'player',i,after.player.towers[i],impact)}`
      return btn('qlane-'+i,bay,'qt-lane '+(occupied?'qt-danger':''),
        'aria-label="'+info+'" '+held(!!intent&&lane===i)+(closed||!intent||impact?' disabled':''))
    }).join('')
    return `<div class="qt-board ${impact?'qt-impact':''}">
      <img alt="" class="qt-water qt-land" src="${asset('twin-sea.webp')}">
      <img alt="" class="qt-water qt-tall" src="${asset('twin-cove.webp')}">
      ${zones}</div>`
  }
  function info(m:Passage,side:Side){
    const move=side==='player'?m.move:m.intent
    const result=m.preview.results[move.lane]!
    const v=result[side],o=result[other(side)]
    const after=m.preview.after[side].towers[move.lane]
    const target=other(side),before=m.field[target].towers[move.lane].hp
    const hp=m.preview.after[target].towers[move.lane].hp
    const zone=names(target)+coast(move.lane)+'塔'
    const hit=before?zone+' '+before+' → '+(hp||'熄灭'):zone+'已灭，攻击不计灯火'
    const status=[...v.tags||[],o.blocked?'对方挡下 '+o.blocked:'',
      v.heal?'修复 '+v.heal:'',o.pierce&&v.shield?'被穿盾':''].filter(Boolean)
    return `<section><b>${names(side)}方 · ${coast(move.lane)}路　${face(move.card)}</b>
      <p>${p.stats(move.card)}　${detail(move.card)}</p>
      <span>攻击 ${v.attack} → 伤害 ${v.damage}　${hit}</span>
      <p>${status.join(' · ')}${status.length?'　':''}己方余盾 ${after.shield} · 蓄势 ${after.charge}</p></section>`
  }
  function analysis(m:Passage){
    const {field:s,preview:{after:t}}=m
    return `<div class="qt-detail"><strong>第 ${s.beat} 拍　${m.move.lane===m.intent.lane?'同路交锋':'分路出击'}</strong>
     ${info(m,'player')}${info(m,'enemy')}
     <p>我方总灯火 ${light(s.player)} → ${light(t.player)}　敌方 ${light(s.enemy)} → ${light(t.enemy)}</p>
     <p>我方星能 ${s.player.energy} → ${t.player.energy}　敌方 ${s.enemy.energy} → ${t.enemy.energy}</p>
     ${t.tiebreak?'<p>'+ruling(t)+'。只计算这一拍攻击亮塔的溢伤。</p>':''}
     <p>空路只靠余盾防守。穿盾的攻击会绕过护盾，熄灭的塔还能发起反攻。</p></div>`
  }
  function threat(v:Soundings){
    if(!v.intent)return ''
    const {lane:i,card:c}=v.intent
    const t=v.field.enemy.towers[i],target=v.field.player.towers[i]
    const strong=p.strong[c.element],counter=(Object.keys(p.strong) as Element[]).filter(e=>p.strong[e].includes(c.element))
    const chained=p.link(t.last,c.element)
    const full=v.field.enemy.energy===ENERGY_MAX
    const amp=full?'本拍强化 · '+effects.effect(c.element,false).label+'。被克制后为'+effects.effect(c.element,true).label+'。':''
    const label=target.hp?'目标为我方'+coast(i)+'塔，剩 '+target.hp+' 灯火、'+target.shield+' 盾。':'我方此塔已灭，这次攻击不会减少灯火。'
    return `<div class="qt-detail"><strong>第 ${v.field.beat} 拍 · 敌攻${coast(i)}路</strong>
      <section><b>${element(c)} ${face(c)}　${p.stats(c)}</b><p>${detail(c)}</p>
      <span>${label}</span>
      <p>${t.charge?'蓄势使攻击 +'+t.charge+'。':''}${chained?chained+'。':''}${amp}</p></section>
      <p>同路用${counter.join('或')}迎战可克制对手，攻击 +3。${strong.join('和')}会被克制。</p>
      <p>分路时双方都不触发克制。选一张牌后，可点试算栏核对实际伤害。</p></div>`
  }
  function rail(v:Soundings,h:number,lane:Lane,m:Passage|null,impact:boolean,opposite:Passage|null=null,question?:Lesson) {
    const s=v.field,c=v.intent!.card,a=v.intent!.lane,sel=m?.move.card
    const armed=!!m
    if(question)m=null
    const end=m?.preview.winner,score=end&&m?ruling(m.preview.after):''
    const actionTitle=impact?'交锋中':!armed?'选一张牌':coast(lane)+'路出击'
    const delta=(o:Side,step=m)=>step?light(step.preview.after[o])-light(s[o]):0
    const fallback='点手牌，再选航道。当前'+(a===lane?'迎战':'侧攻')+coast(lane)+'路。'
    const tactic=m?.preview.results[lane]?.player.tags||[]
    const warning=m&&!s.enemy.towers[lane].hp?'敌塔已灭，仅能守塔':m&&!s.player.towers[lane].hp?'从熄灭的塔反攻':''
    const summary=end?score:([warning,...tactic].filter(Boolean).join(' · ')||(sel?'本拍无额外加成':fallback))
    const cardInfo=sel?face(sel)+'　'+detail(sel):'第 '+s.beat+' 拍 · '+v.route.name
    const track=m?`<span class="qt-delta"><b>我方 ${sign(delta('player'))}</b>　<b>敌方 ${sign(delta('enemy'))}</b> ${icon('info',15)}</span>`:''
    const landing=(i:Lane)=>{
      const option=i===lane?m:opposite,disabled=!openLane(s,i)
      const mine=sign(delta('player',option)),theirs=sign(delta('enemy',option))
      const verdict=option?.preview.winner
      const label=coast(i)+'路'
      const result=verdict==='draw'?'平局':verdict==='player'?'胜利':verdict==='enemy'?'落败':''
      const value=result?'<small class="qt-verdict qt-'+verdict+'">'+result+'</small>':
        option?'<small><b>我'+mine+'</b><b>敌'+theirs+'</b></small>':''
      const desc=option?' aria-description="我方灯火变化 '+mine+'，敌方 '+theirs+'。'+result+'"':''
      return btn('qlane-'+i,label+value,'qt-pick','aria-label="'+label+'" '+held(i===lane)+desc+(disabled||impact?' disabled':''))
    }
    const prediction=question?
      btn('qtip','<b>'+question.title+' · '+(sel?sel.name+' '+detail(sel):'最后一拍')+' <em class="qt-unlock">提示 · 开启试算</em></b><span>'+question.clue+'</span>','qt-predict qt-question','aria-label="演练提示 '+question.title+'，'+question.clue+'，点选查看提示或开启实时试算"'):
      btn('qprobe','<b>'+cardInfo+'</b><span>'+summary+'</span>'+track,'qt-predict',m?'aria-label="本拍试算 '+cardInfo+'。'+summary+'，我方总灯火变化 '+sign(delta('player'))+'，敌方 '+sign(delta('enemy'))+'"':'disabled')
    return `<section class="qt-rail">
      ${btn('qfoe',`<span class="qt-aimart">${token(c)}</span>
        <span class="qt-aimtext"><small>敌攻${coast(a)}路　${energy(s,'enemy')}</small>
        <strong>${element(c)} ${face(c)} ${icon('info',14)}</strong>
        <span>${p.stats(c)} · ${detail(c)}</span></span>`,'qt-aim',`style="--tone:${colors[c.element]}" aria-label="敌方意图 ${coast(a)}路 ${face(c)} ${c.element} ${p.stats(c)} ${detail(c)}"`)}
      <div class="qt-command">
       ${btn('qmine',pair(v.team)+'<span>我方牌库 '+icon('cards',16)+'</span>','qt-link')}
       <span>${energy(s,'player')}　灯火 ${light(s.player)} 比 ${light(s.enemy)}</span>
      </div>
      <div class="qt-hand">${v.hand.map((q,k)=>print(q,k,h)).join('')}</div>
      ${prediction}
      <footer class="qt-release">${LANES.map(landing).join('')}
      ${btn('qcast',actionTitle+(end?'<small>'+(end==='draw'?'同分':end==='player'?'胜利':'落败')+'</small>':''),'ft-action ft-gold qt-go'+(end==='enemy'?' qt-warn':''),armed&&!impact?'':'disabled')}</footer></section>`
  }
  return {hero,pair,face,src,detail,columns,rail,analysis,threat}
}
export type Charts=ReturnType<typeof chart>
export type Route=Harbor['routes'][number]

