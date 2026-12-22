import {keepsake} from './keepsake'
import type {createMarks,SealGoal,SealStatus} from './marks'
import type {Frame} from './trace'
import type {colorOptions} from './mark-warning'
interface Opponent {id:number;chapter:number;name:string;tier?:string;master?:boolean}
interface Page {
  page:string;stage:Opponent
  view:(Omit<Frame,'index'|'boost'>&{winner?:string;phase:string}) | null
  result?:{seal?:number;first?:boolean}
  records():Frame[]
  puzzle:boolean
  absent:boolean
}
interface Context{
  p:Parameters<typeof keepsake.describe>[0]
  marks:ReturnType<typeof createMarks>
  warning?:(s:Opponent)=>string
  alternatives?:(s:Opponent)=>ReturnType<typeof colorOptions>
  button:(a:string,l:string,c:string,x?:string)=>string
  icon:(name:string,s:number)=>string
  asset:(name:string)=>string
  current:()=>Page
  pop:(title:string,body:string,mode:string)=>void
}
const code=(n:number)=>Math.ceil(n/5)+'-'+((n-1)%5+1)
const solid=(counts:boolean[])=>counts.map(v=>v?'★':'☆').join(' ')
const permitted=({puzzle,stage,view}:Page)=>!puzzle&&!stage.tier&&!stage.master&&!view?.light

// A view over verified replay frames. The suggested play is a disposable last
// frame and never a condition for clearing the stage or receiving regular loot.
export function compass(ctx:Context){
  const {button,icon,p,marks,current,pop,asset}=ctx
  const lit=(n:number)=>!!p.seals?.includes(n)
  const info=(s:Opponent)=>keepsake.describe(p,s.chapter)!
  function scan(screen:Page){
    if(screen.page==='map'||screen.absent)return null
    return marks.read(screen.stage.id,screen.records())
  }
  function change(n:number,boost:boolean){
    const screen=current(),v=screen.view
    if(!permitted(screen)||screen.absent||!v||screen.page!=='play'||v.phase!=='play'||!v.hand[n]||lit(screen.stage.id))return ''
    const past=screen.records(),g=marks.read(screen.stage.id,past)
    if(!g||g.done)return ''
    const now=marks.read(screen.stage.id,[...past,{...v,index:n,boost}])
    if(!now)return ''
    return (now.done?'★ 满足条件':now.value>g.value?'☆ '+g.value+' → '+now.value+' / '+g.aim:'☆ '+g.value+' / '+g.aim)+' · '+g.title
  }
  function title(){
    const screen=current(),s=screen.stage
    if(!permitted(screen))return ''
    const done=lit(s.id)
    const g=scan(screen)
    if(!g)return ''
    const mini=done?'★':g.done?'☆ 已达':'☆ '+g.value+'/'+g.aim
    const note=done?'已获得':g.done?'本场达标，获胜后领取':g.value+' / '+g.aim
    return button('seals',`<small>${code(s.id)}</small>${s.name}<span class="${g.done||done?'ms-on':''}">${mini}</span>`,'ms-title',
      `aria-label="${s.name}，星印 · ${g.title}，${note}"`)
  }
  function entry(s:Opponent){
    const got=lit(s.id)
    const site=info(s)
    const goal=marks.goal(s.id)!
    const gap=!got&&ctx.warning?.(s)
    return button('seals',`<b>${got?'★ 已获星印':gap?'☆ 需调牌':'☆ 星印'}</b><span>${goal.title}</span><small>本章 ${site.count}/5</small>${icon('next',14)}`,'ms-entry'+(got?' ms-on':gap?' ms-gap':''),
      `aria-label="星印 · ${goal.title}，${got?'已获得，':gap?'可选目标，需调牌。'+gap:'可选目标，'}本章 ${site.count} / 5"`)
  }
  function receipt(){
    const sc=current()
    if(!permitted(sc)||sc.absent)return ''
    const {stage:s,page,result}=sc,done=page==='result',fresh=done&&result?.seal===s.id
    if(lit(s.id)&&!fresh)return ''
    const g=scan(sc)
    if(!g)return ''
    const site=info(s)
    const text=fresh?'★ 获得星印':!done&&g.done?'☆ 已达标，赢下本场可得':done&&g.done?'☆ 胜场可得':'☆ '+g.value+' / '+g.aim
    const reward=done&&site.open&&(fresh&&[3,5].includes(site.count)||s.id%5===0&&result?.first)
    return button('seals',`<b>${text}</b> ${g.title} ${icon('next',14)}`,'ms-receipt'+(fresh?' ms-on':''))+
      (reward?button('postcards','打开明信片 · '+site.title+' '+icon('next',15),'ft-unlock ms-reward'):'')
  }
  function proof(g:SealStatus,screen:Page){
    const f=screen.records()[g.at]
    if(!f)return ''
    return button('beat-'+g.at,
      `第 ${f.round} 局 · 第 ${f.turn} 拍　${f.boost?'强化':''}${f.hand[f.index]!.name}　回看 ${icon('next',14)}`,'ms-proof')
  }
  function show(){
    const sc=current(),s=sc.stage,inMap=sc.page==='map',end=sc.page==='result'
    if(!inMap&&!permitted(sc))return
    const mark=scan(sc),site=info(s)
    const goal:SealGoal=marks.goal(s.id)!
    const gap=inMap&&!lit(s.id)&&ctx.warning?.(s)
    const choices=gap?ctx.alternatives?.(s) || []:[]
    const switchers=choices.map(d=>button('deck-'+d.id,
      `<b>${d.name}</b><span>${d.count} 色 · 新增${d.added.join('、')}</span>${icon('next',14)}`,'ms-proof',
      `aria-label="预览${d.name}，共 ${d.count} 种元素，新增${d.added.join('、')}"`)).join('')
    const progress=mark?mark.value+' / '+goal.aim:''
    const text=lit(s.id)?'已获得':inMap?'选做':!mark?'旧战报不计进度':
      mark.done?end?'需要赢下本场':'赢下本场可得':end?'本场未达标':'当前进度'
    const image=asset((site.open?'view'+site.garden:'isle'+s.chapter)+'.webp')
    const chapter=solid(site.ids.map(lit))
    const hint=site.complete?'五枚齐全 · 已收到亲笔寄语':site.open?'已解锁明信片和留影布景':site.reason+'，解锁明信片和留影布景'
    pop(code(s.id)+' · 战术星印',`<div class="ms-card">
      <section><strong>${goal.title}</strong><span class="ms-count">${text}　${progress}</span></section>
      ${gap?`<div class="ms-note"><b>这套牌拿不到星印，仍可正常挑战。</b>
        <div>${gap}</div>${choices.length?'<small>保留伙伴 · 点按预览牌组</small>'+switchers:
        '<div class="ms-fix">'+button('decks','调整战术 '+icon('next',14),'ms-proof')+button('roster','调整伙伴 '+icon('next',14),'ms-proof')+'</div>'}</div>`:''}
      <p>${goal.tip}</p>
      ${mark?.done?proof(mark,sc):''}
      <p class="ms-rule">普通远征中，达成条件并赢下本场可获星印。可复战补取，不影响首通和奖励。</p>
      <div class="ms-place"><img src="${image}" alt=""><div><b>${site.title}</b><span>第 ${site.chapter} 章　${chapter}</span></div></div>
      <p>${hint}</p>
      ${inMap||end?button('postcards','旅途明信片 '+icon('next',15),'ft-action ft-gold'):
        sc.page==='play'?button('compare','对照手牌 '+icon('next',15),'ft-action ft-gold'):''}
      </div>`,'mark')
  }
  return {entry,lit,title,receipt,change,show}
}
